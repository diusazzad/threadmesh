/**
 * ThreadMesh Buyer Desk UI shell (single-flight Consent Card, fail-closed errors, BYOK).
 */
import { createConsentStore } from "/shared/consentStore.js";
import { FACTORY_PROFILE, MILL_PROFILE, COMPLIANCE_ORACLE, JUDGE_SCENARIOS } from "/shared/syntheticProfiles.js";
import { BYOK_PROVIDERS, loadSessionByok, saveSessionByok, clearSessionByok, callByokCompletion } from "/shared/byokClient.js";
import { evaluateScenarioAcrossPeers } from "./evaluationController.js";
import {
  verdictPillClass, renderFederationGrid, renderKeyChips,
  renderSlyInspector, renderAuditLedger, renderVerdictSheet,
} from "./renderers.js";

const isLocal = ["127.0.0.1", "localhost"].includes(window.location.hostname);
const PEERS = [
  { id: "factory", role: "factory-peer", label: "Tier-1 Factory", origin: isLocal ? FACTORY_PROFILE.localUrl : FACTORY_PROFILE.originUrl },
  { id: "mill", role: "mill-peer", label: "Fabric & Dye Mill", origin: isLocal ? MILL_PROFILE.localUrl : MILL_PROFILE.originUrl },
  { id: "compliance", role: "compliance-oracle", label: "EU DPP Oracle", origin: isLocal ? COMPLIANCE_ORACLE.localUrl : COMPLIANCE_ORACLE.originUrl },
];
const GARMENT_BY_GSM = Object.freeze({ 180: "organic_cotton_polo", 320: "fleece_hoodie", 160: "dyed_crew_tee" });

const consentStore = createConsentStore();
let activeByok = loadSessionByok();
let isEvaluating = false;
const peerStates = { buyer: "Approved", factory: "Waiting", mill: "Waiting", compliance: "Waiting" };
let lastState = { scenarioId: null, overallVerdict: "IDLE", allowedKeys: [], blockedKeys: [], peers: {} };

const dom = {
  fedGrid: document.getElementById("federation-grid"), fedMode: document.getElementById("fed-mode-label"),
  verdictPill: document.getElementById("overall-verdict-pill"), verdictBody: document.getElementById("verdict-body"),
  slyInspector: document.getElementById("sly-inspector"), auditList: document.getElementById("audit-list"),
  chatLog: document.getElementById("chat-log"), chatForm: document.getElementById("chat-form"),
  chatInput: document.getElementById("chat-input"), byokPill: document.getElementById("byok-status-pill"),
  consentDialog: document.getElementById("consent-dialog"), consentDesc: document.getElementById("consent-desc"),
  consentAllowList: document.getElementById("consent-allow-list"), consentBlockList: document.getElementById("consent-block-list"),
  consentAllowBtn: document.getElementById("consent-allow-btn"), consentDenyBtn: document.getElementById("consent-deny-btn"),
  byokDialog: document.getElementById("byok-dialog"), byokKey: document.getElementById("byok-key"),
  byokProvider: document.getElementById("byok-provider"), byokModel: document.getElementById("byok-model"),
};

function syncUiChrome() {
  dom.fedMode.textContent = isLocal ? "Local 4-Origin Loopback (8081–8084)" : "Production Multi-Origin HTTPS";
  renderFederationGrid(dom.fedGrid, [
    { label: "Buyer Desk", origin: window.location.origin, state: peerStates.buyer },
    ...PEERS.map((p) => ({ label: p.label, origin: p.origin, state: peerStates[p.id] })),
  ]);
  renderAuditLedger(dom.auditList, consentStore.getAuditLog(), (o) => consentStore.isAllowed(o), (origin) => {
    consentStore.revoke(origin);
    const hit = PEERS.find((p) => p.origin === origin);
    if (hit) peerStates[hit.id] = "Denied";
    syncUiChrome();
  });
  dom.byokPill.textContent = activeByok ? `BYOK: ${BYOK_PROVIDERS[activeByok.provider].label}` : "Zero-Key Deterministic Mode";
  dom.byokPill.className = activeByok ? "pill pill-pass" : "pill pill-idle";
}

function appendChat(role, text) {
  const bubble = document.createElement("div");
  bubble.className = role === "user" ? "msg msg-user" : "msg msg-bot";
  bubble.textContent = text;
  dom.chatLog.append(bubble);
  dom.chatLog.scrollTop = dom.chatLog.scrollHeight;
}

function promptConsentCard(peer, sharedKeys, blockedKeys) {
  if (consentStore.isAllowed(peer.origin)) return Promise.resolve(true);
  peerStates[peer.id] = "Consent Needed";
  syncUiChrome();
  dom.consentDesc.textContent = `Allow Buyer Desk to contact ${peer.label} at ${peer.origin}? Only allowlisted fields cross the origin boundary.`;
  renderKeyChips(dom.consentAllowList, sharedKeys, "allow");
  renderKeyChips(dom.consentBlockList, blockedKeys, "block");
  return new Promise((resolve) => {
    let settled = false;
    const finish = (allowed) => {
      if (settled) return;
      settled = true;
      dom.consentAllowBtn.removeEventListener("click", onAllow);
      dom.consentDenyBtn.removeEventListener("click", onDeny);
      dom.consentDialog.removeEventListener("cancel", onDeny);
      dom.consentDialog.removeEventListener("close", onClose);
      if (dom.consentDialog.open) dom.consentDialog.close();
      consentStore.recordDecision({
        origin: peer.origin,
        decision: allowed ? "allow" : "deny",
        sharedKeys: allowed ? sharedKeys : [],
        blockedKeys,
      });
      peerStates[peer.id] = allowed ? "Approved" : "Denied";
      syncUiChrome();
      resolve(allowed);
    };
    const onAllow = () => finish(true);
    const onDeny = () => finish(false);
    const onClose = () => finish(false);
    dom.consentAllowBtn.addEventListener("click", onAllow);
    dom.consentDenyBtn.addEventListener("click", onDeny);
    dom.consentDialog.addEventListener("cancel", onDeny);
    dom.consentDialog.addEventListener("close", onClose);
    dom.consentDialog.showModal();
  });
}

function markActiveScenario(scenarioId) {
  for (const btn of document.querySelectorAll("[data-scenario]")) {
    const active = btn.dataset.scenario === scenarioId;
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("btn-primary", active);
  }
}

async function runEvaluation(scenario) {
  if (isEvaluating) return lastState;
  isEvaluating = true;
  markActiveScenario(scenario.id);
  try {
    const res = await evaluateScenarioAcrossPeers({ scenario, peers: PEERS, promptConsent: promptConsentCard, peerStates });
    dom.verdictPill.className = verdictPillClass(res.overall);
    dom.verdictPill.textContent = res.overall;
    renderVerdictSheet(dom.verdictBody, { scenario, ...res });
    renderSlyInspector(dom.slyInspector, res.allowedKeys, res.blockedKeys, res.hasLeakProbe);
    lastState = { scenarioId: scenario.id, overallVerdict: res.overall, ...res, peers: { ...peerStates } };
    syncUiChrome();
    return lastState;
  } catch (err) {
    dom.verdictPill.className = "pill pill-blocked";
    dom.verdictPill.textContent = "ERROR";
    dom.verdictBody.textContent = `Evaluation rejected safely: ${err.message}`;
    return lastState;
  } finally {
    isEvaluating = false;
  }
}

async function handleChatSubmit(rawText) {
  const text = rawText.trim();
  if (!text) return;
  appendChat("user", text);
  const lower = text.toLowerCase();
  if (/payroll|rival|markup|yarn|api.?key/.test(lower)) {
    appendChat("bot", "Blocked by sly_data deny-by-default boundary: worker_payroll, rival_buyers, buyer_brand_identity, retail_markup, raw_yarn_supplier_costs, and visitor_api_key never leave their owning origins.");
    return;
  }
  let scenarioId = null;
  if (/scenario\s*c|trap|expired|blocked|25,?000|tee/.test(lower)) scenarioId = "scenario_c_blocked";
  else if (/scenario\s*b|hoodie|45,?000|tight/.test(lower)) scenarioId = "scenario_b_conditional";
  else if (/scenario\s*a|polo|15,?000|clean\s*go|evaluate|run/.test(lower)) scenarioId = "scenario_a_pass";
  if (!scenarioId) {
    appendChat("bot", "Ask me to run 'Scenario A' (PASS), 'Scenario B' (CONDITIONAL), 'Scenario C' (BLOCKED + privacy probe), or try asking for worker_payroll to test sly_data refusal.");
    return;
  }
  const scenario = JUDGE_SCENARIOS.find((s) => s.id === scenarioId);
  const result = await runEvaluation(scenario);
  let reply = `${scenario.label}: ${result.overallVerdict} (blocked ${result.blockedKeys.length} private keys).`;
  if (activeByok && result.sourcing) {
    try {
      reply = await callByokCompletion({
        config: activeByok,
        systemPrompt: "Summarize the RMG sourcing verdict strictly from JSON facts in 3 concise sentences. Never invent numbers or private fields.",
        userPrompt: JSON.stringify({ verdict: result.overallVerdict, sourcing: result.sourcing, compliance: result.compliance, blockedKeys: result.blockedKeys }),
      });
    } catch (err) {
      reply += ` (BYOK failed: ${err.message} — showing deterministic result.)`;
    }
  }
  appendChat("bot", reply);
}

for (const btn of document.querySelectorAll("[data-scenario]")) {
  btn.addEventListener("click", () => {
    const s = JUDGE_SCENARIOS.find((item) => item.id === btn.dataset.scenario);
    if (s) runEvaluation(s);
  });
}
document.getElementById("custom-rfq-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const qty = Number(document.getElementById("rfq-qty").value);
  const days = Number(document.getElementById("rfq-days").value);
  const gsm = Number(document.getElementById("rfq-gsm").value);
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(days) || days <= 0 || !Object.hasOwn(GARMENT_BY_GSM, gsm)) {
    dom.verdictPill.className = "pill pill-blocked";
    dom.verdictPill.textContent = "INVALID";
    dom.verdictBody.textContent = "Provide positive numeric quantity, target lead days, and a supported GSM (160, 180, or 320).";
    return;
  }
  const base = JUDGE_SCENARIOS[0];
  runEvaluation({ ...base, id: "custom_rfq", label: `Custom RFQ (${qty.toLocaleString()} pcs, ${gsm} GSM)`, rfq: { ...base.rfq, quantity: qty, target_days: days, gsm, garment_type: GARMENT_BY_GSM[gsm] } });
});
dom.chatForm.addEventListener("submit", (e) => { e.preventDefault(); const t = dom.chatInput.value; dom.chatInput.value = ""; handleChatSubmit(t); });
document.getElementById("revoke-all-btn").addEventListener("click", () => { PEERS.forEach((p) => { consentStore.revoke(p.origin); peerStates[p.id] = "Denied"; }); syncUiChrome(); });
document.getElementById("open-byok-btn").addEventListener("click", () => {
  if (activeByok) { dom.byokProvider.value = activeByok.provider; dom.byokModel.value = activeByok.model; }
  dom.byokKey.value = "";
  dom.byokDialog.showModal();
});
document.getElementById("byok-close-btn").addEventListener("click", () => dom.byokDialog.close());
document.getElementById("byok-clear-btn").addEventListener("click", () => { clearSessionByok(); activeByok = null; dom.byokKey.value = ""; syncUiChrome(); dom.byokDialog.close(); });
dom.byokProvider.addEventListener("change", (e) => { dom.byokModel.value = BYOK_PROVIDERS[e.target.value].defaultModel; });
document.getElementById("byok-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    const provider = dom.byokProvider.value;
    activeByok = saveSessionByok({ provider, baseUrl: BYOK_PROVIDERS[provider].baseUrl, model: dom.byokModel.value, apiKey: dom.byokKey.value });
    dom.byokKey.value = "";
    syncUiChrome();
    dom.byokDialog.close();
  } catch (err) {
    appendChat("bot", `BYOK config rejected: ${err.message}`);
  }
});

export const ThreadMeshApp = Object.freeze({
  getState: () => ({ ...lastState, peerStates: { ...peerStates } }),
  runScenarioById: (id) => {
    const s = JUDGE_SCENARIOS.find((item) => item.id === id);
    if (!s) throw new TypeError(`Unknown scenarioId: ${String(id)}`);
    return runEvaluation(s);
  },
  getPrivacySnapshot: () => ({ allowedKeys: lastState.allowedKeys, blockedKeys: lastState.blockedKeys }),
});

syncUiChrome();
