// 澳門 raster 1 層：地形（色別標高＋山體陰影，Copernicus DEM GLO-30）。PNG PMTiles，無 feature 屬性與 popup。
// 比照 countries/la/laRaster.tsx（插在底圖第一個 symbol 下），圖磚走站主限定 owner-data。
import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { LegendNote, LegendTitle, SwatchSteps } from "../../components/legend/legendKit";
import { useLayerTitle } from "../../components/legend/intlSpecLegend";
import { useLocale } from "../../state/localeStore";
import { useGbPmtilesLayers, type PrivatePmtilesSource, type SourceSpec } from "../../hooks/intlPmtilesLayers";
import { useOwnerPmtilesSource, useOwnerRevokeCleanup } from "../../hooks/useOwnerPmtilesAccess";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import { moAsset } from "./moDataLayers";
import type { OwnerDataAssetName } from "../../data/ownerDataAssets";
import type { MoRasterKey } from "./keys";

type MapRef = React.RefObject<MapboxMap | null>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

interface MoRasterTile {
  file: string;
  sourceId: string;
  layerId: string;
  /** 相對圖層透明度的倍率（山體陰影疊在色別標高上要淡一點） */
  factor: number;
}
export interface MoRasterSpec {
  key: MoRasterKey;
  tiles: readonly MoRasterTile[];
  minzoom: number;
  maxzoom: number;
  opacity: number;
  steps: readonly { color: string; label: L3 }[];
  notes: readonly L3[];
  sourceShort: string;
  loading: L3;
}
const num = (label: string): L3 => l3(label, label, label);
const COPERNICUS = "© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved (Copernicus DEM GLO-30)";

export const MO_RASTER_SPECS: readonly MoRasterSpec[] = [
  {
    key: "moTerrain", minzoom: 9, maxzoom: 12, opacity: 0.6,
    tiles: [
      { file: "mo_terrain_relief.pmtiles", sourceId: "mo-terrain-relief", layerId: "mo-terrain-relief-raster", factor: 1 },
      { file: "mo_terrain_hillshade.pmtiles", sourceId: "mo-terrain-hillshade", layerId: "mo-terrain-hillshade-raster", factor: 0.6 },
    ],
    // 色階照 pipelines/base_map/mo/terrain/07_export.py 的 COLOR_RAMP
    steps: (["1", "10", "30", "60", "100", "140", "175 m"] as const).map((label, i) => ({
      color: ["#4c8c54", "#78aa60", "#b0c470", "#dece84", "#caa062", "#a4764a", "#88685c"][i]!, label: num(label),
    })),
    notes: [
      l3("色別標高（公尺）疊山體陰影；約 30 m 解析度，再放大時沿用最細一層", "Elevation tint (m) with hillshade; about 30 m resolution, the finest tiles are stretched when zoomed in further", "段彩標高（m）と陰影起伏。解像度約 30 m、さらに拡大すると最も細かいタイルを引き伸ばす"),
      l3("地表模型，含建物與樹冠高度，澳門建物密集處起伏不是地形", "Surface model including buildings and tree canopy; in dense areas the relief is not the ground itself", "建物と樹冠を含む表層モデル。市街地の起伏は地形そのものではない"),
    ],
    sourceShort: COPERNICUS, loading: l3("澳門地形載入中", "Loading Macau terrain", "マカオの地形を読み込み中"),
  },
];
export const MO_RASTER_BY_KEY = Object.fromEntries(MO_RASTER_SPECS.map((s) => [s.key, s])) as Record<MoRasterKey, MoRasterSpec>;

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function useMoRasterTile(mapRef: MapRef, spec: MoRasterSpec, tile: MoRasterTile, active: boolean, opacity: number) {
  const value = clamp01(opacity * tile.factor);
  const priv: PrivatePmtilesSource | null = useOwnerPmtilesSource(moAsset(tile.file) as OwnerDataAssetName, active);
  const source: SourceSpec = { id: tile.sourceId, file: tile.file, minzoom: spec.minzoom, maxzoom: spec.maxzoom, attribution: spec.sourceShort, loading: spec.loading.zh, raster: { tileSize: 256 }, ...(priv ? { private: priv } : {}) };
  useGbPmtilesLayers(mapRef, source, active && !!priv, () => [{
    id: tile.layerId,
    layer: () => ({
      id: tile.layerId, type: "raster", source: source.id, minzoom: spec.minzoom,
      layout: { visibility: "none" }, paint: { "raster-opacity": value, "raster-fade-duration": 0 },
    } as unknown as AnyLayer),
    update: (map) => map.setPaintProperty(tile.layerId, "raster-opacity", value),
    before: firstSymbolLayerId,
  }], [spec.key, opacity]);
  useOwnerRevokeCleanup(mapRef, !!priv, [tile.layerId], [tile.sourceId]);
}

export const MoTerrainHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useMoTerrainLayer");
  const spec = MO_RASTER_BY_KEY.moTerrain;
  const p = useKeyOverlayParams("moTerrain");
  const opacity = p.moTerrainOpacity ?? spec.opacity;
  useMoRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.moTerrain, opacity);
  useMoRasterTile(deps.mapRef, spec, spec.tiles[1]!, deps.layerVisibility.moTerrain, opacity);
  return null;
};

export function MoRasterLegend({ layerKey }: { layerKey: MoRasterKey }) {
  const { locale } = useLocale();
  const spec = MO_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => pickL3(x.label, locale))} />
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
