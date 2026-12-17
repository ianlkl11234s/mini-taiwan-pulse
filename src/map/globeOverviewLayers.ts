/**
 * 地球總覽（spec §5.47）的 Mapbox 圖層：國土上色（四級各一個 fill，好用 paint transition 淡入淡出）、細外框、小國圓點。
 * 不經 manifest（不是資料圖層、沒有圖例／popup／透明度滑桿）；插在資料圖層與底圖地名之下（`globeBeforeId`）。
 * 換底圖後由呼叫端在 `style.load` 重呼 `ensureGlobeLayers`。
 */
import type { FeatureCollection, MultiPolygon, Point } from "geojson";
import type { GeoJSONSource, Map as MapboxMap, PointLike } from "mapbox-gl";
import type { CountryCode } from "../constants/countries";
import { COLORS, LIGHT } from "../styles/designTokens";
import { GLOBE_OVERVIEW_MAX_ZOOM, GLOBE_TIER_FILL_OPACITY, globeBeforeId, globeLayersInOrder, type GlobeCountry } from "./globeOverviewModel";

export const GLOBE_SHAPES_SOURCE = "globe-overview-shapes";
export const GLOBE_DOTS_SOURCE = "globe-overview-dots";
const FILL_IDS = GLOBE_TIER_FILL_OPACITY.map((_, tier) => `globe-overview-fill-${tier}`);
const LINE_ID = "globe-overview-line";
const SELECTED_ID = "globe-overview-selected";
/** 未確認的海外領地（GLOBE-6）：只畫虛線外框，不上色、不可點 */
const UNKNOWN_ID = "globe-overview-unknown";
const DOT_ID = "globe-overview-dot";
export const GLOBE_LAYER_IDS: readonly string[] = [...FILL_IDS, LINE_ID, SELECTED_ID, UNKNOWN_ID, DOT_ID];
const OWN_IDS: ReadonlySet<string> = new Set(GLOBE_LAYER_IDS);

/** 外框與圓點描邊的不透明度、線寬、圓點半徑（固定值，不隨縮放；總覽只在 z<3 出現）。 */
const OUTLINE_OPACITY = 0.85;
const OUTLINE_WIDTH = 0.8;
/** 點開國家卡的那一國：外框加粗、改用最強文字色（第二階段） */
const SELECTED_WIDTH = 2;
const SELECTED_DOT_STROKE = 2.5;
/** 未確認領地的虛線（線寬倍數）與不透明度 */
const UNKNOWN_DASH = [2, 2];
const UNKNOWN_OPACITY = 0.7;
const DOT_RADIUS = 5;
const DOT_FILL_OPACITY = 0.72;
const FADE_MS = 250;

export type GlobeShapes = FeatureCollection<MultiPolygon, { code: CountryCode; territory?: string }>;

export interface GlobePaintState {
  countries: readonly GlobeCountry[];
  isDark: boolean;
  shown: boolean;
  reducedMotion: boolean;
  /** 國家卡打開中的國家（外框加粗）；沒有為 null */
  selected?: CountryCode | null;
  /** 不跟母國上色的海外領地 id（確定無資料＋未確認，`globeTerritoryStates`） */
  hiddenTerritories?: readonly string[];
  /** 未確認的海外領地 id：畫虛線外框 */
  unknownTerritories?: readonly string[];
}

const accent = (isDark: boolean) => (isDark ? COLORS.accent : LIGHT.accent);
const territoryOf = ["coalesce", ["get", "territory"], ""] as const;
/** 國碼在清單內、且不是被排除的海外領地（本土沒有 territory 屬性，視為空字串） */
const codesFilter = (codes: readonly string[], hidden: readonly string[] = []) =>
  ["all", ["in", ["get", "code"], ["literal", codes]], ["!", ["in", territoryOf, ["literal", hidden]]]] as const;
const territoriesFilter = (ids: readonly string[]) => ["in", territoryOf, ["literal", ids]] as const;

function dotsData(countries: readonly GlobeCountry[]): FeatureCollection<Point, { code: CountryCode }> {
  return {
    type: "FeatureCollection",
    features: countries.filter((c) => c.small).map((c) => ({ type: "Feature", properties: { code: c.code }, geometry: { type: "Point", coordinates: c.center } })),
  };
}

function styleLayers(map: MapboxMap) {
  try { return map.getStyle()?.layers ?? []; } catch { return []; }
}

/** 掛上 source／圖層（已存在就跳過）並套用目前狀態。樣式還沒好時回 false。 */
export function ensureGlobeLayers(map: MapboxMap, shapes: GlobeShapes, state: GlobePaintState): boolean {
  try { if (!map.isStyleLoaded()) return false; } catch { return false; }
  if (!map.getSource(GLOBE_SHAPES_SOURCE)) map.addSource(GLOBE_SHAPES_SOURCE, { type: "geojson", data: shapes, maxzoom: 4 });
  if (!map.getSource(GLOBE_DOTS_SOURCE)) map.addSource(GLOBE_DOTS_SOURCE, { type: "geojson", data: dotsData(state.countries) });
  const before = globeBeforeId(styleLayers(map), OWN_IDS);
  const common = { maxzoom: GLOBE_OVERVIEW_MAX_ZOOM } as const;
  FILL_IDS.forEach((id) => {
    if (!map.getLayer(id)) map.addLayer({ id, type: "fill", source: GLOBE_SHAPES_SOURCE, ...common, filter: codesFilter([]) as never, paint: { "fill-opacity": 0, "fill-antialias": false } }, before);
  });
  if (!map.getLayer(LINE_ID)) map.addLayer({ id: LINE_ID, type: "line", source: GLOBE_SHAPES_SOURCE, ...common, filter: codesFilter([]) as never, paint: { "line-opacity": 0, "line-width": OUTLINE_WIDTH } }, before);
  if (!map.getLayer(SELECTED_ID)) map.addLayer({ id: SELECTED_ID, type: "line", source: GLOBE_SHAPES_SOURCE, ...common, filter: codesFilter([]) as never, paint: { "line-opacity": 0, "line-width": SELECTED_WIDTH } }, before);
  if (!map.getLayer(UNKNOWN_ID)) map.addLayer({ id: UNKNOWN_ID, type: "line", source: GLOBE_SHAPES_SOURCE, ...common, filter: territoriesFilter([]) as never, paint: { "line-opacity": 0, "line-width": OUTLINE_WIDTH, "line-dasharray": UNKNOWN_DASH } }, before);
  if (!map.getLayer(DOT_ID)) map.addLayer({ id: DOT_ID, type: "circle", source: GLOBE_DOTS_SOURCE, ...common, paint: { "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-radius": DOT_RADIUS, "circle-stroke-width": 1, "circle-pitch-alignment": "map" } }, before);
  applyGlobePaint(map, state);
  return true;
}

/** 套用國家清單、配色、顯示與否（顯示切換走 paint transition 淡入淡出；減少動態時 0ms）。 */
export function applyGlobePaint(map: MapboxMap, { countries, isDark, shown, reducedMotion, selected = null, hiddenTerritories = [], unknownTerritories = [] }: GlobePaintState): void {
  if (!map.getLayer(LINE_ID)) return;
  const transition = { duration: reducedMotion ? 0 : FADE_MS, delay: 0 };
  const color = accent(isDark);
  FILL_IDS.forEach((id, tier) => {
    map.setFilter(id, codesFilter(countries.filter((c) => c.tier === tier).map((c) => c.code), hiddenTerritories) as never);
    map.setPaintProperty(id, "fill-color", color);
    map.setPaintProperty(id, "fill-opacity-transition", transition);
    map.setPaintProperty(id, "fill-opacity", shown ? GLOBE_TIER_FILL_OPACITY[tier]! : 0);
  });
  map.setFilter(LINE_ID, codesFilter(countries.map((c) => c.code), hiddenTerritories) as never);
  map.setPaintProperty(LINE_ID, "line-color", color);
  map.setPaintProperty(LINE_ID, "line-opacity-transition", transition);
  map.setPaintProperty(LINE_ID, "line-opacity", shown ? OUTLINE_OPACITY : 0);
  const strong = isDark ? COLORS.textStrong : LIGHT.textStrong;
  const selectedCodes = selected && countries.some((c) => c.code === selected) ? [selected] : [];
  if (map.getLayer(SELECTED_ID)) {
    map.setFilter(SELECTED_ID, codesFilter(selectedCodes, hiddenTerritories) as never);
    map.setPaintProperty(SELECTED_ID, "line-color", strong);
    map.setPaintProperty(SELECTED_ID, "line-opacity", shown ? 1 : 0);
  }
  if (map.getLayer(UNKNOWN_ID)) {
    map.setFilter(UNKNOWN_ID, territoriesFilter(unknownTerritories) as never);
    map.setPaintProperty(UNKNOWN_ID, "line-color", color);
    map.setPaintProperty(UNKNOWN_ID, "line-opacity-transition", transition);
    map.setPaintProperty(UNKNOWN_ID, "line-opacity", shown ? UNKNOWN_OPACITY : 0);
  }
  (map.getSource(GLOBE_DOTS_SOURCE) as GeoJSONSource | undefined)?.setData(dotsData(countries));
  map.setPaintProperty(DOT_ID, "circle-color", color);
  map.setPaintProperty(DOT_ID, "circle-stroke-color", selectedCodes.length
    ? ["case", ["==", ["get", "code"], selectedCodes[0]!], strong, isDark ? COLORS.textStrong : LIGHT.surfaceSolid]
    : isDark ? COLORS.textStrong : LIGHT.surfaceSolid);
  map.setPaintProperty(DOT_ID, "circle-stroke-width", selectedCodes.length ? ["case", ["==", ["get", "code"], selectedCodes[0]!], SELECTED_DOT_STROKE, 1] : 1);
  map.setPaintProperty(DOT_ID, "circle-opacity-transition", transition);
  map.setPaintProperty(DOT_ID, "circle-stroke-opacity-transition", transition);
  map.setPaintProperty(DOT_ID, "circle-opacity", shown ? DOT_FILL_OPACITY : 0);
  map.setPaintProperty(DOT_ID, "circle-stroke-opacity", shown ? OUTLINE_OPACITY : 0);
}

/** 之後才加上的資料圖層若插到總覽下面，把總覽搬回資料圖層與地名之下。 */
export function keepGlobeLayersBelowData(map: MapboxMap): void {
  if (!map.getLayer(LINE_ID)) return;
  const layers = styleLayers(map);
  const before = globeBeforeId(layers, OWN_IDS);
  if (globeLayersInOrder(layers, GLOBE_LAYER_IDS, before)) return;
  for (const id of GLOBE_LAYER_IDS) if (map.getLayer(id)) map.moveLayer(id, before);
}

export function globeLayersPresent(map: MapboxMap): boolean {
  try { return GLOBE_LAYER_IDS.every((id) => map.getLayer(id)); } catch { return false; }
}

export function removeGlobeLayers(map: MapboxMap): void {
  try {
    for (const id of [...GLOBE_LAYER_IDS].reverse()) if (map.getLayer(id)) map.removeLayer(id);
    for (const source of [GLOBE_DOTS_SOURCE, GLOBE_SHAPES_SOURCE]) if (map.getSource(source)) map.removeSource(source);
  } catch { /* 樣式重載中：圖層已不在 */ }
}

/**
 * 命中判定（第二階段點擊國家用）：畫面座標上的總覽國家，小國圓點優先；總覽沒顯示或沒點到回 null。
 * 只查總覽自己的圖層，不影響資料圖層的點擊。隱藏時圖層仍在（不透明度 0），呼叫端只在總覽顯示中才呼叫。
 */
export function globeCountryAt(map: MapboxMap, point: PointLike): CountryCode | null {
  const layers = [DOT_ID, ...FILL_IDS].filter((id) => map.getLayer(id));
  if (layers.length === 0) return null;
  const hit = map.queryRenderedFeatures(point, { layers })[0];
  const code = hit?.properties?.code;
  return typeof code === "string" ? (code as CountryCode) : null;
}
