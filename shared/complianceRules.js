/**
 * Deterministic EU Digital Product Passport (DPP), OEKO-TEX Standard 100,
 * ETP effluent, and factory safety audit gate evaluator (zero LLM calls).
 * Expiry comparison is inclusive through the end of expiresAt (UTC calendar day).
 */

export const REQUIRED_DPP_FIELDS = Object.freeze([
  "sku",
  "originCountry",
  "fiberComposition",
  "tier1FactoryId",
  "tier2MillId",
  "careAndDisposalGuide",
]);

function isNonEmptyText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/** Parse strict YYYY-MM-DD calendar date; rejects rollover dates like 2027-02-31. */
function parseIsoDayMs(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return NaN;
  }
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(ms)) return NaN;
  return new Date(ms).toISOString().slice(0, 10) === value ? ms : NaN;
}

function resolveAsOfDate(rawAsOf) {
  if (rawAsOf === undefined) {
    const iso = new Date().toISOString().slice(0, 10);
    return { date: iso, ms: parseIsoDayMs(iso), error: null };
  }
  const ms = parseIsoDayMs(rawAsOf);
  if (Number.isNaN(ms)) {
    return { date: null, ms: NaN, error: "Evaluation reference date (asOfDate) is invalid or non-ISO (fail-closed)." };
  }
  return { date: rawAsOf, ms, error: null };
}

function evaluateOekoTex(cert, asOfMs) {
  if (!cert || typeof cert !== "object" || cert.valid !== true || !isNonEmptyText(cert.certId)) {
    return "OEKO-TEX Standard 100 certificate is missing or marked invalid.";
  }
  const expiryMs = parseIsoDayMs(cert.expiresAt);
  if (Number.isNaN(expiryMs)) {
    return "OEKO-TEX Standard 100 expiry date is missing or invalid (fail-closed).";
  }
  if (!Number.isNaN(asOfMs) && expiryMs < asOfMs) {
    return `OEKO-TEX Standard 100 certificate (${cert.certId}) expired on ${cert.expiresAt}.`;
  }
  return null;
}

function findMissingDppFields(dppFields) {
  const source = dppFields && typeof dppFields === "object" ? dppFields : {};
  return REQUIRED_DPP_FIELDS.filter((field) => !Object.hasOwn(source, field) || !isNonEmptyText(source[field]));
}

function collectBlockingChecks(input, asOf) {
  const blockingIssues = [];
  const remediationSteps = [];
  if (asOf.error) {
    blockingIssues.push(asOf.error);
    remediationSteps.push("Provide a valid calendar YYYY-MM-DD asOfDate.");
  }
  if (input.safetyAuditValid !== true) {
    blockingIssues.push("Mandatory factory safety audit is missing or expired.");
    remediationSteps.push("Provide an active, verified structural/fire safety audit record before PO issue.");
  }
  const oekoError = evaluateOekoTex(input.oekoTexCert, asOf.ms);
  if (oekoError) {
    blockingIssues.push(oekoError);
    remediationSteps.push("Renew or replace OEKO-TEX Standard 100 certificate for the active dye lot.");
  }
  const etp = typeof input.etpStatus === "string" ? input.etpStatus.trim().toLowerCase() : "";
  if (etp !== "active") {
    blockingIssues.push(`Mill ETP (effluent treatment) status is '${etp || "unknown"}' (must be 'active').`);
    remediationSteps.push("Switch to a mill peer with verified active ETP compliance or obtain updated clearance.");
  }
  return { blockingIssues, remediationSteps };
}

function resolveDppChecks(input, blockingIssues, remediationSteps) {
  if (typeof input.euDppRequired !== "boolean") {
    blockingIssues.push("euDppRequired must be an explicit boolean (fail-closed).");
    remediationSteps.push("Specify euDppRequired: true or false explicitly.");
    return [];
  }
  if (!input.euDppRequired) return [];
  const missing = findMissingDppFields(input.dppFields);
  for (const field of missing) remediationSteps.push(`Supply missing EU DPP field: ${field}.`);
  return missing;
}

/** Evaluate compliance readiness deterministically (fail-closed on bad inputs/certs). */
export function evaluateCompliance(input) {
  if (!input || typeof input !== "object") {
    throw new TypeError("Compliance input must be an object.");
  }
  const asOf = resolveAsOfDate(input.asOfDate);
  const { blockingIssues, remediationSteps } = collectBlockingChecks(input, asOf);
  const missingDppFields = resolveDppChecks(input, blockingIssues, remediationSteps);
  const origin = input.dppFields && typeof input.dppFields.originCountry === "string"
    ? input.dppFields.originCountry.trim().toUpperCase()
    : "";
  const citations = [
    "OEKO-TEX Standard 100",
    origin === "BD" ? "Bangladesh Labor Act / Factory Safety Audit" : "Local Factory Structural & Fire Safety Audit",
  ];
  if (input.euDppRequired === true) citations.push("EU Digital Product Passport (ESPR Textile Framework)");

  const verdict = blockingIssues.length > 0 ? "BLOCKED" : (missingDppFields.length > 0 ? "CONDITIONAL" : "PASS");
  return Object.freeze({
    verdict,
    asOfDate: asOf.date,
    missingDppFields: Object.freeze(missingDppFields),
    blockingIssues: Object.freeze(blockingIssues),
    remediationSteps: Object.freeze(remediationSteps),
    citations: Object.freeze(citations),
  });
}
