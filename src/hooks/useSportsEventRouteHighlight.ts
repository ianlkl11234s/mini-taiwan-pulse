import { useEffect } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import type { FeatureInfo } from "../types";
import { useMapReadyTick } from "./useMapReadyTick";
import { SPORTS_ROUTE_FOCUS_NONE, sportsRouteFocusFilter } from "../data/sportsEventTypes";

/**
 * 點選運動賽事場館 → 高亮「賽事路線」圖層裡該場館的路線（一館可對多條；map-layers P-6 例外：跨圖層關聯，無光暈）。
 * 只跟著點選走：滑過不亮、點路線本身不亮（交給共用選取圈），popup 關閉（featureInfo 清空）就恢復。
 * 做法同 useLandOfficeHighlight：只換 focus 子圖層的 filter；路線圖層沒開（沒有 focus 子圖層）時什麼都不做。
 */
export const SPORTS_ROUTE_FOCUS_LAYERS = ["sports-event-routes-focus"] as const;

/** 這筆點擊要高亮哪個場館的路線（不是場館回 null） */
export function sportsRouteFocusOf(featureInfo: Pick<FeatureInfo, "layerType" | "properties"> | null): string | null {
  if (!featureInfo || featureInfo.layerType !== "sportsEventVenue") return null;
  return String(featureInfo.properties.venue_id ?? "") || null;
}

export function useSportsEventRouteHighlight(mapRef: React.RefObject<MapboxMap | null>, featureInfo: FeatureInfo | null): void {
  const mapTick = useMapReadyTick(mapRef, true);
  const venueId = sportsRouteFocusOf(featureInfo);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const filter = sportsRouteFocusFilter(venueId);
    const apply = () => {
      for (const id of SPORTS_ROUTE_FOCUS_LAYERS) {
        if (!map.getLayer(id)) continue;
        if (JSON.stringify(map.getFilter(id)) !== JSON.stringify(filter)) map.setFilter(id, filter as never);
      }
    };
    apply();
    if (!venueId || venueId === SPORTS_ROUTE_FOCUS_NONE) return;
    // 路線圖層之後才開、或調透明度／線寬讓 overlay 重建時 filter 會被還原：idle 時補套（相同就不動）
    map.on("idle", apply);
    return () => { map.off("idle", apply); };
  }, [mapRef, mapTick, venueId]);
}
