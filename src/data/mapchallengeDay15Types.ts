/**
 * 30 天地圖挑戰 Day 15「Inside Out — 誰的首都？」（模擬入口，2026-12-07）：人類活動強度 vs 森林棲地完整性。
 * 網址、色、級距、象限、定案數字的單一資料源，overlayRegistry（paint）、圖例、說明框都從這裡 import。
 *
 * 資料：public/mapchallenge/day15_inside_out_r8_v2.pmtiles（source layer day15_inside_out，z6–11），
 * 本島 H3 r8 55,453 格（每格約 0.66 km²）；產製 mini scripts/preprocess/build-mapchallenge-day15-pmtiles.py，
 * 上游 taipei-gis-analytics pipelines/analysis/day15_inside_out（scores/12_export_publish.py）。
 * 屬性：county、town、hp／ep（百分位 0–1）、hk／ek（5 級）、q（human／eco／low／unknown）、hc／ec（核心 1/0）、
 * ct（接觸帶 1/0）、dh／de（到最近人類活動核心／森林棲地核心 km）、ur（未涵蓋原因）。
 *
 * 缺資料不畫成 0：未涵蓋的格沒有 ek 屬性，fill 只畫有值的格，另一個子圖層用 F-3 缺值斜線畫未涵蓋。
 * 人類活動強度 hp／hk 是在全部 55,453 格排名（analytics human_pct_all），每格都有值，所以人類層沒有未涵蓋格；
 * 森林 ep 只在兩者都有值的格排名。
 * 站主範圍（2026-12-07）：只有這兩個指標，不放其他生態或族群相關的主題。
 */
import { paletteRamp, resampleRamp } from "../map/palettes";

export const MAPCHALLENGE_DAY15_URL = "./mapchallenge/day15_inside_out_r8_v2.pmtiles";
export const MAPCHALLENGE_DAY15_SOURCE_LAYER = "day15_inside_out";
export const MAPCHALLENGE_DAY15_MINZOOM = 6;
export const MAPCHALLENGE_DAY15_MAXZOOM = 11;
export const MAPCHALLENGE_DAY15_ATTRIBUTION =
  "人口：2020-11 電信信令；夜光：2025 NASA Black Marble；道路：OpenStreetMap 2026-06（ODbL）；土地覆蓋：2014–2026 混合（含 ESA WorldCover 2021，CC BY 4.0）；樹冠：Meta×WRI（CC BY 4.0）；林型：林業及自然保育署；建物：Global Building Atlas（非商用）";

/** sidebar 代表色 */
export const MAPCHALLENGE_DAY15_HUMAN_COLOR = "#db5d0b";
export const MAPCHALLENGE_DAY15_ECO_COLOR = "#3e851a";
export const MAPCHALLENGE_DAY15_QUADRANT_COLOR = "#c2338f";

export const MAPCHALLENGE_DAY15_LEVELS = 5;
/** 5 級的百分位區間（第 4、5 級＝核心＝各自前 25%） */
export const MAPCHALLENGE_DAY15_LEVEL_LABELS = ["0–25%", "25–50%", "50–75%", "75–90%", "90–100%"] as const;
export const MAPCHALLENGE_DAY15_CORE_LEVEL = 4;

export type MapchallengeDay15Metric = "human" | "eco";

export function mapchallengeDay15Ramp(metric: MapchallengeDay15Metric, isDark: boolean): string[] {
  return resampleRamp(paletteRamp(metric === "human" ? "YlOrBr" : "speed", isDark)!, MAPCHALLENGE_DAY15_LEVELS);
}

/** 屬性名：級別（缺＝未涵蓋）、百分位、核心旗標、到最近另一種核心的距離 */
export const MAPCHALLENGE_DAY15_PROPS = {
  human: { level: "hk", pct: "hp", core: "hc", dist: "dh" },
  eco: { level: "ek", pct: "ep", core: "ec", dist: "de" },
} as const;

/** 級別色：沒有級別（未涵蓋）的格由 filter 排除，這裡的 fallback 透明只是保險，不代表 0 */
export function mapchallengeDay15LevelColorExpr(metric: MapchallengeDay15Metric, isDark: boolean): unknown[] {
  const ramp = mapchallengeDay15Ramp(metric, isDark);
  return ["match", ["get", MAPCHALLENGE_DAY15_PROPS[metric].level], ...ramp.flatMap((c, i) => [i + 1, c]), "rgba(0,0,0,0)"];
}

/** 有值的格／未涵蓋的格 */
export const mapchallengeDay15HasLevel = (metric: MapchallengeDay15Metric): unknown[] => ["has", MAPCHALLENGE_DAY15_PROPS[metric].level];
export const mapchallengeDay15NoLevel = (metric: MapchallengeDay15Metric): unknown[] => ["!", ["has", MAPCHALLENGE_DAY15_PROPS[metric].level]];

// ── 四象限 ───────────────────────────────────────────────────
export type MapchallengeDay15Quadrant = "human" | "eco" | "low";

/** 順序＝圖例順序。雙高 0 格不列色，只在圖例說明寫。「雙低」用低透明中性灰（不代表沒有生態價值，見警語）。 */
export const MAPCHALLENGE_DAY15_QUADRANTS: readonly { value: MapchallengeDay15Quadrant; zh: string; color: string; km2: number }[] = [
  { value: "human", zh: "人高生低", color: "#d95926", km2: 8590 },
  { value: "eco", zh: "人低生高", color: "#199e70", km2: 8648 },
  { value: "low", zh: "雙低", color: "rgba(148,163,184,0.45)", km2: 17176 },
];
export const MAPCHALLENGE_DAY15_LOW_SWATCH = "#94a3b8";
export const MAPCHALLENGE_DAY15_LOW_SWATCH_OPACITY = 0.45;

export function mapchallengeDay15QuadrantColorExpr(): unknown[] {
  return ["match", ["get", "q"], ...MAPCHALLENGE_DAY15_QUADRANTS.flatMap((q) => [q.value, q.color]), "rgba(0,0,0,0)"];
}

export const mapchallengeDay15QuadrantKnown = (): unknown[] => ["in", ["get", "q"], ["literal", MAPCHALLENGE_DAY15_QUADRANTS.map((q) => q.value)]];
export const mapchallengeDay15QuadrantUnknown = (): unknown[] => ["==", ["get", "q"], "unknown"];

export function mapchallengeDay15Quadrant(v: unknown) {
  return MAPCHALLENGE_DAY15_QUADRANTS.find((q) => q.value === v);
}

/** 接觸帶外框色（三種象限色與暗淡底圖都分得開的洋紅） */
export const MAPCHALLENGE_DAY15_CONTACT_COLOR = "#e040c8";
export const mapchallengeDay15ContactFilter = (): unknown[] => ["==", ["get", "ct"], 1];

// ── 定案數字（analytics day15_publish_stats.json，站主 2026-12-07） ──
export const MAPCHALLENGE_DAY15_STATS = {
  unknownKm2: 1860,
  bothHighKm2: 0,
  contactKm2: 2985,
  contactSharePct: 8.2,
  spearman: -0.88,
  contactKm: 3,
  cellKm2: 0.66,
} as const;

/** 未涵蓋原因代碼（PMTiles `ur`）→ 白話 i18n key 尾碼 */
export const MAPCHALLENGE_DAY15_UNKNOWN_REASONS = ["water", "neutral", "ambiguous"] as const;
export type MapchallengeDay15UnknownReason = (typeof MAPCHALLENGE_DAY15_UNKNOWN_REASONS)[number];
