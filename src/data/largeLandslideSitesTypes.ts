/**
 * 大型崩塌地點（2004–2025，公開，2026-12-11）：919 處連續面積 ≥10 公頃的崩塌，點（縮小）＋範圍多邊形（放大）。
 * 零 import（layerManifest 只能 import 純常數檔）；overlayRegistry、repPointLayers、圖例、說明框都從這裡讀色與網址。
 *
 * 資料：analytics hazards/large_landslide_sites（口徑 docs/deep-dives/2026-12-large-landslides/）。
 * 顏色＝「現在恢復程度」（ri_class）：現在 Sentinel-2 綠度 ÷ 周邊森林綠度。四級用 ColorBrewer BrBG 4 級（棕→米黃→淺青→青綠，色盲安全）：
 * 紅綠色盲模擬（Machado）下相鄰兩級的 CIELAB 色差都 ≥27（原本紅橘黃綠在紅綠色盲下「部分長回」與「大致長回」只差 8–11，分不開）。
 * 「無資料」灰藍（#94a3b8），圖例用缺值斜線。
 * 缺值＝PMTiles 內沒有該欄（tippecanoe 丟 null），一律當「無資料」，不是 0。
 */

export const LARGE_LANDSLIDE_SITES_COLOR = "#a6611a";

export const LARGE_LANDSLIDE_SITES_URL = "./hazards/large_landslide_sites_2004_2025.pmtiles";
export const LARGE_LANDSLIDE_SITES_SOURCE_LAYER = "large_landslide_sites";
export const LARGE_LANDSLIDE_SITES_POINTS_FILE = "hazards/large_landslide_sites_2004_2025_points.pmtiles";
export const LARGE_LANDSLIDE_SITES_POINTS_SOURCE_LAYER = "large_landslide_sites_points";
export const LARGE_LANDSLIDE_SITES_COUNT = 919;
export const LARGE_LANDSLIDE_SITES_MINZOOM = 8;
export const LARGE_LANDSLIDE_SITES_MAXZOOM = 14;
/** 範圍多邊形從這一級開始畫；更小的縮放由代表點（依最大面積分大小）接手 */
export const LARGE_LANDSLIDE_SITES_POLYGON_FROM_ZOOM = 10;

export const LARGE_LANDSLIDE_SITES_ATTRIBUTION =
  "農業部農村發展及水土保持署事件型崩塌目錄（政府資料開放授權條款第1版）；Contains modified Copernicus Sentinel data 2025–2026";

export type LargeLandslideRecoveryClass = "bare" | "partial" | "mostly" | "forest" | "unknown";

/** 順序＝圖例順序。門檻對應 analytics 的 ri_class：RI <0.4／0.4–0.7／0.7–0.9／≥0.9 */
export const LARGE_LANDSLIDE_RECOVERY_CLASSES: readonly { value: LargeLandslideRecoveryClass; label: string; range: string; color: string }[] = [
  { value: "bare", label: "仍大多裸露", range: "不到周邊森林的 4 成", color: "#a6611a" },
  { value: "partial", label: "部分長回", range: "周邊森林的 4–7 成", color: "#dfc27d" },
  { value: "mostly", label: "大致長回", range: "周邊森林的 7–9 成", color: "#80cdc1" },
  { value: "forest", label: "接近周邊森林", range: "周邊森林的 9 成以上", color: "#018571" },
  { value: "unknown", label: "無資料", range: "", color: "#94a3b8" },
];

export function largeLandslideRecoveryColorExpr(): unknown[] {
  const unknown = LARGE_LANDSLIDE_RECOVERY_CLASSES.find((c) => c.value === "unknown")!;
  return ["match", ["get", "ri_class"],
    ...LARGE_LANDSLIDE_RECOVERY_CLASSES.filter((c) => c.value !== "unknown").flatMap((c) => [c.value, c.color]),
    unknown.color];
}

/** 最大面積（公頃）分級 → 點半徑（px，乘大小滑桿比例）：<20、20–50、50–100、≥100 */
export const LARGE_LANDSLIDE_SIZE_STEPS = [
  { from: 0, radius: 4, label: "10–20 公頃" },
  { from: 20, radius: 5.5, label: "20–50 公頃" },
  { from: 50, radius: 7.5, label: "50–100 公頃" },
  { from: 100, radius: 10, label: "100 公頃以上" },
] as const;

export function largeLandslideRadiusExpr(scale = 1): unknown[] {
  const [first, ...rest] = LARGE_LANDSLIDE_SIZE_STEPS;
  return ["step", ["to-number", ["get", "area_max_ha"], 10], first.radius * scale, ...rest.flatMap((s) => [s.from, s.radius * scale])];
}

export function largeLandslideRecoveryClass(v: unknown): LargeLandslideRecoveryClass {
  return LARGE_LANDSLIDE_RECOVERY_CLASSES.find((c) => c.value === v)?.value ?? "unknown";
}
