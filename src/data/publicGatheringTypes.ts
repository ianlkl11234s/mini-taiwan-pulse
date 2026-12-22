/**
 * 集會與活動（publicGatherings）的選項、色票與篩選邏輯 SSOT（地圖、hook、圖例、popup、參數規格共用）。
 *
 * 資料：R2 live/tw/public_gatherings/layer.geojson（analytics public_gatherings 每日一檔）。
 * 一個地點一個點，properties.events 內嵌該地點的各場活動。
 */
import { allMultiSelectBitmask } from "./multiSelectMapbox";
import type { MessageKey } from "../i18n/keys";
import { MAP_CATEGORICAL } from "../map/categoricalPalette";

const cat = (i: number) => ({ dark: MAP_CATEGORICAL.dark[i]!, light: MAP_CATEGORICAL.light[i]! });

/**
 * 類別（資料的 category 值）；順序＝圖例順序，也是「一樣多時取誰」的順序。最後一項「其他」同時收不在清單內的新值。
 * 色取 C-5 類別色盤；遶境廟會、市集超出 8 色，另加黃綠與粉紅兩組（與 C-5 同樣分暗／淡底）。
 */
export const GATHERING_CATEGORIES: readonly { value: string; labelKey: MessageKey; color: { dark: string; light: string } }[] = [
  { value: "集會遊行", labelKey: "popup.publicGathering.cat.assembly", color: cat(1) },
  { value: "遶境廟會", labelKey: "popup.publicGathering.cat.procession", color: { dark: "#f5ef4a", light: "#7a7400" } },
  { value: "演唱會音樂會", labelKey: "popup.publicGathering.cat.concert", color: cat(0) },
  { value: "跨年煙火", labelKey: "popup.publicGathering.cat.fireworks", color: cat(7) },
  { value: "市集", labelKey: "popup.publicGathering.cat.market", color: { dark: "#ffb3c7", light: "#8f0038" } },
  { value: "節慶活動", labelKey: "popup.publicGathering.cat.festival", color: cat(6) },
  { value: "展覽", labelKey: "popup.publicGathering.cat.exhibition", color: cat(3) },
  { value: "電影放映", labelKey: "popup.publicGathering.cat.film", color: cat(2) },
  { value: "戲劇舞蹈", labelKey: "popup.publicGathering.cat.theatre", color: cat(4) },
  { value: "講座課程", labelKey: "popup.publicGathering.cat.talk", color: cat(5) },
  { value: "其他", labelKey: "popup.publicGathering.cat.other", color: MAP_CATEGORICAL.neutral },
];
export const GATHERING_CATEGORY_OTHER = "其他";
/** 該地點只剩取消／延期的場次（不是類別；點畫成灰色空心） */
export const GATHERING_STOPPED_ONLY = "stopped";
/** 圖層代表色（側欄、popup 標題） */
export const GATHERINGS_LAYER_COLOR = MAP_CATEGORICAL.dark[4]!;

export const GATHERING_STATUS_KEYS: Readonly<Record<string, MessageKey>> = {
  announced: "popup.publicGathering.status.announced",
  ongoing: "popup.publicGathering.status.ongoing",
  finished: "popup.publicGathering.status.finished",
  cancelled: "popup.publicGathering.status.cancelled",
  postponed: "popup.publicGathering.status.postponed",
  unknown: "popup.publicGathering.status.unknown",
};

/** 期間（台北日期；活動區間與「今天起 N 天」重疊就算） */
export const GATHERING_PERIODS = [
  { value: "today", label: "今天", days: 0 },
  { value: "next7", label: "未來 7 天", days: 7 },
  { value: "next14", label: "未來 14 天", days: 14 },
  { value: "all", label: "全部 60 天", days: null },
] as const;
export type GatheringPeriod = (typeof GATHERING_PERIODS)[number]["value"];
export const GATHERING_PERIOD_DEFAULT: GatheringPeriod = "next14";
export function asGatheringPeriod(v: unknown): GatheringPeriod {
  return GATHERING_PERIODS.some((p) => p.value === v) ? (v as GatheringPeriod) : GATHERING_PERIOD_DEFAULT;
}

export interface GatheringEvent {
  id: string;
  name: string | null;
  category: string | null;
  start: string | null;
  end: string | null;
  status: string | null;
  /** 可能影響周邊交通（提示，不是人數） */
  crowd: boolean;
  organizer: string | null;
  sources: { name: string; url: string | null }[];
}

export interface GatheringFilter {
  /** 類別多選 bitmask（順序＝GATHERING_CATEGORIES）；缺值＝全選 */
  categoryMask?: number;
  period?: GatheringPeriod;
  trafficOnly?: boolean;
}

/** 來源網址只收 http(s) */
export function safeHttpUrl(v: unknown): string | null {
  return typeof v === "string" && /^https?:\/\//i.test(v.trim()) ? v.trim() : null;
}

export function gatheringCategoryBucket(category: string | null | undefined): string {
  return category && GATHERING_CATEGORIES.some((c) => c.value === category) ? category : GATHERING_CATEGORY_OTHER;
}

export function isGatheringStopped(e: Pick<GatheringEvent, "status">): boolean {
  return e.status === "cancelled" || e.status === "postponed";
}

/** 場次最多的類別（取消／延期不計）；一樣多取清單順序在前者；沒有可計的場次 → stopped */
export function gatheringMainCategory(events: readonly Pick<GatheringEvent, "category" | "status">[]): string {
  const counts = new Map<string, number>();
  for (const e of events) {
    if (isGatheringStopped(e)) continue;
    const c = gatheringCategoryBucket(e.category);
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let main = GATHERING_STOPPED_ONLY;
  let max = 0;
  for (const c of GATHERING_CATEGORIES) {
    const n = counts.get(c.value) ?? 0;
    if (n > max) { main = c.value; max = n; }
  }
  return main;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 篩選條件 → 判斷函式（today 為 YYYY-MM-DD，台北日）。已過結束日的一律排除（檔案一天才更新一次）。 */
export function gatheringPredicate(filter: GatheringFilter, today: string): (e: GatheringEvent) => boolean {
  const all = allMultiSelectBitmask(GATHERING_CATEGORIES.map((c) => c.value));
  const mask = filter.categoryMask === undefined || !Number.isFinite(filter.categoryMask) ? all : Math.trunc(filter.categoryMask) & all;
  const cats = new Set(GATHERING_CATEGORIES.filter((_, i) => (mask & (1 << i)) !== 0).map((c) => c.value));
  const days = GATHERING_PERIODS.find((p) => p.value === asGatheringPeriod(filter.period))!.days;
  const last = days === null ? null : addDays(today, days);
  return (e) => {
    if (!cats.has(gatheringCategoryBucket(e.category))) return false;
    if (filter.trafficOnly && !e.crowd) return false;
    const end = e.end ?? e.start;
    if (end && end < today) return false;
    // 沒有日期的場次只在「全部」出現，不猜日期
    if (last !== null && (!e.start || e.start > last)) return false;
    return true;
  };
}

const DOT_COLOR_FALLBACK = MAP_CATEGORICAL.neutral;
export function gatheringColorExpr(isDark: boolean): unknown[] {
  const k = isDark ? "dark" : "light";
  return ["match", ["get", "main"], ...GATHERING_CATEGORIES.flatMap((c) => [c.value, c.color[k]]), DOT_COLOR_FALLBACK[k]];
}

/** 點半徑（z6–z12 中間值，px）：依場數開根號並封頂，場數多的地點不蓋掉鄰近的點 */
export const GATHERING_RADIUS_MAX = 11;
export const gatheringRadius = (n: number) => Math.min(GATHERING_RADIUS_MAX, 3 + 1.1 * Math.sqrt(Math.max(1, n)));
