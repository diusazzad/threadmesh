/**
 * Pure deterministic apparel/RMG sourcing math engine (zero DOM / LLM / I/O).
 * Computes MOQ eligibility, sewing line days, critical-path slack, and FOB band.
 */

const DEFAULT_EXTRA_MILL_LEAD_DAYS = 10;

function assertPositiveFinite(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number.`);
  }
}

function assertNonNegativeFinite(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative finite number.`);
  }
}

function validateFobBand(unitFobUsd) {
  if (!unitFobUsd || typeof unitFobUsd !== "object") {
    throw new RangeError("unitFobUsd must provide min and max numbers.");
  }
  assertNonNegativeFinite(unitFobUsd.min, "unitFobUsd.min");
  assertNonNegativeFinite(unitFobUsd.max, "unitFobUsd.max");
  if (unitFobUsd.min > unitFobUsd.max) {
    throw new RangeError("unitFobUsd.min cannot exceed unitFobUsd.max.");
  }
}

function validateSourcingInput(input) {
  if (!input || typeof input !== "object") {
    throw new TypeError("Sourcing input must be an object.");
  }
  assertPositiveFinite(input.quantity, "quantity");
  assertPositiveFinite(input.targetDays, "targetDays");
  assertPositiveFinite(input.factoryMoq, "factoryMoq");
  assertPositiveFinite(input.linesAvailable, "linesAvailable");
  assertPositiveFinite(input.piecesPerLinePerDay, "piecesPerLinePerDay");
  assertNonNegativeFinite(input.millDyeLotDays, "millDyeLotDays");
  assertNonNegativeFinite(input.qcPortBufferDays, "qcPortBufferDays");
  if (typeof input.millInStock !== "boolean") {
    throw new TypeError("millInStock must be a boolean.");
  }
  validateFobBand(input.unitFobUsd);

  const rawExtra = input.extraMillLeadDays === undefined ? DEFAULT_EXTRA_MILL_LEAD_DAYS : input.extraMillLeadDays;
  assertNonNegativeFinite(rawExtra, "extraMillLeadDays");
  return input.millInStock ? 0 : rawExtra;
}

/** Round to 2 decimal places (float-safe check rejects Infinity/NaN overflow). */
function roundMoneyFinite(value, label) {
  const scaled = Math.round(value * 100) / 100;
  if (!Number.isFinite(scaled)) {
    throw new RangeError(`${label} overflowed finite currency bounds.`);
  }
  return scaled;
}

function classifyStatus(blockers, slackDays) {
  if (blockers.length > 0) return "BLOCKED";
  return slackDays < 0 ? "CONDITIONAL" : "PASS";
}

/**
 * Evaluate deterministic manufacturing feasibility for a garment RFQ.
 * @param {{
 *   quantity: number, targetDays: number, factoryMoq: number,
 *   linesAvailable: number, piecesPerLinePerDay: number,
 *   millDyeLotDays: number, millInStock: boolean, extraMillLeadDays?: number,
 *   qcPortBufferDays: number, unitFobUsd: { min: number, max: number }
 * }} input
 */
export function evaluateSourcingFeasibility(input) {
  const extraMillDays = validateSourcingInput(input);
  const dailyOutput = input.linesAvailable * input.piecesPerLinePerDay;
  const sewingDays = Math.ceil(input.quantity / dailyOutput);
  const fabricLeadDays = input.millDyeLotDays + extraMillDays;
  const totalLeadDays = fabricLeadDays + sewingDays + input.qcPortBufferDays;
  const slackDays = input.targetDays - totalLeadDays;
  const blockers = input.quantity < input.factoryMoq
    ? [`Quantity ${input.quantity} is below factory MOQ (${input.factoryMoq}).`]
    : [];

  return Object.freeze({
    status: classifyStatus(blockers, slackDays),
    sewingDays,
    fabricLeadDays,
    qcPortBufferDays: input.qcPortBufferDays,
    totalLeadDays,
    slackDays,
    fobTotalBandUsd: Object.freeze({
      min: roundMoneyFinite(input.quantity * input.unitFobUsd.min, "fobTotalBandUsd.min"),
      max: roundMoneyFinite(input.quantity * input.unitFobUsd.max, "fobTotalBandUsd.max"),
    }),
    blockers: Object.freeze(blockers),
  });
}

/**
 * Generate actionable schedule mitigations when critical-path slack is negative.
 * @param {{ slackDays: number, status: string }} result
 */
export function buildMitigationOptions(result) {
  if (!result || result.status !== "CONDITIONAL" || !Number.isFinite(result.slackDays) || result.slackDays >= 0) {
    return Object.freeze([]);
  }
  const deficit = Math.abs(result.slackDays);
  const recovery = Math.ceil(deficit / 2);
  return Object.freeze([
    `Split production across an additional sewing line pair to recover ~${recovery} ${recovery === 1 ? "day" : "days"}.`,
    "Negotiate express dye-lot slot with the mill to compress fabric lead time.",
    `Request partial air-freight or staggered shipment window covering the ${deficit}-day deficit.`,
  ]);
}
