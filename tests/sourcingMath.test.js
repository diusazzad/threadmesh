import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateSourcingFeasibility, buildMitigationOptions } from "../shared/sourcingMath.js";

const BASE = {
  quantity: 15000, targetDays: 55, factoryMoq: 5000, linesAvailable: 3,
  piecesPerLinePerDay: 450, millDyeLotDays: 14, millInStock: true,
  qcPortBufferDays: 7, unitFobUsd: { min: 4.8, max: 5.4 },
};

describe("sourcingMath.evaluateSourcingFeasibility", () => {
  it("returns PASS with positive slack for Scenario A (15,000 polos, 55 days)", () => {
    const res = evaluateSourcingFeasibility(BASE);
    assert.equal(res.status, "PASS");
    assert.equal(res.sewingDays, 12);
    assert.equal(res.totalLeadDays, 33);
    assert.equal(res.slackDays, 22);
    assert.deepEqual(res.fobTotalBandUsd, { min: 72000, max: 81000 });
    assert.ok(Object.isFrozen(res) && Object.isFrozen(res.fobTotalBandUsd));
  });

  it("returns CONDITIONAL with negative slack for Scenario B (45,000 hoodies, 30 days)", () => {
    const res = evaluateSourcingFeasibility({
      ...BASE, quantity: 45000, targetDays: 30, linesAvailable: 5,
      millDyeLotDays: 11, unitFobUsd: { min: 8.5, max: 9.8 },
    });
    assert.equal(res.status, "CONDITIONAL");
    assert.equal(res.sewingDays, 20);
    assert.equal(res.totalLeadDays, 38);
    assert.equal(res.slackDays, -8);
    const options = buildMitigationOptions(res);
    assert.ok(options.some((o) => o.includes("Split production")));
    assert.ok(options.some((o) => o.includes("express dye-lot")));
  });

  it("returns PASS on exact MOQ and exact 0-day slack boundaries", () => {
    const res = evaluateSourcingFeasibility({ ...BASE, quantity: 5000, targetDays: 25 });
    // ceil(5000/1350)=4 sewing + 14 dye + 7 buffer = 25 total -> slack 0
    assert.equal(res.slackDays, 0);
    assert.equal(res.status, "PASS");
  });

  it("returns BLOCKED when quantity is below factory MOQ", () => {
    const res = evaluateSourcingFeasibility({ ...BASE, quantity: 1200 });
    assert.equal(res.status, "BLOCKED");
    assert.match(res.blockers.join(" "), /MOQ/i);
  });

  it("uses default extraMillLeadDays=10 when millInStock=false and rejects non-boolean millInStock", () => {
    const res = evaluateSourcingFeasibility({ ...BASE, millInStock: false });
    assert.equal(res.fabricLeadDays, 24);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, millInStock: "false" }), TypeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, extraMillLeadDays: null }), RangeError);
  });

  it("rejects null input, invalid numbers, inverted FOB band, and FOB overflow", () => {
    assert.throws(() => evaluateSourcingFeasibility(null), TypeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, quantity: 0 }), RangeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, quantity: NaN }), RangeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, linesAvailable: Infinity }), RangeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, quantity: "100" }), RangeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, unitFobUsd: { min: 6, max: 4 } }), RangeError);
    assert.throws(() => evaluateSourcingFeasibility({ ...BASE, quantity: 1e308, unitFobUsd: { min: 10, max: 20 } }), RangeError);
  });

  it("handles mitigation edge cases (PASS, 0, NaN, -Infinity, singular 1 day)", () => {
    assert.deepEqual(buildMitigationOptions({ status: "PASS", slackDays: -3 }), []);
    assert.deepEqual(buildMitigationOptions({ status: "CONDITIONAL", slackDays: 0 }), []);
    assert.deepEqual(buildMitigationOptions({ status: "CONDITIONAL", slackDays: NaN }), []);
    assert.deepEqual(buildMitigationOptions({ status: "CONDITIONAL", slackDays: -Infinity }), []);
    const oneDay = buildMitigationOptions({ status: "CONDITIONAL", slackDays: -1 });
    assert.match(oneDay[0], /~1 day\./);
  });
});
