// 相容矩陣（給 Lead 在量測窗口執行）。離線：DNS 全擋只留 127.0.0.1，另以 CDP 擋 https／wss。
// 用法：W3_MAPBOX_TOKEN=<pk.…> node run-matrix.mjs [--deadline ISO] [--max-seconds 285] [--cells 3.26.0:a,3.26.0:c] [--out DIR]
import { mkdirSync, writeFileSync, appendFileSync, rmSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import os from "node:os";
import { startServer } from "./server.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), W3 = resolve(HERE, ".."), argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
// 重要的先跑，時間不夠時後面的標 skipped
const DEFAULT = ["3.18.1:a", "3.26.0:a", "3.26.0:a2", "3.26.0:b", "3.26.0:c", "3.25.0:a", "3.37.1:a", "3.37.1:b", "3.37.1:c", "3.18.1:b", "3.25.0:b", "3.25.0:c", "3.27.0:a", "3.27.0:a2", "3.27.0:b", "3.27.0:c"];
const cells = (opt("cells") ? opt("cells").split(",") : DEFAULT).map((s) => { const [v, mode] = s.split(":"); return { v, mode }; });
for (const c of cells) if (!["a", "a2", "b", "c"].includes(c.mode) || !existsSync(join(HERE, "vendor", `mapbox-gl-${c.v}`, "mapbox-gl.js"))) throw new Error(`不認得的組合 ${c.v}:${c.mode}`);
const deadline = opt("deadline") ? Date.parse(opt("deadline")) : Infinity; if (Number.isNaN(deadline)) throw new Error("--deadline 需為 ISO 時間");
const stopAt = Math.min(deadline, Date.now() + Number(opt("max-seconds", "285")) * 1000), cellMs = Number(opt("cell-timeout", "28")) * 1000;
const token = process.env.W3_MAPBOX_TOKEN ?? "";
if (!token.startsWith("pk.")) { console.error("需要 W3_MAPBOX_TOKEN（公開 pk. token）。本腳本不內建 token，也不繞過 mapbox-gl 的檢查。"); process.exit(2); }
const { chromium } = await import(pathToFileURL(opt("playwright", resolve(W3, "../W2-bench/bench/node_modules/playwright-core/index.mjs"))).href);
const CHROME = opt("chrome", `${os.homedir()}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`);
const ts = new Date().toISOString().replace(/[:.]/g, "-"), out = resolve(opt("out", join(W3, "out", `matrix-${ts}`))); mkdirSync(out, { recursive: true });
const COL = ["version", "mode", "status", "renderer", "fill_rendered", "fill_source", "line_rendered", "line_source", "idle", "first_draw_ms", "center_rgba", "red_px", "red_mean", "green_px", "green_mean", "zoomexpr_center", "datadriven_center", "datadriven_fill", "thin_flat_mean", "thin_pitch60_px", "thin_pitch60_mean", "errors", "blocked_external", "load1"];
const cell = (x) => { const s = String(x ?? ""); return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
const csv = join(out, "matrix.csv"); writeFileSync(csv, COL.join(",") + "\n");
const row = (r) => { appendFileSync(csv, COL.map((k) => cell(r[k])).join(",") + "\n"); console.log([r.version, r.mode, r.status, `fill=${r.fill_rendered ?? ""}`, `line=${r.line_rendered ?? ""}`, `draw=${r.first_draw_ms ?? ""}ms`, (r.errors ?? "").slice(0, 100)].join("  ")); };

let srv; for (let p = 43320; p <= 43329 && !srv; p++) try { srv = await startServer(p); } catch (e) { if (e.code !== "EADDRINUSE") throw e; }
if (!srv) throw new Error("43320–43329 都被占用");
const profile = join(W3, "tmp", `profile-${ts}`); let ctx;
const within = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what} 逾時`)), ms); })]).finally(() => clearTimeout(t)); };
try {
  ctx = await chromium.launchPersistentContext(profile, { executablePath: CHROME, headless: true, timeout: 60000, viewport: { width: 640, height: 480 }, deviceScaleFactor: 1,
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "--disable-background-networking"] });
  await ctx.addInitScript((t) => { window.__mapboxToken = t; }, token);
  for (const c of cells) {
    const left = stopAt - Date.now(), base = { version: c.v, mode: c.mode, load1: os.loadavg()[0].toFixed(0) };
    if (left < 6000) { row({ ...base, status: "skipped-deadline" }); continue; }
    const page = await ctx.newPage(), blocked = new Set(), name = `${c.v}_${c.mode}`; let r = null, status = "ok";
    try {
      page.on("request", (q) => { const u = new URL(q.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.hostname !== "127.0.0.1") blocked.add(u.hostname); });
      const cdp = await ctx.newCDPSession(page); cdp.on("Fetch.requestPaused", (e) => cdp.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {}));
      await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "https://*" }, { urlPattern: "wss://*" }] });
      const ms = Math.min(cellMs, left - 3000);
      await page.goto(`${srv.url}/?v=${c.v}&mode=${c.mode}`, { timeout: ms, waitUntil: "commit" });
      await page.waitForFunction(() => window.__result?.done, null, { timeout: ms, polling: 100 }).catch(() => { status = "timeout"; });
      r = await within(page.evaluate(() => window.__result), 3000, "讀結果").catch(() => null);
      await page.screenshot({ path: join(out, `${name}.png`), timeout: 4000 }).catch(() => {});
    } catch (e) { status = "runner-error"; r ??= { errors: [String(e.message).slice(0, 200)] }; }
    // 先存完整結果；token 不在 __result 內，仍做一次遮蔽
    writeFileSync(join(out, `${name}.json`), JSON.stringify(r, null, 1).replaceAll(token, "<REDACTED>"));
    const f = r?.layers?.fill, l = r?.layers?.line, p = r?.probes ?? {};
    if (status === "ok") status = f?.rendered && l?.rendered ? "drawn" : "zero-features";
    row({ ...base, status, renderer: r?.renderer, fill_rendered: f?.rendered, fill_source: f?.source, line_rendered: l?.rendered, line_source: l?.source, idle: r?.idle, first_draw_ms: r?.firstDrawMs,
      center_rgba: r?.pixels?.center?.join(" "), red_px: r?.pixels?.redPx, red_mean: r?.pixels?.redMean, green_px: r?.pixels?.greenPx, green_mean: r?.pixels?.greenMean,
      zoomexpr_center: p.opacityZoomExpr?.center?.join(" "), datadriven_center: p.opacityDataDriven?.center?.join(" "), datadriven_fill: p.opacityDataDriven?.fill,
      thin_flat_mean: p.thinLineFlat?.greenMean, thin_pitch60_px: p.thinLinePitch60?.greenPx, thin_pitch60_mean: p.thinLinePitch60?.greenMean,
      errors: (r?.errors ?? []).join(" | ").replaceAll(token, "<REDACTED>"), blocked_external: [...blocked].join(" ") });
    await within(page.close(), 3000, "關頁").catch(() => {});
  }
} finally {
  if (ctx) await within(ctx.close(), 10000, "關瀏覽器").catch((e) => console.error(String(e.message)));
  srv.server.closeAllConnections?.(); srv.server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { console.error("profile 沒刪掉", profile); }
}
console.log("輸出", out);
