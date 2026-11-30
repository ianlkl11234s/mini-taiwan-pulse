// A2 最佳視角實驗 runner：每題 MCP 實算 → show_result（①）→ fit_bounds 重點（②）→ 重來一次全覽再飛重點（③a/③b），每張截圖都計分。
// 用法：node run.mjs Q01 Q02 ...（不給＝全部）；結果寫 OUT_DIR/results.json（逐題合併）。
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { connect } from "./mcp.mjs";
import { focusFraming } from "./framing.mjs";
import { QUESTIONS } from "./questions.mjs";

const OUT_DIR = process.env.A2_OUT ?? `${process.env.HOME}/Desktop/Pulse圖片/2026-12-01_最佳視角`;
const SESSION = process.env.A2_SESSION ?? "a2";
mkdirSync(OUT_DIR, { recursive: true });
const RESULTS = `${OUT_DIR}/results.json`;
const results = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, "utf8")) : {};
const scoreSrc = readFileSync(new URL("./score.js", import.meta.url), "utf8").replace(/^\/\/.*$/mg, "").trim();

const ab = (...args) => execFileSync("agent-browser", ["--session", SESSION, ...args], { encoding: "utf8", maxBuffer: 64 << 20 });
const evalJson = (code) => JSON.parse(JSON.parse(ab("eval", code)));
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function settle() {
  for (let i = 0; i < 60; i++) {
    const s = evalJson(`JSON.stringify({m: window.__map.isMoving(), t: window.__map.areTilesLoaded()})`);
    if (!s.m && s.t) break;
    await sleep(500);
  }
  await sleep(1200);
}

function sample(arr, max) { if (arr.length <= max) return arr; const step = arr.length / max; return Array.from({ length: max }, (_, i) => arr[Math.floor(i * step)]); }

function score(data) {
  const raw = evalJson(`(${scoreSrc})(${JSON.stringify(data)})`);
  const legible = raw.labels ?? raw.focusLegible;
  const cov = raw.coverage == null ? 0 : Math.min(1, raw.coverage / 0.35);
  const total = 100 * (0.35 * (raw.focusVisible ?? 0) + 0.25 * (legible ?? 0) + 0.15 * cov + 0.25 * (1 - raw.missed));
  return { ...raw, legible, total: Math.round(total) };
}

async function fit(call, bounds) {
  const st = await call("pulse_get_study_state", {});
  const rev = st.revision ?? st.state?.revision ?? st.study?.revision;
  const cmd = await call("pulse_fit_bounds", { bounds, padding: 20, maxZoom: 15, expectedRevision: rev });
  const id = cmd.commandId ?? cmd.command?.commandId;
  if (id) await call("pulse_wait_scene_ready", { commandId: id }).catch(() => {});
  await settle();
}

const viewportOf = async (call) => { const c = await call("pulse_get_map_context", {}); const v = c.result?.data?.viewport; return v ? { overlays: v.overlays, safe: v.safe } : null; };

const { c, call } = await connect(process.env.A2_TAB ?? "EB71");
// MCP 每次重啟 wh-N 從 1 開始，網頁會把同編號當成同一份結果（沿用舊資料）→ 先把編號推過上次用過的
const COUNTER = `${OUT_DIR}/.wh-counter`;
const burn = existsSync(COUNTER) ? Number(readFileSync(COUNTER, "utf8")) : 0;
let lastId = 0;
for (let i = 0; i < burn; i++) { const r = await call("pulse_sql", { sql: "SELECT 1 AS x", maxRows: 1 }); lastId = Number(String(r.id).replace("wh-", "")); }
const saveCounter = (id) => { const n = Number(String(id).replace("wh-", "")); if (n > lastId) lastId = n; writeFileSync(COUNTER, String(lastId + 1)); };
const wanted = process.argv.slice(2);
for (const q of QUESTIONS.filter(q => !wanted.length || wanted.includes(q.id))) {
  const t0 = Date.now();
  console.log(`== ${q.id} ${q.title}`);
  try {
    const prep = await q.prep(call);
    saveCounter(prep.whId);
    const all = sample(prep.items.map(it => [it.lng, it.lat]), 1500);
    const focus = prep.focus;
    const data = { focus, all, labelTopN: prep.labelTopN ?? 0 };
    const before = await viewportOf(call);
    const shown = await call("pulse_show_result", { results: [{ resultId: prep.whId, label: prep.label, ...(prep.style ? { style: prep.style } : {}) }], replace: true });
    if (!shown.shown) throw new Error("show_result: " + JSON.stringify(shown.failure ?? shown).slice(0, 300));
    const fr = focusFraming(prep.items, { topN: q.topN ?? 15, allBounds: shown.bounds ?? undefined });
    if (!fr) throw new Error("no valid items: " + JSON.stringify(prep.items.slice(0, 2)));
    await settle();
    const after = await viewportOf(call);
    const shot = name => { const p = `${OUT_DIR}/${q.id}_${name}.png`; ab("screenshot", p); return p; };
    const s1 = score(data); shot("1全部");
    const focusB = fr.recommend === "all" ? (shown.bounds ?? fr.allBounds) : fr.focusBounds;
    await fit(call, focusB); const s2 = score(data); shot("2重點");
    // ③ 兩段（多群時三段以上）：先全覽，再依序飛到每個重點群
    await fit(call, shown.bounds ?? fr.allBounds); const s3a = score(data); shot("3a全覽");
    const stops = [];
    for (const [i, b] of (fr.recommend === "all" ? [focusB] : fr.tour.slice(0, 3)).entries()) { await fit(call, b); const s = score(data); shot(`3${"bcd"[i]}聚焦`); stops.push(s); }
    const s3b = stops[0];
    const F = focus.length || 1;
    const unionVis = new Set(stops.flatMap(s => s.visIdx)).size / F;
    const unionLeg = data.labelTopN ? Math.max(...stops.map(s => s.legible ?? 0)) : new Set(stops.flatMap(s => s.legIdx)).size / F;
    const s3 = { focusVisible: unionVis, legible: unionLeg, coverage: s3b.coverage, missed: s3a.missed, stops: stops.length, total: Math.round(100 * (0.35 * unionVis + 0.25 * unionLeg + 0.15 * Math.min(1, (s3b.coverage ?? 0) / 0.35) + 0.25 * (1 - s3a.missed))) };
    results[q.id] = { id: q.id, title: q.title, kind: q.kind, n: prep.items.length, focusDef: prep.focusDef, framing: fr, showBounds: shown.bounds, framingCheck: shown.framingCheck ?? null, viewportBefore: before, viewportAfter: after, s1, s2, s3a, s3b, s3, seconds: Math.round((Date.now() - t0) / 1000) };
    writeFileSync(RESULTS, JSON.stringify(results, null, 1));
    const f = s => `${s.total} (見${pct(s.focusVisible)} 讀${pct(s.legible)} 占${pct(s.coverage)} 漏${pct(s.missed)} z${s.zoom})`;
    console.log(`  rec=${fr.recommend} gain=${fr.zoomGain} clusters=${fr.significantClusters}/${fr.clusterCount} excl=${fr.excludedShare}`);
    console.log(`  ① ${f(s1)}\n  ② ${f(s2)}\n  ③ ${f(s3)} 停${s3.stops}站`);
  } catch (e) { console.log("  ERR", e.message.slice(0, 600)); results[q.id] = { id: q.id, title: q.title, error: e.message.slice(0, 600) }; writeFileSync(RESULTS, JSON.stringify(results, null, 1)); }
}
function pct(v) { return v == null ? "—" : Math.round(v * 100) + "%"; }
await c.close();
