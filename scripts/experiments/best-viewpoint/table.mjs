// 由 results.json 產生 README 用的分數總表（markdown）
import { readFileSync } from "node:fs";
const dir = process.argv[2] ?? `${process.env.HOME}/Desktop/Pulse圖片/2026-12-01_最佳視角`;
const R = JSON.parse(readFileSync(`${dir}/results.json`, "utf8"));
const pct = v => v == null ? "—" : `${Math.round(v * 100)}%`;
// 無排名題：重點＝全部，「可讀」無意義 → 改用 0.45 看得見＋0.20 占畫面＋0.35 不遺漏
const plainTotal = s => Math.round(100 * (0.45 * (s.focusVisible ?? 0) + 0.2 * Math.min(1, (s.coverage ?? 0) / 0.35) + 0.35 * (1 - s.missed)));
let PLAIN = false;
const cell = s => s && PLAIN ? `**${plainTotal(s)}**<br>見 ${pct(s.focusVisible)}・占 ${pct(s.coverage)}・漏 ${pct(s.missed)}` : s ? `**${s.total}**<br>見 ${pct(s.focusVisible)}・讀 ${pct(s.legible)}・占 ${pct(s.coverage)}・漏 ${pct(s.missed)}` : "—";
const rec = { all: "①", focus: "②", "overview-then-focus": "③" };
const lines = [
  "| 題 | 類型 | 筆數 | 重點定義 | ① 全部框 | ② 自動重點 | ③ 全覽→聚焦 | 演算法判斷 | 最高分 |",
  "|---|---|---|---|---|---|---|---|---|",
];
for (const q of Object.values(R).sort((a, b) => a.id.localeCompare(b.id))) {
  if (q.error) { lines.push(`| ${q.id} | ${q.title} | — | — | 失敗：${q.error.slice(0, 80)} | | | | |`); continue; }
  const f = q.framing;
  PLAIN = /無排名/.test(q.focusDef);
  const tot = s => PLAIN ? plainTotal(s) : s.total;
  const best = [["①", tot(q.s1)], ["②", tot(q.s2)], ["③", tot(q.s3)]].sort((a, b) => b[1] - a[1]);
  const top = best.filter(b => b[1] === best[0][1]).map(b => b[0]).join("＝");
  lines.push(`| ${q.id} | ${q.title}<br>（${q.kind}） | ${q.n} | ${q.focusDef} | ${cell(q.s1)} | ${cell(q.s2)} | ${cell(q.s3)}（${q.s3.stops} 站） | ${rec[f.recommend]}：放大 ${f.zoomGain} 級、群 ${f.significantClusters}、框外 ${pct(f.excludedShare)} | ${top} |`);
}
console.log(lines.join("\n"));
