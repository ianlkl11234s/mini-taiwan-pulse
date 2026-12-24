// 東南亞網格批 Host（2026-12-24）：單選下拉向量層與地形 raster 層。本檔不得 import 任何國家模組。
import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { useGbPmtilesLayers, type SourceSpec } from "./intlPmtilesLayers";
import { usePhDataLayer } from "./intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../layers/layerHostDeps";
import { useKeyOverlayParams } from "../layers/layerParamsAccess";
import { SEA_GRID_BY_KEY, SEA_RASTER_BY_KEY, seaGridIdxName, seaGridOption, type SeaRasterSpec } from "../data/seaGridSpecs";

type MapRef = React.RefObject<MapboxMap | null>;
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** 有單選下拉的向量層（地表溫度時段、行動網路業者與世代、淹水期別）。 */
export function makeSeaGridSelectHost(key: string): LayerHostComponent {
  const spec = SEA_GRID_BY_KEY[key]!;
  const SeaGridHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(`use${key[0]!.toUpperCase()}${key.slice(1)}Layer`);
    const p = useKeyOverlayParams(key);
    const option = seaGridOption(spec, p[seaGridIdxName(key)]);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key as keyof typeof deps.layerVisibility], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, 1, deps.isDarkTheme, undefined, option.filter);
    return null;
  };
  return SeaGridHost;
}

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function useSeaRasterLayer(mapRef: MapRef, spec: SeaRasterSpec, visible: boolean, opacity: number) {
  const source: SourceSpec = { id: spec.sourceId, file: spec.file, minzoom: spec.minzoom, maxzoom: spec.maxzoom, attribution: spec.sourceShort, loading: spec.loading.zh, raster: { tileSize: 256 } };
  useGbPmtilesLayers(mapRef, source, visible, () => [{
    id: spec.layerId,
    layer: () => ({
      id: spec.layerId, type: "raster", source: source.id, minzoom: spec.minzoom,
      layout: { visibility: "none" }, paint: { "raster-opacity": clamp01(opacity), "raster-fade-duration": 0 },
    } as unknown as AnyLayer),
    update: (map) => map.setPaintProperty(spec.layerId, "raster-opacity", clamp01(opacity)),
    before: firstSymbolLayerId,
  }], [spec.key, opacity]);
}

/** 山體陰影、色別標高（PNG PMTiles，無 feature 屬性與 popup）；比照 countries/kh/khRaster。 */
export function makeSeaRasterHost(key: string): LayerHostComponent {
  const spec = SEA_RASTER_BY_KEY[key]!;
  const SeaRasterHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(`use${key[0]!.toUpperCase()}${key.slice(1)}Layer`);
    const p = useKeyOverlayParams(key);
    useSeaRasterLayer(deps.mapRef, spec, deps.layerVisibility[key as keyof typeof deps.layerVisibility], p[`${key}Opacity`] ?? spec.opacity);
    return null;
  };
  return SeaRasterHost;
}
