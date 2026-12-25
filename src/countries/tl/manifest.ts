// 東帝汶國家包：manifest.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { TlDataKey, TlLayerKey, TlRasterKey } from "./keys";
import { TL_GRID_SPECS } from "../../data/seaGridSpecs";
import { TL_RASTER_SPECS } from "../../data/seaGridSpecs";
import { seaGridManifest, seaRasterManifest } from "../../data/seaGridPack";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { TL_DATA_SPECS, phText } from "./tlDataLayers";
import { Thermometer, Activity, Anchor, Banknote, Bird, Building2, Cable, Castle, Church, Clock, Droplet, Droplets, Dumbbell, Factory, Flame, Footprints, Fuel, Gift, GraduationCap, HardHat, Hospital, Landmark, Layers, Leaf, Library, Map, MapPin, Mountain, Plane, Route, School, ShieldCheck, Ship, SquareParking, Store, TreePine, Trees, TrendingDown, TriangleAlert, Users, Utensils, Waves, Waypoints, Wheat, Wind, type LucideIcon } from "lucide-react";

/** 東帝汶第 0–8 波 48 層（2026-12-18）：規格在 tlDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：東帝汶全境（14 municipality、65 administrative post、442 suco）。 */
const TL_DATA_ENTRY_META: Record<TlDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  tlLstModis2024: { theme: "環境氣候", group: "地表溫度", zh: "地表溫度（衛星，2024）", alt: "Land Surface Temperature (2024)", icon: Thermometer, topics: ["東帝汶", "地表溫度", "熱島", "MODIS", "LST"] },
  tlAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["東帝汶", "行政區", "邊界", "municipality", "post"] },
  tlPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度（post）", alt: "Population Density (post)", icon: Users, topics: ["東帝汶", "人口", "人口密度", "普查"] },
  tlPopulationSuco: { theme: "人口社經", group: "人口分布", zh: "村（suco）人口", alt: "Suco Population", icon: Users, topics: ["東帝汶", "人口", "suco", "普查"] },
  tlPlaces: { theme: "底圖", group: "地名", zh: "聚落與地名（OSM）", alt: "Places (OSM)", icon: MapPin, topics: ["東帝汶", "地名", "聚落", "OSM"] },
  tlBuildings: { theme: "人口社經", group: "建物", zh: "建物輪廓（OSM）", alt: "Building Footprints (OSM)", icon: Building2, topics: ["東帝汶", "建物", "建築", "OSM"] },
  tlLandCover: { theme: "人口社經", group: "土地利用", zh: "土地覆蓋（WorldCover）", alt: "Land Cover (WorldCover)", icon: Layers, topics: ["東帝汶", "土地覆蓋", "土地利用", "WorldCover"] },
  tlCensusSocioeconomic: { theme: "人口社經", group: "社經指標", zh: "識字與在學（municipality）", alt: "Literacy & Schooling", icon: GraduationCap, topics: ["東帝汶", "識字率", "在學率", "住宅空置", "普查"] },
  tlMpiPoverty: { theme: "人口社經", group: "貧窮", zh: "多維貧窮指數（MPI）", alt: "Multidimensional Poverty (MPI)", icon: TrendingDown, topics: ["東帝汶", "貧窮", "MPI", "DHS"] },
  tlWfpMarkets: { theme: "農業", group: "糧價市場", zh: "糧價市場（WFP）", alt: "Food Price Markets (WFP)", icon: Wheat, topics: ["東帝汶", "糧價", "市場", "米價", "WFP"] },
  tlSchools: { theme: "教育", group: "學校", zh: "學校（Mapa Eskola）", alt: "Schools (Mapa Eskola)", icon: School, topics: ["東帝汶", "學校", "基礎教育", "學前", "技職"] },
  tlSchoolGrounds: { theme: "教育", group: "學校", zh: "校地範圍（OSM）", alt: "School Grounds (OSM)", icon: School, topics: ["東帝汶", "校地", "學校", "OSM"] },
  tlSpeciesOccurrences: { theme: "自然保育", group: "物種", zh: "物種出現紀錄（GBIF）", alt: "Species Occurrences (GBIF)", icon: Bird, topics: ["東帝汶", "物種", "生物多樣性", "GBIF", "IUCN"] },
  tlGmwMangroves: { theme: "自然保育", group: "紅樹林", zh: "紅樹林分布", alt: "Mangroves", icon: Trees, topics: ["東帝汶", "紅樹林", "Global Mangrove Watch"] },
  tlProtectedAreas: { theme: "自然保育", group: "保護區", zh: "保護區（WDPCA）", alt: "Protected Areas (WDPCA)", icon: ShieldCheck, topics: ["東帝汶", "保護區", "WDPCA", "Protected Planet"] },
  tlCemeteries: { theme: "文化", group: "墓區", zh: "墓區（OSM）", alt: "Cemeteries (OSM)", icon: Landmark, topics: ["東帝汶", "墓區", "墓園", "OSM"] },
  tlCulturalVenues: { theme: "文化", group: "文化場館", zh: "文化與藝文場館（OSM）", alt: "Cultural Venues (OSM)", icon: Library, topics: ["東帝汶", "博物館", "圖書館", "社區中心", "OSM"] },
  tlHeritageSites: { theme: "文化", group: "歷史與紀念地", zh: "歷史與紀念地（OSM）", alt: "Historic Sites (OSM)", icon: Castle, topics: ["東帝汶", "紀念碑", "遺址", "堡壘", "OSM"] },
  tlWorshipPlaces: { theme: "宗教", group: "宗教場所", zh: "宗教場所（OSM）", alt: "Places of Worship (OSM)", icon: Church, topics: ["東帝汶", "教堂", "清真寺", "宗教", "OSM"] },
  tlAnpOilGasFields: { theme: "能源", group: "油氣", zh: "油氣田與 PSC 區塊", alt: "Oil & Gas Fields and PSC Blocks", icon: Flame, topics: ["東帝汶", "油氣田", "PSC", "ANP", "Timor Sea"] },
  tlFuelStations: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["東帝汶", "加油站", "OSM"] },
  tlOilGasFacilities: { theme: "能源", group: "管線與儲槽", zh: "油氣管線與儲槽（OSM）", alt: "Oil & Gas Pipelines and Tanks (OSM)", icon: Flame, topics: ["東帝汶", "油氣管線", "儲槽", "OSM"] },
  tlPowerGeneration: { theme: "能源", group: "電廠", zh: "發電設施（OSM）", alt: "Power Generation (OSM)", icon: Factory, topics: ["東帝汶", "電廠", "太陽光電", "柴油發電", "OSM"] },
  tlPowerGrid: { theme: "能源", group: "電網", zh: "輸配電線與變電站（OSM）", alt: "Power Lines & Substations (OSM)", icon: Cable, topics: ["東帝汶", "電網", "變電站", "鐵塔", "OSM"] },
  tlNdviPost: { theme: "環境氣候", group: "植被", zh: "植被狀況（NDVI）", alt: "Vegetation Condition (NDVI)", icon: Leaf, topics: ["東帝汶", "NDVI", "植被", "乾旱", "WFP"] },
  tlUrbanTrees: { theme: "環境氣候", group: "樹木", zh: "單株樹木與行道樹（OSM）", alt: "Urban Trees (OSM)", icon: TreePine, topics: ["東帝汶", "樹木", "行道樹", "OSM"] },
  tlEarthquakes: { theme: "災害", group: "地震", zh: "周邊地震（USGS）", alt: "Earthquakes (USGS)", icon: Activity, topics: ["東帝汶", "地震", "USGS", "ComCat"] },
  tlFloodExposure: { theme: "災害", group: "淹水", zh: "洪水暴露人口", alt: "Flood Exposure", icon: Waves, topics: ["東帝汶", "洪水", "暴露", "HeiGIT"] },
  tlGar15Exposure: { theme: "災害", group: "暴露", zh: "資本存量與人口暴露（GAR15）", alt: "Capital Stock & Exposure (GAR15)", icon: TriangleAlert, topics: ["東帝汶", "資本存量", "暴露", "GAR15", "UNDRR"] },
  tlHazardEvents: { theme: "災害", group: "災害事件", zh: "災害事件與氣旋路徑", alt: "Hazard Events & Cyclone Tracks", icon: Wind, topics: ["東帝汶", "災害事件", "GLIDE", "氣旋", "IBTrACS"] },
  tlHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫院、診所與藥局（OSM）", alt: "Hospitals, Clinics & Pharmacies (OSM)", icon: Hospital, topics: ["東帝汶", "醫院", "診所", "藥局", "OSM"] },
  tlHeigitAccess: { theme: "醫療", group: "可及性", zh: "醫療與學校可及性（HeiGIT）", alt: "Access to Health & Schools (HeiGIT)", icon: Clock, topics: ["東帝汶", "可及性", "醫院", "到院時間", "HeiGIT"] },
  tlIatiAidLocations: { theme: "基礎建設", group: "援助專案", zh: "國際援助專案地點（IATI）", alt: "Aid Activity Locations (IATI)", icon: Gift, topics: ["東帝汶", "援助", "IATI", "國際合作"] },
  tlPublicWorksProjects: { theme: "基礎建設", group: "公共工程", zh: "公共工程案（MOP）", alt: "Public Works Projects (MOP)", icon: HardHat, topics: ["東帝汶", "公共工程", "防洪", "道路", "MOP"] },
  tlMarineEez: { theme: "海洋", group: "海域", zh: "專屬經濟海域", alt: "Exclusive Economic Zone", icon: Anchor, topics: ["東帝汶", "專屬經濟海域", "EEZ", "聯合區", "Timor Sea"] },
  tlSportsVenues: { theme: "運動休閒", group: "運動場館", zh: "運動場館（OSM）", alt: "Sports Venues (OSM)", icon: Dumbbell, topics: ["東帝汶", "運動", "球場", "游泳池", "OSM"] },
  tlBanksAtm: { theme: "基礎建設", group: "銀行與郵局", zh: "銀行與提款機（OSM）", alt: "Banks & ATMs (OSM)", icon: Banknote, topics: ["東帝汶", "銀行", "提款機", "OSM"] },
  tlPostalServices: { theme: "基礎建設", group: "銀行與郵局", zh: "郵局、市集與商店（OSM）", alt: "Post Offices, Markets & Shops (OSM)", icon: Store, topics: ["東帝汶", "郵局", "市集", "商店", "OSM"] },
  tlNatureAttractions: { theme: "觀光", group: "自然景點", zh: "自然景點（OSM）", alt: "Natural Attractions (OSM)", icon: Mountain, topics: ["東帝汶", "海灘", "山峰", "觀景點", "溫泉", "OSM"] },
  tlStayEat: { theme: "觀光", group: "旅宿與餐飲", zh: "旅宿與餐飲（OSM）", alt: "Lodging & Dining (OSM)", icon: Utensils, topics: ["東帝汶", "旅館", "民宿", "餐廳", "咖啡館", "OSM"] },
  tlRoads: { theme: "交通", group: "公路", zh: "道路網（OSM）", alt: "Roads (OSM)", icon: Route, topics: ["東帝汶", "公路", "道路", "OSM"] },
  tlTrailsTracks: { theme: "交通", group: "步道", zh: "步道、林道與農路（OSM）", alt: "Trails & Tracks (OSM)", icon: Footprints, topics: ["東帝汶", "步道", "林道", "農路", "OSM"] },
  tlBridgesTunnels: { theme: "交通", group: "橋梁與隧道", zh: "橋梁與隧道（OSM）", alt: "Bridges & Tunnels (OSM)", icon: Waypoints, topics: ["東帝汶", "橋梁", "隧道", "涵洞", "OSM"] },
  tlFerryRoutes: { theme: "交通", group: "機場與港口", zh: "渡輪航線（OSM）", alt: "Ferry Routes (OSM)", icon: Ship, topics: ["東帝汶", "渡輪", "Atauro", "Oecusse", "OSM"] },
  tlParking: { theme: "交通", group: "停車", zh: "停車場（OSM）", alt: "Parking (OSM)", icon: SquareParking, topics: ["東帝汶", "停車場", "OSM"] },
  tlPortsAirports: { theme: "交通", group: "機場與港口", zh: "機場、直升機坪與碼頭（OSM）", alt: "Airports, Helipads & Piers (OSM)", icon: Anchor, topics: ["東帝汶", "機場", "直升機坪", "碼頭", "港口", "OSM"] },
  tlAirportsOurairports: { theme: "交通", group: "機場與港口", zh: "機場名冊（OurAirports）", alt: "Airports (OurAirports)", icon: Plane, topics: ["東帝汶", "機場", "ICAO", "OurAirports"] },
  tlWaterNetwork: { theme: "水資源", group: "河川", zh: "河川水系與水體（OSM）", alt: "Waterways & Water Bodies (OSM)", icon: Droplet, topics: ["東帝汶", "河川", "溪流", "水體", "濕地", "OSM"] },
  tlWaterFacilitiesOsm: { theme: "水資源", group: "水利設施", zh: "水利設施（OSM）", alt: "Water Facilities (OSM)", icon: Droplets, topics: ["東帝汶", "水井", "壩", "泵站", "水塔", "OSM"] },
};

const TL_DATA_MANIFEST_ENTRIES = Object.fromEntries(TL_DATA_SPECS.map((spec) => {
  const m = TL_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "TL", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/tl/build_waves.py；post 歸屬以 COD-AB 行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（東帝汶規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `東帝汶${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<TlDataKey, LayerManifestEntry>;


export const TL_PACK_MANIFEST = {
  // 🇹🇱 東帝汶 Timor-Leste（2026-12-18 第 0–8 波；全部由 TL_DATA_MANIFEST_ENTRIES 派生）
  ...TL_DATA_MANIFEST_ENTRIES,
  ...seaGridManifest(TL_DATA_MANIFEST_ENTRIES, TL_GRID_SPECS),
  ...seaRasterManifest<TlRasterKey>("TL", "東帝汶", TL_RASTER_SPECS),
  // <codemod:append TL_PACK_MANIFEST>
} satisfies Record<TlLayerKey, LayerManifestEntry>;
