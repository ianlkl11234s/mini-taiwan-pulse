/**
 * 國道車速回放：主地圖那一側的載入狀態（圖例的日期選單、popup 讀數字用）。
 * 寫入端只有 useFreewayGantryReplayLayer（左側／主地圖）；讀取端用 useSyncExternalStore。
 */
import type { FreewayGantryDay, FreewayGantryIndex } from "./freewayGantryReplayTypes";

export type FreewayGantryStatus =
  | { state: "idle" }
  | { state: "loading"; date: string }
  /** 時間軸這天沒有資料檔（範圍外、來源缺檔，或今天還沒出） */
  | { state: "noData"; date: string }
  | { state: "ready"; date: string }
  | { state: "error"; message: string };

interface Snapshot {
  status: FreewayGantryStatus;
  index: FreewayGantryIndex | null;
  day: FreewayGantryDay | null;
}

let snap: Snapshot = { status: { state: "idle" }, index: null, day: null };
const listeners = new Set<() => void>();

export function freewayGantrySnapshot(): Snapshot {
  return snap;
}

export function subscribeFreewayGantry(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function setFreewayGantryState(patch: Partial<Snapshot>): void {
  snap = { ...snap, ...patch };
  for (const cb of listeners) cb();
}
