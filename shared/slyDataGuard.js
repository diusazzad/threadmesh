/**
 * Deny-by-default cross-origin sly_data boundary filter.
 * Enforces JSON-primitive/plain-object allowlisting, cycle/depth bounds, and deep freeze.
 */

const FORBIDDEN_META_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_DEPTH = 16;

export const ORIGIN_ALLOWLISTS = Object.freeze({
  "buyer-desk": Object.freeze([
    "rfq_id", "garment_type", "quantity", "gsm", "target_days", "eu_dpp_required", "dye_color_family",
  ]),
  "factory-peer": Object.freeze([
    "can_meet_moq", "available_line_days", "earliest_ship_days", "indicative_fob_band_usd",
    "min", "max", "cert_ids", "synthetic_badge",
  ]),
  "mill-peer": Object.freeze([
    "fabric_in_stock", "dye_lot_days", "etp_status", "oeko_tex_valid",
    "indicative_meter_band_usd", "min", "max", "synthetic_badge",
  ]),
  "compliance-oracle": Object.freeze([
    "verdict", "missing_dpp_fields", "blocking_issues", "rule_citations", "remediation_steps",
  ]),
});

const EMPTY_SYMBOL = Symbol("dropped");

function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isAllowedPrimitive(value) {
  return value === null
    || typeof value === "string"
    || typeof value === "boolean"
    || (typeof value === "number" && Number.isFinite(value));
}

function sanitizeArray(arr, ctx, pathPrefix, depth) {
  if (depth > MAX_DEPTH || ctx.ancestors.has(arr)) {
    ctx.blockedKeys.push(pathPrefix);
    return EMPTY_SYMBOL;
  }
  ctx.ancestors.add(arr);
  try {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      const cleaned = sanitizeValue(arr[i], ctx, `${pathPrefix}[${i}]`, depth + 1);
      if (cleaned !== EMPTY_SYMBOL) out.push(cleaned);
    }
    return Object.freeze(out);
  } finally {
    ctx.ancestors.delete(arr);
  }
}

function sanitizeNode(node, ctx, pathPrefix, depth) {
  if (depth > MAX_DEPTH || ctx.ancestors.has(node)) {
    ctx.blockedKeys.push(pathPrefix || "$root");
    return EMPTY_SYMBOL;
  }
  ctx.ancestors.add(node);
  try {
    const out = {};
    let kept = 0;
    for (const key of Object.keys(node)) {
      const fullPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      if (FORBIDDEN_META_KEYS.has(key) || !ctx.allowSet.has(key)) {
        ctx.blockedKeys.push(fullPath);
        continue;
      }
      const cleaned = sanitizeValue(node[key], ctx, fullPath, depth + 1);
      if (cleaned !== EMPTY_SYMBOL) {
        out[key] = cleaned;
        kept += 1;
      }
    }
    if (pathPrefix && kept === 0) return EMPTY_SYMBOL;
    return Object.freeze(out);
  } finally {
    ctx.ancestors.delete(node);
  }
}

function sanitizeValue(value, ctx, pathPrefix, depth) {
  if (isPlainObject(value)) return sanitizeNode(value, ctx, pathPrefix, depth);
  if (Array.isArray(value)) return sanitizeArray(value, ctx, pathPrefix, depth);
  if (isAllowedPrimitive(value)) {
    ctx.allowedKeys.push(pathPrefix);
    return value;
  }
  ctx.blockedKeys.push(pathPrefix);
  return EMPTY_SYMBOL;
}

/**
 * Filter an outbound payload using the origin role's strict allowlist.
 * Fails closed to a frozen `{}` if role is non-string/unknown or payload is non-plain.
 */
export function filterOutboundPayload(originRole, rawPayload) {
  const allowlist = typeof originRole === "string" && Object.hasOwn(ORIGIN_ALLOWLISTS, originRole)
    ? ORIGIN_ALLOWLISTS[originRole]
    : [];
  if (!isPlainObject(rawPayload)) {
    return Object.freeze({ payload: Object.freeze({}), allowedKeys: Object.freeze([]), blockedKeys: Object.freeze(["$root"]) });
  }
  const ctx = { allowSet: new Set(allowlist), allowedKeys: [], blockedKeys: [], ancestors: new WeakSet() };
  const cleaned = sanitizeNode(rawPayload, ctx, "", 0);
  const payload = cleaned === EMPTY_SYMBOL ? Object.freeze({}) : cleaned;
  return Object.freeze({
    payload,
    allowedKeys: Object.freeze(ctx.allowedKeys),
    blockedKeys: Object.freeze(ctx.blockedKeys),
  });
}
