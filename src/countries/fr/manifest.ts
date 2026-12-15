// 法國國家包：manifest.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrDataKey, FrLayerKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { Activity, Car, Castle, Droplet, GraduationCap, HeartHandshake, Library, Pipette, Theater, Zap, Radio, Anchor, Bird, Cable, Cross, Droplets, Factory, Flame, Fuel, Gauge, HeartPulse, Hospital, Landmark, Layers, Leaf, Map, Mountain, Plane, PlugZap, Radiation, Route, Scale, School, Shield, Siren, TrainFront, TrainTrack, TreeDeciduous, Trees, Users, Waves, Wind, type LucideIcon } from "lucide-react";
import { FR_DATA_SPECS, phText } from "./frDataLayers";

/** 法國第 0–6 波 34 層（2026-12-05）：規格在 frDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：本土＋5 海外省，101 省。 */
const FR_DATA_ENTRY_META: Record<FrDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  frAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["法國", "行政區", "邊界", "大區", "省", "市鎮", "Région", "Département", "Commune"] },
  frPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["法國", "人口", "人口密度", "INSEE"] },
  frSncfStations: { theme: "交通", group: "鐵路", zh: "鐵路車站（SNCF）", alt: "Railway Stations (SNCF)", icon: TrainFront, topics: ["法國", "火車站", "車站", "SNCF", "鐵路"] },
  frRailways: { theme: "交通", group: "鐵路", zh: "鐵路線", alt: "Railway Lines", icon: TrainTrack, topics: ["法國", "鐵路", "高鐵", "TGV", "LGV", "地鐵", "電車"] },
  frAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["法國", "機場", "直升機場", "戴高樂"] },
  frPorts: { theme: "交通", group: "機場與港口", zh: "港口與燈塔", alt: "Ports & Lighthouses", icon: Anchor, topics: ["法國", "港口", "漁港", "遊艇港", "燈塔"] },
  frMainRoads: { theme: "交通", group: "道路", zh: "主要道路", alt: "Main Roads", icon: Route, topics: ["法國", "高速公路", "國道", "道路", "autoroute"] },
  frRoadAccidents: { theme: "交通", group: "交通事故", zh: "交通事故（2025）", alt: "Road Accidents (2025)", icon: Siren, topics: ["法國", "交通事故", "車禍", "死亡事故", "BAAC"] },
  frPowerPlants: { theme: "能源", group: "發電", zh: "發電廠", alt: "Power Plants", icon: Factory, topics: ["法國", "發電廠", "太陽光電", "風場", "水力"] },
  frPowerGrid: { theme: "能源", group: "電網", zh: "輸電線與變電所", alt: "Power Grid", icon: Cable, topics: ["法國", "輸電線", "變電所", "電網", "RTE"] },
  frWindTurbines: { theme: "能源", group: "再生能源", zh: "風機", alt: "Wind Turbines", icon: Wind, topics: ["法國", "風機", "風電", "再生能源"] },
  frEvCharging: { theme: "能源", group: "充電站", zh: "電動車充電站", alt: "EV Charging", icon: PlugZap, topics: ["法國", "充電站", "電動車", "IRVE"] },
  frFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["法國", "加油站", "油價"] },
  frGasPipelines: { theme: "能源", group: "油氣", zh: "油氣管線", alt: "Oil & Gas Pipelines", icon: Flame, topics: ["法國", "天然氣", "管線", "NaTran", "輸油管"] },
  frNuclearSites: { theme: "災害", group: "核能", zh: "核設施", alt: "Nuclear Installations", icon: Radiation, topics: ["法國", "核電廠", "核設施", "INB", "EDF"] },
  frEarthquakes: { theme: "災害", group: "地震", zh: "地震", alt: "Earthquakes", icon: Activity, topics: ["法國", "地震", "BCSF"] },
  frLandslides: { theme: "災害", group: "坡地災害", zh: "坡地災害事件", alt: "Ground Movements", icon: Mountain, topics: ["法國", "山崩", "地滑", "落石", "土石流", "BDMvt"] },
  frClayShrinkSwell: { theme: "災害", group: "地層下陷", zh: "黏土收縮膨脹", alt: "Clay Shrink-Swell", icon: Layers, topics: ["法國", "黏土", "地層下陷", "RGA", "房屋龜裂"] },
  frHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrometric Stations", icon: Gauge, topics: ["法國", "水位", "流量", "測站", "Hub'Eau"] },
  frWaterQualityStations: { theme: "水資源", group: "水質與污水", zh: "河川水質測站", alt: "River Water-quality Stations", icon: Droplets, topics: ["法國", "水質", "河川", "測站", "Naïades"] },
  frCoastalStructures: { theme: "水資源", group: "水利設施", zh: "沿海構造物", alt: "Coastal Structures", icon: Waves, topics: ["法國", "海堤", "突堤", "護岸", "海岸"] },
  frParks: { theme: "自然保育", group: "保護區", zh: "國家公園與區域自然公園", alt: "National & Regional Nature Parks", icon: Trees, topics: ["法國", "國家公園", "自然公園", "PNR"] },
  frNatureReserves: { theme: "自然保育", group: "保護區", zh: "自然保留區", alt: "Nature Reserves", icon: TreeDeciduous, topics: ["法國", "自然保留區", "RNN", "RNR"] },
  frNatura2000: { theme: "自然保育", group: "保護區", zh: "Natura 2000", alt: "Natura 2000", icon: Bird, topics: ["法國", "Natura 2000", "保護區", "鳥類"] },
  frRamsar: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Sites", icon: Waves, topics: ["法國", "濕地", "Ramsar"] },
  frBiotopeProtection: { theme: "自然保育", group: "關鍵棲地", zh: "棲地保護區（APPB）", alt: "Biotope Protection Areas", icon: Leaf, topics: ["法國", "棲地", "保護區", "APPB"] },
  frSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["法國", "學校", "小學", "初中", "高中"] },
  frHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫療設施", alt: "Health Facilities", icon: Hospital, topics: ["法國", "醫院", "診所", "安養"] },
  frDefibrillators: { theme: "醫療", group: "急救", zh: "AED", alt: "Defibrillators (AED)", icon: HeartPulse, topics: ["法國", "AED", "心臟去顫器", "急救", "Géo'DAE"] },
  frFireStations: { theme: "執法治安", group: "消防", zh: "消防隊", alt: "Fire Stations", icon: Siren, topics: ["法國", "消防", "消防隊"] },
  frPolice: { theme: "執法治安", group: "警政", zh: "警察局與憲兵隊", alt: "Police & Gendarmerie", icon: Shield, topics: ["法國", "警察", "憲兵", "Gendarmerie"] },
  frJustice: { theme: "執法治安", group: "司法", zh: "法院與監所", alt: "Courts & Prisons", icon: Scale, topics: ["法國", "法院", "監獄", "監所"] },
  frMuseums: { theme: "文化", group: "博物館", zh: "博物館", alt: "Museums", icon: Landmark, topics: ["法國", "博物館", "美術館", "羅浮宮"] },
  // 補洞（2026-12-16）
  frTrafficCounts: { theme: "交通", group: "道路", zh: "高速公路交通量", alt: "Motorway Traffic Counts", icon: Car, topics: ["法國", "高速公路", "交通量", "TMJA", "AADT"] },
  frLibraries: { theme: "文化", group: "圖書館", zh: "公共圖書館", alt: "Public Libraries", icon: Library, topics: ["法國", "圖書館", "bibliothèque", "閱讀"] },
  frCultureVenues: { theme: "文化", group: "文化場所", zh: "文化場所", alt: "Cultural Venues", icon: Theater, topics: ["法國", "電影院", "劇場", "檔案館", "書店", "Basilic"] },
  frHeritage: { theme: "文化", group: "文化資產", zh: "受保護文化資產", alt: "Protected Heritage", icon: Castle, topics: ["法國", "歷史建築", "文化資產", "世界遺產", "Monument historique", "Mérimée"] },
  frHigherEd: { theme: "教育", group: "高等教育", zh: "高等教育機構", alt: "Higher-education Institutions", icon: GraduationCap, topics: ["法國", "大學", "高等教育", "grandes écoles"] },
  frSocialCare: { theme: "社福長照", group: "社福機構", zh: "社福與長照機構（FINESS）", alt: "Social-care Facilities (FINESS)", icon: HeartHandshake, topics: ["法國", "長照", "安養", "身心障礙", "兒少保護", "FINESS", "EHPAD"] },
  frGroundwaterStations: { theme: "水資源", group: "地下水", zh: "地下水位站", alt: "Groundwater-level Stations", icon: Droplet, topics: ["法國", "地下水", "水位", "ADES", "Hub'Eau"] },
  frWaterIntakes: { theme: "水資源", group: "取水", zh: "取水設施", alt: "Water Intakes", icon: Pipette, topics: ["法國", "取水", "水井", "BNPE", "Hub'Eau"] },
  frSeismicZones: { theme: "災害", group: "地震", zh: "地震分區", alt: "Seismic Zones", icon: Activity, topics: ["法國", "地震", "分區", "zonage sismique", "Géorisques"] },
  frPowerCapacity: { theme: "能源", group: "發電", zh: "發電與儲能容量（依省）", alt: "Generation & Storage Capacity (by Department)", icon: Zap, topics: ["法國", "裝置容量", "發電", "儲能", "ODRÉ"] },
  frCemeteries: { theme: "殯葬", group: "點位", zh: "墓園", alt: "Cemeteries", icon: Cross, topics: ["法國", "墓園", "公墓"] },
};

const FR_DATA_MANIFEST_ENTRIES = Object.fromEntries(FR_DATA_SPECS.map((spec) => {
  const m = FR_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "FR", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/fr/build_waves.py；省歸屬以 IGN ADMIN EXPRESS 省界空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（法國規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `法國${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<FrDataKey, LayerManifestEntry>;


export const FR_PACK_MANIFEST = {
  anfrWirelessSites: {
    key: "anfrWirelessSites",
    country: "FR", section: { theme: "通訊", group: "官方無線站點 Official Wireless Sites" },
    ...layerName({ zh: "法國 ANFR 5G 3500 無線站點概覽", alt: "France ANFR 5G 3500 Overview" }),
    expandable: true,
    color: "#F97316",
    icon: Radio,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "anfr_wireless_sites", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "anfr-wireless-sites", url: "./geo/anfr_wireless_sites.geojson" },
    legend: "anfrWirelessSites",
    popup: "anfrWirelessSite",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "ANFR 5G NR 3500 技術上可運作站點 8,000／33,761 筆概覽抽樣（法國）",
    topics: ["通訊", "行動網路", "5G", "全球"],
  },
  // 🇫🇷 法國第 0–6 波（2026-12-05；全部由 FR_DATA_MANIFEST_ENTRIES 派生）
  ...FR_DATA_MANIFEST_ENTRIES,
  // <codemod:append FR_PACK_MANIFEST>
} satisfies Record<FrLayerKey, LayerManifestEntry>;
