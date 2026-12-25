/**
 * 印度第 0–4 波向量圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），比照東帝汶國家包。
 * 範圍：依印度實際管轄（36 邦與中央直轄區、734 縣；2021 年版縣界），不畫主張線。
 * 資料、處理、授權見 taipei-gis-analytics `pipelines/base_map/in` 與各 `_manifest.json`；筆數照 2026-12-26 的 manifest 與 processed GeoJSON。
 * 類別色取共用類別色盤 C-5，中性灰＝其他、未知。缺值顯示「無資料」，不畫成 0。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈。
 */
import { CAPACITY_RADIUS_BANDS, l3Option, PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import type { InDataKey } from "./keys";
import { IN_STATE_NAMES } from "./stateNames";

export type InLayerSpec = PhLayerSpec<InDataKey>;

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const raw = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
/** 數值分級（`breaks` 遞增；非數值＝nodata，不當 0）。 */
const bandGetter = (prop: string, breaks: readonly number[], ids: readonly string[]): PhCatGetter => {
  const v = ["to-number", ["get", prop]];
  const expr: unknown[] = ["case", ["!=", ["typeof", ["get", prop]], "number"], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], ids[i]!));
  expr.push(ids[breaks.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const x = p[prop];
      if (typeof x !== "number" || !Number.isFinite(x)) return "nodata";
      const i = breaks.findIndex((b) => x < b);
      return ids[i < 0 ? breaks.length : i]!;
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`印度${zh}載入中`, `Loading India ${en}`, `インドの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;

export const IN_FETCHED_AT = "2026-12-26";

const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const CCBY4 = l3("CC BY 4.0（須標出處）", "CC BY 4.0 (attribution required)", "CC BY 4.0（出典表示必須）");
const PD = l3("公有領域", "Public domain", "パブリックドメイン");
const ADMIN_LIC = l3("邦界與國界 CC BY-IGO 3.0；縣界 ODbL 1.0", "State and national boundaries CC BY-IGO 3.0; district boundaries ODbL 1.0", "州境・国境は CC BY-IGO 3.0、県境は ODbL 1.0");

const OSM_ORG = l3("© OpenStreetMap contributors（Geofabrik 印度圖資，2026-12-24 快照）", "© OpenStreetMap contributors (Geofabrik India extract, 2026-12-24)", "© OpenStreetMap contributors（Geofabrik インド抽出、2026-12-24 時点）");
const OSM_URL = "https://download.geofabrik.de/asia/india.html";
const OSM_NOTE = l3("資料取自 OpenStreetMap，用來補官方缺口；沒有點不代表沒有設施", "Data from OpenStreetMap, used to fill gaps in official sources; a missing point does not mean there is no facility", "データは OpenStreetMap 由来で、公式データの不足を補うもの。点がないことは施設がないことを意味しない");
const OSM_LINE_NOTE = l3("資料取自 OpenStreetMap，用來補官方缺口；沒有畫出來不代表沒有設施", "Data from OpenStreetMap, used to fill gaps in official sources; a missing feature does not mean there is no facility", "データは OpenStreetMap 由来で、公式データの不足を補うもの。描かれていないことは施設がないことを意味しない");

const DRAWN_NOTE = l3("依印度實際管轄繪製，不代表任何立場", "Drawn by actual Indian administration and implies no position", "インドの実効支配に基づいて描き、いかなる立場も示さない");
const HYDRO_LIC = l3("HydroSHEDS 授權（可商用，須標出處）", "HydroSHEDS licence (commercial use allowed with attribution)", "HydroSHEDS ライセンス（出典表示のうえ商用利用可）");
const MARITIME_AREAS: Readonly<Record<string, L3>> = { "本土與拉克沙群島": l3("本土與拉克沙群島", "Mainland and Lakshadweep", "本土とラクシャドウィープ"), "安達曼與尼科巴群島": l3("安達曼與尼科巴群島", "Andaman and Nicobar Islands", "アンダマン・ニコバル諸島") };
const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", showMissing: true, ...o });
const TXT = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), ...o });
const STATE: PhField = TXT("state_code", "邦／直轄區", "State / UT", "州・連邦直轄領", { map: IN_STATE_NAMES });
const DISTRICT: PhField = TXT("district_name", "縣（2021 年版）", "District (2021)", "県（2021 年版）");
const PLACE: readonly PhField[] = [DISTRICT, STATE];
const OP: PhField = TXT("operator", "營運者", "Operator", "運営者", { showMissing: true });
const OSM_ID: PhField = TXT("osm_id", "來源編號", "Source ID", "ソース ID", { kind: "code" });
/** 值對照三語；沒列到的值顯示「其他」，不直接露出來源代碼。 */
const mapped = (prop: string, zh: string, en: string, ja: string, m: Readonly<Record<string, L3>>): PhField => ({
  prop, label: l3(zh, en, ja), showMissing: true,
  format: (v, locale) => {
    const t = m[v] ?? l3("其他", "Other", "その他");
    return locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh;
  },
});

const D = (key: InDataKey, ds: string, slug: string, o: Omit<InLayerSpec, "key" | "file" | "sourceId" | "fetchedAt">): InLayerSpec => ({
  key, file: `in_${ds}.pmtiles`, sourceId: `in-${slug}`, fetchedAt: IN_FETCHED_AT, ...o,
});

// ═════════════════════════ 類別定義 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#e2e8f0", "國界", "National boundary", "国境", { parts: ["in-admin-country-line"] }),
  idc("state", "#cbd5e1", "邦與中央直轄區界（36）", "State and union territory boundary (36)", "州・連邦直轄領境界（36）", { parts: ["in-admin-state-line", "in-admin-state-fill"] }),
  idc("district", "#64748b", "縣界（734，放大後顯示）", "District boundary (734, when zoomed in)", "県境（734、拡大すると表示）", { parts: ["in-admin-district-line", "in-admin-district-fill"] }),
];

const HEX_BREAKS = [50, 200, 400, 800, 2000] as const;
const DISTRICT_BREAKS = [150, 300, 500, 1000, 2000] as const;
const POP_IDS = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const popCats = (labels: readonly string[]): readonly PhCat[] =>
  labels.map((label, i) => idc(POP_IDS[i]!, POP_COLORS[i]!, label, label.replace("人／km²", "/km²"), label));
const HEX_CATS = popCats(["<50 人／km²", "50–199", "200–399", "400–799", "800–1,999", "≥2,000"]);
const DISTRICT_CATS = popCats(["<150 人／km²", "150–299", "300–499", "500–999", "1,000–1,999", "≥2,000"]);

const STATION_CATS: readonly PhCat[] = [
  idc("station", BLUE, "車站", "Station", "駅"),
  idc("halt", CYAN, "招呼站", "Halt", "停留所（簡易駅）"),
];
const RAIL_CATS: readonly PhCat[] = [
  idc("rail", BLUE, "鐵路", "Railway", "鉄道"),
  idc("narrow_gauge", MAGENTA, "窄軌鐵路", "Narrow-gauge railway", "狭軌鉄道"),
];
const URBAN_CATS: readonly PhCat[] = [
  idc("station", VIOLET, "捷運／輕軌車站", "Metro / light rail station", "地下鉄・LRT 駅", { parts: ["in-urban-rail-stations-circle"], radius: 5 }),
  idc("entrance", GREY, "地鐵出入口（放大後顯示）", "Metro entrance (when zoomed in)", "地下鉄出入口（拡大すると表示）", { parts: ["in-urban-rail-entrances-circle"], radius: 3 }),
];
const BUS_CATS: readonly PhCat[] = [
  idc("bus_station", ORANGE, "公車總站／轉運站", "Bus station", "バスターミナル"),
  idc("bus_stop", CYAN, "公車站牌", "Bus stop", "バス停"),
];
const ROAD_CATS: readonly PhCat[] = [
  idc("motorway", ORANGE, "高速公路", "Motorway", "高速道路"),
  idc("trunk", AMBER, "國道級幹道", "Trunk road", "幹線国道"),
];
const AIRPORT_PARTS = ["in-airports-circle"] as const;
const AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], ORANGE, "大型機場", "Large airport", "大型空港", { radius: 8, parts: AIRPORT_PARTS }),
  cat("medium", ["medium_airport"], AMBER, "中型機場", "Medium airport", "中型空港", { radius: 5.5, parts: AIRPORT_PARTS }),
  cat("small", ["small_airport"], CYAN, "小型機場／跑道", "Small airport or airstrip", "小型空港・滑走路", { radius: 3, parts: AIRPORT_PARTS }),
  cat("seaplane", ["seaplane_base"], TEAL, "水上飛機起降點", "Seaplane base", "水上機基地", { radius: 4, parts: AIRPORT_PARTS }),
  cat("heliport", ["heliport"], VIOLET, "直升機坪（空心圈）", "Heliport (hollow)", "ヘリポート（中空）", { radius: 2.5, parts: ["in-airports-heliport-circle"] }),
];
const PLANT_CATS: readonly PhCat[] = [
  idc("solar", AMBER, "太陽能（再生能源）", "Solar (renewable)", "太陽光（再生可能）"),
  idc("wind", CYAN, "風力（再生能源）", "Wind (renewable)", "風力（再生可能）"),
  idc("hydro", BLUE, "水力（再生能源）", "Hydro (renewable)", "水力（再生可能）"),
  idc("biomass", GREEN, "生質能（再生能源）", "Biomass (renewable)", "バイオマス（再生可能）"),
  idc("coal", GREY, "燃煤", "Coal", "石炭"),
  idc("gas", ORANGE, "天然氣", "Gas", "天然ガス"),
  idc("oil", MAGENTA, "燃油", "Oil", "石油"),
  idc("nuclear", VIOLET, "核能", "Nuclear", "原子力"),
];
const VOLT_CATS: readonly PhCat[] = [
  idc("765kv", MAGENTA, "765 kV 以上", "765 kV and above", "765 kV 以上"),
  idc("400kv", ORANGE, "400 kV 級", "400 kV class", "400 kV 級"),
  idc("220kv", AMBER, "220 kV 級", "220 kV class", "220 kV 級"),
  idc("110_132kv", CYAN, "110–132 kV", "110–132 kV", "110–132 kV"),
  idc("under_110kv", GREEN, "未滿 110 kV", "Below 110 kV", "110 kV 未満"),
  idc("unknown", GREY, "電壓未標示", "Voltage not tagged", "電圧の記載なし"),
];
const FUEL_CATS: readonly PhCat[] = [
  idc("indian_oil", ORANGE, "Indian Oil", "Indian Oil", "Indian Oil"),
  idc("hindustan", BLUE, "Hindustan Petroleum", "Hindustan Petroleum", "Hindustan Petroleum"),
  idc("bharat", AMBER, "Bharat Petroleum", "Bharat Petroleum", "Bharat Petroleum"),
  idc("nayara", TEAL, "Nayara（原 Essar）", "Nayara (formerly Essar)", "Nayara（旧 Essar）"),
  idc("reliance_jio_bp", GREEN, "Reliance／Jio-bp", "Reliance / Jio-bp", "Reliance／Jio-bp"),
  idc("shell", MAGENTA, "Shell", "Shell", "Shell"),
  idc("other", VIOLET, "其他品牌", "Other brand", "その他のブランド"),
  idc("unknown", GREY, "品牌未標示", "Brand not tagged", "ブランド記載なし"),
];
const PIPE_PARTS = ["in-oil-gas-pipelines-line"] as const;
const FAC_PARTS = ["in-oil-gas-facilities-circle"] as const;
const OIL_CATS: readonly PhCat[] = [
  cat("pipe_gas", ["gas"], ORANGE, "天然氣管線", "Gas pipeline", "ガスパイプライン", { parts: PIPE_PARTS }),
  cat("pipe_oil", ["oil"], AMBER, "油管線", "Oil pipeline", "石油パイプライン", { parts: PIPE_PARTS }),
  cat("refinery", ["refinery"], MAGENTA, "煉油廠用地", "Refinery site", "製油所用地", { radius: 6, parts: FAC_PARTS }),
  cat("tank", ["storage_tank"], CYAN, "油氣儲槽", "Storage tank", "貯蔵タンク", { radius: 3, parts: FAC_PARTS }),
  cat("well", ["well"], GREEN, "油氣井", "Oil or gas well", "油井・ガス井", { radius: 4, parts: FAC_PARTS }),
  cat("site", ["oil_gas_site"], VIOLET, "油氣工業用地", "Oil and gas site", "石油・ガス施設用地", { radius: 4, parts: FAC_PARTS }),
];

const CONTENT: Readonly<Record<string, L3>> = {
  fuel: l3("燃料", "Fuel", "燃料"), oil: l3("油", "Oil", "石油"), gas: l3("天然氣", "Gas", "天然ガス"), LPG: l3("液化石油氣", "LPG", "LPG"),
  petroleum: l3("石油", "Petroleum", "石油"), petrol: l3("汽油", "Petrol", "ガソリン"), indian_oil: l3("油品", "Oil products", "石油製品"),
};
const POP_NOTE = l3("推估值，不是普查（Kontur 2026-12-01 版）", "Estimates, not a census (Kontur, 2026-12-01 release)", "推計値であり国勢調査ではない（Kontur 2026-12-01 版）");
const DISTRICT_NOTE = l3("縣界為 2021 年版 734 個，不是現行約 790 縣；依印度實際管轄繪製，不代表任何立場", "District boundaries are the 2021 set of 734, not the current 790 or so; drawn by actual Indian administration and implies no position", "県境は 2021 年版の 734 で、現行の約 790 県ではない。インドの実効支配に基づいて描き、いかなる立場も示さない");
const KONTUR = { sourceOrg: l3("Kontur Population（HDX；輸入資料含 © OpenStreetMap contributors）", "Kontur Population (HDX; inputs include © OpenStreetMap contributors)", "Kontur Population（HDX、入力データに © OpenStreetMap contributors を含む）"), sourceUrl: "https://data.humdata.org/dataset/kontur-population-india", license: CCBY4 };
const OSM = { sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL };

// ───────── 第 2–4 波類別 ─────────
/** 五段序列色（六角格彙總、比率分級共用）。 */
const SEQ5 = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#feca8d"] as const;
const one = (id: string, color: string, zh: string, en: string, ja: string) => [idc(id, color, zh, en, ja)];
const MARITIME_CATS: readonly PhCat[] = [
  idc("12nm", CYAN, "領海（12 浬）", "Territorial sea (12 nm)", "領海（12 海里）"),
  idc("200nm", BLUE, "專屬經濟海域（200 浬）", "Exclusive economic zone (200 nm)", "排他的経済水域（200 海里）"),
];
const PLACE_CATS: readonly PhCat[] = [
  idc("level1", ORANGE, "首都、邦首府或百萬以上城市", "Capitals and cities over 1 million", "首都・州都・人口 100 万以上の都市", { radius: 6 }),
  idc("level2", AMBER, "十萬以上城市或縣治", "Cities over 100,000 and district seats", "人口 10 万以上の都市・県庁所在地", { radius: 4.5 }),
  idc("level3", CYAN, "兩萬以上市鎮", "Towns over 20,000", "人口 2 万以上の町", { radius: 3.5 }),
  idc("level4", BLUE, "五千以上市鎮或次縣治", "Towns over 5,000 and sub-district seats", "人口 5 千以上の町・郡の中心地", { radius: 3 }),
  idc("level5", GREY, "村落與其他聚落", "Villages and other settlements", "村落・その他の集落", { radius: 2 }),
];
const SEAT_CATS: readonly PhCat[] = [
  idc("GEN", BLUE, "一般", "General", "一般"),
  idc("SC", AMBER, "表列種姓保留", "Reserved for Scheduled Castes", "指定カースト留保"),
  idc("ST", GREEN, "表列部落保留", "Reserved for Scheduled Tribes", "指定部族留保"),
];
const POVERTY_CATS: readonly PhCat[] = ["<5%", "5–10%", "10–15%", "15–25%", "≥25%"].map((l, i) => idc(`v${i}`, SEQ5[i]!, l, l, l));
const BUILT_CATS: readonly PhCat[] = ["<1%", "1–3%", "3–8%", "8–20%", "≥20%"].map((l, i) => idc(`b${i}`, SEQ5[i]!, l, l, l));
const HEX_R4_IDS = ["h0", "h1", "h2", "h3", "h4"] as const;
const BRIDGE_HEX_PARTS = ["in-bridges-r4-fill", "in-bridges-r5-fill"] as const;
const BRIDGE_LINE_PARTS = ["in-bridges-line"] as const;
const BRIDGE_CATS: readonly PhCat[] = [
  ...([["很少", "Very few", "ごく少ない"], ["少", "Few", "少ない"], ["中等", "Moderate", "中程度"], ["多", "Many", "多い"], ["很多", "Very many", "非常に多い"]] as const)
    .map(([zh, en, ja], i) => idc(HEX_R4_IDS[i]!, SEQ5[i]!, `橋段數${zh}（拉遠時）`, `${en} bridge segments (zoomed out)`, `橋の区間数：${ja}（広域表示）`, { parts: BRIDGE_HEX_PARTS })),
  idc("road", AMBER, "道路橋（放大後顯示）", "Road bridge (when zoomed in)", "道路橋（拡大すると表示）", { parts: BRIDGE_LINE_PARTS }),
  idc("rail", BLUE, "鐵道／捷運橋（放大後顯示）", "Rail or metro bridge (when zoomed in)", "鉄道・地下鉄橋（拡大すると表示）", { parts: BRIDGE_LINE_PARTS }),
  idc("path", GREEN, "人行／自行車橋（放大後顯示）", "Foot or cycle bridge (when zoomed in)", "歩道・自転車橋（拡大すると表示）", { parts: BRIDGE_LINE_PARTS }),
];
const TUNNEL_CATS: readonly PhCat[] = [
  idc("road", AMBER, "道路隧道", "Road tunnel", "道路トンネル"),
  idc("rail", BLUE, "鐵道／捷運隧道", "Rail or metro tunnel", "鉄道・地下鉄トンネル"),
  idc("path", GREEN, "人行／自行車隧道", "Foot or cycle tunnel", "歩行者・自転車トンネル"),
];
const PARKING_CATS: readonly PhCat[] = [
  idc("surface", BLUE, "平面停車場", "Surface car park", "平面駐車場"),
  idc("street_side", CYAN, "路邊停車", "Street-side parking", "路上駐車帯"),
  idc("multi-storey", AMBER, "立體停車場", "Multi-storey car park", "立体駐車場"),
  idc("underground", VIOLET, "地下停車場", "Underground car park", "地下駐車場"),
  idc("rooftop", MAGENTA, "屋頂停車", "Rooftop parking", "屋上駐車場"),
  idc("other", TEAL, "其他型式", "Other type", "その他の形式"),
  idc("unknown", GREY, "型式未標示", "Type not tagged", "形式の記載なし"),
];
const ROADFAC_CATS: readonly PhCat[] = [
  idc("services", ORANGE, "高速公路服務區", "Motorway service area", "サービスエリア", { radius: 5 }),
  idc("rest_area", AMBER, "休息區", "Rest area", "休憩所", { radius: 4.5 }),
  idc("speed_camera", MAGENTA, "測速照相", "Speed camera", "速度取締カメラ", { radius: 3 }),
  idc("taxi", CYAN, "計程車招呼站", "Taxi stand", "タクシー乗り場", { radius: 3 }),
  idc("level_crossing", GREY, "鐵路平交道", "Level crossing", "踏切", { radius: 2.2 }),
];
const TOLL_CATS: readonly PhCat[] = [
  idc("toll_booth", AMBER, "收費站", "Toll plaza", "料金所"),
  idc("toll_gantry", CYAN, "電子收費門架", "Electronic toll gantry", "電子料金収受ゲート"),
];
const INDUSTRY_CATS: readonly PhCat[] = [
  idc("industrial_area", VIOLET, "工業用地", "Industrial land", "工業用地"),
  idc("works", AMBER, "工廠", "Works", "工場"),
];
const WELL_CATS: readonly PhCat[] = [
  idc("0_2", "#feca8d", "水面深 0–2 m", "0–2 m to water", "地下水面まで 0–2 m"),
  idc("2_5", "#f9895f", "2–5 m", "2–5 m", "2–5 m"),
  idc("5_10", "#e75264", "5–10 m", "5–10 m", "5–10 m"),
  idc("10_20", "#b73779", "10–20 m", "10–20 m", "10–20 m"),
  idc("20_40", "#8c4bd6", "20–40 m", "20–40 m", "20–40 m"),
  idc("40_up", "#5b6ee8", "40 m 以上", "40 m and deeper", "40 m 以上"),
];
const RIVER_CATS: readonly PhCat[] = [
  idc("major", "#22b5f0", "集水面積 2 萬 km² 以上", "Catchment 20,000 km² and above", "集水面積 2 万 km² 以上"),
  idc("large", "#0ea5e9", "5,000–20,000 km²", "5,000–20,000 km²", "5,000–20,000 km²"),
  idc("medium", "#2589d8", "1,000–5,000 km²", "1,000–5,000 km²", "1,000–5,000 km²"),
  idc("small", "#3b74cc", "100–1,000 km²", "100–1,000 km²", "100–1,000 km²"),
  idc("stream", "#5563ad", "100 km² 以下（放大後顯示）", "Under 100 km² (when zoomed in)", "100 km² 未満（拡大すると表示）"),
];
const WATERFAC_CATS: readonly PhCat[] = [
  idc("water_works", ORANGE, "淨水廠", "Water treatment works", "浄水場", { radius: 5 }),
  idc("pumping_station", AMBER, "抽水站", "Pumping station", "ポンプ場", { radius: 4 }),
  idc("water_tower", CYAN, "水塔", "Water tower", "給水塔", { radius: 2.5 }),
];
const DAM_CATS: readonly PhCat[] = [
  idc("dam", ORANGE, "水壩", "Dam", "ダム"),
  idc("low_head_dam", CYAN, "低水頭壩", "Low-head dam", "低落差堰"),
  idc("partial_dam_1", AMBER, "部分阻隔壩（類型 1）", "Partial dam (type 1)", "部分締切ダム（タイプ 1）"),
  idc("partial_dam_2", GREEN, "部分阻隔壩（類型 2）", "Partial dam (type 2)", "部分締切ダム（タイプ 2）"),
  idc("channel_dam", VIOLET, "分流道壩", "Channel dam", "分流路ダム"),
  idc("lock", MAGENTA, "船閘", "Lock", "閘門"),
];
const QUAKE_CATS: readonly PhCat[] = [
  idc("m4", AMBER, "規模 4–5", "Magnitude 4–5", "M4–5", { radius: 2.5 }),
  idc("m5", "#f9895f", "規模 5–6", "Magnitude 5–6", "M5–6", { radius: 4 }),
  idc("m6", ORANGE, "規模 6–7", "Magnitude 6–7", "M6–7", { radius: 7 }),
  idc("m7", MAGENTA, "規模 7 以上", "Magnitude 7 and above", "M7 以上", { radius: 10 }),
];
const kindMap = (cats: readonly PhCat[]) => Object.fromEntries(cats.map((c) => [c.id, c.label]));
const KIND = (cats: readonly PhCat[], zh = "類型", en = "Type", ja = "種別") => mapped("kind", zh, en, ja, kindMap(cats));
const NAME_LOCAL_HI: PhField = TXT("name_hi", "印地語名", "Name in Hindi", "ヒンディー語名");
const KM2 = (prop: string, zh: string, en: string, ja: string, digits = 0): PhField => NUM(prop, zh, en, ja, { digits, unit: "km²" });
const PCT = (prop: string, zh: string, en: string, ja: string): PhField => NUM(prop, zh, en, ja, { digits: 2, unit: "%" });

export const IN_DATA_SPECS: readonly InLayerSpec[] = [
  // ───────── 底圖 ─────────
  D("inAdminBoundaries", "admin_boundaries", "admin-boundaries", {
    srcMinzoom: 2, srcMaxzoom: 11, color: "#cbd5e1", count: 771,
    parts: [
      line("in-admin-district-line", "district", 4.5, constGetter("district"), { lineWidth: { district: [0.4, 1] } }),
      line("in-admin-state-line", "state", 2, constGetter("state"), { lineWidth: { state: [1, 1.8] }, lowZoomLine: { zoom: 4, width: 0.8, opacity: 0.9 } }),
      line("in-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.8, 2.8] }, lowZoomLine: { zoom: 4, width: 1.4, opacity: 1 } }),
      // 透明面只當點選範圍
      fill("in-admin-state-fill", "state", 2, constGetter("state"), { fillOpacity: 0 }),
      fill("in-admin-district-fill", "district", 5, constGetter("district"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["district_name", "state_name_zh", "country_name_zh"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      NUM("district_count", "轄縣數（2021 年版）", "Districts (2021)", "県の数（2021 年版）", { showMissing: false }),
      STATE,
      TXT("state_name", "邦英文名", "State name", "州の英語名"),
      TXT("control_note", "管轄註記", "Administration note", "管轄の注記"),
    ],
    legendNotes: [
      l3("依印度實際管轄繪製，不代表任何立場", "Drawn by actual Indian administration and implies no position", "インドの実効支配に基づいて描き、いかなる立場も示さない"),
      l3("縣界為 2021 年版 734 個，不是現行約 790 縣", "District boundaries are the 2021 set of 734, not the current 790 or so", "県境は 2021 年版の 734 で、現行の約 790 県ではない"),
      l3("邦界與縣界來源不同，邊線不完全重合", "State and district boundaries come from different sources and do not line up exactly", "州境と県境は出典が異なるため、線が完全には重ならない"),
      l3("錫亞琴由印度實際控制，併入拉達克", "Siachen is under actual Indian control and is included in Ladakh", "シアチェンはインドが実効支配しているため、ラダックに含めている"),
    ],
    popupNotes: [], sourceOrg: l3("邦界：Survey of India，經 FAO／OCHA（HDX COD-AB）；縣界：geoBoundaries 2021", "States: Survey of India via FAO/OCHA (HDX COD-AB); districts: geoBoundaries 2021", "州境：Survey of India（FAO／OCHA の HDX COD-AB 経由）、県境：geoBoundaries 2021"),
    sourceUrl: "https://data.humdata.org/dataset/cod-ab-ind", license: ADMIN_LIC, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  }),
  // ───────── 人口社經 ─────────
  D("inPopulation", "population", "population", {
    srcMinzoom: 2, srcMaxzoom: 9, color: "#e75264", count: 83_006,
    parts: [
      fill("in-population-r5-fill", "hex_r5", 2, bandGetter("density_per_km2", HEX_BREAKS, POP_IDS), { maxzoom: 6 }),
      fill("in-population-r6-fill", "hex_r6", 6, bandGetter("density_per_km2", HEX_BREAKS, POP_IDS)),
    ],
    cats: HEX_CATS, legendTitleNote: l3("人／km²", "people per km²", "人/km²"),
    title: { props: [], fallback: l3("人口六角格", "Population hexagon", "人口メッシュ（六角形）") },
    fields: [
      NUM("population", "人口（推估）", "Population (estimate)", "人口（推計）"),
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      ...PLACE,
    ],
    legendNotes: [POP_NOTE, l3("拉遠時每格約 250 km²，放大後約 36 km²；沒有人的格子不畫", "Each cell is about 250 km² when zoomed out and about 36 km² when zoomed in; cells with no people are not drawn", "引いた表示では 1 マス約 250 km²、拡大すると約 36 km²。無人のマスは描かない")],
    popupNotes: [], ...KONTUR, opacity: 0.7, loading: loading("人口分布", "population", "人口分布"),
  }),
  D("inPopulationDistrict", "population_district", "population-district", {
    srcMinzoom: 3, srcMaxzoom: 11, color: "#e75264", count: 734,
    parts: [fill("in-population-district-fill", "district", 3, bandGetter("density_per_km2", DISTRICT_BREAKS, POP_IDS))],
    cats: DISTRICT_CATS, legendTitleNote: l3("人／km²", "people per km²", "人/km²"),
    title: { props: ["district_name"], fallback: l3("縣人口", "District population", "県の人口") },
    fields: [
      NUM("population", "人口（推估）", "Population (estimate)", "人口（推計）"),
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      STATE,
    ],
    legendNotes: [POP_NOTE, DISTRICT_NOTE],
    popupNotes: [], ...KONTUR, opacity: 0.7, loading: loading("縣人口", "district population", "県別人口"),
  }),
  // ───────── 交通 ─────────
  D("inStations", "stations", "stations", {
    srcMinzoom: 2, srcMaxzoom: 12, color: BLUE, count: 9_481,
    parts: [point("in-stations-circle", "stations", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 8], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: STATION_CATS,
    title: { props: ["name"], fallback: l3("鐵路車站", "Railway station", "鉄道駅") },
    fields: [
      TXT("station_code", "車站代碼", "Station code", "駅コード", { kind: "code", showMissing: true }),
      mapped("kind", "類型", "Type", "種別", { station: l3("車站", "Station", "駅"), halt: l3("招呼站", "Halt", "停留所（簡易駅）") }),
      TXT("name_local", "當地名稱", "Local name", "現地名", { unlessSameAs: "name" }),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("鐵路車站 8,237 座、招呼站 1,244 座；規劃中的車站不列", "8,237 stations and 1,244 halts; planned stations are not included", "駅 8,237、停留所 1,244。計画中の駅は含まない"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("鐵路車站", "railway stations", "鉄道駅"),
  }),
  D("inRailways", "railways", "railways", {
    srcMinzoom: 3, srcMaxzoom: 12, color: BLUE, count: 57_504,
    parts: [line("in-railways-line", "rail", 3, raw("kind"), { lineWidth: { rail: [1, 2], narrow_gauge: [1, 2] }, lowZoomLine: { zoom: 4, width: 0.6, opacity: 0.85 } })],
    cats: RAIL_CATS,
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "gauge", label: l3("軌距", "Gauge", "軌間"), showMissing: true, format: (v) => (/^\d{3,4}(;\d{3,4})*$/.test(v) ? `${v.split(";").join("／")} mm` : "") },
      mapped("electrified", "電氣化", "Electrification", "電化", {
        contact_line: l3("架空電車線", "Overhead line", "架線"), rail: l3("第三軌供電", "Third rail", "第三軌条"), yes: l3("已電氣化", "Electrified", "電化"),
        no: l3("未電氣化", "Not electrified", "非電化"), construction: l3("電氣化施工中", "Electrification under construction", "電化工事中"),
      }),
      mapped("usage", "用途", "Usage", "用途", {
        main: l3("幹線", "Main line", "本線"), branch: l3("支線", "Branch line", "支線"), industrial: l3("工業專用", "Industrial", "専用線"), tourism: l3("觀光", "Tourism", "観光"),
        siding: l3("側線", "Siding", "側線"), freight: l3("貨運", "Freight", "貨物"), military: l3("軍用", "Military", "軍用"), yard: l3("調車場", "Yard", "操車場"), crossover: l3("渡線", "Crossover", "渡り線"),
      }),
      STATE, OSM_ID,
    ],
    legendNotes: [l3("鐵路線 57,504 段；站場側線、調車線不含", "57,504 railway segments; yard and service tracks are excluded", "鉄道 57,504 区間。構内側線などは含まない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("鐵路路線", "railways", "鉄道路線"),
  }),
  D("inUrbanRail", "urban_rail", "urban-rail", {
    srcMinzoom: 2, srcMaxzoom: 12, color: VIOLET, count: 2_365,
    parts: [
      point("in-urban-rail-entrances-circle", "entrances", 10, raw("kind")),
      point("in-urban-rail-stations-circle", "stations", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 1, stroke: 0.3 } }),
    ],
    cats: URBAN_CATS,
    title: { props: ["name"], fallback: l3("捷運車站或出入口", "Metro station or entrance", "地下鉄の駅・出入口") },
    fields: [
      TXT("network", "路網", "Network", "路線網"),
      TXT("exit_ref", "出口編號", "Exit number", "出口番号"),
      TXT("name_local", "當地名稱", "Local name", "現地名", { unlessSameAs: "name" }),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("車站 1,095 座、出入口 1,270 處；出入口只有部分城市有畫", "1,095 stations and 1,270 entrances; entrances are mapped in some cities only", "駅 1,095、出入口 1,270。出入口は一部の都市のみ登録"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("捷運車站", "metro stations", "地下鉄駅"),
  }),
  D("inBusStops", "bus_stops", "bus-stops", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 44_632,
    parts: [point("in-bus-stops-circle", "bus", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.4, radiusByCat: { bus_station: 0.55 }, opacity: 0.8, stroke: 0 } })],
    cats: BUS_CATS,
    title: { props: ["name"], fallback: l3("公車站", "Bus stop", "バス停") },
    fields: [mapped("kind", "類型", "Type", "種別", { bus_station: l3("公車總站／轉運站", "Bus station", "バスターミナル"), bus_stop: l3("公車站牌", "Bus stop", "バス停") }), ...PLACE, OSM_ID],
    legendNotes: [l3("公車站牌 38,859 處、總站與轉運站 5,773 處；涵蓋很不完整，不是全國公車站清冊", "38,859 bus stops and 5,773 bus stations; coverage is very incomplete and this is not a national register", "バス停 38,859、ターミナル 5,773。網羅性は低く、全国のバス停台帳ではない"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("公車站", "bus stops", "バス停"),
  }),
  D("inMajorRoads", "major_roads", "major-roads", {
    srcMinzoom: 3, srcMaxzoom: 12, color: AMBER, count: 192_441,
    parts: [line("in-major-roads-line", "roads", 3, raw("kind"), { lineWidth: { motorway: [1.4, 3], trunk: [0.8, 2] }, lowZoomLine: { zoom: 4, width: 0.6, opacity: 0.8 } })],
    cats: ROAD_CATS,
    title: { props: ["name", "ref"], fallback: l3("高速公路或國道", "Motorway or trunk road", "高速道路・幹線国道") },
    fields: [
      TXT("ref", "路線編號", "Route number", "路線番号", { showMissing: true }),
      NUM("lanes", "車道數", "Lanes", "車線数"),
      mapped("kind", "等級", "Class", "区分", { motorway: l3("高速公路", "Motorway", "高速道路"), trunk: l3("國道級幹道", "Trunk road", "幹線国道") }),
      TXT("is_link", "匝道", "Ramp", "ランプ", { map: { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") } }),
      STATE, OSM_ID,
    ],
    legendNotes: [l3("只收高速公路與國道級幹道（含匝道），共 192,441 段，不是全部道路", "Only motorways and trunk roads (including ramps), 192,441 segments; not the full road network", "高速道路と幹線国道（ランプ含む）のみ 192,441 区間。全道路ではない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("高速公路與國道", "major roads", "主要道路"),
  }),
  D("inAirports", "airports", "airports", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 629,
    parts: [
      point("in-airports-heliport-circle", "airports", 2, raw("kind"), { filter: ["==", ["get", "kind"], "heliport"], hollow: { label: l3("直升機坪", "Heliport", "ヘリポート") } }),
      point("in-airports-circle", "airports", 2, raw("kind"), { filter: ["!=", ["get", "kind"], "heliport"] }),
    ],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      TXT("iata", "IATA 代碼", "IATA code", "IATA コード", { kind: "code", showMissing: true }),
      TXT("icao", "ICAO 代碼", "ICAO code", "ICAO コード", { kind: "code", showMissing: true }),
      NUM("elevation_ft", "標高", "Elevation", "標高", { unit: "ft" }),
      mapped("kind", "類型", "Type", "種別", {
        large_airport: l3("大型機場", "Large airport", "大型空港"), medium_airport: l3("中型機場", "Medium airport", "中型空港"), small_airport: l3("小型機場／跑道", "Small airport or airstrip", "小型空港・滑走路"),
        heliport: l3("直升機坪", "Heliport", "ヘリポート"), seaplane_base: l3("水上飛機起降點", "Seaplane base", "水上機基地"),
      }),
      TXT("scheduled_service", "定期航班", "Scheduled service", "定期便", { map: { true: l3("有", "Yes", "あり"), false: l3("無", "No", "なし") } }),
      TXT("municipality", "所在地", "Locality", "所在地"),
      ...PLACE,
    ],
    legendNotes: [l3("大型 43、中型 98、小型 178、直升機坪 309、水上飛機起降點 1；已排除標記關閉者。社群整理資料，不是印度機場管理局名冊", "43 large, 98 medium, 178 small, 309 heliports and 1 seaplane base; closed ones excluded. Community-compiled data, not the Airports Authority of India register", "大型 43・中型 98・小型 178・ヘリポート 309・水上機基地 1。閉鎖分は除外。有志による整理データで、インド空港公団の台帳ではない")],
    popupNotes: [], sourceOrg: "OurAirports（ourairports.com）", sourceUrl: "https://ourairports.com/data/", license: PD, opacity: 0.95, loading: loading("機場", "airports", "空港"),
  }),
  // ───────── 能源 ─────────
  D("inPowerPlants", "power_plants", "power-plants", {
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 1_589,
    parts: [point("in-power-plants-circle", "plants", 2, raw("kind"), {
      size: { prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"), bands: CAPACITY_RADIUS_BANDS },
      lowZoomPoint: { zoom: [4, 7], radius: 0.7, opacity: 0.9, stroke: 0.5 },
    })],
    cats: PLANT_CATS,
    sizeLegend: [{ prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"), bands: CAPACITY_RADIUS_BANDS }],
    title: { props: ["name"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      NUM("capacity_mw", "裝置容量", "Capacity", "設備容量", { digits: 1, unit: "MW" }),
      { prop: "commissioning_year", label: l3("啟用年份", "Commissioned", "運転開始年"), kind: "year", showMissing: true },
      mapped("kind", "燃料", "Fuel", "燃料", Object.fromEntries(PLANT_CATS.map((c) => [c.id, c.label]))),
      TXT("owner", "業主", "Owner", "所有者", { showMissing: true }),
      ...PLACE,
    ],
    legendNotes: [l3("資料停在 2021 年，之後新建的電廠不在內", "Data stops at 2021; plants built later are not included", "データは 2021 年まで。以降に建設された発電所は含まない"), l3("1 MW 以上併網電廠 1,589 座；太陽能、風力、水力、生質能屬再生能源", "1,589 grid-connected plants of 1 MW or more; solar, wind, hydro and biomass are renewables", "1 MW 以上の系統接続発電所 1,589。太陽光・風力・水力・バイオマスは再生可能エネルギー")],
    popupNotes: [], sourceOrg: "Global Power Plant Database v1.3.0（World Resources Institute）", sourceUrl: "https://datasets.wri.org/dataset/globalpowerplantdatabase", license: CCBY4, opacity: 0.9, loading: loading("電廠", "power plants", "発電所"),
  }),
  D("inPowerGrid", "power_grid", "power-grid", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 62_792,
    parts: [
      line("in-power-grid-lines-line", "lines", 3, raw("kind"), {
        lineWidth: { "765kv": [1.6, 3], "400kv": [1.2, 2.4], "220kv": [0.9, 2], "110_132kv": [0.7, 1.6], under_110kv: [0.6, 1.3], unknown: [0.6, 1.3] },
        lowZoomLine: { zoom: 4, width: 0.5, opacity: 0.75 },
      }),
      point("in-power-grid-substations-circle", "substations", 6, raw("kind"), { small: true, lowZoomPoint: { zoom: [6, 10], radius: 0.6, opacity: 0.8, stroke: 0 } }),
    ],
    cats: VOLT_CATS,
    title: { props: ["name"], fallback: l3("輸電線或變電所", "Power line or substation", "送電線・変電所") },
    fields: [
      NUM("voltage_kv", "電壓", "Voltage", "電圧", { digits: 2, unit: "kV" }),
      TXT("line_type", "線路型式", "Line type", "線路の形式", { map: { line: l3("架空線", "Overhead line", "架空線"), cable: l3("電纜", "Cable", "ケーブル") } }),
      OP, ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("輸電線 45,613 段；變電所 17,179 處（圓點，放大後顯示）。鐵塔與電桿不含", "45,613 line segments and 17,179 substations (dots, shown when zoomed in). Towers and poles are not included", "送電線 45,613 区間、変電所 17,179（点、拡大すると表示）。鉄塔・電柱は含まない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("電網", "power grid", "送電網"),
  }),
  D("inFuelStations", "fuel_stations", "fuel-stations", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 19_632,
    parts: [point("in-fuel-stations-circle", "stations", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.45, opacity: 0.8, stroke: 0 } })],
    cats: FUEL_CATS,
    title: { props: ["name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      mapped("kind", "品牌", "Brand", "ブランド", Object.fromEntries(FUEL_CATS.map((c) => [c.id, c.label]))),
      TXT("brand_raw", "招牌原文", "Brand as tagged", "登録上の表記"),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("加油站 19,632 處，其中 7,326 處沒有標示品牌", "19,632 fuel stations, of which 7,326 have no brand tag", "ガソリンスタンド 19,632、うち 7,326 はブランドの記載なし"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  }),
  D("inOilGas", "oil_gas", "oil-gas", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 619,
    parts: [
      line("in-oil-gas-pipelines-line", "pipelines", 3, raw("content"), { lineWidth: { gas: [1.4, 2.6], oil: [1.4, 2.6] } }),
      point("in-oil-gas-facilities-circle", "facilities", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.8, opacity: 0.9, stroke: 0.3 } }),
    ],
    cats: OIL_CATS,
    title: { props: ["name"], fallback: l3("油氣管線或設施", "Oil or gas asset", "石油・ガス施設") },
    fields: [
      mapped("kind", "類型", "Type", "種別", {
        pipeline: l3("油氣管線", "Pipeline", "パイプライン"), storage_tank: l3("油氣儲槽", "Storage tank", "貯蔵タンク"), well: l3("油氣井", "Well", "坑井"),
        refinery: l3("煉油廠用地", "Refinery site", "製油所用地"), oil_gas_site: l3("油氣工業用地", "Oil and gas site", "石油・ガス施設用地"),
      }),
      mapped("content", "內容物", "Contents", "内容物", CONTENT),
      OP, STATE, OSM_ID,
    ],
    legendNotes: [l3("資料稀疏：管線 124 段、設施 495 處，遠少於實際數量", "Sparse data: 124 pipeline segments and 495 facilities, far fewer than actually exist", "データはまばら：パイプライン 124 区間、施設 495 で、実際より大幅に少ない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("油氣設施", "oil and gas", "石油・ガス施設"),
  }),
  // ═════════ 第 2–4 波 ═════════
  D("inPlaces", "places", "places", {
    srcMinzoom: 2, srcMaxzoom: 10, color: ORANGE, count: 549_007,
    parts: [point("in-places-circle", "places", 2, raw("kind"), { lowZoomPoint: { zoom: [9, 12], radius: 0.6, radiusByCat: { level1: 1, level2: 1, level3: 1, level4: 1 }, opacity: 0.85, stroke: 0.3 } })],
    cats: PLACE_CATS,
    title: { props: ["name"], fallback: l3("聚落", "Settlement", "集落") },
    fields: [NUM("population", "人口", "Population", "人口"), KIND(PLACE_CATS, "層級", "Level", "区分"), ...PLACE],
    legendNotes: [l3("首都與大城 81、大城市 558、市鎮 2,400 與 3,586、村落 542,382；越小的聚落要放大越多才出現；多數聚落沒有人口數", "81 top-level places, 558 cities, 2,400 and 3,586 towns and 542,382 villages; smaller places appear only as you zoom in; most have no population figure", "主要都市 81、都市 558、町 2,400・3,586、村落 542,382。小さい集落は拡大すると表示。多くは人口の記載なし")],
    popupNotes: [], sourceOrg: "GeoNames（geonames.org）", sourceUrl: "https://download.geonames.org/export/dump/", license: CCBY4, opacity: 0.9, loading: loading("地名", "place names", "地名"),
  }),
  D("inSubdistricts", "subdistricts", "subdistricts", {
    srcMinzoom: 3, srcMaxzoom: 11, color: "#94a3b8", count: 6_820,
    parts: [
      line("in-subdistricts-line", "subdistricts", 3, constGetter("sub"), { lineWidth: { sub: [0.5, 1.2] }, lowZoomLine: { zoom: 4, width: 0.3, opacity: 0.7 } }),
      fill("in-subdistricts-fill", "subdistricts", 3, constGetter("sub"), { fillOpacity: 0 }),
    ],
    cats: one("sub", "#94a3b8", "次縣界（6,820）", "Sub-district boundary (6,820)", "郡境界（6,820）"),
    title: { props: ["name"], fallback: l3("次縣行政區", "Sub-district", "郡") },
    fields: [...PLACE],
    legendNotes: [l3("2018 年版；是縣以下一級的行政區，不是現行最新界線", "2018 boundaries, one level below district; not the latest lines", "2018 年版。県の下の行政区画で、最新の境界ではない"), DRAWN_NOTE],
    popupNotes: [], sourceOrg: "geoBoundaries（IND ADM3）", sourceUrl: "https://www.geoboundaries.org/", license: ODBL, opacity: 0.8, loading: loading("次縣界", "sub-districts", "郡境界"),
  }),
  D("inBuiltSurface", "built_surface", "built-surface", {
    srcMinzoom: 2, srcMaxzoom: 9, color: "#e75264", count: 80_044,
    parts: [
      fill("in-built-r5-fill", "hex_r5", 2, bandGetter("built_pct", [1, 3, 8, 20], ["b0", "b1", "b2", "b3", "b4"]), { maxzoom: 6 }),
      fill("in-built-r6-fill", "hex_r6", 6, bandGetter("built_pct", [1, 3, 8, 20], ["b0", "b1", "b2", "b3", "b4"])),
    ],
    cats: BUILT_CATS,
    title: { props: [], fallback: l3("建成地表六角格", "Built-up surface hexagon", "市街地メッシュ（六角形）") },
    fields: [PCT("built_pct", "建物占地比例", "Built share", "建物の割合"), NUM("built_m2", "建物占地面積", "Built area", "建物面積", { unit: "m²" }), ...PLACE],
    legendNotes: [l3("顏色是每格裡建物占地的比例", "Colour shows the share of each cell covered by buildings", "色は各マスで建物が占める割合"), l3("2025 年推估值（衛星影像判讀），不是實測", "2025 estimates from satellite imagery, not surveyed", "衛星画像にもとづく 2025 年の推計値で、実測ではない"), l3("有些地區沒有格子，空白不代表沒有建物", "Some areas have no cells; blank does not mean nothing is built there", "一部の地域はマスがない。空白は建物がないことを意味しない")],
    popupNotes: [], sourceOrg: "GHS-BUILT-S R2023A（European Commission, JRC），HDX", sourceUrl: "https://data.humdata.org/dataset/b93f8372-aca1-4632-b6ad-5d09626e263b", license: CCBY4, opacity: 0.7, loading: loading("建成地表", "built-up surface", "市街地"),
  }),
  D("inPoverty", "poverty", "poverty", {
    srcMinzoom: 2, srcMaxzoom: 10, color: "#b73779", count: 36,
    parts: [fill("in-poverty-fill", "state", 2, bandGetter("headcount_pct", [5, 10, 15, 25], ["v0", "v1", "v2", "v3", "v4"]))],
    cats: POVERTY_CATS, legendTitleNote: l3("貧窮人口比率", "share of people who are poor", "貧困人口の割合"),
    title: { props: [], fallback: l3("邦級貧窮指數", "State poverty index", "州別の貧困指数") },
    fields: [
      PCT("headcount_pct", "貧窮人口比率", "Poor population", "貧困人口の割合"), PCT("intensity_pct", "貧窮強度", "Intensity", "貧困の深刻度"),
      NUM("mpi", "多面向貧窮指數", "MPI", "多次元貧困指数", { digits: 3 }), PCT("vulnerable_pct", "瀕臨貧窮比率", "Vulnerable", "貧困に陥りやすい割合"),
      PCT("severe_pct", "嚴重貧窮比率", "Severe poverty", "深刻な貧困の割合"), TXT("survey_period", "調查期間", "Survey period", "調査期間"), STATE,
    ],
    legendNotes: [l3("2019–21 年調查，邦級", "2019–21 survey, state level", "2019–21 年の調査、州単位"), DRAWN_NOTE],
    popupNotes: [], sourceOrg: "OPHI Global Multidimensional Poverty Index", sourceUrl: "https://data.humdata.org/dataset/ind-mpi", license: l3("CC0 1.0（公有領域）", "CC0 1.0 (public domain)", "CC0 1.0（パブリックドメイン）"), opacity: 0.7, loading: loading("貧窮指數", "poverty index", "貧困指数"),
  }),
  D("inConstituencies", "constituencies", "constituencies", {
    srcMinzoom: 2, srcMaxzoom: 10, color: BLUE, count: 543,
    parts: [
      fill("in-constituencies-fill", "pc", 2, raw("category"), { fillOpacity: 0.35 }),
      line("in-constituencies-line", "pc", 2, raw("category"), { lineWidth: { GEN: [0.8, 1.6], SC: [0.8, 1.6], ST: [0.8, 1.6] }, lowZoomLine: { zoom: 4, width: 0.5, opacity: 0.9 } }),
    ],
    cats: SEAT_CATS,
    title: { props: ["name"], fallback: l3("國會選區", "Parliamentary constituency", "下院選挙区") },
    fields: [TXT("pc_no", "選區編號", "Constituency number", "選挙区番号", { kind: "code" }), mapped("category", "席次類別", "Seat type", "議席区分", kindMap(SEAT_CATS)), NAME_LOCAL_HI, STATE],
    legendNotes: [l3("2019 年國會選舉用的 543 個選區；界線為簡化版", "The 543 constituencies used for the 2019 general election; simplified lines", "2019 年の下院選挙で使われた 543 選挙区。境界は簡略版"), DRAWN_NOTE],
    popupNotes: [], sourceOrg: "DataMeet（datameet.org）", sourceUrl: "https://github.com/datameet/maps", license: PD, opacity: 0.85, loading: loading("國會選區", "constituencies", "選挙区"),
  }),
  D("inBridges", "bridges", "bridges", {
    srcMinzoom: 2, srcMaxzoom: 13, color: AMBER, count: 422_788,
    parts: [
      fill("in-bridges-r4-fill", "hex_r4", 2, bandGetter("count", [50, 150, 500, 1000], HEX_R4_IDS), { maxzoom: 6 }),
      fill("in-bridges-r5-fill", "hex_r5", 6, bandGetter("count", [10, 30, 100, 250], HEX_R4_IDS), { maxzoom: 9 }),
      line("in-bridges-line", "bridges", 9, raw("kind"), { lineWidth: { road: [2, 3.5], rail: [2, 3.5], path: [1.5, 2.5] } }),
    ],
    cats: BRIDGE_CATS,
    title: { props: ["name", "ref"], fallback: l3("橋梁", "Bridge", "橋") },
    fields: [
      NUM("count", "格內橋段數", "Bridge segments in cell", "マス内の橋の区間数", { showMissing: false }), { ...KM2("length_km", "", "", "", 2), label: l3("格內橋梁總長", "Total length in cell", "マス内の総延長"), unit: "km", showMissing: false },
      NUM("length_m", "橋段長度", "Segment length", "区間の長さ", { unit: "m", showMissing: false }), TXT("kind", "類型", "Type", "種別", { map: { road: l3("道路橋", "Road bridge", "道路橋"), rail: l3("鐵道／捷運橋", "Rail or metro bridge", "鉄道・地下鉄橋"), path: l3("人行／自行車橋", "Foot or cycle bridge", "歩道・自転車橋") } }),
      TXT("ref", "路線編號", "Route number", "路線番号"), STATE, OSM_ID,
    ],
    legendNotes: [l3("拉遠時是六角格彙總，放大後才是單座橋的線段", "Zoomed out this shows hexagon totals; individual bridge segments appear when zoomed in", "広域では六角形の集計。個々の橋の線は拡大すると表示"), l3("共 422,788 段橋梁路段；一座橋常分成多段，不等於橋的座數", "422,788 bridge segments; one bridge is often split into several, so this is not a count of bridges", "橋の区間 422,788。1 つの橋が複数に分かれることがあり、橋の数ではない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.8, loading: loading("橋梁", "bridges", "橋"),
  }),
  D("inTunnels", "tunnels", "tunnels", {
    srcMinzoom: 3, srcMaxzoom: 12, color: AMBER, count: 18_342,
    parts: [line("in-tunnels-line", "tunnels", 3, raw("kind"), { lineWidth: { road: [2, 3.5], rail: [2, 3.5], path: [1.5, 2.5] }, lowZoomLine: { zoom: 4, width: 1.6, opacity: 1 } })],
    cats: TUNNEL_CATS,
    title: { props: ["name", "ref"], fallback: l3("隧道", "Tunnel", "トンネル") },
    fields: [NUM("length_m", "長度", "Length", "延長", { unit: "m" }), KIND(TUNNEL_CATS), TXT("ref", "路線編號", "Route number", "路線番号"), STATE, OSM_ID],
    legendNotes: [l3("18,342 段隧道路段；涵洞不含", "18,342 tunnel segments; culverts are excluded", "トンネル 18,342 区間。暗渠は含まない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("隧道", "tunnels", "トンネル"),
  }),
  D("inTrafficSignals", "traffic_signals", "traffic-signals", {
    srcMinzoom: 2, srcMaxzoom: 12, color: GREEN, count: 9_192,
    parts: [point("in-traffic-signals-circle", "signals", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.6, opacity: 0.9, stroke: 0 } })],
    cats: one("traffic_signals", GREEN, "交通號誌", "Traffic signal", "信号機"),
    title: { props: ["name"], fallback: l3("交通號誌", "Traffic signal", "信号機") },
    fields: [...PLACE, OSM_ID],
    legendNotes: [l3("9,192 處，集中在少數大城市", "9,192 signals, concentrated in a few large cities", "9,192 か所。少数の大都市に集中"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("交通號誌", "traffic signals", "信号機"),
  }),
  D("inParking", "parking", "parking", {
    srcMinzoom: 2, srcMaxzoom: 12, color: BLUE, count: 12_950,
    parts: [point("in-parking-circle", "parking", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.55, opacity: 0.85, stroke: 0 } })],
    cats: PARKING_CATS,
    title: { props: ["name"], fallback: l3("停車場", "Car park", "駐車場") },
    fields: [
      KIND(PARKING_CATS, "型式", "Type", "形式"),
      mapped("access", "開放對象", "Access", "利用条件", { yes: l3("公開", "Public", "一般"), private: l3("私人", "Private", "私用"), customers: l3("限顧客", "Customers only", "利用客専用"), permissive: l3("允許使用", "Permissive", "通行可"), permit: l3("需許可", "Permit required", "許可制"), no: l3("不開放", "No access", "立入不可") }),
      mapped("fee", "收費", "Fee", "料金", { yes: l3("收費", "Paid", "有料"), no: l3("免費", "Free", "無料") }),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("12,950 處，其中 8,156 處沒有標示型式", "12,950 car parks, of which 8,156 have no type tag", "駐車場 12,950、うち 8,156 は形式の記載なし"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("停車場", "car parks", "駐車場"),
  }),
  D("inRoadFacilities", "road_facilities", "road-facilities", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 37_833,
    parts: [point("in-road-facilities-circle", "facilities", 2, raw("kind"), { lowZoomPoint: { zoom: [5, 10], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: ROADFAC_CATS,
    title: { props: ["name"], fallback: l3("道路設施", "Road facility", "道路施設") },
    fields: [KIND(ROADFAC_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("平交道 33,892、計程車招呼站 2,164、服務區 933、測速照相 516、休息區 328", "33,892 level crossings, 2,164 taxi stands, 933 service areas, 516 speed cameras, 328 rest areas", "踏切 33,892、タクシー乗り場 2,164、サービスエリア 933、速度取締カメラ 516、休憩所 328"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("道路設施", "road facilities", "道路施設"),
  }),
  D("inTollPlazas", "toll_plazas", "toll-plazas", {
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 1_639,
    parts: [point("in-toll-plazas-circle", "tolls", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.7, opacity: 0.95, stroke: 0.3 } })],
    cats: TOLL_CATS,
    title: { props: ["name"], fallback: l3("收費站", "Toll plaza", "料金所") },
    fields: [KIND(TOLL_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("收費站 1,566、電子收費門架 73；相距 200 公尺內併為一處", "1,566 toll plazas and 73 electronic gantries; points within 200 m are merged", "料金所 1,566、電子ゲート 73。200 m 以内はまとめた"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("收費站", "toll plazas", "料金所"),
  }),
  D("inIndustrial", "industrial", "industrial", {
    srcMinzoom: 2, srcMaxzoom: 13, color: VIOLET, count: 33_695,
    parts: [
      point("in-industrial-centroids-circle", "centroids", 2, raw("kind"), { maxzoom: 9, small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.55, opacity: 0.85, stroke: 0 } }),
      fill("in-industrial-fill", "areas", 9, raw("kind"), { fillOpacity: 0.55, filter: ["!=", ["geometry-type"], "Point"] }),
      point("in-industrial-circle", "areas", 9, raw("kind"), { filter: ["==", ["geometry-type"], "Point"] }),
    ],
    cats: INDUSTRY_CATS,
    title: { props: ["name"], fallback: l3("工業用地或工廠", "Industrial land or works", "工業用地・工場") },
    fields: [NUM("area_ha", "面積", "Area", "面積", { digits: 2, unit: l3("公頃", "ha", "ha") }), KIND(INDUSTRY_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("拉遠時是每處的代表點，放大後才畫出範圍", "Zoomed out each site is a single point; outlines appear when zoomed in", "広域では代表点。範囲は拡大すると表示"), l3("工業用地 27,661、工廠 6,034；工廠常落在工業用地內，面積不可相加", "27,661 industrial areas and 6,034 works; works often lie inside industrial land, so areas must not be added up", "工業用地 27,661、工場 6,034。工場は工業用地内にあることが多く、面積は合算できない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.85, loading: loading("工業用地", "industrial sites", "工業用地"),
  }),
  D("inMaritime", "maritime", "maritime", {
    srcMinzoom: 2, srcMaxzoom: 9, color: BLUE, count: 4,
    parts: [
      fill("in-maritime-200nm-fill", "eez_200nm", 2, constGetter("200nm"), { fillOpacity: 0.1 }),
      fill("in-maritime-12nm-fill", "eez_12nm", 2, constGetter("12nm"), { fillOpacity: 0.25 }),
      line("in-maritime-200nm-line", "eez_200nm", 2, constGetter("200nm"), { lineWidth: { "200nm": [1, 1.8] }, lowZoomLine: { zoom: 4, width: 0.9, opacity: 0.9 } }),
      line("in-maritime-12nm-line", "eez_12nm", 2, constGetter("12nm"), { lineWidth: { "12nm": [0.9, 1.5] }, lowZoomLine: { zoom: 4, width: 0.7, opacity: 0.9 } }),
    ],
    cats: MARITIME_CATS, dashLabel: null,
    title: { props: [], fallback: l3("印度海域", "Indian waters", "インドの海域") },
    fields: [KM2("area_km2_source", "面積", "Area", "面積"), KIND(MARITIME_CATS, "海域類別", "Zone", "区分"), TXT("area_zh", "範圍", "Coverage", "範囲", { map: MARITIME_AREAS })],
    legendNotes: [l3("不代表任何立場，爭議重疊未畫", "Implies no position; disputed overlaps are not drawn", "いかなる立場も示さない。係争のある重複域は描いていない"), l3("Marine Regions 的海域資料，不是官方法定界線", "Marine Regions data, not an official legal boundary", "Marine Regions のデータで、法定の公式境界ではない")],
    popupNotes: [], sourceOrg: "Marine Regions（Flanders Marine Institute）", sourceUrl: "https://www.marineregions.org/", license: CCBY4, opacity: 0.85, loading: loading("海域", "waters", "海域"),
  }),
  D("inGroundwater", "groundwater", "groundwater", {
    srcMinzoom: 2, srcMaxzoom: 11, color: "#e75264", count: 24_238,
    parts: [point("in-groundwater-circle", "wells", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.55, opacity: 0.85, stroke: 0 } })],
    cats: WELL_CATS,
    title: { props: ["name"], fallback: l3("地下水觀測井", "Groundwater observation well", "地下水観測井") },
    fields: [
      NUM("depth_to_water_m", "地下水面深度", "Depth to water", "地下水面までの深さ", { digits: 2, unit: "m" }),
      TXT("latest_date", "最新一筆日期", "Latest reading", "最新の観測日"), NUM("n_observations", "觀測筆數", "Readings", "観測回数"),
      TXT("basin", "流域", "Basin", "流域"), ...PLACE,
    ],
    legendNotes: [l3("每口井最新一筆，多數停在 2021 年，不是即時", "The latest reading for each well, mostly from 2021; not live", "各井戸の最新値で、多くは 2021 年のもの。リアルタイムではない"), l3("24,238 口觀測井", "24,238 observation wells", "観測井 24,238")],
    popupNotes: [], sourceOrg: l3("印度中央地下水局（CGWB），India Data Portal", "Central Ground Water Board (CGWB) via India Data Portal", "中央地下水局（CGWB）、India Data Portal 経由"), sourceUrl: "https://ckandev.indiadataportal.com/dataset/8ceb3cea-a8a9-4624-af75-fc92429d8fa5", license: l3("ODC-By（須標出處）", "ODC-By (attribution required)", "ODC-By（出典表示必須）"), opacity: 0.9, loading: loading("地下水井", "wells", "井戸"),
  }),
  D("inRivers", "rivers", "rivers", {
    srcMinzoom: 2, srcMaxzoom: 10, color: "#22b5f0", count: 256_673,
    parts: [line("in-rivers-line", "rivers", 2, raw("kind"), { lineWidth: { major: [1.6, 3.5], large: [1.2, 2.6], medium: [0.9, 2], small: [0.7, 1.5], stream: [0.4, 1] }, lowZoomLine: { zoom: 4, width: 0.7, opacity: 0.9 } })],
    cats: RIVER_CATS,
    title: { props: [], fallback: l3("河段", "River reach", "河川区間") },
    fields: [KM2("upland_km2", "上游集水面積", "Catchment area", "集水面積", 1), NUM("discharge_cms", "年均流量（推估）", "Mean discharge (modelled)", "平均流量（推計）", { digits: 3, unit: "m³/s" }), NUM("strahler", "河川級序", "Stream order", "河川次数"), STATE],
    legendNotes: [l3("依地形推算的河網，沒有河名；流量是模式推估值", "A river network derived from terrain, without names; discharge is modelled", "地形から算出した河川網で、河川名はない。流量はモデルによる推計"), l3("越小的河要放大越多才出現", "Smaller rivers appear only as you zoom in", "小さい川は拡大すると表示")],
    popupNotes: [], sourceOrg: "HydroRIVERS v1.0（HydroSHEDS）", sourceUrl: "https://www.hydrosheds.org/products/hydrorivers", license: HYDRO_LIC, opacity: 0.85, loading: loading("河網", "rivers", "河川"),
  }),
  D("inWatersheds", "watersheds", "watersheds", {
    srcMinzoom: 2, srcMaxzoom: 10, color: TEAL, count: 420,
    parts: [
      line("in-watersheds-line", "basins", 2, constGetter("basin"), { lineWidth: { basin: [0.9, 1.6] }, lowZoomLine: { zoom: 4, width: 0.7, opacity: 0.9 } }),
      fill("in-watersheds-fill", "basins", 2, constGetter("basin"), { fillOpacity: 0 }),
    ],
    cats: one("basin", TEAL, "流域界（420）", "Watershed boundary (420)", "流域境界（420）"),
    title: { props: [], fallback: l3("流域", "Watershed", "流域") },
    fields: [KM2("sub_area_km2", "本流域面積", "Sub-basin area", "この流域の面積", 1), KM2("upstream_area_km2", "含上游面積", "Area including upstream", "上流を含む面積", 1), STATE],
    legendNotes: [l3("依地形劃分的第 6 級流域，不是官方的集水區界", "Level 6 basins derived from terrain, not official catchment boundaries", "地形から区分したレベル 6 の流域で、公式の集水区ではない")],
    popupNotes: [], sourceOrg: "HydroBASINS（HydroSHEDS）", sourceUrl: "https://www.hydrosheds.org/products/hydrobasins", license: HYDRO_LIC, opacity: 0.85, loading: loading("流域", "watersheds", "流域"),
  }),
  D("inWaterFacilities", "water_facilities", "water-facilities", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 11_155,
    parts: [point("in-water-facilities-circle", "facilities", 2, raw("kind"), { lowZoomPoint: { zoom: [5, 10], radius: 0.55, opacity: 0.85, stroke: 0 } })],
    cats: WATERFAC_CATS,
    title: { props: ["name"], fallback: l3("自來水設施", "Water facility", "水道施設") },
    fields: [KIND(WATERFAC_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("水塔 9,601、淨水廠 1,091、抽水站 463", "9,601 water towers, 1,091 treatment works, 463 pumping stations", "給水塔 9,601、浄水場 1,091、ポンプ場 463"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("自來水設施", "water facilities", "水道施設"),
  }),
  D("inDams", "dams", "dams", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 3_821,
    parts: [point("in-dams-circle", "dams", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.6, opacity: 0.9, stroke: 0.2 } })],
    cats: DAM_CATS,
    title: { props: [], fallback: l3("水壩與攔河設施", "Dam or barrier", "ダム・河川横断施設") },
    fields: [KIND(DAM_CATS), ...PLACE, TXT("grod_id", "來源編號", "Source ID", "ソース ID", { kind: "code" })],
    legendNotes: [l3("2021 年版；由衛星影像判讀，沒有名稱", "2021 release, identified from satellite imagery; no names", "2021 年版。衛星画像の判読によるもので、名称はない"), l3("3,821 處", "3,821 structures", "3,821 か所")],
    popupNotes: [], sourceOrg: "Global River Obstruction Database（GROD）", sourceUrl: "https://zenodo.org/records/5793918", license: CCBY4, opacity: 0.95, loading: loading("水壩", "dams", "ダム"),
  }),
  D("inEarthquakes", "earthquakes", "earthquakes", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 7_285,
    parts: [point("in-earthquakes-circle", "quakes", 2, raw("kind"), { lowZoomPoint: { zoom: [3, 7], radius: 0.8, opacity: 0.8, stroke: 0.3 } })],
    cats: QUAKE_CATS,
    title: { props: [], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      NUM("magnitude", "規模", "Magnitude", "マグニチュード", { digits: 2 }), NUM("depth_km", "深度", "Depth", "深さ", { digits: 1, unit: "km" }),
      { prop: "time_utc", label: l3("時間（世界時）", "Time (UTC)", "日時（UTC）"), showMissing: true, format: (v) => v.replace("T", " ").replace("Z", "") },
      // 上游少數地名的特殊字母已變成問號，寧可不顯示
      { prop: "name", label: l3("位置描述", "Location", "場所"), format: (v) => (v.includes("?") ? "" : v) },
      STATE,
    ],
    legendNotes: [l3("規模 4 以上，1905 年起，共 7,285 筆", "Magnitude 4 and above since 1905, 7,285 events", "M4 以上、1905 年以降の 7,285 件"), l3("範圍含印度實際管轄的陸域與專屬經濟海域；早年紀錄較不完整", "Covers India as actually administered and its exclusive economic zone; early records are less complete", "インドの実効支配域と排他的経済水域が対象。古い記録ほど不完全")],
    popupNotes: [], sourceOrg: "USGS Earthquake Hazards Program", sourceUrl: "https://earthquake.usgs.gov/earthquakes/search/", license: PD, opacity: 0.85, loading: loading("地震", "earthquakes", "地震"),
  }),
];

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const inCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option(PH_CAT_OTHER_ID, spec.otherLabel)] : [])];
export const IN_SPEC_BY_KEY: Readonly<Record<InDataKey, InLayerSpec>> = Object.fromEntries(IN_DATA_SPECS.map((s) => [s.key, s])) as Record<InDataKey, InLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const IN_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(IN_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt, from: "popup",
}]));
