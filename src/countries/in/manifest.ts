// 印度國家包：manifest.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InDataKey, InLayerKey, InRasterKey } from "./keys";
import { IN_RASTER_SPECS } from "./inRaster";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { IN_DATA_SPECS } from "./inDataLayers";
import { Activity, Building2, Bus, Cable, Droplet, Factory, Flame, Fuel, Landmark, Map, MapPin, Mountain, Percent, Plane, Route, Signpost, SquareParking, TrafficCone, TrainFront, TramFront, TriangleAlert, Users, Waves, Waypoints, type LucideIcon } from "lucide-react";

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
  inBuiltSurface: { theme: "人口社經", group: "建物", zh: "建成地表（六角格推估）", alt: "Built-up Surface (estimate)", icon: Building2, topics: ["印度", "建物", "都市化"], desc: "印度建物占地比例六角格，2025 年推估" },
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
    params: { count: 1, kinds: ["slider"] },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<InRasterKey, LayerManifestEntry>;

export const IN_PACK_MANIFEST = {
  // 🇮🇳 印度 India（第 0–4 波）
  ...IN_DATA_MANIFEST_ENTRIES,
  ...IN_RASTER_MANIFEST_ENTRIES,
  // <codemod:append IN_PACK_MANIFEST>
} satisfies Record<InLayerKey, LayerManifestEntry>;
