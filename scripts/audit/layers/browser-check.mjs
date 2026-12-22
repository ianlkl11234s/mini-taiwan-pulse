// 逐層開瀏覽器抽驗：開圖層 → 等載入 → 數畫面上真的畫出來的東西 → 讀圖例 → 截圖。唯讀，不改網站。
//   node scripts/audit/layers/browser-check.mjs --facts <facts.json> --out <目錄> --shots <截圖目錄> --layers a,b,c [--base <網址>] [--zoom <級別，移到第一個圖形>]
// 結果逐層寫進 <目錄>/browser.csv（同一層重跑會覆蓋），中斷後重跑會跳過已有結果的層（--force 重測）。
// 「通過」＝畫面上有該圖層的圖形、有圖例、沒有錯誤訊息；仍要人看過截圖才算完成目視。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const base = arg("base", "https://mini-taiwan-pulse.itsmigu.com/");
const out = arg("out"), shots = arg("shots"), layers = arg("layers", "").split(",").filter(Boolean);
if (!out || !shots || !layers.length || !arg("facts")) throw Error("需要 --facts --out --shots --layers");
const facts = new Map(JSON.parse(readFileSync(arg("facts"), "utf8")).map(f => [f.key, f]));
mkdirSync(shots, { recursive: true });
const session = `layer-audit-${process.pid}`;
const GPU = "--use-gl=angle,--use-angle=metal,--ignore-gpu-blocklist,--enable-webgl";
const ab = (...args) => execFileSync("agent-browser", ["--session", session, ...args], { encoding: "utf8", timeout: 60_000, stdio: ["ignore", "pipe", "pipe"] });
const evaluate = js => JSON.parse(JSON.parse(ab("eval", `JSON.stringify(${js})`).trim().split("\n").pop()));
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// 有 id 的圖層才問得到；開圖層前後的差集＝這一層畫的東西
const VISIBLE = `(() => { const m = window.__map; if (!m || !m.isStyleLoaded()) return null;
  return m.getStyle().layers.filter(l => l.source && l.source !== "composite" && l.layout?.visibility !== "none").map(l => l.id); })()`;
const STATE = baseline => `(() => { const m = window.__map; if (!m) return null; const base = new Set(${JSON.stringify(baseline)});
  const ids = m.getStyle().layers.filter(l => l.source && l.source !== "composite" && l.layout?.visibility !== "none" && !base.has(l.id)).map(l => l.id);
  let n = 0; try { n = ids.length ? m.queryRenderedFeatures({ layers: ids }).length : 0; } catch { n = -1; }
  const raster = ids.some(i => ["raster", "heatmap", "custom"].includes(m.getLayer(i)?.type));
  const text = document.body.innerText;
  return { ids, n, raster, idle: m.areTilesLoaded(), zoom: +m.getZoom().toFixed(1),
    failed: [...new Set((text.match(/載入失敗 · [^\\n]+/g) || []))],
    bad: (text.match(/undefined|\\[object Object\\]|NaN|來源資訊待補|unverified|HOLD_\\w+/g) || []).slice(0, 3) }; })()`;

const click = find => `(() => { const b = ${find}; if (b) b.click(); return !!b; })()`;
const HINT = click(`[...document.querySelectorAll(".country-hint button")].find(b => /^(放大|前往)/.test(b.textContent.trim()))`);
const COOKIE = click(`[...document.querySelectorAll("button")].find(b => b.textContent.trim() === "拒絕")`);

const file = join(out, "browser.csv");
const head = ["key", "結果", "日期", "截圖", "說明"];
const cell = s => /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
const rows = new Map();
if (existsSync(file)) for (const line of readFileSync(file, "utf8").replace(/^\ufeff/, "").trim().split("\n").slice(1)) {
  const c = [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, "").replaceAll('""', '"'));
  rows.set(c[0], c.slice(0, 5));
}
const save = () => writeFileSync(file, "\ufeff" + [head, ...rows.values()].map(r => r.map(cell).join(",")).join("\n") + "\n");
const url = q => `${base}?${new URLSearchParams({ debug: "1", v: "1", lang: "zh-TW", ...q })}`;

const baselines = new Map();
const wait = (js, ok, sec) => { let v; for (let i = 0; i < sec; i++) { try { v = evaluate(js); } catch { v = null; } if (v && ok(v)) return v; sleep(1000); } return v; };
let first = true;
const open = q => { ab(...(first ? ["--args", GPU] : []), "open", url(q)); first = false; };
try {
  for (const key of layers) {
    const f = facts.get(key);
    if (!f) { console.log(`${key} 不在圖層清單`); continue; }
    if (f.gated && !arg("base")) { rows.set(key, [key, "未測", new Date().toISOString().slice(0, 10), "", "站主限定，公開站看不到"]); save(); continue; }
    if (rows.has(key) && !process.argv.includes("--force")) continue;
    const c = f.country && /^[A-Z]{2}$/.test(f.country) ? f.country.toLowerCase() : "tw";
    let row;
    try {
      if (!baselines.has(c)) { open({ c }); baselines.set(c, wait(VISIBLE, v => v.length > 0, 25) ?? []); }
      open({ c, layers: key });
      const ready = v => v.n > 0 || v.raster;
      let s = wait(STATE(baselines.get(c)), v => ready(v) || (v.idle && v.ids.length > 0), 8);
      // 網站提示「放大才顯示／前往某地」就照它的按鈕走；沒有提示才拉遠到全國再數一次
      if ((!s || !ready(s)) && evaluate(HINT)) s = wait(STATE(baselines.get(c)), ready, 8);
      else if (!s || !ready(s)) {
        evaluate(`(window.__map.jumpTo(${c === "tw" ? "{ center: [120.9, 23.7], zoom: 7 }" : "{ zoom: Math.max(3, window.__map.getZoom() - 2) }"}), 1)`);
        s = wait(STATE(baselines.get(c)), ready, 7);
        if ((!s || !ready(s)) && evaluate(HINT)) s = wait(STATE(baselines.get(c)), ready, 10);
      }
      // 數得到圖形但網站仍提示「放大才顯示」＝肉眼看不到，照提示放大
      sleep(2500);
      if (s && ready(s) && evaluate(HINT)) { sleep(1500); s = wait(STATE(baselines.get(c)), ready, 8); }
      if (arg("zoom") && s?.n > 0) {
        evaluate(`(() => { const m = window.__map; const g = m.queryRenderedFeatures({ layers: ${JSON.stringify(s.ids)} })[0]?.geometry; let p = g?.coordinates; while (Array.isArray(p?.[0])) p = p[0]; if (p) m.jumpTo({ center: p, zoom: ${Number(arg("zoom"))} }); return !!p; })()`);
        sleep(1500); s = wait(STATE(baselines.get(c)), ready, 8);
      }
      evaluate(COOKIE);
      wait(`(() => ({ up: !document.body.innerText.includes("載入地圖") && !!window.__map?.isStyleLoaded() }))()`, v => v.up, 6);
      sleep(800);
      const shot = `${key}.png`;
      ab("screenshot", join(shots, shot));
      const drawn = s && (s.n > 0 || s.raster);
      const why = !s ? "地圖沒有就緒" : s.bad.length ? `畫面出現 ${s.bad.join("、")}` : s.failed.length && !drawn ? s.failed.join("、") : !s.ids.length ? "地圖上沒有新增可查的圖層（可能是 Three.js 圖層，或沒開成功），看截圖" : !drawn ? `圖層已建立但預設視角與放大／全國視角都沒有圖形（縮放 ${s.zoom}）` : "";
      row = [key, !why ? "通過" : s?.bad.length ? "不通過" : "未測", new Date().toISOString().slice(0, 10), shot, why || `畫面上 ${s.raster && !s.n ? "有影像" : `${s.n} 個圖形`}，縮放 ${s.zoom}${s.failed.length ? `；另有 ${s.failed.join("、")}` : ""}`];
    } catch (err) { row = [key, "未測", new Date().toISOString().slice(0, 10), "", `瀏覽器錯誤：${String(err.message).split("\n")[0].slice(0, 80)}`]; }
    rows.set(key, row); save();
    console.log(row.join("｜"));
  }
} finally { try { ab("close"); } catch { /* 已關閉 */ } }
