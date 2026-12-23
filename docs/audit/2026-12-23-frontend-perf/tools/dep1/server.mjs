// 只綁 127.0.0.1 的靜態伺服器：Range、MIME，加上 PMTiles → 標準 z/x/y 端點（載法 b）。
// 單獨啟動：node server.mjs <port 43320–43329>
import http from "node:http"; import { readFileSync, statSync, existsSync } from "node:fs";
import { join, normalize, extname, dirname, sep } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { PMTiles } from "./vendor/pmtiles.js";
const ROOT = dirname(fileURLToPath(import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".pmtiles": "application/octet-stream" };
const archives = new Map();
const archive = (name) => {
  if (archives.has(name)) return archives.get(name);
  const p = join(ROOT, "assets", `${name}.pmtiles`); if (!existsSync(p)) return null;
  const b = readFileSync(p), a = new PMTiles({ getKey: () => name, getBytes: async (o, l) => ({ data: b.buffer.slice(b.byteOffset + o, b.byteOffset + o + l) }) });
  archives.set(name, a); return a;
};
export function startServer(port) {
  const log = [];
  const server = http.createServer(async (req, res) => {
    const send = (status, headers, body) => { log.push([status, req.url, req.headers.range ?? ""]); res.writeHead(status, { "cache-control": "no-store", "access-control-allow-origin": "*", ...headers, "content-length": body?.length ?? 0 }); res.end(req.method === "HEAD" ? undefined : body); };
    try {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname); let m;
      if ((m = /^\/tiles\/(\w+)\.json$/.exec(path)) && archive(m[1])) {
        const h = await archive(m[1]).getHeader(), meta = await archive(m[1]).getMetadata();
        return send(200, { "content-type": "application/json" }, Buffer.from(JSON.stringify({ tilejson: "3.0.0", tiles: [`http://${req.headers.host}/tiles/${m[1]}/{z}/{x}/{y}.mvt`], minzoom: h.minZoom, maxzoom: h.maxZoom, bounds: [h.minLon, h.minLat, h.maxLon, h.maxLat], vector_layers: meta.vector_layers })));
      }
      if ((m = /^\/tiles\/(\w+)\/(\d+)\/(\d+)\/(\d+)\.mvt$/.exec(path)) && archive(m[1])) {
        const t = await archive(m[1]).getZxy(+m[2], +m[3], +m[4]);
        return t ? send(200, { "content-type": "application/vnd.mapbox-vector-tile" }, Buffer.from(t.data)) : send(204, {}, null);
      }
      const p = normalize(join(ROOT, path === "/" ? "index.html" : path));
      if (!p.startsWith(ROOT + sep) || !existsSync(p) || !statSync(p).isFile()) return send(404, { "content-type": "text/plain" }, Buffer.from("not found"));
      const b = readFileSync(p), type = TYPES[extname(p)] ?? "application/octet-stream", r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
      if (r) {
        const s = +r[1], e = Math.min(r[2] ? +r[2] : b.length - 1, b.length - 1);
        if (s > e) return send(416, { "content-range": `bytes */${b.length}` }, null);
        return send(206, { "content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${s}-${e}/${b.length}` }, b.subarray(s, e + 1));
      }
      send(200, { "content-type": type, "accept-ranges": "bytes" }, b);
    } catch (e) { if (!res.headersSent) send(500, { "content-type": "text/plain" }, Buffer.from(String(e))); else res.end(); }
  });
  return new Promise((ok, no) => { server.once("error", no); server.listen(port, "127.0.0.1", () => ok({ server, log, url: `http://127.0.0.1:${port}` })); });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) startServer(Number(process.argv[2] ?? 43320)).then((s) => console.log("listening", s.url));
