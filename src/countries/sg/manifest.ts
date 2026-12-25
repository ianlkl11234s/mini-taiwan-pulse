// 新加坡國家包：manifest.ts（2026-12-18；比照丹麥國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { SgDataKey, SgLayerKey, SgRasterKey } from "./keys";
import { SG_RASTER_SPECS } from "../../data/seaGridSpecs";
import { seaRasterManifest } from "../../data/seaGridPack";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { SG_DATA_SPECS, phText } from "./sgDataLayers";
import { Accessibility, Activity, Anchor, Armchair, Baby, Backpack, Banknote, Bike, Brain, Building, Building2, Bus, Camera, Car, Clapperboard, Cloud, Cross, Droplet, Droplets, Dumbbell, Factory, Flame, Flower, Flower2, Footprints, Fuel, Gauge, HandHeart, HeartHandshake, HeartPulse, Home, Hotel, Info, Landmark, Layers, Leaf, Library, Lightbulb, Map, MapPin, Medal, ParkingCircle, Pill, Plane, Recycle, Route, School, Send, Shield, ShieldAlert, ShieldCheck, Siren, Soup, Sprout, Stethoscope, Sun, Theater, Tractor, TrainFront, TrainTrack, Trash2, TreeDeciduous, Trees, TriangleAlert, Trophy, Users, Utensils, Vote, Waves, Waypoints, Zap, type LucideIcon } from "lucide-react";

/** 新加坡第 0–10 波 96 層（2026-12-18）：規格在 sgDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：Singapore、Gozo、Comino 三島，6 region、68 local council。 */
const SG_DATA_ENTRY_META: Record<SgDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  sgAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["新加坡", "行政區", "邊界", "Planning Area", "Region", "Subzone"] },
  sgPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["新加坡", "人口", "人口密度", "Census 2020"] },
  sgHouseholds: { theme: "人口社經", group: "人口分布", zh: "住戶數", alt: "Households", icon: Home, topics: ["新加坡", "住戶", "家戶", "Census 2020"] },
  sgEezSingapore: { theme: "海洋", group: "海域範圍", zh: "專屬經濟海域", alt: "Exclusive Economic Zone", icon: Waves, topics: ["新加坡", "專屬經濟海域", "EEZ", "海域"] },
  sgPlacesGeonames: { theme: "底圖", group: "地名", zh: "地名（GeoNames）", alt: "Place Names (GeoNames)", icon: MapPin, topics: ["新加坡", "地名", "GeoNames", "聚落"] },
  sgFarmsOverture: { theme: "農業", group: "農場", zh: "農場（Overture）", alt: "Farms (Overture)", icon: Tractor, topics: ["新加坡", "農場", "Overture", "農業"] },
  sgCommunityClubsPa: { theme: "人口社經", group: "社區據點", zh: "社區俱樂部（舊名冊）", alt: "Community Clubs (older register)", icon: Users, topics: ["新加坡", "社區俱樂部", "人民協會", "PA"] },
  sgCommunityClubsPassion: { theme: "人口社經", group: "社區據點", zh: "社區俱樂部與 PAssion WaVe 據點", alt: "Community Clubs & PAssion WaVe Sites", icon: Users, topics: ["新加坡", "社區俱樂部", "PAssion WaVe", "人民協會"] },
  sgConstituencyOffices: { theme: "人口社經", group: "社區據點", zh: "選區辦事處", alt: "Constituency Offices", icon: Landmark, topics: ["新加坡", "選區辦事處", "國會議員", "PA"] },
  sgHdbBranches: { theme: "人口社經", group: "社區據點", zh: "HDB 分處", alt: "HDB Branches", icon: Building, topics: ["新加坡", "HDB", "組屋", "分處"] },
  sgNeaOffices: { theme: "人口社經", group: "社區據點", zh: "環境局辦事處", alt: "NEA Offices", icon: Building, topics: ["新加坡", "環境局", "NEA", "辦事處"] },
  sgResidentsNetworksPa: { theme: "人口社經", group: "社區據點", zh: "居委會與居民網絡中心", alt: "Residents' Committee & Network Centres", icon: Home, topics: ["新加坡", "居委會", "居民網絡", "RC", "RN", "PA"] },
  sgElectoral2025: { theme: "人口社經", group: "選區", zh: "選區邊界（GE2025）", alt: "Electoral Boundaries (GE2025)", icon: Vote, topics: ["新加坡", "選區", "選舉", "GE2025"] },
  sgLandUseMp2025: { theme: "人口社經", group: "土地利用", zh: "土地使用分區（MP2025）", alt: "Land Use Zoning (MP2025)", icon: Layers, topics: ["新加坡", "土地使用", "分區", "URA", "Master Plan"] },
  sgBuildingsMp2025: { theme: "人口社經", group: "建物", zh: "建物輪廓（MP2025）", alt: "Building Footprints (MP2025)", icon: Building2, topics: ["新加坡", "建物", "建築", "URA", "MP2025"] },
  sgHdbBuildings: { theme: "人口社經", group: "建物", zh: "HDB 組屋建物輪廓", alt: "HDB Building Footprints", icon: Building2, topics: ["新加坡", "HDB", "組屋", "建物"] },
  sgGreenRoofsOsm: { theme: "人口社經", group: "建物", zh: "屋頂綠化建物（OSM）", alt: "Green Roof Buildings (OSM)", icon: Leaf, topics: ["新加坡", "屋頂綠化", "OSM", "建物"] },
  sgHdbResaleTown: { theme: "房地產", group: "HDB 價格", zh: "HDB 轉售價（依鎮）", alt: "HDB Resale Price (by Town)", icon: Home, topics: ["新加坡", "HDB", "轉售價", "組屋"] },
  sgHdbRentalTown: { theme: "房地產", group: "HDB 價格", zh: "HDB 租賃（依鎮）", alt: "HDB Rental (by Town)", icon: Home, topics: ["新加坡", "HDB", "租金", "組屋"] },
  sgIndustrialLandSalesJtc: { theme: "房地產", group: "工業用地", zh: "JTC 工業用地出售地段", alt: "JTC Industrial Land Sale Sites", icon: Factory, topics: ["新加坡", "JTC", "工業用地", "出售地段"] },
  sgNatureAreasMp2025: { theme: "自然保育", group: "保護區", zh: "自然保留區、國家公園與自然地帶（MP2025）", alt: "Nature Reserves, National Parks & Nature Areas (MP2025)", icon: ShieldCheck, topics: ["新加坡", "自然保留區", "國家公園", "自然地帶", "URA"] },
  sgNatureReservesGazette: { theme: "自然保育", group: "保護區", zh: "自然保留區法定地段", alt: "Gazetted Nature Reserve Lots", icon: ShieldCheck, topics: ["新加坡", "自然保留區", "公報", "NParks"] },
  sgParksNparks: { theme: "自然保育", group: "公園", zh: "公園與自然保留區範圍（NParks）", alt: "Parks & Nature Reserves (NParks)", icon: Trees, topics: ["新加坡", "公園", "NParks", "綠地"] },
  sgParkFacilitiesNparks: { theme: "自然保育", group: "公園", zh: "公園設施（NParks）", alt: "Park Facilities (NParks)", icon: Armchair, topics: ["新加坡", "公園設施", "停車場", "廁所", "NParks"] },
  sgHeritageTrees: { theme: "自然保育", group: "樹木", zh: "受保護樹木（Heritage Trees）", alt: "Heritage Trees", icon: TreeDeciduous, topics: ["新加坡", "受保護樹", "Heritage Tree", "NParks"] },
  sgHeritageRoadBuffers: { theme: "自然保育", group: "樹木", zh: "古道綠帶緩衝區", alt: "Heritage Road Green Buffers", icon: Trees, topics: ["新加坡", "古道", "綠帶", "緩衝區"] },
  sgTreeConservationAreas: { theme: "自然保育", group: "樹木", zh: "樹木保育區", alt: "Tree Conservation Areas", icon: Trees, topics: ["新加坡", "樹木保育區", "NParks"] },
  sgMangrovesGmw2010: { theme: "自然保育", group: "紅樹林", zh: "紅樹林分布（GMW 2010）", alt: "Mangroves (GMW 2010)", icon: Sprout, topics: ["新加坡", "紅樹林", "Global Mangrove Watch", "2010"] },
  sgMarineProtectedWdpca: { theme: "自然保育", group: "保護區", zh: "非陸域保護區（WDPCA）", alt: "Marine & Other Protected Area (WDPCA)", icon: Anchor, topics: ["新加坡", "保護區", "WDPCA", "Labrador"] },
  sgMonumentsNhb: { theme: "文化", group: "古蹟", zh: "國家古蹟（NHB）", alt: "National Monuments (NHB)", icon: Landmark, topics: ["新加坡", "國家古蹟", "NHB", "古蹟"] },
  sgHistoricSites: { theme: "文化", group: "古蹟", zh: "歷史地點（NHB）", alt: "Historic Sites (NHB)", icon: Landmark, topics: ["新加坡", "歷史地點", "NHB", "古蹟"] },
  sgConservationAreasMp2025: { theme: "文化", group: "古蹟", zh: "保存區（MP2025）", alt: "Conservation Areas (MP2025)", icon: Landmark, topics: ["新加坡", "保存區", "URA", "Conservation"] },
  sgConservedBuildingsMp2025: { theme: "文化", group: "古蹟", zh: "保存建物輪廓（MP2025）", alt: "Conserved Buildings (MP2025)", icon: Building2, topics: ["新加坡", "保存建物", "URA", "店屋"] },
  sgLibrariesNlb: { theme: "文化", group: "圖書館", zh: "公共圖書館（NLB）", alt: "Public Libraries (NLB)", icon: Library, topics: ["新加坡", "圖書館", "NLB"] },
  sgTheatresNac: { theme: "文化", group: "表演場館", zh: "表演場館（NAC）", alt: "Performing Venues (NAC)", icon: Theater, topics: ["新加坡", "劇院", "表演場館", "NAC"] },
  sgArtsVenuesOsm: { theme: "文化", group: "表演場館", zh: "劇院、藝文中心與電影院（OSM）", alt: "Theatres, Arts Centres & Cinemas (OSM)", icon: Clapperboard, topics: ["新加坡", "電影院", "劇院", "藝文中心", "OSM"] },
  sgTouristAttractions: { theme: "觀光", group: "景點", zh: "旅遊景點（STB）", alt: "Tourist Attractions (STB)", icon: Camera, topics: ["新加坡", "景點", "STB", "旅遊"] },
  sgHotelsHlb: { theme: "觀光", group: "住宿", zh: "持牌旅館（HLB）", alt: "Licensed Hotels (HLB)", icon: Hotel, topics: ["新加坡", "旅館", "HLB", "住宿"] },
  sgInfoPointsOsm: { theme: "觀光", group: "遊客資訊", zh: "遊客資訊點與導覽牌（OSM）", alt: "Tourist Information Points (OSM)", icon: Info, topics: ["新加坡", "遊客資訊", "導覽牌", "OSM"] },
  sgFoodCentresMarketsNea: { theme: "觀光", group: "美食", zh: "熟食中心與市場（NEA）", alt: "Food Centres & Markets (NEA)", icon: Utensils, topics: ["新加坡", "熟食中心", "市場", "小販中心", "NEA"] },
  sgHawkerCentres: { theme: "觀光", group: "美食", zh: "小販中心（NEA）", alt: "Hawker Centres (NEA)", icon: Soup, topics: ["新加坡", "小販中心", "熟食", "NEA"] },
  sgSchoolsMoe: { theme: "教育", group: "學校", zh: "學校（MOE）", alt: "Schools (MOE)", icon: School, topics: ["新加坡", "學校", "MOE", "小學", "中學"] },
  sgChildcareEcda: { theme: "教育", group: "學前", zh: "幼兒園與托兒中心（ECDA）", alt: "Childcare & Preschool Centres (ECDA)", icon: Baby, topics: ["新加坡", "幼兒園", "托兒", "ECDA"] },
  sgStudentCareCentres: { theme: "教育", group: "學前", zh: "課後托顧中心（MSF）", alt: "Student Care Centres (MSF)", icon: Backpack, topics: ["新加坡", "課後托顧", "MSF", "Student Care"] },
  sgFireStations: { theme: "消防", group: "消防", zh: "消防局（SCDF）", alt: "Fire Stations (SCDF)", icon: Siren, topics: ["新加坡", "消防局", "SCDF"] },
  sgFirePosts: { theme: "消防", group: "消防", zh: "消防哨（SCDF）", alt: "Fire Posts (SCDF)", icon: Siren, topics: ["新加坡", "消防哨", "SCDF"] },
  sgCivilShelters: { theme: "消防", group: "民防避難", zh: "公共民防避難所（SCDF）", alt: "Public Civil Defence Shelters (SCDF)", icon: ShieldAlert, topics: ["新加坡", "避難所", "民防", "SCDF"] },
  sgAedPublic: { theme: "消防", group: "公共 AED", zh: "公共 AED（SCDF）", alt: "Public AEDs (SCDF)", icon: HeartPulse, topics: ["新加坡", "AED", "體外去顫器", "SCDF"] },
  sgPoliceEstablishments: { theme: "執法治安", group: "警政", zh: "警察設施（SPF）", alt: "Police Establishments (SPF)", icon: Shield, topics: ["新加坡", "警察", "SPF", "警察局"] },
  sgFuelStations: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["新加坡", "加油站", "OSM", "Shell", "SPC"] },
  sgOilGas: { theme: "能源", group: "油氣設施", zh: "油氣儲槽、管線與煉油設施（OSM）", alt: "Oil & Gas Tanks, Pipelines & Refineries (OSM)", icon: Flame, topics: ["新加坡", "儲槽", "管線", "煉油", "OSM"] },
  sgPowerGrid: { theme: "能源", group: "電網", zh: "電網設施（OSM）", alt: "Power Grid (OSM)", icon: Zap, topics: ["新加坡", "電網", "變電站", "輸電線", "OSM"] },
  sgPowerPlants: { theme: "能源", group: "電廠", zh: "電廠與發電設施（OSM）", alt: "Power Plants & Generators (OSM)", icon: Factory, topics: ["新加坡", "電廠", "發電", "OSM", "垃圾焚化發電"] },
  sgSolarPvRegion: { theme: "能源", group: "再生能源", zh: "太陽能光電裝置（依區域，2021）", alt: "Solar PV Installations (by Region, 2021)", icon: Sun, topics: ["新加坡", "太陽能", "光電", "URA 區"] },
  sgBanksAtmsOverture: { theme: "工商登記", group: "金融", zh: "銀行與提款機（Overture）", alt: "Banks & ATMs (Overture)", icon: Landmark, topics: ["新加坡", "銀行", "提款機", "ATM", "Overture"] },
  sgMoneyChangersMas: { theme: "工商登記", group: "金融", zh: "持牌換匯商（MAS）", alt: "Licensed Money-changers (MAS)", icon: Banknote, topics: ["新加坡", "換匯", "MAS"] },
  sgRemittanceMas: { theme: "工商登記", group: "金融", zh: "持牌匯款業者（MAS）", alt: "Licensed Remittance Providers (MAS)", icon: Send, topics: ["新加坡", "匯款", "MAS"] },
  sgSocialFacilitiesOsm: { theme: "社福長照", group: "社福設施", zh: "社福設施與社區中心（OSM）", alt: "Social Facilities & Community Centres (OSM)", icon: HeartHandshake, topics: ["新加坡", "社福", "社區中心", "OSM"] },
  sgDisabilityServices: { theme: "社福長照", group: "身心障礙", zh: "身心障礙服務據點（MSF）", alt: "Disability Services (MSF)", icon: Accessibility, topics: ["新加坡", "身心障礙", "MSF"] },
  sgSocialServiceOffices: { theme: "社福長照", group: "社會服務", zh: "社會服務辦事處（MSF）", alt: "Social Service Offices (MSF)", icon: HandHeart, topics: ["新加坡", "社會服務辦事處", "SSO", "MSF"] },
  sgEldercareMoh: { theme: "社福長照", group: "長者照護", zh: "長者照護服務據點（MOH）", alt: "Eldercare Services (MOH)", icon: HeartPulse, topics: ["新加坡", "長者照護", "MOH"] },
  sgDementiaGoToPoints: { theme: "社福長照", group: "長者照護", zh: "失智友善據點（Go-to Points）", alt: "Dementia Go-to Points", icon: Brain, topics: ["新加坡", "失智", "友善據點"] },
  sgChasClinics: { theme: "醫療", group: "診所", zh: "CHAS 社區健康援助計畫診所（MOH）", alt: "CHAS Clinics (MOH)", icon: Stethoscope, topics: ["新加坡", "CHAS", "診所", "牙醫", "MOH"] },
  sgPharmaciesHsa: { theme: "醫療", group: "藥局", zh: "零售藥局（HSA）", alt: "Retail Pharmacies (HSA)", icon: Pill, topics: ["新加坡", "藥局", "HSA"] },
  sgWaterbodiesMp2025: { theme: "水資源", group: "水體", zh: "水體（MP2025）", alt: "Waterbodies (MP2025)", icon: Droplet, topics: ["新加坡", "水體", "水庫", "URA"] },
  sgAbcWatersSites: { theme: "水資源", group: "ABC 水域", zh: "ABC 水域設計計畫地點（PUB）", alt: "ABC Waters Design Sites (PUB)", icon: Droplets, topics: ["新加坡", "ABC Waters", "PUB"] },
  sgAbcWatersCompleted: { theme: "水資源", group: "ABC 水域", zh: "已完工 ABC Waters 專案範圍（PUB）", alt: "Completed ABC Waters Projects (PUB)", icon: Droplets, topics: ["新加坡", "ABC Waters", "已完工", "PUB"] },
  sgWaterLevelSensors: { theme: "災害", group: "排水", zh: "排水道水位感測器（PUB）", alt: "Drain Water-level Sensors (PUB)", icon: Gauge, topics: ["新加坡", "水位", "排水", "PUB", "淹水"] },
  sgEarthquakesUsgs: { theme: "災害", group: "地震", zh: "周邊地震目錄（USGS）", alt: "Nearby Earthquakes (USGS)", icon: Activity, topics: ["新加坡", "地震", "USGS", "規模"] },
  sgEmissionsClimateTrace: { theme: "環境氣候", group: "設施排放", zh: "設施溫室氣體與空污排放（Climate TRACE）", alt: "Facility Emissions (Climate TRACE)", icon: Cloud, topics: ["新加坡", "排放", "溫室氣體", "Climate TRACE"] },
  sgEwasteRecycling: { theme: "廢棄物", group: "回收", zh: "電子廢棄物回收點（NEA）", alt: "E-waste Recycling Points (NEA)", icon: Recycle, topics: ["新加坡", "電子廢棄物", "回收", "NEA"] },
  sgHazardousWasteCollectors: { theme: "廢棄物", group: "回收", zh: "有毒工業廢棄物收集商（NEA）", alt: "Toxic Industrial Waste Collectors (NEA)", icon: TriangleAlert, topics: ["新加坡", "有毒廢棄物", "收集商", "NEA"] },
  sgLightbulbRecycling: { theme: "廢棄物", group: "回收", zh: "燈泡與燈管回收點", alt: "Lightbulb & Lamp Recycling Points", icon: Lightbulb, topics: ["新加坡", "燈泡", "燈管", "回收"] },
  sgRecyclingBins: { theme: "廢棄物", group: "回收", zh: "資源回收箱（NEA）", alt: "Recycling Bins (NEA)", icon: Recycle, topics: ["新加坡", "資源回收", "回收箱", "NEA"] },
  sgWasteDisposalSites: { theme: "廢棄物", group: "處置場", zh: "廢棄物處置場（NEA）", alt: "Waste Disposal Sites (NEA)", icon: Trash2, topics: ["新加坡", "焚化廠", "掩埋場", "NEA", "Semakau"] },
  sgAfterDeathFacilities: { theme: "殯葬", group: "殯葬設施", zh: "身後設施（NEA）", alt: "After-death Facilities (NEA)", icon: Flower, topics: ["新加坡", "殯葬", "骨灰塔", "NEA"] },
  sgAshScatteringGardens: { theme: "殯葬", group: "殯葬設施", zh: "內陸骨灰撒放園（NEA）", alt: "Ash-scattering Gardens (NEA)", icon: Flower2, topics: ["新加坡", "骨灰撒放", "NEA"] },
  sgCemeteriesActive: { theme: "殯葬", group: "殯葬設施", zh: "營運中墓園（NEA，點）", alt: "Active Cemeteries (NEA, points)", icon: Cross, topics: ["新加坡", "墓園", "NEA"] },
  sgCrematoria: { theme: "殯葬", group: "殯葬設施", zh: "火葬場（NEA）", alt: "Crematoria (NEA)", icon: Flame, topics: ["新加坡", "火葬場", "NEA"] },
  sgGymsHpb: { theme: "運動休閒", group: "健身", zh: "公共健身房（HPB Gyms@SG）", alt: "Public Gyms (HPB)", icon: Dumbbell, topics: ["新加坡", "健身房", "HPB"] },
  sgSportFacilities: { theme: "運動休閒", group: "運動設施", zh: "運動設施（2024 全國普查）", alt: "Sport Facilities (2024 Census)", icon: Trophy, topics: ["新加坡", "運動設施", "普查", "SportSG"] },
  sgSportsgCentres: { theme: "運動休閒", group: "運動中心", zh: "SportSG 運動中心", alt: "SportSG Centres", icon: Medal, topics: ["新加坡", "SportSG", "運動中心"] },
  sgWaterActivityCentres: { theme: "運動休閒", group: "水上運動", zh: "水上運動與游泳設施（SportSG）", alt: "Water Activity & Swimming Facilities (SportSG)", icon: Waves, topics: ["新加坡", "游泳池", "水上運動", "SportSG"] },
  sgAirports: { theme: "交通", group: "機場", zh: "機場與直升機場（OurAirports）", alt: "Airports & Heliports (OurAirports)", icon: Plane, topics: ["新加坡", "機場", "樟宜", "OurAirports"] },
  sgBusStopsLta: { theme: "交通", group: "公車", zh: "公車站（LTA）", alt: "Bus Stops (LTA)", icon: Bus, topics: ["新加坡", "公車站", "LTA"] },
  sgMrtExits: { theme: "交通", group: "捷運", zh: "捷運與輕軌出入口（LTA）", alt: "MRT & LRT Station Exits (LTA)", icon: TrainFront, topics: ["新加坡", "捷運", "輕軌", "出入口", "LTA"] },
  sgRailLines: { theme: "交通", group: "軌道", zh: "軌道路線（MRT／LRT，MP2019）", alt: "Rail Lines (MRT/LRT, MP2019)", icon: TrainTrack, topics: ["新加坡", "MRT", "LRT", "軌道"] },
  sgRoads: { theme: "交通", group: "公路", zh: "道路網（OSM）", alt: "Road Network (OSM)", icon: Route, topics: ["新加坡", "道路", "公路", "OSM"] },
  sgBridgesOsm: { theme: "交通", group: "橋梁", zh: "橋梁路段（OSM）", alt: "Bridge Segments (OSM)", icon: Waypoints, topics: ["新加坡", "橋梁", "OSM"] },
  sgBridgesLta: { theme: "交通", group: "橋梁", zh: "車行橋、地下道與立體交叉（LTA）", alt: "Vehicular Bridges, Tunnels & Flyovers (LTA)", icon: Waypoints, topics: ["新加坡", "橋梁", "高架", "地下道", "LTA"] },
  sgCyclingPathsLta: { theme: "交通", group: "自行車", zh: "自行車道網（LTA）", alt: "Cycling Path Network (LTA)", icon: Bike, topics: ["新加坡", "自行車道", "LTA"] },
  sgParkConnectorsTracks: { theme: "交通", group: "自行車", zh: "公園連接道與步道（NParks）", alt: "Park Connectors & Tracks (NParks)", icon: Footprints, topics: ["新加坡", "公園連接道", "步道", "NParks"] },
  sgHdbCarparks: { theme: "交通", group: "停車", zh: "HDB 停車場", alt: "HDB Car Parks", icon: ParkingCircle, topics: ["新加坡", "停車場", "HDB"] },
  sgSafetyZones: { theme: "交通", group: "安全區", zh: "銀髮與學校安全區（LTA）", alt: "Silver & School Zones (LTA)", icon: TriangleAlert, topics: ["新加坡", "安全區", "學校安全區", "銀髮安全區", "LTA"] },
  sgTaxiStops: { theme: "交通", group: "計程車", zh: "計程車招呼站（LTA）", alt: "Taxi Stops (LTA)", icon: Car, topics: ["新加坡", "計程車", "LTA"] },
  sgBikeRental: { theme: "交通", group: "自行車", zh: "共享單車租賃點（OSM）", alt: "Bike Rental Points (OSM)", icon: Bike, topics: ["新加坡", "共享單車", "OSM"] },
};

const SG_DATA_MANIFEST_ENTRIES = Object.fromEntries(SG_DATA_SPECS.map((spec) => {
  const m = SG_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "SG", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/sg/build_waves.py；local council 歸屬以 PA INSPIRE 行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（新加坡規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `新加坡${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<SgDataKey, LayerManifestEntry>;


export const SG_PACK_MANIFEST = {
  // 🇸🇬 新加坡 Singapore（2026-12-18 第 0–10 波；全部由 SG_DATA_MANIFEST_ENTRIES 派生）
  ...SG_DATA_MANIFEST_ENTRIES,
  ...seaRasterManifest<SgRasterKey>("SG", "新加坡", SG_RASTER_SPECS),
  // <codemod:append SG_PACK_MANIFEST>
} satisfies Record<SgLayerKey, LayerManifestEntry>;
