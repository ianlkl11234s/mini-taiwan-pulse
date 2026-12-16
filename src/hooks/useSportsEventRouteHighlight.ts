import { useEffect, useRef } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import type { FeatureInfo } from "../types";
import { useMapReadyTick } from "./useMapReadyTick";
import { sportsRouteFocusFilter } from "../data/sportsEventTypes";

/**
 * hover 或點選運動賽事場館 → 高亮「賽事路線」圖層裡該場館的路線（一館可對多條）；點路線本身 → 高亮該條。
 * hover 優先，滑出後回到點選中的場館／路線。路線圖層沒開（沒有 focus 子圖層）時什麼都不做。
 * 做法同 useLandOfficeHighlight：只換 focus 子圖層的 filter（命名避開 highlight／glow，pointSpec 會把裝飾子圖層壓成 0）。
 */
export const SPORTS_ROUTE_FOCUS_LAYERS = ["sports-event-routes-focus-wide", "sports-event-routes-focus-core"] as const;
// 陣列形式：Mapbox 委派監聽會略過還不存在的圖層（場館層沒開時不報錯）
export const SPORTS_VENUE_HOVER_LAYERS = ["sports-event-venues-circle"];

type Focus = { venueId?: string | null; activityId?: string | null } | null;

/** 這筆點擊要高亮哪些路線（不是場館或路線回 null） */
export function sportsRouteFocusOf(featureInfo: Pick<FeatureInfo, "layerType" | "properties"> | null): Focus {
  if (!featureInfo) return null;
  if (featureInfo.layerType === "sportsEventVenue") return { venueId: String(featureInfo.properties.venue_id ?? "") || null };
  if (featureInfo.layerType === "sportsEventRoute") return { activityId: String(featureInfo.properties.activity_id ?? "") || null };
  return null;
}

export function useSportsEventRouteHighlight(mapRef: React.RefObject<MapboxMap | null>, featureInfo: FeatureInfo | null): void {
  const mapTick = useMapReadyTick(mapRef, true);
  const selected = sportsRouteFocusOf(featureInfo);
  const selVenue = selected?.venueId ?? null;
  const selActivity = selected?.activityId ?? null;
  const hoverRef = useRef<string | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const focus: Focus = hoverRef.current ? { venueId: hoverRef.current } : { venueId: selVenue, activityId: selActivity };
      const filter = sportsRouteFocusFilter(focus);
      for (const id of SPORTS_ROUTE_FOCUS_LAYERS) {
        if (!map.getLayer(id)) continue;
        if (JSON.stringify(map.getFilter(id)) !== JSON.stringify(filter)) map.setFilter(id, filter as never);
      }
    };
    const onMove = (e: { features?: { properties?: Record<string, unknown> | null }[] }) => {
      const v = e.features?.[0]?.properties?.venue_id;
      const next = typeof v === "string" && v ? v : null;
      if (next === hoverRef.current) return;
      hoverRef.current = next;
      apply();
    };
    const onLeave = () => { hoverRef.current = null; apply(); };
    apply();
    map.on("mousemove", SPORTS_VENUE_HOVER_LAYERS, onMove as never);
    map.on("mouseleave", SPORTS_VENUE_HOVER_LAYERS, onLeave);
    // 路線圖層之後才開、或調透明度／線寬讓 overlay 重建時 filter 會被還原：idle 時補套（相同就不動）
    map.on("idle", apply);
    return () => {
      map.off("mousemove", SPORTS_VENUE_HOVER_LAYERS, onMove as never);
      map.off("mouseleave", SPORTS_VENUE_HOVER_LAYERS, onLeave);
      map.off("idle", apply);
    };
  }, [mapRef, mapTick, selVenue, selActivity]);
}
