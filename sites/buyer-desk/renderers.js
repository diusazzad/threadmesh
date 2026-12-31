/**
 * XSS-safe DOM renderers for ThreadMesh Buyer Desk (strictly createElement + textContent).
 * Every helper stays concise (<= 30 lines) with zero innerHTML usage.
 */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function clearAndAppend(container, nodes) {
  container.replaceChildren(...nodes);
}

export function verdictPillClass(status) {
  if (status === "PASS") return "pill pill-pass";
  if (status === "CONDITIONAL") return "pill pill-conditional";
  if (status === "BLOCKED") return "pill pill-blocked";
  return "pill pill-idle";
}

export function renderFederationGrid(container, nodes) {
  const cards = nodes.map((n) => {
    const card = el("div", "origin-node");
    card.append(el("strong", "", n.label), el("span", "origin-url", n.origin));
    const pillClass = n.state === "Approved" || n.state === "Verified"
      ? "pill pill-pass"
      : n.state === "Denied" || n.state === "Error"
        ? "pill pill-blocked"
        : n.state === "Consent Needed" ? "pill pill-conditional" : "pill pill-idle";
    card.append(el("span", pillClass, n.state));
    return card;
  });
  clearAndAppend(container, cards);
}

export function renderKeyChips(container, keys, kind) {
  if (!keys || keys.length === 0) {
    clearAndAppend(container, [el("span", "mode-note", "None")]);
    return;
  }
  const cls = kind === "allow" ? "key-chip key-chip-allow" : "key-chip key-chip-block";
  clearAndAppend(container, keys.map((k) => el("span", cls, k)));
}

export function renderSlyInspector(container, allowedKeys, blockedKeys, hasLeakProbe) {
  const allowBox = el("div", "key-box key-box-allow");
  allowBox.append(el("h3", "", `Allowed Outbound / Public (${allowedKeys.length})`));
  const allowList = el("div");
  renderKeyChips(allowList, allowedKeys, "allow");
  allowBox.append(allowList);

  const blockBox = el("div", "key-box key-box-block");
  blockBox.append(el("h3", "", `Blocked / Redacted (${blockedKeys.length})`));
  const blockList = el("div");
  renderKeyChips(blockList, blockedKeys, "block");
  blockBox.append(blockList);
  if (hasLeakProbe) {
    blockBox.append(el("p", "mode-note", "Includes simulated leak probe (worker_payroll, rival_buyers) stripped by slyDataGuard; peer JSON itself is pre-scrubbed."));
  }
  clearAndAppend(container, [allowBox, blockBox]);
}

export function renderAuditLedger(container, entries, isOriginAllowed, onRevoke) {
  if (!entries.length) {
    clearAndAppend(container, [el("p", "mode-note", "Fail-closed: 0 origins granted until you approve a Consent Card.")]);
    return;
  }
  const seenAllowed = new Set();
  const items = [...entries].reverse().map((entry) => {
    const row = el("div", "audit-item");
    const info = el("div");
    info.append(
      el("strong", "mono", entry.origin),
      el("div", "mode-note", `${entry.decision.toUpperCase()} · ${entry.timestamp.slice(11, 19)}Z · shared ${entry.sharedKeys.length}, blocked ${entry.blockedKeys.length}`),
    );
    row.append(info);
    if (entry.decision === "allow" && isOriginAllowed(entry.origin) && !seenAllowed.has(entry.origin)) {
      seenAllowed.add(entry.origin);
      const btn = el("button", "btn btn-sm btn-danger", "Revoke");
      btn.type = "button";
      btn.addEventListener("click", () => onRevoke(entry.origin));
      row.append(btn);
    }
    return row;
  });
  clearAndAppend(container, items);
}

function buildKpiStrip(scenario, sourcing) {
  const kpis = el("div", "kpi-strip");
  const defs = [
    ["Critical-Path Lead Time", `${sourcing.totalLeadDays}d / ${scenario.rfq.target_days}d target`],
    ["Schedule Slack", `${sourcing.slackDays >= 0 ? "+" : ""}${sourcing.slackDays} days`],
    ["Indicative FOB Band", `$${sourcing.fobTotalBandUsd.min.toLocaleString()}–$${sourcing.fobTotalBandUsd.max.toLocaleString()}`],
  ];
  for (const [label, val] of defs) {
    const k = el("div", "kpi");
    k.append(el("span", "", label), el("strong", "", val));
    kpis.append(k);
  }
  return kpis;
}

function buildTimelineBar(sourcing) {
  const wrap = el("div", "bar-wrap");
  const lbl = el("div", "bar-label");
  lbl.append(el("span", "", `Fabric/Dye ${sourcing.fabricLeadDays}d · Sewing ${sourcing.sewingDays}d · QC/Port ${sourcing.qcPortBufferDays}d`), el("span", "mono", `MOQ: ${sourcing.status}`));
  const bar = el("div", "timeline-bar");
  const total = Math.max(sourcing.totalLeadDays, 1);
  for (const [cls, days] of [["seg-fabric", sourcing.fabricLeadDays], ["seg-sew", sourcing.sewingDays], ["seg-qc", sourcing.qcPortBufferDays]]) {
    const seg = el("div", cls);
    seg.style.width = `${(days / total) * 100}%`;
    bar.append(seg);
  }
  wrap.append(lbl, bar);
  return wrap;
}

function buildGateTable(scenario, sourcing, compliance, unverifiedPeers) {
  const tableWrap = el("div", "table-scroll");
  const table = el("table");
  const thead = el("thead");
  const htr = el("tr");
  ["Gate Check", "Status", "Evidence / Rule"].forEach((h) => htr.append(el("th", "", h)));
  thead.append(htr);
  const tbody = el("tbody");
  const unv = unverifiedPeers ? " (local estimate only — peer unverified)" : "";
  const rows = [
    ["Factory MOQ & Capacity", unverifiedPeers ? "BLOCKED" : sourcing.status, `${scenario.rfq.quantity.toLocaleString()} pcs · ${sourcing.sewingDays} sewing days (${scenario.linesUsed} lines)${unv}`],
    ["EU DPP Metadata (6 fields)", compliance.missingDppFields.length ? "CONDITIONAL" : "PASS", compliance.missingDppFields.length ? `Missing: ${compliance.missingDppFields.join(", ")}` : "All 6 required fields present"],
    ["OEKO-TEX Standard 100", compliance.blockingIssues.some((m) => /OEKO-TEX/i.test(m)) ? "BLOCKED" : "PASS", `${scenario.oekoTexCert.certId} (exp ${scenario.oekoTexCert.expiresAt})`],
    ["Mill ETP Status", scenario.etpStatus === "active" ? "PASS" : "BLOCKED", `Reported status: ${scenario.etpStatus}`],
    ["Safety Audit Gate", scenario.safetyAuditValid ? "PASS" : "BLOCKED", scenario.safetyAuditValid ? "Verified active (synthetic)" : "Missing / expired"],
  ];
  for (const [check, status, evidence] of rows) {
    const tr = el("tr");
    const stTd = el("td"); stTd.append(el("span", verdictPillClass(status), status));
    tr.append(el("td", "", check), stTd, el("td", "mono", evidence));
    tbody.append(tr);
  }
  table.append(thead, tbody);
  tableWrap.append(table);
  return tableWrap;
}

export function renderVerdictSheet(container, { scenario, sourcing, compliance, mitigations, deniedOrigins, failedOrigins }) {
  const parts = [];
  const headRow = el("div", "verdict-row");
  headRow.append(el("strong", "", scenario.label));
  if (deniedOrigins.length > 0) headRow.append(el("span", "pill pill-blocked", `Fail-Closed: ${deniedOrigins.length} Peer Denied`));
  if (failedOrigins.length > 0) headRow.append(el("span", "pill pill-blocked", `Fail-Closed: ${failedOrigins.length} Peer Unreachable`));
  parts.push(headRow, buildKpiStrip(scenario, sourcing), buildTimelineBar(sourcing), buildGateTable(scenario, sourcing, compliance, deniedOrigins.length > 0 || failedOrigins.length > 0));
  const blockers = [...sourcing.blockers, ...compliance.blockingIssues];
  if (blockers.length > 0) {
    parts.push(el("h3", "notes-heading", "Blocking Issues"));
    const ul = el("ul", "notice-list");
    for (const item of blockers) ul.append(el("li", "", item));
    parts.push(ul);
  }
  const actions = [...mitigations, ...compliance.remediationSteps];
  if (actions.length > 0) {
    parts.push(el("h3", "notes-heading", "Recommended Mitigations & Remediation"));
    const ul = el("ul", "notice-list");
    for (const item of actions) ul.append(el("li", "", item));
    parts.push(ul);
  }
  clearAndAppend(container, parts);
}
