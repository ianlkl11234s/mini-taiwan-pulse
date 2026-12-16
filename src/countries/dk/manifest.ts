// 丹麥國家包：manifest.ts（2026-12-05；比照芬蘭國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { DkDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { DK_DATA_SPECS, phText } from "./dkDataLayers";
import { Activity, Anchor, Baby, Bike, Cable, Castle, Church, Construction, Droplet, Droplets, Factory, Flame, Fuel, HeartPulse, Hospital, Hotel, Lamp, Landmark, Layers, Library, Map, PawPrint, Plane, PlugZap, Recycle, Route, Scale, School, Shield, ShieldCheck, Ship, Siren, TrainTrack, Trash2, TreePine, Trees, Trophy, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 丹麥第 0–11 波 47 層（2026-12-05）：規格在 dkDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：本土 5 region、98 kommune＋Christiansø（不含格陵蘭、法羅）。 */
const DK_DATA_ENTRY_META: Record<DkDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  dkAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["丹麥", "行政區", "邊界", "region", "kommune"] },
  dkPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["丹麥", "人口", "人口密度", "高齡", "Danmarks Statistik"] },
  dkRoads: { theme: "交通", group: "公路", zh: "主要道路", alt: "Main Roads", icon: Route, topics: ["丹麥", "公路", "高速公路", "道路", "INSPIRE"] },
  dkRailways: { theme: "交通", group: "鐵路", zh: "鐵路網與車站節點", alt: "Railway Network", icon: TrainTrack, topics: ["丹麥", "鐵路", "車站", "INSPIRE"] },
  dkRailStationsOsm: { theme: "交通", group: "鐵路", zh: "火車站與地鐵站（OSM 替代）", alt: "Stations (OSM substitute)", icon: TrainTrack, topics: ["丹麥", "火車站", "地鐵", "S-tog", "OSM"] },
  dkAirports: { theme: "交通", group: "機場與港口", zh: "機場與跑道", alt: "Aerodromes & Runways", icon: Plane, topics: ["丹麥", "機場", "跑道", "INSPIRE"] },
  dkPorts: { theme: "交通", group: "機場與港口", zh: "港口", alt: "Ports", icon: Anchor, topics: ["丹麥", "港口", "碼頭", "EMODnet"] },
  dkLevelCrossings: { theme: "交通", group: "鐵路", zh: "鐵路平交道", alt: "Level Crossings", icon: Construction, topics: ["丹麥", "平交道", "柵欄", "Banedanmark"] },
  dkRailStructures: { theme: "交通", group: "橋梁隧道", zh: "鐵路橋梁與隧道", alt: "Railway Bridges & Tunnels", icon: Construction, topics: ["丹麥", "鐵路橋", "隧道", "Banedanmark"] },
  dkSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["丹麥", "學校", "國小", "國中", "高中", "folkeskole", "gymnasium"] },
  dkHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "公私立醫院", alt: "Hospitals", icon: Hospital, topics: ["丹麥", "醫院", "醫療", "GISCO"] },
  dkSubstations: { theme: "能源", group: "電網", zh: "輸電變電站與可併網容量", alt: "Substations & Grid Capacity", icon: Cable, topics: ["丹麥", "變電站", "電網", "併網", "Energinet"] },
  dkPowerPlantsJrc: { theme: "能源", group: "電廠", zh: "大型火力機組（JRC）", alt: "Large Power Units (JRC)", icon: Factory, topics: ["丹麥", "電廠", "燃煤", "天然氣", "JRC"] },
  dkOilGas: { theme: "能源", group: "管線與儲槽", zh: "北海油氣田與管線", alt: "North Sea Oil & Gas", icon: Flame, topics: ["丹麥", "油田", "天然氣", "管線", "北海", "GEUS"] },
  dkHeatPlan: { theme: "能源", group: "分區", zh: "供熱規劃區", alt: "Heat Planning Areas", icon: Flame, topics: ["丹麥", "區域供熱", "熱泵", "fjernvarme", "Plandata"] },
  dkZoning: { theme: "人口社經", group: "城鄉", zh: "城市區與避暑別墅區", alt: "Urban & Summer-house Zones", icon: Layers, topics: ["丹麥", "分區", "城市區", "避暑別墅", "Plandata"] },
  dkIndustrialZones: { theme: "基礎建設", group: "工業用地", zh: "生產業用地", alt: "Production Business Areas", icon: Factory, topics: ["丹麥", "工業區", "物流", "Plandata"] },
  dkWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理設施", alt: "Wastewater Plants", icon: Recycle, topics: ["丹麥", "污水處理廠", "下水道", "PULS"] },
  dkRivers: { theme: "水資源", group: "河川", zh: "受保護河川", alt: "Protected Watercourses", icon: Waves, topics: ["丹麥", "河川", "溪流", "Miljøportal"] },
  dkBnbo: { theme: "水資源", group: "水源保護", zh: "水井近距保護區", alt: "Wellhead Protection Areas", icon: Droplets, topics: ["丹麥", "水源保護", "水井", "農藥", "BNBO"] },
  dkWaterSupplyAreas: { theme: "水資源", group: "自來水", zh: "公共供水區", alt: "Water Supply Areas", icon: Droplet, topics: ["丹麥", "自來水", "供水", "水廠", "Jupiter"] },
  dkBathingWaters: { theme: "水資源", group: "水質與污水", zh: "浴場與水質分級", alt: "Bathing Waters", icon: Waves, topics: ["丹麥", "浴場", "海水浴", "藍旗", "水質"] },
  dkProtectedAreas: { theme: "自然保育", group: "保護區", zh: "保護地與保留區", alt: "Protected Areas & Reserves", icon: ShieldCheck, topics: ["丹麥", "保護區", "fredning", "保留區", "Miljøportal"] },
  dkNatura2000: { theme: "自然保育", group: "保護區", zh: "Natura 2000 與 Ramsar 濕地", alt: "Natura 2000 & Ramsar", icon: TreePine, topics: ["丹麥", "Natura 2000", "Ramsar", "濕地", "鳥類保護"] },
  dkAfforestation: { theme: "自然保育", group: "林地", zh: "造林區", alt: "Afforestation Areas", icon: Trees, topics: ["丹麥", "造林", "森林", "Plandata"] },
  dkMarinePlan: { theme: "海洋", group: "海域", zh: "海洋空間規劃", alt: "Maritime Spatial Plan", icon: Ship, topics: ["丹麥", "海洋規劃", "離岸風電", "航道", "Havplan"] },
  dkMaritimeZones: { theme: "海洋", group: "海域界線", zh: "領海與專屬經濟區", alt: "Territorial Sea & EEZ", icon: Anchor, topics: ["丹麥", "領海", "專屬經濟區", "大陸棚"] },
  dkCoastalZone: { theme: "海洋", group: "海岸", zh: "海岸近接帶", alt: "Coastal Proximity Zone", icon: Waves, topics: ["丹麥", "海岸", "規劃法", "Plandata"] },
  dkEarthquakes: { theme: "災害", group: "地震", zh: "地震（GEUS）", alt: "Earthquakes (GEUS)", icon: Activity, topics: ["丹麥", "地震", "GEUS"] },
  dkHeritage: { theme: "文化", group: "古蹟", zh: "受保護古蹟", alt: "Protected Monuments", icon: Castle, topics: ["丹麥", "古蹟", "墳丘", "維京", "文化資產"] },
  dkCycleRoutesOsm: { theme: "交通", group: "自行車", zh: "自行車路線（OSM）", alt: "Cycle Routes (OSM)", icon: Bike, topics: ["丹麥", "自行車", "單車", "腳踏車", "OSM"] },
  dkWindChargingOsm: { theme: "能源", group: "再生能源", zh: "風機與充電站（OSM）", alt: "Wind Turbines & Chargers (OSM)", icon: Wind, topics: ["丹麥", "風機", "風電", "離岸風電", "充電站", "OSM"] },
  dkFuelStationsOsm: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["丹麥", "加油站", "Circle K", "OSM"] },
  dkChildcareOsm: { theme: "教育", group: "幼兒園", zh: "幼兒園與托育（OSM）", alt: "Kindergartens (OSM)", icon: Baby, topics: ["丹麥", "幼兒園", "托育", "børnehave", "OSM"] },
  dkCareHomesOsm: { theme: "社福長照", group: "長者住宿", zh: "照護與社福機構（OSM）", alt: "Care Homes (OSM)", icon: HeartPulse, topics: ["丹麥", "長照", "護理之家", "plejehjem", "OSM"] },
  dkFireStationsOsm: { theme: "執法治安", group: "消防", zh: "消防站（OSM）", alt: "Fire Stations (OSM)", icon: Siren, topics: ["丹麥", "消防", "消防站", "OSM"] },
  dkPoliceOsm: { theme: "執法治安", group: "警政", zh: "警察局（OSM）", alt: "Police Stations (OSM)", icon: Shield, topics: ["丹麥", "警察", "警察局", "OSM"] },
  dkJusticeOsm: { theme: "執法治安", group: "監所與法院", zh: "法院與監獄（OSM）", alt: "Courts & Prisons (OSM)", icon: Scale, topics: ["丹麥", "法院", "監獄", "OSM"] },
  dkParksOsm: { theme: "運動休閒", group: "公園", zh: "公園與遊戲場（OSM）", alt: "Parks & Playgrounds (OSM)", icon: Trees, topics: ["丹麥", "公園", "遊戲場", "OSM"] },
  dkSportsOsm: { theme: "運動休閒", group: "運動場館", zh: "運動中心與體育場（OSM 替代）", alt: "Sports Centres & Stadiums (OSM substitute)", icon: Trophy, topics: ["丹麥", "運動中心", "體育場", "Idan", "OSM"] },
  dkAccommodationOsm: { theme: "觀光", group: "住宿", zh: "旅宿與露營（OSM）", alt: "Accommodation & Camping (OSM)", icon: Hotel, topics: ["丹麥", "旅館", "露營", "OSM"] },
  dkWorshipOsm: { theme: "文化", group: "宗教", zh: "教堂與宗教場所（OSM）", alt: "Places of Worship (OSM)", icon: Church, topics: ["丹麥", "教堂", "路德會", "清真寺", "OSM"] },
  dkCultureOsm: { theme: "文化", group: "文化設施", zh: "圖書館、博物館與劇場（OSM）", alt: "Libraries, Museums & Theatres (OSM)", icon: Library, topics: ["丹麥", "圖書館", "博物館", "劇場", "OSM"] },
  dkFinancePostOsm: { theme: "基礎建設", group: "郵政與便民", zh: "銀行與郵局（OSM）", alt: "Banks & Post Offices (OSM)", icon: Landmark, topics: ["丹麥", "銀行", "郵局", "PostNord", "OSM"] },
  dkAnimalCareOsm: { theme: "動物福利", group: "獸醫", zh: "獸醫與動物收容所（OSM）", alt: "Vets & Animal Shelters (OSM)", icon: PawPrint, topics: ["丹麥", "獸醫", "動物收容", "OSM"] },
  dkRecyclingOsm: { theme: "廢棄物", group: "回收點", zh: "資源回收點（OSM）", alt: "Recycling Points (OSM)", icon: Recycle, topics: ["丹麥", "回收", "genbrugsplads", "OSM"] },
  dkWasteFacilitiesOsm: { theme: "廢棄物", group: "垃圾場址", zh: "轉運站與掩埋場（OSM）", alt: "Transfer Stations & Landfills (OSM)", icon: Trash2, topics: ["丹麥", "掩埋場", "轉運站", "廢棄物", "OSM"] },
  // 補洞（2026-12-16）
  dkLighthouses: { theme: "交通", group: "燈塔", zh: "燈塔", alt: "Lighthouses", icon: Lamp, topics: ["丹麥", "燈塔", "航標", "ARLHS", "EMODnet"] },
  dkWindFarms: { theme: "能源", group: "再生能源", zh: "風場名冊", alt: "Wind Farm Register", icon: Wind, topics: ["丹麥", "風場", "離岸風電", "規劃中", "EMODnet"] },
  dkDsoSubstations: { theme: "能源", group: "電網", zh: "配電變電站與可併網容量", alt: "Distribution Substations & Capacity", icon: Cable, topics: ["丹麥", "配電", "變電站", "併網", "Energinet", "DSO"] },
  dkWaterWells: { theme: "水資源", group: "取水井", zh: "公共供水取水井", alt: "Public Water-Supply Wells", icon: Droplet, topics: ["丹麥", "取水井", "水廠", "地下水", "Jupiter", "GEUS"] },
  dkRiverBasins: { theme: "水資源", group: "流域", zh: "流域區", alt: "River Basin Districts", icon: Waves, topics: ["丹麥", "流域區", "水框架指令", "WFD"] },
  dkAfforestationSubsidy: { theme: "自然保育", group: "林地", zh: "造林補助計畫", alt: "Afforestation Grant Projects", icon: Trees, topics: ["丹麥", "造林", "補助", "MARS", "Landbrugsstyrelsen"] },
  dkOsmPower: { theme: "能源", group: "再生能源", zh: "發電設施（OSM）", alt: "Generation Units (OSM)", icon: PlugZap, topics: ["丹麥", "光電", "沼氣", "水力", "發電", "OSM"] },
  dkOsmWaterWorks: { theme: "水資源", group: "自來水", zh: "水廠與水塔（OSM）", alt: "Waterworks & Water Towers (OSM)", icon: Droplets, topics: ["丹麥", "水廠", "水塔", "OSM"] },
};

const DK_DATA_MANIFEST_ENTRIES = Object.fromEntries(DK_DATA_SPECS.map((spec) => {
  const m = DK_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "DK", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/dk/build_waves.py；kommune 歸屬以 INSPIRE 行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（丹麥規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `丹麥${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<DkDataKey, LayerManifestEntry>;


export const DK_PACK_MANIFEST = {
  // 🇩🇰 丹麥 Denmark（2026-12-05 第 0–11 波；全部由 DK_DATA_MANIFEST_ENTRIES 派生）
  ...DK_DATA_MANIFEST_ENTRIES,
  // <codemod:append DK_PACK_MANIFEST>
} satisfies Record<DkDataKey, LayerManifestEntry>;
