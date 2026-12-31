/**
 * In-memory per-origin consent grant/revoke store with atomic immutable audit trail.
 * Defaults fail-closed (false) until explicit user approval on HTTPS (or optional loopback).
 */

const VALID_DECISIONS = new Set(["allow", "deny", "revoke"]);
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function normalizeOrigin(rawOrigin, allowLoopbackHttp) {
  if (typeof rawOrigin !== "string" || rawOrigin.trim().length === 0) {
    throw new TypeError("Origin must be a non-empty URL string.");
  }
  const parsed = new URL(rawOrigin);
  if (parsed.username || parsed.password) {
    throw new TypeError(`Origin with embedded credentials rejected: ${rawOrigin}.`);
  }
  const isLoopbackHttp = allowLoopbackHttp && parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname);
  if (parsed.protocol !== "https:" && !isLoopbackHttp) {
    throw new TypeError(`Insecure origin rejected: ${rawOrigin}. Use HTTPS${allowLoopbackHttp ? " (or loopback)" : ""}.`);
  }
  return parsed.origin;
}

function validateKeyList(value, name) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new TypeError(`${name} must be an array of strings.`);
  }
  return Object.freeze([...value]);
}

/**
 * Create an isolated tab-scoped consent store.
 * Note: `revoke(origin)` logs an audit entry even if that origin was never granted.
 * @param {() => string} [clock] Optional ISO timestamp factory for deterministic tests.
 * @param {{ allowLoopbackHttp?: boolean }} [options] Set false in strict HTTPS-only production.
 */
export function createConsentStore(clock = () => new Date().toISOString(), options = {}) {
  if (typeof clock !== "function") {
    throw new TypeError("clock must be a function.");
  }
  const allowLoopbackHttp = options.allowLoopbackHttp !== false;
  const grants = new Map();
  const auditLog = [];

  function recordDecision(params) {
    if (!params || typeof params !== "object") {
      throw new TypeError("Consent decision params must be an object.");
    }
    const { origin, decision, sharedKeys = [], blockedKeys = [] } = params;
    const normalized = normalizeOrigin(origin, allowLoopbackHttp);
    if (!VALID_DECISIONS.has(decision)) {
      throw new TypeError(`Invalid consent decision: '${decision}'.`);
    }
    // Validate & build immutable entry BEFORE mutating grants (atomic audit invariant).
    const entry = Object.freeze({
      timestamp: clock(),
      origin: normalized,
      decision,
      sharedKeys: validateKeyList(sharedKeys, "sharedKeys"),
      blockedKeys: validateKeyList(blockedKeys, "blockedKeys"),
    });
    grants.set(normalized, decision === "allow");
    auditLog.push(entry);
    return entry;
  }

  function isAllowed(origin) {
    try {
      return grants.get(normalizeOrigin(origin, allowLoopbackHttp)) === true;
    } catch {
      return false;
    }
  }

  function revoke(origin) {
    return recordDecision({ origin, decision: "revoke", sharedKeys: [], blockedKeys: [] });
  }

  function getAuditLog() {
    return Object.freeze([...auditLog]);
  }

  return Object.freeze({ recordDecision, isAllowed, revoke, getAuditLog });
}
