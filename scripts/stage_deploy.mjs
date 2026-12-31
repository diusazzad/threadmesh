/**
 * Stage 4 completely self-contained static deploy bundles under dist/<site>/.
 * Each bundle includes its own /shared/, /runtime/, Cloudflare _headers, and vercel.json
 * with Access-Control-Allow-Origin: * for real cross-origin Open Agentic Web federation.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const SITES = ["buyer-desk", "factory-peer", "mill-peer", "compliance-oracle"];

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

function copyDir(src, dst) {
  fs.cpSync(src, dst, { recursive: true, force: true });
}

if (fs.existsSync(DIST)) {
  fs.rmSync(DIST, { recursive: true, force: true });
}

for (const site of SITES) {
  const out = path.join(DIST, site);
  fs.mkdirSync(out, { recursive: true });
  copyDir(path.join(ROOT, "sites", site), out);
  copyDir(path.join(ROOT, "shared"), path.join(out, "shared"));
  copyDir(path.join(ROOT, "vendor", "runtime"), path.join(out, "runtime"));
  fs.writeFileSync(path.join(out, "_headers"), CF_HEADERS, "utf8");
  fs.writeFileSync(path.join(out, "vercel.json"), VERCEL_CONFIG, "utf8");
  console.log(`[stage] dist/${site}/ ready (self-contained + CORS *)`);
}
