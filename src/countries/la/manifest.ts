// 寮國國家包：manifest.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LaDataKey, LaLayerKey, LaRasterKey } from "./keys";
import { LA_RASTER_SPECS } from "./laRaster";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { LA_DATA_SPECS } from "./laDataLayers";
import { Activity, Bird, Building2, CircleDollarSign, Church, Droplets, Factory, Footprints, Fuel, Home, Hospital, Landmark, Layers, Library, Mail, Map, MapPin, Mountain, PawPrint, Percent, Pickaxe, Plane, Route, School, Shield, Store, Thermometer, TrainFront, Trees, Users, Utensils, Waves, Waypoints, Wind, Zap, Cable, Syringe, Languages, type LucideIcon } from "lucide-react";

/** 寮國第 0–7 波向量層：規格在 laDataLayers.ts，本表只放側欄分類、名稱、關鍵字與一句說明。 */
const LA_DATA_ENTRY_META: Record<LaDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; desc: string }> = {
  laAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界（省、郡）", alt: "Administrative Boundaries", icon: Map, topics: ["寮國", "行政區", "邊界", "省", "郡"], desc: "寮國 18 省、148 郡（2019 版）的行政界線" },
  laVillages: { theme: "底圖", group: "地名", zh: "村落位置", alt: "Villages", icon: MapPin, topics: ["寮國", "村落", "村名", "地名"], desc: "寮國 8,464 個村的中心點與村名，授權未明示" },
  laBuildings: { theme: "人口社經", group: "建物", zh: "建物（六角格與輪廓）", alt: "Buildings", icon: Building2, topics: ["寮國", "建物", "房屋", "都市紋理"], desc: "寮國建物分布，拉遠看格內棟數，放大看輪廓" },
  laPopulation: { theme: "人口社經", group: "人口分布", zh: "郡人口密度（2024 推估）", alt: "District Population Density (2024)", icon: Users, topics: ["寮國", "人口", "人口密度", "郡"], desc: "寮國 148 郡人口密度與年齡結構，2024 年推估值" },
  laVillageCensus: { theme: "人口社經", group: "人口分布", zh: "村普查（2015）", alt: "Village Census 2015", icon: Home, topics: ["寮國", "普查", "人口", "用電", "識字", "飲水"], desc: "寮國 2015 年村級普查：人口、用電、識字、飲水，授權未明示" },
  laEthnicGreg: { theme: "人口社經", group: "族群", zh: "族群分布（1960 年代來源）", alt: "Ethnic Groups (GREG)", icon: Users, topics: ["寮國", "族群", "民族", "GREG"], desc: "寮國族群概略分布，依 1960 年代民族地圖集" },
  laEthnolinguistic: { theme: "人口社經", group: "族群", zh: "族語群居住區（四類）", alt: "Ethnolinguistic Areas", icon: Languages, topics: ["寮國", "族群", "語族", "村落"], desc: "寮國四語族的村級居住區（2005 年普查基礎），原樣呈現" },
  laPoverty: { theme: "人口社經", group: "貧窮", zh: "郡貧窮指標（2015）", alt: "District Poverty 2015", icon: Percent, topics: ["寮國", "貧窮", "用電", "飲水", "郡"], desc: "寮國 148 郡貧窮率與生活設施普及率，2015 年值" },
  laAirports: { theme: "交通", group: "機場", zh: "機場與起降場", alt: "Airports", icon: Plane, topics: ["寮國", "機場", "航空"], desc: "寮國機場、跑道與熱氣球起降場" },
  laRoads: { theme: "交通", group: "公路", zh: "道路網", alt: "Roads", icon: Waypoints, topics: ["寮國", "道路", "公路", "高速公路"], desc: "寮國各級道路，越放大越細" },
  laStations: { theme: "交通", group: "鐵路", zh: "車站、客運站與渡輪碼頭", alt: "Stations & Ferry Terminals", icon: TrainFront, topics: ["寮國", "車站", "公車", "渡輪", "碼頭"], desc: "寮國鐵路車站、客運總站、公車站牌與渡輪碼頭" },
  laRailways: { theme: "交通", group: "鐵路", zh: "鐵路路線", alt: "Railways", icon: Route, topics: ["寮國", "鐵路", "寮中鐵路"], desc: "寮國鐵路路線，含寮中鐵路" },
  laBridgesTunnels: { theme: "交通", group: "橋梁與隧道", zh: "橋梁與隧道", alt: "Bridges & Tunnels", icon: Waves, topics: ["寮國", "橋梁", "隧道"], desc: "寮國道路與鐵路的橋梁、隧道路段" },
  laFuel: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["寮國", "加油站", "油品"], desc: "寮國加油站位置" },
  laPowerOsm: { theme: "能源", group: "電網", zh: "電力設施（線路、變電所、電廠）", alt: "Power Facilities", icon: Zap, topics: ["寮國", "電力", "輸電線", "變電所", "電廠", "充電站"], desc: "寮國輸電線、變電所、電廠、風機與充電站（OpenStreetMap）" },
  laPowerPlants: { theme: "能源", group: "電廠", zh: "電廠（2021 舊版）", alt: "Power Plants (2021)", icon: Factory, topics: ["寮國", "電廠", "水力", "燃煤"], desc: "寮國 20 座電廠的裝置容量與燃料，2021 年停更" },
  laTransmission: { theme: "能源", group: "電網", zh: "輸電網（2005）", alt: "Transmission Network (2005)", icon: Cable, topics: ["寮國", "電網", "輸電線", "世界銀行"], desc: "寮國 2005 年輸電網示意圖，含當時的規劃線" },
  laProtectedAreas: { theme: "自然保育", group: "保護區", zh: "保護區（非商用）", alt: "Protected Areas", icon: Shield, topics: ["寮國", "保護區", "國家公園", "保育"], desc: "寮國國家保護區、保安林與生產林範圍，不可商用" },
  laSpeciesGrid: { theme: "自然保育", group: "物種", zh: "物種紀錄格", alt: "Species Records Grid", icon: Bird, topics: ["寮國", "物種", "生物多樣性", "GBIF"], desc: "寮國生物觀測紀錄筆數格網，反映調查熱度" },
  laForest: { theme: "自然保育", group: "林地", zh: "森林分區（2016）", alt: "Forest Categories 2016", icon: Trees, topics: ["寮國", "森林", "保育林", "保安林", "生產林"], desc: "寮國三類森林分區，2016 年版，授權未明示" },
  laTracks: { theme: "農業", group: "農地與農路", zh: "農路與步道（放大顯示）", alt: "Tracks & Paths", icon: Footprints, topics: ["寮國", "農路", "步道", "林道"], desc: "寮國農路、林道與步道" },
  laSoil: { theme: "農業", group: "土壤", zh: "表土酸鹼值（模型推估）", alt: "Topsoil pH", icon: Layers, topics: ["寮國", "土壤", "pH", "酸鹼值"], desc: "寮國表土酸鹼值分級，SoilGrids 模型推估" },
  laLivestock: { theme: "農業", group: "養殖", zh: "村牲畜頭數（2011）", alt: "Village Livestock 2011", icon: PawPrint, topics: ["寮國", "牲畜", "牛", "水牛", "豬", "山羊"], desc: "寮國 2011 年村級牛、水牛、豬、山羊頭數，授權未明示" },
  laDams: { theme: "水資源", group: "水壩與水庫", zh: "水壩與水庫", alt: "Dams & Reservoirs", icon: Droplets, topics: ["寮國", "水壩", "水庫", "水力"], desc: "寮國水壩位置與水庫水面" },
  laWaterways: { theme: "水資源", group: "河川", zh: "河川、渠道與水面", alt: "Rivers & Water Bodies", icon: Waves, topics: ["寮國", "河川", "湄公河", "湖泊", "渠道"], desc: "寮國河流、渠道、溪流與湖泊水面" },
  laEarthquakes: { theme: "災害", group: "地震", zh: "地震（2000 年起）", alt: "Earthquakes since 2000", icon: Activity, topics: ["寮國", "地震", "災害"], desc: "寮國境內規模 4 以上地震紀錄" },
  laFlood: { theme: "災害", group: "淹水", zh: "郡淹水暴露（代理指標）", alt: "District Flood Exposure", icon: Waves, topics: ["寮國", "淹水", "洪水", "暴露", "郡"], desc: "寮國各郡洪水暴露人口與設施的模型推估，不是淹水範圍" },
  laHealth: { theme: "醫療", group: "醫療院所", zh: "醫療院所與藥局", alt: "Health Facilities", icon: Hospital, topics: ["寮國", "醫院", "診所", "藥局", "牙醫"], desc: "寮國醫院、診所、藥局與牙醫" },
  laCovid: { theme: "醫療", group: "疫情", zh: "COVID-19 病例（2021-06）", alt: "COVID-19 Cases (June 2021)", icon: Syringe, topics: ["寮國", "COVID", "疫情"], desc: "寮國 2021-06-25 各省累計病例的歷史快照" },
  laCulture: { theme: "文化", group: "文化場館", zh: "文化場館", alt: "Cultural Venues", icon: Library, topics: ["寮國", "博物館", "圖書館", "劇院", "社區中心"], desc: "寮國博物館、圖書館、社區中心與劇院" },
  laSchools: { theme: "教育", group: "學校", zh: "學校（2014）", alt: "Schools 2014", icon: School, topics: ["寮國", "學校", "小學", "中學", "幼兒園"], desc: "寮國 2014 年學校位置與師生人數，授權未明示" },
  laFinance: { theme: "基礎建設", group: "金融據點", zh: "銀行、ATM 與換匯", alt: "Banks, ATMs & Exchange", icon: CircleDollarSign, topics: ["寮國", "銀行", "ATM", "換匯"], desc: "寮國銀行、ATM 與換匯匯款據點" },
  laReligion: { theme: "宗教", group: "宗教場所", zh: "寺院與宗教場所", alt: "Places of Worship", icon: Church, topics: ["寮國", "寺院", "佛寺", "教堂", "宗教"], desc: "寮國佛寺、教堂等宗教場所" },
  laPostTelecom: { theme: "基礎建設", group: "郵政與便民", zh: "有郵電所的村", alt: "Villages with Post or Telecom", icon: Mail, topics: ["寮國", "郵局", "電信", "村落"], desc: "寮國普查登記有郵局或電信所的村，授權未明示" },
  laNatureSpots: { theme: "觀光", group: "自然景點", zh: "瀑布、洞穴與觀景點", alt: "Waterfalls, Caves & Viewpoints", icon: Mountain, topics: ["寮國", "瀑布", "洞穴", "觀景點", "景點"], desc: "寮國瀑布、洞穴、觀景點與景點" },
  laStayEat: { theme: "觀光", group: "住宿", zh: "住宿與餐飲", alt: "Places to Stay & Eat", icon: Utensils, topics: ["寮國", "旅館", "民宿", "餐廳", "咖啡店"], desc: "寮國旅館、民宿、餐廳與咖啡店" },
  laMining: { theme: "基礎建設", group: "礦業", zh: "礦場地表範圍", alt: "Mining Areas", icon: Pickaxe, topics: ["寮國", "礦場", "採礦"], desc: "寮國衛星影像判讀的礦場地表範圍" },
  laSez: { theme: "基礎建設", group: "工業", zh: "經濟特區", alt: "Special Economic Zones", icon: Landmark, topics: ["寮國", "經濟特區", "工業區", "投資"], desc: "寮國 12 個經濟特區的位置與特許年限" },
  laMarkets: { theme: "農業", group: "市場與設施", zh: "糧價監測市場", alt: "Price Monitoring Markets", icon: Store, topics: ["寮國", "市場", "糧價", "WFP"], desc: "寮國 WFP 糧價監測的 78 個市場" },
  laEmissions: { theme: "環境氣候", group: "排放", zh: "PM2.5 排放源（推估）", alt: "PM2.5 Emission Sources", icon: Wind, topics: ["寮國", "空污", "PM2.5", "排放", "水泥"], desc: "寮國主要 PM2.5 排放源的推估排放量" },
  laWeather: { theme: "環境氣候", group: "氣象", zh: "氣象站位置", alt: "Weather Stations", icon: Thermometer, topics: ["寮國", "氣象站", "天氣"], desc: "寮國氣象站位置表，含已停用站" },
};

const LA_DATA_MANIFEST_ENTRIES = Object.fromEntries(LA_DATA_SPECS.map((spec) => {
  const m = LA_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "LA", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/la；行政歸屬以行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（寮國規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc,
    topics: m.topics,
  }];
})) as Record<LaDataKey, LayerManifestEntry>;

/** 寮國 raster 1 層：PNG PMTiles，無 feature 屬性與 popup。 */
const LA_RASTER_META: Record<LaRasterKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; datasets: string[]; topics: string[]; description: string; processing: string; note: string }> = {
  laTerrain: { theme: "底圖", group: "地形", zh: "地形（標高與陰影）", alt: "Terrain", icon: Mountain, datasets: ["la_terrain_relief", "la_terrain_hillshade"], topics: ["寮國", "底圖", "地形", "標高", "Copernicus DEM"],
    description: "寮國色別標高疊山體陰影（Copernicus DEM，約 90 m）", processing: "Copernicus DEM GLO-90 → color-relief／hillshade → 國界面裁切 → PNG raster PMTiles；analytics pipelines/base_map/la", note: "Copernicus DEM（免費開放，要署名）；沒有 feature 屬性與 popup" },
};

const LA_RASTER_MANIFEST_ENTRIES = Object.fromEntries(LA_RASTER_SPECS.map((spec) => {
  const m = LA_RASTER_META[spec.key];
  return [spec.key, {
    key: spec.key,
    country: "LA", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.steps[spec.steps.length - 2]!.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: m.datasets.map((datasetId) => ({ datasetId, confidence: "HIGH" as const })), processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `useLaRasterTile 自建 mapbox-pmtiles raster source；minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`, staticAssets: spec.tiles.map((t) => `./world/${t.file}`) },
    legend: spec.key,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<LaRasterKey, LayerManifestEntry>;

export const LA_PACK_MANIFEST = {
  // 🇱🇦 寮國 Laos（第 0–7 波）
  ...LA_DATA_MANIFEST_ENTRIES,
  ...LA_RASTER_MANIFEST_ENTRIES,
  // <codemod:append LA_PACK_MANIFEST>
} satisfies Record<LaLayerKey, LayerManifestEntry>;
