import { useEffect, useRef, useState } from "react";
import type { CircleLayer, ExpressionSpecification, GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { useMapReadyTick } from "./useMapReadyTick";
import { isAccessDenied } from "../lib/layerGates";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { SHIP_TYPE_COLORS_DARK, SHIP_TYPE_COLORS_LIGHT } from "../data/shipTrails";
import { isMissingRpc } from "../data/liveIncidentsLoader";
import { pelyrTrails } from "../state/pelyrTrails";
import { requestThreeRepaint } from "../state/threeRepaintSignal";
import { clearPelyrTrails, startPelyrTrails } from "./pelyrTrailsController";
import {
  PELYR_ATTRIBUTION,
  PELYR_POLL_MS,
  PUBLIC_AIS_ATTRIBUTION,
  fetchPelyrVessels,
  normalizePelyr,
  setPelyrSnapshot,
  type PelyrVessels,
} from "../data/pelyrVesselsLoader";

/**
 * 日本周邊即時船舶（pelyrVessels，站主限定）：顏色依船種，色票與 ships 共用。
 * - 航跡版（mig 598）：沿航跡移動、有拖尾、跟時間軸；由 useThreeJsLayers 的 ShipScene 畫，本 hook 只負責載入與樣式。
 * - 點圖層（mig 597）：航跡函式還沒部署時的退路，當下快照。
 * 航跡版時點圖層仍掛著空資料：版權列靠這個 source 的 attribution 顯示授權署名。
 */

const SRC = "pelyr-vessels-live";
export const PELYR_LAYER_POINT = "pelyr-vessels-live-point";

const NO_POINTS: PelyrVessels = { fc: { type: "FeatureCollection", features: [] }, truncated: false, latestObservedAt: null };
let cache: PelyrVessels | null = null;
let generation = 0;
let missingRpcLogged = false;

function paint(isDark: boolean, scale: number, o: number) {
  const c = isDark ? SHIP_TYPE_COLORS_DARK : SHIP_TYPE_COLORS_LIGHT;
  return {
    "circle-radius": pointRadius("S", scale),
    "circle-color": ["match", ["get", "bucket"],
      "passenger", c.passenger, "cargo", c.cargo, "tanker", c.tanker, "fishing", c.fishing, "special", c.special,
      c.other] as unknown as ExpressionSpecification,
    "circle-opacity": o,
    ...pointStrokePaint(isDark, o),
  };
}

export interface PelyrVesselsOptions { opacity: number; scale: number; isDark: boolean }

export function usePelyrVesselsLayer(mapRef: React.RefObject<MapboxMap | null>, visible: boolean, opts: PelyrVesselsOptions) {
  const { scale, isDark } = opts;
  const opacity = Math.max(0, Math.min(1, opts.opacity));
  const mapTick = useMapReadyTick(mapRef, visible);
  const styleRef = useRef({ opacity, scale, isDark });
  styleRef.current = { opacity, scale, isDark };
  const [raw, setRaw] = useState<PelyrVessels | null>(cache);
  const [mode, setMode] = useState<"pending" | "trails" | "points">("pending");
  const shown = mode === "trails" ? NO_POINTS : raw;

  useEffect(() => registerOwnerGateReset(["pelyrVessels"], () => {
    generation += 1;
    clearPelyrTrails();
    cache = null;
    setRaw(null);
    setPelyrSnapshot(null);
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer(PELYR_LAYER_POINT)) map.removeLayer(PELYR_LAYER_POINT);
    if (map.getSource(SRC)) map.removeSource(SRC);
  }), [mapRef, mapTick]);

  // 航跡：先試；函式不存在才退回點圖層。每次開圖層都會重試，資料庫部署後不必改前端。
  useEffect(() => {
    if (!visible) return;
    return startPelyrTrails({ onReady: () => setMode("trails"), onMissing: () => setMode("points") }, PELYR_POLL_MS);
  }, [visible]);

  useEffect(() => {
    pelyrTrails.active = mode === "trails";
    pelyrTrails.opacity = opacity;
    pelyrTrails.radiusPx = pointRadius("S", scale);
    requestThreeRepaint();
  }, [mode, opacity, scale]);

  useEffect(() => {
    if (!visible || mode !== "points") return;
    let cancelled = false;
    const gen = generation;
    const load = () => {
      fetchPelyrVessels()
        .then((d) => {
          if (cancelled || gen !== generation) return;
          cache = normalizePelyr(d);
          setRaw(cache);
        })
        .catch((err: unknown) => {
          if (cancelled || isAccessDenied(err)) return;
          if (isMissingRpc(err)) {
            if (!missingRpcLogged) console.info("[PelyrVessels] get_pelyr_vessels_live 尚未部署，圖層暫無資料");
            missingRpcLogged = true;
            return;
          }
          console.warn("[PelyrVessels] load failed:", err);
        });
    };
    load();
    const id = window.setInterval(load, PELYR_POLL_MS);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [visible, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!visible) {
      if (map.getLayer(PELYR_LAYER_POINT)) map.setLayoutProperty(PELYR_LAYER_POINT, "visibility", "none");
      return;
    }
    if (!shown) return;
    const apply = () => {
      const src = map.getSource(SRC) as GeoJSONSource | undefined;
      if (src) src.setData(shown.fc);
      else map.addSource(SRC, { type: "geojson", data: shown.fc, attribution: `${PELYR_ATTRIBUTION}; ${PUBLIC_AIS_ATTRIBUTION}` });
      if (!map.getLayer(PELYR_LAYER_POINT)) {
        const s = styleRef.current;
        map.addLayer({ id: PELYR_LAYER_POINT, type: "circle", source: SRC, paint: paint(s.isDark, s.scale, s.opacity) } as CircleLayer);
      }
      map.setLayoutProperty(PELYR_LAYER_POINT, "visibility", "visible");
    };
    apply();
    if (mode === "points") {
      setPelyrSnapshot({ mode, date: null, total: shown.fc.features.length, truncated: shown.truncated, latestObservedAt: shown.latestObservedAt, availableDates: [] });
      keepLoadingUntilMapIdle(map, "pelyr:render", "日本周邊即時船舶 渲染中", SRC);
    }
    const onStyleLoad = () => { setTimeout(apply, 0); };
    map.on("style.load", onStyleLoad);
    return () => { map.off("style.load", onStyleLoad); };
  }, [mapRef, mapTick, visible, shown, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !map.getLayer(PELYR_LAYER_POINT)) return;
    for (const [k, v] of Object.entries(paint(isDark, scale, opacity))) map.setPaintProperty(PELYR_LAYER_POINT, k as never, v as never);
  }, [mapRef, mapTick, visible, shown, opacity, scale, isDark]);
}
