// 盧森堡國家包：manifest.ts（2026-12-01；比照荷蘭國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LuDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { LU_DATA_SPECS, phText } from "./luDataLayers";
import { Bike, Dumbbell, Package, TriangleAlert, Utensils, Activity, Bird, Building2, Bus, Cable, CloudSun, Cross, Droplet, Droplets, Factory, Flame, Footprints, Fuel, Gauge, GlassWater, Grape, LandPlot, Mail, Map, Mountain, Plane, PlugZap, Radiation, RadioTower, Recycle, Route, Siren, SquareParking, Tent, TrainTrack, TreeDeciduous, Trees, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 盧森堡第 0–13 波 46 層（2026-12-01）：規格在 luDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：12 Cantons、100 Communes。 */
const LU_DATA_ENTRY_META: Record<LuDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  luAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["盧森堡", "行政區", "邊界", "Canton", "Commune"] },
  luPopulation: { theme: "人口社經", group: "人口分布", zh: "1 km 人口格網", alt: "Population Grid (1 km)", icon: Users, topics: ["盧森堡", "人口", "人口格網", "STATEC"] },
  luBuildings: { theme: "底圖", group: "建成環境", zh: "建物輪廓", alt: "Building Footprints", icon: Building2, topics: ["盧森堡", "建物", "房屋", "BD-L-GeoBase"] },
  luZoning: { theme: "底圖", group: "土地使用分區 Zoning", zh: "土地使用分區（PAG）", alt: "Land-use Zoning (PAG)", icon: LandPlot, topics: ["盧森堡", "土地使用", "分區", "PAG", "都市計畫"] },
  luBusinessZones: { theme: "工商登記", group: "產業園區", zh: "經濟活動區規劃", alt: "Business Zone Plan (PSZAE)", icon: Factory, topics: ["盧森堡", "工業區", "經濟活動區", "PSZAE"] },
  luTransitStops: { theme: "交通", group: "公車", zh: "大眾運輸站", alt: "Public Transport Stops", icon: Bus, topics: ["盧森堡", "公車站", "火車站", "電車", "大眾運輸", "GTFS"] },
  luRailways: { theme: "交通", group: "鐵路", zh: "鐵路與車站", alt: "Railways & Stations", icon: TrainTrack, topics: ["盧森堡", "鐵路", "CFL", "車站"] },
  luAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機坪", alt: "Airports & Helipads", icon: Plane, topics: ["盧森堡", "機場", "直升機坪", "Findel"] },
  luParkRide: { theme: "交通", group: "停車", zh: "P+R 轉乘停車場", alt: "Park + Ride", icon: SquareParking, topics: ["盧森堡", "停車場", "轉乘", "P+R"] },
  luUasZones: { theme: "交通", group: "機場與港口", zh: "無人機地理區", alt: "UAS Geographical Zones", icon: Plane, topics: ["盧森堡", "無人機", "空域", "禁航"] },
  luRoadAccidents: { theme: "交通", group: "交通事故", zh: "致命交通事故", alt: "Fatal Road Accidents", icon: Siren, topics: ["盧森堡", "交通事故", "死亡事故", "車禍"] },
  luSpeedCameras: { theme: "交通", group: "道路設施", zh: "測速照相", alt: "Speed Cameras", icon: Gauge, topics: ["盧森堡", "測速", "照相", "區間測速"] },
  luPowerPlants: { theme: "能源", group: "發電", zh: "大型發電機組", alt: "Power Plants", icon: Factory, topics: ["盧森堡", "發電廠", "抽蓄", "Vianden", "天然氣"] },
  luPowerGrid: { theme: "能源", group: "電網", zh: "電網", alt: "Power Grid", icon: Cable, topics: ["盧森堡", "輸電線", "變電站", "電網"] },
  luRenewables: { theme: "能源", group: "再生能源", zh: "風機", alt: "Wind Turbines", icon: Wind, topics: ["盧森堡", "風電", "風機", "再生能源"] },
  luWindRestrictions: { theme: "能源", group: "再生能源", zh: "風機限制區", alt: "Wind Turbine Restriction Zones", icon: Wind, topics: ["盧森堡", "風機", "航空限制", "雷達"] },
  luGasPipelines: { theme: "能源", group: "油氣", zh: "油氣管線與儲槽", alt: "Oil & Gas Pipelines", icon: Flame, topics: ["盧森堡", "天然氣", "管線", "儲槽"] },
  luFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["盧森堡", "加油站"] },
  luEvCharging: { theme: "能源", group: "充電站", zh: "電動車充電站", alt: "EV Charging", icon: PlugZap, topics: ["盧森堡", "充電站", "電動車", "Chargy"] },
  luFireStations: { theme: "執法治安", group: "消防", zh: "消防救護站", alt: "Fire & Rescue Centres", icon: Siren, topics: ["盧森堡", "消防", "救護", "CGDIS"] },
  luBathingWater: { theme: "觀光", group: "玩・自然", zh: "浴場水域", alt: "Bathing Sites", icon: Waves, topics: ["盧森堡", "游泳", "浴場", "湖泊"] },
  luWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["盧森堡", "污水處理廠", "下水道"] },
  luWaterLevelStations: { theme: "水資源", group: "水文測站", zh: "河川水位站", alt: "Water-level Stations", icon: Gauge, topics: ["盧森堡", "水位", "測站", "河川"] },
  luWatersheds: { theme: "水資源", group: "流域", zh: "流域與子流域", alt: "Watersheds", icon: Waves, topics: ["盧森堡", "流域", "集水區"] },
  luDrinkingWater: { theme: "水資源", group: "自來水", zh: "飲用水蓄水池", alt: "Drinking-water Reservoirs", icon: Droplet, topics: ["盧森堡", "自來水", "蓄水池", "配水池"] },
  luRiverBarriers: { theme: "水資源", group: "水利設施", zh: "河川橫向構造物", alt: "River Barriers", icon: Droplets, topics: ["盧森堡", "堰", "攔河", "魚道"] },
  luWaterProtection: { theme: "環境氣候", group: "土壤地下水", zh: "飲用水保護區", alt: "Drinking-water Protection Zones", icon: Droplet, topics: ["盧森堡", "水源保護區", "地下水"] },
  luFloodZones: { theme: "災害", group: "淹水", zh: "1995 年 Alzette 洪水實際範圍", alt: "1995 Alzette Flood Extent", icon: Waves, topics: ["盧森堡", "淹水", "洪水", "洪氾區", "Mosel"] },
  luEarthquakes: { theme: "災害", group: "地震", zh: "地震", alt: "Earthquakes", icon: Activity, topics: ["盧森堡", "地震", "EMSC"] },
  luMines: { theme: "災害", group: "地層下陷", zh: "礦區與採石場", alt: "Mines & Quarries", icon: Mountain, topics: ["盧森堡", "礦坑", "採石場", "Minette", "地層下陷"] },
  luRadon: { theme: "環境氣候", group: "環境污染", zh: "室內氡氣", alt: "Indoor Radon", icon: Radiation, topics: ["盧森堡", "氡氣", "輻射", "室內空氣"] },
  luWasteFacilities: { theme: "廢棄物", group: "處理設施", zh: "廢棄物設施", alt: "Waste Facilities", icon: Recycle, topics: ["盧森堡", "回收中心", "掩埋場", "垃圾"] },
  luWeatherStations: { theme: "環境氣候", group: "氣象站", zh: "農業氣象站", alt: "Agrometeorological Stations", icon: CloudSun, topics: ["盧森堡", "氣象站", "ASTA"] },
  luIndustrialIed: { theme: "環境氣候", group: "工業污染源", zh: "IED 工業設施", alt: "IED Industrial Installations", icon: Factory, topics: ["盧森堡", "工業", "排放", "IED"] },
  luVineyards: { theme: "農業", group: "作物", zh: "葡萄園", alt: "Vineyards", icon: Grape, topics: ["盧森堡", "葡萄園", "葡萄酒", "Mosel"] },
  luPublicForests: { theme: "自然保育", group: "林地", zh: "公有林", alt: "Public Forests", icon: Trees, topics: ["盧森堡", "森林", "公有林", "ANF"] },
  luNatura2000: { theme: "自然保育", group: "保護區", zh: "Natura 2000", alt: "Natura 2000", icon: Bird, topics: ["盧森堡", "保護區", "Natura 2000", "鳥類"] },
  luRamsar: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Sites", icon: Waves, topics: ["盧森堡", "濕地", "Ramsar"] },
  luEcoConnectivity: { theme: "自然保育", group: "關鍵棲地", zh: "河川生態連通", alt: "River Ecological Connectivity", icon: Route, topics: ["盧森堡", "生態廊道", "河川", "棲地"] },
  luRemarkableTrees: { theme: "自然保育", group: "保護區", zh: "受保護名木", alt: "Remarkable Trees", icon: TreeDeciduous, topics: ["盧森堡", "名木", "老樹", "樹木"] },
  luHikingTrails: { theme: "觀光", group: "玩・自然", zh: "健行步道", alt: "Hiking Trails", icon: Footprints, topics: ["盧森堡", "步道", "健行", "登山"] },
  luTourism: { theme: "觀光", group: "住宿", zh: "露營區、旅館與遊客中心", alt: "Campsites, Hotels & Tourist Offices", icon: Tent, topics: ["盧森堡", "露營", "旅館", "遊客中心"] },
  luCemeteries: { theme: "殯葬", group: "點位", zh: "墓園", alt: "Cemeteries", icon: Cross, topics: ["盧森堡", "墓園", "公墓", "森林墓園"] },
  luPostalPoints: { theme: "基礎建設", group: "郵政與便民", zh: "郵政據點", alt: "Postal Points", icon: Mail, topics: ["盧森堡", "郵局", "郵政", "包裹"] },
  luMobileBaseStations: { theme: "基礎建設", group: "通訊塔", zh: "行動通訊基地台", alt: "Mobile Base Stations", icon: RadioTower, topics: ["盧森堡", "基地台", "電信", "行動網路"] },
  luDrinkingFountains: { theme: "基礎建設", group: "公共設施", zh: "公共飲水台", alt: "Drinking Fountains", icon: GlassWater, topics: ["盧森堡", "飲水台", "飲水機"] },
  // 補洞（2026-12-15）
  luTransitRoutes: { theme: "交通", group: "公共運輸路線", zh: "運輸路線", alt: "Public Transport Routes", icon: Route, topics: ["盧森堡", "公車", "鐵路", "輕軌", "GTFS", "路線"] },
  luCycleNetwork: { theme: "交通", group: "自行車", zh: "國家自行車道", alt: "National Cycle Paths", icon: Bike, topics: ["盧森堡", "自行車", "自行車道", "PC"] },
  luRoadClasses: { theme: "交通", group: "道路", zh: "國道功能分類", alt: "State Road Classes", icon: Route, topics: ["盧森堡", "道路", "國道", "高速公路", "功能分類"] },
  luPlanningAreas: { theme: "底圖", group: "土地使用分區 Zoning", zh: "規劃補充區", alt: "Planning Areas (PAP, ZAE)", icon: LandPlot, topics: ["盧森堡", "PAP", "ZAE", "綠帶", "先買權", "都市計畫"] },
  luHazardSites: { theme: "環境氣候", group: "工業污染源", zh: "重大危險設施", alt: "Seveso & E-PRTR Sites", icon: TriangleAlert, topics: ["盧森堡", "SEVESO", "E-PRTR", "危險設施", "工業"] },
  luMediumCombustion: { theme: "環境氣候", group: "工業污染源", zh: "中型燃燒設施", alt: "Medium Combustion Plants", icon: Flame, topics: ["盧森堡", "燃燒設施", "鍋爐", "空氣污染"] },
  luBiowaste: { theme: "廢棄物", group: "處理設施", zh: "生質廢棄物設施", alt: "Biowaste Facilities", icon: Recycle, topics: ["盧森堡", "沼氣", "堆肥", "生質廢棄物"] },
  luParcelLockers: { theme: "基礎建設", group: "郵政與便民", zh: "包裹自動櫃機", alt: "Parcel Lockers", icon: Package, topics: ["盧森堡", "包裹櫃", "物流", "ILR"] },
  luCityFacilities: { theme: "基礎建設", group: "公共設施", zh: "盧森堡市遊戲場與回收", alt: "City Playgrounds & Recycling", icon: Recycle, topics: ["盧森堡", "遊戲場", "回收", "盧森堡市"] },
  luOsmAmenities: { theme: "基礎建設", group: "公共設施", zh: "公廁、飲水與回收點", alt: "Toilets, Drinking Water & Recycling (OSM)", icon: Droplet, topics: ["盧森堡", "公廁", "飲水", "回收", "垃圾桶", "OSM"] },
  luSportsLeisure: { theme: "觀光", group: "玩・自然", zh: "運動與休閒設施", alt: "Sports & Leisure Sites", icon: Dumbbell, topics: ["盧森堡", "運動", "休閒", "Our 自然公園"] },
  luRestaurants: { theme: "觀光", group: "餐飲", zh: "餐廳", alt: "Restaurants", icon: Utensils, topics: ["盧森堡", "餐廳", "美食", "Visit Luxembourg"] },
  luRadioMeasure: { theme: "基礎建設", group: "通訊塔", zh: "電波量測點與小基地台", alt: "EMF Measurement Points & Small Cells", icon: RadioTower, topics: ["盧森堡", "電磁場", "量測點", "小基地台", "電波地籍"] },
  luRescuePoints: { theme: "執法治安", group: "消防", zh: "森林急救集合點", alt: "Forest Rescue Points", icon: Siren, topics: ["盧森堡", "急救", "森林", "救護", "CGDIS"] },
  luFloodHazard: { theme: "災害", group: "淹水", zh: "洪水危害範圍", alt: "Flood Hazard Extents (10/100-year, Extreme)", icon: Waves, topics: ["盧森堡", "洪水", "淹水潛勢", "100 年", "危害圖"] },
  luPowerMasts: { theme: "能源", group: "電網", zh: "輸配電鐵塔與變壓器", alt: "Electricity Masts & Transformers", icon: Cable, topics: ["盧森堡", "電塔", "電桿", "變壓器", "INSPIRE"] },
  luOsmPower: { theme: "能源", group: "再生能源", zh: "小型發電設施（OSM）", alt: "Small Generation Units (OSM)", icon: PlugZap, topics: ["盧森堡", "光電", "風力", "水力", "沼氣", "OSM"] },
  luGasZones: { theme: "能源", group: "油氣", zh: "天然氣供應區", alt: "Natural Gas Supply Areas", icon: Flame, topics: ["盧森堡", "天然氣", "供應區", "Creos"] },
  luWaterQuality: { theme: "水資源", group: "水質與污水", zh: "水質監測站", alt: "Water-Quality Monitoring Stations", icon: Droplets, topics: ["盧森堡", "水質", "監測站", "水框架指令"] },
  luGroundwaterPoints: { theme: "水資源", group: "地下水", zh: "地下水點位", alt: "Groundwater Points", icon: Droplet, topics: ["盧森堡", "地下水", "鑽孔", "泉水", "取水點"] },
  luRivers: { theme: "水資源", group: "流域", zh: "河川水體", alt: "River Water Bodies", icon: Waves, topics: ["盧森堡", "河川", "水體", "水框架指令"] },
  luForestDistricts: { theme: "自然保育", group: "林地", zh: "森林分區與自然步道", alt: "Forest Districts & Nature Trails", icon: Trees, topics: ["盧森堡", "森林", "分區", "自然步道", "ANF"] },
  luBiosphere: { theme: "自然保育", group: "保護區", zh: "Minett 生物圈", alt: "Minett Biosphere Zones", icon: Mountain, topics: ["盧森堡", "生物圈", "UNESCO", "Minett", "核心區"] },
  luSettlementCores: { theme: "人口社經", group: "人口分布", zh: "居住核心", alt: "Settlement Cores", icon: Users, topics: ["盧森堡", "居住核心", "聚落", "人口"] },
};

const LU_DATA_MANIFEST_ENTRIES = Object.fromEntries(LU_DATA_SPECS.map((spec) => {
  const m = LU_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "LU", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/lu/build_waves.py；Commune 歸屬以 ACT limadmin 市鎮面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（盧森堡規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `盧森堡${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<LuDataKey, LayerManifestEntry>;


export const LU_PACK_MANIFEST = {
  // 🇱🇺 盧森堡 Luxembourg（2026-12-01 第 0–13 波 46 層；全部由 LU_DATA_MANIFEST_ENTRIES 派生）
  ...LU_DATA_MANIFEST_ENTRIES,
  // <codemod:append LU_PACK_MANIFEST>
} satisfies Record<LuDataKey, LayerManifestEntry>;
