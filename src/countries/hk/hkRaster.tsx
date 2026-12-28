// 香港 raster 1 層：地形（色別標高＋山體陰影，地政總署 5 m DTM）。PNG PMTiles，無 feature 屬性與 popup。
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
import { hkAsset } from "./hkDataLayers";
import type { OwnerDataAssetName } from "../../data/ownerDataAssets";
import type { HkRasterKey } from "./keys";

type MapRef = React.RefObject<MapboxMap | null>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

interface HkRasterTile {
  file: string;
  sourceId: string;
  layerId: string;
  /** 相對圖層透明度的倍率（山體陰影疊在色別標高上要淡一點） */
  factor: number;
}
export interface HkRasterSpec {
  key: HkRasterKey;
  tiles: readonly HkRasterTile[];
  minzoom: number;
  maxzoom: number;
  opacity: number;
  steps: readonly { color: string; label: L3 }[];
  notes: readonly L3[];
  sourceShort: string;
  loading: L3;
}
const num = (label: string): L3 => l3(label, label, label);
const LANDSD = "Hong Kong Lands Department (DTM 5 m)";

export const HK_RASTER_SPECS: readonly HkRasterSpec[] = [
  {
    key: "hkTerrain", minzoom: 8, maxzoom: 13, opacity: 0.6,
    tiles: [
      { file: "hk_terrain_relief.pmtiles", sourceId: "hk-terrain-relief", layerId: "hk-terrain-relief-raster", factor: 1 },
      { file: "hk_terrain_hillshade.pmtiles", sourceId: "hk-terrain-hillshade", layerId: "hk-terrain-hillshade-raster", factor: 0.6 },
    ],
    // 色階照 pipelines/base_map/hk/terrain/07_export.py 的 RAMP
    steps: (["-20", "20", "80", "180", "320", "500", "700", "960 m"] as const).map((label, i) => ({
      color: ["#4c8c54", "#78aa60", "#b0c470", "#dece84", "#caa062", "#a4764a", "#88685c", "#e8e4e0"][i]!, label: num(label),
    })),
    notes: [
      l3("色別標高（公尺，HKPD）疊山體陰影；地政總署 5 m 地形模型，放到很近時沿用最細一層影像", "Elevation tint (m above HKPD) with hillshade; Lands Department 5 m terrain model, the finest tiles are reused at close zoom", "段彩標高（m、HKPD）と陰影起伏。地政総署の 5 m 地形モデル、近距離では最細タイルを拡大表示"),
    ],
    sourceShort: LANDSD, loading: l3("香港地形載入中", "Loading Hong Kong terrain", "香港の地形を読み込み中"),
  },
];
export const HK_RASTER_BY_KEY = Object.fromEntries(HK_RASTER_SPECS.map((s) => [s.key, s])) as Record<HkRasterKey, HkRasterSpec>;

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function useHkRasterTile(mapRef: MapRef, spec: HkRasterSpec, tile: HkRasterTile, active: boolean, opacity: number) {
  const value = clamp01(opacity * tile.factor);
  const priv: PrivatePmtilesSource | null = useOwnerPmtilesSource(hkAsset(tile.file) as OwnerDataAssetName, active);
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

export const HkTerrainHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useHkTerrainLayer");
  const spec = HK_RASTER_BY_KEY.hkTerrain;
  const p = useKeyOverlayParams("hkTerrain");
  const opacity = p.hkTerrainOpacity ?? spec.opacity;
  useHkRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.hkTerrain, opacity);
  useHkRasterTile(deps.mapRef, spec, spec.tiles[1]!, deps.layerVisibility.hkTerrain, opacity);
  return null;
};

export function HkRasterLegend({ layerKey }: { layerKey: HkRasterKey }) {
  const { locale } = useLocale();
  const spec = HK_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => pickL3(x.label, locale))} />
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
