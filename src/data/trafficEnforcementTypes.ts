/**
 * 交通執法與事故兩層（2026-12-19）：桃園民眾檢舉 250 m 格網（twTaoyuanReportGrid）、事故路口群聚（twAccidentHotspots）。
 * manifest／overlay／legend／popup／params 共用。資料在 public/police_justice/<資料集>/（不進 git，走 lock／R2）。
 */
const OGDL_TW = "政府資料開放授權條款第1版";

// ── 桃園民眾檢舉格網（C28）────────────────────────────────────────
export const TAOYUAN_REPORT_YEARS = [2020, 2021, 2022, 2023, 2024, 2025] as const;
export const TAOYUAN_REPORT_DEFAULT_YEAR = 2025;
export const TAOYUAN_REPORT_YEAR_OPTIONS = TAOYUAN_REPORT_YEARS.map((year) => ({ value: String(year), label: String(year) }));
/** 類別：全部＝reports_<年>；停車＝parking_<年>（停車與非停車兩類都 ≥5 件才有值，否則遮蔽）。 */
export const TAOYUAN_REPORT_CATEGORY_OPTIONS = [
  { value: "all", label: "全部" },
  { value: "parking", label: "停車" },
] as const;
/** 件數分級（5 級；每格每年 ≥5 件才公布，故最低級從 5 起）。 */
export const TAOYUAN_REPORT_CLASSES = [
  { min: 5, label: "5–19", color: "#fde68a" },
  { min: 20, label: "20–49", color: "#fbbf24" },
  { min: 50, label: "50–149", color: "#f97316" },
  { min: 150, label: "150–499", color: "#ef4444" },
  { min: 500, label: "500+", color: "#be123c" },
] as const;
export const TAOYUAN_REPORT_NODATA_COLOR = "#94a3b8";
export const TAOYUAN_REPORT_URL = "./police_justice/tw_taoyuan_citizen_report_grid/taoyuan_citizen_report_grid_250m.geojson";
export const TAOYUAN_REPORT_SOURCE = {
  source_org: "桃園市政府警察局（民眾檢舉交通違規，格網化）",
  license: OGDL_TW,
  fetched_at: "2026-12-18",
} as const;

const DEFAULT_YEAR_IDX = TAOYUAN_REPORT_YEARS.indexOf(TAOYUAN_REPORT_DEFAULT_YEAR);
/** 類別索引 → 欄位前綴（明確對照；0＝全部、1＝停車，其他索引不認得）。 */
const TAOYUAN_CATEGORY_PREFIX: Readonly<Record<number, string>> = { 0: "reports", 1: "parking" };

/** 目前年份／類別索引 → 讀取的屬性名；未設定用預設，認不得的索引回 null（不默默退回預設年）。 */
export function taoyuanReportProperty(yearIdx: number = DEFAULT_YEAR_IDX, categoryIdx = 0): string | null {
  const year = TAOYUAN_REPORT_YEARS[yearIdx];
  const prefix = TAOYUAN_CATEGORY_PREFIX[categoryIdx];
  return year === undefined || prefix === undefined ? null : `${prefix}_${year}`;
}
/** 有值（數字）才上色；null／缺＝遮蔽，畫成「無資料」灰，不當 0。索引認不得時整層不畫。 */
export function taoyuanReportColor(yearIdx?: number, categoryIdx?: number): unknown[] | string {
  const prop = taoyuanReportProperty(yearIdx, categoryIdx);
  if (!prop) return TAOYUAN_REPORT_NODATA_COLOR;
  const steps = TAOYUAN_REPORT_CLASSES.slice(1).flatMap((c) => [c.min, c.color]);
  return ["case", ["==", ["typeof", ["get", prop]], "number"],
    ["step", ["get", prop], TAOYUAN_REPORT_CLASSES[0].color, ...steps],
    TAOYUAN_REPORT_NODATA_COLOR];
}
export function taoyuanReportHasValue(yearIdx?: number, categoryIdx?: number): unknown[] {
  const prop = taoyuanReportProperty(yearIdx, categoryIdx);
  return prop ? ["==", ["typeof", ["get", prop]], "number"] : ["literal", false];
}
/** 填色不透明度：認得的索引才畫；認不得＝0（不顯示）。 */
export function taoyuanReportFillOpacity(yearIdx: number | undefined, categoryIdx: number | undefined, opacity: number): unknown {
  if (!taoyuanReportProperty(yearIdx, categoryIdx)) return 0;
  return ["case", taoyuanReportHasValue(yearIdx, categoryIdx), opacity, opacity * 0.3];
}

// ── 事故路口群聚（C30）──────────────────────────────────────────
export const HOTSPOT_YEARS = [2025, 2026] as const;
export const HOTSPOT_YEAR_OPTIONS = [
  { value: "2025", label: "2025 全年" },
  { value: "2026", label: "2026 到現有月份" },
] as const;
export const HOTSPOT_COLOR = "#f43f5e";
export const HOTSPOT_URLS = {
  2025: "./police_justice/tw_accident_hotspots_2025/accident_hotspots_2025_r40.geojson",
  2026: "./police_justice/tw_accident_hotspots_2026/accident_hotspots_2026_r40.geojson",
} as const;
/** 同座標占比達此值，資訊卡加註「位置可能是預設點」。 */
export const HOTSPOT_SAME_COORD_NOTE_AT = 0.5;
/** 圓大小圖例（件數）；半徑由 cases 的平方根決定。 */
export const HOTSPOT_SIZE_CLASSES = [20, 40, 60] as const;
export const HOTSPOT_PERIOD = {
  2025: "2025-01-01～2025-12-31",
  2026: "A1 2026-01-01～11-23；A2 2026-01-01～11-02",
} as const;
export const HOTSPOT_SOURCE = {
  source_org: "內政部警政署 A1／A2 交通事故資料（以 40 m 半徑群聚；本站衍生）",
  license: OGDL_TW,
  fetched_at: "2026-12-18",
} as const;
/** 年份選單索引 → 檔案年份（明確對照；對照表以外的索引兩年都不顯示，不默默當成某一年）。 */
export const HOTSPOT_YEAR_BY_INDEX: Readonly<Record<number, 2025 | 2026>> = { 0: 2025, 1: 2026 };
export function hotspotYearInFile(idx: number | undefined, year: 2025 | 2026): boolean {
  return HOTSPOT_YEAR_BY_INDEX[idx ?? 0] === year;
}
/** 圖例用：z12 的圓半徑（px）＝ 地圖 interpolate 的 z12 端點（sqrt(cases) 4→4、9→10，線性、區間外夾住）× 大小滑桿。 */
export function hotspotLegendRadius(cases: number, scale = 1): number {
  const x = Math.min(9, Math.max(4, Math.sqrt(Math.max(1, cases))));
  return Math.round((4 + ((x - 4) / 5) * 6) * scale * 10) / 10;
}
export const hotspotRadius = (scale: number): unknown[] => ["interpolate", ["linear"], ["zoom"],
  5, ["*", scale, ["interpolate", ["linear"], ["sqrt", ["to-number", ["get", "cases"], 1]], 4, 1.5, 9, 3]],
  12, ["*", scale, ["interpolate", ["linear"], ["sqrt", ["to-number", ["get", "cases"], 1]], 4, 4, 9, 10]],
];
