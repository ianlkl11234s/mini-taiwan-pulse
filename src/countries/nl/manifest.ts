// 荷蘭國家包：manifest.ts（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { NlDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { NL_DATA_SPECS } from "./nlDataLayers";
import { LampWallDown, Gauge, GitBranch, Activity, Bike, Bird, Bus, Cable, CarFront, Church, Construction, Droplet, Droplets, Factory, Fish, Flame, Fuel, Hospital, Landmark, Mail, Map, Plane, PlugZap, Route, Shell, Shield, Ship, Siren, TrainTrack, Trees, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 荷蘭第 0–13 波 38 層（2026-12-01）：規格在 nlDataLayers.ts，本表只放側欄分類、名稱、上游說明。範圍：歐洲本土，12 省、342 市鎮。 */
const NL_DATA_ENTRY_META: Record<NlDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; description: string; topics: string[]; processing: string; note: string }> = {
  nlAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["荷蘭", "行政區", "邊界", "省", "市鎮", "gemeente"],
    description: "荷蘭CBS Gebiedsindelingen 2026：省 12、市鎮 342（陸域面）；區（wijk）用 2025 版 3,423 個", processing: "© Kadaster — BRK Bestuurlijke Gebieden（CC BY 4.0）；© CBS — Gebiedsindelingen 2026／wijken 2025（CC BY 4.0）；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "Kadaster BRK Bestuurlijke Gebieden 與 CBS Gebiedsindelingen 皆為 CC BY 4.0（PDOK 資料集頁）" },
  nlPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["荷蘭", "人口", "人口密度", "CBS"],
    description: "荷蘭CBS 表 86358NED（Kerncijfers wijken en buurten 2026，2026-01-01 人口），342 市鎮合計 18,130,208＝全國值；級距依荷蘭分布，與其他國家不可直接比色", processing: "© CBS — Kerncijfers wijken en buurten 2026（86358NED）；CBS Gebiedsindelingen 2026；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC BY 4.0（PDOK／資料集頁）" },
  nlTransitStops: { theme: "交通", group: "公車", zh: "大眾運輸站", alt: "Public Transport Stops", icon: Bus, topics: ["荷蘭", "公車站", "電車", "地鐵", "渡輪", "大眾運輸"],
    description: "荷蘭NDOV Loket 全國站點庫（CHB）營運中站點 23,421 處（一站一點，座標＝各月台平均）；z9 起畫點、低縮放熱區；火車站看「鐵路與車站」", processing: "NDOV Loket — Centraal Haltebestand (CHB)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "來源頁未讀到授權條款；依偏好 TH4／ID5 照上、圖例註明「授權未明示」" },
  nlPortsAirports: { theme: "交通", group: "機場與港口", zh: "機場與港區", alt: "Airports & Ports", icon: Plane, topics: ["荷蘭", "機場", "港口", "港區"],
    description: "荷蘭Kadaster TOP10NL 運輸網：機場面 26、港區面 2,130（未分級，含小碼頭）", processing: "© Kadaster — BRT TOP10NL vervoersnetwerken (INSPIRE TN)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "Public Domain Mark 1.0（PDOK／資料集頁）" },
  nlMainRoads: { theme: "交通", group: "公路", zh: "國道與省道", alt: "National & Provincial Roads", icon: Route, topics: ["荷蘭", "公路", "道路", "國道", "NWB"],
    description: "荷蘭Rijkswaterstaat 全國道路檔（NWB）國道 20,447 段、省道 71,573 段；市道與水利會道路不含", processing: "© Rijkswaterstaat — Nationaal Wegenbestand (NWB) Wegen；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlRailways: { theme: "交通", group: "鐵路", zh: "鐵路與車站", alt: "Railways & Stations", icon: TrainTrack, topics: ["荷蘭", "鐵路", "火車站", "ProRail"],
    description: "荷蘭ProRail 路線中心線 612 段、車站 419 處（含 ProRail 登記的跨境對接站，落在國外的不畫）", processing: "© ProRail — Spoorwegen（PDOK）；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "ProRail 開放資料（PDOK prorail/spoorwegen，CC0 1.0）" },
  nlTrafficAccidents: { theme: "交通", group: "交通事故", zh: "交通事故", alt: "Traffic Accidents", icon: CarFront, topics: ["荷蘭", "交通事故", "車禍", "BRON"],
    description: "荷蘭Rijkswaterstaat BRON 2024 年事故 126,380 件（死亡、受傷、只有財損）；財損預設不開；z10 起畫點、低縮放熱區", processing: "© Rijkswaterstaat — Verkeersongevallen Nederland (BRON) 2024；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlRoadStructures: { theme: "交通", group: "橋梁", zh: "國管橋梁與隧道", alt: "National Bridges & Tunnels", icon: Construction, topics: ["荷蘭", "橋梁", "隧道", "船閘", "Rijkswaterstaat"],
    description: "荷蘭Rijkswaterstaat 地理資產登記（GRAR）橋、高架橋、隧道、水工等 57,583 面，以國道與國有航道沿線為主（部分由市、省、水利會管理）；z11 起", processing: "© Rijkswaterstaat — Geografische Areaalregistratie (GRAR)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlCyclingNetwork: { theme: "交通", group: "自行車", zh: "自行車路網", alt: "Cycle Network", icon: Bike, topics: ["荷蘭", "自行車", "腳踏車", "單車路網"],
    description: "荷蘭Rijkswaterstaat 自行車資產（fietsareaal）節點網路線段 19,099 段；節點編號點位無開放向量；z8 起", processing: "© Rijkswaterstaat — Fietsareaal (fietsnetwerken)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlWaterways: { theme: "交通", group: "航道", zh: "航道", alt: "Waterways", icon: Ship, topics: ["荷蘭", "航道", "運河", "內河航運"],
    description: "荷蘭Rijkswaterstaat 全國航道檔 4,825 段", processing: "© Rijkswaterstaat — Nationaal Wegenbestand Vaarwegen；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlPowerPlants: { theme: "能源", group: "發電", zh: "發電廠", alt: "Power Plants", icon: Factory, topics: ["荷蘭", "發電廠", "電廠", "太陽能", "核電"],
    description: "荷蘭OpenStreetMap power=plant 872 處（含太陽能場、生質、燃氣、Borssele 核電廠）；官方電廠點位找不到開放資料", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlPowerGrid: { theme: "能源", group: "電網", zh: "電網", alt: "Power Grid", icon: Cable, topics: ["荷蘭", "輸電線", "變電所", "電網", "電纜"],
    description: "荷蘭OpenStreetMap 輸電線與電纜 20,276 段（虛線＝地下、海底電纜）、變電所 6,173 處（z9 起）；TenneT 官方網路圖不開放", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlWindTurbines: { theme: "能源", group: "再生能源", zh: "風機", alt: "Wind Turbines", icon: Wind, topics: ["荷蘭", "風電", "風機", "離岸風電"],
    description: "荷蘭RIVM 環境地圖集風機（2026-01-01 版）4,263 座，含北海離岸風場；比利時、德國境內的不畫", processing: "© RIVM — Windturbines met vermogen (Atlas Leefomgeving)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "RIVM Atlas Leefomgeving 風機（data.overheid 資料集頁標 Publiek Domein）" },
  nlEvCharging: { theme: "能源", group: "充電站", zh: "充電站", alt: "EV Charging", icon: PlugZap, topics: ["荷蘭", "充電站", "電動車", "充電樁"],
    description: "荷蘭NDW 公共充電點（AFIR 開放資料）75,409 處（一地點一點）；z10 起畫點、低縮放熱區；地址不輸出", processing: "NDW — charging_point_locations (AFIR)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "NDW 開放資料使用條款（CC0 1.0）" },
  nlFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["荷蘭", "加油站"],
    description: "荷蘭OpenStreetMap amenity=fuel 4,060 處；無官方全國名冊", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlOilGas: { theme: "能源", group: "油氣", zh: "油氣設施", alt: "Oil & Gas Facilities", icon: Flame, topics: ["荷蘭", "天然氣", "石油", "油氣平台", "地熱"],
    description: "荷蘭NLOG（TNO）油氣與地熱設施 655 處，含北海平台；已除役、已移除預設不開", processing: "NLOG — Nederlandse Olie- en Gasportaal (TNO)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "NLOG（TNO／EZK）免責聲明，未載明授權；依偏好照上" },
  nlWaterBoards: { theme: "水資源", group: "水利設施", zh: "水利會轄區", alt: "Water Boards", icon: Waves, topics: ["荷蘭", "水利會", "waterschap", "治水"],
    description: "荷蘭Het Waterschapshuis 水利會轄區 21 個：荷蘭治水、堤防與水質由水利會（民選機關）負責，與市鎮、省分開", processing: "© Het Waterschapshuis — Waterschapsgrenzen IMSO；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "Het Waterschapshuis — waterschapsgrenzen IMSO（PDOK，CC0 1.0）" },
  nlPrimaryDikes: { theme: "水資源", group: "水利設施", zh: "主要堤防", alt: "Primary Flood Defences", icon: Waves, topics: ["荷蘭", "堤防", "防洪", "海堤"],
    description: "荷蘭Rijkswaterstaat 主要水防設施（NBPW）堤段 237 段；依水法規定的每年淹水機率分色，不是實際淹水潛勢", processing: "© Rijkswaterstaat — Nationaal Basisbestand Primaire Waterkeringen (NBPW)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlPumpingStations: { theme: "水資源", group: "水利設施", zh: "抽水站", alt: "Pumping Stations", icon: Droplets, topics: ["荷蘭", "抽水站", "排水", "gemaal"],
    description: "荷蘭水利會資產（IMWA）抽水站 8,563 座；z8 起", processing: "© Het Waterschapshuis — Waterschappen Kunstwerken IMWA（CC BY-SA 4.0）；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "Het Waterschapshuis IMWA（PDOK OGC API v2 端點標 CC BY-SA 4.0，相同方式分享）" },
  nlWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["荷蘭", "污水處理"],
    description: "荷蘭Rijkswaterstaat 依歐盟都市污水指令 2022 年報告的處理廠 323 座，點大小＝設計容量", processing: "© Rijkswaterstaat — Richtlijn Stedelijk Afvalwater (UWWTD) 2022；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlGroundwaterWells: { theme: "環境氣候", group: "土壤地下水", zh: "地下水監測井", alt: "Groundwater Monitoring Wells", icon: Droplet, topics: ["荷蘭", "地下水", "監測井", "BRO"],
    description: "荷蘭BRO 地下水監測井（GMW）98,629 口（含已拆除，預設不開）；z11 起畫點、低縮放熱區；所有權人不輸出", processing: "© TNO／BRO — Grondwatermonitoringput (GMW)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "BRO（Basisregistratie Ondergrond）開放資料 CC0 1.0" },
  nlEarthquakes: { theme: "災害", group: "地震", zh: "地震", alt: "Earthquakes", icon: Activity, topics: ["荷蘭", "地震", "誘發地震", "Groningen", "KNMI"],
    description: "荷蘭KNMI 地震目錄 5,514 筆（1911 起），Groningen 天然氣田一帶以誘發地震為主；爆炸、採石、音爆預設不開；點大小＝規模", processing: "KNMI — FDSN event catalogue (rdsa.knmi.nl)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "KNMI FDSN 服務頁未載明授權（KNMI 開放資料一般為 CC BY 4.0）；依偏好照上" },
  nlHospitals: { theme: "醫療", group: "醫療院所", zh: "醫院", alt: "Hospitals", icon: Hospital, topics: ["荷蘭", "醫院", "急診"],
    description: "荷蘭歐盟 GISCO 醫療設施（荷蘭）醫院院區 250 處（含門診分院）；急診、病床數來源未填，不顯示", processing: "© EuroGeographics／GISCO — Healthcare services (NL)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "GISCO healthcare 未載明授權（歐盟執委會資料一般 CC BY 4.0）；依偏好照上" },
  nlFireStations: { theme: "執法治安", group: "消防", zh: "消防站", alt: "Fire Stations", icon: Siren, topics: ["荷蘭", "消防", "消防站"],
    description: "荷蘭OpenStreetMap amenity=fire_station 1,014 處；NIPV 官方消防站名冊沒有下載管道", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlPoliceStations: { theme: "執法治安", group: "警政", zh: "警察局", alt: "Police Stations", icon: Shield, topics: ["荷蘭", "警察", "警察局"],
    description: "荷蘭OpenStreetMap amenity=police 463 處；警方官方 API 從本機連線被拒（403），先用 OSM", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlSafetyRegions: { theme: "執法治安", group: "轄區", zh: "安全區與法院轄區", alt: "Safety Regions & Court Districts", icon: Shield, topics: ["荷蘭", "安全區", "veiligheidsregio", "法院"],
    description: "荷蘭CBS 區域劃分 2025：安全區 25、法院轄區 11（虛線）", processing: "© CBS — Gebiedsindelingen 2025；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC BY 4.0（PDOK／資料集頁）" },
  nlNatura2000: { theme: "自然保育", group: "保護區", zh: "Natura 2000 保護區", alt: "Natura 2000", icon: Bird, topics: ["荷蘭", "保護區", "Natura 2000", "生態"],
    description: "荷蘭RVO Natura 2000 保護區 162 處、209 塊面（含 Waddenzee、北海海域）", processing: "© RVO／Ministerie van LVVN — Natura 2000；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlNationalParks: { theme: "自然保育", group: "保護區", zh: "國家公園", alt: "National Parks", icon: Trees, topics: ["荷蘭", "國家公園"],
    description: "荷蘭RVO 國家公園 21 處", processing: "© RVO — Nationale Parken；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlRamsarWetlands: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Wetlands", icon: Bird, topics: ["荷蘭", "濕地", "Ramsar"],
    description: "荷蘭RVO Ramsar 濕地 43 處、537 塊面", processing: "© RVO — Wetlands (Ramsar)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlBathingSites: { theme: "觀光", group: "玩・自然", zh: "游泳水域", alt: "Bathing Sites", icon: Waves, topics: ["荷蘭", "游泳", "戲水", "海灘"],
    description: "荷蘭省與國管水域的官方游泳地點 739 處（歐盟游泳水指令登記）", processing: "© Provincies／RWS — Zwemwaterlocaties (PDOK INSPIRE AM)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "PDOK provincies zwemwater（CC0 1.0）" },
  nlFisheriesMeasures: { theme: "海洋", group: "漁業", zh: "北海漁業管制區", alt: "North Sea Fisheries Measures", icon: Fish, topics: ["荷蘭", "漁業", "禁漁區", "北海"],
    description: "荷蘭RVO 北海漁業管制區 32 面（禁漁、限網具等）", processing: "© RVO — Visserijmaatregelen Noordzee；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlShellfishPlots: { theme: "海洋", group: "漁業", zh: "貝類養殖地塊", alt: "Shellfish Culture Plots", icon: Shell, topics: ["荷蘭", "養殖", "淡菜", "牡蠣"],
    description: "荷蘭RVO 貝類（淡菜、牡蠣）養殖租用地塊 1,477 塊，多在 Oosterschelde 與 Waddenzee；z8 起", processing: "© RVO — Schelpdierpercelen；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlCoastline: { theme: "海洋", group: "海岸", zh: "基準海岸線", alt: "Basic Coastline", icon: Waves, topics: ["荷蘭", "海岸線", "補沙", "海岸侵蝕"],
    description: "荷蘭Rijkswaterstaat 基準海岸線 18 段：法定的沙灘海岸線位置，海岸後退超過此線就補沙", processing: "© Rijkswaterstaat — Kustlijnzorg Basiskustlijn；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "CC0 1.0（PDOK／資料集頁）" },
  nlMuseums: { theme: "文化", group: "文化設施", zh: "博物館", alt: "Museums", icon: Landmark, topics: ["荷蘭", "博物館"],
    description: "荷蘭RCE「荷蘭博物館」名冊 629 館", processing: "© Rijksdienst voor het Cultureel Erfgoed — Musea in Nederland；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "RCE geodata（Rijksdienst voor het Cultureel Erfgoed，CC0 1.0）" },
  nlMonuments: { theme: "文化", group: "文化資產", zh: "國定古蹟", alt: "National Monuments", icon: Landmark, topics: ["荷蘭", "古蹟", "文化資產", "rijksmonument"],
    description: "荷蘭RCE 國定古蹟（rijksmonument）63,118 筆；z11 起畫點、低縮放熱區", processing: "© Rijksdienst voor het Cultureel Erfgoed — Rijksmonumenten；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "RCE geodata（CC0 1.0）" },
  nlCemeteries: { theme: "宗教", group: "點位", zh: "墓園", alt: "Cemeteries", icon: Church, topics: ["荷蘭", "墓園", "墓地"],
    description: "荷蘭RCE 地景圖集「荷蘭墓園」4,285 處；z9 起；攝影者姓名不輸出", processing: "© Rijksdienst voor het Cultureel Erfgoed — Begraafplaatsen in Nederland；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "RCE geodata（CC0 1.0）" },
  nlPostAtm: { theme: "基礎建設", group: "郵政與便民", zh: "郵局、ATM 與銀行", alt: "Post, ATMs & Banks", icon: Mail, topics: ["荷蘭", "郵局", "ATM", "銀行"],
    description: "荷蘭OpenStreetMap 郵局 483、ATM 4,853、銀行 496（只取點）；PostNL 代辦點多標在商店，覆蓋率依 OSM", processing: "© OpenStreetMap contributors（Geofabrik netherlands-latest.osm.pbf），ODbL 1.0；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "OpenStreetMap ODbL 1.0；衍生資料庫須同條款、顯名 © OpenStreetMap contributors" },
  nlIndustrialFacilities: { theme: "環境氣候", group: "工業污染源", zh: "工業設施", alt: "Industrial Facilities", icon: Factory, topics: ["荷蘭", "工廠", "工業", "INSPIRE"],
    description: "荷蘭Rijkswaterstaat 生產與工業設施（INSPIRE PF）445 處；z8 起；個人商號名稱不顯示", processing: "© Rijkswaterstaat — Productie en industrie (INSPIRE PF)；PDOK／來源 API 擷取，gemeente 歸屬以 BRK 含水域市鎮面空間判定（analytics pipelines/base_map/nl/build_waves.py）", note: "PDOK RWS 生產設施 collection 未讀到授權；依偏好照上" },
  // 補洞（2026-12-15）
  nlOffshoreWind: { theme: "能源", group: "再生能源", zh: "離岸風場", alt: "Offshore Wind Areas", icon: Wind, topics: ["荷蘭", "離岸風電", "風場", "北海", "風能區"],
    description: "荷蘭Rijkswaterstaat 北海離岸風場：風場地塊 24 塊（營運中、開發中、設計階段）與國家劃設風能區 13 塊", processing: "© Rijkswaterstaat — Windenergiegebieden Noordzee（WFS，CC0 1.0）；面積依幾何計算；analytics pipelines/base_map/nl/build_fill.py", note: "CC0 1.0" },
  nlShellfishHabitats: { theme: "海洋", group: "漁業", zh: "貽貝與牡蠣棲地", alt: "Mussel & Oyster Habitats", icon: Shell, topics: ["荷蘭", "貽貝", "牡蠣", "棲地", "採苗"],
    description: "荷蘭RVO 貽貝與牡蠣棲地 671 面與貽貝採苗設施 80 面；多數面積小於 0.1 平方公里，拉遠時以模糊外框標示", processing: "© RVO — Mossel- en oesterhabitats／Mosselzaadinvanginstallaties（PDOK，CC0 1.0）；analytics pipelines/base_map/nl/build_fill.py", note: "CC0 1.0" },
  nlRegionalDikes: { theme: "水資源", group: "水利設施", zh: "區域堤防", alt: "Regional Flood Defences", icon: Waves, topics: ["荷蘭", "堤防", "水利會", "區域堤防", "防洪"],
    description: "荷蘭21 個水利會登記的區域堤防與其他水防設施 24,188 段（不含主要堤防）；各水利會登記詳細度不同，不可跨會比較", processing: "© Het Waterschapshuis — Keringen IMWA（PDOK hwh，CC0 1.0）；排除 primair 與已移除；analytics pipelines/base_map/nl/build_fill.py", note: "CC0 1.0" },
  nlWaterStations: { theme: "水資源", group: "水文測站", zh: "水文水質測站", alt: "Hydrology & Water-Quality Stations", icon: Gauge, topics: ["荷蘭", "測站", "水質", "水位", "Waterinfo"],
    description: "荷蘭Rijkswaterstaat Waterinfo 測站目錄 2,489 點（水質、水位流量、波浪、氣象、底泥）；只有位置與量測項目，沒有即時值；授權未明示", processing: "© Rijkswaterstaat — Waterwebservices DD-API 2.0 目錄；analytics pipelines/base_map/nl/build_fill.py", note: "授權未明示" },
  nlBrabantFaults: { theme: "災害", group: "斷層", zh: "北布拉邦周邊斷層", alt: "Noord-Brabant Faults", icon: GitBranch, topics: ["荷蘭", "斷層", "北布拉邦", "TNO", "地質"],
    description: "荷蘭北布拉邦省發布的斷層線 268 條（深層、淺層、其他），範圍含林堡等鄰近地區；分類只依深淺，沒有活動性欄位", processing: "© Provincie Noord-Brabant／TNO 2020（CC0 1.0）；EPSG:28992 轉 WGS84；analytics pipelines/base_map/nl/build_fill.py", note: "CC0 1.0" },
  nlNavMarks: { theme: "交通", group: "航道", zh: "官方航標", alt: "Official Navigation Marks", icon: Ship, topics: ["荷蘭", "航標", "浮標", "航道", "Rijkswaterstaat"],
    description: "荷蘭Rijkswaterstaat 官方航標：浮標 10,065、固定標 8,292（含北海航道）；不可用於航行", processing: "© Rijkswaterstaat — Vaarwegmarkeringen Nederland（PDOK，CC0 1.0）；analytics pipelines/base_map/nl/build_fill.py", note: "CC0 1.0" },
  nlLighthouses: { theme: "交通", group: "航道", zh: "燈塔", alt: "Lighthouses", icon: LampWallDown, topics: ["荷蘭", "燈塔", "OSM", "航標"],
    description: "荷蘭OpenStreetMap 志工標註的燈塔 78 處；非官方，不可用於航行", processing: "© OpenStreetMap contributors（Overpass 鏡像 2026-12-14），ODbL 1.0；150 m 內合併；analytics pipelines/base_map/nl/build_fill.py", note: "ODbL 1.0" },
  nlFerryRoutes: { theme: "交通", group: "航道", zh: "渡輪航線", alt: "Ferry Routes", icon: Ship, topics: ["荷蘭", "渡輪", "航線", "OSM"],
    description: "荷蘭OpenStreetMap 渡輪航線 558 條（往返合併；跨國航線整條保留）；覆蓋依 OSM 社群", processing: "© OpenStreetMap contributors（Overpass 鏡像 2026-12-14），ODbL 1.0；analytics pipelines/base_map/nl/build_fill.py", note: "ODbL 1.0" },
};

const NL_DATA_MANIFEST_ENTRIES = Object.fromEntries(NL_DATA_SPECS.map((spec) => {
  const m = NL_DATA_ENTRY_META[spec.key];
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "NL", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（荷蘭規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<NlDataKey, LayerManifestEntry>;


export const NL_PACK_MANIFEST = {
  // 🇳🇱 荷蘭 Netherlands（2026-12-01 第 0–13 波 38 層；全部由 NL_DATA_MANIFEST_ENTRIES 派生）
  ...NL_DATA_MANIFEST_ENTRIES,
  // <codemod:append NL_PACK_MANIFEST>
} satisfies Record<NlDataKey, LayerManifestEntry>;
