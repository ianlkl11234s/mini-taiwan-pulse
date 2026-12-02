/**
 * 瑞士第 0–5、11 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：26 Kantone、2,110 Gemeinden（swissBOUNDARIES3D 2026-01）；列支敦斯登、Büsingen（DE）、Campione d'Italia（IT）不含。
 * Gemeinde 歸屬一律以 swissBOUNDARIES3D Gemeinde 面空間判定；境外的點丟棄。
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
  cat("bezirk", ["bezirk"], "#64748b", "區界（Bezirk 135，z7 起）", "District boundary (Bezirk, 135, from z7)", "郡境（Bezirk 135、z7 以上）", { parts: ["ch-admin-bezirk-line"] }),
  cat("gemeinde", ["gemeinde"], "#475569", "市鎮界（2,110，z6 起）", "Municipal boundary (2,110, from z6)", "自治体境界（2,110、z6 以上）", { parts: ["ch-admin-gemeinde-line", "ch-admin-gemeinde-fill"] }),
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
  idc("station", CYAN, "變電所、開閉所（z8 起）", "Substation / switching station (from z8)", "変電所・開閉所（z8 以上）", { parts: ["ch-power-grid-stations-circle"] }),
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
  cat("A", ["A"], TEAL, "地盤 A（岩盤，z9 起）", "Ground class A (rock, from z9)", "地盤 A（岩盤、z9 以上）", { parts: ["ch-seismic-ground-fill"] }),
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
  cat("Fluss_U", ["Fluss_U"], CYAN, "地下、暗渠段（虛線，z8 起）", "Underground / culverted (dashed, from z8)", "地下・暗渠区間（破線、z8 以上）", { parts: ["ch-rivers-underground-line"] }),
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
    legendNotes: [l3("BAV 站點庫（Didok）旅客站點 27,259 處：公車、火車、電車、船、纜車都在；z9 起畫點、低縮放熱區；境外 71 處不畫", "BAV stop register (Didok): 27,259 passenger stops — bus, rail, tram, boat and cableway; points from z9, heat map below; 71 stops outside Switzerland omitted", "BAV 停留所台帳（Didok）旅客停留所 27,259：バス・鉄道・路面電車・船・ロープウェイ。点は z9 以上、低ズームはヒートマップ。国外 71 は描画しない")],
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
      idc("node", CYAN, "營運點（車站、分岔，z10 起）", "Operating point (station, junction; from z10)", "運転点（駅・分岐、z10 以上）", { parts: ["ch-railways-nodes-circle"] }),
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
      idc("haupt", AMBER, "主要道路（Hauptstrassen，z6 起）", "Main roads (Hauptstrassen, from z6)", "主要道路（Hauptstrassen、z6 以上）", { parts: ["ch-main-roads-haupt-line"] }),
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
    legendNotes: [l3("ESTI／BFE >36 kV 電氣設施：線路 12,417 段（虛線＝地下電纜）、變電所與開閉所 888 處（z8 起）；含鐵路專用電網", "ESTI/BFE electrical installations above 36 kV: 12,417 line segments (dashed = underground cable) and 888 substations (from z8); includes the railway grid", "ESTI／BFE 36 kV 超の電気設備：線路 12,417 区間（破線＝地中ケーブル）・変電所 888（z8 以上）。鉄道用系統を含む")],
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
    legendNotes: [l3("OpenStreetMap amenity=fuel 3,806 處（點 2,785＋面 1,021）；瑞士沒有官方全國加油站名冊；z9 起", "OpenStreetMap amenity=fuel: 3,806 (2,785 nodes + 1,021 areas); no official national register; from z9", "OpenStreetMap amenity=fuel 3,806（点 2,785＋面 1,021）。公式の全国名簿はない。z9 以上"), OSM_NOTE],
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
    legendNotes: [l3("SIA 261 建築耐震分區 5 區（Valais 最高）；z9 起加畫 BAFU 地盤分類 A–F 44,861 面（只涵蓋建成區與谷地）", "SIA 261 seismic zones (5; highest in Valais); from z9 adds BAFU ground classes A–F (44,861 polygons, built-up areas and valleys only)", "SIA 261 耐震区分 5 区分（Valais が最高）。z9 以上で BAFU 地盤種別 A–F 44,861 面（市街地と谷部のみ）")],
    popupNotes: [], sourceOrg: "BAFU — Erdbebenzonen SIA 261; Baugrundklassen", sourceUrl: GEOADMIN_URL,
    license: OGD_OPEN_L, fetchedAt: CH_FETCHED_AT, opacity: 0.4, loading: loading("地震分區", "seismic zones", "地震区分"),
  },
  {
    key: "chHazardIndication", file: "ch_hazard_indication.pmtiles", sourceId: "ch-hazard-indication", srcMinzoom: 8, srcMaxzoom: 13, color: "#ef4614", count: 97_831,
    parts: [fill("ch-hazard-indication-fill", "process", 8, propGetter("process"))],
    cats: HAZARD_CATS,
    title: { props: [], fallback: l3("危險提示範圍", "Hazard indication area", "危険表示範囲"), fallbackBy: { prop: "process", map: Object.fromEntries(HAZARD_CATS.map((c) => [c.id, c.label])) } },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BAFU SilvaProtect-CH 全國一致的模擬危險範圍 97,831 面（落石、崩塌、土石流、雪崩、河岸）；這是提示圖，不是各州法定危險圖；z8 起", "BAFU SilvaProtect-CH nationally consistent modelled hazard areas: 97,831 polygons (rockfall, landslide, debris flow, avalanche, bank erosion); an indication map, not the cantonal legal hazard maps; from z8", "BAFU SilvaProtect-CH 全国一律のモデル危険範囲 97,831 面（落石・崩壊・土石流・雪崩・河岸）。参考図であり各州の法定ハザードマップではない。z8 以上")],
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
    legendNotes: [l3("swisstopo swissTLMRegio 2026（1:250,000 級）：河川 31,831 段、湖泊與水庫 3,957 面；全國單層，不判市鎮", "swisstopo swissTLMRegio 2026 (1:250,000): 31,831 river segments and 3,957 lakes and reservoirs; national layer, no municipality", "swisstopo swissTLMRegio 2026（1:250,000 相当）：河川 31,831 区間・湖と貯水池 3,957 面。全国単層で自治体判定なし")],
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
    legendNotes: [l3("geodienste.ch 跨州彙整的地下水保護區 S1 10,807、S2 7,935、S3 6,872 面與預定地 121 面（23 州有發布）；z9 起", "Groundwater protection zones aggregated by geodienste.ch: S1 10,807, S2 7,935, S3 6,872 and 121 protection areas (23 cantons publish); from z9", "geodienste.ch 集約の地下水保護区域 S1 10,807・S2 7,935・S3 6,872・予定地 121（23 州が公開）。z9 以上")],
    popupNotes: [], sourceOrg: "Kantone — Planerischer Gewässerschutz (geodienste.ch)", sourceUrl: GEODIENSTE_URL,
    license: GDI_L, fetchedAt: CH_FETCHED_AT, opacity: 0.6, loading: loading("地下水保護區", "groundwater protection zones", "地下水保護区域"),
  },
  {
    key: "chWaterFacilities", file: "ch_water_facilities.pmtiles", sourceId: "ch-water-facilities", srcMinzoom: 9, srcMaxzoom: 14, color: "#00daff", count: 1_460,
    parts: [point("ch-water-pt-circle", "pt", 9, propGetter("facility"), { small: true }), point("ch-water-poly-circle", "poly", 9, propGetter("facility"), { small: true })],
    cats: WATER_FAC_CATS,
    title: { props: ["name", "operator"], fallback: l3("水務設施", "Water facility", "水道施設") },
    fields: [...NAME_OP, ...GD_FIELDS],
    legendNotes: [l3("OpenStreetMap 淨水廠、配水池、抽水站、水塔 1,460 處（點 547＋面 913）；瑞士沒有全國官方水務設施點位；z9 起", "OpenStreetMap water works, covered reservoirs, pumping stations and water towers: 1,460 (547 nodes + 913 areas); no official national register; from z9", "OpenStreetMap 浄水場・配水池・ポンプ場・給水塔 1,460（点 547＋面 913）。公式の全国名簿はない。z9 以上"), OSM_NOTE],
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
    legendNotes: [l3("geodienste.ch 跨州彙整的污染場址名冊（KbS）34,448 筆（23 州）；聯邦設施（鐵路、機場、軍方）不含；地籍與 EGRID 編號不輸出；z9 起", "Cantonal contaminated-site registers (KbS) aggregated by geodienste.ch: 34,448 (23 cantons); federal sites (rail, airports, military) not included; parcel and EGRID numbers omitted; from z9", "geodienste.ch 集約の汚染サイト台帳（KbS）34,448 件（23 州）。連邦施設（鉄道・空港・軍）は含まない。地番・EGRID は出力しない。z9 以上")],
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
    legendNotes: [l3("BAFU 國家級沼澤清冊（2025 修訂）：高位沼澤 3,584 面、低位沼澤 1,371 面；z7 起", "BAFU mire inventories (2025 revision): 3,584 raised-bog and 1,371 fen polygons; from z7", "BAFU 国の湿原目録（2025 改訂）：高層湿原 3,584 面・低層湿原 1,371 面。z7 以上")],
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
    legendNotes: [l3("BAFU 國家級兩棲類產卵地清冊（2025 修訂）：產卵地 1,520 面（A／B 區）、遷徙點 96 處；z8 起", "BAFU inventory of amphibian breeding sites (2025 revision): 1,520 polygons (zones A/B) and 96 migration crossings; from z8", "BAFU 国の両生類産卵地目録（2025 改訂）：産卵地 1,520 面（A／B 区域）・移動経路 96 か所。z8 以上")],
    popupNotes: [], sourceOrg: "Bundesamt für Umwelt BAFU — Bundesinventar der Amphibienlaichgebiete", sourceUrl: GEOADMIN_URL,
    license: OGD_BY_L, fetchedAt: CH_FETCHED_AT, opacity: 0.7, loading: loading("兩棲類產卵地", "amphibian sites", "両生類の産卵地"),
  },
  {
    key: "chDryMeadows", file: "ch_dry_meadows.pmtiles", sourceId: "ch-dry-meadows", srcMinzoom: 8, srcMaxzoom: 13, color: "#ffa41b", count: 9_809,
    parts: [fill("ch-dry-meadows-fill", "tww", 8, constGetter("tww"))],
    cats: one("tww", AMBER, "乾草原、乾牧場（TWW）", "Dry meadow / pasture (TWW)", "乾燥草地・放牧地（TWW）"),
    title: { props: ["name"], fallback: l3("乾草原", "Dry meadow", "乾燥草地") },
    fields: [OBJ_NO, ...GD_FIELDS],
    legendNotes: [l3("BAFU 國家級乾草原與乾牧場清冊（2025 修訂）9,809 面（同一物件可分多塊）；z8 起", "BAFU inventory of dry meadows and pastures (2025 revision): 9,809 polygons (one object may have several parts); from z8", "BAFU 国の乾燥草地・放牧地目録（2025 改訂）9,809 面（1 物件が複数面の場合あり）。z8 以上")],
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
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const chCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const CH_SPEC_BY_KEY: Readonly<Record<ChDataKey, ChLayerSpec>> = Object.fromEntries(CH_DATA_SPECS.map((s) => [s.key, s])) as Record<ChDataKey, ChLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 瑞士各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const CH_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(CH_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: CH_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
