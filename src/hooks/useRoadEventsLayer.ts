import { useEffect, useRef, useCallback } from "react";
import type {
  Map as MapboxMap,
  FillLayer,
  LineLayer,
  CircleLayer,
  FilterSpecification,
  ExpressionSpecification,
} from "mapbox-gl";
import {
  fetchRoadEventsDay,
  roadEventsDisplayKey,
  roadEventsToGeoJSON,
  EVENT_TYPE_COLORS,
  type RoadEvent,
} from "../data/roadEventsLoader";
import { timeStore } from "../state/timeStore";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { useMapStyleTick } from "./useMapStyleTick";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { paramDefault } from "../data/layerParamsSpec";
import { hookCategoryFilter } from "../data/categoryFilters";
import { hookFillOpacity, hookFillPaint, hookLineLayout, hookLineOpacity, hookLinePaint } from "../map/lineFillSpec";

/**
 * TDX 即時路況事件 timeline 圖層
 *
 * - 一次載入一整天的路況事件（含 GeoJSON 幾何）
 * - 依 currentTime 過濾出當前 active（start_ts <= now < end_ts）
 * - 顏色依 event_type（事故/施工/壅塞/活動/災害）
 * - 混合幾何：fill（面） + line（線） + circle（點）
 * - 按日切換 + LRU 快取 7 天
 */

const SOURCE_ID = "road-events";
const LAYER_FILL  = "roadEvents-fill";
const LAYER_LINE  = "roadEvents-line";
const LAYER_POINT = "roadEvents-point";
/** 進行中事故的脈動光圈（不可點選；gisClickRegistry 不登記） */
const LAYER_PULSE = "roadEvents-pulse";
const ALL_LAYERS = [LAYER_FILL, LAYER_LINE, LAYER_PULSE, LAYER_POINT];

const PULSE_CYCLE_MS = 2000;
/** 公開層事故光圈刻意比即時光暈上限（LIVE_DECORATION_CAP 0.35／×2／blur 0.6）更醒目（站主驗收 2026-11-17） */
const PULSE_PEAK_OPACITY = 0.65;
const PULSE_MAX_RADIUS_FACTOR = 3;
const PULSE_BLUR = 0.25;
/** 已排除事故（灰）的點不透明度係數 */
const CLEARED_OPACITY = 0.5;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 點的 circle-opacity：已排除事故（acc_state 2）較淡 */
function pointOpacity(o: number): ExpressionSpecification {
  return ["case", ["==", ["get", "acc_state"], 2], CLEARED_OPACITY * o, 0.9 * o] as unknown as ExpressionSpecification;
}

const CACHE_MAX = 7;

interface CachedDay {
  data: RoadEvent[];
  accessedAt: number;
}

const activeSetKey = roadEventsDisplayKey;

const OPACITY_DEFAULT = Number(paramDefault("roadEvents", "reOpacity"));

/** V-4 類別篩選（event_type）：併進三個子圖層的 filter；全選＝不加 */
function roadEventsFilters(catMask?: number) {
  const cat = hookCategoryFilter("roadEvents", catMask === undefined ? undefined : { roadEventsCatMask: catMask });
  // show＝進行中，或事故剛排除 30 分內（灰點）
  const active = (["==", ["get", "show"], 1] as unknown[]);
  const base = cat ? ["all", active, cat] : active;
  return {
    fill: ["all", base, ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false]] as unknown as FilterSpecification,
    line: ["all", base, ["match", ["geometry-type"], ["LineString", "MultiLineString", "Polygon", "MultiPolygon"], true, false]] as unknown as FilterSpecification,
    point: ["all", base, ["==", ["geometry-type"], "Point"]] as unknown as FilterSpecification,
    pulse: ["all", base, ["==", ["get", "pulse"], 1], ["==", ["geometry-type"], "Point"]] as unknown as FilterSpecification,
  };
}

function buildLayers(map: MapboxMap, isDark: boolean, catMask?: number): boolean {
  if (!map.getSource(SOURCE_ID)) return false;

  const filters = roadEventsFilters(catMask);

  if (!map.getLayer(LAYER_FILL)) {
    map.addLayer({
      id: LAYER_FILL,
      type: "fill",
      source: SOURCE_ID,
      filter: filters.fill,
      paint: hookFillPaint("roadEvents", LAYER_FILL, {
        "fill-color": ["get", "color"] as unknown as ExpressionSpecification,
        "fill-opacity": 0.22,
      }, { "fill-color": ["get", "color"] as unknown as ExpressionSpecification, "fill-opacity": 0.22 }),
    } as FillLayer);
  }

  if (!map.getLayer(LAYER_LINE)) {
    map.addLayer({
      id: LAYER_LINE,
      type: "line",
      source: SOURCE_ID,
      filter: filters.line,
      layout: hookLineLayout("roadEvents", LAYER_LINE),
      paint: hookLinePaint("roadEvents", LAYER_LINE, {
        "line-color": ["get", "color"] as unknown as ExpressionSpecification,
        "line-width": 2,
        "line-opacity": 0.9,
      }, { "line-color": ["get", "color"] as unknown as ExpressionSpecification, "line-width": 2, "line-opacity": 0.9 }),
    } as LineLayer);
  }

  if (!map.getLayer(LAYER_PULSE)) {
    map.addLayer({
      id: LAYER_PULSE,
      type: "circle",
      source: SOURCE_ID,
      filter: filters.pulse,
      paint: {
        "circle-radius": pointRadius("M"),
        "circle-color": "transparent",
        "circle-stroke-color": EVENT_TYPE_COLORS[3],
        "circle-stroke-width": 2,
        "circle-stroke-opacity": PULSE_PEAK_OPACITY,
        "circle-blur": PULSE_BLUR,
      },
    } as CircleLayer);
  }

  if (!map.getLayer(LAYER_POINT)) {
    map.addLayer({
      id: LAYER_POINT,
      type: "circle",
      source: SOURCE_ID,
      filter: filters.point,
      paint: {
        "circle-radius": [
          "case",
          // severity 1-3 freeway events 較大
          [">=", ["get", "severity"], 1], pointRadius("M"),
          // event_city 預告較小
          ["==", ["get", "source"], "event_city"], pointRadius("M") * 5 / 7,
          pointRadius("M") * 6 / 7,
        ] as unknown as ExpressionSpecification,
        "circle-color": ["get", "color"] as unknown as ExpressionSpecification,
        ...pointStrokePaint(isDark),
        "circle-opacity": pointOpacity(1),
      },
    } as CircleLayer);
  }

  return true;
}

export function useRoadEventsLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opacity: number = 1,
  isDark: boolean = true,
  catMask?: number,
) {
  /** map 就緒與換底圖通知（見 useMapStyleTick） */
  const mapTick = useMapStyleTick(mapRef, visible);

  const cacheRef = useRef<Map<string, CachedDay>>(new Map());
  const activeDayRef = useRef<RoadEvent[] | null>(null);
  const activeDateRef = useRef<string>("");
  const layersReadyRef = useRef(false);
  // 主題走 ref：ensureLayers 保持穩定，切主題不會重建 timeStore 訂閱（paint 由 opacity effect 更新）
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const catMaskRef = useRef(catMask);
  catMaskRef.current = catMask;
  const catAppliedRef = useRef(false);
  const fetchingRef = useRef<string>("");
  const lastActiveSetRef = useRef<string>("");
  /** 目前 source 裡有沒有脈動事故（脈動動畫沒事故時不跑 setPaintProperty） */
  const hasPulseRef = useRef(false);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const writeCache = useCallback((dateStr: string, data: RoadEvent[]) => {
    const cache = cacheRef.current;
    cache.set(dateStr, { data, accessedAt: Date.now() });
    if (cache.size > CACHE_MAX) {
      let oldestKey = "";
      let oldestTime = Infinity;
      for (const [k, v] of cache) {
        if (v.accessedAt < oldestTime) {
          oldestTime = v.accessedAt;
          oldestKey = k;
        }
      }
      if (oldestKey) cache.delete(oldestKey);
    }
  }, []);

  const ensureLayers = useCallback((map: MapboxMap) => {
    if (!map.getSource(SOURCE_ID)) {
      map.addSource(SOURCE_ID, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      lastActiveSetRef.current = ""; // 新建的 source 是空的（首次或換底圖後）→ 下一個 tick 一定要重畫
    }
    if (!layersReadyRef.current || !map.getLayer(LAYER_FILL)) {
      layersReadyRef.current = buildLayers(map, isDarkRef.current, catMaskRef.current);
    }
    return layersReadyRef.current;
  }, []);

  const refreshSource = useCallback((map: MapboxMap, t: number) => {
    const src = map.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
    if (!src) return;
    const day = activeDayRef.current ?? [];
    const fc = roadEventsToGeoJSON(day, t);
    hasPulseRef.current = fc.features.some((f) => f.properties?.pulse === 1);
    src.setData(fc);
  }, []);

  const loadDay = useCallback(
    (dateStr: string) => {
      if (dateStr === activeDateRef.current) return;
      if (dateStr === fetchingRef.current) return;

      const cached = cacheRef.current.get(dateStr);
      if (cached) {
        cached.accessedAt = Date.now();
        activeDayRef.current = cached.data;
        activeDateRef.current = dateStr;
        const map = mapRef.current;
        const currentTime = timeStore.getTime();
        // 只有真的寫進 source 才記下 key；地圖未就緒／隱藏時留給之後的 tick 重畫，否則同 key 永遠不刷新
        if (map && visibleRef.current && ensureLayers(map)) {
          lastActiveSetRef.current = activeSetKey(cached.data, currentTime);
          refreshSource(map, currentTime);
        }
        return;
      }

      fetchingRef.current = dateStr;
      fetchRoadEventsDay(dateStr)
        .then((events) => {
          writeCache(dateStr, events);
          if (fetchingRef.current !== dateStr) return;
          activeDayRef.current = events;
          activeDateRef.current = dateStr;
          const map = mapRef.current;
          const currentTime = timeStore.getTime();
          if (map && visibleRef.current && ensureLayers(map)) {
            lastActiveSetRef.current = activeSetKey(events, currentTime);
            refreshSource(map, currentTime);
            keepLoadingUntilMapIdle(map, `road-events-render:${dateStr}`, "即時路況 渲染中", SOURCE_ID);
          }
        })
        .catch((err) => {
          console.warn(`[RoadEvents] load ${dateStr} failed:`, err);
        })
        .finally(() => {
          if (fetchingRef.current === dateStr) fetchingRef.current = "";
        });
    },
    [ensureLayers, refreshSource, writeCache, mapRef],
  );

  // ── 訂閱 timeStore 日期變化載入當日資料 ──
  useEffect(() => {
    if (!visible) return;
    const handler = (dateStr: string) => {
      if (dateStr) loadDay(dateStr);
    };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [visible, loadDay]);

  // ── 訂閱 timeStore 節流更新 active filter ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!visible) {
      for (const id of ALL_LAYERS) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      }
      return;
    }
    if (!ensureLayers(map)) return;
    for (const id of ALL_LAYERS) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
    }

    const tick = (currentTime: number) => {
      const m = mapRef.current;
      if (!m) return;
      const day = activeDayRef.current;
      if (!day) return;

      const key = activeSetKey(day, currentTime);
      if (key !== lastActiveSetRef.current) {
        // 尚未畫過＝請求先完成、地圖晚就緒的延後路徑：此刻才 setData，渲染期間也要登記 loading
        const firstRender = lastActiveSetRef.current === "";
        lastActiveSetRef.current = key;
        refreshSource(m, currentTime);
        if (firstRender) keepLoadingUntilMapIdle(m, `road-events-render:${activeDateRef.current}`, "即時路況 渲染中", SOURCE_ID);
      }
    };

    tick(timeStore.getTime());
    return timeStore.subscribeThrottled(500, tick);
  }, [visible, ensureLayers, refreshSource, mapRef, mapTick]);

  // ── 類別篩選（V-4）：mask 變動時重設三個子圖層的 filter ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layersReadyRef.current) return;
    // 建圖層時已帶入當下 mask；全選（undefined）且從未篩過就不必重送
    if (catMask === undefined && !catAppliedRef.current) return;
    catAppliedRef.current = catMask !== undefined;
    const f = roadEventsFilters(catMask);
    if (map.getLayer(LAYER_FILL)) map.setFilter(LAYER_FILL, f.fill);
    if (map.getLayer(LAYER_LINE)) map.setFilter(LAYER_LINE, f.line);
    if (map.getLayer(LAYER_POINT)) map.setFilter(LAYER_POINT, f.point);
    if (map.getLayer(LAYER_PULSE)) map.setFilter(LAYER_PULSE, f.pulse);
  }, [catMask, visible, mapRef, mapTick]);

  // ── 事故脈動：rAF 只動 paint（半徑 ×1→×3、不透明度 ≤0.65 遞減），不碰 timeStore／deps 無 currentTime。
  //    脈動對象（最新 20 個進行中事故）由上面的 timeStore 訂閱寫進 source 的 pulse 屬性，filter 自動篩出。
  //    prefers-reduced-motion 時只畫靜態外環。 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !layersReadyRef.current || !map.getLayer(LAYER_PULSE)) return;
    const o = Math.max(0, Math.min(1, opacity));
    if (prefersReducedMotion()) {
      map.setPaintProperty(LAYER_PULSE, "circle-stroke-opacity", PULSE_PEAK_OPACITY * o);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const m = mapRef.current;
      if (m && hasPulseRef.current && m.getLayer(LAYER_PULSE)) {
        const ph = ((now - t0) % PULSE_CYCLE_MS) / PULSE_CYCLE_MS;
        m.setPaintProperty(LAYER_PULSE, "circle-radius", pointRadius("M") * (1 + (PULSE_MAX_RADIUS_FACTOR - 1) * ph));
        m.setPaintProperty(LAYER_PULSE, "circle-stroke-opacity", PULSE_PEAK_OPACITY * (1 - ph) * o);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [visible, opacity, mapRef, mapTick]);

  // ── 套用 opacity ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!layersReadyRef.current) return;
    const o = Math.max(0, Math.min(1, opacity));
    if (map.getLayer(LAYER_FILL)) {
      map.setPaintProperty(LAYER_FILL, "fill-opacity", hookFillOpacity("roadEvents", LAYER_FILL, 0.22 * o, 0.22 * OPACITY_DEFAULT));
    }
    if (map.getLayer(LAYER_LINE)) {
      map.setPaintProperty(LAYER_LINE, "line-opacity", hookLineOpacity("roadEvents", LAYER_LINE, 0.9 * o, 0.9 * OPACITY_DEFAULT, isDark));
    }
    if (map.getLayer(LAYER_POINT)) {
      map.setPaintProperty(LAYER_POINT, "circle-opacity", pointOpacity(o));
      {
        const stroke = pointStrokePaint(isDark, o / OPACITY_DEFAULT);
        map.setPaintProperty(LAYER_POINT, "circle-stroke-color", stroke["circle-stroke-color"]);
        map.setPaintProperty(LAYER_POINT, "circle-stroke-width", stroke["circle-stroke-width"]);
        map.setPaintProperty(LAYER_POINT, "circle-stroke-opacity", stroke["circle-stroke-opacity"]);
      }
    }
  }, [opacity, isDark, visible, mapRef, mapTick]);
}
