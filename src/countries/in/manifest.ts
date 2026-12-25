// 印度國家包：manifest.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { IN_DATA_SPECS } from "./inDataLayers";
import { Bus, Cable, Factory, Flame, Fuel, Map, Plane, Route, TrainFront, TramFront, Users, Waypoints, type LucideIcon } from "lucide-react";

/** 印度第 0–1 波 13 層：規格在 inDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明另寫一句。 */
const IN_DATA_ENTRY_META: Record<InDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; desc: string }> = {
  inAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界（邦、縣）", alt: "Administrative Boundaries", icon: Map, topics: ["印度", "行政區", "邊界", "邦", "縣"], desc: "印度 36 個邦與中央直轄區、734 縣（2021 年版）的行政界線，依實際管轄繪製" },
  inPopulation: { theme: "人口社經", group: "人口分布", zh: "人口分布（六角格推估）", alt: "Population Grid (estimate)", icon: Users, topics: ["印度", "人口", "人口密度", "Kontur"], desc: "印度人口分布六角格，推估值，不是普查" },
  inPopulationDistrict: { theme: "人口社經", group: "人口分布", zh: "縣人口密度（推估）", alt: "District Population Density (estimate)", icon: Users, topics: ["印度", "人口", "人口密度", "縣"], desc: "印度各縣人口密度，推估值，不是普查" },
  inStations: { theme: "交通", group: "鐵路", zh: "鐵路車站", alt: "Railway Stations", icon: TrainFront, topics: ["印度", "鐵路", "車站", "火車站"], desc: "印度鐵路車站與招呼站位置" },
  inRailways: { theme: "交通", group: "鐵路", zh: "鐵路路線", alt: "Railways", icon: Route, topics: ["印度", "鐵路", "軌距", "電氣化"], desc: "印度鐵路與窄軌鐵路路線" },
  inUrbanRail: { theme: "交通", group: "捷運", zh: "捷運車站與出入口", alt: "Metro Stations & Entrances", icon: TramFront, topics: ["印度", "捷運", "地鐵", "輕軌"], desc: "印度捷運與輕軌車站、地鐵出入口" },
  inBusStops: { theme: "交通", group: "公車", zh: "公車站", alt: "Bus Stops", icon: Bus, topics: ["印度", "公車", "公車站牌", "轉運站"], desc: "印度公車站牌與轉運站，涵蓋很不完整" },
  inMajorRoads: { theme: "交通", group: "公路", zh: "高速公路與國道", alt: "Motorways & Trunk Roads", icon: Waypoints, topics: ["印度", "高速公路", "國道", "道路"], desc: "印度高速公路與國道級幹道" },
  inAirports: { theme: "交通", group: "機場", zh: "機場與直升機坪", alt: "Airports & Heliports", icon: Plane, topics: ["印度", "機場", "直升機坪", "航空"], desc: "印度機場、跑道與直升機坪" },
  inPowerPlants: { theme: "能源", group: "電廠", zh: "電廠", alt: "Power Plants", icon: Factory, topics: ["印度", "電廠", "再生能源", "燃煤", "太陽能"], desc: "印度 1 MW 以上併網電廠，依燃料分類，資料停在 2021 年" },
  inPowerGrid: { theme: "能源", group: "電網", zh: "輸電線與變電所", alt: "Power Lines & Substations", icon: Cable, topics: ["印度", "電網", "輸電線", "變電所"], desc: "印度輸電線與變電所，依電壓分類" },
  inFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["印度", "加油站", "油品"], desc: "印度加油站，依品牌分類" },
  inOilGas: { theme: "能源", group: "油氣", zh: "油氣管線與設施", alt: "Oil & Gas Assets", icon: Flame, topics: ["印度", "油氣", "管線", "煉油廠"], desc: "印度油氣管線與設施，資料稀疏" },
};

const IN_DATA_MANIFEST_ENTRIES = Object.fromEntries(IN_DATA_SPECS.map((spec) => {
  const m = IN_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "IN", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/in；行政歸屬以行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（印度規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc,
    topics: m.topics,
  }];
})) as Record<InDataKey, LayerManifestEntry>;

export const IN_PACK_MANIFEST = {
  // 🇮🇳 印度 India（第 0–1 波；全部由 IN_DATA_MANIFEST_ENTRIES 派生）
  ...IN_DATA_MANIFEST_ENTRIES,
  // <codemod:append IN_PACK_MANIFEST>
} satisfies Record<InDataKey, LayerManifestEntry>;
