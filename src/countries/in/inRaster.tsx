// 印度 raster 2 層：地形（色別標高＋山體陰影，Copernicus DEM GLO-90）、崩塌敏感度（ILSM）。PNG PMTiles，無 feature 屬性與 popup。
// 比照 countries/kh/khRaster.tsx（插在底圖第一個 symbol 下）。
import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { LegendNote, LegendTitle, SwatchSteps } from "../../components/legend/legendKit";
import { useLayerTitle } from "../../components/legend/intlSpecLegend";
import { useLocale } from "../../state/localeStore";
import { useGbPmtilesLayers, type SourceSpec } from "../../hooks/intlPmtilesLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import type { InRasterKey } from "./keys";

type MapRef = React.RefObject<MapboxMap | null>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

interface InRasterTile {
  file: string;
  sourceId: string;
  layerId: string;
  /** 相對圖層透明度的倍率（山體陰影疊在色別標高上要淡一點） */
  factor: number;
}
export interface InRasterSpec {
  key: InRasterKey;
  tiles: readonly InRasterTile[];
  minzoom: number;
  maxzoom: number;
  opacity: number;
  steps: readonly { color: string; label: L3 }[];
  notes: readonly L3[];
  sourceShort: string;
  loading: L3;
}
const num = (label: string): L3 => l3(label, label, label);
const COPERNICUS = "© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved (produced using Copernicus WorldDEM-90)";

export const IN_RASTER_SPECS: readonly InRasterSpec[] = [
  {
    key: "inTerrain", minzoom: 3, maxzoom: 9, opacity: 0.7,
    tiles: [
      { file: "in_terrain_relief.pmtiles", sourceId: "in-terrain-relief", layerId: "in-terrain-relief-raster", factor: 1 },
      { file: "in_terrain_hillshade.pmtiles", sourceId: "in-terrain-hillshade", layerId: "in-terrain-hillshade-raster", factor: 0.6 },
    ],
    steps: (["0", "100", "300", "600", "1,000", "2,000", "3,500", "5,000 m"] as const).map((label, i) => ({
      color: ["#4c8c54", "#78aa60", "#b0c470", "#dece84", "#caa062", "#a4764a", "#88685c", "#f0f0f0"][i]!, label: num(label),
    })),
    notes: [
      l3("色別標高（公尺）疊山體陰影；約 90 m 解析度，再放大時沿用最細一層", "Elevation tint (m) with hillshade; about 90 m resolution, the finest tiles are stretched when zoomed in further", "段彩標高（m）と陰影起伏。解像度約 90 m、さらに拡大すると最も細かいタイルを引き伸ばす"),
      l3("約 2010–2015 年取像的地表模型，含植被與建物高度，不可用於工程", "Surface model from imagery of about 2010–2015, includes vegetation and building heights; not for engineering use", "2010–2015 年頃取得の数値表層モデルで植生・建物の高さを含む。工事用には使えない"),
    ],
    sourceShort: COPERNICUS, loading: l3("印度地形載入中", "Loading India terrain", "インドの地形を読み込み中"),
  },
  {
    key: "inLandslide", minzoom: 3, maxzoom: 9, opacity: 0.75,
    tiles: [{ file: "in_landslide.pmtiles", sourceId: "in-landslide", layerId: "in-landslide-raster", factor: 1 }],
    steps: [
      { color: "#2c7bb6", label: l3("很低", "Very low", "非常に低い") }, { color: "#abd9e9", label: l3("低", "Low", "低い") }, { color: "#ffffbf", label: l3("中", "Medium", "中") },
      { color: "#fdae61", label: l3("高", "High", "高い") }, { color: "#d7191c", label: l3("很高", "Very high", "非常に高い") },
    ],
    notes: [
      l3("模型推估的敏感度，不是實際崩塌紀錄", "Modelled susceptibility, not a record of actual landslides", "モデルで推計した起こりやすさで、実際の崩壊記録ではない"),
      l3("2023 年版研究成果，不是印度地質調查局的官方圖", "A 2023 research product, not an official Geological Survey of India map", "2023 年版の研究成果で、インド地質調査所の公式図ではない"),
    ],
    sourceShort: "India Landslide Susceptibility Map ILSM (IIT Delhi, Zenodo 10.5281/zenodo.10085272), CC BY 4.0", loading: l3("印度崩塌敏感度載入中", "Loading India landslide susceptibility", "インドの地すべり危険度を読み込み中"),
  },
];
export const IN_RASTER_BY_KEY = Object.fromEntries(IN_RASTER_SPECS.map((s) => [s.key, s])) as Record<InRasterKey, InRasterSpec>;

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function useInRasterTile(mapRef: MapRef, spec: InRasterSpec, tile: InRasterTile, visible: boolean, opacity: number) {
  const value = clamp01(opacity * tile.factor);
  const source: SourceSpec = { id: tile.sourceId, file: tile.file, minzoom: spec.minzoom, maxzoom: spec.maxzoom, attribution: spec.sourceShort, loading: spec.loading.zh, raster: { tileSize: 256 } };
  useGbPmtilesLayers(mapRef, source, visible, () => [{
    id: tile.layerId,
    layer: () => ({
      id: tile.layerId, type: "raster", source: source.id, minzoom: spec.minzoom,
      layout: { visibility: "none" }, paint: { "raster-opacity": value, "raster-fade-duration": 0 },
    } as unknown as AnyLayer),
    update: (map) => map.setPaintProperty(tile.layerId, "raster-opacity", value),
    before: firstSymbolLayerId,
  }], [spec.key, opacity]);
}

export const InTerrainHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useInTerrainLayer");
  const spec = IN_RASTER_BY_KEY.inTerrain;
  const p = useKeyOverlayParams("inTerrain");
  const opacity = p.inTerrainOpacity ?? spec.opacity;
  useInRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.inTerrain, opacity);
  useInRasterTile(deps.mapRef, spec, spec.tiles[1]!, deps.layerVisibility.inTerrain, opacity);
  return null;
};

export const InLandslideHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useInLandslideLayer");
  const spec = IN_RASTER_BY_KEY.inLandslide;
  const p = useKeyOverlayParams("inLandslide");
  useInRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.inLandslide, p.inLandslideOpacity ?? spec.opacity);
  return null;
};

export function InRasterLegend({ layerKey }: { layerKey: InRasterKey }) {
  const { locale } = useLocale();
  const spec = IN_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => pickL3(x.label, locale))} />
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
