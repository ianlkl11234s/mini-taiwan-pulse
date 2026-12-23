/**
 * 鄉鎮檔案開著時的地圖：只顯示（並突出）該鄉鎮的六角格，依地方特色或明細切換逐格主題，鏡頭帶到鄉鎮全境。
 *
 * 格子資料：townProfileCells.ts 只取該鄉鎮 bbox 內的 PMTiles 磚（res8＝z11 的 500 m 格；災害綜合圖用 res9＝z12 的 200 m 格），
 * 解碼成小 GeoJSON。原本想直接用 PMTiles 來源，但磚解析度跟地圖縮放走，大鄉鎮縮小看全境只拿到 1.2 km 以上的粗格（班次等級更是沒有）；
 * 欄位包要整級 ids＋幾何，另下載整包 res9（163 MB）不可。所以：不論縮放，一律畫 500 m 或 200 m 的真格。
 * 鄉鎮界線與遮罩仍用 admin PMTiles。關閉（元件卸載）即移除全部圖層與 source，地方輪廓原本的上色與選取不受影響。
 */
import { useEffect, useRef, useState } from "react";
import type { ExpressionSpecification, Map as MapboxMap } from "mapbox-gl";
import { loadTownCells, EMPTY_CELLS, type TownCells } from "./townProfileCells";
import { registerPmtilesSourceTypeOnce } from "../map/pmtilesSourceType";
import { PMTILES_SOURCE_TYPE } from "../map/pmtilesConstants";
import { STATISTICS_SEQUENTIAL_SCHEMES } from "../data/statisticsVisuals";
import { hatchImageData, hatchImageId, mapSeamColor } from "../map/mapStyleScale";
import { useMapReadyTick } from "../hooks/useMapReadyTick";
import {
  TERRITORY_ADMIN_PMTILES_URL, TRANSIT_LEVEL_KEY, buildColorScale, fillColorExpr, fillOpacityExpr, gridBase, rampFor,
  uncoveredFilter, type TerritoryAttribute,
} from "./territoryAttributes";
import type { ProfileLayer } from "./territoryStore";
import { SELECTION_RING } from "../styles/designTokens";

const SRC_H3 = "townprofile-h3";
const SRC_ADMIN = "townprofile-admin";
const L_MASK = "townprofile-mask";
const L_FILL = "townprofile-fill";
const L_HATCH = "townprofile-hatch";
const L_LINE = "townprofile-line";
const L_OUTLINE = "townprofile-outline";
const ALL_LAYERS = [L_OUTLINE, L_LINE, L_HATCH, L_FILL, L_MASK];

/** 每格人數（2020 推估）的分界：<1 不畫，其餘 5 階 */
export const POP_BREAKS = [1, 100, 500, 2000, 5000] as const;
/** 災害潛勢：範圍占格子比例 ≥5% 才著色 */
export const HAZARD_MIN_RATIO = 0.05;
/** 格線：縮小時淡出，200 m 格才不會糊成一片 */
const LINE_OPACITY: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 9, 0.1, 12, 0.35];

/** 鏡頭縮放的絕對範圍：下限夠放下全台最大的鄉鎮（測試鎖住），上限避免小離島放到看不出位置 */
export const ZOOM_MIN = 7;
export const ZOOM_MAX = 14.5;
export const MAPBAR_TOP = 66;
/** 桌機頂部切換列（單行按鈕＋橫排圖例）的高度，鏡頭上緣留白要算進去，鄉鎮北側才不會被遮 */
export const MAPBAR_H = 92;

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/** 純函式：讓 bbox 完整落在「扣掉各側留白」的可視區內所需的縮放（512 px 磚的世界尺度）；留 6% 邊 */
export function fitZoom(bbox: [number, number, number, number], vw: number, vh: number, pad: CameraPadding): number {
  const w = Math.max(80, vw - pad.left - pad.right);
  const h = Math.max(80, vh - pad.top - pad.bottom);
  const dx = Math.max(1e-6, (bbox[2] - bbox[0]) / 360);
  const dy = Math.max(1e-6, (mercY(bbox[3]) - mercY(bbox[1])) / (2 * Math.PI));
  return Math.min(Math.log2(w / 512 / dx), Math.log2(h / 512 / dy)) - 0.09;
}
export const cameraZoom = (zf: number): number => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zf));

/** 取哪一級的磚（純函式，與縮放無關）：災害一律 200 m（z12，5% 門檻在 500 m 會把小範圍崩塌平均掉）；人口與班次 500 m（z11）。磚數由 tilesCovering 把關 */
export function tileZoomFor(layer: ProfileLayer): 11 | 12 {
  return layer === "hazard" ? 12 : 11;
}
/** 這個看法的格邊長（公尺，圖例用） */
export const cellMetersOf = (layer: ProfileLayer): number => (tileZoomFor(layer) === 12 ? 200 : 500);

const townFilter = (code: string): ExpressionSpecification => ["==", ["to-string", ["get", "town_code"]], code];
const num = (k: string): ExpressionSpecification => ["to-number", ["get", k], 0];

/** 災害潛勢兩類的條件（土石流或歷史崩塌優先於淹水）：回傳 Mapbox 表達式 */
export const slideExpr = (): ExpressionSpecification => ["any", [">=", num("debris_flow_ratio"), HAZARD_MIN_RATIO], [">=", num("landslide_hist_ratio"), HAZARD_MIN_RATIO]];
export const floodExpr = (): ExpressionSpecification => [">=", num("flood650_ratio"), HAZARD_MIN_RATIO];

/** 圖例與地圖共用的顏色（全部來自統計色系與類別色，不新增色票） */
export function hexColors(isDark: boolean, paintAttr: TerritoryAttribute) {
  const pop = [...rampFor({ key: "ghsl_pop_2020", label: "pop", tag: "人口", group: "交通", kind: "count" }, isDark)];
  const sch = STATISTICS_SEQUENTIAL_SCHEMES;
  return { pop, slide: sch.security.accent as string, flood: sch.transport.accent as string, scale: buildColorScale(paintAttr, isDark, "grid") };
}

/** 班次等級屬性（沒有從 attributes.json 取到時用最小定義，上色只看 key） */
export const fallbackTransitAttr = (): TerritoryAttribute => ({ key: TRANSIT_LEVEL_KEY, label: "transit_level", tag: "交通", group: "交通", kind: "category", levels: ["9", "8"] });

interface PaintArgs { layer: ProfileLayer; isDark: boolean; paintAttr: TerritoryAttribute; outline?: string }

function applyPaint(map: MapboxMap, code: string, { layer, isDark, paintAttr, outline }: PaintArgs) {
  if (!map.getLayer(L_FILL)) return;
  const base = gridBase(isDark);
  const colors = hexColors(isDark, paintAttr);
  const T = townFilter(code);
  let color: unknown = base.fill;
  let opacity: unknown = 0;
  let hatch: unknown = ["==", ["get", "town_code"], "__none__"];
  if (layer === "pop") {
    // step：<1 人的格子不畫（沒有人住或沒有資料）；1 起 5 階（1–9、10–99、100–499、500–1499、1500+）
    const ramp = colors.pop;
    const e: unknown[] = ["step", num("ghsl_pop_2020"), ramp[0]];
    for (let i = 1; i < POP_BREAKS.length; i++) e.push(POP_BREAKS[i], ramp[i]);
    color = e;
    opacity = ["case", ["all", ["has", "ghsl_pop_2020"], [">=", num("ghsl_pop_2020"), POP_BREAKS[0]]], 0.85, 0];
  } else if (layer !== "hazard") {
    const scale = colors.scale;
    color = fillColorExpr(paintAttr, scale, isDark, "grid");
    opacity = fillOpacityExpr(paintAttr, 0.85, isDark);
    hatch = ["all", T, uncoveredFilter(paintAttr)];
  } else {
    color = ["case", slideExpr(), colors.slide, floodExpr(), colors.flood, base.fill];
    opacity = ["case", ["any", slideExpr(), floodExpr()], 0.85, 0];
  }
  map.setPaintProperty(L_FILL, "fill-color", color as ExpressionSpecification);
  map.setPaintProperty(L_FILL, "fill-opacity", opacity as ExpressionSpecification);
  map.setFilter(L_FILL, T);
  map.setFilter(L_LINE, T);
  map.setFilter(L_HATCH, hatch as ExpressionSpecification);
  map.setLayoutProperty(L_HATCH, "visibility", layer !== "pop" && layer !== "hazard" ? "visible" : "none");
  map.setPaintProperty(L_LINE, "line-color", base.line);
  map.setPaintProperty(L_LINE, "line-opacity", LINE_OPACITY);
  map.setPaintProperty(L_MASK, "fill-color", mapSeamColor(isDark));
  map.setPaintProperty(L_OUTLINE, "line-color", outline ?? (isDark ? SELECTION_RING.dark : SELECTION_RING.light));
  map.setFilter(L_MASK, ["!=", ["to-string", ["get", "code"]], code]);
  map.setFilter(L_OUTLINE, ["==", ["to-string", ["get", "code"]], code]);
}

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((l) => l.type === "symbol")?.id; } catch { return undefined; }
}

function removeAll(map: MapboxMap) {
  try {
    for (const id of ALL_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const s of [SRC_H3, SRC_ADMIN]) if (map.getSource(s)) map.removeSource(s);
  } catch { /* map 可能已銷毀 */ }
}

/** 鏡頭兩側讓出的寬度（左：地方輪廓面板，右：鄉鎮檔案）；手機改讓下方底部面板 */
export interface CameraPadding { top: number; bottom: number; left: number; right: number }

/** 把鏡頭帶到鄉鎮 bbox（fitZoom 以正北、正俯視算，所以同時把 bearing／pitch 歸零，否則旋轉或傾斜後縮放不吻合）：縮放＝讓全境落在扣掉面板與切換列的可視區內（純函式 fitZoom）；中心用 offset 推到兩側面板之間的空地 */
export function flyToTown(map: MapboxMap, bbox: [number, number, number, number], padding: CameraPadding) {
  const c = map.getContainer();
  const zoom = cameraZoom(fitZoom(bbox, c.clientWidth, c.clientHeight, padding));
  map.easeTo({ center: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], zoom, offset: [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2], bearing: 0, pitch: 0, duration: 900 });
}

/**
 * 掛／拆鄉鎮檔案的六角格圖層，並在鄉鎮或看法改變時移動鏡頭。
 * 元件卸載（關閉檔案）→ 圖層全移除；鏡頭不還原（留在使用者看的位置）。
 */
export function useTownProfileHexLayer(
  mapRef: React.RefObject<MapboxMap | null>, styleId: string,
  args: { code: string; bbox: [number, number, number, number]; layer: ProfileLayer; isDark: boolean; paintAttr: TerritoryAttribute | null;
    /** null＝不移動鏡頭（兩地並排由自己的元件一起移兩張圖） */
    padding: CameraPadding | null;
    /** 鄉鎮外框色；省略＝選取色 */
    outline?: string },
) {
  const { code, bbox, layer, isDark, padding, outline } = args;
  const paintAttr = args.paintAttr ?? fallbackTransitAttr();
  const mapTick = useMapReadyTick(mapRef, true);
  const [cells, setCells] = useState<TownCells>(EMPTY_CELLS);
  const cellsRef = useRef<TownCells>(EMPTY_CELLS);
  cellsRef.current = cells;
  // 格子資料：鄉鎮或磚級變了才重取；先清空（不留前一個鄉鎮的格子），晚到的舊請求丟掉
  const tileZ = tileZoomFor(layer);
  useEffect(() => {
    let stale = false;
    setCells(EMPTY_CELLS);
    loadTownCells(code, bbox, tileZ, "town cells").then((fc) => { if (!stale) setCells(fc); }, () => { /* 失敗由 loadingRegistry 標記；留空圖層 */ });
    return () => { stale = true; };
  }, [code, bbox, tileZ]);
  const paintRef = useRef({ code, layer, isDark, paintAttr, outline });
  paintRef.current = { code, layer, isDark, paintAttr, outline };
  const padKey = padding && `${padding.top},${padding.bottom},${padding.left},${padding.right}`;
  const padRef = useRef(padding);
  padRef.current = padding;

  // 圖層生命週期：掛載建、卸載拆；換底圖（style.load）後補建
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    const ensure = (): boolean => {
      if (cancelled) return true;
      registerPmtilesSourceTypeOnce();
      // 不看 isStyleLoaded：任何 source 還在載圖磚時都回 false，慢速網路會拖到整張地圖載完才上色。樣式真的沒好時 addSource 會丟錯，由輪詢補
      try {
        if (!map.getSource(SRC_H3)) map.addSource(SRC_H3, { type: "geojson", data: cellsRef.current as never });
      } catch { return false; }
      const before = firstSymbolLayerId(map);
      const { isDark: dark } = paintRef.current;
      if (!map.getSource(SRC_ADMIN)) map.addSource(SRC_ADMIN, { type: PMTILES_SOURCE_TYPE, url: TERRITORY_ADMIN_PMTILES_URL, minzoom: 4, maxzoom: 12 } as never);
      const grid = { source: SRC_H3 } as const;
      const admin = { source: SRC_ADMIN, "source-layer": "town" } as const;
      const base = gridBase(dark);
      if (!map.getLayer(L_MASK)) map.addLayer({ id: L_MASK, type: "fill", ...admin, paint: { "fill-color": mapSeamColor(dark), "fill-opacity": 0.55, "fill-antialias": false } }, before);
      if (!map.getLayer(L_FILL)) map.addLayer({ id: L_FILL, type: "fill", ...grid, paint: { "fill-color": base.fill, "fill-opacity": 0, "fill-antialias": false } }, before);
      if (!map.getLayer(L_HATCH)) {
        const hid = hatchImageId("missing", dark);
        if (!map.hasImage(hid)) map.addImage(hid, hatchImageData("missing", dark));
        map.addLayer({ id: L_HATCH, type: "fill", ...grid, layout: { visibility: "none" }, paint: { "fill-pattern": hid, "fill-antialias": false } }, before);
      }
      if (!map.getLayer(L_LINE)) map.addLayer({ id: L_LINE, type: "line", ...grid, paint: { "line-color": base.line, "line-opacity": LINE_OPACITY, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.3, 12, 0.8] } }, before);
      if (!map.getLayer(L_OUTLINE)) map.addLayer({ id: L_OUTLINE, type: "line", ...admin, paint: { "line-color": SELECTION_RING.dark, "line-width": 2.5, "line-opacity": 1 } }, before);
      applyPaint(map, paintRef.current.code, paintRef.current);
      return true;
    };
    const retry = () => { if (ensure() && timer) { clearInterval(timer); timer = null; } };
    retry();
    if (!map.getLayer(L_FILL)) timer = setInterval(retry, 200);
    const onStyleLoad = () => { setTimeout(() => { if (cancelled) return; retry(); if (!timer && !map.getLayer(L_FILL)) timer = setInterval(retry, 200); }, 0); };
    map.on("style.load", onStyleLoad);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      map.off("style.load", onStyleLoad);
      removeAll(map);
    };
  }, [mapRef, styleId, mapTick]);

  // 格子資料變了：換進 GeoJSON source（圖層還沒建好時 ensure 會讀 cellsRef）
  useEffect(() => {
    const src = mapRef.current?.getSource(SRC_H3) as { setData?: (d: unknown) => void } | undefined;
    src?.setData?.(cells);
  }, [mapRef, cells, mapTick]);

  // 上色／篩選：鄉鎮、看法、主題變更
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try { applyPaint(map, code, { layer, isDark, paintAttr, outline }); } catch { /* 圖層建好前：ensure 會補 */ }
    // 共用同一解析度時只換色階，不重新抓磚。
  }, [mapRef, code, layer, isDark, mapTick, paintAttr, outline]);

  // 鏡頭：鄉鎮或看法變更時
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !padRef.current) return;
    flyToTown(map, bbox, padRef.current);
    // padding 只在變更時用 ref 讀最新值，不重飛
  }, [mapRef, bbox, mapTick, padKey]);
}
