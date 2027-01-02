import { useCallback, useEffect, useRef } from "react";
import type { CircleLayer, Map as MapboxMap } from "mapbox-gl";
import {
  fetchGfwVesselPresence,
  gfwToGeoJSON,
  type MaritimeBounds,
} from "../data/globalMaritimeLoader";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { useMapReadyTick } from "./useMapReadyTick";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { paramDefault } from "../data/layerParamsSpec";

const GFW_SOURCE = "global-maritime-gfw-presence";
const GFW_LAYER = "global-maritime-gfw-circle";

export const GLOBAL_MARITIME_CLICK_LAYERS = [GFW_LAYER] as const;

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

function safeBounds(map: MapboxMap): MaritimeBounds {
  const b = map.getBounds();
  if (!b) return { minLon: -180, minLat: -85, maxLon: 180, maxLat: 85 };
  const minLon = Math.max(-180, Math.min(180, b.getWest()));
  const maxLon = Math.max(-180, Math.min(180, b.getEast()));
  const minLat = Math.max(-85, Math.min(85, b.getSouth()));
  const maxLat = Math.max(-85, Math.min(85, b.getNorth()));
  return {
    minLon: Math.min(minLon, maxLon),
    minLat: Math.min(minLat, maxLat),
    maxLon: Math.max(minLon, maxLon),
    maxLat: Math.max(minLat, maxLat),
  };
}

const GFW_DEFAULT_OPACITY = Number(paramDefault("gfwVesselPresence", "gfwVesselPresenceOpacity") ?? 1);

/** 主題／透明度只走 setPaintProperty；不進抓資料的 effect。 */
function applyPaint(
  map: MapboxMap,
  gfwOpacity: number,
  isDarkTheme: boolean,
): void {
  if (!map.getLayer(GFW_LAYER)) return;
  const clamped = Math.max(0, Math.min(1, gfwOpacity));
  map.setPaintProperty(GFW_LAYER, "circle-opacity", clamped);
  const stroke = pointStrokePaint(isDarkTheme, clamped / GFW_DEFAULT_OPACITY);
  for (const prop of ["circle-stroke-color", "circle-stroke-width", "circle-stroke-opacity"] as const) map.setPaintProperty(GFW_LAYER, prop, stroke[prop]);
}

function ensureSources(map: MapboxMap, isDarkTheme: boolean): void {
  if (!map.getSource(GFW_SOURCE)) map.addSource(GFW_SOURCE, { type: "geojson", data: EMPTY_FC, attribution: "Global Fishing Watch" });
  if (!map.getLayer(GFW_LAYER)) {
    map.addLayer({
      id: GFW_LAYER,
      type: "circle",
      source: GFW_SOURCE,
      paint: {
        "circle-radius": pointRadius("L"),
        "circle-color": "#f59e0b",
        "circle-opacity": 0.75,
        ...pointStrokePaint(isDarkTheme),
      },
      layout: { visibility: "none" },
    } as CircleLayer);
  }
}

export function useGlobalMaritimeLayers(
  mapRef: React.RefObject<MapboxMap | null>,
  gfwVisible: boolean,
  gfwOpacity = GFW_DEFAULT_OPACITY,
  isDarkTheme = true,
): void {
  const styleRef = useRef({ gfwOpacity, isDarkTheme });
  styleRef.current = { gfwOpacity, isDarkTheme };
  const mapTick = useMapReadyTick(mapRef, gfwVisible);
  const gfwDataRef = useRef<GeoJSON.FeatureCollection>(EMPTY_FC);
  const requestRef = useRef(0);

  const update = useCallback(async () => {
    const map = mapRef.current;
    // 不看 isStyleLoaded()：剛加完圖層時它是 false，會讓第一次載入拖到下次移動地圖或輪詢
    if (!map || !gfwVisible) return;
    const bounds = safeBounds(map);
    const requestId = ++requestRef.current;
    const gfw = await fetchGfwVesselPresence(bounds);
    if (requestId !== requestRef.current) return;
    gfwDataRef.current = gfwToGeoJSON(gfw);
    const gfwSource = map.getSource(GFW_SOURCE) as { setData?: (fc: GeoJSON.FeatureCollection) => void } | undefined;
    gfwSource?.setData?.(gfwDataRef.current);
    keepLoadingUntilMapIdle(map, "global-maritime:render", "全球海事圖層繪製", null);
  }, [gfwVisible, mapRef]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let disposed = false;
    let retryPending = false;
    const retry = () => {
      retryPending = false;
      if (!disposed) applyStyle();
    };
    const scheduleRetry = () => {
      if (disposed || retryPending) return;
      retryPending = true;
      map.once("idle", retry);
    };
    const applyStyle = () => {
      try {
        // All Off / 單層關閉先處理既有 layer，不等待 style readiness。
        if (map.getLayer(GFW_LAYER) && !gfwVisible) map.setLayoutProperty(GFW_LAYER, "visibility", "none");
        if (!gfwVisible) return;
        if (!map.isStyleLoaded()) { scheduleRetry(); return; }
        const style = styleRef.current;
        ensureSources(map, style.isDarkTheme);
        if (map.getLayer(GFW_LAYER)) map.setLayoutProperty(GFW_LAYER, "visibility", "visible");
        applyPaint(map, style.gfwOpacity, style.isDarkTheme);
      } catch {
        scheduleRetry();
        return;
      }
      void update();
    };
    map.on("style.load", applyStyle);
    applyStyle();
    const onMoveEnd = () => { if (gfwVisible) void update(); };
    map.on("moveend", onMoveEnd);
    // 關閉時不排輪詢（關閉後不該繼續跑計時器）
    const interval = gfwVisible
      ? window.setInterval(() => { void update(); }, 6 * 60 * 60_000)
      : undefined;
    return () => {
      disposed = true;
      map.off("style.load", applyStyle);
      map.off("moveend", onMoveEnd);
      if (retryPending) map.off("idle", retry);
      window.clearInterval(interval);
    };
  }, [gfwVisible, mapRef, mapTick, update]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !gfwVisible) return;
    try { applyPaint(map, gfwOpacity, isDarkTheme); } catch { /* style 切換中；style.load 會重套 */ }
  }, [gfwVisible, gfwOpacity, isDarkTheme, mapRef, mapTick]);
}
