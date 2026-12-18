// 柬埔寨 raster 2 層（山體陰影、色別標高；Copernicus DEM GLO-90，PNG PMTiles，無 feature 屬性與 popup）。
// 比照 vn/useVnLayers.ts 的 useVnRasterLayer（插在底圖第一個 symbol 下、地球儀走 pmtilesRasterCustomSource）。
import type { AnyLayer, Map as MapboxMap } from "mapbox-gl";
import { LegendNote, LegendTitle, SwatchGradient, SwatchSteps } from "../../components/legend/legendKit";
import { useLayerTitle } from "../../components/legend/intlSpecLegend";
import { useLocale } from "../../state/localeStore";
import { useGbPmtilesLayers, type SourceSpec } from "../../hooks/intlPmtilesLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import type { KhRasterKey } from "./keys";

type MapRef = React.RefObject<MapboxMap | null>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export interface KhRasterSpec {
  key: KhRasterKey;
  file: string;
  sourceId: string;
  layerId: string;
  minzoom: number;
  maxzoom: number;
  opacity: number;
  /** 圖例色帶（由 color-relief ramp 抄錄）；省略＝無色階（山體陰影） */
  steps?: readonly { color: string; label: string }[];
  notes: readonly L3[];
  sourceShort: string;
  loading: string;
}

export const KH_RASTER_SPECS: readonly KhRasterSpec[] = [
  {
    key: "khTerrainHillshade", file: "kh_terrain_hillshade.pmtiles", sourceId: "kh-terrain-hillshade", layerId: "kh-terrain-hillshade-raster", minzoom: 6, maxzoom: 10, opacity: 0.5,
    notes: [l3("Copernicus DEM GLO-90（約 90 m，數值地表模型 DSM）山體陰影；只保留柬埔寨陸域，再放大時沿用最細一層；2021 版，約 2011–2015 年取像", "Copernicus DEM GLO-90 (about 90 m, digital surface model) hillshade; Cambodian land only; the finest tiles are stretched when zoomed in further; 2021 release, imagery from about 2011–2015", "Copernicus DEM GLO-90（約 90 m、数値表層モデル）の陰影起伏。カンボジア陸域のみ、さらに拡大すると最も細かいタイルを引き伸ばして表示。2021 年版、2011–2015 年頃の取得")],
    sourceShort: "© DLR／Airbus，Copernicus DEM GLO-90（ESA／EU，AWS Open Data）", loading: "柬埔寨山體陰影載入中",
  },
  {
    key: "khTerrainRelief", file: "kh_terrain_relief.pmtiles", sourceId: "kh-terrain-relief", layerId: "kh-terrain-relief-raster", minzoom: 6, maxzoom: 10, opacity: 0.6,
    steps: [
      { color: "#4c8c54", label: "0" }, { color: "#78aa60", label: "100" }, { color: "#b0c470", label: "300" }, { color: "#dece84", label: "600" },
      { color: "#caa062", label: "1,000" }, { color: "#a4764a", label: "1,500" }, { color: "#f5f5f5", label: "1,813 m" },
    ],
    notes: [l3("色別標高（m）；≤0 m 透明；只保留柬埔寨陸域；2021 版 DSM，含植被與建物高度", "Elevation tint (m); ≤0 m transparent; Cambodian land only; 2021 release DSM, includes vegetation and building heights", "段彩標高（m）。0 m 以下は透明、カンボジア陸域のみ。2021 年版 DSM で植生・建物の高さを含む")],
    sourceShort: "© DLR／Airbus，Copernicus DEM GLO-90（ESA／EU，AWS Open Data）", loading: "柬埔寨色別標高載入中",
  },
];
export const KH_RASTER_BY_KEY = Object.fromEntries(KH_RASTER_SPECS.map((s) => [s.key, s])) as Record<KhRasterKey, KhRasterSpec>;

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

export function useKhRasterLayer(mapRef: MapRef, spec: KhRasterSpec, visible: boolean, opacity: number) {
  const source: SourceSpec = { id: spec.sourceId, file: spec.file, minzoom: spec.minzoom, maxzoom: spec.maxzoom, attribution: spec.sourceShort, loading: spec.loading, raster: { tileSize: 256 } };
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

export function makeKhRasterHost(key: KhRasterKey): LayerHostComponent {
  const spec = KH_RASTER_BY_KEY[key];
  const KhRasterHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(`useKh${key.slice(2)}Layer`);
    const p = useKeyOverlayParams(key);
    useKhRasterLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity);
    return null;
  };
  return KhRasterHost;
}

/** 山體陰影畫明暗漸層，色別標高照 color-relief 色帶分段；來源行放資料日期與署名。 */
export function KhRasterLegend({ layerKey }: { layerKey: KhRasterKey }) {
  const { locale } = useLocale();
  const spec = KH_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  return <div>
    <LegendTitle zh={title} />
    {spec.steps
      ? <SwatchSteps colors={spec.steps.map((x) => x.color)} breaks={spec.steps.map((x) => x.label)} />
      : <SwatchGradient gradient="linear-gradient(90deg, #000000, #ffffff)" labels={[pickL3({ zh: "背光坡", en: "Shaded", ja: "陰" }, locale), pickL3({ zh: "向光坡", en: "Lit", ja: "陽" }, locale)]} />}
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
