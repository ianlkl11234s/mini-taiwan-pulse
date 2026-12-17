/**
 * 挪威第 0、1、3–7 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。25 層全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：挪威本土 15 fylke／357 kommune；Svalbard、Jan Mayen 不在本國範圍。kommune 歸屬一律以 Kartverket 法定面空間判定。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/norway_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart, PhSizeBands } from "../../data/intlLayerShared";
import type { NoDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface NoLayerSpec extends PhLayerSpec<NoDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(zh, en, ja);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈，mapStyleScale 會帶進 import.meta.glob（同美國規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const NO_FETCHED_AT = "2026-12-01";
export const NO_SCOPE_NOTE = l3("範圍：挪威本土 15 郡、357 市鎮；Svalbard、Jan Mayen 不含", "Scope: mainland Norway, 15 counties and 357 municipalities; Svalbard and Jan Mayen excluded", "範囲：ノルウェー本土 15 県・357 基礎自治体。スヴァールバル・ヤンマイエンは含まない");
export const NO_NOT_COVERED_COLOR = "#6b7280";
const NLOD1 = "NLOD 1.0";
const NLOD2 = "NLOD 2.0";
const CCBY4 = "CC BY 4.0";
const ODBL = "ODbL 1.0（© OpenStreetMap contributors）";
const OSM_NOTE = l3("OSM 補缺（非官方）：OSM 沒有不代表當地沒有", "OSM gap-fill (unofficial): absence in OSM does not mean absence on the ground", "OSM 補完（非公式）：OSM にないことは現地にないことを意味しない");

const KOMMUNE_FIELDS: readonly PhField[] = [
  { prop: "kommune_name", label: l3("市鎮（kommune）", "Municipality", "基礎自治体（kommune）") },
  { prop: "fylke_name", label: l3("郡（fylke）", "County (fylke)", "県（fylke）") },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（岸邊、離島），市鎮取最近者", "Point lies outside municipal polygons (shore, islands); nearest used", "点が自治体境界の外（海岸・離島）にあり、最寄りを採用"), when: (p) => str(p.kommune_method) === "nearest" };
const YES_NO: Record<string, L3> = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界（本土）", "National boundary (mainland)", "国境（本土）", { parts: ["no-admin-country-line"] }),
  cat("fylke", ["fylke"], "#94a3b8", "郡界（15）", "County boundary (15)", "県境（15）", { parts: ["no-admin-fylke-line", "no-admin-fylke-fill"] }),
  cat("kommune", ["kommune"], "#64748b", "市鎮界（357，放大後顯示）", "Municipal boundary (357, shown when zoomed in)", "自治体境界（357、拡大時に表示）", { parts: ["no-admin-kommune-line", "no-admin-kommune-fill"] }),
];
export const NO_DENSITY_BREAKS = [2, 5, 10, 30, 150] as const;
/** 序列色（暗底越亮越多）。 */
const DENSITY_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#f1605d", "#feb078", "#fcfdbf"] as const;
const densityGetter: PhCatGetter = {
  expr: ["case", ["!", ["has", "density_per_km2"]], "nodata", ["<", ["to-number", ["get", "density_per_km2"]], 2], "d0", ["<", ["to-number", ["get", "density_per_km2"]], 5], "d1",
    ["<", ["to-number", ["get", "density_per_km2"]], 10], "d2", ["<", ["to-number", ["get", "density_per_km2"]], 30], "d3", ["<", ["to-number", ["get", "density_per_km2"]], 150], "d4", "d5"],
  js: (p) => {
    const v = Number(p.density_per_km2);
    if (p.density_per_km2 == null || !Number.isFinite(v)) return "nodata";
    return v < 2 ? "d0" : v < 5 ? "d1" : v < 10 ? "d2" : v < 30 ? "d3" : v < 150 ? "d4" : "d5";
  },
};
const DENSITY_CATS: readonly PhCat[] = [
  cat("d0", ["d0"], DENSITY_COLORS[0], "<2 人／km²", "<2 people/km²", "<2 人／km²"),
  cat("d1", ["d1"], DENSITY_COLORS[1], "2–5", "2–5", "2–5"),
  cat("d2", ["d2"], DENSITY_COLORS[2], "5–10", "5–10", "5–10"),
  cat("d3", ["d3"], DENSITY_COLORS[3], "10–30", "10–30", "10–30"),
  cat("d4", ["d4"], DENSITY_COLORS[4], "30–150", "30–150", "30–150"),
  cat("d5", ["d5"], DENSITY_COLORS[5], "≥150", "≥150", "≥150"),
  cat("nodata", ["nodata"], NO_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];

// ═════════════════════════ 分類表 ═════════════════════════

const ROAD_CATS: readonly PhCat[] = [
  cat("E", ["E"], ORANGE, "歐洲公路（E）", "European route (E)", "欧州道路（E）"),
  cat("R", ["R"], AMBER, "國道（Riksveg）", "National road (Riksveg)", "国道（Riksveg）"),
  cat("F", ["F"], GREY, "郡道（Fylkesveg，放大後顯示）", "County road (Fylkesveg, shown when zoomed in)", "県道（Fylkesveg、拡大時に表示）"),
];
const RAIL_STATUS: Record<string, L3> = {
  I: l3("營運中", "In service", "営業中"), N: l3("停駛、廢線", "Closed", "廃止"), P: l3("規劃路線", "Planned", "計画"), M: l3("博物館鐵道", "Heritage railway", "保存鉄道"), F: l3("其他", "Other", "その他"),
};
const RAIL_CATS: readonly PhCat[] = [
  cat("I", ["I"], VIOLET, "營運中鐵路", "Railway in service", "営業中の鉄道", { parts: ["no-railways-line"] }),
  cat("M", ["M", "F"], AMBER, "博物館鐵道、其他", "Heritage railway / other", "保存鉄道・その他", { parts: ["no-railways-line"] }),
  cat("N", ["N"], GREY, "停駛、廢線", "Closed line", "廃線", { parts: ["no-railways-line"] }),
  cat("P", ["P"], CYAN, "規劃路線", "Planned alignment", "計画路線", { parts: ["no-railways-line"] }),
  cat("station", ["S"], BLUE, "車站（放大後顯示）", "Station (when zoomed in)", "駅（拡大時に表示）", { parts: ["no-railways-stations-circle"] }),
];
const STOP_TYPE: Record<string, L3> = {
  railStation: l3("火車站", "Rail station", "鉄道駅"), metroStation: l3("地鐵站", "Metro station", "地下鉄駅"), busStation: l3("公車總站", "Bus station", "バスターミナル"),
  ferryStop: l3("渡輪碼頭", "Ferry stop", "フェリー乗り場"), harbourPort: l3("港口", "Harbour", "港"), airport: l3("機場", "Airport", "空港"), liftStation: l3("纜車站", "Lift station", "索道駅"),
  onstreetBus: l3("公車站", "Bus stop", "バス停"), onstreetTram: l3("電車站", "Tram stop", "路面電車停留所"), other: l3("其他", "Other", "その他"),
};
const modeGetter: PhCatGetter = {
  expr: ["match", ["coalesce", ["get", "transport_mode"], ""], "rail", "rail", "metro", "rail", "water", "water", "air", "air", "bus", "bus", "tram", "tram", "other"],
  js: (p) => ({ rail: "rail", metro: "rail", water: "water", air: "air", bus: "bus", tram: "tram" } as Record<string, string>)[str(p.transport_mode)] ?? "other",
};
const STOP_CATS: readonly PhCat[] = [
  cat("rail", ["rail"], VIOLET, "火車、地鐵站", "Rail / metro station", "鉄道・地下鉄駅", { radius: 4.5 }),
  cat("water", ["water"], CYAN, "渡輪、港口", "Ferry / harbour", "フェリー・港", { radius: 4 }),
  cat("air", ["air"], MAGENTA, "機場", "Airport", "空港", { radius: 4.5 }),
  cat("bus", ["bus"], AMBER, "公車（總站先出現，站牌放大後顯示）", "Bus (stations first, stops when zoomed in)", "バス（ターミナルが先、停留所は拡大時に表示）"),
  cat("tram", ["tram"], GREEN, "電車", "Tram", "路面電車"),
];
const HYDRO_TYPE: Record<string, L3> = {
  K: l3("水力電廠", "Hydropower plant", "水力発電所"), KS: l3("小型水力（1–10 MW）", "Small hydro (1–10 MW)", "小水力（1–10 MW）"), Mini: l3("迷你水力（0.1–1 MW）", "Mini hydro (0.1–1 MW)", "ミニ水力（0.1–1 MW）"),
  Mikro: l3("微型水力（<0.1 MW）", "Micro hydro (<0.1 MW)", "マイクロ水力（<0.1 MW）"), P: l3("抽水站", "Pump", "ポンプ"), PK: l3("抽蓄電廠", "Pumped-storage plant", "揚水発電所"),
};
const HYDRO_CATS: readonly PhCat[] = [
  cat("K", ["K", "PK", "P"], BLUE, "水力電廠（含抽蓄）", "Hydropower plant (incl. pumped storage)", "水力発電所（揚水含む）", { parts: ["no-hydropower-plants-circle"] }),
  cat("KS", ["KS"], CYAN, "小型水力（1–10 MW）", "Small hydro (1–10 MW)", "小水力（1–10 MW）", { parts: ["no-hydropower-plants-circle"] }),
  cat("Mini", ["Mini", "Mikro"], TEAL, "迷你、微型水力（<1 MW，放大後顯示）", "Mini / micro hydro (<1 MW, shown when zoomed in)", "ミニ・マイクロ水力（<1 MW、拡大時に表示）", { parts: ["no-hydropower-plants-circle"] }),
  cat("reservoir", ["reservoir"], VIOLET, "調節水庫（放大後顯示）", "Regulated reservoir (when zoomed in)", "調整池（拡大時に表示）", { parts: ["no-hydropower-reservoirs-fill"] }),
];
const MW_BANDS: PhSizeBands = {
  prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"),
  bands: [{ min: 0, radius: 1.5, label: "<1" }, { min: 1, radius: 2.5, label: "1–10" }, { min: 10, radius: 4, label: "10–100" }, { min: 100, radius: 6, label: "100–500" }, { min: 500, radius: 8.5, label: "≥500" }],
};
const GRID_CATS: readonly PhCat[] = [
  cat("transmission", ["transmission"], ORANGE, "輸電網（Sentralnett，300–420 kV）", "Transmission grid (300–420 kV)", "基幹送電網（300–420 kV）", { parts: ["no-power-grid-lines-line"] }),
  cat("regional", ["regional"], AMBER, "區域網（Regionalnett，33–132 kV）", "Regional grid (33–132 kV)", "地域送電網（33–132 kV）", { parts: ["no-power-grid-lines-line"] }),
  cat("subsea_cable", ["subsea_cable"], CYAN, "海底電纜", "Subsea cable", "海底ケーブル", { parts: ["no-power-grid-lines-line"] }),
  cat("sub_hi", ["hi"], MAGENTA, "變電所 ≥300 kV", "Substation ≥300 kV", "変電所 ≥300 kV", { parts: ["no-power-grid-substations-circle"] }),
  cat("sub_lo", ["lo"], GREY, "變電所 <300 kV（放大後顯示）", "Substation <300 kV (when zoomed in)", "変電所 <300 kV（拡大時に表示）", { parts: ["no-power-grid-substations-circle"] }),
];
const subGetter: PhCatGetter = { expr: ["case", [">=", ["to-number", ["coalesce", ["get", "voltage_kv"], 0]], 300], "hi", "lo"], js: (p) => (Number(p.voltage_kv) >= 300 ? "hi" : "lo") };
const WIND_CATS: readonly PhCat[] = [
  cat("park", ["park"], TEAL, "風場（63）", "Wind farm (63)", "ウィンドファーム（63）", { parts: ["no-wind-parks-circle"], radius: 5 }),
  cat("area", ["area"], TEAL, "風場範圍（放大後顯示）", "Wind farm area (when zoomed in)", "ウィンドファーム区域（拡大時に表示）", { parts: ["no-wind-areas-fill"] }),
  cat("turbine", ["turbine"], CYAN, "風機（1,384，放大後顯示）", "Wind turbine (1,384, shown when zoomed in)", "風車（1,384、拡大時に表示）", { parts: ["no-wind-turbines-circle"] }),
];
const PETRO_FIELD_CATS: readonly PhCat[] = [
  cat("OIL", ["OIL", "OIL/CONDENSATE"], ORANGE, "油田", "Oil field", "油田", { parts: ["no-petroleum-fields-fill"] }),
  cat("OIL/GAS", ["OIL/GAS"], AMBER, "油氣田", "Oil & gas field", "油ガス田", { parts: ["no-petroleum-fields-fill"] }),
  cat("GAS", ["GAS", "GAS/CONDENSATE"], CYAN, "氣田（含凝析油）", "Gas (/condensate) field", "ガス田（コンデンセート含む）", { parts: ["no-petroleum-fields-fill"] }),
  cat("pipe_gas", ["Gas"], BLUE, "天然氣管線", "Gas pipeline", "ガスパイプライン", { parts: ["no-petroleum-pipelines-line"] }),
  cat("pipe_oil", ["Oil", "Condensate", "Co2 injection"], MAGENTA, "原油、凝析油、CO₂ 管線", "Oil / condensate / CO₂ pipeline", "原油・コンデンセート・CO₂ パイプライン", { parts: ["no-petroleum-pipelines-line"] }),
  cat("facility", ["facility"], "#e5e7eb", "海上設施（平台、海底設施）", "Offshore facility", "海上施設", { parts: ["no-petroleum-facilities-circle"] }),
];
const SCHOOL_CATS: readonly PhCat[] = [
  cat("grunnskole", ["grunnskole"], BLUE, "國中小（grunnskole，1–10 年級）", "Primary & lower secondary (grades 1–10)", "小中学校（1–10 年）"),
  cat("videregaende", ["videregaende"], ORANGE, "高中（videregående）", "Upper secondary", "高校（videregående）", { radius: 4 }),
];
const OWNERSHIP: Record<string, L3> = { Offentlig: l3("公立", "Public", "公立"), Privat: l3("私立", "Private", "私立"), Annet: l3("其他", "Other", "その他"), Public: l3("公立", "Public", "公立"), Private: l3("私立", "Private", "私立") };
const HEALTH_CATS: readonly PhCat[] = [
  cat("somatic", ["somatic"], ORANGE, "一般醫療（Fysisk helse）", "Somatic care", "一般医療"),
  cat("mental", ["mental"], VIOLET, "精神醫療、成癮", "Mental health & addiction", "精神医療・依存症"),
  cat("rehab", ["rehab"], TEAL, "復健、療育", "Rehabilitation / habilitation", "リハビリ・療育"),
];
const healthGetter: PhCatGetter = {
  expr: ["case", ["in", "Fysisk", ["coalesce", ["get", "specialty"], ""]], "somatic", ["any", ["in", "Psykisk", ["coalesce", ["get", "specialty"], ""]], ["in", "Rus", ["coalesce", ["get", "specialty"], ""]]], "mental", "rehab"],
  js: (p) => { const s = str(p.specialty); return s.includes("Fysisk") ? "somatic" : s.includes("Psykisk") || s.includes("Rus") ? "mental" : "rehab"; },
};
const PROTECT_CATS: readonly PhCat[] = [
  cat("nasjonalpark", ["nasjonalpark"], GREEN, "國家公園（41）", "National park (41)", "国立公園（41）", { parts: ["no-protected-fill"] }),
  cat("landskapsvernområde", ["landskapsvernområde"], TEAL, "景觀保護區", "Protected landscape", "景観保護区", { parts: ["no-protected-fill"] }),
  cat("naturreservat", ["naturreservat"], BLUE, "自然保留區", "Nature reserve", "自然保護区", { parts: ["no-protected-fill"] }),
  cat("marintVerneområde", ["marintVerneområde"], CYAN, "海洋保護區", "Marine protected area", "海洋保護区", { parts: ["no-protected-fill"] }),
  cat("annenFredning", ["annenFredning"], GREY, "其他保護（生物、地質點）", "Other protection", "その他の保護", { parts: ["no-protected-fill"] }),
  cat("ramsar", ["ramsar"], MAGENTA, "Ramsar 濕地（外框）", "Ramsar site (outline)", "ラムサール湿地（外枠）", { parts: ["no-ramsar-line"] }),
];
const GLACIER_TYPE: Record<string, L3> = {
  "0": l3("不易分類", "Uncertain type", "分類困難"), "1": l3("冰原", "Ice cap", "氷原"), "2": l3("高原冰河", "Plateau glacier", "台地氷河"), "3": l3("山谷冰河", "Valley glacier", "谷氷河"), "4": l3("冰斗冰河", "Cirque glacier", "圏谷氷河"),
};
const GLACIER_CATS: readonly PhCat[] = [cat("glacier", ["glacier"], CYAN, "冰河（6,743）", "Glacier (6,743)", "氷河（6,743）")];
const slideGetter: PhCatGetter = {
  expr: ["let", "t", ["to-number", ["coalesce", ["get", "slide_type"], 0]],
    ["case", ["all", [">=", ["var", "t"], 110], ["<", ["var", "t"], 120]], "rock", ["all", [">=", ["var", "t"], 130], ["<", ["var", "t"], 140]], "snow", ["==", ["var", "t"], 141], "quickclay",
      ["all", [">=", ["var", "t"], 140], ["<", ["var", "t"], 150]], "soil", ["all", [">=", ["var", "t"], 150], ["<", ["var", "t"], 160]], "ice", "other"]],
  js: (p) => { const t = Number(p.slide_type); return t >= 110 && t < 120 ? "rock" : t >= 130 && t < 140 ? "snow" : t === 141 ? "quickclay" : t >= 140 && t < 150 ? "soil" : t >= 150 && t < 160 ? "ice" : "other"; },
};
const SLIDE_CATS: readonly PhCat[] = [
  cat("snow", ["snow"], CYAN, "雪崩", "Snow avalanche", "雪崩"),
  cat("rock", ["rock"], ORANGE, "落石、岩崩", "Rockfall / rockslide", "落石・岩盤崩壊"),
  cat("soil", ["soil"], AMBER, "土石流、土崩、泥流", "Debris / soil slide, debris flow", "土石流・土砂崩れ"),
  cat("quickclay", ["quickclay"], MAGENTA, "快黏土滑動", "Quick-clay slide", "クイッククレイ地すべり"),
  cat("ice", ["ice"], VIOLET, "冰崩、雪簷崩落", "Ice fall / cornice fall", "氷崩・雪庇崩落"),
  cat("other", ["other"], GREY, "其他、未標", "Other / not given", "その他・未記入"),
];
const SLIDE_TYPE: Record<string, L3> = {
  "110": l3("岩崩（未細分）", "Rock slide (unspecified)", "岩盤崩壊（未区分）"), "111": l3("落石（<100 m³）", "Rockfall (<100 m³)", "落石（<100 m³）"), "112": l3("岩崩（100–10 萬 m³）", "Rockslide (100–100,000 m³)", "岩盤崩壊（100–10 万 m³）"),
  "113": l3("大型山崩（>10 萬 m³）", "Rock avalanche (>100,000 m³)", "大規模岩盤崩壊（>10 万 m³）"), "120": l3("水下崩移", "Subaqueous slide", "水中地すべり"), "130": l3("雪崩（未細分）", "Snow avalanche (unspecified)", "雪崩（未区分）"),
  "131": l3("濕雪崩", "Wet snow avalanche", "湿雪雪崩"), "132": l3("乾雪崩", "Dry snow avalanche", "乾雪雪崩"), "133": l3("雪泥流", "Slush flow", "スラッシュ雪崩"), "134": l3("點發雪崩", "Loose snow avalanche", "点発生雪崩"),
  "135": l3("濕點發雪崩", "Wet loose snow avalanche", "湿雪点発生雪崩"), "136": l3("乾點發雪崩", "Dry loose snow avalanche", "乾雪点発生雪崩"), "137": l3("板狀雪崩", "Slab avalanche", "面発生雪崩"),
  "138": l3("濕板狀雪崩", "Wet slab avalanche", "湿雪面発生雪崩"), "139": l3("乾板狀雪崩", "Dry slab avalanche", "乾雪面発生雪崩"), "140": l3("土砂崩落（未細分）", "Debris slide (unspecified)", "土砂崩れ（未区分）"),
  "141": l3("快黏土滑動", "Quick-clay slide", "クイッククレイ地すべり"), "142": l3("土石流", "Debris flow", "土石流"), "143": l3("黏土滑動", "Clay slide", "粘土地すべり"), "144": l3("土崩", "Soil slide", "土砂崩れ"),
  "145": l3("土崩（未細分）", "Soil slide (unspecified)", "土砂崩れ（未区分）"), "150": l3("冰崩", "Ice fall", "氷崩"), "151": l3("雪簷崩落", "Cornice fall", "雪庇崩落"), "160": l3("路基滑出", "Road embankment slip", "路盤崩壊"),
  "190": l3("未標", "Not given", "未記入"), "199": l3("新類型（未審核）", "New type (not approved)", "新種別（未承認）"),
};
const HUT_CATS: readonly PhCat[] = [
  cat("alpine_hut", ["alpine_hut"], ORANGE, "有人管理山屋（215）", "Staffed / self-service mountain hut (215)", "山小屋（215）", { radius: 4.5 }),
  cat("wilderness_hut", ["wilderness_hut"], TEAL, "無人避難小屋（742）", "Unstaffed wilderness hut (742)", "避難小屋（742）"),
];
const IMPACT: Record<string, L3> = {
  ikkeAkseptabelForurensning: l3("污染程度不可接受", "Unacceptable contamination", "許容できない汚染"), liteForurensning: l3("輕度污染", "Minor contamination", "軽度の汚染"),
  akseptabelForurensning: l3("污染可接受（依用途）", "Acceptable for current use", "用途上許容"), ukjentPåvirkning: l3("影響未知", "Impact unknown", "影響不明"),
};
const IMPACT_CATS: readonly PhCat[] = [
  cat("ikkeAkseptabelForurensning", ["ikkeAkseptabelForurensning"], ORANGE, "污染程度不可接受（1,131）", "Unacceptable contamination (1,131)", "許容できない汚染（1,131）", { radius: 4 }),
  cat("liteForurensning", ["liteForurensning"], AMBER, "輕度污染（2,184）", "Minor contamination (2,184)", "軽度の汚染（2,184）"),
  cat("akseptabelForurensning", ["akseptabelForurensning"], TEAL, "可接受（7,582）", "Acceptable for current use (7,582)", "用途上許容（7,582）"),
  cat("ukjentPåvirkning", ["ukjentPåvirkning"], GREY, "影響未知（4,758）", "Impact unknown (4,758)", "影響不明（4,758）"),
];
const SITE_TYPE: Record<string, L3> = {
  forurensetGrunn: l3("污染土壤", "Contaminated soil", "汚染土壌"), skytebane: l3("射擊場", "Shooting range", "射撃場"), deponi: l3("掩埋場", "Landfill", "埋立地"), deponiKommunalt: l3("市鎮掩埋場", "Municipal landfill", "自治体埋立地"),
  industriEllerNæring: l3("工業、事業用地", "Industrial site", "工業用地"), skipsverft: l3("造船廠", "Shipyard", "造船所"), avfall: l3("廢棄物", "Waste", "廃棄物"), krigsetterlatenskaper: l3("戰爭遺留物", "War remnants", "戦争遺留物"),
  nyttiggjøringavfall: l3("廢棄物再利用", "Waste reuse", "廃棄物再利用"), sedimentSaltvann: l3("海域底泥", "Marine sediment", "海底底質"), sedimentFerskvann: l3("淡水底泥", "Freshwater sediment", "淡水底質"), mellomlager: l3("暫存場", "Interim storage", "一時保管場"),
};
const QC_CATS: readonly PhCat[] = [
  cat("Høy", ["Høy"], ORANGE, "危險度高（482）", "High hazard (482)", "危険度 高（482）"),
  cat("Middels", ["Middels"], AMBER, "危險度中（1,943）", "Medium hazard (1,943)", "危険度 中（1,943）"),
  cat("Lav", ["Lav"], TEAL, "危險度低（1,829）", "Low hazard (1,829)", "危険度 低（1,829）"),
  cat("Ingen", ["Ingen"], GREY, "已調查、無危險度（489）", "Assessed, no hazard class (489)", "調査済み・危険度なし（489）"),
];
const HS_CATS: readonly PhCat[] = [
  cat("1", ["1"], BLUE, "使用中測站（3,976）", "Active station (3,976)", "稼働中の観測所（3,976）"),
  cat("0", ["0"], GREY, "已停用測站（5,995）", "Discontinued station (5,995)", "廃止観測所（5,995）"),
];
const DAM_CATEGORY: Record<string, L3> = {
  "1": l3("調節水庫壩", "Regulating-reservoir dam", "調整池ダム"), "2": l3("堰高、降低的湖泊壩", "Dam at a raised / lowered lake", "湖沼の堰上げダム"), "3": l3("河道壩", "River dam", "河川ダム"),
  "4": l3("溪流取水壩", "Brook-intake dam", "沢取水ダム"), "6": l3("取水池壩", "Intake-pond dam", "取水池ダム"), "7": l3("未知", "Unknown", "不明"),
};
const DAM_FUNCTION: Record<string, L3> = { "1": l3("取水壩", "Intake dam", "取水ダム"), "2": l3("副壩", "Saddle dam", "副ダム"), "3": l3("溢洪壩", "Spillway dam", "越流ダム"), "6": l3("未知", "Unknown", "不明"), "7": l3("主壩", "Main dam", "主ダム") };
const DAM_TYPE: Record<string, L3> = {
  "1": l3("鋁製", "Aluminium", "アルミ"), "2": l3("其他", "Other", "その他"), "3": l3("混凝土壩", "Concrete", "コンクリート"), "4": l3("石棉水泥", "Asbestos cement", "石綿セメント"), "5": l3("土壩", "Earth", "土堰堤"),
  "6": l3("輕質骨材", "Lightweight aggregate", "軽量骨材"), "7": l3("砌石壩", "Masonry", "石積み"), "8": l3("堆石壩", "Rockfill", "ロックフィル"), "9": l3("木壩", "Timber", "木製"), "11": l3("未知", "Unknown", "不明"),
};
const DAM_CATS: readonly PhCat[] = [
  cat("7", ["7"], BLUE, "主壩", "Main dam", "主ダム", { radius: 3.5 }),
  cat("1", ["1"], CYAN, "取水壩", "Intake dam", "取水ダム"),
  cat("2", ["2", "3"], VIOLET, "副壩、溢洪壩", "Saddle / spillway dam", "副ダム・越流ダム"),
];
const TREATMENT: Record<string, L3> = {
  Mekanisk: l3("機械處理", "Mechanical", "機械処理"), Kjemisk: l3("化學處理", "Chemical", "化学処理"), Biologisk: l3("生物處理", "Biological", "生物処理"), "Biologisk/Kjemisk": l3("生物＋化學", "Biological + chemical", "生物＋化学"),
  Urenset: l3("未處理", "Untreated", "未処理"), Ukonvensjonelt: l3("非傳統處理", "Unconventional", "非従来型"), Annet: l3("其他", "Other", "その他"),
};
const WW_CATS: readonly PhCat[] = [
  cat("bio", ["Biologisk/Kjemisk", "Biologisk"], GREEN, "生物處理（含化學）", "Biological (± chemical)", "生物処理（化学含む）"),
  cat("Kjemisk", ["Kjemisk"], BLUE, "化學處理", "Chemical", "化学処理"),
  cat("Mekanisk", ["Mekanisk"], AMBER, "機械處理", "Mechanical", "機械処理"),
  cat("Urenset", ["Urenset"], ORANGE, "未處理排放", "Untreated discharge", "未処理放流"),
];
const AQUA_CATS: readonly PhCat[] = [
  cat("sea", ["AKTIV_SJØ"], CYAN, "海上場址（使用中）", "Sea site (active)", "海上サイト（稼働中）", { parts: ["no-aquaculture-sites-circle"] }),
  cat("land", ["AKTIV_LAND", "AKTIV_UKJENT"], TEAL, "陸上場址（使用中）", "Land site (active)", "陸上サイト（稼働中）", { parts: ["no-aquaculture-sites-circle"] }),
  cat("withdrawn", ["withdrawn"], GREY, "已撤銷場址（6,886）", "Withdrawn site (6,886)", "取消済みサイト（6,886）", { parts: ["no-aquaculture-sites-circle"] }),
  cat("area", ["area"], VIOLET, "鮭鱒生產區（13，外框）", "Salmon production area (13, outline)", "サケマス生産区域（13、外枠）", { parts: ["no-aquaculture-areas-line"] }),
];
const aquaGetter: PhCatGetter = {
  expr: ["case", ["==", ["get", "status"], "AKTIV"], ["concat", "AKTIV_", ["coalesce", ["get", "placement"], "UKJENT"]], "withdrawn"],
  js: (p) => (str(p.status) === "AKTIV" ? `AKTIV_${str(p.placement) || "UKJENT"}` : "withdrawn"),
};
const KG_CATS: readonly PhCat[] = [
  cat("Offentlig", ["Offentlig"], BLUE, "公立幼兒園", "Public kindergarten", "公立保育施設"),
  cat("Privat", ["Privat", "Annet"], MAGENTA, "私立幼兒園", "Private kindergarten", "私立保育施設"),
];

// ═════════════════════════ 規格 ═════════════════════════

// ═════════════════════════ 補洞（2026-12-12）：同概念的次要來源 ═════════════════════════

const NO_FILL_FETCHED_AT = "2026-12-12";
/** 序列色 6 級（暗底越亮越多，同人口密度）。 */
const SEQ6 = DENSITY_COLORS;
/** 數值欄 → d0…dn 級距；缺欄＝nodata（未涵蓋，不是 0）。 */
const stepGetter = (prop: string, breaks: readonly number[]): PhCatGetter => ({
  expr: ["case", ["!", ["has", prop]], "nodata", ["step", ["to-number", ["get", prop]], "d0", ...breaks.flatMap((b, i) => [b, `d${i + 1}`])]],
  js: (p) => {
    const v = Number(p[prop]);
    return p[prop] == null || !Number.isFinite(v) ? "nodata" : `d${breaks.filter((b) => v >= b).length}`;
  },
});
const seqCats = (labels: readonly L3[], withNodata: boolean): PhCat[] => [
  ...labels.map((label, i): PhCat => ({ id: `d${i}`, values: [`d${i}`], color: SEQ6[i]!, label })),
  ...(withNodata ? [cat("nodata", ["nodata"], NO_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）")] : []),
];
const same = (t: string): L3 => l3(t, t, t);
const PORT_CATS: readonly PhCat[] = [
  cat("isps", ["isps"], BLUE, "ISPS 港口設施（628）", "ISPS port facility (628)", "ISPS 港湾施設（628）", { parts: ["no-ports-isps-circle"], radius: 4.5 }),
  cat("fishing", ["fishing"], TEAL, "漁港（766）", "Fishing harbour (766)", "漁港（766）", { parts: ["no-ports-fishing-circle"], radius: 3.5 }),
  cat("refuge", ["refuge"], AMBER, "避難港（386）", "Port of refuge (386)", "避難港（386）", { parts: ["no-ports-refuge-circle"], radius: 3.5 }),
];
const FAIRWAY_CATS: readonly PhCat[] = [
  cat("Hovedled", ["Hovedled"], CYAN, "主航道（214）", "Main fairway (214)", "主航路（214）"),
  cat("Biled", ["Biled"], BLUE, "次航道（926）", "Secondary fairway (926)", "副航路（926）"),
];
/**
 * 燈標常和港口（藍／青綠／橘）、航道（亮青／藍）同開，所以避開這四色。C-5 剩下的紫近藍、綠近青綠、灰近藍，
 * 後三類改取色盤庫 `map/palettes.ts` 的既有色（viridis／acton／batlow），與上述四色及彼此的 OKLab×100 色差 ≥ 17。
 */
const [LIGHT_LIME, LIGHT_PINK, LIGHT_OLIVE] = ["#b8de29", "#dea6c6", "#91862d"] as const;
const LIGHT_CATS: readonly PhCat[] = [
  cat("station", ["FS - Fyrstasjon"], ORANGE, "燈塔站（106）", "Lighthouse station (106)", "灯台（106）", { radius: 5.5 }),
  cat("light", ["FL - Fyrlykt"], MAGENTA, "小型燈塔（1,773，放大後顯示）", "Minor light (1,773, shown when zoomed in)", "小型灯台（1,773、拡大時に表示）", { radius: 3.5 }),
  cat("lantern", ["LA - Lanterne"], LIGHT_LIME, "航行燈（3,266，放大後顯示）", "Lantern (3,266, shown when zoomed in)", "航路灯（3,266、拡大時に表示）", { radius: 3 }),
  cat("hib", ["HIB - Hurtigbåtmerke med indirekte belysning"], LIGHT_PINK, "高速船標誌燈（2,301，放大後顯示）", "High-speed craft mark, indirectly lit (2,301, shown when zoomed in)", "高速船用標識灯（2,301、拡大時に表示）", { radius: 3 }),
  cat("buoy", ["LB - Lysbøye"], LIGHT_OLIVE, "燈浮標（253，放大後顯示）", "Light buoy (253, shown when zoomed in)", "灯浮標（253、拡大時に表示）", { radius: 3 }),
];
const LIGHT_COLOR: Record<string, L3> = {
  "Rød": l3("紅", "Red", "赤"), "Grønn": l3("綠", "Green", "緑"), Hvit: l3("白", "White", "白"), Gul: l3("黃", "Yellow", "黄"), Udefinert: l3("未標單一顏色", "No single colour given", "単一色の記載なし"),
};
const WIND_AREA_CATS: readonly PhCat[] = [
  cat("floating", ["Flytende"], BLUE, "適合浮動式（13）", "Suited to floating turbines (13)", "浮体式向き（13）"),
  cat("both", ["Flytende og bunnfast"], TEAL, "浮動與固定式皆可（4）", "Floating or bottom-fixed (4)", "浮体式・着床式とも可（4）"),
  cat("fixed", ["Bunnfast"], AMBER, "適合固定式（3）", "Suited to bottom-fixed turbines (3)", "着床式向き（3）"),
];
const MARITIME_CATS: readonly PhCat[] = [
  cat("baseline", ["baseline"], GREY, "領海基線", "Baseline", "領海基線"),
  cat("territorial_12nm", ["territorial_12nm"], CYAN, "領海 12 浬", "Territorial sea, 12 nm", "領海 12 海里"),
  cat("contiguous_24nm", ["contiguous_24nm"], TEAL, "鄰接區 24 浬", "Contiguous zone, 24 nm", "接続水域 24 海里"),
  cat("limit_200nm", ["limit_200nm"], BLUE, "200 浬界線", "200 nm limit", "200 海里線"),
  cat("agreed_boundary", ["agreed_boundary"], MAGENTA, "與鄰國的劃界線", "Boundary agreed with neighbours", "隣国との境界線"),
];
const MEDIUM: Record<string, L3> = {
  freshwater: l3("淡水", "Freshwater", "淡水"), saltwater: l3("海水", "Saltwater", "海水"), sediment: l3("底泥", "Sediment", "底質"), biota: l3("生物", "Biota", "生物"),
  groundwater: l3("地下水", "Groundwater", "地下水"), other: l3("其他", "Other", "その他"), unknown: l3("未標介質", "Medium not given", "媒体の記載なし"),
};
const WQ_CATS: readonly PhCat[] = [
  cat("freshwater", ["freshwater"], BLUE, "淡水（42,710）", "Freshwater (42,710)", "淡水（42,710）"),
  cat("saltwater", ["saltwater"], CYAN, "海水（10,906）", "Saltwater (10,906)", "海水（10,906）"),
  cat("sediment", ["sediment"], AMBER, "底泥（19,560）", "Sediment (19,560)", "底質（19,560）"),
  cat("biota", ["biota"], GREEN, "生物（3,022）", "Biota (3,022)", "生物（3,022）"),
  cat("other", ["groundwater", "other", "unknown"], GREY, "其他、未標介質（4,914）", "Other / medium not given (4,914)", "その他・記載なし（4,914）"),
];
const INDUSTRY_CATS: readonly PhCat[] = [
  cat("active", ["Aktiv"], ORANGE, "營運中（866）", "Active (866)", "操業中（866）"),
  cat("closed", ["Nedlagt"], GREY, "已停業（569）", "Closed (569)", "廃業（569）"),
];
const FLAG_REGISTERED: Record<string, L3> = { "1": l3("有登錄", "Registered", "登録あり"), "0": l3("未登錄", "None registered", "登録なし") };
const PROTECTION_CATS: readonly PhCat[] = [
  cat("flood", ["flood"], BLUE, "防洪（2,713）", "Flood protection (2,713)", "洪水対策（2,713）"),
  cat("erosion", ["erosion"], AMBER, "護岸、防沖刷（7,660）", "Erosion protection (7,660)", "護岸・侵食対策（7,660）"),
  cat("landslide", ["landslide"], MAGENTA, "防崩、防雪崩（270）", "Landslide / avalanche protection (270)", "土砂・雪崩対策（270）"),
];
const OUTDOOR_CATS: readonly PhCat[] = [
  cat("very", ["SvaertViktigFriluftslivsomraade"], GREEN, "非常重要（865）", "Very important (865)", "非常に重要（865）"),
  cat("important", ["ViktigFriluftslivsomraade"], TEAL, "重要（371）", "Important (371)", "重要（371）"),
  cat("registered", ["RegistrertFriluftslivsomraade"], AMBER, "已登錄（65）", "Registered (65)", "登録済み（65）"),
  cat("none", ["IkkeVerdisattFriluftslivsomraade", ""], GREY, "未評等（1,056）", "Not rated (1,056)", "未評価（1,056）"),
];
const SALMON_CATS: readonly PhCat[] = [
  cat("fjord", ["salmon_fjord"], CYAN, "國家鮭魚峽灣（30）", "National salmon fjord (30)", "国家サーモンフィヨルド（30）", { parts: ["no-salmon-fjords-fill"] }),
  cat("ranching", ["sea_ranching"], ORANGE, "海洋放牧場址（12）", "Sea ranching site (12)", "海洋牧場（12）", { parts: ["no-salmon-ranching-fill"] }),
];
const INCOME_CATS = seqCats([l3("<46 萬克朗", "<NOK 460k", "<46 万クローネ"), l3("46–48 萬", "460–480k", "46–48 万"), l3("48–50 萬", "480–500k", "48–50 万"), l3("50–52 萬", "500–520k", "50–52 万"), l3("52–55 萬", "520–550k", "52–55 万"), l3("≥55 萬", "≥550k", "≥55 万")], false);
const PRICE_CATS = seqCats([l3("<1.8 萬克朗／m²", "<NOK 18k/m²", "<1.8 万クローネ／m²"), l3("1.8–2.4 萬", "18–24k", "1.8–2.4 万"), l3("2.4–3 萬", "24–30k", "2.4–3 万"), l3("3–4 萬", "30–40k", "3–4 万"), l3("4–5.5 萬", "40–55k", "4–5.5 万"), l3("≥5.5 萬", "≥55k", "≥5.5 万")], true);
const STARTS_CATS = seqCats([l3("<0.5 戶／千人（含 0）", "<0.5 per 1,000 people (incl. 0)", "<0.5 戸／千人（0 を含む）"), same("0.5–1.5"), same("1.5–2.5"), same("2.5–4"), same("4–8"), same("≥8")], false);
const CENTRALITY_CATS: readonly PhCat[] = [
  cat("1", ["1"], SEQ6[5], "1 級（最中心，5）", "Level 1 (most central, 5)", "レベル 1（最も中心的、5）"), cat("2", ["2"], SEQ6[4], "2 級（21）", "Level 2 (21)", "レベル 2（21）"),
  cat("3", ["3"], SEQ6[3], "3 級（54）", "Level 3 (54)", "レベル 3（54）"), cat("4", ["4"], SEQ6[2], "4 級（65）", "Level 4 (65)", "レベル 4（65）"),
  cat("5", ["5"], SEQ6[1], "5 級（104）", "Level 5 (104)", "レベル 5（104）"), cat("6", ["6"], SEQ6[0], "6 級（最偏遠，108）", "Level 6 (least central, 108)", "レベル 6（最も周辺的、108）"),
];
/** 四個市鎮統計層共用同一支 PMTiles 與同一組 popup 欄位。 */
const STATS_FIELDS: readonly PhField[] = [
  { prop: "income_median_nok_2024", label: l3("所得中位數（2024）", "Median gross income (2024)", "所得中央値（2024）"), kind: "num", unit: "NOK" },
  { prop: "price_m2_nok", label: l3("住宅均價（近 4 季）", "Dwelling price (last 4 quarters)", "住宅価格（直近 4 四半期）"), kind: "num", unit: "NOK/m²" },
  { prop: "sales_4q", label: l3("成交件數（近 4 季）", "Sales (last 4 quarters)", "取引件数（直近 4 四半期）"), kind: "num" },
  { prop: "starts_per_1000", label: l3("每千人住宅動工（2025）", "Housing starts per 1,000 (2025)", "千人当たり着工（2025）"), kind: "num", digits: 2, unit: l3("戶", "dwellings", "戸") },
  { prop: "dwellings_started_2025", label: l3("住宅動工（2025）", "Dwellings started (2025)", "住宅着工（2025）"), kind: "num", unit: l3("戶", "dwellings", "戸") },
  { prop: "dwellings_completed_2025", label: l3("住宅完工（2025）", "Dwellings completed (2025)", "住宅完成（2025）"), kind: "num", unit: l3("戶", "dwellings", "戸") },
  { prop: "centrality", label: l3("中心性（1 最中心）", "Centrality (1 = most central)", "中心性（1 が最も中心的）"), kind: "code" },
  { prop: "population_2026", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
  { prop: "fylke_name", label: l3("郡（fylke）", "County (fylke)", "県（fylke）") },
];
const NO_PRICE: PhNote = { text: l3("住宅均價無資料（SSB 不公開成交少的市鎮；不是 0）", "No dwelling price (SSB withholds municipalities with few sales; not zero)", "住宅価格はデータなし（SSB は取引の少ない自治体を非公開、0 ではない）"), when: (p) => p.price_m2_nok == null };
type StatsKey = "noIncomeMedian" | "noHousingPrice" | "noHousingStarts" | "noCentrality";
const statsSpec = (key: StatsKey, sourceId: string, layerId: string, color: string, getter: PhCatGetter, cats: readonly PhCat[], titleNote: L3, notes: readonly L3[], table: string, sourceUrl: string, load: L3): NoLayerSpec => ({
  key, file: "no_municipal_stats.pmtiles", sourceId, srcMinzoom: 3, srcMaxzoom: 11, color, count: 357,
  parts: [{ id: layerId, sourceLayer: "kommune", geom: "fill", minzoom: 3, cat: getter }],
  cats, legendTitleNote: titleNote, title: { props: ["kommune_name"], fallback: l3("市鎮", "Municipality", "自治体") }, fields: STATS_FIELDS,
  legendNotes: notes, popupNotes: [NO_PRICE], sourceOrg: `Statistisk sentralbyrå (SSB), ${table}; boundaries © Kartverket`, sourceUrl,
  license: CCBY4, fetchedAt: NO_FILL_FETCHED_AT, opacity: 0.7, loading: load,
});

export const NO_DATA_SPECS: readonly NoLayerSpec[] = [
  {
    key: "noAdminBoundaries", file: "no_admin_boundaries.pmtiles", sourceId: "no-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 12, color: "#9ca3af", count: 373,
    parts: [
      { id: "no-admin-kommune-line", sourceLayer: "kommune", geom: "line", minzoom: 5, cat: constGetter("kommune"), lineWidth: { kommune: [0.6, 1.1] } },
      { id: "no-admin-fylke-line", sourceLayer: "fylke", geom: "line", minzoom: 3, cat: constGetter("fylke"), lineWidth: { fylke: [1.2, 2] } },
      { id: "no-admin-country-line", sourceLayer: "country", geom: "line", minzoom: 2, cat: constGetter("country"), lineWidth: { country: [1.6, 2.6] } },
      // 透明面只當點選範圍（市鎮在上，z5 起點到市鎮；z3–5 點到郡）
      { id: "no-admin-fylke-fill", sourceLayer: "fylke", geom: "fill", minzoom: 3, cat: constGetter("fylke"), fillOpacity: 0 },
      { id: "no-admin-kommune-fill", sourceLayer: "kommune", geom: "fill", minzoom: 5, cat: constGetter("kommune"), fillOpacity: 0 },
    ],
    cats: ADMIN_CATS,
    title: { props: ["kommune_name", "fylke_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "kommune_code", label: l3("市鎮代碼", "Municipality code", "自治体コード"), kind: "code" },
      { prop: "fylke_name", label: l3("郡（fylke）", "County (fylke)", "県（fylke）"), unlessSameAs: "kommune_name" },
      { prop: "fylke_code", label: l3("郡代碼", "County code", "県コード"), kind: "code" },
      { prop: "kommune_count", label: l3("市鎮數", "Municipalities", "自治体数"), kind: "num" },
      { prop: "sami_admin_area", label: l3("薩米語行政區", "Sámi language administrative area", "サーミ語行政区域"), map: { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") } },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
    ],
    legendNotes: [
      l3("Kartverket 2026 行政區界：郡 15、市鎮 357；地圖上的面已扣掉海面（N500），法定面含基線內海域", "Kartverket 2026: 15 counties, 357 municipalities; displayed polygons have sea removed (N500), legal polygons include inner waters", "Kartverket 2026：県 15・自治体 357。表示面は海面（N500）を除去、法定面は基線内水域を含む"),
      NO_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "Kartverket — Administrative enheter (fylker, kommuner) 2026; N500 Kartdata", sourceUrl: "https://kartkatalog.geonorge.no/metadata/administrative-enheter-kommuner/041f1e6e-bdbc-4091-b48f-8a5990f3cc5b",
    license: CCBY4, fetchedAt: NO_FETCHED_AT, opacity: 0.85, loading: loading("挪威行政邊界載入中", "Loading Norway boundaries", "ノルウェーの行政境界を読み込み中"),
  },
  {
    key: "noPopulation", file: "no_population_v2.pmtiles", sourceId: "no-population", srcMinzoom: 3, srcMaxzoom: 11, color: "#f59e0b", count: 357,
    parts: [{ id: "no-population-fill", sourceLayer: "kommune", geom: "fill", minzoom: 3, cat: densityGetter }],
    cats: DENSITY_CATS, legendTitleNote: l3("人口密度（人／km² 陸地，2026-01-01）", "Population density (people/km² of land, 2026-01-01)", "人口密度（人／km² 陸地、2026-01-01）"),
    title: { props: ["kommune_name"], fallback: l3("市鎮", "Municipality", "自治体") },
    fields: [
      { prop: "population_2026", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "share_67plus_pct", label: l3("67 歲以上比例", "Share aged 67+", "67 歳以上の割合"), kind: "num", digits: 1, unit: "%" },
      { prop: "change_pct_10y", label: l3("10 年人口變化（2016→2026）", "10-year change (2016→2026)", "10 年人口増減（2016→2026）"), kind: "num", digits: 1, unit: "%" },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      { prop: "fylke_name", label: l3("郡（fylke）", "County (fylke)", "県（fylke）") },
    ],
    legendNotes: [
      l3("SSB 表 07459（2026-01-01 登記人口），市鎮合計 5,627,400＝全國值；級距依挪威分布，與其他國家不可直接比色", "SSB table 07459 (registered population 2026-01-01); municipal sum 5,627,400 = national total; classes follow the Norwegian distribution", "SSB 表 07459（2026-01-01 登録人口）。自治体合計 5,627,400＝全国値。区分はノルウェー内の分布"),
      l3("10 年變化只有 2016 年以來界線沒變的 83 市鎮有值，其餘因合併改制不可比（未涵蓋，不是 0）", "10-year change is only available for the 83 municipalities with unchanged boundaries since 2016; others are not comparable after mergers", "10 年増減は 2016 年以降境界不変の 83 自治体のみ。その他は合併で比較不可"),
    ],
    popupNotes: [], sourceOrg: "Statistisk sentralbyrå (SSB), table 07459; boundaries © Kartverket", sourceUrl: "https://www.ssb.no/statbank/table/07459",
    license: CCBY4, fetchedAt: NO_FETCHED_AT, opacity: 0.7, loading: loading("挪威人口載入中", "Loading Norway population", "ノルウェーの人口を読み込み中"),
  },
  {
    key: "noMajorRoads", file: "no_major_roads.pmtiles", sourceId: "no-major-roads", srcMinzoom: 3, srcMaxzoom: 12, color: "#ef4614", count: 20_982,
    parts: [
      { id: "no-major-roads-line", sourceLayer: "roads", geom: "line", minzoom: 3, cat: propGetter("category"), lineWidth: { E: [1.6, 3], R: [1.2, 2.2], F: [0.6, 1.2] }, filter: ["any", ["!=", ["get", "category"], "F"], [">=", ["zoom"], 6]] },
    ],
    cats: ROAD_CATS,
    title: { props: ["ref"], fallback: l3("道路", "Road", "道路") },
    fields: [
      { prop: "category", label: l3("道路等級", "Road category", "道路区分"), map: { E: l3("歐洲公路", "European route", "欧州道路"), R: l3("國道", "National road", "国道"), F: l3("郡道", "County road", "県道") } },
      { prop: "road_type", label: l3("型式", "Type", "種別"), map: { enkelBilveg: l3("一般道路", "Road", "一般道路"), bilferje: l3("汽車渡輪航線", "Car ferry route", "カーフェリー航路") } },
      { prop: "motorway", label: l3("快速道路", "Motorway", "高速道路"), map: { motorveg: l3("高速公路", "Motorway", "高速道路"), motortrafikkveg: l3("汽車專用道", "Expressway", "自動車専用道路"), IkkeMotorveg: l3("否", "No", "いいえ") } },
      { prop: "medium", label: l3("位置", "Position", "位置"), map: { T: l3("地面", "On ground", "地上"), U: l3("隧道", "Tunnel", "トンネル"), L: l3("橋梁", "Bridge", "橋") } },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Kartverket N500（道路由 NVDB 概括，非逐車道幾何）：E 6,474 km、R 3,614 km、F 43,540 km；市鎮道路與私人道路不含；郡道放大後顯示", "Kartverket N500 (generalised from NVDB): E 6,474 km, R 3,614 km, F 43,540 km; municipal and private roads excluded; county roads when zoomed in", "Kartverket N500（NVDB から概括）：E 6,474 km・R 3,614 km・F 43,540 km。自治体道・私道は含まない。県道は拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: "Kartverket — N500 Kartdata (roads generalised from NVDB)", sourceUrl: "https://kartkatalog.geonorge.no/metadata/58e0dbf8-0d47-47c8-8086-107a3fa2dfa4",
    license: CCBY4, fetchedAt: NO_FETCHED_AT, loading: loading("挪威主要道路載入中", "Loading Norway major roads", "ノルウェーの主要道路を読み込み中"),
  },
  {
    key: "noRailways", file: "no_railways.pmtiles", sourceId: "no-railways", srcMinzoom: 3, srcMaxzoom: 14, color: "#978fff", count: 9_016,
    parts: [
      { id: "no-railways-line", sourceLayer: "lines", geom: "line", minzoom: 3, cat: propGetter("status"), lineWidth: { I: [1.4, 2.6], M: [0.8, 1.4], F: [0.8, 1.4], N: [0.6, 1.1], P: [0.8, 1.4] }, dashed: false },
      point("no-railways-stations-circle", "stations", 6, constGetter("S"), { filter: ["!", ["has", "valid_to"]] }),
    ],
    cats: RAIL_CATS, defaultCats: ["I", "M", "station"], dashLabel: null,
    title: { props: ["name", "line_name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "line_name", label: l3("路線", "Line", "路線"), unlessSameAs: "name" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: RAIL_STATUS },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Bane NOR 路網 8,172 段（含停駛線、博物館鐵道、規劃路線；預設只開營運中與博物館鐵道）、車站 844 處中仍在使用的 530 處（放大後顯示）", "Bane NOR network, 8,172 segments (incl. closed, heritage and planned; default shows in-service and heritage); 530 of 844 stations still in use, shown when zoomed in", "Bane NOR 路線網 8,172 区間（廃線・保存鉄道・計画を含む。既定は営業中と保存鉄道）。駅 844 のうち現役 530（拡大時に表示）")],
    popupNotes: [NEAREST], sourceOrg: "Bane NOR — Banenettverk", sourceUrl: "https://kartkatalog.geonorge.no/metadata/banenettverk/",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威鐵路載入中", "Loading Norway railways", "ノルウェーの鉄道を読み込み中"),
  },
  {
    key: "noTransitStops", file: "no_transit_stops.pmtiles", sourceId: "no-transit-stops", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 55_169, heat: { intensity: 2 },
    parts: [
      point("no-transit-hubs-circle", "hubs", 5, modeGetter),
      point("no-transit-stops-circle", "stops", 9, modeGetter, { small: true }),
    ],
    cats: STOP_CATS, otherColor: GREY, otherLabel: l3("其他（纜車、未標運具）", "Other (cableway, mode not given)", "その他（索道・手段未記入）"),
    title: { props: ["name"], fallback: l3("公共運輸站", "Public transport stop", "公共交通の停留所") },
    fields: [
      { prop: "stop_type", label: l3("站點類型", "Stop type", "停留所種別"), map: STOP_TYPE },
      { prop: "quays", label: l3("月台、站牌數", "Quays", "乗り場数"), kind: "num" },
      { prop: "nsr_id", label: l3("NSR 編號", "NSR ID", "NSR ID"), kind: "code" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Entur 全國站點登記（NSR）：轉乘樞紐 861（放大後顯示）、一般站點 54,308（放大後顯示）；只收母站，不含個別月台", "Entur National Stop Register (NSR): 861 hubs (when zoomed in), 54,308 stops (when zoomed in); parent stop places only", "Entur 全国停留所登録（NSR）：乗換拠点 861（拡大時に表示）・停留所 54,308（拡大時に表示）。親停留所のみ")],
    popupNotes: [NEAREST], sourceOrg: "Entur — Nasjonalt stoppestedsregister (NSR)", sourceUrl: "https://developer.entur.org/stops-and-timetable-data",
    license: NLOD2, fetchedAt: NO_FETCHED_AT, loading: loading("挪威公共運輸站點載入中", "Loading Norway transit stops", "ノルウェーの公共交通停留所を読み込み中"),
  },
  {
    key: "noAirports", file: "no_airports.pmtiles", sourceId: "no-airports", srcMinzoom: 2, srcMaxzoom: 14, color: "#d749c7", count: 42,
    parts: [point("no-airports-circle", "airports", 2, constGetter("airport"))],
    cats: [cat("airport", ["airport"], MAGENTA, "Avinor 機場（42）", "Avinor airport (42)", "Avinor 空港（42）", { radius: 5 })],
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      { prop: "iata", label: l3("IATA", "IATA", "IATA"), kind: "code" },
      { prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Avinor 營運的國營機場 43 座，Svalbard 的 Longyearbyen 不在本國範圍（42）；私人機場不含", "43 state airports operated by Avinor; Longyearbyen (Svalbard) is out of scope (42 shown); private airfields excluded", "Avinor が運営する国営空港 43。スヴァールバルのロングイェールビーンは範囲外（42）。私設飛行場は含まない")],
    popupNotes: [], sourceOrg: "Avinor / Kartverket — Lufthavn-punkt Avinor", sourceUrl: "https://kartkatalog.geonorge.no/",
    license: l3("無使用限制（INSPIRE noConditionsApply）", "No conditions apply (INSPIRE)", "利用制限なし（INSPIRE noConditionsApply）"), fetchedAt: NO_FETCHED_AT, loading: loading("挪威機場載入中", "Loading Norway airports", "ノルウェーの空港を読み込み中"),
  },
  {
    key: "noHydropower", file: "no_hydropower.pmtiles", sourceId: "no-hydropower", srcMinzoom: 3, srcMaxzoom: 14, color: "#2d82ff", count: 3_439,
    parts: [
      { id: "no-hydropower-reservoirs-fill", sourceLayer: "reservoirs", geom: "fill", minzoom: 5, cat: constGetter("reservoir"), fillOpacity: 0.6 },
      point("no-hydropower-plants-circle", "plants", 3, propGetter("plant_type"), { size: MW_BANDS, filter: ["any", ["!", ["in", ["get", "plant_type"], ["literal", ["Mini", "Mikro"]]]], [">=", ["zoom"], 6]] }),
    ],
    cats: HYDRO_CATS, sizeLegend: [MW_BANDS],
    title: { props: ["name"], fallback: l3("水力電廠", "Hydropower plant", "水力発電所") },
    fields: [
      { prop: "plant_type", label: l3("類型", "Type", "種別"), map: HYDRO_TYPE },
      { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW", digits: 1 },
      { prop: "head_m", label: l3("落差", "Head", "落差"), kind: "num", unit: "m", digits: 1 },
      { prop: "year_in_service", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      { prop: "river", label: l3("河川", "River", "河川") },
      { prop: "plant_name", label: l3("所屬電廠", "Plant", "所属発電所") },
      { prop: "area_km2", label: l3("水面積", "Water area", "水面積"), kind: "area" },
      { prop: "volume_mm3", label: l3("有效容量", "Storage volume", "有効貯水量"), kind: "num", unit: "Mm³", digits: 1 },
      { prop: "hrv_masl", label: l3("最高調節水位", "Highest regulated level", "最高調整水位"), kind: "num", unit: "m", digits: 1 },
      { prop: "lrv_masl", label: l3("最低調節水位", "Lowest regulated level", "最低調整水位"), kind: "num", unit: "m", digits: 1 },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 運轉中水力電廠 1,894 座（挪威約九成電力）、調節水庫 1,545 處（放大後顯示）", "NVE: 1,894 operating hydropower plants (about 90% of Norway's power) and 1,545 regulated reservoirs (when zoomed in)", "NVE：稼働中の水力発電所 1,894（国内電力の約 9 割）・調整池 1,545（拡大時に表示）")],
    popupNotes: [NEAREST], sourceOrg: "NVE — Vannkraftverk, Magasin", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Vannkraft1/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威水力電廠載入中", "Loading Norway hydropower", "ノルウェーの水力発電所を読み込み中"),
  },
  {
    key: "noPowerGrid", file: "no_power_grid.pmtiles", sourceId: "no-power-grid", srcMinzoom: 3, srcMaxzoom: 14, color: "#ef4614", count: 5_901,
    parts: [
      { id: "no-power-grid-lines-line", sourceLayer: "lines", geom: "line", minzoom: 3, cat: propGetter("line_class"), lineWidth: { transmission: [1.6, 2.8], regional: [0.7, 1.4], subsea_cable: [0.9, 1.6] }, filter: ["any", ["!=", ["get", "line_class"], "regional"], [">=", ["zoom"], 6]] },
      point("no-power-grid-substations-circle", "substations", 4, subGetter, { small: true, filter: ["any", [">=", ["to-number", ["coalesce", ["get", "voltage_kv"], 0]], 300], [">=", ["zoom"], 7]] }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("輸電線／變電所", "Power line / substation", "送電線／変電所") },
    fields: [
      { prop: "line_class", label: l3("網別", "Grid level", "系統区分"), map: { transmission: l3("輸電網", "Transmission", "基幹送電網"), regional: l3("區域網", "Regional", "地域送電網"), subsea_cable: l3("海底電纜", "Subsea cable", "海底ケーブル") } },
      { prop: "voltage_kv", label: l3("電壓", "Voltage", "電圧"), kind: "num", unit: "kV" },
      { prop: "operator", label: l3("營運者", "Operator", "事業者") },
      { prop: "year_in_service", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 電網：輸電線 4,707 段（區域網放大後顯示）、變電所 1,194 處（<300 kV 放大後顯示）；配電網不含", "NVE grid: 4,707 line segments (regional when zoomed in), 1,194 substations (<300 kV when zoomed in); distribution grid excluded", "NVE 送電網：線 4,707 区間（地域網拡大時に表示）・変電所 1,194（<300 kV は拡大時に表示）。配電網は含まない")],
    popupNotes: [NEAREST], sourceOrg: "NVE — Nettanlegg", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Nettanlegg5/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威電網載入中", "Loading Norway power grid", "ノルウェーの送電網を読み込み中"),
  },
  {
    key: "noWindPower", file: "no_wind_power.pmtiles", sourceId: "no-wind-power", srcMinzoom: 3, srcMaxzoom: 14, color: "#00b6a6", count: 1_522,
    parts: [
      { id: "no-wind-areas-fill", sourceLayer: "areas", geom: "fill", minzoom: 6, cat: constGetter("area"), fillOpacity: 0.4 },
      point("no-wind-turbines-circle", "turbines", 8, constGetter("turbine"), { small: true }),
      point("no-wind-parks-circle", "parks", 3, constGetter("park")),
    ],
    cats: WIND_CATS,
    title: { props: ["name"], fallback: l3("風場", "Wind farm", "ウィンドファーム") },
    fields: [
      { prop: "capacity_mw", label: l3("核准容量", "Licensed capacity", "許可容量"), kind: "num", unit: "MW", digits: 1 },
      { prop: "capacity_mw_in_operation", label: l3("運轉容量", "Capacity in operation", "運転中容量"), kind: "num", unit: "MW", digits: 1 },
      { prop: "turbines", label: l3("風機數", "Turbines", "風車数"), kind: "num" },
      { prop: "expected_gwh", label: l3("預期年發電量", "Expected annual output", "想定年間発電量"), kind: "num", unit: "GWh", digits: 0 },
      { prop: "first_operation_year", label: l3("首次併網年", "First in operation", "運転開始年"), kind: "year" },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 運轉中陸上風場 63 座、風機 1,384 座、核准範圍 75 處；離岸風電不含", "NVE: 63 onshore wind farms in operation, 1,384 turbines, 75 licensed areas; offshore wind excluded", "NVE：稼働中の陸上ウィンドファーム 63・風車 1,384・許可区域 75。洋上風力は含まない")],
    popupNotes: [], sourceOrg: "NVE — Vindkraftverk", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Vindkraft2/MapServer",
    license: NLOD2, fetchedAt: NO_FETCHED_AT, loading: loading("挪威風電載入中", "Loading Norway wind power", "ノルウェーの風力発電を読み込み中"),
  },
  {
    key: "noPetroleum", file: "no_petroleum.pmtiles", sourceId: "no-petroleum", srcMinzoom: 3, srcMaxzoom: 13, color: "#ffa41b", count: 1_002,
    parts: [
      { id: "no-petroleum-fields-fill", sourceLayer: "fields", geom: "fill", minzoom: 3, cat: propGetter("hc_type"), fillOpacity: 0.45, lowZoomHalo: { maxzoom: 7 } },
      { id: "no-petroleum-pipelines-line", sourceLayer: "pipelines", geom: "line", minzoom: 3, cat: propGetter("medium"), filter: ["==", ["get", "phase"], "IN SERVICE"] },
      point("no-petroleum-facilities-circle", "facilities", 5, constGetter("facility"), { small: true }),
    ],
    cats: PETRO_FIELD_CATS,
    title: { props: ["name"], fallback: l3("油氣設施", "Petroleum facility", "石油・ガス施設") },
    fields: [
      { prop: "status", label: l3("油氣田狀態", "Field status", "油ガス田の状態"), map: { Producing: l3("生產中", "Producing", "生産中"), "Shut down": l3("停產", "Shut down", "停止"), "Approved for production": l3("核准開發", "Approved for production", "開発承認") } },
      { prop: "phase", label: l3("階段", "Phase", "段階") },
      { prop: "kind", label: l3("設施型式", "Facility kind", "施設形式") },
      { prop: "functions", label: l3("功能", "Functions", "機能") },
      { prop: "medium", label: l3("輸送物", "Medium", "輸送物") },
      { prop: "dimension_in", label: l3("管徑", "Diameter", "管径"), kind: "num", unit: "in" },
      { prop: "from_facility", label: l3("起點", "From", "起点") },
      { prop: "to_facility", label: l3("終點", "To", "終点") },
      { prop: "operator", label: l3("作業者", "Operator", "オペレーター") },
      { prop: "water_depth_m", label: l3("水深", "Water depth", "水深"), kind: "num", unit: "m" },
      { prop: "discovery_year", label: l3("發現年", "Discovery year", "発見年"), kind: "year" },
      { prop: "startup_year", label: l3("投產年", "Start-up year", "操業開始年"), kind: "year" },
      { prop: "main_area", label: l3("海域", "Sea area", "海域") },
    ],
    legendNotes: [
      l3("Sokkeldirektoratet：油氣田 141、運轉中管線、固定設施 784 處（放大後顯示）；另 232 處浮動平台、船舶無固定座標未收", "Norwegian Offshore Directorate: 141 fields, pipelines in service, 784 fixed facilities (when zoomed in); 232 floating units without fixed position omitted", "ノルウェー大陸棚局：油ガス田 141・運用中パイプライン・固定施設 784（拡大時に表示）。位置のない浮体 232 は未収録"),
      l3("海域設施不屬任何市鎮；管線含通往英國、德國等的跨境段", "Offshore features have no municipality; pipelines include cross-border segments to the UK, Germany etc.", "海域施設は自治体に属さない。パイプラインは英国・ドイツ等への越境区間を含む"),
    ],
    popupNotes: [], sourceOrg: "Sokkeldirektoratet (Norwegian Offshore Directorate) — FactMaps", sourceUrl: "https://factmaps.sodir.no/",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威油氣設施載入中", "Loading Norway petroleum", "ノルウェーの石油・ガス施設を読み込み中"),
  },
  {
    key: "noFuelCharging", file: "no_fuel_charging.pmtiles", sourceId: "no-fuel-charging", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 5_274,
    parts: [
      point("no-fuel-circle", "fuel", 6, constGetter("fuel")),
      point("no-charging-circle", "charging", 6, constGetter("charging")),
    ],
    cats: [
      cat("charging", ["charging"], CYAN, "電動車充電站（2,897）", "EV charging station (2,897)", "EV 充電ステーション（2,897）"),
      cat("fuel", ["fuel"], ORANGE, "加油站（2,377）", "Fuel station (2,377)", "ガソリンスタンド（2,377）"),
    ],
    title: { props: ["name", "brand"], fallback: l3("加油、充電站", "Fuel / charging station", "給油・充電所") },
    fields: [
      { prop: "brand", label: l3("品牌", "Brand", "ブランド"), unlessSameAs: "name" },
      { prop: "operator", label: l3("營運者", "Operator", "事業者") },
      { prop: "capacity", label: l3("充電車位", "Charging bays", "充電台数"), kind: "num" },
      { prop: "socket_type2", label: l3("Type 2 插座", "Type 2 sockets", "Type 2 コンセント"), kind: "code" },
      { prop: "socket_chademo", label: l3("CHAdeMO 插座", "CHAdeMO sockets", "CHAdeMO コネクタ"), kind: "code" },
      { prop: "fee", label: l3("收費", "Fee", "有料"), map: YES_NO },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("OpenStreetMap（Geofabrik 2026-11-30）：官方加油站名冊沒有座標，官方充電站登記 NOBIL 要申請金鑰，以 OSM 補缺；放大後顯示", "OpenStreetMap (Geofabrik 2026-11-30): the official station register has no coordinates and NOBIL requires an API key; OSM gap-fill, shown when zoomed in", "OpenStreetMap（Geofabrik 2026-11-30）：公式名簿に座標がなく NOBIL は API キーが必要なため OSM で補完。拡大時に表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: "© OpenStreetMap contributors (Geofabrik norway-latest 2026-11-30)", sourceUrl: "https://www.openstreetmap.org/copyright",
    license: ODBL, fetchedAt: NO_FETCHED_AT, sourceNotes: [OSM_NOTE], loading: loading("挪威加油充電站載入中", "Loading Norway fuel & charging", "ノルウェーの給油・充電所を読み込み中"),
  },
  {
    key: "noSchools", file: "no_schools.pmtiles", sourceId: "no-schools", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 3_723,
    parts: [point("no-schools-circle", "schools", 6, propGetter("level"))],
    cats: SCHOOL_CATS,
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      { prop: "level", label: l3("學制", "Level", "学校段階"), map: { grunnskole: l3("國中小", "Primary & lower secondary", "小中学校"), videregaende: l3("高中", "Upper secondary", "高校") } },
      { prop: "ownership", label: l3("公私立", "Ownership", "設置者"), map: OWNERSHIP },
      { prop: "lowest_grade", label: l3("最低年級", "Lowest grade", "最低学年"), kind: "num" },
      { prop: "highest_grade", label: l3("最高年級", "Highest grade", "最高学年"), kind: "num" },
      { prop: "pupils", label: l3("學生數", "Pupils", "児童生徒数"), kind: "num" },
      { prop: "staff", label: l3("教職員數", "Staff", "教職員数"), kind: "num" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Udir 學校名冊：國中小 3,128、高中 595；地址欄不輸出；放大後顯示", "Udir school register: 3,128 primary / lower secondary and 595 upper secondary schools; addresses omitted; shown when zoomed in", "Udir 学校名簿：小中学校 3,128・高校 595。住所は出力しない。拡大時に表示")],
    popupNotes: [], sourceOrg: "Utdanningsdirektoratet (Udir) — Grunnskoler, Videregående skoler", sourceUrl: "https://kartkatalog.geonorge.no/",
    license: l3("國中小 CC BY 4.0／高中 NLOD 1.0", "Primary CC BY 4.0 / upper secondary NLOD 1.0", "小中学校 CC BY 4.0／高校 NLOD 1.0"), fetchedAt: NO_FETCHED_AT, loading: loading("挪威學校載入中", "Loading Norway schools", "ノルウェーの学校を読み込み中"),
  },
  {
    key: "noHealthFacilities", file: "no_health_facilities.pmtiles", sourceId: "no-health-facilities", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 599,
    parts: [point("no-health-circle", "facilities", 5, healthGetter)],
    cats: HEALTH_CATS,
    title: { props: ["name"], fallback: l3("醫療院所", "Healthcare facility", "医療機関") },
    fields: [
      { prop: "specialty", label: l3("專科（原文）", "Specialty (source)", "専門（原文）") },
      { prop: "public_private", label: l3("公私立", "Ownership", "設置者"), map: OWNERSHIP },
      { prop: "city", label: l3("城市", "City", "都市") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("歐盟 GISCO 醫療設施 2026（來源：挪威衛生主管機關）：專科醫院、精神醫療院區 599 處；基層診所不含", "EU GISCO healthcare 2026 (from Norwegian health authorities): 599 specialist hospitals and mental-health units; primary care excluded", "EU GISCO 医療施設 2026（ノルウェー保健当局）：専門病院・精神医療拠点 599。プライマリケアは含まない")],
    popupNotes: [], sourceOrg: "European Union, GISCO — Healthcare services 2026", sourceUrl: "https://gisco-services.ec.europa.eu/pub/healthcare/",
    license: l3("歐盟執委會再利用政策（CC BY 4.0）", "European Commission reuse policy (CC BY 4.0)", "欧州委員会再利用方針（CC BY 4.0）"), fetchedAt: NO_FETCHED_AT, loading: loading("挪威醫療院所載入中", "Loading Norway healthcare", "ノルウェーの医療機関を読み込み中"),
  },
  {
    key: "noProtectedAreas", file: "no_protected_areas.pmtiles", sourceId: "no-protected-areas", srcMinzoom: 4, srcMaxzoom: 13, color: "#0c9743", count: 3_537,
    parts: [
      { id: "no-protected-fill", sourceLayer: "protected", geom: "fill", minzoom: 4, cat: propGetter("protection_group"), fillOpacity: 0.5 },
      { id: "no-ramsar-line", sourceLayer: "ramsar", geom: "line", minzoom: 4, cat: constGetter("ramsar"), dashed: true },
    ],
    cats: PROTECT_CATS, dashLabel: null,
    title: { props: ["official_name", "name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [
      { prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" },
      { prop: "protection_form", label: l3("保護形式（原文）", "Protection form (source)", "保護形式（原文）") },
      { prop: "iucn", label: l3("IUCN 分類", "IUCN category", "IUCN 区分"), kind: "code" },
      { prop: "protected_date", label: l3("劃設日期", "Protected since", "指定日"), kind: "code" },
      { prop: "site_number", label: l3("Ramsar 編號", "Ramsar site no.", "ラムサール番号"), kind: "code" },
      { prop: "authority", label: l3("管理機關", "Management authority", "管理機関") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Miljødirektoratet 自然保護區 3,483 處（國家公園 41）＋Ramsar 濕地 54 處；挪威非歐盟會員，無 Natura 2000", "Miljødirektoratet: 3,483 protected areas (41 national parks) + 54 Ramsar sites; Norway is not in the EU (no Natura 2000)", "Miljødirektoratet：保護区 3,483（国立公園 41）＋ラムサール湿地 54。ノルウェーは EU 非加盟（Natura 2000 なし）")],
    popupNotes: [], sourceOrg: "Miljødirektoratet — Naturvernområder, Ramsarområder", sourceUrl: "https://kart3.miljodirektoratet.no/arcgis/rest/services/vern/MapServer",
    license: l3("保護區 NLOD 2.0／Ramsar NLOD 1.0", "Protected areas NLOD 2.0 / Ramsar NLOD 1.0", "保護区 NLOD 2.0／ラムサール NLOD 1.0"), fetchedAt: NO_FETCHED_AT, loading: loading("挪威保護區載入中", "Loading Norway protected areas", "ノルウェーの保護区を読み込み中"),
  },
  {
    key: "noGlaciers", file: "no_glaciers.pmtiles", sourceId: "no-glaciers", srcMinzoom: 4, srcMaxzoom: 13, color: "#00daff", count: 6_743,
    parts: [{ id: "no-glaciers-fill", sourceLayer: "glaciers", geom: "fill", minzoom: 4, cat: constGetter("glacier"), fillOpacity: 0.75 }],
    cats: GLACIER_CATS,
    title: { props: ["name"], fallback: l3("冰河", "Glacier", "氷河") },
    fields: [
      { prop: "glacier_type", label: l3("冰河類型", "Glacier type", "氷河の種類"), map: GLACIER_TYPE },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "min_masl", label: l3("最低海拔", "Lowest elevation", "最低標高"), kind: "num", unit: "m" },
      { prop: "max_masl", label: l3("最高海拔", "Highest elevation", "最高標高"), kind: "num", unit: "m" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 冰河圖集（Breatlas）：6,743 條冰河，輪廓取自 2018–2019 Sentinel-2 影像", "NVE Glacier Atlas: 6,743 glaciers, outlines from 2018–2019 Sentinel-2 imagery", "NVE 氷河アトラス：氷河 6,743。輪郭は 2018–2019 年の Sentinel-2 画像から")],
    popupNotes: [NEAREST], sourceOrg: "NVE — Breatlas (Bre2)", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Bre2/MapServer",
    license: NLOD2, fetchedAt: NO_FETCHED_AT, loading: loading("挪威冰河載入中", "Loading Norway glaciers", "ノルウェーの氷河を読み込み中"),
  },
  {
    key: "noLandslideEvents", file: "no_landslide_events.pmtiles", sourceId: "no-landslide-events", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 18_337, heat: { intensity: 2 },
    parts: [point("no-landslide-events-circle", "events", 5, slideGetter, { small: true })],
    cats: SLIDE_CATS,
    title: { props: ["name"], fallback: l3("山崩、雪崩事件", "Landslide / avalanche event", "地すべり・雪崩の事象") },
    fields: [
      { prop: "slide_type", label: l3("類型", "Type", "種別"), map: SLIDE_TYPE },
      { prop: "event_date", label: l3("發生日", "Date", "発生日"), kind: "code" },
      { prop: "position_quality", label: l3("位置精度", "Position accuracy", "位置精度"), map: { Eksakt: l3("精確", "Exact", "正確"), "Ikke reg": l3("未登記", "Not registered", "未登録"), Usikkert: l3("不確定", "Uncertain", "不確か") } },
      { prop: "trigger", label: l3("觸發原因（原文）", "Trigger (source)", "誘因（原文）") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [
      l3("NVE 全國山崩事件資料庫 18,337 筆（含雪崩、落石、土石流、快黏土）；早年紀錄多由文獻回推，位置精度不一", "NVE national landslide database, 18,337 events (avalanches, rockfall, debris flows, quick clay); older records reconstructed from documents, varying accuracy", "NVE 全国斜面災害データベース 18,337 件（雪崩・落石・土石流・クイッククレイ）。古い記録は文献から復元し精度はまちまち"),
      l3("只是登記的事件，沒有紀錄不代表沒發生", "Registered events only; no record does not mean none occurred", "登録事象のみ。記録がないことは発生がないことを意味しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "NVE — Skredhendelser", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Skredhendelser1/MapServer",
    license: "CC BY 3.0 NO", fetchedAt: NO_FETCHED_AT, loading: loading("挪威山崩事件載入中", "Loading Norway landslide events", "ノルウェーの斜面災害を読み込み中"),
  },
  {
    key: "noMountainHuts", file: "no_mountain_huts.pmtiles", sourceId: "no-mountain-huts", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 957,
    parts: [point("no-mountain-huts-circle", "huts", 6, propGetter("hut_type"))],
    cats: HUT_CATS,
    title: { props: ["name"], fallback: l3("山屋", "Mountain hut", "山小屋") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "capacity", label: l3("床位", "Beds", "収容人数"), kind: "num" },
      { prop: "fee", label: l3("收費", "Fee", "有料"), map: { ...YES_NO, donation: l3("自由捐獻", "Donation", "寄付制") } },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("OpenStreetMap 山屋與避難小屋 957 處（DNT 山屋見營運者欄）；官方步道資料庫不含山屋；放大後顯示", "OpenStreetMap mountain and wilderness huts, 957 (DNT shown in operator); the official trail database has no huts; shown when zoomed in", "OpenStreetMap の山小屋・避難小屋 957（DNT は運営者欄）。公式登山道 DB に山小屋はない。拡大時に表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: "© OpenStreetMap contributors (Geofabrik norway-latest 2026-11-30)", sourceUrl: "https://www.openstreetmap.org/copyright",
    license: ODBL, fetchedAt: NO_FETCHED_AT, sourceNotes: [OSM_NOTE], loading: loading("挪威山屋載入中", "Loading Norway mountain huts", "ノルウェーの山小屋を読み込み中"),
  },
  {
    key: "noContaminatedSites", file: "no_contaminated_sites.pmtiles", sourceId: "no-contaminated-sites", srcMinzoom: 6, srcMaxzoom: 14, color: "#ffa41b", count: 15_655, heat: { intensity: 2 },
    parts: [point("no-contaminated-sites-circle", "sites", 6, propGetter("impact_level"), { small: true })],
    cats: IMPACT_CATS, defaultCats: ["ikkeAkseptabelForurensning", "liteForurensning"],
    title: { props: ["name"], fallback: l3("污染地", "Contaminated site", "汚染地") },
    fields: [
      { prop: "impact_level", label: l3("影響程度", "Impact level", "影響度"), map: IMPACT },
      { prop: "site_type", label: l3("類型", "Site type", "種別"), map: SITE_TYPE },
      { prop: "land_use", label: l3("土地用途（原文）", "Land use (source)", "土地利用（原文）"), kind: "code" },
      { prop: "process_status", label: l3("處理進度（原文）", "Process status (source)", "対応状況（原文）"), kind: "code" },
      { prop: "industry_group", label: l3("行業別", "Industry", "業種") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Miljødirektoratet 土壤污染登記 15,655 處；預設只開不可接受與輕度污染；商號欄不輸出；放大後顯示", "Miljødirektoratet contaminated-ground register, 15,655 sites; default shows unacceptable and minor contamination; company names omitted; shown when zoomed in", "Miljødirektoratet 土壌汚染登録 15,655。既定は許容不可・軽度のみ。事業者名は出力しない。拡大時に表示")],
    popupNotes: [], sourceOrg: "Miljødirektoratet — Grunnforurensning", sourceUrl: "https://kart3.miljodirektoratet.no/arcgis/rest/services/grunnforurensning/MapServer",
    license: NLOD2, fetchedAt: NO_FETCHED_AT, loading: loading("挪威污染地載入中", "Loading Norway contaminated sites", "ノルウェーの汚染地を読み込み中"),
  },
  {
    key: "noQuickClay", file: "no_quick_clay.pmtiles", sourceId: "no-quick-clay", srcMinzoom: 6, srcMaxzoom: 14, color: "#d749c7", count: 4_743,
    parts: [{ id: "no-quick-clay-fill", sourceLayer: "zones", geom: "fill", minzoom: 6, cat: propGetter("hazard_class"), fillOpacity: 0.55 }],
    cats: QC_CATS,
    title: { props: ["name"], fallback: l3("快黏土危險區", "Quick-clay hazard zone", "クイッククレイ危険区域") },
    fields: [
      { prop: "hazard_class", label: l3("危險度", "Hazard class", "危険度"), map: { Høy: l3("高", "High", "高"), Middels: l3("中", "Medium", "中"), Lav: l3("低", "Low", "低"), Ingen: l3("無", "None", "なし") } },
      { prop: "consequence", label: l3("後果等級", "Consequence class", "影響度"), kind: "code" },
      { prop: "risk", label: l3("風險等級", "Risk class", "リスク"), kind: "code" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 快黏土危險區 4,743 處（只含已調查區域，未調查不代表沒有快黏土）；放大後顯示", "NVE quick-clay hazard zones, 4,743 (assessed areas only — unassessed ≠ no quick clay); shown when zoomed in", "NVE クイッククレイ危険区域 4,743（調査済みのみ。未調査はないことを意味しない）。拡大時に表示")],
    popupNotes: [], sourceOrg: "NVE — Kvikkleire faregrad", sourceUrl: "https://kart.nve.no/enterprise/rest/services/SkredKvikkleire2/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威快黏土危險區載入中", "Loading Norway quick-clay zones", "ノルウェーのクイッククレイ区域を読み込み中"),
  },
  {
    key: "noHydroStations", file: "no_hydro_stations.pmtiles", sourceId: "no-hydro-stations", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 9_971,
    parts: [point("no-hydro-stations-circle", "stations", 6, propGetter("status"), { small: true })],
    cats: HS_CATS, defaultCats: ["1"],
    title: { props: ["name"], fallback: l3("水文測站", "Hydrological station", "水文観測所") },
    fields: [
      { prop: "station_no", label: l3("測站編號", "Station no.", "観測所番号"), kind: "code" },
      { prop: "river", label: l3("水系", "River system", "水系") },
      { prop: "start", label: l3("設站日", "Start", "開始日"), kind: "code" },
      { prop: "end", label: l3("停用日", "End", "終了日"), kind: "code" },
      { prop: "catchment_km2", label: l3("集水面積", "Catchment area", "集水面積"), kind: "area" },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 水文測站名冊 9,971 處（預設只開使用中）；只有位置，即時讀值另需申請 HydAPI 金鑰", "NVE hydrological station register, 9,971 (default shows active); locations only — real-time readings need a HydAPI key", "NVE 水文観測所名簿 9,971（既定は稼働中のみ）。位置のみで、リアルタイム値は HydAPI キーが必要")],
    popupNotes: [NEAREST], sourceOrg: "NVE — Hydrologiske data", sourceUrl: "https://kart.nve.no/enterprise/rest/services/HydrologiskeData3/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威水文測站載入中", "Loading Norway hydrological stations", "ノルウェーの水文観測所を読み込み中"),
  },
  {
    key: "noDams", file: "no_dams.pmtiles", sourceId: "no-dams", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 4_141,
    parts: [point("no-dams-circle", "dams", 6, propGetter("function"))],
    cats: DAM_CATS, otherColor: GREY, otherLabel: l3("功能未知", "Function unknown", "機能不明"),
    title: { props: ["name"], fallback: l3("水壩", "Dam", "ダム") },
    fields: [
      { prop: "function", label: l3("功能", "Function", "機能"), map: DAM_FUNCTION },
      { prop: "category", label: l3("類別", "Category", "区分"), map: DAM_CATEGORY },
      { prop: "dam_type", label: l3("壩型", "Dam type", "形式"), map: DAM_TYPE },
      { prop: "year_in_service", label: l3("啟用年", "In service since", "供用開始年"), kind: "year" },
      { prop: "reservoir", label: l3("水庫", "Reservoir", "貯水池") },
      { prop: "plant", label: l3("所屬電廠", "Power plant", "発電所") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 運轉中水壩 4,141 座（多屬水力電廠）；放大後顯示", "NVE: 4,141 dams in operation (mostly hydropower); shown when zoomed in", "NVE：供用中のダム 4,141（大半が水力発電用）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: "NVE — Vannkraft (Dam)", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Vannkraft1/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威水壩載入中", "Loading Norway dams", "ノルウェーのダムを読み込み中"),
  },
  {
    key: "noWastewaterPlants", file: "no_wastewater_plants.pmtiles", sourceId: "no-wastewater-plants", srcMinzoom: 6, srcMaxzoom: 14, color: "#00b6a6", count: 2_955,
    parts: [point("no-wastewater-circle", "plants", 6, propGetter("treatment"))],
    cats: WW_CATS, otherColor: GREY, otherLabel: l3("其他、非傳統", "Other / unconventional", "その他・非従来型"),
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater plant", "下水処理場") },
    fields: [
      { prop: "treatment", label: l3("處理原理", "Treatment", "処理方式"), map: TREATMENT },
      { prop: "process", label: l3("處理程序（原文）", "Process (source)", "処理工程（原文）") },
      { prop: "capacity_pe", label: l3("處理能力（人口當量）", "Capacity (PE)", "処理能力（人口当量）"), kind: "num" },
      { prop: "receiving_water", label: l3("放流水體", "Receiving water", "放流先"), map: { Kystvann: l3("沿海", "Coastal water", "沿岸"), "Elv eller bekk": l3("河川", "River / stream", "河川"), Innsjø: l3("湖泊", "Lake", "湖沼"), Grunnvann: l3("地下水", "Groundwater", "地下水") } },
      { prop: "last_report_year", label: l3("最近回報年", "Last report year", "最終報告年"), kind: "year" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Miljødirektoratet 排放登記：運轉中污水處理廠 2,955 座；放大後顯示", "Miljødirektoratet discharge register: 2,955 active wastewater plants; shown when zoomed in", "Miljødirektoratet 排出登録：稼働中の下水処理場 2,955。拡大時に表示")],
    popupNotes: [], sourceOrg: "Miljødirektoratet — Avløpsanlegg", sourceUrl: "https://kart3.miljodirektoratet.no/arcgis/rest/services/avloep/MapServer",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威污水處理廠載入中", "Loading Norway wastewater plants", "ノルウェーの下水処理場を読み込み中"),
  },
  {
    key: "noAquaculture", file: "no_aquaculture.pmtiles", sourceId: "no-aquaculture", srcMinzoom: 3, srcMaxzoom: 14, color: "#00daff", count: 8_684,
    parts: [
      { id: "no-aquaculture-areas-line", sourceLayer: "production_areas", geom: "line", minzoom: 3, cat: constGetter("area"), dashed: true },
      point("no-aquaculture-sites-circle", "sites", 5, aquaGetter, { small: true }),
    ],
    cats: AQUA_CATS, defaultCats: ["sea", "land", "area"], dashLabel: null,
    title: { props: ["name"], fallback: l3("養殖場址", "Aquaculture site", "養殖サイト") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { AKTIV: l3("使用中", "Active", "稼働中"), TRUKKET: l3("已撤銷", "Withdrawn", "取消済み") } },
      { prop: "species", label: l3("物種（原文）", "Species (source)", "魚種（原文）") },
      { prop: "production_form", label: l3("生產型態（原文）", "Production form (source)", "生産形態（原文）") },
      { prop: "capacity", label: l3("許可容量", "Licensed capacity", "許可容量"), kind: "num" },
      { prop: "capacity_unit", label: l3("容量單位", "Capacity unit", "容量単位"), kind: "code" },
      { prop: "water", label: l3("水域", "Water", "水域"), map: { SALTVANN: l3("海水", "Saltwater", "海水"), FERSKVANN: l3("淡水", "Freshwater", "淡水"), BRAKKVANN: l3("半鹹水", "Brackish", "汽水") } },
      { prop: "clearance_date", label: l3("核准日", "Clearance date", "許可日"), kind: "code" },
      { prop: "area_no", label: l3("生產區編號", "Production area no.", "生産区域番号"), kind: "code" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Fiskeridirektoratet 養殖登記：場址 8,671（使用中 1,785，預設不開已撤銷）、鮭鱒生產區 13；持有人欄不輸出", "Fiskeridirektoratet aquaculture register: 8,671 sites (1,785 active; withdrawn off by default), 13 salmon production areas; licence holders omitted", "漁業局養殖登録：サイト 8,671（稼働中 1,785、取消済みは既定で非表示）・サケマス生産区域 13。許可保有者は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Fiskeridirektoratet — Akvakulturregisteret", sourceUrl: "https://gis.fiskeridir.no/server/rest/services/FiskeridirWFS/MapServer",
    license: l3("NLOD 2.0（Geonorge 開放資料）", "NLOD 2.0 (Geonorge open data)", "NLOD 2.0（Geonorge オープンデータ）"), fetchedAt: NO_FETCHED_AT, loading: loading("挪威養殖場載入中", "Loading Norway aquaculture", "ノルウェーの養殖を読み込み中"),
  },
  {
    key: "noKindergartens", file: "no_kindergartens.pmtiles", sourceId: "no-kindergartens", srcMinzoom: 7, srcMaxzoom: 14, color: "#d749c7", count: 4_602,
    parts: [point("no-kindergartens-circle", "kindergartens", 7, propGetter("ownership"))],
    cats: KG_CATS,
    title: { props: ["name"], fallback: l3("幼兒園", "Kindergarten", "保育施設") },
    fields: [
      { prop: "ownership", label: l3("公私立", "Ownership", "設置者"), map: OWNERSHIP },
      { prop: "kg_type", label: l3("型態", "Type", "形態"), map: { OrdinærBarnehage: l3("一般幼兒園", "Ordinary kindergarten", "通常の保育施設"), ÅpenBarnehage: l3("開放式幼兒園", "Open kindergarten", "オープン保育") } },
      { prop: "children", label: l3("幼兒數", "Children", "児童数"), kind: "num" },
      { prop: "staff", label: l3("員工數", "Staff", "職員数"), kind: "num" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Udir 幼兒園 4,602 處；家庭式幼兒園（設在私人住宅）273 處不收；放大後顯示", "Udir: 4,602 kindergartens; 273 family day-care homes (private residences) excluded; shown when zoomed in", "Udir：保育施設 4,602。家庭的保育（個人宅）273 は収録しない。拡大時に表示")],
    popupNotes: [], sourceOrg: "Utdanningsdirektoratet (Udir) — Barnehager", sourceUrl: "https://kartkatalog.geonorge.no/",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威幼兒園載入中", "Loading Norway kindergartens", "ノルウェーの保育施設を読み込み中"),
  },
  {
    key: "noShelters", file: "no_shelters.pmtiles", sourceId: "no-shelters", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 555,
    parts: [point("no-shelters-circle", "shelters", 7, constGetter("shelter"), { size: { prop: "capacity", title: l3("容納人數", "Capacity", "収容人数"), bands: [{ min: 0, radius: 3, label: "<500" }, { min: 500, radius: 5, label: "500–1,500" }, { min: 1500, radius: 7.5, label: "≥1,500" }] } })],
    cats: [cat("shelter", ["shelter"], AMBER, "公共防空避難所（555）", "Public shelter (555)", "公共防空シェルター（555）")],
    title: { props: ["address"], fallback: l3("避難所", "Shelter", "シェルター") },
    fields: [
      { prop: "capacity", label: l3("容納人數", "Capacity", "収容人数"), kind: "num" },
      { prop: "room_no", label: l3("編號", "Shelter no.", "番号"), kind: "code" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("DSB 公共防空避難所 555 處；私人與建物內避難所不公開；放大後顯示", "DSB: 555 public shelters; private and in-building shelters are not published; shown when zoomed in", "DSB：公共シェルター 555。私設・建物内シェルターは非公開。拡大時に表示")],
    popupNotes: [], sourceOrg: "DSB — Tilfluktsrom offentlige", sourceUrl: "https://kartkatalog.geonorge.no/",
    license: NLOD1, fetchedAt: NO_FETCHED_AT, loading: loading("挪威避難所載入中", "Loading Norway shelters", "ノルウェーのシェルターを読み込み中"),
  },
  // ── 補洞（2026-12-12）──
  {
    key: "noPorts", file: "no_ports.pmtiles", sourceId: "no-ports", srcMinzoom: 3, srcMaxzoom: 14, color: BLUE, count: 1_780,
    parts: [
      point("no-ports-refuge-circle", "refuge", 4, constGetter("refuge")),
      point("no-ports-fishing-circle", "fishing", 4, constGetter("fishing")),
      point("no-ports-isps-circle", "isps", 4, constGetter("isps")),
    ],
    cats: PORT_CATS,
    title: { props: ["name"], fallback: l3("港口", "Port", "港") },
    fields: [
      { prop: "port_type", label: l3("類型", "Type", "種別"), map: { isps: l3("ISPS 港口設施", "ISPS port facility", "ISPS 港湾施設"), fishing: l3("漁港", "Fishing harbour", "漁港"), refuge: l3("避難港", "Port of refuge", "避難港") } },
      { prop: "harbour", label: l3("所屬港口", "Harbour", "所属港"), unlessSameAs: "name" },
      { prop: "functions", label: l3("用途（原文）", "Functions (source)", "用途（原文）") },
      { prop: "cruise", label: l3("可停郵輪", "Cruise calls", "クルーズ船対応"), map: { Ja: l3("是", "Yes", "はい"), Nei: l3("否", "No", "いいえ") } },
      { prop: "owner_type", label: l3("業主", "Owner", "所有者"), map: { Privat: l3("民間", "Private", "民間"), Offentlig: l3("公有", "Public", "公有") } },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "ownership", label: l3("Kystverket 產權", "Kystverket ownership", "沿岸局の所有"), map: {
        "Eier (helt eller delvis)": l3("全部或部分所有", "Owned, fully or partly", "全部または一部所有"), "Historisk (avhendet)": l3("已移轉", "Formerly owned, transferred", "移管済み"), "Ikke eier": l3("非其所有", "Not owned", "所有なし") } },
      { prop: "refuge_category", label: l3("避難港分類（原代碼）", "Refuge category (source code)", "避難港区分（原コード）"), kind: "code" },
      { prop: "facility_no", label: l3("設施編號", "Facility no.", "施設番号"), kind: "code" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [
      l3("ISPS 設施＝通過國際船舶與港口保全規範認證的碼頭，一個港口可有多處；漁港含已移轉給地方的 338 處", "ISPS facilities are quays certified under the ship and port security code; one port may have several. Fishing harbours include 338 transferred to local owners", "ISPS 施設は船舶・港湾保安規則の認証を受けた岸壁で、一港に複数ある。漁港は地方へ移管済みの 338 を含む"),
      l3("避難港＝船舶遇險時的指定停泊處，多數沒有港口設施", "Ports of refuge are designated places for ships in distress; most have no port facilities", "避難港は遭難船の指定停泊地で、多くは港湾施設がない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Kystverket — ISPS havneanlegg, Fiskerihavner, Nødhavner", sourceUrl: "https://kartkatalog.geonorge.no/metadata/fabfe189-06b5-4a3f-84ba-3c48b02ce6de",
    license: NLOD2, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威港口載入中", "Loading Norway ports", "ノルウェーの港を読み込み中"),
  },
  {
    key: "noFairways", file: "no_fairways.pmtiles", sourceId: "no-fairways", srcMinzoom: 3, srcMaxzoom: 13, color: CYAN, count: 1_140,
    parts: [{ id: "no-fairways-line", sourceLayer: "fairways", geom: "line", minzoom: 3, cat: propGetter("fairway_type"), lineWidth: { Hovedled: [1.8, 3], Biled: [0.9, 1.8] } }],
    cats: FAIRWAY_CATS,
    title: { props: ["name"], fallback: l3("航道", "Fairway", "航路") },
    fields: [
      { prop: "fairway_type", label: l3("類型", "Type", "種別"), map: { Hovedled: l3("主航道", "Main fairway", "主航路"), Biled: l3("次航道", "Secondary fairway", "副航路") } },
      { prop: "fairway_no", label: l3("航道編號", "Fairway no.", "航路番号"), kind: "code" },
    ],
    legendNotes: [l3("Kystverket 主航道與次航道中心線（2026-01-01 版）；是建議航路，不是實際船舶軌跡，不可用於航行", "Kystverket main and secondary fairway centrelines (1 Jan 2026); official routes, not vessel tracks. Not for navigation", "沿岸局の主航路・副航路の中心線（2026-01-01 版）。実際の航跡ではなく、航海には使用不可")],
    popupNotes: [], sourceOrg: "Kystverket — Hovedled og Biled", sourceUrl: "https://kartkatalog.geonorge.no/metadata/8ff1538a-a93c-4391-8d6f-3555fc37819c",
    license: NLOD2, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威航道載入中", "Loading Norway fairways", "ノルウェーの航路を読み込み中"),
  },
  {
    key: "noNavLights", file: "no_nav_lights.pmtiles", sourceId: "no-nav-lights", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 7_699,
    parts: [point("no-nav-lights-circle", "lights", 4, propGetter("light_class"), { filter: ["any", ["in", ["get", "light_class"], ["literal", ["FS - Fyrstasjon"]]], ["all", ["==", ["get", "light_class"], "FL - Fyrlykt"], [">=", ["zoom"], 5.5]], [">=", ["zoom"], 7]] })],
    cats: LIGHT_CATS,
    title: { props: ["name", "place"], fallback: l3("航行燈", "Navigation light", "航路灯") },
    fields: [
      { prop: "light_class", label: l3("類型", "Type", "種別"), map: {
        "FS - Fyrstasjon": l3("燈塔站", "Lighthouse station", "灯台"), "FL - Fyrlykt": l3("小型燈塔", "Minor light", "小型灯台"), "LA - Lanterne": l3("航行燈", "Lantern", "航路灯"),
        "HIB - Hurtigbåtmerke med indirekte belysning": l3("高速船標誌燈", "High-speed craft mark, indirectly lit", "高速船用標識灯"), "LB - Lysbøye": l3("燈浮標", "Light buoy", "灯浮標") } },
      { prop: "color", label: l3("燈色", "Colour", "灯色"), map: LIGHT_COLOR },
      { prop: "character", label: l3("燈質（原文）", "Light character (source)", "灯質（原文）") },
      { prop: "height_m", label: l3("燈高", "Light height", "灯高"), kind: "num", digits: 1, unit: "m" },
      { prop: "range_white_nm", label: l3("白光射程", "Range, white", "白光の光達距離"), kind: "num", digits: 1, unit: l3("浬", "nm", "海里") },
      { prop: "range_red_nm", label: l3("紅光射程", "Range, red", "赤光の光達距離"), kind: "num", digits: 1, unit: l3("浬", "nm", "海里") },
      { prop: "range_green_nm", label: l3("綠光射程", "Range, green", "緑光の光達距離"), kind: "num", digits: 1, unit: l3("浬", "nm", "海里") },
      { prop: "nav_no", label: l3("燈標編號", "Light no.", "灯標番号"), kind: "code" },
      { prop: "place", label: l3("所在水域", "Waters", "水域"), unlessSameAs: "name" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Kystverket 使用中的燈 7,699 座；沒有燈的浮標與標誌不含；不可用於航行", "Kystverket: 7,699 operational lights; unlit buoys and marks excluded. Not for navigation", "沿岸局の稼働中の灯 7,699。灯のない浮標・標識は含まない。航海には使用不可")],
    popupNotes: [NEAREST], sourceOrg: "Kystverket — Navigasjonsinstallasjoner (Lys)", sourceUrl: "https://maps.kystverket.cloudgis.no/enterprise/rest/services/PROD/nfs_sistop_ekstern_prod/MapServer/3",
    license: NLOD2, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威燈塔與航行燈載入中", "Loading Norway navigation lights", "ノルウェーの灯台を読み込み中"),
  },
  {
    key: "noOffshoreWindAreas", file: "no_offshore_wind_areas.pmtiles", sourceId: "no-offshore-wind-areas", srcMinzoom: 3, srcMaxzoom: 12, color: TEAL, count: 20,
    parts: [{ id: "no-offshore-wind-areas-fill", sourceLayer: "areas", geom: "fill", minzoom: 3, cat: propGetter("plant_type") }],
    cats: WIND_AREA_CATS,
    title: { props: ["name"], fallback: l3("離岸風電識別區", "Offshore wind area", "洋上風力の候補海域") },
    fields: [
      { prop: "plant_type", label: l3("適合型式", "Suited foundation", "適した形式"), map: { Flytende: l3("浮動式", "Floating", "浮体式"), Bunnfast: l3("固定式", "Bottom-fixed", "着床式"), "Flytende og bunnfast": l3("浮動與固定式皆可", "Floating or bottom-fixed", "浮体式・着床式とも可") } },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "dist_mainland_km", label: l3("離本土最近距離", "Distance to mainland", "本土までの距離"), kind: "num", unit: "km" },
    ],
    legendNotes: [l3("NVE 2023 年提出的 20 個候選區，供後續評估；不是已開放或已核准的風場", "20 candidate areas identified by NVE in 2023 for further assessment; not areas opened or licensed for wind farms", "NVE が 2023 年に示した候補 20 海域。開放・認可済みの風力発電所ではない")],
    popupNotes: [], sourceOrg: "NVE — Havvind 2023", sourceUrl: "https://kartkatalog.geonorge.no/metadata/eebb5348-a2cf-44f2-a09f-7f715fcbdc08",
    license: NLOD1, fetchedAt: NO_FILL_FETCHED_AT, opacity: 0.6, loading: loading("挪威離岸風電識別區載入中", "Loading Norway offshore wind areas", "ノルウェーの洋上風力候補海域を読み込み中"),
  },
  {
    key: "noMaritimeBoundaries", file: "no_maritime_boundaries.pmtiles", sourceId: "no-maritime-boundaries", srcMinzoom: 2, srcMaxzoom: 10, color: CYAN, count: 31,
    parts: [{ id: "no-maritime-boundaries-line", sourceLayer: "lines", geom: "line", minzoom: 2, cat: propGetter("line_type"), lineWidth: { baseline: [1.2, 2], territorial_12nm: [1.6, 2.4], contiguous_24nm: [1.4, 2.2], limit_200nm: [2, 3], agreed_boundary: [2, 3] } }],
    cats: MARITIME_CATS,
    title: { props: ["name"], fallback: l3("海域界線", "Maritime boundary", "海域境界") },
    fields: [
      { prop: "line_type", label: l3("類型", "Type", "種別"), map: Object.fromEntries(MARITIME_CATS.map((c) => [c.id, c.label])) },
      { prop: "legal_source", label: l3("法源（原文）", "Legal source (original)", "根拠（原文）") },
      { prop: "valid_from", label: l3("生效日", "Valid from", "発効日"), kind: "code" },
    ],
    legendNotes: [l3("Kartverket 2025-04-11 版；只收挪威本土與鄰國劃界線，Svalbard、Jan Mayen 的界線不含；與俄羅斯界線中段只劃分大陸棚，未畫；非法律文件", "Kartverket, 11 Apr 2025 edition; mainland Norway and boundaries with neighbours only, Svalbard and Jan Mayen limits excluded; the middle stretch with Russia divides only the continental shelf and is not drawn; not a legal document", "Kartverket 2025-04-11 版。本土と隣国との境界のみで、スヴァールバル・ヤンマイエンの線は含まない。ロシアとの中間区間は大陸棚のみの境界のため描かない。法的文書ではない")],
    popupNotes: [], sourceOrg: "Kartverket — Norges maritime grenser", sourceUrl: "https://kartkatalog.geonorge.no/metadata/e106adf4-c9d8-4fce-a9b5-7886a4126d23",
    license: "CC BY 3.0 NO", fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威海域界線載入中", "Loading Norway maritime boundaries", "ノルウェーの海域境界を読み込み中"),
  },
  {
    key: "noWaterQualityStations", file: "no_water_quality_stations.pmtiles", sourceId: "no-water-quality-stations", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 81_112, heat: { intensity: 8 },
    parts: [point("no-water-quality-stations-circle", "stations", 4, propGetter("medium_group"), { small: true })],
    cats: WQ_CATS,
    title: { props: ["name", "station_code"], fallback: l3("水環境測站", "Water environment station", "水環境測定点") },
    fields: [
      { prop: "medium_group", label: l3("主要採樣介質", "Main sampled medium", "主な採取媒体"), map: MEDIUM },
      { prop: "medium", label: l3("全部介質（原文）", "All media (source)", "全媒体（原文）") },
      { prop: "elevation_m", label: l3("高程（負值為水深）", "Elevation (negative = depth)", "標高（負は水深）"), kind: "num", unit: "m" },
      { prop: "created", label: l3("建檔日", "Registered", "登録日"), kind: "code" },
      { prop: "station_code", label: l3("測站代碼", "Station code", "測定点コード"), kind: "code" },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [
      l3("Vannmiljø 登錄的全部採樣站（含已停用站）；只有位置，沒有測值，不代表水質好壞", "All sampling stations registered in Vannmiljø, including discontinued ones; locations only, no measurements, so this says nothing about water quality", "Vannmiljø に登録された全採取地点（廃止を含む）。位置のみで測定値はなく、水質の良否は示さない"),
      l3("拉遠時為抽樣後的熱區，放大後出現全部點位", "Zoomed out: heatmap of thinned points; all points appear when zoomed in", "縮小時は間引いた点のヒートマップ、拡大で全点を表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Miljødirektoratet — Vannmiljø", sourceUrl: "https://vannmiljo.miljodirektoratet.no/",
    license: l3("授權未明示", "Licence not stated", "ライセンスの明示なし"), fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威水環境測站載入中", "Loading Norway water stations", "ノルウェーの水環境測定点を読み込み中"),
  },
  {
    key: "noIndustrialSites", file: "no_industrial_sites.pmtiles", sourceId: "no-industrial-sites", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1_435,
    parts: [point("no-industrial-sites-circle", "facilities", 4, propGetter("status"), { small: true })],
    cats: INDUSTRY_CATS, defaultCats: ["active"],
    title: { props: ["name"], fallback: l3("工業設施", "Industrial site", "工業施設") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { Aktiv: l3("營運中", "Active", "操業中"), Nedlagt: l3("已停業", "Closed", "廃業") } },
      { prop: "sector", label: l3("行業（代碼與原文）", "Sector (code, source)", "業種（コード・原文）") },
      { prop: "emits_air", label: l3("空氣排放", "Emissions to air", "大気への排出"), map: FLAG_REGISTERED },
      { prop: "emits_water", label: l3("水體排放", "Discharges to water", "水域への排出"), map: FLAG_REGISTERED },
      { prop: "last_report_year", label: l3("最近申報年", "Last report year", "直近の報告年"), kind: "year" },
      { prop: "authority", label: l3("主管機關", "Authority", "所管機関") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("Miljødirektoratet 與郡政府核發排放許可的陸上設施；已停業預設不開；沒有登錄排放不等於零排放", "Land-based sites with emission permits from Miljødirektoratet or county governors; closed sites off by default. No registered emissions does not mean zero emissions", "環境庁・県知事が排出許可を出した陸上施設。廃業は既定で非表示。排出の登録がないことは排出ゼロを意味しない")],
    popupNotes: [NEAREST], sourceOrg: "Miljødirektoratet — Norske utslipp (landbasert industri)", sourceUrl: "https://www.norskeutslipp.no/",
    license: NLOD1, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威工業設施載入中", "Loading Norway industrial sites", "ノルウェーの工業施設を読み込み中"),
  },
  {
    key: "noFloodProtection", file: "no_flood_protection.pmtiles", sourceId: "no-flood-protection", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 10_643,
    parts: [{ id: "no-flood-protection-line", sourceLayer: "measures", geom: "line", minzoom: 4, cat: propGetter("measure_type"), lineWidth: { flood: [2.4, 4], erosion: [2, 3.5], landslide: [2.4, 4] } }],
    cats: PROTECTION_CATS,
    title: { props: ["name"], fallback: l3("防護設施", "Protection measure", "防護施設") },
    fields: [
      { prop: "purpose", label: l3("目的", "Purpose", "目的"), map: {
        Erosjonssikring: l3("防沖刷", "Erosion protection", "侵食対策"), Flomsikring: l3("防洪", "Flood protection", "洪水対策"), "Skredsikring (uspesifisert)": l3("防崩（未細分）", "Slide protection (unspecified)", "斜面災害対策（未区分）"),
        "Sikring mot kvikkleireskred": l3("防快黏土滑動", "Quick-clay slide protection", "クイッククレイ対策"), "Sikring mot snøskred": l3("防雪崩", "Snow avalanche protection", "雪崩対策"), "Sikring mot jordskred": l3("防土崩", "Debris slide protection", "土砂崩れ対策") } },
      { prop: "structure", label: l3("工法（原文）", "Structure (source)", "工法（原文）") },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: {
        Ferdigstilt: l3("已完工", "Completed", "完成"), "Bygging startet": l3("施工中", "Under construction", "施工中"), "Ombygging/reparasjon planlagt": l3("計畫改建、修復", "Rebuild / repair planned", "改修予定"), "Under ombygging/reparasjon": l3("改建、修復中", "Being rebuilt / repaired", "改修中") } },
      { prop: "built_year", label: l3("興建年", "Year built", "建設年"), kind: "year" },
      { prop: "safety_class", label: l3("設計重現期（原文）", "Design return period (source)", "設計再現期間（原文）") },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("NVE 登錄的設施，沒有畫出來不代表沒有防護；設施短，放大後才看得清楚", "Measures registered by NVE; absence here does not mean no protection. Structures are short, zoom in to see them", "NVE に登録された施設のみで、表示がないことは防護がないことを意味しない。短い施設が多く、拡大で見やすくなる")],
    popupNotes: [], sourceOrg: "NVE — Sikringstiltak", sourceUrl: "https://kart.nve.no/enterprise/rest/services/Sikringstiltak3/MapServer",
    license: NLOD1, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威防洪設施載入中", "Loading Norway flood protection", "ノルウェーの防護施設を読み込み中"),
  },
  {
    key: "noOutdoorAreas", file: "no_outdoor_areas.pmtiles", sourceId: "no-outdoor-areas", srcMinzoom: 4, srcMaxzoom: 13, color: GREEN, count: 2_357,
    parts: [{ id: "no-outdoor-areas-fill", sourceLayer: "areas", geom: "fill", minzoom: 4, cat: propGetter("value"), lowZoomHalo: { maxzoom: 10 } }],
    cats: OUTDOOR_CATS,
    title: { props: ["name"], fallback: l3("戶外遊憩地", "Recreation area", "野外レクリエーション地") },
    fields: [
      { prop: "value", label: l3("評等", "Rating", "評価"), map: {
        SvaertViktigFriluftslivsomraade: l3("非常重要", "Very important", "非常に重要"), ViktigFriluftslivsomraade: l3("重要", "Important", "重要"), RegistrertFriluftslivsomraade: l3("已登錄", "Registered", "登録済み"), IkkeVerdisattFriluftslivsomraade: l3("未評等", "Not rated", "未評価") } },
      { prop: "user_groups", label: l3("主要使用者", "Main users", "主な利用者"), map: { Regionalt: l3("區域", "Regional", "地域"), Lokalt: l3("在地", "Local", "地元"), Nasjonalt: l3("全國", "National", "全国") } },
      { prop: "use_frequency", label: l3("使用頻率", "Use", "利用頻度"), map: { SvaertMye: l3("非常高", "Very high", "非常に高い"), Mye: l3("高", "High", "高い"), Lite: l3("低", "Low", "低い"), IkkeRegistrert: l3("未登錄", "Not registered", "未登録") } },
      { prop: "public_transport", label: l3("大眾運輸可達", "Public transport access", "公共交通"), map: { "1": l3("有登錄", "Registered", "登録あり"), "0": l3("未登錄", "None registered", "登録なし") } },
      ...KOMMUNE_FIELDS,
    ],
    legendNotes: [l3("國家出資取得或保障、開放大眾使用的海灘、湖岸、步道起點等；和自然保護區是不同制度", "Beaches, lakeshores, trailheads etc. secured with state funds for public use; a separate scheme from nature protection", "国費で確保し公開する海岸・湖岸・登山口など。自然保護区とは別の制度")],
    popupNotes: [], sourceOrg: "Miljødirektoratet — Statlig sikra friluftslivsområder", sourceUrl: "https://kartkatalog.geonorge.no/metadata/e08ad2cb-3262-4a78-bc58-2f3b5c5ccfd2",
    license: NLOD2, fetchedAt: NO_FILL_FETCHED_AT, loading: loading("挪威戶外遊憩地載入中", "Loading Norway recreation areas", "ノルウェーのレクリエーション地を読み込み中"),
  },
  {
    key: "noSalmonFjords", file: "no_salmon_fjords.pmtiles", sourceId: "no-salmon-fjords", srcMinzoom: 3, srcMaxzoom: 13, color: CYAN, count: 42,
    parts: [
      { id: "no-salmon-fjords-fill", sourceLayer: "fjords", geom: "fill", minzoom: 3, cat: constGetter("salmon_fjord") },
      { id: "no-salmon-ranching-fill", sourceLayer: "ranching", geom: "fill", minzoom: 4, cat: constGetter("sea_ranching"), lowZoomHalo: { maxzoom: 9 } },
    ],
    cats: SALMON_CATS,
    title: { props: ["name"], fallback: l3("海洋放牧場址", "Sea ranching site", "海洋牧場") },
    fields: [
      { prop: "zone_kind", label: l3("類型", "Type", "種別"), map: { salmon_fjord: l3("國家鮭魚峽灣", "National salmon fjord", "国家サーモンフィヨルド"), sea_ranching: l3("海洋放牧場址", "Sea ranching site", "海洋牧場") } },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "species", label: l3("物種", "Species", "種"), map: { Kamskjell: l3("扇貝", "Scallop", "ホタテ類"), Hummer: l3("龍蝦", "Lobster", "ロブスター"), "Blåskjell": l3("淡菜", "Blue mussel", "ムール貝") } },
      { prop: "site_no", label: l3("場址編號", "Site no.", "サイト番号"), kind: "code" },
    ],
    legendNotes: [l3("國家鮭魚峽灣保護野生大西洋鮭，區內限制養殖；海洋放牧＝在海床放養貝類、龍蝦再捕撈", "National salmon fjords protect wild Atlantic salmon and restrict fish farming; sea ranching releases shellfish or lobster on the seabed for later harvest", "国家サーモンフィヨルドは野生のタイセイヨウサケを守り養殖を制限する。海洋牧場は貝やロブスターを海底に放流して後に漁獲する")],
    popupNotes: [], sourceOrg: "Fiskeridirektoratet — Nasjonale laksefjorder, havbeitelokaliteter", sourceUrl: "https://gis.fiskeridir.no/server/rest/services/FiskeridirWFS/MapServer",
    license: NLOD2, fetchedAt: NO_FILL_FETCHED_AT, opacity: 0.6, loading: loading("挪威鮭魚峽灣載入中", "Loading Norway salmon fjords", "ノルウェーのサーモンフィヨルドを読み込み中"),
  },
  statsSpec("noIncomeMedian", "no-income-median", "no-income-median-fill", "#feb078", stepGetter("income_median_nok_2024", [460_000, 480_000, 500_000, 520_000, 550_000]), INCOME_CATS,
    l3("17 歲以上居民毛所得中位數，2024", "Median gross income, residents 17+, 2024", "17 歳以上住民の総所得中央値、2024"),
    [l3("稅前所得，不是家戶可支配所得；級距依挪威分布，與其他國家不可直接比色", "Income before tax, not household disposable income; classes follow the Norwegian distribution", "税引前所得で、世帯可処分所得ではない。区分はノルウェー内の分布")],
    "table 05671", "https://www.ssb.no/statbank/table/05671", loading("挪威所得載入中", "Loading Norway income", "ノルウェーの所得を読み込み中")),
  statsSpec("noHousingPrice", "no-housing-price", "no-housing-price-fill", "#f1605d", stepGetter("price_m2_nok", [18_000, 24_000, 30_000, 40_000, 55_000]), PRICE_CATS,
    l3("每平方公尺成交均價，2025 Q4–2026 Q3", "Average sale price per m², 2025 Q4–2026 Q3", "1 m² 当たり平均取引価格、2025 Q4–2026 Q3"),
    [l3("全部住宅型態依成交件數加權；141 個市鎮 SSB 沒有公布數值，標為未涵蓋", "All dwelling types weighted by number of sales; SSB publishes no value for 141 municipalities, shown as not covered", "全住宅種別を取引件数で加重。141 自治体は SSB が値を公表しておらず未収録")],
    "table 14310", "https://www.ssb.no/statbank/table/14310", loading("挪威住宅均價載入中", "Loading Norway housing prices", "ノルウェーの住宅価格を読み込み中")),
  statsSpec("noHousingStarts", "no-housing-starts", "no-housing-starts-fill", "#b73779", stepGetter("starts_per_1000", [0.5, 1.5, 2.5, 4, 8]), STARTS_CATS,
    l3("每千人住宅動工戶數，2025", "Dwellings started per 1,000 people, 2025", "千人当たり住宅着工戸数、2025"),
    [l3("動工戶數 ÷ 2026-01-01 人口；人口少的市鎮一個建案就會讓數值大幅變動", "Dwellings started ÷ population on 1 Jan 2026; in small municipalities a single project can move the rate a lot", "着工戸数 ÷ 2026-01-01 人口。人口の少ない自治体では一件の事業で大きく変動する")],
    "table 05940", "https://www.ssb.no/statbank/table/05940", loading("挪威住宅動工載入中", "Loading Norway housing starts", "ノルウェーの住宅着工を読み込み中")),
  statsSpec("noCentrality", "no-centrality", "no-centrality-fill", "#7b2382", propGetter("centrality"), CENTRALITY_CATS,
    l3("SSB 中心性分類 2020", "SSB centrality classification 2020", "SSB 中心性分類 2020"),
    [l3("依居民在 90 分鐘內可到達的工作與服務數量分 6 級；2020 年分類對應到現行市鎮", "Six levels based on jobs and services residents can reach within 90 minutes; the 2020 classification mapped to current municipalities", "住民が 90 分以内に到達できる雇用とサービスの数による 6 段階。2020 年分類を現行自治体に対応")],
    "Sentralitet 2020", "https://www.ssb.no/klass/klassifikasjoner/128", loading("挪威中心性載入中", "Loading Norway centrality", "ノルウェーの中心性を読み込み中")),
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const noCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const NO_SPEC_BY_KEY: Readonly<Record<NoDataKey, NoLayerSpec>> = Object.fromEntries(NO_DATA_SPECS.map((s) => [s.key, s])) as Record<NoDataKey, NoLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 挪威各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const NO_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(NO_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
