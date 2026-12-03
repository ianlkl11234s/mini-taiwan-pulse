/**
 * 國道看板文字回放：主地圖那一側的載入狀態（圖例、popup、沿線走廊讀資料用），以及沿線走廊面板的開關狀態。
 * 寫入端只有 useFreewayCmsReplayLayer（主地圖）與走廊入口；讀取端用 useSyncExternalStore。
 */
import { useSyncExternalStore } from "react";
import type { FreewayCmsDay, FreewayCmsIndex } from "./freewayCmsReplayTypes";

export type FreewayCmsStatus =
  | { state: "idle" }
  | { state: "loading"; date: string }
  /** 時間條這天沒有資料檔 */
  | { state: "noData"; date: string }
  | { state: "ready"; date: string }
  | { state: "error"; message: string };

interface Snapshot {
  status: FreewayCmsStatus;
  index: FreewayCmsIndex | null;
  day: FreewayCmsDay | null;
}

let snap: Snapshot = { status: { state: "idle" }, index: null, day: null };
const listeners = new Set<() => void>();

export function freewayCmsSnapshot(): Snapshot {
  return snap;
}
export function subscribeFreewayCms(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
export function setFreewayCmsState(patch: Partial<Snapshot>): void {
  snap = { ...snap, ...patch };
  for (const cb of listeners) cb();
}
export function useFreewayCmsSnapshot(): Snapshot {
  return useSyncExternalStore(subscribeFreewayCms, freewayCmsSnapshot, freewayCmsSnapshot);
}
/** 目前已載入、且就是時間條那天的資料 */
export function readyFreewayCmsDay(s: Snapshot): FreewayCmsDay | null {
  return s.day && s.status.state === "ready" && s.status.date === s.day.date ? s.day : null;
}

/** 時間條「重試」：圖層 hook 訂閱這個計數，變了就重新讀 index */
let reloadToken = 0;
const reloadListeners = new Set<() => void>();
export function requestFreewayCmsReload(): void {
  reloadToken++;
  for (const cb of reloadListeners) cb();
}
export function freewayCmsReloadToken(): number {
  return reloadToken;
}
export function subscribeFreewayCmsReload(cb: () => void): () => void {
  reloadListeners.add(cb);
  return () => { reloadListeners.delete(cb); };
}

// ── 沿線看板走廊（左側停靠面板） ──
export interface FreewayCmsCorridorState {
  open: boolean;
  /** 目前的路線＋方向（cmsCorridorId）；null＝看板最多的那一組 */
  group: string | null;
  /** 從清單點選看板：App 收到後飛過去並開 popup（seq 遞增，同一塊重點也會觸發） */
  pick: { id: string; seq: number } | null;
}
let corridor: FreewayCmsCorridorState = { open: false, group: null, pick: null };
const corridorListeners = new Set<() => void>();
function emitCorridor(next: FreewayCmsCorridorState) {
  corridor = next;
  corridorListeners.forEach((fn) => fn());
}
export const freewayCmsCorridorStore = {
  get: () => corridor,
  subscribe(fn: () => void) {
    corridorListeners.add(fn);
    return () => { corridorListeners.delete(fn); };
  },
  open(group: string | null) { emitCorridor({ ...corridor, open: true, group: group ?? corridor.group }); },
  close() { if (corridor.open) emitCorridor({ ...corridor, open: false }); },
  setGroup(group: string) { if (group !== corridor.group) emitCorridor({ ...corridor, group }); },
  pick(id: string) { emitCorridor({ ...corridor, pick: { id, seq: (corridor.pick?.seq ?? 0) + 1 } }); },
};
export function useFreewayCmsCorridor(): FreewayCmsCorridorState {
  return useSyncExternalStore(freewayCmsCorridorStore.subscribe, freewayCmsCorridorStore.get, freewayCmsCorridorStore.get);
}
