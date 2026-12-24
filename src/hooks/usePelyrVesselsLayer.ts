import { useEffect, useRef, useState } from "react";
import type { CircleLayer, ExpressionSpecification, GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { useMapReadyTick } from "./useMapReadyTick";
import { isAccessDenied } from "../lib/layerGates";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { SHIP_TYPE_COLORS_DARK, SHIP_TYPE_COLORS_LIGHT } from "../data/shipTrails";
import { isMissingRpc } from "../data/liveIncidentsLoader";
import {
  PELYR_ATTRIBUTION,
  PELYR_POLL_MS,
  PUBLIC_AIS_ATTRIBUTION,
  fetchPelyrVessels,
  normalizePelyr,
  setPelyrSnapshot,
  type PelyrVessels,
} from "../data/pelyrVesselsLoader";

/** 日本周邊即時船舶（pelyrVessels，站主限定）：當下快照，不接時間軸；顏色依船種，色票與 ships 共用。 */

const SRC = "pelyr-vessels-live";
export const PELYR_LAYER_POINT = "pelyr-vessels-live-point";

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

  useEffect(() => registerOwnerGateReset(["pelyrVessels"], () => {
    generation += 1;
    cache = null;
    setRaw(null);
    setPelyrSnapshot(null);
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer(PELYR_LAYER_POINT)) map.removeLayer(PELYR_LAYER_POINT);
    if (map.getSource(SRC)) map.removeSource(SRC);
  }), [mapRef, mapTick]);

  useEffect(() => {
    if (!visible) return;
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
  }, [visible]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!visible) {
      if (map.getLayer(PELYR_LAYER_POINT)) map.setLayoutProperty(PELYR_LAYER_POINT, "visibility", "none");
      return;
    }
    if (!raw) return;
    const apply = () => {
      const src = map.getSource(SRC) as GeoJSONSource | undefined;
      if (src) src.setData(raw.fc);
      else map.addSource(SRC, { type: "geojson", data: raw.fc, attribution: `${PELYR_ATTRIBUTION}; ${PUBLIC_AIS_ATTRIBUTION}` });
      if (!map.getLayer(PELYR_LAYER_POINT)) {
        const s = styleRef.current;
        map.addLayer({ id: PELYR_LAYER_POINT, type: "circle", source: SRC, paint: paint(s.isDark, s.scale, s.opacity) } as CircleLayer);
      }
      map.setLayoutProperty(PELYR_LAYER_POINT, "visibility", "visible");
    };
    apply();
    setPelyrSnapshot({ total: raw.fc.features.length, truncated: raw.truncated, latestObservedAt: raw.latestObservedAt });
    keepLoadingUntilMapIdle(map, "pelyr:render", "日本周邊即時船舶 渲染中", SRC);
    const onStyleLoad = () => { setTimeout(apply, 0); };
    map.on("style.load", onStyleLoad);
    return () => { map.off("style.load", onStyleLoad); };
  }, [mapRef, mapTick, visible, raw]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !map.getLayer(PELYR_LAYER_POINT)) return;
    for (const [k, v] of Object.entries(paint(isDark, scale, opacity))) map.setPaintProperty(PELYR_LAYER_POINT, k as never, v as never);
  }, [mapRef, mapTick, visible, raw, opacity, scale, isDark]);
}
