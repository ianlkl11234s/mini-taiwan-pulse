// 英國補洞（2026-12-14）：陸上油氣井、港界、機場、航標、港口、渡輪、城鄉分類等 9 層的 manifest、Host、圖例、popup、點擊登記。
// 規格、筆數與圖例文字在 gbFillSpecs.ts。
import type { FC } from "react";
import { Anchor, Building2, Fuel, LampWallDown, LandPlot, Plane, Ship, TreeDeciduous, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type L3, type PhLayerSpec } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { GB_FILL_SPECS } from "./gbFillSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { GbFillKey } from "./keys";

interface Meta { zh: string; alt: string; icon: LucideIcon; theme: string; group: string; dataset: string; topics: string[]; processing: string }
const PIPE = "analytics pipelines/base_map/gb/fill_20261214/build_fill.py";
const META: Record<GbFillKey, Meta> = {
  gbOnshoreWells: { zh: "陸上油氣井", alt: "Onshore Oil & Gas Wells", icon: Fuel, theme: "能源", group: "石化 · 油氣", dataset: "gb_onshore_wells", topics: ["英國", "油氣井", "陸上", "能源", "NSTA"],
    processing: "NSTA 陸上井口位置（WGS84 地表井口）2,138 條井筒依井口合併為 1,787 點；開鑽年取最早、井深取最深" },
  gbHarbourLimits: { zh: "蘇格蘭法定港界", alt: "Scottish Statutory Harbour Limits", icon: Anchor, theme: "底圖", group: "海域界線", dataset: "gb_harbour_limits", topics: ["英國", "蘇格蘭", "港界", "港口", "邊界"],
    processing: "Marine Scotland 港界 199 面（shape-zip 全精度）；10 m 容差簡化、5 面修復無效幾何" },
  gbAirfields: { zh: "小型機場與直升機場", alt: "Airfields & Heliports", icon: Plane, theme: "交通", group: "樞紐節點", dataset: "gb_airfields", topics: ["英國", "機場", "直升機場", "飛行場", "OurAirports"],
    processing: "OurAirports GB 1,616 列，扣除與交通樞紐層 NaPTAN 機場 1.5 km 內的大中型機場 42 處" },
  gbNavMarks: { zh: "燈塔與助航標記", alt: "Lighthouses & Navigation Marks", icon: LampWallDown, theme: "交通", group: "樞紐節點", dataset: "gb_nav_marks_osm", topics: ["英國", "燈塔", "浮標", "航標", "OSM"],
    processing: "Overpass 燈塔（含以 way 畫的）與 seamark 燈、燈標、浮標；150 m 內的燈塔合併，距英國海岸 12 km 內" },
  gbPortsOsm: { zh: "港口與遊艇港（OSM）", alt: "Ports & Marinas (OSM)", icon: Ship, theme: "交通", group: "樞紐節點", dataset: "gb_ports_osm", topics: ["英國", "港口", "遊艇港", "碼頭", "OSM"],
    processing: "Overpass landuse／industrial=port、harbour=yes、leisure=marina；面取代表點，同名 1.5 km 內合併" },
  gbFerryOsm: { zh: "渡輪航線（OSM）", alt: "Ferry Routes (OSM)", icon: Ship, theme: "交通", group: "路網", dataset: "gb_ferry_osm", topics: ["英國", "渡輪", "航線", "OSM"],
    processing: "Overpass route=ferry 關聯，成員線段合併；往返兩條合成一條" },
  gbUrbanRuralSco: { zh: "蘇格蘭城鄉分類", alt: "Scottish Urban Rural Classification", icon: TreeDeciduous, theme: "人口社經", group: "城鄉分類", dataset: "gb_urban_rural_sco", topics: ["英國", "蘇格蘭", "城鄉", "鄉村", "分類"],
    processing: "Scottish Government 城鄉分類 2022 八級 8 面；伺服器限制，約 30 m 容差簡化" },
  gbNiSettlements: { zh: "北愛聚落分級", alt: "Northern Ireland Settlements", icon: Building2, theme: "人口社經", group: "城鄉分類", dataset: "gb_ni_settlements", topics: ["英國", "北愛爾蘭", "聚落", "城鄉", "NISRA"],
    processing: "NISRA Settlement Development Limits 2015 的 527 面，愛爾蘭格網轉 WGS84" },
  gbBrmaSco: { zh: "蘇格蘭租屋市場區", alt: "Scottish Broad Rental Market Areas", icon: LandPlot, theme: "房地產", group: "租賃", dataset: "gb_brma_sco", topics: ["英國", "蘇格蘭", "租屋", "住宅津貼", "BRMA"],
    processing: "Scottish Government BRMA 邊界 18 面" },
};

const hasPoint = (spec: PhLayerSpec<GbFillKey>) => spec.parts.some((p) => p.geom === "point");
const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
const byKey = <T,>(f: (spec: PhLayerSpec<GbFillKey>) => T) => Object.fromEntries(GB_FILL_SPECS.map((s) => [s.key, f(s)])) as Record<GbFillKey, T>;

export const GB_FILL_MANIFEST = byKey((spec) => {
  const m = META[spec.key];
  const kinds: ("multiSelect" | "slider")[] = ["multiSelect", "slider", ...(hasPoint(spec) ? (["slider"] as const) : [])];
  return {
    key: spec.key,
    country: "GB", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: `${m.processing}；${PIPE}`, note: phText(spec.license) },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（英國補洞規格）自建 mapbox-pmtiles source；source-layer=${[...new Set(spec.parts.map((p) => p.sourceLayer))].join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: phText(spec.legendNotes[0]!),
    topics: m.topics,
  } satisfies LayerManifestEntry as LayerManifestEntry;
});
const SG = "Copyright Scottish Government, contains Ordnance Survey data © Crown copyright and database right 2026";
const ATTRIBUTION: Record<GbFillKey, string> = {
  gbOnshoreWells: "Contains information provided by the North Sea Transition Authority and/or other third parties",
  gbHarbourLimits: SG,
  gbAirfields: "Data from OurAirports (public domain)",
  gbNavMarks: "© OpenStreetMap contributors (ODbL 1.0)",
  gbPortsOsm: "© OpenStreetMap contributors (ODbL 1.0)",
  gbFerryOsm: "© OpenStreetMap contributors (ODbL 1.0)",
  gbUrbanRuralSco: SG,
  gbNiSettlements: "Contains NISRA data licensed under the Open Government Licence v3.0",
  gbBrmaSco: SG,
};
export const GB_FILL_SOURCE_INFO = byKey((s) => ({
  org: st(s.sourceOrg), license: st(s.license), url: s.sourceUrl, asOf: s.fetchedAt, attribution: [ATTRIBUTION[s.key]],
  // NSTA Open User Licence 限非商用（條款原文：legend 只顯示短標，全文在這裡）
  ...(s.key === "gbOnshoreWells" ? { restrictions: [{ kind: "nonCommercial", text: "NSTA Open User Licence：非商用，並須依條款署名（Contains information provided by the North Sea Transition Authority and/or other third parties）" }] } : {}),
  from: "popup",
} satisfies LayerSourceInfo as LayerSourceInfo));
export const GB_FILL_PANELS = byKey<FC<{ props: Record<string, unknown> }>>((s) => makePhPanel(s));
export const GB_FILL_HEADER_LABELS = byKey((s) => `${META[s.key].zh} ${META[s.key].alt}`);
export const GB_FILL_LEGENDS = GB_FILL_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

const hookId = (key: GbFillKey) => `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
function makeHost(spec: PhLayerSpec<GbFillKey>): LayerHostComponent {
  const key = spec.key;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId(key));
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const GB_FILL_HOSTS: LayerHookEntry[] = GB_FILL_SPECS.map((spec) => ({ id: hookId(spec.key), keys: [spec.key], Host: makeHost(spec) }));

/** 點與線：排在英國點層段最前（小點、重疊多的先點到）。 */
export const GB_FILL_POINT_CLICKS: GisLayerEntry[] = [
  { layers: ["gb-nav-marks-circle"], type: "gbNavMarks" },
  { layers: ["gb-onshore-wells-circle"], type: "gbOnshoreWells" },
  { layers: ["gb-airfields-circle", "gb-airfields-closed"], type: "gbAirfields" },
  { layers: ["gb-ports-osm-circle"], type: "gbPortsOsm" },
  { layers: ["gb-ferry-osm-line"], type: "gbFerryOsm" },
];
/** 小面：排在行政區、建成區等大面之前。 */
export const GB_FILL_AREA_CLICKS: GisLayerEntry[] = [
  { layers: ["gb-harbour-limits-fill"], type: "gbHarbourLimits" },
  { layers: ["gb-ni-settlements-fill"], type: "gbNiSettlements" },
  { layers: ["gb-brma-sco-fill"], type: "gbBrmaSco" },
  { layers: ["gb-urban-rural-sco-fill"], type: "gbUrbanRuralSco" },
];
