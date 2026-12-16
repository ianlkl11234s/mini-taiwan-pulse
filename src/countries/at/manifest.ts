// 奧地利國家包：manifest.ts（2026-12-05；比照盧森堡、法國國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { AtDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { AT_DATA_SPECS, phText } from "./atDataLayers";
import { Baby, Bird, Bus, Cable, CableCar, Castle, Church, CloudSun, Cross, Droplet, Droplets, Factory, Flame, Fuel, Gauge, GlassWater, Hospital, Landmark, Map, MapPin, Mountain, Plane, PlugZap, RadioTower, Recycle, Route, Scale, School, Shield, ShieldCheck, Siren, Snowflake, SquareParking, Tent, TrainTrack, TreeDeciduous, TreePine, Trees, Trophy, Users, Waves, Wind, Zap, type LucideIcon } from "lucide-react";

/** 奧地利第 1–5 波 50 層（2026-12-05）：規格在 atDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：9 邦、2,092 市鎮。 */
const AT_DATA_ENTRY_META: Record<AtDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  atAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["奧地利", "行政區", "邊界", "邦", "Bundesland", "Bezirk", "Gemeinde"] },
  atPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度與社經", alt: "Population Density", icon: Users, topics: ["奧地利", "人口", "人口密度", "失業率", "Statistik Austria"] },
  atFunctionalDistricts: { theme: "底圖", group: "行政邊界", zh: "法院與就業服務轄區", alt: "Court & Labour-market Districts", icon: Scale, topics: ["奧地利", "轄區", "法院", "就業服務", "AMS"] },
  atPlaces: { theme: "底圖", group: "地名", zh: "聚落", alt: "Localities", icon: MapPin, topics: ["奧地利", "聚落", "村落", "地名", "Ortschaft"] },
  atWienTransitStops: { theme: "交通", group: "公車", zh: "維也納大眾運輸站點", alt: "Vienna Transit Stops", icon: Bus, topics: ["奧地利", "維也納", "地鐵", "電車", "公車", "Wiener Linien"] },
  atTransitStopsOsm: { theme: "交通", group: "公車", zh: "大眾運輸站點（OSM）", alt: "Public Transport Stops (OSM)", icon: Bus, topics: ["奧地利", "公車站", "電車", "火車站", "OSM"] },
  atRailways: { theme: "交通", group: "鐵路", zh: "鐵路與車站", alt: "Railways & Stations", icon: TrainTrack, topics: ["奧地利", "鐵路", "火車站", "ÖBB", "齒軌"] },
  atTransportHubs: { theme: "交通", group: "機場與港口", zh: "機場、直升機場與碼頭", alt: "Airports, Heliports & Landings", icon: Plane, topics: ["奧地利", "機場", "直升機場", "碼頭", "渡輪"] },
  atMotorways: { theme: "交通", group: "道路", zh: "高速公路與服務區", alt: "Motorways & Service Areas", icon: Route, topics: ["奧地利", "高速公路", "快速道路", "收費站", "服務區", "Autobahn"] },
  atParking: { theme: "交通", group: "停車", zh: "停車場", alt: "Car Parks", icon: SquareParking, topics: ["奧地利", "停車場"] },
  atWienParkingCharging: { theme: "交通", group: "停車", zh: "維也納停車庫與充電樁", alt: "Vienna Garages & Chargers", icon: PlugZap, topics: ["奧地利", "維也納", "停車", "充電樁", "電動車"] },
  atFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["奧地利", "加油站"] },
  atPowerPlants: { theme: "能源", group: "發電", zh: "發電廠與變電所", alt: "Power Plants & Substations", icon: Factory, topics: ["奧地利", "發電廠", "水力", "太陽光電", "變電所"] },
  atPowerPlantsJrc: { theme: "能源", group: "發電", zh: "大型電廠機組（JRC）", alt: "Large Power Units (JRC)", icon: Zap, topics: ["奧地利", "電廠", "抽蓄", "天然氣", "JRC"] },
  atWindTurbines: { theme: "能源", group: "再生能源", zh: "風機", alt: "Wind Turbines", icon: Wind, topics: ["奧地利", "風機", "風電", "再生能源"] },
  atNoeWindPermits: { theme: "能源", group: "再生能源", zh: "下奧地利風機許可", alt: "Lower Austria Wind Permits", icon: Wind, topics: ["奧地利", "風機", "許可", "下奧地利", "Niederösterreich"] },
  atPowerGridOsm: { theme: "能源", group: "電網", zh: "輸電線與變電所（OSM）", alt: "Power Grid (OSM)", icon: Cable, topics: ["奧地利", "輸電線", "變電所", "電網", "OSM"] },
  atPipelinesOsm: { theme: "能源", group: "油氣", zh: "管線（OSM）", alt: "Pipelines (OSM)", icon: Flame, topics: ["奧地利", "天然氣", "管線", "輸油管", "OSM"] },
  atIndustrialSites: { theme: "基礎建設", group: "工業用地", zh: "工業與公用設施用地", alt: "Industrial & Utility Sites", icon: Factory, topics: ["奧地利", "採礦", "砂石場", "污水廠", "工業"] },
  atBathingWaters: { theme: "水資源", group: "水質與污水", zh: "浴場水質", alt: "Bathing Water Quality", icon: Waves, topics: ["奧地利", "浴場", "湖泊", "水質", "AGES"] },
  atHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrological Stations", icon: Gauge, topics: ["奧地利", "水位", "流量", "地下水", "雨量", "測站"] },
  atWaterQualityStations: { theme: "水資源", group: "水質與污水", zh: "水質監測點", alt: "Water-quality Monitoring", icon: Droplets, topics: ["奧地利", "水質", "監測", "GZÜV"] },
  atWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Recycle, topics: ["奧地利", "污水處理廠", "下水道"] },
  atRiverBarriers: { theme: "水資源", group: "水利設施", zh: "河川橫向構造物", alt: "River Barriers", icon: Waves, topics: ["奧地利", "攔河堰", "魚道", "防洪", "水利"] },
  atWaterProtection: { theme: "水資源", group: "水源保護", zh: "水源保護區", alt: "Water Protection Areas", icon: ShieldCheck, topics: ["奧地利", "水源保護", "飲用水", "取水"] },
  atRiverNetwork: { theme: "水資源", group: "河川", zh: "河川", alt: "River Network", icon: Waves, topics: ["奧地利", "河川", "多瑙河", "溪流"] },
  atWaterworksOsm: { theme: "水資源", group: "自來水", zh: "供水設施（OSM）", alt: "Waterworks (OSM)", icon: Droplet, topics: ["奧地利", "自來水", "水塔", "淨水場", "OSM"] },
  atMassMovements: { theme: "災害", group: "坡地災害", zh: "崩塌事件", alt: "Mass Movements", icon: Mountain, topics: ["奧地利", "山崩", "地滑", "落石", "GeoSphere"] },
  atWlvEvents: { theme: "災害", group: "坡地災害", zh: "溪流與雪崩災害事件", alt: "Torrent & Avalanche Events", icon: Snowflake, topics: ["奧地利", "雪崩", "土石流", "溪流", "WLV"] },
  atWienSirens: { theme: "災害", group: "警報", zh: "維也納民防警報器", alt: "Vienna Sirens", icon: Siren, topics: ["奧地利", "維也納", "警報器", "民防"] },
  atMountainHuts: { theme: "觀光", group: "山屋", zh: "山屋", alt: "Mountain Huts", icon: Tent, topics: ["奧地利", "山屋", "登山", "阿爾卑斯"] },
  atAerialways: { theme: "觀光", group: "纜車", zh: "纜車與滑雪纜索", alt: "Aerial Lifts", icon: CableCar, topics: ["奧地利", "纜車", "滑雪", "吊椅"] },
  atTransmitters: { theme: "基礎建設", group: "通訊", zh: "發射站與通訊塔", alt: "Transmitters & Masts", icon: RadioTower, topics: ["奧地利", "發射站", "通訊塔", "電台"] },
  atWeatherStations: { theme: "環境氣候", group: "氣象站", zh: "自動氣象站", alt: "Weather Stations", icon: CloudSun, topics: ["奧地利", "氣象站", "TAWES", "GeoSphere"] },
  atProtectedAreas: { theme: "自然保育", group: "保護區", zh: "保護區", alt: "Protected Areas", icon: Trees, topics: ["奧地利", "國家公園", "自然保護區", "Natura 2000", "景觀保護"] },
  atRamsar: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Sites", icon: Bird, topics: ["奧地利", "濕地", "Ramsar"] },
  atBannwald: { theme: "自然保育", group: "保安林", zh: "保安林", alt: "Protection Forests", icon: TreePine, topics: ["奧地利", "保安林", "Bannwald", "森林"] },
  atNaturalMonuments: { theme: "自然保育", group: "自然紀念物", zh: "自然紀念物", alt: "Natural Monuments", icon: TreeDeciduous, topics: ["奧地利", "自然紀念物", "老樹", "世界遺產"] },
  atSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["奧地利", "學校", "小學", "中學", "Gymnasium"] },
  atWienKindergartens: { theme: "教育", group: "幼兒園", zh: "維也納幼兒園", alt: "Vienna Kindergartens", icon: Baby, topics: ["奧地利", "維也納", "幼兒園", "托育"] },
  atHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫療院所與藥局", alt: "Hospitals, Clinics & Pharmacies", icon: Hospital, topics: ["奧地利", "醫院", "診所", "藥局"] },
  atFireStations: { theme: "執法治安", group: "消防", zh: "消防隊與救護站", alt: "Fire & Ambulance Stations", icon: Siren, topics: ["奧地利", "消防", "救護", "紅十字會"] },
  atPolice: { theme: "執法治安", group: "警政", zh: "警察機關", alt: "Police Offices", icon: Shield, topics: ["奧地利", "警察", "警察局"] },
  atReligiousSites: { theme: "文化", group: "宗教", zh: "教堂與禮拜堂", alt: "Churches & Chapels", icon: Church, topics: ["奧地利", "教堂", "禮拜堂", "修道院"] },
  atCastlesHeritage: { theme: "文化", group: "古蹟", zh: "城堡與遺跡", alt: "Castles & Ruins", icon: Castle, topics: ["奧地利", "城堡", "宮殿", "遺跡"] },
  atWienCulture: { theme: "文化", group: "博物館", zh: "維也納博物館與圖書館", alt: "Vienna Museums & Libraries", icon: Landmark, topics: ["奧地利", "維也納", "博物館", "圖書館"] },
  atSportsLeisure: { theme: "運動休閒", group: "運動場館", zh: "運動、游泳與露營", alt: "Sports, Pools & Campsites", icon: Trophy, topics: ["奧地利", "運動場", "游泳池", "動物園", "露營"] },
  atCemeteries: { theme: "殯葬", group: "點位", zh: "墓園", alt: "Cemeteries", icon: Cross, topics: ["奧地利", "墓園", "公墓"] },
  atWienPublicAmenities: { theme: "基礎建設", group: "公共設施", zh: "維也納飲水機、廁所與遊戲場", alt: "Vienna Fountains, Toilets & Playgrounds", icon: GlassWater, topics: ["奧地利", "維也納", "飲水機", "公廁", "遊戲場"] },
  atWlvCatchments: { theme: "災害", group: "坡地災害", zh: "溪流與雪崩集水區", alt: "Torrent & Avalanche Catchments", icon: Mountain, topics: ["奧地利", "集水區", "溪流", "雪崩", "土石流", "WLV"] },
  atMoorInventory: { theme: "自然保育", group: "濕地", zh: "泥炭地名冊", alt: "Mire Inventory", icon: Bird, topics: ["奧地利", "泥炭地", "沼澤", "濕地", "Moor"] },
  atSchutzwaldHint: { theme: "自然保育", group: "保安林", zh: "潛在保安林指示圖", alt: "Protection-forest Hint Map", icon: TreePine, topics: ["奧地利", "保安林", "保護林", "Schutzwald", "森林"] },
  atCultureState: { theme: "文化", group: "博物館", zh: "邦級博物館與圖書館", alt: "State Museums & Libraries", icon: Landmark, topics: ["奧地利", "博物館", "圖書館", "薩爾茲堡", "施泰爾馬克", "福拉爾貝格"] },
  atGeodeticPoints: { theme: "底圖", group: "測量標點", zh: "三角點（BEV 測量標點）", alt: "Triangulation Points (BEV)", icon: MapPin, topics: ["奧地利", "三角點", "測量", "大地控制點", "Festpunkte", "BEV"] },
  atWienWaste: { theme: "廢棄物", group: "回收點", zh: "維也納資源回收點", alt: "Vienna Recycling Points", icon: Recycle, topics: ["奧地利", "維也納", "回收", "垃圾"] },
};

const AT_DATA_MANIFEST_ENTRIES = Object.fromEntries(AT_DATA_SPECS.map((spec) => {
  const m = AT_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "AT", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/at/build_waves.py；Gemeinde 歸屬以 Statistik Austria 市鎮面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（奧地利規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `奧地利${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<AtDataKey, LayerManifestEntry>;


export const AT_PACK_MANIFEST = {
  // 🇦🇹 奧地利 Austria（2026-12-05 第 1–5 波 50 層；全部由 AT_DATA_MANIFEST_ENTRIES 派生）
  ...AT_DATA_MANIFEST_ENTRIES,
  // <codemod:append AT_PACK_MANIFEST>
} satisfies Record<AtDataKey, LayerManifestEntry>;
