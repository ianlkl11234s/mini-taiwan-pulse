// 汶萊國家包：manifest.ts（2026-12-18；比照丹麥國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { BnDataKey, BnLayerKey, BnRasterKey } from "./keys";
import { BN_GRID_SPECS } from "../../data/seaGridSpecs";
import { BN_RASTER_SPECS } from "../../data/seaGridSpecs";
import { seaGridManifest, seaRasterManifest } from "../../data/seaGridPack";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { BN_DATA_SPECS, phText } from "./bnDataLayers";
import { Thermometer, Activity, Anchor, Banknote, BookOpen, Bug, Building, Building2, Bus, Cable, Camera, Church, Container, Droplet, Droplets, Dumbbell, Factory, Fish, Flame, Flower, Footprints, Fuel, Grid3x3, Hospital, Landmark, Layers, LayoutGrid, Map, Mountain, ParkingSquare, Pickaxe, Pipette, Plane, Recycle, Route, School, Shell, Shield, ShieldCheck, Ship, Siren, Sprout, Sun, TrafficCone, Trash2, TreePine, TriangleAlert, Users, Utensils, Waypoints, Wind, Zap, type LucideIcon } from "lucide-react";

/** 汶萊第 0–10 波 54 層（2026-12-18）：規格在 bnDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：汶萊本土與 Temburong，4 daerah、39 mukim。 */
const BN_DATA_ENTRY_META: Record<BnDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  bnLstModis2024: { theme: "環境氣候", group: "地表溫度", zh: "地表溫度（衛星，2024）", alt: "Land Surface Temperature (2024)", icon: Thermometer, topics: ["汶萊", "地表溫度", "熱島", "MODIS", "LST"] },
  bnAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["汶萊", "行政區", "邊界", "daerah", "mukim", "kampung"] },
  bnPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["汶萊", "人口", "人口密度", "GHSL"] },
  bnCadastre: { theme: "底圖", group: "地籍", zh: "地籍地塊", alt: "Cadastral Lots", icon: Grid3x3, topics: ["汶萊", "地籍", "地塊", "CADAS", "測量局"] },
  bnContours: { theme: "底圖", group: "等高線", zh: "等高線（100 m）", alt: "Contours (100 m)", icon: Mountain, topics: ["汶萊", "等高線", "地形", "高程"] },
  bnDistplan: { theme: "人口社經", group: "土地利用", zh: "規劃分區", alt: "Planning Zones", icon: LayoutGrid, topics: ["汶萊", "規劃分區", "分區", "DISTPLAN", "都市結構"] },
  bnLandCover: { theme: "人口社經", group: "土地利用", zh: "土地覆蓋占比（WorldCover）", alt: "Land Cover Share (WorldCover)", icon: Layers, topics: ["汶萊", "土地覆蓋", "樹木", "WorldCover"] },
  bnBuildings: { theme: "人口社經", group: "建物", zh: "建物外框", alt: "Building Footprints", icon: Building2, topics: ["汶萊", "建物", "建築"] },
  bnRoads: { theme: "交通", group: "公路", zh: "道路中心線", alt: "Road Centrelines", icon: Route, topics: ["汶萊", "公路", "道路", "測量局"] },
  bnTracksOsm: { theme: "交通", group: "公路", zh: "農路、林道與步道（OSM）", alt: "Tracks & Trails (OSM)", icon: Footprints, topics: ["汶萊", "農路", "林道", "步道", "OSM"] },
  bnBusStops: { theme: "交通", group: "公車", zh: "公車站", alt: "Bus Stops", icon: Bus, topics: ["汶萊", "公車", "公車站"] },
  bnAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["汶萊", "機場", "直升機場", "OurAirports"] },
  bnBridges: { theme: "交通", group: "公路", zh: "橋梁", alt: "Bridges", icon: Waypoints, topics: ["汶萊", "橋梁", "橋"] },
  bnRoadFacilities: { theme: "交通", group: "公路", zh: "道路設施", alt: "Road Facilities", icon: TrafficCone, topics: ["汶萊", "路口", "圓環", "迴轉道", "隧道"] },
  bnHubsOsm: { theme: "交通", group: "機場與港口", zh: "渡輪碼頭、燈塔與港區（OSM）", alt: "Ferry Terminals, Lighthouses & Ports (OSM)", icon: Anchor, topics: ["汶萊", "渡輪", "燈塔", "碼頭", "OSM"] },
  bnParkingOsm: { theme: "交通", group: "停車", zh: "停車場（OSM）", alt: "Car Parks (OSM)", icon: ParkingSquare, topics: ["汶萊", "停車場", "OSM"] },
  bnWaterwayTransportOsm: { theme: "交通", group: "機場與港口", zh: "渡輪航線與跨水橋（OSM）", alt: "Ferry Routes & Bridges (OSM)", icon: Ship, topics: ["汶萊", "渡輪", "航線", "跨水橋", "OSM"] },
  bnRoadAccidents: { theme: "交通", group: "交通事故", zh: "道路事故（各 daerah）", alt: "Road Accidents (by Daerah)", icon: TriangleAlert, topics: ["汶萊", "道路事故", "交通事故", "DEPS"] },
  bnSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["汶萊", "學校", "小學", "中學", "大學"] },
  bnSchoolBuildings: { theme: "教育", group: "學校", zh: "學校與公共建物外框", alt: "School & Public Building Outlines", icon: Building, topics: ["汶萊", "學校建物", "公共建物", "外框"] },
  bnHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "診所與醫院", alt: "Clinics & Hospitals", icon: Hospital, topics: ["汶萊", "醫院", "診所"] },
  bnReligiousSites: { theme: "宗教", group: "清真寺與禮拜所", zh: "清真寺與宗教場所", alt: "Mosques & Religious Sites", icon: Church, topics: ["汶萊", "清真寺", "宗教", "Masjid", "Surau"] },
  bnHeritageOsm: { theme: "文化", group: "歷史古蹟", zh: "歷史與文化地點（OSM）", alt: "Heritage Places (OSM)", icon: Landmark, topics: ["汶萊", "古蹟", "紀念碑", "城堡", "OSM"] },
  bnMuseumsOsm: { theme: "文化", group: "博物館與圖書館", zh: "博物館、圖書館與文化中心（OSM）", alt: "Museums, Libraries & Cultural Centres (OSM)", icon: BookOpen, topics: ["汶萊", "博物館", "圖書館", "社區中心", "OSM"] },
  bnStayEatOsm: { theme: "觀光", group: "旅宿與餐飲", zh: "旅宿與餐飲（OSM）", alt: "Stay & Eat (OSM)", icon: Utensils, topics: ["汶萊", "旅宿", "餐廳", "咖啡館", "OSM"] },
  bnTourismOsm: { theme: "觀光", group: "景點", zh: "觀光景點（OSM）", alt: "Tourist Places (OSM)", icon: Camera, topics: ["汶萊", "景點", "觀景點", "露營", "OSM"] },
  bnSportsOsm: { theme: "運動休閒", group: "運動場館", zh: "運動場館（OSM）", alt: "Sports Venues (OSM)", icon: Dumbbell, topics: ["汶萊", "運動場館", "球場", "游泳池", "OSM"] },
  bnCemeteriesOsm: { theme: "殯葬", group: "墓區", zh: "墓區（OSM）", alt: "Cemeteries (OSM)", icon: Flower, topics: ["汶萊", "墓區", "墓園", "OSM"] },
  bnFuelOsm: { theme: "能源", group: "加油站", zh: "加油站（OSM）", alt: "Fuel Stations (OSM)", icon: Fuel, topics: ["汶萊", "加油站", "OSM"] },
  bnOffshoreOil: { theme: "能源", group: "油氣", zh: "離岸油氣平台與海底管線", alt: "Offshore Oil & Gas Platforms & Pipelines", icon: Flame, topics: ["汶萊", "離岸", "油氣", "平台", "海底管線"] },
  bnPowerGrid: { theme: "能源", group: "電網", zh: "電力線", alt: "Power Lines", icon: Cable, topics: ["汶萊", "電力線", "電網", "測量局"] },
  bnPowerOsm: { theme: "能源", group: "電廠", zh: "電廠、變電站與輸電線（OSM）", alt: "Power Plants, Substations & Lines (OSM)", icon: Factory, topics: ["汶萊", "電廠", "變電站", "輸電線", "OSM"] },
  bnPowerPlants: { theme: "能源", group: "電廠", zh: "發電廠（WRI）", alt: "Power Plants (WRI)", icon: Zap, topics: ["汶萊", "電廠", "天然氣", "WRI"] },
  bnSolarOsm: { theme: "能源", group: "再生能源", zh: "太陽能設置點（OSM）", alt: "Solar Sites (OSM)", icon: Sun, topics: ["汶萊", "太陽能", "光電", "OSM"] },
  bnEmissionSources: { theme: "環境氣候", group: "溫室氣體", zh: "溫室氣體排放源（Climate TRACE）", alt: "GHG Emission Sources (Climate TRACE)", icon: Wind, topics: ["汶萊", "溫室氣體", "排放", "Climate TRACE"] },
  bnBanksOsm: { theme: "人口社經", group: "銀行", zh: "銀行與 ATM（OSM）", alt: "Banks & ATMs (OSM)", icon: Banknote, topics: ["汶萊", "銀行", "ATM", "OSM"] },
  bnEarthquakes: { theme: "災害", group: "地震", zh: "周邊地震（USGS）", alt: "Earthquakes (USGS)", icon: Activity, topics: ["汶萊", "地震", "USGS"] },
  bnGeology: { theme: "災害", group: "地質", zh: "地質地層", alt: "Geological Formations", icon: Layers, topics: ["汶萊", "地質", "地層", "Belait", "Setap", "Seria"] },
  bnSoilBorings: { theme: "災害", group: "地質", zh: "鑽探黏土層紀錄", alt: "Boring Clay-layer Records", icon: Pickaxe, topics: ["汶萊", "鑽探", "黏土", "土層"] },
  bnWaterVillageFires: { theme: "消防", group: "水上屋火災", zh: "水上屋火災受災戶數", alt: "Water-village Fires", icon: Flame, topics: ["汶萊", "水上屋", "火災", "kampung"] },
  bnFireStations: { theme: "消防", group: "消防局", zh: "消防局", alt: "Fire Stations", icon: Siren, topics: ["汶萊", "消防局", "Balai Bomba"] },
  bnPoliceStations: { theme: "執法治安", group: "警政", zh: "警察局", alt: "Police Stations", icon: Shield, topics: ["汶萊", "警察局", "Balai Polis"] },
  bnCivicBuildings: { theme: "基礎建設", group: "政府與社區建物", zh: "政府與社區建物", alt: "Government & Community Buildings", icon: Building2, topics: ["汶萊", "政府建物", "社區活動中心", "監獄", "法院"] },
  bnAquaculture: { theme: "農業", group: "養殖", zh: "養殖場", alt: "Aquaculture Sites", icon: Fish, topics: ["汶萊", "養殖", "水產"] },
  bnSoilProperties: { theme: "農業", group: "土壤", zh: "表土性質（SoilGrids）", alt: "Topsoil Properties (SoilGrids)", icon: Sprout, topics: ["汶萊", "土壤", "有機碳", "黏土", "pH"] },
  bnCoralReefs: { theme: "海洋", group: "海洋生態", zh: "珊瑚礁站位", alt: "Coral Reef Sites", icon: Shell, topics: ["汶萊", "珊瑚礁", "站位"] },
  bnMarineProtected: { theme: "自然保育", group: "保護區", zh: "海洋保護區", alt: "Marine Protected Areas", icon: ShieldCheck, topics: ["汶萊", "海洋保護區", "保護區"] },
  bnGbifOccurrences: { theme: "自然保育", group: "物種紀錄", zh: "物種出現紀錄（GBIF）", alt: "Species Occurrences (GBIF)", icon: Bug, topics: ["汶萊", "物種", "生物多樣性", "GBIF", "賞鳥"] },
  bnTreesOsm: { theme: "自然保育", group: "樹木", zh: "樹木（OSM）", alt: "Trees (OSM)", icon: TreePine, topics: ["汶萊", "樹木", "OSM"] },
  bnRecyclingOsm: { theme: "廢棄物", group: "回收點", zh: "回收點（OSM）", alt: "Recycling Points (OSM)", icon: Recycle, topics: ["汶萊", "回收", "OSM"] },
  bnWasteOsm: { theme: "廢棄物", group: "廢棄物設施", zh: "廢棄物設施（OSM）", alt: "Waste Facilities (OSM)", icon: Trash2, topics: ["汶萊", "污水處理廠", "掩埋場", "轉運站", "OSM"] },
  bnDrainageStructures: { theme: "水資源", group: "排水", zh: "排水結構", alt: "Drainage Structures", icon: Droplets, topics: ["汶萊", "涵洞", "排水口", "跌水"] },
  bnHydro: { theme: "水資源", group: "河川", zh: "水體與河流", alt: "Water Bodies & Streams", icon: Droplet, topics: ["汶萊", "水體", "河川", "溪流"] },
  bnSewerFacilities: { theme: "水資源", group: "污水", zh: "污水設施", alt: "Sewer Facilities", icon: Pipette, topics: ["汶萊", "污水", "下水道"] },
  bnWaterReservoirs: { theme: "水資源", group: "供水", zh: "儲水設施", alt: "Water Reservoirs", icon: Container, topics: ["汶萊", "儲水", "供水", "水務"] },
};

const BN_DATA_MANIFEST_ENTRIES = Object.fromEntries(BN_DATA_SPECS.map((spec) => {
  const m = BN_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "BN", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/bn/build_waves.py；mukim 歸屬以測量局行政邊界面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（汶萊規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `汶萊${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<BnDataKey, LayerManifestEntry>;


export const BN_PACK_MANIFEST = {
  // 🇲🇹 汶萊 Malta（2026-12-18 第 0–10 波；全部由 BN_DATA_MANIFEST_ENTRIES 派生）
  ...BN_DATA_MANIFEST_ENTRIES,
  ...seaGridManifest(BN_DATA_MANIFEST_ENTRIES, BN_GRID_SPECS),
  ...seaRasterManifest<BnRasterKey>("BN", "汶萊", BN_RASTER_SPECS),
  // <codemod:append BN_PACK_MANIFEST>
} satisfies Record<BnLayerKey, LayerManifestEntry>;
