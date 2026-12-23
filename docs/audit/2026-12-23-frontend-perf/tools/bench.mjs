// 離線 production-build 瀏覽器效能 bench。用法見 ../out/README.md。
import { chromium } from "playwright-core";
import { mkdirSync, appendFileSync, writeFileSync, existsSync, rmSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import os from "node:os";
import { startServer } from "./server.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W2 = resolve(HERE, "..");

// ── CLI ──
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (n) => argv.includes(`--${n}`);
const variants = opt("variants", `base=${W2}/dist-base`).split(",").map((s) => {
  const [name, dir] = s.split("=");
  if (!existsSync(join(dir, "index.html"))) throw new Error(`variant ${name}: ${dir} 沒有 index.html`);
  return { name, dir: resolve(dir) };
});
const scenarios = opt("scenarios", "S1,S2,S2p,S3,S4").split(",");
const iters = Number(opt("iters", "5"));
const warmups = Number(opt("warmup", "1"));
const deadline = opt("deadline") ? Date.parse(opt("deadline")) : Infinity;
if (Number.isNaN(deadline)) throw new Error("--deadline 需為 ISO 時間");
const maxSeconds = Number(opt("max-seconds", "0"));
const stopAt = Math.min(deadline, maxSeconds ? Date.now() + maxSeconds * 1000 : Infinity);
const outDir = resolve(opt("out", join(W2, "out")));
const portBase = Number(opt("port-base", "43310"));
const runTimeout = Number(opt("run-timeout", "180")) * 1000;
const S4_TOWNS_N = Number(opt("towns", "5"));
const NET = { none: null,
  "4g": { latency: 60, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 },
  slow4g: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 } };
const netName = opt("net", "none");
if (!(netName in NET)) throw new Error(`--net 只接受 ${Object.keys(NET).join("/")}`);
const townSet = opt("town-set", "cross");
if (!["cross", "same"].includes(townSet)) throw new Error("--town-set 只接受 cross/same");
/** csv 的 scenario 欄：S4、S4same、S4@4g、S4r@slow4g */
const label = (sc) => !sc.startsWith("S4") ? sc : `${sc}${sc === "S4" && townSet === "same" ? "same" : ""}${netName === "none" ? "" : `@${netName}`}`;
async function setNet(b, on) {
  if (netName === "none") return;
  await b.cdp.send("Network.emulateNetworkConditions", { offline: false, ...(on ? NET[netName] : { latency: 0, downloadThroughput: -1, uploadThroughput: -1 }) });
}
const runTs = new Date().toISOString().replace(/[:.]/g, "-");
const runDir = join(outDir, "runs", runTs);
mkdirSync(runDir, { recursive: true });
const csv = join(outDir, "samples.csv");
if (!existsSync(csv)) writeFileSync(csv, "run_ts,variant,scenario,cache,iter,metric,value,unit,load1\n");

const CHROME = opt("chrome", `${os.homedir()}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`);

const FAKE_STYLE = (origin) => JSON.stringify({
  version: 8, name: "bench-offline", sources: {},
  glyphs: `${origin}/__glyphs/{fontstack}/{range}.pbf`,
  layers: [{ id: "background", type: "background", paint: { "background-color": "#0b0f14" } }],
});

const TW = "lng=120.9&lat=23.7&z=7.4";
const TOWNS = [["松山區", 121.5775, 25.05, 12.5], ["埔里鎮", 120.967, 23.964, 11], ["萬榮鄉", 121.33, 23.7, 10], ["池上鄉", 121.22, 23.12, 11], ["芳苑鄉", 120.335, 23.96, 11.5]];
/** 同縣市組：高雄五區，座標取 town_profiles 的 bbox 中心（點不到時在 bbox 內試其他點） */
function sameCountyTowns(dist) {
  const towns = Object.values(JSON.parse(readFileSync(join(dist, "geo/h3_territory/town_profiles_20261222.json"), "utf8")).towns);
  return ["鹽埕區", "鼓山區", "左營區", "楠梓區", "三民區"].map((n) => {
    const t = towns.find((x) => x.co === "高雄市" && x.tw === n);
    const [a, b, c, d] = t.bbox;
    return [n, (a + c) / 2, (b + d) / 2, 12.3, t.bbox];
  });
}
const ZHONGSHAN = ["中山區", 121.533, 25.064, 13];
const LAYERS = {
  S2: { key: "tourHotels", label: "旅宿", sources: ["tour-hotels"], file: "tourism/hotels_national.geojson" },
  S2p: { key: "waterFloodExtreme", label: "淹水潛勢", sources: ["water-flood-extreme", "water-flood-extreme-points"], file: "geo/water_flood_650mm_24hr.pmtiles" },
};
const S6_KEYS = opt("s6-layers", "tourHotels,waterFloodExtreme,busStationsIntercity,bikeStations,cyclingRoutes,waterBasins,convenienceStores,activeFaults,fireStations,airports");

const assetRoot = join(HERE, "assets");
const fileInfo = (rel, dist) => {
  for (const r of [dist, assetRoot]) {
    const p = join(r, rel);
    if (existsSync(p)) return { file: rel, bytes: statSync(p).size, sha256: createHash("sha256").update(readFileSync(p)).digest("hex") };
  }
  return { file: rel, missing: true };
};

/** Chrome 剛關時子程序可能還在寫 profile：重試，刪不掉就留著，不讓整批量測中斷 */
const rmProfile = (p) => { try { rmSync(p, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch (e) { console.log("profile 沒刪掉", p, e.code); } };

// ── 頁面內工具 ──
function initScript() {
  // app 沒設 Supabase 時的 stub 只有 from／rpc，沒有 auth，啟動會丟錯（「地圖無法啟動」）。
  // 不改 app、不改 dist：在瀏覽器端替「有 from 與 rpc、自己沒有 auth」的物件補一個未登入的 auth。所有 variant 相同。
  const no = () => Promise.resolve({ data: { session: null, user: null }, error: null });
  const fakeAuth = { getSession: no, getUser: no, refreshSession: no, signOut: no, signInWithOAuth: no, signInWithOtp: no, exchangeCodeForSession: no,
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) };
  Object.defineProperty(Object.prototype, "auth", { configurable: true,
    get() { return typeof this.from === "function" && typeof this.rpc === "function" ? fakeAuth : undefined; },
    set(v) { Object.defineProperty(this, "auth", { value: v, writable: true, enumerable: true, configurable: true }); } });
  window.__bench = { long: [], frames: null };
  performance.setResourceTimingBufferSize?.(20000);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__bench.long.push({ start: e.startTime, dur: e.duration }); })
      .observe({ type: "longtask", buffered: true });
  } catch { /* 不支援就留空 */ }
  window.__bench.startFrames = () => {
    const f = []; window.__bench.frames = f; let last;
    const tick = (t) => { if (window.__bench.frames !== f) return; if (last !== undefined) f.push(t - last); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  window.__bench.stopFrames = () => { const f = window.__bench.frames || []; window.__bench.frames = null; return f.slice(); };
}

/** 頁面內：從按下「開啟」起，逐幀記六角格填色、鏡頭與格子是否出現（TERR-15 地圖二次更新檢查） */
function watchHex() {
  const m = window.__map, L = "townprofile-fill";
  if (window.__hexWatch) window.__hexWatch.stop = true;
  const w = window.__hexWatch = { stop: false, colors: [], moves: 0, n: 0, last: performance.now(), events: [] };
  const t0 = performance.now();
  const hit = (k) => { w.last = performance.now(); if (w.events.length < 200) w.events.push([Math.round(w.last - t0), k]); };
  const ms = () => { w.moves++; hit("movestart"); }, me = () => hit("moveend");
  m.on("movestart", ms); m.on("moveend", me);
  let op;
  const tick = () => {
    if (w.stop) { m.off("movestart", ms); m.off("moveend", me); return; }
    if (m.getLayer(L)) {
      const o = JSON.stringify(m.getPaintProperty(L, "fill-opacity")), c = JSON.stringify(m.getPaintProperty(L, "fill-color"));
      if (o !== op) { op = o; hit("opacity"); }
      if (o !== "0" && c !== w.colors.at(-1)) { w.colors.push(c); hit("color"); }
      if (!w.n && o !== "0" && !m.isMoving()) { w.n = m.queryRenderedFeatures({ layers: [L] }).length; if (w.n) hit("features"); }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const now = (page) => page.evaluate(() => performance.now());
/** 條件成立時回傳 performance.now()（rAF 輪詢，不用固定 sleep） */
const until = async (page, fn, arg, timeout = 60000) =>
  (await page.waitForFunction(`(() => { const r = (${fn})(${JSON.stringify(arg ?? null)}); return r ? { t: performance.now(), r } : null; })()`, null, { polling: "raf", timeout })).jsonValue();

const appReady = () => {
  const m = window.__map;
  return !!m && !document.querySelector(".boot-screen") && m.isStyleLoaded() && !!document.querySelector("svg.lucide-hexagon");
};
const layerDrawn = (sources) => {
  const m = window.__map; if (!m) return null;
  const style = m.getStyle();
  const present = sources.filter((s) => style.sources[s]);
  if (!present.length || !present.every((s) => m.isSourceLoaded(s))) return null;
  const ids = style.layers.filter((l) => present.includes(l.source) && m.getLayoutProperty(l.id, "visibility") !== "none").map((l) => l.id);
  if (!ids.length) return null;
  const n = m.queryRenderedFeatures({ layers: ids }).length;
  return n > 0 ? { rendered: n, layerIds: ids } : null;
};
const mapStill = () => { const m = window.__map; return !!m && !m.isMoving() && m.areTilesLoaded(); };

// ── 單次瀏覽器 ──
async function openBrowser(origin, tag) {
  const profile = join(W2, "profile", `${runTs}-${tag}`);
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: CHROME, headless: true,
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "zh-TW", timezoneId: "Asia/Taipei",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl",
      "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "--disable-background-networking"],
  });
  await ctx.addInitScript(initScript);
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const env = { external: {}, styleServed: 0, console: [], pageErrors: [] };
  page.on("pageerror", (e) => env.pageErrors.push(String(e).slice(0, 300)));
  page.on("console", (m) => { if (m.type() === "error" && env.console.length < 60) env.console.push(m.text().slice(0, 300)); });
  ctx.on("request", (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.hostname !== "127.0.0.1") env.external[u.hostname] = (env.external[u.hostname] ?? 0) + 1; });
  // 只攔 https／wss（不用 page.route：它會停用 HTTP cache，暖載入就量不到）
  const cdp = await ctx.newCDPSession(page);
  cdp.on("Fetch.requestPaused", async ({ requestId, request }) => {
    try {
      if (/^https:\/\/api\.mapbox\.com\/styles\/v1\/[^/]+\/[^/?]+(\?|$)/.test(request.url)) {
        env.styleServed++;
        await cdp.send("Fetch.fulfillRequest", { requestId, responseCode: 200,
          responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }],
          body: Buffer.from(FAKE_STYLE(origin)).toString("base64") });
      } else await cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
    } catch { /* 頁面已關 */ }
  });
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "https://*" }] });
  await cdp.send("Performance.enable");
  await cdp.send("Network.enable");
  const inflight = new Set();
  page.on("request", (r) => inflight.add(r));
  for (const ev of ["requestfinished", "requestfailed"]) page.on(ev, (r) => inflight.delete(r));
  return { ctx, page, cdp, env, profile, inflight };
}

async function snapshot(b) {
  await b.cdp.send("HeapProfiler.collectGarbage");
  const heap = await b.cdp.send("Runtime.getHeapUsage");
  const perf = Object.fromEntries((await b.cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const map = await b.page.evaluate(() => {
    const m = window.__map; if (!m) return {};
    const s = m.getStyle(); return { sources: Object.keys(s.sources).length, layers: s.layers.length };
  });
  return { heap_mb: heap.usedSize / 1048576, dom_nodes: perf.Nodes, listeners: perf.JSEventListeners, ...map };
}

/** 伺服器 log 連續 quiet ms 沒有新請求（只用來讓請求量統計收尾，不算進時間指標） */
async function netQuiet(log, quiet = 1500, cap = 12000) {
  const t0 = Date.now();
  let n = log.length, since = Date.now();
  while (Date.now() - t0 < cap) {
    await new Promise((r) => setTimeout(r, 100));
    if (log.length !== n) { n = log.length; since = Date.now(); }
    else if (Date.now() - since >= quiet) return;
  }
}

const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]; };

function recorder(variant, scenario, iter, log) {
  const rec = { variant, scenario, iter, samples: [], raw: {} };
  rec.add = (cache, metric, value, unit) => {
    if (value === null || value === undefined) value = "";
    else if (typeof value === "number") value = Math.round(value * 100) / 100;
    rec.samples.push({ cache, metric, value, unit });
    appendFileSync(csv, [runTs, variant, scenario, cache, iter === 0 ? "warmup" : iter, metric, value, unit, os.loadavg()[0].toFixed(1)].join(",") + "\n");
  };
  rec.frames = (cache, name, frames) => {
    rec.raw[`${cache}:${name}_frames_ms`] = frames;
    rec.add(cache, `${name}_frames`, frames.length, "count");
    rec.add(cache, `${name}_frame_p50`, pct(frames, 50), "ms");
    rec.add(cache, `${name}_frame_p95`, pct(frames, 95), "ms");
    rec.add(cache, `${name}_frames_over_50ms`, frames.filter((f) => f > 50).length, "count");
  };
  let mark = 0;
  rec.mark = () => { mark = log.length; };
  rec.net = (cache, prefix = "") => {
    const part = log.slice(mark);
    rec.raw[`${cache}:${prefix}requests`] = part;
    rec.add(cache, `${prefix}requests`, part.length, "count");
    rec.add(cache, `${prefix}raw_bytes`, part.reduce((s, r) => s + r.raw, 0), "B");
    rec.add(cache, `${prefix}sent_bytes`, part.reduce((s, r) => s + r.sent, 0), "B");
    rec.add(cache, `${prefix}http_404`, part.filter((r) => r.status === 404).length, "count");
  };
  return rec;
}

async function finishStats(b, rec, cache) {
  const snap = await snapshot(b);
  rec.add(cache, "heap_used", snap.heap_mb, "MB");
  rec.add(cache, "gpu_memory", null, "MB");
  rec.add(cache, "dom_nodes", snap.dom_nodes, "count");
  rec.add(cache, "js_event_listeners", snap.listeners, "count");
  rec.add(cache, "map_sources", snap.sources, "count");
  rec.add(cache, "map_layers", snap.layers, "count");
  const long = await b.page.evaluate(() => window.__bench.long);
  rec.raw[`${cache}:longtasks`] = long;
  rec.add(cache, "longtask_count", long.length, "count");
  rec.add(cache, "longtask_total", long.reduce((s, l) => s + l.dur, 0), "ms");
  rec.add(cache, "longtask_max", long.length ? Math.max(...long.map((l) => l.dur)) : 0, "ms");
}

async function boot(b, url, rec, cache, reload = false) {
  if (reload) await b.page.reload({ waitUntil: "commit" }); else await b.page.goto(url, { waitUntil: "commit" });
  const style = await until(b.page, () => !!window.__map, null);
  const ready = await until(b.page, appReady, null);
  rec.add(cache, "map_load_ms", style.t, "ms");
  rec.add(cache, "app_ready_ms", ready.t, "ms");
}

async function dragFrames(b, steps = 180) {
  const { page } = b;
  const c0 = await page.evaluate(() => window.__map.getCenter().toArray());
  await page.mouse.move(420, 450);
  await page.evaluate(() => window.__bench.startFrames());
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2 * 2; // 固定軌跡：兩圈
    await page.mouse.move(420 + Math.sin(a) * 180, 450 + (1 - Math.cos(a)) * 110 + i * 0.3);
    await page.waitForTimeout(16); // 輸入節奏（不是完成條件）
  }
  await page.mouse.up();
  await until(page, () => !window.__map.isMoving(), null);
  const frames = await page.evaluate(() => window.__bench.stopFrames());
  const c1 = await page.evaluate(() => window.__map.getCenter().toArray());
  return { frames, moved: Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) };
}

async function openSearch(page, label) {
  const input = page.locator('input[placeholder^="搜尋圖層"]').first();
  if (!(await input.isVisible())) await page.locator("button:has(svg.lucide-layers)").first().click();
  await input.fill(label);
  const sw = page.locator(`button[role=switch][aria-label*="${label}"]`).first();
  await sw.waitFor({ state: "visible" });
  return sw;
}

/** S4 共用：開站、進地方輪廓的鄉鎮單位 */
async function enterTowns(b, rec, origin) {
  await boot(b, `${origin}/?debug&v=1&${TW}`, rec, "cold");
  await netQuiet(rec.log);
  await b.page.locator("button:has(svg.lucide-hexagon)").first().click();
  await b.page.locator(".territory-seg button:visible").nth(1).click();
}
/** 選鄉鎮：（必要時先返回）jumpTo → 真滑鼠點地圖 → 卡片出現且含鄉鎮名。回傳用了第幾個候選點 */
async function pickTown(page, [name, lng, lat, z, bbox]) {
  if (await page.locator(".territory-profile").count()) {
    await page.locator('[data-tp="back"]').click();
    await page.locator(".territory-profile").waitFor({ state: "detached" });
  }
  await page.evaluate(([a, o, zz]) => window.__map.jumpTo({ center: [a, o], zoom: zz }), [lng, lat, z]);
  // jumpTo 後 areTilesLoaded 可能還是舊畫面的 true：等下一個 idle 再點
  await page.evaluate(() => new Promise((ok) => { window.__map.once("idle", () => ok()); window.__map.triggerRepaint(); }));
  const points = [[lng, lat], [lng, lat], [lng, lat]];
  if (bbox) for (const fx of [0.5, 0.35, 0.65]) for (const fy of [0.5, 0.35, 0.65]) points.push([bbox[0] + (bbox[2] - bbox[0]) * fx, bbox[1] + (bbox[3] - bbox[1]) * fy]);
  for (const [i, pt] of points.entries()) {
    const p = await page.evaluate(([a, o]) => { const q = window.__map.project([a, o]); return { x: q.x, y: q.y }; }, pt);
    await page.mouse.click(p.x, p.y);
    const ok = await until(page, (n) => [...document.querySelectorAll(".territory-card")].some((c) => c.innerText.includes(n) && c.querySelector('[data-tp="open"]')), name, i === points.length - 1 ? 15000 : 4000).catch(() => null);
    if (ok) return i;
  }
  throw new Error(`點不到 ${name}`);
}
const profileReady = (n) => {
  const t = document.querySelector(".territory-profile .tp-title");
  if (!t || !t.innerText.includes(n)) return null;
  const vals = [...document.querySelectorAll(".territory-profile .tp-sec .tp-row .tp-value")].filter((e) => e.innerText.trim());
  return vals.length ? vals.length : null;
};

// ── 場景 ──
const SCEN = {
  async S1(b, rec, origin) {
    rec.mark();
    await boot(b, `${origin}/?debug`, rec, "cold");
    await netQuiet(rec.log); rec.net("cold"); await finishStats(b, rec, "cold");
    rec.mark();
    await boot(b, `${origin}/?debug`, rec, "warm"); // 不用 reload：app 會改寫網址、丟掉 ?debug；同一瀏覽環境，HTTP 快取保留
    await netQuiet(rec.log); rec.net("warm"); await finishStats(b, rec, "warm");
  },
  async S2(b, rec, origin, v, key = "S2") {
    const L = LAYERS[key];
    rec.raw.layer = { ...L, ...fileInfo(L.file, v.dir) };
    await boot(b, `${origin}/?debug&v=1&${TW}`, rec, "cold");
    await netQuiet(rec.log);
    const sw = await openSearch(b.page, L.label);
    if ((await sw.getAttribute("aria-checked")) === "true") throw new Error("圖層原本就開著");
    rec.mark();
    await b.page.evaluate(() => window.__bench.long.splice(0));
    const t0 = await now(b.page);
    await sw.click();
    const done = await until(b.page, layerDrawn, L.sources);
    rec.add("cold", "layer_drawn_ms", done.t - t0, "ms");
    rec.add("cold", "rendered_features", done.r.rendered, "count");
    await netQuiet(rec.log); rec.net("cold", "layer_"); await finishStats(b, rec, "cold");
    await until(b.page, mapStill, null);
    const d = await dragFrames(b);
    rec.add("cold", "drag_center_moved", d.moved, "deg");
    rec.frames("cold", "drag", d.frames);
    // 暖：關掉再開
    await sw.click();
    await until(b.page, (s) => !(window.__map.getStyle().layers.some((l) => s.includes(l.source) && window.__map.getLayoutProperty(l.id, "visibility") !== "none")), L.sources);
    const t1 = await now(b.page);
    await sw.click();
    const again = await until(b.page, layerDrawn, L.sources);
    rec.add("warm", "layer_drawn_ms", again.t - t1, "ms");
  },
  S2p(b, rec, origin, v) { return SCEN.S2(b, rec, origin, v, "S2p"); },
  async S3(b, rec, origin) {
    // App 會改寫網址丟掉 ?debug，右圖載完時就不掛 __compareMap；量測時保留參數（各版本相同）
    await b.page.addInitScript(() => { for (const k of ["replaceState", "pushState"]) { const f = history[k]; history[k] = function (st, t, url) {
      if (url != null) { const u = new URL(url, location.href); if (!u.searchParams.has("debug")) u.searchParams.set("debug", ""); url = u.href; }
      return f.call(this, st, t, url); }; } });
    await boot(b, `${origin}/?debug&v=1&cmp=1&layers=tourHotels&${TW}`, rec, "cold");
    rec.raw.stage = "boot";
    await until(b.page, () => document.querySelectorAll("canvas.mapboxgl-canvas").length >= 2, null);
    const right = await until(b.page, () => !!window.__compareMap, null, 8000).catch(() => null);
    rec.add("cold", "compare_right_ready", right ? 1 : 0, "bool");
    rec.raw.stage = "compare_map";
    const drawn = await until(b.page, layerDrawn, ["tour-hotels"]);
    rec.add("cold", "rendered_features", drawn.r.rendered, "count");
    rec.raw.stage = "drawn";
    await netQuiet(rec.log);
    await until(b.page, mapStill, null);
    await b.page.evaluate(() => window.__bench.long.splice(0));
    rec.raw.stage = "still";
    const d = await dragFrames(b);
    rec.raw.stage = "dragged";
    const gap = await b.page.evaluate(() => { if (!window.__compareMap) return null; const a = window.__map.getCenter(), c = window.__compareMap.getCenter(); return Math.hypot(a.lng - c.lng, a.lat - c.lat); });
    rec.add("cold", "drag_center_moved", d.moved, "deg");
    rec.add("cold", "compare_center_gap", gap, "deg");
    rec.frames("cold", "drag", d.frames);
    await finishStats(b, rec, "cold");
  },
  async S4(b, rec, origin, v) {
    const page = b.page;
    await enterTowns(b, rec, origin);
    const towns = (townSet === "same" ? sameCountyTowns(v.dir) : TOWNS).slice(0, S4_TOWNS_N);
    const open = async (town, cache, metric, detail) => {
      rec.add(cache, `${metric.replace(/_ms$/, "")}_click_point`, await pickTown(page, town), "index");
      await setNet(b, true);
      rec.mark();
      const t0 = await now(page);
      await page.evaluate(watchHex);
      if (flag("trace")) await page.evaluate((k) => performance.mark(`bench:click:${k}`), metric);
      await page.locator('[data-tp="open"]').click();
      const done = await until(page, profileReady, town[0]);
      if (flag("trace")) await page.evaluate(([k, at]) => performance.mark(`bench:ready:${k}`, { startTime: at }), [metric, done.t]);
      rec.add(cache, metric, done.t - t0, "ms");
      // 六角格最後一次變化（上色、換色、鏡頭停下、格子出現）；穩定 1.2 秒才收，回報的是變化發生的時刻
      const hex = await until(page, () => { const w = window.__hexWatch; return w && w.n > 0 && !window.__map.isMoving() && performance.now() - w.last > 1200 ? { last: w.last, colors: w.colors.length, moves: w.moves } : null; }, null, 30000).catch(() => null);
      const px = metric.replace(/_ms$/, "");
      rec.add(cache, `${px}_hex_final_ms`, hex ? hex.r.last - t0 : null, "ms");
      rec.add(cache, `${px}_hex_colors`, hex?.r.colors ?? null, "count");
      rec.add(cache, `${px}_camera_moves`, hex?.r.moves ?? null, "count");
      rec.raw[`${cache}:${px}_hexwatch`] = await page.evaluate(() => { const w = window.__hexWatch; w.stop = true; return { events: w.events }; });
      rec.add(cache, `${metric.replace(/_ms$/, "")}_values`, done.r, "count");
      if (detail) {
        const t1 = await now(page);
        await page.evaluate(() => { const e = document.getElementById("tp-s-population"); e?.querySelectorAll('button[aria-expanded="false"]:not([data-tp="note-toggle"])').forEach((x) => x.click()); });
        // 圖表要捲進畫面才載入：捲到圖表格本身（人口段沒有就取檔案內第一個）
        await page.evaluate(() => (document.querySelector("#tp-s-population .tp-detail") ?? document.querySelector(".territory-profile .tp-detail"))?.scrollIntoView({ block: "center" }));
        const d = await until(page, () => document.querySelectorAll(".territory-profile .tp-detail svg, .territory-profile .tp-detail .tp-stack").length || null, null, 10000).catch(() => null);
        rec.add(cache, metric.replace(/_ms$/, "_chart_ms"), d ? d.t - t1 : null, "ms");
      }
      await netQuiet(rec.log, 700, 6000);
      const fetched = await page.evaluate((from) => performance.getEntriesByType("resource").filter((r) => r.startTime >= from && /h3_territory\/town_/.test(r.name)).map((r) => ({ url: r.name.split("/geo/")[1], ms: r.responseEnd - r.startTime, bytes: r.transferSize })), t0);
      rec.raw[`${cache}:${metric}_town_data`] = fetched;
      rec.add(cache, `${metric.replace(/_ms$/, "")}_data_fetch_ms`, fetched.length ? Math.max(...fetched.map((f) => f.ms)) : null, "ms");
      rec.net(cache, `${metric.replace(/_ms$/, "")}_`);
      await setNet(b, false);
    };
    rec.raw.towns = towns.map((t) => t[0]);
    rec.raw.net = { profile: netName, conditions: NET[netName] };
    await open(towns[0], "cold", "first_open_ms", true);
    for (let i = 1; i < towns.length; i++) await open(towns[i], "cold", `town${i + 1}_open_ms`, true);
    await open(towns[0], "warm", "reopen_ms", true);
    await finishStats(b, rec, "warm");
  },
  /** 快速換區：臺北中山 → 高雄鹽埕 → 臺北中山，前一個還在載入就切下一個；最後面板必須屬於中山 */
  async S4r(b, rec, origin, v) {
    const page = b.page;
    await enterTowns(b, rec, origin);
    const yc = sameCountyTowns(v.dir)[0];
    for (const t of [yc, ZHONGSHAN]) await pickTown(page, t); // 先把兩區地圖磚暖好，切換時才快得過資料下載
    await setNet(b, true);
    const seq = [ZHONGSHAN, yc, ZHONGSHAN];
    let stillLoading = 0;
    let t0;
    for (const [i, town] of seq.entries()) {
      await pickTown(page, town);
      if (i === seq.length - 1) { rec.mark(); t0 = await now(page); }
      await page.locator('[data-tp="open"]').click();
      if (i < seq.length - 1) {
        await page.locator(".territory-profile").waitFor();
        if (!(await page.evaluate(profileReady, town[0]))) stillLoading++;
      }
    }
    const done = await until(page, profileReady, ZHONGSHAN[0]);
    rec.add("cold", "final_open_ms", done.t - t0, "ms");
    rec.add("cold", "switched_while_loading", stillLoading, "count");
    const read = () => page.evaluate(() => ({ title: document.querySelector(".territory-profile .tp-title")?.innerText ?? "", intro: document.querySelector(".territory-profile .tp-intro")?.innerText ?? "" }));
    const first = await read();
    for (let quiet = 0, t = Date.now(); quiet < 30 && Date.now() - t < 20000; ) { // 瀏覽器端沒有在途請求連續 3 秒
      await new Promise((r) => setTimeout(r, 100)); quiet = [...b.inflight].some((r) => r.url().includes("/h3_territory/town_")) ? 0 : quiet + 1;
    }
    const settled = await read(); // 晚到的舊回應若蓋掉畫面，這裡會抓到
    await setNet(b, false);
    await pickTown(page, ZHONGSHAN);
    await page.locator('[data-tp="open"]').click();
    await until(page, profileReady, ZHONGSHAN[0]);
    const ref = await read();
    rec.raw.switch = { first, settled, ref };
    const bad = [first, settled].filter((x) => !x.title.includes("中山區") || x.intro !== ref.intro || /鹽埕|高雄/.test(x.title + x.intro) || !/臺北市|中山區/.test(x.intro));
    rec.add("cold", "final_panel_correct", bad.length ? 0 : 1, "bool");
    if (bad.length) throw new Error(`面板不屬於最後選的鄉鎮：${JSON.stringify(bad[0]).slice(0, 200)}`);
    if (!stillLoading) throw new Error("前一個沒有任何一次還在載入就切換，檢查無效（改用 --net slow4g）");
  },
  async S6(b, rec, origin) {
    rec.raw.keys = S6_KEYS;
    rec.mark();
    await boot(b, `${origin}/?debug&v=1&layers=${S6_KEYS}&${TW}`, rec, "cold");
    await netQuiet(rec.log, 2500, 40000);
    await until(b.page, mapStill, null);
    rec.net("cold");
    const drawn = await b.page.evaluate(() => ({ rendered: window.__map.queryRenderedFeatures().length, visibleLayers: window.__map.getStyle().layers.filter((l) => window.__map.getLayoutProperty(l.id, "visibility") !== "none").length }));
    rec.add("cold", "rendered_features", drawn.rendered, "count");
    rec.add("cold", "visible_layers", drawn.visibleLayers, "count");
    const d = await dragFrames(b);
    rec.frames("cold", "drag", d.frames);
    await finishStats(b, rec, "cold");
  },
  async S7(b, rec, origin) {
    const L = LAYERS.S2;
    await boot(b, `${origin}/?debug&v=1&${TW}`, rec, "cold");
    const sw = await openSearch(b.page, L.label);
    await sw.click(); await until(b.page, layerDrawn, L.sources);
    const trend = [];
    const sample = async (n) => { const s = await snapshot(b); trend.push({ n, ...s }); rec.add("cold", `toggle${n}_heap`, s.heap_mb, "MB"); rec.add("cold", `toggle${n}_sources`, s.sources, "count"); rec.add("cold", `toggle${n}_layers`, s.layers, "count"); rec.add("cold", `toggle${n}_listeners`, s.listeners, "count"); };
    await sample(0);
    const t0 = await now(b.page);
    for (let i = 1; i <= 100; i++) {
      const on = (await sw.getAttribute("aria-checked")) === "true";
      await sw.click();
      await until(b.page, ([s, want]) => { const m = window.__map; return m.getStyle().layers.some((l) => s.includes(l.source) && m.getLayoutProperty(l.id, "visibility") !== "none") === want; }, [L.sources, !on]);
      if (i % 20 === 0) await sample(i);
    }
    rec.add("cold", "toggle100_elapsed_ms", (await now(b.page)) - t0, "ms");
    rec.raw.trend = trend;
    await finishStats(b, rec, "cold");
  },
};

// ── 主流程 ──
const servers = {};
let current = null, stopping = false;
async function shutdown(reason, code) {
  if (stopping) return; stopping = true;
  console.log(`停止：${reason}`);
  await current?.ctx.close().catch(() => {});
  if (current) rmProfile(current.profile);
  writeSummary();
  process.exit(code);
}
process.on("SIGINT", () => shutdown("SIGINT", 130));
process.on("SIGTERM", () => shutdown("SIGTERM", 143));
if (Number.isFinite(stopAt)) setTimeout(() => shutdown("到達 deadline", 3), Math.max(0, stopAt - Date.now())).unref?.();

const all = [];
function writeSummary() {
  const groups = {};
  for (const r of all) if (r.iter > 0) for (const s of r.samples) if (typeof s.value === "number") (groups[`${r.variant},${r.scenario},${s.cache},${s.metric},${s.unit}`] ??= []).push(s.value);
  const lines = ["variant,scenario,cache,metric,unit,n,p50,p95,min,max",
    ...Object.entries(groups).map(([k, v]) => `${k},${v.length},${pct(v, 50)},${pct(v, 95)},${Math.min(...v)},${Math.max(...v)}`)];
  writeFileSync(join(runDir, "summary.csv"), lines.join("\n") + "\n");
}

let failed = 0;
for (const [i, v] of variants.entries()) servers[v.name] = await startServer({ port: portBase + i, roots: [v.dir, assetRoot], noCache: flag("no-cache") });

for (let n = 1 - warmups; n <= iters; n++) {
  const iter = Math.max(0, n);
  for (const sc of scenarios) {
    const off = ((n % variants.length) + variants.length) % variants.length;
    const order = [...variants.slice(off), ...variants.slice(0, off)];
    for (const v of order) {
      if (Date.now() >= stopAt) await shutdown("到達 deadline", 3);
      const srv = servers[v.name];
      const rec = recorder(v.name, label(sc), iter, srv.log);
      rec.log = srv.log;
      const logStart = srv.log.length;
      const tag = `${v.name}-${label(sc)}-${n}`;
      const load = os.loadavg();
      let b, timer, error = null;
      console.log(`[${new Date().toLocaleTimeString("zh-TW", { hour12: false })}] ${tag} load1=${load[0].toFixed(1)}`);
      try {
        b = current = await openBrowser(srv.url, tag);
        rec.raw.browser = b.ctx.browser()?.version();
        if (flag("trace")) await b.ctx.tracing.start({ screenshots: false, snapshots: false }),
          await b.cdp.send("Tracing.start", { categories: "devtools.timeline,v8.execute,disabled-by-default-devtools.timeline,blink.user_timing,disabled-by-default-v8.cpu_profiler", transferMode: "ReturnAsStream" });
        await Promise.race([
          SCEN[sc](b, rec, srv.url, v),
          new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`超過 --run-timeout ${runTimeout / 1000}s`)), runTimeout); }),
        ]);
      } catch (e) {
        error = String(e.message ?? e).split("\n").slice(0, 4).join(" | ");
        failed++;
        console.log(`  失敗：${error}`);
        rec.add("cold", "run_failed", 1, "bool");
      } finally {
        clearTimeout(timer);
        if (b) {
          rec.raw.renderer = await b.page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); const x = g?.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : null; }).catch(() => null);
          if (error) rec.raw.failState = await b.page.evaluate(() => ({ t: performance.now(), hasMap: !!window.__map, boot: !!document.querySelector(".boot-screen"), styleLoaded: window.__map?.isStyleLoaded() ?? null, rail: !!document.querySelector("svg.lucide-hexagon"), canvas: document.querySelectorAll("canvas").length, text: document.body.innerText.slice(0, 300) })).catch((e) => ({ evalError: String(e.message).slice(0, 100) }));
          if (error) console.log("  階段", rec.raw.stage ?? "-", "狀態", JSON.stringify(rec.raw.failState), "style回應", b.env.styleServed, "pageErrors", b.env.pageErrors.slice(0, 3), "console", b.env.console.slice(0, 5), "404", srv.log.slice(logStart).filter((r) => r.status === 404).map((r) => r.path).slice(0, 10), "請求", srv.log.length - logStart);
          if (flag("shot") || error) await b.page.screenshot({ path: join(runDir, `${tag}.png`), timeout: 15000 }).catch(() => {});
          if (flag("trace")) await saveTrace(b, join(runDir, `${tag}.trace.json`)).catch((e) => console.log("  trace 失敗", e.message));
          rec.add("cold", "external_blocked", Object.values(b.env.external).reduce((s, x) => s + x, 0), "count");
          Object.assign(rec.raw, { external: b.env.external, styleServed: b.env.styleServed, pageErrors: b.env.pageErrors, consoleErrors: b.env.console });
          await b.ctx.close().catch(() => {});
          rmProfile(b.profile);
          current = null;
        }
        const notFound = [...new Set(srv.log.slice(logStart).filter((r) => r.status === 404).map((r) => r.path))];
        const file = { runTs, variant: v.name, dist: v.dir, scenario: label(sc), iter, warmup: iter === 0, order: order.map((o) => o.name), timestamp: new Date().toISOString(), loadavg: load, error, notFound, samples: rec.samples, ...rec.raw };
        writeFileSync(join(runDir, `${tag}.json`), JSON.stringify(file));
        all.push(rec);
        const brief = rec.samples.filter((s) => /(_ms|frame_p95|rendered_features)$/.test(s.metric)).map((s) => `${s.cache}.${s.metric}=${s.value}`).join(" ");
        console.log(`  ${rec.raw.renderer ?? "renderer?"}\n  ${brief}${notFound.length ? `\n  404: ${notFound.join(" ")}` : ""}`);
      }
    }
  }
}

async function saveTrace(b, path) {
  await b.ctx.tracing.stop();
  const done = new Promise((ok) => b.cdp.once("Tracing.tracingComplete", ok));
  await b.cdp.send("Tracing.end");
  const { stream } = await done;
  writeFileSync(path, "");
  for (;;) {
    const c = await b.cdp.send("IO.read", { handle: stream });
    appendFileSync(path, c.data, c.base64Encoded ? "base64" : "utf8");
    if (c.eof) break;
  }
}

for (const s of Object.values(servers)) s.server.close();
writeSummary();
console.log(`完成。失敗 ${failed} 次。輸出 ${runDir}`);
process.exit(failed ? 1 : 0);
