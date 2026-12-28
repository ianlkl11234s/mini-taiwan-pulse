import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { hookFillPaint, hookLineLayout, hookLinePaint } from "../../map/lineFillSpec";
import { BOUNDARY_GRAY, MAP_SEAM } from "../../map/mapStyleScale";
import { paletteRamp, resampleRamp } from "../../map/palettes";
import { paramDefault } from "../../data/layerParamsSpec";
import {
  US_ADMIN_COLOR, US_ADMIN_LEVELS, US_DENSITY_BREAKS_BY_LEVEL, US_NOT_COVERED_COLOR, US_POP_KEY, US_POP_LEVELS, type UsAdminLevel, type UsPopLevel,
  US_HOUSING_METRICS, US_LEGIS_KEY, US_NIBRS_METRICS, US_PRESIDENT_METRICS, US_LEGIS_LEVELS, US_RISK_METRICS, US_BUSINESS_METRICS, US_LIVESTOCK_METRICS, US_SOCIO_METRICS, type UsCountyMetric,
} from "./usDataLayers";
import { useGbPmtilesLayers, type SourceSpec } from "../../hooks/intlPmtilesLayers";

/**
 * 美國第 0–1 波（2026-11-25）：行政邊界（州／郡）與人口密度（州／郡／普查區）。靜態 PMTiles、不訂閱時間。
 * 其餘 9 層重用菲律賓規格引擎（`usePhDataLayer`，規格在 `data/usDataLayers.ts`）。
 * - 行政界照台灣（map-layers L-5）：中性灰線、面透明度 0 只當點擊熱區；一次只顯示一個層級。
 * - 人口密度：序列色階依固定斷點分 6 級；沒有值畫灰色「未涵蓋」，不畫成 0。
 */
type Expr = unknown[];
type MapRef = React.RefObject<MapboxMap | null>;
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const opacityDefault = (key: string, fallback: number) => Number(paramDefault(key, `${key}Opacity`) ?? fallback);

function setPaint(map: MapboxMap, id: string, paint: Record<string, unknown>) {
  for (const [k, v] of Object.entries(paint)) map.setPaintProperty(id, k as any, v as any);
}

function levelSource(prefix: string, file: string, level: { value: string; srcMinzoom: number; srcMaxzoom: number }, loading: string, attribution: string): SourceSpec {
  return { id: `${prefix}-${level.value}`, file, minzoom: level.srcMinzoom, maxzoom: level.srcMaxzoom, attribution, loading };
}

// ═════════════════════════ 行政邊界 ═════════════════════════

export const US_ADMIN_KEY = "usAdminBoundaries";
/** layer id 寫成字面值（gisClickRegistry／lineFillTiers 的契約測試以字面值比對）；順序＝US_ADMIN_LEVELS。 */
export const US_ADMIN_LAYER_IDS = {
  state: { fill: "us-admin-state-fill", line: "us-admin-state-line" },
  county: { fill: "us-admin-county-fill", line: "us-admin-county-line" },
} as const;
const ADMIN_SOURCES = US_ADMIN_LEVELS.map((lv) => levelSource("us-admin", "us_admin_boundaries.pmtiles", lv, "美國行政邊界載入中", "U.S. Census Bureau, Cartographic Boundary Files 2025"));

function useAdminLevel(mapRef: MapRef, i: number, visible: boolean, opacity: number, isDark: boolean) {
  const level = US_ADMIN_LEVELS[i]!;
  const ids = US_ADMIN_LAYER_IDS[level.value];
  const color = BOUNDARY_GRAY[isDark ? "dark" : "light"];
  const def = opacityDefault(US_ADMIN_KEY, 0.85);
  const linePaint = () => ({
    ...hookLinePaint(US_ADMIN_KEY, ids.line, { "line-color": color, "line-opacity": clamp01(opacity), "line-width": 1 }, { "line-color": color, "line-opacity": def, "line-width": 1 }, isDark),
    "line-color": color,
  });
  useGbPmtilesLayers(mapRef, ADMIN_SOURCES[i]!, visible, () => [
    {
      id: ids.fill,
      layer: () => ({ id: ids.fill, type: "fill", source: ADMIN_SOURCES[i]!.id, "source-layer": level.value, minzoom: level.srcMinzoom,
        layout: { visibility: "none" }, paint: { "fill-color": US_ADMIN_COLOR, "fill-opacity": 0 } } as unknown as AnyLayer),
      update: () => {},
    },
    {
      id: ids.line,
      layer: () => ({ id: ids.line, type: "line", source: ADMIN_SOURCES[i]!.id, "source-layer": level.value, minzoom: level.srcMinzoom,
        layout: { visibility: "none", ...hookLineLayout(US_ADMIN_KEY, ids.line) }, paint: linePaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.line, linePaint()),
    },
  ], [opacity, isDark]);
}

/** `levelIdx`：US_ADMIN_LEVELS 順序（0 州、1 郡）；一次只顯示一層，popup 不會重複命中。 */
export function useUsAdminLayers(mapRef: MapRef, visible: boolean, opacity: number, levelIdx: number | undefined, isDark: boolean) {
  const level: UsAdminLevel = US_ADMIN_LEVELS[levelIdx ?? -1]?.value ?? "state";
  useAdminLevel(mapRef, 0, visible && level === "state", opacity, isDark);
  useAdminLevel(mapRef, 1, visible && level === "county", opacity, isDark);
}

// ═════════════════════════ 人口 ═════════════════════════

export const US_POP_LAYER_IDS = {
  state: { fill: "us-population-state-fill", line: "us-population-state-line" },
  county: { fill: "us-population-county-fill", line: "us-population-county-line" },
  tract: { fill: "us-population-tract-fill", line: "us-population-tract-line" },
} as const;
/** 6 級色（色盤庫暗／淡版重新取樣；圖例共用）。 */
export const usDensityColors = (isDark: boolean) => resampleRamp(paletteRamp("YlOrBr", isDark)!, 6);
/** 值欄位缺漏（沒有該屬性）→ 灰「未涵蓋」；其餘依斷點 step。 */
export function usDensityColorExpr(isDark: boolean, level: UsPopLevel = "state"): Expr {
  const colors = usDensityColors(isDark);
  const step: unknown[] = ["step", ["to-number", ["get", "density_per_km2"], 0], colors[0]];
  US_DENSITY_BREAKS_BY_LEVEL[level].forEach((b, i) => step.push(b, colors[i + 1]));
  return ["case", ["!", ["has", "density_per_km2"]], US_NOT_COVERED_COLOR, step];
}

function usePopLevel(mapRef: MapRef, i: number, visible: boolean, opacity: number, isDark: boolean) {
  const level = US_POP_LEVELS[i]!;
  const ids = US_POP_LAYER_IDS[level.value];
  const source = levelSource("us-population", "us_population.pmtiles", level, "美國人口載入中", "U.S. Census Bureau, ACS 2020–2024");
  const def = opacityDefault(US_POP_KEY, 0.7);
  const fillPaint = () => hookFillPaint(US_POP_KEY, ids.fill, { "fill-color": usDensityColorExpr(isDark, level.value), "fill-opacity": clamp01(opacity) },
    { "fill-color": usDensityColorExpr(isDark, level.value), "fill-opacity": def }, isDark);
  // 面之間的細縫（同級相鄰面不糊成一片）；底圖色、細線
  const seam = MAP_SEAM[isDark ? "dark" : "light"];
  const linePaint = () => hookLinePaint(US_POP_KEY, ids.line, { "line-color": seam, "line-width": 0.5, "line-opacity": clamp01(opacity) },
    { "line-color": seam, "line-width": 0.5, "line-opacity": def }, isDark);
  useGbPmtilesLayers(mapRef, source, visible, () => [
    {
      id: ids.fill,
      layer: () => ({ id: ids.fill, type: "fill", source: source.id, "source-layer": level.value, minzoom: level.srcMinzoom,
        layout: { visibility: "none" }, paint: fillPaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.fill, fillPaint()),
    },
    {
      id: ids.line,
      layer: () => ({ id: ids.line, type: "line", source: source.id, "source-layer": level.value, minzoom: level.srcMinzoom,
        layout: { visibility: "none", ...hookLineLayout(US_POP_KEY, ids.line) }, paint: linePaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.line, linePaint()),
    },
  ], [opacity, isDark]);
}

/** 人口預設 state（國家全覽 z3 就有圖磚，§3.8 V-1）；選項順序＝US_POP_LEVELS。 */
export function useUsPopulationLayers(mapRef: MapRef, visible: boolean, opacity: number, levelIdx: number | undefined, isDark: boolean) {
  const level: UsPopLevel = US_POP_LEVELS[levelIdx ?? -1]?.value ?? "state";
  usePopLevel(mapRef, 0, visible && level === "state", opacity, isDark);
  usePopLevel(mapRef, 1, visible && level === "county", opacity, isDark);
  usePopLevel(mapRef, 2, visible && level === "tract", opacity, isDark);
}

// ═════════════════════════ 郡指標（社經、住宅） ═════════════════════════

export const US_COUNTY_LAYER_IDS = {
  usCountySocioeconomic: { fill: "us-county-socio-fill", line: "us-county-socio-line" },
  usCountyHousing: { fill: "us-county-housing-fill", line: "us-county-housing-line" },
  usCountyRisk: { fill: "us-county-risk-fill", line: "us-county-risk-line" },
  usCountyBusiness: { fill: "us-county-business-fill", line: "us-county-business-line" },
  usCountyLivestock: { fill: "us-county-livestock-fill", line: "us-county-livestock-line" },
  usNibrsCounty: { fill: "us-nibrs-county-fill", line: "us-nibrs-county-line" },
  usPresident2024: { fill: "us-president-fill", line: "us-president-line" },
} as const;
export type UsCountyKey = keyof typeof US_COUNTY_LAYER_IDS;
const COUNTY_METRICS: Record<UsCountyKey, readonly UsCountyMetric[]> = { usCountySocioeconomic: US_SOCIO_METRICS, usCountyHousing: US_HOUSING_METRICS, usNibrsCounty: US_NIBRS_METRICS, usCountyRisk: US_RISK_METRICS, usCountyBusiness: US_BUSINESS_METRICS, usCountyLivestock: US_LIVESTOCK_METRICS, usPresident2024: US_PRESIDENT_METRICS };
/** 總統選舉：非「有資料」的郡加虛線框（無資料與部分未公開）。 */
const US_PRESIDENT_FLAG_ID = "us-president-flag";
const COUNTY_SOURCES = {
  usCountySocioeconomic: { id: "us-county-socio", file: "us_county_socioeconomic.pmtiles", minzoom: 3, maxzoom: 9, attribution: "U.S. Census Bureau ACS 2020–2024；USDA ERS；CDC/ATSDR SVI", loading: "美國郡社經指標載入中", sourceLayer: "county_socioeconomic" },
  usCountyHousing: { id: "us-county-housing", file: "us_county_housing.pmtiles", minzoom: 3, maxzoom: 9, attribution: "U.S. Census Bureau ACS／BPS；HUD；FHFA", loading: "美國郡住宅指標載入中", sourceLayer: "county_housing" },
  usCountyRisk: { id: "us-county-risk", file: "us_county_risk.pmtiles", minzoom: 3, maxzoom: 9, attribution: "FEMA National Risk Index；OpenFEMA", loading: "美國郡災害風險載入中", sourceLayer: "county_risk" },
  usCountyBusiness: { id: "us-county-business", file: "us_county_business.pmtiles", minzoom: 3, maxzoom: 9, attribution: "U.S. Census Bureau, County Business Patterns", loading: "美國郡事業單位載入中", sourceLayer: "county_business" },
  usCountyLivestock: { id: "us-county-livestock", file: "us_county_livestock.pmtiles", minzoom: 3, maxzoom: 9, attribution: "USDA National Agricultural Statistics Service", loading: "美國郡畜牧載入中", sourceLayer: "county_livestock" },
  usNibrsCounty: { id: "us-nibrs-county", file: "us_nibrs_county.pmtiles", minzoom: 3, maxzoom: 10, attribution: "FBI Crime Data Explorer, NIBRS 2024", loading: "美國各郡犯罪通報載入中", sourceLayer: "counties" },
  usPresident2024: { id: "us-president-2024", file: "us_president_2024_county.pmtiles", minzoom: 3, maxzoom: 9, attribution: "MIT Election Data and Science Lab；Federal Election Commission", loading: "美國 2024 總統選舉載入中", sourceLayer: "president_2024" },
} as const satisfies Record<string, SourceSpec & { sourceLayer: string }>;

/** 序列指標的色階（色盤庫暗／淡版重新取樣；正負值用紫橙雙向色盤）。圖例與地圖共用。 */
export function usMetricColors(metric: UsCountyMetric, isDark: boolean): string[] {
  if (metric.categories) return metric.categories.map((c) => c.color);
  if (metric.colors) return [...metric.colors];
  const n = metric.breaks!.length + 1;
  if (metric.palette === "PuOr") return ["#b35806", "#e08214", "#fdb863", "#b2abd2", "#8073ac", "#542788"].slice(0, n);
  return resampleRamp(paletteRamp(metric.palette!, isDark)!, n);
}

export function usMetricColorExpr(metric: UsCountyMetric, isDark: boolean): Expr {
  if (metric.categories) return ["match", ["to-string", ["get", metric.prop]], ...metric.categories.flatMap((c) => [c.value, c.color]), US_NOT_COVERED_COLOR];
  const colors = usMetricColors(metric, isDark);
  const step: unknown[] = ["step", ["to-number", ["get", metric.prop], 0], colors[0]];
  metric.breaks!.forEach((b, i) => step.push(b, colors[i + 1]));
  const missing: unknown[] = ["!", ["has", metric.prop]];
  return ["case", metric.gate ? ["any", missing, ["!=", ["get", metric.gate.prop], metric.gate.value]] : missing, US_NOT_COVERED_COLOR, step];
}

export function useUsCountyMetricLayer(mapRef: MapRef, key: UsCountyKey, visible: boolean, opacity: number, metricIdx: number | undefined, isDark: boolean) {
  const metrics = COUNTY_METRICS[key];
  const metric = metrics[metricIdx ?? 0] ?? metrics[0]!;
  const ids = US_COUNTY_LAYER_IDS[key];
  const source = COUNTY_SOURCES[key];
  const def = opacityDefault(key, 0.7);
  const fillPaint = () => hookFillPaint(key, ids.fill, { "fill-color": usMetricColorExpr(metric, isDark), "fill-opacity": clamp01(opacity) },
    { "fill-color": usMetricColorExpr(metric, isDark), "fill-opacity": def }, isDark);
  const seam = MAP_SEAM[isDark ? "dark" : "light"];
  const linePaint = () => hookLinePaint(key, ids.line, { "line-color": seam, "line-width": 0.5, "line-opacity": clamp01(opacity) },
    { "line-color": seam, "line-width": 0.5, "line-opacity": def }, isDark);
  const flagPaint = () => ({ "line-color": isDark ? "#e5e7eb" : "#374151", "line-width": 0.9, "line-opacity": clamp01(opacity), "line-dasharray": [2, 2] });
  useGbPmtilesLayers(mapRef, source, visible, () => [
    {
      id: ids.fill,
      layer: () => ({ id: ids.fill, type: "fill", source: source.id, "source-layer": source.sourceLayer, layout: { visibility: "none" }, paint: fillPaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.fill, fillPaint()),
    },
    {
      id: ids.line,
      layer: () => ({ id: ids.line, type: "line", source: source.id, "source-layer": source.sourceLayer, layout: { visibility: "none", ...hookLineLayout(key, ids.line) }, paint: linePaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.line, linePaint()),
    },
    ...(key === "usPresident2024" ? [{
      id: US_PRESIDENT_FLAG_ID,
      layer: () => ({ id: US_PRESIDENT_FLAG_ID, type: "line", source: source.id, "source-layer": source.sourceLayer, filter: ["!=", ["get", "status"], "有資料"], layout: { visibility: "none" }, paint: flagPaint() } as unknown as AnyLayer),
      update: (map: Parameters<typeof setPaint>[0]) => setPaint(map, US_PRESIDENT_FLAG_ID, flagPaint()),
    }] : []),
  ], [opacity, isDark, metric.value]);
}

// ═════════════════════════ 國會與州議會選區 ═════════════════════════

/** 順序＝US_LEGIS_LEVELS；layer id 寫字面值（gisClickRegistry 以此比對）。 */
export const US_LEGIS_LAYER_IDS = {
  congress: { fill: "us-legis-congress-fill", line: "us-legis-congress-line" },
  state_upper: { fill: "us-legis-upper-fill", line: "us-legis-upper-line" },
  state_lower: { fill: "us-legis-lower-fill", line: "us-legis-lower-line" },
} as const;
const LEGIS_SOURCES = US_LEGIS_LEVELS.map((lv) => ({ id: `us-legis-${lv.value}`, file: "us_legislative_districts.pmtiles", minzoom: 3, maxzoom: 10, attribution: "U.S. Census Bureau, TIGER/Line 2026", loading: "美國議會選區載入中" }));

function useLegisLevel(mapRef: MapRef, i: number, visible: boolean, opacity: number, isDark: boolean) {
  const level = US_LEGIS_LEVELS[i]!;
  const ids = US_LEGIS_LAYER_IDS[level.value];
  const source = LEGIS_SOURCES[i]!;
  const def = opacityDefault(US_LEGIS_KEY, 0.85);
  const width = ["interpolate", ["linear"], ["zoom"], 3, 0.6, 8, 1.6];
  const linePaint = () => ({
    ...hookLinePaint(US_LEGIS_KEY, ids.line, { "line-color": level.color, "line-opacity": clamp01(opacity), "line-width": width }, { "line-color": level.color, "line-opacity": def, "line-width": width }, isDark),
    "line-color": level.color,
  });
  useGbPmtilesLayers(mapRef, source, visible, () => [
    {
      id: ids.fill,
      layer: () => ({ id: ids.fill, type: "fill", source: source.id, "source-layer": level.value, layout: { visibility: "none" }, paint: { "fill-color": level.color, "fill-opacity": 0.06 * clamp01(opacity) } } as unknown as AnyLayer),
      update: (map) => map.setPaintProperty(ids.fill, "fill-opacity", 0.06 * clamp01(opacity)),
    },
    {
      id: ids.line,
      layer: () => ({ id: ids.line, type: "line", source: source.id, "source-layer": level.value, layout: { visibility: "none", ...hookLineLayout(US_LEGIS_KEY, ids.line) }, paint: linePaint() } as unknown as AnyLayer),
      update: (map) => setPaint(map, ids.line, linePaint()),
    },
  ], [opacity, isDark]);
}

export function useUsLegislativeLayers(mapRef: MapRef, visible: boolean, opacity: number, levelIdx: number | undefined, isDark: boolean) {
  const level = US_LEGIS_LEVELS[levelIdx ?? -1]?.value ?? "congress";
  useLegisLevel(mapRef, 0, visible && level === "congress", opacity, isDark);
  useLegisLevel(mapRef, 1, visible && level === "state_upper", opacity, isDark);
  useLegisLevel(mapRef, 2, visible && level === "state_lower", opacity, isDark);
}
