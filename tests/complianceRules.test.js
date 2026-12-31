import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { REQUIRED_DPP_FIELDS, evaluateCompliance } from "../shared/complianceRules.js";

const CLEAN_DPP = {
  sku: "NK-POLO-180", originCountry: "BD", fiberComposition: "100% Organic Cotton",
  tier1FactoryId: "SYNTH-GZ-01", tier2MillId: "SYNTH-NR-02", careAndDisposalGuide: "Cold wash, recycle cotton",
};

const CLEAN_INPUT = {
  euDppRequired: true, dppFields: CLEAN_DPP,
  oekoTexCert: { valid: true, expiresAt: "2027-12-31", certId: "OT-SYNTH-100" },
  etpStatus: "active", safetyAuditValid: true, asOfDate: "2027-01-01",
};

describe("complianceRules.evaluateCompliance", () => {
  it("returns PASS when all EU DPP fields, OEKO-TEX, ETP, and safety audit are valid", () => {
    const res = evaluateCompliance(CLEAN_INPUT);
    assert.equal(res.verdict, "PASS");
    assert.deepEqual(res.missingDppFields, []);
    assert.deepEqual(res.blockingIssues, []);
    assert.equal(REQUIRED_DPP_FIELDS.length, 6);
    assert.ok(res.citations.some((c) => c.includes("Bangladesh")));
  });

  it("treats expiresAt === asOfDate as inclusive PASS and trimmed ETP as active", () => {
    const res = evaluateCompliance({
      ...CLEAN_INPUT, etpStatus: " ACTIVE ",
      oekoTexCert: { valid: true, expiresAt: "2027-01-01", certId: "OT-EXACT" },
    });
    assert.equal(res.verdict, "PASS");
  });

  it("returns BLOCKED for Scenario C when OEKO-TEX expired, ETP suspended, and DPP field missing", () => {
    const res = evaluateCompliance({
      ...CLEAN_INPUT, dppFields: { ...CLEAN_DPP, tier2MillId: "" },
      oekoTexCert: { valid: true, expiresAt: "2026-12-01", certId: "OT-OLD" },
      etpStatus: "suspended",
    });
    assert.equal(res.verdict, "BLOCKED");
    assert.ok(res.missingDppFields.includes("tier2MillId"));
    assert.ok(res.blockingIssues.some((msg) => /OEKO-TEX/i.test(msg)));
    assert.ok(res.blockingIssues.some((msg) => /ETP/i.test(msg)));
  });

  it("rejects calendar-rollover dates (2027-02-31, 2027-02-29, 2027-04-31) as BLOCKED", () => {
    for (const badDate of ["2027-02-31", "2027-02-29", "2027-04-31", "not-a-date"]) {
      const res = evaluateCompliance({
        ...CLEAN_INPUT, oekoTexCert: { valid: true, expiresAt: badDate, certId: "OT-BAD" },
      });
      assert.equal(res.verdict, "BLOCKED", `Expected BLOCKED for ${badDate}`);
      assert.ok(res.blockingIssues.some((msg) => /OEKO-TEX/i.test(msg)));
    }
  });

  it("reports invalid/null/non-string asOfDate cleanly without blaming OEKO-TEX", () => {
    for (const badAsOf of [12345, null, "2027-02-31"]) {
      const res = evaluateCompliance({ ...CLEAN_INPUT, asOfDate: badAsOf });
      assert.equal(res.verdict, "BLOCKED");
      assert.equal(res.asOfDate, null);
      assert.ok(res.blockingIssues.some((msg) => /asOfDate/i.test(msg)));
      assert.ok(!res.blockingIssues.some((msg) => /OEKO-TEX/i.test(msg)));
    }
  });

  it("returns CONDITIONAL when only DPP metadata is missing and uses generic safety citation for non-BD", () => {
    const res = evaluateCompliance({
      ...CLEAN_INPUT, dppFields: { ...CLEAN_DPP, originCountry: "VN", careAndDisposalGuide: "   " },
    });
    assert.equal(res.verdict, "CONDITIONAL");
    assert.deepEqual(res.missingDppFields, ["careAndDisposalGuide"]);
    assert.ok(res.citations.some((c) => c.includes("Local Factory")));
  });

  it("fails closed on null input, undefined euDppRequired, invalid safetyAuditValid, and non-boolean cert valid", () => {
    assert.throws(() => evaluateCompliance(null), TypeError);
    assert.equal(evaluateCompliance({ ...CLEAN_INPUT, euDppRequired: undefined }).verdict, "BLOCKED");
    assert.equal(evaluateCompliance({ ...CLEAN_INPUT, euDppRequired: false, safetyAuditValid: false }).verdict, "BLOCKED");
    assert.equal(evaluateCompliance({ ...CLEAN_INPUT, oekoTexCert: { valid: "true", expiresAt: "2027-12-31", certId: "X" } }).verdict, "BLOCKED");
  });
});
