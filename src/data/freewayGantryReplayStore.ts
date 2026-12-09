/**
 * 國道車速回放：主地圖那一側的載入狀態（圖例的日期選單、popup 讀數字用）。
 * 寫入端只有 useFreewayGantryReplayLayer（左側／主地圖）；讀取端用 useSyncExternalStore。
 */
import type { FreewayGantryDay, FreewayGantryIndex, FreewayGantryPairInfo } from "./freewayGantryReplayTypes";

export type FreewayGantryStatus =
  | { state: "idle" }
  | { state: "loading"; date: string }
  /** 時間軸這天沒有資料檔（範圍外、來源缺檔，或今天還沒出） */
  | { state: "noData"; date: string }
  | { state: "ready"; date: string }
  /** date＝選定那天的下載失敗（index 已讀到）；沒有 date＝index／路網讀取失敗 */
  | { state: "error"; message: string; date?: string };

interface Snapshot {
  status: FreewayGantryStatus;
  index: FreewayGantryIndex | null;
  day: FreewayGantryDay | null;
  /** 路網門架對（kind、線形長度）：展開成當天算塞車曲線用 */
  pairs: ReadonlyMap<string, FreewayGantryPairInfo> | null;
}

let snap: Snapshot = { status: { state: "idle" }, index: null, day: null, pairs: null };
const listeners = new Set<() => void>();

export function freewayGantrySnapshot(): Snapshot {
  return snap;
}

export function subscribeFreewayGantry(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** 時間條「重試」：圖層 hook 訂閱這個計數，變了就重新讀 index */
let reloadToken = 0;
const reloadListeners = new Set<() => void>();
export function requestFreewayGantryReload(): void {
  reloadToken++;
  for (const cb of reloadListeners) cb();
}
export function freewayGantryReloadToken(): number {
  return reloadToken;
}
export function subscribeFreewayGantryReload(cb: () => void): () => void {
  reloadListeners.add(cb);
  return () => { reloadListeners.delete(cb); };
}

export function setFreewayGantryState(patch: Partial<Snapshot>): void {
  snap = { ...snap, ...patch };
  for (const cb of listeners) cb();
}
