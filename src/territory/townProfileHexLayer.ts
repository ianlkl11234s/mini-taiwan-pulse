/**
 * 鄉鎮檔案開著時的地圖：只顯示（並突出）該鄉鎮的六角格，三種看法（人住在哪／公車與鐵路／災害潛勢），鏡頭帶到鄉鎮 bbox。
 *
 * 做法（比對過三種，選最輕）：
 *   - 欄位包（HTTP Range）：要整級 ids＋幾何（res9 約 39 萬格）才畫得出一個鄉鎮，白白多載。
 *   - 另下載整包 res9（163 MB）：不可。
 *   - 沿用地方輪廓的格子 PMTiles（磚內每格已帶 town_code、ghsl_pop_2020、transit_level、各災害比例）：
 *     只要這個鄉鎮範圍內的幾張磚，用 filter 只畫該鄉鎮的格子 → 本檔的做法。
 * 磚的解析度跟縮放（round(zoom)：z10 以下 res7、z11 res8、z12 res9），所以每種看法有鏡頭縮放範圍：
 *   人口只有 res8 以粗（ghsl_pop_2020 在 res9 沒有，200 m 格沒人口時改用 500 m 格）→ 縮放上限 11.4；
 *   班次等級只有 res9／res8 → 縮放下限 10.5；災害比例各級都有，下限 10.5 讓格子夠細。
 * 關閉（元件卸載）即移除全部圖層與 source，地方輪廓原本的上色與選取不受影響。
 */
import { useEffect, useRef } from "react";
import type { ExpressionSpecification, Map as MapboxMap } from "mapbox-gl";
import { registerPmtilesSourceTypeOnce } from "../map/pmtilesSourceType";
import { PMTILES_SOURCE_TYPE } from "../map/pmtilesConstants";
import { STATISTICS_SEQUENTIAL_SCHEMES } from "../data/statisticsVisuals";
import { hatchImageData, hatchImageId, mapSeamColor } from "../map/mapStyleScale";
import { useMapReadyTick } from "../hooks/useMapReadyTick";
import {
  TERRITORY_ADMIN_PMTILES_URL, TERRITORY_PMTILES_URL, TERRITORY_SOURCE_LAYER, TRANSIT_LEVEL_KEY, buildColorScale, fillColorExpr, fillOpacityExpr, gridBase, rampFor,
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

/** 各看法的鏡頭縮放範圍 [最小, 最大]：磚解析度跟 round(zoom)，見檔頭 */
export const LAYER_ZOOM: Record<ProfileLayer, [number, number]> = { pop: [9.5, 11.4], transit: [10.5, 12.4], hazard: [10.5, 12.4] };
export const clampZoom = (layer: ProfileLayer, zoom: number): number => Math.max(LAYER_ZOOM[layer][0], Math.min(LAYER_ZOOM[layer][1], zoom));

const townFilter = (code: string): ExpressionSpecification => ["==", ["to-string", ["get", "town_code"]], code];
const num = (k: string): ExpressionSpecification => ["to-number", ["get", k], 0];

/** 災害潛勢兩類的條件（土石流或歷史崩塌優先於淹水）：回傳 Mapbox 表達式 */
export const slideExpr = (): ExpressionSpecification => ["any", [">=", num("debris_flow_ratio"), HAZARD_MIN_RATIO], [">=", num("landslide_hist_ratio"), HAZARD_MIN_RATIO]];
export const floodExpr = (): ExpressionSpecification => [">=", num("flood650_ratio"), HAZARD_MIN_RATIO];

/** 圖例與地圖共用的顏色（全部來自統計色系與類別色，不新增色票） */
export function hexColors(isDark: boolean, transitAttr: TerritoryAttribute) {
  const pop = [...rampFor({ key: "ghsl_pop_2020", label: "pop", tag: "人口", group: "交通", kind: "count" }, isDark)];
  const sch = STATISTICS_SEQUENTIAL_SCHEMES;
  return { pop, slide: sch.security.accent as string, flood: sch.transport.accent as string, transit: buildColorScale(transitAttr, isDark, "grid") };
}

/** 班次等級屬性（沒有從 attributes.json 取到時用最小定義，上色只看 key） */
export const fallbackTransitAttr = (): TerritoryAttribute => ({ key: TRANSIT_LEVEL_KEY, label: "transit_level", tag: "交通", group: "交通", kind: "category", levels: ["9", "8"] });

interface PaintArgs { layer: ProfileLayer; isDark: boolean; transitAttr: TerritoryAttribute }

function applyPaint(map: MapboxMap, code: string, { layer, isDark, transitAttr }: PaintArgs) {
  if (!map.getLayer(L_FILL)) return;
  const base = gridBase(isDark);
  const colors = hexColors(isDark, transitAttr);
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
  } else if (layer === "transit") {
    const scale = colors.transit;
    color = fillColorExpr(transitAttr, scale, isDark, "grid");
    opacity = fillOpacityExpr(transitAttr, 0.85, isDark);
    hatch = ["all", T, uncoveredFilter(transitAttr)];
  } else {
    color = ["case", slideExpr(), colors.slide, floodExpr(), colors.flood, base.fill];
    opacity = ["case", ["any", slideExpr(), floodExpr()], 0.85, 0];
  }
  map.setPaintProperty(L_FILL, "fill-color", color as ExpressionSpecification);
  map.setPaintProperty(L_FILL, "fill-opacity", opacity as ExpressionSpecification);
  map.setFilter(L_FILL, T);
  map.setFilter(L_LINE, T);
  map.setFilter(L_HATCH, hatch as ExpressionSpecification);
  map.setLayoutProperty(L_HATCH, "visibility", layer === "transit" ? "visible" : "none");
  map.setPaintProperty(L_LINE, "line-color", base.line);
  map.setPaintProperty(L_LINE, "line-opacity", 0.35);
  map.setPaintProperty(L_MASK, "fill-color", mapSeamColor(isDark));
  map.setPaintProperty(L_OUTLINE, "line-color", isDark ? SELECTION_RING.dark : SELECTION_RING.light);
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

/** 把鏡頭帶到鄉鎮 bbox：先依遮擋算出適合的縮放，再夾進這種看法的縮放範圍（大鄉鎮縮放夠細時只看得到一部分，先照格子解析度為準） */
export function flyToTown(map: MapboxMap, bbox: [number, number, number, number], layer: ProfileLayer, padding: CameraPadding) {
  const cam = map.cameraForBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding, maxZoom: LAYER_ZOOM[layer][1] });
  const zoom = clampZoom(layer, cam?.zoom ?? LAYER_ZOOM[layer][0]);
  // 不改地圖的 padding（會連動縮放錨點）：鄉鎮中心用 offset 推到兩側面板之間的空地
  map.easeTo({ center: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], zoom, offset: [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2], duration: 900 });
}

/**
 * 掛／拆鄉鎮檔案的六角格圖層，並在鄉鎮或看法改變時移動鏡頭。
 * 元件卸載（關閉檔案）→ 圖層全移除；鏡頭不還原（留在使用者看的位置）。
 */
export function useTownProfileHexLayer(
  mapRef: React.RefObject<MapboxMap | null>, styleId: string,
  args: { code: string; bbox: [number, number, number, number]; layer: ProfileLayer; isDark: boolean; transitAttr: TerritoryAttribute | null; padding: CameraPadding },
) {
  const { code, bbox, layer, isDark, padding } = args;
  const transitAttr = args.transitAttr ?? fallbackTransitAttr();
  const mapTick = useMapReadyTick(mapRef, true);
  const paintRef = useRef({ code, layer, isDark, transitAttr });
  paintRef.current = { code, layer, isDark, transitAttr };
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
      let loaded = false;
      try { loaded = map.isStyleLoaded(); } catch { /* 換底圖中 */ }
      if (!loaded) return false;
      registerPmtilesSourceTypeOnce();
      const before = firstSymbolLayerId(map);
      const { isDark: dark } = paintRef.current;
      if (!map.getSource(SRC_H3)) map.addSource(SRC_H3, { type: PMTILES_SOURCE_TYPE, url: TERRITORY_PMTILES_URL, minzoom: 4, maxzoom: 12 } as never);
      if (!map.getSource(SRC_ADMIN)) map.addSource(SRC_ADMIN, { type: PMTILES_SOURCE_TYPE, url: TERRITORY_ADMIN_PMTILES_URL, minzoom: 4, maxzoom: 12 } as never);
      const grid = { source: SRC_H3, "source-layer": TERRITORY_SOURCE_LAYER } as const;
      const admin = { source: SRC_ADMIN, "source-layer": "town" } as const;
      const base = gridBase(dark);
      if (!map.getLayer(L_MASK)) map.addLayer({ id: L_MASK, type: "fill", ...admin, paint: { "fill-color": mapSeamColor(dark), "fill-opacity": 0.55, "fill-antialias": false } }, before);
      if (!map.getLayer(L_FILL)) map.addLayer({ id: L_FILL, type: "fill", ...grid, paint: { "fill-color": base.fill, "fill-opacity": 0, "fill-antialias": false } }, before);
      if (!map.getLayer(L_HATCH)) {
        const hid = hatchImageId("missing", dark);
        if (!map.hasImage(hid)) map.addImage(hid, hatchImageData("missing", dark));
        map.addLayer({ id: L_HATCH, type: "fill", ...grid, layout: { visibility: "none" }, paint: { "fill-pattern": hid, "fill-antialias": false } }, before);
      }
      if (!map.getLayer(L_LINE)) map.addLayer({ id: L_LINE, type: "line", ...grid, paint: { "line-color": base.line, "line-opacity": 0.35, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.3, 12, 0.8] } }, before);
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

  // 上色／篩選：鄉鎮、看法、主題變更
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try { applyPaint(map, code, { layer, isDark, transitAttr }); } catch { /* 圖層建好前：ensure 會補 */ }
    // transitAttr 只在載入完成時換一次
  }, [mapRef, code, layer, isDark, mapTick, transitAttr]);

  // 鏡頭：鄉鎮或看法變更時
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    flyToTown(map, bbox, layer, padRef.current);
    // padding 只在變更時用 ref 讀最新值，不重飛
  }, [mapRef, bbox, layer, mapTick]);
}
