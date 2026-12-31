import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createConsentStore } from "../shared/consentStore.js";

describe("consentStore.createConsentStore", () => {
  it("defaults to fail-closed (denied) and rejects non-function clock", () => {
    const store = createConsentStore();
    assert.equal(store.isAllowed("https://threadmesh-factory.pages.dev"), false);
    assert.throws(() => createConsentStore("not-a-fn"), TypeError);
  });

  it("grants per-origin HTTPS consent, records frozen audit entries, and isolates caller mutations", () => {
    const shared = ["rfq_id", "quantity"];
    const store = createConsentStore(() => "2027-01-01T00:00:00.000Z");
    store.recordDecision({
      origin: "https://threadmesh-factory.pages.dev",
      decision: "allow",
      sharedKeys: shared,
      blockedKeys: ["buyer_brand_identity"],
    });
    shared.push("mutated_key");

    assert.equal(store.isAllowed("https://threadmesh-factory.pages.dev"), true);
    assert.equal(store.isAllowed("https://threadmesh-mill.vercel.app"), false);

    const log = store.getAuditLog();
    assert.equal(log.length, 1);
    assert.deepEqual(log[0].sharedKeys, ["rfq_id", "quantity"]);
    assert.ok(Object.isFrozen(log) && Object.isFrozen(log[0]) && Object.isFrozen(log[0].sharedKeys));
  });

  it("supports explicit deny (flipping prior allow) and revoke", () => {
    const store = createConsentStore();
    store.recordDecision({ origin: "https://mill.example", decision: "allow", sharedKeys: ["gsm"] });
    store.recordDecision({ origin: "https://mill.example", decision: "deny" });
    assert.equal(store.isAllowed("https://mill.example"), false);

    store.recordDecision({ origin: "https://mill.example", decision: "allow" });
    store.revoke("https://mill.example");
    assert.equal(store.isAllowed("https://mill.example"), false);
    assert.equal(store.getAuditLog().at(-1).decision, "revoke");
  });

  it("preserves atomic audit invariant: invalid sharedKeys throws without granting consent", () => {
    const store = createConsentStore();
    assert.throws(
      () => store.recordDecision({ origin: "https://unlogged.example", decision: "allow", sharedKeys: null }),
      TypeError,
    );
    assert.throws(
      () => store.recordDecision({ origin: "https://unlogged.example", decision: "allow", sharedKeys: "secret" }),
      TypeError,
    );
    assert.equal(store.isAllowed("https://unlogged.example"), false);
    assert.equal(store.getAuditLog().length, 0);
  });

  it("rejects null params, insecure origins, embedded userinfo spoofing, and honors allowLoopbackHttp=false", () => {
    const store = createConsentStore();
    assert.throws(() => store.recordDecision(null), TypeError);
    assert.throws(() => store.revoke(null), TypeError);
    for (const bad of [
      "http://evil.example",
      "javascript:alert(1)",
      "data:text/html,hi",
      "file:///etc/passwd",
      "https://trusted.example@evil.example",
      "http://127.0.0.1.evil.com",
    ]) {
      assert.throws(() => store.recordDecision({ origin: bad, decision: "allow" }), TypeError, `Expected reject for ${bad}`);
    }
    assert.equal(store.isAllowed("https://evil.example"), false);

    store.recordDecision({ origin: "http://127.0.0.1:8080", decision: "allow" });
    assert.equal(store.isAllowed("http://127.0.0.1:8080"), true);

    const strictStore = createConsentStore(undefined, { allowLoopbackHttp: false });
    assert.throws(() => strictStore.recordDecision({ origin: "http://127.0.0.1:8080", decision: "allow" }), TypeError);
  });
});
