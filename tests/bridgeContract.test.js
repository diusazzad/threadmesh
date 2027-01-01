import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITES = ["buyer-desk", "factory-peer", "mill-peer", "compliance-oracle"];
const PRIVATE_KEYS = [
  "worker_payroll",
  "rival_buyers",
  "internal_margin_pct",
  "raw_yarn_supplier_costs",
  "chemical_recipe_id",
  "buyer_brand_identity",
  "retail_markup",
  "visitor_api_key",
];

function collectKeys(value, out = new Set()) {
  if (!value || typeof value !== "object") return out;
  for (const [k, v] of Object.entries(value)) {
    out.add(k);
    collectKeys(v, out);
  }
  return out;
}

describe("OAW action bridges & production staging hygiene", () => {
  for (const site of SITES) {
    it(`${site} ships action-bridge.html, bridge/agent-manifest.json, and DOM-free bridge-actions.js`, () => {
      const siteDir = path.join(ROOT, "sites", site);
      const manifest = JSON.parse(fs.readFileSync(path.join(siteDir, "agent-manifest.json"), "utf8"));
      const bridgeDir = path.join(siteDir, "bridge");
      const html = fs.readFileSync(path.join(bridgeDir, "action-bridge.html"), "utf8");
      const bridgeManifest = JSON.parse(fs.readFileSync(path.join(bridgeDir, "agent-manifest.json"), "utf8"));

      assert.match(html, /\.\.\/runtime\/action-bridge\.js/);
      assert.equal(bridgeManifest.networks[0].name, manifest.networks[0].name);
      assert.equal(bridgeManifest.actions.version, 1);
      assert.equal(bridgeManifest.actions.module, "./bridge-actions.js");
      assert.ok(fs.existsSync(path.join(bridgeDir, "bridge-actions.js")));
    });
  }

  it("buyer-desk source clears linking.imports per OAW linking spec", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "sites", "buyer-desk", "agent-manifest.json"), "utf8"));
    assert.deepEqual(manifest.linking.imports, []);
  });

  it("staged production bundles strip loopback allowed_peers and execute read-only bridge actions without DOM or private leaks", async () => {
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), "threadmesh-stage-"));
    try {
      execFileSync(process.execPath, [path.join(ROOT, "scripts", "stage_deploy.mjs"), "--out", tmpDist], { stdio: "pipe" });
      const buyerManifest = JSON.parse(fs.readFileSync(path.join(tmpDist, "buyer-desk", "agent-manifest.json"), "utf8"));
      for (const peer of buyerManifest.allowed_peers) {
        assert.match(peer, /^https:\/\//, `Production allowed_peers must be HTTPS only: ${peer}`);
      }
      assert.doesNotMatch(
        fs.readFileSync(path.join(tmpDist, "buyer-desk", "_headers"), "utf8"),
        /X-Frame-Options/i,
        "Must not block iframe framing for action-bridge.html",
      );

      for (const site of SITES) {
        const siteManifest = JSON.parse(fs.readFileSync(path.join(tmpDist, site, "agent-manifest.json"), "utf8"));
        const modUrl = pathToFileURL(path.join(tmpDist, site, "bridge", "bridge-actions.js")).href;
        const mod = await import(`${modUrl}?t=${Date.now()}`);
        assert.equal(typeof mod.registerActions, "function");

        const registered = [];
        mod.registerActions({ register: (def) => registered.push(def) });
        assert.deepEqual(
          registered.map((r) => r.name).sort(),
          [...siteManifest.actions.agentTools].sort(),
        );
        for (const action of registered) {
          assert.equal(action.effect, "read");
          assert.equal(action.availability, "bridge");
          assert.deepEqual(action.callerOrigins, ["*"]);
        }

        const sampleOutputs = registered.map((action) => {
          if (action.name === "run_scenario_evaluation") return action.execute({ scenarioId: "scenario_c_blocked" });
          if (action.name === "evaluate_dpp_compliance") {
            return action.execute({
              euDppRequired: true,
              dppFields: { sku: "NK-POLO-180", originCountry: "BD", fiberComposition: "100% Organic Cotton", tier1FactoryId: "SYNTH-GZ-01", tier2MillId: "SYNTH-NR-02", careAndDisposalGuide: "Cold wash" },
              oekoTexCert: { valid: true, expiresAt: "2027-12-31", certId: "OT-SYNTH-100" },
              etpStatus: "active",
              safetyAuditValid: true,
              asOfDate: "2027-01-01",
            });
          }
          return action.execute({});
        });
        for (const out of sampleOutputs) {
          const keys = collectKeys(out);
          for (const priv of PRIVATE_KEYS) {
            assert.ok(!keys.has(priv), `${site} bridge leaked key: ${priv}`);
          }
          const serialized = JSON.stringify(out);
          for (const secretVal of ["sk-demo-never-leaves-tab", "NordicStyle_Rival", "NordicKnit AB", "92000", "RECIPE-PRIVATE-884"]) {
            assert.ok(!serialized.includes(secretVal), `${site} leaked private value: ${secretVal}`);
          }
        }
      }
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });
});
