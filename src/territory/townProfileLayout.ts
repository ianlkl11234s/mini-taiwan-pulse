/**
 * 鄉鎮檔案的版面（A 右側檔案／B 左側檔案／C 分段精簡）：版面選擇、分頁狀態、各版佔用的空間與鏡頭留白（純函式）。
 * 只有本機開發（import.meta.env.DEV）能切版面（?tplayout=a|b|c 或底部小切換）；正式建置固定預設版面。
 */
import { useSyncExternalStore } from "react";
import { fitZoom, type CameraPadding } from "./townProfileHexLayer";
import { territoryStore, type ProfileLayer } from "./territoryStore";

export type TpLayout = "a" | "b" | "c";
export const TP_LAYOUTS: readonly TpLayout[] = ["a", "b", "c"];
export const DEFAULT_TP_LAYOUT: TpLayout = "b";

const isLayout = (v: unknown): v is TpLayout => v === "a" || v === "b" || v === "c";
function initialLayout(): TpLayout {
  if (!import.meta.env.DEV) return DEFAULT_TP_LAYOUT;
  try {
    const q = new URLSearchParams(window.location.search).get("tplayout");
    return isLayout(q) ? q : DEFAULT_TP_LAYOUT;
  } catch { return DEFAULT_TP_LAYOUT; }
}

/** C 版的分頁：總覽＋六段；人口／交通／環境連動六角格 */
export type TpTab = "overview" | "population" | "care" | "transport" | "work" | "housing" | "hazard";
export const TP_TABS: readonly TpTab[] = ["overview", "population", "care", "transport", "work", "housing", "hazard"];
const TAB_LAYER: Partial<Record<TpTab, ProfileLayer>> = { population: "pop", transport: "transit", hazard: "hazard" };

let layout: TpLayout = initialLayout();
let tab: TpTab = "overview";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export const tpLayoutStore = {
  setLayout(next: TpLayout): void {
    if (!import.meta.env.DEV || next === layout) return;
    layout = next;
    emit();
  },
  /** 分頁連動六角格：人口→人住在哪、交通→公車與鐵路、環境→災害潛勢；其他分頁維持目前的格子 */
  setTab(next: TpTab): void {
    const lay = TAB_LAYER[next];
    if (lay) territoryStore.setProfileLayer(lay);
    if (next === tab) return;
    tab = next;
    emit();
  },
  resetTab(): void { if (tab !== "overview") { tab = "overview"; emit(); } },
};
export const useTpLayout = (): TpLayout => useSyncExternalStore(subscribe, () => layout, () => DEFAULT_TP_LAYOUT);
export const useTpTab = (): TpTab => useSyncExternalStore(subscribe, () => tab, () => "overview");

// ── 幾何 ─────────────────────────────────────────────────────────
export const RAIL_W = 56;
/** 左側浮動面板的左緣（與「地方輪廓」面板同位）：rail＋8 */
export const LEFT_DOCK_X = RAIL_W + 8;
export const LEFT_DOCK_TOP = 80;
/** 右側欄（導覽鈕欄）占的寬度＋與面板的間距：右側檔案面板右緣離視窗右緣的距離 */
export const RIGHT_DOCK_INSET = 59;
export const BAR_TOP = 66;
/** 版面寬度（px） */
export function profileWidth(layout: TpLayout, vw: number): number {
  if (layout === "c") return 340;
  if (layout === "a") return vw < 1200 ? 380 : 452;
  return vw < 1200 ? 400 : 440;
}
/** 窄版（C 與窄視窗的 A）：雷達改小、前後三項與相似鄉鎮改窄排 */
export const isNarrowProfile = (layout: TpLayout, vw: number): boolean => profileWidth(layout, vw) < 420;

export interface BarSize { w: number; h: number }
const BASE = { top: 76, bottom: 100, left: RAIL_W + 16, right: 76 };

/** 各版的鏡頭留白候選（鏡頭取能放最大的那組）：切換列貼角落時，可以讓開橫向或縱向其中一邊 */
export function paddingCandidates(layout: TpLayout, vw: number, bar: BarSize): CameraPadding[] {
  const pw = profileWidth(layout, vw);
  if (layout === "a") {
    const right = Math.max(BASE.right, pw + RIGHT_DOCK_INSET + 16);
    return [
      { ...BASE, right, left: LEFT_DOCK_X + bar.w + 16 },
      { ...BASE, right, top: LEFT_DOCK_TOP + bar.h + 12 },
    ];
  }
  const left = LEFT_DOCK_X + pw + 16;
  if (layout === "b") {
    return [
      { ...BASE, left, top: BAR_TOP + bar.h + 12 },
      { ...BASE, left: left + bar.w + 4 },
    ];
  }
  return [
    { ...BASE, left, right: BASE.right + bar.w + 16 },
    { ...BASE, left, top: BAR_TOP + bar.h + 12 },
  ];
}

export function bestPadding(bbox: [number, number, number, number], vw: number, vh: number, cands: CameraPadding[]): CameraPadding {
  let best = cands[0]!, bz = -Infinity;
  for (const c of cands) { const z = fitZoom(bbox, vw, vh, c); if (z > bz) { bz = z; best = c; } }
  return best;
}

/** 手機：檔案放底部面板，鏡頭讓下方 55% 與頂部時間軸 */
export const mobilePadding = (vh: number): CameraPadding => ({ top: 130, bottom: Math.round(vh * 0.55), left: 24, right: 24 });
