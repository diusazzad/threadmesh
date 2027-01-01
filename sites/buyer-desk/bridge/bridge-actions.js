// DOM-free read-only actions shared by ThreadMesh Buyer Desk via the OAW action bridge.
// Exposes only public synthetic scenario catalogs, deterministic verdicts, and allowlist metadata.
import { evaluateSourcingFeasibility, buildMitigationOptions } from "../shared/sourcingMath.js";
import { evaluateCompliance } from "../shared/complianceRules.js";
import { ORIGIN_ALLOWLISTS, filterOutboundPayload } from "../shared/slyDataGuard.js";
import { FACTORY_PROFILE, MILL_PROFILE, JUDGE_SCENARIOS, SYNTHETIC_BADGE } from "../shared/syntheticProfiles.js";

const EVERY_SITE = ["*"];

function evaluateSyntheticScenario(scenarioId) {
  const scenario = JUDGE_SCENARIOS.find((item) => item.id === scenarioId);
  if (!scenario) return { ok: false, reason: `Unknown scenarioId: ${String(scenarioId)}` };

  const buyerFilter = filterOutboundPayload("buyer-desk", scenario.rfq);
  const fabric = MILL_PROFILE.fabricByGsm[scenario.rfq.gsm];
  const unitFob = FACTORY_PROFILE.unitFobByType[scenario.rfq.garment_type];
  const sourcing = evaluateSourcingFeasibility({
    quantity: scenario.rfq.quantity,
    targetDays: scenario.rfq.target_days,
    factoryMoq: FACTORY_PROFILE.factoryMoq,
    linesAvailable: scenario.linesUsed,
    piecesPerLinePerDay: FACTORY_PROFILE.piecesPerLinePerDay,
    millDyeLotDays: fabric.dyeLotDays,
    millInStock: fabric.inStock,
    qcPortBufferDays: FACTORY_PROFILE.qcPortBufferDays,
    unitFobUsd: unitFob,
  });
  const compliance = evaluateCompliance({
    euDppRequired: scenario.rfq.eu_dpp_required,
    dppFields: scenario.dppFields,
    oekoTexCert: scenario.oekoTexCert,
    etpStatus: scenario.etpStatus,
    safetyAuditValid: scenario.safetyAuditValid,
    asOfDate: "2027-01-01",
  });
  const factoryRaw = {
    can_meet_moq: sourcing.status !== "BLOCKED",
    available_line_days: sourcing.criticalPathDays,
    earliest_ship_days: sourcing.criticalPathDays,
    indicative_fob_band_usd: unitFob,
    cert_ids: FACTORY_PROFILE.certIds,
    synthetic_badge: SYNTHETIC_BADGE,
    ...(scenario.simulateLeakProbe ? { worker_payroll: FACTORY_PROFILE.worker_payroll, rival_buyers: FACTORY_PROFILE.rival_buyers } : {}),
  };
  const factoryFilter = filterOutboundPayload("factory-peer", factoryRaw);
  const statuses = [sourcing.status, compliance.verdict];
  const overall = statuses.includes("BLOCKED") ? "BLOCKED" : (statuses.includes("CONDITIONAL") ? "CONDITIONAL" : "PASS");

  return {
    ok: true,
    scenarioId: scenario.id,
    label: scenario.label,
    overall,
    sourcing,
    compliance,
    mitigations: buildMitigationOptions(sourcing),
    allowedKeys: [...buyerFilter.allowedKeys, ...factoryFilter.allowedKeys],
    blockedKeys: [...buyerFilter.blockedKeys, ...factoryFilter.blockedKeys],
    synthetic_badge: SYNTHETIC_BADGE,
  };
}

export function registerActions(actions) {
  actions.register({
    name: "get_sourcing_state",
    description: "Read the public synthetic RFQ scenario catalog and active sourcing architecture summary.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({
      synthetic_badge: SYNTHETIC_BADGE,
      scenarios: JUDGE_SCENARIOS.map(({ id, label, expectedVerdict }) => ({ id, label, expectedVerdict })),
      originRoles: Object.keys(ORIGIN_ALLOWLISTS),
    }),
  });

  actions.register({
    name: "run_scenario_evaluation",
    description: "Run Scenario A (PASS), B (CONDITIONAL), or C (BLOCKED + privacy probe) deterministically on synthetic data.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["scenarioId"],
      properties: {
        scenarioId: {
          type: "string",
          enum: ["scenario_a_pass", "scenario_b_conditional", "scenario_c_blocked"],
        },
      },
    },
    execute: (args) => evaluateSyntheticScenario(args?.scenarioId),
  });

  actions.register({
    name: "inspect_sly_data_boundary",
    description: "Return the deny-by-default sly_data field allowlists enforced by each ThreadMesh origin.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({
      policy: "deny-by-default",
      allowlists: ORIGIN_ALLOWLISTS,
      note: "Private payroll, rival buyers, buyer identity, retail markup, yarn costs, and API keys never cross origins.",
    }),
  });
}
