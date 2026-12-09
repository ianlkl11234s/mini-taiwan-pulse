import { useEffect, useRef, useCallback } from "react";
import type {
  Map as MapboxMap,
  FillLayer,
  LineLayer,
  CircleLayer,
  FilterSpecification,
  ExpressionSpecification,
  GeoJSONSource,
} from "mapbox-gl";
import {
  bboxContains,
  fetchRoadExcavationDay,
  fetchRoadExcavationGeom,
  geomKey,
  setRoadExcavationMeta,
  type Bbox,
  type ExcavationDay,
  type ExcavationGeomEntry,
} from "../data/roadExcavationLoader";
import {
  NO_FILTER,
  activeSetKey,
  attributeFilterExpr,
  pipeGroupColorExpr,
  timeFilterExpr,
  type ExcavationFilterState,
} from "../data/roadExcavationTypes";
import { timeStore } from "../state/timeStore";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { useMapReadyTick } from "./useMapReadyTick";
import { FILL_OPACITY, pointStrokeColor } from "../map/mapStyleScale";

/**
 * 道路挖掘施工 timeline 圖層（許可型；與 roadEvents 的 TDX 通報型不同）
 *
 * - 兩段式載入：日資料（`p_with_geom:false`，全台代表點、properties 完整）跨日才打 RPC（LRU 7 天在 loader）；
 *   放大到面線縮放（≥ SWAP_FROM）才另以畫面 bbox 抓施工範圍面線（moveend debounce、涵蓋範圍內不重抓）
 * - 同一天內拖時間軸零查詢：依 t0／t1 用 Mapbox filter 過濾；timeStore.subscribeThrottled，
 *   可見集合簽章沒變就不重設 filter、source 不重建
 * - 全國視角（V-1）：日資料的代表點進「代表點 source」，z7 半徑約 2px → z12 約 5px，
 *   z13 起淡出、改畫面（fill＋outline）與線（來自 bbox 面線 source）
 * - 上色＝pipe_group（C-5 類別色盤＋中性灰）；施工狀態：working 實心＋白外框、permitted 實心較淡、upcoming 空心／虛線
 */

const SOURCE_ID = "road-excavation";
const REP_SOURCE_ID = "road-excavation-rep";
const LAYER_FILL = "road-excavation-fill";
const LAYER_CASING = "road-excavation-casing";
const LAYER_LINE = "road-excavation-line";
const LAYER_DASH = "road-excavation-dash";
const LAYER_REP = "road-excavation-rep";
const LAYER_POINT = "road-excavation-point";
const ALL_LAYERS = [LAYER_FILL, LAYER_CASING, LAYER_LINE, LAYER_DASH, LAYER_REP, LAYER_POINT];

/** z7（全國視角）→ z12 的點半徑 px（乘「點大小」滑桿） */
const RADIUS_Z7 = 2;
const RADIUS_Z12 = 5;
/** 面／線從 z12.5 開始淡入、z13.5 完整；代表點同區間淡出 */
const SWAP_FROM = 12.5;
const SWAP_TO = 13.5;
const FILL_BASE_OPACITY = FILL_OPACITY.coverage;
/** permitted（核准期間內）較淡的倍率 */
const PERMITTED_FACTOR = 0.6;
/** moveend 後多久才抓面線 */
const GEOM_DEBOUNCE_MS = 300;
const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

const POLYGON_TYPES = ["Polygon", "MultiPolygon"];
const LINE_TYPES = ["LineString", "MultiLineString"];
const POINT_TYPES = ["Point", "MultiPoint"];

const geomIs = (types: string[]) => ["match", ["geometry-type"], types, true, false];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export interface RoadExcavationLayerOptions {
  opacity: number;
  /** 點大小滑桿倍率 */
  scale: number;
  isDark: boolean;
  filter: ExcavationFilterState;
}

function filterSet(clauses: unknown[], time: unknown[], attr: unknown[] | null): FilterSpecification {
  return ["all", ...clauses, time, ...(attr ? [attr] : [])] as unknown as FilterSpecification;
}

function layerFilters(nowSec: number, filter: ExcavationFilterState) {
  const time = timeFilterExpr(nowSec);
  const attr = attributeFilterExpr(filter);
  const working = ["==", ["get", "status"], "working"];
  const upcoming = ["==", ["get", "status"], "upcoming"];
  return {
    fill: filterSet([geomIs(POLYGON_TYPES)], time, attr),
    casing: filterSet([geomIs([...POLYGON_TYPES, ...LINE_TYPES]), working], time, attr),
    line: filterSet([geomIs([...POLYGON_TYPES, ...LINE_TYPES]), ["!", upcoming]], time, attr),
    dash: filterSet([geomIs([...POLYGON_TYPES, ...LINE_TYPES]), upcoming], time, attr),
    // 代表點 source 只放非點幾何的代表點
    rep: filterSet([], time, attr),
    point: filterSet([geomIs(POINT_TYPES)], time, attr),
  };
}

// ── paint ─────────────────────────────────────────────────────────

const statusCase = (working: unknown, permitted: unknown, upcoming: unknown) =>
  ["match", ["get", "status"], "working", working, "upcoming", upcoming, permitted] as unknown as ExpressionSpecification;

const radiusExpr = (scale: number) =>
  ["interpolate", ["linear"], ["zoom"], 7, RADIUS_Z7 * scale, 12, RADIUS_Z12 * scale] as unknown as ExpressionSpecification;

function circlePaint(o: number, scale: number, isDark: boolean) {
  const color = pipeGroupColorExpr(isDark);
  return {
    "circle-radius": radiusExpr(scale),
    // upcoming 空心圈：填色透明、外框用類別色
    "circle-color": statusCase(color, color, "rgba(0,0,0,0)"),
    "circle-opacity": statusCase(0.95 * o, 0.95 * PERMITTED_FACTOR * o, 0),
    "circle-stroke-color": statusCase("#ffffff", pointStrokeColor(isDark), color),
    "circle-stroke-width": statusCase(1.5, 1, 1.5),
    "circle-stroke-opacity": statusCase(o, 0.9 * o, o),
  };
}

function repOpacity(o: number) {
  // 代表點（z7–z12）在 z12.5–z13.5 淡出，改由面／線承接。
  // Mapbox 規定 zoom 只能在最外層 interpolate／step 當輸入，所以「狀態 match」要放在各 stop 的輸出裡，不能包在 interpolate 外面
  const at = (k: number) => statusCase(0.95 * k * o, 0.95 * PERMITTED_FACTOR * k * o, 0);
  return {
    "circle-opacity": ["interpolate", ["linear"], ["zoom"], SWAP_FROM, at(1), SWAP_TO, at(0)] as unknown as ExpressionSpecification,
    "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], SWAP_FROM, o, SWAP_TO, 0] as unknown as ExpressionSpecification,
  };
}

const swapIn = (v: number) => ["interpolate", ["linear"], ["zoom"], SWAP_FROM, 0, SWAP_TO, v] as unknown as ExpressionSpecification;

/** zoom 在最外層才能用，所以面／線的狀態差異放進各 layer 的 filter／分層，不放進同一個 opacity 表達式 */
function applyPaint(map: MapboxMap, o: number, scale: number, isDark: boolean) {
  const color = pipeGroupColorExpr(isDark) as unknown as ExpressionSpecification;
  const set = (id: string, prop: string, value: unknown) => {
    if (map.getLayer(id)) map.setPaintProperty(id, prop as never, value as never);
  };
  const cp = circlePaint(o, scale, isDark);
  for (const [prop, v] of Object.entries(cp)) set(LAYER_POINT, prop, v);
  for (const [prop, v] of Object.entries({ ...cp, ...repOpacity(o) })) set(LAYER_REP, prop, v);
  set(LAYER_FILL, "fill-color", color);
  set(LAYER_FILL, "fill-opacity", swapIn(FILL_BASE_OPACITY * o));
  set(LAYER_CASING, "line-opacity", swapIn(0.9 * o));
  set(LAYER_LINE, "line-color", color);
  set(LAYER_LINE, "line-opacity", swapIn(0.95 * o));
  set(LAYER_DASH, "line-color", color);
  set(LAYER_DASH, "line-opacity", swapIn(0.95 * o));
}

function buildLayers(map: MapboxMap, nowSec: number, o: number, scale: number, isDark: boolean, filter: ExcavationFilterState) {
  const f = layerFilters(nowSec, filter);
  const color = pipeGroupColorExpr(isDark) as unknown as ExpressionSpecification;
  const cp = circlePaint(o, scale, isDark);

  if (!map.getLayer(LAYER_FILL)) {
    map.addLayer({
      id: LAYER_FILL, type: "fill", source: SOURCE_ID, minzoom: SWAP_FROM, filter: f.fill,
      paint: { "fill-color": color, "fill-opacity": swapIn(FILL_BASE_OPACITY * o) },
    } as FillLayer);
  }
  if (!map.getLayer(LAYER_CASING)) {
    map.addLayer({
      id: LAYER_CASING, type: "line", source: SOURCE_ID, minzoom: SWAP_FROM, filter: f.casing,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-width": 3.5, "line-opacity": swapIn(0.9 * o) },
    } as LineLayer);
  }
  if (!map.getLayer(LAYER_LINE)) {
    map.addLayer({
      id: LAYER_LINE, type: "line", source: SOURCE_ID, minzoom: SWAP_FROM, filter: f.line,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": color, "line-width": 1.5, "line-opacity": swapIn(0.95 * o) },
    } as LineLayer);
  }
  if (!map.getLayer(LAYER_DASH)) {
    map.addLayer({
      id: LAYER_DASH, type: "line", source: SOURCE_ID, minzoom: SWAP_FROM, filter: f.dash,
      layout: { "line-cap": "butt", "line-join": "round" },
      paint: { "line-color": color, "line-width": 1.5, "line-dasharray": [2, 2], "line-opacity": swapIn(0.95 * o) },
    } as LineLayer);
  }
  if (!map.getLayer(LAYER_REP)) {
    map.addLayer({
      id: LAYER_REP, type: "circle", source: REP_SOURCE_ID, maxzoom: SWAP_TO, filter: f.rep,
      paint: { ...cp, ...repOpacity(o) },
    } as CircleLayer);
  }
  if (!map.getLayer(LAYER_POINT)) {
    map.addLayer({
      id: LAYER_POINT, type: "circle", source: SOURCE_ID, minzoom: SWAP_FROM, filter: f.point,
      paint: cp,
    } as CircleLayer);
  }
  return true;
}

export function useRoadExcavationLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opts: RoadExcavationLayerOptions,
) {
  const mapTick = useMapReadyTick(mapRef, visible);

  // 外部可變輸入走 ref：ensureLayers／tick 保持穩定，參數變動不會重建 timeStore 訂閱
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const dayRef = useRef<ExcavationDay | null>(null);
  const activeDateRef = useRef("");
  const fetchingRef = useRef("");
  /** 目前寫進 source 的日期（換底圖 source 消失時歸零重寫） */
  const appliedDateRef = useRef("");
  const lastKeyRef = useRef("");
  /** 目前寫進 SOURCE_ID 的面線（null＝空） */
  const appliedGeomRef = useRef<{ date: string; key: string; bbox: Bbox } | null>(null);
  const geomSeqRef = useRef(0);
  const geomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const layersReadyRef = useRef(false);

  const ensureLayers = useCallback((map: MapboxMap) => {
    if (!map.getSource(SOURCE_ID)) {
      map.addSource(SOURCE_ID, { type: "geojson", data: EMPTY });
      appliedDateRef.current = "";
      appliedGeomRef.current = null;
    }
    if (!map.getSource(REP_SOURCE_ID)) {
      map.addSource(REP_SOURCE_ID, { type: "geojson", data: EMPTY });
      appliedDateRef.current = "";
    }
    if (!layersReadyRef.current || !map.getLayer(LAYER_POINT)) {
      const o = optsRef.current;
      layersReadyRef.current = buildLayers(map, timeStore.getTime(), clamp01(o.opacity), o.scale, o.isDark, o.filter);
      lastKeyRef.current = "";
    }
    return layersReadyRef.current;
  }, []);

  /** 把目前這一天寫進兩個 source；日期沒變就不動（同一天內拖時間軸零成本） */
  const pushData = useCallback((map: MapboxMap) => {
    const day = dayRef.current;
    if (!day || appliedDateRef.current === day.date) return;
    const src = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    const rep = map.getSource(REP_SOURCE_ID) as GeoJSONSource | undefined;
    if (!src || !rep) return;
    // 日資料只有代表點 → 進代表點 source；面線 source 換日清空，等 bbox 面線載入
    rep.setData({ type: "FeatureCollection", features: day.features });
    src.setData(EMPTY);
    appliedGeomRef.current = null;
    geomSeqRef.current++;
    appliedDateRef.current = day.date;
    lastKeyRef.current = "";
    keepLoadingUntilMapIdle(map, `road-excavation-render:${day.date}`, "道路挖掘施工 渲染中", SOURCE_ID);
  }, []);

  /** 畫面在面線縮放以上才抓面線；已套用的範圍涵蓋畫面就不動 */
  const syncGeom = useCallback((map: MapboxMap) => {
    const day = dayRef.current;
    if (!visibleRef.current || !day || appliedDateRef.current !== day.date || day.meta.out_of_range) return;
    if (map.getZoom() < SWAP_FROM) return;
    const b = map.getBounds();
    if (!b) return;
    const view: Bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
    const applied = appliedGeomRef.current;
    if (applied && applied.date === day.date && bboxContains(applied.bbox, view)) {
      // 回到已套用的範圍：把還在飛的別處請求作廢，免得它回來把這裡的面線換成畫面外的
      geomSeqRef.current++;
      return;
    }
    const date = day.date;
    const seq = ++geomSeqRef.current;
    fetchRoadExcavationGeom(date, view)
      .then((entry: ExcavationGeomEntry) => {
        // 日期已切換／又發了新請求／圖層已關：丟棄過期回應
        if (seq !== geomSeqRef.current || activeDateRef.current !== date || entry.date !== date) return;
        const m = mapRef.current;
        const src = m?.getSource(SOURCE_ID) as GeoJSONSource | undefined;
        if (!m || !src || !visibleRef.current) return;
        const key = geomKey(entry.date, entry.bbox);
        if (appliedGeomRef.current?.key !== key) {
          src.setData({ type: "FeatureCollection", features: entry.day.features });
          appliedGeomRef.current = { date, key, bbox: entry.bbox };
          lastKeyRef.current = "";
          keepLoadingUntilMapIdle(m, `road-excavation-geom-render:${key}`, "道路挖掘施工 渲染中", SOURCE_ID);
        }
      })
      .catch((err) => {
        if (seq !== geomSeqRef.current) return;
        console.warn(`[RoadExcavation] geom ${date} failed:`, err);
      });
  }, [mapRef]);

  const applyFilters = useCallback((map: MapboxMap, nowSec: number) => {
    const f = layerFilters(nowSec, optsRef.current.filter);
    if (map.getLayer(LAYER_FILL)) map.setFilter(LAYER_FILL, f.fill);
    if (map.getLayer(LAYER_CASING)) map.setFilter(LAYER_CASING, f.casing);
    if (map.getLayer(LAYER_LINE)) map.setFilter(LAYER_LINE, f.line);
    if (map.getLayer(LAYER_DASH)) map.setFilter(LAYER_DASH, f.dash);
    if (map.getLayer(LAYER_REP)) map.setFilter(LAYER_REP, f.rep);
    if (map.getLayer(LAYER_POINT)) map.setFilter(LAYER_POINT, f.point);
  }, []);

  const loadDay = useCallback((dateStr: string) => {
    if (dateStr === activeDateRef.current) {
      // 回到已顯示的日期：把還在飛的別天請求作廢，免得它回來蓋掉目前這天
      fetchingRef.current = "";
      return;
    }
    if (dateStr === fetchingRef.current) return;
    fetchingRef.current = dateStr;
    fetchRoadExcavationDay(dateStr)
      .then((day) => {
        if (fetchingRef.current !== dateStr) return;
        dayRef.current = day;
        activeDateRef.current = dateStr;
        setRoadExcavationMeta({ date: dateStr, outOfRange: day.meta.out_of_range, error: false, meta: day.meta });
        const map = mapRef.current;
        if (map && visibleRef.current && ensureLayers(map)) {
          pushData(map);
          // 暫停回放時沒有後續 tick：資料到了就依「現在」的時間套 filter（圖層可能是更早的時間建的）
          const now = timeStore.getTime();
          lastKeyRef.current = `${day.date}|${activeSetKey(day.breakpoints, now)}`;
          applyFilters(map, now);
          syncGeom(map);
        }
      })
      .catch((err) => {
        if (fetchingRef.current !== dateStr) return;
        console.warn(`[RoadExcavation] load ${dateStr} failed:`, err);
        // 失敗不畫舊日期的資料（避免把別天的施工當成這天）
        dayRef.current = null;
        activeDateRef.current = "";
        appliedDateRef.current = "";
        appliedGeomRef.current = null;
        geomSeqRef.current++;
        setRoadExcavationMeta({ date: dateStr, outOfRange: false, error: true, meta: null });
        const map = mapRef.current;
        if (map) {
          (map.getSource(SOURCE_ID) as GeoJSONSource | undefined)?.setData(EMPTY);
          (map.getSource(REP_SOURCE_ID) as GeoJSONSource | undefined)?.setData(EMPTY);
        }
      })
      .finally(() => {
        if (fetchingRef.current === dateStr) fetchingRef.current = "";
      });
  }, [ensureLayers, pushData, syncGeom, applyFilters, mapRef]);

  // ── 訂閱 timeStore 日期變化：跨日才載入 ──
  useEffect(() => {
    if (!visible) return;
    const handler = (dateStr: string) => { if (dateStr) loadDay(dateStr); };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [visible, loadDay]);

  // ── 訂閱 timeStore 節流更新時間 filter：可見集合簽章沒變就不動 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!visible) {
      for (const id of ALL_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      return;
    }
    if (!ensureLayers(map)) return;
    for (const id of ALL_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
    pushData(map);
    syncGeom(map);

    const tick = (nowSec: number) => {
      const m = mapRef.current;
      const day = dayRef.current;
      if (!m || !day || appliedDateRef.current !== day.date) return;
      const key = `${day.date}|${activeSetKey(day.breakpoints, nowSec)}`;
      if (key === lastKeyRef.current) return;
      lastKeyRef.current = key;
      applyFilters(m, nowSec);
    };
    tick(timeStore.getTime());
    return timeStore.subscribeThrottled(500, tick);
  }, [visible, ensureLayers, pushData, syncGeom, applyFilters, mapRef, mapTick]);

  // ── 換底圖（map.setStyle）會清掉自建 source／layer：style.load 後重建，並重寫當天資料、filter、可見性 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible) return;
    const rebuild = () => {
      if (!visibleRef.current || !ensureLayers(map)) return;
      for (const id of ALL_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
      pushData(map);
      const day = dayRef.current;
      if (day && appliedDateRef.current === day.date) {
        const now = timeStore.getTime();
        lastKeyRef.current = `${day.date}|${activeSetKey(day.breakpoints, now)}`;
        applyFilters(map, now);
      }
      syncGeom(map);
    };
    map.on("style.load", rebuild);
    return () => { map.off("style.load", rebuild); };
  }, [visible, ensureLayers, pushData, syncGeom, applyFilters, mapRef, mapTick]);

  // ── 地圖停止移動後（debounce）依畫面 bbox 抓面線；z<面線縮放不抓、已涵蓋不重抓 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible) return;
    const onMoveEnd = () => {
      if (geomTimerRef.current) clearTimeout(geomTimerRef.current);
      geomTimerRef.current = setTimeout(() => {
        geomTimerRef.current = null;
        const m = mapRef.current;
        if (m) syncGeom(m);
      }, GEOM_DEBOUNCE_MS);
    };
    map.on("moveend", onMoveEnd);
    return () => {
      map.off("moveend", onMoveEnd);
      if (geomTimerRef.current) { clearTimeout(geomTimerRef.current); geomTimerRef.current = null; }
    };
  }, [visible, syncGeom, mapRef, mapTick]);

  // ── 狀態／管線／縣市篩選：變動時重設 filter ──
  const filterKey = JSON.stringify(opts.filter ?? NO_FILTER);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layersReadyRef.current) return;
    applyFilters(map, timeStore.getTime());
  }, [filterKey, visible, applyFilters, mapRef, mapTick]);

  // ── 透明度／點大小／主題 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layersReadyRef.current) return;
    applyPaint(map, clamp01(opts.opacity), opts.scale, opts.isDark);
  }, [opts.opacity, opts.scale, opts.isDark, visible, mapRef, mapTick]);

  // ── 關閉圖層：清掉 meta 提示；重新打開時還原（日期沒變不會重抓） ──
  useEffect(() => {
    if (!visible) { setRoadExcavationMeta(null); return; }
    const day = dayRef.current;
    if (day) setRoadExcavationMeta({ date: day.date, outOfRange: day.meta.out_of_range, error: false, meta: day.meta });
  }, [visible]);
}
