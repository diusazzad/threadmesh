// DOM-free read-only EU DPP & OEKO-TEX rule oracle shared via the OAW action bridge.
// Stateless and safe for any Open Agentic Web peer to call.
import { evaluateCompliance, REQUIRED_DPP_FIELDS } from "../shared/complianceRules.js";
import { filterOutboundPayload } from "../shared/slyDataGuard.js";

const EVERY_SITE = ["*"];

export function registerActions(actions) {
  actions.register({
    name: "evaluate_dpp_compliance",
    description: "Evaluate EU DPP fields, OEKO-TEX Standard 100 expiry, ETP status, and safety audit deterministically.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["euDppRequired", "dppFields"],
      properties: {
        euDppRequired: { type: "boolean" },
        dppFields: { type: "object" },
        oekoTexCert: { type: "object" },
        etpStatus: { type: "string" },
        safetyAuditValid: { type: "boolean" },
        asOfDate: { type: "string" },
      },
    },
    execute: (args) => {
      if (!args || typeof args !== "object") {
        return { ok: false, reason: "Compliance input must be an object." };
      }
      const res = evaluateCompliance(args);
      const filtered = filterOutboundPayload("compliance-oracle", {
        verdict: res.verdict,
        missing_dpp_fields: res.missingDppFields,
        blocking_issues: res.blockingIssues,
        rule_citations: res.citations,
        remediation_steps: res.remediationSteps,
      }).payload;
      return { ...filtered, requiredFields: REQUIRED_DPP_FIELDS };
    },
  });
}
