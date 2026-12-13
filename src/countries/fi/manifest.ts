// 芬蘭國家包：manifest.ts（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { FI_DATA_KEYS, type FiDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { FI_DATA_SPECS, phText } from "./fiDataLayers";
import { Activity, Anchor, ArrowLeftRight, Baby, Ban, Briefcase, Building2, Bus, Cable, Castle, Church, CloudSun, Construction, Droplet, Droplets, Factory, Flame, Footprints, Fuel, Gauge, Grid3x3, HeartPulse, Hospital, Hotel, House, Landmark, Layers, Library, Lightbulb, Mail, Map, Mountain, PawPrint, Pickaxe, Plane, Radar, RadioTower, Recycle, Route, Scale, School, Shield, ShieldCheck, Ship, Siren, TrafficCone, TrainTrack, TreePine, Trees, Trophy, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 芬蘭第 0–8 波 48 層（2026-12-05）＋補洞 20 層（2026-12-14）：規格在 fiDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：本土 18 區、292 市鎮（不含奧蘭）。 */
const FI_DATA_ENTRY_META: Record<FiDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  fiAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["芬蘭", "行政區", "邊界", "maakunta", "kunta", "福祉服務區"] },
  fiPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["芬蘭", "人口", "人口密度", "高齡", "Tilastokeskus"] },
  fiPopulationGrid: { theme: "人口社經", group: "人口分布", zh: "人口格網（1 km／5 km）", alt: "Population Grid", icon: Grid3x3, topics: ["芬蘭", "人口", "格網", "網格", "年齡"] },
  fiPostalAreas: { theme: "人口社經", group: "所得", zh: "郵遞區所得與人口", alt: "Postcode-area Income & Population", icon: Mail, topics: ["芬蘭", "所得", "收入", "郵遞區", "Paavo", "失業"] },
  fiUrbanAreas: { theme: "人口社經", group: "城鄉", zh: "密集聚落", alt: "Urban Settlements", icon: Building2, topics: ["芬蘭", "聚落", "都市化", "taajama"] },
  fiUrbanRuralClass: { theme: "人口社經", group: "城鄉", zh: "城鄉分類", alt: "Urban–Rural Classification", icon: Layers, topics: ["芬蘭", "城鄉", "鄉村", "都市", "YKR"] },
  fiRoads: { theme: "交通", group: "公路", zh: "國家公路網", alt: "State Road Network", icon: Route, topics: ["芬蘭", "公路", "國道", "道路", "Väylä"] },
  fiRailways: { theme: "交通", group: "鐵路", zh: "鐵路與車站", alt: "Railways & Stations", icon: TrainTrack, topics: ["芬蘭", "鐵路", "火車站", "VR", "Digitraffic"] },
  fiBridgesTunnels: { theme: "交通", group: "橋梁隧道", zh: "橋梁、隧道與運河閘", alt: "Bridges, Tunnels & Locks", icon: Construction, topics: ["芬蘭", "橋梁", "隧道", "運河", "閘門"] },
  fiAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Aerodromes & Heliports", icon: Plane, topics: ["芬蘭", "機場", "直升機場", "Finavia"] },
  fiSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["芬蘭", "學校", "國小", "國中", "高中", "lukio"] },
  fiHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫療機構", alt: "Health Facilities", icon: Hospital, topics: ["芬蘭", "醫院", "健康中心", "醫療", "GISCO"] },
  fiPowerPlantsJrc: { theme: "能源", group: "電廠", zh: "大型電廠機組（JRC）", alt: "Large Power Units (JRC)", icon: Factory, topics: ["芬蘭", "電廠", "核能", "燃煤", "泥炭", "JRC"] },
  fiPowerGridOsm: { theme: "能源", group: "電網", zh: "輸電線與變電所（OSM）", alt: "Power Grid (OSM)", icon: Cable, topics: ["芬蘭", "輸電線", "變電所", "Fingrid", "OSM"] },
  fiWindChargingOsm: { theme: "能源", group: "再生能源", zh: "風機與充電站（OSM）", alt: "Wind Turbines & Chargers (OSM)", icon: Wind, topics: ["芬蘭", "風機", "風電", "充電站", "電動車", "OSM"] },
  fiFuelStationsOsm: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["芬蘭", "加油站", "Neste", "OSM"] },
  fiPipelinesOsm: { theme: "能源", group: "管線與儲槽", zh: "管線（OSM）", alt: "Pipelines (OSM)", icon: Flame, topics: ["芬蘭", "管線", "天然氣", "區域供熱", "OSM"] },
  fiIndustrialOsm: { theme: "基礎建設", group: "工業用地", zh: "工業用地（OSM）", alt: "Industrial Land (OSM)", icon: Factory, topics: ["芬蘭", "工業區", "工廠", "OSM"] },
  fiRecyclingOsm: { theme: "廢棄物", group: "回收點", zh: "資源回收點（OSM）", alt: "Recycling Points (OSM)", icon: Recycle, topics: ["芬蘭", "回收", "資源回收", "OSM"] },
  fiWaterworksOsm: { theme: "水資源", group: "自來水", zh: "供水設施（OSM）", alt: "Waterworks (OSM)", icon: Droplet, topics: ["芬蘭", "自來水", "水塔", "淨水場", "OSM"] },
  fiChildcareOsm: { theme: "教育", group: "幼兒園", zh: "幼兒園與托育（OSM）", alt: "Kindergartens (OSM)", icon: Baby, topics: ["芬蘭", "幼兒園", "托育", "päiväkoti", "OSM"] },
  fiCareHomesOsm: { theme: "社福長照", group: "長者住宿", zh: "照護與社福機構（OSM）", alt: "Care Homes (OSM)", icon: HeartPulse, topics: ["芬蘭", "長照", "護理之家", "社福", "OSM"] },
  fiFireStationsOsm: { theme: "執法治安", group: "消防", zh: "消防站（OSM）", alt: "Fire Stations (OSM)", icon: Siren, topics: ["芬蘭", "消防", "消防站", "OSM"] },
  fiPoliceOsm: { theme: "執法治安", group: "警政", zh: "警察局（OSM）", alt: "Police Stations (OSM)", icon: Shield, topics: ["芬蘭", "警察", "警察局", "OSM"] },
  fiJusticeOsm: { theme: "執法治安", group: "監所與法院", zh: "法院與監獄（OSM）", alt: "Courts & Prisons (OSM)", icon: Scale, topics: ["芬蘭", "法院", "監獄", "OSM"] },
  fiParksOsm: { theme: "運動休閒", group: "公園", zh: "公園與遊戲場（OSM）", alt: "Parks & Playgrounds (OSM)", icon: Trees, topics: ["芬蘭", "公園", "遊戲場", "OSM"] },
  fiAccommodationOsm: { theme: "觀光", group: "住宿", zh: "旅宿與露營（OSM）", alt: "Accommodation & Camping (OSM)", icon: Hotel, topics: ["芬蘭", "旅館", "露營", "荒野小屋", "mökki", "OSM"] },
  fiWorshipOsm: { theme: "文化", group: "宗教", zh: "教堂與宗教場所（OSM）", alt: "Places of Worship (OSM)", icon: Church, topics: ["芬蘭", "教堂", "路德會", "東正教", "OSM"] },
  fiFinancePostOsm: { theme: "基礎建設", group: "郵政與便民", zh: "銀行與郵局（OSM）", alt: "Banks & Post Offices (OSM)", icon: Landmark, topics: ["芬蘭", "銀行", "郵局", "OSM"] },
  fiTelecomTowersOsm: { theme: "基礎建設", group: "通訊塔", zh: "通訊塔與桅杆（OSM）", alt: "Telecom Towers & Masts (OSM)", icon: RadioTower, topics: ["芬蘭", "通訊塔", "桅杆", "電視塔", "OSM"] },
  fiAnimalCareOsm: { theme: "動物福利", group: "獸醫", zh: "獸醫與動物收容所（OSM）", alt: "Vets & Animal Shelters (OSM)", icon: PawPrint, topics: ["芬蘭", "獸醫", "動物收容", "OSM"] },
  fiSportsSites: { theme: "運動休閒", group: "運動場館", zh: "運動與戶外設施（LIPAS）", alt: "Sports & Outdoor Facilities (LIPAS)", icon: Trophy, topics: ["芬蘭", "運動場", "游泳池", "步道", "滑雪", "LIPAS"] },
  fiProtectedAreas: { theme: "自然保育", group: "保護區", zh: "私有地保護區與荒野區", alt: "Private Nature Reserves & Wilderness Areas", icon: ShieldCheck, topics: ["芬蘭", "自然保護區", "荒野", "SYKE"] },
  fiProtectedAreasOsm: { theme: "自然保育", group: "保護區", zh: "國家公園與自然保護區（OSM）", alt: "National Parks & Nature Reserves (OSM)", icon: TreePine, topics: ["芬蘭", "國家公園", "自然保護區", "OSM"] },
  fiPostglacialLandslides: { theme: "災害", group: "坡地災害", zh: "冰後期古山崩", alt: "Postglacial Landslides", icon: Mountain, topics: ["芬蘭", "山崩", "古山崩", "GTK"] },
  fiOffshoreWind: { theme: "能源", group: "再生能源", zh: "離岸風場", alt: "Offshore Wind Farms", icon: Wind, topics: ["芬蘭", "離岸風電", "風場", "EMODnet"] },
  fiWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "都市污水處理廠", alt: "Urban Wastewater Treatment Plants", icon: Recycle, topics: ["芬蘭", "污水處理廠", "UWWTD", "SYKE"] },
  fiWaterMonitoring: { theme: "水資源", group: "水質與污水", zh: "地表水監測點", alt: "Surface-water Monitoring Sites", icon: Droplets, topics: ["芬蘭", "水質", "監測", "水框架指令"] },
  fiHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrological Stations", icon: Gauge, topics: ["芬蘭", "水位", "流量", "測站", "SYKE"] },
  fiRiverNetwork: { theme: "水資源", group: "河川", zh: "河川網", alt: "River Network", icon: Waves, topics: ["芬蘭", "河川", "溪流", "SYKE"] },
  fiEarthquakes: { theme: "災害", group: "地震", zh: "地震（EMSC）", alt: "Earthquakes (EMSC)", icon: Activity, topics: ["芬蘭", "地震", "EMSC"] },
  fiBathingWaters: { theme: "水資源", group: "水域遊憩", zh: "歐盟指定浴場", alt: "EU Bathing Waters", icon: Waves, topics: ["芬蘭", "浴場", "游泳", "湖泊", "SYKE"] },
  fiMaritimeZones: { theme: "海洋", group: "海域界線", zh: "領海與專屬經濟區", alt: "Territorial Sea & EEZ", icon: Anchor, topics: ["芬蘭", "領海", "專屬經濟區", "海域"] },
  fiMarineStations: { theme: "海洋", group: "潮位站", zh: "海洋觀測站", alt: "Marine Observation Stations", icon: Ship, topics: ["芬蘭", "潮位", "浮標", "海洋", "FMI"] },
  fiWeatherStations: { theme: "環境氣候", group: "氣象站", zh: "氣象站", alt: "Weather Stations", icon: CloudSun, topics: ["芬蘭", "氣象站", "雨量", "FMI"] },
  fiAggregateDeposits: { theme: "基礎建設", group: "礦業", zh: "砂石資源", alt: "Sand & Gravel Deposits", icon: Pickaxe, topics: ["芬蘭", "砂石", "骨材", "GTK"] },
  fiHeritage: { theme: "文化", group: "古蹟", zh: "古蹟與世界遺產", alt: "Archaeological Heritage & World Heritage", icon: Castle, topics: ["芬蘭", "古蹟", "文化資產", "世界遺產", "Museovirasto"] },
  fiLibraries: { theme: "文化", group: "文化設施", zh: "圖書館", alt: "Libraries", icon: Library, topics: ["芬蘭", "圖書館", "Kirjastot"] },
  // 補洞（2026-12-14，20 層）
  fiPorts: { theme: "交通", group: "機場與港口", zh: "港口", alt: "Ports", icon: Anchor, topics: ["芬蘭", "港口", "港區", "Portnet", "Digitraffic"] },
  fiFairways: { theme: "交通", group: "航道", zh: "水道", alt: "Fairways", icon: Route, topics: ["芬蘭", "航道", "水道", "船艇", "湖泊", "Väylä"] },
  fiNavLights: { theme: "交通", group: "航道", zh: "燈塔與燈標", alt: "Lighthouses & Lights", icon: Lightbulb, topics: ["芬蘭", "燈塔", "燈標", "航行安全", "Väylä"] },
  fiNavMarks: { theme: "交通", group: "航道", zh: "浮標與立標", alt: "Buoys & Marks", icon: TrafficCone, topics: ["芬蘭", "浮標", "航標", "疊標", "航行安全", "Väylä"] },
  fiQuays: { theme: "交通", group: "機場與港口", zh: "碼頭與渡輪靠岸處", alt: "Quays & Ferry Landings", icon: Anchor, topics: ["芬蘭", "碼頭", "渡輪", "離島", "Väylä"] },
  fiFerriesOsm: { theme: "交通", group: "機場與港口", zh: "渡輪航線（OSM）", alt: "Ferry Routes (OSM)", icon: Ship, topics: ["芬蘭", "渡輪", "客輪", "航線", "lossi", "OSM"] },
  fiWaterRestrictions: { theme: "交通", group: "航道", zh: "水域速限與限制區", alt: "Waterway Restrictions", icon: Ban, topics: ["芬蘭", "速限", "船艇", "禁航", "水上摩托車", "Väylä"] },
  fiMaritimeTraffic: { theme: "海洋", group: "海域界線", zh: "領海基線、VTS 與引水站", alt: "Baselines, VTS & Pilotage", icon: Radar, topics: ["芬蘭", "領海基線", "VTS", "引水", "船舶交通", "Traficom"] },
  fiBusStops: { theme: "交通", group: "場站", zh: "公車與電車站牌", alt: "Bus & Tram Stops", icon: Bus, topics: ["芬蘭", "公車站", "電車", "站牌", "Digiroad"] },
  fiTrafficSignals: { theme: "交通", group: "公路", zh: "交通號誌", alt: "Traffic Signals", icon: Siren, topics: ["芬蘭", "紅綠燈", "號誌", "路口", "Digiroad"] },
  fiOutdoorRoutes: { theme: "運動休閒", group: "戶外遊憩地", zh: "戶外路線", alt: "Outdoor Routes", icon: Footprints, topics: ["芬蘭", "步道", "滑雪道", "單車道", "雪地摩托車", "LIPAS"] },
  fiPostglacialFaults: { theme: "災害", group: "地震", zh: "冰後期斷層", alt: "Postglacial Faults", icon: Activity, topics: ["芬蘭", "斷層", "冰後期", "拉普蘭", "GTK"] },
  fiGroundwaterAreas: { theme: "水資源", group: "地下水", zh: "地下水區", alt: "Groundwater Areas", icon: Droplets, topics: ["芬蘭", "地下水", "供水", "補注區", "SYKE"] },
  fiMedicalOsm: { theme: "醫療", group: "醫療院所", zh: "藥局、診所與醫院（OSM）", alt: "Pharmacies, Clinics & Hospitals (OSM)", icon: HeartPulse, topics: ["芬蘭", "藥局", "診所", "牙醫", "醫院", "OSM"] },
  fiPowerPlantsOsm: { theme: "能源", group: "電廠", zh: "電廠與供熱廠（OSM）", alt: "Power & Heating Plants (OSM)", icon: Factory, topics: ["芬蘭", "電廠", "水力", "生質能", "供熱", "OSM"] },
  fiDamsOsm: { theme: "水資源", group: "水利設施", zh: "水壩與堰（OSM）", alt: "Dams & Weirs (OSM)", icon: Waves, topics: ["芬蘭", "水壩", "堰", "OSM"] },
  fiUnemployment: { theme: "人口社經", group: "勞動與就業", zh: "失業率", alt: "Unemployment", icon: Briefcase, topics: ["芬蘭", "失業", "就業", "市鎮統計", "KEHA"] },
  fiHousingPrice: { theme: "人口社經", group: "住宅", zh: "住宅均價", alt: "Housing Price per m²", icon: House, topics: ["芬蘭", "房價", "住宅", "市鎮統計", "Tilastokeskus"] },
  fiNetMigration: { theme: "人口社經", group: "人口動態", zh: "淨遷移", alt: "Net Migration", icon: ArrowLeftRight, topics: ["芬蘭", "遷移", "人口變化", "市鎮統計", "Tilastokeskus"] },
  fiVacantDwellings: { theme: "人口社經", group: "住宅", zh: "非常住住宅占比", alt: "Dwellings without Permanent Residents", icon: House, topics: ["芬蘭", "空屋", "第二住宅", "住宅", "市鎮統計"] },
};

/** 補洞層（2026-12-14）：key 排在原 48 層之後，管線是 build_fill.py。 */
const FI_FILL_KEYS: ReadonlySet<FiDataKey> = new Set(FI_DATA_KEYS.slice(48));

const FI_DATA_MANIFEST_ENTRIES = Object.fromEntries(FI_DATA_SPECS.map((spec) => {
  const m = FI_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "FI", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/fi/${FI_FILL_KEYS.has(spec.key) ? "build_fill" : "build_waves"}.py；kunta 歸屬以 MML 1:10k 市鎮面（含海域）空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（芬蘭規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `芬蘭${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<FiDataKey, LayerManifestEntry>;


export const FI_PACK_MANIFEST = {
  // 🇫🇮 芬蘭 Finland（2026-12-05 第 0–8 波 48 層＋2026-12-14 補洞 20 層；全部由 FI_DATA_MANIFEST_ENTRIES 派生）
  ...FI_DATA_MANIFEST_ENTRIES,
  // <codemod:append FI_PACK_MANIFEST>
} satisfies Record<FiDataKey, LayerManifestEntry>;
