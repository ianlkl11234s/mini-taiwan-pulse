/**
 * 運動賽事場館點＋賽事路線的選項、色票與篩選邏輯 SSOT（地圖、hook、圖例、popup、參數規格共用）。
 *
 * 資料：public/sports/sports_event_venues_<日期>.geojson（一個場館一個點，properties.activities 內嵌各場活動）、
 * public/sports/sports_event_routes_<日期>.geojson（部分賽事路線，以 venue_id／activity_id 對回場館與活動）。
 * 產檔：scripts/preprocess/build-sports-events-public.py（手動更新的快照）。
 *
 * 場數不寫死：hook 依使用者篩選（類別、狀態、期間、月份）逐館重算，0 場的館不上圖。
 */
import { allMultiSelectBitmask } from "./multiSelectMapbox";
import type { MessageKey } from "../i18n/keys";
import { MAP_CATEGORICAL } from "../map/categoricalPalette";

/** 圖層代表色（場館點預設依主要類別上色，見 SPORTS_EVENT_MAIN_CATEGORIES；染色模式可切回單色用這個色） */
export const SPORTS_EVENTS_LAYER_COLOR = "#2d82ff";
/** 路線線色：中性（暗底近白、淡底近黑）；選取／hover 高亮用黃 */
export const SPORTS_ROUTE_COLOR = { dark: "#e2e8f0", light: "#1e293b" } as const;
export const SPORTS_ROUTE_FOCUS_COLOR = { dark: "#fde047", light: "#a16207" } as const;
export const SPORTS_EVENT_ROUTES_LAYER_COLOR = SPORTS_ROUTE_COLOR.dark;
export const sportsRouteColor = (isDark: boolean) => (isDark ? SPORTS_ROUTE_COLOR.dark : SPORTS_ROUTE_COLOR.light);
export const sportsRouteFocusColor = (isDark: boolean) => (isDark ? SPORTS_ROUTE_FOCUS_COLOR.dark : SPORTS_ROUTE_FOCUS_COLOR.light);

/** 運動類別（資料的 category 值）；最後一項「其他運動」同時收不在清單內的新值 */
export const SPORTS_EVENT_CATEGORIES = [
  { value: "馬拉松", labelKey: "popup.sportsEvent.cat.marathon" },
  { value: "路跑", labelKey: "popup.sportsEvent.cat.road" },
  { value: "超馬", labelKey: "popup.sportsEvent.cat.ultra" },
  { value: "越野", labelKey: "popup.sportsEvent.cat.trail" },
  { value: "健走", labelKey: "popup.sportsEvent.cat.walk" },
  { value: "鐵人", labelKey: "popup.sportsEvent.cat.triathlon" },
  { value: "單車", labelKey: "popup.sportsEvent.cat.cycling" },
  { value: "其他運動", labelKey: "popup.sportsEvent.cat.other" },
] as const;
export const SPORTS_EVENT_CATEGORY_OTHER = "其他運動";

/** 染色模式 select 選項；index 對齊 overlayRegistry 讀的 sportsEventsColorModeIdx */
export const SPORTS_EVENT_COLOR_MODES = [
  { value: "single", label: "單色" },
  { value: "category", label: "依主要類別" },
] as const;
/** 單色的 index；缺值視同預設（依主要類別） */
export const SPORTS_EVENT_COLOR_MODE_SINGLE = 0;
/** 主要類別平手（最多場的類別不只一種） */
export const SPORTS_EVENT_CATEGORY_MIXED = "mixed";

const cat = (i: number) => ({ dark: MAP_CATEGORICAL.dark[i]!, light: MAP_CATEGORICAL.light[i]! });
/** 主要類別 → 顏色（C-5 類別色盤；其他運動＝中性灰）；順序＝圖例順序 */
export const SPORTS_EVENT_MAIN_CATEGORIES: readonly { value: string; labelKey: MessageKey; color: { dark: string; light: string } }[] = [
  { value: "馬拉松", labelKey: "popup.sportsEvent.cat.marathon", color: cat(0) },
  { value: "路跑", labelKey: "popup.sportsEvent.cat.road", color: cat(1) },
  { value: "超馬", labelKey: "popup.sportsEvent.cat.ultra", color: cat(4) },
  { value: "越野", labelKey: "popup.sportsEvent.cat.trail", color: cat(6) },
  { value: "健走", labelKey: "popup.sportsEvent.cat.walk", color: cat(5) },
  { value: "鐵人", labelKey: "popup.sportsEvent.cat.triathlon", color: cat(7) },
  { value: "單車", labelKey: "popup.sportsEvent.cat.cycling", color: cat(3) },
  { value: SPORTS_EVENT_CATEGORY_OTHER, labelKey: "popup.sportsEvent.cat.other", color: MAP_CATEGORICAL.neutral },
  { value: SPORTS_EVENT_CATEGORY_MIXED, labelKey: "legend.sportsEvent.mixed", color: cat(2) },
];

/** 場館點顏色：單色，或依 properties.main（主要類別）取色 */
export function sportsVenueColorExpr(colorModeIdx: number | undefined, isDark: boolean): string | unknown[] {
  if (colorModeIdx === SPORTS_EVENT_COLOR_MODE_SINGLE) return SPORTS_EVENTS_LAYER_COLOR;
  const k = isDark ? "dark" : "light";
  return ["match", ["get", "main"], ...SPORTS_EVENT_MAIN_CATEGORIES.flatMap((c) => [c.value, c.color[k]]), MAP_CATEGORICAL.neutral[k]];
}

/** 報名／舉辦狀態（資料快照當天的狀態）；最後一項「狀態未知」同時收不在清單內的新值 */
export const SPORTS_EVENT_STATUSES = [
  { value: "announced", label: "已公告", labelKey: "popup.sportsEvent.status.announced" },
  { value: "registration_open", label: "報名中", labelKey: "popup.sportsEvent.status.registration_open" },
  { value: "registration_closed", label: "報名截止", labelKey: "popup.sportsEvent.status.registration_closed" },
  { value: "ongoing", label: "進行中", labelKey: "popup.sportsEvent.status.ongoing" },
  { value: "finished", label: "已結束", labelKey: "popup.sportsEvent.status.finished" },
  { value: "unknown", label: "狀態未知", labelKey: "popup.sportsEvent.status.unknown" },
] as const;
export const SPORTS_EVENT_STATUS_OTHER = "unknown";

/** 期間（相對今天；以開始日／結束日判斷，與時間軸無關） */
export const SPORTS_EVENT_PERIODS = [
  { value: "all", label: "全部" },
  { value: "upcoming", label: "今天以後" },
  { value: "next30", label: "未來 30 天" },
  { value: "next90", label: "未來 90 天" },
  { value: "past", label: "已舉辦" },
] as const;
export type SportsEventPeriod = (typeof SPORTS_EVENT_PERIODS)[number]["value"];
export function asSportsEventPeriod(v: unknown): SportsEventPeriod {
  return SPORTS_EVENT_PERIODS.some((p) => p.value === v) ? (v as SportsEventPeriod) : "all";
}

/** 月份（不分年：1 月同時含各年 1 月） */
export const SPORTS_EVENT_MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} 月` }));

/** 路線描線等級代碼 → 說明（popup 用） */
export const SPORTS_ROUTE_GRADE_KEYS: Readonly<Record<string, MessageKey>> = {
  A: "popup.sportsEvent.grade.A",
  B: "popup.sportsEvent.grade.B",
  C: "popup.sportsEvent.grade.C",
};

export interface SportsActivity {
  activity_id: string;
  title: string | null;
  start_date: string | null;
  end_date: string | null;
  category: string | null;
  subtype: string | null;
  status: string | null;
  distances_km: number[] | null;
  url: string | null;
  organizer: string | null;
}

export interface SportsEventFilter {
  /** 類別多選 bitmask（順序＝SPORTS_EVENT_CATEGORIES）；缺值＝全選 */
  categoryMask?: number;
  /** 狀態多選 bitmask（順序＝SPORTS_EVENT_STATUSES）；缺值＝全選 */
  statusMask?: number;
  /** 月份多選 bitmask（順序＝1–12 月）；缺值＝全選 */
  monthMask?: number;
  period?: SportsEventPeriod;
}

function maskSet(values: readonly string[], mask: number | undefined): Set<string> | null {
  const all = allMultiSelectBitmask(values);
  const m = mask === undefined || !Number.isFinite(mask) ? all : Math.trunc(mask) & all;
  if (m === all) return null; // 全選＝不篩
  return new Set(values.filter((_, i) => (m & (1 << i)) !== 0));
}

const CATEGORY_VALUES = SPORTS_EVENT_CATEGORIES.map((c) => c.value) as readonly string[];
const STATUS_VALUES = SPORTS_EVENT_STATUSES.map((s) => s.value) as readonly string[];
const MONTH_VALUES = SPORTS_EVENT_MONTHS.map((m) => m.value);

/** 不在清單內的類別／狀態歸到「其他」桶，不被靜默篩掉 */
export function sportsCategoryBucket(category: string | null | undefined): string {
  return category && CATEGORY_VALUES.includes(category) ? category : SPORTS_EVENT_CATEGORY_OTHER;
}
/** 場次最多的類別；最多的不只一種 → mixed */
export function sportsMainCategory(acts: readonly Pick<SportsActivity, "category">[]): string {
  const counts = new Map<string, number>();
  for (const a of acts) {
    const c = sportsCategoryBucket(a.category);
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const max = Math.max(...counts.values());
  const top = [...counts].filter(([, n]) => n === max);
  return top.length === 1 ? top[0]![0] : SPORTS_EVENT_CATEGORY_MIXED;
}
export function sportsStatusBucket(status: string | null | undefined): string {
  return status && STATUS_VALUES.includes(status) ? status : SPORTS_EVENT_STATUS_OTHER;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 篩選條件 → 判斷函式（today 為 YYYY-MM-DD，台北日） */
export function sportsActivityPredicate(filter: SportsEventFilter, today: string): (a: SportsActivity) => boolean {
  const cats = maskSet(CATEGORY_VALUES, filter.categoryMask);
  const statuses = maskSet(STATUS_VALUES, filter.statusMask);
  const months = maskSet(MONTH_VALUES, filter.monthMask);
  const period = filter.period ?? "all";
  return (a) => {
    if (cats && !cats.has(sportsCategoryBucket(a.category))) return false;
    if (statuses && !statuses.has(sportsStatusBucket(a.status))) return false;
    const start = a.start_date ?? "";
    const end = a.end_date || start;
    if (months) {
      const m = Number(start.slice(5, 7));
      if (!Number.isFinite(m) || !months.has(String(m))) return false;
    }
    if (period !== "all") {
      if (!start) return false;
      if (period === "past") return end < today;
      if (end < today) return false;
      if (period === "next30") return start <= addDays(today, 30);
      if (period === "next90") return start <= addDays(today, 90);
    }
    return true;
  };
}

/** 台北日 YYYY-MM-DD */
export function taipeiToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
}

// ── 路線高亮 ──
export const SPORTS_ROUTE_FOCUS_NONE = "__none__";
/** 高亮點選場館的路線（venue_id，一館可對多條）；沒有點選場館＝不畫 */
export function sportsRouteFocusFilter(venueId: string | null): unknown[] {
  return ["==", ["get", "venue_id"], venueId || SPORTS_ROUTE_FOCUS_NONE];
}
