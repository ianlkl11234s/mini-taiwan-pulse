// Node 層因果測試：不開瀏覽器、不碰授權檢查。
// 用「真的」mapbox-pmtiles 1.0.56 dist＋真的 mapbox-gl UMD 取得 VectorTileSource，
// 再接上從 mapbox-gl-dev.js 抽出的 transformRequest／Actor 原文（只把 serialize 等工具換成直通），
// 看 loadVectorTile 走到哪一步、callback 有沒有被叫。
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { MessageChannel } from "node:worker_threads";
import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url";
const W = join(dirname(fileURLToPath(import.meta.url)), ".."); const require = createRequire(import.meta.url);
const v = process.argv[2]; const dir = join(W, "pkgs", `mapbox-gl-${v}`, "dist");
const src = readFileSync(join(dir, "mapbox-gl-dev.js"), "utf8").split("\n");
const block = (re) => { const i = src.findIndex((l) => re.test(l)); if (i < 0) return null; const ind = /^\s*/.exec(src[i])[0]; let j = i + 1; while (!src[j].startsWith(ind + "}")) j++; return src.slice(i, j + 1).join("\n"); };
const out = { version: v };
const strip = (x) => (typeof x === "function" ? undefined : !x || typeof x !== "object" || ArrayBuffer.isView(x) ? x : Array.isArray(x) ? x.map(strip) : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, strip(y)])));
// ── 最小瀏覽器外殼：只為了讓 UMD 能載入 ──
const el = () => new Proxy(function () {}, { get: (t, k) => (k === "style" ? {} : k === Symbol.toPrimitive ? () => "" : k === "relList" ? { supports: () => false } : el()), apply: () => el(), set: () => true });
const def = (k, val) => Object.defineProperty(globalThis, k, { value: val, configurable: true, writable: true });
def("window", globalThis); def("self", globalThis); def("location", new URL("http://127.0.0.1/")); def("devicePixelRatio", 1);
def("document", { createElement: () => el(), documentElement: { style: {} }, head: el(), currentScript: { src: "http://127.0.0.1/x.js" }, baseURI: "http://127.0.0.1/", addEventListener() {} });
for (const k of ["HTMLImageElement", "HTMLCanvasElement", "HTMLVideoElement", "HTMLElement", "ImageData", "ImageBitmap", "WebGL2RenderingContext", "Image", "CanvasRenderingContext2D", "OffscreenCanvas"]) if (!(k in globalThis)) def(k, class {});
let gl;
try { gl = require(join(dir, "mapbox-gl.js")); gl = gl.default ?? gl; } catch (e) { out.umdLoad = String(e).slice(0, 200); }
out.getSourceType = typeof gl?.Style?.getSourceType; out.setSourceType = typeof gl?.Style?.setSourceType; out.addTileProvider = typeof gl?.addTileProvider;
globalThis.__gl = gl; mkdirSync(join(W, "tmp"), { recursive: true });
const patched = join(W, "tmp", "mp.mjs"); writeFileSync(patched, readFileSync(join(W, "repro/vendor/mapbox-pmtiles.js"), "utf8").replace('import mapboxgl from "mapbox-gl";', "const mapboxgl = globalThis.__gl;"));
let S; try { S = (await import(patched)).PmTilesSource; out.moduleImport = "ok"; } catch (e) { out.moduleImport = String(e).slice(0, 200); }
if (S) {
  const trText = block(/^  (async )?transformRequest\(url/).replace(/^\s*/, ""); const TR = new Function("__async", `return class { ${trText} }`)((self, _a, gen) => new Promise((ok, no) => { const it = gen.call(self); const step = (r) => (r.done ? ok(r.value) : Promise.resolve(r.value).then((x) => step(it.next(x)), no)); step(it.next()); }));
  const rm = new TR(); rm.normalizeTileURL = (u) => u; const isP = rm.transformRequest("x", "Tile"); out.transformRequestReturns = isP instanceof Promise ? "Promise" : "object";
  const actorText = block(/^class Actor \{/);
  const Actor = new Function("Scheduler", "bindAll", "isWorker", "serialize", "deserialize", "deserialize$1", "assert", "DEFAULT_METADATA", `${actorText}\nreturn Actor;`)(class { add(f) { f(); } remove() {} }, (n, o) => n.forEach((k) => (o[k] = o[k].bind(o))), () => false, strip, (x) => x, (x) => x, () => {}, { type: "message" });
  const mk = (port) => ({ postMessage: (m) => port.postMessage(structuredClone(m)), addEventListener: (_t, f) => port.on("message", (data) => f({ data })), removeEventListener() {} });
  globalThis.devicePixelRatio ??= 1; const ad = join(W, "tmp", "ad.mjs"); writeFileSync(ad, readFileSync(join(W, "repro/adapter-fixed.js"), "utf8").replace("./vendor/mapbox-pmtiles.js", "./mp.mjs")); const Fixed = (await import(ad)).FixedPmTilesSource;
  // adapter＝repro/adapter-fixed.js 實際檔案。前三種情境：現行套件原樣／只補 transformRequest／兩處都補
  for (const scene of ["asis", "fix-request", "fix-both", "adapter"]) {
    const { port1, port2 } = new MessageChannel(); let workerGot = 0;
    new Actor(mk(port2), { loadTile(_map, params, done) { workerGot++; const r = { bytes: params.data?.rawData?.byteLength ?? null }; if (done) done(null, r); return r; } }, null);
    const main = new Actor(mk(port1), {}, 1); let actor = main;
    if (scene === "fix-both" && main.sendCancelable) actor = { send: (t, d, cb) => ({ cancel() {}, p: main.send(t, d).then((r) => cb(null, r), (e) => cb(e)) }) };
    let reqm = rm; if (scene.startsWith("fix")) reqm = { normalizeTileURL: (u) => u, transformRequest: (u) => ({ url: u }) };
    const bytes = readFileSync(join(W, "repro/assets/water_reservoirs.pmtiles"));
    const real = new (scene === "adapter" ? Fixed : S)("t", { url: "http://127.0.0.1/a.pmtiles" }, { getActor: () => actor }, null);
    real._instance.source = { getKey: () => "http://127.0.0.1/a.pmtiles", getBytes: async (o, l) => ({ data: bytes.buffer.slice(bytes.byteOffset + o, bytes.byteOffset + o + l) }) };
    let loaded = 0; real.map = { _requestManager: reqm, painter: {}, _refreshExpiredTiles: false }; real._tileWorkers ??= {};
    const tile = { uid: 1, state: "loading", tileZoom: 10, tileID: { overscaledZ: 10, overscaleFactor: () => 1, canonical: { z: 10, x: 857, y: 438, url: (t) => t[0].replace("{z}", 10).replace("{x}", 857).replace("{y}", 438) } }, loadVectorData: () => { loaded++; }, setExpiryData() {} };
    const res = await new Promise((ok) => { let called = false; const t = setTimeout(() => ok("callback 3 秒內沒被呼叫"), 3000); try { real.loadVectorTile(tile, (e) => { if (called) return; called = true; clearTimeout(t); ok(e ? `callback(error): ${String(e).slice(0, 120)}` : "callback(ok)"); }); } catch (e) { clearTimeout(t); ok(`同步丟錯 ${String(e).slice(0, 120)}`); } });
    out[scene] = { callback: res, workerGotLoadTile: workerGot, loadVectorData: loaded };
    port1.close(); port2.close();
  }
}
console.log(JSON.stringify(out, null, 1)); process.exit(0);
