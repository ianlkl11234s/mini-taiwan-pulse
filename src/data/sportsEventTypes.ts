import { allMultiSelectBitmask, multiSelectFilter } from "./multiSelectMapbox";

/**
 * 2026 路跑／馬拉松／單車活動（草稿圖層）的類型、色票與路線樣式 SSOT。
 * 地圖（overlayRegistry）、圖例、popup、篩選選項共用這份；改一邊要同步改這裡。
 * 類型色取自共用類別色盤 MAP_CATEGORICAL（map-layers §3.9 C-5）；朱紅（索引 1）保留給警報，不用。
 */
export const SPORTS_EVENT_TYPES = [
  { value: "馬拉松", label: "馬拉松", colorIndex: 0, labelKey: "legend.sportsEvent.type.marathon" },
  { value: "路跑", label: "路跑", colorIndex: 5, labelKey: "legend.sportsEvent.type.road" },
  { value: "單車", label: "單車", colorIndex: 3, labelKey: "legend.sportsEvent.type.cycling" },
  { value: "超馬", label: "超馬", colorIndex: 4, labelKey: "legend.sportsEvent.type.ultra" },
  { value: "越野", label: "越野", colorIndex: 6, labelKey: "legend.sportsEvent.type.trail" },
  { value: "鐵人", label: "鐵人", colorIndex: 7, labelKey: "legend.sportsEvent.type.triathlon" },
  { value: "健走", label: "健走", colorIndex: 2, labelKey: "legend.sportsEvent.type.walk" },
] as const;

export const SPORTS_EVENT_TYPE_VALUES = SPORTS_EVENT_TYPES.map((t) => t.value) as readonly string[];

export const SPORTS_EVENT_MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} 月`,
}));
export const SPORTS_EVENT_MONTH_VALUES = SPORTS_EVENT_MONTH_OPTIONS.map((m) => m.value) as readonly string[];

/** 圖層代表色（側欄 icon 用） */
export const SPORTS_EVENTS_LAYER_COLOR = "#2d82ff";
export const SPORTS_EVENT_ROUTES_LAYER_COLOR = "#e2e8f0";

/**
 * 路線線色：不在類型色盤內（單車點是琥珀），改用文字級中性色——暗底近白、淡底近黑；
 * 選取高亮另用黃（暗 #fde047／淡 #a16207，同地政事務所轄區高亮）。
 */
export const SPORTS_ROUTE_COLOR = { dark: "#e2e8f0", light: "#1e293b" } as const;
export const sportsRouteColor = (isDark: boolean) => (isDark ? SPORTS_ROUTE_COLOR.dark : SPORTS_ROUTE_COLOR.light);

/** 資料快照（2026-12-15）：名冊 597 場，556 場有座標，41 場無法定位未上圖；26 場為低精度定位 */
export const SPORTS_EVENTS_TOTAL = 597;
export const SPORTS_EVENTS_UNLOCATED = 41;
export const SPORTS_EVENTS_LOW_PRECISION = 26;

/**
 * 路線只畫「可信」的：confidence 為 high 或 medium，且描線里程與官方里程差 |diff_pct| ≤ 4%。
 * 其餘賽事路線待補，只標起點。過濾在前端 filter 做（routes_2026_trial.geojson 保留完整 10 條）。
 * 樣式：高＝實線、中＝長虛線（L-2 boundary）。route_grade 只當 popup 文字。
 */
export const SPORTS_ROUTE_MAX_DIFF_PCT = 4;
export const SPORTS_ROUTE_TRUSTED_CONFIDENCE = ["high", "medium"] as const;
/** 資料快照（2026-12-15）：試做路線 10 條，其中 4 條符合上圖條件 */
export const SPORTS_ROUTES_SHOWN = 4;
export const SPORTS_ROUTE_GRADES = [
  { id: "high", labelKey: "legend.sportsEvent.grade.high", aliases: ["high"], dash: null, opacity: 1 },
  { id: "mid", labelKey: "legend.sportsEvent.grade.mid", aliases: ["medium"], dash: [4, 3], opacity: 0.9 },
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

/** 可信路線：信心高／中，且描線與官方里程差不超過門檻（缺 diff_pct 視為不可信） */
export function sportsRouteTrustedFilter(): unknown[] {
  return ["all",
    ["in", ["to-string", ["coalesce", ["get", "confidence"], ""]], ["literal", [...SPORTS_ROUTE_TRUSTED_CONFIDENCE]]],
    ["<=", ["abs", ["to-number", ["coalesce", ["get", "diff_pct"], 999]]], SPORTS_ROUTE_MAX_DIFF_PCT],
  ];
}

/** 依 confidence 分高／中兩級（已併入可信條件） */
export function sportsRouteGradeFilter(gradeId: (typeof SPORTS_ROUTE_GRADES)[number]["id"]): unknown[] {
  const grade = SPORTS_ROUTE_GRADES.find((g) => g.id === gradeId)!;
  return ["all", sportsRouteTrustedFilter(), ["==", ["to-string", ["coalesce", ["get", "confidence"], ""]], grade.aliases[0]]];
}

/** 選取強調：只強調「可信」且 event_id 相符的路線（不可信的路線不畫，也不強調） */
export function sportsRouteFocusFilter(eventId: string | null): unknown[] {
  return ["all", sportsRouteTrustedFilter(), ["==", ["get", "event_id"], eventId ?? SPORTS_ROUTE_HIGHLIGHT_NONE]];
}
