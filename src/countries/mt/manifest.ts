// 馬爾他國家包：manifest.ts（2026-12-12；比照丹麥國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MtDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { MT_DATA_SPECS, phText } from "./mtDataLayers";
import { Activity, Anchor, Bug, Building2, Bus, Cable, Droplet, Droplets, Factory, Fish, Flame, Fuel, HeartPulse, Hospital, Layers, Leaf, Lightbulb, Map, MapPin, Mountain, Navigation, Pickaxe, Pill, Plane, Radiation, Radio, Recycle, Route, School, Shell, Shield, ShieldCheck, Ship, Siren, Sun, TreePine, Trees, TriangleAlert, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 馬爾他第 0–8 波 53 層（2026-12-12）：規格在 mtDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：Malta、Gozo、Comino 三島，6 region、68 local council。 */
const MT_DATA_ENTRY_META: Record<MtDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  mtAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["馬爾他", "行政區", "邊界", "local council", "region"] },
  mtPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["馬爾他", "人口", "人口密度", "NSO"] },
  mtPlacenames: { theme: "底圖", group: "地名", zh: "地名（GeoNames）", alt: "Place Names (GeoNames)", icon: MapPin, topics: ["馬爾他", "地名", "聚落", "GeoNames"] },
  mtRoadsOsm: { theme: "交通", group: "公路", zh: "道路網（OSM）", alt: "Roads (OSM)", icon: Route, topics: ["馬爾他", "公路", "道路", "OSM"] },
  mtTransitStopsOsm: { theme: "交通", group: "公車", zh: "公車站與轉運站（OSM）", alt: "Bus Stops (OSM)", icon: Bus, topics: ["馬爾他", "公車", "公車站", "OSM"] },
  mtAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["馬爾他", "機場", "直升機場", "OurAirports"] },
  mtFerryOsm: { theme: "交通", group: "機場與港口", zh: "渡輪航線與碼頭（OSM）", alt: "Ferries (OSM)", icon: Ship, topics: ["馬爾他", "渡輪", "Gozo", "碼頭", "OSM"] },
  mtHubsOsm: { theme: "交通", group: "機場與港口", zh: "遊艇港、燈塔與防波堤（OSM）", alt: "Marinas, Lighthouses & Piers (OSM)", icon: Anchor, topics: ["馬爾他", "遊艇港", "燈塔", "防波堤", "突堤", "OSM"] },
  mtPortsEmodnet: { theme: "交通", group: "機場與港口", zh: "港口", alt: "Ports", icon: Anchor, topics: ["馬爾他", "港口", "EMODnet"] },
  mtSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, topics: ["馬爾他", "學校", "幼兒園", "GISCO"] },
  mtHospitalsOsm: { theme: "醫療", group: "醫療院所", zh: "醫院與診所（OSM）", alt: "Hospitals & Clinics (OSM)", icon: Hospital, topics: ["馬爾他", "醫院", "診所", "牙醫", "OSM"] },
  mtPharmacies: { theme: "醫療", group: "藥局", zh: "持照藥局", alt: "Licensed Pharmacies", icon: Pill, topics: ["馬爾他", "藥局", "Medicines Authority"] },
  mtCareOsm: { theme: "社福長照", group: "長者住宿", zh: "照護與社福據點（OSM）", alt: "Care & Social Facilities (OSM)", icon: HeartPulse, topics: ["馬爾他", "長照", "護理之家", "社區中心", "OSM"] },
  mtEmergencyOsm: { theme: "執法治安", group: "警政", zh: "警察、消防與法院（OSM）", alt: "Police, Fire & Courts (OSM)", icon: Shield, topics: ["馬爾他", "警察", "消防", "法院", "監獄", "OSM"] },
  mtCpdSites: { theme: "執法治安", group: "消防", zh: "民防局據點", alt: "Civil Protection Sites", icon: Siren, topics: ["馬爾他", "民防", "消防", "救災", "CPD"] },
  mtEnemaltaGrid: { theme: "能源", group: "電網", zh: "Enemalta 配電網與變電站", alt: "Enemalta Grid & Substations", icon: Cable, topics: ["馬爾他", "電網", "變電站", "架空線", "Enemalta"] },
  mtPowerOsm: { theme: "能源", group: "電廠", zh: "電廠、輸電線與變電站（OSM）", alt: "Power Plants & Lines (OSM)", icon: Factory, topics: ["馬爾他", "電廠", "海底電纜", "變電站", "Delimara", "OSM"] },
  mtSolarOsm: { theme: "能源", group: "再生能源", zh: "屋頂太陽光電（OSM）", alt: "Rooftop Solar (OSM)", icon: Sun, topics: ["馬爾他", "太陽光電", "屋頂光電", "OSM"] },
  mtFuelOilOsm: { theme: "能源", group: "加油站", zh: "加油站與油品儲槽（OSM）", alt: "Fuel Stations & Tanks (OSM)", icon: Fuel, topics: ["馬爾他", "加油站", "油庫", "儲槽", "OSM"] },
  mtComahSites: { theme: "災害", group: "危險物品", zh: "重大危害（Seveso）場址", alt: "Major-hazard (Seveso) Sites", icon: TriangleAlert, topics: ["馬爾他", "Seveso", "COMAH", "危險物品", "油庫"] },
  mtEnvMonitoring: { theme: "環境氣候", group: "空氣品質", zh: "空品測站與排放登記設施", alt: "Air Stations & E-PRTR Facilities", icon: Wind, topics: ["馬爾他", "空氣品質", "E-PRTR", "排放", "ERA"] },
  mtRadiationPoints: { theme: "環境氣候", group: "輻射", zh: "輻射監測取樣點", alt: "Radiation Sampling Points", icon: Radiation, topics: ["馬爾他", "輻射", "取樣點"] },
  mtFloodHazard: { theme: "災害", group: "淹水", zh: "洪水危害與風險區", alt: "Flood Hazard & Risk", icon: Waves, topics: ["馬爾他", "淹水", "洪水", "Floods Directive"] },
  mtBurntAreas: { theme: "災害", group: "野火", zh: "野火燒毀範圍（EFFIS）", alt: "Burnt Areas (EFFIS)", icon: Flame, topics: ["馬爾他", "野火", "燒毀", "EFFIS"] },
  mtEarthquakes: { theme: "災害", group: "地震", zh: "周邊地震（EMSC）", alt: "Earthquakes (EMSC)", icon: Activity, topics: ["馬爾他", "地震", "EMSC"] },
  mtGeology: { theme: "災害", group: "地質", zh: "地質圖、斷層與溶蝕沉陷", alt: "Geology, Faults & Dolines", icon: Layers, topics: ["馬爾他", "地質", "斷層", "藍黏土", "灰岩"] },
  mtQuarries: { theme: "基礎建設", group: "礦場", zh: "採石場", alt: "Quarries", icon: Pickaxe, topics: ["馬爾他", "採石場", "礦場", "石灰岩"] },
  mtFisheries: { theme: "海洋", group: "漁業", zh: "漁業管理區、拖網區與集魚裝置", alt: "Fisheries Zone, Trawling & FADs", icon: Fish, topics: ["馬爾他", "漁業", "拖網", "集魚裝置", "25 海浬"] },
  mtAquaculture: { theme: "海洋", group: "漁業", zh: "海上養殖場", alt: "Fish Farms", icon: Fish, topics: ["馬爾他", "養殖", "鮪魚", "網箱"] },
  mtBunkeringAreas: { theme: "海洋", group: "海域", zh: "海上加油錨地", alt: "Bunkering Areas", icon: Anchor, topics: ["馬爾他", "加油錨地", "船舶加油", "MSFD"] },
  mtHarbourApproach: { theme: "海洋", group: "海域", zh: "港口進場航道", alt: "Harbour Approach Routes", icon: Navigation, topics: ["馬爾他", "航道", "進港", "SPED"] },
  mtSeamarksOsm: { theme: "海洋", group: "航標", zh: "航標與燈標（OSM）", alt: "Seamarks (OSM)", icon: Lightbulb, topics: ["馬爾他", "航標", "燈塔", "浮標", "沉船", "OSM"] },
  mtWreckZones: { theme: "文化", group: "水下文化資產", zh: "受保護沉船禁區", alt: "Protected Wreck Zones", icon: Ship, topics: ["馬爾他", "沉船", "水下文化資產", "禁區"] },
  mtSwimDiveZones: { theme: "運動休閒", group: "海域遊憩", zh: "游泳區與潛水點", alt: "Swimming Zones & Dive Sites", icon: Waves, topics: ["馬爾他", "游泳", "潛水", "SPED"] },
  mtBathingSites: { theme: "水資源", group: "水質與污水", zh: "浴場水質監測點", alt: "Bathing Water Sites", icon: Waves, topics: ["馬爾他", "浴場", "海水浴", "水質"] },
  mtMarineMonitoring: { theme: "海洋", group: "海洋監測", zh: "海洋監測站位", alt: "Marine Monitoring Stations", icon: Waves, topics: ["馬爾他", "海洋監測", "ERA", "EMFF"] },
  mtMarinePlatforms: { theme: "海洋", group: "海洋監測", zh: "海洋觀測平台（EMODnet）", alt: "Ocean Platforms (EMODnet)", icon: Radio, topics: ["馬爾他", "潮位站", "海流雷達", "EMODnet"] },
  mtMeditsMaerl: { theme: "海洋", group: "海底", zh: "底質與 Maerl 站位（MEDITS）", alt: "Seabed Sediment & Maerl (MEDITS)", icon: Shell, topics: ["馬爾他", "底質", "Maerl", "MEDITS"] },
  mtSeabedHabitats: { theme: "自然保育", group: "海洋保育", zh: "海草床與石灰藻礁", alt: "Seagrass & Lithophyllum Rims", icon: Leaf, topics: ["馬爾他", "海草床", "Posidonia", "珊瑚藻"] },
  mtMsfdFacilities: { theme: "海洋", group: "海域", zh: "傾倒場與海水淡化廠", alt: "Spoil Ground & Desalination Plants", icon: Droplets, topics: ["馬爾他", "海水淡化", "傾倒場", "MSFD"] },
  mtOffshoreOil: { theme: "能源", group: "管線與儲槽", zh: "油氣探勘區與探勘井", alt: "Hydrocarbon Exploration Area & Wells", icon: Flame, topics: ["馬爾他", "油氣", "探勘井", "大陸棚"] },
  mtProtectedAreas: { theme: "自然保育", group: "保護區", zh: "國家指定保護區", alt: "Nationally Designated Areas", icon: ShieldCheck, topics: ["馬爾他", "保護區", "NatDA", "ERA"] },
  mtTreeProtected: { theme: "自然保育", group: "林地", zh: "樹木保護區", alt: "Tree Protection Areas", icon: Trees, topics: ["馬爾他", "樹木保護", "林地"] },
  mtHabitatsArt17: { theme: "自然保育", group: "棲地", zh: "棲地指令棲地分布", alt: "Habitats Directive Habitats", icon: TreePine, topics: ["馬爾他", "棲地", "Natura 2000", "Article 17"] },
  mtNaturaBiotopes: { theme: "自然保育", group: "棲地", zh: "Natura 2000 生物群落圖", alt: "Natura 2000 Biotopes", icon: TreePine, topics: ["馬爾他", "生物群落", "Natura 2000"] },
  mtLandscapeSped: { theme: "自然保育", group: "景觀", zh: "景觀保護區與海岸帶", alt: "Landscape & Coastal Zones", icon: Mountain, topics: ["馬爾他", "景觀", "海岸帶", "SPED"] },
  mtInvasiveSpecies: { theme: "自然保育", group: "入侵種", zh: "入侵外來種分布", alt: "Invasive Alien Species", icon: Bug, topics: ["馬爾他", "入侵種", "外來種", "螯蝦"] },
  mtLandCover: { theme: "人口社經", group: "土地利用", zh: "土地覆蓋（Corine 2018）", alt: "Land Cover (Corine 2018)", icon: Layers, topics: ["馬爾他", "土地覆蓋", "土地利用", "Corine"] },
  mtBuildingsOsm: { theme: "人口社經", group: "建物", zh: "建物輪廓（OSM）", alt: "Building Footprints (OSM)", icon: Building2, topics: ["馬爾他", "建物", "建築", "OSM"] },
  mtWaterOsm: { theme: "水資源", group: "河川", zh: "水體與溪谷水道（OSM）", alt: "Water Bodies & Valleys (OSM)", icon: Droplet, topics: ["馬爾他", "蓄水池", "溪谷", "wied", "OSM"] },
  mtGroundwaterMonitoring: { theme: "水資源", group: "地下水", zh: "地下水與地表水監測站", alt: "Groundwater Monitoring Stations", icon: Droplets, topics: ["馬爾他", "地下水", "水質", "WFD"] },
  mtWaterFacilities: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Recycle, topics: ["馬爾他", "污水處理廠", "下水道", "ERA"] },
  mtWasteOsm: { theme: "廢棄物", group: "回收點", zh: "回收點與廢棄物設施（OSM）", alt: "Recycling & Waste Facilities (OSM)", icon: Recycle, topics: ["馬爾他", "回收", "掩埋場", "轉運站", "OSM"] },
};

const MT_DATA_MANIFEST_ENTRIES = Object.fromEntries(MT_DATA_SPECS.map((spec) => {
  const m = MT_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "MT", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/mt/build_waves.py；local council 歸屬以 PA INSPIRE 行政區面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（馬爾他規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `馬爾他${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<MtDataKey, LayerManifestEntry>;


export const MT_PACK_MANIFEST = {
  // 🇲🇹 馬爾他 Malta（2026-12-12 第 0–8 波；全部由 MT_DATA_MANIFEST_ENTRIES 派生）
  ...MT_DATA_MANIFEST_ENTRIES,
  // <codemod:append MT_PACK_MANIFEST>
} satisfies Record<MtDataKey, LayerManifestEntry>;
