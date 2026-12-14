// 愛爾蘭補洞（2026-12-15）：陸上油氣井、港界、機場、航標、港口、渡輪、城鄉分類等 9 層的 manifest、Host、圖例、popup、點擊登記。
// 規格、筆數與圖例文字在 ieFillSpecs.ts。
import type { FC } from "react";
import { LampWallDown, Mail, Plane, Ship, ShieldCheck, TreeDeciduous, Trophy, Waves, Waypoints, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type L3, type PhLayerSpec } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { IE_FILL_SPECS } from "./ieFillSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { IeFillKey } from "./keys";

interface Meta { zh: string; alt: string; icon: LucideIcon; theme: string; group: string; dataset: string; topics: string[]; processing: string }
const PIPE = "analytics pipelines/base_map/ie/fill_20261215/build_fill.py";
const META: Record<IeFillKey, Meta> = {
  ieNavMarks: { zh: "燈塔與助航標記", alt: "Lighthouses & Navigation Marks", icon: LampWallDown, theme: "交通", group: "樞紐節點", dataset: "ie_nav_marks", topics: ["愛爾蘭", "燈塔", "浮標", "航標", "Irish Lights"],
    processing: "Irish Lights 助航標記 202 筆（NMPF 鏡像），剔除北愛 37 筆，剩 165" },
  ieMarineObsStations: { zh: "海洋觀測站", alt: "Marine Observation Stations", icon: Waves, theme: "海洋", group: "調查站網 Survey Sites", dataset: "ie_marine_obs_stations", topics: ["愛爾蘭", "潮位站", "浮標", "海洋觀測", "Marine Institute"],
    processing: "Marine Institute ERDDAP 三個站網的站點與最早、最晚觀測日；同網路 100 m 內感測器合併為 41 站" },
  ieFerryOsm: { zh: "渡輪航線（OSM）", alt: "Ferry Routes (OSM)", icon: Ship, theme: "交通", group: "路網", dataset: "ie_ferry_osm", topics: ["愛爾蘭", "渡輪", "航線", "OSM"],
    processing: "Overpass route=ferry 關聯 37 條，保留一端在共和國者；往返同路徑合併為 13 條" },
  ieFrsBenefitingAreas: { zh: "防洪計畫受益區", alt: "Flood Relief Scheme Benefiting Areas", icon: ShieldCheck, theme: "災害", group: "淹水", dataset: "ie_frs_benefiting_areas", topics: ["愛爾蘭", "防洪", "洪水", "OPW", "受益區"],
    processing: "OPW 防洪計畫受益區 133 面（EPSG:2157 轉 WGS84，8 面修復無效幾何）" },
  ieDrainageDistricts: { zh: "排水區渠道與堤防", alt: "Drainage District Channels & Embankments", icon: Waypoints, theme: "水資源", group: "面 / 線", dataset: "ie_drainage_districts", topics: ["愛爾蘭", "排水", "渠道", "堤防", "OPW"],
    processing: "OPW 渠道 3,251 段（去除 4 條反向重複線）與堤防 142 段（EPSG:29903 轉 WGS84）" },
  ieHeritageTrees: { zh: "老樹", alt: "Heritage Trees", icon: TreeDeciduous, theme: "林業", group: "點位", dataset: "ie_heritage_trees", topics: ["愛爾蘭", "老樹", "古木", "NBDC", "樹木"],
    processing: "NBDC 老樹 724 筆（EPSG:29903 轉 WGS84），剔除北愛 6 筆；不輸出調查者與確認者姓名" },
  ieUasZones: { zh: "無人機空域限制", alt: "UAS Geographical Zones", icon: Plane, theme: "交通", group: "空域限制", dataset: "ie_uas_zones", topics: ["愛爾蘭", "無人機", "空域", "IAA", "飛航限制"],
    processing: "IAA UAS Geographical Zones 80 面（WGS84），請求時只取欄位白名單、聯絡人姓名／信箱／電話從未下載；剔除共和國範圍外 4 面與有起訖日期的臨時空域 4 面，剩 72" },
  iePostOfficesOsm: { zh: "郵局（OSM）", alt: "Post Offices (OSM)", icon: Mail, theme: "基礎建設", group: "公共設施", dataset: "ie_post_offices_osm", topics: ["愛爾蘭", "郵局", "An Post", "OSM"],
    processing: "Overpass amenity=post_office 1,275 筆（含北愛與英國），剔除共和國範圍外、同名 100 m 內重複，剩 795；不輸出電話、網站、地址" },
  ieSportsClubs: { zh: "運動社團", alt: "Sports Clubs", icon: Trophy, theme: "運動休閒", group: "運動社團", dataset: "ie_sports_clubs", topics: ["愛爾蘭", "運動", "社團", "Get Ireland Active", "Sport Ireland"],
    processing: "Get Ireland Active 社團 8,496 筆，剔除北愛 963 筆；只留白名單欄位，不輸出地址、網站、描述" },
};

const hasPoint = (spec: PhLayerSpec<IeFillKey>) => spec.parts.some((p) => p.geom === "point");
const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
const byKey = <T,>(f: (spec: PhLayerSpec<IeFillKey>) => T) => Object.fromEntries(IE_FILL_SPECS.map((s) => [s.key, f(s)])) as Record<IeFillKey, T>;

export const IE_FILL_MANIFEST = byKey((spec) => {
  const m = META[spec.key];
  const kinds: ("multiSelect" | "slider")[] = ["multiSelect", "slider", ...(hasPoint(spec) ? (["slider"] as const) : [])];
  return {
    key: spec.key,
    country: "IE", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: `${m.processing}；${PIPE}`, note: phText(spec.license) },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（愛爾蘭補洞規格）自建 mapbox-pmtiles source；source-layer=${[...new Set(spec.parts.map((p) => p.sourceLayer))].join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: phText(spec.legendNotes[0]!),
    topics: m.topics,
  } satisfies LayerManifestEntry as LayerManifestEntry;
});
const ATTRIBUTION: Record<IeFillKey, string> = {
  ieNavMarks: "Contains data of the Commissioners of Irish Lights, CC BY 4.0",
  ieMarineObsStations: "Marine Institute, Ireland, CC BY 4.0",
  ieFerryOsm: "© OpenStreetMap contributors (ODbL 1.0)",
  ieFrsBenefitingAreas: "Office of Public Works (OPW), CC BY 4.0",
  ieDrainageDistricts: "Office of Public Works (OPW), CC BY 4.0",
  ieHeritageTrees: "National Biodiversity Data Centre / Tree Council of Ireland, CC BY 4.0",
  ieSportsClubs: "Sport Ireland (Get Ireland Active), CC BY 4.0",
  ieUasZones: "Irish Aviation Authority (IAA); no licence stated by the source; not for flight planning",
  iePostOfficesOsm: "© OpenStreetMap contributors (ODbL 1.0)",
};
export const IE_FILL_SOURCE_INFO = byKey((s) => ({
  org: st(s.sourceOrg), license: st(s.license), url: s.sourceUrl, asOf: s.fetchedAt, attribution: [ATTRIBUTION[s.key]],
  from: "popup",
} satisfies LayerSourceInfo as LayerSourceInfo));
export const IE_FILL_PANELS = byKey<FC<{ props: Record<string, unknown> }>>((s) => makePhPanel(s));
export const IE_FILL_HEADER_LABELS = byKey((s) => `${META[s.key].zh} ${META[s.key].alt}`);
export const IE_FILL_LEGENDS = IE_FILL_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

const hookId = (key: IeFillKey) => `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
function makeHost(spec: PhLayerSpec<IeFillKey>): LayerHostComponent {
  const key = spec.key;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId(key));
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const IE_FILL_HOSTS: LayerHookEntry[] = IE_FILL_SPECS.map((spec) => ({ id: hookId(spec.key), keys: [spec.key], Host: makeHost(spec) }));

/** 點與線：排在愛爾蘭點層段最前（小點、重疊多的先點到）。 */
export const IE_FILL_POINT_CLICKS: GisLayerEntry[] = [
  { layers: ["ie-nav-marks-circle"], type: "ieNavMarks" },
  { layers: ["ie-marine-obs-stations-circle"], type: "ieMarineObsStations" },
  { layers: ["ie-heritage-trees-circle"], type: "ieHeritageTrees" },
  { layers: ["ie-sports-clubs-circle"], type: "ieSportsClubs" },
  { layers: ["ie-post-offices-osm-circle"], type: "iePostOfficesOsm" },
  { layers: ["ie-ferry-osm-line"], type: "ieFerryOsm" },
  { layers: ["ie-drainage-districts-embankments", "ie-drainage-districts-channels"], type: "ieDrainageDistricts" },
];
/** 小面：排在行政區等大面之前。 */
export const IE_FILL_AREA_CLICKS: GisLayerEntry[] = [
  { layers: ["ie-frs-benefiting-areas-fill"], type: "ieFrsBenefitingAreas" },
  { layers: ["ie-uas-zones-fill"], type: "ieUasZones" },
];
