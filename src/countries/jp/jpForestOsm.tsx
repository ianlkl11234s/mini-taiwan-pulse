// 日本 OSM 森林分布（2026-12-01）：landuse=forest／natural=wood 面。規格在中性檔 data/osmForestShared.ts（日韓共用）。
// 只表示 OSM 有畫成森林的範圍；OSM 沒畫不等於沒有森林。不是官方森林簿；林野庁国有林範圍是另一層 jpNationalForests。
import type { FC } from "react";
import { Trees } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { osmForestSourceInfo } from "../../data/osmForestShared";
import { JP_FOREST_KEY as KEY, JP_FOREST_SPEC as SPEC } from "./jpForestOsmSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";


export const JP_FOREST_MANIFEST = {
  [KEY]: {
    key: KEY,
    country: "JP", section: { theme: "林業", group: "分區" },
    ...layerName({ zh: "森林分布（OSM）", alt: "Forest (OSM)" }),
    expandable: true,
    color: SPEC.color,
    icon: Trees,
    upstream: { status: "verified", datasets: [{ datasetId: "jp_forest_osm", confidence: "MED" }],
      processing: "Geofabrik PBF multipolygons，landuse=forest 或 natural=wood；tippecanoe z4–13 合併密集面；analytics pipelines/forestry/osm_forest_jp_kr/",
      note: "ODbL 1.0；© OpenStreetMap contributors；分析倉庫 DISPLAY_ONLY（覆蓋不完整、tag 混用、面重疊）" },
    dataClass: "D",
    source: { kind: "custom", note: "usePhDataLayer（森林規格）自建 mapbox-pmtiles source；source-layer=forest", staticAssets: [`./world/${SPEC.file}`] },
    legend: KEY,
    popup: KEY,
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: phText(SPEC.legendNotes[0]!),
    topics: ["日本", "森林", "林地", "樹林", "OSM", "土地覆蓋"],
  } satisfies LayerManifestEntry,
};
export const JP_FOREST_SOURCE_INFO = { [KEY]: osmForestSourceInfo(SPEC) };
export const JP_FOREST_PANELS: Record<typeof KEY, FC<{ props: Record<string, unknown> }>> = { [KEY]: makePhPanel(SPEC) };
export const JP_FOREST_HEADER_LABELS: Record<typeof KEY, string> = { [KEY]: "森林分布（OSM） Forest (OSM)" };
export const JP_FOREST_LEGENDS = [{ id: KEY, render: () => <PhSpecLegend spec={SPEC} /> }];
const ForestHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useJpForestOsmLayer");
  const p = useKeyOverlayParams(KEY);
  usePhDataLayer(deps.mapRef, SPEC, deps.layerVisibility[KEY], p[`${KEY}Opacity`] ?? SPEC.opacity ?? 0.8, 1, deps.isDarkTheme, p[`${KEY}CategoryMask`]);
  return null;
};
export const JP_FOREST_HOSTS: LayerHookEntry[] = [{ id: "useJpForestOsmLayer", keys: [KEY], Host: ForestHost }];
/** 全國鋪面：點擊排在本國面層段最後（不搶點、線與小面）。 */
export const JP_FOREST_CLICKS: GisLayerEntry[] = [{ layers: ["jp-forest-osm-fill"], type: KEY }];
