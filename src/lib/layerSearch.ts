import { GATED_LAYERS } from "../components/sidebar/layerCatalog";
import { LAYER_MANIFEST, MANIFEST_KEYS, type LayerSource, type ManifestKey } from "../data/layerManifest";
import { isDataSourceBrowserVisible } from "../data/statisticsDataSources";
import type { UpstreamStatus } from "../data/upstreamRegistry";
import { onRecordExtended } from "../countries/slots";

/**
 * 少量使用者常用稱呼；圖層的名稱、說明、主題與來源仍一律由 manifest 派生。
 * 新增 alias 時只補「名稱本身不會自然命中」的同義詞，不在這裡重建 catalog。
 */
export const LAYER_SEARCH_ALIASES: Partial<Record<ManifestKey, readonly string[]>> = {
  medHospital: ["醫療", "急診", "hospital", "emergency", "台灣"],
  trafficAccidents2025: ["交通事故", "車禍", "A1", "A2", "死傷", "肇因", "traffic accident", "crash", "台灣"],
  trafficAccidents2026: ["交通事故", "車禍", "A1", "A2", "死傷", "肇因", "115 年", "traffic accident", "crash", "台灣"],
  eduSchoolEnrollment: ["學校", "學生數", "少子化", "國小", "國中", "高中職", "偏遠", "原住民學生", "小校", "school enrolment", "pupils", "台灣"],
  learningSites: ["終身學習", "樂齡", "新住民學習中心", "社區大學", "社大", "lifelong learning", "community college", "台灣"],
  twTaoyuanReportGrid: ["桃園", "民眾檢舉", "檢舉違規", "違停", "格網", "taoyuan", "citizen report"],
  twAccidentHotspots: ["事故", "路口", "易肇事", "群聚", "熱點", "車禍", "crash hotspot", "accident", "台灣"],
  techEnforcement: ["科技執法", "闖紅燈", "違停", "不停讓行人", "測速", "區間測速", "路口", "tech enforcement", "red light", "speed camera", "台灣"],
  trafficAccidentsTaichungA3: ["交通事故", "車禍", "A3", "財損", "臺中", "台中", "traffic accident", "property damage", "Taichung"],
  jpTrafficAccidents2025: ["交通事故", "車禍", "人身事故", "死亡事故", "死傷", "traffic accident", "crash", "日本", "Japan", "警察庁"],
  fireHydrants: ["消防栓", "台水", "自來水", "hydrant", "消防"],
  disasterResourceSites: ["救災資源", "救災物資", "機具", "發電機", "救護車", "整備", "disaster resource"],
  tsunamiSirens: ["海嘯", "警報臺", "警報台", "警報器", "tsunami", "siren", "民防"],
  nuclearEpzEvacuation: ["核電", "核電廠", "核子事故", "集結點", "收容", "疏散", "緊急應變計畫區", "EPZ", "nuclear"],
  firingNoticeAreas: ["射擊", "實彈", "射擊公告", "海軍", "海巡", "演訓", "live fire", "firing"],
  emergencyHospitals: ["急救責任醫院", "急診", "分級", "重度級", "中度級", "一般級", "emergency hospital", "trauma", "醫療", "台灣"],
  typhoonTracks: ["颱風", "typhoon", "風圈", "暴風圈", "氣象署"],
  typhoonAgencyForecasts: ["颱風", "typhoon", "預報路徑", "多國預報", "NCDR"],
  floodAlerts: ["淹水", "防汛", "flood"],
  airports: ["航空", "airport"],
  jpAirports: ["日本機場", "japan airport"],
  historicalFlightTrails: ["歷史航班", "歷史飛行", "飛行軌跡", "flight trail", "RCTP"],
  jpHistoricalFlightTrails: ["日本歷史航班", "歷史飛行", "飛行軌跡", "flight trail", "RJTT"],
  // 2026-12-17 說明改白話後，從 description 移來的來源縮寫（processing／note 也沒有，不補會搜不到）
  lifelineAlerts: ["NCDR"],
  industrialPowerPlant: ["OSM", "OpenStreetMap"],
  drinkingWaterPoints: ["OSM", "OpenStreetMap"],
  bicycleSupport: ["OSM", "OpenStreetMap"],
};

export interface LayerSearchResult {
  key: ManifestKey;
  label: string;
  description: string;
  topics: readonly string[];
  aliases: readonly string[];
  theme: string | null;
  group: string | null;
  /** Manifest upstream metadata; this is registration lineage, not a live source check. */
  upstream: { status: UpstreamStatus; datasetIds: readonly string[] };
  /** Manifest source kinds, including every source for multi-source layers. */
  sourceKinds: readonly LayerSource["kind"][];
  /** Manifest source IDs when the loader has one; custom sources intentionally have none. */
  sourceIds: readonly string[];
  source: string;
  score: number;
}

interface SearchDocument extends LayerSearchResult {
  normalized: {
    key: string;
    label: string;
    aliases: string;
    description: string;
    topics: string;
    source: string;
    section: string;
  };
}

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/臺/g, "台")
    .replace(/[\s_\-/.]+/g, " ")
    .trim();
}

function queryTerms(query: string): string[] {
  return [...new Set(normalize(query).split(" ").filter(Boolean))];
}

function sourceKinds(key: ManifestKey): LayerSource["kind"][] {
  const source = LAYER_MANIFEST[key].source;
  return [...new Set((Array.isArray(source) ? source : [source]).map((item) => item.kind))];
}

function sourceIds(key: ManifestKey): string[] {
  const source = LAYER_MANIFEST[key].source;
  return [...new Set((Array.isArray(source) ? source : [source]).flatMap((item) =>
    item.kind === "custom" ? [] : [item.sourceId],
  ))];
}

function sourceKindLabel(kind: LayerSource["kind"]): string {
  switch (kind) {
    case "geojson": return "GeoJSON 靜態檔";
    case "pmtiles": return "PMTiles 向量切片";
    case "supabase": return "Supabase 動態資料";
    case "custom": return "自訂載入";
  }
}

function sourceStatusLabel(status: UpstreamStatus): string {
  switch (status) {
    case "verified": return "來源登記已核對";
    case "pulse_only": return "本站衍生";
    case "catalog_missing": return "來源目錄待補";
  }
}

function sourceSummary(key: ManifestKey): string {
  const upstream = LAYER_MANIFEST[key].upstream;
  const datasets = upstream.datasets.map((dataset) => dataset.datasetId);
  const kinds = sourceKinds(key).map(sourceKindLabel);
  const ids = sourceIds(key);
  return [
    `上游：${sourceStatusLabel(upstream.status)}`,
    datasets.length ? `資料集：${datasets.join("、")}` : null,
    `載入：${kinds.join("、")}`,
    ids.length ? `來源識別：${ids.join("、")}` : null,
  ].filter(Boolean).join(" · ");
}

/** Search-only implementation metadata. Never return this free-form text to callers. */
function sourceSearchText(key: ManifestKey): string {
  const upstream = LAYER_MANIFEST[key].upstream;
  const source = Array.isArray(LAYER_MANIFEST[key].source)
    ? LAYER_MANIFEST[key].source
    : [LAYER_MANIFEST[key].source];
  const sourceDetails = source.map((item) => {
    if (item.kind === "custom") return item.note;
    return [item.sourceId, "url" in item ? item.url : item.fallbackUrl].join(" ");
  }).join(" ");
  const note = "note" in upstream ? upstream.note ?? "" : "";
  const processing = "processing" in upstream ? upstream.processing ?? "" : "";
  return [sourceSummary(key), upstream.status, note, processing, sourceDetails].join(" ");
}

function searchableKeys(includeLocalComparisonRecipes: boolean): ManifestKey[] {
  return MANIFEST_KEYS.filter((key) =>
    LAYER_MANIFEST[key].section !== null
    && (includeLocalComparisonRecipes || isDataSourceBrowserVisible(key)),
  );
}

/** 建立一次即可重用的 deterministic manifest 搜尋索引。 */
export function buildLayerSearchIndex(options: { includeLocalComparisonRecipes?: boolean } = {}): readonly SearchDocument[] {
  const includeLocalComparisonRecipes = options.includeLocalComparisonRecipes ?? false;
  // Orphans have no supported sidebar action. Local-only comparison recipes stay out of production.
  // Gated entries remain here; callers with an authorized empty lockedKeys set may search them.
  return searchableKeys(includeLocalComparisonRecipes).map((key) => {
    const entry = LAYER_MANIFEST[key];
    const aliases = LAYER_SEARCH_ALIASES[key] ?? [];
    const theme = entry.section?.theme ?? null;
    const group = entry.section?.group ?? null;
    const kinds = sourceKinds(key);
    const ids = sourceIds(key);
    const source = sourceSummary(key);
    return {
      key,
      label: entry.section === null ? key : entry.label,
      description: entry.description,
      topics: entry.topics,
      aliases,
      theme,
      group,
      upstream: { status: entry.upstream.status, datasetIds: entry.upstream.datasets.map((dataset) => dataset.datasetId) },
      sourceKinds: kinds,
      sourceIds: ids,
      source,
      score: 0,
      normalized: {
        key: normalize(key),
        label: normalize(entry.section === null ? key : entry.label),
        aliases: normalize(aliases.join(" ")),
        description: normalize(entry.description),
        topics: normalize(entry.topics.join(" ")),
        source: normalize(sourceSearchText(key)),
        section: normalize([theme, group].filter(Boolean).join(" ")),
      },
    };
  });
}

let layerSearchIndex: readonly SearchDocument[] | null = null;

/**
 * 全站搜尋索引（B1 P4）：第一次搜尋（或第一次需要完整索引）時才建，不在模組載入時建。
 * 本階段外國 manifest 仍靜態存在，所以直接建完整索引；P5 起外國細節改由國家包補上時，建立時機不用再動。
 */
export function getLayerSearchIndex(): readonly SearchDocument[] {
  layerSearchIndex ??= buildLayerSearchIndex({ includeLocalComparisonRecipes: Boolean(import.meta.env?.DEV) });
  return layerSearchIndex;
}

let layerSearchLabels: Readonly<Record<string, string>> | null = null;
// 國家包載入（B1 P5a）後 manifest 多了圖層：快取重建
onRecordExtended("layerManifest", () => { layerSearchIndex = null; layerSearchLabels = null; });

/** key → 顯示名稱（與搜尋索引同一組圖層）。只讀名稱、不建全文索引，開站就能便宜地用（會員清單、場景還原）。 */
export function getLayerSearchLabels(): Readonly<Record<string, string>> {
  layerSearchLabels ??= Object.fromEntries(
    searchableKeys(Boolean(import.meta.env?.DEV)).map((key) => { const entry = LAYER_MANIFEST[key]; return [key, entry.section === null ? key : entry.label] as const; }),
  );
  return layerSearchLabels;
}

function scoreTerm(doc: SearchDocument, term: string): number {
  if (doc.normalized.key === term || doc.normalized.label === term) return 1000;
  if (doc.normalized.aliases.split(" ").includes(term)) return 800;
  if (doc.normalized.key.startsWith(term) || doc.normalized.label.startsWith(term)) return 500;
  if (doc.normalized.key.includes(term) || doc.normalized.label.includes(term)) return 350;
  if (doc.normalized.aliases.includes(term)) return 250;
  if (doc.normalized.topics.includes(term) || doc.normalized.section.includes(term)) return 150;
  if (doc.normalized.description.includes(term)) return 100;
  if (doc.normalized.source.includes(term)) return 50;
  return 0;
}

/**
 * 每個關鍵字都必須命中，排序規則固定：stable key/name > alias > prefix/詞彙 > 描述/來源。
 * 收藏只在完全同分時做偏好，不能蓋過明確查詢意圖。
 */
export function searchLayers(
  query: string,
  options: {
    limit?: number;
    favoriteKeys?: ReadonlySet<string>;
    scopeKeys?: ReadonlySet<string>;
    contextByKey?: ReadonlyMap<string, string>;
    /** Effective caller locks. Omit only when no auth context exists; then static sensitive keys fail closed. */
    lockedKeys?: ReadonlySet<string>;
    /**
     * 預設 true：上鎖圖層不出結果（Agent 等程式化路徑 fail-closed）。
     * 面板搜尋傳 false：上鎖圖層照常列出、由列本身顯示鎖頭並走權限提示（spec §5.5，2026-11-06）。
     */
    excludeLocked?: boolean;
  } = {},
): LayerSearchResult[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [];
  const limit = options.limit ?? Number.MAX_SAFE_INTEGER;
  const lockedKeys = options.excludeLocked === false ? null : options.lockedKeys ?? GATED_LAYERS;
  return getLayerSearchIndex()
    .filter((doc) => (!options.scopeKeys || options.scopeKeys.has(doc.key)) && !lockedKeys?.has(doc.key))
    .map((doc) => {
      const context = normalize(options.contextByKey?.get(doc.key) ?? "");
      const scores = terms.map((term) => Math.max(scoreTerm(doc, term), context.includes(term) ? 150 : 0));
      if (scores.some((score) => score === 0)) return null;
      return { ...doc, score: scores.reduce((sum, score) => sum + score, 0) };
    })
    .filter((doc): doc is SearchDocument => doc !== null)
    .sort((a, b) =>
      b.score - a.score ||
      Number(options.favoriteKeys?.has(b.key) ?? false) - Number(options.favoriteKeys?.has(a.key) ?? false) ||
      a.key.localeCompare(b.key),
    )
    .slice(0, limit)
    .map(({ normalized: _normalized, ...result }) => result);
}
