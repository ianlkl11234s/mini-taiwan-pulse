// 印度國家包：manifest.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InDataKey, InLayerKey, InRasterKey } from "./keys";
import { IN_RASTER_SPECS } from "./inRaster";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { IN_DATA_SPECS } from "./inDataLayers";
import { Activity, Atom, Baby, Bird, Building2, Bus, Cable, Castle, Church, Clapperboard, Droplet, Droplets, Dumbbell, Factory, FerrisWheel, Fish, Flame, Flower, Footprints, Fuel, GlassWater, Hospital, Landmark, Layers, Library, Mail, Map, MapPin, Mountain, PawPrint, Percent, Pickaxe, Plane, Recycle, Route, Scale, School, Shield, ShieldAlert, Signpost, SquareParking, Stamp, Store, Tent, Thermometer, Tractor, TrafficCone, TrainFront, TramFront, Trash2, TreePine, Trees, TriangleAlert, Users, Utensils, Waves, Waypoints, type LucideIcon } from "lucide-react";

/** 印度第 0–4 波向量層：規格在 inDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明另寫一句。 */
const IN_DATA_ENTRY_META: Record<InDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; desc: string }> = {
  inAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界（邦、縣）", alt: "Administrative Boundaries", icon: Map, topics: ["印度", "行政區", "邊界", "邦", "縣"], desc: "印度 36 個邦與中央直轄區、734 縣（2021 年版）的行政界線，依實際管轄繪製" },
  inPopulation: { theme: "人口社經", group: "人口分布", zh: "人口分布（六角格推估）", alt: "Population Grid (estimate)", icon: Users, topics: ["印度", "人口", "人口密度", "Kontur"], desc: "印度人口分布六角格，推估值，不是普查" },
  inPopulationDistrict: { theme: "人口社經", group: "人口分布", zh: "縣人口密度（推估）", alt: "District Population Density (estimate)", icon: Users, topics: ["印度", "人口", "人口密度", "縣"], desc: "印度各縣人口密度，推估值，不是普查" },
  inStations: { theme: "交通", group: "鐵路", zh: "鐵路車站", alt: "Railway Stations", icon: TrainFront, topics: ["印度", "鐵路", "車站", "火車站"], desc: "印度鐵路車站與招呼站位置" },
  inRailways: { theme: "交通", group: "鐵路", zh: "鐵路路線", alt: "Railways", icon: Route, topics: ["印度", "鐵路", "軌距", "電氣化"], desc: "印度鐵路與窄軌鐵路路線" },
  inUrbanRail: { theme: "交通", group: "捷運", zh: "捷運車站與出入口", alt: "Metro Stations & Entrances", icon: TramFront, topics: ["印度", "捷運", "地鐵", "輕軌"], desc: "印度捷運與輕軌車站、地鐵出入口" },
  inBusStops: { theme: "交通", group: "公車", zh: "公車站", alt: "Bus Stops", icon: Bus, topics: ["印度", "公車", "公車站牌", "轉運站"], desc: "印度公車站牌與轉運站，涵蓋很不完整" },
  inMajorRoads: { theme: "交通", group: "公路", zh: "高速公路與國道", alt: "Motorways & Trunk Roads", icon: Waypoints, topics: ["印度", "高速公路", "國道", "道路"], desc: "印度高速公路與國道級幹道" },
  inAirports: { theme: "交通", group: "機場", zh: "機場與直升機坪", alt: "Airports & Heliports", icon: Plane, topics: ["印度", "機場", "直升機坪", "航空"], desc: "印度機場、跑道與直升機坪" },
  inPowerPlants: { theme: "能源", group: "電廠", zh: "電廠", alt: "Power Plants", icon: Factory, topics: ["印度", "電廠", "再生能源", "燃煤", "太陽能"], desc: "印度 1 MW 以上併網電廠，依燃料分類，資料停在 2021 年" },
  inPowerGrid: { theme: "能源", group: "電網", zh: "輸電線與變電所", alt: "Power Lines & Substations", icon: Cable, topics: ["印度", "電網", "輸電線", "變電所"], desc: "印度輸電線與變電所，依電壓分類" },
  inFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["印度", "加油站", "油品"], desc: "印度加油站，依品牌分類" },
  inOilGas: { theme: "能源", group: "油氣", zh: "油氣管線與設施", alt: "Oil & Gas Assets", icon: Flame, topics: ["印度", "油氣", "管線", "煉油廠"], desc: "印度油氣管線與設施，資料稀疏" },
  inPlaces: { theme: "底圖", group: "地名", zh: "地名（首都到村落）", alt: "Place Names", icon: MapPin, topics: ["印度", "地名", "城市", "村落"], desc: "印度首都、城市、市鎮與村落地名" },
  inSubdistricts: { theme: "底圖", group: "行政邊界", zh: "次縣界", alt: "Sub-district Boundaries", icon: Map, topics: ["印度", "行政區", "次縣"], desc: "印度縣以下一級行政區界，2018 年版" },
  inBuiltSurface: { theme: "人口社經", group: "建物", zh: "建成地表（推估）", alt: "Built-up Surface (estimate)", icon: Building2, topics: ["印度", "建物", "都市化"], desc: "印度建物占地比例六角格，2025 年推估" },
  inPoverty: { theme: "人口社經", group: "貧窮", zh: "邦級貧窮指數", alt: "State Poverty Index", icon: Percent, topics: ["印度", "貧窮", "多面向貧窮"], desc: "印度各邦多面向貧窮指數，2019–21 年調查" },
  inConstituencies: { theme: "人口社經", group: "選區", zh: "國會選區", alt: "Parliamentary Constituencies", icon: Landmark, topics: ["印度", "選舉", "選區", "國會"], desc: "印度 2019 年國會選舉 543 個選區" },
  inBridges: { theme: "交通", group: "橋梁與隧道", zh: "橋梁", alt: "Bridges", icon: Waypoints, topics: ["印度", "橋梁", "高架橋"], desc: "印度橋梁路段，拉遠時為六角格彙總" },
  inTunnels: { theme: "交通", group: "橋梁與隧道", zh: "隧道", alt: "Tunnels", icon: Route, topics: ["印度", "隧道"], desc: "印度道路、鐵道與人行隧道" },
  inTrafficSignals: { theme: "交通", group: "道路設施", zh: "交通號誌", alt: "Traffic Signals", icon: TrafficCone, topics: ["印度", "號誌", "紅綠燈"], desc: "印度交通號誌位置" },
  inRoadFacilities: { theme: "交通", group: "道路設施", zh: "平交道、服務區與測速照相", alt: "Road Facilities", icon: Signpost, topics: ["印度", "平交道", "服務區", "測速照相"], desc: "印度平交道、服務區、休息區、測速照相與計程車招呼站" },
  inTollPlazas: { theme: "交通", group: "道路設施", zh: "收費站", alt: "Toll Plazas", icon: Signpost, topics: ["印度", "收費站", "高速公路"], desc: "印度道路收費站與電子收費門架" },
  inParking: { theme: "交通", group: "停車", zh: "停車場", alt: "Car Parks", icon: SquareParking, topics: ["印度", "停車場"], desc: "印度停車場位置" },
  inIndustrial: { theme: "基礎建設", group: "工業", zh: "工業用地與工廠", alt: "Industrial Sites", icon: Factory, topics: ["印度", "工業區", "工廠"], desc: "印度工業用地與工廠" },
  inMaritime: { theme: "海洋", group: "海域", zh: "領海與經濟海域", alt: "Territorial Sea & EEZ", icon: Waves, topics: ["印度", "海域", "領海", "經濟海域"], desc: "印度領海與專屬經濟海域範圍，不代表任何立場" },
  inGroundwater: { theme: "水資源", group: "觀測站", zh: "地下水位觀測井", alt: "Groundwater Wells", icon: Droplet, topics: ["印度", "地下水", "水位"], desc: "印度地下水觀測井最新一筆水位，多數停在 2021 年" },
  inRivers: { theme: "水資源", group: "河川", zh: "河網", alt: "River Network", icon: Waves, topics: ["印度", "河川", "流域"], desc: "印度依地形推算的河網，依集水面積分級" },
  inWatersheds: { theme: "水資源", group: "流域", zh: "流域界", alt: "Watersheds", icon: Map, topics: ["印度", "流域"], desc: "印度第 6 級流域界" },
  inWaterFacilities: { theme: "水資源", group: "水利設施", zh: "自來水設施", alt: "Water Facilities", icon: Droplet, topics: ["印度", "自來水", "水塔", "淨水廠"], desc: "印度水塔、淨水廠與抽水站" },
  inDams: { theme: "水資源", group: "水壩與水庫", zh: "水壩與攔河設施", alt: "Dams & Barriers", icon: Waves, topics: ["印度", "水壩", "攔河堰"], desc: "印度水壩與攔河設施，2021 年版" },
  inEarthquakes: { theme: "災害", group: "地震", zh: "歷史地震", alt: "Earthquakes", icon: Activity, topics: ["印度", "地震"], desc: "印度規模 4 以上地震，1905 年起" },
  inDrought: { theme: "環境氣候", group: "氣象", zh: "乾旱指數（2024 年 12 月）", alt: "Drought Index", icon: Droplet, topics: ["印度", "乾旱", "氣候"], desc: "印度 2024 年 12 月的三個月乾旱指數網格，不是現況" },
  inWeatherStations: { theme: "環境氣候", group: "氣象", zh: "氣象測站", alt: "Weather Stations", icon: Thermometer, topics: ["印度", "氣象站"], desc: "印度氣象測站位置與紀錄起訖" },
  inPollution: { theme: "環境氣候", group: "排放", zh: "PM2.5 排放點源（推估）", alt: "PM2.5 Sources (estimate)", icon: Factory, topics: ["印度", "空氣污染", "排放"], desc: "Climate TRACE 推估的 2025 年 PM2.5 排放點源，不是實測" },
  inWasteFacilities: { theme: "廢棄物", group: "回收與廢棄物", zh: "廢棄物處理廠與舊傾倒場", alt: "Waste Plants & Dumpsites", icon: Recycle, topics: ["印度", "廢棄物", "垃圾場", "堆肥"], desc: "印度都市固體廢棄物處理廠與舊傾倒場，部分邦" },
  inWasteDropoff: { theme: "廢棄物", group: "回收與廢棄物", zh: "回收與垃圾投放點", alt: "Recycling & Disposal Points", icon: Trash2, topics: ["印度", "資源回收", "垃圾"], desc: "印度資源回收點與垃圾投放點" },
  inSewage: { theme: "水資源", group: "水利設施", zh: "污水與糞泥處理廠", alt: "Sewage Treatment Plants", icon: Droplet, topics: ["印度", "污水處理"], desc: "印度都市污水與糞泥處理廠，部分邦" },
  inSeaLevel: { theme: "海洋", group: "海域", zh: "海平面測站", alt: "Sea Level Stations", icon: Waves, topics: ["印度", "潮位", "海平面"], desc: "印度海平面與驗潮站位置，沒有水位值" },
  inNuclear: { theme: "能源", group: "電廠", zh: "核電廠址", alt: "Nuclear Power Sites", icon: Atom, topics: ["印度", "核電"], desc: "印度核電廠址（含興建、規劃與取消），2022 年版" },
  inCoalMines: { theme: "基礎建設", group: "礦業", zh: "煤礦", alt: "Coal Mines", icon: Pickaxe, topics: ["印度", "煤礦", "礦業"], desc: "印度煤礦採掘面與井口（OSM 標註）" },
  inFireStations: { theme: "執法治安", group: "消防", zh: "消防站與消防栓", alt: "Fire Stations & Hydrants", icon: Flame, topics: ["印度", "消防"], desc: "印度消防站與消防栓位置" },
  inPolice: { theme: "執法治安", group: "警政", zh: "警察局與崗哨", alt: "Police Stations", icon: Shield, topics: ["印度", "警察"], desc: "印度警察局與崗哨位置" },
  inJustice: { theme: "執法治安", group: "司法矯正", zh: "法院與監獄", alt: "Courts & Prisons", icon: Scale, topics: ["印度", "法院", "監獄"], desc: "印度法院與監獄位置" },
  inCrime: { theme: "執法治安", group: "犯罪", zh: "縣刑案件數（2016）", alt: "District Crime Counts", icon: ShieldAlert, topics: ["印度", "治安", "犯罪"], desc: "印度各縣 2016 年刑法案件通報件數，不是發生率" },
  inBorderControl: { theme: "執法治安", group: "邊境", zh: "邊境檢查與海關", alt: "Border & Customs Posts", icon: Stamp, topics: ["印度", "邊境", "海關"], desc: "印度邊境檢查站、海關與移民機關" },
  inRoadAccidents: { theme: "交通", group: "公路", zh: "邦道路事故死亡", alt: "Road Accident Deaths by State", icon: Activity, topics: ["印度", "交通事故"], desc: "印度各邦道路事故死傷，最新 2024 年" },
  inForestPoints: { theme: "自然保育", group: "林地", zh: "營地、山屋與指路牌", alt: "Camps, Huts & Guideposts", icon: Tent, topics: ["印度", "露營", "山屋"], desc: "印度營地、山屋、指路牌與巡護站" },
  inProtectedAreas: { theme: "自然保育", group: "保護區", zh: "保護區與保留林", alt: "Protected Areas", icon: Trees, topics: ["印度", "保護區", "國家公園", "老虎"], desc: "印度保護區與保留林（OSM 繪製，不是官方範圍）" },
  inWetlands: { theme: "自然保育", group: "濕地", zh: "濕地", alt: "Wetlands", icon: Waves, topics: ["印度", "濕地", "紅樹林"], desc: "印度濕地（OSM 繪製，不是官方名錄）" },
  inSpeciesRecords: { theme: "自然保育", group: "物種", zh: "物種紀錄密度", alt: "Species Record Density", icon: Bird, topics: ["印度", "物種", "生物多樣性"], desc: "印度 GBIF 物種出現紀錄筆數六角格，反映調查多寡" },
  inTrails: { theme: "運動休閒", group: "步道", zh: "步道與健行路線", alt: "Trails & Hiking Routes", icon: Footprints, topics: ["印度", "步道", "健行"], desc: "印度步道與健行路線" },
  inMandiMarkets: { theme: "農業", group: "市場與設施", zh: "農產批發市場（mandi）", alt: "Produce Markets", icon: Store, topics: ["印度", "市場", "農產"], desc: "印度 APMC 農產市場與 WFP 價格監測市場位置，不含價格" },
  inAquaculture: { theme: "農業", group: "養殖", zh: "養殖池聚落（衛星判釋）", alt: "Aquaculture Ponds", icon: Fish, topics: ["印度", "養殖", "魚塭"], desc: "印度 2020 年衛星判釋的養殖池聚落" },
  inFarmTracks: { theme: "農業", group: "農地與農路", zh: "農路與產業道路", alt: "Farm Tracks", icon: Tractor, topics: ["印度", "農路", "產業道路"], desc: "印度農路與產業道路（OSM 繪製）" },
  inVetPet: { theme: "農業", group: "獸醫", zh: "獸醫與寵物店", alt: "Vets & Pet Shops", icon: PawPrint, topics: ["印度", "獸醫", "寵物"], desc: "印度獸醫院、獸醫站與寵物店" },
  inIrrigationCanals: { theme: "水資源", group: "灌溉", zh: "灌溉渠道", alt: "Irrigation Canals", icon: Droplets, topics: ["印度", "灌溉", "渠道"], desc: "印度灌溉渠與用途未標示的渠道" },
  inPostal: { theme: "基礎建設", group: "郵政與便民", zh: "郵局與郵筒", alt: "Post Offices & Boxes", icon: Mail, topics: ["印度", "郵局"], desc: "印度郵局與郵筒位置" },
  inPublicAmenities: { theme: "基礎建設", group: "公共生活", zh: "公廁與飲水點", alt: "Toilets & Drinking Water", icon: GlassWater, topics: ["印度", "公廁", "飲水"], desc: "印度公廁與飲水點" },
  inFinancial: { theme: "基礎建設", group: "金融據點", zh: "銀行與 ATM", alt: "Banks & ATMs", icon: Landmark, topics: ["印度", "銀行", "ATM"], desc: "印度銀行與 ATM，拉遠為六角格筆數" },
  inWorship: { theme: "宗教", group: "宗教場所", zh: "宗教場所", alt: "Places of Worship", icon: Church, topics: ["印度", "宗教", "寺廟"], desc: "印度宗教場所，依地圖標籤分類" },
  inFuneral: { theme: "殯葬", group: "殯葬設施", zh: "墓地與火葬場", alt: "Cemeteries & Crematoria", icon: Flower, topics: ["印度", "墓地", "火葬"], desc: "印度墓地、火葬場與殯葬服務" },
  inCultureFacilities: { theme: "文化", group: "文化設施", zh: "圖書館、社區中心與博物館", alt: "Libraries & Museums", icon: Library, topics: ["印度", "圖書館", "博物館"], desc: "印度圖書館、社區中心、博物館與美術館" },
  inArtVenues: { theme: "文化", group: "文化場館", zh: "電影院與劇院", alt: "Cinemas & Theatres", icon: Clapperboard, topics: ["印度", "電影院", "劇院"], desc: "印度電影院、劇院與藝文中心" },
  inHeritage: { theme: "文化", group: "古蹟遺址", zh: "堡壘、遺址與紀念物", alt: "Forts & Historic Sites", icon: Castle, topics: ["印度", "古蹟", "堡壘"], desc: "印度堡壘、遺址與紀念物（OSM 繪製，不是官方名冊）" },
  inNatureSpots: { theme: "觀光", group: "自然景點", zh: "瀑布、觀景點與洞穴", alt: "Waterfalls & Viewpoints", icon: Mountain, topics: ["印度", "瀑布", "觀景點"], desc: "印度瀑布、觀景點、洞穴與溫泉" },
  inAttractions: { theme: "觀光", group: "景點", zh: "景點、動物園與遊樂園", alt: "Attractions & Zoos", icon: FerrisWheel, topics: ["印度", "景點", "動物園"], desc: "印度景點、水族館、遊樂園與動物園" },
  inLodgingFood: { theme: "觀光", group: "住宿", zh: "住宿與餐飲", alt: "Lodging & Food", icon: Utensils, topics: ["印度", "旅館", "餐廳"], desc: "印度住宿與餐飲店家，拉遠為六角格筆數" },
  inSchools: { theme: "教育", group: "學校", zh: "學校與大學", alt: "Schools & Universities", icon: School, topics: ["印度", "學校", "大學"], desc: "印度學校、學院與大學，拉遠為六角格筆數" },
  inChildcare: { theme: "教育", group: "幼兒", zh: "托育與幼兒園", alt: "Childcare & Kindergartens", icon: Baby, topics: ["印度", "托育", "幼兒園"], desc: "印度托育、幼兒園與社會照顧機構" },
  inHealth: { theme: "醫療", group: "醫療院所", zh: "醫院、診所與藥局", alt: "Hospitals & Clinics", icon: Hospital, topics: ["印度", "醫院", "診所", "藥局"], desc: "印度醫院、衛生中心、診所與藥局" },
  inSports: { theme: "運動休閒", group: "運動場館", zh: "球場、泳池與健身房", alt: "Sports Venues", icon: Dumbbell, topics: ["印度", "運動", "球場"], desc: "印度球場、泳池、健身房與體育場" },
  inParks: { theme: "運動休閒", group: "公園", zh: "公園與遊戲場", alt: "Parks & Playgrounds", icon: TreePine, topics: ["印度", "公園", "遊戲場"], desc: "印度公園、遊戲場與花園" },
  inWaterRecreation: { theme: "運動休閒", group: "水域遊憩", zh: "海灘與水上樂園", alt: "Beaches & Water Parks", icon: Waves, topics: ["印度", "海灘", "戲水"], desc: "印度海灘、水上樂園與游泳點" },
};

const IN_DATA_MANIFEST_ENTRIES = Object.fromEntries(IN_DATA_SPECS.map((spec) => {
  const m = IN_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "IN", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/in；行政歸屬以行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（印度規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc,
    topics: m.topics,
  }];
})) as Record<InDataKey, LayerManifestEntry>;

/** 印度 raster 2 層：PNG PMTiles，無 feature 屬性與 popup。 */
const IN_RASTER_META: Record<InRasterKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; datasets: string[]; topics: string[]; description: string; processing: string; note: string }> = {
  inTerrain: { theme: "底圖", group: "地形", zh: "地形（標高與陰影）", alt: "Terrain", icon: Mountain, datasets: ["in_terrain_relief", "in_terrain_hillshade"], topics: ["印度", "底圖", "地形", "標高", "Copernicus DEM"],
    description: "印度色別標高疊山體陰影（Copernicus DEM，約 90 m）", processing: "Copernicus DEM GLO-90 → color-relief／hillshade → 國界面裁切 → PNG raster PMTiles；analytics pipelines/base_map/in", note: "Copernicus DEM（免費開放，要署名）；沒有 feature 屬性與 popup" },
  inLandslide: { theme: "災害", group: "崩塌", zh: "崩塌敏感度（模型推估）", alt: "Landslide Susceptibility", icon: TriangleAlert, datasets: ["in_landslide"], topics: ["印度", "崩塌", "山崩", "災害"],
    description: "印度崩塌敏感度五級，模型推估，不是實際崩塌紀錄", processing: "ILSM（IIT Delhi，Zenodo 10085272）→ 五級著色 → PNG raster PMTiles；analytics pipelines/base_map/in", note: "CC BY 4.0；沒有 feature 屬性與 popup" },
  inMarineHeat: { theme: "海洋", group: "海域", zh: "海溫熱壓（2025 最大值）", alt: "Marine Heat Stress", icon: Thermometer, datasets: ["in_marine_heat"], topics: ["印度", "海溫", "珊瑚白化"],
    description: "印度海域 2025 年最大海溫熱壓（NOAA Coral Reef Watch）", processing: "NOAA CRW 年度最大 DHW → 五級著色 → 印度專屬經濟海域裁切 → PNG raster PMTiles；analytics pipelines/base_map/in", note: "NOAA 公開資料（要引用）；沒有 feature 屬性與 popup" },
  inSoil: { theme: "農業", group: "土壤", zh: "表土 pH 與有機碳（模型推估）", alt: "Topsoil pH & Organic Carbon", icon: Layers, datasets: ["in_soil_ph", "in_soil_soc"], topics: ["印度", "土壤", "pH", "有機碳"],
    description: "印度表土酸鹼值與有機碳（SoilGrids 2.0 模型推估，可切換）", processing: "SoilGrids 0–5 cm 1 km → 各五級著色 → PNG raster PMTiles；analytics pipelines/base_map/in", note: "CC BY 4.0；沒有 feature 屬性與 popup" },
};

const IN_RASTER_MANIFEST_ENTRIES = Object.fromEntries(IN_RASTER_SPECS.map((spec) => {
  const m = IN_RASTER_META[spec.key];
  return [spec.key, {
    key: spec.key,
    country: "IN", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.steps[spec.steps.length - 2]!.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: m.datasets.map((datasetId) => ({ datasetId, confidence: "HIGH" as const })), processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `useInRasterTile 自建 mapbox-pmtiles raster source；minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`, staticAssets: spec.tiles.map((t) => `./world/${t.file}`) },
    legend: spec.key,
    popup: null,
    params: spec.altSteps ? { count: 2, kinds: ["select", "slider"] } : { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<InRasterKey, LayerManifestEntry>;

export const IN_PACK_MANIFEST = {
  // 🇮🇳 印度 India（第 0–12 波）
  ...IN_DATA_MANIFEST_ENTRIES,
  ...IN_RASTER_MANIFEST_ENTRIES,
  // <codemod:append IN_PACK_MANIFEST>
} satisfies Record<InLayerKey, LayerManifestEntry>;
