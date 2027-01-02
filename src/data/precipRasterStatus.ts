import { useSyncExternalStore } from "react";

/**
 * 累積雨量柵格的「資料狀態」：純判斷函式＋小型外部 store（hook 寫、圖例讀）。
 * FB-067／COL-PRECIP-1：以前空窗只 console.log，使用者看到的是空白地圖，分不出
 * 「這天沒收」「這段時間沒資料」「收集停了」。
 */

/** collector 開始收累積雨量柵格的日期（Asia/Taipei）；更早的日子沒有資料 */
export const PRECIP_RASTER_START_DATE = "2026-06-05";
/**
 * 即時模式：最新影格距今超過門檻就標「已 N 小時未更新」。
 * 門檻依累積時距放寬（時距＋3～6 小時）：1h→3、3h→6、6h→9、24h→30（站主拍板 2026-12-17；
 * 24h 產品約一天才一張，固定 3 小時會永遠被標逾時）。
 */
export function precipStaleThresholdHours(cumulativeHours: number): number {
  switch (cumulativeHours) {
    case 1: return 3;
    case 3: return 6;
    case 6: return 9;
    case 24: return 30;
    default: return cumulativeHours + 6;
  }
}

export type PrecipRasterStatusKind = "idle" | "loading" | "ok" | "stale" | "stopped" | "empty" | "beforeStart" | "error";

export interface PrecipRasterStatus {
  kind: PrecipRasterStatusKind;
  /** 目前畫的影格觀測時間（ISO）；沒有畫影格時為 null */
  observedAtIso: string | null;
  /** kind=stale／stopped 時：最新影格距今整小時數 */
  staleHours: number | null;
  /** kind=stopped 時：最後收到的影格時間（ISO）；這張不在時間窗內，地圖沒有畫 */
  lastFrameIso?: string;
}

export interface ClassifyInput {
  /** 累積時距（1／3／6／24 小時），決定逾時門檻 */
  cumulativeHours: number;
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
  /** 時間窗內沒有影格時，公開清單上最後一張影格的時間（ISO）；查不到為 null */
  lastFrameIso?: string | null;
}

function taipeiDateKey(ms: number): string {
  return new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
}

/**
 * 注意：frameCount=0 的 empty 不等於「沒資料」。collector 不把空圖（沒下雨）寫進 manifest，
 * 從現有的 manifest／RPC 結果分不出「全是空圖」與「沒收到」，所以 empty 只陳述「沒有可顯示的影格」。
 */
export function classifyPrecipRaster(i: ClassifyInput): PrecipRasterStatus {
  if (i.dateKey < PRECIP_RASTER_START_DATE) return { kind: "beforeStart", observedAtIso: null, staleHours: null };
  // 時間窗（含前 48 小時）一張都沒有，且最後一張比選到的日子還早：停更超過 48 小時，講出最後時間
  if (i.frameCount === 0 && i.lastFrameIso) {
    const lastMs = new Date(i.lastFrameIso).getTime();
    const ageHours = (i.nowMs - lastMs) / 3_600_000;
    if (taipeiDateKey(lastMs) < i.dateKey && ageHours > precipStaleThresholdHours(i.cumulativeHours)) {
      return { kind: "stopped", observedAtIso: null, staleHours: Math.floor(ageHours), lastFrameIso: i.lastFrameIso };
    }
  }
  if (i.frameCount === 0 || i.chosenFrameMs == null || i.latestFrameMs == null) {
    return { kind: "empty", observedAtIso: null, staleHours: null };
  }
  if (i.dateKey === i.todayKey) {
    const ageHours = (i.nowMs - i.latestFrameMs) / 3_600_000;
    if (ageHours > precipStaleThresholdHours(i.cumulativeHours)) {
      return { kind: "stale", observedAtIso: i.chosenFrameIso, staleHours: Math.floor(ageHours) };
    }
  }
  return { kind: "ok", observedAtIso: i.chosenFrameIso, staleHours: null };
}

/** 載入失敗狀態；失敗後 pick 重複發布同一個物件，直到下一次載入成功 */
export const PRECIP_RASTER_ERROR: PrecipRasterStatus = { kind: "error", observedAtIso: null, staleHours: null };

/** loadFailed 時一律回 error，不依殘留影格分類（避免失敗後被畫成 ok／stale／empty） */
export function resolvePrecipRasterStatus(loadFailed: boolean, i: ClassifyInput): PrecipRasterStatus {
  return loadFailed ? PRECIP_RASTER_ERROR : classifyPrecipRaster(i);
}

const IDLE: PrecipRasterStatus = { kind: "idle", observedAtIso: null, staleHours: null };
let current: PrecipRasterStatus = IDLE;
const listeners = new Set<() => void>();

export function setPrecipRasterStatus(next: PrecipRasterStatus): void {
  if (next.kind === current.kind && next.observedAtIso === current.observedAtIso && next.staleHours === current.staleHours && next.lastFrameIso === current.lastFrameIso) return;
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
