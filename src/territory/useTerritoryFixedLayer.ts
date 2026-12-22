/**
 * 領土格「固定格子大小」：格子單位且選了固定大小時，不管縮放都畫那一級的全部格子。
 *   資料：欄位包（HTTP Range：檔頭 → ids → 目前上色的欄）；幾何：Worker 算一次、每級快取；
 *   畫法：territoryCellsCustomLayer；點格子：latLngToCell → 二分搜尋確認有這格 → PMTiles 原生縮放磚取全部屬性。
 * PMTiles 格子圖層由 useTerritoryGridLayer 藏起來（切回自動再恢復）。
 */
import { isPlacesCompare, useCompareSelector } from "../state/compareStore";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapboxMap, MapMouseEvent } from "mapbox-gl";
import { cellToBoundary, latLngToCell } from "h3-js";
import { createTerritoryCellsLayer, TERRITORY_CELLS_LAYER_ID, type TerritoryCellsCustomLayer } from "../map/territoryCellsCustomLayer";
import { MISSING_HATCH, mapSeamColor } from "../map/mapStyleScale";
import { SELECTION_RING } from "../styles/designTokens";
import { availableAtRes, buildColorScale, gridBase, type TerritoryAttribute, type TerritoryRes } from "./territoryAttributes";
import { loadColpackColumn, loadColpackHeader, loadColpackIds, colpackTimings, findCell, type ColpackHeader, type DecodedColumn } from "./territoryColpack";
import { cellColors, columnsFor } from "./territoryFixedPaint";
import { expandCellColors, TERRITORY_GEOM_REF, type CellGeometry, type GeomRequest, type GeomResult } from "./territoryGeom";
import { lookupCellProps } from "./territoryCellLookup";
import { withLoading } from "../lib/loadingRegistry";
import { territoryStore, useTerritory } from "./territoryStore";
import { useTerritoryText } from "./territoryText";

const SELECTED_SOURCE = "territory-h3-fixed-selected";
const SELECTED_LAYER = "territory-h3-fixed-selected";

/** 量測（回報用）：最近一次各段毫秒 */
export const fixedTimings: Record<string, number> = {};

// ── 幾何：每級算一次（Worker），模組層快取 ─────────────────────────
interface LevelGeom { geo: CellGeometry; apothem: number; ids: BigUint64Array; header: ColpackHeader }
const geomCache = new Map<TerritoryRes, Promise<LevelGeom>>();
let worker: Worker | null = null;
let workerToken = 0;
const pending = new Map<number, (r: GeomResult) => void>();

function computeGeometry(ids: BigUint64Array): Promise<GeomResult> {
  worker ??= (() => {
    const w = new Worker(new URL("./territoryGeomWorker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<GeomResult>) => { pending.get(e.data.token)?.(e.data); pending.delete(e.data.token); };
    return w;
  })();
  const token = ++workerToken;
  return new Promise((resolve, reject) => {
    pending.set(token, resolve);
    worker!.onerror = (err) => { pending.delete(token); reject(new Error(err.message)); };
    const req: GeomRequest = { token, ids: ids.slice(), ref: TERRITORY_GEOM_REF };
    worker!.postMessage(req, [req.ids.buffer]);
  });
}

/** 格心到第一條邊中點的距離（mercator 單位）：格縫寬度換算用 */
function apothemOf(geo: CellGeometry): number {
  const p = geo.pos;
  const cx = p[0]!, cy = p[1]!;
  const mx = (p[2]! + p[4]!) / 2, my = (p[3]! + p[5]!) / 2;
  return Math.hypot(mx - cx, my - cy);
}

function loadLevel(res: TerritoryRes, labels: { header: string; ids: string; geom: string }): Promise<LevelGeom> {
  const hit = geomCache.get(res);
  if (hit) return hit;
  const p = (async () => {
    const t0 = performance.now();
    const header = await loadColpackHeader(res, labels.header);
    fixedTimings.headerMs = performance.now() - t0;
    const ids = await loadColpackIds(res, header, labels.ids);
    fixedTimings.idsMs = colpackTimings.idsMs ?? 0;
    const t1 = performance.now();
    const result = await withLoading(`territory-fixed-geom-r${res}`, labels.geom, computeGeometry(ids));
    fixedTimings.geomWorkerMs = result.ms;
    fixedTimings.geomTotalMs = performance.now() - t1;
    return { geo: result, apothem: apothemOf(result), ids, header };
  })();
  geomCache.set(res, p);
  p.catch(() => geomCache.delete(res));
  return p;
}

/** 這一級欄位包有沒有這個屬性的全部上色欄（沒有＝該級不提供，整層灰、面板反灰） */
export function fixedProvides(attr: TerritoryAttribute | null, header: ColpackHeader | null, res: TerritoryRes): boolean {
  if (!attr || !header) return false;
  return availableAtRes(attr, res) && columnsFor(attr).every((k) => k in header.columns);
}

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

export function useTerritoryFixedLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  mapTick: number,
  styleId: string,
  isDark: boolean,
  activeAttr: TerritoryAttribute | null,
) {
  const { open, opacity, mode, gridSize, selected, profileCode } = useTerritory();
  const T = useTerritoryText();
  const places = useCompareSelector(isPlacesCompare);
  const fixedRes: TerritoryRes | null = open && !profileCode && !places && mode === "grid" && gridSize !== "auto" ? gridSize : null;
  const layerRef = useRef<TerritoryCellsCustomLayer | null>(null);
  const levelRef = useRef<LevelGeom | null>(null);
  const styleRef = useRef({ opacity, isDark });
  styleRef.current = { opacity, isDark };
  // 幾何到了要觸發上色
  const [paintTick, setPaintTick] = useState(0);

  // 掛層＋幾何：固定大小或底圖變更時
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fixedRes === null) return;
    let cancelled = false;
    const layer = createTerritoryCellsLayer(() => {
      const { opacity: op, isDark: dark } = styleRef.current;
      const b = gridBase(dark);
      const hatch = MISSING_HATCH.rgb[dark ? "dark" : "light"].map((v) => v / 255) as [number, number, number];
      return { opacity: op, baseOpacity: b.fillOpacity, seamColor: mapSeamColor(dark), seamOpacity: 0.55, lineColor: b.line, lineOpacity: b.lineOpacity, hatchRgb: hatch, hatchAlpha: MISSING_HATCH.alpha };
    });
    layerRef.current = layer;
    const add = () => {
      if (cancelled || map.getLayer(TERRITORY_CELLS_LAYER_ID)) return;
      try {
        map.addLayer(layer, firstSymbolLayerId(map));
        if (!map.getSource(SELECTED_SOURCE)) map.addSource(SELECTED_SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        if (!map.getLayer(SELECTED_LAYER)) {
          map.addLayer({ id: SELECTED_LAYER, type: "line", source: SELECTED_SOURCE, paint: { "line-color": styleRef.current.isDark ? SELECTION_RING.dark : SELECTION_RING.light, "line-width": 2.5, "line-opacity": 1 } }, firstSymbolLayerId(map));
        }
      } catch { /* style 換到一半：style.load 後再補 */ }
    };
    add();
    const onStyleLoad = () => setTimeout(add, 0);
    map.on("style.load", onStyleLoad);
    const t0 = performance.now();
    loadLevel(fixedRes, { header: T.fixedLoadingHeader, ids: T.fixedLoadingIds, geom: T.fixedLoadingGeom }).then((lv) => {
      if (cancelled) return;
      levelRef.current = lv;
      layer.setGeometry(lv.geo, TERRITORY_GEOM_REF, lv.apothem);
      fixedTimings.uploadGeomMs = layer.timings.uploadGeomMs ?? 0;
      fixedTimings.levelReadyMs = performance.now() - t0;
      territoryStore.setRes(fixedRes);
      setPaintTick((n) => n + 1);
    }).catch((err) => console.warn("[territory] 固定格子大小載入失敗：", err));
    return () => {
      cancelled = true;
      map.off("style.load", onStyleLoad);
      levelRef.current = null;
      layerRef.current = null;
      try {
        if (map.getLayer(TERRITORY_CELLS_LAYER_ID)) map.removeLayer(TERRITORY_CELLS_LAYER_ID);
        if (map.getLayer(SELECTED_LAYER)) map.removeLayer(SELECTED_LAYER);
        if (map.getSource(SELECTED_SOURCE)) map.removeSource(SELECTED_SOURCE);
      } catch { /* map 可能已銷毀 */ }
    };
    // T 只拿 loading 標籤：換語系不必重建
  }, [mapRef, fixedRes, styleId, mapTick]);

  // 上色：屬性、主題、幾何變更時只換顏色 buffer
  useEffect(() => {
    const layer = layerRef.current, lv = levelRef.current;
    if (!layer || !lv || fixedRes === null) return;
    let cancelled = false;
    const attr = fixedProvides(activeAttr, lv.header, fixedRes) ? activeAttr : null;
    const n = lv.header.n;
    (async () => {
      const t0 = performance.now();
      const cols: Record<string, DecodedColumn> = {};
      if (attr) {
        const keys = columnsFor(attr);
        const loaded = await Promise.all(keys.map((k) => loadColpackColumn(fixedRes, lv.header, k, T.fixedLoadingColumn)));
        keys.forEach((k, i) => { cols[k] = loaded[i]!; });
      }
      if (cancelled) return;
      const t1 = performance.now();
      fixedTimings.columnsMs = t1 - t0;
      const scale = attr ? buildColorScale(attr, isDark, "grid") : null;
      const perCell = cellColors(attr && scale ? { attr, scale } : null, isDark, fixedRes, cols, n);
      const perVertex = expandCellColors(perCell, lv.geo.vertStart);
      const t2 = performance.now();
      fixedTimings.colorMs = t2 - t1;
      layer.setColors(perVertex);
      fixedTimings.uploadColorMs = layer.timings.uploadColorMs ?? 0;
      fixedTimings.paintTotalMs = performance.now() - t0;
    })().catch((err) => console.warn("[territory] 固定格子大小上色失敗：", err));
    return () => { cancelled = true; };
  }, [activeAttr, isDark, fixedRes, paintTick]);

  // 透明度：只重畫（uniform）
  useEffect(() => { mapRef.current?.triggerRepaint(); }, [mapRef, opacity]);

  // 點格子、游標（mapTick：地圖晚於固定大小就緒時要補綁，同上面的幾何 effect）
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fixedRes === null) return;
    let clickToken = 0;
    const hitIndex = (lng: number, lat: number) => {
      const lv = levelRef.current;
      if (!lv) return { h3: null as string | null, i: -1 };
      const h3 = latLngToCell(lat, lng, fixedRes);
      return { h3, i: findCell(lv.ids, h3) };
    };
    const onClick = (e: MapMouseEvent) => {
      const { lng, lat } = e.lngLat;
      const { h3, i } = hitIndex(lng, lat);
      const token = ++clickToken;
      if (!h3 || i < 0) { territoryStore.select(null); return; }
      lookupCellProps(fixedRes, lng, lat, h3, T.fixedLoadingCell).then((props) => {
        if (token !== clickToken) return;
        territoryStore.select(props, [lng, lat]);
      }).catch((err) => console.warn("[territory] 讀格子屬性失敗：", err));
    };
    const onMove = (e: MapMouseEvent) => {
      const { i } = hitIndex(e.lngLat.lng, e.lngLat.lat);
      map.getCanvas().style.cursor = i >= 0 ? "pointer" : "";
    };
    map.on("click", onClick);
    map.on("mousemove", onMove);
    return () => {
      ++clickToken;
      map.off("click", onClick);
      map.off("mousemove", onMove);
      try { map.getCanvas().style.cursor = ""; } catch { /* map 可能已銷毀 */ }
    };
  }, [mapRef, fixedRes, mapTick]);

  // 選取外框（同自動模式：2.5 px 選取色）
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fixedRes === null) return;
    const src = map.getSource(SELECTED_SOURCE) as GeoJSONSource | undefined;
    if (!src) return;
    const h3 = selected && typeof selected.h3 === "string" ? selected.h3 : null;
    const ring = h3 ? cellToBoundary(h3, true) : null;
    src.setData({ type: "FeatureCollection", features: ring ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ring } }] : [] });
    if (map.getLayer(SELECTED_LAYER)) map.setPaintProperty(SELECTED_LAYER, "line-color", isDark ? SELECTION_RING.dark : SELECTION_RING.light);
  }, [mapRef, fixedRes, selected, isDark, paintTick, mapTick]);
}
