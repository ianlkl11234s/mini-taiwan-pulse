/**
 * 衛星植被擾動（實驗，模擬面板，站主限定，2026-12-09）：NASA OPERA DIST（HLS，30 m）四層的單一資料源。
 * 零 import（layerManifest 只能 import 純常數檔）；hook、overlayRegistry、圖例、說明框都從這裡讀色與網址。
 *
 * - operaDistAnnual：GIBS `OPERA_L3_DIST-ANN-HLS_Color_Index` 年度總表（date＝YYYY-01-01，2023–2025）。
 * - operaDistAlert：GIBS `OPERA_L3_DIST-ALERT-HLS_Color_Index` 逐日警報（date＝時間軸台北日期）。
 * - operaDistEvents：analytics 把 ANN 轉成事件面（PMTiles，資料由 analytics 產出，2026-12-09 待到檔）。
 * - operaDistQuake：花蓮 0403 地震崩塌面＋三期 Sentinel-2 真彩影像（PMTiles，同上待到檔）。
 *
 * GIBS 上游實測（2026-12-09，epsg3857/best WMTSCapabilities）：TileMatrixSet GoogleMapsCompatible_Level12（z0–12），
 * 256px 調色盤 PNG；色表即官方 DIST 色表（下方 OPERA_DIST_CLASSES），沒拍到／無資料是透明，
 * 「無擾動」是不透明深灰 (18,18,18) → 前端用 raster-color 去背（見 operaDistRasterColor）。
 */

// ── 代表色（sidebar）──────────────────────────────────────────
export const OPERA_DIST_ANNUAL_COLOR = "#e01b07";
export const OPERA_DIST_ALERT_COLOR = "#e48727";
export const OPERA_DIST_EVENTS_COLOR = "#dee043";
export const OPERA_DIST_QUAKE_COLOR = "#a3a3a3";

export const OPERA_DIST_GIBS_ATTRIBUTION =
  "NASA OPERA DIST-ALERT／DIST-ANN v1（Harmonized Landsat Sentinel-2，30 m）· imagery provided by NASA GIBS, part of NASA ESDIS";
/** 向量事件面／地震塊（由 analytics 從 DIST-ANN 年度總表整理）的出處 */
export const OPERA_DIST_ATTRIBUTION = "NASA OPERA DIST-ANN v1（Harmonized Landsat Sentinel-2，30 m），Mini Taiwan Pulse 整理成事件面";
export const OPERA_DIST_PRODUCT_URL = "https://www.jpl.nasa.gov/go/opera/products/dist-product/";

// ── 官方狀態色表（ANN 與 ALERT 共用同一張色表；GIBS 圖磚內建）──────────
export interface OperaDistClass {
  /** 官方狀態碼 */
  code: number;
  rgb: readonly [number, number, number];
  label: string;
  /** 出現在哪個產品 */
  ann: boolean;
  alert: boolean;
}

export const OPERA_DIST_CLASSES: readonly OperaDistClass[] = [
  { code: 0, rgb: [18, 18, 18], label: "無擾動（不顯示）", ann: true, alert: true },
  { code: 1, rgb: [0, 85, 85], label: "首次偵測・損失 <50%", ann: false, alert: true },
  { code: 2, rgb: [137, 127, 78], label: "暫定・損失 <50%", ann: false, alert: true },
  { code: 3, rgb: [222, 224, 67], label: "已確認・損失 <50%（進行中）", ann: true, alert: true },
  { code: 4, rgb: [0, 136, 136], label: "首次偵測・損失 ≥50%", ann: false, alert: true },
  { code: 5, rgb: [228, 135, 39], label: "暫定・損失 ≥50%", ann: false, alert: true },
  { code: 6, rgb: [224, 27, 7], label: "已確認・損失 ≥50%（進行中）", ann: true, alert: true },
  { code: 7, rgb: [119, 119, 119], label: "已確認・損失 <50%・已結束", ann: true, alert: true },
  { code: 8, rgb: [221, 221, 221], label: "已確認・損失 ≥50%・已結束", ann: true, alert: true },
  { code: 9, rgb: [51, 51, 51], label: "已確認・損失 <50%・前一年開始", ann: true, alert: false },
  { code: 10, rgb: [68, 68, 68], label: "已確認・損失 ≥50%・前一年開始", ann: true, alert: false },
];

export const operaDistRgb = (c: OperaDistClass): string => `rgb(${c.rgb.join(", ")})`;

/**
 * 去背：raster-color 把 RGB 混成一個值再用 step 對回原色，只有「無擾動」那一格給透明。
 * mapbox 的 raster-value＝mix·RGB（各通道 0–1；computeRasterColorMix 的 ×255 與 adjustColorMix 的 ÷255 互消），
 * 色票 ramp 解析度 1024。權重 [0.25, 2.25, 2.25] 是在 11 色之間把最小間距拉到全距 4.8% 的組合（約 50 格 ramp），
 * 門檻取相鄰兩色的中點；raster-resampling 一定要 nearest（linear 會在交界混出別類的值）。
 */
export const OPERA_DIST_COLOR_MIX: readonly [number, number, number, number] = [0.25, 2.25, 2.25, 0];
export const OPERA_DIST_COLOR_RANGE: readonly [number, number] = [0, 4.4];

export function operaDistMixValue(rgb: readonly [number, number, number]): number {
  const [mr, mg, mb] = OPERA_DIST_COLOR_MIX;
  return (mr * rgb[0] + mg * rgb[1] + mb * rgb[2]) / 255;
}

/** raster-color 的 step 運算式（第一段與「無擾動」透明，其餘照官方原色） */
export function operaDistRasterColor(): unknown[] {
  const sorted = [...OPERA_DIST_CLASSES].map((c) => ({ c, v: operaDistMixValue(c.rgb) })).sort((a, b) => a.v - b.v);
  const expr: unknown[] = ["step", ["raster-value"], "rgba(0, 0, 0, 0)"];
  sorted.forEach(({ c, v }, i) => {
    const threshold = i === 0 ? v / 2 : (sorted[i - 1]!.v + v) / 2;
    expr.push(threshold, c.code === 0 ? "rgba(0, 0, 0, 0)" : operaDistRgb(c));
  });
  return expr;
}

// ── GIBS 圖磚 ───────────────────────────────────────────────
export const OPERA_DIST_GIBS_MAX_ZOOM = 12;
/**
 * 上游是 256px 圖磚，這裡宣告 512：mapbox 改用低一級的圖磚放大顯示，永遠不縮小，
 * 就不會用到 mipmap（mipmap 是平均色，縮小時會混出別類的值，去背後在交界出現青色雜點；2026-12-09 實測）。
 * 代價是同縮放下少一級細節；z12 一格約 35 m，與 30 m 原始解析度相近。
 */
export const OPERA_DIST_GIBS_TILE_SIZE = 512;

export type OperaDistGibsKind = "annual" | "alert";
export const OPERA_DIST_GIBS_LAYERS: Record<OperaDistGibsKind, string> = {
  annual: "OPERA_L3_DIST-ANN-HLS_Color_Index",
  alert: "OPERA_L3_DIST-ALERT-HLS_Color_Index",
};

export function operaDistGibsTileUrl(kind: OperaDistGibsKind, date: string): string {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${OPERA_DIST_GIBS_LAYERS[kind]}/default/${date}/GoogleMapsCompatible_Level12/{z}/{y}/{x}.png`;
}

/** 年度總表：GIBS 時間維度 2023-01-01/2025-01-01/P1Y（2026-12-09） */
export const OPERA_DIST_ANNUAL_YEARS = ["2023", "2024", "2025"] as const;
export const OPERA_DIST_ANNUAL_DEFAULT_YEAR = "2024";
export function operaDistAnnualYear(idx: number | undefined): string {
  return OPERA_DIST_ANNUAL_YEARS[idx ?? OPERA_DIST_ANNUAL_YEARS.indexOf(OPERA_DIST_ANNUAL_DEFAULT_YEAR)] ?? OPERA_DIST_ANNUAL_DEFAULT_YEAR;
}

/**
 * 逐日警報可用日期：GIBS 時間維度（2026-12-09 取得）
 * 2023-01-01/2025-06-02、2025-06-05/2025-08-18、2025-08-20/2025-12-28、2025-12-30/2026-02-03、
 * 2026-02-05/2026-02-08、2026-02-10/（持續更新）。分段之間的缺日列在 gaps；上游新增缺日時補在這裡。
 */
export const OPERA_DIST_ALERT_START = "2023-01-01";
export const OPERA_DIST_ALERT_GAPS: readonly (readonly [string, string])[] = [
  ["2025-06-03", "2025-06-04"], ["2025-08-19", "2025-08-19"], ["2025-12-29", "2025-12-29"],
  ["2026-02-04", "2026-02-04"], ["2026-02-09", "2026-02-09"],
];
/** NASA 發布延遲：2026-12-09 實測最新一天是 12-06。今天往前這幾天內視為「還沒發布」，不打必然 404 的請求 */
export const OPERA_DIST_ALERT_PUBLISH_LAG_DAYS = 3;

/** 逐日警報的狀態鍵（共用 jmaImageryLoader 的影像狀態 store；hook 寫、圖例讀） */
export const OPERA_DIST_ALERT_STATUS_KEY = "opera_dist_alert";

export type OperaDistAlertAvailability = "ok" | "before_start" | "gap" | "not_published";

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** `today`＝台北今天（YYYY-MM-DD）。HLS 在台灣約上午 10 點半過境，台北日＝UTC 日，日期不用換算 */
export function operaDistAlertAvailability(date: string, today: string): OperaDistAlertAvailability {
  if (date < OPERA_DIST_ALERT_START) return "before_start";
  if (date > shiftDate(today, -OPERA_DIST_ALERT_PUBLISH_LAG_DAYS)) return "not_published";
  if (OPERA_DIST_ALERT_GAPS.some(([from, to]) => date >= from && date <= to)) return "gap";
  return "ok";
}

// ── #3 全台植被擾動事件（向量，analytics 產出）──────────────────────
export const OPERA_DIST_EVENTS_URL = "./hazards/opera_dist_veg_events_tw_2023_2025.pmtiles";
export const OPERA_DIST_EVENTS_SOURCE_LAYER = "opera_dist_events";
export const OPERA_DIST_EVENTS_POINTS_FILE = "hazards/opera_dist_veg_events_tw_2023_2025_points.pmtiles";
export const OPERA_DIST_EVENTS_POINTS_SOURCE_LAYER = "opera_dist_events_points";
export const OPERA_DIST_EVENTS_MINZOOM = 8;
export const OPERA_DIST_EVENTS_MAXZOOM = 14;

export const OPERA_DIST_EVENT_YEARS = ["2023", "2024", "2025"] as const;
export const OPERA_DIST_EVENT_DEFAULT_YEAR = "2024";
export const OPERA_DIST_EVENT_SEVERITIES = [
  { value: "all", label: "全部" },
  { value: "high", label: "只看損失 ≥50%" },
] as const;
/** 嚴重程度色：沿用官方紅（≥50%）黃（<50%） */
export const OPERA_DIST_SEVERITY_COLORS = { high: "rgb(224, 27, 7)", low: "rgb(222, 224, 67)" } as const;
export const OPERA_DIST_EVENT_MIN_DURATION_DEFAULT = 30;

export function operaDistSeverityColorExpr(): unknown[] {
  return ["match", ["get", "severity"], "high", OPERA_DIST_SEVERITY_COLORS.high, OPERA_DIST_SEVERITY_COLORS.low];
}

/**
 * 篩選：年份、嚴重程度、開始月份區間（start_date 取 5–7 字）、最短持續天數。
 * 參數：yearIdx（OPERA_DIST_EVENT_YEARS 索引）、severityIdx（0 全部／1 只看 ≥50%）、monthFrom／monthTo（1–12）、minDays。
 */
export function operaDistEventsFilter(p?: Record<string, number>): unknown[] {
  const year = Number(OPERA_DIST_EVENT_YEARS[p?.operaDistEventsYearIdx ?? OPERA_DIST_EVENT_YEARS.indexOf(OPERA_DIST_EVENT_DEFAULT_YEAR)] ?? OPERA_DIST_EVENT_DEFAULT_YEAR);
  const a = Math.round(p?.operaDistEventsMonthFrom ?? 1);
  const b = Math.round(p?.operaDistEventsMonthTo ?? 12);
  const [from, to] = a <= b ? [a, b] : [b, a];
  const month = ["to-number", ["slice", ["to-string", ["get", "start_date"]], 5, 7]];
  const clauses: unknown[] = [
    ["==", ["to-number", ["get", "year"]], year],
    [">=", month, from],
    ["<=", month, to],
    [">=", ["to-number", ["get", "duration_days"], 0], p?.operaDistEventsMinDays ?? OPERA_DIST_EVENT_MIN_DURATION_DEFAULT],
  ];
  if ((p?.operaDistEventsSeverityIdx ?? 0) === 1) clauses.push(["==", ["get", "severity"], "high"]);
  return ["all", ...clauses];
}

// ── #4 花蓮 0403 地震崩塌與恢復 ─────────────────────────────────────
export const OPERA_DIST_QUAKE_URL = "./hazards/opera_dist_hualien_0403_quake.pmtiles";
export const OPERA_DIST_QUAKE_SOURCE_LAYER = "opera_dist_quake";
export const OPERA_DIST_QUAKE_MINZOOM = 9;
export const OPERA_DIST_QUAKE_MAXZOOM = 15;

export type OperaDistRecoveryClass = "recovered" | "near" | "partial" | "bare" | "unknown";
/** 順序＝圖例順序。「未知」＝現在那一期雲遮，不是 0 */
export const OPERA_DIST_RECOVERY_CLASSES: readonly { value: OperaDistRecoveryClass; label: string; color: string }[] = [
  { value: "recovered", label: "已恢復", color: "#16a34a" },
  { value: "near", label: "接近恢復", color: "#84cc16" },
  { value: "partial", label: "部分恢復", color: "#f59e0b" },
  { value: "bare", label: "仍裸露", color: "#dc2626" },
  { value: "unknown", label: "未知（雲遮）", color: "#94a3b8" },
];

export function operaDistRecoveryColorExpr(): unknown[] {
  return ["match", ["get", "recovery_class"],
    ...OPERA_DIST_RECOVERY_CLASSES.filter((c) => c.value !== "unknown").flatMap((c) => [c.value, c.color]),
    OPERA_DIST_RECOVERY_CLASSES.find((c) => c.value === "unknown")!.color];
}

/** Sentinel-2 L2A 真彩影像（太魯閣 121.40–121.75E、24.05–24.38N，實際 z9–14）；順序＝控制項順序 */
export const OPERA_DIST_QUAKE_IMAGERY = [
  { value: "before", label: "地震前（2024-02-14）", date: "2024-02-14", url: "./hazards/opera_dist_taroko_s2_before_20240214.pmtiles" },
  { value: "after", label: "地震後（2024-04-29）", date: "2024-04-29", url: "./hazards/opera_dist_taroko_s2_after_20240429.pmtiles" },
  { value: "now", label: "現在（2026-11-05）", date: "2026-11-05", url: "./hazards/opera_dist_taroko_s2_now_20261105.pmtiles" },
] as const;
export const OPERA_DIST_QUAKE_IMAGERY_DEFAULT = "after";
export const OPERA_DIST_QUAKE_IMAGERY_MINZOOM = 9;
export const OPERA_DIST_QUAKE_IMAGERY_MAXZOOM = 14;
export const OPERA_DIST_S2_ATTRIBUTION = "Contains modified Copernicus Sentinel data 2024–2026（ESA Sentinel-2 L2A）";
