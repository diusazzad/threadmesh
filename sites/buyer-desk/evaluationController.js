/**
 * Peer fetch & deterministic evaluation helper for ThreadMesh Buyer Desk.
 * Enforces fail-closed timeout/size limits and pins asOfDate for judge reproducibility.
 */
import { evaluateSourcingFeasibility, buildMitigationOptions } from "/shared/sourcingMath.js";
import { evaluateCompliance } from "/shared/complianceRules.js";
import { filterOutboundPayload } from "/shared/slyDataGuard.js";
import { FACTORY_PROFILE, MILL_PROFILE } from "/shared/syntheticProfiles.js";

const MAX_PEER_JSON_BYTES = 5 * 1024 * 1024;
const PEER_TIMEOUT_MS = 8000;
// Pinned so synthetic OEKO-TEX scenarios reproduce identical verdicts for every judge.
const DEMO_AS_OF_DATE = "2027-01-01";

export async function fetchPeerPublicProfile(peer) {
  try {
    const resp = await fetch(`${peer.origin}/data/public-profile.json`, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(PEER_TIMEOUT_MS),
    });
    if (!resp.ok) return null;
    const raw = await resp.text();
    if (raw.length > MAX_PEER_JSON_BYTES) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function evaluateScenarioAcrossPeers({ scenario, peers, promptConsent, peerStates }) {
  const buyerFilter = filterOutboundPayload("buyer-desk", scenario.rfq);
  const allAllowed = new Set(buyerFilter.allowedKeys);
  const allBlocked = new Set(buyerFilter.blockedKeys);
  const deniedOrigins = [];
  const failedOrigins = [];

  for (const peer of peers) {
    const allowed = await promptConsent(peer, buyerFilter.allowedKeys, buyerFilter.blockedKeys);
    if (!allowed) { deniedOrigins.push(peer.label); continue; }
    const rawPeerData = await fetchPeerPublicProfile(peer);
    if (!rawPeerData) { peerStates[peer.id] = "Error"; failedOrigins.push(peer.label); continue; }
    const probe = scenario.simulateLeakProbe && peer.id === "factory"
      ? { ...rawPeerData, worker_payroll: FACTORY_PROFILE.worker_payroll, rival_buyers: FACTORY_PROFILE.rival_buyers }
      : rawPeerData;
    const filteredPeer = filterOutboundPayload(peer.role, probe);
    filteredPeer.allowedKeys.forEach((k) => allAllowed.add(`${peer.id}.${k}`));
    filteredPeer.blockedKeys.forEach((k) => allBlocked.add(`${peer.id}.${k}`));
    peerStates[peer.id] = "Verified";
  }

  const millLot = MILL_PROFILE.fabricByGsm[scenario.rfq.gsm] ?? MILL_PROFILE.fabricByGsm[180];
  const unitFob = FACTORY_PROFILE.unitFobByType[scenario.rfq.garment_type] ?? { min: 4.8, max: 5.4 };
  const sourcing = evaluateSourcingFeasibility({
    quantity: scenario.rfq.quantity, targetDays: scenario.rfq.target_days,
    factoryMoq: FACTORY_PROFILE.factoryMoq, linesAvailable: scenario.linesUsed,
    piecesPerLinePerDay: FACTORY_PROFILE.piecesPerLinePerDay, millDyeLotDays: millLot.dyeLotDays,
    millInStock: millLot.inStock, qcPortBufferDays: FACTORY_PROFILE.qcPortBufferDays, unitFobUsd: unitFob,
  });
  const compliance = evaluateCompliance({
    euDppRequired: scenario.rfq.eu_dpp_required, dppFields: scenario.dppFields,
    oekoTexCert: scenario.oekoTexCert, etpStatus: scenario.etpStatus,
    safetyAuditValid: scenario.safetyAuditValid, asOfDate: DEMO_AS_OF_DATE,
  });
  const hasPeerFailure = deniedOrigins.length > 0 || failedOrigins.length > 0;
  const overall = hasPeerFailure || sourcing.status === "BLOCKED" || compliance.verdict === "BLOCKED"
    ? "BLOCKED"
    : sourcing.status === "CONDITIONAL" || compliance.verdict === "CONDITIONAL" ? "CONDITIONAL" : "PASS";

  return {
    overall, sourcing, compliance, mitigations: buildMitigationOptions(sourcing),
    allowedKeys: [...allAllowed].sort(), blockedKeys: [...allBlocked].sort(),
    deniedOrigins, failedOrigins, hasLeakProbe: Boolean(scenario.simulateLeakProbe),
  };
}
