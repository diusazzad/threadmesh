import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SITES = ["buyer-desk", "factory-peer", "mill-peer", "compliance-oracle"];
const MAX_BYTES = 5 * 1024 * 1024;
const ROOT = path.resolve(import.meta.dirname, "..");

function readJson(filePath) {
  const stat = fs.statSync(filePath);
  assert.ok(stat.size < MAX_BYTES, `${filePath} exceeds 5 MB conformance limit`);
  const raw = fs.readFileSync(filePath, "utf8");
  assert.doesNotMatch(raw, /TODO|<[A-Z_]{3,}>/, `Leftover placeholder in ${filePath}`);
  assert.doesNotMatch(raw, /(sk-[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,})/, `Secret leak in ${filePath}`);
  return JSON.parse(raw);
}

describe("4-origin OAW MVP 0.3 manifests & discovery artifacts", () => {
  for (const site of SITES) {
    it(`${site} publishes valid manifest, network JSON, links.json, MCP & .well-known docs`, () => {
      const dir = path.join(ROOT, "sites", site);
      const manifest = readJson(path.join(dir, "agent-manifest.json"));
      const links = readJson(path.join(dir, "links.json"));
      const mcp = readJson(path.join(dir, "agent-mcp.json"));
      const wkLink = readJson(path.join(dir, ".well-known", "nsdeploy.json"));
      const wkMcp = readJson(path.join(dir, ".well-known", "nsdeploy-agent.json"));

      assert.ok(Array.isArray(manifest.networks) && manifest.networks.length >= 1 && manifest.networks.length <= 20);
      assert.equal(manifest.peer_policy.mode, "closed");
      assert.equal(manifest.deployment.mode, "static");
      assert.equal(manifest.deployment.direct_byok, true);
      assert.deepEqual(wkMcp, mcp);
      assert.equal(wkLink.protocol, "nsdeploy-link/v1");

      const netMeta = manifest.networks[0];
      assert.ok(links.networks && Object.hasOwn(links.networks, netMeta.name));
      const network = readJson(path.join(dir, netMeta.hocon));
      const toolNames = network.tools.map((t) => t.name);
      assert.equal(new Set(toolNames).size, toolNames.length, "Duplicate tool names in network");
      assert.ok(toolNames.includes(netMeta.front_man), "front_man missing from network tools");

      for (const actionName of manifest.actions.agentTools) {
        assert.ok(toolNames.includes(`website_${actionName}`), `Missing website_${actionName} tool`);
      }
      for (const peerUrl of Object.values(links.networks[netMeta.name])) {
        assert.match(peerUrl, /^https:\/\//, `Peer link must use HTTPS: ${peerUrl}`);
      }
    });
  }

  it("buyer-desk references all 3 independent peer HTTPS origins in links.json and allowed_peers", () => {
    const manifest = readJson(path.join(ROOT, "sites", "buyer-desk", "agent-manifest.json"));
    const links = readJson(path.join(ROOT, "sites", "buyer-desk", "links.json"));
    const slots = links.networks.threadmesh_buyer;
    assert.deepEqual(Object.keys(slots).sort(), ["compliance", "factory", "mill"]);
    for (const url of Object.values(slots)) {
      const origin = new URL(url).origin;
      assert.ok(manifest.allowed_peers.includes(origin), `allowed_peers missing ${origin}`);
    }
  });

  it("ships valid parseable SME Factory Agentify Kit templates", () => {
    const kitDir = path.join(ROOT, "kit", "sme-factory-agentify-kit");
    const tplManifest = JSON.parse(fs.readFileSync(path.join(kitDir, "agent-manifest.template.json"), "utf8"));
    const tplNet = JSON.parse(fs.readFileSync(path.join(kitDir, "factory.network.template.json"), "utf8"));
    assert.equal(tplManifest.networks[0].name, "my_factory");
    assert.equal(tplNet.tools[0].name, "factory_desk");
  });
});
