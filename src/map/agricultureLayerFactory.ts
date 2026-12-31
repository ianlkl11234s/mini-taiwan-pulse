import { hookFillOpacity, hookLinePaint, hookLineWidth, hookLineOpacity, hookLineLayout } from "./lineFillSpec";
// Agriculture 圖層 factory
//
// FTW Fields 2025 (38.6 萬田區) + Agriculture Phase 3 Batch 1 (5 PMTiles + 1 GeoJSON POI)
// 來源：taipei-gis-analytics/data/processed/agriculture/
// 部署：public/agriculture/*.pmtiles | *.geojson  (HTTP Range Request for PMTiles)


import type { Map as MapboxMap } from "mapbox-gl";
import { agriPOIMatchColorExpr } from "../data/agriPOITypes";
import { hookCategoryFilter } from "../data/categoryFilters";
import {
  SOIL_FERTILITY_METRICS,
  type SoilFertilityMetric,
} from "../data/agriSoilFertilityMetrics";
// PMTiles SourceType 註冊統一走 pmtilesSourceType.ts（所有 PMTiles 圖層共用）
import { registerPmtilesSourceTypeOnce } from "./pmtilesSourceType";
import { PMTILES_SOURCE_TYPE } from "./pmtilesConstants";
import { densePointOpacity, densePointsFromZoom, heatmapMaxzoom, heatmapPaint, pointRadius, pointStrokePaint } from "./mapStyleScale";
import { repPointDense, repPointHeatIntensity, repPointLayer, repPointModeFromIdx, repPointThinnedWeight, type RepPointDisplayMode } from "../data/repPointLayers";
import { heatmapRampFor, heatmapStackFactor } from "../state/layerPalette";
import { paramDefault } from "../data/layerParamsSpec";
import { loadingRegistry } from "../lib/loadingRegistry";

const BASE = `${import.meta.env.BASE_URL ?? "/"}agriculture`;

function addPmtilesSourceIfMissing(
  map: MapboxMap,
  sourceId: string,
  fileName: string,
  minzoom: number,
  maxzoom: number,
): void {
  if (map.getSource(sourceId)) return;
  map.addSource(sourceId, {
    type: PMTILES_SOURCE_TYPE,
    deferHeader: true,
    url: `${BASE}/${fileName}`,
    minzoom,
    maxzoom,
  } as any);
}


// =============================================================================
// V-5 點／面切換：代表點 source（`<polySource>-points`）＋熱區（≥1 萬點）＋ circle（`<polySource>-points-circle`）
// =============================================================================

/** update 函式的樣式脈絡：全部 params（讀 `<key>DisplayModeIdx`／`<key>Scale`／`<key>Opacity`）與底圖明暗 */
export interface AgriRepCtx {
  params: Record<string, number>;
  isDark: boolean;
}
export const AGRI_REP_CTX_DEFAULT: AgriRepCtx = { params: {}, isDark: true };

interface AgriRepSpec {
  key: string;
  /** 面層 source id（代表點 source 為 `${polySourceId}-points`） */
  polySourceId: string;
  /** 面層 minzoom（點樣式的熱區／circle 畫到這裡，之後交給面） */
  polyMinzoom: number;
  color: unknown;
  filter?: unknown;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const repSourceId = (sp: AgriRepSpec) => `${sp.polySourceId}-points`;
const repHeatId = (sp: AgriRepSpec) => `${repSourceId(sp)}-heat`;
const repCircleId = (sp: AgriRepSpec) => `${repSourceId(sp)}-circle`;

export const agriRepMode = (key: string, params: Record<string, number>): RepPointDisplayMode =>
  repPointModeFromIdx(params[`${key}DisplayModeIdx`], repPointLayer(key)?.def ?? "polygon");

function repCirclePaint(sp: AgriRepSpec, ctx: AgriRepCtx): Record<string, unknown> {
  const def = repPointLayer(sp.key)!;
  const opKey = `${sp.key}Opacity`;
  const opDef = Number(paramDefault(sp.key, opKey) ?? 1) || 1;
  const rel = clamp01(ctx.params[opKey] ?? opDef) / opDef;
  const scaleDef = Number(paramDefault(sp.key, `${sp.key}Scale`) ?? 1) || 1;
  return {
    "circle-radius": pointRadius(repPointDense(def) ? "S" : "M", (ctx.params[`${sp.key}Scale`] ?? scaleDef) / scaleDef),
    "circle-color": sp.color,
    "circle-opacity": clamp01(densePointOpacity(def.count) * rel),
    ...pointStrokePaint(ctx.isDark, rel),
  };
}

function repHeatPaint(sp: AgriRepSpec, ctx: AgriRepCtx): Record<string, unknown> {
  const def = repPointLayer(sp.key)!;
  const opKey = `${sp.key}Opacity`;
  const opDef = Number(paramDefault(sp.key, opKey) ?? 1) || 1;
  const rel = clamp01(ctx.params[opKey] ?? opDef) / opDef;
  return heatmapPaint(rel, repPointHeatIntensity(def), repPointThinnedWeight(2.5), heatmapRampFor(sp.key, ctx.isDark), heatmapStackFactor());
}

function ensureRepPoints(map: MapboxMap, sp: AgriRepSpec): void {
  const def = repPointLayer(sp.key);
  if (!def) return;
  addPmtilesSourceIfMissing(map, repSourceId(sp), def.file.replace(/^agriculture\//, ""), 4, def.maxzoom ?? 10);
  const filterProp = sp.filter ? { filter: sp.filter } : {};
  if (repPointDense(def) && !map.getLayer(repHeatId(sp))) {
    map.addLayer({
      id: repHeatId(sp), type: "heatmap", source: repSourceId(sp), "source-layer": def.sourceLayer,
      maxzoom: heatmapMaxzoom(densePointsFromZoom(def.count, 0)), layout: { visibility: "none" }, ...filterProp,
      paint: repHeatPaint(sp, AGRI_REP_CTX_DEFAULT),
    } as any);
  }
  if (!map.getLayer(repCircleId(sp))) {
    map.addLayer({
      id: repCircleId(sp), type: "circle", source: repSourceId(sp), "source-layer": def.sourceLayer,
      layout: { visibility: "none" }, ...filterProp, paint: repCirclePaint(sp, AGRI_REP_CTX_DEFAULT),
    } as any);
  }
}

/** 依樣式切換代表點熱區／circle；隱藏時不改 paint（A0：隱藏 layer 的 paint transition 清不掉）。 */
function updateRepPoints(map: MapboxMap, sp: AgriRepSpec, visible: boolean, ctx: AgriRepCtx): void {
  const def = repPointLayer(sp.key);
  if (!def) return;
  const heatId = repHeatId(sp);
  const circleId = repCircleId(sp);
  const dense = repPointDense(def);
  const hasHeat = dense && !!map.getLayer(heatId);
  if (!visible) {
    if (hasHeat) map.setLayoutProperty(heatId, "visibility", "none");
    if (map.getLayer(circleId)) map.setLayoutProperty(circleId, "visibility", "none");
    return;
  }
  const mode = agriRepMode(sp.key, ctx.params);
  const pointsFrom = densePointsFromZoom(def.count, 0);
  const filter = (sp.filter ?? null) as any;
  if (hasHeat) {
    map.setLayerZoomRange(heatId, 0, heatmapMaxzoom(mode === "point" ? pointsFrom : sp.polyMinzoom));
    map.setFilter(heatId, filter);
    for (const [k, v] of Object.entries(repHeatPaint(sp, ctx))) map.setPaintProperty(heatId, k as any, v as any);
    map.setLayoutProperty(heatId, "visibility", "visible");
  }
  if (map.getLayer(circleId)) {
    // 熱區層：只有「點」樣式在出點縮放後畫 circle；非熱區層：點樣式全程、面樣式到面出現前
    const circleOn = dense ? mode === "point" : true;
    if (dense) map.setLayerZoomRange(circleId, pointsFrom, 24);
    else map.setLayerZoomRange(circleId, 0, mode === "point" ? 24 : sp.polyMinzoom);
    map.setFilter(circleId, filter);
    for (const [k, v] of Object.entries(repCirclePaint(sp, ctx))) map.setPaintProperty(circleId, k as any, v as any);
    map.setLayoutProperty(circleId, "visibility", circleOn ? "visible" : "none");
  }
}

// =============================================================================
// 1. FTW Fields 2025 — 38.6 萬田區範圍 (既有)
// =============================================================================

const FTW_SOURCE_ID = "agri-ftw-fields";
const FTW_SOURCE_LAYER = "fields";
const FTW_FILL_ID = "agri-ftw-fields-fill";
const FTW_OUTLINE_ID = "agri-ftw-fields-outline";

export interface AgricultureParams {
  /** Fill opacity 倍率 (0~1) — 乘進原本的 confidence-based 透明度 */
  opacity: number;
  /** Outline 線寬倍率 (0~5) — 乘進原本的 zoom-based 寬度 */
  outlineWidth: number;
  /** 是否顯示 outline */
  showOutline: boolean;
  /** Z offset (px) — fill 沿 screen Y 方向上推像素，給 3D 視角下強調田區用 */
  z: number;
}

export const AGRICULTURE_PARAMS_DEFAULT: AgricultureParams = {
  opacity: 1,
  outlineWidth: 1,
  showOutline: true,
  z: 0,
};

const FTW_REP: AgriRepSpec = { key: "agriculture", polySourceId: FTW_SOURCE_ID, polyMinzoom: 5, color: "#2e7d32" };

export function ensureAgricultureLayers(map: MapboxMap): void {
  registerPmtilesSourceTypeOnce();
  addPmtilesSourceIfMissing(map, FTW_SOURCE_ID, "ftw_fields_2025.pmtiles", 5, 14);

  if (!map.getLayer(FTW_FILL_ID)) {
    map.addLayer({
      id: FTW_FILL_ID,
      type: "fill",
      source: FTW_SOURCE_ID,
      "source-layer": FTW_SOURCE_LAYER,
      minzoom: 5,
      layout: { visibility: "none" },
      paint: {
        "fill-color": "#2e7d32",
        "fill-opacity": [
          "interpolate", ["linear"],
          ["coalesce", ["get", "confidence_mean"], 0.5],
          0.5, 0.18,
          0.6, 0.42,
        ],
      },
    });
  }

  if (!map.getLayer(FTW_OUTLINE_ID)) {
    map.addLayer({
      id: FTW_OUTLINE_ID,
      type: "line",
      source: FTW_SOURCE_ID,
      "source-layer": FTW_SOURCE_LAYER,
      minzoom: 10,
      layout: { visibility: "none", ...hookLineLayout("agriculture", FTW_OUTLINE_ID) },
      paint: {
        "line-color": "#1b5e20",
        "line-width": hookLineWidth("agriculture", FTW_OUTLINE_ID, 0.8, 0.8),
        "line-opacity": hookLineOpacity("agriculture", FTW_OUTLINE_ID, 0.55, 0.55),
      },
    });
  }
  ensureRepPoints(map, FTW_REP);
}

export function updateAgricultureLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgricultureParams = AGRICULTURE_PARAMS_DEFAULT,
  ctx: AgriRepCtx = AGRI_REP_CTX_DEFAULT,
): void {
  updateRepPoints(map, FTW_REP, visible, ctx);
  // 「點」樣式時面與外框都不畫
  const polyOn = visible && agriRepMode("agriculture", ctx.params) === "polygon";
  if (map.getLayer(FTW_FILL_ID)) {
    map.setLayoutProperty(FTW_FILL_ID, "visibility", polyOn ? "visible" : "none");
  }
  // 隱藏時不改 paint：隱藏 layer 不會 recalculate，改 paint 留下的 transition prior
  // 永遠清不掉 → style.hasTransitions() 恆 true → 地圖無限重畫（A0）。
  // 開啟時 MapView 會再以 visible=true 呼叫本函式補上 paint。
  if (!polyOn) {
    if (map.getLayer(FTW_OUTLINE_ID)) map.setLayoutProperty(FTW_OUTLINE_ID, "visibility", "none");
    return;
  }
  if (map.getLayer(FTW_FILL_ID)) {
    map.setPaintProperty(FTW_FILL_ID, "fill-opacity", [
      "*", params.opacity,
      [
        "interpolate", ["linear"],
        ["coalesce", ["get", "confidence_mean"], 0.5],
        0.5, 0.18,
        0.6, 0.42,
      ],
    ]);
    map.setPaintProperty(FTW_FILL_ID, "fill-translate", [0, -params.z]);
    map.setPaintProperty(FTW_FILL_ID, "fill-translate-anchor", "viewport");
  }
  if (map.getLayer(FTW_OUTLINE_ID)) {
    const showOutline = polyOn && params.showOutline;
    map.setLayoutProperty(FTW_OUTLINE_ID, "visibility", showOutline ? "visible" : "none");
    // 同上：outline 隱藏時不改 paint（打開 showOutline 時會再呼叫本函式補上）
    if (showOutline) {
      // ["zoom"] 不能被 ["*", ...] 包起來，倍率直接乘進 stops
      const w = params.outlineWidth;
      map.setPaintProperty(FTW_OUTLINE_ID, "line-width", hookLineWidth("agriculture", FTW_OUTLINE_ID, 0.8 * w, 0.8));
    }
  }
}

export function setAgricultureVisible(map: MapboxMap, visible: boolean): void {
  updateAgricultureLayer(map, visible, AGRICULTURE_PARAMS_DEFAULT);
}

// =============================================================================
// 通用 PMTiles polygon helper（簡單填色，無 outline 條件）
// =============================================================================

interface SimplePolyConfig {
  sourceId: string;
  fillId: string;
  fileName: string;
  sourceLayer: string;
  minzoom: number;
  maxzoom: number;
  fillColor: string | unknown[];
  defaultOpacity: number;
}

export interface AgriPolyParams {
  /** Layer master opacity 倍率 (0~1) — 乘以該 layer 的預設 opacity */
  opacity: number;
}

export const AGRI_POLY_PARAMS_DEFAULT: AgriPolyParams = { opacity: 1 };

const agriPolyKey = (id: string): string => ({
  "agri-soil-fill": "agriSoil",
  "agri-leisure-farm-zones-fill": "agriLeisureFarmZones",
  "agri-rural-regen-fill": "agriRuralRegen",
} as Record<string, string>)[id] ?? "";

const agriPolyOutlineId = (fillId: string): string => fillId.replace(/-fill$/, "-outline");

/** F-2 覆蓋面外框：獨立 line 子圖層（與面同色，寬度／透明度由 hookLinePaint 依階計算並跟滑桿）。 */
function agriPolyOutlinePaint(fillId: string, color: string, opacity: number, defaultOpacity: number) {
  const key = agriPolyKey(fillId);
  const id = agriPolyOutlineId(fillId);
  return hookLinePaint(key, id, { "line-color": color, "line-opacity": opacity, "line-width": 1 }, { "line-color": color, "line-opacity": defaultOpacity, "line-width": 1 });
}

function ensureSimplePolyLayer(map: MapboxMap, cfg: SimplePolyConfig): void {
  registerPmtilesSourceTypeOnce();
  addPmtilesSourceIfMissing(map, cfg.sourceId, cfg.fileName, cfg.minzoom, cfg.maxzoom);

  if (!map.getLayer(cfg.fillId)) {
    map.addLayer({
      id: cfg.fillId,
      type: "fill",
      source: cfg.sourceId,
      "source-layer": cfg.sourceLayer,
      minzoom: cfg.minzoom,
      layout: { visibility: "none" },
      paint: {
        "fill-color": cfg.fillColor as any,
        "fill-opacity": hookFillOpacity(agriPolyKey(cfg.fillId), cfg.fillId, cfg.defaultOpacity, cfg.defaultOpacity),
      },
    });
  }

  const outlineId = agriPolyOutlineId(cfg.fillId);
  if (!map.getLayer(outlineId)) {
    map.addLayer({
      id: outlineId,
      type: "line",
      source: cfg.sourceId,
      "source-layer": cfg.sourceLayer,
      minzoom: cfg.minzoom,
      layout: { visibility: "none", ...hookLineLayout(agriPolyKey(cfg.fillId), outlineId) },
      paint: agriPolyOutlinePaint(cfg.fillId, cfg.fillColor as string, cfg.defaultOpacity, cfg.defaultOpacity),
    });
  }
}

function updateSimplePolyLayer(
  map: MapboxMap,
  fillId: string,
  visible: boolean,
  baseOpacity: number,
  params: AgriPolyParams,
): void {
  if (!map.getLayer(fillId)) return;
  map.setLayoutProperty(fillId, "visibility", visible ? "visible" : "none");
  map.setPaintProperty(fillId, "fill-opacity", hookFillOpacity(agriPolyKey(fillId), fillId, baseOpacity * params.opacity, baseOpacity));
  const outlineId = agriPolyOutlineId(fillId);
  if (map.getLayer(outlineId)) {
    map.setLayoutProperty(outlineId, "visibility", visible ? "visible" : "none");
    map.setPaintProperty(outlineId, "line-opacity", agriPolyOutlinePaint(fillId, "", baseOpacity * params.opacity, baseOpacity)["line-opacity"] as number);
  }
}

// =============================================================================
// 2. 全台土壤分類 (25539) — 5.7 萬 polygon
// =============================================================================

const SOIL_SOURCE_ID = "agri-soil";
const SOIL_FILL_ID = "agri-soil-fill";
const SOIL_BASE_OPACITY = 0.35;

const SOIL_REP: AgriRepSpec = { key: "agriSoil", polySourceId: SOIL_SOURCE_ID, polyMinzoom: 6, color: "#8d6e63" };

export function ensureAgriSoilLayers(map: MapboxMap): void {
  ensureSimplePolyLayer(map, {
    sourceId: SOIL_SOURCE_ID,
    fillId: SOIL_FILL_ID,
    fileName: "soil_map_national.pmtiles",
    sourceLayer: "soil",
    minzoom: 6,
    maxzoom: 13,
    fillColor: "#8d6e63",
    defaultOpacity: SOIL_BASE_OPACITY,
  });
  ensureRepPoints(map, SOIL_REP);
}

export function updateAgriSoilLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriPolyParams = AGRI_POLY_PARAMS_DEFAULT,
  ctx: AgriRepCtx = AGRI_REP_CTX_DEFAULT,
): void {
  updateRepPoints(map, SOIL_REP, visible, ctx);
  updateSimplePolyLayer(map, SOIL_FILL_ID, visible && agriRepMode("agriSoil", ctx.params) === "polygon", SOIL_BASE_OPACITY, params);
}

// =============================================================================
// 3. 土壤肥力 250m 網格 (112848) — 13.5 萬網格
//    比其他 layer 複雜：6 個 metric 可切（health / pH / OM / CEC / M3_P / M3_K），
//    paint fill-color 隨 metric 動態切換
// =============================================================================

const SOIL_FERT_SOURCE_ID = "agri-soil-fertility";
const SOIL_FERT_FILL_ID = "agri-soil-fertility-fill";
// §3.8 V-1／V-2：原檔 z8 起；z7 另有小檔（只含 z7 一級，抽稀），兩個 source 接續：z7 小檔畫到 z7.5 前，原檔 z7.5 起
// （圖磚縮放四捨五入，z7.5 起抓 z8 圖磚）
const SOIL_FERT_Z7_SOURCE_ID = "agri-soil-fertility-z7";
const SOIL_FERT_Z7_FILL_ID = "agri-soil-fertility-z7-fill";
const SOIL_FERT_BASE_OPACITY = 0.7;  // 高些以利分辨色塊

export interface AgriSoilFertilityParams {
  opacity: number;
  metric: SoilFertilityMetric;
}

export const AGRI_SOIL_FERTILITY_PARAMS_DEFAULT: AgriSoilFertilityParams = {
  opacity: 1,
  metric: "health",
};

export function ensureAgriSoilFertilityLayers(map: MapboxMap): void {
  registerPmtilesSourceTypeOnce();
  addPmtilesSourceIfMissing(map, SOIL_FERT_SOURCE_ID, "soil_fertility_grid_250m.pmtiles", 8, 14);
  addPmtilesSourceIfMissing(map, SOIL_FERT_Z7_SOURCE_ID, "soil_fertility_grid_250m_z7.pmtiles", 7, 7);

  if (!map.getLayer(SOIL_FERT_Z7_FILL_ID)) {
    map.addLayer({
      id: SOIL_FERT_Z7_FILL_ID,
      type: "fill",
      source: SOIL_FERT_Z7_SOURCE_ID,
      "source-layer": "soil_fertility",
      minzoom: 7,
      maxzoom: 7.5,
      layout: { visibility: "none" },
      paint: {
        "fill-color": SOIL_FERTILITY_METRICS.health.paintExpr as any,
        "fill-opacity": hookFillOpacity("agriSoilFertility", SOIL_FERT_Z7_FILL_ID, SOIL_FERT_BASE_OPACITY, SOIL_FERT_BASE_OPACITY),
      },
    });
  }
  if (!map.getLayer(SOIL_FERT_FILL_ID)) {
    map.addLayer({
      id: SOIL_FERT_FILL_ID,
      type: "fill",
      source: SOIL_FERT_SOURCE_ID,
      "source-layer": "soil_fertility",
      minzoom: 7.5,
      layout: { visibility: "none" },
      paint: {
        "fill-color": SOIL_FERTILITY_METRICS.health.paintExpr as any,
        "fill-opacity": hookFillOpacity("agriSoilFertility", SOIL_FERT_FILL_ID, SOIL_FERT_BASE_OPACITY, SOIL_FERT_BASE_OPACITY),
      },
    });
  }
}

export function updateAgriSoilFertilityLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriSoilFertilityParams = AGRI_SOIL_FERTILITY_PARAMS_DEFAULT,
): void {
  if (!map.getLayer(SOIL_FERT_FILL_ID)) return;
  const meta = SOIL_FERTILITY_METRICS[params.metric] ?? SOIL_FERTILITY_METRICS.health;
  for (const id of [SOIL_FERT_FILL_ID, SOIL_FERT_Z7_FILL_ID]) {
    if (!map.getLayer(id)) continue;
    map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    map.setPaintProperty(id, "fill-opacity", hookFillOpacity("agriSoilFertility", id, SOIL_FERT_BASE_OPACITY * params.opacity, SOIL_FERT_BASE_OPACITY));
    map.setPaintProperty(id, "fill-color", meta.paintExpr as any);
  }
}

// =============================================================================
// 4. 休閒農業區 (9809) — 109 法定 polygon
// =============================================================================

const LEISURE_SOURCE_ID = "agri-leisure-farm-zones";
const LEISURE_FILL_ID = "agri-leisure-farm-zones-fill";
const LEISURE_BASE_OPACITY = 0.3;

const LEISURE_REP: AgriRepSpec = { key: "agriLeisureFarmZones", polySourceId: LEISURE_SOURCE_ID, polyMinzoom: 6, color: "#66bb6a" };

export function ensureAgriLeisureFarmZonesLayers(map: MapboxMap): void {
  ensureSimplePolyLayer(map, {
    sourceId: LEISURE_SOURCE_ID,
    fillId: LEISURE_FILL_ID,
    fileName: "leisure_farm_zones_2025.pmtiles",
    sourceLayer: "leisure_farm_zones",
    minzoom: 6,
    maxzoom: 13,
    fillColor: "#66bb6a",
    defaultOpacity: LEISURE_BASE_OPACITY,
  });
  ensureRepPoints(map, LEISURE_REP);
}

export function updateAgriLeisureFarmZonesLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriPolyParams = AGRI_POLY_PARAMS_DEFAULT,
  ctx: AgriRepCtx = AGRI_REP_CTX_DEFAULT,
): void {
  updateRepPoints(map, LEISURE_REP, visible, ctx);
  updateSimplePolyLayer(map, LEISURE_FILL_ID, visible && agriRepMode("agriLeisureFarmZones", ctx.params) === "polygon", LEISURE_BASE_OPACITY, params);
}

// =============================================================================
// 5. 農村再生社區 (176846) — 1,109 政策範圍
// =============================================================================

const RURAL_SOURCE_ID = "agri-rural-regen";
const RURAL_FILL_ID = "agri-rural-regen-fill";
const RURAL_BASE_OPACITY = 0.3;

const RURAL_REP: AgriRepSpec = { key: "agriRuralRegen", polySourceId: RURAL_SOURCE_ID, polyMinzoom: 7, color: "#ffb74d" };

export function ensureAgriRuralRegenLayers(map: MapboxMap): void {
  ensureSimplePolyLayer(map, {
    sourceId: RURAL_SOURCE_ID,
    fillId: RURAL_FILL_ID,
    fileName: "rural_regen_communities_2025.pmtiles",
    sourceLayer: "rural_regen_communities",
    minzoom: 7,
    maxzoom: 13,
    fillColor: "#ffb74d",
    defaultOpacity: RURAL_BASE_OPACITY,
  });
  ensureRepPoints(map, RURAL_REP);
}

export function updateAgriRuralRegenLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriPolyParams = AGRI_POLY_PARAMS_DEFAULT,
  ctx: AgriRepCtx = AGRI_REP_CTX_DEFAULT,
): void {
  updateRepPoints(map, RURAL_REP, visible, ctx);
  updateSimplePolyLayer(map, RURAL_FILL_ID, visible && agriRepMode("agriRuralRegen", ctx.params) === "polygon", RURAL_BASE_OPACITY, params);
}

// =============================================================================
// 6. 132 種作物適栽圖 (7294) — 83.3 萬 polygon，依 crop_layer_id filter
// =============================================================================

const CROP_SOURCE_ID = "agri-crop-suitability";
const CROP_FILL_ID = "agri-crop-suitability-fill";
const CROP_BASE_OPACITY = 0.45;

// Kind 4 級配色（依 handoff doc）：1_premium / 2_suitable / 3_marginal / 4_unsuitable
const CROP_KIND_COLOR_EXPR = [
  "match",
  ["get", "kind"],
  1, "#1b5e20",
  2, "#66bb6a",
  3, "#fff59d",
  4, "#ef9a9a",
  "#9e9e9e",
];

export interface AgriCropSuitabilityParams {
  /** opacity 倍率 (0~1) */
  opacity: number;
  /** 選中的作物 ID (0-131)；對應 crop_layer_id property */
  cropLayerId: number;
}

export const AGRI_CROP_SUITABILITY_PARAMS_DEFAULT: AgriCropSuitabilityParams = {
  opacity: 1,
  cropLayerId: 0,
};

const cropRep = (cropLayerId: number): AgriRepSpec => ({
  key: "agriCropSuitability", polySourceId: CROP_SOURCE_ID, polyMinzoom: 6, color: CROP_KIND_COLOR_EXPR,
  filter: ["==", ["get", "crop_layer_id"], cropLayerId],
});

export function ensureAgriCropSuitabilityLayers(map: MapboxMap): void {
  registerPmtilesSourceTypeOnce();
  addPmtilesSourceIfMissing(map, CROP_SOURCE_ID, "crop_suitability_132.pmtiles", 6, 13);

  if (!map.getLayer(CROP_FILL_ID)) {
    map.addLayer({
      id: CROP_FILL_ID,
      type: "fill",
      source: CROP_SOURCE_ID,
      "source-layer": "crop_suitability",
      minzoom: 6,
      layout: { visibility: "none" },
      // 初始 filter — 第 0 號作物
      filter: ["==", ["get", "crop_layer_id"], 0],
      paint: {
        "fill-color": CROP_KIND_COLOR_EXPR as any,
        "fill-opacity": hookFillOpacity("agriCropSuitability", CROP_FILL_ID, CROP_BASE_OPACITY, CROP_BASE_OPACITY),
      },
    });
  }
  ensureRepPoints(map, cropRep(0));
}

export function updateAgriCropSuitabilityLayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriCropSuitabilityParams = AGRI_CROP_SUITABILITY_PARAMS_DEFAULT,
  ctx: AgriRepCtx = AGRI_REP_CTX_DEFAULT,
): void {
  if (!map.getLayer(CROP_FILL_ID)) return;
  // 點與熱區吃同一個 crop_layer_id filter
  updateRepPoints(map, cropRep(params.cropLayerId), visible, ctx);
  map.setLayoutProperty(CROP_FILL_ID, "visibility", visible && agriRepMode("agriCropSuitability", ctx.params) === "polygon" ? "visible" : "none");
  map.setPaintProperty(CROP_FILL_ID, "fill-opacity", hookFillOpacity("agriCropSuitability", CROP_FILL_ID, CROP_BASE_OPACITY * params.opacity, CROP_BASE_OPACITY));
  map.setFilter(CROP_FILL_ID, ["==", ["get", "crop_layer_id"], params.cropLayerId]);
}

// =============================================================================
// 7. 農業 POI 三合一 (177247+245+246) — 840 點，circle by poi_type
// =============================================================================

const POI_SOURCE_ID = "agri-pois";
const POI_CIRCLE_ID = "agri-pois-circle";

// 三類 POI 配色從 src/data/agriPOITypes.ts 衍生（單一資料源）
const POI_TYPE_COLOR_EXPR = agriPOIMatchColorExpr();

export interface AgriPOIParams {
  /** opacity (0~1) */
  opacity: number;
  /** radius 倍率 (0~3)，乘以 zoom-based interpolation */
  scale: number;
  /** V-4 類別篩選 bitmask（poi_type）；undefined＝全選 */
  catMask?: number;
}

const AGRI_POI_OPACITY_DEFAULT = Number(paramDefault("agriPOI", "agriPOIOpacity"));

export const AGRI_POI_PARAMS_DEFAULT: AgriPOIParams = { opacity: 1, scale: 1 };

export function ensureAgriPOILayers(map: MapboxMap, isDarkTheme = true): void {
  if (!map.getSource(POI_SOURCE_ID)) {
    // 空 FC 起手，避免 mount 時 Mapbox 自動 fetch。
    // 真正 fetch 由 updateAgriPOILayer 在 visible=true 時 lazy 觸發。
    map.addSource(POI_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] } as GeoJSON.FeatureCollection,
    });
  }
  if (!map.getLayer(POI_CIRCLE_ID)) {
    map.addLayer({
      id: POI_CIRCLE_ID,
      type: "circle",
      source: POI_SOURCE_ID,
      layout: { visibility: "none" },
      paint: {
        "circle-radius": pointRadius("M"),
        "circle-color": POI_TYPE_COLOR_EXPR as any,
        ...pointStrokePaint(isDarkTheme),
        "circle-opacity": 0.9,
      },
    });
  }
}

let agriPOIHydrated = false;
/** 抓到的 POI（換底圖後 source 是新建的空殼，用它補回，不重抓）。 */
let agriPOIData: GeoJSON.FeatureCollection | null = null;
/** 已餵過資料的 source 實例；換底圖後 getSource 回新實例，不在集合內就補餵。 */
const agriPOIFedSources = new WeakSet<object>();

function feedAgriPOI(map: MapboxMap): void {
  const src = map.getSource(POI_SOURCE_ID);
  if (!agriPOIData || !src || !("setData" in src) || agriPOIFedSources.has(src)) return;
  (src as any).setData(agriPOIData);
  agriPOIFedSources.add(src);
}

export function updateAgriPOILayer(
  map: MapboxMap,
  visible: boolean,
  params: AgriPOIParams = AGRI_POI_PARAMS_DEFAULT,
  isDarkTheme = true,
): void {
  if (!map.getLayer(POI_CIRCLE_ID)) return;
  if (visible && !agriPOIHydrated) {
    agriPOIHydrated = true;
    const taskId = "overlay-hydrate:agri-pois";
    loadingRegistry.start(taskId, "農業 POI");
    fetch(`${BASE}/agriculture_pois.geojson`)
      .then((r) => r.json() as Promise<GeoJSON.FeatureCollection>)
      .then((json) => {
        agriPOIData = json;
        feedAgriPOI(map);
      })
      .catch((e) => {
        agriPOIHydrated = false;
        console.warn("[agri-pois] hydrate failed:", e);
      })
      .finally(() => loadingRegistry.end(taskId));
  } else if (visible) {
    // 已抓過：換底圖重建的空 source 在這裡補回
    feedAgriPOI(map);
  }
  map.setLayoutProperty(POI_CIRCLE_ID, "visibility", visible ? "visible" : "none");
  map.setFilter(POI_CIRCLE_ID, (hookCategoryFilter("agriPOI", params.catMask === undefined ? undefined : { agriPOICatMask: params.catMask }) ?? null) as any);
  map.setPaintProperty(POI_CIRCLE_ID, "circle-opacity", 0.9 * params.opacity);
  map.setPaintProperty(POI_CIRCLE_ID, "circle-radius", pointRadius("M", params.scale));
  {
    const stroke = pointStrokePaint(isDarkTheme, params.opacity / AGRI_POI_OPACITY_DEFAULT);
    map.setPaintProperty(POI_CIRCLE_ID, "circle-stroke-color", stroke["circle-stroke-color"]);
    map.setPaintProperty(POI_CIRCLE_ID, "circle-stroke-width", stroke["circle-stroke-width"]);
    map.setPaintProperty(POI_CIRCLE_ID, "circle-stroke-opacity", stroke["circle-stroke-opacity"]);
  }
}
