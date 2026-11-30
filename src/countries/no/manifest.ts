// 挪威國家包：manifest.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { NoDataKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { NO_DATA_SPECS } from "./noDataLayers";
import { AlertTriangle, Baby, Biohazard, Bus, Cable, Droplet, Droplets, Fish, Flame, Fuel, Gauge, Hospital, type LucideIcon, Map, Mountain, Plane, Route, School, Shield, ShieldAlert, Tent, TrainTrack, Trees, Users, Waves, Wind } from "lucide-react";

/** 挪威第 0、1、3–7 波 25 層（2026-12-01）：規格在 noDataLayers.ts，本表只放側欄分類、名稱、上游說明。範圍：本土 15 郡、357 市鎮（Svalbard、Jan Mayen 不含）。 */
const NO_DATA_ENTRY_META: Record<NoDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; description: string; topics: string[]; processing: string; note: string }> = {
  noAdminBoundaries: { theme: "底圖", group: "行政邊界", zh: "行政區界", alt: "Administrative Boundaries", icon: Map, topics: ["挪威", "行政區", "邊界", "郡", "市鎮", "Kartverket"],
    description: "挪威行政區界（本土 15 郡、357 市鎮；Kartverket 2026）", processing: "Kartverket Administrative enheter 2026 法定面扣除 N500 海面作為顯示面；國界、郡、郡標籤點、市鎮四個 source-layer；PMTiles country z2–8／fylke z3–10／kommune z5–12", note: "CC BY 4.0；Svalbard、Jan Mayen 不在本國範圍" },
  noPopulation: { theme: "人口社經", group: "人口分布", zh: "人口密度", alt: "Population Density", icon: Users, topics: ["挪威", "人口", "人口密度", "高齡", "SSB"],
    description: "挪威市鎮人口與人口密度（SSB 07459，2026-01-01；357 市鎮合計 5,627,400）", processing: "SSB 表 07459 依市鎮代碼接 2026 市鎮面；密度＝人口 ÷ 陸地面積；10 年變化只算 2016 年以來界線未變的 83 市鎮；PMTiles kommune z3–11", note: "CC BY 4.0；10 年變化其餘市鎮未涵蓋（合併改制不可比）" },
  noMajorRoads: { theme: "交通", group: "公路", zh: "主要道路", alt: "Major Roads", icon: Route, topics: ["挪威", "交通", "公路", "歐洲公路", "國道", "郡道"],
    description: "挪威主要道路 20,982 段（Kartverket N500：歐洲公路、國道、郡道；含汽車渡輪航線）", processing: "N500 Samferdsel 道路中心線，只收 Veglenke、vegkategori E／R／F、已通車；市鎮空間判定（線取中點）；PMTiles roads z3–12（郡道 z6 起）", note: "CC BY 4.0；N500 為概括幾何，市鎮道路與私人道路不含" },
  noRailways: { theme: "交通", group: "鐵路", zh: "鐵路網", alt: "Railway Network", icon: TrainTrack, topics: ["挪威", "交通", "鐵路", "車站", "Bane NOR"],
    description: "挪威鐵路網 8,172 段（Bane NOR；營運中、停駛、博物館鐵道、規劃）＋車站 844 處", processing: "Bane NOR Banenettverk 線段與車站；市鎮空間判定；PMTiles lines z3–13／stations z6–14", note: "NLOD 1.0；停駛與規劃路線預設不開；已停用車站不畫" },
  noTransitStops: { theme: "交通", group: "場站", zh: "公共運輸站點", alt: "Public Transport Stops", icon: Bus, topics: ["挪威", "交通", "公車站", "渡輪", "火車站", "Entur", "NSR"],
    description: "挪威公共運輸站點 55,169 處（Entur 全國站點登記 NSR；轉乘樞紐 861、一般站點 54,308）", processing: "Entur NSR NeTEx 母站（StopPlace）；依站點類型分樞紐（火車、地鐵、渡輪、港口、機場、總站）與一般站點；市鎮空間判定；PMTiles hubs z5–14／stops z9–14", note: "NLOD 2.0；個別月台不收" },
  noAirports: { theme: "交通", group: "機場與港口", zh: "機場", alt: "Airports", icon: Plane, topics: ["挪威", "交通", "機場", "Avinor"],
    description: "挪威 Avinor 國營機場 42 座（Svalbard 不含）", processing: "Kartverket Lufthavn-punkt Avinor；市鎮空間判定；PMTiles airports z2–14", note: "INSPIRE noConditionsApply；私人機場不含" },
  noHydropower: { theme: "能源", group: "電力 · 廠", zh: "水力電廠與水庫", alt: "Hydropower Plants & Reservoirs", icon: Droplet, topics: ["挪威", "能源", "水力發電", "水庫", "NVE"],
    description: "挪威運轉中水力電廠 1,894 座（依規模分色、容量分級大小）＋調節水庫 1,545 處", processing: "NVE Vannkraft1 MapServer 電廠點與水庫面；市鎮空間判定；PMTiles plants z3–14／reservoirs z5–13", note: "NLOD 1.0；規劃中、已拆除電廠不含" },
  noPowerGrid: { theme: "能源", group: "電網", zh: "輸電網", alt: "Power Grid", icon: Cable, topics: ["挪威", "能源", "輸電線", "變電所", "海底電纜", "NVE"],
    description: "挪威輸電網 4,707 段（輸電網、區域網、海底電纜）＋變電所 1,194 處", processing: "NVE Nettanlegg MapServer；依網別分色；市鎮空間判定；PMTiles lines z3–13（區域網 z6 起）／substations z4–14（<300 kV z7 起）", note: "NLOD 1.0；配電網不含" },
  noWindPower: { theme: "能源", group: "再生能源", zh: "風電", alt: "Wind Power", icon: Wind, topics: ["挪威", "能源", "風電", "風機", "NVE"],
    description: "挪威運轉中陸上風場 63 座、風機 1,384 座、核准範圍 75 處", processing: "NVE Vindkraft2 MapServer 風場、風機、範圍三層；市鎮空間判定；PMTiles parks z3–14／areas z6–13／turbines z8–14", note: "NLOD 2.0；離岸風電不含" },
  noPetroleum: { theme: "能源", group: "石化 · 油氣", zh: "海上油氣", alt: "Offshore Petroleum", icon: Flame, topics: ["挪威", "能源", "油田", "天然氣", "管線", "北海", "Sokkeldirektoratet"],
    description: "挪威大陸棚油氣田 141 處、海上固定設施 784 處、油氣管線（營運中）", processing: "Sokkeldirektoratet FactMaps WFS 油氣田面、設施點、管線；投產年由毫秒時間戳轉年；PMTiles fields z3–12／facilities z3–13／pipelines z3–12", note: "NLOD 1.0；232 處浮動設施無固定座標未收；海域不屬任何市鎮" },
  noFuelCharging: { theme: "能源", group: "加油站", zh: "加油站與充電站", alt: "Fuel & EV Charging Stations", icon: Fuel, topics: ["挪威", "能源", "加油站", "充電站", "電動車", "OSM"],
    description: "挪威加油站 2,377 處、電動車充電站 2,897 處（OpenStreetMap，非官方；z6 起）", processing: "Geofabrik norway-latest（2026-11-30）amenity=fuel／charging_station，面轉代表點；市鎮空間判定；PMTiles fuel、charging z6–14", note: "ODbL（© OpenStreetMap contributors）；官方名冊無座標、NOBIL 需金鑰，以 OSM 補缺" },
  noSchools: { theme: "教育", group: "學校", zh: "中小學", alt: "Schools", icon: School, topics: ["挪威", "教育", "學校", "國中小", "高中", "Udir"],
    description: "挪威學校 3,723 所（國中小 3,128、高中 595；Udir 學校名冊）", processing: "Udir Grunnskoler、Videregående skoler 服務；市鎮空間判定；PMTiles schools z6–14", note: "國中小 CC BY 4.0／高中 NLOD 1.0；地址欄不輸出" },
  noKindergartens: { theme: "教育", group: "幼兒教育", zh: "幼兒園", alt: "Kindergartens", icon: Baby, topics: ["挪威", "教育", "幼兒園", "Udir"],
    description: "挪威幼兒園 4,602 處（Udir；公立 2,373、私立 2,218）", processing: "Udir Barnehager 服務；排除設在私人住宅的家庭式幼兒園 273 處；市鎮空間判定；PMTiles kindergartens z7–14", note: "NLOD 1.0；家庭式幼兒園不收" },
  noHealthFacilities: { theme: "醫療", group: "醫療院所", zh: "醫院與專科醫療", alt: "Hospitals & Specialist Care", icon: Hospital, topics: ["挪威", "醫療", "醫院", "精神醫療", "GISCO"],
    description: "挪威專科醫院、精神醫療院區 599 處（歐盟 GISCO 醫療設施 2026）", processing: "GISCO healthcare 2026 只收 cc=NO；依專科分一般醫療、精神醫療與成癮、復健三類；市鎮空間判定；PMTiles facilities z5–14", note: "歐盟執委會再利用政策（CC BY 4.0）；基層診所不含" },
  noProtectedAreas: { theme: "自然保育", group: "保護區", zh: "自然保護區", alt: "Protected Areas", icon: Trees, topics: ["挪威", "保育", "國家公園", "自然保留區", "Ramsar", "Miljødirektoratet"],
    description: "挪威自然保護區 3,483 處（國家公園 41）＋Ramsar 濕地 54 處", processing: "Miljødirektoratet vern MapServer 保護區面依保護類型分色、Ramsar 面畫外框；市鎮取面內代表點；PMTiles protected、ramsar z4–13", note: "保護區 NLOD 2.0／Ramsar NLOD 1.0；挪威無 Natura 2000" },
  noGlaciers: { theme: "環境氣候", group: "永凍土與冰川", zh: "冰河", alt: "Glaciers", icon: Mountain, topics: ["挪威", "環境", "冰河", "NVE", "Breatlas"],
    description: "挪威冰河 6,743 條（NVE 冰河圖集，2018–2019 Sentinel-2 輪廓）", processing: "NVE Bre2 MapServer 冰河面；市鎮取面內代表點；PMTiles glaciers z4–13", note: "NLOD 2.0；冰河類型、面積、最低最高海拔取來源欄位" },
  noLandslideEvents: { theme: "災害", group: "崩塌", zh: "山崩與雪崩事件", alt: "Landslide & Avalanche Events", icon: AlertTriangle, topics: ["挪威", "災害", "山崩", "雪崩", "落石", "土石流", "快黏土", "NVE"],
    description: "挪威山崩事件 18,337 筆（NVE 全國資料庫：雪崩、落石、土石流、快黏土滑動等）", processing: "NVE Skredhendelser MapServer；依類型代碼歸為六類；市鎮空間判定；PMTiles events z5–14", note: "CC BY 3.0 NO；只是登記的事件，早年紀錄位置精度不一" },
  noQuickClay: { theme: "災害", group: "地質災害", zh: "快黏土危險區", alt: "Quick-Clay Hazard Zones", icon: ShieldAlert, topics: ["挪威", "災害", "快黏土", "地質", "NVE"],
    description: "挪威快黏土危險區 4,743 處（NVE；依危險度高、中、低分色）", processing: "NVE SkredKvikkleire2 MapServer 分頁下載危險區面；市鎮取面內代表點；PMTiles zones z6–14", note: "NLOD 1.0；只含已調查區域，未調查不代表沒有快黏土" },
  noShelters: { theme: "災害", group: "避難設施", zh: "公共防空避難所", alt: "Public Shelters", icon: Shield, topics: ["挪威", "防災", "避難所", "民防", "DSB"],
    description: "挪威公共防空避難所 555 處（DSB；依容納人數分級大小）", processing: "DSB Tilfluktsrom offentlige；市鎮空間判定；PMTiles shelters z7–14", note: "NLOD 1.0；私人與建物內避難所不公開" },
  noMountainHuts: { theme: "運動休閒", group: "營地與山屋", zh: "山屋", alt: "Mountain Huts", icon: Tent, topics: ["挪威", "休閒", "山屋", "DNT", "健行", "OSM"],
    description: "挪威山屋 957 處（有人管理山屋 215、無人避難小屋 742；OpenStreetMap，非官方）", processing: "Geofabrik norway-latest（2026-11-30）tourism=alpine_hut／wilderness_hut，面轉代表點；市鎮空間判定；PMTiles huts z6–14", note: "ODbL（© OpenStreetMap contributors）；官方步道資料庫不含山屋" },
  noContaminatedSites: { theme: "環境氣候", group: "土壤地下水", zh: "土壤污染地", alt: "Contaminated Sites", icon: Biohazard, topics: ["挪威", "環境", "土壤污染", "污染場址", "Miljødirektoratet"],
    description: "挪威土壤污染登記 15,655 處（依影響程度分色；預設只開不可接受與輕度污染）", processing: "Miljødirektoratet grunnforurensning MapServer 點位；商號欄不輸出；市鎮空間判定；PMTiles sites z6–14", note: "NLOD 2.0；影響未知 4,758 處另列" },
  noHydroStations: { theme: "水資源", group: "水文測站", zh: "水文測站", alt: "Hydrological Stations", icon: Gauge, topics: ["挪威", "水資源", "水文", "測站", "NVE"],
    description: "挪威水文測站 9,971 處（NVE；使用中 3,976、已停用 5,995）", processing: "NVE HydrologiskeData3 MapServer 測站點；市鎮空間判定；PMTiles stations z6–14", note: "NLOD 1.0；只有位置，即時讀值需 HydAPI 金鑰" },
  noDams: { theme: "水資源", group: "水利設施", zh: "水壩", alt: "Dams", icon: Waves, topics: ["挪威", "水資源", "水壩", "水力發電", "NVE"],
    description: "挪威運轉中水壩 4,141 座（NVE；依功能分色）", processing: "NVE Vannkraft1 MapServer 水壩點；功能、類別、壩型代碼轉中文；市鎮空間判定；PMTiles dams z6–14", note: "NLOD 1.0" },
  noWastewaterPlants: { theme: "水資源", group: "水質與污水", zh: "污水處理廠", alt: "Wastewater Treatment Plants", icon: Droplets, topics: ["挪威", "水資源", "污水處理", "Miljødirektoratet"],
    description: "挪威運轉中污水處理廠 2,955 座（依處理原理分色）", processing: "Miljødirektoratet avløp MapServer；市鎮空間判定；PMTiles plants z6–14", note: "NLOD 1.0" },
  noAquaculture: { theme: "海洋", group: "水產養殖", zh: "養殖場址", alt: "Aquaculture Sites", icon: Fish, topics: ["挪威", "海洋", "養殖", "鮭魚", "Fiskeridirektoratet"],
    description: "挪威養殖場址 8,671 處（使用中 1,785）＋鮭鱒生產區 13 處", processing: "Fiskeridirektoratet 養殖登記 WFS 場址點與生產區面；持有人欄不輸出；市鎮空間判定；PMTiles sites z5–14／production_areas z3–10", note: "NLOD 2.0；已撤銷場址預設不開" },
};

const NO_DATA_MANIFEST_ENTRIES = Object.fromEntries(NO_DATA_SPECS.map((spec) => {
  const m = NO_DATA_ENTRY_META[spec.key];
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "NO", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（挪威規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<NoDataKey, LayerManifestEntry>;


export const NO_PACK_MANIFEST = {
  // 🇳🇴 挪威 Norway（2026-12-01 第 0、1、3–7 波 25 層；全部由 NO_DATA_MANIFEST_ENTRIES 派生）
  ...NO_DATA_MANIFEST_ENTRIES,
  // <codemod:append NO_PACK_MANIFEST>
} satisfies Record<NoDataKey, LayerManifestEntry>;
