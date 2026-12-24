// 柬埔寨國家包：manifest.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { KhDataKey, KhRasterKey } from "./keys";
import { KH_GRID_SPECS } from "../../data/seaGridSpecs";
import { seaGridManifest } from "../../data/seaGridPack";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { KH_DATA_SPECS, phText } from "./khDataLayers";
import { KH_RASTER_SPECS } from "./khRaster";
import { Anchor, Baby, Banknote, Beef, Bomb, Building2, Bus, Cable, Church, ClipboardList, CloudRain, Coins, Construction, Drill, Droplet, Droplets, Factory, Fence, Fish, Fuel, GraduationCap, Hospital, Hotel, Landmark, Layers, Library, Mail, Map, MapPin, Mountain, Pickaxe, Plane, Plug, PlugZap, RadioTower, Route, School, Sprout, Stethoscope, Store, Tent, Thermometer, Tractor, TrainFront, TreePine, Trees, TriangleAlert, Users, Vote, Waves, Wheat, Wind, Zap, type LucideIcon } from "lucide-react";

/** 柬埔寨第 0–7 波 75 層（2026-12-18）：規格在 khDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：25 省（khet）、203 郡（district）。 */
const KH_DATA_ENTRY_META: Record<KhDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  khFloodProne2013: { theme: "災害", group: "洪水", zh: "易淹區（2013 衛星判讀）", alt: "Flood-prone areas (2013 satellite)", icon: Waves, topics: ["柬埔寨", "易淹區", "淹水", "SERVIR", "flood"] },
  khMobileCoverage: { theme: "基礎建設", group: "通訊", zh: "行動網路涵蓋（業者宣稱）", alt: "Mobile coverage (operator claims)", icon: RadioTower, topics: ["柬埔寨", "行動網路", "涵蓋", "4G", "Smart", "Metfone", "Cellcard"] },
  khMangrovesGmw: { theme: "自然保育", group: "濕地與紅樹林", zh: "紅樹林（GMW 2025）", alt: "Mangroves (GMW 2025)", icon: Trees, topics: ["柬埔寨", "紅樹林", "mangrove", "Global Mangrove Watch"] },
  khAdminBoundaries: { theme: "底圖", group: "行政區界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["柬埔寨", "行政區", "邊界", "省", "郡", "鄉", "COD-AB"] },
  khPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度（省級）", alt: "Population Density (Province)", icon: Users, topics: ["柬埔寨", "人口", "人口密度", "COD-PS"] },
  khPopulationKontur: { theme: "人口社經", group: "人口分布", zh: "推估人口格網（Kontur）", alt: "Estimated Population Grid (Kontur)", icon: Users, topics: ["柬埔寨", "人口", "推估", "Kontur", "六角格"] },
  khCroplandOdc: { theme: "農業", group: "農地", zh: "農地與稻作生態系", alt: "Cropland & Rice Ecosystems", icon: Wheat, topics: ["柬埔寨", "農地", "水稻", "游耕", "稻作生態系", "ODC"] },
  khLivestock2011: { theme: "農業", group: "畜牧", zh: "畜牧戶與牲畜頭數（2011）", alt: "Livestock by Commune (2011)", icon: Beef, topics: ["柬埔寨", "畜牧", "牛", "豬", "家禽", "commune"] },
  khSoilsOdc: { theme: "農業", group: "土壤", zh: "土壤類型與肥力", alt: "Soil Types & Fertility", icon: Layers, topics: ["柬埔寨", "土壤", "肥力", "FAO", "ODC"] },
  khTracksOsm: { theme: "農業", group: "農林道路", zh: "農林產業道路（OSM）", alt: "Agricultural & Forest Tracks (OSM)", icon: Tractor, topics: ["柬埔寨", "農路", "林道", "track", "OSM"] },
  khPlaceNames: { theme: "底圖", group: "地名", zh: "地名（GeoNames）", alt: "Place Names (GeoNames)", icon: MapPin, topics: ["柬埔寨", "地名", "聚落", "山", "GeoNames"] },
  khPlacesOsm: { theme: "底圖", group: "地名", zh: "聚落地名（OSM）", alt: "Settlements (OSM)", icon: MapPin, topics: ["柬埔寨", "村", "聚落", "城鎮", "OSM"] },
  khEconomicLandConcessions: { theme: "房地產", group: "土地租讓", zh: "經濟土地租讓（ELC）", alt: "Economic Land Concessions", icon: Fence, topics: ["柬埔寨", "土地租讓", "ELC", "農業投資", "ODC"] },
  khLandRegistrationProgress: { theme: "房地產", group: "土地登記", zh: "系統性土地登記進度（2014）", alt: "Systematic Land Registration (2014)", icon: ClipboardList, topics: ["柬埔寨", "土地登記", "地籍", "commune", "ODC"] },
  khSocialLandConcessions: { theme: "房地產", group: "土地租讓", zh: "社會土地租讓（SLC）", alt: "Social Land Concessions", icon: Fence, topics: ["柬埔寨", "土地租讓", "SLC", "社會土地", "ODC"] },
  khBiodiversityCorridorsOdc: { theme: "自然保育", group: "保護區", zh: "生物多樣性保育廊道（2019）", alt: "Biodiversity Conservation Corridors (2019)", icon: TreePine, topics: ["柬埔寨", "保育廊道", "保護區", "環境部", "ODC"] },
  khIrrawaddyDolphinGbif: { theme: "自然保育", group: "物種紀錄", zh: "伊洛瓦底海豚觀察紀錄（GBIF）", alt: "Irrawaddy Dolphin Records (GBIF)", icon: Fish, topics: ["柬埔寨", "海豚", "伊洛瓦底", "湄公河", "GBIF"] },
  khMangrovesOdc: { theme: "自然保育", group: "濕地與紅樹林", zh: "紅樹林（2011）", alt: "Mangroves (2011)", icon: Sprout, topics: ["柬埔寨", "紅樹林", "海岸", "USGS", "ODC"] },
  khProtectedAreasOdc: { theme: "自然保育", group: "保護區", zh: "自然保護區", alt: "Natural Protected Areas", icon: TreePine, topics: ["柬埔寨", "保護區", "國家公園", "野生動物保護區", "拉姆薩爾", "ODC"] },
  khWetlandsOdc: { theme: "自然保育", group: "濕地與紅樹林", zh: "濕地與洞里薩湖氾濫林（概略範圍）", alt: "Wetlands & Tonle Sap Flooded Forest (approx.)", icon: Droplets, topics: ["柬埔寨", "濕地", "洞里薩湖", "氾濫林", "ODC"] },
  khWetlandsOsm: { theme: "自然保育", group: "濕地與紅樹林", zh: "濕地（OSM）", alt: "Wetlands (OSM)", icon: Droplets, topics: ["柬埔寨", "濕地", "沼澤", "潮灘", "OSM"] },
  khCultureOsm: { theme: "文化", group: "文化設施", zh: "文化設施（OSM）", alt: "Cultural Facilities (OSM)", icon: Library, topics: ["柬埔寨", "博物館", "圖書館", "劇場", "社區中心", "OSM"] },
  khHeritageOsm: { theme: "文化", group: "古蹟遺址", zh: "古蹟與遺址（OSM）", alt: "Heritage Sites (OSM)", icon: Landmark, topics: ["柬埔寨", "古蹟", "遺址", "吳哥", "紀念碑", "OSM"] },
  khPreschoolsOdc: { theme: "教育", group: "學前教育", zh: "幼兒園（2012）", alt: "Preschools (2012)", icon: Baby, topics: ["柬埔寨", "幼兒園", "學前", "MoEYS", "ODC"] },
  khSchoolsOsm: { theme: "教育", group: "學校", zh: "學校與大專院校（OSM）", alt: "Schools & Colleges (OSM)", icon: School, topics: ["柬埔寨", "學校", "大學", "學院", "OSM"] },
  khSchoolsRoap: { theme: "教育", group: "學校", zh: "學校名冊（2012）", alt: "School Register (2012)", icon: GraduationCap, topics: ["柬埔寨", "學校", "小學", "中學", "MoEYS", "HDX"] },
  khElection2023: { theme: "政治", group: "選舉", zh: "2023 國會選舉各省得票", alt: "2023 National Assembly Election by Province", icon: Vote, topics: ["柬埔寨", "選舉", "國會", "人民黨", "CPP", "NEC"] },
  khPollingStationsPp: { theme: "政治", group: "選舉", zh: "金邊投票所（2013）", alt: "Phnom Penh Polling Stations (2013)", icon: Vote, topics: ["柬埔寨", "投票所", "金邊", "選舉", "ODC"] },
  khElectricityLicensesOdc: { theme: "能源", group: "供電", zh: "供電執照涵蓋範圍（2018）", alt: "Electricity Licence Coverage (2018)", icon: Zap, topics: ["柬埔寨", "供電", "執照", "EAC", "電網", "ODC"] },
  khFuelOsm: { theme: "能源", group: "燃料", zh: "加油站與管線（OSM）", alt: "Fuel Stations & Pipelines (OSM)", icon: Fuel, topics: ["柬埔寨", "加油站", "管線", "燃料", "OSM"] },
  khOilGasBlocksOdc: { theme: "能源", group: "油氣", zh: "油氣區塊", alt: "Oil & Gas Blocks", icon: Drill, topics: ["柬埔寨", "油氣", "礦權", "區塊", "ODC"] },
  khPowerOsm: { theme: "能源", group: "電網", zh: "電廠、輸電線與變電站（OSM）", alt: "Power Plants, Lines & Substations (OSM)", icon: Cable, topics: ["柬埔寨", "電廠", "輸電線", "變電站", "太陽能", "OSM"] },
  khPowerPlantsOdc: { theme: "能源", group: "電廠", zh: "電廠（含規劃與施工中）", alt: "Power Plants (incl. planned)", icon: Factory, topics: ["柬埔寨", "電廠", "水力", "太陽能", "裝置容量", "ODC"] },
  khSubstationsOdc: { theme: "能源", group: "電網", zh: "變電站（2014）", alt: "Substations (2014)", icon: Plug, topics: ["柬埔寨", "變電站", "EDC", "電網", "ODC"] },
  khTransmissionLinesOdc: { theme: "能源", group: "電網", zh: "輸電線（2014）", alt: "Transmission Lines (2014)", icon: Cable, topics: ["柬埔寨", "輸電線", "230 kV", "115 kV", "EDC", "ODC"] },
  khEmissionSourcesClimateTrace: { theme: "環境氣候", group: "空氣污染", zh: "PM2.5 點源排放估計（Climate TRACE）", alt: "PM2.5 Point Sources (Climate TRACE)", icon: Wind, topics: ["柬埔寨", "PM2.5", "排放", "紡織", "水泥", "Climate TRACE"] },
  khPostBanksOsm: { theme: "工商登記", group: "金融與郵政", zh: "銀行、ATM 與郵局（OSM）", alt: "Banks, ATMs & Post Offices (OSM)", icon: Banknote, topics: ["柬埔寨", "銀行", "ATM", "郵局", "外幣兌換", "OSM"] },
  khAquaculture2011: { theme: "海洋", group: "漁業", zh: "各省養殖與漁獲統計（2011）", alt: "Aquaculture & Fish Statistics by Province (2011)", icon: Fish, topics: ["柬埔寨", "養殖", "漁獲", "漁業", "ODC"] },
  khFisheriesAreasOdc: { theme: "海洋", group: "漁業", zh: "社區漁業與漁業保護區", alt: "Community Fisheries & Fish Sanctuaries", icon: Fish, topics: ["柬埔寨", "社區漁業", "漁業保護區", "洞里薩湖", "FiA", "ODC"] },
  khMarineFisheriesAreas: { theme: "海洋", group: "漁業", zh: "海洋漁業管理區（2016）", alt: "Marine Fisheries Management Areas (2016)", icon: Anchor, topics: ["柬埔寨", "海洋漁業", "漁業管理", "潛水", "保育", "ODC"] },
  khCommunityForestsOdc: { theme: "林業", group: "社區林", zh: "社區林與社區保護區", alt: "Community Forests & Community Protected Areas", icon: Trees, topics: ["柬埔寨", "社區林", "社區保護區", "林業", "ODC"] },
  khBombing19651975: { theme: "災害", group: "戰史紀錄", zh: "美軍轟炸紀錄（1965–1975）", alt: "US bombing records (1965–1975)", icon: Bomb, topics: ["柬埔寨", "轟炸", "投彈", "1965", "1975", "美軍", "bombing", "ordnance", "柬埔寨"] },
  khErwBaseline: { theme: "災害", group: "未爆彈", zh: "未爆彈調查村落（ERW）", alt: "ERW survey villages", icon: TriangleAlert, topics: ["柬埔寨", "未爆彈", "ERW", "UXO", "地雷", "調查", "基線", "柬埔寨"] },
  khErwCasualtiesKhet: { theme: "災害", group: "未爆彈", zh: "未爆彈與地雷傷亡（省）", alt: "ERW and landmine casualties (province)", icon: TriangleAlert, topics: ["柬埔寨", "未爆彈", "地雷", "傷亡", "CMAA", "ERW", "casualties", "柬埔寨"] },
  khFloodDisastersKhet: { theme: "災害", group: "洪水", zh: "洪災統計 1996–2021（省）", alt: "Flood disaster statistics 1996–2021 (province)", icon: Waves, topics: ["柬埔寨", "洪水", "洪災", "受災", "NCDM", "flood", "柬埔寨"] },
  khFloodExtentWfp: { theme: "災害", group: "洪水", zh: "歷史洪水最大範圍（WFP）", alt: "Historical maximum flood extent (WFP)", icon: Waves, topics: ["柬埔寨", "洪水", "淹水範圍", "WFP", "flood extent", "柬埔寨"] },
  khHealthOdc: { theme: "醫療", group: "醫療院所", zh: "衛生中心與衛生站（MoH）", alt: "Health centers and posts (MoH)", icon: Hospital, topics: ["柬埔寨", "衛生中心", "衛生站", "health center", "health post", "醫療", "MoH", "柬埔寨"] },
  khHealthOsm: { theme: "醫療", group: "醫療院所", zh: "醫療院所與藥局（OSM）", alt: "Health facilities and pharmacies (OSM)", icon: Stethoscope, topics: ["柬埔寨", "醫院", "診所", "藥局", "牙醫", "hospital", "clinic", "pharmacy", "OSM", "柬埔寨"] },
  khLandPricesPp: { theme: "房地產", group: "地價", zh: "金邊公告地價", alt: "Phnom Penh official land prices", icon: Coins, topics: ["柬埔寨", "地價", "公告地價", "金邊", "land price", "Prakas 371", "柬埔寨"] },
  khFactoriesOsm: { theme: "工商登記", group: "工業", zh: "工廠（OSM）", alt: "Factories (OSM)", icon: Factory, topics: ["柬埔寨", "工廠", "成衣廠", "factory", "works", "OSM", "柬埔寨"] },
  khIndustrialZonesOsm: { theme: "工商登記", group: "工業", zh: "工業用地（OSM）", alt: "Industrial land (OSM)", icon: Factory, topics: ["柬埔寨", "工業用地", "工業區", "industrial", "landuse", "OSM", "柬埔寨"] },
  khMiningConcessions: { theme: "工商登記", group: "礦業", zh: "礦權範圍", alt: "Mining concession areas", icon: Pickaxe, topics: ["柬埔寨", "礦權", "礦業", "採礦", "探勘", "mining", "concession", "MIME", "柬埔寨"] },
  khSpecialEconomicZones: { theme: "工商登記", group: "工業", zh: "經濟特區（SEZ）", alt: "Special economic zones (SEZ)", icon: Building2, topics: ["柬埔寨", "經濟特區", "SEZ", "CDC", "special economic zone", "柬埔寨"] },
  khLanduseOsm: { theme: "都市分析", group: "土地使用", zh: "土地使用現況（OSM）", alt: "Land use (OSM)", icon: Layers, topics: ["柬埔寨", "土地使用", "用地", "住宅", "農地", "landuse", "OSM", "柬埔寨"] },
  khMarketsOsm: { theme: "農業", group: "市場與設施", zh: "市場與農業設施（OSM）", alt: "Markets and agricultural sites (OSM)", icon: Store, topics: ["柬埔寨", "市場", "果園", "穀倉", "marketplace", "orchard", "farmyard", "OSM", "柬埔寨"] },
  khPostOffices: { theme: "基礎建設", group: "公共服務", zh: "郵局", alt: "Post offices", icon: Mail, topics: ["柬埔寨", "郵局", "郵政", "post office", "柬埔寨"] },
  khReligiousOsm: { theme: "宗教", group: "宗教場所", zh: "宗教場所（OSM）", alt: "Places of worship (OSM)", icon: Church, topics: ["柬埔寨", "寺廟", "佛寺", "清真寺", "教堂", "place of worship", "buddhist", "OSM", "柬埔寨"] },
  khIndigenousKhet: { theme: "原民與農村", group: "原住民", zh: "原住民共有土地（登記，省）", alt: "Registered indigenous communal land (province)", icon: Users, topics: ["柬埔寨", "原住民", "共有土地", "indigenous", "communal land", "柬埔寨"] },
  khPovertyOdc: { theme: "人口社經", group: "貧困", zh: "貧困率（省、郡）", alt: "Poverty rates (province, district)", icon: Users, topics: ["柬埔寨", "貧困", "貧窮", "IDPoor", "poverty", "貧困戶", "柬埔寨"] },
  khTelecomTowersOsm: { theme: "基礎建設", group: "通訊", zh: "通訊塔與桅桿（OSM）", alt: "Telecom towers and masts (OSM)", icon: RadioTower, topics: ["柬埔寨", "通訊塔", "基地台", "桅桿", "tower", "mast", "OSM", "柬埔寨"] },
  khStayEatOsm: { theme: "觀光", group: "旅宿與餐飲", zh: "旅宿與餐飲（OSM）", alt: "Lodging and eating places (OSM)", icon: Hotel, topics: ["柬埔寨", "旅館", "民宿", "餐廳", "咖啡", "hotel", "guest house", "restaurant", "OSM", "柬埔寨"] },
  khTourismOsm: { theme: "觀光", group: "景點", zh: "觀光景點（OSM）", alt: "Tourist sites (OSM)", icon: Tent, topics: ["柬埔寨", "景點", "觀景點", "海灘", "露營", "attraction", "viewpoint", "beach", "OSM", "柬埔寨"] },
  khAirports: { theme: "交通", group: "機場", zh: "機場（OurAirports）", alt: "Airports (OurAirports)", icon: Plane, topics: ["柬埔寨", "機場", "直升機場", "airport", "heliport", "IATA", "ICAO", "柬埔寨"] },
  khBridgesOsm: { theme: "交通", group: "橋梁", zh: "橋梁與涵洞路段（OSM）", alt: "Bridges and culverts (OSM)", icon: Route, topics: ["柬埔寨", "橋梁", "涵洞", "隧道", "bridge", "culvert", "tunnel", "OSM", "柬埔寨"] },
  khEvChargingOdc: { theme: "交通", group: "充電", zh: "電動車充電站", alt: "EV charging stations", icon: PlugZap, topics: ["柬埔寨", "充電站", "電動車", "EV", "charging", "GB/T", "CCS2", "柬埔寨"] },
  khHubsOsm: { theme: "交通", group: "港埠", zh: "港埠與機場設施（OSM）", alt: "Port and aerodrome facilities (OSM)", icon: Anchor, topics: ["柬埔寨", "港口", "碼頭", "防波堤", "遊艇港", "燈塔", "port", "pier", "marina", "OSM", "柬埔寨"] },
  khRailwaysOdc: { theme: "交通", group: "鐵路", zh: "鐵道（ODC 2014 版）", alt: "Railways (ODC 2014)", icon: TrainFront, topics: ["柬埔寨", "鐵道", "鐵路", "railway", "GMS", "規劃新線", "柬埔寨"] },
  khRailwaysOsm: { theme: "交通", group: "鐵路", zh: "鐵道（OSM）", alt: "Railways (OSM)", icon: TrainFront, topics: ["柬埔寨", "鐵道", "鐵路", "廢線", "railway", "rail", "OSM", "柬埔寨"] },
  khRoadFacilitiesOsm: { theme: "交通", group: "公路", zh: "道路設施（OSM）", alt: "Road facilities (OSM)", icon: Construction, topics: ["柬埔寨", "紅綠燈", "收費站", "休息區", "測速", "traffic signals", "toll", "OSM", "柬埔寨"] },
  khRoadsOsm: { theme: "交通", group: "公路", zh: "道路（OSM）", alt: "Roads (OSM)", icon: Route, topics: ["柬埔寨", "道路", "公路", "高速公路", "國道", "highway", "road", "OSM", "柬埔寨"] },
  khStationsOsm: { theme: "交通", group: "車站與碼頭", zh: "車站與渡輪碼頭（OSM）", alt: "Stations and ferry terminals (OSM)", icon: Bus, topics: ["柬埔寨", "火車站", "公車站", "客運站", "渡輪", "station", "bus stop", "ferry", "OSM", "柬埔寨"] },
  khCanalsOdc: { theme: "水資源", group: "運河", zh: "運河（ODC 2008）", alt: "Canals (ODC 2008)", icon: Waves, topics: ["柬埔寨", "運河", "水渠", "canal", "ODC", "柬埔寨"] },
  khDamsLeveesOdc: { theme: "水資源", group: "堤防與水壩", zh: "堤防與水壩（2008）", alt: "Levees and dams (2008)", icon: Fence, topics: ["柬埔寨", "堤防", "水壩", "levee", "dam", "ODMekong", "柬埔寨"] },
  khHydroOsm: { theme: "水資源", group: "水系", zh: "河流與水體（OSM）", alt: "Rivers and water bodies (OSM)", icon: Droplets, topics: ["柬埔寨", "河流", "溪", "湖", "水庫", "池塘", "waterway", "river", "water", "OSM", "柬埔寨"] },
  khRainfallStationsOdc: { theme: "水資源", group: "觀測站", zh: "雨量站（MRC）", alt: "Rainfall stations (MRC)", icon: CloudRain, topics: ["柬埔寨", "雨量站", "降雨", "湄公河委員會", "rainfall", "MRC", "柬埔寨"] },
  khRiversOdc: { theme: "水資源", group: "水系", zh: "河流與流域（ODC）", alt: "Rivers and basins (ODC)", icon: Waves, topics: ["柬埔寨", "河流", "河網", "流域", "Strahler", "river", "basin", "柬埔寨"] },
  khWaterFacilitiesOsm: { theme: "水資源", group: "水務設施", zh: "水務設施（OSM）", alt: "Water facilities (OSM)", icon: Droplet, topics: ["柬埔寨", "飲水點", "水井", "水塔", "水閘", "污水處理廠", "water tower", "wastewater", "OSM", "柬埔寨"] },
  khWeatherStationsIsd: { theme: "環境氣候", group: "氣象站", zh: "氣象站（NOAA ISD）", alt: "Weather stations (NOAA ISD)", icon: Thermometer, topics: ["柬埔寨", "氣象站", "氣象", "NOAA", "ISD", "weather station", "柬埔寨"] },
};

const KH_DATA_MANIFEST_ENTRIES = Object.fromEntries(KH_DATA_SPECS.map((spec) => {
  const m = KH_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "KH", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/kh/build_waves.py；郡（district）歸屬以 COD-AB 2026-12 行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（柬埔寨規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `柬埔寨${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<KhDataKey, LayerManifestEntry>;

/** 柬埔寨 raster 2 層（2026-12-18 第 2 波）：PNG PMTiles，無 feature 屬性與 popup。 */
const KH_RASTER_META: Record<KhRasterKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; dataset: string; topics: string[]; description: string; processing: string; note: string }> = {
  khTerrainHillshade: { theme: "底圖", group: "地形", zh: "山體陰影", alt: "Hillshade", icon: Mountain, dataset: "kh_terrain", topics: ["柬埔寨", "底圖", "地形", "陰影", "Copernicus DEM"],
    description: "柬埔寨山體陰影（Copernicus DEM GLO-90，約 90 m；只保留陸域）", processing: "Copernicus DEM GLO-90（AWS Open Data，N09–N14 × E101–E107 共 38 格）→ gdaldem hillshade（-z 2 -az 315 -alt 45）→ 國界面裁切 → PNG raster PMTiles z6–10", note: "Copernicus DEM（免費、要署名）；7.6 MB 走 deploy-asset；沒有 feature 屬性與 popup" },
  khTerrainRelief: { theme: "底圖", group: "地形", zh: "色別標高", alt: "Elevation Tint", icon: Mountain, dataset: "kh_terrain", topics: ["柬埔寨", "底圖", "地形", "標高", "Copernicus DEM"],
    description: "柬埔寨色別標高（0–1,813 m 七段色帶，≤0 m 透明）", processing: "Copernicus DEM GLO-90 → gdaldem color-relief（≤0 m 透明）→ 國界面裁切 → PNG raster PMTiles z6–10", note: "Copernicus DEM（免費、要署名）；2.7 MB 走 deploy-asset；沒有 feature 屬性與 popup" },
};

const KH_RASTER_MANIFEST_ENTRIES = Object.fromEntries(KH_RASTER_SPECS.map((spec) => {
  const m = KH_RASTER_META[spec.key];
  return [spec.key, {
    key: spec.key,
    country: "KH", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.steps?.[spec.steps.length - 1]?.color ?? "#9ca3af",
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `useKhRasterLayer 自建 mapbox-pmtiles raster source（pmtilesRasterCustomSource）；minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<KhRasterKey, LayerManifestEntry>;

export const KH_PACK_MANIFEST = {
  // 🇰🇭 柬埔寨 Cambodia（2026-12-18 第 0–7 波；全部由 KH_DATA_MANIFEST_ENTRIES、KH_RASTER_MANIFEST_ENTRIES 派生）
  ...KH_DATA_MANIFEST_ENTRIES,
  ...seaGridManifest(KH_DATA_MANIFEST_ENTRIES, KH_GRID_SPECS),
  ...KH_RASTER_MANIFEST_ENTRIES,
  // <codemod:append KH_PACK_MANIFEST>
} satisfies Record<KhDataKey | KhRasterKey, LayerManifestEntry>;
