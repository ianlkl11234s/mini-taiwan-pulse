// 日本雪況歷史兩層（2026-12-04，30 天挑戰 Day 1）的規格、色階與表達式（不含 React；params.ts 只能 import 這支）。
//  - jpSnowStationSeasonal：氣象廳測站逐冬最深積雪（寒候年，1879/80–2025/26）。PMTiles 每站一點，每冬一個 `s<結束年>` 欄位。
//  - jpSnowNormals1km：国土数値情報 G02-22 平年值（1991–2020）1 km 網格最深積雪，非商用、僅展示。
// 資料與欄位：analytics docs/data-catalog/climate/jp_snow_*.md；UX 規劃：docs/topic-research/jp_ski_snow/history/layer-plan.md。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { opacitySlider, scaleSlider } from "../../data/layerParamsSpec";

type Expr = unknown[];

export const JP_SNOW_STATION_FILE = "jp_snow_station_seasonal_max.pmtiles";
export const JP_SNOW_STATION_SOURCE_LAYER = "jp_snow_station_seasonal_max";
export const JP_SNOW_NORMALS_FILE = "jp_snow_normals_1km.pmtiles";
export const JP_SNOW_NORMALS_SOURCE_LAYER = "jp_snow_normals_1km";

/** 深色底圖上可讀的循序色階（淺藍→藍→紫→洋紅→黃），分段不插值（不暗示精確）；單位 cm。 */
export const JP_SNOW_BANDS = [
  { min: 1, color: "#dbeafe", label: "1–19" },
  { min: 20, color: "#93c5fd", label: "20–49" },
  { min: 50, color: "#3b82f6", label: "50–99" },
  { min: 100, color: "#7c3aed", label: "100–199" },
  { min: 200, color: "#c026d3", label: "200–299" },
  { min: 300, color: "#fde047", label: "≥300" },
] as const;
export const JP_SNOW_NO_SNOW_COLOR = "#e5e7eb";
export const JP_SNOW_MISSING_COLOR = "#6b7280";

/** 數值表達式（cm）→ 分段色。 */
export function jpSnowBandColor(value: Expr): Expr {
  const e: Expr = ["step", value, JP_SNOW_BANDS[0].color];
  for (const b of JP_SNOW_BANDS.slice(1)) e.push(b.min, b.color);
  return e;
}

// ── 測站逐冬 ──
export const JP_SNOW_SEASON_MIN = 1880; // 1879/80
export const JP_SNOW_SEASON_MAX = 2026; // 2025/26：最後完整的冬（進行中的 2026/27 不在資料內）
/** 寒候年結束年 → 「2025/26」。 */
export const jpSeasonLabel = (endYear: number): string => `${endYear - 1}/${String(endYear).slice(-2)}`;
export const JP_SNOW_STATION_MODES = [
  { value: "season", label: "指定的冬" },
  { value: "record", label: "歷年紀錄最大" },
  { value: "mean30", label: "最近 30 季平均" },
] as const;

/** 該站在 `season` 這冬的狀態：value＝有效值；no_snow＝`--` 現象なし；其餘（`]` 資料不足、`×`、未觀測）＝missing。 */
export const jpSnowSeasonField = (season: number): string => `s${season}`;
const flagsHas = (season: number, flag: string): Expr => ["in", `"${season}":"${flag}"`, ["to-string", ["coalesce", ["get", "q_flags"], ""]]];

export interface JpSnowStationExprs { value: Expr; hasValue: Expr; noSnow: Expr; color: Expr; radius: Expr; sortKey: Expr }
export function jpSnowStationExprs(modeIdx: number, season: number, scale: number): JpSnowStationExprs {
  const mode = JP_SNOW_STATION_MODES[modeIdx]?.value ?? "season";
  const prop = mode === "record" ? "record_max_cm" : mode === "mean30" ? "mean_last30_cm" : jpSnowSeasonField(season);
  const raw: Expr = ["get", prop];
  const value: Expr = ["to-number", ["coalesce", raw, -1], -1];
  const hasValue: Expr = [">=", value, 0];
  const noSnow: Expr = mode === "season" ? ["all", ["!", hasValue], flagsHas(season, "--")] : ["==", 1, 0];
  const sqrt: Expr = ["sqrt", ["max", value, 0]];
  // 縮放曲線只能在最外層（Mapbox 一個表達式只准一個 zoom interpolate）：每個縮放停點各自 case
  const at = (lo: number, k: number, small: number): Expr => ["*", scale, ["case", hasValue, ["+", lo, ["*", k, sqrt]], small]];
  const radius: Expr = ["interpolate", ["linear"], ["zoom"], 3, at(2, 0.24, 2.2), 9, at(3.5, 0.5, 3.5)];
  const color: Expr = ["case", hasValue, jpSnowBandColor(value), noSnow, JP_SNOW_NO_SNOW_COLOR, JP_SNOW_MISSING_COLOR];
  return { value, hasValue, noSnow, color, radius, sortKey: ["-", 0, value] };
}

// ── 1 km 平年值網格 ──
export const JP_SNOW_NORMALS_FIELDS = [
  { value: "snow_annual", label: "年（全年最深）", short: "年" },
  { value: "snow_dec", label: "12 月", short: "12 月" },
  { value: "snow_jan", label: "1 月", short: "1 月" },
  { value: "snow_feb", label: "2 月", short: "2 月" },
  { value: "snow_mar", label: "3 月", short: "3 月" },
] as const;
export const JP_SNOW_NORMALS_MAXZOOM = 10;
export const jpSnowNormalsValue = (modeIdx: number): Expr => ["to-number", ["coalesce", ["get", JP_SNOW_NORMALS_FIELDS[modeIdx]?.value ?? "snow_annual"], 0], 0];
export const jpSnowNormalsColor = (modeIdx: number): Expr => jpSnowBandColor(jpSnowNormalsValue(modeIdx));
/** 缺值與 0 不畫（0＝平年無積雪；缺值＝原典沒有此格，約北緯 34.7 度以南）。 */
export const jpSnowNormalsFilter = (modeIdx: number): Expr => [">", jpSnowNormalsValue(modeIdx), 0];

export const JP_SNOW_STATION_OPACITY = 0.9;
export const JP_SNOW_NORMALS_OPACITY = 0.7;

export const JP_SNOW_HISTORY_PARAMS: Record<"jpSnowStationSeasonal" | "jpSnowNormals1km", LayerParamSpec[]> = {
  jpSnowStationSeasonal: [
    {
      kind: "select", category: "data", name: "jpSnowStationSeasonalMode", label: "顯示", default: "season",
      options: JP_SNOW_STATION_MODES.map((m) => ({ label: m.label, value: m.value })),
      out: "jpSnowStationSeasonalModeIdx", encode: JP_SNOW_STATION_MODES.map((m) => m.value),
    },
    {
      kind: "slider", category: "data", name: "jpSnowStationSeasonalSeason", labelPrefix: "冬季", digits: 0,
      labelByValue: Object.fromEntries(Array.from({ length: JP_SNOW_SEASON_MAX - JP_SNOW_SEASON_MIN + 1 }, (_, i) => [String(JP_SNOW_SEASON_MIN + i), jpSeasonLabel(JP_SNOW_SEASON_MIN + i)])),
      default: JP_SNOW_SEASON_MAX, min: JP_SNOW_SEASON_MIN, max: JP_SNOW_SEASON_MAX, step: 1,
      showWhen: { param: "jpSnowStationSeasonalMode", equals: "season" },
    },
    opacitySlider("jpSnowStationSeasonalOpacity", JP_SNOW_STATION_OPACITY),
    scaleSlider("jpSnowStationSeasonalScale", 1),
  ],
  jpSnowNormals1km: [
    {
      kind: "select", category: "data", name: "jpSnowNormalsMonth", label: "月份", default: "snow_annual",
      options: JP_SNOW_NORMALS_FIELDS.map((m) => ({ label: m.label, value: m.value })),
      out: "jpSnowNormalsMonthIdx", encode: JP_SNOW_NORMALS_FIELDS.map((m) => m.value),
    },
    opacitySlider("jpSnowNormalsOpacity", JP_SNOW_NORMALS_OPACITY),
  ],
};
