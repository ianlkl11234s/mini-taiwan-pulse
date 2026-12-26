/**
 * 印度第 0–12 波向量圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），比照東帝汶國家包。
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
const ODC_BY = l3("ODC-By 1.0（須標出處）", "ODC-By 1.0 (attribution required)", "ODC-By 1.0（出典表示必須）");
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

// ───────── 第 5–7 波類別 ─────────
const NODATA_GREY = "#64748b";
const DROUGHT_CATS: readonly PhCat[] = [
  idc("extreme", "#a50026", "極端乾旱（-2 以下）", "Extreme drought (≤ -2)", "極端な干ばつ（-2 以下）"),
  idc("severe", "#e8602c", "嚴重乾旱（-2～-1.5）", "Severe drought (-2 to -1.5)", "深刻な干ばつ（-2～-1.5）"),
  idc("moderate", "#fdae61", "中度乾旱（-1.5～-1）", "Moderate drought (-1.5 to -1)", "中程度の干ばつ（-1.5～-1）"),
  idc("normal", "#8a8f98", "接近常態（-1～1）", "Near normal (-1 to 1)", "平年並み（-1～1）"),
  idc("wet", "#4393c3", "偏濕（1 以上）", "Wetter than normal (≥ 1)", "湿潤（1 以上）"),
];
const DROPOFF_CATS: readonly PhCat[] = [
  idc("recycling", GREEN, "資源回收點", "Recycling point", "資源回収拠点"),
  idc("waste_disposal", AMBER, "垃圾投放點", "Waste disposal point", "ごみ投入場所"),
];
const WASTE_CATS: readonly PhCat[] = [
  idc("compost", GREEN, "堆肥廠", "Composting plant", "堆肥施設", { radius: 3.5 }),
  idc("mrf", CYAN, "資源回收分選場", "Material recovery facility", "資源選別施設", { radius: 3.5 }),
  idc("cnd", AMBER, "營建廢棄物處理場", "Construction waste plant", "建設廃棄物処理施設", { radius: 3.5 }),
  idc("wte", ORANGE, "廢棄物能源化設施", "Waste-to-energy plant", "廃棄物発電施設", { radius: 5 }),
  idc("hazardous", MAGENTA, "家戶有害／衛生廢棄物處理", "Household hazardous waste unit", "家庭有害廃棄物処理", { radius: 4 }),
  idc("mixed", VIOLET, "混合廢棄物處理廠", "Mixed waste plant", "混合廃棄物処理施設", { radius: 4 }),
  idc("slrm", TEAL, "固液資源管理中心", "Solid and liquid resource centre", "固液資源管理センター", { radius: 3.5 }),
  idc("legacy_dumpsite", "#a8907a", "舊廢棄物傾倒場", "Legacy dumpsite", "旧ごみ投棄場", { radius: 3.5 }),
];
const WEATHER_CATS: readonly PhCat[] = [
  idc("recent", CYAN, "2025 年後有紀錄", "Reporting in 2025 or later", "2025 年以降も記録あり"),
  idc("inactive", GREY, "停報（2025 年前）", "Stopped before 2025", "2025 年より前に停止"),
];
const SEWAGE_CATS: readonly PhCat[] = [
  idc("stp", BLUE, "污水處理廠", "Sewage treatment plant", "下水処理場"),
  idc("fstp", AMBER, "糞泥處理廠", "Faecal sludge treatment plant", "し尿汚泥処理場"),
];
const POLLUTION_CATS: readonly PhCat[] = [
  idc("manufacturing", VIOLET, "製造業", "Manufacturing", "製造業"),
  idc("power", ORANGE, "發電", "Power generation", "発電"),
  idc("mineral_extraction", AMBER, "礦物開採", "Mineral extraction", "鉱物採掘"),
  idc("transportation", CYAN, "運輸（機場、港口等）", "Transport (airports, ports)", "運輸（空港・港湾など）"),
];
const SEALEVEL_CATS: readonly PhCat[] = [
  idc("ioc", CYAN, "IOC 即時海平面站", "IOC real-time sea level station", "IOC 即時潮位局"),
  idc("psmsl", AMBER, "PSMSL 長期驗潮站", "PSMSL long-term tide gauge", "PSMSL 長期検潮所"),
];
const NUCLEAR_CATS: readonly PhCat[] = [
  idc("operating", GREEN, "運轉中", "Operating", "運転中", { radius: 8 }),
  idc("construction", ORANGE, "興建中", "Under construction", "建設中", { radius: 8 }),
  idc("planned", AMBER, "規劃中", "Planned", "計画中", { radius: 7 }),
  idc("proposed", VIOLET, "提議中", "Proposed", "提案中", { radius: 7 }),
  idc("cancelled", GREY, "已取消", "Cancelled", "中止", { radius: 6 }),
];
const FIRE_CATS: readonly PhCat[] = [
  idc("fire_station", ORANGE, "消防站", "Fire station", "消防署", { radius: 4 }),
  idc("fire_hydrant", CYAN, "消防栓", "Fire hydrant", "消火栓", { radius: 2.5 }),
];
const JUSTICE_CATS: readonly PhCat[] = [
  idc("courthouse", BLUE, "法院", "Courthouse", "裁判所"),
  idc("prison", MAGENTA, "監獄", "Prison", "刑務所"),
];
const CRIME_IDS = ["c0", "c1", "c2", "c3", "c4"] as const;
const CRIME_CATS: readonly PhCat[] = [
  ...["<1,000 件", "1,000–2,499", "2,500–3,999", "4,000–6,999", "≥7,000"].map((l, i) => idc(CRIME_IDS[i]!, SEQ5[i]!, l, l.replace(" 件", ""), l)),
  idc("nodata", NODATA_GREY, "無資料", "No data", "データなし"),
];
const DEATH_IDS = ["d0", "d1", "d2", "d3", "d4"] as const;
const DEATH_CATS: readonly PhCat[] = ["<500 人", "500–1,999", "2,000–5,999", "6,000–11,999", "≥12,000"].map((l, i) => idc(DEATH_IDS[i]!, SEQ5[i]!, l, l.replace(" 人", ""), l));
const BORDER_CATS: readonly PhCat[] = [
  idc("border_control", ORANGE, "邊境檢查站", "Border checkpoint", "国境検問所"),
  idc("customs", AMBER, "海關", "Customs", "税関"),
  idc("immigration", CYAN, "移民機關", "Immigration office", "出入国管理"),
];
const COAL_CATS: readonly PhCat[] = [
  idc("surface", AMBER, "露天煤礦／採掘面", "Open-cast mine or face", "露天掘り・採掘面"),
  idc("shaft", MAGENTA, "礦井口（豎井、平硐）", "Mine shaft or adit", "坑口（立坑・横坑）"),
];
const FOREST_CATS: readonly PhCat[] = [
  idc("camp_site", GREEN, "營地", "Camp site", "キャンプ場"),
  idc("guidepost", AMBER, "指路牌", "Guidepost", "道標"),
  idc("wilderness_hut", CYAN, "山屋", "Wilderness hut", "避難小屋"),
  idc("ranger_station", ORANGE, "林務／巡護站", "Ranger station", "森林管理事務所"),
];
/* 分段圖磚每個層級只含一種解析度；globe 投影取圖磚層級會四捨五入，故各段縮放範圍刻意重疊半級，不會重畫。 */
const TRAIL_HEX_PARTS = ["in-trails-r4-fill", "in-trails-r5-fill"] as const;
const TRAIL_LINE_PARTS = ["in-trails-line"] as const;
const AMOUNT5 = [["很少", "Very few", "ごく少ない"], ["少", "Few", "少ない"], ["中等", "Moderate", "中程度"], ["多", "Many", "多い"], ["很多", "Very many", "非常に多い"]] as const;
const TRAIL_CATS: readonly PhCat[] = [
  ...AMOUNT5.map(([zh, en, ja], i) => idc(HEX_R4_IDS[i]!, SEQ5[i]!, `路段數${zh}（拉遠時）`, `${en} trail segments (zoomed out)`, `歩道の区間数：${ja}（広域表示）`, { parts: TRAIL_HEX_PARTS })),
  idc("path", GREEN, "小徑（放大後顯示）", "Path (when zoomed in)", "小道（拡大すると表示）", { parts: TRAIL_LINE_PARTS }),
  idc("hiking_route", AMBER, "健行路線（放大後顯示）", "Hiking route (when zoomed in)", "ハイキングルート（拡大すると表示）", { parts: TRAIL_LINE_PARTS }),
];
const PROTECTED_CATS: readonly PhCat[] = [
  idc("national_park", GREEN, "國家公園", "National park", "国立公園"),
  idc("tiger_reserve", ORANGE, "老虎保護區", "Tiger reserve", "トラ保護区"),
  idc("wildlife_sanctuary", TEAL, "野生動物保護區", "Wildlife sanctuary", "野生生物保護区"),
  idc("bird_sanctuary", CYAN, "鳥類保護區", "Bird sanctuary", "鳥類保護区"),
  idc("forest_reserve", AMBER, "保留林／保護林", "Reserved or protected forest", "保存林・保護林"),
  idc("eco_sensitive_zone", VIOLET, "生態敏感區（緩衝帶）", "Eco-sensitive zone (buffer)", "生態系保全地区（緩衝帯）"),
  idc("other", GREY, "其他保護區／自然保留區", "Other protected area", "その他の保護区"),
];
const WETLAND_CATS: readonly PhCat[] = [
  idc("mangrove", GREEN, "紅樹林", "Mangrove", "マングローブ"),
  cat("marsh", ["marsh", "wet_meadow", "reedbed"], CYAN, "草澤、濕草地、蘆葦叢", "Marsh, wet meadow, reedbed", "湿原・湿草地・ヨシ原"),
  cat("swamp", ["swamp", "bog"], TEAL, "林澤、泥炭沼澤", "Swamp and bog", "沼沢林・泥炭地"),
  cat("tidal", ["saltmarsh", "tidalflat", "saltern"], AMBER, "鹽沼、潮間灘地、鹽田", "Salt marsh, tidal flat, salt pan", "塩性湿地・干潟・塩田"),
  idc("other", VIOLET, "其他濕地", "Other wetland", "その他の湿地"),
  idc("unspecified", GREY, "型式未標示", "Type not tagged", "形式の記載なし"),
];
const SPECIES_CATS: readonly PhCat[] = AMOUNT5.map(([zh, en, ja], i) => idc(HEX_R4_IDS[i]!, SEQ5[i]!, `紀錄${zh}`, `${en} records`, `記録：${ja}`));
/** 代表點（拉遠）＋面（放大）兩段式。 */
const areaParts = (slug: string): PhPart[] => [
  point(`in-${slug}-centroids-circle`, "centroids", 2, raw("kind"), { maxzoom: 8.5, small: true, lowZoomPoint: { zoom: [4, 8], radius: 0.8, opacity: 0.95, stroke: 0 } }),
  fill(`in-${slug}-fill`, "areas", 7.5, raw("kind"), { fillOpacity: 0.5 }),
  line(`in-${slug}-line`, "areas", 7.5, raw("kind")),
];
const osmPoints = (key: InDataKey, ds: string, slug: string, layer: string, count: number, color: string, cats: readonly PhCat[], title: L3, note: L3, ld: ReturnType<typeof loading>, radius = 0.6, fields: readonly PhField[] = []) =>
  D(key, ds, slug, {
    srcMinzoom: 2, srcMaxzoom: 12, color, count,
    parts: [point(`in-${slug}-circle`, layer, 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius, opacity: 0.95, stroke: 0 } })],
    cats, title: { props: ["name"], fallback: title },
    fields: [...(cats.length > 1 ? [KIND(cats)] : []), ...fields, ...PLACE, OSM_ID],
    legendNotes: [note, OSM_NOTE], popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, loading: ld,
  });

// ───────── 第 8–12 波類別 ─────────
type Kind8 = readonly [string, string, string, string, string];
const kinds8 = (rows: readonly Kind8[], parts?: readonly string[]): readonly PhCat[] => rows.map(([id, color, zh, en, ja]) => idc(id, color, zh, en, ja, parts ? { parts } : undefined));
const kindMap8 = (rows: readonly Kind8[]) => Object.fromEntries(rows.map(([id, , zh, en, ja]) => [id, l3(zh, en, ja)]));
/** 欄位缺值不列（彙總格與單點共用一張資訊卡）。 */
const opt = (fields: readonly PhField[]): PhField[] => fields.map((f) => ({ ...f, showMissing: false }));

const MANDI_KINDS: readonly Kind8[] = [["apmc", AMBER, "APMC 農產市場（mandi）", "APMC market (mandi)", "APMC 農産市場（mandi）"], ["wfp_price_market", CYAN, "WFP 價格監測市場", "WFP price monitoring market", "WFP 価格監視市場"]];
const POSTAL_KINDS: readonly Kind8[] = [["post_office", ORANGE, "郵局", "Post office", "郵便局"], ["post_box", CYAN, "郵筒", "Post box", "郵便ポスト"]];
const AMENITY_KINDS: readonly Kind8[] = [["toilets", AMBER, "公廁", "Public toilet", "公衆トイレ"], ["drinking_water", CYAN, "飲水點", "Drinking water", "給水場所"]];
const FINANCE_KINDS: readonly Kind8[] = [["bank", BLUE, "銀行", "Bank", "銀行"], ["atm", GREEN, "ATM", "ATM", "ATM"]];
const WORSHIP_KINDS: readonly Kind8[] = [
  ["hindu", ORANGE, "印度教", "Hindu", "ヒンドゥー教"], ["christian", BLUE, "基督宗教", "Christian", "キリスト教"], ["muslim", GREEN, "伊斯蘭教", "Muslim", "イスラム教"], ["sikh", AMBER, "錫克教", "Sikh", "シク教"],
  ["buddhist", MAGENTA, "佛教", "Buddhist", "仏教"], ["jain", VIOLET, "耆那教", "Jain", "ジャイナ教"], ["other", TEAL, "其他", "Other", "その他"], ["unspecified", GREY, "未標示", "Not tagged", "記載なし"],
];
const FUNERAL_KINDS: readonly Kind8[] = [["cemetery", VIOLET, "墓地", "Cemetery", "墓地"], ["crematorium", ORANGE, "火葬場", "Crematorium", "火葬場"], ["funeral_service", CYAN, "殯儀館／禮儀業", "Funeral service", "葬祭業"]];
const CULTURE_KINDS: readonly Kind8[] = [["library", BLUE, "圖書館", "Library", "図書館"], ["community_centre", GREEN, "社區中心", "Community centre", "コミュニティセンター"], ["museum", AMBER, "博物館", "Museum", "博物館"], ["gallery", MAGENTA, "美術館／藝廊", "Gallery", "美術館・ギャラリー"]];
const ART_KINDS: readonly Kind8[] = [["cinema", MAGENTA, "電影院", "Cinema", "映画館"], ["theatre", CYAN, "劇院", "Theatre", "劇場"], ["arts_centre", AMBER, "藝文中心", "Arts centre", "アートセンター"]];
const NATURE_KINDS: readonly Kind8[] = [["viewpoint", AMBER, "觀景點", "Viewpoint", "展望地"], ["waterfall", CYAN, "瀑布", "Waterfall", "滝"], ["cave_entrance", VIOLET, "洞穴入口", "Cave entrance", "洞窟の入口"], ["hot_spring", ORANGE, "溫泉", "Hot spring", "温泉"]];
const HERITAGE_KINDS: readonly Kind8[] = [
  ["fort", ORANGE, "堡壘與城牆城門", "Forts, walls and gates", "砦・城壁・城門"], ["monument", AMBER, "紀念建築", "Monument", "記念建造物"], ["memorial", CYAN, "紀念碑物", "Memorial", "記念碑"], ["ruins", VIOLET, "遺址廢墟", "Ruins", "廃墟"],
  ["building", BLUE, "歷史建物", "Historic building", "歴史的建造物"], ["archaeological", GREEN, "考古遺址", "Archaeological site", "考古遺跡"], ["tomb", MAGENTA, "陵墓", "Tomb", "陵墓"], ["religious", TEAL, "歷史宗教建物", "Historic religious structure", "歴史的な宗教建造物"], ["other", GREY, "其他歷史物件", "Other historic feature", "その他の史跡"],
];
const ATTRACTION_KINDS: readonly Kind8[] = [["attraction", AMBER, "景點", "Attraction", "観光名所"], ["aquarium", CYAN, "水族館", "Aquarium", "水族館"], ["theme_park", MAGENTA, "遊樂園", "Theme park", "テーマパーク"], ["zoo", GREEN, "動物園", "Zoo", "動物園"]];
const LODGING_KINDS: readonly Kind8[] = [
  ["restaurant", ORANGE, "餐廳", "Restaurant", "レストラン"], ["fast_food", AMBER, "速食", "Fast food", "ファストフード"], ["cafe", TEAL, "咖啡館", "Café", "カフェ"], ["hotel", BLUE, "旅館", "Hotel", "ホテル"],
  ["hostel", VIOLET, "青年旅舍", "Hostel", "ホステル"], ["guest_house", GREEN, "民宿", "Guest house", "ゲストハウス"], ["motel", MAGENTA, "汽車旅館", "Motel", "モーテル"],
];
const SCHOOL_KINDS: readonly Kind8[] = [["school", BLUE, "中小學", "School", "小中高校"], ["college", AMBER, "學院", "College", "カレッジ"], ["university", MAGENTA, "大學", "University", "大学"], ["campus", GREEN, "教育用地", "Education land", "教育用地"]];
const CHILDCARE_KINDS: readonly Kind8[] = [["childcare", CYAN, "托育／兒童照顧", "Childcare", "保育・児童ケア"], ["kindergarten", AMBER, "幼兒園", "Kindergarten", "幼稚園"], ["social_facility", VIOLET, "社會照顧機構", "Social care facility", "社会福祉施設"], ["prep_school", ORANGE, "補習班", "Prep school", "学習塾"]];
const HEALTH_KINDS: readonly Kind8[] = [
  ["hospital", ORANGE, "醫院", "Hospital", "病院"], ["health_centre", GREEN, "衛生中心／衛生站", "Health centre", "保健センター"], ["clinic", CYAN, "診所", "Clinic", "診療所"], ["doctors", BLUE, "醫師看診處", "Doctor's office", "医院"],
  ["pharmacy", AMBER, "藥局", "Pharmacy", "薬局"], ["dentist", VIOLET, "牙醫", "Dentist", "歯科"], ["laboratory", MAGENTA, "檢驗所", "Laboratory", "検査所"], ["other", GREY, "其他醫療據點", "Other health facility", "その他の医療施設"],
];
const SPORT_KINDS: readonly Kind8[] = [["pitch", GREEN, "球場", "Pitch or court", "球技場"], ["swimming_pool", CYAN, "泳池", "Swimming pool", "プール"], ["fitness_centre", ORANGE, "健身房", "Fitness centre", "フィットネスジム"], ["sports_centre", BLUE, "運動中心", "Sports centre", "スポーツセンター"], ["stadium", AMBER, "體育場", "Stadium", "競技場"]];
const PARK_KINDS: readonly Kind8[] = [["park", GREEN, "公園", "Park", "公園"], ["playground", AMBER, "遊戲場", "Playground", "遊び場"], ["garden", TEAL, "花園", "Garden", "庭園"]];
const WATERREC_KINDS: readonly Kind8[] = [["beach", AMBER, "海灘", "Beach", "ビーチ"], ["water_park", BLUE, "水上樂園", "Water park", "ウォーターパーク"], ["swimming_spot", CYAN, "游泳點", "Swimming spot", "遊泳地点"], ["bathing_place", VIOLET, "戲水／沐浴處", "Bathing place", "水浴び場"]];
const VET_KINDS: readonly Kind8[] = [["veterinary", GREEN, "獸醫院／獸醫站", "Veterinary clinic", "動物病院・獣医施設"], ["pet_shop", AMBER, "寵物店", "Pet shop", "ペットショップ"]];

/* 六角格彙總＋單點：每個圖磚層級只含一種解析度，縮放範圍刻意重疊（globe 投影取圖磚層級會四捨五入），不會重畫。 */
type Breaks = readonly [number, number, number, number];
const hexCats = (parts: readonly string[], whatZh: string, whatEn: string, whatJa: string): readonly PhCat[] =>
  AMOUNT5.map(([zh, en, ja], i) => idc(HEX_R4_IDS[i]!, SEQ5[i]!, `每格${whatZh}${zh}（拉遠時）`, `${en} ${whatEn} per cell (zoomed out)`, `マスあたりの${whatJa}：${ja}（広域表示）`, { parts }));
const AGG_NOTE = l3("拉遠是每格筆數，放大後才是單點；不同大小的格子顏色分級各自計算", "Zoomed out this shows counts per hexagon; single points appear when zoomed in. Each cell size has its own colour scale", "広域ではマスごとの件数、拡大すると個別の地点を表示。色分けはマスの大きさごと");
const agg = (key: InDataKey, ds: string, slug: string, count: number, color: string, rows: readonly Kind8[], what: L3, title: L3, note: L3, ld: ReturnType<typeof loading>, r3: Breaks, r4: Breaks, r5: Breaks, areas: boolean) => {
  const hex = [`in-${slug}-r3-fill`, `in-${slug}-r4-fill`, `in-${slug}-r5-fill`];
  const pts = [`in-${slug}-circle`, ...(areas ? [`in-${slug}-fill`] : [])];
  return D(key, ds, slug, {
    srcMinzoom: 2, srcMaxzoom: 13, color, count,
    parts: [
      fill(hex[0]!, "hex_r3", 2, bandGetter("count", r3, HEX_R4_IDS), { maxzoom: 4.5 }),
      fill(hex[1]!, "hex_r4", 3.5, bandGetter("count", r4, HEX_R4_IDS), { maxzoom: 6.5 }),
      fill(hex[2]!, "hex_r5", 5.5, bandGetter("count", r5, HEX_R4_IDS), { maxzoom: 8.5 }),
      ...(areas ? [fill(`in-${slug}-fill`, "areas", 10, raw("kind"), { fillOpacity: 0.35 })] : []),
      point(`in-${slug}-circle`, "points", 7.5, raw("kind"), { small: true, lowZoomPoint: { zoom: [8, 12], radius: 0.6, opacity: 0.95, stroke: 0 } }),
    ],
    cats: [...hexCats(hex, what.zh, what.en, what.ja), ...kinds8(rows, pts)],
    title: { props: ["name"], fallback: title },
    fields: opt([NUM("count", "格內筆數", "Records in cell", "マス内の件数"), TXT("kind", "類型", "Type", "種別", { map: kindMap8(rows) }), ...PLACE, OSM_ID]),
    legendNotes: [AGG_NOTE, note, OSM_NOTE], popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, opacity: 0.85, loading: ld,
  });
};
/** 純點層（全部圖磚層級都有點）。 */
const pts8 = (key: InDataKey, ds: string, slug: string, count: number, color: string, rows: readonly Kind8[], title: L3, note: L3, ld: ReturnType<typeof loading>, radius: number, areas = false) =>
  D(key, ds, slug, {
    srcMinzoom: 2, srcMaxzoom: 12, color, count,
    parts: [
      ...(areas ? [fill(`in-${slug}-fill`, "areas", 10, raw("kind"), { fillOpacity: 0.35 })] : []),
      point(`in-${slug}-circle`, "points", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius, opacity: 0.95, stroke: 0 } }),
    ],
    cats: kinds8(rows),
    title: { props: ["name"], fallback: title },
    fields: [TXT("kind", "類型", "Type", "種別", { map: kindMap8(rows) }), ...PLACE, OSM_ID],
    legendNotes: [note, OSM_NOTE], popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, opacity: 0.95, loading: ld,
  });
/** 六角格彙總＋路線。 */
const lineAgg = (key: InDataKey, ds: string, slug: string, layer: string, count: number, color: string, rows: readonly Kind8[], title: L3, note: L3, ld: ReturnType<typeof loading>, r4: Breaks, r5: Breaks, lineFrom: number) => {
  const hex = [`in-${slug}-r4-fill`, `in-${slug}-r5-fill`];
  const ln = [`in-${slug}-line`];
  return D(key, ds, slug, {
    srcMinzoom: 2, srcMaxzoom: 12, color, count,
    parts: [
      fill(hex[0]!, "hex_r4", 2, bandGetter("count", r4, HEX_R4_IDS), { maxzoom: 6.5 }),
      fill(hex[1]!, "hex_r5", 5.5, bandGetter("count", r5, HEX_R4_IDS), { maxzoom: lineFrom + 1 }),
      line(ln[0]!, layer, lineFrom, raw("kind")),
    ],
    cats: [...hexCats(hex, "路段數", "segments", "区間数"), ...rows.map(([id, c, zh, en, ja]) => idc(id, c, `${zh}（放大後顯示）`, `${en} (when zoomed in)`, `${ja}（拡大すると表示）`, { parts: ln }))],
    title: { props: ["name"], fallback: title },
    fields: opt([NUM("count", "格內路段數", "Segments in cell", "マス内の区間数"), NUM("length_km", "格內總長", "Total length in cell", "マス内の総延長", { digits: 1, unit: "km" }), NUM("length_m", "路段長度", "Segment length", "区間の長さ", { unit: "m" }), TXT("kind", "類型", "Type", "種別", { map: kindMap8(rows) }), STATE, OSM_ID]),
    legendNotes: [l3("拉遠時是六角格彙總，放大後才是路線", "Zoomed out this shows hexagon totals; lines appear when zoomed in", "広域では六角形の集計。線は拡大すると表示"), note, OSM_LINE_NOTE],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, opacity: 0.85, loading: ld,
  });
};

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
      l3("印中邊境四小塊未定界地區未劃入，資料留白", "Four small undetermined areas on the India-China border are left out and shown blank", "印中国境の未画定地域 4 か所は含めず、空白にしている"),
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
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 18_342,
    parts: [
      point("in-tunnels-long-circle", "centroids", 2, raw("kind"), { maxzoom: 7, filter: [">=", ["to-number", ["get", "length_m"]], 200], lowZoomPoint: { zoom: [4, 8], radius: 0.6, opacity: 0.95, stroke: 0 } }),
      point("in-tunnels-circle", "centroids", 7, raw("kind"), { maxzoom: 9.5, lowZoomPoint: { zoom: [4, 8], radius: 0.6, opacity: 0.95, stroke: 0 } }),
      line("in-tunnels-line", "tunnels", 8.5, raw("kind"), { lineWidth: { road: [2, 3.5], rail: [2, 3.5], path: [1.5, 2.5] } }),
    ],
    cats: TUNNEL_CATS,
    title: { props: ["name", "ref"], fallback: l3("隧道", "Tunnel", "トンネル") },
    fields: [NUM("length_m", "長度", "Length", "延長", { unit: "m" }), KIND(TUNNEL_CATS), TXT("ref", "路線編號", "Route number", "路線番号"), STATE, OSM_ID],
    legendNotes: [l3("18,342 段隧道路段；涵洞不含", "18,342 tunnel segments; culverts are excluded", "トンネル 18,342 区間。暗渠は含まない"), l3("拉遠只顯示 200 公尺以上；短的多半是道路下穿道", "Zoomed out only segments of 200 m or more are shown; the short ones are mostly road underpasses", "広域では 200 m 以上の区間のみ表示。短いものの多くは道路のアンダーパス"), l3("拉遠時每段只畫中點，放大後才畫線", "Zoomed out each segment is a midpoint; lines appear when zoomed in", "広域では区間ごとに中点を表示。線は拡大すると表示"), OSM_LINE_NOTE],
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
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 37_832,
    parts: [point("in-road-facilities-circle", "facilities", 2, raw("kind"), { lowZoomPoint: { zoom: [5, 10], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: ROADFAC_CATS,
    title: { props: ["name"], fallback: l3("道路設施", "Road facility", "道路施設") },
    fields: [KIND(ROADFAC_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("平交道 33,892、計程車招呼站 2,164、服務區 933、測速照相 516、休息區 327", "33,892 level crossings, 2,164 taxi stands, 933 service areas, 516 speed cameras, 327 rest areas", "踏切 33,892、タクシー乗り場 2,164、サービスエリア 933、速度取締カメラ 516、休憩所 327"), OSM_NOTE],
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
  // ═════════ 第 5–7 波 ═════════
  D("inDrought", "drought", "drought", {
    srcMinzoom: 2, srcMaxzoom: 8, color: "#e8602c", count: 1_277,
    parts: [fill("in-drought-fill", "grid", 2, raw("kind"))],
    cats: DROUGHT_CATS, legendTitleNote: l3("三個月乾旱指數", "3-month drought index", "3 か月干ばつ指数"),
    title: { props: [], fallback: l3("乾旱指數網格", "Drought index cell", "干ばつ指数メッシュ") },
    fields: [NUM("spei3", "2024 年 12 月指數", "Index, December 2024", "2024 年 12 月の指数", { digits: 2 }), NUM("spei3_monsoon", "2024 年季風期指數（6–9 月）", "Index, 2024 monsoon (Jun–Sep)", "2024 年モンスーン期の指数（6–9 月）", { digits: 2 }), STATE],
    legendNotes: [l3("2024 年 12 月的三個月乾旱指數，不是現況", "The 3-month drought index for December 2024, not current conditions", "2024 年 12 月時点の 3 か月干ばつ指数で、現在の状況ではない"), l3("全球模型推算，格寬約 55 公里，不是印度官方乾旱公告", "A global model on a grid about 55 km wide, not an official drought declaration", "全球モデルによる約 55 km 格子の推計で、公式の干ばつ発表ではない")],
    popupNotes: [], sourceOrg: "SPEIbase v2.11（CSIC）", sourceUrl: "https://spei.csic.es/database.html", license: l3("ODbL 1.0（相同方式分享）", "ODbL 1.0 (share-alike)", "ODbL 1.0（継承）"), opacity: 0.65, loading: loading("乾旱指數", "drought index", "干ばつ指数"),
  }),
  osmPoints("inWasteDropoff", "waste_dropoff", "waste-dropoff", "dropoff", 717, GREEN, DROPOFF_CATS, l3("回收或垃圾投放點", "Recycling or disposal point", "回収・投入場所"),
    l3("資源回收點 416、垃圾投放點 301；路邊垃圾桶不含", "416 recycling points and 301 disposal points; street bins are not included", "資源回収拠点 416、投入場所 301。路上のごみ箱は含まない"), loading("回收投放點", "drop-off points", "回収拠点"), 0.65),
  D("inWasteFacilities", "waste_facilities", "waste-facilities", {
    srcMinzoom: 2, srcMaxzoom: 12, color: GREEN, count: 6_243,
    parts: [
      point("in-waste-facilities-dumpsites-circle", "dumpsites", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.6, opacity: 0.85, stroke: 0 } }),
      point("in-waste-facilities-plants-circle", "plants", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.6, opacity: 0.9, stroke: 0 } }),
    ],
    cats: WASTE_CATS,
    title: { props: ["name"], fallback: l3("廢棄物處理設施", "Waste facility", "廃棄物処理施設") },
    fields: [
      NUM("design_capacity", "設計處理量（來源未註明單位）", "Design capacity (unit not stated by source)", "設計処理能力（出典に単位の記載なし）", { digits: 1, showMissing: false }),
      NUM("area_ha", "面積", "Area", "面積", { digits: 2, unit: l3("公頃", "ha", "ha"), showMissing: false }),
      NUM("legacy_waste_t", "堆置量", "Legacy waste", "堆積量", { unit: l3("公噸", "t", "t"), showMissing: false }),
      NUM("remediated_t", "已清除量", "Remediated", "処理済み量", { unit: l3("公噸", "t", "t"), showMissing: false }),
      TXT("remediation_status", "整治狀態", "Remediation status", "修復状況", { map: { "Completed": l3("完成", "Completed", "完了"), "On-Going": l3("進行中", "On-going", "実施中"), "Approved By Centre": l3("中央已核定", "Approved by central government", "中央政府が承認"), "Remediation Not Proposed": l3("未提整治", "Not proposed", "計画なし"), "Taken Up By State Funding": l3("由邦出資辦理", "State-funded", "州の資金で実施") } }),
      KIND(WASTE_CATS), ...PLACE,
    ],
    legendNotes: [l3("都市地區名冊，只涵蓋部分邦：處理廠 4,218、舊傾倒場 2,025；名稱是所屬都市地方政府", "Urban register covering only some states: 4,218 plants and 2,025 legacy dumpsites; names are the urban local body", "都市部の台帳で一部の州のみ：処理施設 4,218、旧投棄場 2,025。名称は都市自治体名")],
    popupNotes: [], sourceOrg: l3("SBM-Urban 固體廢棄物設施名冊（MoHUA），India Data Portal", "SBM-Urban solid waste facility register (MoHUA) via India Data Portal", "SBM-Urban 固形廃棄物施設台帳（MoHUA）、India Data Portal 経由"), sourceUrl: "https://ckandev.indiadataportal.com/", license: ODC_BY, opacity: 0.9, loading: loading("廢棄物設施", "waste facilities", "廃棄物施設"),
  }),
  D("inWeatherStations", "weather_stations", "weather-stations", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 533,
    parts: [point("in-weather-stations-circle", "stations", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.8, opacity: 0.95, stroke: 0.3 } })],
    cats: WEATHER_CATS,
    title: { props: ["name"], fallback: l3("氣象測站", "Weather station", "気象観測所") },
    fields: [NUM("elevation_m", "海拔", "Elevation", "標高", { unit: "m" }), TXT("first_date", "紀錄起", "Records from", "記録開始", { kind: "code" }), TXT("last_date", "紀錄迄", "Records to", "記録終了", { kind: "code" }), KIND(WEATHER_CATS, "狀態", "Status", "状態"), ...PLACE],
    legendNotes: [l3("2025 年後有紀錄 378 站、停報 155 站；只有站位，沒有觀測值", "378 stations reporting in 2025 or later and 155 stopped; locations only, no readings", "2025 年以降も記録 378、停止 155。位置のみで観測値はない"), l3("以機場與綜觀站為主，不是印度氣象局的完整站網", "Mostly airport and synoptic stations, not the full India Meteorological Department network", "空港・総観観測点が中心で、インド気象局の全観測網ではない")],
    popupNotes: [], sourceOrg: "NOAA NCEI Integrated Surface Database", sourceUrl: "https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database", license: l3("NOAA 公開資料（授權未明示）", "NOAA public data (licence not stated)", "NOAA 公開データ（ライセンス未記載）"), opacity: 0.95, loading: loading("氣象站", "weather stations", "気象観測所"),
  }),
  D("inSewage", "sewage", "sewage", {
    srcMinzoom: 2, srcMaxzoom: 12, color: BLUE, count: 781,
    parts: [point("in-sewage-circle", "sewage", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.75, opacity: 0.95, stroke: 0.3 } })],
    cats: SEWAGE_CATS,
    title: { props: ["name"], fallback: l3("污水處理廠", "Sewage plant", "下水処理場") },
    fields: [NUM("design_capacity", "設計處理量（來源未註明單位）", "Design capacity (unit not stated by source)", "設計処理能力（出典に単位の記載なし）", { digits: 1, showMissing: false }), KIND(SEWAGE_CATS), ...PLACE],
    legendNotes: [l3("只涵蓋部分邦：污水處理廠 420、糞泥處理廠 361；名稱是所屬都市地方政府", "Only some states are covered: 420 sewage and 361 faecal sludge plants; names are the urban local body", "一部の州のみ：下水処理場 420、し尿汚泥処理場 361。名称は都市自治体名")],
    popupNotes: [], sourceOrg: l3("SBM-Urban 液態廢棄物處理廠名冊（MoHUA），India Data Portal", "SBM-Urban liquid waste plant register (MoHUA) via India Data Portal", "SBM-Urban 下水処理施設台帳（MoHUA）、India Data Portal 経由"), sourceUrl: "https://ckandev.indiadataportal.com/", license: ODC_BY, opacity: 0.95, loading: loading("污水處理廠", "sewage plants", "下水処理場"),
  }),
  D("inPollution", "pollution", "pollution", {
    srcMinzoom: 2, srcMaxzoom: 12, color: VIOLET, count: 3_454,
    parts: [point("in-pollution-circle", "sources", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.6, opacity: 0.9, stroke: 0 } })],
    cats: POLLUTION_CATS,
    title: { props: ["name"], fallback: l3("細懸浮微粒排放源", "PM2.5 emission source", "PM2.5 排出源") },
    fields: [NUM("pm25_t_2025", "PM2.5 年排放量（推估）", "PM2.5 per year (estimate)", "PM2.5 年間排出量（推計）", { digits: 2, unit: l3("公噸", "t", "t") }), KIND(POLLUTION_CATS, "部門", "Sector", "部門"), ...PLACE],
    legendNotes: [l3("Climate TRACE 2025 年推估值，不是實測，也不是裁處紀錄", "Climate TRACE estimates for 2025, not measurements or enforcement records", "Climate TRACE による 2025 年の推計値で、実測や行政処分の記録ではない"), l3("只含點源 3,454 處", "3,454 point sources only", "点排出源 3,454 のみ")],
    popupNotes: [], sourceOrg: "Climate TRACE（HDX）", sourceUrl: "https://climatetrace.org/", license: CCBY4, opacity: 0.9, loading: loading("排放源", "emission sources", "排出源"),
  }),
  D("inSeaLevel", "sea_level", "sea-level", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 42,
    parts: [point("in-sea-level-circle", "stations", 2, raw("kind"))],
    cats: SEALEVEL_CATS,
    title: { props: ["name"], fallback: l3("海平面測站", "Sea level station", "潮位観測点") },
    fields: [TXT("last_data", "最後資料日期", "Last data", "最終データ日", { showMissing: true }), KIND(SEALEVEL_CATS, "網絡", "Network", "観測網"), ...PLACE],
    legendNotes: [l3("只有站位，沒有水位", "Station locations only, no water levels", "観測点の位置のみで潮位値はない"), l3("IOC 13 站、PSMSL 29 站；同一地點可能兩邊都有。PSMSL 多數站多年未更新", "13 IOC and 29 PSMSL stations; the same site may appear in both. Most PSMSL stations have not updated for years", "IOC 13、PSMSL 29。同じ地点が両方にある場合がある。PSMSL の多くは長年更新なし")],
    popupNotes: [], sourceOrg: "IOC Sea Level Station Monitoring Facility／PSMSL", sourceUrl: "https://psmsl.org/data/obtaining/", license: l3("授權未明示（使用須致謝）", "Licence not stated (acknowledgement required)", "ライセンス未記載（謝辞が必要）"), opacity: 0.95, loading: loading("海平面測站", "sea level stations", "潮位観測点"),
  }),
  D("inNuclear", "nuclear", "nuclear", {
    srcMinzoom: 2, srcMaxzoom: 12, color: GREEN, count: 17,
    parts: [point("in-nuclear-circle", "sites", 2, raw("kind"))],
    cats: NUCLEAR_CATS,
    title: { props: ["name"], fallback: l3("核電廠址", "Nuclear power site", "原子力発電所用地") },
    fields: [
      NUM("units_total", "機組總數", "Units in total", "総基数", { showMissing: false }), NUM("units_planned", "規劃機組", "Planned units", "計画基数", { showMissing: false }),
      NUM("mw_planned", "規劃容量", "Planned capacity", "計画容量", { unit: "MW", showMissing: false }), NUM("units_proposed", "提議機組", "Proposed units", "提案基数", { showMissing: false }),
      NUM("mw_proposed", "提議容量", "Proposed capacity", "提案容量", { unit: "MW", showMissing: false }), KIND(NUCLEAR_CATS, "狀態", "Status", "状態"), TXT("owner", "業主", "Owner", "所有者"), ...PLACE,
    ],
    legendNotes: [l3("2022 年版，含規劃與取消廠址，共 17 處", "2022 release, including planned and cancelled sites, 17 in total", "2022 年版。計画中・中止の用地を含む 17 か所"), l3("沒有輻射監測資料", "No radiation monitoring data", "放射線監視データはない")],
    popupNotes: [], sourceOrg: "KAPSARC Data Portal（NPCIL）", sourceUrl: "https://data.kapsarc.org/explore/dataset/nuclear-power-plants-india/", license: PD, opacity: 0.95, loading: loading("核電廠址", "nuclear sites", "原子力施設"),
  }),
  osmPoints("inFireStations", "fire_stations", "fire-stations", "fire", 1_286, ORANGE, FIRE_CATS, l3("消防站或消防栓", "Fire station or hydrant", "消防署・消火栓"),
    l3("消防站 738、消防栓 548；消防栓只有少數城市有畫", "738 fire stations and 548 hydrants; hydrants are mapped in a few cities only", "消防署 738、消火栓 548。消火栓は一部の都市のみ登録"), loading("消防站", "fire stations", "消防署"), 0.65),
  D("inPolice", "police", "police", {
    srcMinzoom: 2, srcMaxzoom: 12, color: BLUE, count: 4_597,
    parts: [point("in-police-circle", "police", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius: 0.55, opacity: 0.9, stroke: 0 } })],
    cats: one("police", BLUE, "警察局／據點", "Police station or post", "警察署・詰所"),
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") },
    fields: [...PLACE, OSM_ID],
    legendNotes: [l3("警察局與崗哨 4,597 處", "4,597 police stations and posts", "警察署・詰所 4,597"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("警察據點", "police stations", "警察署"),
  }),
  osmPoints("inJustice", "justice", "justice", "justice", 1_241, BLUE, JUSTICE_CATS, l3("法院或監獄", "Courthouse or prison", "裁判所・刑務所"),
    l3("法院 814、監獄 427；沒有管轄區界", "814 courthouses and 427 prisons; no jurisdiction boundaries", "裁判所 814、刑務所 427。管轄区域は含まない"), loading("法院與監獄", "courts and prisons", "裁判所・刑務所"), 0.65),
  D("inCrime", "crime", "crime", {
    srcMinzoom: 2, srcMaxzoom: 10, color: "#b73779", count: 734,
    parts: [fill("in-crime-fill", "districts", 2, bandGetter("ipc_total", [1000, 2500, 4000, 7000], CRIME_IDS))],
    cats: CRIME_CATS, legendTitleNote: l3("通報件數", "reported cases", "届出件数"),
    title: { props: ["district_name"], fallback: l3("縣刑案件數", "District crime count", "県の犯罪件数") },
    fields: [
      NUM("ipc_total", "刑法案件總數（2016）", "Penal code cases (2016)", "刑法犯の総数（2016）"), NUM("murder", "殺人", "Murder", "殺人"), NUM("rape", "性侵", "Rape", "性的暴行"), NUM("kidnapping", "綁架", "Kidnapping", "誘拐"),
      NUM("robbery", "強盜", "Robbery", "強盗"), NUM("burglary", "侵入竊盜", "Burglary", "侵入窃盗"), NUM("theft", "竊盜", "Theft", "窃盗"), NUM("riots", "暴動", "Riots", "騒乱"), NUM("cheating", "詐欺", "Cheating", "詐欺"), STATE,
    ],
    legendNotes: [l3("2016 年各縣通報件數，不是發生率；人口多的縣件數自然較高；87 縣無資料", "Cases reported per district in 2016, not a rate; populous districts naturally have more; 87 districts have no data", "2016 年の県別届出件数で発生率ではない。人口の多い県ほど件数が多くなる。87 県はデータなし"), DRAWN_NOTE],
    popupNotes: [], sourceOrg: l3("NCRB Crime in India 2016，India Data Portal", "NCRB Crime in India 2016 via India Data Portal", "NCRB Crime in India 2016、India Data Portal 経由"), sourceUrl: "https://ckandev.indiadataportal.com/dataset/e311a510-ce48-4f4c-baf6-0ec5f9278285", license: l3("授權未明示", "Licence not stated", "ライセンス未記載"), opacity: 0.7, loading: loading("治安統計", "crime statistics", "犯罪統計"),
  }),
  D("inRoadAccidents", "road_accidents", "road-accidents", {
    srcMinzoom: 2, srcMaxzoom: 10, color: "#b73779", count: 36,
    parts: [fill("in-road-accidents-fill", "states", 2, bandGetter("died", [500, 2000, 6000, 12000], DEATH_IDS))],
    cats: DEATH_CATS, legendTitleNote: l3("2024 年死亡人數", "deaths in 2024", "2024 年の死者数"),
    title: { props: [], fallback: l3("邦道路事故", "State road accidents", "州の交通事故") },
    fields: [
      NUM("died", "死亡（2024）", "Deaths (2024)", "死者（2024）"), NUM("injured", "受傷（2024）", "Injured (2024)", "負傷者（2024）"), NUM("cases", "事故件數（2024）", "Accidents (2024)", "事故件数（2024）"),
      ...[2022, 2021, 2020, 2019, 2018].map((y) => NUM(`died_${y}`, `死亡（${y}）`, `Deaths (${y})`, `死者（${y}）`)), STATE,
    ],
    legendNotes: [l3("邦級，最新 2024 年；沒有事故地點，人數未除以人口", "State level, latest 2024; no accident locations, counts are not per capita", "州単位で最新は 2024 年。事故地点はなく、人口あたりではない"), l3("歷年死亡數不列 2023 年：來源該欄約為前後年的三倍，疑為欄位錯置", "2023 deaths are omitted: the source column is about three times the neighbouring years and appears to be wrong", "2023 年の死者数は省略：出典の値が前後の年の約 3 倍で、誤りとみられる"), DRAWN_NOTE],
    popupNotes: [], sourceOrg: l3("MoRTH／NCRB 道路事故統計，India Data Portal", "MoRTH / NCRB road accident statistics via India Data Portal", "MoRTH／NCRB 交通事故統計、India Data Portal 経由"), sourceUrl: "https://ckandev.indiadataportal.com/", license: ODC_BY, opacity: 0.7, loading: loading("交通事故", "road accidents", "交通事故"),
  }),
  osmPoints("inBorderControl", "border_control", "border-control", "posts", 164, ORANGE, BORDER_CATS, l3("邊境檢查機關", "Border post", "国境検査機関"),
    l3("邊境檢查站 145、海關 17、移民機關 2；不含海巡據點", "145 border checkpoints, 17 customs offices, 2 immigration offices; coast guard posts are not included", "国境検問所 145、税関 17、出入国管理 2。沿岸警備拠点は含まない"), loading("邊境檢查站", "border posts", "国境検問所"), 0.8),
  D("inCoalMines", "coal_mines", "coal-mines", {
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 921,
    parts: [
      fill("in-coal-mines-fill", "areas", 8, raw("kind"), { fillOpacity: 0.4 }),
      point("in-coal-mines-circle", "mines", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 0.95, stroke: 0 } }),
    ],
    cats: COAL_CATS,
    title: { props: ["name"], fallback: l3("煤礦", "Coal mine", "炭鉱") },
    fields: [KIND(COAL_CATS), ...PLACE, OSM_ID],
    legendNotes: [l3("OSM 標註，梅加拉亞邦佔約四分之三，反映標註密度，不是產量", "As tagged in OpenStreetMap; about three quarters are in Meghalaya, reflecting mapping density, not output", "OpenStreetMap の登録分で、約 4 分の 3 がメーガーラヤ州。登録密度の反映で生産量ではない"), l3("921 個點；一個礦區常有多個井口，不等於礦場數", "921 points; one mining area often has several openings, so this is not a count of mines", "921 地点。1 つの鉱区に複数の坑口があることが多く、鉱山数ではない"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("煤礦", "coal mines", "炭鉱"),
  }),
  osmPoints("inForestPoints", "forest_points", "forest-points", "points", 2_433, GREEN, FOREST_CATS, l3("林業與戶外據點", "Outdoor point", "アウトドア拠点"),
    l3("營地 2,057、指路牌 283、山屋 82、巡護站 11；營地含商業露營地", "2,057 camp sites, 283 guideposts, 82 huts, 11 ranger stations; camp sites include commercial ones", "キャンプ場 2,057、道標 283、避難小屋 82、管理事務所 11。営利キャンプ場を含む"), loading("戶外據點", "outdoor points", "アウトドア拠点"), 0.6),
  D("inTrails", "trails", "trails", {
    srcMinzoom: 2, srcMaxzoom: 13, color: GREEN, count: 114_350,
    parts: [
      fill("in-trails-r4-fill", "hex_r4", 2, bandGetter("count", [3, 10, 30, 150], HEX_R4_IDS), { maxzoom: 6.5 }),
      fill("in-trails-r5-fill", "hex_r5", 5.5, bandGetter("count", [2, 4, 10, 40], HEX_R4_IDS), { maxzoom: 9.5 }),
      line("in-trails-line", "trails", 8.5, raw("kind"), { lineWidth: { path: [1.2, 2.2], hiking_route: [2, 3.5] } }),
    ],
    cats: TRAIL_CATS,
    title: { props: [], fallback: l3("步道", "Trail", "歩道") },
    fields: [
      NUM("count", "格內路段數", "Trail segments in cell", "マス内の区間数", { showMissing: false }), NUM("length_km", "格內總長", "Total length in cell", "マス内の総延長", { digits: 2, unit: "km", showMissing: false }),
      NUM("length_m", "路段長度", "Segment length", "区間の長さ", { unit: "m", showMissing: false }), TXT("kind", "類型", "Type", "種別", { map: { path: l3("小徑", "Path", "小道"), hiking_route: l3("健行路線", "Hiking route", "ハイキングルート") } }), STATE, OSM_ID,
    ],
    legendNotes: [l3("拉遠時是六角格彙總，放大後才是路線", "Zoomed out this shows hexagon totals; lines appear when zoomed in", "広域では六角形の集計。線は拡大すると表示"), l3("健行路線與小徑會重疊，長度不可相加", "Hiking routes overlap paths, so lengths must not be added up", "ハイキングルートと小道は重なるため、延長は合算できない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.85, loading: loading("步道", "trails", "歩道"),
  }),
  D("inProtectedAreas", "protected_areas", "protected-areas", {
    srcMinzoom: 2, srcMaxzoom: 12, color: GREEN, count: 930,
    parts: areaParts("protected-areas"),
    cats: PROTECTED_CATS,
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [NUM("area_ha", "面積", "Area", "面積", { digits: 1, unit: l3("公頃", "ha", "ha") }), KIND(PROTECTED_CATS), STATE, OSM_ID],
    legendNotes: [l3("不是官方範圍，彼此可能重疊，面積不可相加", "Not official boundaries; areas may overlap, so their sizes must not be added up", "公式の区域ではなく、重複があるため面積は合算できない"), l3("拉遠時是代表點，放大後才畫範圍；共 930 處，類別依名稱與標籤推斷", "Zoomed out these are single points; outlines appear when zoomed in. 930 areas, with types inferred from names and tags", "広域では代表点、拡大すると区域を表示。930 か所、区分は名称とタグから推定"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.85, loading: loading("保護區", "protected areas", "保護区"),
  }),
  D("inWetlands", "wetlands", "wetlands", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 16_508,
    parts: areaParts("wetlands"),
    cats: WETLAND_CATS,
    title: { props: [], fallback: l3("濕地", "Wetland", "湿地") },
    fields: [NUM("area_ha", "面積", "Area", "面積", { digits: 2, unit: l3("公頃", "ha", "ha") }), TXT("kind", "型式", "Type", "形式", { map: { mangrove: l3("紅樹林", "Mangrove", "マングローブ"), unspecified: l3("型式未標示", "Not tagged", "記載なし"), saltmarsh: l3("鹽沼", "Salt marsh", "塩性湿地"), marsh: l3("草澤", "Marsh", "湿原"), tidalflat: l3("潮間灘地", "Tidal flat", "干潟"), saltern: l3("鹽田", "Salt pan", "塩田"), swamp: l3("林澤", "Swamp", "沼沢林"), reedbed: l3("蘆葦叢", "Reedbed", "ヨシ原"), wet_meadow: l3("濕草地", "Wet meadow", "湿草地"), bog: l3("泥炭沼澤", "Bog", "泥炭地"), other: l3("其他濕地", "Other wetland", "その他の湿地") } }), STATE, OSM_ID],
    legendNotes: [l3("不是官方名錄，也不是拉姆薩濕地清單", "Not an official register or the Ramsar list", "公式の台帳やラムサール条約湿地の一覧ではない"), l3("拉遠時是代表點，放大後才畫範圍；共 16,508 處", "Zoomed out these are single points; outlines appear when zoomed in. 16,508 wetlands", "広域では代表点、拡大すると区域を表示。16,508 か所"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.85, loading: loading("濕地", "wetlands", "湿地"),
  }),
  D("inSpeciesRecords", "species_records", "species-records", {
    srcMinzoom: 2, srcMaxzoom: 9, color: "#e75264", count: 13_486,
    parts: [
      fill("in-species-r3-fill", "hex_r3", 2, bandGetter("records", [100, 3000, 30000, 200000], HEX_R4_IDS), { maxzoom: 4.5 }),
      fill("in-species-r4-fill", "hex_r4", 3.5, bandGetter("records", [20, 500, 3000, 20000], HEX_R4_IDS), { maxzoom: 7.5 }),
      fill("in-species-r5-fill", "hex_r5", 6.5, bandGetter("records", [10, 100, 1000, 10000], HEX_R4_IDS)),
    ],
    cats: SPECIES_CATS,
    title: { props: [], fallback: l3("物種紀錄六角格", "Species record hexagon", "生物記録メッシュ（六角形）") },
    fields: [NUM("records", "紀錄筆數", "Records", "記録件数")],
    legendNotes: [l3("只是紀錄筆數，反映調查多寡，不代表物種多寡", "Record counts only; they reflect survey effort, not species richness", "記録件数のみで、調査の多さを反映し、種の豊富さではない"), l3("沒有格子不代表沒有生物；不同縮放的格子大小不同，顏色分級各自計算", "A missing cell does not mean no wildlife; cell size changes with zoom and each size has its own colour scale", "マスがなくても生物がいないわけではない。拡大率でマスの大きさが変わり、色分けも別々")],
    popupNotes: [], sourceOrg: "GBIF.org（CC0／CC BY 4.0）", sourceUrl: "https://www.gbif.org/", license: CCBY4, opacity: 0.7, loading: loading("物種紀錄", "species records", "生物記録"),
  }),
  // ═════════ 第 8–12 波 ═════════
  D("inMandiMarkets", "mandi_markets", "mandi-markets", {
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 2_545,
    parts: [point("in-mandi-markets-circle", "markets", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 0.95, stroke: 0 } })],
    cats: kinds8(MANDI_KINDS),
    title: { props: ["name"], fallback: l3("農產市場", "Produce market", "農産市場") },
    fields: [
      TXT("category", "市場層級", "Market tier", "市場の区分", { showMissing: false }), NUM("established", "設立年", "Established", "設立年", { kind: "year", showMissing: false }),
      TXT("last_report", "最後回報日", "Last report", "最終報告日", { showMissing: false }), TXT("kind", "類型", "Type", "種別", { map: kindMap8(MANDI_KINDS) }), ...PLACE,
    ],
    legendNotes: [l3("不含價格；764 個市場沒有座標未畫", "Prices are not included; 764 markets without coordinates are not drawn", "価格は含まない。座標のない 764 市場は未表示"), l3("只收有回報資料的市場，不是全部 mandi；座標為來源所填", "Only markets that report data, not every mandi; coordinates as entered by the source", "データ報告のある市場のみで全 mandi ではない。座標は出典の記載値")],
    popupNotes: [], sourceOrg: l3("Agmarknet APMC（India Data Portal）；WFP（HDX）", "Agmarknet APMC (India Data Portal); WFP (HDX)", "Agmarknet APMC（India Data Portal）、WFP（HDX）"), sourceUrl: "https://ckandev.indiadataportal.com/dataset/1749d812-35b4-4635-ac29-dd3116ed31b0", license: l3("ODC-By 1.0／CC BY-IGO 3.0", "ODC-By 1.0 / CC BY-IGO 3.0", "ODC-By 1.0／CC BY-IGO 3.0"), opacity: 0.95, loading: loading("農產市場", "produce markets", "農産市場"),
  }),
  D("inAquaculture", "aquaculture", "aquaculture", {
    srcMinzoom: 2, srcMaxzoom: 13, color: CYAN, count: 12_356,
    parts: [
      point("in-aquaculture-centroids-circle", "centroids", 2, raw("kind"), { maxzoom: 8.5, small: true, lowZoomPoint: { zoom: [4, 8], radius: 0.65, opacity: 0.95, stroke: 0 } }),
      fill("in-aquaculture-fill", "polygons", 7.5, raw("kind"), { fillOpacity: 0.55 }),
      line("in-aquaculture-line", "polygons", 7.5, raw("kind")),
    ],
    cats: one("pond_cluster", CYAN, "養殖池聚落", "Aquaculture pond cluster", "養殖池の集まり"),
    title: { props: [], fallback: l3("養殖池聚落", "Aquaculture pond cluster", "養殖池の集まり") },
    fields: [NUM("area_ha", "面積", "Area", "面積", { digits: 2, unit: l3("公頃", "ha", "ha") }), ...PLACE],
    legendNotes: [l3("2020 年衛星判釋，可能誤判", "Detected from 2020 satellite imagery; errors are possible", "2020 年の衛星画像から判読。誤判定の可能性がある"), l3("論文自述漏判 7.5%、誤判 16.7%（鹽田與蓄水面可能混入）；不分養殖種類", "The authors report 7.5% omission and 16.7% commission error (salt pans and reservoirs may be included); species are not distinguished", "論文の報告では見落とし 7.5%、誤判定 16.7%（塩田や貯水面が混じる場合あり）。養殖種は区別しない"), l3("拉遠時是代表點，放大後才畫範圍；共 12,356 處", "Zoomed out these are single points; outlines appear when zoomed in. 12,356 clusters", "広域では代表点、拡大すると区域を表示。12,356 か所")],
    popupNotes: [], sourceOrg: "Global Aquaculture Ponds（Zenodo 10.5281/zenodo.5643036）", sourceUrl: "https://zenodo.org/records/5643036", license: CCBY4, opacity: 0.9, loading: loading("養殖池", "aquaculture ponds", "養殖池"),
  }),
  lineAgg("inFarmTracks", "farm_tracks", "farm-tracks", "tracks", 626_359, "#a8907a", [["track", "#d2b48c", "農路／產業道路", "Farm or forest track", "農道・作業道"]],
    l3("農路", "Farm track", "農道"), l3("多為產業道路，標註密度不一；不是官方農路清冊", "Mostly farm and service tracks, mapped with uneven density; not an official register", "多くは作業道で登録密度に差がある。公式の農道台帳ではない"), loading("農路", "farm tracks", "農道"), [17, 60, 170, 500], [3, 10, 30, 100], 9.5),
  lineAgg("inIrrigationCanals", "irrigation_canals", "irrigation-canals", "canals", 45_965, BLUE, [["irrigation", GREEN, "灌溉渠道", "Irrigation canal", "灌漑水路"], ["canal", CYAN, "渠道（用途未標示）", "Canal (use not tagged)", "水路（用途の記載なし）"]],
    l3("渠道", "Canal", "水路"), l3("多數未標用途（45,965 段中只有 2,301 段標為灌溉），不一定是灌溉渠", "Most have no use tagged (only 2,301 of 45,965 segments say irrigation), so not all are irrigation canals", "多くは用途の記載がなく（45,965 区間のうち灌漑は 2,301）、灌漑用とは限らない"), loading("灌溉渠", "irrigation canals", "灌漑水路"), [5, 10, 25, 50], [2, 4, 7, 13], 8.5),
  pts8("inPostal", "postal", "postal", 5_848, ORANGE, POSTAL_KINDS, l3("郵局或郵筒", "Post office or box", "郵便局・ポスト"),
    l3("郵局 5,316、郵筒 532；不是印度郵政官方名冊（約 15 萬局，這裡只收錄少部分）", "5,316 post offices and 532 post boxes; not the India Post register (about 150,000 offices, only a small part is here)", "郵便局 5,316、ポスト 532。インド郵便の公式名簿ではない（約 15 万局のうちごく一部）"), loading("郵局", "post offices", "郵便局"), 0.6),
  pts8("inPublicAmenities", "public_amenities", "public-amenities", 8_491, AMBER, AMENITY_KINDS, l3("公廁或飲水點", "Toilet or drinking water", "公衆トイレ・給水場所"),
    l3("公廁 6,447、飲水點 2,044；不含垃圾桶與回收點", "6,447 toilets and 2,044 drinking water points; bins and recycling points are not included", "公衆トイレ 6,447、給水場所 2,044。ごみ箱や回収拠点は含まない"), loading("公廁與飲水點", "toilets and water points", "公衆トイレ・給水場所"), 0.6),
  agg("inFinancial", "financial", "financial", 35_090, BLUE, FINANCE_KINDS, l3("據點", "outlets", "拠点数"), l3("銀行或 ATM", "Bank or ATM", "銀行・ATM"),
    l3("銀行 22,124、ATM 12,966；不是央行的分行名冊", "22,124 banks and 12,966 ATMs; not the Reserve Bank branch register", "銀行 22,124、ATM 12,966。中央銀行の支店名簿ではない"), loading("銀行與 ATM", "banks and ATMs", "銀行・ATM"), [5, 15, 40, 130], [2, 5, 10, 25], [2, 3, 5, 12], false),
  agg("inWorship", "worship", "worship", 68_666, ORANGE, WORSHIP_KINDS, l3("場所", "sites", "件数"), l3("宗教場所", "Place of worship", "宗教施設"),
    l3("類別依地圖標籤，「未標示」單獨一類；各宗教測繪完整度不同，數量不能代表信仰人口", "Types follow map tags, with untagged sites kept separate; mapping completeness differs between religions, so counts do not reflect numbers of believers", "区分は地図のタグによる。記載なしは別区分。宗教ごとに登録の網羅度が異なり、件数は信者数を表さない"), loading("宗教場所", "places of worship", "宗教施設"), [15, 50, 110, 240], [3, 8, 17, 40], [2, 3, 5, 12], false),
  pts8("inFuneral", "funeral", "funeral", 3_363, VIOLET, FUNERAL_KINDS, l3("殯葬設施", "Funeral site", "葬祭施設"),
    l3("墓地 2,932、火葬場 370、殯儀館／禮儀業 61；有畫範圍的放大後顯示範圍", "2,932 cemeteries, 370 crematoria, 61 funeral services; mapped outlines appear when zoomed in", "墓地 2,932、火葬場 370、葬祭業 61。区域があるものは拡大すると表示"), loading("殯葬設施", "funeral sites", "葬祭施設"), 0.65, true),
  pts8("inCultureFacilities", "culture_facilities", "culture-facilities", 11_318, BLUE, CULTURE_KINDS, l3("文化設施", "Cultural facility", "文化施設"),
    l3("圖書館 5,913、社區中心 4,283、博物館 937、美術館 185", "5,913 libraries, 4,283 community centres, 937 museums, 185 galleries", "図書館 5,913、コミュニティセンター 4,283、博物館 937、美術館 185"), loading("文化設施", "cultural facilities", "文化施設"), 0.55),
  pts8("inArtVenues", "art_venues", "art-venues", 4_083, MAGENTA, ART_KINDS, l3("藝文場館", "Arts venue", "芸術施設"),
    l3("電影院 2,154、劇院 1,658、藝文中心 271；沒有場次資料", "2,154 cinemas, 1,658 theatres, 271 arts centres; no programme data", "映画館 2,154、劇場 1,658、アートセンター 271。上演情報はない"), loading("藝文場館", "arts venues", "芸術施設"), 0.65),
  pts8("inNatureSpots", "nature_spots", "nature-spots", 3_245, AMBER, NATURE_KINDS, l3("自然景點", "Natural feature", "自然の名所"),
    l3("觀景點 1,896、瀑布 944、洞穴入口 370、溫泉 35", "1,896 viewpoints, 944 waterfalls, 370 cave entrances, 35 hot springs", "展望地 1,896、滝 944、洞窟の入口 370、温泉 35"), loading("自然景點", "natural features", "自然の名所"), 0.65),
  pts8("inHeritage", "heritage", "heritage", 7_975, ORANGE, HERITAGE_KINDS, l3("歷史遺產", "Historic feature", "史跡"),
    l3("不是印度考古調查局的中央保護古蹟名冊；宗教場所另成一層", "Not the Archaeological Survey of India list of protected monuments; places of worship are a separate layer", "インド考古調査局の国指定記念物一覧ではない。宗教施設は別レイヤー"), loading("歷史遺產", "historic features", "史跡"), 0.6, true),
  pts8("inAttractions", "attractions", "attractions", 3_265, AMBER, ATTRACTION_KINDS, l3("景點", "Attraction", "観光名所"),
    l3("景點 2,749、水族館 194、遊樂園 166、動物園 156；遺產、宗教場所、瀑布在其他層", "2,749 attractions, 194 aquariums, 166 theme parks, 156 zoos; heritage, worship and waterfalls are in other layers", "観光名所 2,749、水族館 194、テーマパーク 166、動物園 156。史跡・宗教施設・滝は別レイヤー"), loading("景點", "attractions", "観光名所"), 0.65),
  agg("inLodgingFood", "lodging_food", "lodging-food", 83_482, ORANGE, LODGING_KINDS, l3("店家", "businesses", "店舗数"), l3("住宿或餐飲", "Lodging or food", "宿泊・飲食"),
    l3("不是官方旅宿或餐飲名冊", "Not an official lodging or restaurant register", "公式の宿泊・飲食店名簿ではない"), loading("餐飲住宿", "food and lodging", "飲食・宿泊"), [10, 40, 90, 300], [3, 6, 14, 36], [2, 3, 5, 14], false),
  agg("inSchools", "schools", "schools", 49_202, BLUE, SCHOOL_KINDS, l3("學校", "schools", "学校数"), l3("學校", "School", "学校"),
    l3("不是教育部學校名冊（約 147 萬校，這裡只收錄少部分）", "Not the national school register (about 1.47 million schools, only a small part is here)", "教育省の学校名簿ではない（約 147 万校のうちごく一部）"), loading("學校", "schools", "学校"), [10, 30, 65, 170], [3, 6, 12, 30], [2, 3, 5, 11], true),
  agg("inChildcare", "childcare", "childcare", 36_535, CYAN, CHILDCARE_KINDS, l3("據點", "facilities", "施設数"), l3("托育或幼兒設施", "Childcare facility", "保育施設"),
    l3("約九成標註集中在少數地區，不代表其他地方沒有；不是 Anganwadi 名冊", "About nine tenths of the records are concentrated in a few areas, which does not mean other places have none; not the Anganwadi register", "登録の約 9 割が一部の地域に集中しており、他の地域に無いわけではない。Anganwadi 名簿ではない"), loading("托育設施", "childcare", "保育施設"), [2, 5, 25, 100], [2, 5, 25, 100], [2, 5, 25, 100], false),
  agg("inHealth", "health", "health", 143_688, ORANGE, HEALTH_KINDS, l3("據點", "facilities", "施設数"), l3("醫療據點", "Health facility", "医療施設"),
    l3("不是衛生部官方名冊；獸醫另成一層", "Not the Health Ministry register; veterinary services are a separate layer", "保健省の公式名簿ではない。獣医は別レイヤー"), loading("醫療院所", "health facilities", "医療施設"), [100, 200, 400, 700], [12, 25, 50, 100], [2, 4, 7, 14], false),
  agg("inSports", "sports", "sports", 25_619, GREEN, SPORT_KINDS, l3("場地", "venues", "施設数"), l3("運動場地", "Sports venue", "運動施設"),
    l3("泳池含私人泳池", "Swimming pools include private ones", "プールには個人所有のものを含む"), loading("運動場地", "sports venues", "運動施設"), [6, 15, 30, 80], [2, 4, 7, 16], [2, 3, 4, 10], false),
  agg("inParks", "parks", "parks", 44_302, GREEN, PARK_KINDS, l3("公園", "parks", "公園数"), l3("公園", "Park", "公園"),
    l3("花園含私人庭園；有畫範圍的放大後顯示範圍", "Gardens include private ones; mapped outlines appear when zoomed in", "庭園には個人の庭を含む。区域があるものは拡大すると表示"), loading("公園", "parks", "公園"), [8, 20, 45, 130], [2, 4, 8, 22], [2, 3, 4, 12], true),
  pts8("inWaterRecreation", "water_recreation", "water-recreation", 1_528, AMBER, WATERREC_KINDS, l3("水域遊憩點", "Water recreation site", "水辺のレジャー地点"),
    l3("海灘 1,274、水上樂園 191、游泳點 46、沐浴處 17；不代表可以安全下水", "1,274 beaches, 191 water parks, 46 swimming spots, 17 bathing places; inclusion does not mean it is safe to enter the water", "ビーチ 1,274、ウォーターパーク 191、遊泳地点 46、水浴び場 17。安全に泳げることを意味しない"), loading("水域遊憩點", "water recreation", "水辺のレジャー"), 0.75),
  pts8("inVetPet", "vet_pet", "vet-pet", 2_240, GREEN, VET_KINDS, l3("獸醫或寵物店", "Vet or pet shop", "動物病院・ペットショップ"),
    l3("獸醫院／獸醫站 1,673、寵物店 567", "1,673 veterinary clinics and 567 pet shops", "動物病院・獣医施設 1,673、ペットショップ 567"), loading("獸醫與寵物店", "vets and pet shops", "動物病院・ペットショップ"), 0.7),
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
