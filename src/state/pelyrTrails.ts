import type { Ship } from "../types";
import type { ShipScene } from "../three/ShipScene";

/**
 * 日本周邊船舶航跡給 Three.js 圖層讀的執行期狀態（非 React）：usePelyrVesselsLayer 寫、
 * useThreeJsLayers 的 custom layer 與 useMapInteraction 的點擊讀。放這裡是為了讓開站 bundle 不必 import three。
 */
export const PELYR_3D_LAYER_ID = "pelyr-vessels-3d";
/** 新船位到達後，船從原本停的位置沿航跡走到現在位置所用的時間 */
export const PELYR_CATCH_UP_MS = 6_000;
/** 拖尾長度與取樣：收集器 10 分鐘一輪，1 小時約 6 個船位；90 秒取樣讓 2,500 艘同畫面仍在頂點上限內 */
export const PELYR_TRAIL_SEC = 3600;
export const PELYR_TRAIL_STEP_SEC = 90;

/** 新資料到達時的接續：from＝每艘船原本停住的時間點，progress 0→1 */
export interface ShipCatchUp { from: ReadonlyMap<string, number>; progress: number }

interface PelyrTrailRuntime {
  /** false＝航跡函式還沒部署或沒開圖層，改由點圖層顯示 */
  active: boolean;
  ships: Ship[];
  opacity: number;
  /** 船點半徑（螢幕 px） */
  radiusPx: number;
  catchUp: { from: ReadonlyMap<string, number>; startedAt: number } | null;
  scene: ShipScene | null;
  /** 點船時取資訊卡內容 */
  getInfo: ((mmsi: string, time: number) => Record<string, unknown> | null) | null;
}

export const pelyrTrails: PelyrTrailRuntime = {
  active: false, ships: [], opacity: 0.9, radiusPx: 3, catchUp: null, scene: null, getInfo: null,
};

/** 目前的接續進度；走完就清掉並回 null。 */
export function currentPelyrCatchUp(nowMs: number): ShipCatchUp | null {
  const c = pelyrTrails.catchUp;
  if (!c) return null;
  const k = (nowMs - c.startedAt) / PELYR_CATCH_UP_MS;
  if (k >= 1) { pelyrTrails.catchUp = null; return null; }
  return { from: c.from, progress: Math.max(0, k) };
}
