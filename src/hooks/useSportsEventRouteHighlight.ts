import { useEffect } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import type { FeatureInfo } from "../types";
import { useMapReadyTick } from "./useMapReadyTick";
import { SPORTS_ROUTE_HIGHLIGHT_NONE } from "../data/sportsEventTypes";

/**
 * 點 2026 路跑與單車活動的點（或路線本身）→ 高亮「賽事路線」圖層裡對應 event_id 的路線（草稿）。
 * 臨時高亮，不受側欄開關控制：路線圖層沒開（沒有 highlight 子圖層）或沒有對應路線就什麼都不做。
 * 做法同 useLandOfficeHighlight：只換 highlight 子圖層的 filter。
 */
export const SPORTS_ROUTE_HIGHLIGHT_LAYERS = ["sports-event-routes-highlight-glow", "sports-event-routes-highlight-line"] as const;

/** 這筆點擊要高亮哪個活動的路線（不是活動點或路線回 null） */
export function sportsRouteHighlightEventId(featureInfo: Pick<FeatureInfo, "layerType" | "properties"> | null): string | null {
  if (!featureInfo) return null;
  if (featureInfo.layerType === "sportsEvent") return String(featureInfo.properties.id ?? "") || null;
  if (featureInfo.layerType === "sportsEventRoute") return String(featureInfo.properties.event_id ?? "") || null;
  return null;
}

export function useSportsEventRouteHighlight(mapRef: React.RefObject<MapboxMap | null>, featureInfo: FeatureInfo | null): void {
  const mapTick = useMapReadyTick(mapRef, true);
  const eventId = sportsRouteHighlightEventId(featureInfo);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const filter = ["==", ["get", "event_id"], eventId ?? SPORTS_ROUTE_HIGHLIGHT_NONE];
    const apply = () => {
      for (const id of SPORTS_ROUTE_HIGHLIGHT_LAYERS) {
        if (!map.getLayer(id)) continue;
        if (JSON.stringify(map.getFilter(id)) !== JSON.stringify(filter)) map.setFilter(id, filter as never);
      }
    };
    apply();
    if (!eventId) return;
    // 路線圖層之後才開、或調透明度／線寬讓 overlay 重建時 filter 會被還原：idle 時補套（相同就不動）
    map.on("idle", apply);
    return () => { map.off("idle", apply); };
  }, [mapRef, mapTick, eventId]);
}
