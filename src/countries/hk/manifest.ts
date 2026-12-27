// 香港國家包：manifest.ts。**全部站主限定**（topics 含 OWNER_ONLY）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { HkDataKey, HkLayerKey, HkRasterKey } from "./keys";
import { HK_RASTER_SPECS } from "./hkRaster";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { HK_DATA_SPECS, hkAsset } from "./hkDataLayers";
import { Activity, Anchor, Baby, Banknote, BedDouble, Binoculars, Bird, Blocks, BrickWall, Briefcase, Building2, BusFront, Cable, CalendarDays, Camera, Church, CircleDollarSign, CloudRainWind, Construction, Container, Cross, Cylinder, DoorOpen, Droplet, Droplets, Dumbbell, Factory, Fence, FileCheck, Fish, FishSymbol, Flame, Flower, Flower2, Footprints, Fuel, Gauge, Gavel, GraduationCap, Grid3x3, HandHeart, HeartPulse, Home, Hospital, Hotel, LandPlot, Landmark, Layers, Leaf, Library, Lock, Mail, Map, MapPin, MapPinned, Mountain, MountainSnow, PawPrint, PiggyBank, Pill, Plane, Receipt, Recycle, Route, School, Shield, Ship, Shovel, Shrub, Siren, Sparkles, Spline, Sprout, SquareParking, Store, Tent, TentTree, Thermometer, Toilet, TrafficCone, TramFront, Trash2, TreeDeciduous, TreePine, Trees, TriangleAlert, Tv, Users, UtilityPole, Volume2, Vote, Waves, Waypoints, Wheat, Wind, Zap, type LucideIcon } from "lucide-react";

const HK_OWNER_NOTE = "站主限定私人資料：不進 public/ 與公開 CDN，經同源 owner-data Range API（coral-private sidecar 驗站主 JWT）";
const hkSource = (files: readonly string[], note: string): LayerManifestEntry["source"] => ({
  kind: "custom",
  note: `${note}；owner-only same-origin Range API /api/private-research/owner-data/${files.map(hkAsset).join("、")}（coral-private sidecar 驗站主 JWT）`,
  staticAssets: files.map((f) => `PRIVATE_OWNER_ONLY: ${f}`),
});

/** 向量層：規格在 hkDataLayers.ts，本表只放側欄分類、名稱、關鍵字與一句說明。 */
const HK_DATA_ENTRY_META: Record<HkDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; desc: string }> = {
  hkAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "18 區界線", alt: "District Boundaries", icon: Map, topics: ["香港", "行政區", "邊界", "18區", "OWNER_ONLY"], desc: "香港 18 區界線與 2021 普查人口" },
  hkBuildings: { theme: "底圖", group: "建物", zh: "建物輪廓", alt: "Buildings", icon: Building2, topics: ["香港", "建物", "房屋", "都市紋理", "OWNER_ONLY"], desc: "地政總署建物面約 34 萬個（放大才顯示）" },
  hkLots: { theme: "底圖", group: "地籍", zh: "地段", alt: "Land Lots", icon: Grid3x3, topics: ["香港", "地籍", "地段", "OWNER_ONLY"], desc: "約 37.5 萬個地段面（放大才顯示）" },
  hkGazetteer: { theme: "底圖", group: "地名", zh: "地名", alt: "Place Names", icon: MapPin, topics: ["香港", "地名", "街區", "OWNER_ONLY"], desc: "香港地名 2,706 筆" },
  hkVillages: { theme: "底圖", group: "行政邊界", zh: "鄉村範圍", alt: "Village Boundaries", icon: Tent, topics: ["香港", "鄉村", "原居村", "OWNER_ONLY"], desc: "認可鄉村範圍與鄉郊代表選舉村界" },
  hkOzpPlanningAreas: { theme: "底圖", group: "規劃", zh: "法定圖則計劃區範圍", alt: "Statutory Plan Areas", icon: LandPlot, topics: ["香港", "規劃", "圖則", "OWNER_ONLY"], desc: "法定圖則的計劃區範圍（非用途分區）" },
  hkDcConstituencies: { theme: "底圖", group: "行政邊界", zh: "區議會地方選區", alt: "District Council Constituencies", icon: Vote, topics: ["香港", "選區", "區議會", "OWNER_ONLY"], desc: "2023 改制版 44 個區議會地方選區" },
  hkHarbourLimit: { theme: "底圖", group: "行政邊界", zh: "海事處港界線", alt: "Harbour Limits", icon: Anchor, topics: ["香港", "港界", "海域", "OWNER_ONLY"], desc: "香港管轄水域內的港界線" },
  hkContours: { theme: "底圖", group: "地形", zh: "等高線", alt: "Contour Lines", icon: Spline, topics: ["香港", "地形", "等高線", "OWNER_ONLY"], desc: "每 50 公尺一條的等高線" },
  hkPublicOpenSpace: { theme: "運動休閒", group: "公園", zh: "私人發展公眾空間", alt: "Privately Provided Open Space", icon: Fence, topics: ["香港", "公眾空間", "休憩", "OWNER_ONLY"], desc: "私人物業內公眾空間 336 處" },
  hkPopulation: { theme: "人口社經", group: "人口分布", zh: "人口（2021 普查）", alt: "Population (2021 Census)", icon: Users, topics: ["香港", "人口", "普查", "所得", "OWNER_ONLY"], desc: "18 區與小型規劃單位組別的 2021 普查人口與收入中位數" },
  hkEstablishments: { theme: "工商登記", group: "機構單位", zh: "機構單位數（按 18 區）", alt: "Establishments by District", icon: Briefcase, topics: ["香港", "商業", "機構單位", "產業", "OWNER_ONLY"], desc: "18 區機構單位數" },
  hkBuildingAge: { theme: "房地產", group: "屋齡", zh: "樓宇落成年份", alt: "Building Age Records", icon: CalendarDays, topics: ["香港", "屋齡", "入伙紙", "OWNER_ONLY"], desc: "入伙紙樓宇點 51,354 筆" },
  hkHosTransactions2024: { theme: "房地產", group: "成交", zh: "居屋 2024 出售成交", alt: "HOS 2024 Sales", icon: Receipt, topics: ["香港", "居屋", "成交", "房價", "OWNER_ONLY"], desc: "房委會居屋 2024 出售成交中位價" },
  hkHousingProgramme: { theme: "房地產", group: "公營住宅", zh: "公營房屋建設計劃", alt: "Housing Programme", icon: Construction, topics: ["香港", "公營房屋", "建設", "房委會", "房協", "OWNER_ONLY"], desc: "房委會與房協建設計劃及用地" },
  hkLandSales: { theme: "房地產", group: "供給", zh: "賣地紀錄", alt: "Government Land Sales", icon: Gavel, topics: ["香港", "賣地", "土地", "地價", "OWNER_ONLY"], desc: "政府賣地與換地紀錄" },
  hkPresaleConsents: { theme: "房地產", group: "供給", zh: "預售樓花同意書", alt: "Pre-sale Consents", icon: FileCheck, topics: ["香港", "樓花", "預售", "OWNER_ONLY"], desc: "地政總署批出的預售樓花同意書" },
  hkPublicHousing: { theme: "房地產", group: "公營住宅", zh: "公屋與居屋屋苑", alt: "Public Housing Estates", icon: Home, topics: ["香港", "公屋", "居屋", "屋邨", "OWNER_ONLY"], desc: "公共屋邨與居屋屋苑" },
  hkRvdValuation: { theme: "房地產", group: "估價", zh: "差餉估價（按地區）", alt: "Rateable Values", icon: CircleDollarSign, topics: ["香港", "差餉", "估價", "租值", "OWNER_ONLY"], desc: "18 地區物業數目與應課差餉租值" },
  hkIndustrialLand: { theme: "土地利用", group: "工業用地", zh: "工業用地分區", alt: "Industrial Land Zones", icon: Factory, topics: ["香港", "工業", "用地", "OWNER_ONLY"], desc: "工業用地研究分區" },
  hkRoads: { theme: "交通", group: "公路", zh: "道路與路網", alt: "Roads and Networks", icon: Waypoints, topics: ["香港", "道路", "單車", "鐵路", "車速限制", "OWNER_ONLY"], desc: "道路中心線、單車徑、鐵路與車速限制" },
  hkTransitStops: { theme: "交通", group: "公車", zh: "公共交通站點", alt: "Transit Stops", icon: BusFront, topics: ["香港", "巴士", "小巴", "港鐵", "碼頭", "OWNER_ONLY"], desc: "巴士、專線小巴、公眾碼頭與鐵路車站" },
  hkTramFerry: { theme: "交通", group: "軌道與渡輪", zh: "電車、渡輪與山頂纜車", alt: "Trams and Ferries", icon: TramFront, topics: ["香港", "電車", "渡輪", "纜車", "小巴", "OWNER_ONLY"], desc: "電車站、渡輪碼頭、山頂纜車與小巴路線" },
  hkPedestrianFacilities: { theme: "交通", group: "道路設施", zh: "行人設施", alt: "Pedestrian Facilities", icon: Footprints, topics: ["香港", "行人", "天橋", "隧道", "OWNER_ONLY"], desc: "行人天橋、隧道、有蓋通道與行人專用街" },
  hkRoadStructures: { theme: "交通", group: "橋梁與隧道", zh: "橋樑與隧道", alt: "Bridges and Tunnels", icon: Cable, topics: ["香港", "橋樑", "隧道", "OWNER_ONLY"], desc: "官方橋樑面與 OSM 隧道" },
  hkBorderControl: { theme: "交通", group: "口岸", zh: "口岸與執法基地", alt: "Control Points", icon: DoorOpen, topics: ["香港", "口岸", "海關", "水警", "廉署", "OWNER_ONLY"], desc: "出入境管制站、廉署與水警基地" },
  hkAirports: { theme: "交通", group: "航空", zh: "機場與直升機坪", alt: "Airports and Helipads", icon: Plane, topics: ["香港", "機場", "直升機坪", "航空", "OWNER_ONLY"], desc: "機場與直升機坪 144 處" },
  hkCargoWorkingAreas: { theme: "交通", group: "航運", zh: "公眾貨物裝卸區", alt: "Cargo Working Areas", icon: Container, topics: ["香港", "貨運", "港口", "OWNER_ONLY"], desc: "公眾貨物裝卸區 6 處" },
  hkMeteredParking: { theme: "交通", group: "停車", zh: "停車場與咪錶車位", alt: "Parking", icon: SquareParking, topics: ["香港", "停車", "咪錶", "OWNER_ONLY"], desc: "停車場與咪錶車位約 2.1 萬" },
  hkTrafficFacilities: { theme: "交通", group: "道路設施", zh: "交通設施", alt: "Traffic Facilities", icon: TrafficCone, topics: ["香港", "交通", "偵速", "的士站", "OWNER_ONLY"], desc: "交通探測器、攝影機路口與的士站" },
  hkJunctionBlacksites: { theme: "交通", group: "交通事故", zh: "交通黑點路口", alt: "Accident Black Spots", icon: TriangleAlert, topics: ["香港", "事故", "黑點", "OWNER_ONLY"], desc: "交通黑點路口 62 個" },
  hkPowerPlants: { theme: "能源", group: "電廠", zh: "發電廠", alt: "Power Plants", icon: Zap, topics: ["香港", "電廠", "發電", "OWNER_ONLY"], desc: "發電廠 7 座與裝置容量" },
  hkPowerGridOsm: { theme: "能源", group: "電網", zh: "電網設施（OSM 稀疏）", alt: "Power Grid", icon: UtilityPole, topics: ["香港", "電網", "變電站", "OSM", "OWNER_ONLY"], desc: "OSM 電網設施（很不完整）" },
  hkFuelStations: { theme: "能源", group: "加油站", zh: "加油站與加氣站", alt: "Fuel and LPG Stations", icon: Fuel, topics: ["香港", "加油站", "LPG", "OWNER_ONLY"], desc: "官方 LPG 加氣站與 OSM 加油站" },
  hkOilStorage: { theme: "能源", group: "油庫", zh: "持牌貯油裝置", alt: "Oil Storage", icon: Cylinder, topics: ["香港", "油庫", "儲油", "OWNER_ONLY"], desc: "持牌貯油裝置 23 處" },
  hkBankBranches: { theme: "基礎建設", group: "金融", zh: "銀行分行與提款機", alt: "Banks and ATMs", icon: Banknote, topics: ["香港", "銀行", "ATM", "OWNER_ONLY"], desc: "銀行分行與自動櫃員機" },
  hkPostOffices: { theme: "基礎建設", group: "郵政", zh: "郵政局與郵筒", alt: "Post Offices", icon: Mail, topics: ["香港", "郵政", "郵筒", "OWNER_ONLY"], desc: "郵政局與街邊郵箱" },
  hkFehdFacilities: { theme: "基礎建設", group: "公共設施", zh: "食環署公共設施", alt: "FEHD Facilities", icon: Toilet, topics: ["香港", "公廁", "垃圾站", "飲水機", "OWNER_ONLY"], desc: "公廁、垃圾收集站、街市、飲水機等" },
  hkMarkets: { theme: "基礎建設", group: "公共設施", zh: "公眾街市", alt: "Public Markets", icon: Store, topics: ["香港", "街市", "市場", "OWNER_ONLY"], desc: "公眾街市 102 個" },
  hkBurialGrounds: { theme: "殯葬", group: "墓地", zh: "殯葬用地與墳場", alt: "Burial Grounds", icon: Cross, topics: ["香港", "墳場", "殯葬區", "土葬", "OWNER_ONLY"], desc: "認可殯葬區與墳場" },
  hkFuneralFacilities: { theme: "殯葬", group: "服務", zh: "殯葬服務", alt: "Funeral Services", icon: Flower, topics: ["香港", "殯儀", "骨灰", "OWNER_ONLY"], desc: "殮葬牌照與私營骨灰安置所" },
  hkTemples: { theme: "宗教", group: "宗教場所", zh: "廟宇與宗教場所", alt: "Temples and Worship", icon: Church, topics: ["香港", "廟宇", "教堂", "宗教", "OWNER_ONLY"], desc: "廟宇與宗教場所" },
  hkDrainage: { theme: "水資源", group: "排水", zh: "排水與河溪", alt: "Drainage and Streams", icon: Waves, topics: ["香港", "排水", "河川", "雨水", "OWNER_ONLY"], desc: "明渠、暗渠、雨水抽水站與天然河溪" },
  hkWaterSupply: { theme: "水資源", group: "供水", zh: "供水設施", alt: "Water Supply", icon: Droplets, topics: ["香港", "供水", "濾水", "配水庫", "OWNER_ONLY"], desc: "濾水廠、抽水站與配水庫" },
  hkSeawallsOsm: { theme: "海洋", group: "海岸工程", zh: "海堤與防波堤（OSM 補缺）", alt: "Seawalls and Breakwaters", icon: BrickWall, topics: ["香港", "海堤", "防波堤", "OSM", "OWNER_ONLY"], desc: "OSM 堤壩與防波堤" },
  hkFloodProneAreas: { theme: "災害", group: "淹水", zh: "水浸與低窪名單", alt: "Flood-prone Locations", icon: Waves, topics: ["香港", "水浸", "淹水", "低窪", "OWNER_ONLY"], desc: "水浸黑點與沿岸低窪地區名單" },
  hkTyphoonTracks: { theme: "災害", group: "颱風", zh: "熱帶氣旋路徑", alt: "Cyclone Tracks", icon: Wind, topics: ["香港", "颱風", "熱帶氣旋", "OWNER_ONLY"], desc: "經過香港 500 公里內的熱帶氣旋路徑" },
  hkLandslides: { theme: "災害", group: "坡地", zh: "山泥傾瀉事故紀錄", alt: "Landslide Incidents", icon: TriangleAlert, topics: ["香港", "山泥傾瀉", "崩塌", "OWNER_ONLY"], desc: "山泥傾瀉事故紀錄約 1.1 萬" },
  hkSlopes: { theme: "災害", group: "坡地", zh: "登記斜坡", alt: "Registered Slopes", icon: MountainSnow, topics: ["香港", "斜坡", "後果類別", "OWNER_ONLY"], desc: "登記斜坡約 6.1 萬（放大才顯示）" },
  hkFireCalls: { theme: "消防", group: "消防召喚", zh: "消防召喚（按 18 區）", alt: "Fire Calls by District", icon: Siren, topics: ["香港", "火警", "召喚", "OWNER_ONLY"], desc: "2024 年 18 區消防召喚" },
  hkFireStations: { theme: "消防", group: "消防據點", zh: "消防局與救護站", alt: "Fire and Ambulance Stations", icon: Flame, topics: ["香港", "消防", "救護", "OWNER_ONLY"], desc: "消防局與救護站" },
  hkGeology: { theme: "災害", group: "地質", zh: "地質與填方", alt: "Geology and Fill", icon: Layers, topics: ["香港", "地質", "填海", "土壤", "OWNER_ONLY"], desc: "基岩、表層沉積與填方地質" },
  hkHillsideWorks: { theme: "災害", group: "坡地", zh: "山坡防治工程", alt: "Hillside Works", icon: Shovel, topics: ["香港", "斜坡", "工程", "OWNER_ONLY"], desc: "人造斜坡與天然山坡防治工程" },
  hkTemporaryShelters: { theme: "民防避難", group: "避難設施", zh: "臨時避暑避寒中心", alt: "Heat and Cold Shelters", icon: Thermometer, topics: ["香港", "避難", "避暑", "避寒", "OWNER_ONLY"], desc: "臨時避暑避寒中心 37 所" },
  hkPolice: { theme: "執法治安", group: "警政", zh: "警署與警崗", alt: "Police Stations", icon: Shield, topics: ["香港", "警察", "警署", "OWNER_ONLY"], desc: "警署與警崗" },
  hkCorrectional: { theme: "執法治安", group: "矯正", zh: "懲教與羈留設施", alt: "Correctional Facilities", icon: Lock, topics: ["香港", "懲教", "監獄", "拘留", "OWNER_ONLY"], desc: "懲教院所與入境拘留中心" },
  hkAed: { theme: "醫療", group: "急救", zh: "自動體外心臟去顫器（AED）", alt: "Defibrillators", icon: HeartPulse, topics: ["香港", "AED", "急救", "OWNER_ONLY"], desc: "自願登記 AED 4,661 部" },
  hkDrugTreatment: { theme: "醫療", group: "戒癮", zh: "戒毒治療服務", alt: "Drug Treatment", icon: Pill, topics: ["香港", "戒毒", "治療", "OWNER_ONLY"], desc: "戒毒治療服務 47 處" },
  hkHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫療院所與藥房", alt: "Hospitals, Clinics and Pharmacies", icon: Hospital, topics: ["香港", "醫院", "診所", "藥房", "OWNER_ONLY"], desc: "公私營醫療機構與藥房" },
  hkCareServices: { theme: "社福長照", group: "日間照顧", zh: "日間照顧與幼兒中心", alt: "Day Care", icon: Baby, topics: ["香港", "長者", "幼兒", "日間照顧", "OWNER_ONLY"], desc: "長者日間護理與資助幼兒中心" },
  hkElderlyResidential: { theme: "社福長照", group: "院舍", zh: "安老與殘疾人士院舍", alt: "Care Homes", icon: BedDouble, topics: ["香港", "安老", "院舍", "殘疾", "OWNER_ONLY"], desc: "安老院舍與殘疾人士院舍" },
  hkSocialServiceCentres: { theme: "社福長照", group: "社福中心", zh: "社會服務中心", alt: "Social Service Centres", icon: HandHeart, topics: ["香港", "社福", "家庭服務", "OWNER_ONLY"], desc: "社署三類服務中心" },
  hkSchools: { theme: "教育", group: "學校", zh: "中小學與專上院校", alt: "Schools and Colleges", icon: School, topics: ["香港", "學校", "中學", "小學", "大學", "OWNER_ONLY"], desc: "中小學與專上院校點位" },
  hkKindergartens: { theme: "教育", group: "幼兒園", zh: "幼稚園", alt: "Kindergartens", icon: Blocks, topics: ["香港", "幼稚園", "學前", "OWNER_ONLY"], desc: "幼稚園 1,200 筆" },
  hkSchoolPremises: { theme: "教育", group: "校地", zh: "校舍與推定校地", alt: "School Premises", icon: GraduationCap, topics: ["香港", "校舍", "校地", "OWNER_ONLY"], desc: "校舍點與推定校地地段" },
  hkSchoolNets: { theme: "教育", group: "學區", zh: "小一入學學校網", alt: "Primary School Nets", icon: MapPinned, topics: ["香港", "校網", "學區", "OWNER_ONLY"], desc: "小一入學 36 個學校網" },
  hkAircraftNoise: { theme: "環境氣候", group: "噪音", zh: "飛機噪音監測站", alt: "Aircraft Noise Monitors", icon: Volume2, topics: ["香港", "噪音", "飛機", "OWNER_ONLY"], desc: "飛機噪音監測站與分貝占比" },
  hkRaingauges: { theme: "水資源", group: "雨量", zh: "雨量站與水塘", alt: "Rain Gauges and Reservoirs", icon: CloudRainWind, topics: ["香港", "雨量", "水塘", "OWNER_ONLY"], desc: "雨量站與水塘" },
  hkRecyclingPoints: { theme: "廢棄物", group: "資源回收", zh: "回收點", alt: "Recycling Points", icon: Recycle, topics: ["香港", "回收", "舊衣", "OWNER_ONLY"], desc: "回收點與舊衣回收箱" },
  hkSewageFacilities: { theme: "水資源", group: "污水", zh: "污水處理設施", alt: "Sewage Facilities", icon: Droplet, topics: ["香港", "污水", "下水道", "OWNER_ONLY"], desc: "污水處理廠與泵房" },
  hkShorelineCleanliness: { theme: "環境氣候", group: "清潔", zh: "海岸清潔度監察點", alt: "Shoreline Cleanliness", icon: Sparkles, topics: ["香港", "海岸", "清潔", "OWNER_ONLY"], desc: "海岸清潔度評級 33 處" },
  hkWasteFacilities: { theme: "廢棄物", group: "處理設施", zh: "廢物處理與建築廢料設施", alt: "Waste Facilities", icon: Trash2, topics: ["香港", "廢物", "堆填", "建築廢料", "OWNER_ONLY"], desc: "廢物處理與建築廢料設施" },
  hkBeachWater: { theme: "環境氣候", group: "水質", zh: "泳灘水質", alt: "Beach Water Quality", icon: Waves, topics: ["香港", "泳灘", "水質", "大腸桿菌", "OWNER_ONLY"], desc: "41 個泳灘的大腸桿菌監測" },
  hkArtificialReefs: { theme: "海洋", group: "漁業", zh: "人工魚礁", alt: "Artificial Reefs", icon: Fish, topics: ["香港", "魚礁", "漁業", "OWNER_ONLY"], desc: "人工魚礁與投放範圍" },
  hkFishCultureZones: { theme: "海洋", group: "漁業", zh: "魚類養殖區與海岸公園", alt: "Fish Culture and Marine Parks", icon: FishSymbol, topics: ["香港", "養殖", "海岸公園", "OWNER_ONLY"], desc: "魚類養殖區、魚排與海岸公園" },
  hkNavigation: { theme: "海洋", group: "航行", zh: "航道與避風塘", alt: "Fairways and Typhoon Shelters", icon: Ship, topics: ["香港", "航道", "避風塘", "OWNER_ONLY"], desc: "分道航行航道與避風塘" },
  hkTideStations: { theme: "海洋", group: "觀測", zh: "潮位站", alt: "Tide Stations", icon: Gauge, topics: ["香港", "潮位", "潮汐", "OWNER_ONLY"], desc: "潮位站 7 個" },
  hkRedTide: { theme: "海洋", group: "紅潮", zh: "紅潮紀錄", alt: "Red Tide Records", icon: Activity, topics: ["香港", "紅潮", "藻類", "OWNER_ONLY"], desc: "1975 年起紅潮個案" },
  hkCountryParks: { theme: "自然保育", group: "保護區", zh: "郊野公園與保護區", alt: "Country Parks", icon: Trees, topics: ["香港", "郊野公園", "保護區", "OWNER_ONLY"], desc: "郊野公園官方點位與 OSM 邊界面" },
  hkPriorityConservation: { theme: "自然保育", group: "保育地點", zh: "優先保育地點與河溪", alt: "Priority Conservation", icon: Leaf, topics: ["香港", "保育", "河溪", "OWNER_ONLY"], desc: "優先保育地點與重要生態河溪" },
  hkSpeciesGrid: { theme: "自然保育", group: "物種", zh: "物種紀錄網格", alt: "Species Record Grid", icon: Bird, topics: ["香港", "物種", "生態", "OWNER_ONLY"], desc: "有物種紀錄的網格" },
  hkWetlands: { theme: "自然保育", group: "濕地", zh: "濕地（生境判讀）", alt: "Wetlands", icon: Shrub, topics: ["香港", "濕地", "紅樹林", "OWNER_ONLY"], desc: "沼澤、蘆葦床與紅樹林" },
  hkWoodland: { theme: "林業", group: "林地", zh: "林地（生境判讀）", alt: "Woodland", icon: TreePine, topics: ["香港", "林地", "森林", "OWNER_ONLY"], desc: "生境判讀林地約 7.2 萬面" },
  hkTrees: { theme: "林業", group: "行道樹", zh: "路旁樹木（路政署）", alt: "Roadside Trees", icon: TreeDeciduous, topics: ["香港", "樹木", "行道樹", "OWNER_ONLY"], desc: "路政署護養的路旁樹 30 萬棵" },
  hkFarmland: { theme: "農業", group: "農地", zh: "農地（生境判讀）", alt: "Farmland", icon: Wheat, topics: ["香港", "農地", "農業", "OWNER_ONLY"], desc: "生境判讀農地" },
  hkFarms: { theme: "農業", group: "農場", zh: "登記農場", alt: "Registered Farms", icon: Sprout, topics: ["香港", "農場", "休閒農場", "OWNER_ONLY"], desc: "登記作物農場與休閒農場" },
  hkLivestockFarms: { theme: "農業", group: "畜牧", zh: "持牌禽畜農場與屠房", alt: "Livestock and Slaughterhouses", icon: PiggyBank, topics: ["香港", "畜牧", "豬", "雞", "屠房", "OWNER_ONLY"], desc: "持牌禽畜農場與屠房" },
  hkAnimalServices: { theme: "動物福利", group: "動物設施", zh: "動物服務設施", alt: "Animal Services", icon: PawPrint, topics: ["香港", "寵物", "寄養", "動物管理", "OWNER_ONLY"], desc: "寄養所、動物管理中心與寵物公園" },
  hkParks: { theme: "運動休閒", group: "公園", zh: "公園", alt: "Parks", icon: Flower2, topics: ["香港", "公園", "休憩", "OWNER_ONLY"], desc: "公園點位 124 個" },
  hkSportsVenues: { theme: "運動休閒", group: "運動場館", zh: "康文署運動場地", alt: "Sports Venues", icon: Dumbbell, topics: ["香港", "體育館", "泳池", "運動場", "OWNER_ONLY"], desc: "康文署體育館、泳池與運動場" },
  hkHikingTrails: { theme: "運動休閒", group: "步道", zh: "遠足徑、單車徑與燒烤場", alt: "Hiking and MTB Trails", icon: Route, topics: ["香港", "遠足", "單車", "燒烤", "OWNER_ONLY"], desc: "遠足徑、越野單車徑、燒烤場與標距柱" },
  hkTrailFacilities: { theme: "運動休閒", group: "步道", zh: "郊野涼亭、觀景台與遊客中心", alt: "Trail Facilities", icon: Binoculars, topics: ["香港", "涼亭", "觀景台", "遊客中心", "OWNER_ONLY"], desc: "郊野公園涼亭、觀景台與遊客中心" },
  hkCultureFacilities: { theme: "文化", group: "文化設施", zh: "圖書館、博物館與表演場地", alt: "Libraries and Museums", icon: Library, topics: ["香港", "圖書館", "博物館", "表演", "OWNER_ONLY"], desc: "圖書館、博物館與表演場地" },
  hkHeritage: { theme: "文化", group: "文化資產", zh: "古蹟、歷史建築與文物徑", alt: "Heritage", icon: Landmark, topics: ["香港", "古蹟", "歷史建築", "文物徑", "OWNER_ONLY"], desc: "法定古蹟、評級建築與文物徑" },
  hkCampsites: { theme: "運動休閒", group: "露營", zh: "露營地點", alt: "Campsites", icon: TentTree, topics: ["香港", "露營", "OWNER_ONLY"], desc: "露營地點 41 個" },
  hkCountryParkAttractions: { theme: "觀光", group: "景點", zh: "郊野景點與觀景點", alt: "Attractions and Viewpoints", icon: Camera, topics: ["香港", "景點", "觀景", "OWNER_ONLY"], desc: "郊野公園景點與策略性觀景點" },
  hkHotels: { theme: "觀光", group: "住宿", zh: "持牌酒店及賓館", alt: "Hotels and Guesthouses", icon: Hotel, topics: ["香港", "酒店", "賓館", "住宿", "OWNER_ONLY"], desc: "持牌酒店及賓館 1,803 間" },
  hkDttCoverage: { theme: "通訊", group: "廣播電視", zh: "數碼電視覆蓋估算", alt: "Digital TV Coverage", icon: Tv, topics: ["香港", "電視", "覆蓋", "訊號", "OWNER_ONLY"], desc: "約 14 萬地址點的數碼電視接收估算" },
};

const HK_DATA_MANIFEST_ENTRIES = Object.fromEntries(HK_DATA_SPECS.map((spec) => {
  const m = HK_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = [
    "multiSelect", "slider", ...(hasPoint ? ["slider"] : []),
  ] as ("select" | "multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "HK", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines（各主題 hk）；18 區以行政區面空間判定`, note: `${lic}；${HK_OWNER_NOTE}` },
    dataClass: "D",
    source: hkSource([spec.file], `usePhDataLayer（香港規格）；source-layer=${layers}`),
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc,
    topics: m.topics,
  }];
})) as Record<HkDataKey, LayerManifestEntry>;

/** raster 1 層：PNG PMTiles，無 feature 屬性與 popup。 */
const HK_RASTER_META: Record<HkRasterKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; datasets: string[]; topics: string[]; description: string; processing: string; note: string }> = {
  hkTerrain: { theme: "底圖", group: "地形", zh: "地形（標高與陰影）", alt: "Terrain", icon: Mountain, datasets: ["hk_terrain_relief", "hk_terrain_hillshade"], topics: ["香港", "地形", "標高", "DTM", "OWNER_ONLY"],
    description: "香港色別標高疊山體陰影（地政總署 5 m 地形模型）", processing: "地政總署 5 m DTM → color-relief／hillshade → 18 區陸地裁切 → PNG raster PMTiles；analytics pipelines/base_map/hk/terrain", note: "DATA.GOV.HK 使用條款（要署名）；沒有 feature 屬性與 popup" },
};

const HK_RASTER_MANIFEST_ENTRIES = Object.fromEntries(HK_RASTER_SPECS.map((spec) => {
  const m = HK_RASTER_META[spec.key];
  return [spec.key, {
    key: spec.key,
    country: "HK", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.steps[2]!.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: m.datasets.map((datasetId) => ({ datasetId, confidence: "HIGH" as const })), processing: m.processing, note: `${m.note}；${HK_OWNER_NOTE}` },
    dataClass: "D",
    source: hkSource(spec.tiles.map((t) => t.file), `raster PMTiles，minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`),
    legend: spec.key,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<HkRasterKey, LayerManifestEntry>;

export const HK_PACK_MANIFEST = {
  // 🇭🇰 香港 Hong Kong（站主限定）
  ...HK_DATA_MANIFEST_ENTRIES,
  ...HK_RASTER_MANIFEST_ENTRIES,
  // <codemod:append HK_PACK_MANIFEST>
} satisfies Record<HkLayerKey, LayerManifestEntry>;
