// 澳門國家包：manifest.ts。**全部站主限定**（topics 含 OWNER_ONLY）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MoDataKey, MoLayerKey, MoRasterKey } from "./keys";
import { MO_RASTER_SPECS } from "./moRaster";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { MO_DATA_SPECS, moAsset } from "./moDataLayers";
import { Map, Building2, MapPin, Mountain, Users, CircleDollarSign, Waypoints, TrainFront, Plane, SquareParking, CarTaxiFront, Route, Footprints, Factory, Zap, Fuel, Layers, LandPlot, Shovel, Warehouse, Mail, Toilet, Banknote, Droplets, Waves, CloudRainWind, Tent, TriangleAlert, Activity, Construction, Shield, FlameKindling, Scale, ShieldCheck, Hospital, HeartHandshake, Baby, HandHeart, School, Home, Store, Thermometer, Volume2, Recycle, Trash2, Leaf, Bird, Trees, Sprout, Shrub, Dumbbell, TreeDeciduous, Bike, Umbrella, Library, Landmark, Castle, Cross, Utensils, ShoppingBag, Signpost, Dices, Church, type LucideIcon } from "lucide-react";

const MO_OWNER_NOTE = "站主限定私人資料：不進 public/ 與公開 CDN，經同源 owner-data Range API（coral-private sidecar 驗站主 JWT）";
const moSource = (files: readonly string[], note: string): LayerManifestEntry["source"] => ({
  kind: "custom",
  note: `${note}；owner-only same-origin Range API /api/private-research/owner-data/${files.map(moAsset).join("、")}（coral-private sidecar 驗站主 JWT）`,
  staticAssets: files.map((f) => `PRIVATE_OWNER_ONLY: ${f}`),
});

/** 向量層：規格在 moDataLayers.ts，本表只放側欄分類、名稱、關鍵字與一句說明。 */
const MO_DATA_ENTRY_META: Record<MoDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; desc: string }> = {
  moAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "堂區界與路氹填海區", alt: "Parishes & Cotai Area", icon: Map, topics: ["澳門", "堂區", "行政區", "邊界", "OWNER_ONLY"], desc: "澳門 7 堂區界線，另列路氹填海區" },
  moBuildings: { theme: "底圖", group: "建物", zh: "建物輪廓", alt: "Buildings", icon: Building2, topics: ["澳門", "建物", "房屋", "都市紋理", "OWNER_ONLY"], desc: "澳門官方建物面 10,969 棟" },
  moGazetteer: { theme: "底圖", group: "地名", zh: "街道與地名", alt: "Streets & Place Names", icon: MapPin, topics: ["澳門", "街道", "地名", "葡文", "OWNER_ONLY"], desc: "澳門街道名（官方）與地名（OSM 補缺）" },
  moPopulation: { theme: "人口社經", group: "人口分布", zh: "人口（2021 普查）", alt: "Population (2021 Census)", icon: Users, topics: ["澳門", "人口", "普查", "堂區", "街區", "OWNER_ONLY"], desc: "澳門 2021 普查的堂區與街區人口（由街區欄位推定）" },
  moParishExpense: { theme: "人口社經", group: "社經指標", zh: "堂區住戶開支", alt: "Parish Household Expenditure", icon: CircleDollarSign, topics: ["澳門", "住戶開支", "所得", "堂區", "OWNER_ONLY"], desc: "澳門 7 堂區每月住戶開支，統計期未載" },
  moRoads: { theme: "交通", group: "公路", zh: "道路網", alt: "Roads", icon: Waypoints, topics: ["澳門", "道路", "行人路", "單車", "OWNER_ONLY"], desc: "澳門道路網：OpenStreetMap 分級道路與官方中心線" },
  moLrt: { theme: "交通", group: "捷運", zh: "輕軌路線與車站", alt: "Light Rapid Transit", icon: TrainFront, topics: ["澳門", "輕軌", "車站", "捷運", "OWNER_ONLY"], desc: "澳門輕軌路線與 15 個車站" },
  moTransportHubs: { theme: "交通", group: "樞紐節點", zh: "口岸、碼頭與機場", alt: "Border Posts, Piers & Airport", icon: Plane, topics: ["澳門", "口岸", "碼頭", "機場", "直升機場", "OWNER_ONLY"], desc: "澳門 11 處陸路口岸、客運碼頭、機場與直升機場" },
  moCarparks: { theme: "交通", group: "停車", zh: "停車場", alt: "Car Parks", icon: SquareParking, topics: ["澳門", "停車場", "停車", "OWNER_ONLY"], desc: "澳門公共停車場 96 處" },
  moTaxiStands: { theme: "交通", group: "計程車", zh: "的士站（計程車招呼站）", alt: "Taxi Stands", icon: CarTaxiFront, topics: ["澳門", "的士", "計程車", "招呼站", "OWNER_ONLY"], desc: "澳門的士站與上落客區" },
  moVehicleOverpass: { theme: "交通", group: "橋梁與隧道", zh: "行車天橋", alt: "Vehicle Flyovers", icon: Route, topics: ["澳門", "天橋", "高架", "橋梁", "OWNER_ONLY"], desc: "澳門行車天橋與跨線結構" },
  moPedestrianOverpass: { theme: "交通", group: "道路設施", zh: "行人天橋與地下升降機", alt: "Footbridges & Lifts", icon: Footprints, topics: ["澳門", "行人天橋", "升降機", "步行", "OWNER_ONLY"], desc: "澳門行人天橋、通道與地下升降機" },
  moPowerPlants: { theme: "能源", group: "電廠", zh: "發電廠（位置未核對）", alt: "Power Plants (unverified)", icon: Factory, topics: ["澳門", "電廠", "發電", "OWNER_ONLY"], desc: "澳門 3 座發電廠，全球資料庫舊版，位置未核對" },
  moSubstations: { theme: "能源", group: "電網", zh: "變電站（OSM 補缺）", alt: "Substations (OSM)", icon: Zap, topics: ["澳門", "變電站", "電網", "OWNER_ONLY"], desc: "OSM 補缺・僅變電站" },
  moFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["澳門", "加油站", "油品", "OWNER_ONLY"], desc: "澳門加油站 22 處" },
  moLandUse: { theme: "土地利用", group: "分區", zh: "城市規劃用途", alt: "Planned Land Use", icon: Layers, topics: ["澳門", "土地利用", "分區", "城市規劃", "OWNER_ONLY"], desc: "澳門總體規劃與東區-2 詳細規劃的用途分區" },
  moPlanningConditions: { theme: "土地利用", group: "分區", zh: "規劃條件圖地塊", alt: "Planning Condition Parcels", icon: LandPlot, topics: ["澳門", "規劃條件圖", "地塊", "OWNER_ONLY"], desc: "澳門已有規劃條件圖的地塊範圍" },
  moReclamation: { theme: "土地利用", group: "土地使用", zh: "填海與歷年陸地範圍", alt: "Reclamation by Year", icon: Shovel, topics: ["澳門", "填海", "海岸線", "歷史", "OWNER_ONLY"], desc: "澳門 1912–2023 各年份陸地範圍與新城填海區" },
  moIndustrial: { theme: "基礎建設", group: "工業", zh: "工業用地", alt: "Industrial Land", icon: Warehouse, topics: ["澳門", "工業", "工廠", "OWNER_ONLY"], desc: "澳門規劃工業區與 OSM 現況工業用地" },
  moPostalServices: { theme: "基礎建設", group: "郵政與便民", zh: "郵政與便民據點", alt: "Post & Services", icon: Mail, topics: ["澳門", "郵政局", "郵筒", "便利店", "OWNER_ONLY"], desc: "澳門郵政局、郵筒、便利店與政府服務中心" },
  moToilets: { theme: "基礎建設", group: "公共設施", zh: "公廁", alt: "Public Toilets", icon: Toilet, topics: ["澳門", "公廁", "廁所", "OWNER_ONLY"], desc: "澳門公廁 193 處" },
  moFinance: { theme: "基礎建設", group: "金融據點", zh: "銀行與找換店", alt: "Banks & Money Changers", icon: Banknote, topics: ["澳門", "銀行", "找換店", "換匯", "OWNER_ONLY"], desc: "澳門銀行分行與找換店" },
  moWaterSewage: { theme: "水資源", group: "水利設施", zh: "污水處理與水質監測", alt: "Sewage & Water Quality", icon: Droplets, topics: ["澳門", "污水", "水質", "OWNER_ONLY"], desc: "澳門污水處理廠與水質監測站" },
  moWaterLevelStations: { theme: "水資源", group: "水文測站", zh: "水位與水質監測站", alt: "Water Level Stations", icon: Waves, topics: ["澳門", "水位站", "監測", "OWNER_ONLY"], desc: "澳門水位站與水質監測站位置" },
  moStormSurgeZones: { theme: "災害", group: "淹水", zh: "風暴潮警告分區", alt: "Storm Surge Warning Zones", icon: CloudRainWind, topics: ["澳門", "風暴潮", "警告", "颱風", "OWNER_ONLY"], desc: "澳門風暴潮警告分區，不是淹水範圍" },
  moShelters: { theme: "災害", group: "避難", zh: "避險中心", alt: "Emergency Shelters", icon: Tent, topics: ["澳門", "避險中心", "避難", "OWNER_ONLY"], desc: "澳門 17 處避險中心" },
  moSlopes: { theme: "災害", group: "坡地災害", zh: "斜坡", alt: "Slopes", icon: TriangleAlert, topics: ["澳門", "斜坡", "山泥傾瀉", "崩塌", "OWNER_ONLY"], desc: "澳門列管斜坡與風險等級" },
  moEarthquakes: { theme: "災害", group: "地震", zh: "鄰近地震", alt: "Nearby Earthquakes", icon: Activity, topics: ["澳門", "地震", "OWNER_ONLY"], desc: "澳門周邊 150 公里內地震紀錄，震央都在境外" },
  moFloodWorks: { theme: "災害", group: "水利設施", zh: "防災減災工程", alt: "Flood-mitigation Works", icon: Construction, topics: ["澳門", "防洪", "水浸", "工程", "OWNER_ONLY"], desc: "澳門防災減災工程項目的位置" },
  moPolice: { theme: "執法治安", group: "警政", zh: "警務及保安部隊", alt: "Police & Security Forces", icon: Shield, topics: ["澳門", "警察", "治安", "OWNER_ONLY"], desc: "澳門保安部隊與警務單位" },
  moFireStations: { theme: "執法治安", group: "消防", zh: "消防局", alt: "Fire Stations", icon: FlameKindling, topics: ["澳門", "消防", "OWNER_ONLY"], desc: "澳門消防局及行動站" },
  moJustice: { theme: "執法治安", group: "司法", zh: "司法機關", alt: "Justice Institutions", icon: Scale, topics: ["澳門", "法院", "檢察院", "司法", "OWNER_ONLY"], desc: "澳門司法機關據點" },
  moCustomsImmigration: { theme: "執法治安", group: "廉政移民海巡", zh: "海關、出入境與廉署", alt: "Customs, Immigration & CCAC", icon: ShieldCheck, topics: ["澳門", "海關", "出入境", "廉政公署", "OWNER_ONLY"], desc: "澳門海關、出入境及廉政公署據點" },
  moHealth: { theme: "醫療", group: "醫療院所", zh: "醫院、衛生中心與藥房", alt: "Hospitals, Clinics & Pharmacies", icon: Hospital, topics: ["澳門", "醫院", "衛生中心", "藥房", "診所", "OWNER_ONLY"], desc: "澳門 1,033 處醫療院所與中西藥房" },
  moElderlyServices: { theme: "社福長照", group: "長者照護", zh: "長者服務設施", alt: "Elderly Services", icon: HeartHandshake, topics: ["澳門", "長者", "安老", "長照", "OWNER_ONLY"], desc: "澳門長者服務設施 70 處" },
  moChildcare: { theme: "社福長照", group: "托育", zh: "托兒所", alt: "Nurseries", icon: Baby, topics: ["澳門", "托兒所", "托育", "OWNER_ONLY"], desc: "澳門托兒所 52 處" },
  moSocialServices: { theme: "社福長照", group: "社會服務", zh: "社會服務設施", alt: "Social Services", icon: HandHeart, topics: ["澳門", "社會服務", "康復", "青年", "社區", "OWNER_ONLY"], desc: "澳門社會服務與青年設施" },
  moSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["澳門", "學校", "大學", "OWNER_ONLY"], desc: "澳門中小幼、特教學校與高等院校" },
  moPublicHousing: { theme: "人口社經", group: "住宅", zh: "公共房屋", alt: "Public Housing", icon: Home, topics: ["澳門", "社會房屋", "經濟房屋", "公屋", "OWNER_ONLY"], desc: "澳門社會房屋與經濟房屋" },
  moMarkets: { theme: "基礎建設", group: "市場與設施", zh: "街市", alt: "Municipal Markets", icon: Store, topics: ["澳門", "街市", "市場", "傳統市場", "OWNER_ONLY"], desc: "澳門市政街市 8 處" },
  moWeatherStations: { theme: "環境氣候", group: "氣象", zh: "氣象站", alt: "Weather Stations", icon: Thermometer, topics: ["澳門", "氣象站", "OWNER_ONLY"], desc: "澳門氣象站位置" },
  moNoiseStations: { theme: "環境氣候", group: "監測站", zh: "噪音監測站", alt: "Noise Monitoring Stations", icon: Volume2, topics: ["澳門", "噪音", "監測", "OWNER_ONLY"], desc: "澳門噪音監測站位置" },
  moRecycling: { theme: "環境氣候", group: "回收與廢棄物", zh: "回收點與垃圾房", alt: "Recycling Points & Refuse Rooms", icon: Recycle, topics: ["澳門", "回收", "垃圾房", "OWNER_ONLY"], desc: "澳門資源回收點與垃圾房" },
  moWasteFacilities: { theme: "環境氣候", group: "處理設施", zh: "焚化及廢物處理", alt: "Waste Treatment Facilities", icon: Trash2, topics: ["澳門", "焚化", "廢物", "OWNER_ONLY"], desc: "澳門焚化及廢物處理設施" },
  moEcoHotels: { theme: "觀光", group: "住宿", zh: "環保酒店（非商業使用）", alt: "Green Hotel Awards", icon: Leaf, topics: ["澳門", "環保酒店", "環保飯店", "OWNER_ONLY"], desc: "澳門環保酒店得獎名單，僅限非商業使用" },
  moSpeciesGrid: { theme: "自然保育", group: "物種", zh: "物種紀錄格", alt: "Species Records Grid", icon: Bird, topics: ["澳門", "物種", "生物多樣性", "GBIF", "OWNER_ONLY"], desc: "澳門生物觀測紀錄格網" },
  moTreeCover: { theme: "自然保育", group: "植被", zh: "樹木覆蓋（衛星分類）", alt: "Tree Cover (satellite)", icon: Trees, topics: ["澳門", "樹木", "植被", "森林", "OWNER_ONLY"], desc: "澳門樹木覆蓋，ESA WorldCover 2021" },
  moWetlands: { theme: "自然保育", group: "濕地", zh: "草本濕地（衛星分類）", alt: "Herbaceous Wetlands (satellite)", icon: Sprout, topics: ["澳門", "濕地", "OWNER_ONLY"], desc: "澳門草本濕地，ESA WorldCover 2021" },
  moSoil: { theme: "農業", group: "土壤", zh: "表土酸鹼值（模型值）", alt: "Topsoil pH (modelled)", icon: Shrub, topics: ["澳門", "土壤", "pH", "OWNER_ONLY"], desc: "澳門表土酸鹼值與有機碳，SoilGrids 模型值" },
  moSports: { theme: "運動休閒", group: "運動場館", zh: "體育設施與游泳池", alt: "Sports Facilities & Pools", icon: Dumbbell, topics: ["澳門", "體育", "游泳池", "運動", "OWNER_ONLY"], desc: "澳門體育設施與游泳池" },
  moParks: { theme: "運動休閒", group: "公園", zh: "公園與花園", alt: "Parks & Gardens", icon: TreeDeciduous, topics: ["澳門", "公園", "花園", "OWNER_ONLY"], desc: "澳門公園與花園 110 處" },
  moTrails: { theme: "運動休閒", group: "步道", zh: "步行徑與單車徑", alt: "Trails & Walking Routes", icon: Bike, topics: ["澳門", "步行徑", "單車徑", "漫步路線", "OWNER_ONLY"], desc: "澳門步行徑、單車徑與街道漫步路線" },
  moTrailPavilions: { theme: "運動休閒", group: "步道", zh: "步行徑涼亭與設施點", alt: "Trail Rest Points", icon: Umbrella, topics: ["澳門", "步行徑", "涼亭", "OWNER_ONLY"], desc: "澳門步行徑沿線設施點" },
  moCultureFacilities: { theme: "文化", group: "文化場館", zh: "博物館、圖書館與展演", alt: "Museums, Libraries & Venues", icon: Library, topics: ["澳門", "博物館", "圖書館", "展覽", "文創", "OWNER_ONLY"], desc: "澳門博物館、圖書館、展演場地與文創空間" },
  moHeritage: { theme: "文化", group: "文化資產", zh: "文化財產與保護範圍", alt: "Heritage & Protection Areas", icon: Landmark, topics: ["澳門", "文物", "古蹟", "世界遺產", "緩衝區", "OWNER_ONLY"], desc: "澳門被評定不動產與保護範圍" },
  moWorldHeritage: { theme: "文化", group: "古蹟與紀念地", zh: "世界遺產歷史城區", alt: "World Heritage Sites", icon: Castle, topics: ["澳門", "世界遺產", "歷史城區", "OWNER_ONLY"], desc: "澳門歷史城區世界遺產點位" },
  moCemeteries: { theme: "基礎建設", group: "墓區", zh: "墳場與墓地", alt: "Cemeteries", icon: Cross, topics: ["澳門", "墳場", "墓地", "OWNER_ONLY"], desc: "澳門市政墳場與墓地範圍" },
  moStayEat: { theme: "觀光", group: "住・食", zh: "酒店與餐飲", alt: "Hotels & Restaurants", icon: Utensils, topics: ["澳門", "酒店", "飯店", "餐廳", "住宿", "OWNER_ONLY"], desc: "澳門酒店、經濟型住宿與餐飲" },
  moShops: { theme: "觀光", group: "玩・體驗", zh: "特色小店與文創", alt: "Distinctive & Creative Shops", icon: ShoppingBag, topics: ["澳門", "特色小店", "老店", "文創", "OWNER_ONLY"], desc: "澳門特色小店與文創據點" },
  moWalkingTour: { theme: "觀光", group: "玩・人文", zh: "步行旅遊路線", alt: "Walking Tour Routes", icon: Signpost, topics: ["澳門", "步行旅遊", "路線", "景點", "OWNER_ONLY"], desc: "澳門 8 條步行旅遊路線與沿線景點" },
  moCasinos: { theme: "觀光", group: "玩・體驗", zh: "娛樂場（賭場）", alt: "Casinos", icon: Dices, topics: ["澳門", "娛樂場", "賭場", "博彩", "OWNER_ONLY"], desc: "澳門娛樂場 23 處" },
  moReligion: { theme: "宗教", group: "宗教場所", zh: "廟宇與教堂", alt: "Temples & Churches", icon: Church, topics: ["澳門", "廟宇", "教堂", "宗教", "OWNER_ONLY"], desc: "澳門廟宇與教堂" },
};

const MO_DATA_MANIFEST_ENTRIES = Object.fromEntries(MO_DATA_SPECS.map((spec) => {
  const m = MO_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = [
    ...(spec.key === "moReclamation" ? ["select"] : []),
    "multiSelect", "slider", ...(hasPoint ? ["slider"] : []),
  ] as ("select" | "multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "MO", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/mo；堂區以行政區面空間判定`, note: `${lic}；${MO_OWNER_NOTE}` },
    dataClass: "D",
    source: moSource([spec.file], `usePhDataLayer（澳門規格）；source-layer=${layers}`),
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc,
    topics: m.topics,
  }];
})) as Record<MoDataKey, LayerManifestEntry>;

/** raster 1 層：PNG PMTiles，無 feature 屬性與 popup。 */
const MO_RASTER_META: Record<MoRasterKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; datasets: string[]; topics: string[]; description: string; processing: string; note: string }> = {
  moTerrain: { theme: "底圖", group: "地形", zh: "地形（標高與陰影）", alt: "Terrain", icon: Mountain, datasets: ["mo_terrain_relief", "mo_terrain_hillshade"], topics: ["澳門", "地形", "標高", "Copernicus DEM", "OWNER_ONLY"],
    description: "澳門色別標高疊山體陰影（Copernicus DEM，約 30 m）", processing: "Copernicus DEM GLO-30 → color-relief／hillshade → 陸地面裁切 → PNG raster PMTiles；analytics pipelines/base_map/mo/terrain", note: "Copernicus DEM（免費開放，要署名）；沒有 feature 屬性與 popup" },
};

const MO_RASTER_MANIFEST_ENTRIES = Object.fromEntries(MO_RASTER_SPECS.map((spec) => {
  const m = MO_RASTER_META[spec.key];
  return [spec.key, {
    key: spec.key,
    country: "MO", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.steps[2]!.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: m.datasets.map((datasetId) => ({ datasetId, confidence: "HIGH" as const })), processing: m.processing, note: `${m.note}；${MO_OWNER_NOTE}` },
    dataClass: "D",
    source: moSource(spec.tiles.map((t) => t.file), `raster PMTiles，minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`),
    legend: spec.key,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<MoRasterKey, LayerManifestEntry>;

export const MO_PACK_MANIFEST = {
  // 🇲🇴 澳門 Macau（站主限定）
  ...MO_DATA_MANIFEST_ENTRIES,
  ...MO_RASTER_MANIFEST_ENTRIES,
  // <codemod:append MO_PACK_MANIFEST>
} satisfies Record<MoLayerKey, LayerManifestEntry>;
