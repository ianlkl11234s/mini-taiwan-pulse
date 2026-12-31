// 文件數字 ↔ 產生檔一致性檢查（RV27-2／HANDOFF 項目 12）。零相依，由 check-entry-docs.mjs 一併呼叫。
//
//   1. layer-status-summary.md 的「圖層總數」必須等於 layer-status.csv 的資料列數（同一次產生才會相等）。
//   2. 文件中的 MCP 工具數寫成 `24<!-- gen:mcp-core=24 -->`／`65<!-- gen:mcp-full=65 -->`，
//      標記值必須等於 mcp-tool-count.json（scripts/research/count-mcp-tools.mjs 產生）；標記前緊鄰的數字也要一致（數字後可隔 Markdown 強調符號，如 `**core 24**<!-- … -->`）。
//      ARCHITECTURE.md 至少要有 core 標記，避免有人改回手寫數字。
//   3. docs/MAINTAINING.md 的手寫數字（2026-12-31 自根目錄 README 移入）：「manifest 登記的 layer key」列的總數與 L2 分子／分母必須等於 layer-status.csv／summary；
//      「PULSE_TOOLSET=core 共 N 個」必須等於 mcp-tool-count.json 的 core。
// 單獨執行：node scripts/dev/check-doc-numbers.mjs [--root <repo>]（npm run check:doc-numbers；有不一致 exit 1，印出「檔:行 文件寫 X 實際 Y」）。
// 重產：npm run research:layer-status（需 PULSE_WAREHOUSE_DIR 等，見腳本檔頭）／node scripts/research/count-mcp-tools.mjs。

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LAYER_STATUS_SUMMARY = "docs/features/general-analysis/layer-status-summary.md";
export const LAYER_STATUS_CSV = "docs/features/general-analysis/layer-status.csv";
export const TOOL_COUNT_PATH = "docs/features/agent-research-workbench/mcp-tool-count.json";
export const TOOL_COUNT_REQUIRED_IN = ["docs/features/agent-research-workbench/ARCHITECTURE.md"];

export const README_PATH = "docs/MAINTAINING.md";

export const NUMBER_RULES = { layerCount: "layer-count", toolCount: "tool-count", toolMarker: "tool-marker", readme: "readme-number" };

const MARKER = /(?:(\d+)[*_`~]*)?[ \t]*<!--\s*gen:mcp-(core|full)=(\d+)\s*-->/g;

/** 資料列數（不含表頭）；欄位可含雙引號與換行。 */
export function csvRowCount(text) {
  let rows = 0, inQuote = false, lineHasContent = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') { if (inQuote && text[i + 1] === '"') i++; else inQuote = !inQuote; lineHasContent = true; }
    else if (ch === "\n" && !inQuote) { if (lineHasContent) rows++; lineHasContent = false; }
    else if (ch !== "\r") lineHasContent = true;
  }
  if (lineHasContent) rows++;
  return Math.max(0, rows - 1);
}

export function checkDocNumbers({ layerStatusSummary, layerStatusCsv, toolCount, docs, readme = null }) {
  const problems = [];
  const push = (file, line, rule, message) => problems.push({ file, line, rule, level: "error", message });

  if (layerStatusSummary != null && layerStatusCsv != null) {
    const m = layerStatusSummary.match(/圖層總數：\*\*(\d+)\*\*/);
    const rows = csvRowCount(layerStatusCsv);
    if (!m) push(LAYER_STATUS_SUMMARY, 1, NUMBER_RULES.layerCount, "找不到「圖層總數：**N**」，無法比對 layer-status.csv");
    else if (Number(m[1]) !== rows) push(LAYER_STATUS_SUMMARY, 1, NUMBER_RULES.layerCount, `summary 寫 ${m[1]} 層，layer-status.csv 有 ${rows} 列；請一起重產（npm run research:layer-status）`);
  }

  if (toolCount) {
    for (const [file, text] of Object.entries(docs)) {
      text.split("\n").forEach((line, index) => {
        for (const m of line.matchAll(MARKER)) {
          const [, shown, kind, marked] = m;
          const expected = toolCount[kind];
          if (Number(marked) !== expected) push(file, index + 1, NUMBER_RULES.toolCount, `MCP ${kind} 工具數標記 ${marked}，產生檔 mcp-tool-count.json 為 ${expected}；請改文件數字（或先重跑 count-mcp-tools.mjs）`);
          else if (shown !== undefined && Number(shown) !== expected) push(file, index + 1, NUMBER_RULES.toolCount, `MCP ${kind} 工具數寫 ${shown}，產生檔為 ${expected}`);
        }
      });
    }
    for (const file of TOOL_COUNT_REQUIRED_IN)
      if (docs[file] != null && !/gen:mcp-core=\d+/.test(docs[file])) push(file, 1, NUMBER_RULES.toolMarker, "缺少 `<!-- gen:mcp-core=N -->` 標記：工具數請用腳本產生的數字，不要手寫");
  }
  if (readme != null) {
    const lines = readme.split("\n");
    const find = (re) => { for (let i = 0; i < lines.length; i++) { const m = lines[i].match(re); if (m) return { m, line: i + 1 }; } return null; };
    const rows = layerStatusCsv != null ? csvRowCount(layerStatusCsv) : null;
    const l2 = layerStatusSummary?.match(/L2 倉庫可分析[^\n]*?\*\*(\d+)\/(\d+)\*\*/);
    if (rows != null) {
      const total = find(/^\|\s*manifest 登記的 layer key\s*\|\s*(\d+)/);
      if (!total) push(README_PATH, 1, NUMBER_RULES.readme, "找不到「| manifest 登記的 layer key | N」列，無法比對 layer-status.csv");
      else if (Number(total.m[1]) !== rows) push(README_PATH, total.line, NUMBER_RULES.readme, `layer key 總數：文件寫 ${total.m[1]}，實際（layer-status.csv）${rows}`);
    }
    if (l2) {
      const row = find(/^\|\s*Agent 倉庫可分析（L2）\s*\|\s*(\d+)[／/](\d+)/);
      if (!row) push(README_PATH, 1, NUMBER_RULES.readme, "找不到「| Agent 倉庫可分析（L2） | A／B」列，無法比對 layer-status-summary.md");
      else if (row.m[1] !== l2[1] || row.m[2] !== l2[2]) push(README_PATH, row.line, NUMBER_RULES.readme, `L2 可分析：文件寫 ${row.m[1]}／${row.m[2]}，實際（summary）${l2[1]}／${l2[2]}`);
    }
    if (toolCount) {
      const tools = find(/PULSE_TOOLSET=core`?\s*共\s*(\d+)\s*個/);
      if (!tools) push(README_PATH, 1, NUMBER_RULES.readme, "找不到「PULSE_TOOLSET=core 共 N 個」，無法比對 mcp-tool-count.json");
      else if (Number(tools.m[1]) !== toolCount.core) push(README_PATH, tools.line, NUMBER_RULES.readme, `MCP core 工具數：文件寫 ${tools.m[1]}，實際（mcp-tool-count.json）${toolCount.core}`);
    }
  }
  return problems;
}

function main() {
  const i = process.argv.indexOf("--root");
  const root = i >= 0 ? resolve(process.argv[i + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const readIf = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null);
  const docs = {};
  const walk = (dir) => {
    if (!existsSync(join(root, dir))) return;
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) { if (e.name !== "archive" && e.name !== "node_modules") walk(rel); }
      else if (e.name.endsWith(".md")) docs[rel] = readFileSync(join(root, rel), "utf8");
    }
  };
  walk("docs");
  const tc = readIf(TOOL_COUNT_PATH);
  const problems = checkDocNumbers({ layerStatusSummary: readIf(LAYER_STATUS_SUMMARY), layerStatusCsv: readIf(LAYER_STATUS_CSV), toolCount: tc ? JSON.parse(tc) : null, docs, readme: readIf(README_PATH) });
  for (const p of problems) console.log(`${p.file}:${p.line} [${p.rule}] ${p.message}`);
  console.log(`check-doc-numbers：${problems.length} 個不一致。`);
  if (problems.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
