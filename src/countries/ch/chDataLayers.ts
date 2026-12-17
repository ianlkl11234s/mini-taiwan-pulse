/**
 * 瑞士第 0–5、11 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：26 Kantone、2,110 Gemeinden（swissBOUNDARIES3D 2026-01）；列支敦斯登、Büsingen（DE）、Campione d'Italia（IT）不含。
 * Gemeinde 歸屬一律以 swissBOUNDARIES3D Gemeinde 面空間判定；境外的點丟棄。
 * 2026-12-14 補洞：同概念次要來源 25 層（港口航運、路線、觀光、災害事件等），排在原 39 層之後。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/switzerland_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（德／法／義），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { ChDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface ChLayerSpec extends PhLayerSpec<ChDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
/** 依來源值對照到類別 id（未列者＝`fallback`）。 */
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback = "other"): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`瑞士${zh}載入中`, `Loading Switzerland ${en}`, `スイスの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [cat(id, [id], color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同荷蘭、愛沙尼亞規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const CH_FETCHED_AT = "2026-12-01";
export const CH_SCOPE_NOTE = l3("範圍：瑞士 26 州（Kanton）、2,110 市鎮（Gemeinde）；列支敦斯登與 Büsingen、Campione 兩個外國飛地不含", "Scope: Switzerland, 26 cantons and 2,110 municipalities (Gemeinden); Liechtenstein and the Büsingen and Campione enclaves not included", "範囲：スイス 26 州（Kanton）・2,110 基礎自治体（Gemeinde）。リヒテンシュタインと飛び地 Büsingen・Campione は含まない");
export const CH_NOT_COVERED_COLOR = "#6b7280";
const OGD_BY_L = l3("Opendata BY（可商用，須標出處）", "Opendata BY (commercial use allowed, attribution required)", "Opendata BY（商用可、出典表示必須）");
const OGD_OPEN_L = l3("Opendata OPEN（自由使用）", "Opendata OPEN (free use)", "Opendata OPEN（自由利用）");
const SWISSTOPO_L = l3("swisstopo OGD（免費可商用，標 © swisstopo）", "swisstopo OGD (free, commercial use allowed, © swisstopo)", "swisstopo OGD（無料・商用可、© swisstopo）");
const CC_BY_L = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const GDI_L = l3("各州 opendata 條款（geodienste.ch；部分州商用須許可）", "Cantonal open-data terms (geodienste.ch; some cantons require permission for commercial use)", "各州のオープンデータ条件（geodienste.ch。一部の州は商用に許可が必要）");
const OSM_ORG = "OpenStreetMap contributors（Geofabrik switzerland-latest, 2026-12-01）";
const OSM_URL = "https://www.openstreetmap.org/copyright";
const OSM_NOTE = l3("OpenStreetMap 志工繪製，覆蓋率依社群，不是官方名冊；電話、email、門牌不輸出", "Mapped by OpenStreetMap volunteers; coverage varies and this is not an official register; phone, email and street addresses omitted", "OpenStreetMap のボランティア作成。網羅性は地域差があり公式名簿ではない。電話・メール・番地は出力しない");
const GEOADMIN_URL = "https://data.geo.admin.ch/";
const GEODIENSTE_URL = "https://geodienste.ch/";

const GD_FIELDS: readonly PhField[] = [
  { prop: "gd_name", label: l3("市鎮（Gemeinde）", "Municipality (Gemeinde)", "基礎自治体（Gemeinde）") },
  { prop: "kt_name", label: l3("州（Kanton）", "Canton (Kanton)", "州（Kanton）") },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（湖面、邊界），市鎮取最近者", "Point lies outside municipal polygons (lake, border); nearest used", "点が自治体境界の外（湖面・国境）にあり、最寄りを採用"), when: (p) => str(p.gd_method) === "nearest" };
const NAME_OP: readonly PhField[] = [
  { prop: "operator", label: l3("營運者", "Operator", "運営者"), unlessSameAs: "name" },
];
const OBJ_NO: PhField = { prop: "obj_no", label: l3("清冊編號", "Inventory number", "目録番号"), kind: "code" };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界", "National boundary", "国境", { parts: ["ch-admin-country-line"] }),
  cat("kanton", ["kanton"], "#94a3b8", "州界（26）", "Canton boundary (26)", "州境（26）", { parts: ["ch-admin-kanton-line", "ch-admin-kanton-fill"] }),
  cat("bezirk", ["bezirk"], "#64748b", "區界（Bezirk 135，放大後顯示）", "District boundary (Bezirk, 135, shown when zoomed in)", "郡境（Bezirk 135、拡大時に表示）", { parts: ["ch-admin-bezirk-line"] }),
  cat("gemeinde", ["gemeinde"], "#475569", "市鎮界（2,110，放大後顯示）", "Municipal boundary (2,110, shown when zoomed in)", "自治体境界（2,110、拡大時に表示）", { parts: ["ch-admin-gemeinde-line", "ch-admin-gemeinde-fill"] }),
];
export const CH_DENSITY_BREAKS = [50, 100, 250, 500, 1500] as const;
/** 序列色（暗底越亮越多）。 */
const DENSITY_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#f1605d", "#feb078", "#fcfdbf"] as const;
const dens = ["to-number", ["get", "density_per_km2"]];
const densityGetter: PhCatGetter = {
  expr: ["case", ["!=", ["typeof", ["get", "density_per_km2"]], "number"], "nodata", ["<", dens, 50], "d0", ["<", dens, 100], "d1", ["<", dens, 250], "d2", ["<", dens, 500], "d3", ["<", dens, 1500], "d4", "d5"],
  js: (p) => {
    const v = p.density_per_km2;
    if (typeof v !== "number" || !Number.isFinite(v)) return "nodata";
    return v < 50 ? "d0" : v < 100 ? "d1" : v < 250 ? "d2" : v < 500 ? "d3" : v < 1500 ? "d4" : "d5";
  },
};
const DENSITY_CATS: readonly PhCat[] = [
  idc("d0", DENSITY_COLORS[0], "<50 人／km²", "<50 people/km²", "<50 人／km²"),
  idc("d1", DENSITY_COLORS[1], "50–100", "50–100", "50–100"),
  idc("d2", DENSITY_COLORS[2], "100–250", "100–250", "100–250"),
  idc("d3", DENSITY_COLORS[3], "250–500", "250–500", "250–500"),
  idc("d4", DENSITY_COLORS[4], "500–1,500", "500–1,500", "500–1,500"),
  idc("d5", DENSITY_COLORS[5], "≥1,500", "≥1,500", "≥1,500"),
  idc("nodata", CH_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];

// ═════════════════════════ 交通 ═════════════════════════

const TRANSIT_CATS: readonly PhCat[] = [
  cat("train", ["train"], ORANGE, "火車站", "Railway station", "鉄道駅", { radius: 5 }),
  cat("tram", ["tram", "metro"], AMBER, "電車、地鐵站", "Tram / metro stop", "路面電車・地下鉄", { radius: 4 }),
  cat("ship", ["ship"], CYAN, "船站", "Boat landing", "船着場", { radius: 5 }),
  cat("cableway", ["cableway", "funicular", "rack_railway"], VIOLET, "纜車、索道、齒軌", "Cableway / funicular / rack railway", "ロープウェイ・ケーブルカー・登山鉄道", { radius: 5 }),
  cat("bus", ["bus"], BLUE, "公車站", "Bus stop", "バス停"),
  cat("other", ["other", ""], GREY, "其他", "Other", "その他"),
];
const TRANSIT_MODE: Record<string, L3> = {
  bus: l3("公車", "Bus", "バス"), train: l3("火車", "Train", "鉄道"), tram: l3("電車", "Tram", "路面電車"), metro: l3("地鐵", "Metro", "地下鉄"),
  ship: l3("船", "Boat", "船"), cableway: l3("纜車、索道", "Cableway", "ロープウェイ"), funicular: l3("纜索鐵道", "Funicular", "ケーブルカー"), rack_railway: l3("齒軌鐵道", "Rack railway", "ラック式鉄道"), other: l3("其他", "Other", "その他"),
};
const AIRPORT_MAP = {
  "Aerodrome, available for public use": "public", "Civil and military, joint, available for public use": "public",
  "Civil and military, joint; Paved runway": "military", "Military; Paved runway": "military",
  "Airfield (private); Paved runway": "airfield", "Airfield (private); Unpaved runway": "airfield", "Wateraerodrome; Unpaved runway": "airfield",
  Heliport: "heliport",
} as const;
const GAUGE: Record<string, L3> = {
  mm1435: l3("標準軌 1,435 mm", "Standard gauge 1,435 mm", "標準軌 1,435 mm"), mm1000: l3("米軌 1,000 mm", "Metre gauge 1,000 mm", "メーターゲージ 1,000 mm"),
  mm800: l3("800 mm", "800 mm", "800 mm"), mm1200: l3("1,200 mm", "1,200 mm", "1,200 mm"), mm600: l3("600 mm", "600 mm", "600 mm"), mm1000_1435: l3("米軌＋標準軌（三軌）", "Metre + standard (dual gauge)", "メーター＋標準（三線軌）"),
};
const ELECTRIC: Record<string, L3> = {
  Wechselstrom_16_7Hz: l3("交流 15 kV 16.7 Hz", "AC 15 kV 16.7 Hz", "交流 15 kV 16.7 Hz"), Gleichstrom: l3("直流", "DC", "直流"), nicht_elektrifiziert: l3("非電化", "Not electrified", "非電化"),
  Wechselstrom_50Hz: l3("交流 50 Hz", "AC 50 Hz", "交流 50 Hz"), Drehstrom: l3("三相交流", "Three-phase AC", "三相交流"),
};

// ═════════════════════════ 能源 ═════════════════════════

const PLANT_CATS: readonly PhCat[] = [
  cat("hydro_wasta", ["Laufkraftwerk", "Speicherkraftwerk", "Pumpspeicherkraftwerk", "reines Umwälzwerk"], BLUE, "水力（WASTA 水電統計）", "Hydro (WASTA statistics)", "水力（WASTA 統計）", { parts: ["ch-power-plants-hydro-circle"] }),
  cat("Photovoltaic", ["Photovoltaic"], AMBER, "太陽光電", "Solar PV", "太陽光", { parts: ["ch-power-plants-circle"] }),
  cat("Wind energy", ["Wind energy"], CYAN, "風力", "Wind", "風力", { parts: ["ch-power-plants-circle"] }),
  cat("Biomass", ["Biomass", "Waste"], GREEN, "生質、垃圾", "Biomass / waste", "バイオマス・廃棄物", { parts: ["ch-power-plants-circle"] }),
  cat("Natural gas", ["Natural gas"], ORANGE, "天然氣", "Natural gas", "天然ガス", { parts: ["ch-power-plants-circle"] }),
  cat("Nuclear energy", ["Nuclear energy"], MAGENTA, "核能", "Nuclear", "原子力", { parts: ["ch-power-plants-circle"], radius: 7 }),
  cat("Hydroelectric power", ["Hydroelectric power"], VIOLET, "水力（HKN 登記，與 WASTA 部分重疊）", "Hydro (HKN register, partly overlaps WASTA)", "水力（HKN 登録、WASTA と一部重複）", { parts: ["ch-power-plants-circle"] }),
];
const HYDRO_TYPE: Record<string, L3> = {
  Laufkraftwerk: l3("川流式", "Run-of-river", "流れ込み式"), Speicherkraftwerk: l3("水庫式", "Storage", "貯水池式"),
  Pumpspeicherkraftwerk: l3("抽蓄式", "Pumped storage", "揚水式"), "reines Umwälzwerk": l3("純抽蓄", "Pure pumped storage", "純揚水"),
};
const voltKv = ["to-number", ["get", "voltage_kv"]];
const gridGetter: PhCatGetter = {
  expr: ["case", ["!=", ["typeof", ["get", "voltage_kv"]], "number"], "unk", [">=", voltKv, 220], "ehv", [">=", voltKv, 100], "hv", "mv"],
  js: (p) => (typeof p.voltage_kv !== "number" ? "unk" : p.voltage_kv >= 220 ? "ehv" : p.voltage_kv >= 100 ? "hv" : "mv"),
};
const GRID_CATS: readonly PhCat[] = [
  idc("ehv", MAGENTA, "220–380 kV", "220–380 kV", "220–380 kV", { parts: ["ch-power-grid-line", "ch-power-grid-cable-line"] }),
  idc("hv", ORANGE, "110–150 kV", "110–150 kV", "110–150 kV", { parts: ["ch-power-grid-line", "ch-power-grid-cable-line"] }),
  idc("mv", AMBER, "36–66 kV", "36–66 kV", "36–66 kV", { parts: ["ch-power-grid-line", "ch-power-grid-cable-line"] }),
  idc("unk", GREY, "其他電壓（Andere）", "Other voltage (Andere)", "その他の電圧（Andere）", { parts: ["ch-power-grid-line", "ch-power-grid-cable-line"] }),
  idc("station", CYAN, "變電所、開閉所（放大後顯示）", "Substation / switching station (when zoomed in)", "変電所・開閉所（拡大時に表示）", { parts: ["ch-power-grid-stations-circle"] }),
];
const RENEW_CATS: readonly PhCat[] = [
  cat("wind", ["wind"], CYAN, "風機", "Wind turbine", "風車"),
  cat("alpine_pv", ["alpine_pv"], AMBER, "高山大型光電（Solarexpress）", "Alpine solar (Solarexpress)", "高山大規模太陽光（Solarexpress）", { radius: 5 }),
  cat("biogas", ["biogas"], GREEN, "生質氣設施", "Biogas plant", "バイオガス施設"),
];

// ═════════════════════════ 災害 ═════════════════════════

const QUAKE_CATS: readonly PhCat[] = [
  idc("earthquake", MAGENTA, "天然地震", "Earthquake", "自然地震"),
  idc("induced", AMBER, "誘發地震", "Induced event", "誘発地震"),
  idc("blast", GREY, "爆破、採石", "Explosion / quarry blast", "発破・採石"),
  idc("other", VIOLET, "其他（山崩、音爆、隕石等）", "Other (landslide, sonic boom, meteorite…)", "その他（地すべり・ソニックブーム・隕石など）"),
];
const QUAKE_MAP = { earthquake: "earthquake", "induced or triggered event": "induced", explosion: "blast", "quarry blast": "blast" } as const;
const QUAKE_TYPE: Record<string, L3> = {
  earthquake: l3("天然地震", "Earthquake", "自然地震"), "induced or triggered event": l3("誘發地震", "Induced event", "誘発地震"), explosion: l3("爆炸", "Explosion", "爆発"),
  "quarry blast": l3("採石爆破", "Quarry blast", "採石発破"), landslide: l3("山崩", "Landslide", "地すべり"), rockslide: l3("岩崩", "Rockslide", "岩盤崩落"),
  "sonic boom": l3("音爆", "Sonic boom", "ソニックブーム"), "atmospheric event": l3("大氣事件", "Atmospheric event", "大気現象"), meteorite: l3("隕石", "Meteorite", "隕石"), "other event": l3("其他", "Other", "その他"),
};
const SEISMIC_CATS: readonly PhCat[] = [
  cat("Z1a", ["Z1a"], "#fde68a", "地震分區 Z1a（最低）", "Seismic zone Z1a (lowest)", "地震区分 Z1a（最低）", { parts: ["ch-seismic-zones-fill"] }),
  cat("Z1b", ["Z1b"], AMBER, "地震分區 Z1b", "Seismic zone Z1b", "地震区分 Z1b", { parts: ["ch-seismic-zones-fill"] }),
  cat("Z2", ["Z2"], ORANGE, "地震分區 Z2", "Seismic zone Z2", "地震区分 Z2", { parts: ["ch-seismic-zones-fill"] }),
  cat("Z3a", ["Z3a"], "#dc2626", "地震分區 Z3a", "Seismic zone Z3a", "地震区分 Z3a", { parts: ["ch-seismic-zones-fill"] }),
  cat("Z3b", ["Z3b"], "#991b1b", "地震分區 Z3b（最高，Valais）", "Seismic zone Z3b (highest, Valais)", "地震区分 Z3b（最高、Valais）", { parts: ["ch-seismic-zones-fill"] }),
  cat("A", ["A"], TEAL, "地盤 A（岩盤，放大後顯示）", "Ground class A (rock, shown when zoomed in)", "地盤 A（岩盤、拡大時に表示）", { parts: ["ch-seismic-ground-fill"] }),
  cat("B", ["B"], CYAN, "地盤 B", "Ground class B", "地盤 B", { parts: ["ch-seismic-ground-fill"] }),
  cat("C", ["C"], BLUE, "地盤 C", "Ground class C", "地盤 C", { parts: ["ch-seismic-ground-fill"] }),
  cat("D", ["D"], VIOLET, "地盤 D", "Ground class D", "地盤 D", { parts: ["ch-seismic-ground-fill"] }),
  cat("E", ["E"], AMBER, "地盤 E", "Ground class E", "地盤 E", { parts: ["ch-seismic-ground-fill"] }),
  cat("F", ["F"], ORANGE, "地盤 F（軟弱、需個別評估）", "Ground class F (special study needed)", "地盤 F（特別な検討が必要）", { parts: ["ch-seismic-ground-fill"] }),
];
const HAZARD_CATS: readonly PhCat[] = [
  cat("rockfall", ["rockfall"], ORANGE, "落石", "Rockfall", "落石"),
  cat("shallow_landslide", ["shallow_landslide"], AMBER, "淺層崩塌", "Shallow landslide", "表層崩壊"),
  cat("debris_flow", ["debris_flow"], MAGENTA, "土石流", "Debris flow", "土石流"),
  cat("avalanche", ["avalanche"], CYAN, "雪崩", "Avalanche", "雪崩"),
  cat("bank_erosion", ["bank_erosion"], BLUE, "河岸侵蝕、溢淹（Übersarung）", "Bank erosion / overbank sedimentation", "河岸侵食・氾濫堆積"),
];
const AVAL_CATS: readonly PhCat[] = [
  idc("tour", ORANGE, "登山健行（tour）", "Backcountry tour", "山岳ツアー"),
  idc("offpiste", AMBER, "滑雪場外（off-piste）", "Off-piste", "コース外滑走"),
  idc("corridor", CYAN, "交通路線", "Transport corridor", "交通路"),
  idc("building", MAGENTA, "建物", "Building", "建物"),
  idc("other", GREY, "其他、複合", "Other / combined", "その他・複合"),
];
const AVAL_MAP = { tour: "tour", offpiste: "offpiste", "transportation.corridor": "corridor", building: "building" } as const;
const IMIS_CATS: readonly PhCat[] = [
  cat("SNOW_FLAT", ["SNOW_FLAT"], CYAN, "雪況站（平坦地）", "Snow station (flat)", "積雪観測所（平地）"),
  cat("WIND", ["WIND"], VIOLET, "風站", "Wind station", "風観測所"),
  cat("SNOW_SLOPE", ["SNOW_SLOPE"], BLUE, "雪況站（坡地）", "Snow station (slope)", "積雪観測所（斜面）"),
  cat("FLOWCAPT", ["FLOWCAPT"], AMBER, "吹雪量測（FlowCapt）", "Snow drift (FlowCapt)", "吹雪計（FlowCapt）"),
];
const NUCLEAR_CATS: readonly PhCat[] = [
  cat("Operation", ["Operation"], MAGENTA, "核電廠（運轉中）", "Nuclear plant (operating)", "原発（運転中）", { parts: ["ch-nuclear-plants-circle"], radius: 7 }),
  cat("Decommissioning", ["Decommissioning"], GREY, "核電廠（除役中）", "Nuclear plant (decommissioning)", "原発（廃止措置中）", { parts: ["ch-nuclear-plants-circle"], radius: 7 }),
  cat("Zone_1", ["Zone_1"], ORANGE, "緊急計畫區 1（約 3–5 km）", "Emergency planning zone 1 (≈3–5 km)", "緊急防護計画区域 1（約 3–5 km）", { parts: ["ch-nuclear-zones-fill"] }),
  cat("Zone_2", ["Zone_2"], AMBER, "緊急計畫區 2（約 20 km）", "Emergency planning zone 2 (≈20 km)", "緊急防護計画区域 2（約 20 km）", { parts: ["ch-nuclear-zones-fill"] }),
  cat("Zone_PSI_ZWILAG", ["Zone_PSI_ZWILAG"], VIOLET, "PSI／ZWILAG 研究與中期貯存區", "PSI / ZWILAG research and interim storage zone", "PSI／ZWILAG 研究・中間貯蔵区域", { parts: ["ch-nuclear-zones-fill"] }),
];
const MAJOR_CATS: readonly PhCat[] = [
  cat("pipeline", ["pipeline"], ORANGE, "高壓輸氣管線諮詢帶", "High-pressure pipeline consultation zone", "高圧パイプライン協議区域"),
  cat("rail", ["rail"], AMBER, "鐵路危險品運輸諮詢帶", "Railway (dangerous goods) consultation zone", "鉄道（危険物輸送）協議区域"),
  cat("airport", ["airport"], CYAN, "民航機場", "Civil airport", "民間空港"),
];

// ═════════════════════════ 水環境 ═════════════════════════

const RIVER_CATS: readonly PhCat[] = [
  cat("Fluss", ["Fluss"], BLUE, "河川", "River", "河川", { parts: ["ch-rivers-line"] }),
  cat("Fluss_U", ["Fluss_U"], CYAN, "地下、暗渠段（虛線，放大後顯示）", "Underground / culverted (dashed, shown when zoomed in)", "地下・暗渠区間（破線、拡大時に表示）", { parts: ["ch-rivers-underground-line"] }),
  cat("Seeachse", ["Seeachse"], GREY, "湖中流路軸線", "Flow axis through lakes", "湖内の流路軸", { parts: ["ch-rivers-line"] }),
  cat("See", ["See"], "#1e40af", "湖泊", "Lake", "湖", { parts: ["ch-lakes-fill"] }),
  cat("Stausee", ["Stausee"], TEAL, "水庫", "Reservoir", "貯水池", { parts: ["ch-lakes-fill"] }),
];
const HYDRO_ST_CATS: readonly PhCat[] = [
  cat("water_quality", ["water_quality"], BLUE, "水質測站（NAWA 等）", "Water quality station (NAWA etc.)", "水質観測所（NAWA 等）"),
  cat("temperature", ["temperature"], ORANGE, "水溫測站", "Water temperature station", "水温観測所", { radius: 5 }),
];
const DAM_CATS: readonly PhCat[] = [
  idc("hydro", BLUE, "水力發電", "Hydropower", "水力発電"),
  idc("flood", ORANGE, "防洪", "Flood control", "治水"),
  idc("other", GREY, "其他（遊憩、供水等）", "Other (recreation, water supply…)", "その他（レクリエーション・給水など）"),
];
const DAM_MAP = { hydroelectricity: "hydro", "flood control": "flood" } as const;
const DAM_TYPE: Record<string, L3> = {
  "gravity dam": l3("重力壩", "Gravity dam", "重力式ダム"), "earthfill dam": l3("土石壩", "Earthfill dam", "アースダム"), "arch dam": l3("拱壩", "Arch dam", "アーチダム"),
  barrage: l3("攔河堰", "Barrage", "堰"), "arch-gravity dam": l3("重力拱壩", "Arch-gravity dam", "重力式アーチダム"), "rockfill dam": l3("堆石壩", "Rockfill dam", "ロックフィルダム"),
  "multiple arch dam": l3("連拱壩", "Multiple arch dam", "マルチプルアーチダム"), "buttress dam": l3("支墩壩", "Buttress dam", "バットレスダム"),
};
const GW_CATS: readonly PhCat[] = [
  cat("S1", ["S1"], MAGENTA, "S1 水井周邊（最嚴）", "S1 well capture zone (strictest)", "S1 取水井周辺（最も厳しい）", { parts: ["ch-gw-s1-fill"] }),
  cat("S2", ["S2"], ORANGE, "S2 近保護區", "S2 inner protection zone", "S2 近接保護区域", { parts: ["ch-gw-s2-fill"] }),
  cat("S3", ["S3"], AMBER, "S3 遠保護區", "S3 outer protection zone", "S3 外側保護区域", { parts: ["ch-gw-s3-fill"] }),
  cat("Areal", ["Areal"], TEAL, "地下水保護預定地（Areal）", "Groundwater protection area (Areal)", "地下水保護予定地（Areal）", { parts: ["ch-gw-areal-fill"] }),
];
const WATER_FAC_CATS: readonly PhCat[] = [
  cat("reservoir_covered", ["reservoir_covered"], BLUE, "配水池（加蓋）", "Covered reservoir", "配水池（覆蓋）"),
  cat("water_works", ["water_works"], CYAN, "淨水廠", "Water works", "浄水場", { radius: 5 }),
  cat("pumping_station", ["pumping_station"], AMBER, "抽水站", "Pumping station", "ポンプ場"),
  cat("water_tower", ["water_tower"], VIOLET, "水塔", "Water tower", "給水塔"),
];
const KBS_CATS: readonly PhCat[] = [
  idc("remediation", MAGENTA, "需整治（sanierungsbedürftig）", "Remediation required", "浄化が必要"),
  idc("monitoring", ORANGE, "需監測（überwachungsbedürftig）", "Monitoring required", "監視が必要"),
  idc("investigation", AMBER, "需調查、尚未判定", "Investigation required / not yet defined", "調査が必要・未判定"),
  idc("no_effect", GREY, "已登記，無需處理", "Registered, no action needed", "登録済み・措置不要"),
];
const KBS_MAP = {
  "Belastet, sanierungsbedürftig": "remediation", "Belastet, überwachungsbedürftig": "monitoring",
  "Belastet, untersuchungsbedürftig": "investigation", "Belastet, Untersuchungsbedürftigkeit noch nicht definiert": "investigation",
  "Belastet, keine schädlichen oder lästigen Einwirkungen zu erwarten": "no_effect", "Belastet, weder überwachungs- noch sanierungsbedürftig": "no_effect",
} as const;
const KBS_TYPE: Record<string, L3> = {
  "Betriebsstandort (ohne Schiessanlagen oder Schiessplätze)": l3("工業場址", "Industrial site", "事業所跡"), Ablagerungsstandort: l3("廢棄物堆置場", "Waste deposit site", "廃棄物処分地"),
  "Schiessanlage oder Schiessplatz": l3("射擊場", "Shooting range", "射撃場"), Unfallstandort: l3("事故地點", "Accident site", "事故地点"),
};
const BATH_CATS: readonly PhCat[] = [
  cat("q1", ["1"], TEAL, "第 1 級（最佳）", "Class 1 (best)", "第 1 級（最良）"),
  cat("q2", ["2"], CYAN, "第 2 級", "Class 2", "第 2 級"),
  cat("q3", ["3"], AMBER, "第 3 級", "Class 3", "第 3 級"),
  cat("q4", ["4"], ORANGE, "第 4 級（最差）", "Class 4 (worst)", "第 4 級（最低）"),
  cat("q0", [""], GREY, "未評定", "Not classified", "未評価"),
];

// ═════════════════════════ 自然保護 ═════════════════════════

const PARK_CATS: readonly PhCat[] = [
  cat("Schweizerischer Nationalpark", ["Schweizerischer Nationalpark"], GREEN, "瑞士國家公園", "Swiss National Park", "スイス国立公園"),
  cat("Regionaler Naturpark", ["Regionaler Naturpark"], TEAL, "區域自然公園", "Regional nature park", "地域自然公園"),
  cat("Naturerlebnispark", ["Naturerlebnispark"], CYAN, "自然體驗公園", "Nature discovery park", "自然体験公園"),
];
const AUEN_TYPE: Record<string, L3> = {
  "1": l3("冰河前緣", "Glacier forefield", "氷河前縁"), "2": l3("高山沖積平原", "Alpine alluvial plain", "高山の沖積平野"),
  "3": l3("河川沿岸", "Riverine", "河川沿い"), "4": l3("三角洲", "Delta", "三角州"), "5": l3("湖岸", "Lakeshore", "湖岸"),
};
const AUEN_CATS: readonly PhCat[] = [
  cat("t3", ["3"], BLUE, "河川沿岸", "Riverine", "河川沿い"),
  cat("t1", ["1"], CYAN, "冰河前緣", "Glacier forefield", "氷河前縁"),
  cat("t2", ["2"], TEAL, "高山沖積平原", "Alpine alluvial plain", "高山の沖積平野"),
  cat("t4", ["4"], VIOLET, "三角洲", "Delta", "三角州"),
  cat("t5", ["5"], GREEN, "湖岸", "Lakeshore", "湖岸"),
];

// ═════════════════════════ 補洞（2026-12-14）共用 ═════════════════════════

/** 補洞層需要的第 9 色起：與 C-5 八色並用時仍分得開（同芬蘭補洞層）。 */
const LIME = "#b8de29", PINK = "#dea6c6", OLIVE = "#91862d", CREAM = "#fcfdbf";
export const CH_FILL_AT = "2026-12-14";
const SWISSNAMES_URL = "https://www.swisstopo.admin.ch/de/landschaftsmodell-swissnames3d";
const YES_NO: Readonly<Record<string, L3>> = { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") };
const LOW_HIGH: Readonly<Record<string, L3>> = { low: l3("低", "Low", "低"), medium: l3("中", "Medium", "中"), high: l3("高", "High", "高") };
const GRADE: Readonly<Record<string, L3>> = { easy: l3("容易", "Easy", "易しい"), medium: l3("中等", "Medium", "普通"), difficult: l3("困難", "Difficult", "難しい") };
const EVENT_TYPE: Readonly<Record<string, L3>> = {
  water: l3("洪水、土石流", "Flood or debris flow", "洪水・土石流"), avalanche: l3("雪崩", "Avalanche", "雪崩"), landslide: l3("崩塌、滑動", "Landslide", "地すべり・崩壊"),
  rockfall: l3("落石、岩崩", "Rockfall", "落石・岩盤崩落"), subsidence: l3("地面陷落", "Collapse or subsidence", "陥没・沈下"), other: l3("其他", "Other", "その他"),
};
/** 體力要求用高低；來源三級 leicht／mittel／schwer。 */
const FITNESS: Readonly<Record<string, L3>> = { easy: l3("低", "Low", "低"), medium: l3("中", "Medium", "中"), difficult: l3("高", "High", "高") };
const ROUTE_FIELDS: readonly PhField[] = [
  { prop: "number", label: l3("路線編號", "Route number", "ルート番号"), kind: "code" },
  { prop: "level", label: l3("層級", "Level", "区分"), map: { national: l3("國家級", "National", "全国"), regional: l3("區域", "Regional", "地域"), local: l3("地方", "Local", "ローカル"), barrier_free: l3("無障礙", "Barrier-free", "バリアフリー") } },
  { prop: "from", label: l3("起點", "Start", "起点") }, { prop: "to", label: l3("終點", "Finish", "終点") },
  { prop: "length_km", label: l3("全長", "Length", "全長"), kind: "num", digits: 1, unit: "km" },
  { prop: "ascent_m", label: l3("總爬升", "Ascent", "累積上昇"), kind: "num", unit: "m" },
  { prop: "descent_m", label: l3("總下降", "Descent", "累積下降"), kind: "num", unit: "m" },
  { prop: "fitness", label: l3("體力要求", "Fitness", "体力"), map: FITNESS }, { prop: "technique", label: l3("技術要求", "Technique", "技術"), map: GRADE },
];
/** 聯邦設施污染場址（鐵路、民航、軍事）：狀態與配色同州名冊「污染場址」層。 */
const FED_KBS_GETTER: PhCatGetter = mapGetter("status", { remediate: "remediation", monitor: "monitoring", investigate: "investigation", undefined: "investigation" }, "no_effect");
const FED_KBS_CATS = KBS_CATS;
const FED_KBS_LOW = { zoom: [7, 11], radius: 0.7, radiusByCat: { remediation: 0.9 }, opacity: 0.85, stroke: 0 } as const;
const FED_KBS_FIELDS: readonly PhField[] = [
  { prop: "status", label: l3("狀態", "Status", "状態"), map: {
    remediate: l3("需整治", "Remediation required", "浄化が必要"), monitor: l3("需監測", "Monitoring required", "監視が必要"), investigate: l3("需調查", "Investigation required", "調査が必要"),
    undefined: l3("尚未判定", "Not yet defined", "未判定"), no_action: l3("無需處理", "No action needed", "措置不要"), harmless: l3("預期無害", "No harmful effects expected", "有害な影響なしと想定"),
  } },
  { prop: "site_type", label: l3("場址類型", "Site type", "種別"), map: { industrial: l3("工業場址", "Industrial site", "事業所跡"), landfill: l3("廢棄物堆置場", "Waste deposit site", "廃棄物処分地"), accident: l3("事故地點", "Accident site", "事故地点"), shooting: l3("射擊場", "Shooting range", "射撃場") } },
  { prop: "sector", label: l3("主管", "Register", "台帳"), map: { rail: l3("聯邦交通局（鐵路）", "Federal Office of Transport (railways)", "連邦交通局（鉄道）"), airport: l3("聯邦民航局（機場）", "Federal Office of Civil Aviation (airports)", "連邦民間航空局（空港）"), military: l3("國防部", "Defence department", "国防省") } },
  ...GD_FIELDS,
];
const FED_KBS_NOTE = l3("與各州名冊的「污染場址」層分開登記；放大後畫出場址範圍", "Registered separately from the cantonal contaminated sites layer; site outlines when zoomed in", "各州台帳の「汚染サイト」レイヤーとは別の登録。拡大すると範囲を表示");

// ═════════════════════════ 規格 ═════════════════════════

export const CH_DATA_SPECS: readonly ChLayerSpec[] = [
  {
    key: "chAdminBoundaries", file: "ch_admin_boundaries.pmtiles", sourceId: "ch-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 13, color: "#9ca3af", count: 2_272,
    parts: [
      line("ch-admin-gemeinde-line", "gemeinde", 6, constGetter("gemeinde"), { lineWidth: { gemeinde: [0.4, 0.8] } }),
      line("ch-admin-bezirk-line", "bezirk", 7, constGetter("bezirk"), { lineWidth: { bezirk: [0.7, 1.2] } }),
      line("ch-admin-kanton-line", "kanton", 3, constGetter("kanton"), { lineWidth: { kanton: [1.2, 2] } }),
      line("ch-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍（gemeinde z6 起、z3–6 點到州）
      fill("ch-admin-kanton-fill", "kanton", 3, constGetter("kanton"), { fillOpacity: 0 }),
      fill("ch-admin-gemeinde-fill", "gemeinde", 6, constGetter("gemeinde"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["gd_name", "bz_name", "kt_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "gd_code", label: l3("市鎮代碼（BFS）", "Municipality code (BFS)", "自治体コード（BFS）"), kind: "code" },
      { prop: "kt_name", label: l3("州（Kanton）", "Canton (Kanton)", "州（Kanton）"), unlessSameAs: "gd_name" },
      { prop: "kt_code", label: l3("州代碼", "Canton code", "州コード"), kind: "code" },
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "gd_count", label: l3("市鎮數", "Municipalities", "自治体数"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
    ],
    legendNotes: [
      l3("swisstopo swissBOUNDARIES3D 2026-01：州 26、區 135、市鎮 2,110；湖面州域與共管地（Kommunanz）不屬任何市鎮", "swisstopo swissBOUNDARIES3D 2026-01: 26 cantons, 135 districts, 2,110 municipalities; cantonal lake areas and condominiums (Kommunanz) belong to no municipality", "swisstopo swissBOUNDARIES3D 2026-01：州 26・郡 135・自治体 2,110。州の湖面と共同管理地（Kommunanz）はどの自治体にも属さない"),
      l3("國家選單的判國框 141 個，面積涵蓋 96.8%：邊境窄帶與 12 個法國邊境市鎮（Chancy 等）點在那裡時不會自動切到瑞士", "Country picker uses 141 boxes covering 96.8% of the area: on a narrow border strip and in 12 municipalities along the French border (e.g. Chancy) it will not switch to Switzerland automatically", "国の自動判定は 141 枠・面積 96.8%：国境沿いの細い帯とフランス国境の 12 自治体（Chancy など）ではスイスに自動で切り替わらない"),
      CH_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "swisstopo — swissBOUNDARIES3D 2026-01", sourceUrl: "https://www.swisstopo.admin.ch/en/landscape-model-swissboundaries3d",
    license: SWISSTOPO_L, fetchedAt: CH_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "chPopulation", file: "ch_population.pmtiles", sourceId: "ch-population", srcMinzoom: 5, srcMaxzoom: 12, color: "#f59e0b", count: 2_110,
    parts: [fill("ch-population-fill", "gemeinde", 5, densityGetter)],
    cats: DENSITY_CATS, legendTitleNote: l3("人口密度（人／km²）", "Population density (people/km²)", "人口密度（人／km²）"),
    title: { props: ["gd_name"], fallback: l3("市鎮", "Municipality", "自治体") },
    fields: [
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "kt_name", label: l3("州（Kanton）", "Canton (Kanton)", "州（Kanton）") },
    ],
    legendNotes: [
      l3("swissBOUNDARIES3D 2026-01 隨附的市鎮人口（源自 BFS STATPOP），2,110 市鎮合計 9,051,029；面積含湖面，湖邊市鎮密度偏低；級距依瑞士分布，與其他國家不可直接比色", "Municipal population shipped with swissBOUNDARIES3D 2026-01 (from BFS STATPOP); 2,110 municipalities sum to 9,051,029; area includes lake surface, so lakeside municipalities read lower; classes follow the Swiss distribution", "swissBOUNDARIES3D 2026-01 付属の自治体人口（BFS STATPOP 由来）。2,110 自治体合計 9,051,029。面積は湖面を含むため湖岸の自治体は低めに出る。区分はスイス内の分布"),
    ],
    popupNotes: [], sourceOrg: "swisstopo — swissBOUNDARIES3D 2026-01 (einwohnerzahl: BFS STATPOP)", sourceUrl: "https://www.swisstopo.admin.ch/en/landscape-model-swissboundaries3d",
    license: SWISSTOPO_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("人口", "population", "人口"),
  },
  // ───────── 交通 ─────────
  {
    key: "chTransitStops", file: "ch_transit_stops.pmtiles", sourceId: "ch-transit-stops", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 27_259, heat: { intensity: 2 },
    parts: [point("ch-transit-stops-circle", "stops", 9, propGetter("mode"), { small: true })],
    cats: TRANSIT_CATS,
    title: { props: ["name"], fallback: l3("大眾運輸站", "Public transport stop", "公共交通の停留所") },
    fields: [
      { prop: "mode", label: l3("運具", "Mode", "交通手段"), map: TRANSIT_MODE },
      { prop: "mode_de", label: l3("運具（原文）", "Mode (source)", "交通手段（原文）"), kind: "code" },
      { prop: "operator", label: l3("營運者代碼", "Operator code", "事業者コード"), kind: "code" },
      { prop: "code", label: l3("站碼", "Stop code", "停留所コード"), kind: "code" },
      { prop: "uic", label: l3("UIC 編號", "UIC number", "UIC 番号"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAV 站點庫（Didok）旅客站點 27,259 處：公車、火車、電車、船、纜車都在；放大後畫點、拉遠時以熱區呈現；境外 71 處不畫", "BAV stop register (Didok): 27,259 passenger stops — bus, rail, tram, boat and cableway; points when zoomed in, heat map below; 71 stops outside Switzerland omitted", "BAV 停留所台帳（Didok）旅客停留所 27,259：バス・鉄道・路面電車・船・ロープウェイ。点は拡大時に表示、低ズームはヒートマップ。国外 71 は描画しない")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Verkehr BAV — öV-Haltestellen (Didok)", sourceUrl: "https://data.geo.admin.ch/ch.bav.haltestellen-oev/",
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("大眾運輸站", "public transport stops", "公共交通の停留所"),
  },
  {
    key: "chRailways", file: "ch_railways.pmtiles", sourceId: "ch-railways", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 6_736,
    parts: [
      line("ch-railways-line", "lines", 5, mapGetter("gauge", { mm1435: "standard", mm1000: "metre", mm1000_1435: "metre" })),
      point("ch-railways-nodes-circle", "nodes", 10, constGetter("node"), { small: true }),
    ],
    cats: [
      idc("standard", ORANGE, "標準軌", "Standard gauge", "標準軌", { parts: ["ch-railways-line"] }),
      idc("metre", AMBER, "米軌（含三軌）", "Metre gauge (incl. dual gauge)", "メーターゲージ（三線軌含む）", { parts: ["ch-railways-line"] }),
      idc("other", VIOLET, "其他軌距", "Other gauge", "その他の軌間", { parts: ["ch-railways-line"] }),
      idc("node", CYAN, "營運點（車站、分岔，放大後顯示）", "Operating point (station, junction; shown when zoomed in)", "運転点（駅・分岐、拡大時に表示）", { parts: ["ch-railways-nodes-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道"), fallbackBy: { prop: "gauge", map: GAUGE } },
    fields: [
      { prop: "operator", label: l3("路網業者", "Infrastructure manager", "線路管理者"), kind: "code" },
      { prop: "tracks", label: l3("軌道數", "Tracks", "線数"), kind: "num" },
      { prop: "gauge", label: l3("軌距", "Gauge", "軌間"), map: GAUGE },
      { prop: "electrified", label: l3("電氣化", "Electrification", "電化"), map: ELECTRIC },
      { prop: "code", label: l3("營運點代碼", "Operating point code", "運転点コード"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAV 鐵路網：路段 3,486 段、營運點 3,250 處（含車站與分岔）", "BAV rail network: 3,486 segments and 3,250 operating points (stations and junctions)", "BAV 鉄道網：区間 3,486・運転点 3,250（駅・分岐含む）")],
    popupNotes: [], sourceOrg: "Bundesamt für Verkehr BAV — Schienennetz", sourceUrl: "https://data.geo.admin.ch/ch.bav.schienennetz/",
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"),
  },
  {
    key: "chMainRoads", file: "ch_main_roads.pmtiles", sourceId: "ch-main-roads", srcMinzoom: 4, srcMaxzoom: 13, color: "#ffa41b", count: 301,
    parts: [
      line("ch-main-roads-haupt-line", "hauptstrassen", 6, constGetter("haupt"), { lineWidth: { haupt: [1, 2] } }),
      line("ch-main-roads-national-line", "nationalstrassen", 4, constGetter("national"), { lineWidth: { national: [1.6, 3] } }),
    ],
    cats: [
      idc("national", ORANGE, "國道（Nationalstrassen）", "National roads (Nationalstrassen)", "国道（Nationalstrassen）", { parts: ["ch-main-roads-national-line"] }),
      idc("haupt", AMBER, "主要道路（Hauptstrassen，放大後顯示）", "Main roads (Hauptstrassen, shown when zoomed in)", "主要道路（Hauptstrassen、拡大時に表示）", { parts: ["ch-main-roads-haupt-line"] }),
    ],
    title: { props: ["name", "segment"], fallback: l3("道路", "Road", "道路") },
    fields: [
      { prop: "road_no", label: l3("路線編號", "Road number", "路線番号"), kind: "code" },
      { prop: "segment", label: l3("路段", "Section", "区間"), unlessSameAs: "name" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("ASTRA 國道軸線 166 段、主要道路 135 段（路線級，非逐車道）", "ASTRA national road axes (166) and main roads (135), route-level, not per carriageway", "ASTRA 国道軸 166・主要道路 135（路線単位、車線別ではない）")],
    popupNotes: [], sourceOrg: "Bundesamt für Strassen ASTRA — Nationalstrassenachsen; Hauptstrassen", sourceUrl: GEOADMIN_URL,
    license: UNSTATED, fetchedAt: CH_FETCHED_AT, loading: loading("國道與主要道路", "main roads", "国道と主要道路"),
  },
  {
    key: "chAirports", file: "ch_airports.pmtiles", sourceId: "ch-airports", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 86,
    parts: [point("ch-airports-circle", "airports", 5, mapGetter("type", AIRPORT_MAP))],
    cats: [
      idc("public", CYAN, "公共機場", "Public aerodrome", "公共用空港", { radius: 7 }),
      idc("military", VIOLET, "軍用、軍民合用", "Military / joint", "軍用・軍民共用", { radius: 6 }),
      idc("airfield", AMBER, "私人機場、水上機場", "Private airfield / water aerodrome", "私設飛行場・水上飛行場"),
      idc("heliport", TEAL, "直升機場", "Heliport", "ヘリポート"),
      idc("other", GREY, "其他", "Other", "その他"),
    ],
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      { prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" },
      { prop: "type_de", label: l3("類型（原文）", "Type (source)", "種別（原文）") },
      { prop: "location", label: l3("地點", "Location", "所在地") },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAZL 民用與軍用機場、直升機場 86 處（境外 1 處不畫）", "BAZL civil and military aerodromes and heliports: 86 (1 outside Switzerland omitted)", "BAZL 民間・軍用飛行場とヘリポート 86（国外 1 は描画しない）")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Zivilluftfahrt BAZL — Flugplätze und Heliports", sourceUrl: "https://data.geo.admin.ch/ch.bazl.flugplaetze-heliports/",
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("機場", "airports", "空港"),
  },
  // ───────── 能源 ─────────
  {
    key: "chPowerPlants", file: "ch_power_plants.pmtiles", sourceId: "ch-power-plants", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 1_520,
    parts: [
      point("ch-power-plants-hydro-circle", "hydro", 5, propGetter("type"), {
        size: { prop: "max_mw", title: l3("最大出力", "Max output", "最大出力"), bands: [{ min: 0, radius: 3, label: "<10 MW" }, { min: 10, radius: 5, label: "10–100 MW" }, { min: 100, radius: 8, label: "≥100 MW" }] },
      }),
      point("ch-power-plants-circle", "plants", 6, propGetter("sub_category")),
    ],
    cats: PLANT_CATS, defaultCats: ["hydro_wasta", "Photovoltaic", "Wind energy", "Biomass", "Natural gas", "Nuclear energy"],
    title: { props: ["name", "municipality"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [
      { prop: "type", label: l3("水電型式", "Hydro type", "水力の型式"), map: HYDRO_TYPE },
      { prop: "max_mw", label: l3("最大出力", "Max output", "最大出力"), kind: "num", digits: 1, unit: "MW" },
      { prop: "expected_gwh", label: l3("預期年發電量", "Expected annual output", "想定年間発電量"), kind: "num", digits: 1, unit: "GWh" },
      { prop: "fall_height_m", label: l3("落差", "Head", "落差"), kind: "num", unit: "m" },
      { prop: "sub_category", label: l3("能源（原文）", "Source (register)", "電源（登録）"), kind: "code" },
      { prop: "total_kw", label: l3("裝置容量", "Installed capacity", "設備容量"), kind: "num", unit: "kW" },
      { prop: "start_year", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      { prop: "status", label: l3("狀態（原文）", "Status (source)", "状態（原文）") },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("BFE 發電登記（HKN）≥1 MW 796 處＋WASTA 水電統計 724 座；HKN 共 345,190 筆多為住宅屋頂光電，<1 MW 與門牌、建物編號不輸出", "BFE production register (HKN) ≥1 MW: 796, plus WASTA hydropower statistics: 724; HKN has 345,190 entries, mostly rooftop PV — those under 1 MW, addresses and building IDs are omitted", "BFE 発電設備登録（HKN）1 MW 以上 796・WASTA 水力統計 724。HKN 全 345,190 件の多くは住宅屋根の太陽光で、1 MW 未満・住所・建物番号は出力しない"),
      l3("HKN 的水力與 WASTA 水電部分重複，預設只開 WASTA；點大小＝WASTA 最大出力", "HKN hydro partly duplicates WASTA, so only WASTA is on by default; size = WASTA max output", "HKN の水力は WASTA と一部重複するため既定は WASTA のみ。点の大きさ＝WASTA 最大出力"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Energie BFE — Elektrizitätsproduktionsanlagen; Statistik der Wasserkraftanlagen (WASTA)", sourceUrl: "https://data.geo.admin.ch/ch.bfe.elektrizitaetsproduktionsanlagen/",
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"),
  },
  {
    key: "chPowerGrid", file: "ch_power_grid.pmtiles", sourceId: "ch-power-grid", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 13_305,
    parts: [
      line("ch-power-grid-line", "lines", 5, gridGetter, { filter: ["==", ["get", "line_type"], "Freileitung"], lineWidth: { ehv: [1.6, 2.8], hv: [1.2, 2.2], mv: [0.8, 1.6], unk: [0.6, 1.2] } }),
      line("ch-power-grid-cable-line", "lines", 5, gridGetter, { dashed: true, filter: ["!=", ["get", "line_type"], "Freileitung"], lineWidth: { ehv: [1.6, 2.8], hv: [1.2, 2.2], mv: [0.8, 1.6], unk: [0.6, 1.2] } }),
      point("ch-power-grid-stations-circle", "stations", 8, constGetter("station"), { small: true }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力設備"), fallbackBy: { prop: "line_type", map: { Freileitung: l3("架空線", "Overhead line", "架空線"), Kabelleitung: l3("地下電纜", "Underground cable", "地中ケーブル") } } },
    fields: [
      { prop: "voltage_kv", label: l3("電壓", "Voltage", "電圧"), kind: "num", unit: "kV" },
      { prop: "line_type", label: l3("型式", "Type", "型式"), map: { Freileitung: l3("架空線", "Overhead line", "架空線"), Kabelleitung: l3("地下電纜", "Underground cable", "地中ケーブル") } },
      { prop: "station_type", label: l3("站別（原文）", "Station type (source)", "設備種別（原文）") },
      { prop: "grid", label: l3("用途", "Grid", "系統"), map: { Allgemeinstrom: l3("一般電網", "Public grid", "一般系統"), Bahnstrom: l3("鐵路電網", "Railway grid", "鉄道系統") } },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { inBetrieb: l3("運轉中", "In operation", "運用中"), ausserBetrieb: l3("停用", "Out of service", "運用停止") } },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("ESTI／BFE >36 kV 電氣設施：線路 12,417 段（虛線＝地下電纜）、變電所與開閉所 888 處（放大後顯示）；含鐵路專用電網", "ESTI/BFE electrical installations above 36 kV: 12,417 line segments (dashed = underground cable) and 888 substations (when zoomed in); includes the railway grid", "ESTI／BFE 36 kV 超の電気設備：線路 12,417 区間（破線＝地中ケーブル）・変電所 888（拡大時に表示）。鉄道用系統を含む")],
    popupNotes: [NEAREST], sourceOrg: "ESTI / BFE — Elektrische Anlagen über 36 kV (geodienste.ch)", sourceUrl: "https://geodienste.ch/services/elektrische_anlagen_ueber_36kv",
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("電網", "power grid", "電力網"),
  },
  {
    key: "chRenewables", file: "ch_renewables.pmtiles", sourceId: "ch-renewables", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 242,
    parts: [point("ch-renewables-circle", "plants", 5, propGetter("kind"))],
    cats: RENEW_CATS,
    title: { props: ["name", "place"], fallback: l3("再生能源設施", "Renewable energy site", "再生可能エネルギー施設") },
    fields: [
      { prop: "rated_kw", label: l3("額定功率", "Rated power", "定格出力"), kind: "num", unit: "kW" },
      { prop: "model", label: l3("機型", "Model", "機種"), kind: "code" },
      { prop: "hub_height_m", label: l3("輪轂高", "Hub height", "ハブ高"), kind: "num", unit: "m" },
      { prop: "rotor_m", label: l3("轉子直徑", "Rotor diameter", "ローター径"), kind: "num", unit: "m" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      { prop: "start_year", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      { prop: "status", label: l3("狀態（原文）", "Status (source)", "状態（原文）") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BFE：風機 60 支、高山大型光電（Solarexpress，含規劃中）29 處、生質氣設施 153 處；生質氣營運者多為農戶姓名，不輸出", "BFE: 60 wind turbines, 29 alpine solar projects (Solarexpress, incl. planned) and 153 biogas plants; biogas operator names (mostly farmers) omitted", "BFE：風車 60・高山大規模太陽光（Solarexpress、計画中含む）29・バイオガス 153。バイオガスの事業者名（多くは農家の個人名）は出力しない")],
    popupNotes: [], sourceOrg: "Bundesamt für Energie BFE — Windenergieanlagen; Photovoltaik-Grossanlagen; Biogasanlagen", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("再生能源", "renewables", "再生可能エネルギー"),
  },
  {
    key: "chGasPipelines", file: "ch_gas_pipelines.pmtiles", sourceId: "ch-gas-pipelines", srcMinzoom: 6, srcMaxzoom: 13, color: "#ef4614", count: 1_719,
    parts: [line("ch-gas-pipelines-line", "pipelines", 6, constGetter("pipeline"), { lineWidth: { pipeline: [1, 2] } })],
    cats: one("pipeline", ORANGE, "高壓天然氣、石油管線", "High-pressure gas / oil pipeline", "高圧ガス・石油パイプライン"),
    title: { props: [], fallback: l3("高壓輸送管線", "High-pressure pipeline", "高圧パイプライン") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BFE 管線法監管的高壓管線 1,719 段（>5 bar）", "BFE high-pressure pipelines under the Pipelines Act: 1,719 segments (>5 bar)", "BFE パイプライン法の高圧管路 1,719 区間（5 bar 超）")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Energie BFE — Rohrleitungen", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("輸氣管線", "pipelines", "パイプライン"),
  },
  {
    key: "chThermalNetworks", file: "ch_thermal_networks.pmtiles", sourceId: "ch-thermal-networks", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 1_671,
    parts: [point("ch-thermal-networks-circle", "networks", 7, constGetter("network"), {
      size: { prop: "energy_mwh", title: l3("年供熱量", "Annual heat supplied", "年間供給熱量"), bands: [{ min: 0, radius: 3, label: "<1 GWh" }, { min: 1000, radius: 5, label: "1–20 GWh" }, { min: 20000, radius: 8, label: "≥20 GWh" }] },
    })],
    cats: one("network", ORANGE, "區域供熱網（一網一點）", "District heating network (one point each)", "地域熱供給網（1 網 1 点）"),
    title: { props: ["name", "place"], fallback: l3("區域供熱網", "District heating network", "地域熱供給網") },
    fields: [
      ...NAME_OP,
      { prop: "source1", label: l3("主要熱源（原文）", "Main heat source (source)", "主熱源（原文）") },
      { prop: "source2", label: l3("次要熱源（原文）", "Secondary heat source (source)", "副熱源（原文）") },
      { prop: "energy_mwh", label: l3("年供熱量", "Annual heat supplied", "年間供給熱量"), kind: "num", unit: "MWh" },
      { prop: "power_kw", label: l3("功率（原值）", "Capacity (as given)", "出力（原値）"), kind: "num" },
      { prop: "connections", label: l3("用戶接管數", "Connections", "接続数"), kind: "num" },
      { prop: "length_km", label: l3("管網長度", "Network length", "導管延長"), kind: "num", digits: 1, unit: "km" },
      { prop: "start_year", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BFE 熱網登記 1,671 網（代表位置，一網一點）；聯絡人、電話、email 不輸出；點大小＝年供熱量", "BFE thermal network register: 1,671 networks (one representative point each); contacts, phone and email omitted; size = annual heat supplied", "BFE 熱供給網登録 1,671（代表点 1 網 1 点）。連絡先・電話・メールは出力しない。点の大きさ＝年間供給熱量")],
    popupNotes: [], sourceOrg: "Bundesamt für Energie BFE — Thermische Netze", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("區域供熱網", "thermal networks", "地域熱供給網"),
  },
  {
    key: "chFuelStations", file: "ch_fuel_stations.pmtiles", sourceId: "ch-fuel-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 3_806,
    parts: [point("ch-fuel-pt-circle", "fuel_pt", 9, constGetter("fuel"), { small: true }), point("ch-fuel-circle", "fuel", 9, constGetter("fuel"), { small: true })],
    cats: one("fuel", AMBER, "加油站", "Fuel station", "ガソリンスタンド"),
    title: { props: ["name", "brand", "operator"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      { prop: "brand", label: l3("品牌", "Brand", "ブランド"), unlessSameAs: "name" }, ...NAME_OP,
      { prop: "lpg", label: l3("LPG", "LPG", "LPG"), map: { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") } },
      { prop: "cng", label: l3("CNG", "CNG", "CNG"), map: { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") } },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("開放街圖的加油站 3,806 處（點 2,785＋面 1,021）；瑞士沒有官方全國加油站名冊；放大後顯示", "OpenStreetMap fuel stations: 3,806 (2,785 nodes + 1,021 areas); no official national register; shown when zoomed in", "OpenStreetMap の給油所 3,806（点 2,785＋面 1,021）。公式の全国名簿はない。拡大時に表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: CH_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  // ───────── 災害 ─────────
  {
    key: "chEarthquakes", file: "ch_earthquakes.pmtiles", sourceId: "ch-earthquakes", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 3_789,
    parts: [point("ch-earthquakes-circle", "events", 5, mapGetter("event_type", QUAKE_MAP), {
      size: { prop: "magnitude", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: -9, radius: 2.5, label: "2.0–2.9" }, { min: 3, radius: 5, label: "3.0–3.9" }, { min: 4, radius: 9, label: "≥4.0" }] },
    })],
    cats: QUAKE_CATS, defaultCats: ["earthquake", "induced"],
    title: { props: ["place"], fallback: l3("地震事件", "Seismic event", "地震イベント") },
    fields: [
      { prop: "time", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）"), kind: "code" },
      { prop: "magnitude", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "mag_type", label: l3("規模類型", "Magnitude type", "マグニチュード種別"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "event_type", label: l3("事件類型", "Event type", "イベント種別"), map: QUAKE_TYPE },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("SED 瑞士地震目錄 1975 起 M≥2.0、震央在瑞士境內 3,789 筆（鄰國 2,503 筆不畫）；爆破、採石等預設不開；點大小＝規模", "SED catalogue since 1975, M≥2.0, epicentres inside Switzerland: 3,789 (2,503 in neighbouring countries omitted); blasts etc. off by default; size = magnitude", "SED 地震カタログ 1975 年以降 M2.0 以上・震央がスイス国内 3,789 件（周辺国 2,503 件は描画しない）。発破などは既定で非表示。点の大きさ＝マグニチュード")],
    popupNotes: [NEAREST], sourceOrg: "Swiss Seismological Service (SED) at ETH Zurich — FDSN event service", sourceUrl: "http://arclink.ethz.ch/fdsnws/event/1/",
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "chSeismicZones", file: "ch_seismic_zones.pmtiles", sourceId: "ch-seismic-zones", srcMinzoom: 4, srcMaxzoom: 13, color: "#d749c7", count: 44_866,
    parts: [
      fill("ch-seismic-zones-fill", "zones", 4, propGetter("zone")),
      fill("ch-seismic-ground-fill", "ground_classes", 9, propGetter("ground_class")),
    ],
    cats: SEISMIC_CATS,
    title: { props: ["zone", "ground_class"], fallback: l3("地震分區", "Seismic zone", "地震区分") },
    fields: [
      { prop: "zone", label: l3("地震分區（SIA 261）", "Seismic zone (SIA 261)", "地震区分（SIA 261）"), kind: "code" },
      { prop: "ground_class", label: l3("地盤分類（SIA 261）", "Ground class (SIA 261)", "地盤種別（SIA 261）"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("SIA 261 建築耐震分區 5 區（Valais 最高）；放大後加畫 BAFU 地盤分類 A–F 44,861 面（只涵蓋建成區與谷地）", "SIA 261 seismic zones (5; highest in Valais); when zoomed in adds BAFU ground classes A–F (44,861 polygons, built-up areas and valleys only)", "SIA 261 耐震区分 5 区分（Valais が最高）。拡大すると BAFU 地盤種別 A–F 44,861 面（市街地と谷部のみ）")],
    popupNotes: [], sourceOrg: "BAFU — Erdbebenzonen SIA 261; Baugrundklassen", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, opacity: 0.4, loading: loading("地震分區", "seismic zones", "地震区分"),
  },
  {
    key: "chHazardIndication", file: "ch_hazard_indication.pmtiles", sourceId: "ch-hazard-indication", srcMinzoom: 8, srcMaxzoom: 13, color: "#ef4614", count: 97_831,
    parts: [fill("ch-hazard-indication-fill", "process", 8, propGetter("process"))],
    cats: HAZARD_CATS,
    title: { props: [], fallback: l3("危險提示範圍", "Hazard indication area", "危険表示範囲"), fallbackBy: { prop: "process", map: Object.fromEntries(HAZARD_CATS.map((c) => [c.id, c.label])) } },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BAFU SilvaProtect-CH 全國一致的模擬危險範圍 97,831 面（落石、崩塌、土石流、雪崩、河岸）；這是提示圖，不是各州法定危險圖；放大後顯示", "BAFU SilvaProtect-CH nationally consistent modelled hazard areas: 97,831 polygons (rockfall, landslide, debris flow, avalanche, bank erosion); an indication map, not the cantonal legal hazard maps; shown when zoomed in", "BAFU SilvaProtect-CH 全国一律のモデル危険範囲 97,831 面（落石・崩壊・土石流・雪崩・河岸）。参考図であり各州の法定ハザードマップではない。拡大時に表示")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — SilvaProtect-CH", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, opacity: 0.45, loading: loading("危險提示圖", "hazard indication", "危険表示図"),
  },
  {
    key: "chAvalancheAccidents", file: "ch_avalanche_accidents.pmtiles", sourceId: "ch-avalanche-accidents", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 4_863,
    parts: [point("ch-avalanche-accidents-circle", "accidents", 6, mapGetter("activity", AVAL_MAP), {
      size: { prop: "dead", title: l3("死亡人數", "Fatalities", "死者数"), bands: [{ min: 0, radius: 2.5, label: "0" }, { min: 1, radius: 4.5, label: "1" }, { min: 2, radius: 7, label: "≥2" }] },
    })],
    cats: AVAL_CATS,
    title: { props: ["date"], fallback: l3("雪崩事故", "Avalanche accident", "雪崩事故") },
    fields: [
      { prop: "date", label: l3("日期", "Date", "日付"), kind: "code" },
      { prop: "hydro_year", label: l3("冬季", "Winter", "冬季"), kind: "code" },
      { prop: "dead", label: l3("死亡", "Killed", "死亡"), kind: "num" },
      { prop: "caught", label: l3("被捲入", "Caught", "巻き込まれ"), kind: "num" },
      { prop: "buried", label: l3("全埋", "Fully buried", "完全埋没"), kind: "num" },
      { prop: "danger_level", label: l3("當日雪崩危險等級", "Danger level that day", "当日の雪崩危険度"), kind: "num" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      { prop: "aspect", label: l3("坡向", "Aspect", "斜面方位"), kind: "code" },
      { prop: "coord_quality_m", label: l3("座標誤差", "Location accuracy", "位置精度"), kind: "num", unit: "m" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("SLF 1970/71 冬季起的雪崩事故 4,863 件（起始區座標，境外 5 件不畫）；點大小＝死亡人數；無當事人資料", "SLF avalanche accidents since winter 1970/71: 4,863 (release-zone coordinates; 5 outside omitted); size = fatalities; no personal data", "SLF 1970/71 冬季以降の雪崩事故 4,863 件（発生区の座標、国外 5 件は描画しない）。点の大きさ＝死者数。個人情報なし")],
    popupNotes: [NEAREST], sourceOrg: "WSL-Institut für Schnee- und Lawinenforschung SLF — Avalanche accidents in Switzerland since 1970/71 (EnviDat)", sourceUrl: "https://www.envidat.ch/dataset/avalanche-accidents-in-switzerland-since-1970-71",
    license: CC_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("雪崩事故", "avalanche accidents", "雪崩事故"),
  },
  {
    key: "chImisStations", file: "ch_imis_stations.pmtiles", sourceId: "ch-imis-stations", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 205,
    parts: [point("ch-imis-stations-circle", "stations", 6, propGetter("type"))],
    cats: IMIS_CATS,
    title: { props: ["name"], fallback: l3("雪況與風測站", "Snow and wind station", "積雪・風観測所") },
    fields: [
      { prop: "code", label: l3("站碼", "Station code", "観測所コード"), kind: "code" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("SLF IMIS 自動測站 205 站（站點位置；即時量測值未接）", "SLF IMIS automatic stations: 205 (locations only; live readings not connected)", "SLF IMIS 自動観測所 205（位置のみ。リアルタイム値は未接続）")],
    popupNotes: [], sourceOrg: "WSL-Institut für Schnee- und Lawinenforschung SLF — IMIS", sourceUrl: "https://measurement-api.slf.ch/",
    license: CC_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("雪況測站", "snow stations", "積雪観測所"),
  },
  {
    key: "chGlaciers", file: "ch_glaciers.pmtiles", sourceId: "ch-glaciers", srcMinzoom: 6, srcMaxzoom: 13, color: "#00daff", count: 1_400,
    parts: [fill("ch-glaciers-fill", "glaciers", 6, constGetter("glacier"))],
    cats: one("glacier", "#bae6fd", "冰河（2016 前後）", "Glacier (c. 2016)", "氷河（2016 年前後）"),
    title: { props: ["name", "sgi_id"], fallback: l3("冰河", "Glacier", "氷河") },
    fields: [
      { prop: "sgi_id", label: l3("SGI 編號", "SGI ID", "SGI 番号"), kind: "code" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "length_km", label: l3("長度", "Length", "長さ"), kind: "num", digits: 2, unit: "km" },
      { prop: "elev_min_m", label: l3("最低標高", "Min elevation", "最低標高"), kind: "num", unit: "m" },
      { prop: "elev_max_m", label: l3("最高標高", "Max elevation", "最高標高"), kind: "num", unit: "m" },
      { prop: "year_acq", label: l3("航照年", "Imagery year", "空中写真の年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("GLAMOS 瑞士冰河清冊 SGI2016（release 2020）1,400 條外框，航照 2013–2018", "GLAMOS Swiss Glacier Inventory SGI2016 (release 2020): 1,400 outlines from 2013–2018 imagery", "GLAMOS スイス氷河目録 SGI2016（release 2020）1,400 輪郭、空中写真 2013–2018")],
    popupNotes: [], sourceOrg: "GLAMOS (2020) — Swiss Glacier Inventory 2016, doi:10.18750/inventory.2016.r2020", sourceUrl: "https://doi.glamos.ch/data/inventory/inventory_sgi2016_r2020.html",
    license: UNSTATED, fetchedAt: CH_FETCHED_AT, opacity: 0.75, loading: loading("冰河", "glaciers", "氷河"),
  },
  {
    key: "chNuclear", file: "ch_nuclear.pmtiles", sourceId: "ch-nuclear", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 11,
    parts: [
      fill("ch-nuclear-zones-fill", "zones", 4, propGetter("zone"), { fillOpacity: 0.5 }),
      point("ch-nuclear-plants-circle", "plants", 4, propGetter("phase")),
    ],
    cats: NUCLEAR_CATS,
    title: { props: ["name"], fallback: l3("核設施", "Nuclear facility", "原子力施設"), fallbackBy: { prop: "zone", map: { Zone_1: l3("緊急計畫區 1", "Emergency planning zone 1", "緊急防護計画区域 1"), Zone_2: l3("緊急計畫區 2", "Emergency planning zone 2", "緊急防護計画区域 2"), Zone_PSI_ZWILAG: l3("PSI／ZWILAG 區", "PSI / ZWILAG zone", "PSI／ZWILAG 区域") } } },
    fields: [
      { prop: "abbr", label: l3("簡稱", "Abbreviation", "略称"), kind: "code" },
      { prop: "net_mwe", label: l3("淨裝置容量", "Net capacity", "正味出力"), kind: "num", unit: "MWe" },
      { prop: "reactors", label: l3("機組數", "Reactors", "基数"), kind: "num" },
      { prop: "phase", label: l3("階段", "Phase", "段階"), map: { Operation: l3("運轉中", "Operating", "運転中"), Decommissioning: l3("除役中", "Decommissioning", "廃止措置中") } },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BFE 核電廠 4 座（Mühleberg 除役中）＋ENSI 緊急計畫區 7 面", "BFE nuclear power plants: 4 (Mühleberg decommissioning) plus ENSI emergency planning zones: 7", "BFE 原発 4（Mühleberg は廃止措置中）＋ENSI 緊急防護計画区域 7")],
    popupNotes: [], sourceOrg: "BFE — Kernkraftwerke; ENSI — Zonenplan Notfallschutz Kernanlagen", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.85, loading: loading("核設施", "nuclear facilities", "原子力施設"),
  },
  {
    key: "chMajorAccident", file: "ch_major_accident.pmtiles", sourceId: "ch-major-accident", srcMinzoom: 7, srcMaxzoom: 13, color: "#ef4614", count: 29,
    parts: [fill("ch-major-accident-fill", "areas", 7, propGetter("sector"))],
    cats: MAJOR_CATS,
    title: { props: ["name"], fallback: l3("重大事故法規範圍", "Major-accident regulation area", "重大事故規則の範囲") },
    fields: [
      { prop: "part", label: l3("範圍類型", "Area type", "範囲の種別"), map: { consultation: l3("諮詢帶", "Consultation zone", "協議区域"), area: l3("設施範圍", "Installation area", "施設範囲") } },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("重大事故法規（StFV）聯邦管轄設施：高壓管線、鐵路危險品運輸諮詢帶與民航機場 29 面；化工廠等州管設施不含", "Major Accidents Ordinance (StFV), federal installations: pipeline and railway consultation zones and civil airports (29 polygons); cantonal installations such as chemical plants not included", "重大事故令（StFV）連邦所管：高圧パイプライン・鉄道の協議区域と民間空港 29 面。化学工場など州所管施設は含まない")],
    popupNotes: [], sourceOrg: "BFE / BAV / BAZL — Störfallverordnung (StFV)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.5, loading: loading("重大事故法規範圍", "major-accident zones", "重大事故規則の範囲"),
  },
  // ───────── 水環境 ─────────
  {
    key: "chRivers", file: "ch_rivers.pmtiles", sourceId: "ch-rivers", srcMinzoom: 5, srcMaxzoom: 13, color: "#2d82ff", count: 35_788,
    parts: [
      fill("ch-lakes-fill", "lakes", 5, propGetter("objval")),
      line("ch-rivers-line", "rivers", 6, propGetter("objval"), { filter: ["!=", ["get", "objval"], "Fluss_U"] }),
      line("ch-rivers-underground-line", "rivers", 8, propGetter("objval"), { dashed: true, filter: ["==", ["get", "objval"], "Fluss_U"] }),
    ],
    cats: RIVER_CATS, defaultCats: ["Fluss", "Fluss_U", "See", "Stausee"], dashLabel: null,
    title: { props: ["name"], fallback: l3("河川、湖泊", "River / lake", "河川・湖"), fallbackBy: { prop: "objval", map: Object.fromEntries(RIVER_CATS.map((c) => [c.id, c.label])) } },
    fields: [{ prop: "class", label: l3("河川等級（swissTLMRegio）", "River class (swissTLMRegio)", "河川等級（swissTLMRegio）"), kind: "code" }],
    legendNotes: [l3("swisstopo 2026 年 1:250,000 地形資料：河川 31,831 段、湖泊與水庫 3,957 面；全國單層，不判市鎮", "swisstopo swissTLMRegio 2026 (1:250,000): 31,831 river segments and 3,957 lakes and reservoirs; national layer, no municipality", "swisstopo swissTLMRegio 2026（1:250,000 相当）：河川 31,831 区間・湖と貯水池 3,957 面。全国単層で自治体判定なし")],
    popupNotes: [], sourceOrg: "swisstopo — swissTLMRegio 2026", sourceUrl: "https://www.swisstopo.admin.ch/en/landscape-model-swisstlmregio",
    license: SWISSTOPO_L, fetchedAt: CH_FETCHED_AT, opacity: 0.85, loading: loading("河川與湖泊", "rivers and lakes", "河川と湖"),
  },
  {
    key: "chHydroStations", file: "ch_hydro_stations.pmtiles", sourceId: "ch-hydro-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 2_688,
    parts: [point("ch-hydro-stations-circle", "stations", 7, propGetter("network"), { small: true })],
    cats: HYDRO_ST_CATS,
    title: { props: ["name", "water"], fallback: l3("水文測站", "Hydrological station", "水文観測所") },
    fields: [
      { prop: "water", label: l3("水體", "Water body", "水域"), unlessSameAs: "name" },
      { prop: "code", label: l3("站碼", "Station code", "観測所コード"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAFU 水體狀態測站：水質 2,610 站、水溫 78 站（境外 293 站不畫）", "BAFU water-body monitoring: 2,610 water-quality and 78 water-temperature stations (293 outside omitted)", "BAFU 水域状態観測所：水質 2,610・水温 78（国外 293 は描画しない）")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Umwelt BAFU — Gewässerzustandsmessstationen", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, loading: loading("水文測站", "hydrological stations", "水文観測所"),
  },
  {
    key: "chDams", file: "ch_dams.pmtiles", sourceId: "ch-dams", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 225,
    parts: [point("ch-dams-circle", "dams", 5, mapGetter("purpose", DAM_MAP), {
      size: { prop: "height_m", title: l3("壩高", "Dam height", "堤高"), bands: [{ min: 0, radius: 3, label: "<30 m" }, { min: 30, radius: 5, label: "30–100 m" }, { min: 100, radius: 8, label: "≥100 m" }] },
    })],
    cats: DAM_CATS,
    title: { props: ["name", "facility"], fallback: l3("水壩", "Dam", "ダム") },
    fields: [
      { prop: "reservoir", label: l3("水庫", "Reservoir", "貯水池"), unlessSameAs: "name" },
      { prop: "dam_type", label: l3("壩型", "Dam type", "型式"), map: DAM_TYPE },
      { prop: "height_m", label: l3("壩高", "Height", "堤高"), kind: "num", unit: "m" },
      { prop: "crest_length_m", label: l3("壩頂長", "Crest length", "堤頂長"), kind: "num", unit: "m" },
      { prop: "volume_hm3", label: l3("蓄水量", "Storage", "貯水容量"), kind: "num", digits: 2, unit: "hm³" },
      { prop: "built", label: l3("完工年", "Completed", "完成年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BFE 聯邦監督水壩 225 座；點大小＝壩高", "BFE dams under federal supervision: 225; size = dam height", "BFE 連邦監督ダム 225。点の大きさ＝堤高")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Energie BFE — Stauanlagen unter Bundesaufsicht", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("水壩", "dams", "ダム"),
  },
  {
    key: "chGroundwaterProtection", file: "ch_groundwater_protection.pmtiles", sourceId: "ch-groundwater-protection", srcMinzoom: 9, srcMaxzoom: 13, color: "#00b6a6", count: 25_735,
    parts: [
      fill("ch-gw-s3-fill", "s3", 9, constGetter("S3")),
      fill("ch-gw-s2-fill", "s2", 9, constGetter("S2")),
      fill("ch-gw-s1-fill", "s1", 9, constGetter("S1")),
      fill("ch-gw-areal-fill", "areal", 9, constGetter("Areal")),
    ],
    cats: GW_CATS,
    title: { props: [], fallback: l3("地下水保護區", "Groundwater protection zone", "地下水保護区域"), fallbackBy: { prop: "zone", map: Object.fromEntries(GW_CATS.map((c) => [c.id, c.label])) } },
    fields: [{ prop: "kt_src", label: l3("資料提供州", "Data from canton", "提供州"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("geodienste.ch 跨州彙整的地下水保護區 S1 10,807、S2 7,935、S3 6,872 面與預定地 121 面（23 州有發布）；放大後顯示", "Groundwater protection zones aggregated by geodienste.ch: S1 10,807, S2 7,935, S3 6,872 and 121 protection areas (23 cantons publish); shown when zoomed in", "geodienste.ch 集約の地下水保護区域 S1 10,807・S2 7,935・S3 6,872・予定地 121（23 州が公開）。拡大時に表示")],
    popupNotes: [], sourceOrg: "Kantone — Planerischer Gewässerschutz (geodienste.ch)", sourceUrl: GEODIENSTE_URL,
    license: GDI_L, fetchedAt: CH_FETCHED_AT, opacity: 0.6, loading: loading("地下水保護區", "groundwater protection zones", "地下水保護区域"),
  },
  {
    key: "chWaterFacilities", file: "ch_water_facilities.pmtiles", sourceId: "ch-water-facilities", srcMinzoom: 9, srcMaxzoom: 14, color: "#00daff", count: 1_460,
    parts: [point("ch-water-pt-circle", "pt", 9, propGetter("facility"), { small: true }), point("ch-water-poly-circle", "poly", 9, propGetter("facility"), { small: true })],
    cats: WATER_FAC_CATS,
    title: { props: ["name", "operator"], fallback: l3("水務設施", "Water facility", "水道施設") },
    fields: [...NAME_OP, ...GD_FIELDS],
    legendNotes: [l3("OpenStreetMap 淨水廠、配水池、抽水站、水塔 1,460 處（點 547＋面 913）；瑞士沒有全國官方水務設施點位；放大後顯示", "OpenStreetMap water works, covered reservoirs, pumping stations and water towers: 1,460 (547 nodes + 913 areas); no official national register; shown when zoomed in", "OpenStreetMap 浄水場・配水池・ポンプ場・給水塔 1,460（点 547＋面 913）。公式の全国名簿はない。拡大時に表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: CH_FETCHED_AT, loading: loading("水務設施", "water facilities", "水道施設"),
  },
  {
    key: "chWastewaterPlants", file: "ch_wastewater_plants.pmtiles", sourceId: "ch-wastewater-plants", srcMinzoom: 7, srcMaxzoom: 14, color: "#00b6a6", count: 854,
    parts: [point("ch-wastewater-circle", "plants", 7, constGetter("plant"), { size: { prop: "capacity_pe", title: l3("設計容量（人口當量）", "Design capacity (p.e.)", "設計容量（人口当量）"), bands: [{ min: 0, radius: 3, label: "<10k" }, { min: 10000, radius: 5, label: "10k–100k" }, { min: 100000, radius: 8, label: "≥100k" }] } })],
    cats: one("plant", TEAL, "污水處理廠", "Wastewater treatment plant", "下水処理場"),
    title: { props: ["name", "place"], fallback: l3("污水處理廠", "Wastewater treatment plant", "下水処理場") },
    fields: [
      { prop: "ara_no", label: l3("ARA 編號", "ARA number", "ARA 番号"), kind: "code" },
      { prop: "treatment", label: l3("處理程度（原文）", "Treatment (source)", "処理方式（原文）") },
      { prop: "capacity_pe", label: l3("設計容量", "Design capacity", "設計容量"), kind: "num", unit: l3("人口當量", "p.e.", "人口当量") },
      { prop: "connected_pop", label: l3("接管人口（約 2005 年）", "Connected population (c. 2005)", "接続人口（2005 年頃）"), kind: "num" },
      { prop: "receiving_water", label: l3("放流水體", "Receiving water", "放流先") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAFU 污水處理廠（ARA）854 座；接管人口多為 2005 年登記值；地址、電話不輸出；點大小＝設計容量", "BAFU wastewater treatment plants (ARA): 854; connected population mostly from 2005; addresses and phone numbers omitted; size = design capacity", "BAFU 下水処理場（ARA）854。接続人口は多くが 2005 年の登録値。住所・電話は出力しない。点の大きさ＝設計容量")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Abwasserreinigungsanlagen (ARA)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  },
  {
    key: "chIncinerators", file: "ch_incinerators.pmtiles", sourceId: "ch-incinerators", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 30,
    parts: [point("ch-incinerators-circle", "plants", 5, constGetter("plant"))],
    cats: one("plant", ORANGE, "垃圾焚化廠", "Waste incineration plant", "ごみ焼却場", { radius: 5 }),
    title: { props: ["name", "place"], fallback: l3("垃圾焚化廠", "Waste incineration plant", "ごみ焼却場") },
    fields: [
      { prop: "waste_t_2024", label: l3("2024 年焚化量", "Waste burned 2024", "2024 年焼却量"), kind: "num", unit: "t" },
      { prop: "electricity_mwh_2024", label: l3("2024 年發電量", "Electricity 2024", "2024 年発電量"), kind: "num", unit: "MWh" },
      { prop: "start_year", label: l3("啟用年", "In service since", "運転開始年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BFE 垃圾焚化廠（KVA）30 座，含 2024 年處理量與發電量", "BFE waste incineration plants (KVA): 30, with 2024 throughput and electricity", "BFE ごみ焼却場（KVA）30。2024 年の処理量と発電量付き")],
    popupNotes: [], sourceOrg: "Bundesamt für Energie BFE — Kehrichtverbrennungsanlagen", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("垃圾焚化廠", "incinerators", "ごみ焼却場"),
  },
  {
    key: "chContaminatedSites", file: "ch_contaminated_sites.pmtiles", sourceId: "ch-contaminated-sites", srcMinzoom: 9, srcMaxzoom: 14, color: "#d749c7", count: 34_448,
    parts: [
      fill("ch-contaminated-sites-fill", "sites", 9, mapGetter("status", KBS_MAP)),
      point("ch-contaminated-sites-circle", "sites_pt", 9, mapGetter("status", KBS_MAP), { small: true }),
    ],
    cats: KBS_CATS,
    title: { props: ["register_no"], fallback: l3("污染場址", "Contaminated site", "汚染サイト") },
    fields: [
      { prop: "site_type", label: l3("場址類型", "Site type", "サイト種別"), map: KBS_TYPE },
      { prop: "status", label: l3("狀態（原文）", "Status (source)", "状態（原文）") },
      { prop: "register_no", label: l3("名冊編號", "Register number", "台帳番号"), kind: "code" },
      { prop: "kt_src", label: l3("資料提供州", "Data from canton", "提供州"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("geodienste.ch 跨州彙整的污染場址名冊（KbS）34,448 筆（23 州）；聯邦設施（鐵路、機場、軍方）不含；地籍與 EGRID 編號不輸出；放大後顯示", "Cantonal contaminated-site registers (KbS) aggregated by geodienste.ch: 34,448 (23 cantons); federal sites (rail, airports, military) not included; parcel and EGRID numbers omitted; shown when zoomed in", "geodienste.ch 集約の汚染サイト台帳（KbS）34,448 件（23 州）。連邦施設（鉄道・空港・軍）は含まない。地番・EGRID は出力しない。拡大時に表示")],
    popupNotes: [], sourceOrg: "Kantone — Kataster der belasteten Standorte (geodienste.ch)", sourceUrl: GEODIENSTE_URL,
    license: GDI_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("污染場址", "contaminated sites", "汚染サイト"),
  },
  {
    key: "chWeatherStations", file: "ch_weather_stations.pmtiles", sourceId: "ch-weather-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#978fff", count: 158,
    parts: [point("ch-weather-stations-circle", "stations", 5, constGetter("station"))],
    cats: one("station", VIOLET, "SwissMetNet 自動氣象站", "SwissMetNet automatic weather station", "SwissMetNet 自動気象観測所"),
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [
      { prop: "code", label: l3("站碼", "Station code", "観測所コード"), kind: "code" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      { prop: "since", label: l3("觀測起始", "Measuring since", "観測開始"), kind: "code" },
      { prop: "owner", label: l3("管理單位", "Operator", "管理者") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("MeteoSwiss SwissMetNet 自動站 158 站（站點位置；即時觀測未接）", "MeteoSwiss SwissMetNet automatic stations: 158 (locations only; live observations not connected)", "MeteoSwiss SwissMetNet 自動観測所 158（位置のみ。リアルタイム観測は未接続）")],
    popupNotes: [NEAREST], sourceOrg: "MeteoSwiss — SwissMetNet (ogd-smn)", sourceUrl: "https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/",
    license: CC_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  },
  {
    key: "chAirQualityStations", file: "ch_air_quality_stations.pmtiles", sourceId: "ch-air-quality-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 16,
    parts: [point("ch-air-quality-stations-circle", "stations", 5, constGetter("station"))],
    cats: one("station", TEAL, "NABEL 國家空品站", "NABEL national air-quality station", "NABEL 国の大気観測所", { radius: 5 }),
    title: { props: ["name"], fallback: l3("空品測站", "Air-quality station", "大気観測所") },
    fields: [{ prop: "code", label: l3("站碼", "Station code", "観測所コード"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家空品監測網（NABEL）16 站；州級測站未收", "BAFU national air pollution monitoring network (NABEL): 16 stations; cantonal stations not included", "BAFU 国の大気汚染観測網（NABEL）16 局。州の観測局は含まない")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — NABEL", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, loading: loading("空品測站", "air-quality stations", "大気観測所"),
  },
  {
    key: "chBathingWater", file: "ch_bathing_water.pmtiles", sourceId: "ch-bathing-water", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 214,
    parts: [point("ch-bathing-water-circle", "sites", 6, propGetter("quality"))],
    cats: BATH_CATS,
    title: { props: ["name", "water"], fallback: l3("游泳水域", "Bathing site", "水浴場") },
    fields: [
      { prop: "water", label: l3("水體", "Water body", "水域"), unlessSameAs: "name" },
      { prop: "water_cat", label: l3("水體類型", "Water type", "水域の種類"), map: { L: l3("湖泊", "Lake", "湖"), R: l3("河川", "River", "河川") } },
      { prop: "quality", label: l3("水質等級", "Quality class", "水質等級"), kind: "code" },
      { prop: "season", label: l3("評定季", "Season", "評価シーズン"), kind: "year" },
      { prop: "bw_id", label: l3("浴場編號", "Site ID", "水浴場 ID"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BAFU BAQUA 浴場水質 214 處；等級為來源代碼 1–4（1 最佳），評定季多為 2025，部分較舊", "BAFU BAQUA bathing-water quality: 214 sites; class is the source code 1–4 (1 = best); season mostly 2025, some older", "BAFU BAQUA 水浴場水質 214 か所。等級は原データのコード 1–4（1 が最良）。評価シーズンは主に 2025、一部は古い")],
    popupNotes: [NEAREST], sourceOrg: "Bundesamt für Umwelt BAFU — Badegewässerqualität (BAQUA)", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, loading: loading("游泳水域", "bathing sites", "水浴場"),
  },
  // ───────── 自然保護（BAFU 聯邦清冊） ─────────
  {
    key: "chParks", file: "ch_parks.pmtiles", sourceId: "ch-parks", srcMinzoom: 5, srcMaxzoom: 13, color: "#0c9743", count: 20,
    parts: [fill("ch-parks-fill", "parks", 5, propGetter("category"))],
    cats: PARK_CATS,
    title: { props: ["name"], fallback: l3("國家級公園", "Park of national importance", "国の重要公園") },
    fields: [{ prop: "category_en", label: l3("類別（英文）", "Category", "区分（英語）") }, OBJ_NO],
    legendNotes: [l3("BAFU 國家級公園 20 處：瑞士國家公園 1、區域自然公園 17、自然體驗公園 2（外框）", "BAFU parks of national importance: 20 — Swiss National Park, 17 regional nature parks, 2 nature discovery parks (perimeters)", "BAFU 国の重要公園 20：スイス国立公園 1・地域自然公園 17・自然体験公園 2（外周）")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Pärke von nationaler Bedeutung", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.45, loading: loading("國家級公園", "parks", "公園"),
  },
  {
    key: "chWildlifeReserves", file: "ch_wildlife_reserves.pmtiles", sourceId: "ch-wildlife-reserves", srcMinzoom: 6, srcMaxzoom: 13, color: "#0c9743", count: 220,
    parts: [fill("ch-hunting-ban-fill", "hunting_ban", 6, constGetter("hunting_ban")), fill("ch-bird-reserves-fill", "bird_reserves", 6, constGetter("bird_reserve"))],
    cats: [
      idc("hunting_ban", GREEN, "聯邦狩獵禁區（114）", "Federal hunting ban area (114)", "連邦禁猟区（114）", { parts: ["ch-hunting-ban-fill"] }),
      idc("bird_reserve", CYAN, "水鳥與候鳥保護區（106）", "Waterbird and migratory bird reserve (106)", "水鳥・渡り鳥保護区（106）", { parts: ["ch-bird-reserves-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("野生動物保護區", "Wildlife reserve", "野生動物保護区") },
    fields: [{ prop: "type", label: l3("保護規定（英文）", "Protection rules", "保護規定（英語）") }, OBJ_NO, { prop: "iucn", label: l3("IUCN 類別", "IUCN category", "IUCN 区分"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("BAFU 聯邦狩獵禁區 114 面、具國際與國家重要性的水鳥與候鳥保護區 106 面", "BAFU federal hunting ban areas (114) and waterbird and migratory bird reserves of international and national importance (106)", "BAFU 連邦禁猟区 114 面・国際的および国の重要な水鳥・渡り鳥保護区 106 面")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Eidgenössische Jagdbanngebiete; Wasser- und Zugvogelreservate", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.5, loading: loading("野生動物保護區", "wildlife reserves", "野生動物保護区"),
  },
  {
    key: "chFloodplains", file: "ch_floodplains.pmtiles", sourceId: "ch-floodplains", srcMinzoom: 6, srcMaxzoom: 13, color: "#00b6a6", count: 326,
    parts: [fill("ch-floodplains-fill", "floodplains", 6, propGetter("type"))],
    cats: AUEN_CATS,
    title: { props: ["name"], fallback: l3("河灘地", "Floodplain", "氾濫原") },
    fields: [{ prop: "type", label: l3("類型", "Type", "種類"), map: AUEN_TYPE }, OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家級河灘地（Auengebiete）清冊 326 面；附錄 2 待定 27 處未收", "BAFU inventory of floodplains of national importance: 326 polygons; 27 pending sites (Annex 2) not included", "BAFU 国の重要氾濫原（Auengebiete）目録 326 面。付属書 2 の保留 27 か所は含まない")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Bundesinventar der Auengebiete", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.6, loading: loading("河灘地", "floodplains", "氾濫原"),
  },
  {
    key: "chMoors", file: "ch_moors.pmtiles", sourceId: "ch-moors", srcMinzoom: 7, srcMaxzoom: 13, color: "#978fff", count: 4_955,
    parts: [fill("ch-fens-fill", "fens", 7, constGetter("fen")), fill("ch-raised-bogs-fill", "raised_bogs", 7, constGetter("raised_bog"))],
    cats: [
      idc("raised_bog", VIOLET, "高位沼澤（Hochmoor）", "Raised bog (Hochmoor)", "高層湿原（Hochmoor）", { parts: ["ch-raised-bogs-fill"] }),
      idc("fen", TEAL, "低位沼澤（Flachmoor）", "Fen (Flachmoor)", "低層湿原（Flachmoor）", { parts: ["ch-fens-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("沼澤", "Mire", "湿原") },
    fields: [OBJ_NO, { prop: "iucn", label: l3("IUCN 類別", "IUCN category", "IUCN 区分"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家級沼澤清冊（2025 修訂）：高位沼澤 3,584 面、低位沼澤 1,371 面；放大後顯示", "BAFU mire inventories (2025 revision): 3,584 raised-bog and 1,371 fen polygons; shown when zoomed in", "BAFU 国の湿原目録（2025 改訂）：高層湿原 3,584 面・低層湿原 1,371 面。拡大時に表示")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Hochmoor- und Flachmoorinventar", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("沼澤", "mires", "湿原"),
  },
  {
    key: "chAmphibianSites", file: "ch_amphibian_sites.pmtiles", sourceId: "ch-amphibian-sites", srcMinzoom: 8, srcMaxzoom: 14, color: "#0c9743", count: 1_616,
    parts: [
      fill("ch-amphibian-breeding-fill", "breeding", 8, mapGetter("zone", { "Bereich A (dient der Fortpflanzung der Amphibien ? alle Gewässer welche sicher oder potentiell der Fortpflanzung dienen)": "A", "Bereich B (Nährstoffpufferzone und engerer Landlebensraum angrenzend an das Fortpflanzungsgewässer)": "B" })),
      point("ch-amphibian-migration-circle", "migration", 8, constGetter("migration")),
    ],
    cats: [
      idc("A", GREEN, "A 區：產卵水域", "Zone A: breeding waters", "A 区域：産卵水域", { parts: ["ch-amphibian-breeding-fill"] }),
      idc("B", TEAL, "B 區：緩衝與陸域棲地", "Zone B: buffer and land habitat", "B 区域：緩衝帯と陸上生息地", { parts: ["ch-amphibian-breeding-fill"] }),
      idc("other", GREY, "其他", "Other", "その他", { parts: ["ch-amphibian-breeding-fill"] }),
      idc("migration", AMBER, "遷徙路線點（Wanderobjekte）", "Migration crossing (Wanderobjekt)", "移動経路（Wanderobjekt）", { parts: ["ch-amphibian-migration-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("兩棲類產卵地", "Amphibian breeding site", "両生類の産卵地") },
    fields: [OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家級兩棲類產卵地清冊（2025 修訂）：產卵地 1,520 面（A／B 區）、遷徙點 96 處；放大後顯示", "BAFU inventory of amphibian breeding sites (2025 revision): 1,520 polygons (zones A/B) and 96 migration crossings; shown when zoomed in", "BAFU 国の両生類産卵地目録（2025 改訂）：産卵地 1,520 面（A／B 区域）・移動経路 96 か所。拡大時に表示")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Bundesinventar der Amphibienlaichgebiete", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("兩棲類產卵地", "amphibian sites", "両生類の産卵地"),
  },
  {
    key: "chDryMeadows", file: "ch_dry_meadows.pmtiles", sourceId: "ch-dry-meadows", srcMinzoom: 8, srcMaxzoom: 13, color: "#ffa41b", count: 9_809,
    parts: [fill("ch-dry-meadows-fill", "tww", 8, constGetter("tww"))],
    cats: one("tww", AMBER, "乾草原、乾牧場（TWW）", "Dry meadow / pasture (TWW)", "乾燥草地・放牧地（TWW）"),
    title: { props: ["name"], fallback: l3("乾草原", "Dry meadow", "乾燥草地") },
    fields: [OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家級乾草原與乾牧場清冊（2025 修訂）9,809 面（同一物件可分多塊）；放大後顯示", "BAFU inventory of dry meadows and pastures (2025 revision): 9,809 polygons (one object may have several parts); shown when zoomed in", "BAFU 国の乾燥草地・放牧地目録（2025 改訂）9,809 面（1 物件が複数面の場合あり）。拡大時に表示")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Inventar der Trockenwiesen und -weiden (TWW)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("乾草原", "dry meadows", "乾燥草地"),
  },
  {
    key: "chLandscapesBln", file: "ch_landscapes_bln.pmtiles", sourceId: "ch-landscapes-bln", srcMinzoom: 5, srcMaxzoom: 13, color: "#0c9743", count: 174,
    parts: [fill("ch-bln-fill", "bln", 5, constGetter("bln"))],
    cats: one("bln", GREEN, "國家級景觀與自然紀念物（BLN）", "Landscape and natural monument of national importance (BLN)", "国の重要景観・天然記念物（BLN）"),
    title: { props: ["name"], fallback: l3("BLN 景觀", "BLN landscape", "BLN 景観") },
    fields: [{ prop: "part", label: l3("分區", "Part", "区画"), unlessSameAs: "name" }, OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU 聯邦景觀與自然紀念物清冊（BLN）174 面", "BAFU Federal Inventory of Landscapes and Natural Monuments (BLN): 174 polygons", "BAFU 連邦景観・天然記念物目録（BLN）174 面")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Bundesinventar der Landschaften und Naturdenkmäler (BLN)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.4, loading: loading("BLN 景觀", "BLN landscapes", "BLN 景観"),
  },
  {
    key: "chRamsar", file: "ch_ramsar.pmtiles", sourceId: "ch-ramsar", srcMinzoom: 5, srcMaxzoom: 13, color: "#00daff", count: 21,
    parts: [fill("ch-ramsar-fill", "ramsar", 5, constGetter("ramsar"))],
    cats: one("ramsar", CYAN, "Ramsar 國際重要濕地", "Ramsar wetland of international importance", "ラムサール条約湿地"),
    title: { props: ["name"], fallback: l3("Ramsar 濕地", "Ramsar site", "ラムサール条約湿地") },
    fields: [OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU Ramsar 濕地 21 面", "BAFU Ramsar sites: 21 polygons", "BAFU ラムサール条約湿地 21 面")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Ramsar-Gebiete", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.6, loading: loading("Ramsar 濕地", "Ramsar sites", "ラムサール条約湿地"),
  },
  // ═════════════════════════ 補洞（2026-12-14）：次要來源漏上 ═════════════════════════
  {
    key: "chRhineWaterway", file: "ch_rhine_waterway.pmtiles", sourceId: "ch-rhine-waterway", srcMinzoom: 4, srcMaxzoom: 13, color: BLUE, count: 2,
    parts: [
      line("ch-rhine-waterway-line", "waterway", 4, constGetter("existing"), { filter: ["==", ["get", "status"], "existing"], lineWidth: { existing: [4, 7] } }),
      line("ch-rhine-waterway-reserved-line", "waterway", 4, constGetter("reserved"), { filter: ["==", ["get", "status"], "reserved"], lineWidth: { reserved: [2.5, 4.5] }, dashed: true }),
    ],
    cats: [
      idc("existing", BLUE, "可通行大型貨船", "Navigable for large cargo vessels", "大型貨物船が航行可能", { parts: ["ch-rhine-waterway-line"] }),
      idc("reserved", BLUE, "保留用地（虛線，尚未通航）", "Corridor reserved, not navigable yet (dashed)", "将来のための確保区間（破線、未開通）", { parts: ["ch-rhine-waterway-reserved-line"] }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("萊茵水道", "Rhine waterway", "ライン川水路") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { existing: l3("可通行大型貨船", "Navigable for large cargo vessels", "大型貨物船が航行可能"), reserved: l3("保留用地（虛線，尚未通航）", "Corridor reserved, not navigable yet (dashed)", "将来のための確保区間（破線、未開通）") } },
      { prop: "km", label: l3("長度", "Length", "延長"), kind: "num", digits: 1, unit: "km" },
      { prop: "modified", label: l3("計畫修訂日", "Plan last modified", "計画の改訂日") },
    ],
    legendNotes: [l3("聯邦航運設施部門計畫的 2 段水道：Basel–Rheinfelden 已通航大型貨船，Rheinfelden–Aare 河口只是保留用地", "Two reaches in the federal sectoral plan for shipping: Basel–Rheinfelden carries large cargo vessels; Rheinfelden–Aare mouth is only reserved", "連邦の航行施設部門計画にある 2 区間：Basel–Rheinfelden は大型貨物船が航行、Rheinfelden–アーレ川河口は用地確保のみ")],
    popupNotes: [], sourceOrg: "Bundesamt für Verkehr BAV — Sachplan Infrastruktur Schifffahrt (SIF)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.9, loading: loading("萊茵大型航運水道", "Rhine waterway", "ライン川の大型船水路"),
  },
  {
    key: "chShippingLines", file: "ch_shipping_lines.pmtiles", sourceId: "ch-shipping-lines", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 474,
    parts: [
      line("ch-shipping-lines-line", "lines", 4, {
        expr: ["case", ["==", ["get", "kind"], "car_ferry"], "car_ferry", ["==", ["get", "season"], "all_year"], "all_year", "seasonal"],
        js: (p) => (p.kind === "car_ferry" ? "car_ferry" : p.season === "all_year" ? "all_year" : "seasonal"),
      }, { lineWidth: { car_ferry: [3, 5], all_year: [1.5, 2.8], seasonal: [1.1, 2.2] } }),
      point("ch-shipping-landings-circle", "landings", 4, constGetter("landing")),
    ],
    cats: [
      idc("car_ferry", MAGENTA, "汽車渡輪", "Car ferry", "カーフェリー", { parts: ["ch-shipping-lines-line"] }),
      idc("all_year", LIME, "定期航線（全年）", "Scheduled line, all year", "定期航路（通年）", { parts: ["ch-shipping-lines-line"] }),
      idc("seasonal", TEAL, "定期航線（季節性）", "Scheduled line, seasonal", "定期航路（季節運航）", { parts: ["ch-shipping-lines-line"] }),
      idc("landing", VIOLET, "渡船靠岸處（不在大眾運輸站名冊）", "Ferry landing not in the public transport stop register", "渡し船の着岸場（公共交通停留所台帳にないもの）", { parts: ["ch-shipping-landings-circle"], radius: 4.5 }),
    ],
    title: { props: ["name"], fallback: l3("航線", "Shipping line", "航路") },
    fields: [
      { prop: "season", label: l3("營運", "Service", "運航"), map: { all_year: l3("全年", "All year", "通年"), seasonal: l3("季節性", "Seasonal", "季節運航") } },
      { prop: "scope", label: l3("範圍", "Scope", "範囲"), map: { national: l3("國內", "National", "国内"), international: l3("跨國", "International", "国際") } },
    ],
    legendNotes: [
      l3("swisstopo 航線 439 段（全年 95、季節性 341、汽車渡輪 3）與渡船靠岸處 35 處；定期船的停靠站在「大眾運輸站」層", "439 line segments from swisstopo (95 all year, 341 seasonal, 3 car ferry) and 35 ferry landings; scheduled boat stops are in the public transport stops layer", "swisstopo の航路 439 区間（通年 95、季節 341、カーフェリー 3）と渡し船の着岸場 35 か所。定期船の乗り場は「公共交通の停留所」レイヤー"),
      l3("路線為 1:200,000 概略位置，不是時刻表；與鄰國共有的湖只畫碰到瑞士的線段", "Lines are drawn at 1:200,000 and are not a timetable; on shared lakes only segments touching Switzerland are shown", "1:200,000 の概略線で時刻表ではない。国境の湖はスイスに接する区間のみ表示"),
    ],
    popupNotes: [{ text: l3("航線名稱：來源無資料", "Line name: no data in the source", "航路名：出典にデータなし"), when: (p) => p.name == null && p.kind !== "landing" }],
    sourceOrg: "swisstopo — swissTLMRegio 2026, swissNAMES3D 2026", sourceUrl: "https://www.swisstopo.admin.ch/de/landschaftsmodell-swisstlmregio",
    license: SWISSTOPO_L, fetchedAt: CH_FILL_AT, opacity: 0.9, loading: loading("湖泊與河川航線", "lake and river lines", "湖・河川の航路"),
  },
  {
    key: "chHarboursOsm", file: "ch_harbours_osm.pmtiles", sourceId: "ch-harbours-osm", srcMinzoom: 4, srcMaxzoom: 14, color: PINK, count: 448,
    parts: [point("ch-harbours-osm-circle", "harbours", 4, propGetter("kind"), { lowZoomPoint: { zoom: [7, 11], radius: 0.5, radiusByCat: { cargo: 0.75 }, opacity: 0.9, stroke: 0 } })],
    cats: [
      idc("cargo", ORANGE, "貨運港、裝卸場", "Cargo port or loading dock", "貨物港・積み込み場", { radius: 7 }),
      idc("marina", PINK, "遊艇碼頭", "Marina", "マリーナ"),
      idc("harbour", OLIVE, "其他港口、船隻停泊處", "Other harbour or mooring basin", "その他の港・係留地"),
    ],
    title: { props: ["name"], fallback: l3("港口", "Harbour", "港") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { cargo: l3("貨運港、裝卸場", "Cargo port or loading dock", "貨物港・積み込み場"), marina: l3("遊艇碼頭", "Marina", "マリーナ"), harbour: l3("其他港口、船隻停泊處", "Other harbour or mooring basin", "その他の港・係留地") } },
      ...NAME_OP,
      { prop: "capacity", label: l3("泊位數", "Berths", "係留数"), kind: "num" },
      { prop: "locode", label: l3("港口代碼（UN/LOCODE）", "UN/LOCODE", "港コード（UN/LOCODE）"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("OSM 遊艇碼頭 419 處、貨運港 9 處、其他 20 處；萊茵貨運港集中在 Basel 與 Birsfelden", "419 marinas, 9 cargo ports and 20 other harbours from OSM; the Rhine cargo ports are in Basel and Birsfelden", "OSM のマリーナ 419・貨物港 9・その他 20。ライン川の貨物港はバーゼルとビルスフェルデン"),
      OSM_NOTE,
    ],
    popupNotes: [{ text: l3("泊位數：OSM 未標", "Berths: not tagged in OSM", "係留数：OSM に記載なし"), when: (p) => p.capacity == null && p.kind === "marina" }],
    sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL_L, fetchedAt: CH_FETCHED_AT, opacity: 0.95, loading: loading("港口與遊艇碼頭", "harbours and marinas", "港・マリーナ"),
  },
  {
    key: "chNavMarksOsm", file: "ch_nav_marks_osm.pmtiles", sourceId: "ch-nav-marks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 1_416,
    parts: [point("ch-nav-marks-osm-circle", "marks", 4, propGetter("kind"), { small: true, lowZoomPoint: { zoom: [7, 12], radius: 0.45, radiusByCat: { storm_warning: 0.7 }, opacity: 0.85, stroke: 0 } })],
    cats: [
      idc("storm_warning", AMBER, "暴風警示燈", "Storm-warning light", "暴風警告灯", { radius: 5.5 }),
      idc("light", CYAN, "燈塔、港燈", "Lighthouse or harbour light", "灯台・港の灯"),
      idc("beacon", GREEN, "立標、樁", "Beacon or pile", "立標・杭"),
      idc("buoy", CREAM, "浮標（多為水域界線）", "Buoy (mostly zone limits)", "ブイ（多くは水域の境界）"),
      idc("notice", GREY, "水上標誌牌", "Waterway notice board", "水上の標識板"),
    ],
    title: { props: ["name"], fallback: l3("助航設施", "Navigation mark", "航路標識"), fallbackBy: { prop: "kind", map: {
      storm_warning: l3("暴風警示燈", "Storm-warning light", "暴風警告灯"), light: l3("港燈", "Harbour light", "港の灯"), beacon: l3("立標", "Beacon", "立標"), buoy: l3("浮標", "Buoy", "ブイ"), notice: l3("水上標誌牌", "Notice board", "標識板"),
    } } },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { storm_warning: l3("暴風警示燈", "Storm-warning light", "暴風警告灯"), light: l3("燈塔、港燈", "Lighthouse or harbour light", "灯台・港の灯"), beacon: l3("立標、樁", "Beacon or pile", "立標・杭"), buoy: l3("浮標（多為水域界線）", "Buoy (mostly zone limits)", "ブイ（多くは水域の境界）"), notice: l3("水上標誌牌", "Waterway notice board", "水上の標識板") } },
      { prop: "seamark_type", label: l3("類型（OSM 標籤）", "Type (OSM tag)", "種別（OSM タグ）"), kind: "code" },
      { prop: "colour", label: l3("顏色（OSM 標籤）", "Colour (OSM tag)", "色（OSM タグ）"), kind: "code" },
      { prop: "character", label: l3("燈質", "Light character", "灯質"), kind: "code" },
      { prop: "notice", label: l3("標誌內容（OSM 標籤）", "Notice (OSM tag)", "標識の内容（OSM タグ）"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("OSM 助航設施 1,416 座：暴風警示燈 52、燈 216、立標 430、浮標 622、標誌牌 96；各州水警設置，沒有全國名冊", "1,416 marks from OSM: 52 storm-warning lights, 216 lights, 430 beacons, 622 buoys and 96 notice boards; set by cantonal lake police, no national register", "OSM の標識 1,416 基：暴風警告灯 52・灯 216・立標 430・ブイ 622・標識板 96。各州の湖上警察が設置し全国台帳はない"),
      l3("登錄密度依地區差很多，不可用於航行", "Mapping density varies widely by region; not for navigation", "登録密度は地域差が大きい。航行には使用不可"),
    ],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL_L, fetchedAt: CH_FETCHED_AT, opacity: 0.9, loading: loading("助航設施", "navigation marks", "航路標識"),
  },
  {
    key: "chSharedMobility", file: "ch_shared_mobility.pmtiles", sourceId: "ch-shared-mobility", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 11_160,
    parts: [point("ch-shared-mobility-circle", "stations", 4, propGetter("kind"), { small: true, lowZoomPoint: { zoom: [7, 12], radius: 0.3, opacity: 0.85, stroke: 0 } })],
    cats: [
      idc("bike_scooter", CYAN, "單車、滑板車（含電子圍欄停車區）", "Bikes and scooters (incl. geofenced parking)", "自転車・キックスクーター（仮想駐輪区画含む）"),
      idc("car", ORANGE, "共享汽車", "Car sharing", "カーシェア"),
      idc("on_demand", VIOLET, "預約小巴上下車點（mybuxi）", "On-demand minibus stop (mybuxi)", "予約制ミニバス乗降場（mybuxi）"),
      idc("cargo_bike", MAGENTA, "載貨單車", "Cargo bikes", "カーゴバイク", { radius: 4 }),
    ],
    title: { props: ["name"], fallback: l3("共享運具站", "Shared mobility station", "シェアモビリティの拠点") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { bike_scooter: l3("單車、滑板車（含電子圍欄停車區）", "Bikes and scooters (incl. geofenced parking)", "自転車・キックスクーター（仮想駐輪区画含む）"), car: l3("共享汽車", "Car sharing", "カーシェア"), on_demand: l3("預約小巴上下車點（mybuxi）", "On-demand minibus stop (mybuxi)", "予約制ミニバス乗降場（mybuxi）"), cargo_bike: l3("載貨單車", "Cargo bikes", "カーゴバイク") } },
      { prop: "provider", label: l3("業者", "Provider", "事業者") },
      { prop: "capacity", label: l3("車位數", "Capacity", "収容台数"), kind: "num" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("聯邦能源局彙整的站點 11,160 處：單車與滑板車 6,678、預約小巴 2,117、共享汽車 2,066、載貨單車 299；拉遠只顯示部分點", "11,160 stations compiled by the Federal Office of Energy: 6,678 bike and scooter, 2,117 on-demand bus, 2,066 car and 299 cargo bike; thinned when zoomed out", "連邦エネルギー庁がまとめた拠点 11,160：自転車・スクーター 6,678、予約バス 2,117、カーシェア 2,066、カーゴバイク 299。縮小時は一部のみ"),
      l3("站點位置快照，不含當下可借車輛；私人車主出租的汽車（2EM）不收", "Snapshot of station locations, not current availability; privately owned peer-to-peer cars (2EM) are left out", "拠点位置のスナップショットで利用可能台数は含まない。個人所有車の貸し出し（2EM）は除外"),
    ],
    popupNotes: [{ text: l3("車位數：業者沒有提供", "Capacity: not supplied by the provider", "収容台数：事業者の提供なし"), when: (p) => p.capacity == null }],
    sourceOrg: "Bundesamt für Energie BFE — sharedmobility.ch", sourceUrl: "https://sharedmobility.ch/",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.8, loading: loading("共享運具站點", "shared mobility stations", "シェアモビリティ拠点"),
  },
  {
    key: "chCycleRoutes", file: "ch_cycle_routes.pmtiles", sourceId: "ch-cycle-routes", srcMinzoom: 4, srcMaxzoom: 13, color: BLUE, count: 536,
    parts: [line("ch-cycle-routes-line", "routes", 4, propGetter("kind"), { lineWidth: { bike: [1.1, 2.4], mtb: [0.7, 1.8], skate: [1.6, 3] } })],
    cats: [
      idc("bike", BLUE, "單車（Veloland）", "Cycling (Veloland)", "サイクリング（Veloland）"),
      idc("mtb", ORANGE, "登山車（Mountainbikeland）", "Mountain biking (Mountainbikeland)", "マウンテンバイク（Mountainbikeland）"),
      idc("skate", CYAN, "直排輪（Skatingland）", "Skating (Skatingland)", "インラインスケート（Skatingland）"),
    ],
    title: { props: ["name"], fallback: l3("路線", "Route", "ルート") },
    fields: ROUTE_FIELDS,
    legendNotes: [
      l3("SchweizMobil 有編號的路線 536 列（單車 193、登山車 321、直排輪 22）；長度與爬升是整條路線的標示值", "536 numbered SchweizMobil route records (193 cycling, 321 mountain bike, 22 skating); length and climb refer to the whole route", "SchweizMobil の番号付きルート 536 件（自転車 193・MTB 321・スケート 22）。距離と獲得標高はルート全体の値"),
    ],
    popupNotes: [], sourceOrg: "ASTRA／SchweizMobil — Veloland, Mountainbikeland, Skatingland", sourceUrl: "https://schweizmobil.ch/",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.85, loading: loading("單車與直排輪路線", "cycling and skating routes", "サイクリング・スケートルート"),
  },
  {
    key: "chHikingRoutes", file: "ch_hiking_routes.pmtiles", sourceId: "ch-hiking-routes", srcMinzoom: 4, srcMaxzoom: 13, color: GREEN, count: 443,
    parts: [line("ch-hiking-routes-line", "routes", 4, propGetter("level"), { lineWidth: { national: [1.8, 3.2], regional: [1.2, 2.4], local: [0.9, 2], barrier_free: [1.6, 3] } })],
    cats: [
      idc("national", MAGENTA, "國家級長程路線", "National long-distance route", "全国ルート"),
      idc("regional", GREEN, "區域路線", "Regional route", "地域ルート"),
      idc("local", LIME, "地方路線", "Local route", "ローカルルート"),
      idc("barrier_free", VIOLET, "無障礙路線", "Barrier-free route", "バリアフリールート"),
    ],
    title: { props: ["name"], fallback: l3("健行路線", "Hiking route", "ハイキングルート") },
    fields: ROUTE_FIELDS,
    legendNotes: [
      l3("SchweizMobil 有編號的健行路線 443 條（國家級 7、區域 73、地方 274、無障礙 89）；不是全國步道網", "443 numbered SchweizMobil hiking routes (7 national, 73 regional, 274 local, 89 barrier-free); not the full trail network", "SchweizMobil の番号付きハイキングルート 443 本（全国 7・地域 73・ローカル 274・バリアフリー 89）。全国の遊歩道網ではない"),
    ],
    popupNotes: [], sourceOrg: "ASTRA／SchweizMobil — Wanderland", sourceUrl: "https://schweizmobil.ch/",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.85, loading: loading("健行路線", "hiking routes", "ハイキングルート"),
  },
  {
    key: "chDroneZones", file: "ch_drone_zones.pmtiles", sourceId: "ch-drone-zones", srcMinzoom: 4, srcMaxzoom: 13, color: MAGENTA, count: 1_283,
    parts: [fill("ch-drone-zones-fill", "zones", 4, propGetter("rule"), { lowZoomHalo: { maxzoom: 7, width: [1, 1], blur: [0.4, 0.4], opacity: 0.6 } })],
    cats: [
      idc("all", MAGENTA, "所有無人機都要許可", "Permission needed for any drone", "すべてのドローンで許可が必要"),
      idc("over250g", AMBER, "250 克以上要許可", "Permission needed above 250 g", "250 g 超で許可が必要"),
      idc("over250g_120m", BLUE, "250 克以上、離地 120 公尺以上要許可", "Permission needed above 250 g and 120 m", "250 g 超かつ地上 120 m 以上で許可が必要"),
    ],
    title: { props: ["name", "identifier"], fallback: l3("無人機限制區", "Drone restriction zone", "ドローン規制区域") },
    fields: [
      { prop: "rule", label: l3("限制", "Rule", "規制"), map: { all: l3("所有無人機都要許可", "Permission needed for any drone", "すべてのドローンで許可が必要"), over250g: l3("250 克以上要許可", "Permission needed above 250 g", "250 g 超で許可が必要"), over250g_120m: l3("250 克以上、離地 120 公尺以上要許可", "Permission needed above 250 g and 120 m", "250 g 超かつ地上 120 m 以上で許可が必要") } },
      { prop: "reason", label: l3("理由", "Reason", "理由"), map: { nature: l3("自然保護", "Nature protection", "自然保護"), sensitive: l3("敏感設施", "Sensitive site", "重要施設"), air_traffic: l3("飛航安全", "Air traffic", "航空交通") } },
      { prop: "lower_m", label: l3("下限高度", "Lower limit", "下限高度"), kind: "num", unit: "m" },
      { prop: "upper_m", label: l3("上限高度", "Upper limit", "上限高度"), kind: "num", unit: "m" },
      { prop: "upper_ref", label: l3("高度基準（AGL 離地、AMSL 海拔）", "Height reference (AGL / AMSL)", "高度基準（AGL 対地・AMSL 海抜）"), kind: "code" },
      { prop: "start", label: l3("開始", "From", "開始") }, { prop: "end", label: l3("結束", "Until", "終了") },
      { prop: "authority", label: l3("主管機關", "Authority", "所管機関") },
      { prop: "identifier", label: l3("編號", "Identifier", "識別番号"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("聯邦民航局的無人機限制區 1,283 面（自然保護 820、敏感設施 282、飛航安全 181）；約每月改版，飛行前請查官方最新圖", "1,283 drone zones from the civil aviation office (820 nature, 282 sensitive sites, 181 air traffic); revised often — check the official map before flying", "連邦民間航空局のドローン規制区域 1,283 面（自然保護 820・重要施設 282・航空交通 181）。改訂が多いため飛行前に公式地図を確認"),
      l3("不含臨時航空限制與軍事活動空域", "Temporary restrictions and military activity areas are not included", "臨時の飛行制限と軍事活動空域は含まない"),
    ],
    popupNotes: [
      { text: l3("上限高度：來源沒有填，不代表沒有限制", "Upper limit: blank in the source, which does not mean unlimited", "上限高度：出典に記載なし（制限なしの意味ではない）"), when: (p) => p.upper_m == null },
      { text: l3("只在標示期間生效", "In force only during the dates shown", "表示期間のみ有効"), when: (p) => p.permanent === "no" },
    ],
    sourceOrg: "Bundesamt für Zivilluftfahrt BAZL — Geografische UAS-Gebiete", sourceUrl: "https://www.bazl.admin.ch/bazl/de/home/drohnen.html",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.4, loading: loading("無人機限制區", "drone zones", "ドローン規制区域"),
  },
  {
    key: "chLeisureFacilities", file: "ch_named_places.pmtiles", sourceId: "ch-leisure-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 1_724,
    parts: [point("ch-leisure-facilities-circle", "facilities", 4, propGetter("kind"), { lowZoomPoint: { zoom: [7, 11], radius: 0.5, opacity: 0.9, stroke: 0 } })],
    cats: [
      idc("pool", CYAN, "游泳池", "Swimming pool", "プール"),
      idc("camping", GREEN, "露營場", "Campsite", "キャンプ場"),
      idc("golf", LIME, "高爾夫球場", "Golf course", "ゴルフ場"),
      idc("leisure", AMBER, "遊樂休閒場", "Leisure facility", "レジャー施設"),
      idc("zoo", MAGENTA, "動物園", "Zoo", "動物園"),
    ],
    title: { props: ["name"], fallback: l3("休閒設施", "Leisure facility", "レジャー施設") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { pool: l3("游泳池", "Swimming pool", "プール"), camping: l3("露營場", "Campsite", "キャンプ場"), golf: l3("高爾夫球場", "Golf course", "ゴルフ場"), leisure: l3("遊樂休閒場", "Leisure facility", "レジャー施設"), zoo: l3("動物園", "Zoo", "動物園") } },
      { prop: "elevation_m", label: l3("海拔", "Elevation", "標高"), kind: "num", unit: "m" }, ...GD_FIELDS],
    legendNotes: [l3("swissNAMES3D 有命名的場地 1,724 處（游泳池 854、露營場 441、高爾夫 198、遊樂休閒場 143、動物園 88），點是場地中心；沒有命名的不在內", "1,724 named facilities in swissNAMES3D (854 pools, 441 campsites, 198 golf courses, 143 leisure facilities, 88 zoos), shown at their centre; unnamed ones are missing", "swissNAMES3D の名称付き施設 1,724（プール 854・キャンプ場 441・ゴルフ場 198・レジャー施設 143・動物園 88）。点は中心位置で、名称のない施設は含まない")],
    popupNotes: [], sourceOrg: "swisstopo — swissNAMES3D 2026", sourceUrl: SWISSNAMES_URL,
    license: SWISSTOPO_L, fetchedAt: CH_FILL_AT, opacity: 0.9, loading: loading("休閒設施", "leisure facilities", "レジャー施設"),
  },
  {
    key: "chNaturalSights", file: "ch_named_places.pmtiles", sourceId: "ch-natural-sights", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 589,
    parts: [point("ch-natural-sights-circle", "sights", 4, propGetter("kind"), { lowZoomPoint: { zoom: [7, 10], radius: 0.65, opacity: 0.95, stroke: 0 } })],
    cats: [
      idc("waterfall", BLUE, "瀑布", "Waterfall", "滝"),
      idc("cave", VIOLET, "洞穴", "Cave", "洞窟"),
      idc("viewpoint", ORANGE, "觀景點", "Viewpoint", "展望地点"),
      idc("boulder", OLIVE, "冰河漂礫", "Erratic boulder", "迷子石"),
      idc("spring", TEAL, "湧泉", "Spring", "湧水"),
    ],
    title: { props: ["name"], fallback: l3("自然景點", "Natural sight", "自然の見どころ") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { waterfall: l3("瀑布", "Waterfall", "滝"), cave: l3("洞穴", "Cave", "洞窟"), viewpoint: l3("觀景點", "Viewpoint", "展望地点"), boulder: l3("冰河漂礫", "Erratic boulder", "迷子石"), spring: l3("湧泉", "Spring", "湧水") } },
      { prop: "elevation_m", label: l3("海拔", "Elevation", "標高"), kind: "num", unit: "m" }, ...GD_FIELDS],
    legendNotes: [l3("swissNAMES3D 有命名的自然地物 589 處（洞穴 162、瀑布 157、觀景點 94、漂礫 90、湧泉 86）；沒有命名的不在內", "589 named natural features in swissNAMES3D (162 caves, 157 waterfalls, 94 viewpoints, 90 boulders, 86 springs); unnamed ones are missing", "swissNAMES3D の名称付き自然地物 589（洞窟 162・滝 157・展望地点 94・迷子石 90・湧水 86）。名称のないものは含まない")],
    popupNotes: [], sourceOrg: "swisstopo — swissNAMES3D 2026", sourceUrl: SWISSNAMES_URL,
    license: SWISSTOPO_L, fetchedAt: CH_FILL_AT, opacity: 0.95, loading: loading("自然景點", "natural sights", "自然の見どころ"),
  },
  {
    key: "chUnescoNature", file: "ch_unesco_nature.pmtiles", sourceId: "ch-unesco-nature", srcMinzoom: 4, srcMaxzoom: 13, color: CYAN, count: 8,
    parts: [fill("ch-unesco-nature-fill", "sites", 4, propGetter("zone"), { lowZoomHalo: { maxzoom: 9, width: [2.5, 1.5], blur: [1, 0.6], opacity: 0.8 } })],
    cats: [
      idc("property", CYAN, "世界自然遺產範圍", "World Heritage property", "世界自然遺産の範囲"),
      idc("buffer", CREAM, "緩衝區", "Buffer zone", "緩衝地帯"),
    ],
    title: { props: ["name"], fallback: l3("世界自然遺產", "Natural World Heritage site", "世界自然遺産") },
    fields: [
      { prop: "zone", label: l3("類別", "Category", "区分"), map: { property: l3("世界自然遺產範圍", "World Heritage property", "世界自然遺産の範囲"), buffer: l3("緩衝區", "Buffer zone", "緩衝地帯") } },
      { prop: "since", label: l3("列入年", "Inscribed", "登録年"), kind: "year" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "unesco_id", label: l3("UNESCO 編號", "UNESCO ID", "UNESCO 番号"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("瑞士 4 處世界自然遺產：少女峰–阿萊奇、Monte San Giorgio、Sardona 地質構造區、古老山毛櫸林；範圍 5 面、緩衝區 3 面", "Switzerland's four natural World Heritage sites — Jungfrau-Aletsch, Monte San Giorgio, Sardona and the ancient beech forests: 5 property and 3 buffer polygons", "スイスの世界自然遺産 4 件（ユングフラウ＝アレッチュ、モンテ・サン・ジョルジョ、サルドナ、古代ブナ林）。範囲 5 面・緩衝地帯 3 面")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — UNESCO-Weltnaturerbe", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.45, loading: loading("世界自然遺產", "natural World Heritage sites", "世界自然遺産"),
  },
  {
    key: "chThermalWaters", file: "ch_thermal_waters.pmtiles", sourceId: "ch-thermal-waters", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 208,
    parts: [point("ch-thermal-waters-circle", "waters", 4, propGetter("kind"))],
    cats: [
      idc("bath", ORANGE, "溫泉浴場使用中", "Used for thermal baths", "温泉浴場で利用", { radius: 6.5 }),
      idc("heat", AMBER, "取熱", "Heat extraction", "熱利用"),
      idc("drinking", BLUE, "飲用、礦泉水", "Drinking or mineral water", "飲用・鉱泉水"),
      idc("research", VIOLET, "研究井", "Research borehole", "研究用の井戸"),
      idc("unused", GREY, "未利用、用途不明", "Unused or use unknown", "未利用・用途不明"),
    ],
    title: { props: ["name"], fallback: l3("熱水點", "Thermal water point", "温水地点") },
    fields: [
      { prop: "kind", label: l3("用途", "Use", "用途"), map: { bath: l3("溫泉浴場使用中", "Used for thermal baths", "温泉浴場で利用"), heat: l3("取熱", "Heat extraction", "熱利用"), drinking: l3("飲用、礦泉水", "Drinking or mineral water", "飲用・鉱泉水"), research: l3("研究井", "Research borehole", "研究用の井戸"), unused: l3("未利用、用途不明", "Unused or use unknown", "未利用・用途不明") } },
      { prop: "origin", label: l3("出水方式", "Origin", "湧出の形"), map: { borehole: l3("鑽井", "Borehole", "ボーリング孔"), spring: l3("天然湧泉", "Spring", "自然湧出"), tunnel: l3("隧道湧水", "Tunnel inflow", "トンネル湧水") } },
      { prop: "temp_c", label: l3("水溫", "Water temperature", "水温"), kind: "num", digits: 1, unit: "°C" },
      { prop: "discharge_l_min", label: l3("出水量（公升／分）", "Discharge (l/min)", "湧出量（L/分）") },
      { prop: "mineral_mg_l", label: l3("礦化度", "Mineralisation", "鉱化度"), kind: "num", unit: "mg/L" },
      { prop: "chem_type", label: l3("水質型", "Chemical type", "泉質型"), kind: "code" },
      { prop: "measured", label: l3("量測時間", "Measured", "測定時期") },
      { prop: "samples", label: l3("取樣筆數", "Samples", "試料数"), kind: "num" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("swisstopo 熱水紀錄 208 處（鑽井 94、天然湧泉 64、隧道湧水 50），浴場使用中的 46 處；多數不是可泡的溫泉", "208 thermal-water points from swisstopo (94 boreholes, 64 springs, 50 tunnel inflows), 46 used for baths; most are not places to bathe", "swisstopo の温水記録 208 地点（ボーリング 94・自然湧出 64・トンネル湧水 50）。浴場で利用中は 46、多くは入浴できる温泉ではない"),
      l3("水溫是取樣當時的值，有些在 1980 年代量；同一口井有多筆取樣時顯示水溫最高的一筆", "Temperatures are as sampled, some in the 1980s; where a well has several samples the warmest is shown", "水温は採取時の値で 1980 年代の測定もある。同じ井戸に複数の試料がある場合は最も高い水温を表示"),
    ],
    popupNotes: [{ text: l3("水溫：來源無資料", "Temperature: no data in the source", "水温：出典にデータなし"), when: (p) => p.temp_c == null }],
    sourceOrg: "swisstopo — Thermale Wässer", sourceUrl: "https://map.geo.admin.ch/?layers=ch.swisstopo.geologie-thermale_waesser",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.95, loading: loading("溫泉與熱水井", "thermal waters", "温泉・温水井"),
  },
  {
    key: "chHistoricEarthquakes", file: "ch_historic_earthquakes.pmtiles", sourceId: "ch-historic-earthquakes", srcMinzoom: 4, srcMaxzoom: 13, color: ORANGE, count: 97,
    parts: [point("ch-historic-earthquakes-circle", "events", 4, constGetter("quake"), {
      largeOnTop: { fillOpacity: 0.3 },
      size: { prop: "magnitude", title: l3("規模（推定）", "Magnitude (estimated)", "マグニチュード（推定）"), bands: [{ min: 0, radius: 4, label: "<5.0" }, { min: 5, radius: 7, label: "5.0–5.9" }, { min: 6, radius: 12, label: "≥6.0" }] },
    })],
    sizeLegend: [{ prop: "magnitude", title: l3("規模（推定）", "Magnitude (estimated)", "マグニチュード（推定）"), bands: [{ min: 0, radius: 4, label: "<5.0" }, { min: 5, radius: 7, label: "5.0–5.9" }, { min: 6, radius: 12, label: "≥6.0" }] }],
    cats: one("quake", ORANGE, "歷史地震（震央推定）", "Historical earthquake (estimated epicentre)", "歴史地震（震央は推定）"),
    title: { props: ["place"], fallback: l3("歷史地震", "Historical earthquake", "歴史地震") },
    fields: [
      { prop: "date", label: l3("日期", "Date", "日付") },
      { prop: "magnitude", label: l3("規模（推定）", "Magnitude (estimated)", "マグニチュード（推定）"), kind: "num", digits: 1 },
      { prop: "intensity", label: l3("最大震度（EMS-98）", "Epicentral intensity (EMS-98)", "震央震度（EMS-98）"), kind: "code" },
      { prop: "depth_km", label: l3("深度（公里）", "Depth (km)", "深さ（km）"), kind: "code" },
      { prop: "position_uncertainty_km", label: l3("位置誤差（公里）", "Position uncertainty (km)", "位置の誤差（km）"), kind: "code" },
      { prop: "magnitude_uncertainty", label: l3("規模誤差", "Magnitude uncertainty", "規模の誤差"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("1295–1991 年、規模約 4 以上的地震 97 筆（含 1356 年 Basel 大地震，規模 6.6）；1975 年後的在「地震」層", "97 earthquakes of about magnitude 4 and above, 1295–1991, including Basel 1356 (6.6); events since 1975 are in the earthquakes layer", "1295〜1991 年の規模 4 程度以上の地震 97 件（1356 年バーゼル地震 6.6 を含む）。1975 年以降は「地震」レイヤー"),
      l3("早期事件由史料推定，位置可能差到數十公里", "Early events are inferred from written records; locations may be tens of kilometres off", "古い地震は史料からの推定で、位置は数十 km ずれることがある"),
    ],
    popupNotes: [{ text: l3("深度：來源無資料", "Depth: no data in the source", "深さ：出典にデータなし"), when: (p) => p.depth_km == null }],
    sourceOrg: "BAFU／SED — Historische Erdbeben (ECOS-09)", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.9, loading: loading("歷史地震", "historical earthquakes", "歴史地震"),
  },
  {
    key: "chNaturalEvents", file: "ch_natural_events.pmtiles", sourceId: "ch-natural-events", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 70_635,
    // 顏色與「山區危險提示圖」同義同色（落石、崩塌、雪崩、水）
    parts: [point("ch-natural-events-circle", "events", 4, mapGetter("process", { water: "water", avalanche: "avalanche", landslide: "landslide", rockfall: "rockfall", subsidence: "subsidence" }), { small: true, lowZoomPoint: { zoom: [7, 12], radius: 0.3, opacity: 0.8, stroke: 0 } })],
    cats: [
      idc("water", BLUE, "洪水、土石流", "Flood or debris flow", "洪水・土石流"),
      idc("avalanche", CYAN, "雪崩", "Avalanche", "雪崩"),
      idc("landslide", AMBER, "崩塌、滑動", "Landslide", "地すべり・崩壊"),
      idc("rockfall", ORANGE, "落石、岩崩", "Rockfall", "落石・岩盤崩落"),
      idc("subsidence", VIOLET, "地面陷落", "Collapse or subsidence", "陥没・沈下"),
    ],
    otherColor: GREY, otherLabel: l3("其他", "Other", "その他"),
    title: { props: ["municipality"], fallback: l3("自然災害事件", "Natural hazard event", "自然災害"), fallbackBy: { prop: "process", map: EVENT_TYPE } },
    fields: [
      { prop: "process", label: l3("主要過程", "Main process", "主な現象"), map: EVENT_TYPE },
      { prop: "year", label: l3("年份", "Year", "年"), kind: "year" },
      { prop: "water", label: l3("河流", "Watercourse", "河川") },
      { prop: "damage", label: l3("有無災損", "Damage", "被害の有無"), map: YES_NO },
      { prop: "damage_property", label: l3("財物、建物", "Property", "家屋・物件"), map: YES_NO },
      { prop: "damage_infrastructure", label: l3("道路、管線", "Infrastructure", "道路・ライフライン"), map: YES_NO },
      { prop: "damage_land", label: l3("農地、森林", "Farmland or forest", "農地・森林"), map: YES_NO },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("21 州上傳的災害事件 70,635 筆（1198 年至今，約 85% 在 1972 年後）；Vaud、Uri、Obwalden、Nidwalden、Basel-Stadt 未涵蓋", "70,635 events uploaded by 21 cantons (1198 to date, about 85% since 1972); Vaud, Uri, Obwalden, Nidwalden and Basel-Stadt are not covered", "21 州が登録した災害 70,635 件（1198 年〜、約 85% が 1972 年以降）。Vaud・Uri・Obwalden・Nidwalden・Basel-Stadt は未収録"),
      l3("各州登錄密度差很大，點多不代表災害較多；拉遠只顯示部分點", "Recording effort differs greatly between cantons, so more points does not mean more events; thinned when zoomed out", "登録の密度は州ごとに大きく異なり、点の多さは災害の多さではない。縮小時は一部のみ"),
    ],
    popupNotes: [
      { text: l3("年份：來源無資料", "Year: no data in the source", "年：出典にデータなし"), when: (p) => p.year == null },
      { text: l3("災損：來源沒有登錄，不代表沒有災損", "Damage: not recorded, which does not mean none", "被害：記録なし（被害がなかったという意味ではない）"), when: (p) => p.damage == null },
    ],
    sourceOrg: l3("各州 — Naturereigniskataster StorMe（geodienste.ch）", "Cantons — Naturereigniskataster StorMe (geodienste.ch)", "各州 — Naturereigniskataster StorMe（geodienste.ch）"), sourceUrl: "https://www.geodienste.ch/services/naturereigniskataster",
    license: GDI_L, fetchedAt: CH_FILL_AT, opacity: 0.7, loading: loading("自然災害事件", "natural hazard events", "自然災害の記録"),
  },
  {
    key: "chDeepGeothermal", file: "ch_deep_geothermal.pmtiles", sourceId: "ch-deep-geothermal", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 52,
    parts: [
      fill("ch-deep-geothermal-permits-fill", "permits", 4, propGetter("permit"), { fillOpacity: 0.45 }),
      point("ch-deep-geothermal-projects-circle", "projects", 4, propGetter("status")),
    ],
    cats: [
      idc("operating", GREEN, "計畫：運轉中", "Project: in operation", "計画：運転中", { parts: ["ch-deep-geothermal-projects-circle"], radius: 7 }),
      idc("development", AMBER, "計畫：開發、探勘中", "Project: under development or prospecting", "計画：開発・探査中", { parts: ["ch-deep-geothermal-projects-circle"], radius: 6 }),
      idc("abandoned", GREY, "計畫：已終止", "Project: abandoned", "計画：中止", { parts: ["ch-deep-geothermal-projects-circle"], radius: 5 }),
      idc("subsurface", MAGENTA, "地下探勘許可區", "Permit: subsurface exploration", "地下探査の許可区域", { parts: ["ch-deep-geothermal-permits-fill"] }),
      idc("surface", VIOLET, "地表勘查許可區", "Permit: prospection from the surface", "地表探査の許可区域", { parts: ["ch-deep-geothermal-permits-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("深層地熱", "Deep geothermal", "深部地熱") },
    fields: [
      { prop: "permit", label: l3("許可", "Permit", "許可"), map: { subsurface: l3("地下探勘許可區", "Permit: subsurface exploration", "地下探査の許可区域"), surface: l3("地表勘查許可區", "Permit: prospection from the surface", "地表探査の許可区域") } },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { operating: l3("計畫：運轉中", "Project: in operation", "計画：運転中"), development: l3("計畫：開發、探勘中", "Project: under development or prospecting", "計画：開発・探査中"), abandoned: l3("計畫：已終止", "Project: abandoned", "計画：中止") } },
      { prop: "system", label: l3("系統（來源英文）", "System", "システム（出典の英語）") },
      { prop: "purpose", label: l3("用途（來源英文）", "Purpose", "用途（出典の英語）") },
      { prop: "depth_m", label: l3("深度（公尺）", "Depth (m)", "深さ（m）") },
      { prop: "temp_c", label: l3("溫度（°C）", "Temperature (°C)", "温度（°C）") },
      { prop: "year", label: l3("年份", "Year", "年"), kind: "code" },
      { prop: "owner", label: l3("業主", "Owner", "事業主") },
      { prop: "permit_date", label: l3("許可日", "Permit date", "許可日") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("swisstopo 深層地熱計畫 25 處（運轉 11、開發或探勘 7、終止 7）與探勘許可區 27 面；深度與溫度多為估計值", "25 deep geothermal projects from swisstopo (11 operating, 7 in development or prospecting, 7 abandoned) and 27 permit areas; depths and temperatures are mostly estimates", "swisstopo の深部地熱計画 25（運転 11・開発／探査 7・中止 7）と許可区域 27 面。深さ・温度の多くは推定値")],
    popupNotes: [{ text: l3("溫度：來源無資料", "Temperature: no data in the source", "温度：出典にデータなし"), when: (p) => p.status != null && p.temp_c == null }],
    sourceOrg: "swisstopo — Tiefe Geothermie in der Schweiz", sourceUrl: GEOADMIN_URL,
    license: SWISSTOPO_L, fetchedAt: CH_FILL_AT, opacity: 0.9, loading: loading("深層地熱", "deep geothermal", "深部地熱"),
  },
  {
    key: "chWindPotential", file: "ch_wind_potential.pmtiles", sourceId: "ch-wind-potential", srcMinzoom: 4, srcMaxzoom: 10, color: TEAL, count: 156,
    parts: [fill("ch-wind-potential-fill", "areas", 4, constGetter("potential"))],
    cats: one("potential", TEAL, "風電主要潛力區", "Main wind-energy potential area", "風力発電の主な適地"),
    title: { props: [], fallback: l3("風電潛力區", "Wind-energy potential area", "風力発電の適地") },
    fields: [{ prop: "area_km2", label: l3("連續區塊面積", "Area of this block", "この区画の面積"), kind: "area" }],
    legendNotes: [l3("聯邦風能概念計畫的潛力區，約 6,350 km²；來源是 2.5 km 網格，邊緣呈鋸齒，只供大範圍規劃參考，不是核准場址", "Potential areas in the federal wind-energy concept, about 6,350 km²; source is a 2.5 km grid, hence the stepped edges — regional planning guidance, not approved sites", "連邦の風力構想による適地、約 6,350 km²。出典は 2.5 km 格子のため縁が階段状。広域計画の参考で承認済みの用地ではない")],
    popupNotes: [], sourceOrg: "Bundesamt für Energie BFE — Konzept Windenergie", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.4, loading: loading("風電潛力區", "wind potential areas", "風力発電の適地"),
  },
  {
    key: "chGaugingStations", file: "ch_gauging_stations.pmtiles", sourceId: "ch-gauging-stations", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 207,
    parts: [point("ch-gauging-stations-circle", "stations", 4, propGetter("kind"))],
    cats: [
      idc("river", TEAL, "河川測站", "River station", "河川の観測所"),
      idc("lake", VIOLET, "湖泊測站", "Lake station", "湖の観測所", { radius: 5.5 }),
    ],
    title: { props: ["name"], fallback: l3("水位流量測站", "Gauging station", "水位・流量観測所") },
    fields: [
      { prop: "measures", label: l3("主要量測", "Measures", "主な観測項目"), map: { discharge: l3("流量", "Discharge", "流量"), level: l3("水位", "Water level", "水位") } },
      { prop: "warn_1", label: l3("警戒值 1→2 級", "Threshold, level 2", "警戒しきい値（レベル 2）") },
      { prop: "warn_2", label: l3("警戒值 2→3 級", "Threshold, level 3", "警戒しきい値（レベル 3）") },
      { prop: "warn_3", label: l3("警戒值 3→4 級", "Threshold, level 4", "警戒しきい値（レベル 4）") },
      { prop: "warn_4", label: l3("警戒值 4→5 級", "Threshold, level 5", "警戒しきい値（レベル 5）") },
      { prop: "code", label: l3("站號", "Station number", "観測所番号"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("聯邦環境署水位與流量測站 207 處（河川 176、湖泊 31）與洪水警戒門檻；不含即時讀數，水溫與水質站在「水文測站」層", "207 federal gauging stations (176 river, 31 lake) with flood warning thresholds; no live readings — temperature and quality stations are in the hydrological stations layer", "連邦環境庁の水位・流量観測所 207（河川 176・湖 31）と洪水警戒しきい値。リアルタイム値は含まない。水温・水質は「水文観測所」レイヤー")],
    popupNotes: [{ text: l3("警戒門檻：這一站沒有訂", "Warning thresholds: none set for this station", "警戒しきい値：この観測所には設定なし"), when: (p) => p.warn_1 == null }],
    sourceOrg: "Bundesamt für Umwelt BAFU — hydrodaten.admin.ch", sourceUrl: "https://www.hydrodaten.admin.ch/",
    license: OGD_OPEN_L, fetchedAt: CH_FILL_AT, opacity: 0.95, loading: loading("水位與流量測站", "gauging stations", "水位・流量観測所"),
  },
  {
    key: "chGroundwaterStations", file: "ch_groundwater_stations.pmtiles", sourceId: "ch-groundwater-stations", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 78,
    parts: [point("ch-groundwater-stations-circle", "stations", 4, mapGetter("kind", { spring: "spring", piezometer: "piezometer", well: "well" }))],
    cats: [
      idc("spring", CYAN, "湧泉", "Spring", "湧水"),
      idc("piezometer", LIME, "觀測井", "Piezometer", "観測井"),
      idc("well", PINK, "抽水井", "Pumping well", "揚水井"),
    ],
    otherColor: GREY, otherLabel: l3("未分井型、伏流", "Well type not given, streams", "井戸種別なし・伏流"),
    title: { props: ["name"], fallback: l3("地下水測站", "Groundwater station", "地下水観測所") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { spring: l3("湧泉", "Spring", "湧水"), piezometer: l3("觀測井", "Piezometer", "観測井"), well: l3("抽水井", "Pumping well", "揚水井"), groundwater: l3("地下水（未分井型）", "Groundwater (type not given)", "地下水（種別なし）"), stream: l3("伏流", "Underground stream", "伏流") } },
      { prop: "level", label: l3("水位或湧水量", "Level or spring discharge", "水位・湧出量"), map: YES_NO },
      { prop: "temperature", label: l3("水溫", "Temperature", "水温"), map: YES_NO },
      { prop: "code", label: l3("站號", "Station number", "観測所番号"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("國家地下水觀測網 NAQUA 的 78 站，其中 59 站也量水溫；只有站點位置，不含讀數", "78 stations of the national groundwater network NAQUA, 59 of which also measure temperature; locations only, no readings", "国の地下水観測網 NAQUA の 78 か所（うち 59 か所は水温も観測）。位置のみで観測値は含まない")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Nationale Grundwasserbeobachtung NAQUA", sourceUrl: "https://www.hydrodaten.admin.ch/de/grundwasser/",
    license: OGD_OPEN_L, fetchedAt: CH_FILL_AT, opacity: 0.95, loading: loading("地下水測站", "groundwater stations", "地下水観測所"),
  },
  {
    key: "chGroundwaterBodies", file: "ch_groundwater_bodies.pmtiles", sourceId: "ch-groundwater-bodies", srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 124,
    parts: [fill("ch-groundwater-bodies-fill", "bodies", 4, propGetter("aquifer"))],
    cats: [
      idc("unconsolidated", BLUE, "鬆散堆積層（砂礫）", "Unconsolidated (gravel and sand)", "未固結層（砂礫）"),
      idc("karst", VIOLET, "石灰岩溶洞（喀斯特）", "Karst", "カルスト"),
      idc("fissured", OLIVE, "岩層裂隙", "Fissured rock", "岩盤の割れ目"),
    ],
    title: { props: ["name"], fallback: l3("地下水體", "Groundwater body", "地下水体") },
    fields: [
      { prop: "aquifer", label: l3("含水層", "Aquifer", "帯水層"), map: { unconsolidated: l3("鬆散堆積層（砂礫）", "Unconsolidated (gravel and sand)", "未固結層（砂礫）"), karst: l3("石灰岩溶洞（喀斯特）", "Karst", "カルスト"), fissured: l3("岩層裂隙", "Fissured rock", "岩盤の割れ目") } },
      { prop: "basin", label: l3("流域", "River basin", "流域") },
      { prop: "region", label: l3("自然分區（原文）", "Natural region (source)", "自然区分（原文）") },
      { prop: "regime", label: l3("補注型態（原文）", "Recharge regime (source)", "涵養型（原文）") },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "gw_id", label: l3("編號", "ID", "番号"), kind: "code" },
    ],
    legendNotes: [l3("聯邦環境署劃分的地下水體 124 個，涵蓋全國；是管理單元，不是含水層的精確邊界", "124 groundwater bodies delineated by the Federal Office for the Environment, covering the whole country; management units, not exact aquifer limits", "連邦環境庁が区分した地下水体 124、全国をカバー。管理単位で帯水層の正確な境界ではない")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Grundwasserkörper der Schweiz", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FILL_AT, opacity: 0.3, loading: loading("地下水體", "groundwater bodies", "地下水体"),
  },
  {
    key: "chContaminatedTransport", file: "ch_contaminated_transport.pmtiles", sourceId: "ch-contaminated-transport", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 1_502,
    parts: [
      fill("ch-contaminated-transport-fill", "areas", 10, FED_KBS_GETTER),
      point("ch-contaminated-transport-circle", "sites", 4, FED_KBS_GETTER, { small: true, lowZoomPoint: FED_KBS_LOW }),
    ],
    cats: FED_KBS_CATS, title: { props: ["register_no"], fallback: l3("污染場址", "Contaminated site", "汚染サイト") }, fields: FED_KBS_FIELDS,
    legendNotes: [
      l3("鐵路 1,392 處、民航機場 110 處，由聯邦交通局與民航局登記；需整治 2 處、需監測 6 處、待調查 37 處，其餘不需處理", "1,392 railway and 110 civil airport sites registered by the federal transport and aviation offices; 2 need remediation, 6 monitoring, 37 investigation, the rest no action", "連邦交通局・民間航空局が登録する鉄道 1,392・民間空港 110。浄化 2・監視 6・調査 37、残りは措置不要"),
      FED_KBS_NOTE,
    ],
    popupNotes: [], sourceOrg: "BAV; BAZL — Kataster der belasteten Standorte", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.8, loading: loading("鐵路與機場污染場址", "railway and airport contaminated sites", "鉄道・空港の汚染サイト"),
  },
  {
    key: "chContaminatedMilitary", file: "ch_contaminated_military.pmtiles", sourceId: "ch-contaminated-military", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 1_799,
    parts: [
      fill("ch-contaminated-military-fill", "areas", 10, FED_KBS_GETTER),
      point("ch-contaminated-military-circle", "sites", 4, FED_KBS_GETTER, { small: true, lowZoomPoint: FED_KBS_LOW }),
    ],
    cats: FED_KBS_CATS, title: { props: ["register_no"], fallback: l3("污染場址", "Contaminated site", "汚染サイト") }, fields: FED_KBS_FIELDS,
    legendNotes: [
      l3("國防部公開名冊 1,799 處：需整治 236、需監測 25、待調查 671，其餘不需處理；三分之一是射擊場", "1,799 sites in the defence department's public register: 236 need remediation, 25 monitoring, 671 investigation, the rest no action; a third are shooting ranges", "国防省の公開台帳 1,799：浄化 236・監視 25・調査 671、残りは措置不要。3 分の 1 は射撃場"),
      FED_KBS_NOTE,
    ],
    popupNotes: [], sourceOrg: "Eidg. Departement VBS — Kataster der belasteten Standorte", sourceUrl: "https://www.kbs-vbs.ch/",
    license: UNSTATED, fetchedAt: CH_FILL_AT, opacity: 0.8, loading: loading("軍事污染場址", "military contaminated sites", "軍用地の汚染サイト"),
  },
  {
    key: "chWildlifeRestZones", file: "ch_wildlife_rest_zones.pmtiles", sourceId: "ch-wildlife-rest-zones", srcMinzoom: 4, srcMaxzoom: 13, color: ORANGE, count: 1_141,
    parts: [fill("ch-wildlife-rest-zones-fill", "zones", 4, propGetter("status"), { lowZoomHalo: { maxzoom: 7, width: [1, 1], blur: [0.4, 0.4], opacity: 0.6 } })],
    cats: [
      idc("binding", ORANGE, "有法律效力", "Legally binding", "法的拘束力あり"),
      idc("recommended", AMBER, "建議避開", "Recommended", "立ち入り自粛の推奨"),
    ],
    title: { props: ["name"], fallback: l3("野生動物安寧區", "Wildlife rest zone", "野生動物の休息区域") },
    fields: [
      { prop: "status", label: l3("效力", "Status", "効力"), map: { binding: l3("有法律效力", "Legally binding", "法的拘束力あり"), recommended: l3("建議避開", "Recommended", "立ち入り自粛の推奨") } },
      { prop: "season", label: l3("期間（原文）", "Season (source)", "期間（原文）") },
      { prop: "rule", label: l3("規定（原文）", "Rules (source)", "規則（原文）") },
      { prop: "extra", label: l3("補充（原文）", "Additional information (source)", "補足（原文）") },
      { prop: "year", label: l3("公告年", "Decision year", "決定年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("冬季限制滑雪、雪鞋健行進入的區域 1,141 面，有法律效力 872、建議 269；只有 15 州上傳，其餘州未涵蓋", "1,141 areas where winter access by skiers and snowshoers is restricted, most of them binding; uploaded by 15 cantons only, the rest are not covered", "冬季にスキーやスノーシューの立ち入りを制限する区域 1,141 面。多くは法的拘束力あり。15 州のみ登録、他の州は未収録")],
    popupNotes: [{ text: l3("期間：來源無資料", "Season: no data in the source", "期間：出典にデータなし"), when: (p) => p.season == null }],
    sourceOrg: l3("各州 — Wildruhezonen（geodienste.ch）", "Cantons — Wildruhezonen (geodienste.ch)", "各州 — Wildruhezonen（geodienste.ch）"), sourceUrl: "https://www.geodienste.ch/services/wildruhezonen",
    license: GDI_L, fetchedAt: CH_FILL_AT, opacity: 0.45, loading: loading("野生動物安寧區", "wildlife rest zones", "野生動物の休息区域"),
  },
  {
    key: "chProNatura", file: "ch_pro_natura.pmtiles", sourceId: "ch-pro-natura", srcMinzoom: 4, srcMaxzoom: 13, color: LIME, count: 857,
    parts: [fill("ch-pro-natura-fill", "reserves", 4, constGetter("reserve"), { lowZoomHalo: { maxzoom: 9, width: [2.5, 1.5], blur: [0.8, 0.5], opacity: 0.8 } })],
    cats: one("reserve", LIME, "Pro Natura 保護區", "Pro Natura reserve", "Pro Natura 保護区"),
    title: { props: ["name"], fallback: l3("自然保護區", "Nature reserve", "自然保護区") },
    fields: [
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", digits: 1, unit: l3("公頃", "ha", "ha") },
      { prop: "obj_no", label: l3("編號", "Object number", "番号"), kind: "code" }, ...GD_FIELDS,
    ],
    legendNotes: [l3("民間團體 Pro Natura 擁有或以契約照管的保護區 857 面；不是法定保護區清冊，會與聯邦保護區重疊", "857 reserves owned or managed under contract by the NGO Pro Natura; not a statutory register and may overlap federal sites", "民間団体 Pro Natura が所有または契約管理する保護区 857 面。法定の台帳ではなく連邦の保護区と重なることがある")],
    popupNotes: [], sourceOrg: "Pro Natura — Naturschutzgebiete", sourceUrl: "https://www.pronatura.ch/",
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.55, loading: loading("Pro Natura 保護區", "Pro Natura reserves", "Pro Natura 保護区"),
  },
  {
    key: "chWildlifeNetwork", file: "ch_wildlife_network.pmtiles", sourceId: "ch-wildlife-network", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 2_766,
    parts: [
      fill("ch-wildlife-corridors-fill", "corridors", 4, propGetter("kind"), { lowZoomHalo: { maxzoom: 7, width: [1.5, 1], blur: [0.5, 0.4], opacity: 0.7 } }),
      line("ch-wildlife-axes-line", "axes", 4, propGetter("kind"), { lineWidth: { axis_national: [1.2, 2], axis_regional: [0.9, 1.5] } }),
      point("ch-wildlife-passages-circle", "passages", 4, constGetter("passage"), { lowZoomPoint: { zoom: [7, 10], radius: 0.6, opacity: 1, stroke: 0 } }),
    ],
    cats: [
      idc("intact", TEAL, "廊道：完好", "Corridor: intact", "回廊：良好", { parts: ["ch-wildlife-corridors-fill"] }),
      idc("impaired", AMBER, "廊道：受損", "Corridor: impaired", "回廊：機能低下", { parts: ["ch-wildlife-corridors-fill"] }),
      idc("interrupted", MAGENTA, "廊道：大致中斷", "Corridor: largely interrupted", "回廊：ほぼ分断", { parts: ["ch-wildlife-corridors-fill"] }),
      idc("axis_national", BLUE, "國家級連結軸", "National connection axis", "全国レベルの連絡軸", { parts: ["ch-wildlife-axes-line"] }),
      idc("axis_regional", PINK, "區域連結軸", "Regional connection axis", "地域レベルの連絡軸", { parts: ["ch-wildlife-axes-line"] }),
      idc("passage", CREAM, "動物通道（路橋、涵洞）", "Wildlife crossing structure", "野生動物の横断施設", { parts: ["ch-wildlife-passages-circle"], radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("野生動物連結軸", "Wildlife connection axis", "野生動物の連絡軸") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { intact: l3("廊道：完好", "Corridor: intact", "回廊：良好"), impaired: l3("廊道：受損", "Corridor: impaired", "回廊：機能低下"), interrupted: l3("廊道：大致中斷", "Corridor: largely interrupted", "回廊：ほぼ分断"), axis_national: l3("國家級連結軸", "National connection axis", "全国レベルの連絡軸"), axis_regional: l3("區域連結軸", "Regional connection axis", "地域レベルの連絡軸") } },
      { prop: "structure", label: l3("形式", "Structure", "形式"), map: { overpass: l3("上跨（綠橋）", "Overpass", "上越し（緑の橋）"), underpass: l3("下穿", "Underpass", "下くぐり") } },
      { prop: "infrastructure", label: l3("跨越", "Crosses", "横断対象"), map: { road: l3("公路", "Road", "道路"), rail: l3("鐵路", "Railway", "鉄道") } },
      { prop: "year", label: l3("完工年", "Completed", "完成年"), kind: "year" }, OBJ_NO, ...GD_FIELDS,
    ],
    legendNotes: [
      l3("跨區廊道 301 處：完好 85、受損 173、大致中斷 43；另有連結軸 2,402 段與動物通道 63 座", "301 supra-regional corridors — 85 intact, 173 impaired, 43 largely interrupted — plus 2,402 axis segments and 63 crossing structures", "広域回廊 301（良好 85・機能低下 173・ほぼ分断 43）、連絡軸 2,402 区間、横断施設 63"),
      l3("連結軸是專家推估的移動路線，不是追蹤紀錄", "Axes are expert-derived movement routes, not tracking data", "連絡軸は専門家が推定した移動経路で追跡記録ではない"),
    ],
    popupNotes: [{ text: l3("完工年：來源無資料", "Completion year: no data in the source", "完成年：出典にデータなし"), when: (p) => p.kind === "passage" && p.year == null }],
    sourceOrg: "BAFU — Wildtierkorridore; Vernetzungssystem Wildtiere; Wildtierpassagen", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.6, loading: loading("野生動物廊道", "wildlife corridors", "野生動物の回廊"),
  },
  {
    key: "chAmphibianRoads", file: "ch_amphibian_roads.pmtiles", sourceId: "ch-amphibian-roads", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 1_988,
    parts: [point("ch-amphibian-roads-circle", "conflicts", 4, propGetter("importance"), { small: true, lowZoomPoint: { zoom: [7, 11], radius: 0.55, radiusByCat: { high: 0.7 }, opacity: 0.85, stroke: 0 } })],
    cats: [
      idc("high", MAGENTA, "重要度高", "High importance", "重要度：高", { radius: 5 }),
      idc("medium", AMBER, "重要度中", "Medium importance", "重要度：中", { radius: 4 }),
      idc("low", TEAL, "重要度低", "Low importance", "重要度：低"),
      idc("unknown", CH_NOT_COVERED_COLOR, "未評估（不是低）", "Not assessed (not low)", "未評価（低いという意味ではない）"),
    ],
    title: { props: ["name"], fallback: l3("兩棲類道路衝突點", "Amphibian road conflict", "両生類の道路横断地点") },
    fields: [
      { prop: "importance", label: l3("重要度", "Importance", "重要度"), map: { high: l3("重要度高", "High importance", "重要度：高"), medium: l3("重要度中", "Medium importance", "重要度：中"), low: l3("重要度低", "Low importance", "重要度：低"), unknown: l3("未評估（不是低）", "Not assessed (not low)", "未評価（低いという意味ではない）") } },
      { prop: "measure", label: l3("現有措施", "Measures in place", "対策"), map: {
        none: l3("沒有措施", "None", "なし"), fence: l3("臨時圍網", "Temporary fence", "仮設フェンス"), permanent: l3("永久通道", "Permanent structure", "恒久施設"), patrol: l3("巡護、標誌", "Patrols or signs", "巡回・標識"), closure: l3("封路", "Road closure", "道路閉鎖"),
        "fence+permanent": l3("圍網＋永久通道", "Fence and permanent structure", "フェンス＋恒久施設"), "fence+closure": l3("圍網＋封路", "Fence and closure", "フェンス＋道路閉鎖"), "permanent+closure": l3("永久通道＋封路", "Permanent structure and closure", "恒久施設＋道路閉鎖"), "fence+permanent+closure": l3("圍網＋永久通道＋封路", "Fence, permanent structure and closure", "フェンス＋恒久施設＋道路閉鎖"),
      } },
      { prop: "fauna_index", label: l3("動物量", "Animal numbers", "個体数"), map: LOW_HIGH }, { prop: "traffic_index", label: l3("車流量", "Traffic", "交通量"), map: LOW_HIGH },
      { prop: "extent", label: l3("資料型態", "Mapped as", "データの形"), map: { section: l3("已知路段", "Known road section", "区間が判明"), point: l3("概略位置", "Approximate location", "概略位置") } },
      { prop: "spawning_water", label: l3("產卵水域", "Spawning water", "産卵水域") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("青蛙、蟾蜍遷徙時穿越道路的衝突點 1,988 處：重要度高 339、中 403、低 664、未評估 582", "1,988 places where migrating frogs and toads cross roads: 339 high, 403 medium, 664 low importance, 582 not assessed", "カエルなどの移動が道路と交差する 1,988 地点：重要度 高 339・中 403・低 664・未評価 582")],
    popupNotes: [
      { text: l3("現有措施：來源無資料", "Measures: no data in the source", "対策：出典にデータなし"), when: (p) => p.measure == null },
      { text: l3("動物量：來源沒有評估", "Animal numbers: not assessed", "個体数：未評価"), when: (p) => p.fauna_index == null },
    ],
    sourceOrg: "BAFU／info fauna karch — Amphibienwanderungen mit Verkehrskonflikten", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FILL_AT, opacity: 0.85, loading: loading("兩棲類道路衝突點", "amphibian road conflicts", "両生類の道路横断地点"),
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const chCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const CH_SPEC_BY_KEY: Readonly<Record<ChDataKey, ChLayerSpec>> = Object.fromEntries(CH_DATA_SPECS.map((s) => [s.key, s])) as Record<ChDataKey, ChLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 瑞士各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const CH_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(CH_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
