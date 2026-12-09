/**
 * 國道車速回放（FWY-1）接長期時間條「可展開成當天」（STANDARD.md §5）。
 *
 * - 時間只來自長期時間條（longTermBarStore 的選日＋當天時刻），不讀 timeStore。
 * - 沒選過日期＝index 裡最新一天（今天常常還沒有檔，不用期別軸的最後一格）。
 * - 時刻沒指定＝那天最後一個有資料的格子。
 * - 每日數值讀 index `days[].congested_km_h`，前端不自己算；沒有這欄畫斜線。
 * - 展開成當天的曲線（每 5 分鐘塞車公里數）由已載入的日檔算，同口徑（freewayGantryCongestedKmBySlot）。
 */
import { useSyncExternalStore } from "react";
import {
  FREEWAY_GANTRY_REPLAY_KEY, freewayGantryCongestedKmBySlot, freewayGantryDateStates,
  type FreewayGantryDay, type FreewayGantryIndex, type FreewayGantryPairInfo,
} from "./freewayGantryReplayTypes";
import { freewayGantrySnapshot, requestFreewayGantryReload, subscribeFreewayGantry } from "./freewayGantryReplayStore";
import {
  getLongTermSlot, hasLongTermSelection, intradayLeadMoment, longTermBarStore, notifyIntradayMoment, periodsOf,
  registerIntradayMoment, selectionOf, subscribeLongTermSlot, useLongTermBarState,
  type LongTermBarState,
} from "../state/longTermBarStore";
import type { IntradayDayInfo, IntradayDays, IntradayDetail } from "./longTermIntraday";

const KEY = FREEWAY_GANTRY_REPLAY_KEY;

function latestDate(index: FreewayGantryIndex | null): string | null {
  if (!index || index.days.length === 0) return null;
  return index.days.reduce((m, d) => (d.date > m ? d.date : m), index.days[0]!.date);
}

/** 時間條選到的那一天（西元 YYYY-MM-DD）；index 還沒讀到且沒選過回 null */
export function freewayGantryEffectiveDate(st: LongTermBarState, index: FreewayGantryIndex | null): string | null {
  // 和其他「可展開成當天」圖層同開、對方帶頭時，跟它同一天（FWY-5）
  return intradayLeadMoment(KEY)?.date ?? ownDate(st, index);
}

function ownDate(st: LongTermBarState, index: FreewayGantryIndex | null): string | null {
  if (hasLongTermSelection(st, KEY)) {
    const [a] = selectionOf(st, KEY);
    return periodsOf(KEY)[a]?.start ?? null;
  }
  return latestDate(index);
}

/** 當天要畫的格子：沒指定＝最後一個有資料的格子 */
export function freewayGantryEffectiveSlot(slot: number | null, day: Pick<FreewayGantryDay, "slots" | "lastSlotWithData"> | null): number {
  // 對方帶頭時：同一個當天分鐘換成 5 分鐘格（FWY-5）
  const lead = intradayLeadMoment(KEY);
  if (lead) return Math.max(0, Math.min((day?.slots ?? 288) - 1, Math.floor(lead.minute / 5)));
  return ownSlot(slot, day);
}

function ownSlot(slot: number | null, day: Pick<FreewayGantryDay, "slots" | "lastSlotWithData"> | null): number {
  if (!day) return Math.max(0, slot ?? 0);
  const fallback = day.lastSlotWithData >= 0 ? day.lastSlotWithData : day.slots - 1;
  return Math.max(0, Math.min(day.slots - 1, slot ?? fallback));
}

/** 地圖 hook 用：不經 React 讀目前的格子 */
export function freewayGantryCurrentSlot(day: FreewayGantryDay | null): number {
  return freewayGantryEffectiveSlot(getLongTermSlot(KEY), day);
}

// 本層帶頭時給其他層讀的時刻（只看自己的選取）；自己的資料載入後時刻可能變，通知跟隨層（FWY-5）
registerIntradayMoment(KEY, () => {
  const s = freewayGantrySnapshot();
  const date = ownDate(longTermBarStore.getSnapshot(), s.index);
  if (!date) return null;
  const day = s.day && s.day.date === date ? s.day : null;
  const slot = getLongTermSlot(KEY);
  if (slot == null && !day) return null;
  return { date, minute: ownSlot(slot, day) * 5 };
});
subscribeFreewayGantry(() => notifyIntradayMoment());

const daysCache = new WeakMap<FreewayGantryIndex, IntradayDays>();
const LOADING: IntradayDays = { status: "loading", byDate: new Map(), latestDate: null };
const ERROR: IntradayDays = { status: "error", byDate: new Map(), latestDate: null };

/** index → 每天的狀態與數值（同一份 index 只算一次） */
export function freewayGantryDays(index: FreewayGantryIndex): IntradayDays {
  const hit = daysCache.get(index);
  if (hit) return hit;
  const byDay = new Map(index.days.map((d) => [d.date, d] as const));
  const byDate = new Map<string, IntradayDayInfo>();
  for (const { date, state } of freewayGantryDateStates(index)) {
    const d = byDay.get(date);
    const v = d?.congested_km_h;
    byDate.set(date, { state, value: typeof v === "number" && Number.isFinite(v) ? v : null, slotsMissing: d?.slots_missing ?? 0 });
  }
  const out: IntradayDays = { status: "ready", byDate, latestDate: latestDate(index) };
  daysCache.set(index, out);
  return out;
}

const dayErrorCache = new WeakMap<IntradayDays, IntradayDays>();

export function daysSnapshot(): IntradayDays {
  const s = freewayGantrySnapshot();
  if (s.index) {
    const base = freewayGantryDays(s.index);
    // 選定那天下載失敗：index 還在，圖照畫，但要露出重試（同一份 base 只配一個物件，useSyncExternalStore 才穩）
    if (s.status.state === "error" && s.status.date) {
      let withErr = dayErrorCache.get(base);
      if (!withErr) { withErr = { ...base, dayError: true }; dayErrorCache.set(base, withErr); }
      return withErr;
    }
    return base;
  }
  return s.status.state === "error" ? ERROR : LOADING;
}

/** 時間條：每天的狀態與數值 */
export function useFreewayGantryDays(): IntradayDays {
  return useSyncExternalStore(subscribeFreewayGantry, daysSnapshot, daysSnapshot);
}

const detailCache = new WeakMap<FreewayGantryDay, { pairs: ReadonlyMap<string, FreewayGantryPairInfo> | null; detail: IntradayDetail }>();
function detailOf(day: FreewayGantryDay, pairs: ReadonlyMap<string, FreewayGantryPairInfo> | null): IntradayDetail {
  const hit = detailCache.get(day);
  if (hit && hit.pairs === pairs) return hit.detail;
  let last = -1;
  for (let i = day.slotHasData.length - 1; i >= 0; i--) if (day.slotHasData[i]) { last = i; break; }
  const detail: IntradayDetail = {
    date: day.date, slotHasData: day.slotHasData, lastSlot: last,
    series: pairs ? freewayGantryCongestedKmBySlot(day, pairs) : null,
  };
  detailCache.set(day, { pairs, detail });
  return detail;
}

function detailSnapshot(): IntradayDetail | null {
  const s = freewayGantrySnapshot();
  return s.status.state === "ready" && s.day && s.status.date === s.day.date ? detailOf(s.day, s.pairs) : null;
}

/** 時間條展開成當天：目前載入的那天（缺時段、最後一格、每 5 分鐘塞車公里數） */
export function useFreewayGantryDetail(): IntradayDetail | null {
  return useSyncExternalStore(subscribeFreewayGantry, detailSnapshot, detailSnapshot);
}

/** 說明框、圖例：目前的日期與格子（日期跟著時間條；格子跟著當天時刻） */
export function useFreewayGantryMoment(day: FreewayGantryDay | null): { date: string | null; slot: number } {
  const st = useLongTermBarState();
  // 訂閱「有效格子」而不是本層自己的格子：CMS 帶頭時拖／播的是 CMS 的時鐘，只看自己的格子不會重繪（FWY-5）
  const get = () => freewayGantryCurrentSlot(day);
  const slot = useSyncExternalStore(subscribeLongTermSlot, get, get);
  const index = useSyncExternalStore(subscribeFreewayGantry, () => freewayGantrySnapshot().index, () => freewayGantrySnapshot().index);
  return { date: freewayGantryEffectiveDate(st, index), slot };
}

export const retryFreewayGantry = requestFreewayGantryReload;

/** 跳到 index 最新一天（清掉手動選日） */
export function selectFreewayGantryLatest(): void {
  const days = daysSnapshot();
  const periods = periodsOf(KEY);
  const i = days.latestDate ? periods.findIndex((p) => p.start === days.latestDate) : -1;
  if (i >= 0) longTermBarStore.select(KEY, [i, i]);
  else longTermBarStore.selectLatest(KEY);
}
