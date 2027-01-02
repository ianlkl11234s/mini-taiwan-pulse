import { useSyncExternalStore } from "react";

/**
 * 急診壅塞圖層的新鮮度（pulse-board #398）：純判斷函式＋小型外部 store（hook 寫、圖例讀）。
 * 來源停更時 RPC 仍回最後一筆，不標示的話舊資料會被當成現況。
 * 只看得出「沒有新資料」，看不出是來源或收集器的問題，文字不可斷言原因。
 */

/** 超過這麼久沒有新觀測就算舊資料：來源每 15 分鐘一筆、漏 6 筆，與監測頁急診卡同一標準 */
export const ER_STALE_MINUTES = 90;
const STALE_MS = ER_STALE_MINUTES * 60_000;

type ErFC = GeoJSON.FeatureCollection<GeoJSON.Point>;

export interface ErLaggingHospital { name: string; observedMs: number }

export type ErHospitalStatus =
  | { kind: "loading" }
  /** 讀不到，也沒有上一次的資料 */
  | { kind: "error" }
  /** 讀取成功但 0 家 */
  | { kind: "empty" }
  | {
      kind: "ok";
      latestMs: number;
      /** 整層最新一筆也過期時，距今整小時數；否則 null */
      staleHours: number | null;
      /** 已過期、而且比整層最新一筆舊超過門檻的醫院，最舊的在前 */
      lagging: ErLaggingHospital[];
      /** 畫面上有沒有舊資料的點 */
      hasStale: boolean;
      /** 最近一次重抓失敗，畫面是上一次讀到的資料 */
      refreshFailed: boolean;
    };

export function isErStale(observedMs: number, nowMs: number): boolean {
  return !(nowMs - observedMs <= STALE_MS);
}

const observedMsOf = (f: GeoJSON.Feature): number => Number(f.properties?.observed_ts) * 1000;

/** 每家醫院標上 stale（1／0），給地圖樣式用 */
export function withErStaleness(fc: ErFC, nowMs: number): ErFC {
  return {
    ...fc,
    features: fc.features.map((f) => ({
      ...f,
      properties: { ...f.properties, stale: isErStale(observedMsOf(f), nowMs) ? 1 : 0 },
    })),
  };
}

export function summarizeErStatus(fc: ErFC, nowMs: number, refreshFailed = false): ErHospitalStatus {
  if (fc.features.length === 0) return { kind: "empty" };
  const rows = fc.features.map((f) => ({ name: String(f.properties?.hosp_name ?? ""), observedMs: observedMsOf(f) }));
  const latestMs = Math.max(...rows.map((r) => r.observedMs));
  return {
    kind: "ok",
    latestMs,
    staleHours: isErStale(latestMs, nowMs) ? Math.floor((nowMs - latestMs) / 3_600_000) : null,
    lagging: rows
      .filter((r) => isErStale(r.observedMs, nowMs) && latestMs - r.observedMs > STALE_MS)
      .sort((a, b) => a.observedMs - b.observedMs),
    hasStale: rows.some((r) => isErStale(r.observedMs, nowMs)),
    refreshFailed,
  };
}

let snapshot: ErHospitalStatus = { kind: "loading" };
const listeners = new Set<() => void>();

export function setErHospitalStatus(next: ErHospitalStatus): void {
  snapshot = next;
  for (const l of listeners) l();
}
export const getErHospitalStatus = (): ErHospitalStatus => snapshot;
const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
export const useErHospitalStatus = (): ErHospitalStatus =>
  useSyncExternalStore(subscribe, getErHospitalStatus, getErHospitalStatus);
