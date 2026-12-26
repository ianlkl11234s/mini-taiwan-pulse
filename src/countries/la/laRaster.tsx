// 寮國 raster 1 層：地形（色別標高＋山體陰影，Copernicus DEM GLO-90）。PNG PMTiles，無 feature 屬性與 popup。
// 比照 countries/in/inRaster.tsx（插在底圖第一個 symbol 下）。
import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { LegendNote, LegendTitle, SwatchSteps } from "../../components/legend/legendKit";
import { useLayerTitle } from "../../components/legend/intlSpecLegend";
import { useLocale } from "../../state/localeStore";
import { useGbPmtilesLayers, type SourceSpec } from "../../hooks/intlPmtilesLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import type { LaRasterKey } from "./keys";

type MapRef = React.RefObject<MapboxMap | null>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

interface LaRasterTile {
  file: string;
  sourceId: string;
  layerId: string;
  /** 相對圖層透明度的倍率（山體陰影疊在色別標高上要淡一點） */
  factor: number;
}
export interface LaRasterSpec {
  key: LaRasterKey;
  tiles: readonly LaRasterTile[];
  minzoom: number;
  maxzoom: number;
  opacity: number;
  steps: readonly { color: string; label: L3 }[];
  notes: readonly L3[];
  sourceShort: string;
  loading: L3;
}
const num = (label: string): L3 => l3(label, label, label);
const COPERNICUS = "© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved (Copernicus DEM GLO-90)";

export const LA_RASTER_SPECS: readonly LaRasterSpec[] = [
  {
    key: "laTerrain", minzoom: 5, maxzoom: 10, opacity: 0.7,
    tiles: [
      { file: "la_terrain_relief.pmtiles", sourceId: "la-terrain-relief", layerId: "la-terrain-relief-raster", factor: 1 },
      { file: "la_terrain_hillshade.pmtiles", sourceId: "la-terrain-hillshade", layerId: "la-terrain-hillshade-raster", factor: 0.6 },
    ],
    steps: (["0", "100", "300", "600", "1,000", "1,500", "2,000", "2,800 m"] as const).map((label, i) => ({
      color: ["#4c8c54", "#78aa60", "#b0c470", "#dece84", "#caa062", "#a4764a", "#88685c", "#f5f5f5"][i]!, label: num(label),
    })),
    notes: [
      l3("色別標高（公尺）疊山體陰影；約 90 m 解析度，再放大時沿用最細一層", "Elevation tint (m) with hillshade; about 90 m resolution, the finest tiles are stretched when zoomed in further", "段彩標高（m）と陰影起伏。解像度約 90 m、さらに拡大すると最も細かいタイルを引き伸ばす"),
      l3("約 2011–2015 年取像的地表模型，含植被與建物高度，不可用於工程", "Surface model from imagery of about 2011–2015, includes vegetation and building heights; not for engineering use", "2011–2015 年頃取得の数値表層モデルで植生・建物の高さを含む。工事用には使えない"),
    ],
    sourceShort: COPERNICUS, loading: l3("寮國地形載入中", "Loading Laos terrain", "ラオスの地形を読み込み中"),
  },
];
export const LA_RASTER_BY_KEY = Object.fromEntries(LA_RASTER_SPECS.map((s) => [s.key, s])) as Record<LaRasterKey, LaRasterSpec>;

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function useLaRasterTile(mapRef: MapRef, spec: LaRasterSpec, tile: LaRasterTile, visible: boolean, opacity: number) {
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

export const LaTerrainHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useLaTerrainLayer");
  const spec = LA_RASTER_BY_KEY.laTerrain;
  const p = useKeyOverlayParams("laTerrain");
  const opacity = p.laTerrainOpacity ?? spec.opacity;
  useLaRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.laTerrain, opacity);
  useLaRasterTile(deps.mapRef, spec, spec.tiles[1]!, deps.layerVisibility.laTerrain, opacity);
  return null;
};

export function LaRasterLegend({ layerKey }: { layerKey: LaRasterKey }) {
  const { locale } = useLocale();
  const spec = LA_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => pickL3(x.label, locale))} />
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
