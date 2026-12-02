// 瑞士國家包：manifest.ts（2026-12-01；比照荷蘭國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { ChDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { CH_DATA_SPECS, phText } from "./chDataLayers";
import { Activity, Bird, Bus, Cable, CloudSun, Droplet, Droplets, Factory, Flame, Fuel, Gauge, Map, Mountain, Plane, Radiation, Route, Siren, Snowflake, TrainTrack, Trees, Users, Waves, Wind, type LucideIcon } from "lucide-react";

/** 瑞士第 0–5、11 波 39 層（2026-12-01）：規格在 chDataLayers.ts，本表只放側欄分類、名稱、關鍵字；說明取規格圖例第一句。範圍：26 Kantone、2,110 Gemeinden。 */
const CH_DATA_ENTRY_META: Record<ChDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[] }> = {
  chAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["瑞士", "行政區", "邊界", "州", "Kanton", "市鎮", "Gemeinde"] },
  chPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["瑞士", "人口", "人口密度", "STATPOP"] },
  chTransitStops: { theme: "交通", group: "公車", zh: "大眾運輸站", alt: "Public Transport Stops", icon: Bus, topics: ["瑞士", "公車站", "火車站", "電車", "纜車", "大眾運輸"] },
  chRailways: { theme: "交通", group: "鐵路", zh: "鐵路", alt: "Railways", icon: TrainTrack, topics: ["瑞士", "鐵路", "SBB", "軌距"] },
  chMainRoads: { theme: "交通", group: "公路", zh: "國道與主要道路", alt: "National & Main Roads", icon: Route, topics: ["瑞士", "公路", "國道", "高速公路"] },
  chAirports: { theme: "交通", group: "機場與港口", zh: "機場與直升機場", alt: "Airports & Heliports", icon: Plane, topics: ["瑞士", "機場", "直升機場"] },
  chPowerPlants: { theme: "能源", group: "發電", zh: "發電廠", alt: "Power Plants", icon: Factory, topics: ["瑞士", "發電廠", "水力", "核電", "太陽能"] },
  chPowerGrid: { theme: "能源", group: "電網", zh: "電網", alt: "Power Grid", icon: Cable, topics: ["瑞士", "輸電線", "變電所", "電網"] },
  chRenewables: { theme: "能源", group: "再生能源", zh: "風機、高山光電與生質氣", alt: "Wind, Alpine Solar & Biogas", icon: Wind, topics: ["瑞士", "風電", "太陽能", "生質能", "再生能源"] },
  chGasPipelines: { theme: "能源", group: "油氣", zh: "高壓輸氣管線", alt: "High-pressure Pipelines", icon: Flame, topics: ["瑞士", "天然氣", "管線", "石油"] },
  chThermalNetworks: { theme: "能源", group: "發電", zh: "區域供熱網", alt: "District Heating Networks", icon: Flame, topics: ["瑞士", "區域供熱", "熱網", "暖氣"] },
  chFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["瑞士", "加油站"] },
  chEarthquakes: { theme: "災害", group: "地震", zh: "地震", alt: "Earthquakes", icon: Activity, topics: ["瑞士", "地震", "SED"] },
  chSeismicZones: { theme: "災害", group: "地震", zh: "地震分區與地盤", alt: "Seismic Zones & Ground Classes", icon: Activity, topics: ["瑞士", "地震分區", "地盤", "耐震", "SIA 261"] },
  chHazardIndication: { theme: "災害", group: "崩塌", zh: "山區危險提示圖", alt: "Natural Hazard Indication", icon: Mountain, topics: ["瑞士", "落石", "崩塌", "土石流", "雪崩", "危險圖"] },
  chAvalancheAccidents: { theme: "災害", group: "積雪", zh: "雪崩事故", alt: "Avalanche Accidents", icon: Snowflake, topics: ["瑞士", "雪崩", "事故", "SLF"] },
  chImisStations: { theme: "災害", group: "積雪", zh: "雪況與風測站", alt: "Snow & Wind Stations", icon: Snowflake, topics: ["瑞士", "積雪", "雪況", "測站", "IMIS"] },
  chGlaciers: { theme: "環境氣候", group: "永凍土與冰川", zh: "冰河", alt: "Glaciers", icon: Mountain, topics: ["瑞士", "冰河", "冰川", "GLAMOS"] },
  chNuclear: { theme: "災害", group: "核安", zh: "核電廠與緊急計畫區", alt: "Nuclear Plants & Emergency Zones", icon: Radiation, topics: ["瑞士", "核電", "核安", "緊急計畫區"] },
  chMajorAccident: { theme: "災害", group: "管線與儲槽", zh: "重大事故法規範圍", alt: "Major-accident Zones", icon: Siren, topics: ["瑞士", "工安", "重大事故", "危險品"] },
  chRivers: { theme: "水資源", group: "河川", zh: "河川與湖泊", alt: "Rivers & Lakes", icon: Waves, topics: ["瑞士", "河川", "湖泊", "水庫"] },
  chHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrological Stations", icon: Gauge, topics: ["瑞士", "水質", "水溫", "測站"] },
  chDams: { theme: "水資源", group: "水利設施", zh: "水壩", alt: "Dams", icon: Droplets, topics: ["瑞士", "水壩", "水庫"] },
  chGroundwaterProtection: { theme: "環境氣候", group: "土壤地下水", zh: "地下水保護區", alt: "Groundwater Protection Zones", icon: Droplet, topics: ["瑞士", "地下水", "水源保護區"] },
  chWaterFacilities: { theme: "水資源", group: "自來水", zh: "水務設施", alt: "Water Facilities", icon: Droplet, topics: ["瑞士", "自來水", "淨水廠", "配水池", "水塔"] },
  chWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["瑞士", "污水處理廠", "下水道"] },
  chIncinerators: { theme: "廢棄物", group: "處理設施", zh: "垃圾焚化廠", alt: "Waste Incineration Plants", icon: Factory, topics: ["瑞士", "焚化廠", "垃圾"] },
  chContaminatedSites: { theme: "環境氣候", group: "土壤地下水", zh: "污染場址", alt: "Contaminated Sites", icon: Siren, topics: ["瑞士", "土壤污染", "污染場址", "射擊場"] },
  chWeatherStations: { theme: "環境氣候", group: "氣象站", zh: "氣象站", alt: "Weather Stations", icon: CloudSun, topics: ["瑞士", "氣象站", "MeteoSwiss"] },
  chAirQualityStations: { theme: "環境氣候", group: "空氣品質", zh: "空品測站", alt: "Air-quality Stations", icon: Wind, topics: ["瑞士", "空氣品質", "空品", "NABEL"] },
  chBathingWater: { theme: "觀光", group: "玩・自然", zh: "游泳水域", alt: "Bathing Sites", icon: Waves, topics: ["瑞士", "游泳", "湖泊", "水質"] },
  chParks: { theme: "自然保育", group: "保護區", zh: "國家公園與自然公園", alt: "National & Nature Parks", icon: Trees, topics: ["瑞士", "國家公園", "自然公園"] },
  chWildlifeReserves: { theme: "自然保育", group: "保護區", zh: "狩獵禁區與鳥類保護區", alt: "Hunting Ban Areas & Bird Reserves", icon: Bird, topics: ["瑞士", "野生動物", "狩獵禁區", "鳥類保護區"] },
  chFloodplains: { theme: "自然保育", group: "濕地", zh: "河灘地", alt: "Floodplains", icon: Waves, topics: ["瑞士", "河灘地", "Auen", "濕地"] },
  chMoors: { theme: "自然保育", group: "濕地", zh: "高位與低位沼澤", alt: "Raised Bogs & Fens", icon: Trees, topics: ["瑞士", "沼澤", "濕地"] },
  chAmphibianSites: { theme: "自然保育", group: "保護區", zh: "兩棲類產卵地", alt: "Amphibian Breeding Sites", icon: Bird, topics: ["瑞士", "兩棲類", "青蛙", "產卵地"] },
  chDryMeadows: { theme: "自然保育", group: "保護區", zh: "乾草原與乾牧場", alt: "Dry Meadows & Pastures", icon: Trees, topics: ["瑞士", "乾草原", "草地", "生物多樣性"] },
  chLandscapesBln: { theme: "自然保育", group: "保護區", zh: "國家級景觀（BLN）", alt: "Landscapes of National Importance (BLN)", icon: Mountain, topics: ["瑞士", "景觀", "自然紀念物", "BLN"] },
  chRamsar: { theme: "自然保育", group: "濕地", zh: "Ramsar 濕地", alt: "Ramsar Wetlands", icon: Bird, topics: ["瑞士", "Ramsar", "濕地"] },
};

const CH_DATA_MANIFEST_ENTRIES = Object.fromEntries(CH_DATA_SPECS.map((spec) => {
  const m = CH_DATA_ENTRY_META[spec.key];
  const lic = phText(spec.license);
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "CH", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: `${phText(spec.sourceOrg)}；analytics pipelines/base_map/ch/build_waves.py；Gemeinde 歸屬以 swissBOUNDARIES3D 市鎮面空間判定`, note: lic },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（瑞士規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: `瑞士${phText(spec.legendNotes[0]!)}`,
    topics: m.topics,
  }];
})) as Record<ChDataKey, LayerManifestEntry>;


export const CH_PACK_MANIFEST = {
  // 🇨🇭 瑞士 Switzerland（2026-12-01 第 0–5、11 波 39 層；全部由 CH_DATA_MANIFEST_ENTRIES 派生）
  ...CH_DATA_MANIFEST_ENTRIES,
  // <codemod:append CH_PACK_MANIFEST>
} satisfies Record<ChDataKey, LayerManifestEntry>;
