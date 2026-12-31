/**
 * Local 4-origin static HTTP server for testing real cross-origin CORS, Consent Cards,
 * and sly_data boundaries across ports 8081 (buyer), 8082 (factory), 8083 (mill), 8084 (oracle).
 * Zero external dependencies — Node >= 22 built-in http/fs/path.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

const ORIGINS = [
  { name: "buyer-desk", port: 8081, dir: path.join(ROOT, "sites", "buyer-desk") },
  { name: "factory-peer", port: 8082, dir: path.join(ROOT, "sites", "factory-peer") },
  { name: "mill-peer", port: 8083, dir: path.join(ROOT, "sites", "mill-peer") },
  { name: "compliance-oracle", port: 8084, dir: path.join(ROOT, "sites", "compliance-oracle") },
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

function isContainedPath(rootDir, candidate) {
  const realRoot = fs.realpathSync(rootDir);
  const realTarget = fs.realpathSync(candidate);
  const rel = path.relative(realRoot, realTarget);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function resolveSafeFile(baseDir, reqPath) {
  const decoded = decodeURIComponent(String(reqPath || "/").split("?")[0]);
  if (decoded.includes("\0") || decoded.includes("\\")) return null;

  let mountRoot = baseDir;
  let subPath = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  if (decoded.startsWith("/shared/")) {
    mountRoot = path.join(ROOT, "shared");
    subPath = decoded.slice("/shared/".length);
  } else if (decoded.startsWith("/runtime/")) {
    mountRoot = path.join(ROOT, "vendor", "runtime");
    subPath = decoded.slice("/runtime/".length);
  }

  const candidate = path.resolve(mountRoot, subPath);
  const rel = path.relative(mountRoot, candidate);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) return null;
  return isContainedPath(mountRoot, candidate) ? candidate : null;
}

function sendCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function startOrigin(cfg) {
  const server = http.createServer((req, res) => {
    sendCorsHeaders(res);
    if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain" });
      res.end("Method Not Allowed");
      return;
    }
    let filePath = null;
    try {
      filePath = resolveSafeFile(cfg.dir, req.url || "/");
    } catch {
      filePath = null;
    }
    if (!filePath) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    if (req.method === "HEAD") { res.end(); return; }
    const stream = fs.createReadStream(filePath);
    stream.on("error", () => { if (!res.headersSent) res.writeHead(500); res.end(); });
    stream.pipe(res);
  });

  server.listen(cfg.port, "127.0.0.1", () => {
    console.log(`[ThreadMesh] ${cfg.name.padEnd(18)} -> http://127.0.0.1:${cfg.port}/`);
  });
  return server;
}

for (const origin of ORIGINS) startOrigin(origin);
