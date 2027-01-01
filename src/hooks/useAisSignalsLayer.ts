import { useCallback, useEffect, useRef } from "react";
import type { CircleLayer, ExpressionSpecification, GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { useMapReadyTick } from "./useMapReadyTick";
import { reapplyOnStyleLoad } from "../lib/styleLoadReapply";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { todayTaiwan } from "../lib/supabase";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { timeStore } from "../state/timeStore";
import { fetchAisSignals } from "../data/aisSignalsLoader";
import { AIS_GEAR_COLOR, AIS_UNKNOWN_COLOR, AIS_HOLD_SEC, signalsAt, type AisSignal, type AisSignalKind } from "../data/aisSignals";

/**
 * 漁網標／身分未明訊號：Mapbox 圓點，跟時間軸走。
 * 不用 ShipScene：晚上同時約 1.5 萬個標，超過它 1.2 萬的上限，而且拖曳地圖每格都要重算；圓點圖層拖曳時不必重算。
 */
const LAYERS = {
  gear: { id: "ais-net-markers-circle", color: AIS_GEAR_COLOR, label: "漁網標 渲染中" },
  unknown: { id: "ais-unknown-signals-circle", color: AIS_UNKNOWN_COLOR, label: "身分未明訊號 渲染中" },
} as const;
export const AIS_SIGNAL_CLICK_LAYERS = [LAYERS.gear.id, LAYERS.unknown.id];

const THROTTLE_MS = 500;
/** 標大多慢慢漂（中位約 0.6 節），時間軸走不到 2 分鐘就不重算 */
const MIN_STEP_SEC = 120;
const REFRESH_MS = 10 * 60_000;

function paint(kind: keyof typeof LAYERS, isDark: boolean, opacity: number, scale: number) {
  const byInference = (o: number) => ["case", ["==", ["get", "inferred"], 1], o * 0.5, o] as unknown as ExpressionSpecification;
  return {
    "circle-radius": pointRadius("S", scale),
    "circle-color": isDark ? LAYERS[kind].color.dark : LAYERS[kind].color.light,
    "circle-opacity": byInference(opacity),
    // 全台視角同時上萬點：描邊會糊成一片，拉近才出現
    "circle-stroke-color": pointStrokePaint(isDark, opacity)["circle-stroke-color"],
    "circle-stroke-opacity": byInference(opacity),
    "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 10, 0, 12, 0.8] as unknown as ExpressionSpecification,
  };
}

export function useAisSignalsLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  kind: Exclude<AisSignalKind, "ship">,
  visible: boolean,
  opacity: number,
  scale: number,
  isDark: boolean,
) {
  const mapTick = useMapReadyTick(mapRef, visible);
  const { id, label } = LAYERS[kind];
  const signalsRef = useRef<AisSignal[]>([]);
  const drawnAtRef = useRef(Number.NaN);
  const styleRef = useRef({ isDark, opacity, scale });
  styleRef.current = { isDark, opacity, scale };

  const draw = useCallback((force: boolean) => {
    const map = mapRef.current;
    if (!map) return;
    const t = timeStore.getTime();
    if (!force && Math.abs(t - drawnAtRef.current) < MIN_STEP_SEC) return;
    drawnAtRef.current = t;
    const data = signalsAt(signalsRef.current, kind, t, timeStore.getDateKey() === todayTaiwan() ? AIS_HOLD_SEC : 0);
    const src = map.getSource(id) as GeoJSONSource | undefined;
    if (src) src.setData(data);
    else map.addSource(id, { type: "geojson", data });
    if (!map.getLayer(id)) {
      const s = styleRef.current;
      map.addLayer({ id, type: "circle", source: id, paint: paint(kind, s.isDark, s.opacity, s.scale) } as CircleLayer);
    }
    map.setLayoutProperty(id, "visibility", "visible");
  }, [mapRef, id, kind]);

  // 關閉時清掉資料，不留 1.5 萬個點在記憶體
  useEffect(() => {
    if (visible) return;
    const map = mapRef.current;
    signalsRef.current = [];
    if (!map?.getLayer(id)) return;
    map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
  }, [visible, mapRef, mapTick, id]);

  useEffect(() => {
    const map = mapRef.current;
    if (!visible || !map) return;
    let alive = true;
    let seq = 0; // 單調遞增請求序號：A→B→A 時舊的 A 不能蓋掉新的
    const load = (date: string) => {
      const mine = ++seq;
      const isToday = date === todayTaiwan();
      fetchAisSignals(date, kind, isToday)
        .then((signals) => {
          if (!alive || mine !== seq) return;
          signalsRef.current = signals;
          draw(true);
          keepLoadingUntilMapIdle(map, `ais:${kind}:render`, label, id);
        })
        .catch((err: unknown) => {
          if (!alive || mine !== seq) return;
          console.warn(`[AisSignals] ${kind} ${date} failed:`, err);
          signalsRef.current = []; // 不留前一天的點冒充這一天
          draw(true);
        });
    };
    load(timeStore.getDateKey());
    const unDate = timeStore.subscribeDate(load);
    const unTime = timeStore.subscribeThrottled(THROTTLE_MS, () => draw(false));
    const unStyle = reapplyOnStyleLoad(map, () => draw(true));
    const timer = window.setInterval(() => {
      if (timeStore.getDateKey() === todayTaiwan()) load(timeStore.getDateKey());
    }, REFRESH_MS);
    return () => { alive = false; unDate(); unTime(); unStyle(); window.clearInterval(timer); };
  }, [visible, kind, id, label, draw, mapRef, mapTick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!visible || !map?.getLayer(id)) return;
    for (const [k, v] of Object.entries(paint(kind, isDark, opacity, scale))) map.setPaintProperty(id, k as never, v as never);
  }, [visible, kind, id, isDark, opacity, scale, mapRef, mapTick]);
}
