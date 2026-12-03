/**
 * 國道看板文字回放（FWY-5）接長期時間條「可展開成當天」（STANDARD.md §5）。
 *
 * - 時間只來自長期時間條（longTermBarStore 的選日＋當天時刻），不讀 timeStore。
 * - 和其他「可展開成當天」圖層同開時，跟著帶頭的那層（最後打開）：同一天、同一個當天分鐘，換成 10 分鐘格。
 * - 沒選過日期＝index 裡最新一天；時刻沒指定＝那天最後一個有快照的格子。
 * - 每日數值讀 index `days[].event_board_hours`；當天曲線＝每格「路況與施工」看板數（slot_counts["7"]），同口徑。
 */
import { useSyncExternalStore } from "react";
import {
  FREEWAY_CMS_REPLAY_KEY, FREEWAY_CMS_SLOT_MINUTES, cmsEventSeries,
  type FreewayCmsDay, type FreewayCmsIndex,
} from "./freewayCmsReplayTypes";
import { freewayCmsSnapshot, readyFreewayCmsDay, requestFreewayCmsReload, subscribeFreewayCms } from "./freewayCmsReplayStore";
import {
  getLongTermSlot, hasLongTermSelection, intradayLeadMoment, longTermBarStore, notifyIntradayMoment, periodsOf,
  registerIntradayMoment, selectionOf, subscribeLongTermSlot, type LongTermBarState,
} from "../state/longTermBarStore";
import type { IntradayDayInfo, IntradayDays, IntradayDetail } from "./longTermIntraday";

const KEY = FREEWAY_CMS_REPLAY_KEY;
const M = FREEWAY_CMS_SLOT_MINUTES;

function latestDate(index: FreewayCmsIndex | null): string | null {
  if (!index || index.days.length === 0) return null;
  return index.days.reduce((m, d) => (d.date > m ? d.date : m), index.days[0]!.date);
}

/** 本層自己的選日（不看帶頭層） */
function ownDate(st: LongTermBarState, index: FreewayCmsIndex | null): string | null {
  if (hasLongTermSelection(st, KEY)) {
    const [a] = selectionOf(st, KEY);
    return periodsOf(KEY)[a]?.start ?? null;
  }
  return latestDate(index);
}
function ownSlot(slot: number | null, day: Pick<FreewayCmsDay, "slots" | "lastSlotWithData"> | null): number {
  if (!day) return Math.max(0, slot ?? 0);
  const fallback = day.lastSlotWithData >= 0 ? day.lastSlotWithData : day.slots - 1;
  return Math.max(0, Math.min(day.slots - 1, slot ?? fallback));
}

/** 時間條選到的那一天（跟隨帶頭層時用它的日期）；index 還沒讀到且沒選過回 null */
export function freewayCmsEffectiveDate(st: LongTermBarState, index: FreewayCmsIndex | null): string | null {
  return intradayLeadMoment(KEY)?.date ?? ownDate(st, index);
}

/** 當天要畫的格子（跟隨帶頭層時：帶頭層的當天分鐘 ÷ 10） */
export function freewayCmsEffectiveSlot(slot: number | null, day: Pick<FreewayCmsDay, "slots" | "lastSlotWithData"> | null): number {
  const lead = intradayLeadMoment(KEY);
  if (lead) return Math.max(0, Math.min((day?.slots ?? 144) - 1, Math.floor(lead.minute / M)));
  return ownSlot(slot, day);
}

/** 地圖 hook 用：不經 React 讀目前的格子 */
export function freewayCmsCurrentSlot(day: FreewayCmsDay | null): number {
  return freewayCmsEffectiveSlot(getLongTermSlot(KEY), day);
}

// 本層帶頭時給其他層讀的時刻（用自己的選取，不看帶頭層，避免互相引用）
registerIntradayMoment(KEY, () => {
  const s = freewayCmsSnapshot();
  const date = ownDate(longTermBarStore.getSnapshot(), s.index);
  if (!date) return null;
  const day = s.day && s.day.date === date ? s.day : null;
  const slot = getLongTermSlot(KEY);
  if (slot == null && !day) return null;
  return { date, minute: ownSlot(slot, day) * M };
});
// 自己的 index／當天檔載入後解出的時刻可能變了：通知跟隨層
subscribeFreewayCms(() => notifyIntradayMoment());

const daysCache = new WeakMap<FreewayCmsIndex, IntradayDays>();
const LOADING: IntradayDays = { status: "loading", byDate: new Map(), latestDate: null };
const ERROR: IntradayDays = { status: "error", byDate: new Map(), latestDate: null };

/** index → 每天的狀態與數值（同一份 index 只算一次） */
export function freewayCmsDays(index: FreewayCmsIndex): IntradayDays {
  const hit = daysCache.get(index);
  if (hit) return hit;
  const byDate = new Map<string, IntradayDayInfo>();
  for (const d of index.days) {
    const v = d.event_board_hours;
    byDate.set(d.date, {
      state: d.provisional ? "provisional" : "data",
      value: typeof v === "number" && Number.isFinite(v) ? v : null,
      slotsMissing: d.slots_missing ?? 0,
    });
  }
  const out: IntradayDays = { status: "ready", byDate, latestDate: latestDate(index) };
  daysCache.set(index, out);
  return out;
}

function daysSnapshot(): IntradayDays {
  const s = freewayCmsSnapshot();
  if (s.index) return freewayCmsDays(s.index);
  return s.status.state === "error" ? ERROR : LOADING;
}

/** 時間條：每天的狀態與數值 */
export function useFreewayCmsDays(): IntradayDays {
  return useSyncExternalStore(subscribeFreewayCms, daysSnapshot, daysSnapshot);
}

const detailCache = new WeakMap<FreewayCmsDay, IntradayDetail>();
function detailSnapshot(): IntradayDetail | null {
  const day = readyFreewayCmsDay(freewayCmsSnapshot());
  if (!day) return null;
  let d = detailCache.get(day);
  if (!d) {
    d = { date: day.date, slotHasData: day.slotHasData, lastSlot: day.lastSlotWithData, series: cmsEventSeries(day) };
    detailCache.set(day, d);
  }
  return d;
}

/** 時間條展開成當天：目前載入的那天（缺時段、最後一格、每格路況與施工看板數） */
export function useFreewayCmsDetail(): IntradayDetail | null {
  return useSyncExternalStore(subscribeFreewayCms, detailSnapshot, detailSnapshot);
}

/** 說明框、圖例、走廊：目前的格子（日期跟著時間條或帶頭層；格子跟著當天時刻） */
export function useFreewayCmsSlot(day: FreewayCmsDay | null): number {
  const get = () => freewayCmsCurrentSlot(day);
  return useSyncExternalStore(subscribeLongTermSlot, get, get);
}

export const retryFreewayCms = requestFreewayCmsReload;

/** 跳到 index 最新一天（清掉手動選日） */
export function selectFreewayCmsLatest(): void {
  const days = daysSnapshot();
  const periods = periodsOf(KEY);
  const i = days.latestDate ? periods.findIndex((p) => p.start === days.latestDate) : -1;
  if (i >= 0) longTermBarStore.select(KEY, [i, i]);
  else longTermBarStore.selectLatest(KEY);
}
