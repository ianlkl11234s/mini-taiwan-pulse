// 日本補洞（2026-12-14）：同概念次要來源 10 層的 manifest、Host、圖例、popup、點擊登記。
// 規格、筆數與圖例文字在 jpFillSpecs.ts；津波、高潮兩張官方圖磚走 useJpGsiTerrainLayers.ts（外部 raster，無 popup）。
import type { FC } from "react";
import { Anchor, Bike, Bus, BusFront, Construction, LandPlot, LampWallDown, Mountain, Ship, TriangleAlert, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type L3, type PhLayerSpec } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { JP_FILL_SPECS } from "./jpFillSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { JpFillKey } from "./keys";

interface Meta { zh: string; alt: string; icon: LucideIcon; theme: string; group: string; dataset: string; topics: string[]; processing: string }
const PIPE = "analytics pipelines/base_map/jp/build_fill.py";
const META: Record<JpFillKey, Meta> = {
  jpPortsGsi: { zh: "港灣與漁港", alt: "Ports (GSI map)", icon: Anchor, theme: "交通", group: "樞紐節點", dataset: "jp_ports_gsi", topics: ["日本", "港口", "港灣", "漁港", "航運"],
    processing: "国土地理院最適化ベクトルタイル z12 的港灣（6361）、漁港（6362）記號，配 1.5 km 內最近的同類註記當名稱" },
  jpPortBerths: { zh: "港灣碼頭設施", alt: "Port Berths", icon: Construction, theme: "交通", group: "樞紐節點", dataset: "jp_port_berths", topics: ["日本", "港口", "碼頭", "岸壁", "基礎設施"],
    processing: "国土交通データプラットフォーム ipf0401（39 縣 GeoJSON）合併；同一設施重複列的岸壁合成一處，點檢結果取最差；水深取絕對值" },
  jpNavMarks: { zh: "燈塔與航路標識", alt: "Lighthouses & Nav Marks", icon: LampWallDown, theme: "交通", group: "樞紐節點", dataset: "jp_nav_marks", topics: ["日本", "燈塔", "浮標", "航路標識", "航運"],
    processing: "国土交通データプラットフォーム ipf0901（39 縣 GeoJSON）合併" },
  jpFerryOsm: { zh: "渡輪航線與碼頭（OSM）", alt: "Ferry Routes (OSM)", icon: Ship, theme: "交通", group: "路網", dataset: "jp_ferry_osm", topics: ["日本", "渡輪", "航線", "離島", "OSM"],
    processing: "Geofabrik PBF 的 route=ferry 線段與 amenity=ferry_terminal 節點；relation 與面未抽" },
  jpBusRoutes: { zh: "巴士路線", alt: "Bus Routes", icon: BusFront, theme: "交通", group: "路網", dataset: "jp_bus_routes", topics: ["日本", "巴士", "公車", "路線", "社區巴士", "大眾運輸"],
    processing: "国土数値情報 N07（2022 年度）353,453 段，以不分方向的相同線形合併，業者取聯集" },
  jpSharedBikes: { zh: "共享單車站", alt: "Bike Share", icon: Bike, theme: "交通", group: "場站", dataset: "jp_shared_bikes", topics: ["日本", "共享單車", "自行車", "HELLO CYCLING", "docomo"],
    processing: "ODPT 公開 GBFS station_information 兩家業者合併；地址與電話不輸出" },
  jpHighwayBusStops: { zh: "高速巴士站", alt: "Highway Bus Stops", icon: Bus, theme: "交通", group: "場站", dataset: "jp_highway_bus_stops", topics: ["日本", "高速巴士", "客運", "巴士站"],
    processing: "国土数値情報 P36（2023）9,224 筆依座標合成一站" },
  jpLandslidePrevention: { zh: "地滑防止區域", alt: "Landslide Prevention Areas", icon: Mountain, theme: "災害", group: "崩塌 Landslide", dataset: "jp_landslide_prevention", topics: ["日本", "地滑", "崩塌", "坡地", "管制區"],
    processing: "国土数値情報 A46（2021）三個主管機關合併；條件未確認的縣剔除" },
  jpSteepSlope: { zh: "急傾斜地崩壞危險區域", alt: "Steep-slope Hazard Areas", icon: TriangleAlert, theme: "災害", group: "崩塌 Landslide", dataset: "jp_steep_slope", topics: ["日本", "急傾斜", "崩塌", "坡地", "管制區"],
    processing: "国土数値情報 A47（2021）；廣島縣與大阪府一部分只有點" },
  jpDisasterRisk: { zh: "災害危險區域（建築限制）", alt: "Disaster Hazard Zones", icon: LandPlot, theme: "災害", group: "崩塌 Landslide", dataset: "jp_disaster_risk", topics: ["日本", "災害危險區域", "建築限制", "海嘯", "管制區"],
    processing: "国土数値情報 A48（2021）；不允許再散布與條件未確認的自治體剔除" },
};

const hasPoint = (spec: PhLayerSpec<JpFillKey>) => spec.parts.some((p) => p.geom === "point");
const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
const byKey = <T,>(f: (spec: PhLayerSpec<JpFillKey>) => T) => Object.fromEntries(JP_FILL_SPECS.map((s) => [s.key, f(s)])) as Record<JpFillKey, T>;

export const JP_FILL_MANIFEST = byKey((spec) => {
  const m = META[spec.key];
  const kinds: ("multiSelect" | "slider")[] = ["multiSelect", "slider", ...(hasPoint(spec) ? (["slider"] as const) : [])];
  return {
    key: spec.key,
    country: "JP", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: `${m.processing}；${PIPE}`, note: phText(spec.license) },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（日本補洞規格）自建 mapbox-pmtiles source；source-layer=${[...new Set(spec.parts.map((p) => p.sourceLayer))].join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: phText(spec.legendNotes[0]!),
    topics: m.topics,
  } satisfies LayerManifestEntry as LayerManifestEntry;
});
export const JP_FILL_SOURCE_INFO = byKey((s) => ({ org: st(s.sourceOrg), license: st(s.license), url: s.sourceUrl, asOf: s.fetchedAt, from: "popup" } satisfies LayerSourceInfo as LayerSourceInfo));
export const JP_FILL_PANELS = byKey<FC<{ props: Record<string, unknown> }>>((s) => makePhPanel(s));
export const JP_FILL_HEADER_LABELS = byKey((s) => `${META[s.key].zh} ${META[s.key].alt}`);
export const JP_FILL_LEGENDS = JP_FILL_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

const hookId = (key: JpFillKey) => `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
function makeHost(spec: PhLayerSpec<JpFillKey>): LayerHostComponent {
  const key = spec.key;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId(key));
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const JP_FILL_HOSTS: LayerHookEntry[] = JP_FILL_SPECS.map((spec) => ({ id: hookId(spec.key), keys: [spec.key], Host: makeHost(spec) }));

/** 點與航線：排在日本點層段。 */
export const JP_FILL_POINT_CLICKS: GisLayerEntry[] = [
  { layers: ["jp-port-berths-circle"], type: "jpPortBerths" },
  { layers: ["jp-nav-marks-circle", "jp-nav-marks-lighthouse-circle"], type: "jpNavMarks" },
  { layers: ["jp-ports-gsi-circle"], type: "jpPortsGsi" },
  { layers: ["jp-highway-bus-stops-circle"], type: "jpHighwayBusStops" },
  { layers: ["jp-shared-bikes-circle"], type: "jpSharedBikes" },
  { layers: ["jp-steep-slope-circle"], type: "jpSteepSlope" },
  { layers: ["jp-ferry-osm-circle", "jp-ferry-osm-line"], type: "jpFerryOsm" },
  { layers: ["jp-bus-routes-line"], type: "jpBusRoutes" },
];
/** 小面：排在自然公園、行政區等大面之前。急傾斜地在前（災害危險區域多半沿用同一範圍）。 */
export const JP_FILL_AREA_CLICKS: GisLayerEntry[] = [
  { layers: ["jp-steep-slope-fill"], type: "jpSteepSlope" },
  { layers: ["jp-landslide-prevention-fill"], type: "jpLandslidePrevention" },
  { layers: ["jp-disaster-risk-fill"], type: "jpDisasterRisk" },
];
