// 印度 raster 4 層：土壤（SoilGrids pH／有機碳切換）、海溫熱壓（NOAA CRW）、地形（色別標高＋山體陰影，Copernicus DEM GLO-90）、崩塌敏感度（ILSM）。PNG PMTiles，無 feature 屬性與 popup。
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
  /** 第二個指標的色階（有切換的圖層） */
  altSteps?: readonly { color: string; label: L3 }[];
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
  {
    key: "inMarineHeat", minzoom: 3, maxzoom: 6, opacity: 0.75,
    tiles: [{ file: "in_marine_heat.pmtiles", sourceId: "in-marine-heat", layerId: "in-marine-heat-raster", factor: 1 }],
    steps: [
      { color: "#dbe9f6", label: num("0") }, { color: "#fee08b", label: num("<4") }, { color: "#fdae61", label: num("4–8") },
      { color: "#d73027", label: num("8–12") }, { color: "#7f0026", label: num("≥12") },
    ],
    notes: [
      l3("2025 年最大值；單位是累積熱壓週數（°C·週），4 以上珊瑚可能白化、8 以上嚴重白化", "Maximum for 2025, in degree heating weeks (°C-weeks): coral bleaching is possible from 4 and severe from 8", "2025 年の最大値。単位は積算高水温（°C・週）で、4 以上は白化の可能性、8 以上は深刻な白化"),
      l3("衛星海溫推算的熱壓指標，不是實際白化觀測；只畫印度專屬經濟海域，不代表任何立場", "A heat stress index from satellite sea temperature, not observed bleaching; only India's exclusive economic zone is drawn and it implies no position", "衛星海面水温から算出した指標で、実際の白化観測ではない。インドの排他的経済水域のみを描き、いかなる立場も示さない"),
    ],
    sourceShort: "NOAA Coral Reef Watch v3.1", loading: l3("印度海溫熱壓載入中", "Loading India marine heat stress", "インドの海水温ストレスを読み込み中"),
  },
  {
    key: "inSoil", minzoom: 3, maxzoom: 7, opacity: 0.75,
    tiles: [
      { file: "in_soil_ph.pmtiles", sourceId: "in-soil-ph", layerId: "in-soil-ph-raster", factor: 1 },
      { file: "in_soil_soc.pmtiles", sourceId: "in-soil-soc", layerId: "in-soil-soc-raster", factor: 1 },
    ],
    steps: [
      { color: "#d7191c", label: num("<5.5") }, { color: "#fdae61", label: num("5.5–6.5") }, { color: "#ffffbf", label: num("6.5–7.3") },
      { color: "#74add1", label: num("7.3–8.5") }, { color: "#313695", label: num("≥8.5") },
    ],
    altSteps: [
      { color: "#f6e8c3", label: num("<8") }, { color: "#dfc27d", label: num("8–12") }, { color: "#bf812d", label: num("12–18") },
      { color: "#8c510a", label: num("18–30") }, { color: "#543005", label: num("≥30 g/kg") },
    ],
    notes: [
      l3("模型推估（SoilGrids），不是土壤調查或土壤健康卡實測", "Model estimates (SoilGrids), not soil survey or Soil Health Card measurements", "モデル推計（SoilGrids）で、土壌調査や土壌健康カードの実測値ではない"),
      l3("表層 0–5 公分、約 1 公里解析度；在面板的「指標」切換酸鹼值 pH 與有機碳", "Topsoil 0–5 cm at about 1 km; switch between pH and organic carbon with “Variable” in the panel", "表層 0–5 cm、解像度約 1 km。パネルの「指標」で pH と有機炭素を切り替える"),
    ],
    sourceShort: "SoilGrids 2.0 (ISRIC), CC BY 4.0", loading: l3("印度土壤載入中", "Loading India soil", "インドの土壌を読み込み中"),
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

export const InMarineHeatHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useInMarineHeatLayer");
  const spec = IN_RASTER_BY_KEY.inMarineHeat;
  const p = useKeyOverlayParams("inMarineHeat");
  useInRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.inMarineHeat, p.inMarineHeatOpacity ?? spec.opacity);
  return null;
};

export const InSoilHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useInSoilLayer");
  const spec = IN_RASTER_BY_KEY.inSoil;
  const p = useKeyOverlayParams("inSoil");
  const opacity = p.inSoilOpacity ?? spec.opacity;
  const soc = (p.inSoilVariableIdx ?? 0) === 1;
  useInRasterTile(deps.mapRef, spec, spec.tiles[0]!, deps.layerVisibility.inSoil && !soc, opacity);
  useInRasterTile(deps.mapRef, spec, spec.tiles[1]!, deps.layerVisibility.inSoil && soc, opacity);
  return null;
};

export function InRasterLegend({ layerKey }: { layerKey: InRasterKey }) {
  const { locale } = useLocale();
  const spec = IN_RASTER_BY_KEY[layerKey];
  const title = useLayerTitle(layerKey);
  const p = useKeyOverlayParams(layerKey);
  const alt = spec.altSteps && (p[`${layerKey}VariableIdx`] ?? 0) === 1;
  const steps = alt ? spec.altSteps! : spec.steps;
  const subtitle = spec.altSteps ? pickL3(alt ? l3("表土有機碳（g/kg）", "Topsoil organic carbon (g/kg)", "表土の有機炭素（g/kg）") : l3("表土酸鹼值 pH", "Topsoil pH", "表土の pH"), locale) : null;
  return <div>
    <LegendTitle zh={title} />
    {subtitle && <LegendNote>{subtitle}</LegendNote>}
    <SwatchSteps colors={steps.map((x) => x.color)} breaks={steps.map((x) => pickL3(x.label, locale))} />
    {spec.notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
    <LegendNote>{spec.sourceShort}</LegendNote>
  </div>;
}
