/**
 * 鄉鎮檔案的版面：左側檔案取代左側「地方輪廓」面板的位置（同左緣、同頂端、高度到時間軸上方），切換列與圖例在地圖上方、檔案右邊。
 * 這裡放幾何常數與鏡頭留白（純函式，測試用）。
 */
import { fitZoom, type CameraPadding } from "./townProfileHexLayer";

export const RAIL_W = 56;
/** 左側浮動面板的左緣（與「地方輪廓」面板同位）：rail＋8 */
export const LEFT_DOCK_X = RAIL_W + 8;
export const LEFT_DOCK_TOP = 80;
/** 檔案面板寬度 */
export const PROFILE_WIDTH = 440;
/** 切換列的上緣 */
export const BAR_TOP = 66;

export interface BarSize { w: number; h: number }
const BASE = { top: 76, bottom: 100, left: RAIL_W + 16, right: 76 };

/** 鏡頭留白候選（鏡頭取能放最大的那組）：切換列貼在檔案右上，可以讓開上方或右移讓開橫向 */
export function paddingCandidates(bar: BarSize): CameraPadding[] {
  const left = LEFT_DOCK_X + PROFILE_WIDTH + 16;
  return [
    { ...BASE, left, top: BAR_TOP + bar.h + 12 },
    { ...BASE, left: left + bar.w + 4 },
  ];
}

export function bestPadding(bbox: [number, number, number, number], vw: number, vh: number, cands: CameraPadding[]): CameraPadding {
  let best = cands[0]!, bz = -Infinity;
  for (const c of cands) { const z = fitZoom(bbox, vw, vh, c); if (z > bz) { bz = z; best = c; } }
  return best;
}

/** 手機：檔案放底部面板，鏡頭讓下方 55% 與頂部時間軸 */
export const mobilePadding = (vh: number): CameraPadding => ({ top: 130, bottom: Math.round(vh * 0.55), left: 24, right: 24 });
