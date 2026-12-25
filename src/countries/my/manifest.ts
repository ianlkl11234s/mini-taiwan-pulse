// 馬來西亞國家包：manifest.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MyDataKey } from "./keys";
import { MY_GRID_SPECS } from "../../data/seaGridSpecs";
import { seaGridManifest } from "../../data/seaGridPack";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { MY_DATA_SPECS, phText } from "./myDataLayers";
import { Activity, Anchor, Antenna, Baby, Banknote, BatteryCharging, Beef, Bike, Bus, Camera, Castle, Church, Cross, Droplet, Droplets, Factory, Fish, Flag, Flame, Footprints, Fuel, Gauge, Gavel, HeartPulse, Hospital, Landmark, Library, Mail, Map, MapPin, ParkingSquare, PawPrint, Pickaxe, Plane, Recycle, Route, School, Shield, ShieldCheck, Ship, Siren, Sun, Tent, Thermometer, Toilet, Tractor, Train, TreeDeciduous, TreePine, Trees, TriangleAlert, Trophy, Users, Utensils, Vote, Warehouse, Waves, Wheat, Zap, type LucideIcon } from "lucide-react";

/** 馬來西亞第 0–12 波 85 層（2026-12-18）：規格在 myDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：16 州、160 district、1,858 mukim。 */
const MY_DATA_ENTRY_META: Record<MyDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  myFloods2021Eos: { theme: "災害", group: "淹水", zh: "2021 淹水判讀（衛星雷達）", alt: "2021 floods (satellite radar)", icon: Waves, topics: ["馬來西亞", "淹水", "洪水", "雷達", "Sentinel-1"] },
  myAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政邊界（州、district、mukim）", alt: "Administrative Boundaries", icon: Map, topics: ["馬來西亞", "行政區", "州", "district", "mukim"] },
  myPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度（district）", alt: "Population Density", icon: Users, topics: ["馬來西亞", "人口", "人口密度", "DOSM"] },
  myPlacesGeonames: { theme: "底圖", group: "地名", zh: "地名（GeoNames）", alt: "Place Names (GeoNames)", icon: MapPin, topics: ["馬來西亞", "地名", "聚落", "GeoNames"] },
  myPlacesOsm: { theme: "底圖", group: "地名", zh: "聚落點（OSM）", alt: "Settlements (OSM)", icon: MapPin, topics: ["馬來西亞", "聚落", "村", "OSM"] },
  myPopulationGhs: { theme: "人口社經", group: "人口分布", zh: "人口格網（GHS-POP）", alt: "Population Grid (GHS-POP)", icon: Users, topics: ["馬來西亞", "人口", "格網", "GHS-POP", "H3"] },
  myConstituenciesParlimen: { theme: "人口社經", group: "選區", zh: "國會選區（222 席）", alt: "Parliamentary Constituencies (222)", icon: Vote, topics: ["馬來西亞", "選區", "國會", "選舉", "MECo"] },
  myConstituenciesDun: { theme: "人口社經", group: "選區", zh: "州議會選區（DUN）", alt: "State Constituencies (DUN)", icon: Vote, topics: ["馬來西亞", "選區", "州議會", "DUN", "MECo"] },
  myDistrictAmenities: { theme: "人口社經", group: "家戶設施", zh: "家戶自來水、電力、衛生普及率", alt: "Household Water, Power & Sanitation", icon: Droplets, topics: ["馬來西亞", "自來水", "電力", "衛生", "DOSM"] },
  myDistrictSocioeconomics: { theme: "人口社經", group: "所得與貧窮", zh: "家戶所得與貧窮率", alt: "Household Income & Poverty", icon: Banknote, topics: ["馬來西亞", "所得", "貧窮", "家戶", "DOSM"] },
  myRoadsOsm: { theme: "交通", group: "公路", zh: "道路網（OSM）", alt: "Roads (OSM)", icon: Route, topics: ["馬來西亞", "公路", "道路", "OSM"] },
  myTracksOsm: { theme: "交通", group: "公路", zh: "農路與林道（OSM）", alt: "Farm & Forest Tracks (OSM)", icon: Route, topics: ["馬來西亞", "農路", "林道", "OSM"] },
  myBridgesOsm: { theme: "交通", group: "公路", zh: "橋梁（OSM）", alt: "Bridges (OSM)", icon: Route, topics: ["馬來西亞", "橋梁", "高架橋", "OSM"] },
  myCyclewaysOsm: { theme: "交通", group: "公路", zh: "自行車道（OSM）", alt: "Cycleways (OSM)", icon: Bike, topics: ["馬來西亞", "自行車道", "OSM"] },
  myRailOsm: { theme: "交通", group: "鐵路", zh: "鐵路線（OSM）", alt: "Railways (OSM)", icon: Train, topics: ["馬來西亞", "鐵路", "捷運", "輕軌", "OSM"] },
  myRailShapesGtfs: { theme: "交通", group: "鐵路", zh: "Klang Valley 捷運線形（GTFS）", alt: "Klang Valley Rail Shapes (GTFS)", icon: Train, topics: ["馬來西亞", "捷運", "GTFS", "Prasarana"] },
  myTransitStopsGtfs: { theme: "交通", group: "大眾運輸", zh: "鐵路、捷運與公車站（GTFS）", alt: "Rail, Metro & Bus Stops (GTFS)", icon: Bus, topics: ["馬來西亞", "公車站", "捷運站", "GTFS"] },
  myTransitStopsOsm: { theme: "交通", group: "大眾運輸", zh: "鐵路站、捷運出入口與公車站（OSM）", alt: "Rail, Metro & Bus Stops (OSM)", icon: Bus, topics: ["馬來西亞", "公車站", "鐵路站", "捷運出入口", "OSM"] },
  myAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["馬來西亞", "機場", "直升機場", "OurAirports"] },
  myHubsOsm: { theme: "交通", group: "機場與港口", zh: "遊艇港、燈塔與機場（OSM）", alt: "Marinas, Lighthouses & Aerodromes (OSM)", icon: Anchor, topics: ["馬來西亞", "遊艇港", "燈塔", "OSM"] },
  myFerryOsm: { theme: "交通", group: "機場與港口", zh: "渡輪碼頭與離島航線（OSM）", alt: "Ferry Terminals & Island Routes (OSM)", icon: Ship, topics: ["馬來西亞", "渡輪", "碼頭", "離島", "OSM"] },
  myPortsPortwatch: { theme: "交通", group: "機場與港口", zh: "港口（IMF PortWatch）", alt: "Ports (IMF PortWatch)", icon: Anchor, topics: ["馬來西亞", "港口", "PortWatch"] },
  myParkingOsm: { theme: "交通", group: "停車", zh: "停車場（OSM）", alt: "Parking (OSM)", icon: ParkingSquare, topics: ["馬來西亞", "停車場", "OSM"] },
  myTollOsm: { theme: "交通", group: "道路設施", zh: "收費站與電子收費門架（OSM）", alt: "Toll Booths & Gantries (OSM)", icon: Banknote, topics: ["馬來西亞", "收費站", "高速公路", "OSM"] },
  myRoadFacilitiesOsm: { theme: "交通", group: "道路設施", zh: "測速照相與鐵路平交道（OSM）", alt: "Speed Cameras & Level Crossings (OSM)", icon: Gauge, topics: ["馬來西亞", "測速", "平交道", "OSM"] },
  myPlantsWri: { theme: "能源", group: "電廠", zh: "發電廠（WRI）", alt: "Power Plants (WRI)", icon: Factory, topics: ["馬來西亞", "電廠", "發電", "WRI"] },
  myPowerOsm: { theme: "能源", group: "電廠", zh: "電廠、變電所、輸電線與鐵塔（OSM）", alt: "Plants, Substations, Lines & Towers (OSM)", icon: Zap, topics: ["馬來西亞", "電力", "變電所", "輸電線", "OSM"] },
  myRenewablesOsm: { theme: "能源", group: "再生能源", zh: "再生能源設置點（OSM）", alt: "Renewable Generators (OSM)", icon: Sun, topics: ["馬來西亞", "太陽光電", "再生能源", "OSM"] },
  myFuelOsm: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["馬來西亞", "加油站", "Petronas", "OSM"] },
  myEvChargingOsm: { theme: "能源", group: "充電", zh: "電動車充電站（OSM）", alt: "EV Charging Stations (OSM)", icon: BatteryCharging, topics: ["馬來西亞", "充電站", "電動車", "OSM"] },
  myOilGasOsm: { theme: "能源", group: "管線與儲槽", zh: "油氣儲槽、管線與油井（OSM）", alt: "Oil & Gas Tanks, Pipelines & Wells (OSM)", icon: Flame, topics: ["馬來西亞", "油氣", "管線", "儲槽", "OSM"] },
  myDistrictCrops: { theme: "農業", group: "作物", zh: "作物種植面積（district）", alt: "Crop Planted Area (district)", icon: Wheat, topics: ["馬來西亞", "作物", "油棕", "種植面積", "DOSM"] },
  myFarmlandOsm: { theme: "農業", group: "作物", zh: "農地與種植園（OSM）", alt: "Farmland & Plantations (OSM)", icon: Tractor, topics: ["馬來西亞", "農地", "果園", "種植園", "OSM"] },
  myLivestockOsm: { theme: "農業", group: "畜牧", zh: "畜牧設施（OSM）", alt: "Livestock Facilities (OSM)", icon: Beef, topics: ["馬來西亞", "畜牧", "牛舍", "OSM"] },
  myAquacultureOsm: { theme: "農業", group: "漁業", zh: "水產養殖場（OSM）", alt: "Aquaculture Sites (OSM)", icon: Fish, topics: ["馬來西亞", "養殖", "水產", "OSM"] },
  myStateAquaculture: { theme: "農業", group: "漁業", zh: "各州養殖漁業產量", alt: "Aquaculture Production by State", icon: Fish, topics: ["馬來西亞", "養殖", "漁業", "產量", "DOSM"] },
  myAnimalOsm: { theme: "動物福利", group: "動物設施", zh: "動物收容所、獸醫與寵物店（OSM）", alt: "Animal Shelters, Vets & Pet Shops (OSM)", icon: PawPrint, topics: ["馬來西亞", "動物", "獸醫", "收容所", "OSM"] },
  myPublicFacilitiesOsm: { theme: "基礎建設", group: "公共設施", zh: "公廁、飲水點與垃圾桶（OSM）", alt: "Toilets, Drinking Water & Bins (OSM)", icon: Toilet, topics: ["馬來西亞", "公廁", "飲水", "OSM"] },
  myServicesOsm: { theme: "基礎建設", group: "公共設施", zh: "郵局、便利商店與社區中心（OSM）", alt: "Post Offices, Convenience Stores & Community Centres (OSM)", icon: Mail, topics: ["馬來西亞", "郵局", "便利商店", "社區中心", "OSM"] },
  myFinanceOsm: { theme: "基礎建設", group: "金融", zh: "銀行與提款機（OSM）", alt: "Banks & ATMs (OSM)", icon: Landmark, topics: ["馬來西亞", "銀行", "提款機", "OSM"] },
  myCommTowersOsm: { theme: "基礎建設", group: "通訊", zh: "通訊塔與廣播桅杆（OSM）", alt: "Communication Towers & Masts (OSM)", icon: Antenna, topics: ["馬來西亞", "通訊塔", "基地台", "OSM"] },
  myFactoriesOsm: { theme: "基礎建設", group: "工業", zh: "工廠與工業設施（OSM）", alt: "Factories & Industrial Works (OSM)", icon: Factory, topics: ["馬來西亞", "工廠", "工業", "OSM"] },
  myIndustrialLandOsm: { theme: "基礎建設", group: "工業", zh: "工業用地（OSM）", alt: "Industrial Land (OSM)", icon: Warehouse, topics: ["馬來西亞", "工業區", "工業用地", "OSM"] },
  myMiningMaus: { theme: "基礎建設", group: "礦業", zh: "採礦區（Maus 全球礦區）", alt: "Mining Areas (Maus et al.)", icon: Pickaxe, topics: ["馬來西亞", "礦區", "採礦", "Maus"] },
  myQuarriesOsm: { theme: "基礎建設", group: "礦業", zh: "採石場與礦場（OSM）", alt: "Quarries & Mines (OSM)", icon: Pickaxe, topics: ["馬來西亞", "採石場", "礦場", "OSM"] },
  myEducationOsm: { theme: "教育", group: "學校", zh: "學校、學院與大學（OSM）", alt: "Schools, Colleges & Universities (OSM)", icon: School, topics: ["馬來西亞", "學校", "大學", "OSM"] },
  myCampusesOsm: { theme: "教育", group: "學校", zh: "校地範圍（OSM）", alt: "Campus Areas (OSM)", icon: School, topics: ["馬來西亞", "校地", "校園", "OSM"] },
  myChildcareOsm: { theme: "教育", group: "幼兒", zh: "幼兒園與托育（OSM）", alt: "Kindergartens & Childcare (OSM)", icon: Baby, topics: ["馬來西亞", "幼兒園", "托育", "OSM"] },
  myHealthOsm: { theme: "醫療", group: "醫療院所", zh: "醫院、診所、牙醫與藥局（OSM）", alt: "Hospitals, Clinics, Dentists & Pharmacies (OSM)", icon: Hospital, topics: ["馬來西亞", "醫院", "診所", "藥局", "OSM"] },
  mySocialOsm: { theme: "社福長照", group: "社福據點", zh: "社福據點與社區中心（OSM）", alt: "Social Facilities & Community Centres (OSM)", icon: HeartPulse, topics: ["馬來西亞", "社福", "長照", "社區中心", "OSM"] },
  myPoliceOsm: { theme: "執法治安", group: "警政", zh: "警察局（OSM）", alt: "Police Stations (OSM)", icon: Shield, topics: ["馬來西亞", "警察", "OSM"] },
  myJusticeOsm: { theme: "執法治安", group: "司法矯正", zh: "法院與監所（OSM）", alt: "Courts & Prisons (OSM)", icon: Gavel, topics: ["馬來西亞", "法院", "監獄", "OSM"] },
  myBorderOsm: { theme: "執法治安", group: "邊境", zh: "邊境管制、移民與海關據點（OSM）", alt: "Border, Immigration & Customs (OSM)", icon: Flag, topics: ["馬來西亞", "邊境", "海關", "移民", "OSM"] },
  myFireOsm: { theme: "執法治安", group: "消防", zh: "消防局與消防栓（OSM）", alt: "Fire Stations & Hydrants (OSM)", icon: Siren, topics: ["馬來西亞", "消防", "消防栓", "OSM"] },
  myDistrictCrime: { theme: "執法治安", group: "犯罪", zh: "犯罪件數（district）", alt: "Crime Counts (district)", icon: Siren, topics: ["馬來西亞", "犯罪", "治安", "PDRM", "DOSM"] },
  mySheltersOsm: { theme: "災害", group: "避難", zh: "避難集合點與防空洞（OSM）", alt: "Assembly Points & Bunkers (OSM)", icon: TriangleAlert, topics: ["馬來西亞", "避難", "集合點", "防空洞", "OSM"] },
  myEarthquakesUsgs: { theme: "災害", group: "地震", zh: "周邊地震（USGS）", alt: "Earthquakes (USGS)", icon: Activity, topics: ["馬來西亞", "地震", "USGS"] },
  myFloodsSelangor: { theme: "災害", group: "淹水", zh: "雪蘭莪州歷年淹水點", alt: "Selangor Flood Points", icon: Waves, topics: ["馬來西亞", "淹水", "雪蘭莪", "JPS"] },
  myTideGaugesPsmsl: { theme: "災害", group: "海平面", zh: "海平面測站（PSMSL）", alt: "Tide Gauges (PSMSL)", icon: Waves, topics: ["馬來西亞", "海平面", "潮位", "PSMSL"] },
  myWeatherStationsIsd: { theme: "環境氣候", group: "氣象", zh: "氣象站（NOAA ISD）", alt: "Weather Stations (NOAA ISD)", icon: Thermometer, topics: ["馬來西亞", "氣象站", "NOAA"] },
  myEmissionSourcesCt: { theme: "環境氣候", group: "排放", zh: "工業與電力排放點源（Climate TRACE）", alt: "Industrial & Power Emission Sources (Climate TRACE)", icon: Factory, topics: ["馬來西亞", "排放", "碳排", "Climate TRACE"] },
  myMangrovesGmw: { theme: "自然保育", group: "紅樹林", zh: "紅樹林分布（GMW 2010）", alt: "Mangroves (GMW 2010)", icon: Trees, topics: ["馬來西亞", "紅樹林", "濕地", "GMW"] },
  myMarineProtectedWdpca: { theme: "自然保育", group: "保護區", zh: "保護區（Protected Planet）", alt: "Protected Areas (Protected Planet)", icon: ShieldCheck, topics: ["馬來西亞", "保護區", "WDPA", "Protected Planet"] },
  myProtectedAreasOsm: { theme: "自然保育", group: "保護區", zh: "保護區與森林保留區邊界（OSM）", alt: "Protected Areas & Forest Reserves (OSM)", icon: ShieldCheck, topics: ["馬來西亞", "保護區", "國家公園", "森林保留區", "OSM"] },
  myWetlandsOsm: { theme: "自然保育", group: "濕地", zh: "濕地（OSM）", alt: "Wetlands (OSM)", icon: Waves, topics: ["馬來西亞", "濕地", "紅樹林", "OSM"] },
  myForestLandOsm: { theme: "自然保育", group: "林地", zh: "林地（OSM）", alt: "Forest Land (OSM)", icon: TreePine, topics: ["馬來西亞", "林地", "森林", "OSM"] },
  myForestPointsOsm: { theme: "自然保育", group: "林地", zh: "森林步道路標、避難棚、營地與管理站（OSM）", alt: "Forest Guideposts, Huts, Camps & Ranger Stations (OSM)", icon: Tent, topics: ["馬來西亞", "營地", "森林", "OSM"] },
  myTreesOsm: { theme: "自然保育", group: "樹木", zh: "樹木（OSM）", alt: "Trees (OSM)", icon: TreeDeciduous, topics: ["馬來西亞", "樹木", "OSM"] },
  myWaterBodiesOsm: { theme: "水資源", group: "水體", zh: "水體面（OSM）", alt: "Water Bodies (OSM)", icon: Droplet, topics: ["馬來西亞", "水體", "池塘", "湖泊", "OSM"] },
  myReservoirsOsm: { theme: "水資源", group: "水庫", zh: "水庫、湖泊與水壩（OSM）", alt: "Reservoirs, Lakes & Dams (OSM)", icon: Droplets, topics: ["馬來西亞", "水庫", "水壩", "湖泊", "OSM"] },
  myWaterwaysOsm: { theme: "水資源", group: "河川", zh: "河川與溝渠（OSM）", alt: "Rivers & Drains (OSM)", icon: Waves, topics: ["馬來西亞", "河川", "運河", "排水", "OSM"] },
  myWaterInfraOsm: { theme: "水資源", group: "水設施", zh: "水處理、污水廠、水閘與抽水站（OSM）", alt: "Water Works, Wastewater, Sluices & Pumps (OSM)", icon: Droplets, topics: ["馬來西亞", "污水處理", "水塔", "水閘", "OSM"] },
  myCoastalStructuresOsm: { theme: "水資源", group: "海岸", zh: "防波堤、海堤與突堤（OSM）", alt: "Breakwaters, Dykes & Groynes (OSM)", icon: Waves, topics: ["馬來西亞", "防波堤", "海堤", "OSM"] },
  myWasteOsm: { theme: "廢棄物", group: "回收與廢棄物", zh: "資源回收點、轉運站與掩埋場（OSM）", alt: "Recycling, Transfer Stations & Landfills (OSM)", icon: Recycle, topics: ["馬來西亞", "回收", "掩埋場", "垃圾", "OSM"] },
  myCultureOsm: { theme: "文化", group: "文化設施", zh: "圖書館、博物館、美術館與表演場館（OSM）", alt: "Libraries, Museums, Galleries & Venues (OSM)", icon: Library, topics: ["馬來西亞", "圖書館", "博物館", "OSM"] },
  myHeritageOsm: { theme: "文化", group: "文化資產", zh: "歷史遺跡與紀念物（OSM）", alt: "Historic Sites & Monuments (OSM)", icon: Castle, topics: ["馬來西亞", "古蹟", "歷史", "OSM"] },
  myTourismOsm: { theme: "觀光", group: "景點", zh: "觀光景點、觀景台、露營與遊樂（OSM）", alt: "Attractions, Viewpoints, Camps & Parks (OSM)", icon: Camera, topics: ["馬來西亞", "景點", "觀景台", "露營", "OSM"] },
  myStayEatOsm: { theme: "觀光", group: "旅宿餐飲", zh: "旅宿與餐飲（OSM）", alt: "Lodging & Dining (OSM)", icon: Utensils, topics: ["馬來西亞", "餐廳", "旅館", "民宿", "OSM"] },
  myHalalOsm: { theme: "觀光", group: "旅宿餐飲", zh: "清真認證與清真標示餐飲（OSM）", alt: "Halal-tagged Food Places (OSM)", icon: Utensils, topics: ["馬來西亞", "清真", "餐廳", "OSM"] },
  myWaterRecreationOsm: { theme: "觀光", group: "海灘戲水", zh: "海灘與戲水場（OSM，代理）", alt: "Beaches & Swimming Places (OSM, proxy)", icon: Waves, topics: ["馬來西亞", "海灘", "戲水", "OSM"] },
  myWorshipOsm: { theme: "宗教", group: "宗教場所", zh: "宗教場所（OSM）", alt: "Places of Worship (OSM)", icon: Church, topics: ["馬來西亞", "宗教", "清真寺", "廟", "OSM"] },
  mySportsOsm: { theme: "運動休閒", group: "運動場館", zh: "運動場館（OSM）", alt: "Sports Facilities (OSM)", icon: Trophy, topics: ["馬來西亞", "運動", "球場", "游泳池", "OSM"] },
  myParksOsm: { theme: "運動休閒", group: "公園", zh: "公園與遊戲場（OSM）", alt: "Parks & Playgrounds (OSM)", icon: Trees, topics: ["馬來西亞", "公園", "遊戲場", "OSM"] },
  myTrailsOsm: { theme: "運動休閒", group: "步道", zh: "步道（OSM）", alt: "Trails (OSM)", icon: Footprints, topics: ["馬來西亞", "步道", "健行", "OSM"] },
  myCemeteriesOsm: { theme: "殯葬", group: "墓區", zh: "墓區（OSM）", alt: "Cemeteries (OSM)", icon: Cross, topics: ["馬來西亞", "墓園", "殯葬", "OSM"] },
  myFuneralOsm: { theme: "殯葬", group: "殯葬設施", zh: "殯葬設施與業者（OSM）", alt: "Funeral Facilities (OSM)", icon: Cross, topics: ["馬來西亞", "殯葬", "火葬", "OSM"] },
};

const MY_DATA_MANIFEST_ENTRIES = Object.fromEntries(MY_DATA_SPECS.map((spec) => {
  const m = MY_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "MY", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/(_v2)?\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/my/build_waves.py；district 歸屬以 geoBoundaries ADM2 面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（馬來西亞規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `馬來西亞${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<MyDataKey, LayerManifestEntry>;


export const MY_PACK_MANIFEST = {
  // 🇲🇾 馬來西亞 Malaysia（2026-12-18 第 0–12 波；全部由 MY_DATA_MANIFEST_ENTRIES 派生）
  ...MY_DATA_MANIFEST_ENTRIES,
  ...seaGridManifest(MY_DATA_MANIFEST_ENTRIES, MY_GRID_SPECS),
  // <codemod:append MY_PACK_MANIFEST>
} satisfies Record<MyDataKey, LayerManifestEntry>;
