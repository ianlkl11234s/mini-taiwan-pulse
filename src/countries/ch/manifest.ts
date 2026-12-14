// 瑞士國家包：manifest.ts（2026-12-01；比照荷蘭國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { CH_DATA_KEYS, type ChDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { CH_DATA_SPECS, phText } from "./chDataLayers";
import { Activity, Anchor, Bike, Bird, Bus, Cable, CloudSun, Drone, Droplet, Droplets, Factory, Flame, Footprints, Fuel, Gauge, Landmark, Lightbulb, Map, Mountain, Plane, Radiation, Route, Ship, Siren, Snowflake, Tent, Thermometer, TrainTrack, Trees, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 瑞士第 0–5、11 波 39 層（2026-12-01）＋補洞 25 層（2026-12-14）：規格在 chDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：26 Kantone、2,110 Gemeinden。 */
const CH_DATA_ENTRY_META: Record<ChDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  chAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["瑞士", "行政區", "邊界", "州", "Kanton", "市鎮", "Gemeinde"] },
  chPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["瑞士", "人口", "人口密度", "STATPOP"] },
  chTransitStops: { theme: "交通", group: "公車", zh: "大眾運輸站", alt: "Public Transport Stops", icon: Bus, topics: ["瑞士", "公車站", "火車站", "電車", "纜車", "大眾運輸"] },
  chRailways: { theme: "交通", group: "鐵路", zh: "鐵路", alt: "Railways", icon: TrainTrack, topics: ["瑞士", "鐵路", "SBB", "軌距"] },
  chMainRoads: { theme: "交通", group: "公路", zh: "國道與主要道路", alt: "National & Main Roads", icon: Route, topics: ["瑞士", "公路", "國道", "高速公路"] },
  chAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["瑞士", "機場", "直升機場"] },
  chPowerPlants: { theme: "能源", group: "發電", zh: "發電廠", alt: "Power Plants", icon: Factory, topics: ["瑞士", "發電廠", "水力", "核電", "太陽能"] },
  chPowerGrid: { theme: "能源", group: "電網", zh: "電網", alt: "Power Grid", icon: Cable, topics: ["瑞士", "輸電線", "變電所", "電網"] },
  chRenewables: { theme: "能源", group: "再生能源", zh: "風機、高山光電與生質氣", alt: "Wind, Alpine Solar & Biogas", icon: Wind, topics: ["瑞士", "風電", "太陽能", "生質能", "再生能源"] },
  chGasPipelines: { theme: "能源", group: "油氣", zh: "高壓輸氣管線", alt: "High-pressure Pipelines", icon: Flame, topics: ["瑞士", "天然氣", "管線", "石油"] },
  chThermalNetworks: { theme: "能源", group: "發電", zh: "區域供熱網", alt: "District Heating Networks", icon: Flame, topics: ["瑞士", "區域供熱", "熱網", "暖氣"] },
  chFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["瑞士", "加油站"] },
  chEarthquakes: { theme: "災害", group: "地震", zh: "地震", alt: "Earthquakes", icon: Activity, topics: ["瑞士", "地震", "SED"] },
  chSeismicZones: { theme: "災害", group: "地震", zh: "地震分區與地盤", alt: "Seismic Zones & Ground Classes", icon: Activity, topics: ["瑞士", "地震分區", "地盤", "耐震", "SIA 261"] },
  chHazardIndication: { theme: "災害", group: "崩塌", zh: "山區危險提示圖", alt: "Natural Hazard Indication", icon: Mountain, topics: ["瑞士", "落石", "崩塌", "土石流", "雪崩", "危險圖"] },
  chAvalancheAccidents: { theme: "災害", group: "積雪", zh: "雪崩事故", alt: "Avalanche Accidents", icon: Snowflake, topics: ["瑞士", "雪崩", "事故", "SLF"] },
  chImisStations: { theme: "災害", group: "積雪", zh: "雪況與風測站", alt: "Snow & Wind Stations", icon: Snowflake, topics: ["瑞士", "積雪", "雪況", "測站", "IMIS"] },
  chGlaciers: { theme: "環境氣候", group: "永凍土與冰川", zh: "冰河", alt: "Glaciers", icon: Mountain, topics: ["瑞士", "冰河", "冰川", "GLAMOS"] },
  chNuclear: { theme: "災害", group: "核安", zh: "核電廠與緊急計畫區", alt: "Nuclear Plants & Emergency Zones", icon: Radiation, topics: ["瑞士", "核電", "核安", "緊急計畫區"] },
  chMajorAccident: { theme: "災害", group: "管線與儲槽", zh: "重大事故法規範圍", alt: "Major-accident Zones", icon: Siren, topics: ["瑞士", "工安", "重大事故", "危險品"] },
  chRivers: { theme: "水資源", group: "河川", zh: "河川與湖泊", alt: "Rivers & Lakes", icon: Waves, topics: ["瑞士", "河川", "湖泊", "水庫"] },
  chHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrological Stations", icon: Gauge, topics: ["瑞士", "水質", "水溫", "測站"] },
  chDams: { theme: "水資源", group: "水利設施", zh: "水壩", alt: "Dams", icon: Droplets, topics: ["瑞士", "水壩", "水庫"] },
  chGroundwaterProtection: { theme: "環境氣候", group: "土壤地下水", zh: "地下水保護區", alt: "Groundwater Protection Zones", icon: Droplet, topics: ["瑞士", "地下水", "水源保護區"] },
  chWaterFacilities: { theme: "水資源", group: "自來水", zh: "水務設施", alt: "Water Facilities", icon: Droplet, topics: ["瑞士", "自來水", "淨水廠", "配水池", "水塔"] },
  chWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["瑞士", "污水處理廠", "下水道"] },
  chIncinerators: { theme: "廢棄物", group: "處理設施", zh: "垃圾焚化廠", alt: "Waste Incineration Plants", icon: Factory, topics: ["瑞士", "焚化廠", "垃圾"] },
  chContaminatedSites: { theme: "環境氣候", group: "土壤地下水", zh: "污染場址", alt: "Contaminated Sites", icon: Siren, topics: ["瑞士", "土壤污染", "污染場址", "射擊場"] },
  chWeatherStations: { theme: "環境氣候", group: "氣象站", zh: "氣象站", alt: "Weather Stations", icon: CloudSun, topics: ["瑞士", "氣象站", "MeteoSwiss"] },
  chAirQualityStations: { theme: "環境氣候", group: "空氣品質", zh: "空品測站", alt: "Air-quality Stations", icon: Wind, topics: ["瑞士", "空氣品質", "空品", "NABEL"] },
  chBathingWater: { theme: "觀光", group: "玩・自然", zh: "游泳水域", alt: "Bathing Sites", icon: Waves, topics: ["瑞士", "游泳", "湖泊", "水質"] },
  chParks: { theme: "自然保育", group: "保護區", zh: "國家公園與自然公園", alt: "National & Nature Parks", icon: Trees, topics: ["瑞士", "國家公園", "自然公園"] },
  chWildlifeReserves: { theme: "自然保育", group: "保護區", zh: "狩獵禁區與鳥類保護區", alt: "Hunting Ban Areas & Bird Reserves", icon: Bird, topics: ["瑞士", "野生動物", "狩獵禁區", "鳥類保護區"] },
  chFloodplains: { theme: "自然保育", group: "濕地", zh: "河灘地", alt: "Floodplains", icon: Waves, topics: ["瑞士", "河灘地", "Auen", "濕地"] },
  chMoors: { theme: "自然保育", group: "濕地", zh: "高位與低位沼澤", alt: "Raised Bogs & Fens", icon: Trees, topics: ["瑞士", "沼澤", "濕地"] },
  chAmphibianSites: { theme: "自然保育", group: "保護區", zh: "兩棲類產卵地", alt: "Amphibian Breeding Sites", icon: Bird, topics: ["瑞士", "兩棲類", "青蛙", "產卵地"] },
  chDryMeadows: { theme: "自然保育", group: "保護區", zh: "乾草原與乾牧場", alt: "Dry Meadows & Pastures", icon: Trees, topics: ["瑞士", "乾草原", "草地", "生物多樣性"] },
  chLandscapesBln: { theme: "自然保育", group: "保護區", zh: "國家級景觀（BLN）", alt: "Landscapes of National Importance (BLN)", icon: Mountain, topics: ["瑞士", "景觀", "自然紀念物", "BLN"] },
  chRamsar: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Wetlands", icon: Bird, topics: ["瑞士", "Ramsar", "濕地"] },
  // 補洞（2026-12-14，25 層）
  chRhineWaterway: { theme: "交通", group: "航道", zh: "萊茵大型航運水道", alt: "Rhine Waterway", icon: Waves, topics: ["瑞士", "萊茵河", "水道", "航運", "貨船", "巴塞爾"] },
  chShippingLines: { theme: "交通", group: "航道", zh: "湖泊與河川航線", alt: "Lake & River Boat Lines", icon: Ship, topics: ["瑞士", "航線", "渡輪", "遊船", "日內瓦湖", "蘇黎世湖"] },
  chHarboursOsm: { theme: "交通", group: "機場與港口", zh: "港口與遊艇碼頭（OSM）", alt: "Harbours & Marinas (OSM)", icon: Anchor, topics: ["瑞士", "港口", "碼頭", "遊艇", "巴塞爾港"] },
  chNavMarksOsm: { theme: "交通", group: "航道", zh: "助航設施（OSM）", alt: "Navigation Marks (OSM)", icon: Lightbulb, topics: ["瑞士", "暴風警示燈", "燈塔", "浮標", "立標"] },
  chSharedMobility: { theme: "交通", group: "共享運具", zh: "共享運具站點", alt: "Shared Mobility Stations", icon: Bike, topics: ["瑞士", "共享單車", "共享汽車", "滑板車", "sharedmobility"] },
  chCycleRoutes: { theme: "觀光", group: "戶外遊憩地", zh: "單車與直排輪路線", alt: "Cycling & Skating Routes", icon: Bike, topics: ["瑞士", "單車", "登山車", "直排輪", "SchweizMobil"] },
  chHikingRoutes: { theme: "觀光", group: "戶外遊憩地", zh: "健行路線", alt: "Hiking Routes", icon: Footprints, topics: ["瑞士", "健行", "步道", "登山", "SchweizMobil"] },
  chDroneZones: { theme: "交通", group: "機場與港口", zh: "無人機限制區", alt: "Drone Restriction Zones", icon: Drone, topics: ["瑞士", "無人機", "空拍", "限航區"] },
  chLeisureFacilities: { theme: "觀光", group: "戶外遊憩地", zh: "露營、泳池與休閒場地", alt: "Campsites, Pools & Leisure", icon: Tent, topics: ["瑞士", "露營", "游泳池", "高爾夫", "動物園"] },
  chNaturalSights: { theme: "觀光", group: "玩・自然", zh: "瀑布、洞穴與觀景點", alt: "Waterfalls, Caves & Viewpoints", icon: Mountain, topics: ["瑞士", "瀑布", "洞穴", "觀景點", "漂礫", "湧泉"] },
  chUnescoNature: { theme: "觀光", group: "玩・自然", zh: "世界自然遺產", alt: "Natural World Heritage", icon: Landmark, topics: ["瑞士", "世界遺產", "UNESCO", "少女峰", "阿萊奇冰河"] },
  chThermalWaters: { theme: "觀光", group: "玩・自然", zh: "溫泉與熱水井", alt: "Thermal Waters", icon: Thermometer, topics: ["瑞士", "溫泉", "熱水", "地熱", "鑽井"] },
  chHistoricEarthquakes: { theme: "災害", group: "地震", zh: "歷史地震（1295–1991）", alt: "Historical Earthquakes (1295–1991)", icon: Activity, topics: ["瑞士", "歷史地震", "巴塞爾地震", "ECOS"] },
  chNaturalEvents: { theme: "災害", group: "崩塌", zh: "自然災害事件紀錄", alt: "Natural Hazard Events", icon: Mountain, topics: ["瑞士", "洪水", "雪崩", "落石", "崩塌", "StorMe"] },
  chDeepGeothermal: { theme: "能源", group: "再生能源", zh: "深層地熱計畫", alt: "Deep Geothermal Projects", icon: Flame, topics: ["瑞士", "地熱", "深層地熱", "探勘許可"] },
  chWindPotential: { theme: "能源", group: "再生能源", zh: "風電潛力區", alt: "Wind Potential Areas", icon: Wind, topics: ["瑞士", "風電", "風力", "潛力區"] },
  chGaugingStations: { theme: "水資源", group: "水文測站", zh: "水位與流量測站", alt: "River & Lake Gauging Stations", icon: Gauge, topics: ["瑞士", "水位", "流量", "洪水警戒", "測站"] },
  chGroundwaterStations: { theme: "環境氣候", group: "土壤地下水", zh: "地下水測站", alt: "Groundwater Stations", icon: Gauge, topics: ["瑞士", "地下水", "湧泉", "NAQUA", "測站"] },
  chGroundwaterBodies: { theme: "環境氣候", group: "土壤地下水", zh: "地下水體", alt: "Groundwater Bodies", icon: Droplets, topics: ["瑞士", "地下水", "含水層", "喀斯特"] },
  chContaminatedTransport: { theme: "環境氣候", group: "土壤地下水", zh: "鐵路與機場污染場址", alt: "Railway & Airport Contaminated Sites", icon: Siren, topics: ["瑞士", "土壤污染", "污染場址", "鐵路", "機場"] },
  chContaminatedMilitary: { theme: "環境氣候", group: "土壤地下水", zh: "軍事污染場址", alt: "Military Contaminated Sites", icon: Siren, topics: ["瑞士", "土壤污染", "污染場址", "軍事", "射擊場"] },
  chWildlifeRestZones: { theme: "自然保育", group: "保護區", zh: "野生動物安寧區", alt: "Wildlife Rest Zones", icon: Bird, topics: ["瑞士", "野生動物", "安寧區", "滑雪", "雪鞋健行"] },
  chProNatura: { theme: "自然保育", group: "保護區", zh: "Pro Natura 保護區", alt: "Pro Natura Reserves", icon: Trees, topics: ["瑞士", "自然保護區", "Pro Natura"] },
  chWildlifeNetwork: { theme: "自然保育", group: "綠網與生態", zh: "野生動物廊道與通道", alt: "Wildlife Corridors & Crossings", icon: Route, topics: ["瑞士", "野生動物", "廊道", "動物通道", "綠橋"] },
  chAmphibianRoads: { theme: "自然保育", group: "綠網與生態", zh: "兩棲類道路衝突點", alt: "Amphibian Road Conflicts", icon: Bird, topics: ["瑞士", "兩棲類", "青蛙", "路殺", "道路"] },
};

/** 補洞層（2026-12-14）：key 排在原 39 層之後，管線是 build_fill.py。 */
const CH_FILL_KEYS: ReadonlySet<ChDataKey> = new Set(CH_DATA_KEYS.slice(39));

const CH_DATA_MANIFEST_ENTRIES = Object.fromEntries(CH_DATA_SPECS.map((spec) => {
  const m = CH_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "CH", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/ch/${CH_FILL_KEYS.has(spec.key) ? "build_fill.py" : "build_waves.py"}；Gemeinde 歸屬以 swissBOUNDARIES3D 市鎮面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（瑞士規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `瑞士${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<ChDataKey, LayerManifestEntry>;


export const CH_PACK_MANIFEST = {
  // 🇨🇭 瑞士 Switzerland（2026-12-01 第 0–5、11 波 39 層，12-14 補 25 層；全部由 CH_DATA_MANIFEST_ENTRIES 派生）
  ...CH_DATA_MANIFEST_ENTRIES,
  // <codemod:append CH_PACK_MANIFEST>
} satisfies Record<ChDataKey, LayerManifestEntry>;
