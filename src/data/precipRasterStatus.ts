import { useSyncExternalStore } from "react";

/**
 * 累積雨量柵格的「資料狀態」：純判斷函式＋小型外部 store（hook 寫、圖例讀）。
 * FB-067／COL-PRECIP-1：以前空窗只 console.log，使用者看到的是空白地圖，分不出
 * 「這天沒收」「這段時間沒資料」「收集停了」。
 */

/** collector 開始收累積雨量柵格的日期（Asia/Taipei）；更早的日子沒有資料 */
export const PRECIP_RASTER_START_DATE = "2026-06-05";
/** 即時模式：最新影格距今超過這麼久就標「已 N 小時未更新」 */
export const PRECIP_RASTER_STALE_HOURS = 3;

export type PrecipRasterStatusKind = "idle" | "loading" | "ok" | "stale" | "empty" | "beforeStart" | "error";

export interface PrecipRasterStatus {
  kind: PrecipRasterStatusKind;
  /** 目前畫的影格觀測時間（ISO）；沒有畫影格時為 null */
  observedAtIso: string | null;
  /** kind=stale 時：最新影格距今整小時數 */
  staleHours: number | null;
}

export interface ClassifyInput {
  /** 時間軸選到的日期 YYYY-MM-DD（Asia/Taipei） */
  dateKey: string;
  /** 今天的 YYYY-MM-DD（Asia/Taipei）；dateKey 與它相同才算即時模式 */
  todayKey: string;
  nowMs: number;
  /** 載入時間窗內的影格數 */
  frameCount: number;
  /** 時間窗內最新一張影格；沒有為 null */
  latestFrameMs: number | null;
  /** 目前時間軸選中（畫出）的影格；沒有為 null */
  chosenFrameMs: number | null;
  chosenFrameIso: string | null;
}

export function classifyPrecipRaster(i: ClassifyInput): PrecipRasterStatus {
  if (i.dateKey < PRECIP_RASTER_START_DATE) return { kind: "beforeStart", observedAtIso: null, staleHours: null };
  if (i.frameCount === 0 || i.chosenFrameMs == null || i.latestFrameMs == null) {
    return { kind: "empty", observedAtIso: null, staleHours: null };
  }
  if (i.dateKey === i.todayKey) {
    const ageHours = (i.nowMs - i.latestFrameMs) / 3_600_000;
    if (ageHours > PRECIP_RASTER_STALE_HOURS) {
      return { kind: "stale", observedAtIso: i.chosenFrameIso, staleHours: Math.floor(ageHours) };
    }
  }
  return { kind: "ok", observedAtIso: i.chosenFrameIso, staleHours: null };
}

const IDLE: PrecipRasterStatus = { kind: "idle", observedAtIso: null, staleHours: null };
let current: PrecipRasterStatus = IDLE;
const listeners = new Set<() => void>();

export function setPrecipRasterStatus(next: PrecipRasterStatus): void {
  if (next.kind === current.kind && next.observedAtIso === current.observedAtIso && next.staleHours === current.staleHours) return;
  current = next;
  for (const l of listeners) l();
}

export function getPrecipRasterStatus(): PrecipRasterStatus {
  return current;
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePrecipRasterStatus(): PrecipRasterStatus {
  return useSyncExternalStore(subscribe, getPrecipRasterStatus);
}
