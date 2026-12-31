import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ORIGIN_ALLOWLISTS, filterOutboundPayload } from "../shared/slyDataGuard.js";

class SecretCert {
  constructor() { this.secret = "sk-internal"; }
}

describe("slyDataGuard.filterOutboundPayload", () => {
  it("strips private buyer fields, forwards allowlisted primitives, and deep-freezes result", () => {
    const { payload, allowedKeys, blockedKeys } = filterOutboundPayload("buyer-desk", {
      rfq_id: "RFQ-001", quantity: 15000, garment_type: "organic_cotton_polo",
      buyer_brand_identity: "NordicKnit AB", retail_markup: 4.5, visitor_api_key: "sk-fake-secret",
    });

    assert.deepEqual(payload, { rfq_id: "RFQ-001", quantity: 15000, garment_type: "organic_cotton_polo" });
    assert.deepEqual([...allowedKeys].sort(), ["garment_type", "quantity", "rfq_id"]);
    assert.deepEqual([...blockedKeys].sort(), ["buyer_brand_identity", "retail_markup", "visitor_api_key"]);
    assert.ok(Object.isFrozen(payload));
  });

  it("blocks payroll, drops empty stripped branches, sanitizes arrays, and deep-freezes nested objects", () => {
    const { payload, blockedKeys } = filterOutboundPayload("factory-peer", {
      can_meet_moq: true,
      indicative_fob_band_usd: { min: 4.8, max: 5.4, worker_payroll: 92000, nested: { rival_buyers: ["BrandX"] } },
      cert_ids: [{ min: 1, worker_payroll: 55000 }],
      available_line_days: { worker_payroll: 10 },
    });

    assert.deepEqual(payload, {
      can_meet_moq: true,
      indicative_fob_band_usd: { min: 4.8, max: 5.4 },
      cert_ids: [{ min: 1 }],
    });
    assert.ok(Object.isFrozen(payload.indicative_fob_band_usd));
    assert.ok(Object.isFrozen(payload.cert_ids));
    assert.ok(blockedKeys.includes("indicative_fob_band_usd.worker_payroll"));
    assert.ok(blockedKeys.includes("indicative_fob_band_usd.nested"));
    assert.ok(blockedKeys.includes("cert_ids[0].worker_payroll"));
    assert.equal("available_line_days" in payload, false);
  });

  it("handles cyclic objects and excessive nesting safely without stack overflow", () => {
    const cyclic = { can_meet_moq: true };
    cyclic.indicative_fob_band_usd = cyclic;
    const res = filterOutboundPayload("factory-peer", cyclic);
    assert.deepEqual(res.payload, { can_meet_moq: true });
    assert.ok(res.blockedKeys.includes("indicative_fob_band_usd"));
  });

  it("blocks non-plain objects, Maps, functions, non-finite numbers, and prototype keys", () => {
    const input = JSON.parse('{"rfq_id":"ok","__proto__":{"polluted":true}}');
    input.quantity = new SecretCert();
    input.gsm = () => "secret";
    input.target_days = NaN;
    input.dye_color_family = new Map([["k", "v"]]);
    input.constructor = "evil";

    const { payload, blockedKeys } = filterOutboundPayload("buyer-desk", input);
    assert.deepEqual(payload, { rfq_id: "ok" });
    for (const k of ["__proto__", "quantity", "gsm", "target_days", "dye_color_family", "constructor"]) {
      assert.ok(blockedKeys.includes(k), `Expected ${k} to be blocked`);
    }
  });

  it("fails closed on non-string/coerced originRole and non-plain rawPayload", () => {
    const fakeRole = { toString: () => "buyer-desk" };
    assert.deepEqual(filterOutboundPayload(fakeRole, { rfq_id: "RFQ-1" }).payload, {});
    assert.deepEqual(filterOutboundPayload("unknown-peer", { secret: "abc" }).payload, {});
    assert.deepEqual(filterOutboundPayload("buyer-desk", null).blockedKeys, ["$root"]);
    assert.deepEqual(filterOutboundPayload("buyer-desk", ["arr"]).blockedKeys, ["$root"]);
    assert.ok(Object.isFrozen(ORIGIN_ALLOWLISTS));
  });
});
