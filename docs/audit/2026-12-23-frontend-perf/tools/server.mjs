// 極簡靜態伺服器（只綁 127.0.0.1）：dist 優先、assets 疊層補本機資產；Range、gzip、ETag、可關快取、記 log。
import http from "node:http";
import { createReadStream, statSync, readFileSync } from "node:fs";
import { join, normalize, extname } from "node:path";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".geojson": "application/geo+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".wasm": "application/wasm", ".pmtiles": "application/octet-stream", ".bin": "application/octet-stream", ".txt": "text/plain" };
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".geojson", ".svg", ".txt", ".wasm", ".bin"]);
const gzCache = new Map(); // key: path|mtime|size

export function startServer({ port, roots, noCache = false, log = [] }) {
  const find = (rel) => {
    for (const root of roots) {
      const p = join(root, rel);
      try { const st = statSync(p); if (st.isFile()) return { p, st }; } catch { /* 下一個 root */ }
    }
    return null;
  };
  const server = http.createServer((req, res) => {
    const t = Date.now();
    let rel;
    try { rel = normalize(decodeURIComponent(req.url.split("?")[0])); } catch { rel = "/__bad"; }
    if (rel === "/") rel = "/index.html";
    const rec = (status, raw, sent, encoding = "identity", extra = {}) =>
      log.push({ t, method: req.method, path: rel, status, range: req.headers.range ?? null, raw, sent, encoding, ...extra });
    // 假 style 的 glyph：回空 protobuf（合成回應，非 app 資產）
    if (rel.startsWith("/__glyphs/")) {
      res.writeHead(200, { "content-type": "application/x-protobuf", "content-length": 0, "cache-control": "max-age=3600" });
      res.end(); rec(200, 0, 0, "identity", { synthetic: true }); return;
    }
    const hit = find(rel);
    if (!hit) { res.writeHead(404, { "content-type": "text/plain", "content-length": 9 }); res.end("not found"); rec(404, 0, 9); return; }
    const { p, st } = hit;
    const ext = extname(p).toLowerCase();
    const etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const headers = {
      "content-type": TYPES[ext] ?? "application/octet-stream",
      "accept-ranges": "bytes",
      "cache-control": noCache ? "no-store" : rel.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
      etag,
    };
    if (!noCache && req.headers["if-none-match"] === etag) { res.writeHead(304, headers); res.end(); rec(304, 0, 0); return; }
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (range && (range[1] || range[2])) {
      let start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]));
      let end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
      if (start >= st.size || start > end) { res.writeHead(416, { "content-range": `bytes */${st.size}` }); res.end(); rec(416, 0, 0); return; }
      const n = end - start + 1;
      res.writeHead(206, { ...headers, "content-range": `bytes ${start}-${end}/${st.size}`, "content-length": n });
      rec(206, n, n);
      if (req.method === "HEAD") return res.end();
      createReadStream(p, { start, end }).pipe(res); return;
    }
    if (COMPRESSIBLE.has(ext) && st.size > 1024 && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
      const key = `${p}|${st.mtimeMs}|${st.size}`;
      let gz = gzCache.get(key);
      if (!gz) { gz = gzipSync(readFileSync(p), { level: 6 }); gzCache.set(key, gz); }
      res.writeHead(200, { ...headers, "content-encoding": "gzip", "content-length": gz.length, vary: "accept-encoding" });
      rec(200, st.size, gz.length, "gzip");
      return res.end(req.method === "HEAD" ? undefined : gz);
    }
    res.writeHead(200, { ...headers, "content-length": st.size });
    rec(200, st.size, st.size);
    if (req.method === "HEAD") return res.end();
    createReadStream(p).pipe(res);
  });
  return new Promise((ok, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", () => ok({ server, log, url: `http://127.0.0.1:${port}` }));
  });
}

// 單獨啟動（人工檢查用）：node server.mjs <port> <root> [root2...]
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [port, ...roots] = process.argv.slice(2);
  startServer({ port: Number(port), roots }).then((s) => console.log("listening", s.url));
}
