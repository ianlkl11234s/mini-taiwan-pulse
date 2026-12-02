/**
 * 地球總覽開關（design-system §5.47「關閉與重新打開」，2026-12-01 站主選定）。
 * 「圖層」面板國家選單列下方一列「各國資料總覽」開關（預設開），說明列「收起」＝關掉同一個開關；記在 localStorage。
 * 不受「全部關閉」影響；國家選單「在地球上看全部國家」會把它打開。開著世界圖層照樣出現（使用者自己關）。
 */
import { useSyncExternalStore } from "react";

const TOGGLE_OFF_KEY = "pulse.globeOverview.toggleOff";

export interface GlobeOverviewToggleState {
  /** 開關（false＝拉遠也不出現） */
  on: boolean;
  /** 目前縮放在地球尺度（< 3）；開著但不在地球尺度時，開關列提示「拉遠到地球尺度時顯示」 */
  globeScale: boolean;
}

function readOff(): boolean {
  try { return window.localStorage.getItem(TOGGLE_OFF_KEY) === "1"; } catch { return false; }
}
function writeOff(off: boolean) {
  try {
    if (off) window.localStorage.setItem(TOGGLE_OFF_KEY, "1");
    else window.localStorage.removeItem(TOGGLE_OFF_KEY);
  } catch { /* 私密模式等寫不進去：只影響重新整理後 */ }
}

let state: GlobeOverviewToggleState = { on: typeof window === "undefined" ? true : !readOff(), globeScale: false };
const listeners = new Set<() => void>();
function set(patch: Partial<GlobeOverviewToggleState>) {
  const next = { ...state, ...patch };
  if (next.on === state.on && next.globeScale === state.globeScale) return;
  state = next;
  listeners.forEach((fn) => fn());
}

/** 開關列、說明列「收起」、國家選單入口（打開）共用。 */
export function setGlobeOverviewOn(on: boolean) {
  writeOff(!on);
  set({ on });
}

/** GlobeOverview 回報目前是不是地球尺度（只在跨過門檻時通知）。 */
export function setGlobeScale(globeScale: boolean) {
  set({ globeScale });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function useGlobeOverviewToggle(): GlobeOverviewToggleState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
