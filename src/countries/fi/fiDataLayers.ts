/**
 * 芬蘭第 0–8 波（2026-12-05）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：芬蘭本土 18 個 maakunta（區）、292 個 kunta（市鎮；2026 區劃）。**奧蘭（Ahvenanmaa，16 個市鎮）本輪整個不含**（另案）。
 * 市鎮歸屬一律以 MML 1:10k 市鎮面（含海域）空間判定（`ku_method`＝within／nearest）；顯示用行政面是 Tilastokeskus 1:1M（陸地）。
 * 授權：官方 CC BY 與 OSM（ODbL）來源分開成層，ODbL 層圖例寫「© OpenStreetMap contributors，ODbL」；「授權未明示」者照公開資料使用並標註。
 * 全國縮放：國家相機 z4.3，點層 minzoom 一律 ≤4；>1.5 萬點以 tippecanoe 等比抽稀＋小點，不用熱區（法奧檢討）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/finland_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（芬蘭語），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { FiDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface FiLayerSpec extends PhLayerSpec<FiDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
/** 依來源值對照到類別 id（未列者＝`fallback`）。 */
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback = "other"): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
/** 數值分級（`breaks` 遞增；非數值＝nodata）。 */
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
/**
 * 電壓分級（OSM `voltage` 可能是「400000;110000」這種多回路清單）：含 400 kV＝ehv、含 220 kV＝220、
 * 含 110 kV＝110、空值＝unknown，其餘（配電）＝dist。取清單中最高的一級。
 */
const voltageGetter = (prop: string): PhCatGetter => {
  const s = ["to-string", ["coalesce", ["get", prop], ""]];
  const has = (k: string) => ["in", k, s];
  return {
    expr: ["case", ["==", s, ""], "unknown", has("400000"), "ehv", has("220000"), "220", has("110000"), "110", "dist"],
    js: (p) => {
      const v = str(p[prop]);
      if (!v) return "unknown";
      if (v.includes("400000")) return "ehv";
      if (v.includes("220000")) return "220";
      if (v.includes("110000")) return "110";
      return "dist";
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`芬蘭${zh}載入中`, `Loading Finland ${en}`, `フィンランドの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [idc(id, color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同奧地利、盧森堡規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const FI_FETCHED_AT = "2026-12-05";
export const FI_SCOPE_NOTE = l3(
  "範圍：芬蘭本土 18 區（maakunta）、292 市鎮（kunta，2026 區劃）；奧蘭（Ahvenanmaa）16 市鎮本輪不含",
  "Scope: mainland Finland — 18 regions (maakunta), 292 municipalities (kunta, 2026 division); Åland's 16 municipalities are not included in this round",
  "範囲：フィンランド本土 18 県（maakunta）・292 基礎自治体（kunta、2026 年区画）。オーランド（16 自治体）は今回対象外",
);
export const FI_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");

const STAT = "Tilastokeskus（Statistics Finland）— geo.stat.fi";
const STAT_URL = "https://geo.stat.fi/";
const VAYLA = "Väylävirasto（Finnish Transport Infrastructure Agency）";
const VAYLA_URL = "https://avoinapi.vaylapilvi.fi/";
const SYKE = "Suomen ympäristökeskus SYKE";
const SYKE_URL = "https://paikkatiedot.ymparisto.fi/";
const OSM = "OpenStreetMap contributors（Geofabrik finland 2026-12-05）";
const OSM_URL = "https://download.geofabrik.de/europe/finland.html";
const GTK = "Geologian tutkimuskeskus GTK";
const GTK_URL = "https://gtkdata.gtk.fi/";

const OSM_NOTE = l3("OSM 快照（2026-12-05）：芬蘭本土（不含奧蘭）國界 50 m 內，ODbL 與官方來源分開成層；官方名冊需帳號或 403，以 OSM 補缺", "OSM snapshot (2026-12-05), mainland Finland (excluding Åland) within 50 m of the border; kept separate from official sources because of ODbL; fills gaps where official registers need an account or are blocked", "OSM スナップショット（2026-12-05）。フィンランド本土（オーランド除く）、国境から 50 m 以内。ODbL のため公的データとは別レイヤー。公的名簿がアカウント必須・アクセス不可のため OSM で補完");
const OSM_SPARSE = l3("OSM 只收到有人標註的地點，不是完整名冊；沒有點不代表沒有設施", "OSM only holds places someone has mapped; it is not a complete register, and a missing point does not mean no facility", "OSM は誰かが登録した地点のみで完全な名簿ではない。点がなくても施設がないとは限らない");

const KU_FIELDS: readonly PhField[] = [
  { prop: "ku_name", label: l3("市鎮（kunta）", "Municipality", "基礎自治体（kunta）") },
  { prop: "mk_name", label: l3("區（maakunta）", "Region", "県（maakunta）"), unlessSameAs: "ku_name" },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（國界附近、湖海面），市鎮取最近者", "Feature lies outside municipality polygons (near the border or on water); nearest used", "自治体境界の外（国境付近・水面）にあり、最寄りの自治体を採用"), when: (p) => str(p.ku_method) === "nearest" };
const OP: PhField = { prop: "operator", label: l3("營運者", "Operator", "運営者") };
const ORIG = (prop: string): PhField => ({ prop, label: l3("類型（原文）", "Type (original)", "種別（原文）") });

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界（z2–8）", "National boundary (z2–8)", "国境（z2–8）", { parts: ["fi-admin-country-line"] }),
  idc("maakunta", "#94a3b8", "區界（maakunta 18，z3–10）", "Region boundary (18, z3–10)", "県境界（18、z3–10）", { parts: ["fi-admin-maakunta-line"] }),
  idc("hva", "#7c8aa5", "福祉服務區界（hyvinvointialue 22，z5–10）", "Wellbeing services county (22, z5–10)", "福祉サービス圏（22、z5–10）", { parts: ["fi-admin-hva-line"] }),
  idc("kunta", "#64748b", "市鎮界（kunta 292，z4 起）", "Municipality boundary (292, from z4)", "基礎自治体境界（292、z4 以上）", { parts: ["fi-admin-kunta-line", "fi-admin-kunta-fill"] }),
];
export const FI_DENSITY_BREAKS = [2, 5, 10, 25, 100] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<2 人／km²", "<2 /km²", "<2 人／km²"),
  idc("p1", POP_COLORS[1], "2–4.9", "2–4.9", "2–4.9"),
  idc("p2", POP_COLORS[2], "5–9.9", "5–9.9", "5–9.9"),
  idc("p3", POP_COLORS[3], "10–24.9", "10–24.9", "10–24.9"),
  idc("p4", POP_COLORS[4], "25–99.9", "25–99.9", "25–99.9"),
  idc("p5", POP_COLORS[5], "≥100", "≥100", "≥100"),
  idc("nodata", FI_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const PCT = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", digits: 1, unit: "%" });
/** 人口格網：以每 km² 人數分級；5 km 格的門檻乘 25（同一顏色＝同一密度）。 */
const GRID_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<1 人／km²", "<1 /km²", "<1 人／km²"),
  idc("p1", POP_COLORS[1], "1–4", "1–4", "1–4"),
  idc("p2", POP_COLORS[2], "5–19", "5–19", "5–19"),
  idc("p3", POP_COLORS[3], "20–99", "20–99", "20–99"),
  idc("p4", POP_COLORS[4], "100–499", "100–499", "100–499"),
  idc("p5", POP_COLORS[5], "≥500", "≥500", "≥500"),
];
const AGE_FIELDS: readonly PhField[] = [
  { prop: "age_0_14", label: l3("0–14 歲", "Age 0–14", "0–14 歳"), kind: "num" },
  { prop: "age_15_64", label: l3("15–64 歲", "Age 15–64", "15–64 歳"), kind: "num" },
  { prop: "age_65_plus", label: l3("65 歲以上", "Age 65+", "65 歳以上"), kind: "num" },
];
const INCOME_BREAKS = [22000, 25000, 28000, 32000, 38000] as const;
const INCOME_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<22,000 €", "<€22,000", "<22,000 €"),
  idc("p1", POP_COLORS[1], "22,000–24,999", "22,000–24,999", "22,000–24,999"),
  idc("p2", POP_COLORS[2], "25,000–27,999", "25,000–27,999", "25,000–27,999"),
  idc("p3", POP_COLORS[3], "28,000–31,999", "28,000–31,999", "28,000–31,999"),
  idc("p4", POP_COLORS[4], "32,000–37,999", "32,000–37,999", "32,000–37,999"),
  idc("p5", POP_COLORS[5], "≥38,000 €", "≥€38,000", "≥38,000 €"),
  idc("nodata", FI_NOT_COVERED_COLOR, "保密或無資料（不是 0）", "Suppressed or no data (not zero)", "秘匿・データなし（0 ではない）"),
];
const URBAN_RURAL_MAP: Readonly<Record<string, string>> = { K1: "k1", K2: "k2", K3: "k3", M4: "m4", M5: "m5", M6: "m6", M7: "m7" };
const URBAN_RURAL_CATS: readonly PhCat[] = [
  idc("k1", ORANGE, "內城（K1 sisempi kaupunkialue）", "Inner urban area (K1)", "都市中心部（K1）"),
  idc("k2", AMBER, "外城（K2 ulompi kaupunkialue）", "Outer urban area (K2)", "都市外縁部（K2）"),
  idc("k3", MAGENTA, "城郊（K3 kaupungin kehysalue）", "Peri-urban area (K3)", "都市周辺部（K3）"),
  idc("m4", VIOLET, "鄉村中心（M4 paikalliskeskukset）", "Local centres in rural areas (M4)", "農村の地域中心（M4）"),
  idc("m5", TEAL, "近城鄉村（M5 kaupungin läheinen maaseutu）", "Rural areas close to urban areas (M5)", "都市近郊農村（M5）"),
  idc("m6", GREEN, "核心鄉村（M6 ydinmaaseutu）", "Rural heartland (M6)", "中核農村（M6）"),
  idc("m7", BLUE, "偏遠鄉村（M7 harvaan asuttu maaseutu）", "Sparsely populated rural areas (M7)", "過疎農村（M7）"),
];

// ═════════════════════════ 交通 ═════════════════════════

const ROAD_CATS: readonly PhCat[] = [
  idc("valtatie", ORANGE, "國道（valtatie 1–39）", "Main road, class I (valtatie 1–39)", "国道（valtatie 1–39）"),
  idc("kantatie", AMBER, "主要道路（kantatie 40–99）", "Main road, class II (kantatie 40–99)", "主要道路（kantatie 40–99）"),
  idc("seututie", CYAN, "區域道路（seututie 100–999）", "Regional road (seututie 100–999)", "地域道路（seututie 100–999）"),
  idc("yhdystie", GREY, "連絡道路（yhdystie 1000–9999）", "Connecting road (yhdystie 1000–9999)", "連絡道路（yhdystie 1000–9999）"),
  idc("muu", "#64748b", "其他國家養護道路", "Other state-maintained road", "その他の国管理道路"),
];
const RT = ["fi-railways-tracks-line"];
const RS = ["fi-railways-stations-circle"];
const RAIL_CATS: readonly PhCat[] = [
  cat("main", ["pääraide"], BLUE, "正線（pääraide）", "Main track", "本線（pääraide）", { parts: RT }),
  cat("siding", ["sivuraide"], TEAL, "側線（sivuraide）", "Siding", "側線（sivuraide）", { parts: RT }),
  cat("other_track", ["kujaraide", "turvaraide"], GREY, "其他軌道（安全線、短線）", "Other track (safety, stub)", "その他の線路（安全側線ほか）", { parts: RT }),
  cat("pax", ["yes"], ORANGE, "旅客車站", "Passenger station", "旅客駅", { parts: RS, radius: 5 }),
  cat("nopax", ["no"], VIOLET, "非旅客（號誌站、貨運）", "Non-passenger (operating point, freight)", "非旅客（信号場・貨物）", { parts: RS }),
];
const BRIDGE_CATS: readonly PhCat[] = [
  cat("road", ["Tieverkko"], AMBER, "公路橋", "Road bridge", "道路橋", { parts: ["fi-bridges-tunnels-bridges-circle"] }),
  cat("rail", ["Rataverkko"], BLUE, "鐵路橋", "Railway bridge", "鉄道橋", { parts: ["fi-bridges-tunnels-bridges-circle"] }),
  cat("unknown", [""], GREY, "其他、未填網路（含市府橋）", "Other / network not recorded (incl. municipal)", "その他・網未記入（市町村橋を含む）", { parts: ["fi-bridges-tunnels-bridges-circle"] }),
  idc("tunnel", MAGENTA, "隧道", "Tunnel", "トンネル", { parts: ["fi-bridges-tunnels-tunnels-circle"], radius: 5 }),
  idc("lock", CYAN, "運河閘", "Canal lock", "閘門", { parts: ["fi-bridges-tunnels-locks-circle"], radius: 5 }),
];
const BRIDGE_STATUS: Record<string, L3> = {
  kaytossa: l3("使用中", "In use", "供用中"), "liikennointi-lopetettu": l3("停止通行", "Traffic discontinued", "通行停止"),
  "tilapaisesti-suljettu": l3("暫時封閉", "Temporarily closed", "一時閉鎖"),
};
const AIRPORT_CATS: readonly PhCat[] = [
  cat("intl", ["INTL"], ORANGE, "國際機場", "International airport", "国際空港", { radius: 7 }),
  cat("ntl", ["NTL"], AMBER, "國內機場、直升機場", "National aerodrome / heliport", "国内空港・ヘリポート"),
  cat("all", ["ALL"], VIOLET, "開放所有航班類別", "All traffic categories", "全カテゴリ"),
];

// ═════════════════════════ 能源 ═════════════════════════

const JRC_MAP: Readonly<Record<string, string>> = {
  Nuclear: "nuclear", "Fossil Hard coal": "coal", "Fossil Gas": "gas", "Fossil Oil": "oil", "Fossil Peat": "peat",
  "Hydro Run-of-river and poundage": "hydro", Biomass: "biomass", Waste: "biomass", "Wind Onshore": "wind",
};
const JRC_CATS: readonly PhCat[] = [
  idc("nuclear", MAGENTA, "核能", "Nuclear", "原子力", { radius: 8 }),
  idc("coal", GREY, "燃煤", "Hard coal", "石炭", { radius: 6 }),
  idc("gas", ORANGE, "天然氣", "Natural gas", "天然ガス", { radius: 6 }),
  idc("oil", AMBER, "燃油", "Oil", "石油"),
  idc("peat", VIOLET, "泥炭", "Peat", "泥炭"),
  idc("hydro", BLUE, "水力（川流式）", "Hydro (run-of-river)", "水力（流れ込み式）"),
  idc("biomass", GREEN, "生質能、廢棄物", "Biomass, waste", "バイオマス・廃棄物"),
  idc("wind", CYAN, "風力", "Wind", "風力"),
];
const GRID_LINE_PARTS = ["fi-power-grid-osm-lines-line"];
const POWER_GRID_CATS: readonly PhCat[] = [
  idc("ehv", MAGENTA, "400 kV", "400 kV", "400 kV", { parts: GRID_LINE_PARTS }),
  idc("220", ORANGE, "220 kV", "220 kV", "220 kV", { parts: GRID_LINE_PARTS }),
  idc("110", AMBER, "110 kV", "110 kV", "110 kV", { parts: GRID_LINE_PARTS }),
  idc("dist", CYAN, "配電（<110 kV）", "Distribution (<110 kV)", "配電（110 kV 未満）", { parts: GRID_LINE_PARTS }),
  idc("unknown", GREY, "電壓未標", "Voltage not tagged", "電圧未記入", { parts: GRID_LINE_PARTS }),
  idc("substation", VIOLET, "變電所", "Substation", "変電所", { parts: ["fi-power-grid-osm-substations-circle"] }),
];
const PIPE_CATS: readonly PhCat[] = [
  cat("gas", ["gas"], ORANGE, "天然氣", "Gas", "ガス"),
  cat("water", ["water"], BLUE, "自來水", "Water", "上水"),
  cat("heat", ["hot_water", "heat", "heating"], MAGENTA, "區域供熱", "District heating", "地域熱供給"),
  cat("sewage", ["sewage", "rainwater", "wastewater"], TEAL, "污水、雨水", "Sewage, storm water", "下水・雨水"),
];

// ═════════════════════════ 生活據點（OSM） ═════════════════════════

const ACCOM_MAP: Readonly<Record<string, string>> = {
  hotel: "hotel", motel: "hotel", hostel: "hostel", guest_house: "hostel", apartment: "hostel", chalet: "chalet",
  camp_site: "camp", caravan_site: "camp", wilderness_hut: "hut", alpine_hut: "hut",
};
const WORSHIP_MAP: Readonly<Record<string, string>> = {
  lutheran: "lutheran", evangelical_lutheran: "lutheran", laestadian: "lutheran", orthodox: "orthodox", russian_orthodox: "orthodox",
  pentecostal: "free", baptist: "free", methodist: "free", adventist: "free", free_church: "free", evangelical: "free",
  catholic: "catholic", roman_catholic: "catholic", jehovahs_witness: "other_christian", mormon: "other_christian",
};
const CARE_MAP: Readonly<Record<string, string>> = { nursing_home: "nursing", assisted_living: "assisted", group_home: "group" };

// ═════════════════════════ 補洞（2026-12-14）共用 ═════════════════════════

export const FI_FILL_AT = "2026-12-14";
const YES_NO: Readonly<Record<string, L3>> = { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") };
const GOOD_BAD: Readonly<Record<string, L3>> = { "Hyvä": l3("良好", "Good", "良好"), Huono: l3("不良", "Poor", "不良") };
const NOT_NAV = l3("來源註明不可用於航行", "The source states the data must not be used for navigation", "出典は航海用途に使用できないと明記");
const DIGIROAD_STOP = l3("Digiroad 在 Väylä 的版本自 2026-09-18 起停更（業務移交 Fintraffic）", "The Väylä copy of Digiroad stopped updating on 2026-09-18 (handed over to Fintraffic)", "Väylä 版 Digiroad は 2026-09-18 で更新停止（Fintraffic へ移管）");
const MK: PhField = { prop: "mk_name", label: l3("區（maakunta）", "Region", "県（maakunta）"), unlessSameAs: "ku_name" };
const NAV_TYPE: PhField = { prop: "type", label: l3("類型", "Type", "種別"), map: {
  Merimajakka: l3("海上燈塔", "Lighthouse", "灯台"), Tunnusmajakka: l3("識別塔（陸標）", "Landmark beacon", "陸標塔"), Sektoriloisto: l3("扇形燈", "Sector light", "分弧灯"),
  Suuntaloisto: l3("導向燈", "Directional light", "指向灯"), Linjamerkki: l3("疊標", "Leading mark", "導標"), Viitta: l3("立標浮標（viitta）", "Spar buoy", "棒状浮標（viitta）"),
  Poiju: l3("浮標", "Buoy", "ブイ"), Reunamerkki: l3("航道邊緣標", "Edge mark", "航路縁標"), Apuloisto: l3("輔助燈", "Auxiliary light", "補助灯"),
  Tutkamerkki: l3("雷達標", "Radar mark", "レーダー標識"), Kummeli: l3("石堆標", "Cairn (kummeli)", "石積み標"), "Muu merkki": l3("其他", "Other mark", "その他"),
} };
const NAV_FIELDS: readonly PhField[] = [
  { prop: "number", label: l3("航標編號", "Device number", "標識番号"), kind: "code" },
  { prop: "fairway", label: l3("所屬水道", "Fairway", "所属航路") },
  { prop: "location", label: l3("位置說明（原文）", "Location (original)", "位置の説明（原文）") },
  { prop: "owner", label: l3("管理者", "Owner", "管理者") },
  ...KU_FIELDS,
];
const NAV_MARK_MAP: Readonly<Record<string, L3>> = {
  port: l3("左側標", "Port-hand", "左舷標識"), starboard: l3("右側標", "Starboard-hand", "右舷標識"), north: l3("北方位標", "North cardinal", "北方位標識"), south: l3("南方位標", "South cardinal", "南方位標識"),
  west: l3("西方位標", "West cardinal", "西方位標識"), east: l3("東方位標", "East cardinal", "東方位標識"), isolated: l3("孤立危險標", "Isolated danger", "孤立障害標識"),
  safe: l3("安全水域標", "Safe water", "安全水域標識"), special: l3("特殊標", "Special mark", "特殊標識"),
};
const NAV_MARK_CAT: Readonly<Record<string, string>> = { port: "port", starboard: "starboard", north: "cardinal", south: "cardinal", west: "cardinal", east: "cardinal" };
/** 有標示意義（側面、方位）先照意義分，其餘看構造（疊標、石堆標）。 */
const NAV_MARK_GETTER: PhCatGetter = {
  expr: ["match", ["to-string", ["coalesce", ["get", "mark"], ""]], ...Object.entries(NAV_MARK_CAT).flat(),
    ["match", ["to-string", ["coalesce", ["get", "type"], ""]], "Linjamerkki", "leading", "Kummeli", "cairn", "other"]],
  js: (p) => NAV_MARK_CAT[str(p.mark)] ?? ({ Linjamerkki: "leading", Kummeli: "cairn" } as Record<string, string>)[str(p.type)] ?? "other",
};
const RULE: Readonly<Record<string, L3>> = {
  speed: l3("速限", "Speed limit", "速度制限"), wave: l3("禁止興波", "No wake", "引き波禁止"), motor: l3("禁用動力船", "No motor vessels", "動力船禁止"), jetski: l3("禁水上摩托車", "No jet skis", "水上バイク禁止"),
  waterski: l3("禁滑水", "No water-skiing", "水上スキー禁止"), windsurf: l3("禁風浪板", "No windsurfing", "ウインドサーフィン禁止"), anchor: l3("禁錨", "No anchoring", "錨泊禁止"),
  mooring: l3("禁繫泊", "No mooring", "係留禁止"), power: l3("馬力限制", "Engine-power limit", "出力制限"),
};
/** 來源的限制代碼組合（逗號分隔）→ 彈窗文字。 */
const RULE_MAP: Readonly<Record<string, L3>> = Object.fromEntries(
  ["speed", "motor", "speed,wave", "wave", "jetski", "speed,motor", "anchor", "speed,jetski", "motor,power", "speed,jetski,waterski", "jetski,motor", "jetski,waterski", "windsurf,jetski,motor",
    "speed,wave,anchor", "mooring", "anchor,mooring", "wave,motor", "jetski,motor,waterski", "windsurf,motor", "motor,waterski"].map((k) => {
    const r = k.split(",").map((x) => RULE[x]!);
    return [k, l3(r.map((x) => x.zh).join("、"), r.map((x) => x.en).join(", "), r.map((x) => x.ja).join("、"))];
  }));
const STAT_NODATA = idc("nodata", FI_NOT_COVERED_COLOR, "來源無資料（不是 0）", "No data in the source (not zero)", "出典にデータなし（0 ではない）");
const statCats = (labels: readonly [string, string, string, string, string, string]): readonly PhCat[] => [...labels.map((t, i) => idc(BANDS6[i]!, POP_COLORS[i]!, t, t, t)), STAT_NODATA];
const NO_STAT = (prop: string, zh: string, en: string, ja: string): PhNote => ({ text: l3(`${zh}：來源沒有公布這個市鎮的數字（不是 0）`, `${en}: not published for this municipality (not zero)`, `${ja}：この自治体の数値は出典で非公表（0 ではない）`), when: (p) => p[prop] == null });

// ═════════════════════════ 規格 ═════════════════════════

export const FI_DATA_SPECS: readonly FiLayerSpec[] = [
  // ───────── 底圖 ─────────
  {
    key: "fiAdminBoundaries", file: "fi_admin_boundaries.pmtiles", sourceId: "fi-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 12, color: "#9ca3af", count: 333,
    parts: [
      line("fi-admin-kunta-line", "kunta", 4, constGetter("kunta"), { lineWidth: { kunta: [0.4, 0.9] } }),
      line("fi-admin-hva-line", "hyvinvointialue", 5, constGetter("hva"), { lineWidth: { hva: [0.7, 1.2] }, dashed: true }),
      line("fi-admin-maakunta-line", "maakunta", 3, constGetter("maakunta"), { lineWidth: { maakunta: [1.2, 2] } }),
      line("fi-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍
      fill("fi-admin-kunta-fill", "kunta", 4, constGetter("kunta"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, defaultCats: ["country", "maakunta", "kunta"], dashLabel: null,
    title: { props: ["ku_name", "mk_name", "hva_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "ku_code", label: l3("市鎮代碼", "Municipality code", "自治体コード"), kind: "code" },
      { prop: "ku_name_sv", label: l3("瑞典語名", "Swedish name", "スウェーデン語名"), unlessSameAs: "ku_name" },
      { prop: "mk_name", label: l3("區（maakunta）", "Region", "県（maakunta）"), unlessSameAs: "ku_name" },
      { prop: "hva_name", label: l3("福祉服務區", "Wellbeing services county", "福祉サービス圏") },
      { prop: "population", label: l3("人口（2025 年底）", "Population (end of 2025)", "人口（2025 年末）"), kind: "num" },
      { prop: "land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "sami_homeland", label: l3("薩米家園區", "Sámi homeland", "サーミ人居住地域"), map: { full: l3("全境", "Whole municipality", "全域"), partial: l3("部分（Sodankylä 北部）", "Partly (northern Sodankylä)", "一部（ソダンキュラ北部）") } },
    ],
    legendNotes: [
      l3("Tilastokeskus 1:1,000,000 行政區 2026：18 區、22 福祉服務區、292 市鎮（奧蘭不含）；人口為 2025 年底", "Tilastokeskus 1:1,000,000 boundaries 2026: 18 regions, 22 wellbeing services counties, 292 municipalities (Åland excluded); population at end of 2025", "Tilastokeskus 1:1,000,000 行政区域 2026：18 県・22 福祉サービス圏・292 自治体（オーランド除く）。人口は 2025 年末"),
      l3("顯示用的是陸地面（湖海不含）；點位歸屬市鎮另用含海域的 MML 1:10k 市鎮面判定，群島點才判得到市鎮", "Displayed polygons are land-only; feature-to-municipality assignment uses MML 1:10k polygons that include sea areas, so archipelago points are assigned", "表示は陸地のみの面。地点の自治体判定は海域を含む MML 1:10k の面を使用（群島の点も判定できる）"),
      l3("國家選單的判國框 86 個：瑞典 Haparanda、挪威、俄羅斯、愛沙尼亞城鎮與奧蘭不會被當成芬蘭；國界上極窄的地帶可能不會自動切到芬蘭", "Country picker uses 86 boxes: Haparanda (Sweden), Norwegian, Russian and Estonian towns and Åland are not treated as Finland; very thin border strips may not switch automatically", "国の自動判定は 86 枠：ハパランダ（スウェーデン）・ノルウェー・ロシア・エストニアの町とオーランドはフィンランド扱いにならない。国境のごく細い帯は自動で切り替わらない場合がある"),
      FI_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "Tilastokeskus — kunta／maakunta／hyvinvointialue 1:1M 2026；MML Kuntajako 1:10k 2026", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "fiPopulation", file: "fi_admin_boundaries.pmtiles", sourceId: "fi-population", srcMinzoom: 2, srcMaxzoom: 12, color: "#f59e0b", count: 292,
    parts: [fill("fi-population-kunta-fill", "kunta", 4, bandGetter("density_per_km2", FI_DENSITY_BREAKS, BANDS6))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km² 陸地，市鎮）", "Population density (people per km² of land, municipalities)", "人口密度（陸地 km² あたり、自治体）"),
    title: { props: ["ku_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口（2025 年底）", "Population (end of 2025)", "人口（2025 年末）"), kind: "num" },
      { prop: "land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      PCT("pct_under15", "未滿 15 歲", "Under 15", "15 歳未満"),
      PCT("pct_over65", "65 歲以上", "65 and over", "65 歳以上"),
      { prop: "mk_name", label: l3("區（maakunta）", "Region", "県（maakunta）"), unlessSameAs: "ku_name" },
    ],
    legendNotes: [
      l3("Tilastokeskus 2025 年底人口÷市鎮陸地面積：292 市鎮（奧蘭不含）；芬蘭人口稀疏，級距從 2 人／km² 起", "Tilastokeskus population at end of 2025 ÷ municipal land area: 292 municipalities (Åland excluded); Finland is sparsely populated, so classes start at 2 people/km²", "Tilastokeskus 2025 年末人口÷自治体の陸地面積：292 自治体（オーランド除く）。人口が希薄なため階級は 2 人／km² から"),
    ],
    popupNotes: [], sourceOrg: "Tilastokeskus — vaestoalue kunta_vaki2025", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "fiPopulationGrid", file: "fi_population_grid.pmtiles", sourceId: "fi-population-grid", srcMinzoom: 3, srcMaxzoom: 11, color: "#f9895f", count: 106_061,
    parts: [
      fill("fi-population-grid-5km-fill", "grid5km", 3, bandGetter("population", [25, 125, 500, 2500, 12500], BANDS6)),
      fill("fi-population-grid-1km-fill", "grid1km", 8, bandGetter("population", [1, 5, 20, 100, 500], BANDS6)),
    ],
    cats: GRID_CATS, legendTitleNote: l3("人口密度（人／km²；z3–7 為 5 km 格、z8 起 1 km 格）", "Population density (people/km²; 5 km cells at z3–7, 1 km cells from z8)", "人口密度（人／km²。z3–7 は 5 km メッシュ、z8 以上は 1 km）"),
    title: { props: ["grid_id"], fallback: l3("人口格網", "Population grid cell", "人口メッシュ") },
    fields: [{ prop: "population", label: l3("人口（2025 年底）", "Population (end of 2025)", "人口（2025 年末）"), kind: "num" }, ...AGE_FIELDS],
    legendNotes: [
      l3("Tilastokeskus 人口格網 2025 年底：5 km 格 10,181、1 km 格 95,880（只列有人住的格；奧蘭不含）", "Tilastokeskus population grid at end of 2025: 10,181 cells of 5 km and 95,880 of 1 km (inhabited cells only; Åland excluded)", "Tilastokeskus 人口メッシュ 2025 年末：5 km 10,181・1 km 95,880（居住メッシュのみ、オーランド除く）"),
      l3("人口少於 10 人的格，年齡分組因保密不公布（留空，不是 0）", "Age groups are suppressed for cells with fewer than 10 residents (left blank, not zero)", "10 人未満のメッシュは年齢区分が秘匿（空欄、0 ではない）"),
    ],
    popupNotes: [], sourceOrg: "Tilastokeskus — vaestoruutu 1 km／5 km 2025", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.75, loading: loading("人口格網", "population grid", "人口メッシュ"),
  },
  {
    key: "fiPostalAreas", file: "fi_postal_areas.pmtiles", sourceId: "fi-postal-areas", srcMinzoom: 4, srcMaxzoom: 12, color: "#d749c7", count: 2_986,
    parts: [
      fill("fi-postal-areas-fill", "postal", 4, bandGetter("median_income", INCOME_BREAKS, BANDS6)),
      // 外框分類須與面同一個所得級距（類別多選篩選同時套兩個子圖層，寫死 p2 會讓外框與面不同步）
      line("fi-postal-areas-line", "postal", 9, bandGetter("median_income", INCOME_BREAKS, BANDS6), { lineWidth: Object.fromEntries([...BANDS6, "nodata"].map((b) => [b, [0.3, 0.8] as [number, number]])) }),
    ],
    cats: INCOME_CATS, legendTitleNote: l3("居民所得中位數（€／年，郵遞區）", "Median income of residents (€/year, postcode areas)", "住民所得の中央値（€／年、郵便番号区）"),
    title: { props: ["name", "postcode"], fallback: l3("郵遞區", "Postcode area", "郵便番号区") },
    fields: [
      { prop: "postcode", label: l3("郵遞區號", "Postcode", "郵便番号"), kind: "code" },
      { prop: "median_income", label: l3("居民所得中位數", "Median income of residents", "住民所得の中央値"), kind: "num", unit: "€" },
      { prop: "hh_median_income", label: l3("家戶所得中位數", "Median household income", "世帯所得の中央値"), kind: "num", unit: "€" },
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "mean_age", label: l3("平均年齡", "Mean age", "平均年齢"), kind: "num" },
      { prop: "households", label: l3("家戶數", "Households", "世帯数"), kind: "num" },
      { prop: "jobs", label: l3("工作機會數", "Jobs", "雇用数"), kind: "num" },
      { prop: "unemployed", label: l3("失業人數", "Unemployed", "失業者数"), kind: "num" },
      { prop: "university", label: l3("大學學歷人數", "University degree holders", "大学学位保持者"), kind: "num" },
      { prop: "name_sv", label: l3("瑞典語名", "Swedish name", "スウェーデン語名"), unlessSameAs: "name" },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("Tilastokeskus Paavo 郵遞區統計 2026：2,986 區（奧蘭不含）；所得為 2023 年，人口為 2024 年底", "Tilastokeskus Paavo postcode statistics 2026: 2,986 areas (Åland excluded); income is for 2023, population at end of 2024", "Tilastokeskus Paavo 郵便番号区統計 2026：2,986 区（オーランド除く）。所得は 2023 年、人口は 2024 年末"),
      l3("人數過少的區，所得等欄因保密不公布（灰色，不是 0）", "Areas with too few residents have suppressed income fields (grey, not zero)", "人数が少ない区は所得などが秘匿（灰色、0 ではない）"),
    ],
    popupNotes: [], sourceOrg: "Tilastokeskus — Paavo postinumeroalueittainen avoin tieto 2026", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.7, loading: loading("郵遞區統計", "postcode statistics", "郵便番号区統計"),
  },
  {
    key: "fiUrbanAreas", file: "fi_urban_areas.pmtiles", sourceId: "fi-urban-areas", srcMinzoom: 4, srcMaxzoom: 12, color: "#ffa41b", count: 699,
    parts: [fill("fi-urban-areas-fill", "taajamat", 4, constGetter("taajama"), { lowZoomHalo: { maxzoom: 7 } })],
    cats: one("taajama", AMBER, "密集聚落（taajama）", "Urban settlement (taajama)", "集落（taajama）"),
    title: { props: ["name"], fallback: l3("密集聚落", "Urban settlement", "集落") },
    fields: [
      { prop: "pop_2025", label: l3("人口 2025", "Population 2025", "人口 2025"), kind: "num" },
      { prop: "pop_2020", label: l3("人口 2020", "Population 2020", "人口 2020"), kind: "num" },
      { prop: "pop_2010", label: l3("人口 2010", "Population 2010", "人口 2010"), kind: "num" },
      { prop: "land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      { prop: "name_sv", label: l3("瑞典語名", "Swedish name", "スウェーデン語名"), unlessSameAs: "name" },
    ],
    legendNotes: [l3("SYKE／Tilastokeskus YKR 密集聚落 2025：699 處（至少 200 人、建物間距 200 m 內；奧蘭不含）", "SYKE / Tilastokeskus YKR urban settlements 2025: 699 (at least 200 residents, buildings within 200 m; Åland excluded)", "SYKE／Tilastokeskus YKR 集落 2025：699（200 人以上・建物間隔 200 m 以内、オーランド除く）")],
    popupNotes: [], sourceOrg: `${SYKE} — YKR taajamat 2025`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("密集聚落", "urban settlements", "集落"),
  },
  {
    key: "fiUrbanRuralClass", file: "fi_urban_rural_class.pmtiles", sourceId: "fi-urban-rural-class", srcMinzoom: 3, srcMaxzoom: 11, color: "#00b6a6", count: 310,
    parts: [fill("fi-urban-rural-class-fill", "classes", 3, mapGetter("class_code", URBAN_RURAL_MAP))],
    cats: URBAN_RURAL_CATS,
    title: { props: ["class_name"], fallback: l3("城鄉分類", "Urban–rural class", "都市・農村区分") },
    fields: [{ prop: "class_code", label: l3("類別代碼", "Class code", "区分コード"), kind: "code" }],
    legendNotes: [l3("SYKE YKR 城鄉分類 2018（最新開放版）：以 250 m 格網界定 7 類後合併成面（奧蘭不含）", "SYKE YKR urban–rural classification 2018 (latest open edition): 7 classes defined on a 250 m grid, merged into polygons (Åland excluded)", "SYKE YKR 都市・農村区分 2018（最新公開版）：250 m メッシュで 7 区分し面に統合（オーランド除く）")],
    popupNotes: [], sourceOrg: `${SYKE} — YKR kaupunki-maaseutu-luokitus 2018`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("城鄉分類", "urban–rural classes", "都市・農村区分"),
  },
  // ───────── 交通 ─────────
  {
    key: "fiRoads", file: "fi_roads.pmtiles", sourceId: "fi-roads", srcMinzoom: 4, srcMaxzoom: 12, color: "#ef4614", count: 37_228,
    parts: [line("fi-roads-line", "roads", 4, mapGetter("road_class", { valtatie: "valtatie", kantatie: "kantatie", seututie: "seututie", yhdystie: "yhdystie" }, "muu"), { lineWidth: { valtatie: [1.6, 3], kantatie: [1.2, 2.4], seututie: [0.8, 1.6], yhdystie: [0.4, 1], muu: [0.4, 0.8] } })],
    cats: ROAD_CATS, defaultCats: ["valtatie", "kantatie", "seututie"],
    title: { props: ["name", "road"], fallback: l3("公路", "Road", "道路") },
    fields: [
      { prop: "road", label: l3("路號", "Road number", "道路番号"), kind: "code" },
      { prop: "part", label: l3("路段（osa）", "Section (osa)", "区間（osa）"), kind: "code" },
      { prop: "length_m", label: l3("段長", "Section length", "区間長"), kind: "num", unit: "m" },
    ],
    legendNotes: [l3("Väylä 國家養護公路的路址網（tieosoiteverkko）約 3.7 萬段：國道、主要道路、區域道路、連絡道路；街道與私人道路不在內；預設不開連絡道路", "Väylä road-address network of state-maintained roads (about 37,000 sections): class I and II main roads, regional and connecting roads; streets and private roads are not included; connecting roads are off by default", "Väylä 国管理道路の道路住所網（約 3.7 万区間）：国道・主要道路・地域道路・連絡道路。街路と私道は含まない。連絡道路は既定で非表示")],
    popupNotes: [], sourceOrg: `${VAYLA} — tieosoiteverkko`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("公路", "roads", "道路"),
  },
  {
    key: "fiRailways", file: "fi_railways.pmtiles", sourceId: "fi-railways", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 5_881,
    parts: [
      line("fi-railways-tracks-line", "tracks", 4, mapGetter("track_type", { pääraide: "pääraide", sivuraide: "sivuraide", kujaraide: "kujaraide", turvaraide: "turvaraide" }), { lineWidth: { "pääraide": [1.2, 2], sivuraide: [0.6, 1.2], kujaraide: [0.4, 0.9], turvaraide: [0.4, 0.9] } }),
      point("fi-railways-stations-circle", "stations", 4, mapGetter("passenger", { yes: "yes", no: "no" })),
    ],
    cats: RAIL_CATS, defaultCats: ["main", "siding", "pax"],
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "route", label: l3("路線編號", "Route number", "路線番号"), kind: "code" },
      { prop: "state", label: l3("狀態", "State", "状態"), map: { "IN USE": l3("使用中", "In use", "使用中"), "NOT IN USE": l3("停用", "Not in use", "未使用") } },
      { prop: "code", label: l3("站碼", "Station code", "駅コード"), kind: "code" },
      { prop: "type", label: l3("站別", "Station type", "駅種別"), map: { station: l3("車站", "Station", "駅"), stop: l3("招呼站", "Stop", "停留所"), turnout: l3("號誌站（轉轍）", "Operating point (turnout)", "信号場（分岐）") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("Väylä 軌道（locationtracks_simplified）5,326 段與 Digitraffic 芬蘭車站 555 處（旅客站 209）；赫爾辛基地鐵與電車不在內", "Väylä tracks (locationtracks_simplified): 5,326 segments, plus 555 Digitraffic stations in Finland (209 with passenger service); Helsinki metro and trams are not included", "Väylä 線路（locationtracks_simplified）5,326 区間と Digitraffic のフィンランド駅 555（旅客駅 209）。ヘルシンキの地下鉄・路面電車は含まない")],
    popupNotes: [NEAREST], sourceOrg: `${VAYLA} — ratatiedot；Fintraffic Digitraffic`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"),
  },
  {
    key: "fiBridgesTunnels", file: "fi_bridges_tunnels.pmtiles", sourceId: "fi-bridges-tunnels", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 22_913,
    parts: [
      point("fi-bridges-tunnels-bridges-circle", "bridges", 4, mapGetter("network", { Tieverkko: "Tieverkko", Rataverkko: "Rataverkko" }, ""), { small: true }),
      point("fi-bridges-tunnels-tunnels-circle", "tunnels", 4, constGetter("tunnel")),
      point("fi-bridges-tunnels-locks-circle", "locks", 4, constGetter("lock")),
    ],
    cats: BRIDGE_CATS,
    title: { props: ["name", "code"], fallback: l3("橋梁、隧道", "Bridge or tunnel", "橋・トンネル") },
    fields: [
      { prop: "code", label: l3("構造物編號", "Structure ID", "構造物番号"), kind: "code" },
      { prop: "use", label: l3("用途（原文）", "Use (original)", "用途（原文）") },
      { prop: "owner", label: l3("管理者", "Owner", "管理者") },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: BRIDGE_STATUS },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("Väylä 構造物登記：橋 22,770（含部分市府橋）、隧道 94、運河閘 49；已拆除、移除、填平者不畫；拉遠只顯示部分橋", "Väylä structure register: 22,770 bridges (incl. some municipal), 94 tunnels, 49 canal locks; demolished, removed or filled structures are excluded; zoomed out shows a thinned subset of bridges", "Väylä 構造物台帳：橋 22,770（一部市町村橋を含む）・トンネル 94・閘門 49。撤去・除去・埋立済みは除外。縮小時は橋を間引き表示")],
    popupNotes: [NEAREST], sourceOrg: `${VAYLA} — taitorakenteet`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("橋梁與隧道", "bridges and tunnels", "橋・トンネル"),
  },
  {
    key: "fiAirports", file: "fi_airports.pmtiles", sourceId: "fi-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 95,
    parts: [point("fi-airports-circle", "aerodromes", 4, mapGetter("category", { INTL: "INTL", NTL: "NTL", ALL: "ALL" }, "NTL"))],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Aerodrome", "空港") },
    fields: [
      { prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" },
      { prop: "iata", label: l3("IATA 代碼", "IATA code", "IATA コード"), kind: "code" },
      { prop: "type", label: l3("類型", "Type", "種別"), map: { "aerodrome only": l3("機場", "Aerodrome", "空港"), "heliport only": l3("直升機場", "Heliport", "ヘリポート"), "aerodrome heliport": l3("機場兼直升機場", "Aerodrome and heliport", "空港兼ヘリポート") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("Traficom 空運網路的機場與直升機場 95 處（奧蘭 3 處不含）；類別為 INSPIRE 航空站分類", "Traficom air-transport network aerodromes and heliports: 95 (3 in Åland excluded); categories follow the INSPIRE aerodrome classification", "Traficom 航空網の空港・ヘリポート 95（オーランドの 3 か所を除く）。区分は INSPIRE の空港分類")],
    popupNotes: [NEAREST], sourceOrg: "Traficom — INSPIRE ilmaliikenne TN_AERODROMENODE", sourceUrl: "https://julkinen.traficom.fi/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("機場", "aerodromes", "空港"),
  },
  // ───────── 教育、醫療 ─────────
  {
    key: "fiSchools", file: "fi_schools.pmtiles", sourceId: "fi-schools", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 2_477,
    parts: [point("fi-schools-circle", "schools", 4, mapGetter("type_code", { "11": "11", "15": "15", "12": "12", "19": "19" }))],
    cats: [
      cat("basic", ["11"], AMBER, "基礎學校（peruskoulu）", "Basic education school", "基礎学校（peruskoulu）"),
      cat("upper", ["15"], ORANGE, "高中（lukio）", "Upper secondary (lukio)", "高校（lukio）", { radius: 5 }),
      cat("combined", ["19"], MAGENTA, "基礎＋高中合校", "Basic and upper secondary combined", "基礎学校・高校併設"),
      cat("special", ["12"], VIOLET, "特殊學校", "Special-needs school", "特別支援学校"),
    ],
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [{ prop: "school_type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, { prop: "code", label: l3("學校代碼", "School code", "学校コード"), kind: "code" }, ...KU_FIELDS],
    legendNotes: [l3("Tilastokeskus 學校點 2025：2,477 所（基礎學校 2,036、高中 333、特殊學校 62、合校 46；奧蘭 24 所不含）；職業學校與大學不在此名冊", "Tilastokeskus school points 2025: 2,477 (basic 2,036, upper secondary 333, special 62, combined 46; 24 in Åland excluded); vocational institutions and universities are not in this register", "Tilastokeskus 学校地点 2025：2,477 校（基礎 2,036・高校 333・特別支援 62・併設 46。オーランドの 24 校を除く）。職業学校と大学はこの名簿にない")],
    popupNotes: [NEAREST], sourceOrg: `${STAT} — oppilaitokset 2025`, sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "fiHealthFacilities", file: "fi_health_facilities.pmtiles", sourceId: "fi-health-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 615,
    parts: [point("fi-health-facilities-circle", "facilities", 4, mapGetter("public", { Public: "Public", Private: "Private" }))],
    cats: [
      cat("public", ["Public"], ORANGE, "公立", "Public", "公立"),
      cat("private", ["Private"], VIOLET, "私立", "Private", "私立"),
    ],
    title: { props: ["name"], fallback: l3("醫療機構", "Health facility", "医療機関") },
    fields: [{ prop: "facility_type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, { prop: "city", label: l3("所在地（原文）", "Town (original)", "所在地（原文）") }, ...KU_FIELDS],
    legendNotes: [l3("Eurostat GISCO 醫療機構 615 處（健康中心、醫院；資料基準日 2020-06-01，奧蘭 5 處不含）；THL 名冊 403 暫緩", "Eurostat GISCO healthcare: 615 facilities (health centres, hospitals; reference date 2020-06-01; 5 in Åland excluded); the THL register returned 403 and is on hold", "Eurostat GISCO 医療機関 615（保健センター・病院。基準日 2020-06-01、オーランドの 5 か所を除く）。THL 名簿は 403 のため保留")],
    popupNotes: [NEAREST], sourceOrg: "Eurostat GISCO — Healthcare services 2020 (v2026-10)", sourceUrl: "https://gisco-services.ec.europa.eu/pub/healthcare/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("醫療機構", "health facilities", "医療機関"),
  },
  // ───────── 能源 ─────────
  {
    key: "fiPowerPlantsJrc", file: "fi_power_plants_jrc.pmtiles", sourceId: "fi-power-plants-jrc", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 70,
    parts: [point("fi-power-plants-jrc-circle", "units", 4, mapGetter("fuel", JRC_MAP))],
    cats: JRC_CATS,
    title: { props: ["unit", "name"], fallback: l3("電廠機組", "Power unit", "発電ユニット") },
    fields: [
      { prop: "name", label: l3("電廠", "Plant", "発電所"), unlessSameAs: "unit" },
      { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW" },
      { prop: "fuel", label: l3("燃料（原文）", "Fuel (original)", "燃料（原文）") },
      { prop: "year_commissioned", label: l3("啟用年", "Commissioned", "運転開始年"), kind: "year" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { COMMISSIONED: l3("運轉中", "Operating", "運転中"), DECOMMISSIONED: l3("已除役", "Decommissioned", "廃止") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("JRC 開放電廠資料庫（≥10 MW 機組）芬蘭 70 組：燃煤 18、水力 14、天然氣 12、核能 7、泥炭 6、生質 7 等（含 3 組已除役）", "JRC Open Power Plants Database (units ≥10 MW), Finland: 70 units — coal 18, hydro 14, gas 12, nuclear 7, peat 6, biomass 7 and others (3 decommissioned)", "JRC 発電所データベース（10 MW 以上）フィンランド 70 ユニット：石炭 18・水力 14・ガス 12・原子力 7・泥炭 6・バイオマス 7 など（廃止 3 を含む）")],
    popupNotes: [NEAREST], sourceOrg: "European Commission JRC — Open Power Plants Database", sourceUrl: "https://data.jrc.ec.europa.eu/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("大型電廠", "large power units", "大型発電所"),
  },
  {
    key: "fiPowerGridOsm", file: "fi_power_grid_osm.pmtiles", sourceId: "fi-power-grid-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 7_580,
    parts: [
      line("fi-power-grid-osm-lines-line", "lines", 4, voltageGetter("voltage"), { lineWidth: { ehv: [1.6, 2.8], "220": [1.2, 2.2], "110": [0.8, 1.6], dist: [0.4, 1], unknown: [0.4, 1] } }),
      point("fi-power-grid-osm-substations-circle", "substations", 4, constGetter("substation"), { small: true }),
    ],
    cats: POWER_GRID_CATS, defaultCats: ["ehv", "220", "110", "substation"],
    title: { props: ["name", "operator"], fallback: l3("電網", "Power grid", "送電網") },
    fields: [{ prop: "voltage", label: l3("電壓（V，原文）", "Voltage (V, original)", "電圧（V、原文）") }, { prop: "power", label: l3("類型", "Type", "種別"), map: { line: l3("架空線", "Overhead line", "架空線"), cable: l3("電纜", "Cable", "ケーブル") } }, OP],
    legendNotes: [l3("OSM 輸電線 4,717 段（Fingrid 400／220／110 kV 為主）與變電所 2,863 處；預設不開配電與電壓未標", "OSM power lines: 4,717 segments (mainly Fingrid 400/220/110 kV) and 2,863 substations; distribution and untagged voltages are off by default", "OSM 送電線 4,717 区間（主に Fingrid 400／220／110 kV）と変電所 2,863。配電と電圧未記入は既定で非表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("電網", "power grid", "送電網"),
  },
  {
    key: "fiWindChargingOsm", file: "fi_wind_charging_osm.pmtiles", sourceId: "fi-wind-charging-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 3_206,
    parts: [
      point("fi-wind-charging-osm-wind-circle", "wind_turbines", 4, constGetter("wind")),
      point("fi-wind-charging-osm-charging-circle", "charging", 4, constGetter("charging"), { small: true }),
    ],
    cats: [
      idc("wind", CYAN, "風機", "Wind turbine", "風車", { parts: ["fi-wind-charging-osm-wind-circle"] }),
      idc("charging", GREEN, "電動車充電站", "EV charging station", "EV 充電スタンド", { parts: ["fi-wind-charging-osm-charging-circle"] }),
    ],
    title: { props: ["name", "operator"], fallback: l3("風機、充電站", "Wind turbine or charger", "風車・充電スタンド") },
    fields: [OP, { prop: "output", label: l3("額定出力（原文）", "Rated output (original)", "定格出力（原文）") }, { prop: "capacity", label: l3("充電槍數", "Charging points", "充電口数"), kind: "num" }, ...KU_FIELDS],
    legendNotes: [l3("OSM 風機 1,819 座（奧蘭 35 座不含）與電動車充電站 1,387 處", "OSM wind turbines: 1,819 (35 in Åland excluded) and 1,387 EV charging stations", "OSM 風車 1,819 基（オーランドの 35 基を除く）と EV 充電スタンド 1,387"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("風機與充電站", "wind turbines and chargers", "風車・充電スタンド"),
  },
  {
    key: "fiFuelStationsOsm", file: "fi_fuel_stations_osm.pmtiles", sourceId: "fi-fuel-stations-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 2_219,
    parts: [point("fi-fuel-stations-osm-circle", "stations", 4, mapGetter("brand", { Neste: "Neste", ABC: "ABC", St1: "St1", Teboil: "Teboil", SEO: "SEO" }))],
    cats: [
      cat("neste", ["Neste"], BLUE, "Neste", "Neste", "Neste"),
      cat("abc", ["ABC"], GREEN, "ABC", "ABC", "ABC"),
      cat("st1", ["St1"], ORANGE, "St1", "St1", "St1"),
      cat("teboil", ["Teboil"], AMBER, "Teboil", "Teboil", "Teboil"),
      cat("seo", ["SEO"], VIOLET, "SEO", "SEO", "SEO"),
    ],
    otherColor: GREY, otherLabel: l3("其他品牌、未標品牌", "Other or unbranded", "その他・ブランド未記入"),
    title: { props: ["name", "brand"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 加油站 2,219 處（Neste 551、ABC 439、St1 319、Teboil 250 等）", "OSM fuel stations: 2,219 (Neste 551, ABC 439, St1 319, Teboil 250 and others)", "OSM ガソリンスタンド 2,219（Neste 551・ABC 439・St1 319・Teboil 250 など）"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "fiPipelinesOsm", file: "fi_pipelines_osm.pmtiles", sourceId: "fi-pipelines-osm", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 4_309,
    parts: [line("fi-pipelines-osm-line", "lines", 4, mapGetter("substance", { gas: "gas", water: "water", hot_water: "hot_water", heat: "heat", heating: "heating", sewage: "sewage", rainwater: "rainwater", wastewater: "wastewater" }), { lineWidth: { gas: [1, 2], water: [0.6, 1.4], hot_water: [0.6, 1.4], heat: [0.6, 1.4], heating: [0.6, 1.4], sewage: [0.6, 1.2], rainwater: [0.6, 1.2], wastewater: [0.6, 1.2], other: [0.5, 1] } })],
    cats: PIPE_CATS, otherColor: GREY, otherLabel: l3("其他、未標內容物", "Other or substance not tagged", "その他・内容物未記入"),
    title: { props: ["name", "operator"], fallback: l3("管線", "Pipeline", "パイプライン") },
    fields: [{ prop: "substance", label: l3("內容物（原文）", "Substance (original)", "内容物（原文）") }, { prop: "location", label: l3("位置（原文）", "Location (original)", "位置（原文）") }, OP],
    legendNotes: [l3("OSM 管線 4,309 段（自來水 1,472、天然氣 394、區域供熱 435 等；多數為地下）", "OSM pipelines: 4,309 segments (water 1,472, gas 394, district heating 435 and others; mostly underground)", "OSM パイプライン 4,309 区間（上水 1,472・ガス 394・地域熱供給 435 など。多くは地下）"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("管線", "pipelines", "パイプライン"),
  },
  // ───────── 生活據點（OSM 補缺） ─────────
  {
    key: "fiIndustrialOsm", file: "fi_industrial_osm.pmtiles", sourceId: "fi-industrial-osm", srcMinzoom: 4, srcMaxzoom: 13, color: "#ffa41b", count: 8_976,
    parts: [fill("fi-industrial-osm-fill", "industrial", 4, constGetter("industrial"), { lowZoomHalo: { maxzoom: 9 } })],
    cats: one("industrial", AMBER, "工業用地", "Industrial land", "工業用地"),
    title: { props: ["name"], fallback: l3("工業用地", "Industrial land", "工業用地") },
    fields: [{ prop: "industrial", label: l3("子類（原文）", "Subtype (original)", "細分（原文）") }, ...KU_FIELDS],
    legendNotes: [l3("OSM landuse=industrial 面 8,976 處（奧蘭不含）；拉遠時小面以光暈標位置", "OSM landuse=industrial polygons: 8,976 (Åland excluded); small polygons are marked with a halo when zoomed out", "OSM landuse=industrial の面 8,976（オーランド除く）。縮小時は小さな面を光の輪で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("工業用地", "industrial land", "工業用地"),
  },
  {
    key: "fiRecyclingOsm", file: "fi_recycling_osm.pmtiles", sourceId: "fi-recycling-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 6_295,
    parts: [point("fi-recycling-osm-circle", "recycling", 4, mapGetter("recycling_type", { container: "container", centre: "centre" }), { small: true })],
    cats: [
      cat("centre", ["centre"], ORANGE, "回收中心", "Recycling centre", "リサイクルセンター", { radius: 5 }),
      cat("container", ["container"], GREEN, "回收箱", "Recycling container", "回収ボックス"),
    ],
    otherColor: GREY, otherLabel: l3("其他、未標類型", "Other or type not tagged", "その他・種別未記入"),
    title: { props: ["name", "operator"], fallback: l3("回收點", "Recycling point", "回収拠点") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 回收點 6,295 處（回收箱 5,016、回收中心 370）；Kierrätys.info 名冊需 API 申請", "OSM recycling points: 6,295 (containers 5,016, centres 370); the Kierrätys.info register requires an API application", "OSM 回収拠点 6,295（回収ボックス 5,016・センター 370）。Kierrätys.info 名簿は API 申請が必要"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("回收點", "recycling points", "回収拠点"),
  },
  {
    key: "fiWaterworksOsm", file: "fi_waterworks_osm.pmtiles", sourceId: "fi-waterworks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 389,
    parts: [point("fi-waterworks-osm-circle", "waterworks", 4, mapGetter("man_made", { water_works: "water_works", water_tower: "water_tower" }))],
    cats: [
      cat("works", ["water_works"], BLUE, "淨水場", "Waterworks", "浄水場", { radius: 5 }),
      cat("tower", ["water_tower"], CYAN, "水塔", "Water tower", "給水塔"),
    ],
    title: { props: ["name"], fallback: l3("供水設施", "Water facility", "給水施設") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 水塔 312、淨水場 77；官方供水設施名冊未開放", "OSM water towers 312 and waterworks 77; the official water-supply register is not open", "OSM 給水塔 312・浄水場 77。公的な給水施設名簿は非公開"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("供水設施", "water facilities", "給水施設"),
  },
  {
    key: "fiChildcareOsm", file: "fi_childcare_osm.pmtiles", sourceId: "fi-childcare-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 2_894,
    parts: [point("fi-childcare-osm-circle", "childcare", 4, mapGetter("amenity", { kindergarten: "kindergarten", childcare: "childcare" }))],
    cats: [
      cat("kindergarten", ["kindergarten"], MAGENTA, "幼兒園（päiväkoti）", "Kindergarten (päiväkoti)", "保育園（päiväkoti）"),
      cat("childcare", ["childcare"], VIOLET, "托育", "Childcare", "託児"),
    ],
    title: { props: ["name"], fallback: l3("幼兒園", "Kindergarten", "保育園") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 幼兒園 2,131、托育 763；官方幼托名冊（Varda）需帳號", "OSM kindergartens 2,131 and childcare 763; the official early-education register (Varda) requires an account", "OSM 保育園 2,131・託児 763。公的な幼児教育名簿（Varda）はアカウントが必要"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("幼兒園", "kindergartens", "保育園"),
  },
  {
    key: "fiCareHomesOsm", file: "fi_care_homes_osm.pmtiles", sourceId: "fi-care-homes-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 1_932,
    parts: [point("fi-care-homes-osm-circle", "care", 4, mapGetter("social_facility", CARE_MAP))],
    cats: [
      idc("nursing", ORANGE, "護理之家", "Nursing home", "介護施設"),
      idc("assisted", AMBER, "協助生活住宅", "Assisted living", "サービス付き住宅"),
      idc("group", VIOLET, "團體家屋", "Group home", "グループホーム"),
    ],
    otherColor: GREY, otherLabel: l3("其他社福機構（諮詢、庇護、工作坊等）", "Other social facility (advice, shelter, workshop…)", "その他の福祉施設（相談・シェルター・作業所など）"),
    title: { props: ["name"], fallback: l3("照護機構", "Care facility", "介護施設") },
    fields: [ORIG("social_facility"), OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 社福與照護機構 1,932 處（團體家屋 575、護理之家 484、協助生活 259 等）；THL 名冊 403 暫緩", "OSM social and care facilities: 1,932 (group homes 575, nursing homes 484, assisted living 259 and others); the THL register returned 403 and is on hold", "OSM 福祉・介護施設 1,932（グループホーム 575・介護施設 484・サービス付き住宅 259 など）。THL 名簿は 403 のため保留"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("照護機構", "care facilities", "介護施設"),
  },
  {
    key: "fiFireStationsOsm", file: "fi_fire_stations_osm.pmtiles", sourceId: "fi-fire-stations-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 725,
    parts: [point("fi-fire-stations-osm-circle", "stations", 4, constGetter("fire"))],
    cats: one("fire", ORANGE, "消防站（含志願消防隊）", "Fire station (incl. volunteer brigades)", "消防署（消防団を含む）"),
    title: { props: ["name"], fallback: l3("消防站", "Fire station", "消防署") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 消防站 725 處（含志願消防隊 VPK）；救援機關網站 403 暫緩", "OSM fire stations: 725 (incl. volunteer brigades, VPK); the rescue services site returned 403 and is on hold", "OSM 消防署 725（消防団 VPK を含む）。救助機関サイトは 403 のため保留"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("消防站", "fire stations", "消防署"),
  },
  {
    key: "fiPoliceOsm", file: "fi_police_osm.pmtiles", sourceId: "fi-police-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 115,
    parts: [point("fi-police-osm-circle", "stations", 4, constGetter("police"))],
    cats: one("police", BLUE, "警察局", "Police station", "警察署"),
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 警察局 115 處（只有約三分之一市鎮有標）", "OSM police stations: 115 (only about a third of municipalities have one mapped)", "OSM 警察署 115（登録がある自治体は約 3 分の 1）"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("警察局", "police stations", "警察署"),
  },
  {
    key: "fiJusticeOsm", file: "fi_justice_osm.pmtiles", sourceId: "fi-justice-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 77,
    parts: [point("fi-justice-osm-circle", "justice", 4, mapGetter("amenity", { courthouse: "courthouse", prison: "prison" }))],
    cats: [
      cat("court", ["courthouse"], VIOLET, "法院", "Courthouse", "裁判所"),
      cat("prison", ["prison"], GREY, "監獄", "Prison", "刑務所"),
    ],
    title: { props: ["name"], fallback: l3("法院、監獄", "Court or prison", "裁判所・刑務所") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 法院 45、監獄 32", "OSM courthouses 45 and prisons 32", "OSM 裁判所 45・刑務所 32"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("法院與監獄", "courts and prisons", "裁判所・刑務所"),
  },
  {
    key: "fiParksOsm", file: "fi_parks_osm.pmtiles", sourceId: "fi-parks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 24_429,
    parts: [
      fill("fi-parks-osm-parks-fill", "parks", 4, constGetter("park"), { lowZoomHalo: { maxzoom: 9 } }),
      point("fi-parks-osm-playgrounds-circle", "playgrounds", 4, constGetter("playground"), { small: true }),
    ],
    cats: [
      idc("park", GREEN, "公園", "Park", "公園", { parts: ["fi-parks-osm-parks-fill"] }),
      idc("playground", MAGENTA, "遊戲場", "Playground", "遊び場", { parts: ["fi-parks-osm-playgrounds-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("公園、遊戲場", "Park or playground", "公園・遊び場") },
    fields: [...KU_FIELDS],
    legendNotes: [l3("OSM 公園 11,320 處與遊戲場 13,109 處（奧蘭不含）；拉遠時小面以光暈標位置、點會抽稀", "OSM parks: 11,320 and playgrounds: 13,109 (Åland excluded); small parks are marked with a halo and points are thinned when zoomed out", "OSM 公園 11,320 と遊び場 13,109（オーランド除く）。縮小時は小さな公園を光の輪で表示し、点は間引き"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("公園與遊戲場", "parks and playgrounds", "公園・遊び場"),
  },
  {
    key: "fiAccommodationOsm", file: "fi_accommodation_osm.pmtiles", sourceId: "fi-accommodation-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 8_222,
    parts: [point("fi-accommodation-osm-circle", "lodging", 4, mapGetter("tourism", ACCOM_MAP), { small: true })],
    cats: [
      idc("hotel", ORANGE, "旅館、汽車旅館", "Hotel, motel", "ホテル・モーテル", { radius: 5 }),
      idc("hostel", AMBER, "青旅、民宿、公寓", "Hostel, guest house, apartment", "ホステル・民宿・アパート"),
      idc("chalet", MAGENTA, "度假小屋（mökki）", "Holiday cottage (mökki)", "貸別荘（mökki）"),
      idc("camp", GREEN, "露營、露營車營地", "Campsite, caravan site", "キャンプ場・オートキャンプ場"),
      idc("hut", CYAN, "荒野小屋（自由使用）", "Wilderness hut (open use)", "無人小屋（自由利用）"),
    ],
    title: { props: ["name"], fallback: l3("旅宿", "Accommodation", "宿泊施設") },
    fields: [ORIG("tourism"), OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 旅宿 8,222 處：度假小屋 4,782、旅館 905、露營 937、荒野小屋 683（多由 Metsähallitus 管理）等", "OSM accommodation: 8,222 — holiday cottages 4,782, hotels 905, campsites 937, wilderness huts 683 (mostly run by Metsähallitus) and others", "OSM 宿泊施設 8,222：貸別荘 4,782・ホテル 905・キャンプ場 937・無人小屋 683（多くは Metsähallitus 管理）など"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("旅宿", "accommodation", "宿泊施設"),
  },
  {
    key: "fiWorshipOsm", file: "fi_worship_osm.pmtiles", sourceId: "fi-worship-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 2_230,
    parts: [point("fi-worship-osm-circle", "worship", 4, mapGetter("denomination", WORSHIP_MAP))],
    cats: [
      idc("lutheran", VIOLET, "路德會", "Lutheran", "ルター派"),
      idc("orthodox", ORANGE, "東正教", "Orthodox", "正教会"),
      idc("free", AMBER, "自由教會（五旬節、浸信會等）", "Free churches (Pentecostal, Baptist…)", "自由教会（ペンテコステ・バプテストなど）"),
      idc("catholic", MAGENTA, "天主教", "Catholic", "カトリック"),
      idc("other_christian", TEAL, "其他基督教團體", "Other Christian groups", "その他のキリスト教団体"),
    ],
    otherColor: GREY, otherLabel: l3("其他宗教、未標宗派", "Other religions or denomination not tagged", "その他の宗教・宗派未記入"),
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") },
    fields: [{ prop: "religion", label: l3("宗教（原文）", "Religion (original)", "宗教（原文）") }, { prop: "denomination", label: l3("宗派（原文）", "Denomination (original)", "宗派（原文）") }, ...KU_FIELDS],
    legendNotes: [l3("OSM 宗教場所 2,230 處（基督教 2,126；路德會為主）", "OSM places of worship: 2,230 (Christian 2,126, mostly Lutheran)", "OSM 宗教施設 2,230（キリスト教 2,126、主にルター派）"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("宗教場所", "places of worship", "宗教施設"),
  },
  {
    key: "fiFinancePostOsm", file: "fi_finance_post_osm.pmtiles", sourceId: "fi-finance-post-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 854,
    parts: [
      point("fi-finance-post-osm-banks-circle", "banks", 4, constGetter("bank")),
      point("fi-finance-post-osm-post-circle", "post_offices", 4, constGetter("post")),
    ],
    cats: [
      idc("bank", TEAL, "銀行分行", "Bank branch", "銀行支店", { parts: ["fi-finance-post-osm-banks-circle"] }),
      idc("post", AMBER, "郵局（多為代辦點）", "Post office (mostly agency counters)", "郵便局（多くは取次店）", { parts: ["fi-finance-post-osm-post-circle"] }),
    ],
    title: { props: ["name", "operator"], fallback: l3("銀行、郵局", "Bank or post office", "銀行・郵便局") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 銀行 632、郵局 222；ATM 與郵筒不放", "OSM banks 632 and post offices 222; ATMs and post boxes are not included", "OSM 銀行 632・郵便局 222。ATM と郵便ポストは含まない"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("銀行與郵局", "banks and post offices", "銀行・郵便局"),
  },
  {
    key: "fiTelecomTowersOsm", file: "fi_telecom_towers_osm.pmtiles", sourceId: "fi-telecom-towers-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 10_295,
    parts: [point("fi-telecom-towers-osm-circle", "towers", 4, mapGetter("man_made", { mast: "mast", tower: "tower" }), { small: true })],
    cats: [
      cat("mast", ["mast"], VIOLET, "桅杆", "Mast", "マスト"),
      cat("tower", ["tower"], MAGENTA, "通訊塔", "Communication tower", "通信塔", { radius: 5 }),
    ],
    title: { props: ["name", "operator"], fallback: l3("通訊塔", "Telecom tower", "通信塔") },
    fields: [{ prop: "height", label: l3("高度（m，原文）", "Height (m, original)", "高さ（m、原文）") }, OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 桅杆 9,950、通訊塔 345；行動基地台位置未開放", "OSM masts 9,950 and communication towers 345; mobile base-station locations are not open", "OSM マスト 9,950・通信塔 345。携帯基地局の位置は非公開"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("通訊塔", "telecom towers", "通信塔"),
  },
  {
    key: "fiAnimalCareOsm", file: "fi_animal_care_osm.pmtiles", sourceId: "fi-animal-care-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 296,
    parts: [point("fi-animal-care-osm-circle", "animal", 4, mapGetter("amenity", { veterinary: "veterinary", animal_shelter: "animal_shelter" }))],
    cats: [
      cat("vet", ["veterinary"], TEAL, "獸醫院", "Veterinary clinic", "動物病院"),
      cat("shelter", ["animal_shelter"], AMBER, "動物收容所", "Animal shelter", "動物保護施設"),
    ],
    title: { props: ["name"], fallback: l3("動物照護", "Animal care", "動物ケア") },
    fields: [...KU_FIELDS],
    legendNotes: [l3("OSM 獸醫院 258、動物收容所 38", "OSM veterinary clinics 258 and animal shelters 38", "OSM 動物病院 258・動物保護施設 38"), OSM_NOTE, OSM_SPARSE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("獸醫與收容所", "vets and shelters", "動物病院・保護施設"),
  },
  {
    key: "fiSportsSites", file: "fi_sports_sites.pmtiles", sourceId: "fi-sports-sites", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 50_589,
    parts: [point("fi-sports-sites-circle", "sites", 4, mapGetter("main_cat", { "1000": "1000", "2000": "2000", "3000": "3000", "4000": "4000", "0": "0", "6000": "6000", "5000": "5000", "7000": "7000" }), { small: true })],
    cats: [
      cat("outdoor", ["1000"], GREEN, "戶外場地與運動公園", "Outdoor fields and sports parks", "屋外競技場・運動公園"),
      cat("indoor", ["2000"], ORANGE, "室內運動設施", "Indoor sports facilities", "屋内運動施設"),
      cat("water", ["3000"], BLUE, "水上運動（泳池、浴場、碼頭）", "Water sports (pools, beaches, docks)", "水上スポーツ（プール・水浴場など）"),
      cat("xc", ["4000"], CYAN, "越野、滑雪道與步道", "Cross-country, ski and hiking trails", "クロスカントリー・スキー・トレイル"),
      cat("recreation", ["0"], AMBER, "休憩點與戶外服務（營火、避難屋）", "Recreation sites and services (fireplaces, shelters)", "休憩地・野外サービス（焚き火場・避難小屋）"),
      cat("animal", ["6000"], VIOLET, "馬術與動物運動", "Animal sports areas", "馬術・動物スポーツ"),
      cat("motor", ["5000", "7000"], GREY, "船艇、航空、賽車與維護設施", "Boating, aviation, motor sports and maintenance", "ボート・航空・モータースポーツ・維持施設"),
    ],
    title: { props: ["name"], fallback: l3("運動設施", "Sports facility", "スポーツ施設") },
    fields: [
      { prop: "type_en", label: l3("類型（LIPAS 英文）", "Type (LIPAS)", "種別（LIPAS 英語）") },
      { prop: "type_fi", label: l3("類型（芬蘭語）", "Type (Finnish)", "種別（フィンランド語）") },
      { prop: "owner", label: l3("所有者類型", "Owner type", "所有者種別"), map: { city: l3("市鎮", "Municipality", "自治体"), state: l3("國家", "State", "国"), "company-ltd": l3("公司", "Company", "会社"), "registered-association": l3("社團", "Association", "団体"), foundation: l3("基金會", "Foundation", "財団"), unknown: l3("不明", "Unknown", "不明") } },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { active: l3("使用中", "Active", "利用中"), planning: l3("規劃中", "Planning", "計画中"), planned: l3("已規劃", "Planned", "計画済み"), "out-of-service-temporarily": l3("暫停使用", "Temporarily out of service", "一時休止") } },
      { prop: "year_built", label: l3("建造年", "Year built", "建設年"), kind: "year" },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("LIPAS 運動與戶外設施 50,589 處（球場、滑雪道、體育館、營火點等；奧蘭與永久停用、資料錯誤者不含）；線面設施取代表點，拉遠只顯示部分點", "LIPAS sports and outdoor facilities: 50,589 (ball fields, ski tracks, sports halls, campfire sites…; Åland, permanently closed and flagged-incorrect entries excluded); trails and areas shown as representative points, thinned when zoomed out", "LIPAS スポーツ・屋外施設 50,589（球技場・スキー道・体育館・焚き火場など。オーランド・永久閉鎖・誤データを除く）。線・面は代表点、縮小時は間引き表示"),
      l3("聯絡電話、email、網址、地址不輸出", "Contact phone, email, web and address fields are not published", "電話・メール・URL・住所は出力しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "LIPAS — Jyväskylän yliopisto", sourceUrl: "https://www.lipas.fi/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("運動設施", "sports facilities", "スポーツ施設"),
  },
  // ───────── 自然保育 ─────────
  {
    key: "fiProtectedAreas", file: "fi_protected_areas.pmtiles", sourceId: "fi-protected-areas", srcMinzoom: 3, srcMaxzoom: 12, color: "#0c9743", count: 17_040,
    parts: [
      fill("fi-protected-areas-wilderness-fill", "wilderness", 3, constGetter("wilderness")),
      fill("fi-protected-areas-private-fill", "private", 6, mapGetter("type_abbr", { YSA: "YSA", LTA: "LTA", ERA: "ERA", MRA: "MRA" }), { lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      idc("wilderness", TEAL, "荒野區（Erämaa-alue 12）", "Wilderness area (12)", "原生自然地域（12）", { parts: ["fi-protected-areas-wilderness-fill"] }),
      cat("ysa", ["YSA"], GREEN, "私有地自然保護區（YSA）", "Private nature reserve (YSA)", "私有地自然保護区（YSA）", { parts: ["fi-protected-areas-private-fill"] }),
      cat("lta", ["LTA"], CYAN, "受保護的自然生境（LTA）", "Protected habitat type (LTA)", "保護生息地（LTA）", { parts: ["fi-protected-areas-private-fill"] }),
      cat("era", ["ERA"], MAGENTA, "特別保護物種棲地（ERA）", "Site of a strictly protected species (ERA)", "特別保護種の生息地（ERA）", { parts: ["fi-protected-areas-private-fill"] }),
      cat("mra", ["MRA"], AMBER, "定期禁獵禁伐區（MRA）", "Temporary protection area (MRA)", "期限付き保護区（MRA）", { parts: ["fi-protected-areas-private-fill"] }),
    ],
    title: { props: ["name", "code"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") },
      { prop: "iucn", label: l3("IUCN 類別", "IUCN category", "IUCN カテゴリー"), kind: "code" },
      { prop: "decided", label: l3("決定日", "Decision date", "決定日") },
      { prop: "code", label: l3("保護區代碼", "Site code", "保護区コード"), kind: "code" },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("SYKE 私有地自然保護區與相關保護決定 17,028 處（z6 起）與荒野區 12 處（奧蘭不含）", "SYKE private nature reserves and related protection decisions: 17,028 (from z6), plus 12 wilderness areas (Åland excluded)", "SYKE 私有地自然保護区と関連の保護決定 17,028（z6 以上）と原生自然地域 12（オーランド除く）"),
      l3("國有保護區（含國家公園）與 Natura 2000 的官方幾何過細，本輪暫緩；國家公園請看「國家公園與自然保護區（OSM）」", "State-owned reserves (incl. national parks) and Natura 2000 are on hold this round because the official geometry is too detailed; see “National Parks & Nature Reserves (OSM)” for national parks", "国有保護区（国立公園を含む）と Natura 2000 は公式形状が細かすぎるため今回保留。国立公園は「国立公園・自然保護区（OSM）」を参照"),
    ],
    popupNotes: [], sourceOrg: `${SYKE} — inspire_ps（YSA、Erämaa）`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("保護區", "protected areas", "保護区"),
  },
  {
    key: "fiProtectedAreasOsm", file: "fi_protected_areas_osm.pmtiles", sourceId: "fi-protected-areas-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 7_679,
    parts: [fill("fi-protected-areas-osm-fill", "areas", 4, mapGetter("boundary", { national_park: "national_park" }, "reserve"))],
    cats: [
      idc("national_park", GREEN, "國家公園", "National park", "国立公園"),
      idc("reserve", TEAL, "自然保護區、其他保護區", "Nature reserve or other protected area", "自然保護区・その他の保護区"),
    ],
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [{ prop: "protection_title", label: l3("保護名稱（原文）", "Protection title (original)", "保護名称（原文）") }, { prop: "protect_class", label: l3("保護等級（OSM）", "Protect class (OSM)", "保護クラス（OSM）"), kind: "code" }, OP, ...KU_FIELDS],
    legendNotes: [l3("OSM 保護區面 7,679 處（國家公園 132 面、protected_area 2,304、nature_reserve 7,071，同一地可能重複標註；奧蘭不含）", "OSM protected-area polygons: 7,679 (national parks 132 polygons, protected_area 2,304, nature_reserve 7,071; the same place may be tagged more than once; Åland excluded)", "OSM 保護区の面 7,679（国立公園 132・protected_area 2,304・nature_reserve 7,071。同じ場所が重複登録の場合あり、オーランド除く）"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.5, loading: loading("國家公園與保護區", "national parks and reserves", "国立公園・保護区"),
  },
  // ───────── 災害 ─────────
  {
    key: "fiPostglacialLandslides", file: "fi_postglacial_landslides.pmtiles", sourceId: "fi-postglacial-landslides", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 187,
    parts: [fill("fi-postglacial-landslides-fill", "landslides", 4, constGetter("pgls"), { lowZoomHalo: { maxzoom: 9 } })],
    cats: one("pgls", ORANGE, "冰後期古山崩", "Postglacial landslide", "後氷期の古地すべり"),
    title: { props: ["name", "gtk_id"], fallback: l3("古山崩", "Postglacial landslide", "古地すべり") },
    fields: [{ prop: "gtk_id", label: l3("GTK 編號", "GTK ID", "GTK 番号"), kind: "code" }, { prop: "reference", label: l3("文獻", "Reference", "文献") }, ...KU_FIELDS],
    legendNotes: [l3("GTK 冰後期（冰河退去後）古山崩 187 處，集中在拉普蘭；是古地形紀錄，不是現行坡地災害潛勢", "GTK postglacial (after deglaciation) landslides: 187, concentrated in Lapland; a record of ancient landforms, not a current landslide-hazard map", "GTK 後氷期（氷河後退後）の古地すべり 187、ラップランドに集中。古地形の記録で、現在の土砂災害危険度ではない")],
    popupNotes: [], sourceOrg: `${GTK} — postglasiaaliset maanvyöryt`, sourceUrl: GTK_URL,
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, opacity: 0.7, loading: loading("古山崩", "postglacial landslides", "古地すべり"),
  },
  // ───────── 能源（離岸） ─────────
  {
    key: "fiOffshoreWind", file: "fi_offshore_wind.pmtiles", sourceId: "fi-offshore-wind", srcMinzoom: 4, srcMaxzoom: 12, color: "#00daff", count: 32,
    parts: [point("fi-offshore-wind-circle", "windfarms", 4, mapGetter("status", { Production: "Production", Approved: "Approved", Planned: "Planned", Dismantled: "Dismantled" }))],
    cats: [
      cat("production", ["Production"], CYAN, "運轉中", "In production", "稼働中", { radius: 6 }),
      cat("approved", ["Approved"], TEAL, "已核准", "Approved", "承認済み"),
      cat("planned", ["Planned"], VIOLET, "規劃中", "Planned", "計画中"),
      cat("dismantled", ["Dismantled"], GREY, "已拆除", "Dismantled", "撤去済み"),
    ],
    title: { props: ["name"], fallback: l3("離岸風場", "Offshore wind farm", "洋上風力発電所") },
    fields: [
      { prop: "power_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW" },
      { prop: "n_turbines", label: l3("風機數", "Turbines", "風車数"), kind: "num" },
      { prop: "year", label: l3("年份", "Year", "年"), kind: "year" },
    ],
    legendNotes: [l3("EMODnet 芬蘭海域風場 32 處（規劃 20、運轉 5、核准 1、已拆除 6；奧蘭海域 2 處不含）；點為風場代表點", "EMODnet wind farms in Finnish waters: 32 (planned 20, in production 5, approved 1, dismantled 6; 2 in Åland waters excluded); points are representative locations", "EMODnet フィンランド海域の風力発電所 32（計画 20・稼働 5・承認 1・撤去 6。オーランド海域の 2 を除く）。点は代表位置")],
    popupNotes: [], sourceOrg: "EMODnet Human Activities — Wind farms", sourceUrl: "https://emodnet.ec.europa.eu/en/human-activities",
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, loading: loading("離岸風場", "offshore wind farms", "洋上風力"),
  },
  // ───────── 水資源 ─────────
  {
    key: "fiWastewaterPlants", file: "fi_wastewater_plants.pmtiles", sourceId: "fi-wastewater-plants", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 147,
    parts: [point("fi-wastewater-plants-circle", "plants", 4, bandGetter("capacity_pe", [10000, 100000], ["small", "mid", "large"]))],
    cats: [
      idc("small", TEAL, "<1 萬人當量", "<10,000 PE", "1 万人当量未満"),
      idc("mid", CYAN, "1 萬–10 萬人當量", "10,000–99,999 PE", "1 万–10 万人当量", { radius: 5 }),
      idc("large", BLUE, "≥10 萬人當量", "≥100,000 PE", "10 万人当量以上", { radius: 7 }),
      idc("nodata", GREY, "容量未填", "Capacity not recorded", "容量未記入"),
    ],
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater plant", "下水処理場") },
    fields: [
      { prop: "capacity_pe", label: l3("設計容量（人當量）", "Design capacity (PE)", "設計容量（人当量）"), kind: "num" },
      { prop: "load_pe", label: l3("進流負荷（人當量）", "Load entering (PE)", "流入負荷（人当量）"), kind: "num" },
      { prop: "n_removal", label: l3("除氮", "Nitrogen removal", "窒素除去"), map: { "1": l3("有", "Yes", "あり"), "0": l3("無", "No", "なし") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("SYKE 歐盟都市污水指令（UWWTD）列管處理廠 147 處（奧蘭 1 處不含）；全部有除磷，37 處有除氮", "SYKE plants under the EU Urban Waste Water Treatment Directive: 147 (1 in Åland excluded); all remove phosphorus, 37 also remove nitrogen", "SYKE EU 都市下水指令（UWWTD）対象の処理場 147（オーランドの 1 を除く）。全てリン除去、37 か所は窒素除去も実施")],
    popupNotes: [NEAREST], sourceOrg: `${SYKE} — UWWTD（inspire_us1）`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  },
  {
    key: "fiWaterMonitoring", file: "fi_water_monitoring.pmtiles", sourceId: "fi-water-monitoring", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 4_289,
    parts: [point("fi-water-monitoring-circle", "sites", 4, mapGetter("surveillance", { "kyllä": "kyllä", ei: "ei" }), { small: true })],
    cats: [
      cat("surveillance", ["kyllä"], TEAL, "基礎監測點（perusseuranta）", "Surveillance monitoring site", "基礎監視地点"),
      cat("operational", ["ei"], AMBER, "其他（運作監測等）", "Other (operational monitoring etc.)", "その他（運用監視など）"),
    ],
    title: { props: ["name", "site_id"], fallback: l3("水質監測點", "Water monitoring site", "水質監視地点") },
    fields: [
      { prop: "site_id", label: l3("監測點代碼", "Site ID", "地点コード"), kind: "code" },
      { prop: "water_body", label: l3("水體", "Water body", "水域") },
      { prop: "water_type", label: l3("水體類型（原文）", "Water type (original)", "水域タイプ（原文）") },
      { prop: "operational", label: l3("運作監測", "Operational monitoring", "運用監視"), map: { "kyllä": l3("是", "Yes", "はい"), ei: l3("否", "No", "いいえ") } },
      { prop: "basin_district", label: l3("流域管理區", "River basin district", "流域管理区"), kind: "code" },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("SYKE 水框架指令地表水監測點 4,289 處（奧蘭 34 處不含）：基礎監測 2,761、其他 1,528", "SYKE Water Framework Directive surface-water monitoring sites: 4,289 (34 in Åland excluded) — surveillance 2,761, other 1,528", "SYKE 水枠組指令の地表水監視地点 4,289（オーランドの 34 を除く）：基礎監視 2,761・その他 1,528")],
    popupNotes: [NEAREST], sourceOrg: `${SYKE} — inspire_ef seurantapaikat`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("水質監測點", "water monitoring sites", "水質監視地点"),
  },
  {
    key: "fiHydroStations", file: "fi_hydro_stations.pmtiles", sourceId: "fi-hydro-stations", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_020,
    parts: [
      point("fi-hydro-stations-level-circle", "water_level", 4, constGetter("level")),
      point("fi-hydro-stations-discharge-circle", "discharge", 4, constGetter("discharge")),
    ],
    cats: [
      idc("level", BLUE, "水位站", "Water-level station", "水位観測所", { parts: ["fi-hydro-stations-level-circle"] }),
      idc("discharge", CYAN, "流量站", "Discharge station", "流量観測所", { parts: ["fi-hydro-stations-discharge-circle"], radius: 5 }),
    ],
    title: { props: ["name", "code"], fallback: l3("水文測站", "Hydrological station", "水文観測所") },
    fields: [
      { prop: "code", label: l3("測站代碼", "Station code", "観測所コード"), kind: "code" },
      { prop: "status", label: l3("觀測型態", "Observation mode", "観測形態"), map: { Jatkuva: l3("連續", "Continuous", "連続"), Satunnainen: l3("不定期", "Occasional", "不定期"), "Määräaikainen": l3("定期", "Fixed-term", "期間限定") } },
      { prop: "first_obs", label: l3("首次觀測（日.月.年）", "First observation (d.m.y)", "初観測（日.月.年）") },
      { prop: "last_obs", label: l3("最近觀測（日.月.年）", "Latest observation (d.m.y)", "最新観測（日.月.年）") },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("SYKE 現行水文測站：水位 971、流量 49（已停站者不含）；即時數值另案", "SYKE active hydrological stations: 971 water-level and 49 discharge (closed stations excluded); live values are a separate project", "SYKE 現行の水文観測所：水位 971・流量 49（廃止局は除く）。リアルタイム値は別案件")],
    popupNotes: [NEAREST], sourceOrg: `${SYKE} — inspire_ef hydrologiset havaintopaikat`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("水文測站", "hydrological stations", "水文観測所"),
  },
  {
    key: "fiRiverNetwork", file: "fi_river_network.pmtiles", sourceId: "fi-river-network", srcMinzoom: 4, srcMaxzoom: 12, color: "#2d82ff", count: 42_527,
    parts: [line("fi-river-network-line", "rivers", 4, mapGetter("river_class", { "1": "c1", "2": "c2" }), { lineWidth: { c1: [0.8, 1.6], c2: [0.5, 1.1], other: [0.5, 1] } })],
    cats: [
      idc("c1", BLUE, "河道等級 1（SYKE uomaluokka）", "Channel class 1 (SYKE uomaluokka)", "河道等級 1（SYKE uomaluokka）"),
      idc("c2", CYAN, "河道等級 2（SYKE uomaluokka）", "Channel class 2 (SYKE uomaluokka)", "河道等級 2（SYKE uomaluokka）"),
    ],
    title: { props: ["river_id"], fallback: l3("河道", "River channel", "河道") },
    fields: [
      { prop: "river_id", label: l3("河道編號", "Channel ID", "河道番号"), kind: "code" },
      { prop: "length_m", label: l3("段長", "Segment length", "区間長"), kind: "num", digits: 0, unit: "m" },
      { prop: "basin_no", label: l3("主流域編號", "Main basin no.", "主流域番号"), kind: "code" },
      { prop: "main_route", label: l3("主河道", "Main route", "主河道"), map: { "1": l3("是", "Yes", "はい"), "2": l3("否（支流、分岔）", "No (branch)", "いいえ（分岐）") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("SYKE 河道網（Uomaverkosto）42,527 段（奧蘭 51 段不含）；界河（Tornionjoki、Tenojoki 等）整段保留、不在國界裁切；湖泊面約 19 萬面過大暫緩", "SYKE river channel network (Uomaverkosto): 42,527 segments (51 in Åland excluded); border rivers (Tornionjoki, Tenojoki…) kept whole, not clipped at the border; lake polygons (about 190,000) are on hold because of size", "SYKE 河道網（Uomaverkosto）42,527 区間（オーランドの 51 を除く）。国境河川（トルニオ川・テノ川など）は国境で切らず全区間保持。湖沼の面（約 19 万）は大きすぎるため保留")],
    popupNotes: [], sourceOrg: `${SYKE} — Uomaverkosto（inspire_hy）`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("河川網", "river network", "河川網"),
  },
  {
    key: "fiEarthquakes", file: "fi_earthquakes.pmtiles", sourceId: "fi-earthquakes", srcMinzoom: 4, srcMaxzoom: 12, color: "#ef4614", count: 13_858,
    parts: [point("fi-earthquakes-circle", "events", 4, bandGetter("mag", [1, 2, 3], ["m0", "m1", "m2", "m3"]), { small: true })],
    cats: [
      idc("m0", "#64748b", "規模 <1", "Magnitude <1", "マグニチュード 1 未満"),
      idc("m1", AMBER, "規模 1–1.9", "Magnitude 1–1.9", "マグニチュード 1–1.9"),
      idc("m2", ORANGE, "規模 2–2.9", "Magnitude 2–2.9", "マグニチュード 2–2.9", { radius: 5 }),
      idc("m3", MAGENTA, "規模 ≥3", "Magnitude ≥3", "マグニチュード 3 以上", { radius: 7 }),
      idc("nodata", GREY, "規模未填", "Magnitude not recorded", "規模未記入"),
    ],
    defaultCats: ["m1", "m2", "m3"],
    title: { props: ["time"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      { prop: "mag", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "magtype", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "region", label: l3("區域（EMSC）", "Region (EMSC)", "地域（EMSC）") },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("EMSC 目錄 2000 年起芬蘭本土與領海內的事件 13,858 筆（奧蘭不含）；九成以上規模 <2，預設不開規模 <1", "EMSC catalogue events since 2000 on mainland Finland and its territorial sea: 13,858 (Åland excluded); over 90% are below magnitude 2, and magnitude <1 is off by default", "EMSC カタログ 2000 年以降、フィンランド本土と領海内の事象 13,858（オーランド除く）。9 割以上が M2 未満、M1 未満は既定で非表示"),
      l3("EMSC 未完整區分礦場與採石爆破，小規模事件中混有人為爆破；深度 0 多為未定深度", "EMSC does not fully separate mine and quarry blasts, so small events include man-made explosions; depth 0 usually means depth not determined", "EMSC は鉱山・採石の発破を完全には区別しておらず、小規模事象に人工発破が混在。深さ 0 の多くは深さ未決定"),
    ],
    popupNotes: [NEAREST], sourceOrg: "EMSC — seismicportal.eu FDSN", sourceUrl: "https://www.seismicportal.eu/",
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "fiBathingWaters", file: "fi_bathing_waters.pmtiles", sourceId: "fi-bathing-waters", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 414,
    parts: [point("fi-bathing-waters-circle", "sites", 4, mapGetter("category", { LK: "LK", C: "C", RV: "RV" }))],
    cats: [
      cat("lake", ["LK"], BLUE, "湖泊浴場", "Lake", "湖の水浴場"),
      cat("coast", ["C"], CYAN, "海岸浴場", "Coastal", "海岸の水浴場"),
      cat("river", ["RV"], TEAL, "河川浴場", "River", "河川の水浴場"),
    ],
    title: { props: ["name"], fallback: l3("浴場", "Bathing water", "水浴場") },
    fields: [{ prop: "code", label: l3("浴場代碼", "Site code", "水浴場コード"), kind: "code" }, ...KU_FIELDS],
    legendNotes: [l3("SYKE 歐盟浴場指令指定浴場 414 處（湖泊 307、海岸 86、河川 21；奧蘭 24 處不含）；水質評等未含", "SYKE EU Bathing Water Directive sites: 414 (lake 307, coastal 86, river 21; 24 in Åland excluded); water-quality ratings not included", "SYKE EU 水浴指令の指定水浴場 414（湖 307・海岸 86・河川 21。オーランドの 24 を除く）。水質評価は含まない")],
    popupNotes: [NEAREST], sourceOrg: `${SYKE} — AM.BathingWaters`, sourceUrl: SYKE_URL,
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("浴場", "bathing waters", "水浴場"),
  },
  // ───────── 海洋 ─────────
  {
    key: "fiMaritimeZones", file: "fi_maritime_zones.pmtiles", sourceId: "fi-maritime-zones", srcMinzoom: 3, srcMaxzoom: 10, color: "#2d82ff", count: 4,
    parts: [
      line("fi-maritime-zones-eez-line", "eez", 3, constGetter("eez"), { lineWidth: { eez: [1, 1.8] }, dashed: true }),
      line("fi-maritime-zones-ts-line", "territorial_sea", 3, constGetter("ts"), { lineWidth: { ts: [1.2, 2] } }),
      fill("fi-maritime-zones-eez-fill", "eez", 3, constGetter("eez"), { fillOpacity: 0.15 }),
      fill("fi-maritime-zones-ts-fill", "territorial_sea", 3, constGetter("ts"), { fillOpacity: 0.25 }),
    ],
    cats: [
      idc("ts", CYAN, "領海（12 浬內）", "Territorial sea (within 12 nm)", "領海（12 海里以内）", { parts: ["fi-maritime-zones-ts-line", "fi-maritime-zones-ts-fill"] }),
      idc("eez", BLUE, "專屬經濟區", "Exclusive economic zone", "排他的経済水域", { parts: ["fi-maritime-zones-eez-line", "fi-maritime-zones-eez-fill"] }),
    ],
    dashLabel: null,
    title: { props: ["identifier"], fallback: l3("海域", "Maritime zone", "海域") },
    fields: [{ prop: "identifier", label: l3("識別碼", "Identifier", "識別子"), kind: "code" }, { prop: "source_date", label: l3("來源日期（年月日）", "Source date (yyyymmdd)", "出典日（年月日）"), kind: "code" }],
    legendNotes: [
      l3("Traficom 領海與專屬經濟區（各 2 面）；與鄰國交界的極小碎片不畫", "Traficom territorial sea and exclusive economic zone (2 polygons each); tiny slivers at neighbouring borders are not drawn", "Traficom 領海と排他的経済水域（各 2 面）。隣国との境界の微小な断片は描かない"),
      l3("奧蘭周邊海域屬芬蘭主權，依官方面原樣畫出（奧蘭陸上圖層本輪不含）", "Waters around Åland are under Finnish sovereignty and drawn as published (Åland's land layers are not included this round)", "オーランド周辺の海域はフィンランド主権のため公式の面をそのまま表示（オーランドの陸上レイヤーは今回対象外）"),
    ],
    popupNotes: [], sourceOrg: "Traficom — INSPIRE avoin（TerritorialSeaArea、ExclusiveEconomicZone）", sourceUrl: "https://julkinen.traficom.fi/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.8, loading: loading("海域界線", "maritime zones", "海域境界"),
  },
  {
    key: "fiMarineStations", file: "fi_marine_stations.pmtiles", sourceId: "fi-marine-stations", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 28,
    parts: [point("fi-marine-stations-circle", "stations", 4, mapGetter("kind", { mareograph: "mareograph", buoy: "buoy" }))],
    cats: [
      cat("tide", ["mareograph"], BLUE, "驗潮站（mareografi）", "Tide gauge (mareograph)", "検潮所（mareografi）", { radius: 5 }),
      cat("buoy", ["buoy"], CYAN, "浮標（海溫、波浪）", "Buoy (sea temperature, waves)", "ブイ（海水温・波浪）"),
    ],
    title: { props: ["name"], fallback: l3("海洋觀測站", "Marine station", "海洋観測所") },
    fields: [{ prop: "networks", label: l3("觀測網（原文）", "Networks (original)", "観測網（原文）") }],
    legendNotes: [l3("FMI 觀測站名冊中的驗潮站 13、浮標 15（含外海波浪浮標；奧蘭 1 處不含；浮標多為季節性布放）；即時數值另案", "FMI station register: 13 tide gauges and 15 buoys (incl. offshore wave buoys; 1 in Åland excluded; buoys are mostly seasonal); live values are a separate project", "FMI 観測所名簿の検潮所 13・ブイ 15（沖合の波浪ブイを含む。オーランドの 1 を除く。ブイは主に季節設置）。リアルタイム値は別案件")],
    popupNotes: [], sourceOrg: "Ilmatieteen laitos FMI — fmi::ef::stations", sourceUrl: "https://opendata.fmi.fi/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("海洋觀測站", "marine stations", "海洋観測所"),
  },
  {
    key: "fiWeatherStations", file: "fi_weather_stations.pmtiles", sourceId: "fi-weather-stations", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 238,
    parts: [point("fi-weather-stations-circle", "stations", 4, mapGetter("kind", { weather: "weather", airport: "airport", precip: "precip" }))],
    cats: [
      cat("weather", ["weather"], CYAN, "自動氣象站", "Automatic weather station", "自動気象観測所"),
      cat("airport", ["airport"], AMBER, "機場氣象站", "Airport weather station", "空港気象観測所", { radius: 5 }),
      cat("precip", ["precip"], BLUE, "雨量站", "Precipitation station", "雨量観測所"),
    ],
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [{ prop: "networks", label: l3("觀測網（原文）", "Networks (original)", "観測網（原文）") }, ...KU_FIELDS],
    legendNotes: [l3("FMI 觀測站名冊：自動氣象站 160、機場氣象站 23、雨量站 55（奧蘭 9 處不含）；即時觀測值另案", "FMI station register: 160 automatic weather stations, 23 airport weather stations, 55 precipitation stations (9 in Åland excluded); live observations are a separate project", "FMI 観測所名簿：自動気象観測所 160・空港気象 23・雨量 55（オーランドの 9 を除く）。リアルタイム観測は別案件")],
    popupNotes: [NEAREST], sourceOrg: "Ilmatieteen laitos FMI — fmi::ef::stations", sourceUrl: "https://opendata.fmi.fi/",
    license: CCBY4, fetchedAt: FI_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  },
  // ───────── 地質 ─────────
  {
    key: "fiAggregateDeposits", file: "fi_aggregate_deposits.pmtiles", sourceId: "fi-aggregate-deposits", srcMinzoom: 4, srcMaxzoom: 13, color: "#ffa41b", count: 22_387,
    parts: [fill("fi-aggregate-deposits-fill", "deposits", 4, mapGetter("formation", { Harju: "esker", Reunamuodostuma: "marginal", Rantakerrostuma: "shore", Delta: "delta" }), { lowZoomHalo: { maxzoom: 8 } })],
    cats: [
      idc("esker", AMBER, "蛇丘（harju）", "Esker (harju)", "エスカー（harju）"),
      idc("marginal", ORANGE, "冰緣堆積（reunamuodostuma）", "Ice-marginal formation", "氷縁堆積（reunamuodostuma）"),
      idc("shore", CYAN, "古海岸堆積", "Shore deposit", "古海岸堆積"),
      idc("delta", TEAL, "三角洲", "Delta", "三角州"),
    ],
    otherColor: GREY, otherLabel: l3("其他、未分類", "Other or unclassified", "その他・未分類"),
    title: { props: ["name", "code"], fallback: l3("砂石資源", "Sand and gravel deposit", "砂利資源") },
    fields: [
      { prop: "formation", label: l3("地形類型（原文）", "Formation type (original)", "地形種別（原文）") },
      { prop: "total_1000m3", label: l3("砂石總量（千 m³ 實方）", "Total volume (1,000 m³ solid)", "総量（千 m³）"), kind: "num" },
      { prop: "gravel_1000m3", label: l3("礫石（千 m³）", "Gravel (1,000 m³)", "礫（千 m³）"), kind: "num" },
      { prop: "sand_1000m3", label: l3("砂（千 m³）", "Sand (1,000 m³)", "砂（千 m³）"), kind: "num" },
      { prop: "quality", label: l3("調查精度（原文）", "Survey level (original)", "調査精度（原文）") },
      { prop: "survey_year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("GTK 地下水位以上的砂石形成物 22,387 處（蛇丘 12,623 為主；多數為 1970 年代地圖判讀）", "GTK sand and gravel formations above the groundwater table: 22,387 (mostly eskers, 12,623; largely map interpretation from the 1970s)", "GTK 地下水位より上の砂利形成物 22,387（主にエスカー 12,623。多くは 1970 年代の地図判読）")],
    popupNotes: [], sourceOrg: `${GTK} — Kiviainesvarannot`, sourceUrl: GTK_URL,
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, opacity: 0.6, loading: loading("砂石資源", "sand and gravel deposits", "砂利資源"),
  },
  // ───────── 文化 ─────────
  {
    key: "fiHeritage", file: "fi_heritage.pmtiles", sourceId: "fi-heritage", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 42_021,
    parts: [
      point("fi-heritage-sites-circle", "sites", 4, mapGetter("dating", { kivikautinen: "stone", pronssikautinen: "bronze", rautakautinen: "iron", historiallinen: "historic" }, "undated"), { small: true }),
      fill("fi-heritage-whs-fill", "world_heritage", 4, constGetter("whs"), { lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      idc("stone", AMBER, "石器時代", "Stone Age", "石器時代", { parts: ["fi-heritage-sites-circle"] }),
      idc("bronze", ORANGE, "青銅時代", "Bronze Age", "青銅器時代", { parts: ["fi-heritage-sites-circle"] }),
      idc("iron", VIOLET, "鐵器時代", "Iron Age", "鉄器時代", { parts: ["fi-heritage-sites-circle"] }),
      idc("historic", TEAL, "歷史時期", "Historical period", "歴史時代", { parts: ["fi-heritage-sites-circle"] }),
      idc("undated", GREY, "史前（未細分）、未定年代", "Prehistoric (unspecified) or undated", "先史（細分なし）・年代不明", { parts: ["fi-heritage-sites-circle"] }),
      idc("whs", MAGENTA, "世界遺產範圍", "World Heritage site", "世界遺産の範囲", { parts: ["fi-heritage-whs-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("古蹟", "Heritage site", "遺跡") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") },
      { prop: "subtype", label: l3("細類（原文）", "Subtype (original)", "細分（原文）") },
      { prop: "dating", label: l3("年代（原文）", "Dating (original)", "年代（原文）") },
      { prop: "underwater", label: l3("水下遺址", "Underwater site", "水中遺跡"), map: { K: l3("是", "Yes", "はい"), k: l3("是", "Yes", "はい"), E: l3("否", "No", "いいえ"), e: l3("否", "No", "いいえ") } },
      { prop: "area_type", label: l3("世界遺產範圍類型", "World Heritage area type", "世界遺産の区域種別"), map: { Kohde: l3("遺產本體", "Property", "資産"), "Suoja-alue": l3("緩衝區", "Buffer zone", "緩衝地帯") } },
      { prop: "url", label: l3("Museovirasto 頁面", "Museovirasto page", "Museovirasto ページ") },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("Museovirasto 古物登記簿的固定古蹟 41,971 處（聚落遺址、工作與製造遺址如焦油坑、石堆、墓葬等；拉遠只顯示部分點）與世界遺產範圍 50 面", "Museovirasto register of fixed ancient monuments: 41,971 (settlement sites, work sites such as tar pits, cairns, burials…; thinned when zoomed out), plus 50 World Heritage polygons", "Museovirasto の固定遺跡台帳 41,971（集落跡・タール坑などの作業跡・積石・墓など。縮小時は間引き）と世界遺産の範囲 50 面"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Museovirasto — muinaisjäännösrekisteri、maailmanperintö", sourceUrl: "https://www.museovirasto.fi/",
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, loading: loading("古蹟", "heritage sites", "遺跡"),
  },
  {
    key: "fiLibraries", file: "fi_libraries.pmtiles", sourceId: "fi-libraries", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 899,
    parts: [point("fi-libraries-circle", "libraries", 4, mapGetter("type", { municipal: "municipal", mobile: "mobile", university: "academic", polytechnic: "academic", vocational_college: "academic" }))],
    cats: [
      idc("municipal", VIOLET, "公共圖書館", "Public library", "公共図書館"),
      idc("mobile", AMBER, "行動圖書館（車輛基地）", "Mobile library (home base)", "移動図書館（拠点）"),
      idc("academic", TEAL, "大學、應用科大、職校圖書館", "University, polytechnic or vocational library", "大学・応用科学大学・職業学校の図書館"),
    ],
    otherColor: GREY, otherLabel: l3("專門、學校、機構等其他圖書館", "Special, school, institutional and other libraries", "専門・学校・施設などその他の図書館"),
    title: { props: ["name"], fallback: l3("圖書館", "Library", "図書館") },
    fields: [ORIG("type"), ...KU_FIELDS],
    legendNotes: [l3("Kirjastot.fi 圖書館名冊 899 處（公共圖書館 707、行動圖書館 42、大專 103 等；奧蘭 12 處不含）；地址、電話不輸出", "Kirjastot.fi library register: 899 (public 707, mobile 42, higher-education 103 and others; 12 in Åland excluded); address and phone not published", "Kirjastot.fi 図書館名簿 899（公共 707・移動 42・高等教育 103 など。オーランドの 12 を除く）。住所・電話は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Kirjastot.fi — Kirkanta API v4", sourceUrl: "https://api.kirjastot.fi/",
    license: UNSTATED, fetchedAt: FI_FETCHED_AT, loading: loading("圖書館", "libraries", "図書館"),
  },
  // ═════════ 補洞（2026-12-14）：次要來源漏上的海事層與清單高信心項，共 20 層 ═════════
  {
    key: "fiPorts", file: "fi_ports.pmtiles", sourceId: "fi-ports", srcMinzoom: 3, srcMaxzoom: 14, color: BLUE, count: 174,
    parts: [point("fi-ports-circle", "ports", 3, mapGetter("position", { area: "area", approx: "approx" }))],
    cats: [
      idc("area", BLUE, "港區", "Port area", "港区", { radius: 6 }),
      idc("approx", GREY, "港口（只有概略位置）", "Port (approximate position only)", "港（概略位置のみ）", { radius: 5 }),
    ],
    title: { props: ["name", "port"], fallback: l3("港口", "Port", "港") },
    fields: [
      { prop: "port", label: l3("所屬港口", "Port", "所属港"), unlessSameAs: "name" },
      { prop: "locode", label: l3("UN/LOCODE", "UN/LOCODE", "UN/LOCODE"), kind: "code" },
      { prop: "berths", label: l3("登錄泊位數", "Registered berths", "登録バース数"), kind: "num" },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("Portnet 船舶申報系統的港區 169 處，另有 5 個港口沒有港區座標，改用 UN/LOCODE 座標（奧蘭不含）", "169 port areas from the Portnet vessel-reporting system, plus 5 ports without area coordinates shown at their UN/LOCODE position (Åland excluded)", "船舶届出システム Portnet の港区 169 か所。港区座標のない 5 港は UN/LOCODE の座標で表示（オーランド除く）"),
      l3("灰點是角分精度的概略位置，可能偏離碼頭 1–2 km；名冊最後更新 2022-08-12", "Grey dots are rounded to arc-minutes and may be 1–2 km off the quay; register last updated 2022-08-12", "灰色の点は分単位の概略位置で、岸壁から 1〜2 km ずれることがある。名簿の最終更新は 2022-08-12"),
    ],
    popupNotes: [
      { text: l3("概略位置（UN/LOCODE 角分座標），不是碼頭實際位置", "Approximate position (UN/LOCODE, arc-minute precision), not the actual quay", "概略位置（UN/LOCODE の分単位座標）。実際の岸壁の位置ではない"), when: (p) => str(p.position) === "approx" },
      { text: l3("泊位數：來源無資料", "Berths: no data in the source", "バース数：出典にデータなし"), when: (p) => p.berths == null },
    ],
    sourceOrg: "Fintraffic／Digitraffic — Portnet port-call v1 ports", sourceUrl: "https://www.digitraffic.fi/meriliikenne/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.95, loading: loading("港口", "ports", "港"),
  },
  {
    key: "fiFairways", file: "fi_fairways.pmtiles", sourceId: "fi-fairways", srcMinzoom: 3, srcMaxzoom: 13, color: CYAN, count: 1_817,
    // 只用三色：其他色相已被同群組的燈標、浮標（IALA 實際塗色）與港口用掉；細分等級看彈窗
    parts: [line("fi-fairways-line", "fairways", 3, mapGetter("class", { 1: "merchant", 2: "merchant", 3: "shallow", 4: "boating", 5: "boating", 6: "boating" }), {
      lineWidth: { merchant: [2, 3.2], shallow: [1.3, 2.2], boating: [0.8, 1.6] },
    })],
    cats: [
      idc("merchant", CYAN, "商船航道（VL1–VL2）", "Merchant-shipping fairway (VL1–VL2)", "商船航路（VL1〜VL2）"),
      idc("shallow", TEAL, "淺水商用航道（VL3）", "Shallow commercial fairway (VL3)", "浅水の業務用航路（VL3）"),
      idc("boating", VIOLET, "船艇航道（VL4–VL6）", "Boating fairway and route (VL4–VL6)", "ボート航路（VL4〜VL6）"),
    ],
    title: { props: ["name"], fallback: l3("水道", "Fairway", "航路") },
    fields: [
      { prop: "name_sv", label: l3("瑞典語名", "Swedish name", "スウェーデン語名"), unlessSameAs: "name" },
      { prop: "class", label: l3("等級", "Class", "等級"), map: {
        1: l3("VL1 商船主航道", "VL1 Main merchant fairway", "VL1 商船主航路"), 2: l3("VL2 商船航道", "VL2 Merchant fairway", "VL2 商船航路"), 3: l3("VL3 淺水商用航道", "VL3 Shallow commercial fairway", "VL3 浅水の業務用航路"),
        4: l3("VL4 遊艇主航道", "VL4 Trunk boating fairway", "VL4 ボート幹線航路"), 5: l3("VL5 地方船艇航道", "VL5 Local boating fairway", "VL5 地域のボート航路"), 6: l3("VL6 船艇路線", "VL6 Boating route", "VL6 ボートルート"),
      } },
      { prop: "number", label: l3("航道編號", "Fairway number", "航路番号"), kind: "code" },
      { prop: "waters", label: l3("水域", "Waters", "水域"), map: { sea: l3("海上", "Sea", "海"), inland: l3("湖泊、河川", "Lakes and rivers", "湖・河川") } },
      { prop: "draught_m", label: l3("設計吃水", "Design draught", "設計喫水"), kind: "num", digits: 1, unit: "m" },
      { prop: "lit", label: l3("航標照明", "Lit", "航路標識の照明"), map: YES_NO },
      { prop: "owner", label: l3("管理者", "Owner", "管理者") },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("Väylä 登錄的官方水道 1,817 條，含海上 955、湖泊與河川 862（奧蘭不含；33 條登記列沒有線形，未畫）", "1,817 official fairways registered by Väylä: 955 at sea and 862 on lakes and rivers (Åland excluded; 33 register entries have no geometry and are not drawn)", "Väylä 登録の公式航路 1,817 本（海 955、湖・河川 862。オーランド除く。線形のない登録 33 件は未表示）"),
      NOT_NAV,
    ],
    popupNotes: [{ text: l3("設計吃水：來源無資料", "Design draught: no data in the source", "設計喫水：出典にデータなし"), when: (p) => p.draught_m == null }],
    sourceOrg: `${VAYLA} — vesiväylät`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.9, loading: loading("水道", "fairways", "航路"),
  },
  {
    key: "fiNavLights", file: "fi_nav_aids.pmtiles", sourceId: "fi-nav-lights", srcMinzoom: 3, srcMaxzoom: 14, color: ORANGE, count: 4_462,
    parts: [point("fi-nav-lights-circle", "lights", 3, mapGetter("type", {
      Merimajakka: "major", Tunnusmajakka: "major", Sektoriloisto: "sector", Suuntaloisto: "sector", Linjamerkki: "leading", Viitta: "floating", Poiju: "floating",
    }), { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.5, radiusByCat: { major: 0.6, sector: 0.45 }, opacity: 1, stroke: 0 } })],
    cats: [
      idc("major", ORANGE, "海上燈塔", "Lighthouse", "灯台", { radius: 7 }),
      idc("sector", MAGENTA, "扇形燈、導向燈", "Sector or directional light", "分弧灯・指向灯", { radius: 4 }),
      idc("leading", "#b8de29", "疊標燈（導線）", "Leading light", "導灯"),
      idc("floating", "#dea6c6", "有燈浮標與立標", "Lit buoy or spar", "灯付きブイ・浮標"),
    ],
    otherColor: "#91862d", otherLabel: l3("輔助燈與其他", "Auxiliary light and other", "補助灯・その他"),
    title: { props: ["name"], fallback: l3("燈標", "Navigation light", "航路標識灯") },
    fields: [
      NAV_TYPE,
      { prop: "character", label: l3("燈質（國際縮寫）", "Light character", "灯質（国際略記）") },
      { prop: "range_nm", label: l3("光達距離", "Nominal range", "光達距離"), kind: "num", digits: 1, unit: l3("浬", "nm", "海里") },
      { prop: "height_m", label: l3("燈高（水面起）", "Height above water", "灯高（水面上）"), kind: "num", digits: 1, unit: "m" },
      { prop: "racon", label: l3("雷達信標", "Radar beacon (racon)", "レーダービーコン"), map: YES_NO },
      ...NAV_FIELDS,
    ],
    legendNotes: [
      l3("有燈的航標 4,462 座，其中海上燈塔 42 座；同一座有兩盞燈時取光達距離較長者（奧蘭不含）", "4,462 lit aids to navigation, 42 of them lighthouses; where a structure has two lights the longer-range one is shown (Åland excluded)", "灯のある航路標識 4,462 基（うち灯台 42 基）。1 基に 2 灯ある場合は光達距離の長い方（オーランド除く）"),
      NOT_NAV,
    ],
    popupNotes: [{ text: l3("光達距離：來源無資料", "Nominal range: no data in the source", "光達距離：出典にデータなし"), when: (p) => p.range_nm == null }, NEAREST],
    sourceOrg: `${VAYLA} — turvalaitteet、loistot`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.9, loading: loading("燈塔與燈標", "lighthouses and lights", "灯台・灯標"),
  },
  {
    key: "fiNavMarks", file: "fi_nav_aids.pmtiles", sourceId: "fi-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 28_978,
    parts: [point("fi-nav-marks-circle", "marks", 4, NAV_MARK_GETTER, { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.4, opacity: 1, stroke: 0 } })],
    cats: [
      idc("port", ORANGE, "左側標（紅）", "Port-hand mark (red)", "左舷標識（赤）"),
      idc("starboard", GREEN, "右側標（綠）", "Starboard-hand mark (green)", "右舷標識（緑）"),
      idc("cardinal", AMBER, "方位標（黃黑）", "Cardinal mark (yellow–black)", "方位標識（黄黒）"),
      idc("leading", MAGENTA, "疊標（導線用）", "Leading mark", "導標"),
      idc("cairn", "#dea6c6", "石堆標（kummeli）", "Cairn or painted mark (kummeli)", "石積み標（kummeli）"),
    ],
    otherColor: GREY, otherLabel: l3("安全水域、特殊、雷達標等", "Safe water, special, radar marks, etc.", "安全水域・特殊・レーダー標識など"),
    title: { props: ["name"], fallback: l3("航標", "Navigation mark", "航路標識") },
    fields: [NAV_TYPE, { prop: "mark", label: l3("標示意義", "Meaning", "標識の意味"), map: NAV_MARK_MAP }, ...NAV_FIELDS],
    legendNotes: [
      l3("無燈的浮標、立標、疊標與石堆標 28,978 座，拉遠只顯示部分點（奧蘭不含）；有燈的在「燈塔與燈標」層", "28,978 unlit buoys, spars, leading marks and cairns, thinned when zoomed out (Åland excluded); lit ones are in the lights layer", "灯のない浮標・立標・導標・石積み標 28,978 基。縮小時は一部のみ表示（オーランド除く）。灯付きは「灯台・灯標」レイヤー"),
      l3("左右側與方位依塗色判讀（IALA A 區：進港時左紅右綠）", "Lateral and cardinal meaning read from the mark's colours (IALA region A: red to port when entering)", "側面・方位の意味は塗色から判読（IALA A 海域：入港時に左が赤、右が緑）"),
      NOT_NAV,
    ],
    popupNotes: [NEAREST],
    sourceOrg: `${VAYLA} — turvalaitteet`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.75, loading: loading("浮標與立標", "buoys and marks", "浮標・立標"),
  },
  {
    key: "fiQuays", file: "fi_quays.pmtiles", sourceId: "fi-quays", srcMinzoom: 4, srcMaxzoom: 14, color: "#dea6c6", count: 635,
    parts: [point("fi-quays-circle", "quays", 4, mapGetter("kind", { waterway: "waterway", road_ferry: "road_ferry", commuter_ferry: "commuter_ferry" }))],
    cats: [
      idc("road_ferry", MAGENTA, "公路渡輪靠岸處", "Road-ferry landing", "道路フェリー着岸場"),
      idc("commuter_ferry", ORANGE, "離島交通船碼頭", "Archipelago commuter-ferry quay", "離島連絡船の桟橋", { radius: 5 }),
      idc("waterway", TEAL, "水道碼頭（國家）", "Waterway quay (state)", "航路の岸壁（国）"),
    ],
    otherColor: GREY, otherLabel: l3("其他（多為市鎮的小船碼頭）", "Other (mostly municipal small-boat quays)", "その他（多くは自治体の小型船桟橋）"),
    title: { props: ["name", "code"], fallback: l3("碼頭", "Quay", "岸壁") },
    fields: [
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      { prop: "maintainer", label: l3("維護者", "Maintainer", "維持管理者"), unlessSameAs: "owner" },
      { prop: "structure", label: l3("構造（原文）", "Structure (original)", "構造（原文）") },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { in_use: l3("使用中", "In use", "供用中"), closed: l3("停止使用", "Traffic discontinued", "使用停止") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("Väylä 構造物登記簿的碼頭 635 處（公路渡輪 157、離島交通船 32、水道 171）；只有登錄在案的公有碼頭，不是全部碼頭", "635 quays in Väylä's structure register (157 road-ferry, 32 commuter-ferry, 171 waterway); registered public quays only, not every quay", "Väylä 構造物台帳の岸壁・桟橋 635 か所（道路フェリー 157、離島連絡船 32、航路 171）。台帳にある公有施設のみ")],
    popupNotes: [NEAREST], sourceOrg: `${VAYLA} — taitorakennerekisteri, laiturit`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, loading: loading("碼頭", "quays", "岸壁・桟橋"),
  },
  {
    key: "fiFerriesOsm", file: "fi_ferry_routes_osm.pmtiles", sourceId: "fi-ferries-osm", srcMinzoom: 3, srcMaxzoom: 14, color: VIOLET, count: 780,
    parts: [
      line("fi-ferries-osm-routes-line", "routes", 3, mapGetter("kind", { cable: "cable", car: "car", foot: "foot", intl: "intl" }), {
        lineWidth: { intl: [1.6, 2.6], car: [1.8, 3], cable: [2.4, 4], foot: [1.4, 2.4], other: [1.2, 2.2] }, dashed: true,
      }),
      point("fi-ferries-osm-terminals-circle", "terminals", 4, constGetter("terminal"), { small: true }),
    ],
    cats: [
      idc("intl", MAGENTA, "國際客輪", "International ferry", "国際フェリー", { parts: ["fi-ferries-osm-routes-line"] }),
      idc("car", AMBER, "可載車渡輪", "Car ferry", "車両航送フェリー", { parts: ["fi-ferries-osm-routes-line"] }),
      idc("cable", ORANGE, "公路渡船（lossi、lautta）", "Road ferry or cable ferry (lossi)", "道路渡船（lossi）", { parts: ["fi-ferries-osm-routes-line"] }),
      idc("foot", TEAL, "只載人", "Passengers only", "旅客のみ", { parts: ["fi-ferries-osm-routes-line"] }),
      idc("terminal", VIOLET, "渡輪碼頭", "Ferry terminal", "フェリー乗り場", { parts: ["fi-ferries-osm-terminals-circle"] }),
    ],
    otherColor: GREY, otherLabel: l3("未標載車或載人", "Vehicle access not tagged", "車両可否の記載なし"),
    dashLabel: null,
    title: { props: ["name", "ref"], fallback: l3("渡輪", "Ferry", "フェリー") },
    fields: [
      OP,
      { prop: "network", label: l3("路網", "Network", "路線網"), unlessSameAs: "operator" },
      { prop: "duration", label: l3("航程（時:分）", "Duration (h:min)", "所要時間（時:分）") },
      { prop: "cars", label: l3("載車", "Vehicles", "車両"), map: YES_NO },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 渡輪航線 394 條與碼頭 386 處（奧蘭境內不含）；國際航線在資料範圍外被截斷，沒有時刻", "394 ferry routes and 386 terminals from OpenStreetMap (routes within Åland excluded); international routes are cut at the extract boundary; no timetables", "OpenStreetMap のフェリー航路 394 本と乗り場 386 か所（オーランド域内除く）。国際航路は抽出範囲の外で途切れる。時刻表なし"),
      OSM_SPARSE,
    ],
    popupNotes: [{ text: l3("營運者：OSM 未標", "Operator: not tagged in OSM", "運営者：OSM に記載なし"), when: (p) => p.operator == null }],
    sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.9, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "fiWaterRestrictions", file: "fi_waterway_restrictions.pmtiles", sourceId: "fi-water-restrictions", srcMinzoom: 3, srcMaxzoom: 13, color: MAGENTA, count: 1_450,
    parts: [fill("fi-water-restrictions-fill", "areas", 3, mapGetter("kind", { speed: "speed", speed_wave: "speed_wave", motor: "motor", wave: "wave", jetski: "jetski" }), { lowZoomHalo: { maxzoom: 9 } })],
    cats: [
      idc("speed", AMBER, "速限", "Speed limit", "速度制限"),
      idc("speed_wave", ORANGE, "速限＋禁止興波", "Speed limit and no wake", "速度制限＋引き波禁止"),
      idc("wave", TEAL, "禁止興波", "No wake", "引き波禁止"),
      idc("motor", MAGENTA, "禁用動力船", "No motor vessels", "動力船禁止"),
      idc("jetski", VIOLET, "禁水上摩托車", "No jet skis", "水上バイク禁止"),
    ],
    otherColor: GREY, otherLabel: l3("禁錨、禁繫泊、其他", "No anchoring, no mooring, other", "錨泊禁止・係留禁止・その他"),
    title: { props: ["name"], fallback: l3("水域限制區", "Waterway restriction", "水域の規制区域") },
    fields: [
      { prop: "rules", label: l3("限制內容", "Restrictions", "規制内容"), map: RULE_MAP },
      { prop: "speed_kmh", label: l3("速限", "Speed limit", "制限速度"), kind: "num", unit: "km/h" },
      { prop: "valid_from", label: l3("生效日", "In force since", "発効日") },
      { prop: "exception", label: l3("例外（原文）", "Exceptions (original)", "例外（原文）") },
      { prop: "info", label: l3("適用期間與說明（原文）", "Period and details (original)", "適用期間・説明（原文）") },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("速限與其他水上限制區 1,450 面（含速限 909、禁用動力船 410），湖泊與海岸都有；部分只在夏季或夜間適用，看彈窗原文", "1,450 speed-limit and other restriction areas on lakes and at sea (909 with speed limits, 410 motor-vessel bans); some apply only in summer or at night — see the popup", "速度制限など水上の規制区域 1,450 面（速度制限 909、動力船禁止 410）。湖と沿岸の両方。夏季や夜間のみの規制もある（ポップアップの原文を参照）"),
      NOT_NAV,
    ],
    popupNotes: [{ text: l3("有速限規定，但來源沒有填速限值", "A speed limit applies but the source gives no value", "速度制限はあるが、出典に数値の記載なし"), when: (p) => str(p.rules).includes("speed") && p.speed_kmh == null }],
    sourceOrg: `${VAYLA} — nopeusrajoitusalueet、muut rajoitusalueet`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.6, loading: loading("水域限制區", "waterway restrictions", "水域の規制区域"),
  },
  {
    key: "fiMaritimeTraffic", file: "fi_maritime_traffic.pmtiles", sourceId: "fi-maritime-traffic", srcMinzoom: 2, srcMaxzoom: 14, color: TEAL, count: 59,
    parts: [
      fill("fi-maritime-traffic-vts-fill", "vts", 2, constGetter("vts"), { fillOpacity: 0.2 }),
      line("fi-maritime-traffic-baseline-line", "baseline", 2, constGetter("baseline"), { lineWidth: { baseline: [1.6, 2.6] }, dashed: true }),
      line("fi-maritime-traffic-vts-line", "vts", 2, constGetter("vts"), { lineWidth: { vts: [1.2, 2] } }),
      point("fi-maritime-traffic-pilot-circle", "pilot", 3, constGetter("pilot")),
    ],
    cats: [
      idc("baseline", "#dea6c6", "領海直線基線", "Straight territorial-sea baseline", "領海の直線基線", { parts: ["fi-maritime-traffic-baseline-line"] }),
      idc("vts", TEAL, "船舶交通服務區（VTS）", "Vessel traffic service area (VTS)", "船舶通航サービス区域（VTS）", { parts: ["fi-maritime-traffic-vts-line", "fi-maritime-traffic-vts-fill"] }),
      idc("pilot", MAGENTA, "引水員登船點", "Pilot boarding place", "水先人乗船地点", { parts: ["fi-maritime-traffic-pilot-circle"], radius: 5 }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("海上交通管理", "Maritime traffic management", "海上交通管理"), fallbackBy: { prop: "kind", map: { baseline: l3("領海直線基線", "Straight territorial-sea baseline", "領海の直線基線") } } },
    fields: [
      { prop: "vhf", label: l3("VHF 頻道", "VHF channel", "VHF チャンネル"), kind: "code" },
      { prop: "identifier", label: l3("識別碼", "Identifier", "識別子"), kind: "code" },
      { prop: "source_date", label: l3("來源日期（年月日）", "Source date (yyyymmdd)", "出典日（年月日）"), kind: "code" },
    ],
    legendNotes: [
      l3("領海直線基線 3 段、船舶交通服務區 9 區、引水員登船點 47 處；領海與經濟海域範圍在「海域界線」層", "3 straight-baseline segments, 9 vessel traffic service areas and 47 pilot boarding places; the territorial sea and EEZ are in the maritime zones layer", "領海の直線基線 3 本、船舶通航サービス区域 9、水先人乗船地点 47。領海と排他的経済水域は「海域境界」レイヤー"),
      NOT_NAV,
    ],
    popupNotes: [], sourceOrg: "Traficom — INSPIRE avoin（StraightTerritorialSeaBaseline、VTSArea、PilotBoardingPlace）", sourceUrl: "https://julkinen.traficom.fi/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.85, loading: loading("海上交通管理", "maritime traffic management", "海上交通管理"),
  },
  {
    key: "fiBusStops", file: "fi_bus_stops.pmtiles", sourceId: "fi-bus-stops", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 88_349,
    parts: [point("fi-bus-stops-circle", "stops", 4, mapGetter("kind", { local: "local", tram: "tram", terminal: "terminal" }), { small: true, lowZoomPoint: { zoom: [7, 12], radius: 0.3, radiusByCat: { terminal: 0.4 }, opacity: 0.85, stroke: 0 } })],
    cats: [
      idc("local", BLUE, "公車站", "Bus stop", "バス停"),
      idc("tram", MAGENTA, "路面電車站", "Tram stop", "路面電車の停留所", { radius: 4 }),
      idc("terminal", AMBER, "轉運站", "Terminal", "ターミナル", { radius: 6 }),
    ],
    title: { props: ["name", "name_sv"], fallback: l3("站牌", "Stop", "停留所") },
    fields: [
      { prop: "stop_id", label: l3("站牌代碼", "Stop code", "停留所コード"), kind: "code" },
      { prop: "shelter", label: l3("候車亭", "Shelter", "上屋"), map: YES_NO },
      { prop: "display", label: l3("電子時刻看板", "Electronic display", "電子時刻表示"), map: YES_NO },
      { prop: "zone", label: l3("票價區", "Fare zone", "運賃ゾーン") },
      { prop: "manager", label: l3("資料維護", "Maintained by", "データ管理"), map: { kunta: l3("市鎮", "Municipality", "自治体"), ely: l3("ELY 中心", "ELY Centre", "ELY センター"), hsl: l3("赫爾辛基區域交通局 HSL", "Helsinki Region Transport HSL", "ヘルシンキ地域交通局 HSL") } },
      ...KU_FIELDS,
    ],
    legendNotes: [
      l3("公車站 87,742、路面電車站 467、轉運站 140，拉遠只顯示部分點；已廢止與沒有站牌的虛擬站不含（奧蘭不含）", "87,742 bus stops, 467 tram stops and 140 terminals, thinned when zoomed out; closed and virtual stops excluded (Åland excluded)", "バス停 87,742・路面電車 467・ターミナル 140。縮小時は一部のみ表示。廃止・仮想停留所は除く（オーランド除く）"),
      DIGIROAD_STOP,
    ],
    popupNotes: [{ text: l3("候車亭：來源無資料", "Shelter: no data in the source", "上屋：出典にデータなし"), when: (p) => p.shelter == null }],
    sourceOrg: `${VAYLA} — Digiroad, joukkoliikenteen pysäkit`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.6, loading: loading("站牌", "bus and tram stops", "停留所"),
  },
  {
    key: "fiTrafficSignals", file: "fi_traffic_signals.pmtiles", sourceId: "fi-traffic-signals", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 8_143,
    parts: [point("fi-traffic-signals-circle", "signals", 4, constGetter("signal"), { small: true })],
    cats: one("signal", AMBER, "交通號誌", "Traffic signal", "交通信号"),
    title: { props: ["ku_name"], fallback: l3("交通號誌", "Traffic signal", "交通信号") },
    fields: [
      { prop: "signal_id", label: l3("Digiroad 編號", "Digiroad ID", "Digiroad 番号"), kind: "code" },
      { prop: "updated", label: l3("資料更新日", "Record updated", "データ更新日") },
      { prop: "mk_name", label: l3("區（maakunta）", "Region", "県（maakunta）") },
    ],
    legendNotes: [
      l3("號誌 8,143 點；同一路口常有多點，不是路口數。只有 89 個市鎮有登錄，沒有點不代表沒有號誌", "8,143 signal points; one junction often has several, so this is not a junction count. Only 89 municipalities have entries; no point does not mean no signals", "信号 8,143 点。1 交差点に複数点あることが多く、交差点数ではない。登録があるのは 89 自治体のみで、点がなくても信号がないとは限らない"),
      DIGIROAD_STOP,
    ],
    popupNotes: [], sourceOrg: `${VAYLA} — Digiroad, liikennevalot`, sourceUrl: VAYLA_URL,
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.85, loading: loading("交通號誌", "traffic signals", "交通信号"),
  },
  {
    key: "fiOutdoorRoutes", file: "fi_outdoor_routes.pmtiles", sourceId: "fi-outdoor-routes", srcMinzoom: 4, srcMaxzoom: 13, color: GREEN, count: 9_058,
    parts: [line("fi-outdoor-routes-line", "routes", 4, mapGetter("kind", {
      ski: "ski", fitness: "walk", walk: "walk", hike: "hike", nature: "hike", bike: "bike", mtb: "bike", snowmobile: "snowmobile", paddle: "paddle",
    }), { lineWidth: { ski: [1, 2.2], walk: [1, 2.2], hike: [1.2, 2.4], bike: [1, 2.2], snowmobile: [1, 2], paddle: [1.2, 2.4], other: [1, 2] } })],
    cats: [
      idc("ski", CYAN, "滑雪道（越野）", "Cross-country ski track", "クロスカントリースキーコース"),
      idc("walk", ORANGE, "健走、慢跑步道", "Jogging and walking route", "ジョギング・散策コース"),
      idc("hike", GREEN, "健行、自然步道", "Hiking route and nature trail", "ハイキング・自然観察路"),
      idc("bike", AMBER, "單車、越野單車路線", "Cycling and mountain-bike route", "サイクリング・MTB ルート"),
      idc("snowmobile", VIOLET, "雪地摩托車道", "Snowmobile route", "スノーモービルルート"),
      idc("paddle", MAGENTA, "划船、水上路線", "Canoe and water route", "カヌー・水上ルート"),
    ],
    otherColor: GREY, otherLabel: l3("多用途、馬、雪橇犬", "Multi-use, horse, sled dog", "多目的・乗馬・犬ぞり"),
    title: { props: ["name"], fallback: l3("戶外路線", "Outdoor route", "野外ルート") },
    fields: [
      { prop: "type_fi", label: l3("類型（芬蘭語）", "Type (Finnish)", "種別（フィンランド語）") },
      { prop: "type_en", label: l3("類型（LIPAS 英文）", "Type (LIPAS)", "種別（LIPAS 英語）") },
      { prop: "length_km", label: l3("長度", "Length", "延長"), kind: "num", digits: 1, unit: "km" },
      { prop: "lit_km", label: l3("有照明長度", "Lit length", "照明区間"), kind: "num", digits: 1, unit: "km" },
      { prop: "free", label: l3("免費使用", "Free of charge", "無料利用"), map: YES_NO },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { active: l3("開放", "In use", "利用可"), "out-of-service-temporarily": l3("暫停使用", "Temporarily out of service", "一時休止") } },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("LIPAS 戶外路線 9,058 條（滑雪 3,121、健走慢跑 2,127、健行自然 1,725、單車 787、雪地摩托車 802）；永久停用與規劃中不含", "9,058 outdoor routes from LIPAS (3,121 ski, 2,127 jogging/walking, 1,725 hiking/nature, 787 cycling, 802 snowmobile); permanently closed and planned routes excluded", "LIPAS の野外ルート 9,058 本（スキー 3,121、ジョギング・散策 2,127、ハイキング・自然 1,725、自転車 787、スノーモービル 802）。恒久休止・計画中は除く")],
    popupNotes: [{ text: l3("長度：來源無資料", "Length: no data in the source", "延長：出典にデータなし"), when: (p) => p.length_km == null }],
    sourceOrg: "Jyväskylän yliopisto — LIPAS API v2", sourceUrl: "https://www.lipas.fi/", license: CCBY4, fetchedAt: FI_FETCHED_AT, opacity: 0.85, loading: loading("戶外路線", "outdoor routes", "野外ルート"),
  },
  {
    key: "fiPostglacialFaults", file: "fi_postglacial_faults.pmtiles", sourceId: "fi-postglacial-faults", srcMinzoom: 3, srcMaxzoom: 13, color: MAGENTA, count: 154,
    parts: [line("fi-postglacial-faults-line", "faults", 3, mapGetter("reliability", { certain: "certain", probable: "probable", possible: "probable" }), { lineWidth: { certain: [2.6, 4], probable: [2.2, 3.4] } })],
    cats: [
      idc("certain", MAGENTA, "幾乎確定", "Almost certain", "ほぼ確実"),
      idc("probable", AMBER, "可能", "Probable or possible", "可能性あり"),
    ],
    title: { props: ["name", "complex"], fallback: l3("冰後期斷層", "Postglacial fault", "後氷期断層") },
    fields: [
      { prop: "length_km", label: l3("線段長度", "Segment length", "区間の長さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "upthrown", label: l3("上升側（方位）", "Upthrown side", "隆起側（方位）"), kind: "code" },
      { prop: "system", label: l3("斷層系統", "Fault system", "断層系") },
      { prop: "gtk_id", label: l3("GTK 編號", "GTK ID", "GTK 番号"), kind: "code" },
      { prop: "reference", label: l3("文獻", "Reference", "文献") },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("冰河退去後錯動過的斷層崖 154 段、共約 236 km，148 段在拉普蘭；不是全部斷層，也不是現在的地震危險度", "154 fault-scarp segments (about 236 km) that moved after deglaciation, 148 of them in Lapland; not all faults and not a present-day seismic-hazard map", "氷河後退後に動いた断層崖 154 区間・約 236 km（うちラップランド 148）。すべての断層ではなく、現在の地震危険度でもない")],
    popupNotes: [], sourceOrg: `${GTK} — postglasiaalisiirrokset`, sourceUrl: GTK_URL,
    license: UNSTATED, fetchedAt: FI_FILL_AT, opacity: 0.95, loading: loading("冰後期斷層", "postglacial faults", "後氷期断層"),
  },
  {
    key: "fiGroundwaterAreas", file: "fi_groundwater_areas.pmtiles", sourceId: "fi-groundwater-areas", srcMinzoom: 4, srcMaxzoom: 13, color: BLUE, count: 4_382,
    parts: [
      fill("fi-groundwater-areas-fill", "areas", 4, mapGetter("class", { 1: "c1", "1E": "c1", 2: "c2", "2E": "c2", E: "e" }), { lowZoomHalo: { maxzoom: 7, width: [1, 1], blur: [0.4, 0.4], opacity: 0.6 } }),
      line("fi-groundwater-areas-recharge-line", "recharge", 8, constGetter("recharge"), { lineWidth: { recharge: [1.6, 2.4] }, dashed: true }),
    ],
    cats: [
      idc("c1", BLUE, "1 級：供水重要", "Class 1: important for water supply", "1 級：給水上重要", { parts: ["fi-groundwater-areas-fill"] }),
      idc("c2", CYAN, "2 級：適合供水", "Class 2: suitable for water supply", "2 級：給水に適する", { parts: ["fi-groundwater-areas-fill"] }),
      idc("e", GREEN, "E 級：地表生態系依賴", "Class E: groundwater-dependent ecosystem", "E 級：地表生態系が依存", { parts: ["fi-groundwater-areas-fill"] }),
      idc("recharge", AMBER, "補注區界（z8 起）", "Recharge area boundary (from z8)", "涵養域の境界（z8 以上）", { parts: ["fi-groundwater-areas-recharge-line"] }),
    ],
    dashLabel: null,
    title: { props: ["name", "code"], fallback: l3("地下水區", "Groundwater area", "地下水域") },
    fields: [
      { prop: "class", label: l3("分級", "Class", "区分"), kind: "code" },
      { prop: "yield_m3d", label: l3("估計補注量", "Estimated recharge", "推定涵養量"), kind: "num", unit: l3("m³／日", "m³/day", "m³／日") },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "chemical", label: l3("化學狀態", "Chemical status", "化学的状態"), map: GOOD_BAD },
      { prop: "quantity", label: l3("水量狀態", "Quantitative status", "量的状態"), map: GOOD_BAD },
      { prop: "risk", label: l3("風險評定", "Risk assessment", "リスク評価"), map: { Ei: l3("無", "None", "なし"), Riskialue: l3("風險區", "At risk", "リスク区域"), Selvityskohde: l3("待查明", "Under investigation", "要調査") } },
      { prop: "code", label: l3("地下水區代碼", "Area code", "地下水域コード"), kind: "code" },
      ...KU_FIELDS,
    ],
    legendNotes: [l3("地下水區 4,382 處（1 級 1,672、2 級 2,615、E 級 95；1E、2E 併入 1、2 級），多在冰河砂礫丘；不是法定取水保護區", "4,382 groundwater areas (class 1: 1,672; class 2: 2,615; class E: 95; 1E and 2E counted in 1 and 2), mostly on glacial sand and gravel ridges; not statutory abstraction protection zones", "地下水域 4,382 か所（1 級 1,672、2 級 2,615、E 級 95。1E・2E は 1・2 級に含む）。多くは氷河性の砂礫丘。法定の取水保護区域ではない")],
    popupNotes: [{ text: l3("估計補注量：來源無資料", "Estimated recharge: no data in the source", "推定涵養量：出典にデータなし"), when: (p) => p.yield_m3d == null }],
    sourceOrg: `${SYKE} — pohjavesialueet`, sourceUrl: SYKE_URL, license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.6, loading: loading("地下水區", "groundwater areas", "地下水域"),
  },
  {
    key: "fiMedicalOsm", file: "fi_medical_osm.pmtiles", sourceId: "fi-medical-osm", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 2_284,
    parts: [point("fi-medical-osm-circle", "facilities", 4, mapGetter("kind", { pharmacy: "pharmacy", clinic: "clinic", doctors: "doctors", dentist: "dentist", hospital: "hospital" }))],
    cats: [
      idc("pharmacy", GREEN, "藥局", "Pharmacy", "薬局"),
      idc("clinic", BLUE, "診所、健康中心", "Clinic or health centre", "診療所・保健センター"),
      idc("doctors", CYAN, "醫師看診處", "Doctor's surgery", "医院"),
      idc("dentist", AMBER, "牙醫", "Dentist", "歯科"),
      idc("hospital", ORANGE, "醫院", "Hospital", "病院", { radius: 5 }),
    ],
    title: { props: ["name", "operator"], fallback: l3("醫療據點", "Medical facility", "医療施設") },
    fields: [OP, ...KU_FIELDS],
    legendNotes: [
      l3("OSM 藥局 781、診所 648、牙醫 408、醫院 314、醫師看診處 133；醫院與「醫療機構」層（GISCO 名冊）有部分重疊", "OSM: 781 pharmacies, 648 clinics, 408 dentists, 314 hospitals, 133 doctors; hospitals partly overlap the GISCO health-facilities layer", "OSM：薬局 781、診療所 648、歯科 408、病院 314、医院 133。病院は GISCO 名簿の「医療機関」レイヤーと一部重複"),
      OSM_NOTE, OSM_SPARSE,
    ],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: FI_FETCHED_AT, loading: loading("藥局與診所", "pharmacies and clinics", "薬局・診療所"),
  },
  {
    key: "fiPowerPlantsOsm", file: "fi_power_plants_osm.pmtiles", sourceId: "fi-power-plants-osm", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 375,
    parts: [point("fi-power-plants-osm-circle", "plants", 4, mapGetter("kind", { hydro: "hydro", biomass: "biomass", waste: "biomass", fossil: "fossil", solar: "solar", nuclear: "nuclear", battery: "battery" }))],
    cats: [
      idc("hydro", BLUE, "水力", "Hydro", "水力"),
      idc("biomass", GREEN, "生質能、廢棄物", "Biomass, waste", "バイオマス・廃棄物"),
      idc("fossil", ORANGE, "化石燃料（油、氣、煤）", "Fossil (oil, gas, coal)", "化石燃料（石油・ガス・石炭）"),
      idc("solar", AMBER, "太陽能", "Solar", "太陽光"),
      idc("nuclear", MAGENTA, "核能", "Nuclear", "原子力", { radius: 8 }),
      idc("battery", CYAN, "電池儲能", "Battery storage", "蓄電池"),
    ],
    otherColor: GREY, otherLabel: l3("燃料未標（多為供熱廠）", "Fuel not tagged (mostly heating plants)", "燃料の記載なし（多くは熱供給施設）"),
    title: { props: ["name", "operator"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      { prop: "capacity_mw", label: l3("發電容量", "Electrical capacity", "発電容量"), kind: "num", digits: 1, unit: "MW" },
      { prop: "heat_mw", label: l3("供熱容量", "Heat capacity", "熱供給容量"), kind: "num", digits: 1, unit: "MW" },
      { prop: "source", label: l3("燃料（原文）", "Source (original)", "燃料（原文）") },
      OP, ...KU_FIELDS,
    ],
    legendNotes: [
      l3("OSM 電廠與供熱廠 375 處（水力 112、生質能與廢棄物 65、化石燃料 51），補大型電廠層沒有的中小型廠；風機另在風機層", "375 power and heating plants from OSM (112 hydro, 65 biomass/waste, 51 fossil), adding small plants missing from the JRC layer; wind turbines are in their own layer", "OSM の発電所・熱供給施設 375 か所（水力 112、バイオマス・廃棄物 65、化石燃料 51）。大型電源レイヤーにない中小規模を補う。風車は別レイヤー"),
      OSM_SPARSE,
    ],
    popupNotes: [{ text: l3("發電容量：OSM 未標", "Electrical capacity: not tagged in OSM", "発電容量：OSM に記載なし"), when: (p) => p.capacity_mw == null }],
    sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.95, loading: loading("電廠", "power plants", "発電所"),
  },
  {
    key: "fiDamsOsm", file: "fi_dams_osm.pmtiles", sourceId: "fi-dams-osm", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 754,
    parts: [point("fi-dams-osm-circle", "dams", 4, mapGetter("kind", { dam: "dam", weir: "weir" }))],
    cats: [
      idc("dam", ORANGE, "壩", "Dam", "ダム"),
      idc("weir", CYAN, "堰", "Weir", "堰"),
    ],
    title: { props: ["name"], fallback: l3("壩或堰", "Dam or weir", "ダム・堰"), fallbackBy: { prop: "kind", map: { dam: l3("壩（無名稱）", "Dam (unnamed)", "ダム（名称なし）"), weir: l3("堰（無名稱）", "Weir (unnamed)", "堰（名称なし）") } } },
    fields: [OP, { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", digits: 1, unit: "m" }, ...KU_FIELDS],
    legendNotes: [l3("OSM 壩 458 處、堰 296 處，多數沒有名稱；官方水壩安全名冊未開放", "458 dams and 296 weirs from OSM, most without a name; the official dam-safety register is not open", "OSM のダム 458・堰 296 か所。多くは名称なし。公式のダム安全台帳は非公開"), OSM_SPARSE],
    popupNotes: [{ text: l3("高度：OSM 未標", "Height: not tagged in OSM", "高さ：OSM に記載なし"), when: (p) => p.height_m == null }],
    sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: FI_FETCHED_AT, opacity: 0.9, loading: loading("壩與堰", "dams and weirs", "ダム・堰"),
  },
  // ── 市鎮統計：四層共用 fi_municipal_stats.pmtiles ──
  {
    key: "fiUnemployment", file: "fi_municipal_stats.pmtiles", sourceId: "fi-unemployment", srcMinzoom: 3, srcMaxzoom: 11, color: POP_COLORS[3], count: 292,
    parts: [fill("fi-unemployment-fill", "kunta", 3, bandGetter("unemployment_pct", [7, 9, 11, 13, 15], BANDS6))],
    cats: statCats(["<7%", "7–8.9%", "9–10.9%", "11–12.9%", "13–14.9%", "≥15%"]), legendTitleNote: l3("失業求職者占勞動力（%）", "Unemployed jobseekers, % of labour force", "失業求職者の労働力比（%）"),
    title: { props: ["ku_name"], fallback: l3("失業率", "Unemployment", "失業率") },
    fields: [PCT("unemployment_pct", "失業率（2026 年 10 月底）", "Unemployment (end of October 2026)", "失業率（2026 年 10 月末）"), { prop: "unemployed", label: l3("失業求職者", "Unemployed jobseekers", "失業求職者"), kind: "num" }, MK],
    legendNotes: [l3("292 市鎮月底失業求職者占勞動力比例（2026 年 10 月）；登記求職口徑，數字高於勞動力調查的失業率", "Unemployed jobseekers at month-end as a share of the labour force, 292 municipalities (October 2026); register-based, so higher than the Labour Force Survey rate", "292 自治体の月末失業求職者の労働力比（2026 年 10 月）。登録求職者ベースのため、労働力調査の失業率より高い")],
    popupNotes: [NO_STAT("unemployment_pct", "失業率", "Unemployment", "失業率")], sourceOrg: "KEHA-keskus／Tilastokeskus — StatFin 12tf", sourceUrl: "https://pxdata.stat.fi/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.75, loading: loading("失業率", "unemployment", "失業率"),
  },
  {
    key: "fiHousingPrice", file: "fi_municipal_stats.pmtiles", sourceId: "fi-housing-price", srcMinzoom: 3, srcMaxzoom: 11, color: POP_COLORS[4], count: 292,
    parts: [fill("fi-housing-price-fill", "kunta", 3, bandGetter("price_m2", [700, 1000, 1300, 1700, 2300], BANDS6))],
    cats: statCats(["<700 €", "700–999", "1,000–1,299", "1,300–1,699", "1,700–2,299", "≥2,300 €"]), legendTitleNote: l3("中古住宅每 m² 均價（€）", "Average price per m², existing dwellings (€)", "中古住宅の m² 単価（€）"),
    title: { props: ["ku_name"], fallback: l3("住宅均價", "Housing price", "住宅価格") },
    fields: [
      { prop: "price_m2", label: l3("每 m² 均價（2025）", "Price per m² (2025)", "m² 単価（2025）"), kind: "num", unit: "€" },
      { prop: "sales", label: l3("成交件數（2025）", "Sales (2025)", "成約件数（2025）"), kind: "num" }, MK,
    ],
    legendNotes: [
      l3("住宅公司股份制中古住宅的 2025 年均價，220 市鎮有值；成交太少的 72 市鎮不公布，標灰色（不是 0）", "2025 average price of existing dwellings in housing companies; 220 municipalities have a value, 72 with too few sales are not published and shown in grey (not zero)", "住宅会社形態の中古住宅の 2025 年平均価格。220 自治体に値があり、成約が少ない 72 自治体は非公表のため灰色（0 ではない）"),
      l3("只含公寓與連棟等住宅公司物件，不含獨棟自有住宅；來源用 2015 區劃，其後合併的市鎮只反映合併前範圍", "Flats and terraced houses in housing companies only, not detached houses; the source uses the 2015 division, so later mergers reflect the pre-merger area", "集合住宅・長屋など住宅会社物件のみで戸建ては含まない。出典は 2015 年区画のため、その後の合併自治体は合併前の範囲"),
    ],
    popupNotes: [NO_STAT("price_m2", "每 m² 均價", "Price per m²", "m² 単価")], sourceOrg: "Tilastokeskus — StatFin 13mx", sourceUrl: "https://pxdata.stat.fi/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.75, loading: loading("住宅均價", "housing prices", "住宅価格"),
  },
  {
    key: "fiNetMigration", file: "fi_municipal_stats.pmtiles", sourceId: "fi-net-migration", srcMinzoom: 3, srcMaxzoom: 11, color: BLUE, count: 292,
    parts: [fill("fi-net-migration-fill", "kunta", 3, bandGetter("migration_pm", [-10, -5, 0, 5, 10], BANDS6))],
    cats: [
      idc("p0", "#ef4614", "流出 >10‰", "Net loss >10‰", "転出超過 >10‰"),
      idc("p1", "#f9895f", "流出 5–10‰", "Net loss 5–10‰", "転出超過 5–10‰"),
      idc("p2", "#fcd2c0", "流出 <5‰", "Net loss <5‰", "転出超過 <5‰"),
      idc("p3", "#c3dbff", "持平、流入 <5‰", "Even, or net gain <5‰", "均衡・転入超過 <5‰"),
      idc("p4", "#75adff", "流入 5–10‰", "Net gain 5–10‰", "転入超過 5–10‰"),
      idc("p5", "#2d82ff", "流入 ≥10‰", "Net gain ≥10‰", "転入超過 ≥10‰"),
      STAT_NODATA,
    ],
    legendTitleNote: l3("每千人淨遷移（國內＋國外）", "Net migration per 1,000 people (domestic and international)", "人口千人あたり純移動（国内＋国外）"),
    title: { props: ["ku_name"], fallback: l3("淨遷移", "Net migration", "純移動") },
    fields: [
      { prop: "migration_pm", label: l3("淨遷移率（2025）", "Net migration rate (2025)", "純移動率（2025）"), kind: "num", digits: 1, unit: "‰" },
      { prop: "migration_domestic_pm", label: l3("其中國內", "Domestic", "うち国内"), kind: "num", digits: 1, unit: "‰" },
      { prop: "migration_abroad_pm", label: l3("其中國外", "International", "うち国外"), kind: "num", digits: 1, unit: "‰" },
      { prop: "migration", label: l3("淨遷移人數", "Net migration (people)", "純移動数"), kind: "num" }, MK,
    ],
    legendNotes: [l3("2025 年每千人淨遷移，290 市鎮有值（Lestijärvi、Kannonkoski 來源缺值）；小市鎮人口少，數字起伏大", "Net migration per 1,000 people in 2025; 290 municipalities have a value (missing for Lestijärvi and Kannonkoski); figures swing widely in small municipalities", "2025 年の人口千人あたり純移動。290 自治体に値あり（Lestijärvi・Kannonkoski は出典に欠測）。小規模自治体は変動が大きい")],
    popupNotes: [NO_STAT("migration_pm", "淨遷移率", "Net migration rate", "純移動率")], sourceOrg: "Tilastokeskus — Kuntien avainluvut 142h", sourceUrl: "https://pxdata.stat.fi/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.75, loading: loading("淨遷移", "net migration", "純移動"),
  },
  {
    key: "fiVacantDwellings", file: "fi_municipal_stats.pmtiles", sourceId: "fi-vacant-dwellings", srcMinzoom: 3, srcMaxzoom: 11, color: POP_COLORS[2], count: 292,
    parts: [fill("fi-vacant-dwellings-fill", "kunta", 3, bandGetter("vacant_pct", [10, 14, 18, 22, 26], BANDS6))],
    cats: statCats(["<10%", "10–13.9%", "14–17.9%", "18–21.9%", "22–25.9%", "≥26%"]), legendTitleNote: l3("沒有人常住的住宅占比（%）", "Dwellings without permanent residents (%)", "常住者のいない住宅の割合（%）"),
    title: { props: ["ku_name"], fallback: l3("非常住住宅", "Dwellings without permanent residents", "常住者のいない住宅") },
    fields: [PCT("vacant_pct", "非常住住宅占比（2025）", "Share without permanent residents (2025)", "常住者のいない住宅の割合（2025）"), { prop: "vacant", label: l3("戶數", "Dwellings", "戸数"), kind: "num" }, MK],
    legendNotes: [l3("292 市鎮沒有人設籍常住的住宅占比（2025）；包含空屋與當第二住宅使用者，夏季小屋（kesämökki）不算住宅、不在內", "Share of dwellings with no permanent resident, 292 municipalities (2025); includes empty and second homes, but not summer cottages (kesämökki), which are not counted as dwellings", "292 自治体の常住者のいない住宅の割合（2025）。空き家とセカンドハウスを含む。夏の別荘（kesämökki）は住宅に数えず対象外")],
    popupNotes: [NO_STAT("vacant_pct", "非常住住宅占比", "Share without permanent residents", "常住者のいない住宅の割合")], sourceOrg: "Tilastokeskus — Kuntien avainluvut 142h", sourceUrl: "https://pxdata.stat.fi/",
    license: CCBY4, fetchedAt: FI_FILL_AT, opacity: 0.75, loading: loading("非常住住宅", "dwellings without permanent residents", "常住者のいない住宅"),
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const fiCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const FI_SPEC_BY_KEY: Readonly<Record<FiDataKey, FiLayerSpec>> = Object.fromEntries(FI_DATA_SPECS.map((s) => [s.key, s])) as Record<FiDataKey, FiLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 芬蘭各層來源表；sourceInfo.ts 展開進國家包。 */
export const FI_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(FI_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
