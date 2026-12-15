import { allMultiSelectBitmask, multiSelectFilter } from "./multiSelectMapbox";

/**
 * 2026 路跑／馬拉松／單車活動（草稿圖層）的類型、色票與路線樣式 SSOT。
 * 地圖（overlayRegistry）、圖例、popup、篩選選項共用這份；改一邊要同步改這裡。
 * 類型色取自共用類別色盤 MAP_CATEGORICAL（map-layers §3.9 C-5）；朱紅（索引 1）保留給警報，不用。
 */
export const SPORTS_EVENT_TYPES = [
  { value: "馬拉松", label: "馬拉松", colorIndex: 0 },
  { value: "路跑", label: "路跑", colorIndex: 5 },
  { value: "單車", label: "單車", colorIndex: 3 },
  { value: "超馬", label: "超馬", colorIndex: 4 },
  { value: "越野", label: "越野", colorIndex: 6 },
  { value: "鐵人", label: "鐵人", colorIndex: 7 },
  { value: "健走", label: "健走", colorIndex: 2 },
] as const;

export const SPORTS_EVENT_TYPE_VALUES = SPORTS_EVENT_TYPES.map((t) => t.value) as readonly string[];

export const SPORTS_EVENT_MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} 月`,
}));
export const SPORTS_EVENT_MONTH_VALUES = SPORTS_EVENT_MONTH_OPTIONS.map((m) => m.value) as readonly string[];

/** 圖層代表色（側欄 icon 用） */
export const SPORTS_EVENTS_LAYER_COLOR = "#2d82ff";
export const SPORTS_EVENT_ROUTES_LAYER_COLOR = "#ffa41b";

/** 資料快照（2026-12-15）：名冊 597 場，556 場有座標，41 場無法定位未上圖；26 場為低精度定位 */
export const SPORTS_EVENTS_TOTAL = 597;
export const SPORTS_EVENTS_UNLOCATED = 41;
export const SPORTS_EVENTS_LOW_PRECISION = 26;

/**
 * 路線可信度分三級（routes_2026_trial.geojson 的 route_grade；欄位值正式定案前先收別名，
 * 對不上任何別名的落到最後一級「未分級」，不假設是高可信）。
 * 樣式：高＝實線、中＝長虛線（L-2 boundary）、低／未分級＝短虛線且較淡（L-2 general）。
 */
export const SPORTS_ROUTE_GRADES = [
  { id: "high", label: "高：依簡章路線圖描繪", aliases: ["A", "a", "high", "High", "高"], dash: null, opacity: 1 },
  { id: "mid", label: "中：依文字路名描繪", aliases: ["B", "b", "medium", "Medium", "mid", "中"], dash: [4, 3], opacity: 0.85 },
  { id: "low", label: "低：粗略推定或未分級", aliases: ["C", "c", "low", "Low", "低"], dash: [2, 2], opacity: 0.65 },
] as const;

export const SPORTS_ROUTES_DISCLAIMER = "路線為依簡章描繪，非官方軌跡";

export const SPORTS_ROUTE_HIGHLIGHT_NONE = "__none__";

/** 類型＋月份兩組多選併成一個 Mapbox filter（遮罩缺值＝全選） */
export function sportsEventsFilter(typeMask?: number, monthMask?: number): unknown[] {
  return ["all",
    multiSelectFilter("type", typeMask ?? allMultiSelectBitmask(SPORTS_EVENT_TYPE_VALUES), SPORTS_EVENT_TYPE_VALUES),
    multiSelectFilter("month", monthMask ?? allMultiSelectBitmask(SPORTS_EVENT_MONTH_VALUES), SPORTS_EVENT_MONTH_VALUES),
  ];
}

/** 依 route_grade 別名分級；對不上任何別名的一律歸最後一級（低／未分級） */
export function sportsRouteGradeFilter(gradeId: (typeof SPORTS_ROUTE_GRADES)[number]["id"]): unknown[] {
  const [high, mid] = SPORTS_ROUTE_GRADES;
  const inList = (aliases: readonly string[]) => ["in", ["to-string", ["coalesce", ["get", "route_grade"], ""]], ["literal", [...aliases]]];
  if (gradeId === "high") return inList(high.aliases);
  if (gradeId === "mid") return inList(mid.aliases);
  return ["!", ["any", inList(high.aliases), inList(mid.aliases)]];
}
