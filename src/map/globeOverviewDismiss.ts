/**
 * 地球總覽「怎麼關掉」三案試用版（2026-12-01 第五輪）：網址 `go=a|b|c` 切換，沒帶＝維持一律出現、沒有關閉鈕。
 * ⚠️ 試用版：站主選定一案後，刪掉另外兩案（本檔、`useGlobeDismiss` 的呼叫點、世界面板那一列、說明列的關閉鈕）。
 *
 * - 甲 `a`：世界面板任一圖層開著時不自動出現；說明列有關閉鈕，按了到重新整理為止不再自動出現。
 *   從國家選單「在地球上看全部國家」叫出時一定出現（強制），直到拉近到 ≥ 3.2 才回到自動規則。
 * - 乙 `b`：只有關閉鈕，關掉記在 localStorage（重新整理後也不出現）；選單入口叫出時清掉記錄。
 * - 丙 `c`：世界面板最上方一列開關「各國資料總覽」（預設開）；關掉不出現，選單入口叫出時打開；世界面板「全部關閉」也關掉它。
 * - 丁 `d`（第六輪）：「圖層」面板國家選單列下方一列同樣的開關，說明列另有文字按鈕「收起」＝關掉同一個開關；
 *   狀態記在 localStorage；不受「全部關閉」影響；選單入口叫出時打開。開著世界圖層照樣出現。
 */
import { useSyncExternalStore } from "react";

export type GlobeDismissMode = "a" | "b" | "c" | "d";

/** 甲：強制出現在拉近到這個縮放以上時結束（比總覽消失的 3.0 多一點，避免剛好在門檻抖動）。 */
export const GLOBE_FORCE_END_ZOOM = 3.2;
const STORAGE_KEY = "pulse.globeOverview.dismissed";
/** 丁：開關關掉的記錄 */
const TOGGLE_OFF_KEY = "pulse.globeOverview.toggleOff";

export function parseGlobeDismissMode(search: string): GlobeDismissMode | null {
  const value = new URLSearchParams(search).get("go");
  return value === "a" || value === "b" || value === "c" || value === "d" ? value : null;
}

/** 開站時讀一次（網址同步之後可能把 `go` 拿掉，模式不跟著變）。 */
export const GLOBE_DISMISS_MODE: GlobeDismissMode | null = typeof window === "undefined" ? null : parseGlobeDismissMode(window.location.search);

export interface GlobeDismissState {
  /** 甲：本次瀏覽關掉了；乙：localStorage 記著關掉了 */
  dismissed: boolean;
  /** 甲：選單入口叫出的強制出現（拉近到 ≥ 3.2 結束） */
  forced: boolean;
  /** 丙：世界面板「各國資料總覽」開關；丁：圖層面板的同一個開關（記在 localStorage） */
  toggleOn: boolean;
  /** 丁：目前縮放在地球尺度（< 3），開關列決定要不要提示「拉遠到地球尺度時顯示」 */
  globeScale: boolean;
}

/** 這一刻允不允許總覽出現（縮放、拍攝模式等其他條件另外判斷）。 */
export function globeOverviewAllowed(mode: GlobeDismissMode | null, state: GlobeDismissState, worldLayerOn: boolean): boolean {
  if (mode === "a") return state.forced || (!state.dismissed && !worldLayerOn);
  if (mode === "b") return !state.dismissed;
  if (mode === "c" || mode === "d") return state.toggleOn;
  return true;
}

function readStored(key = STORAGE_KEY): boolean {
  try { return window.localStorage.getItem(key) === "1"; } catch { return false; }
}
function writeStored(on: boolean, key = STORAGE_KEY) {
  try {
    if (on) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
  } catch { /* 私密模式等寫不進去：只影響重新整理後 */ }
}

let state: GlobeDismissState = {
  dismissed: GLOBE_DISMISS_MODE === "b" && typeof window !== "undefined" ? readStored() : false,
  forced: false,
  toggleOn: GLOBE_DISMISS_MODE === "d" && typeof window !== "undefined" ? !readStored(TOGGLE_OFF_KEY) : true,
  globeScale: false,
};
const listeners = new Set<() => void>();
function set(patch: Partial<GlobeDismissState>) {
  const next = { ...state, ...patch };
  if (next.dismissed === state.dismissed && next.forced === state.forced && next.toggleOn === state.toggleOn && next.globeScale === state.globeScale) return;
  state = next;
  listeners.forEach((fn) => fn());
}

/** 說明列的關閉鈕（甲、乙）。 */
export function dismissGlobeOverview() {
  if (GLOBE_DISMISS_MODE === "b") writeStored(true);
  set({ dismissed: true, forced: false });
}

/** 丙：世界面板的開關（「全部關閉」也走這裡）；丁：圖層面板開關與說明列「收起」（記在 localStorage）。 */
export function setGlobeOverviewToggle(on: boolean) {
  if (GLOBE_DISMISS_MODE === "d") writeStored(!on, TOGGLE_OFF_KEY);
  set({ toggleOn: on });
}

/** 丁：GlobeOverview 回報目前是不是地球尺度（只在跨過門檻時通知）。 */
export function setGlobeScale(globeScale: boolean) {
  set({ globeScale });
}

/** 選單入口「在地球上看全部國家」：視為使用者明確要求，各案都讓它出現。 */
export function onGlobeOverviewRequested() {
  if (GLOBE_DISMISS_MODE === "a") set({ forced: true });
  else if (GLOBE_DISMISS_MODE === "b") { writeStored(false); set({ dismissed: false }); }
  else if (GLOBE_DISMISS_MODE === "c" || GLOBE_DISMISS_MODE === "d") setGlobeOverviewToggle(true);
}

/** 甲：拉近到 ≥ 3.2 結束強制出現。 */
export function endGlobeOverviewForce() {
  set({ forced: false });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function useGlobeDismissState(): GlobeDismissState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

