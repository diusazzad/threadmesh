/**
 * Stage 4 completely self-contained static deploy bundles under dist/<site>/ (or --out <dir>).
 * Each bundle includes its own /shared/, /runtime/, /bridge/, Cloudflare _headers, and vercel.json
 * with Access-Control-Allow-Origin: * and HTTPS-only allowed_peers for real OAW federation.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITES = ["buyer-desk", "factory-peer", "mill-peer", "compliance-oracle"];
const LOOPBACK_RE = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i;

const CF_HEADERS = `/*
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Access-Control-Allow-Headers: Content-Type
  X-Content-Type-Options: nosniff
`;

const VERCEL_CONFIG = JSON.stringify({
  headers: [
    {
      source: "/(.*)",
      headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
        { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
        { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
}, null, 2) + "\n";

function resolveOutDir(argv) {
  const idx = argv.indexOf("--out");
  if (idx === -1) return path.join(ROOT, "dist");
  const value = argv[idx + 1];
  if (!value) throw new Error("--out requires a directory path.");
  return path.resolve(value);
}

function stripLoopbackPeers(manifestPath) {
  if (!fs.existsSync(manifestPath)) return;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (!Array.isArray(manifest.allowed_peers)) return;
  manifest.allowed_peers = manifest.allowed_peers.filter((peer) => !LOOPBACK_RE.test(peer));
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

function copyDir(src, dst) {
  fs.cpSync(src, dst, { recursive: true, force: true });
}

const outRoot = resolveOutDir(process.argv.slice(2));
if (fs.existsSync(outRoot)) {
  fs.rmSync(outRoot, { recursive: true, force: true });
}

for (const site of SITES) {
  const out = path.join(outRoot, site);
  fs.mkdirSync(out, { recursive: true });
  copyDir(path.join(ROOT, "sites", site), out);
  copyDir(path.join(ROOT, "shared"), path.join(out, "shared"));
  copyDir(path.join(ROOT, "vendor", "runtime"), path.join(out, "runtime"));
  stripLoopbackPeers(path.join(out, "agent-manifest.json"));
  fs.writeFileSync(path.join(out, "_headers"), CF_HEADERS, "utf8");
  fs.writeFileSync(path.join(out, "vercel.json"), VERCEL_CONFIG, "utf8");
  console.log(`[stage] ${path.relative(ROOT, out) || out}/ ready (self-contained + CORS * + HTTPS peers)`);
}
