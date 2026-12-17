/**
 * 地球總覽（spec §5.47）何時出現：地圖停穩 600ms 後縮放 < 3 才出現；縮放一過 3 立刻收起；
 * Agent（MCP）移動鏡頭途中收起、不出現，停穩後照一般規則判斷（GLOBE-4：原本 Agent 那一段停穩後也跳過，
 * 要等使用者下一次手動移動才出現）。不碰 React，`useGlobeOverview` 接線、測試直接用假地圖驅動。
 */
import { createViewportSettleWatcher, type SettleMap } from "./useViewportCountry";
import { GLOBE_OVERVIEW_MAX_ZOOM, GLOBE_OVERVIEW_SETTLE_MS, globeOverviewVisible } from "../map/globeOverviewModel";

export interface GlobeVisibilityMap extends SettleMap {
  on(type: "movestart" | "moveend" | "zoom", listener: () => void): unknown;
  off(type: "movestart" | "moveend" | "zoom", listener: () => void): unknown;
  isMoving(): boolean;
}

export function watchGlobeOverviewVisibility({
  map,
  isAgentMotion,
  isSuppressed,
  onChange,
  settleMs = GLOBE_OVERVIEW_SETTLE_MS,
}: {
  map: GlobeVisibilityMap;
  /** Agent 正在移動鏡頭（`isResearchMotionActive`） */
  isAgentMotion: () => boolean;
  /** 私人畫面等（判斷當下讀） */
  isSuppressed: () => boolean;
  onChange: (shown: boolean) => void;
  settleMs?: number;
}): () => void {
  const settle = (_center: [number, number], zoom: number) => onChange(globeOverviewVisible(zoom, isSuppressed()));
  // 停穩判斷不分手動或 Agent：Agent 移動途中由下方 movestart 收起，停穩後一樣出現
  const dispose = createViewportSettleWatcher({ map, settleMs, onSettle: settle, onSkip: () => onChange(false) });
  const onZoom = () => { if (map.getZoom() >= GLOBE_OVERVIEW_MAX_ZOOM) onChange(false); };
  const onStart = () => { if (isAgentMotion()) onChange(false); };
  map.on("zoom", onZoom);
  map.on("movestart", onStart);
  if (!map.isMoving()) settle([0, 0], map.getZoom());
  return () => {
    dispose();
    map.off("zoom", onZoom);
    map.off("movestart", onStart);
  };
}
