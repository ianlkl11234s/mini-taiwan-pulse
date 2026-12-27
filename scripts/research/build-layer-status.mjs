#!/usr/bin/env node
/**
 * 圖層總表（ADR-0014 D1）：778 層 × 三層狀態，由 script 產生、不手寫。
 *
 *   L1 可操作：manifest 內的圖層都可被搜尋／開關／描述（自動）。
 *   L2 可分析：spatial（倉庫有幾何表）／statistics（倉庫統計長表）／attribute（倉庫無幾何表）／
 *              browser_reader（只有舊的瀏覽器 reader）／none。
 *   L3 位置精度：倉庫 precision_class（official／address_geocode／google_geocode／village_centroid／proxy／unknown）；
 *              只決定答案的但書，不是關卡。
 *
 * 入倉狀態（AG-13／AG-14）：warehouse_status 欄以 pulse-data 登記簿為準（warehouse 區塊／stats_observations／
 *   _no_upstream／_display_only；其餘 missing＝在只減不增的基準 _warehouse_baseline.yaml）。涵蓋 manifest 全部國家
 *   （TW／JP／GB／KR／CA／IE／FR，另有 WORLD、SIM）；有違反入倉守門的層時印出並 exit 1。
 *   登記簿位置：PULSE_DATA_ROOT（預設主 checkout 隔壁的 ../pulse-data）。
 *
 * 輸入：layer manifest（upstream.datasets）、舊瀏覽器 reader 註冊、
 *       ../runtime/warehouse/{catalog.json,warehouse-extras.json}（PULSE_WAREHOUSE_DIR 可覆寫）、
 *       docs/features/general-analysis/layer-status-overrides.json（少量人工判斷）、
 *       layer-dataset-aliases.json（manifest upstream id 與倉庫 dataset 名稱不同時的對照）。
 * 輸出：docs/features/general-analysis/layer-status.csv 與 layer-status-summary.md。
 *
 * Run: npx vite-node --script scripts/research/build-layer-status.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAYER_MANIFEST, MANIFEST_KEYS } from "../../src/data/layerManifest.ts";
import { loadAllPacks } from "../../src/countries/packs.ts";
import { COUNTRIES } from "../../src/constants/countries.ts";
import { ensureStatisticsResearchDatasets, registeredDatasetsForLayer } from "../../src/research/researchDatasets.ts";
import { panelForExplorationLayers } from "../../src/research/explorationNavigation.ts";
import { layerAlias, sharedTableWarning } from "./layer-status-helpers.mjs";
import { checkWarehouseGate, indexRegistry } from "./layer-warehouse-status.mjs";

// PF-7: statistics-recipe datasets register after their lazily imported details load.
await loadAllPacks();
await ensureStatisticsResearchDatasets();

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const docsDir = resolve(root, "docs/features/general-analysis");
const warehouseDir = process.env.PULSE_WAREHOUSE_DIR ?? resolve(root, "../runtime/warehouse");

function readJson(path, fallback) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf-8")) : fallback;
}

// 登記簿：worktree 內 ../pulse-data 會解到 .worktrees/pulse-data，所以再試主 checkout 的隔壁。
const registryDir = [process.env.PULSE_DATA_ROOT, resolve(root, "../pulse-data"), resolve(root, "../../../pulse-data")]
  .filter(Boolean).map(dir => resolve(dir, "registry")).find(dir => existsSync(dir));
if (!registryDir) {
  console.error("pulse-data registry not found; set PULSE_DATA_ROOT to a pulse-data checkout.");
  process.exit(1);
}
const registryIndex = indexRegistry(readdirSync(registryDir).filter(name => name.endsWith(".yaml")).sort()
  .map(name => ({ name, text: readFileSync(resolve(registryDir, name), "utf-8") })));
const gate = checkWarehouseGate(MANIFEST_KEYS.map(key => ({
  key, datasets: (LAYER_MANIFEST[key].upstream?.datasets ?? []).map(dataset => dataset.datasetId),
})), registryIndex);

const catalogRaw = readJson(resolve(warehouseDir, "catalog.json"), null);
if (!catalogRaw) {
  console.error(`warehouse catalog not found under ${warehouseDir}; build the warehouse first (mcp/warehouse/build_warehouse.py).`);
  process.exit(1);
}
const catalog = Array.isArray(catalogRaw) ? catalogRaw : catalogRaw.datasets ?? [];
// PULSE_WAREHOUSE_VERSION：catalog.json 若是從特定倉庫版本（例如 R2 latest）匯出，標上版本，避免只看檔案日期誤以為是當天資料。
const catalogSource = `catalog.json ${new Date(statSync(resolve(warehouseDir, "catalog.json")).mtime).toISOString().slice(0, 10)}${process.env.PULSE_WAREHOUSE_VERSION ? `，倉庫 ${process.env.PULSE_WAREHOUSE_VERSION}` : ""}`;
const extras = readJson(resolve(warehouseDir, "warehouse-extras.json"), { countyCoverage: {}, statsDatasets: {} });
const overrides = readJson(resolve(docsDir, "layer-status-overrides.json"), {});
const aliases = readJson(resolve(docsDir, "layer-dataset-aliases.json"), { byUpstream: {}, byLayer: {} });
// 比較統計（statsComparison*）不在 manifest upstream，而是 recipe 指到倉庫統計長表的 dataset＋indicator。
const comparisonRecipes = new Map(
  readJson(resolve(root, "src/data/comparisonStatisticsRecipes.json"), []).map(recipe => [recipe.layer_key, recipe]),
);

const byDatasetId = new Map();
for (const entry of catalog) {
  const list = byDatasetId.get(entry.dataset_id) ?? [];
  list.push(entry);
  byDatasetId.set(entry.dataset_id, list);
}
const USABLE = new Set(["OK", "WARN"]);
// 哪些圖層會讀同一張倉庫表（不含明確指定 rowFilter 的圖層）；供共用表守門使用。
const tableUsers = new Map();
for (const key of MANIFEST_KEYS) {
  const entry = LAYER_MANIFEST[key];
  const declared = (entry.upstream?.datasets ?? []).map(dataset => dataset.datasetId);
  const alias = layerAlias(aliases.byLayer, key);
  const ids = new Set([...declared, ...declared.flatMap(id => aliases.byUpstream?.[id] ?? []), ...alias.datasets]);
  for (const id of ids) for (const item of byDatasetId.get(id) ?? []) {
    if (!USABLE.has(item.status) || alias.rowFilter) continue;
    if (!tableUsers.has(item.table)) tableUsers.set(item.table, new Set());
    tableUsers.get(item.table).add(key);
  }
}
const PANEL_LABEL = { statistics: "統計", world: "世界", simulation: "模擬" };
/** 「圖層」入口依國家主體分欄（2026-10-28 國家主體化；舊「日本」入口併入圖層入口的日本）。 */
const COUNTRY_PANEL_LABEL = { TW: "臺灣圖層", JP: "日本", FR: "法國", GB: "英國", KR: "南韓", CA: "加拿大", IE: "愛爾蘭", PH: "菲律賓", VN: "越南", TH: "泰國", TL: "東帝汶", ID: "印尼", LA: "寮國", MO: "澳門", HK: "香港", CN: "中國", US: "美國", NO: "挪威", EE: "愛沙尼亞", NL: "荷蘭", CH: "瑞士", LU: "盧森堡", AT: "奧地利", FI: "芬蘭", DK: "丹麥", MT: "馬爾他", MY: "馬來西亞", IN: "印度", SG: "新加坡", KH: "柬埔寨", PR: "波多黎各", GU: "關島", BN: "汶萊" };
/** 國別順序取自 COUNTRIES（pulse-data 國家清單正本的產生檔），之後是跨國與模擬。 */
const COUNTRY_ORDER = [...COUNTRIES.map(country => country.code), "WORLD", "SIM"];
function panelLabel(target) {
  if (target.panel === "layers") return COUNTRY_PANEL_LABEL[target.country ?? "TW"] ?? target.country;
  return PANEL_LABEL[target.panel] ?? target.panel;
}

function sourceKinds(entry) {
  const sources = Array.isArray(entry.source) ? entry.source : [entry.source];
  return [...new Set(sources.map(source => source?.kind).filter(Boolean))].join("+");
}

function coverageLabel(tables) {
  const counties = new Set();
  for (const table of tables) for (const code of Object.keys(extras.countyCoverage?.[table] ?? {})) counties.add(code);
  if (!tables.length) return "";
  if (counties.size === 0) return "unknown";
  return counties.size >= 20 ? "national" : `${counties.size} counties`;
}

function classify(key) {
  const entry = LAYER_MANIFEST[key];
  const declaredIds = (entry.upstream?.datasets ?? []).map(dataset => dataset.datasetId);
  const layerAliasEntry = layerAlias(aliases.byLayer, key);
  const upstreamIds = [...new Set([...declaredIds, ...declaredIds.flatMap(id => aliases.byUpstream?.[id] ?? []), ...layerAliasEntry.datasets])];
  const derivedIds = entry.upstream?.derivedFromDatasets ?? [];
  const warehouseEntries = upstreamIds.flatMap(id => byDatasetId.get(id) ?? []);
  const usable = warehouseEntries.filter(item => USABLE.has(item.status));
  const spatial = usable.filter(item => item.geometry_type && item.geometry_type !== "None" && Number(item.rows) > 0);
  const stats = upstreamIds.filter(id => extras.statsDatasets?.[id]);
  const recipe = comparisonRecipes.get(key);
  // F028: a recipe-only layer carries its recipe dataset into the emitted provenance (dataset_ids),
  // and its period comes from the matching recipe releases rather than the dataset-wide lastPeriod.
  const recipeMatched = Boolean(recipe && extras.statsDatasets?.[recipe.dataset_id]?.indicators?.includes(recipe.indicator_id));
  if (recipeMatched) stats.push(recipe.dataset_id);
  const recipePeriod = recipeMatched ? (recipe.release_options ?? []).map(option => option.period_end).filter(Boolean).sort().at(-1) ?? "" : "";
  const provenanceIds = recipeMatched && !upstreamIds.includes(recipe.dataset_id) ? [...upstreamIds, recipe.dataset_id] : upstreamIds;
  const browser = registeredDatasetsForLayer(key);
  const override = overrides[key] ?? {};

  let l2 = "none";
  let via = "";
  if (spatial.length) { l2 = "spatial"; via = "warehouse"; }
  else if (stats.length) { l2 = "statistics"; via = "warehouse"; }
  else if (usable.length) { l2 = "attribute"; via = "warehouse"; }
  else if (browser.length) { l2 = "browser_reader"; via = "browser"; }
  if (via === "warehouse" && browser.length) via = "warehouse+browser";

  let blocker = "";
  if (l2 === "none" || l2 === "browser_reader") {
    const status = entry.upstream?.status;
    if (status === "catalog_missing") blocker = "upstream_catalog_missing";
    else if (status === "pulse_only") blocker = derivedIds.length || entry.upstream?.derivedFromLayers?.length ? "derived_layer" : "pulse_only";
    else if (!upstreamIds.length) blocker = "no_upstream_dataset";
    else if (!warehouseEntries.length) blocker = "dataset_not_in_warehouse";
    else blocker = `warehouse_${[...new Set(warehouseEntries.map(item => item.status))].join("+")}`;
  }
  // A snapshot candidate is a pending ingestion decision, not a permanent veto.
  // Keep display/live/HOLD overrides authoritative; clear only candidates whose
  // declared dataset has actually passed the warehouse build.
  if (override.l2 && !(override.class === "snapshot_candidate" && via.startsWith("warehouse"))) {
    l2 = override.l2; blocker = override.note ? `override: ${override.note}` : "override";
  }

  const sharedWarning = sharedTableWarning({ spatial, rowFilter: layerAliasEntry.rowFilter, tableUsers });
  if (sharedWarning && l2 === "spatial") blocker = sharedWarning;
  const precision = [...new Set(spatial.map(item => item.precision_class ?? "unknown"))].join("+");
  const geometry = layerAliasEntry.geometry || [...new Set(spatial.map(item => String(item.geometry_type)))].join("+");
  const updated = [
    ...usable.map(item => item.last_updated ?? item.fetched_at).filter(Boolean),
    ...stats.filter(id => !(recipeMatched && id === recipe.dataset_id)).map(id => extras.statsDatasets[id].lastPeriod),
    recipePeriod,
  ].sort().at(-1) ?? "";
  const target = panelForExplorationLayers([key]);
  return {
    layer_key: key,
    label: entry.section === null ? "" : entry.label,
    country: entry.country ?? "TW",
    panel: panelLabel(target),
    theme: entry.section?.theme ?? "(orphan)",
    source_kind: sourceKinds(entry),
    upstream_status: entry.upstream?.status ?? "",
    dataset_ids: provenanceIds.join(" "),
    row_filter: layerAliasEntry.rowFilter,
    warehouse_tables: [...new Set(usable.map(item => item.table))].join(" "),
    geometry,
    updated: String(updated).slice(0, 10),
    coverage: coverageLabel(spatial.map(item => item.table)),
    l1_operable: "yes",
    l2_analysis: l2,
    l2_via: via,
    warehouse_status: gate.status.get(key),
    l3_precision: l2 === "spatial" ? precision || "unknown" : "",
    owner_only: entry.section && entry.gated ? "yes" : "",
    blocker,
    source_datasets: derivedIds.join(" "),
    source_layers: (entry.upstream?.derivedFromLayers ?? []).join(" "),
    analysis_note: override.note ?? "",
    description: String(entry.description ?? "").replace(/\s+/g, " ").slice(0, 140).trimEnd(),
  };
}

const rows = MANIFEST_KEYS.map(classify);
const columns = Object.keys(rows[0]);
const csvCell = value => /[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value);
writeFileSync(resolve(docsDir, "layer-status.csv"), [columns.join(","), ...rows.map(row => columns.map(column => csvCell(row[column])).join(","))].join("\n") + "\n");

const count = (list, key) => list.reduce((acc, row) => { acc[row[key]] = (acc[row[key]] ?? 0) + 1; return acc; }, {});
const L2_ORDER = ["spatial", "statistics", "attribute", "browser_reader", "none", "display_only"];
const panels = [...new Set(rows.map(row => row.panel))].sort((a, b) => {
  const rank = label => { const i = Object.values(COUNTRY_PANEL_LABEL).indexOf(label); return i < 0 ? 100 + Object.values(PANEL_LABEL).indexOf(label) : i; };
  return rank(a) - rank(b);
});
const WH_ORDER = ["warehouse", "statistics", "no_upstream", "display_only", "missing"];
const countries = [...new Set(rows.map(row => row.country))].sort((a, b) => COUNTRY_ORDER.indexOf(a) - COUNTRY_ORDER.indexOf(b));
const countryRows = countries.map(country => {
  const subset = rows.filter(row => row.country === country);
  const counts = count(subset, "warehouse_status");
  const inWarehouse = (counts.warehouse ?? 0) + (counts.statistics ?? 0);
  return [country, subset.length, ...WH_ORDER.map(status => counts[status] ?? 0), `${(inWarehouse / subset.length * 100).toFixed(1)}%`];
});
const whTotals = count(rows, "warehouse_status");
const table = (headers, body) => [`| ${headers.join(" | ")} |`, `|${headers.map(() => "---").join("|")}|`, ...body.map(cells => `| ${cells.join(" | ")} |`)].join("\n");
const l2Present = L2_ORDER.filter(l2 => rows.some(row => row.l2_analysis === l2));
const panelRows = panels.map(panel => {
  const subset = rows.filter(row => row.panel === panel);
  const counts = count(subset, "l2_analysis");
  return [panel, subset.length, ...l2Present.map(l2 => counts[l2] ?? 0)];
});
const totals = count(rows, "l2_analysis");
const analysable = rows.filter(row => ["spatial", "statistics", "attribute"].includes(row.l2_analysis) && row.blocker !== "unfiltered_shared_table").length;
const unfilteredShared = rows.filter(row => row.blocker === "unfiltered_shared_table").length;
const blockers = Object.entries(count(rows.filter(row => row.blocker), "blocker")).sort((a, b) => b[1] - a[1]);
const precision = Object.entries(count(rows.filter(row => row.l3_precision), "l3_precision")).sort((a, b) => b[1] - a[1]);
const coverage = Object.entries(count(rows.filter(row => row.coverage), "coverage")).sort((a, b) => b[1] - a[1]).slice(0, 8);

const summary = `# 圖層總表摘要

> 由 \`scripts/research/build-layer-status.mjs\` 產生，請勿手改；逐層明細見 [layer-status.csv](./layer-status.csv)。
> 依據 [ADR-0014](../../../../.gis-agent-system/decisions/0014-pulse-analysis-warehouse.md)：L1 可操作、L2 可分析、L3 位置精度（屬性，不是關卡）。
> L2 欄來自倉庫 catalog（\`${catalogSource}\`）；入倉狀態欄來自 pulse-data 登記簿（ADR-0023 成員清單 SSOT），兩者口徑不同時以入倉狀態為準。

- 圖層總數：**${rows.length}**；L1 可操作：**${rows.length}/${rows.length}**
- L2 倉庫可分析（spatial＋statistics＋attribute）：**${analysable}/${rows.length}**（${(analysable / rows.length * 100).toFixed(1)}%）
- 共用混合幾何表但缺逐層 rowFilter（不計入上列）：${unfilteredShared}
- 只有舊瀏覽器 reader：${totals.browser_reader ?? 0}；尚不可分析：${totals.none ?? 0}

## 各國入倉狀態（AG-14；以 pulse-data 登記簿為準）

${table(["國別", "圖層數", ...WH_ORDER, "入倉率"], countryRows)}

- 合計：入倉 ${(whTotals.warehouse ?? 0) + (whTotals.statistics ?? 0)}/${rows.length}（warehouse ${whTotals.warehouse ?? 0}、statistics ${whTotals.statistics ?? 0}）；DISPLAY_ONLY ${whTotals.display_only ?? 0}；外部圖磚等無上游 ${whTotals.no_upstream ?? 0}；未入倉（在只減不增基準）${whTotals.missing ?? 0}
- \`warehouse\`：登記條目有 warehouse 區塊；\`statistics\`：dataset 在 stats_observations；\`no_upstream\`：registry/_no_upstream.yaml；\`display_only\`：registry/_display_only.yaml（附解鎖條件）；\`missing\`：registry/_warehouse_baseline.yaml（AG-13 基準）
- WORLD＝跨國圖層，SIM＝模擬面板圖層。國別取 manifest \`country\`（未寫＝TW）。

## 各面板 L2 狀態

${table(["面板", "圖層數", ...l2Present], panelRows)}

## 尚不可分析的原因

${table(["原因", "圖層數"], blockers)}

- \`upstream_catalog_missing\`：manifest 未對應到 analytics 目錄 dataset（多為前端自建、即時或外部來源）。
- \`dataset_not_in_warehouse\`：有 upstream dataset，但 analytics 沒有可建表的 manifest／檔案。
- \`warehouse_SKIPPED_*\`／\`warehouse_FAILED\`：倉庫建置時略過或失敗，原因見 runtime \`build-report.json\`。
- \`derived_layer\`：由其他圖層或資料衍生（例如等時圈、覆蓋面），需另接衍生流程。

## L3 位置精度（spatial 圖層）

${table(["precision_class", "圖層數"], precision)}

## 空間涵蓋（spatial 圖層）

${table(["涵蓋", "圖層數"], coverage)}

「N counties」代表區域性資料集：跨地比較時，未涵蓋的縣市應標「未涵蓋」而非 0（引擎的 nearby_profile 已自動處理）。
`;
writeFileSync(resolve(docsDir, "layer-status-summary.md"), summary);
console.log(`layers=${rows.length} analysable=${analysable} ${JSON.stringify(totals)} warehouse=${JSON.stringify(whTotals)}`);
const gateProblems = [
  ...gate.violations.map(key => `沒入倉也沒標 DISPLAY_ONLY：${key}`),
  ...gate.staleBaseline.map(key => `基準該刪：${key}`),
  ...gate.incompleteDisplayOnly.map(key => `DISPLAY_ONLY 缺 reason／unlock：${key}`),
];
if (gateProblems.length) {
  console.error(`入倉守門（AG-13）${gateProblems.length} 項：\n  ${gateProblems.join("\n  ")}`);
  process.exit(1);
}
