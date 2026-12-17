/**
 * 愛沙尼亞第 0、1、3–9 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：愛沙尼亞本土與島嶼，15 maakond／78 omavalitsus（Toila 2025-11-28 併入 Jõhvi）。omavalitsus 歸屬一律以 EHAK 含領海面空間判定。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/estonia_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。來源欄位多為愛沙尼亞文原文，popup 以「（原文）」標示，主要類別另附中英日對照。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { EeDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { EE_FILL_SPECS } from "./eeFillSpecs";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface EeLayerSpec extends PhLayerSpec<EeDataKey> {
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
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(zh, en, ja);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈，mapStyleScale 會帶進 import.meta.glob（同美國、挪威規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const EE_FETCHED_AT = "2026-12-01";
export const EE_SCOPE_NOTE = l3("範圍：愛沙尼亞本土與島嶼，15 縣（maakond）、78 地方政府（omavalitsus）", "Scope: mainland Estonia and islands, 15 counties (maakond) and 78 municipalities (omavalitsus)", "範囲：エストニア本土と島嶼、15 県（maakond）・78 自治体（omavalitsus）");
export const EE_NOT_COVERED_COLOR = "#6b7280";
const MAA = "Maa- ja Ruumiamet";
const MAA_LIC = l3("Maa- ja Ruumiameti 開放資料授權（相當於 CC BY 4.0）", "Maa- ja Ruumiamet open data licence (equivalent to CC BY 4.0)", "Maa- ja Ruumiamet オープンデータ利用許諾（CC BY 4.0 相当）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const GS_URL = "https://gsavalik.envir.ee/geoserver/wfs";
const ETAK_URL = "https://geoportaal.maaamet.ee/est/Ruumiandmed/Eesti-topograafia-andmekogu-p79.html";
const HP_URL = "https://geoportaal.maaamet.ee/est/Ruumiandmed/Huvipunktid-p718.html";
const EELIS_URL = "https://keskkonnaportaal.ee/et/teemad/eelis";
const HP_ORG = `${MAA} — Huvipunktid`;

const OV_FIELDS: readonly PhField[] = [
  { prop: "ov_name", label: l3("地方政府（omavalitsus）", "Municipality (omavalitsus)", "自治体（omavalitsus）") },
  { prop: "mk_name", label: l3("縣（maakond）", "County (maakond)", "県（maakond）") },
];
const NEAREST: PhNote = { text: l3("點落在地方政府界外（岸邊、離島），地方政府取最近者", "Point lies outside municipal polygons (shore, islands); nearest used", "点が自治体境界の外（海岸・離島）にあり、最寄りを採用"), when: (p) => str(p.ov_method) === "nearest" };
/** Huvipunktid（興趣點）共用欄位：電話、email 不輸出。 */
const hpFields = (typeMap?: Readonly<Record<string, L3>>, withAddress = true): PhField[] => [
  { prop: "alias", label: l3("別名", "Alias", "別名"), unlessSameAs: "name" },
  { prop: "type", label: l3("類型", "Type", "種別"), ...(typeMap ? { map: typeMap } : {}) },
  { prop: "note", label: l3("備註（原文）", "Note (source)", "備考（原文）") },
  ...(withAddress ? [{ prop: "address", label: l3("地址", "Address", "住所") }] : []),
  { prop: "website", label: l3("網站", "Website", "ウェブサイト"), kind: "code" as const },
  ...OV_FIELDS,
];
const YES_NO: Record<string, L3> = { Jah: l3("是", "Yes", "はい"), Ei: l3("否", "No", "いいえ"), True: l3("是", "Yes", "はい"), False: l3("否", "No", "いいえ") };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界", "National boundary", "国境", { parts: ["ee-admin-country-line"] }),
  cat("maakond", ["maakond"], "#94a3b8", "縣界（15）", "County boundary (15)", "県境（15）", { parts: ["ee-admin-maakond-line", "ee-admin-maakond-fill"] }),
  cat("omavalitsus", ["omavalitsus"], "#64748b", "地方政府界（78，放大後顯示）", "Municipal boundary (78, shown when zoomed in)", "自治体境界（78、拡大時に表示）", { parts: ["ee-admin-omavalitsus-line", "ee-admin-omavalitsus-fill"] }),
  cat("asustusyksus", ["asustusyksus"], "#475569", "村鎮界（4,707，放大後顯示）", "Settlement boundary (4,707, shown when zoomed in)", "集落境界（4,707、拡大時に表示）", { parts: ["ee-admin-asustusyksus-line", "ee-admin-asustusyksus-fill"] }),
];
const AY_TYPE: Record<string, L3> = {
  küla: l3("村（küla）", "Village (küla)", "村（küla）"), alevik: l3("小鎮（alevik）", "Small borough (alevik)", "小町（alevik）"), alev: l3("鎮（alev）", "Borough (alev)", "町（alev）"),
  "omavalitsuse sisene linn": l3("市（地方政府內）", "Town within a municipality", "市（自治体内）"), linnaosa: l3("市區（linnaosa）", "City district (linnaosa)", "市区（linnaosa）"),
};
export const EE_DENSITY_BREAKS = [7, 10, 20, 100, 500] as const;
/** 序列色（暗底越亮越多）。 */
const DENSITY_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#f1605d", "#feb078", "#fcfdbf"] as const;
const dens = ["to-number", ["get", "density_per_km2"]];
const densityGetter: PhCatGetter = {
  expr: ["case", ["!", ["has", "density_per_km2"]], "nodata", ["<", dens, 7], "d0", ["<", dens, 10], "d1", ["<", dens, 20], "d2", ["<", dens, 100], "d3", ["<", dens, 500], "d4", "d5"],
  js: (p) => {
    const v = Number(p.density_per_km2);
    if (p.density_per_km2 == null || !Number.isFinite(v)) return "nodata";
    return v < 7 ? "d0" : v < 10 ? "d1" : v < 20 ? "d2" : v < 100 ? "d3" : v < 500 ? "d4" : "d5";
  },
};
const DENSITY_CATS: readonly PhCat[] = [
  cat("d0", ["d0"], DENSITY_COLORS[0], "<7 人／km²", "<7 people/km²", "<7 人／km²"),
  cat("d1", ["d1"], DENSITY_COLORS[1], "7–10", "7–10", "7–10"),
  cat("d2", ["d2"], DENSITY_COLORS[2], "10–20", "10–20", "10–20"),
  cat("d3", ["d3"], DENSITY_COLORS[3], "20–100", "20–100", "20–100"),
  cat("d4", ["d4"], DENSITY_COLORS[4], "100–500", "100–500", "100–500"),
  cat("d5", ["d5"], DENSITY_COLORS[5], "≥500", "≥500", "≥500"),
  cat("nodata", ["nodata"], EE_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];

// ═════════════════════════ 交通 ═════════════════════════

const ROAD_CATS: readonly PhCat[] = [
  cat("10", ["10"], ORANGE, "主要幹道（Põhimaantee）", "Main road (Põhimaantee)", "主要幹線道路（Põhimaantee）"),
  cat("20", ["20"], AMBER, "基本公路（Tugimaantee）", "Basic road (Tugimaantee)", "基幹道路（Tugimaantee）"),
  cat("30", ["30"], GREY, "次要公路（Kõrvalmaantee，放大後顯示）", "Secondary road (Kõrvalmaantee, shown when zoomed in)", "副道路（Kõrvalmaantee、拡大時に表示）"),
  cat("40", ["40"], CYAN, "匝道、連絡道（放大後顯示）", "Ramp / connector (when zoomed in)", "ランプ・連絡路（拡大時に表示）"),
];
const SURFACE: Record<string, L3> = { Püsikate: l3("鋪面", "Paved", "舗装"), Kruuskate: l3("碎石", "Gravel", "砂利"), Pinnas: l3("土路", "Earth", "土") };
const RAIL_CATS: readonly PhCat[] = [
  cat("Põhitee", ["Põhitee"], VIOLET, "主線（Põhitee）", "Main line (Põhitee)", "本線（Põhitee）", { parts: ["ee-railways-line"] }),
  cat("Harutee", ["Harutee"], BLUE, "支線、站場線（Harutee）", "Branch / yard track (Harutee)", "支線・構内線（Harutee）", { parts: ["ee-railways-line"] }),
  cat("Kõrvaltee", ["Kõrvaltee", "other"], GREY, "側線、其他", "Siding / other", "側線・その他", { parts: ["ee-railways-line"] }),
  cat("tram", ["tram"], AMBER, "電車、纜車", "Tram / cableway", "路面電車・索道", { parts: ["ee-railways-line"] }),
  cat("station", ["rongipeatus"], CYAN, "火車站（放大後顯示）", "Railway stop (when zoomed in)", "駅（拡大時に表示）", { parts: ["ee-railways-stations-circle"] }),
];
const railGetter: PhCatGetter = {
  expr: ["match", ["coalesce", ["get", "gauge"], ""], ["Trammitee", "Köistee"], "tram", ["match", ["coalesce", ["get", "importance"], ""], "Põhitee", "Põhitee", "Harutee", "Harutee", "Kõrvaltee", "Kõrvaltee", "other"]],
  js: (p) => (["Trammitee", "Köistee"].includes(str(p.gauge)) ? "tram" : ["Põhitee", "Harutee", "Kõrvaltee"].includes(str(p.importance)) ? str(p.importance) : "other"),
};
const GAUGE: Record<string, L3> = {
  Laiarööpmeline: l3("寬軌（1,520 mm）", "Broad gauge (1,520 mm)", "広軌（1,520 mm）"), Kitsarööpmeline: l3("窄軌", "Narrow gauge", "狭軌"),
  Trammitee: l3("電車軌道", "Tramway", "路面電車"), Köistee: l3("纜車", "Cableway", "索道"), Muu: l3("其他", "Other", "その他"),
};
const ELECTRIFIED: Record<string, L3> = { Jah: l3("是", "Yes", "はい"), Ei: l3("否", "No", "いいえ"), "Ei ole rakendatav": l3("不適用", "Not applicable", "該当なし") };
const IMPORTANCE: Record<string, L3> = {
  Põhitee: l3("主線", "Main line", "本線"), Harutee: l3("支線、站場線", "Branch / yard track", "支線・構内線"), Kõrvaltee: l3("側線", "Siding", "側線"), "Ei ole rakendatav": l3("不適用", "Not applicable", "該当なし"),
};
const BUS_CATS: readonly PhCat[] = [
  cat("bussijaam", ["bussijaam"], AMBER, "巴士總站（20，放大後顯示）", "Bus station (20, shown when zoomed in)", "バスターミナル（20、拡大時に表示）", { radius: 5 }),
  cat("bussipeatus", ["bussipeatus"], BLUE, "公車站（16,388，放大後顯示）", "Bus stop (16,388, shown when zoomed in)", "バス停（16,388、拡大時に表示）"),
];
const SCHOOL_TYPE: Record<string, L3> = {
  "põhikool või gümnaasium": l3("中小學、高中", "Basic school / gymnasium", "小中学校・高校"), "koolieelne lasteasutus": l3("幼兒園（學前機構）", "Pre-school institution", "就学前施設"),
  lasteaed: l3("幼兒園", "Kindergarten", "幼稚園"), huvikool: l3("才藝學校（huvikool）", "Hobby school (huvikool)", "習い事学校（huvikool）"), kõrgkool: l3("大學", "University", "大学"),
  rakenduskõrgkool: l3("應用科學大學", "University of applied sciences", "応用科学大学"), kutseõppeasutus: l3("職業學校", "Vocational school", "職業学校"), "õppeasutuse filiaal": l3("分校", "Branch campus", "分校"),
};
const SCHOOL_CATS: readonly PhCat[] = [
  cat("school", ["põhikool või gümnaasium"], BLUE, "中小學、高中（802）", "Basic school / gymnasium (802)", "小中学校・高校（802）"),
  cat("preschool", ["koolieelne lasteasutus"], MAGENTA, "幼兒園（740）", "Pre-school (740)", "就学前施設（740）"),
  cat("higher", ["kõrgkool", "rakenduskõrgkool"], VIOLET, "大學、應用科學大學（202）", "University / applied sciences (202)", "大学・応用科学大学（202）", { radius: 4.5 }),
  cat("vocational", ["kutseõppeasutus"], TEAL, "職業學校（121）", "Vocational school (121)", "職業学校（121）"),
  cat("hobby", ["huvikool"], AMBER, "才藝學校（1,000）", "Hobby school (1,000)", "習い事学校（1,000）"),
  cat("branch", ["filiaal"], GREY, "分校（13）", "Branch campus (13)", "分校（13）"),
];
const HOSP_TYPE: Record<string, L3> = {
  regionaalhaigla: l3("區域醫院", "Regional hospital", "地域病院"), keskhaigla: l3("中央醫院", "Central hospital", "中央病院"), üldhaigla: l3("一般醫院", "General hospital", "一般病院"),
  taastusravihaigla: l3("復健醫院", "Rehabilitation hospital", "リハビリ病院"), "muu haigla, määratlemata": l3("其他醫院", "Other hospital", "その他の病院"), kiirabibaas: l3("救護站", "Ambulance base", "救急ステーション"),
};
const HOSP_CATS: readonly PhCat[] = [
  cat("regional", ["regionaalhaigla"], ORANGE, "區域醫院（21）", "Regional hospital (21)", "地域病院（21）", { radius: 5.5 }),
  cat("central", ["keskhaigla"], AMBER, "中央醫院（23）", "Central hospital (23)", "中央病院（23）", { radius: 5 }),
  cat("general", ["üldhaigla"], BLUE, "一般醫院（24）", "General hospital (24)", "一般病院（24）", { radius: 4.5 }),
  cat("other", ["muu haigla, määratlemata", "taastusravihaigla"], VIOLET, "其他、復健醫院（22）", "Other / rehabilitation (22)", "その他・リハビリ（22）"),
  cat("ambulance", ["kiirabibaas"], CYAN, "救護站（62，放大後顯示）", "Ambulance base (62, shown when zoomed in)", "救急ステーション（62、拡大時に表示）"),
];
const voltGetter = mapGetter("voltage_kv", { "330": "330", "110": "110", "35": "35", "20": "mv", "15": "mv", "10": "mv", "6": "mv" }, "unknown");
const POWER_CATS: readonly PhCat[] = [
  cat("330", ["330"], MAGENTA, "330 kV", "330 kV", "330 kV"),
  cat("110", ["110"], ORANGE, "110 kV", "110 kV", "110 kV"),
  cat("35", ["35"], AMBER, "35 kV", "35 kV", "35 kV"),
  cat("mv", ["mv"], BLUE, "6–20 kV 配電線（放大後顯示）", "6–20 kV distribution (when zoomed in)", "6–20 kV 配電線（拡大時に表示）"),
  cat("unknown", ["unknown"], GREY, "電壓未標（放大後顯示）", "Voltage not recorded (when zoomed in)", "電圧未記載（拡大時に表示）"),
];
const FUEL_CATS: readonly PhCat[] = [
  cat("tankla", ["tankla"], AMBER, "加油站（497）", "Fuel station (497)", "ガソリンスタンド（497）", { parts: ["ee-fuel-circle"] }),
  cat("gaasitankla", ["gaasitankla"], ORANGE, "瓦斯加氣站（80）", "Gas station (LPG / CNG, 80)", "ガススタンド（LPG／CNG、80）", { parts: ["ee-gas-circle"] }),
  cat("laadimispunkt", ["laadimispunkt"], CYAN, "電動車快充站（465，放大後顯示）", "EV charging point (465, shown when zoomed in)", "EV 充電スポット（465、拡大時に表示）", { parts: ["ee-charging-circle"] }),
];
const FUEL_TYPE: Record<string, L3> = {
  tankla: l3("加油站", "Fuel station", "ガソリンスタンド"), "autonoomse elektritoitega tankla": l3("加油站（獨立供電）", "Fuel station (off-grid power)", "ガソリンスタンド（独立電源）"),
  gaasitankla: l3("瓦斯加氣站", "Gas station", "ガススタンド"), laadimispunkt: l3("充電站", "Charging point", "充電スポット"),
};
const PORT_TYPE: Record<string, L3> = {
  sadam: l3("港口", "Port", "港"), väikesadam: l3("小型港", "Small harbour", "小型港"), "väikesadam tasuliste teenusteta": l3("小型港（無收費服務）", "Small harbour (no paid services)", "小型港（有料サービスなし）"),
  "mitteametlik sadam": l3("非正式港", "Unofficial harbour", "非公式港"), reisisadam: l3("渡輪碼頭", "Ferry terminal", "フェリーターミナル"),
  "riiklik lennuväli": l3("國家機場", "State airfield", "国営空港"), "sõjaväelennuväli": l3("軍用機場", "Military airfield", "軍用飛行場"), "eralennuväli kõvakattega": l3("私人機場（鋪面）", "Private airfield (paved)", "私設飛行場（舗装）"),
  "lennuväli mururajaga": l3("草地跑道機場", "Grass airstrip", "芝滑走路"), "endine lennuväli": l3("舊機場", "Former airfield", "旧飛行場"), "mittekasutatav lennuväli": l3("停用機場", "Disused airfield", "使用停止の飛行場"),
};
const airGetter = mapGetter("type", { "riiklik lennuväli": "air_state", "sõjaväelennuväli": "air_state", "eralennuväli kõvakattega": "air_other", "lennuväli mururajaga": "air_other", "endine lennuväli": "air_former", "mittekasutatav lennuväli": "air_former" }, "air_other");
const portGetter = mapGetter("category", { sadam: "port", väikesadam: "small", "mitteametlik sadam": "small" }, "small");
const PORT_CATS: readonly PhCat[] = [
  cat("air_state", ["air_state"], MAGENTA, "國家、軍用機場（8）", "State / military airfield (8)", "国営・軍用空港（8）", { parts: ["ee-airfields-circle"], radius: 5.5 }),
  cat("air_other", ["air_other"], VIOLET, "私人、草地跑道機場（14）", "Private / grass airfield (14)", "私設・芝滑走路（14）", { parts: ["ee-airfields-circle"] }),
  cat("air_former", ["air_former"], GREY, "舊機場、停用（18）", "Former / disused airfield (18)", "旧・使用停止飛行場（18）", { parts: ["ee-airfields-circle"] }),
  cat("ferry", ["ferry"], CYAN, "渡輪碼頭（26）", "Ferry terminal (26)", "フェリーターミナル（26）", { parts: ["ee-ferry-circle"], radius: 5 }),
  cat("port", ["port"], BLUE, "港口（48）", "Port (48)", "港（48）", { parts: ["ee-ports-circle"], radius: 4.5 }),
  cat("small", ["small"], TEAL, "小型港、非正式港（218，放大後顯示）", "Small / unofficial harbour (218, shown when zoomed in)", "小型港・非公式港（218、拡大時に表示）", { parts: ["ee-ports-circle"] }),
];
const ACC_KIND: Record<string, L3> = {
  Kokkupõrge: l3("碰撞", "Collision", "衝突"), Ühesõidukiõnnetus: l3("單車事故", "Single-vehicle", "単独事故"), Jalakäijaõnnetus: l3("行人事故", "Pedestrian", "歩行者事故"),
  "Muu liiklusõnnetus": l3("其他", "Other", "その他"), Teadmata: l3("不明", "Unknown", "不明"),
};
const accGetter: PhCatGetter = {
  expr: ["case", [">", ["to-number", ["coalesce", ["get", "killed"], 0]], 0], "fatal", ["match", ["coalesce", ["get", "kind"], ""], "Jalakäijaõnnetus", "ped", "Kokkupõrge", "collision", "Ühesõidukiõnnetus", "single", "other"]],
  js: (p) => (Number(p.killed) > 0 ? "fatal" : ({ Jalakäijaõnnetus: "ped", Kokkupõrge: "collision", Ühesõidukiõnnetus: "single" } as Record<string, string>)[str(p.kind)] ?? "other"),
};
const ACC_CATS: readonly PhCat[] = [
  cat("fatal", ["fatal"], ORANGE, "有人死亡（877）", "Fatal (877)", "死亡事故（877）", { radius: 4.5 }),
  cat("ped", ["ped"], AMBER, "行人事故", "Pedestrian accident", "歩行者事故"),
  cat("collision", ["collision"], BLUE, "碰撞", "Collision", "衝突"),
  cat("single", ["single"], VIOLET, "單車事故", "Single-vehicle accident", "単独事故"),
  cat("other", ["other"], GREY, "其他、不明", "Other / unknown", "その他・不明"),
];

// ═════════════════════════ 能源、水資源分類 ═════════════════════════

const OFFSHORE_CATS: readonly PhCat[] = [
  cat("permit", ["hoonestusloa menetlus algatatud"], CYAN, "建築許可審查中（10）", "Building-permit procedure started (10)", "建築許可手続き中（10）"),
  cat("applied", ["taotlus esitatud"], VIOLET, "已提出申請（6）", "Application submitted (6)", "申請済み（6）"),
];
const DAM_CATS: readonly PhCat[] = [
  cat("hydro", ["hydro"], AMBER, "有水力發電（28）", "With hydropower (28)", "水力発電あり（28）", { radius: 5 }),
  cat("fishpass", ["fishpass"], TEAL, "有魚道（96）", "With fish pass (96)", "魚道あり（96）"),
  cat("dam", ["dam"], BLUE, "其他水壩、堰（1,079）", "Other dam / weir (1,079)", "その他のダム・堰（1,079）"),
];
const damGetter: PhCatGetter = {
  expr: ["case", ["==", ["get", "hydropower"], "Jah"], "hydro", ["==", ["get", "fish_pass"], "Jah"], "fishpass", "dam"],
  js: (p) => (str(p.hydropower) === "Jah" ? "hydro" : str(p.fish_pass) === "Jah" ? "fishpass" : "dam"),
};
const WATER_CLASS: Record<string, L3> = {
  Vooluveekogu: l3("河川、溪流", "River / stream", "河川"), "Looduslik järv": l3("天然湖", "Natural lake", "天然湖"), Kaldaveehoidla: l3("岸邊蓄水池", "Bank reservoir", "岸辺貯水池"),
  "Läbivooluta allika-ala": l3("無貫流泉區", "Spring area without through-flow", "貫流のない湧水域"), Muu: l3("其他", "Other", "その他"),
};
const INTAKE_CATS: readonly PhCat[] = [
  cat("Põhjaveehaare", ["Põhjaveehaare", "Tarbepuurkaev"], BLUE, "地下水取水（2,802）", "Groundwater intake (2,802)", "地下水取水（2,802）"),
  cat("Pinnaveehaare", ["Pinnaveehaare"], CYAN, "地表水取水（166）", "Surface-water intake (166)", "表流水取水（166）", { radius: 4.5 }),
  cat("Mereveehaare", ["Mereveehaare"], TEAL, "海水取水（5）", "Seawater intake (5)", "海水取水（5）", { radius: 4.5 }),
];
const INTAKE_STATUS: Record<string, L3> = {
  Töötav: l3("使用中", "In operation", "稼働中"), "Töötav, aruannet ei esita": l3("使用中（不需申報）", "In operation (not reporting)", "稼働中（報告対象外）"), Planeeritav: l3("規劃中", "Planned", "計画中"),
  Suletud: l3("已關閉", "Closed", "閉鎖"), Endine: l3("已廢止", "Former", "廃止"), Aruandeta: l3("未申報", "No report", "報告なし"),
};
const WW_CATS: readonly PhCat[] = [
  cat("Linnaline", ["Linnaline"], BLUE, "市鎮污水廠（476）", "Municipal plant (476)", "市町村の処理場（476）", { radius: 4.5 }),
  cat("Tootmisettevõte", ["Tootmisettevõte"], AMBER, "工業污水廠（327）", "Industrial plant (327)", "工場の処理場（327）"),
  cat("Omaette majadegrupp", ["Omaette majadegrupp"], TEAL, "社區小型污水廠（185）", "Housing-group plant (185)", "集落の小規模処理場（185）"),
];
const WW_OWNER: Record<string, L3> = {
  Linnaline: l3("市鎮", "Municipal", "市町村"), Tootmisettevõte: l3("工業", "Industrial", "工場"), "Omaette majadegrupp": l3("社區小型", "Separate housing group", "集落"),
};

// ═════════════════════════ 災害、環境、社福、防災分類 ═════════════════════════

const isPoint = ["==", ["geometry-type"], "Point"];
const notPoint = ["!=", ["geometry-type"], "Point"];
const floodGetter: PhCatGetter = { expr: ["slice", ["to-string", ["coalesce", ["get", "flood_kind"], ""]], 0, 1], js: (p) => str(p.flood_kind).slice(0, 1) };
const FLOOD_CATS: readonly PhCat[] = [
  cat("coastal", ["8"], CYAN, "海岸洪水（35）", "Coastal flooding (35)", "沿岸洪水（35）"),
  cat("inland", ["2"], BLUE, "河川、降雨融雪洪水（9）", "River / rain and snowmelt flooding (9)", "河川・降雨融雪洪水（9）"),
];
const KARST_CATS: readonly PhCat[] = [
  cat("spring", ["spring"], CYAN, "泉（1,953，放大後顯示）", "Spring (1,953, shown when zoomed in)", "湧水（1,953、拡大時に表示）", { parts: ["ee-springs-circle"] }),
  cat("karst_area", ["Karstiala", "Piiritlemata karstiala"], AMBER, "喀斯特區（139）", "Karst area (139)", "カルスト地域（139）", { parts: ["ee-karst-fill", "ee-karst-circle"] }),
  cat("karst_form", ["Karstivorm", "Karstijärvik", "Määratlemata karstivorm"], ORANGE, "喀斯特地形、溶蝕湖（813）", "Karst landform / karst lake (813)", "カルスト地形・溶食湖（813）", { parts: ["ee-karst-fill", "ee-karst-circle"] }),
];
const KARST_TYPE: Record<string, L3> = {
  Allikas: l3("泉", "Spring", "湧水"), Karstiala: l3("喀斯特區", "Karst area", "カルスト地域"), "Piiritlemata karstiala": l3("未劃界喀斯特區", "Undelimited karst area", "境界未確定のカルスト地域"),
  Karstivorm: l3("喀斯特地形", "Karst landform", "カルスト地形"), Karstijärvik: l3("溶蝕湖", "Karst lake", "溶食湖"), "Määratlemata karstivorm": l3("未分類喀斯特地形", "Unclassified karst form", "未分類カルスト地形"),
};
const GW_CATS: readonly PhCat[] = [
  cat("1", ["1"], ORANGE, "無保護（744）", "Unprotected (744)", "無防護（744）"),
  cat("2", ["2"], AMBER, "弱保護（721）", "Weakly protected (721)", "弱い防護（721）"),
  cat("3", ["3"], VIOLET, "中度保護（498）", "Moderately protected (498)", "中程度の防護（498）"),
  cat("4", ["4"], BLUE, "相對受保護（219）", "Relatively protected (219)", "比較的防護（219）"),
  cat("5", ["5"], GREEN, "受保護（24）", "Protected (24)", "防護あり（24）"),
];
const WASTE_CATS: readonly PhCat[] = [
  cat("jäätmejaam", ["jäätmejaam"], GREEN, "資源回收站（173）", "Recycling centre (173)", "リサイクルステーション（173）", { parts: ["ee-recycling-circle"], radius: 4.5 }),
  cat("facility", ["facility"], AMBER, "廢棄物處理許可場址（1,254，放大後顯示）", "Licensed waste facility (1,254, shown when zoomed in)", "廃棄物処理許可施設（1,254、拡大時に表示）", { parts: ["ee-waste-facilities-circle"] }),
];
const contamGetter = mapGetter("category", { "1. kateogooria": "c12", "2. kateogooria": "c12", "3. kateogooria": "c3", "4. kateogooria": "c45", "5. kateogooria": "c45", "Ei ole ohtlik": "safe" }, "other");
const CONTAM_CATS: readonly PhCat[] = [
  cat("c12", ["c12"], ORANGE, "第 1–2 類（22）", "Category 1–2 (22)", "第 1–2 類（22）"),
  cat("c3", ["c3"], AMBER, "第 3 類（45）", "Category 3 (45)", "第 3 類（45）"),
  cat("c45", ["c45"], VIOLET, "第 4–5 類（110）", "Category 4–5 (110)", "第 4–5 類（110）"),
  cat("safe", ["safe"], TEAL, "評估為無危害（43）", "Assessed not hazardous (43)", "危険なしと評価（43）"),
];
const BATH_CATS: readonly PhCat[] = [
  cat("ametlik supluskoht", ["ametlik supluskoht"], BLUE, "官方監測浴場（3）", "Official monitored bathing site (3)", "公式監視水浴場（3）", { radius: 5.5 }),
  cat("supluskoht", ["supluskoht"], CYAN, "游泳地點（226）", "Bathing site (226)", "水浴場（226）"),
  cat("avalik veekogu", ["avalik veekogu"], TEAL, "公共水域（146）", "Public water body (146)", "公共水域（146）"),
];
const SOCIAL_CATS: readonly PhCat[] = [
  cat("üldhooldusteenus", ["üldhooldusteenus"], AMBER, "一般照護（多為長者，249）", "General care (mostly elderly, 249)", "一般介護（主に高齢者、249）"),
  cat("erihoolekandeteenus", ["erihoolekandeteenus"], MAGENTA, "身心障礙特殊照護（458）", "Special welfare (disability, 458)", "特別福祉（障害、458）"),
  cat("rehabilitatsiooniteenus", ["rehabilitatsiooniteenus"], TEAL, "復健服務（272）", "Rehabilitation (272)", "リハビリ（272）"),
  cat("lapsehoiuteenus", ["lapsehoiuteenus"], BLUE, "重度照護兒童托育（47）", "Childcare for high-need children (47)", "重度要支援児の保育（47）"),
];
const RESCUE_CATS: readonly PhCat[] = [
  cat("riiklik", ["riiklik"], ORANGE, "國家消防救援隊（71）", "State rescue station (71)", "国の消防救助隊（71）", { radius: 5 }),
  cat("vabatahtlik", ["vabatahtlik"], AMBER, "志願消防隊（116）", "Volunteer rescue station (116)", "ボランティア消防隊（116）"),
];
const POLICE_TYPE: Record<string, L3> = {
  politseiamet: l3("警察與邊防局本部", "Police and Border Guard Board HQ", "警察・国境警備庁本部"), prefektuur: l3("警察局（prefektuur）", "Prefecture", "警察本部（prefektuur）"),
  politseijaoskond: l3("警察分局", "Police station", "警察署"), politseiteenindus: l3("警察服務處", "Police service office", "警察窓口"), piirkonnapolitseinik: l3("社區警察", "Community police officer", "地域警察官"),
  arestimaja: l3("拘留所、監獄", "Detention house / prison", "留置所・刑務所"), merepiiripunkt: l3("海上邊境站", "Sea border point", "海上国境検問所"), piiripunkt: l3("邊境站", "Border point", "国境検問所"),
  õhupiiripunkt: l3("機場邊境站", "Air border point", "空港国境検問所"), maanteepiiripunkt: l3("公路邊境站", "Road border point", "道路国境検問所"), raudteepiiripunkt: l3("鐵路邊境站", "Rail border point", "鉄道国境検問所"),
  piiriületuspunkt: l3("過境點", "Border crossing", "越境地点"), siseveekogupiiripunkt: l3("內陸水域邊境站", "Inland-water border point", "内水国境検問所"), kordon: l3("邊防哨所（kordon）", "Border guard station (kordon)", "国境警備隊詰所（kordon）"),
};
const policeGetter = mapGetter("category", {
  politseiamet: "hq", prefektuur: "hq", politseijaoskond: "station", politseiteenindus: "station", piirkonnapolitseinik: "constable", arestimaja: "detention",
  merepiiripunkt: "border", piiripunkt: "border", õhupiiripunkt: "border", kordon: "kordon",
});
const POLICE_CATS: readonly PhCat[] = [
  cat("hq", ["hq"], ORANGE, "本部、警察局（5）", "HQ / prefecture (5)", "本部・警察本部（5）", { radius: 5.5 }),
  cat("station", ["station"], BLUE, "警察分局、服務處（36）", "Police station / office (36)", "警察署・窓口（36）"),
  cat("constable", ["constable"], CYAN, "社區警察（45）", "Community police officer (45)", "地域警察官（45）"),
  cat("detention", ["detention"], GREY, "拘留所、監獄（14）", "Detention / prison (14)", "留置所・刑務所（14）"),
  cat("border", ["border"], MAGENTA, "邊境檢查站（45）", "Border checkpoint (45)", "国境検問所（45）"),
  cat("kordon", ["kordon"], VIOLET, "邊防哨所（8）", "Border guard station (8)", "国境警備隊詰所（8）"),
];

// ═════════════════════════ 休閒、文化、保育分類 ═════════════════════════

const SPORT_CATS: readonly PhCat[] = [
  cat("hall", ["hall"], BLUE, "體育館、運動室（902）", "Sports hall / gym (902)", "体育館・運動室（902）", { parts: ["ee-sports-halls-circle"] }),
  cat("stadium", ["stadium"], GREEN, "運動場（241）", "Stadium / outdoor field (241)", "競技場（241）", { parts: ["ee-sports-stadiums-circle"], radius: 4.5 }),
  cat("pool", ["pool"], CYAN, "游泳池（304）", "Swimming pool (304)", "プール（304）", { parts: ["ee-sports-pools-circle"] }),
];
const CULTURE_CATS: readonly PhCat[] = [
  cat("museum", ["museum"], AMBER, "博物館（292）", "Museum (292)", "博物館（292）", { parts: ["ee-culture-museums-circle"], radius: 4.5 }),
  cat("stage", ["stage"], MAGENTA, "劇院、音樂廳（55）", "Theatre / concert hall (55)", "劇場・コンサートホール（55）", { parts: ["ee-culture-theatres-circle", "ee-culture-concert-circle"], radius: 5 }),
  cat("cinema", ["cinema"], VIOLET, "電影院（43）", "Cinema (43)", "映画館（43）", { parts: ["ee-culture-cinemas-circle"] }),
  cat("library", ["library"], BLUE, "圖書館（629，放大後顯示）", "Library (629, shown when zoomed in)", "図書館（629、拡大時に表示）", { parts: ["ee-culture-libraries-circle"] }),
  cat("centre", ["centre"], TEAL, "文化中心、青少年中心（675，放大後顯示）", "Culture / youth centre (675, shown when zoomed in)", "文化・青少年センター（675、拡大時に表示）", { parts: ["ee-culture-centres-circle"] }),
];
const CULTURE_TYPE: Record<string, L3> = {
  muuseum: l3("博物館", "Museum", "博物館"), teater: l3("劇院", "Theatre", "劇場"), kontserdimaja: l3("音樂廳", "Concert hall", "コンサートホール"), kino: l3("電影院", "Cinema", "映画館"),
  "kultuuri- ja rahvamaja": l3("文化中心、社區會館", "Culture / community house", "文化会館・公民館"), noortekeskus: l3("青少年中心", "Youth centre", "青少年センター"),
  "kultuuri- ja huvikeskus": l3("文化休閒中心", "Culture and hobby centre", "文化・趣味センター"), vabaõhulava: l3("露天舞台", "Open-air stage", "野外ステージ"),
  rahvaraamatukogu: l3("公共圖書館", "Public library", "公共図書館"), maakonnaraamatukogu: l3("縣立圖書館", "County library", "県立図書館"), "linna keskraamatukogu": l3("市立總館", "City central library", "市立中央図書館"),
  "teadus- ja erialaraamatukogu": l3("學術、專門圖書館", "Research / special library", "学術・専門図書館"),
};
const accGetter2 = mapGetter("type", { hotell: "hotel", motell: "hotel", hostel: "hotel", külalistemaja: "guest", kodumajutus: "guest", külaliskorter: "guest", puhkemaja: "holiday", puhkeküla: "holiday", elamusmajutus: "holiday" });
const ACCOM_CATS: readonly PhCat[] = [
  cat("hotel", ["hotel"], BLUE, "旅館、汽車旅館、青旅（221）", "Hotel / motel / hostel (221)", "ホテル・モーテル・ホステル（221）", { radius: 4.5 }),
  cat("guest", ["guest"], AMBER, "民宿、出租公寓（378）", "Guesthouse / apartment (378)", "民宿・貸しアパート（378）"),
  cat("holiday", ["holiday"], GREEN, "度假屋、度假村（825）", "Holiday house / village (825)", "貸別荘・休暇村（825）"),
];
const ACCOM_TYPE: Record<string, L3> = {
  hotell: l3("旅館", "Hotel", "ホテル"), motell: l3("汽車旅館", "Motel", "モーテル"), hostel: l3("青年旅館", "Hostel", "ホステル"), külalistemaja: l3("民宿", "Guesthouse", "ゲストハウス"),
  kodumajutus: l3("家庭寄宿", "Homestay", "ホームステイ"), külaliskorter: l3("出租公寓", "Guest apartment", "貸しアパート"), puhkemaja: l3("度假屋", "Holiday house", "貸別荘"),
  puhkeküla: l3("度假村", "Holiday village", "休暇村"), elamusmajutus: l3("體驗住宿", "Experience lodging", "体験型宿泊"),
};
const PROTECT_TYPE: Record<string, L3> = {
  KRP: l3("國家公園（rahvuspark）", "National park (rahvuspark)", "国立公園（rahvuspark）"), KLKA: l3("自然保護區（looduskaitseala）", "Nature reserve (looduskaitseala)", "自然保護区（looduskaitseala）"),
  KMKA: l3("景觀保護區（maastikukaitseala）", "Landscape reserve (maastikukaitseala)", "景観保護区（maastikukaitseala）"), KP: l3("受保護公園", "Protected park", "保護公園"),
  VP: l3("舊制保護物（公園等）", "Earlier-designated site (parks etc.)", "旧制度の保護物（公園など）"), PS: l3("舊制保護物（老樹、林蔭道等）", "Earlier-designated site (old trees, avenues etc.)", "旧制度の保護物（老木・並木など）"),
  VK: l3("舊制保護物（物種保護地等）", "Earlier-designated site (species sites etc.)", "旧制度の保護物（種の保護地など）"),
};
const PROTECT_CATS: readonly PhCat[] = [
  cat("KRP", ["KRP"], GREEN, "國家公園（6）", "National park (6)", "国立公園（6）"),
  cat("KLKA", ["KLKA"], TEAL, "自然保護區（243）", "Nature reserve (243)", "自然保護区（243）"),
  cat("KMKA", ["KMKA"], CYAN, "景觀保護區（150）", "Landscape reserve (150)", "景観保護区（150）"),
  cat("KP", ["KP"], AMBER, "受保護公園（318）", "Protected park (318)", "保護公園（318）"),
  cat("old", ["old"], VIOLET, "舊制保護物（122）", "Earlier-designated sites (122)", "旧制度の保護物（122）"),
];
const monGetter = mapGetter("kind", {
  Arheoloogiamälestis: "arch", "Arheoloogiline leiukoht": "arch", Ehitismälestis: "building", "Ehitis- ja kunstimälestis": "building", "Arheoloogia- ja ehitismälestis": "building",
  "Ajaloo- ja ehitismälestis": "building", Ajaloomälestis: "history", "Ajaloo- ja arheoloogiamälestis": "history", "Arheoloogia-, ajalooline looduslik pühapaik": "sacred",
  "Ajalooline looduslik pühapaik": "sacred", Kunstimälestis: "art", Muinsuskaitseala: "zone",
});
const MON_CATS: readonly PhCat[] = [
  cat("arch", ["arch"], AMBER, "考古遺址（6,091）", "Archaeological monument (6,091)", "考古遺跡（6,091）"),
  cat("building", ["building"], BLUE, "建築古蹟（4,981）", "Architectural monument (4,981)", "建造物文化財（4,981）"),
  cat("history", ["history"], VIOLET, "歷史紀念物（759）", "Historical monument (759)", "歴史記念物（759）"),
  cat("sacred", ["sacred"], GREEN, "自然聖地（556）", "Natural sacred site (556)", "自然の聖地（556）"),
  cat("art", ["art"], MAGENTA, "藝術古蹟（80）", "Art monument (80)", "美術文化財（80）"),
  cat("zone", ["zone"], ORANGE, "古蹟保護區（12）", "Heritage conservation area (12)", "文化財保護地区（12）"),
];
const rmkGetter = mapGetter("type", {
  "RMK külastustaristu lõkkekoht": "camp", "RMK külastustaristu telkimisala": "camp", "RMK külastustaristu puhkekoht": "camp", "KeA KOV külastustaristu puhkekoht": "camp",
  "RMK külastustaristu metsaonn": "hut", "RMK külastustaristu metsamaja": "hut",
  "RMK külastustaristu vaatetorn": "tower", "RMK külastustaristu vaateplatvorm": "tower", "KeA KOV külastustaristu vaatetorn": "tower",
  "RMK külastustaristu loodusõpperada": "trail", "RMK külastustaristu matkarada": "trail", "RMK külastustaristu jalgrattarada": "trail", "RMK külastustaristu matkatee": "trail", "RMK külastustaristu veerada": "trail",
  "RMK külastustaristu külastuskeskus": "centre", "RMK külastustaristu loodusmaja": "centre",
});
const RMK_CATS: readonly PhCat[] = [
  cat("centre", ["centre"], ORANGE, "遊客中心（17）", "Visitor centre (17)", "ビジターセンター（17）", { radius: 5 }),
  cat("hut", ["hut"], AMBER, "森林小屋（48）", "Forest hut / cabin (48)", "森の小屋（48）"),
  cat("camp", ["camp"], GREEN, "營火、露營、休憩點（344）", "Campfire / campsite / rest stop (344)", "焚き火・キャンプ・休憩所（344）"),
  cat("tower", ["tower"], VIOLET, "觀景塔、平台（59）", "Observation tower / platform (59)", "展望塔・展望台（59）"),
  cat("trail", ["trail"], TEAL, "步道起點（207）", "Trailhead (207)", "トレイル起点（207）"),
];
const TRAIL_CATS: readonly PhCat[] = [
  cat("rmk", ["rmk"], GREEN, "RMK 健行、自然步道（197）", "RMK hiking / nature trail (197)", "RMK ハイキング・自然歩道（197）", { parts: ["ee-trails-rmk-line"] }),
  cat("kea", ["kea"], TEAL, "保護區步道（環境局，31）", "Protected-area trail (Environmental Board, 31)", "保護区の歩道（環境庁、31）", { parts: ["ee-trails-kea-line"] }),
  cat("bike", ["bike"], AMBER, "RMK 自行車道（15）", "RMK cycling trail (15)", "RMK サイクリングロード（15）", { parts: ["ee-trails-bike-line"] }),
];

// ═════════════════════════ 圖層規格 ═════════════════════════


// ═════════════════════════ 建物、地籍（z13–14） ═════════════════════════

const PURPOSE: Record<string, L3> = {
  MAATULUNDUSMAA: l3("農林地", "Agricultural / forest land", "農林地"), ELAMUMAA: l3("住宅地", "Residential land", "住宅地"),
  TRANSPORDIMAA: l3("交通用地", "Transport land", "交通用地"), TOOTMISMAA: l3("生產用地", "Production land", "生産用地"),
  ARIMAA: l3("商業用地", "Commercial land", "商業用地"), SIHTOTSTARBETA_MAA: l3("未指定用途", "No designated purpose", "用途未指定"),
  ULDKASUTATAV_MAA: l3("公共使用地", "General-use land", "公共使用地"), UHISKONDLIKE_EHITISTE_MAA: l3("公共建物用地", "Public building land", "公共建物用地"),
  KAITSEALUNE_MAA: l3("保護地", "Protected land", "保護地"), RIIGIKAITSEMAA: l3("國防用地", "National defence land", "国防用地"),
  JAATMEHOIDLA_MAA: l3("廢棄物處置地", "Waste disposal land", "廃棄物処分地"), MAETOOSTUSMAA: l3("礦業用地", "Mining land", "鉱業用地"),
  VEEKOGUDE_MAA: l3("水域用地", "Water body land", "水域用地"), TURBATOOSTUSMAA: l3("泥炭開採地", "Peat extraction land", "泥炭採掘地"),
  SOTSIAALMAA: l3("社會用地", "Social land", "社会用地"),
};
const OWNERSHIP: Record<string, L3> = {
  Eraomand: l3("私有", "Private", "私有"), Riigiomand: l3("國有", "State", "国有"), Munitsipaalomand: l3("市有", "Municipal", "市有"),
  "Omandi ulatus selgitamisel": l3("權屬釐清中", "Being determined", "権利確認中"), "Avalik-oiguslik omand": l3("公法人所有", "Public-law entity", "公法人所有"),
  "Avalik-õiguslik omand": l3("公法人所有", "Public-law entity", "公法人所有"), Segaomand: l3("混合所有", "Mixed", "混合所有"),
  "Kinnistamata eraomand": l3("未登記私有", "Unregistered private", "未登記私有"),
};
const CADASTRE_GROUP: Record<string, string> = {
  MAATULUNDUSMAA: "agri", ELAMUMAA: "res", ARIMAA: "com", TOOTMISMAA: "prod", MAETOOSTUSMAA: "prod", TURBATOOSTUSMAA: "prod", JAATMEHOIDLA_MAA: "prod",
  TRANSPORDIMAA: "trans", UHISKONDLIKE_EHITISTE_MAA: "pub", ULDKASUTATAV_MAA: "pub", SOTSIAALMAA: "pub", KAITSEALUNE_MAA: "nat", VEEKOGUDE_MAA: "nat", RIIGIKAITSEMAA: "def",
};
const CADASTRE_GETTER = mapGetter("purpose", CADASTRE_GROUP, PH_CAT_OTHER_ID);
const CADASTRE_CATS: readonly PhCat[] = [
  cat("agri", ["agri"], GREEN, "農林地（334,036）", "Agricultural / forest (334,036)", "農林地（334,036）"),
  cat("res", ["res"], ORANGE, "住宅地（286,299）", "Residential (286,299)", "住宅地（286,299）"),
  cat("com", ["com"], MAGENTA, "商業用地（13,723）", "Commercial (13,723)", "商業用地（13,723）"),
  cat("prod", ["prod"], AMBER, "生產、礦業、廢棄物（35,710）", "Production, mining, waste (35,710)", "生産・鉱業・廃棄物（35,710）"),
  cat("trans", ["trans"], VIOLET, "交通用地（73,468）", "Transport (73,468)", "交通用地（73,468）"),
  cat("pub", ["pub"], BLUE, "公共、社會用地（18,247）", "Public / social (18,247)", "公共・社会用地（18,247）"),
  cat("nat", ["nat"], CYAN, "保護地、水域（4,005）", "Protected / water (4,005)", "保護地・水域（4,005）"),
  cat("def", ["def"], TEAL, "國防用地（1,739）", "Defence (1,739)", "国防用地（1,739）"),
];

export const EE_DATA_SPECS: readonly EeLayerSpec[] = [
  {
    key: "eeBuildings", file: "ee_buildings.pmtiles", sourceId: "ee-buildings", srcMinzoom: 13, srcMaxzoom: 14, color: "#ef4614", count: 845_000,
    parts: [{ id: "ee-buildings-fill", sourceLayer: "buildings", geom: "fill", minzoom: 13, cat: propGetter("type_code"), fillOpacity: 0.7 }],
    cats: [
      cat("10", ["10"], ORANGE, "住宅、公共建物（317,692）", "Residential / public building (317,692)", "住宅・公共建物（317,692）"),
      cat("20", ["20"], BLUE, "附屬、生產建物（525,591）", "Auxiliary / production building (525,591)", "付属・生産建物（525,591）"),
      cat("50", ["50"], MAGENTA, "施工中（1,717）", "Under construction (1,717)", "建設中（1,717）"),
    ],
    title: { props: [], fallback: l3("建物", "Building", "建物") },
    fields: [
      { prop: "building_type", label: l3("建物類型（原文）", "Building type (source)", "建物種別（原文）"), map: {
        "Elu- või ühiskondlik hoone": l3("住宅、公共建物", "Residential / public building", "住宅・公共建物"),
        "Kõrval- või tootmishoone": l3("附屬、生產建物", "Auxiliary / production building", "付属・生産建物"),
        "Ehitatav hoone": l3("施工中", "Under construction", "建設中"),
      } },
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m" },
    ],
    legendNotes: [
      l3("ETAK 建物輪廓 845,000 棟（住宅公共、附屬生產、施工中；地基、廢墟不收）；只在放大後顯示", "ETAK building footprints: 845,000 (residential/public, auxiliary/production, under construction; foundations and ruins excluded); shown when zoomed in", "ETAK 建物輪郭 845,000（住宅・公共、付属・生産、建設中。基礎・廃墟は除外）。拡大すると表示"),
      l3("高度只有約一半建物有值，缺值不顯示", "Height is available for about half of the buildings; missing values are not shown", "高さは約半数の建物のみ。欠測は表示しない"),
    ],
    popupNotes: [], sourceOrg: `${MAA} — ETAK (Eesti topograafia andmekogu): hooned`, sourceUrl: ETAK_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, opacity: 0.7, loading: loading("愛沙尼亞建物載入中", "Loading Estonia buildings", "エストニアの建物を読み込み中"),
  },
  {
    key: "eeCadastre", file: "ee_cadastre.pmtiles", sourceId: "ee-cadastre", srcMinzoom: 13, srcMaxzoom: 14, color: "#0c9743", count: 779_492,
    parts: [
      { id: "ee-cadastre-fill", sourceLayer: "parcels", geom: "fill", minzoom: 13, cat: CADASTRE_GETTER, fillOpacity: 0.3 },
      { id: "ee-cadastre-line", sourceLayer: "parcels", geom: "line", minzoom: 13, cat: CADASTRE_GETTER },
    ],
    cats: CADASTRE_CATS,
    otherColor: GREY, otherLabel: l3("未指定用途（12,265）", "No designated purpose (12,265)", "用途未指定（12,265）"),
    title: { props: ["parcel_id"], fallback: l3("地籍", "Cadastral parcel", "地籍") },
    fields: [
      { prop: "purpose", label: l3("用途", "Land use purpose", "用途"), map: PURPOSE },
      { prop: "purpose2", label: l3("第二用途", "Second purpose", "第二用途"), map: PURPOSE },
      { prop: "area_m2", label: l3("面積", "Area", "面積"), kind: "num", unit: "m²" },
      { prop: "ownership_form", label: l3("所有權形式", "Ownership form", "所有形態"), map: OWNERSHIP },
    ],
    legendNotes: [
      l3("Maa- ja Ruumiamet 地籍 779,492 筆（現行地號），依主要用途分色；只在放大後顯示", "Maa- ja Ruumiamet cadastre: 779,492 current parcels, coloured by main purpose; shown when zoomed in", "Maa- ja Ruumiamet 地籍 779,492 筆（現行）。主用途で色分け。拡大すると表示"),
      l3("地址、不動產登記號不輸出；所有權只到類別（私有、國有、市有），沒有所有人", "Addresses and land-register numbers omitted; ownership is the form only (private, state, municipal), no owners", "住所・不動産登記番号は出力しない。所有は形態のみ（私有・国有・市有）、所有者なし"),
    ],
    popupNotes: [], sourceOrg: `${MAA} — Kinnistusraamat / maakataster (kehtivad katastriüksused)`, sourceUrl: "https://geoportaal.maaamet.ee/est/Ruumiandmed/Maakatastri-andmed-p112.html",
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, opacity: 0.85, loading: loading("愛沙尼亞地籍載入中", "Loading Estonia cadastre", "エストニアの地籍を読み込み中"),
  },
  {
    key: "eeAdminBoundaries", file: "ee_admin_boundaries.pmtiles", sourceId: "ee-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 13, color: "#9ca3af", count: 4_801,
    parts: [
      { id: "ee-admin-asustusyksus-line", sourceLayer: "asustusyksus", geom: "line", minzoom: 9, cat: constGetter("asustusyksus"), lineWidth: { asustusyksus: [0.4, 0.8] } },
      { id: "ee-admin-omavalitsus-line", sourceLayer: "omavalitsus", geom: "line", minzoom: 5, cat: constGetter("omavalitsus"), lineWidth: { omavalitsus: [0.8, 1.4] } },
      { id: "ee-admin-maakond-line", sourceLayer: "maakond", geom: "line", minzoom: 3, cat: constGetter("maakond"), lineWidth: { maakond: [1.2, 2] } },
      { id: "ee-admin-country-line", sourceLayer: "country", geom: "line", minzoom: 2, cat: constGetter("country"), lineWidth: { country: [1.6, 2.6] } },
      // 透明面只當點選範圍（村鎮 z10 起、地方政府 z5 起、z3–5 點到縣）
      { id: "ee-admin-maakond-fill", sourceLayer: "maakond", geom: "fill", minzoom: 3, cat: constGetter("maakond"), fillOpacity: 0 },
      { id: "ee-admin-omavalitsus-fill", sourceLayer: "omavalitsus", geom: "fill", minzoom: 5, cat: constGetter("omavalitsus"), fillOpacity: 0 },
      { id: "ee-admin-asustusyksus-fill", sourceLayer: "asustusyksus", geom: "fill", minzoom: 10, cat: constGetter("asustusyksus"), fillOpacity: 0 },
    ],
    cats: ADMIN_CATS,
    title: { props: ["ay_name", "ov_name", "mk_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "ay_type", label: l3("村鎮類型", "Settlement type", "集落種別"), map: AY_TYPE },
      { prop: "ay_code", label: l3("村鎮代碼（EHAK）", "Settlement code (EHAK)", "集落コード（EHAK）"), kind: "code" },
      { prop: "ov_name", label: l3("地方政府（omavalitsus）", "Municipality (omavalitsus)", "自治体（omavalitsus）"), unlessSameAs: "ay_name" },
      { prop: "ov_type", label: l3("地方政府類型", "Municipality type", "自治体種別"), map: { linn: l3("市（linn）", "Town (linn)", "市（linn）"), vald: l3("鄉（vald）", "Rural municipality (vald)", "郷（vald）") } },
      { prop: "ov_code", label: l3("地方政府代碼（EHAK）", "Municipality code (EHAK)", "自治体コード（EHAK）"), kind: "code" },
      { prop: "mk_name", label: l3("縣（maakond）", "County (maakond)", "県（maakond）"), unlessSameAs: "ov_name" },
      { prop: "mk_code", label: l3("縣代碼（EHAK）", "County code (EHAK)", "県コード（EHAK）"), kind: "code" },
      { prop: "ov_count", label: l3("地方政府數", "Municipalities", "自治体数"), kind: "num" },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
    ],
    legendNotes: [
      l3("Maa- ja Ruumiamet EHAK 行政區界（2026-12）：縣 15、地方政府 78、村鎮 4,707；Toila 已於 2025-11-28 併入 Jõhvi", "Maa- ja Ruumiamet EHAK (2026-12): 15 counties, 78 municipalities, 4,707 settlements; Toila merged into Jõhvi on 2025-11-28", "Maa- ja Ruumiamet EHAK（2026-12）：県 15・自治体 78・集落 4,707。Toila は 2025-11-28 に Jõhvi へ合併"),
      EE_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: `${MAA} — EHAK (haldus- ja asustusjaotus)`, sourceUrl: "https://geoportaal.maaamet.ee/est/Ruumiandmed/Haldus-ja-asustusjaotus-p119.html",
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, opacity: 0.85, loading: loading("愛沙尼亞行政邊界載入中", "Loading Estonia boundaries", "エストニアの行政境界を読み込み中"),
  },
  {
    key: "eePopulation", file: "ee_population.pmtiles", sourceId: "ee-population", srcMinzoom: 3, srcMaxzoom: 11, color: "#f59e0b", count: 78,
    parts: [{ id: "ee-population-fill", sourceLayer: "omavalitsus", geom: "fill", minzoom: 3, cat: densityGetter }],
    cats: DENSITY_CATS, legendTitleNote: l3("人口密度（人／km² 陸地，2026-01-01）", "Population density (people/km² of land, 2026-01-01)", "人口密度（人／km² 陸地、2026-01-01）"),
    title: { props: ["ov_name"], fallback: l3("地方政府", "Municipality", "自治体") },
    fields: [
      { prop: "population_2026", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population_2018", label: l3("人口（2018-01-01）", "Population (2018-01-01)", "人口（2018-01-01）"), kind: "num" },
      { prop: "change_pct_2018_2026", label: l3("人口變化（2018→2026）", "Change (2018→2026)", "人口増減（2018→2026）"), kind: "num", digits: 1, unit: "%" },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      { prop: "mk_name", label: l3("縣（maakond）", "County (maakond)", "県（maakond）") },
    ],
    legendNotes: [
      l3("Statistikaamet 表 RV0291U（2026-01-01 人口），78 地方政府合計＝全國值；級距依愛沙尼亞分布，與其他國家不可直接比色", "Statistikaamet table RV0291U (population 2026-01-01); 78 municipalities sum to the national total; classes follow the Estonian distribution", "Statistikaamet 表 RV0291U（2026-01-01 人口）。78 自治体合計＝全国値。区分はエストニア内の分布"),
      l3("Jõhvi 2025 年併入 Toila，2018 年值不可比（未涵蓋，不是 0）", "Jõhvi absorbed Toila in 2025, so its 2018 value is not comparable (not covered, not zero)", "Jõhvi は 2025 年に Toila を合併したため 2018 年値は比較不可（未収録、0 ではない）"),
    ],
    popupNotes: [], sourceOrg: "Statistikaamet, tabel RV0291U; boundaries © Maa- ja Ruumiamet EHAK", sourceUrl: "https://andmed.stat.ee/et/stat/rahvastik__rahvastikunaitajad-ja-koosseis__rahvaarv-ja-rahvastiku-koosseis/RV0291U",
    license: UNSTATED, fetchedAt: EE_FETCHED_AT, opacity: 0.7, loading: loading("愛沙尼亞人口載入中", "Loading Estonia population", "エストニアの人口を読み込み中"),
  },
  {
    key: "eeMainRoads", file: "ee_main_roads.pmtiles", sourceId: "ee-main-roads", srcMinzoom: 5, srcMaxzoom: 13, color: "#ef4614", count: 82_924,
    parts: [
      { id: "ee-main-roads-line", sourceLayer: "roads", geom: "line", minzoom: 5, cat: propGetter("road_type_code"), lineWidth: { "10": [1.6, 3], "20": [1.1, 2.2], "30": [0.5, 1.2], "40": [0.5, 1] },
        filter: ["any", ["in", ["to-string", ["get", "road_type_code"]], ["literal", ["10", "20"]]], [">=", ["zoom"], 8]] },
    ],
    cats: ROAD_CATS,
    title: { props: ["name", "road_no"], fallback: l3("道路", "Road", "道路") },
    fields: [
      { prop: "road_no", label: l3("道路編號", "Road number", "道路番号"), kind: "code" },
      { prop: "road_type", label: l3("道路等級（原文）", "Road class (source)", "道路区分（原文）") },
      { prop: "surface", label: l3("路面", "Surface", "路面"), map: SURFACE },
      { prop: "width_m", label: l3("路寬", "Width", "幅員"), kind: "num", unit: "m" },
    ],
    legendNotes: [l3("ETAK 國家公路 82,924 段（主要幹道、基本公路、次要公路、匝道）；市區街道、私人道路、林道不含", "ETAK state roads: 82,924 segments (main, basic, secondary roads and ramps); streets, private and forest roads excluded", "ETAK 国道 82,924 区間（主要幹線・基幹・副道路・ランプ）。市街地の街路・私道・林道は含まない")],
    popupNotes: [], sourceOrg: `${MAA} — ETAK e_501_tee`, sourceUrl: ETAK_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞道路載入中", "Loading Estonia roads", "エストニアの道路を読み込み中"),
  },
  {
    key: "eeRailways", file: "ee_railways.pmtiles", sourceId: "ee-railways", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 4_093,
    parts: [
      { id: "ee-railways-line", sourceLayer: "lines", geom: "line", minzoom: 4, cat: railGetter, lineWidth: { Põhitee: [1.6, 2.8], Harutee: [0.9, 1.6], Kõrvaltee: [0.6, 1], tram: [0.8, 1.4] } },
      point("ee-railways-stations-circle", "stations", 6, propGetter("type")),
    ],
    cats: RAIL_CATS, dashLabel: null,
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道"), fallbackBy: { prop: "importance", map: IMPORTANCE } },
    fields: [
      { prop: "importance", label: l3("路線等級", "Track class", "線路区分"), map: IMPORTANCE },
      { prop: "gauge", label: l3("軌距", "Gauge", "軌間"), map: GAUGE },
      { prop: "electrified", label: l3("電氣化", "Electrified", "電化"), map: ELECTRIFIED },
      { prop: "alias", label: l3("別名", "Alias", "別名"), unlessSameAs: "name" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("ETAK 鐵路 3,853 段（含塔林電車、纜車）＋Huvipunktid 火車站 240 點（上下行月台各一點，站名 120 個）", "ETAK railways: 3,853 segments (incl. Tallinn tram, cableways) + 240 railway stop points from Huvipunktid (one per platform, 120 names)", "ETAK 鉄道 3,853 区間（タリン路面電車・索道を含む）＋Huvipunktid 駅 240 点（ホームごと、駅名 120）")],
    popupNotes: [NEAREST], sourceOrg: `${MAA} — ETAK e_502_roobastee; Huvipunktid`, sourceUrl: ETAK_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞鐵路載入中", "Loading Estonia railways", "エストニアの鉄道を読み込み中"),
  },
  {
    key: "eeBusStops", file: "ee_bus_stops.pmtiles", sourceId: "ee-bus-stops", srcMinzoom: 6, srcMaxzoom: 14, color: "#ffa41b", count: 16_408, heat: { intensity: 2 },
    parts: [
      point("ee-bus-terminals-circle", "terminals", 6, propGetter("type")),
      point("ee-bus-stops-circle", "stops", 9, propGetter("type"), { small: true }),
    ],
    cats: BUS_CATS,
    title: { props: ["name"], fallback: l3("公車站", "Bus stop", "バス停") },
    fields: [
      { prop: "alias", label: l3("別名", "Alias", "別名"), unlessSameAs: "name" },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 公車站 16,388、巴士總站 20；站牌放大後顯示，低縮放以熱區呈現", "Huvipunktid: 16,388 bus stops and 20 bus stations; stops when zoomed in, heat map at low zoom", "Huvipunktid：バス停 16,388・バスターミナル 20。停留所は拡大時に表示、低ズームはヒートマップ")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞公車站載入中", "Loading Estonia bus stops", "エストニアのバス停を読み込み中"),
  },
  {
    key: "eeSchools", file: "ee_schools.pmtiles", sourceId: "ee-schools", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 2_878,
    parts: [point("ee-schools-circle", "schools", 7, propGetter("category"))],
    cats: SCHOOL_CATS, defaultCats: ["school", "preschool", "higher", "vocational", "branch"],
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: hpFields(SCHOOL_TYPE),
    legendNotes: [
      l3("Huvipunktid 教育機構 2,878 處；才藝學校預設不開；托育（lastehoid）與成人進修業者不收（多為私人住址）；放大後顯示", "Huvipunktid: 2,878 education institutions; hobby schools off by default; childminders (lastehoid) and adult-training providers excluded (mostly private addresses); shown when zoomed in", "Huvipunktid：教育機関 2,878。習い事学校は既定で非表示。託児（lastehoid）と成人向け研修業者は収録しない（多くが個人住所）。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞學校載入中", "Loading Estonia schools", "エストニアの学校を読み込み中"),
  },
  {
    key: "eeHospitals", file: "ee_hospitals.pmtiles", sourceId: "ee-hospitals", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 152,
    parts: [
      point("ee-hospitals-circle", "hospitals", 5, propGetter("type")),
      point("ee-ambulance-circle", "ambulance", 7, propGetter("type")),
    ],
    cats: HOSP_CATS,
    title: { props: ["name"], fallback: l3("醫院", "Hospital", "病院") },
    fields: hpFields(HOSP_TYPE),
    legendNotes: [l3("Huvipunktid 醫院 90 處（依 Terviseamet 醫院網分級）＋救護站 62 處；家醫診所不含", "Huvipunktid: 90 hospitals (by the national hospital network level) + 62 ambulance bases; GP practices excluded", "Huvipunktid：病院 90（国の病院網区分）＋救急ステーション 62。家庭医診療所は含まない")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞醫院載入中", "Loading Estonia hospitals", "エストニアの病院を読み込み中"),
  },
  {
    key: "eePowerLines", file: "ee_power_lines.pmtiles", sourceId: "ee-power-lines", srcMinzoom: 6, srcMaxzoom: 13, color: "#d749c7", count: 15_992,
    parts: [
      { id: "ee-power-lines-line", sourceLayer: "lines", geom: "line", minzoom: 6, cat: voltGetter, lineWidth: { "330": [1.6, 2.8], "110": [1.1, 2], "35": [0.8, 1.4], mv: [0.4, 0.9], unknown: [0.4, 0.9] },
        filter: ["any", ["in", ["to-string", ["coalesce", ["get", "voltage_kv"], ""]], ["literal", ["330", "110", "35"]]], [">=", ["zoom"], 8]] },
    ],
    cats: POWER_CATS,
    title: { props: [], fallback: l3("電力線", "Power line", "送電線") },
    fields: [
      { prop: "voltage_kv", label: l3("電壓", "Voltage", "電圧"), kind: "num", unit: "kV" },
      { prop: "status", label: l3("資料狀態（原文）", "Record status (source)", "データ状態（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("ETAK 架空電力線 15,992 段（330、110、35 kV 輸電與 6–20 kV 配電）；地下電纜不含；配電線與電壓未標者放大後顯示", "ETAK overhead power lines: 15,992 segments (330/110/35 kV transmission and 6–20 kV distribution); underground cables excluded; distribution and unlabelled lines when zoomed in", "ETAK 架空送電線 15,992 区間（330・110・35 kV 送電と 6–20 kV 配電）。地中ケーブルは含まない。配電線・電圧未記載は拡大時に表示")],
    popupNotes: [], sourceOrg: `${MAA} — ETAK e_601_elektriliin_j`, sourceUrl: ETAK_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞電力線載入中", "Loading Estonia power lines", "エストニアの送電線を読み込み中"),
  },
  {
    key: "eeFuelStations", file: "ee_fuel_stations.pmtiles", sourceId: "ee-fuel-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 1_042,
    parts: [
      point("ee-fuel-circle", "fuel", 7, propGetter("category")),
      point("ee-gas-circle", "gas", 7, propGetter("category")),
      point("ee-charging-circle", "charging", 8, propGetter("category"), { small: true }),
    ],
    cats: FUEL_CATS,
    title: { props: ["alias", "name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      { prop: "name", label: l3("品牌、營運者", "Brand / operator", "ブランド・運営者"), unlessSameAs: "alias" },
      { prop: "type", label: l3("類型", "Type", "種別"), map: FUEL_TYPE },
      { prop: "note", label: l3("備註（原文）", "Note (source)", "備考（原文）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      { prop: "website", label: l3("網站", "Website", "ウェブサイト"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 加油站 497、瓦斯加氣站 80、快充站 465（官方興趣點，非完整充電樁名冊）", "Huvipunktid: 497 fuel stations, 80 gas (LPG/CNG) stations, 465 EV charging points (official POI, not a full charger registry)", "Huvipunktid：ガソリンスタンド 497・ガススタンド 80・EV 充電 465（公式 POI、充電器の完全な台帳ではない）")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞加油站載入中", "Loading Estonia fuel stations", "エストニアのガソリンスタンドを読み込み中"),
  },
  {
    key: "eeBridges", file: "ee_bridges.pmtiles", sourceId: "ee-bridges", srcMinzoom: 8, srcMaxzoom: 14, color: "#00b6a6", count: 2_620,
    parts: [point("ee-bridges-circle", "bridges", 8, constGetter("sild"), { small: true })],
    cats: [cat("sild", ["sild"], TEAL, "橋梁（2,620；有名稱 1,007）", "Bridge (2,620; 1,007 named)", "橋梁（2,620、名称あり 1,007）")],
    title: { props: ["name"], fallback: l3("橋梁", "Bridge", "橋梁") },
    fields: hpFields(undefined, false),
    legendNotes: [l3("Huvipunktid 橋梁 2,620 座（以點表示）；放大後顯示", "Huvipunktid: 2,620 bridges (as points); shown when zoomed in", "Huvipunktid：橋梁 2,620（点）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞橋梁載入中", "Loading Estonia bridges", "エストニアの橋梁を読み込み中"),
  },
  {
    key: "eeParking", file: "ee_parking.pmtiles", sourceId: "ee-parking", srcMinzoom: 9, srcMaxzoom: 14, color: "#2d82ff", count: 1_533,
    parts: [point("ee-parking-circle", "parking", 9, propGetter("type"))],
    cats: [
      cat("road", ["Transpordiameti parkla"], AMBER, "公路休息停車場（262）", "Transport Administration roadside parking (262)", "道路庁の駐車場（262）"),
      cat("municipal", ["kohaliku omavalitsuse parkla"], BLUE, "地方政府停車場（285）", "Municipal car park (285)", "自治体の駐車場（285）"),
      cat("parkla", ["parkla"], GREY, "其他停車場（986）", "Other car park (986)", "その他の駐車場（986）"),
    ],
    title: { props: ["name"], fallback: l3("停車場", "Car park", "駐車場") },
    fields: hpFields(),
    legendNotes: [l3("Huvipunktid 停車場 1,533 處；放大後顯示", "Huvipunktid: 1,533 car parks; shown when zoomed in", "Huvipunktid：駐車場 1,533。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞停車場載入中", "Loading Estonia car parks", "エストニアの駐車場を読み込み中"),
  },
  {
    key: "eePortsAirports", file: "ee_ports_airports.pmtiles", sourceId: "ee-ports-airports", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 332,
    parts: [
      point("ee-airfields-circle", "airfields", 5, airGetter),
      point("ee-ferry-circle", "ferry_terminals", 5, constGetter("ferry")),
      point("ee-ports-circle", "ports", 6, portGetter, { filter: ["any", ["==", ["get", "category"], "sadam"], [">=", ["zoom"], 8]] }),
    ],
    cats: PORT_CATS, defaultCats: ["air_state", "air_other", "ferry", "port", "small"],
    title: { props: ["name"], fallback: l3("港口、機場", "Port / airfield", "港・空港") },
    fields: [
      { prop: "type", label: l3("類型", "Type", "種別"), map: PORT_TYPE },
      { prop: "alias", label: l3("別名、ICAO", "Alias / ICAO", "別名・ICAO"), unlessSameAs: "name" },
      { prop: "note", label: l3("備註（原文：飲用水、燃料）", "Note (source: drinking water, fuel)", "備考（原文：飲料水・燃料）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 機場 40（舊機場、停用預設不開）、渡輪碼頭 26、港口 266；小型港放大後顯示", "Huvipunktid: 40 airfields (former/disused off by default), 26 ferry terminals, 266 harbours; small harbours when zoomed in", "Huvipunktid：飛行場 40（旧・使用停止は既定で非表示）・フェリー 26・港 266。小型港は拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞港口機場載入中", "Loading Estonia ports and airfields", "エストニアの港・空港を読み込み中"),
  },
  {
    key: "eeRailBaltica", file: "ee_rail_baltica.pmtiles", sourceId: "ee-rail-baltica", srcMinzoom: 5, srcMaxzoom: 13, color: "#d749c7", count: 30,
    parts: [{ id: "ee-rail-baltica-fill", sourceLayer: "corridor", geom: "fill", minzoom: 5, cat: mapGetter("name", { "Rail Baltic trassi koridor": "corridor", "RB 350m trassikoridor": "corridor" }, "access"), fillOpacity: 0.6, lowZoomHalo: { maxzoom: 9 } }],
    cats: [
      cat("corridor", ["corridor"], MAGENTA, "Rail Baltica 路廊（11）", "Rail Baltica corridor (11)", "レール・バルティカ回廊（11）"),
      cat("access", ["access"], VIOLET, "立體交叉、連絡道用地（19）", "Grade-separation / access-road land (19)", "立体交差・連絡道路用地（19）"),
    ],
    title: { props: ["name"], fallback: l3("Rail Baltica 規劃", "Rail Baltica plan", "レール・バルティカ計画") },
    fields: [
      { prop: "layer_name", label: l3("圖層（原文）", "Layer (source)", "レイヤー（原文）") },
      { prop: "condition", label: l3("規劃條件（原文）", "Planning condition (source)", "計画条件（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Rail Baltica 縣級空間規劃路廊 30 面（Harju、Rapla、Pärnu）：只是規劃用地，不是已建路線", "Rail Baltica county-plan corridor: 30 polygons (Harju, Rapla, Pärnu); planned land reservation, not built track", "レール・バルティカ県計画の回廊 30 面（Harju・Rapla・Pärnu）：計画用地であり建設済み路線ではない")],
    popupNotes: [], sourceOrg: `${MAA} — maakonnaplaneering Rail Baltic`, sourceUrl: GS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("Rail Baltica 載入中", "Loading Rail Baltica", "レール・バルティカを読み込み中"),
  },
  {
    key: "eeTrafficAccidents", file: "ee_traffic_accidents.pmtiles", sourceId: "ee-traffic-accidents", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 22_794, heat: { intensity: 2 },
    parts: [point("ee-traffic-accidents-circle", "accidents", 9, accGetter, { small: true })],
    cats: ACC_CATS,
    title: { props: ["kind_detail"], fallback: l3("交通事故", "Traffic accident", "交通事故"), fallbackBy: { prop: "kind", map: ACC_KIND } },
    fields: [
      { prop: "date", label: l3("日期", "Date", "日付"), kind: "code" },
      { prop: "hour", label: l3("時", "Hour", "時"), kind: "num" },
      { prop: "kind", label: l3("事故類型", "Accident type", "事故種別"), map: ACC_KIND },
      { prop: "killed", label: l3("死亡", "Killed", "死者"), kind: "num" },
      { prop: "injured", label: l3("受傷", "Injured", "負傷者"), kind: "num" },
      { prop: "vehicles", label: l3("車輛數", "Vehicles", "車両数"), kind: "num" },
      { prop: "pedestrian", label: l3("涉及行人", "Pedestrian involved", "歩行者関与"), map: YES_NO },
      { prop: "cyclist", label: l3("涉及自行車", "Cyclist involved", "自転車関与"), map: YES_NO },
      { prop: "street", label: l3("道路（原文）", "Road / street (source)", "道路（原文）") },
      { prop: "speed_limit", label: l3("速限", "Speed limit", "制限速度"), kind: "num", unit: "km/h" },
      { prop: "weather", label: l3("天候（原文）", "Weather (source)", "天候（原文）") },
      { prop: "light", label: l3("光線（原文）", "Light (source)", "明るさ（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("Transpordiamet 受傷事故 22,794 件（2011 年起；原始 24,028 件中 1,222 件無座標未畫）；放大後畫點、低縮放熱區", "Transpordiamet injury accidents: 22,794 (since 2011; 1,222 of 24,028 have no coordinates and are not drawn); points when zoomed in, heat map below", "Transpordiamet 人身事故 22,794 件（2011 年以降。24,028 件中 1,222 件は座標なしで未描画）。拡大すると点、低ズームはヒートマップ"),
    ],
    popupNotes: [], sourceOrg: "Transpordiamet — Liiklusõnnetuste andmed", sourceUrl: "https://www.transpordiamet.ee/liiklusohutus/liiklusonnetuste-statistika",
    license: UNSTATED, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞交通事故載入中", "Loading Estonia traffic accidents", "エストニアの交通事故を読み込み中"),
  },
  {
    key: "eeWindTurbines", file: "ee_wind_turbines.pmtiles", sourceId: "ee-wind-turbines", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 246,
    parts: [point("ee-wind-turbines-circle", "turbines", 6, constGetter("turbine"))],
    cats: [cat("turbine", ["turbine"], CYAN, "陸上風機（246）", "Onshore wind turbine (246)", "陸上風車（246）")],
    title: { props: [], fallback: l3("風機", "Wind turbine", "風車") },
    fields: [{ prop: "note", label: l3("高度（原文）", "Height (source)", "高さ（原文）") }, ...OV_FIELDS],
    legendNotes: [l3("Huvipunktid 構造物「電力風機」246 座（地形圖測繪，不是發電許可名冊；容量未知）", "Huvipunktid structures: 246 wind turbines (topographic survey, not a generation-permit register; capacity unknown)", "Huvipunktid 構造物：風車 246 基（地形図測量。発電許可台帳ではなく容量不明）")],
    popupNotes: [NEAREST], sourceOrg: `${HP_ORG} (rajatis: elektrituulik)`, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞風機載入中", "Loading Estonia wind turbines", "エストニアの風車を読み込み中"),
  },
  {
    key: "eeOffshoreWind", file: "ee_offshore_wind.pmtiles", sourceId: "ee-offshore-wind", srcMinzoom: 5, srcMaxzoom: 12, color: "#978fff", count: 16,
    parts: [{ id: "ee-offshore-wind-fill", sourceLayer: "areas", geom: "fill", minzoom: 5, cat: propGetter("status"), fillOpacity: 0.45 }],
    cats: OFFSHORE_CATS,
    title: { props: ["name", "area_name"], fallback: l3("離岸風場申請區", "Offshore wind application area", "洋上風力申請区域") },
    fields: [
      { prop: "area_name", label: l3("區域名", "Area", "区域名"), unlessSameAs: "name" },
      { prop: "status", label: l3("程序狀態（原文）", "Procedure status (source)", "手続き状況（原文）") },
      { prop: "applicant", label: l3("申請者", "Applicant", "申請者") },
      { prop: "applied_on", label: l3("申請日", "Applied on", "申請日"), kind: "code" },
      { prop: "area_m2", label: l3("面積（m²）", "Area (m²)", "面積（m²）"), kind: "num" },
    ],
    legendNotes: [l3("TTJA 離岸風電建築許可申請區 16 處（申請中，非已核准或已建）", "TTJA offshore wind building-permit application areas: 16 (pending; not approved or built)", "TTJA 洋上風力建築許可の申請区域 16（申請中、未承認・未建設）")],
    popupNotes: [], sourceOrg: "Tarbijakaitse ja Tehnilise Järelevalve Amet (TTJA) — meretuuleparkide taotlused", sourceUrl: GS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞離岸風電載入中", "Loading Estonia offshore wind", "エストニアの洋上風力を読み込み中"),
  },
  {
    key: "eeDams", file: "ee_dams.pmtiles", sourceId: "ee-dams", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 1_203,
    parts: [point("ee-dams-circle", "dams", 7, damGetter)],
    cats: DAM_CATS,
    title: { props: ["name"], fallback: l3("水壩", "Dam", "ダム") },
    fields: [
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      { prop: "height_m", label: l3("落差", "Head", "落差"), kind: "num", digits: 1, unit: "m" },
      { prop: "hydropower", label: l3("水力發電", "Hydropower", "水力発電"), map: YES_NO },
      { prop: "fish_pass", label: l3("魚道", "Fish pass", "魚道"), map: YES_NO },
      { prop: "water_class", label: l3("水體類型", "Water body type", "水域種別"), map: WATER_CLASS },
      { prop: "river", label: l3("河川（原文）", "River (source)", "河川（原文）") },
      { prop: "reservoir", label: l3("蓄水池（原文）", "Reservoir (source)", "貯水池（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 水壩、堰 1,203 座（多為小型堰，落差中位數不到 1 m）", "EELIS dams and weirs: 1,203 (mostly small weirs; median head under 1 m)", "EELIS ダム・堰 1,203（多くは小規模な堰、落差の中央値は 1 m 未満）")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): paisud", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞水壩載入中", "Loading Estonia dams", "エストニアのダムを読み込み中"),
  },
  {
    key: "eeWaterIntakes", file: "ee_water_intakes.pmtiles", sourceId: "ee-water-intakes", srcMinzoom: 8, srcMaxzoom: 14, color: "#00daff", count: 2_973,
    parts: [point("ee-water-intakes-circle", "intakes", 8, propGetter("type"), { small: true })],
    cats: INTAKE_CATS,
    title: { props: ["name"], fallback: l3("取水口", "Water intake", "取水口") },
    fields: [
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: INTAKE_STATUS },
      { prop: "water_body", label: l3("水體（原文）", "Water body (source)", "水域（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 取水口 2,973 處（地下水 2,802、地表水 166、海水 5）；放大後顯示", "EELIS water intakes: 2,973 (groundwater 2,802, surface 166, sea 5); shown when zoomed in", "EELIS 取水口 2,973（地下水 2,802・表流水 166・海水 5）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): veehaarded", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞取水口載入中", "Loading Estonia water intakes", "エストニアの取水口を読み込み中"),
  },
  {
    key: "eeWastewaterPlants", file: "ee_wastewater_plants.pmtiles", sourceId: "ee-wastewater-plants", srcMinzoom: 7, srcMaxzoom: 14, color: "#00b6a6", count: 1_022,
    parts: [point("ee-wastewater-circle", "plants", 7, propGetter("owner_type"))],
    cats: WW_CATS, otherColor: GREY, otherLabel: l3("未分類（34）", "Unclassified (34)", "未分類（34）"),
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater plant", "下水処理場") },
    fields: [
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      { prop: "owner_type", label: l3("服務對象", "Served by", "対象"), map: WW_OWNER },
      { prop: "plant_type", label: l3("處理方式（原文）", "Treatment type (source)", "処理方式（原文）") },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: INTAKE_STATUS },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 污水處理廠 1,022 座（使用中 1,011）", "EELIS wastewater treatment plants: 1,022 (1,011 operating)", "EELIS 下水処理場 1,022（稼働中 1,011）")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): reoveepuhastid", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞污水廠載入中", "Loading Estonia wastewater plants", "エストニアの下水処理場を読み込み中"),
  },
  {
    key: "eeFloodZones", file: "ee_flood_zones.pmtiles", sourceId: "ee-flood-zones", srcMinzoom: 5, srcMaxzoom: 12, color: "#00daff", count: 44,
    parts: [{ id: "ee-flood-risk-fill", sourceLayer: "risk_areas", geom: "fill", minzoom: 5, cat: floodGetter, fillOpacity: 0.55, lowZoomHalo: { maxzoom: 9 } }],
    cats: FLOOD_CATS,
    title: { props: ["name"], fallback: l3("洪水風險區", "Flood risk area", "洪水リスク地域") },
    fields: [
      { prop: "flood_kind", label: l3("洪水類型（原文）", "Flood type (source)", "洪水種別（原文）") },
      { prop: "buildings", label: l3("區內建物", "Buildings inside", "区域内の建物"), kind: "num" },
      { prop: "schools", label: l3("區內學校", "Schools inside", "区域内の学校"), kind: "num" },
      { prop: "hospitals", label: l3("區內醫院", "Hospitals inside", "区域内の病院"), kind: "num" },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("Keskkonnaamet 依 EU 洪水指令劃定的重大洪水風險區 44 處（2024 版）", "Keskkonnaamet: 44 significant flood risk areas under the EU Floods Directive (2024)", "Keskkonnaamet：EU 洪水指令に基づく重大洪水リスク地域 44（2024 版）"),
      l3("1% 機率淹水範圍尚未收錄（來源單面過大，留下一輪）；不在風險區內不代表不會淹", "1% probability flood extents not yet included (source polygons too large); outside a risk area does not mean flood-free", "1% 確率の浸水範囲は未収録（元データが大きすぎるため次回）。リスク地域外でも浸水しないとは限らない"),
    ],
    popupNotes: [], sourceOrg: "Keskkonnaamet — üleujutusohuga alade riskipiirkonnad 2024", sourceUrl: GS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞洪水風險區載入中", "Loading Estonia flood risk areas", "エストニアの洪水リスク地域を読み込み中"),
  },
  {
    key: "eeSpringsKarst", file: "ee_springs_karst.pmtiles", sourceId: "ee-springs-karst", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 2_905,
    parts: [
      { id: "ee-karst-fill", sourceLayer: "karst", geom: "fill", minzoom: 7, cat: propGetter("type"), fillOpacity: 0.55, filter: notPoint, lowZoomHalo: { maxzoom: 10 } },
      point("ee-karst-circle", "karst", 7, propGetter("type"), { filter: isPoint }),
      point("ee-springs-circle", "springs", 8, constGetter("spring"), { small: true }),
    ],
    cats: KARST_CATS,
    title: { props: ["name"], fallback: l3("泉、喀斯特", "Spring / karst", "湧水・カルスト"), fallbackBy: { prop: "type", map: KARST_TYPE } },
    fields: [
      { prop: "type", label: l3("類型", "Type", "種別"), map: KARST_TYPE },
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 泉 1,953 處、喀斯特區與地形 952 處；喀斯特是地表塌陷與地下水易受污染的指標，不是崩塌潛勢圖", "EELIS: 1,953 springs and 952 karst areas/landforms; karst indicates sinkhole and groundwater-vulnerability risk, not a landslide hazard map", "EELIS：湧水 1,953・カルスト 952。カルストは陥没・地下水汚染の受けやすさの指標で、崩壊危険度図ではない")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): allikad, karst", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞泉與喀斯特載入中", "Loading Estonia springs and karst", "エストニアの湧水・カルストを読み込み中"),
  },
  {
    key: "eeGroundwaterProtection", file: "ee_groundwater_protection.pmtiles", sourceId: "ee-groundwater-protection", srcMinzoom: 5, srcMaxzoom: 12, color: "#ffa41b", count: 2_206,
    parts: [
      // 鋪滿全國的面：z8 以下只畫細外框，z8 起才填色（全國視角不糊成一片）
      { id: "ee-groundwater-line", sourceLayer: "protection", geom: "line", minzoom: 5, cat: propGetter("class_code"), lineWidth: { "1": [0.5, 0.8], "2": [0.5, 0.8], "3": [0.5, 0.8], "4": [0.5, 0.8], "5": [0.5, 0.8] } },
      { id: "ee-groundwater-fill", sourceLayer: "protection", geom: "fill", minzoom: 8, cat: propGetter("class_code"), fillOpacity: 0.55 },
    ],
    cats: GW_CATS, dashLabel: null,
    title: { props: ["class"], fallback: l3("地下水保護程度", "Groundwater protection", "地下水の防護度") },
    fields: [{ prop: "class", label: l3("保護程度（原文）", "Protection class (source)", "防護度（原文）") }, ...OV_FIELDS],
    legendNotes: [l3("Maa- ja Ruumiamet 地下水受保護程度圖（1:400,000）2,206 面：表層地質越薄、越容易被地表污染；放大後填色", "Maa- ja Ruumiamet groundwater protection map (1:400,000), 2,206 polygons: thinner cover means groundwater is more exposed to surface pollution; filled when zoomed in", "Maa- ja Ruumiamet 地下水防護度図（1:400,000）2,206 面：被覆層が薄いほど地表汚染を受けやすい。拡大すると塗り")],
    popupNotes: [], sourceOrg: `${MAA} — Põhjavee kaitstus`, sourceUrl: GS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, opacity: 0.7, loading: loading("愛沙尼亞地下水保護載入中", "Loading Estonia groundwater protection", "エストニアの地下水防護度を読み込み中"),
  },
  {
    key: "eeWasteFacilities", file: "ee_waste_facilities.pmtiles", sourceId: "ee-waste-facilities", srcMinzoom: 7, srcMaxzoom: 14, color: "#0c9743", count: 1_427,
    parts: [
      point("ee-recycling-circle", "recycling_centres", 7, constGetter("jäätmejaam")),
      point("ee-waste-facilities-circle", "facilities", 8, constGetter("facility"), { small: true }),
    ],
    cats: WASTE_CATS,
    title: { props: ["name"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設") },
    fields: [
      { prop: "activity", label: l3("處理方式（原文）", "Activity (source)", "処理内容（原文）") },
      { prop: "complex", label: l3("設施類型（原文）", "Facility type (source)", "施設種別（原文）") },
      { prop: "permit_no", label: l3("許可證號", "Permit no.", "許可番号"), kind: "code" },
      { prop: "valid_from", label: l3("許可起日", "Valid from", "許可開始日"), kind: "code" },
      { prop: "valid_to", label: l3("許可迄日", "Valid to", "許可終了日"), kind: "code" },
      { prop: "note", label: l3("備註（原文）", "Note (source)", "備考（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 資源回收站 173 處＋Keskkonnaamet KOTKAS 有效廢棄物處理許可場址 1,254 處", "Huvipunktid: 173 recycling centres + Keskkonnaamet KOTKAS: 1,254 sites with a valid waste-handling permit", "Huvipunktid：リサイクルステーション 173＋Keskkonnaamet KOTKAS：有効な廃棄物処理許可の施設 1,254")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaamet — jäätmekäitluskohad (KOTKAS); Maa- ja Ruumiamet — Huvipunktid", sourceUrl: GS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞廢棄物設施載入中", "Loading Estonia waste facilities", "エストニアの廃棄物施設を読み込み中"),
  },
  {
    key: "eeContaminatedSites", file: "ee_contaminated_sites.pmtiles", sourceId: "ee-contaminated-sites", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 269,
    parts: [
      { id: "ee-contaminated-fill", sourceLayer: "sites", geom: "fill", minzoom: 7, cat: contamGetter, fillOpacity: 0.6, filter: notPoint, lowZoomHalo: { maxzoom: 11 } },
      point("ee-contaminated-circle", "sites", 7, contamGetter, { filter: isPoint }),
    ],
    cats: CONTAM_CATS, otherColor: GREY, otherLabel: l3("未分類（49）", "Unclassified (49)", "未分類（49）"),
    title: { props: ["name"], fallback: l3("殘留污染場址", "Residual pollution site", "残留汚染サイト") },
    fields: [
      { prop: "category", label: l3("分類（原文）", "Category (source)", "区分（原文）") },
      { prop: "status", label: l3("整治狀態（原文）", "Remediation status (source)", "浄化状況（原文）") },
      { prop: "pollutants", label: l3("污染物（原文）", "Pollutants (source)", "汚染物質（原文）") },
      { prop: "assessed_year", label: l3("評估年", "Assessed", "評価年"), kind: "code" },
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 殘留污染（jääkreostus）場址 269 處，分類依來源原文；多數已部分或全部整治，看 popup 狀態", "EELIS residual pollution (jääkreostus) sites: 269, categories as in the source; most are partly or fully remediated (see popup)", "EELIS 残留汚染（jääkreostus）269。区分は原文どおり。多くは一部または全部浄化済み（ポップアップ参照）")],
    popupNotes: [NEAREST], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): jääkreostusobjektid", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞污染場址載入中", "Loading Estonia contaminated sites", "エストニアの汚染サイトを読み込み中"),
  },
  {
    key: "eeBathingSites", file: "ee_bathing_sites.pmtiles", sourceId: "ee-bathing-sites", srcMinzoom: 7, srcMaxzoom: 14, color: "#00daff", count: 375,
    parts: [point("ee-bathing-circle", "sites", 7, propGetter("type"))],
    cats: BATH_CATS,
    title: { props: ["name"], fallback: l3("游泳地點", "Bathing site", "水浴場") },
    fields: hpFields(undefined, false),
    legendNotes: [l3("Huvipunktid 游泳地點 375 處（備註含 Terviseamet 最近一次水質採樣日期與結果原文）", "Huvipunktid: 375 bathing sites (note carries the latest Terviseamet water-sample date and result, in Estonian)", "Huvipunktid：水浴場 375（備考に Terviseamet の最新水質検査日と結果の原文）")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞游泳地點載入中", "Loading Estonia bathing sites", "エストニアの水浴場を読み込み中"),
  },
  {
    key: "eeSocialCare", file: "ee_social_care.pmtiles", sourceId: "ee-social-care", srcMinzoom: 8, srcMaxzoom: 14, color: "#d749c7", count: 1_026,
    parts: [point("ee-social-care-circle", "services", 8, propGetter("category"))],
    cats: SOCIAL_CATS,
    title: { props: ["alias", "name"], fallback: l3("社福服務", "Social service", "福祉サービス") },
    fields: [
      { prop: "name", label: l3("服務提供者", "Provider", "提供者"), unlessSameAs: "alias" },
      { prop: "type", label: l3("服務（原文）", "Service (source)", "サービス（原文）") },
      { prop: "note", label: l3("備註（原文）", "Note (source)", "備考（原文）") },
      { prop: "website", label: l3("網站", "Website", "ウェブサイト"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 社福服務據點 1,026 處（Sotsiaalkindlustusamet 營業登記；同一機構多項服務各一點）；寄養家庭不收、地址不輸出；放大後顯示", "Huvipunktid: 1,026 social-service points (Social Insurance Board activity register; one point per service); foster families excluded and addresses omitted; shown when zoomed in", "Huvipunktid：福祉サービス拠点 1,026（社会保険庁の事業登録。同一機関でもサービスごとに 1 点）。里親家庭は収録せず住所も出力しない。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞社福服務載入中", "Loading Estonia social services", "エストニアの福祉サービスを読み込み中"),
  },
  {
    key: "eeRescueStations", file: "ee_rescue_stations.pmtiles", sourceId: "ee-rescue-stations", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 187,
    parts: [point("ee-rescue-circle", "stations", 6, propGetter("type"))],
    cats: RESCUE_CATS,
    title: { props: ["name"], fallback: l3("消防救援隊", "Rescue station", "消防救助隊") },
    fields: [
      { prop: "alias", label: l3("代號", "Code", "略号"), unlessSameAs: "name" },
      { prop: "note", label: l3("服務區（原文）", "Service area (source)", "担当区域（原文）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 消防救援隊 187 處（Päästeamet 國家隊 71、志願隊 116）", "Huvipunktid: 187 rescue stations (Päästeamet: 71 state, 116 volunteer)", "Huvipunktid：消防救助隊 187（Päästeamet 国 71・ボランティア 116）")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞消防隊載入中", "Loading Estonia rescue stations", "エストニアの消防隊を読み込み中"),
  },
  {
    key: "eeShelters", file: "ee_shelters.pmtiles", sourceId: "ee-shelters", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 303,
    parts: [point("ee-shelters-circle", "shelters", 7, constGetter("shelter"))],
    cats: [cat("shelter", ["shelter"], AMBER, "公共避難處（303）", "Public shelter (303)", "公共避難場所（303）")],
    title: { props: ["name"], fallback: l3("避難處", "Shelter", "避難場所") },
    fields: hpFields(),
    legendNotes: [l3("Huvipunktid 公共避難處（avalik varjumiskoht）303 處（Päästeamet）；放大後顯示", "Huvipunktid: 303 public shelters (avalik varjumiskoht, Päästeamet); shown when zoomed in", "Huvipunktid：公共避難場所 303（Päästeamet）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞避難處載入中", "Loading Estonia shelters", "エストニアの避難場所を読み込み中"),
  },
  {
    key: "eePoliceBorder", file: "ee_police_border.pmtiles", sourceId: "ee-police-border", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 153,
    parts: [
      point("ee-police-circle", "police", 6, policeGetter),
      point("ee-border-guard-circle", "border_guard", 6, policeGetter),
    ],
    cats: POLICE_CATS,
    title: { props: ["name"], fallback: l3("警察、邊防", "Police / border guard", "警察・国境警備") },
    fields: [
      { prop: "type", label: l3("類型", "Type", "種別"), map: POLICE_TYPE },
      { prop: "alias", label: l3("別名、位置", "Alias / location", "別名・位置"), unlessSameAs: "name" },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 警察據點 100 處＋邊防站 53 處（Politsei- ja Piirivalveamet）", "Huvipunktid: 100 police sites + 53 border-guard sites (Politsei- ja Piirivalveamet)", "Huvipunktid：警察拠点 100＋国境警備 53（警察・国境警備庁）")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞警察邊防載入中", "Loading Estonia police and border guard", "エストニアの警察・国境警備を読み込み中"),
  },
  {
    key: "eeSports", file: "ee_sports.pmtiles", sourceId: "ee-sports", srcMinzoom: 8, srcMaxzoom: 14, color: "#0c9743", count: 1_447,
    parts: [
      point("ee-sports-stadiums-circle", "stadiums", 8, constGetter("stadium")),
      point("ee-sports-pools-circle", "pools", 8, constGetter("pool")),
      point("ee-sports-halls-circle", "halls", 8, constGetter("hall"), { small: true }),
    ],
    cats: SPORT_CATS,
    title: { props: ["name"], fallback: l3("運動場館", "Sports facility", "スポーツ施設") },
    fields: [
      { prop: "alias", label: l3("設施（原文）", "Facilities (source)", "設備（原文）"), unlessSameAs: "name" },
      { prop: "note", label: l3("說明（原文）", "Description (source)", "説明（原文）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      { prop: "website", label: l3("網站", "Website", "ウェブサイト"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 運動場館 1,447 處（Eesti Spordiregister）；放大後顯示", "Huvipunktid: 1,447 sports facilities (Estonian Sports Register); shown when zoomed in", "Huvipunktid：スポーツ施設 1,447（エストニア・スポーツ登録簿）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞運動場館載入中", "Loading Estonia sports facilities", "エストニアのスポーツ施設を読み込み中"),
  },
  {
    key: "eeCulture", file: "ee_culture.pmtiles", sourceId: "ee-culture", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 1_694,
    parts: [
      point("ee-culture-museums-circle", "museums", 7, constGetter("museum")),
      point("ee-culture-theatres-circle", "theatres", 7, constGetter("stage")),
      point("ee-culture-concert-circle", "concert_halls", 7, constGetter("stage")),
      point("ee-culture-cinemas-circle", "cinemas", 7, constGetter("cinema")),
      point("ee-culture-libraries-circle", "libraries", 8, constGetter("library"), { small: true }),
      point("ee-culture-centres-circle", "culture_centres", 8, constGetter("centre"), { small: true }),
    ],
    cats: CULTURE_CATS,
    title: { props: ["name"], fallback: l3("文化設施", "Cultural venue", "文化施設") },
    fields: hpFields(CULTURE_TYPE),
    legendNotes: [l3("Huvipunktid 博物館 292、劇院 49、音樂廳 6、電影院 43、圖書館 629、文化與青少年中心 675", "Huvipunktid: 292 museums, 49 theatres, 6 concert halls, 43 cinemas, 629 libraries, 675 culture and youth centres", "Huvipunktid：博物館 292・劇場 49・コンサートホール 6・映画館 43・図書館 629・文化／青少年センター 675")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞文化設施載入中", "Loading Estonia cultural venues", "エストニアの文化施設を読み込み中"),
  },
  {
    key: "eeAccommodation", file: "ee_accommodation.pmtiles", sourceId: "ee-accommodation", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 1_424,
    parts: [point("ee-accommodation-circle", "accommodation", 8, accGetter2)],
    cats: ACCOM_CATS,
    title: { props: ["name"], fallback: l3("住宿", "Accommodation", "宿泊施設") },
    fields: hpFields(ACCOM_TYPE, false),
    legendNotes: [l3("Huvipunktid 住宿 1,424 處（營業登記）；地址不輸出（多為私人住宅）；放大後顯示", "Huvipunktid: 1,424 accommodation businesses (activity register); addresses omitted (often private homes); shown when zoomed in", "Huvipunktid：宿泊 1,424（事業登録）。住所は出力しない（多くが個人宅）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞住宿載入中", "Loading Estonia accommodation", "エストニアの宿泊施設を読み込み中"),
  },
  {
    key: "eeProtectedAreas", file: "ee_protected_areas.pmtiles", sourceId: "ee-protected-areas", srcMinzoom: 5, srcMaxzoom: 13, color: "#0c9743", count: 839,
    parts: [{ id: "ee-protected-fill", sourceLayer: "protected", geom: "fill", minzoom: 5, cat: mapGetter("type", { KRP: "KRP", KLKA: "KLKA", KMKA: "KMKA", KP: "KP", VP: "old", PS: "old", VK: "old" }), fillOpacity: 0.5, lowZoomHalo: { maxzoom: 8 } }],
    cats: PROTECT_CATS,
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [
      { prop: "type", label: l3("保護類型", "Protection type", "保護種別"), map: PROTECT_TYPE },
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      { prop: "manager", label: l3("管理機關", "Manager", "管理機関") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 保護區 839 處（國家公園 6、自然保護區 243、景觀保護區 150、受保護公園 318 等）；Natura 2000、物種棲地（限閱）不含", "EELIS: 839 protected areas (6 national parks, 243 nature reserves, 150 landscape reserves, 318 protected parks…); Natura 2000 and restricted species habitats excluded", "EELIS：保護区 839（国立公園 6・自然保護区 243・景観保護区 150・保護公園 318 など）。Natura 2000 と非公開の生息地は含まない")],
    popupNotes: [], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): kaitsealad", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞保護區載入中", "Loading Estonia protected areas", "エストニアの保護区を読み込み中"),
  },
  {
    key: "eeMonuments", file: "ee_monuments.pmtiles", sourceId: "ee-monuments", srcMinzoom: 8, srcMaxzoom: 14, color: "#ffa41b", count: 12_509,
    parts: [
      { id: "ee-monuments-fill", sourceLayer: "monuments", geom: "fill", minzoom: 8, cat: monGetter, fillOpacity: 0.55, filter: notPoint, lowZoomHalo: { maxzoom: 12 } },
      point("ee-monuments-circle", "monuments", 8, monGetter, { small: true, filter: isPoint }),
    ],
    cats: MON_CATS, otherColor: GREY, otherLabel: l3("類別未標（30）", "Type not recorded (30)", "種別未記載（30）"),
    title: { props: ["name"], fallback: l3("文化紀念物", "Cultural monument", "文化財") },
    fields: [
      { prop: "kind", label: l3("類別（原文）", "Type (source)", "種別（原文）") },
      { prop: "register_no", label: l3("登記號", "Register no.", "登録番号"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Muinsuskaitseamet 文化紀念物登記 12,509 筆（考古 6,091、建築 4,981…）；面與點並存；放大後顯示", "Muinsuskaitseamet register: 12,509 cultural monuments (6,091 archaeological, 4,981 architectural…), polygons and points; shown when zoomed in", "Muinsuskaitseamet 登録：文化財 12,509（考古 6,091・建造物 4,981 など）。面と点が混在。拡大時に表示")],
    popupNotes: [], sourceOrg: "Muinsuskaitseamet — Kultuurimälestiste register", sourceUrl: "https://register.muinas.ee/",
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞文化紀念物載入中", "Loading Estonia cultural monuments", "エストニアの文化財を読み込み中"),
  },
  {
    key: "eeRmkVisitor", file: "ee_rmk_visitor.pmtiles", sourceId: "ee-rmk-visitor", srcMinzoom: 8, srcMaxzoom: 14, color: "#0c9743", count: 744,
    parts: [
      point("ee-rmk-visitor-circle", "rmk", 8, rmkGetter),
      point("ee-kea-visitor-circle", "kea", 8, rmkGetter),
    ],
    cats: RMK_CATS, otherColor: GREY, otherLabel: l3("解說牌、其他（69）", "Info board / other (69)", "案内板・その他（69）"),
    title: { props: ["name"], fallback: l3("森林遊憩設施", "Forest recreation site", "森林レクリエーション施設") },
    fields: [
      { prop: "type", label: l3("設施（原文）", "Facility (source)", "施設（原文）") },
      { prop: "alias", label: l3("遊憩區", "Recreation area", "レクリエーション区域"), unlessSameAs: "name" },
      { prop: "note", label: l3("保護區", "Protected area", "保護区") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid：RMK（國家林業局）森林遊憩設施 724 處＋環境局保護區設施 20 處；放大後顯示", "Huvipunktid: 724 RMK (State Forest Management Centre) recreation sites + 20 Environmental Board protected-area sites; shown when zoomed in", "Huvipunktid：RMK（国有林管理センター）の森林レクリエーション施設 724＋環境庁の保護区施設 20。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞森林遊憩載入中", "Loading Estonia forest recreation", "エストニアの森林レクリエーションを読み込み中"),
  },
  {
    key: "eeHikingTrails", file: "ee_hiking_trails.pmtiles", sourceId: "ee-hiking-trails", srcMinzoom: 7, srcMaxzoom: 14, color: "#0c9743", count: 243,
    parts: [
      { id: "ee-trails-rmk-line", sourceLayer: "rmk_trails", geom: "line", minzoom: 7, cat: constGetter("rmk"), lineWidth: { rmk: [1, 2] } },
      { id: "ee-trails-kea-line", sourceLayer: "kea_trails", geom: "line", minzoom: 7, cat: constGetter("kea"), lineWidth: { kea: [1, 2] } },
      { id: "ee-trails-bike-line", sourceLayer: "rmk_bike", geom: "line", minzoom: 7, cat: constGetter("bike"), lineWidth: { bike: [1, 2] }, dashed: true },
    ],
    cats: TRAIL_CATS, dashLabel: null,
    title: { props: ["name"], fallback: l3("步道", "Trail", "トレイル") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (source)", "種別（原文）") },
      { prop: "note", label: l3("保護區", "Protected area", "保護区") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 步道路線 243 條（RMK 健行與自然步道 197、自行車道 15、保護區步道 31）", "Huvipunktid: 243 trail routes (RMK hiking and nature trails 197, cycling 15, protected-area trails 31)", "Huvipunktid：トレイル 243 路線（RMK ハイキング・自然歩道 197・サイクリング 15・保護区の歩道 31）")],
    popupNotes: [], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞步道載入中", "Loading Estonia trails", "エストニアのトレイルを読み込み中"),
  },
  {
    key: "eeKeyHabitats", file: "ee_key_habitats.pmtiles", sourceId: "ee-key-habitats", srcMinzoom: 9, srcMaxzoom: 14, color: "#0c9743", count: 17_480,
    parts: [{ id: "ee-key-habitats-fill", sourceLayer: "habitats", geom: "fill", minzoom: 9, cat: mapGetter("status", { "On kehtiv leping": "contract" }, "vep"), fillOpacity: 0.55 }],
    cats: [
      cat("vep", ["vep"], GREEN, "森林關鍵棲地（17,017）", "Woodland key habitat (17,017)", "森林の重要生息地（17,017）"),
      cat("contract", ["contract"], TEAL, "已簽保護契約（463）", "Under protection contract (463)", "保護契約あり（463）"),
    ],
    title: { props: ["habitat_type"], fallback: l3("森林關鍵棲地", "Woodland key habitat", "森林の重要生息地") },
    fields: [
      { prop: "code", label: l3("登記碼", "Register code", "登録コード"), kind: "code" },
      { prop: "status", label: l3("保護契約（原文）", "Protection contract (source)", "保護契約（原文）") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 森林關鍵棲地（vääriselupaik）17,480 處：多為小面積，放大後顯示；只是調查登記，不是法定保護區", "EELIS woodland key habitats (vääriselupaik): 17,480, mostly small; shown when zoomed in; a survey register, not statutory protection", "EELIS 森林の重要生息地（vääriselupaik）17,480。多くは小面積、拡大時に表示。調査登録であり法的保護区ではない")],
    popupNotes: [], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): vääriselupaigad", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞森林關鍵棲地載入中", "Loading Estonia key habitats", "エストニアの重要生息地を読み込み中"),
  },
  {
    key: "eeChurchesCemeteries", file: "ee_churches_cemeteries.pmtiles", sourceId: "ee-churches-cemeteries", srcMinzoom: 8, srcMaxzoom: 14, color: "#978fff", count: 1_065,
    parts: [
      point("ee-churches-circle", "churches", 8, constGetter("kirik")),
      point("ee-cemeteries-circle", "cemeteries", 8, constGetter("kalmistu")),
    ],
    cats: [
      cat("kirik", ["kirik"], VIOLET, "教堂（559）", "Church (559)", "教会（559）", { parts: ["ee-churches-circle"] }),
      cat("kalmistu", ["kalmistu"], GREY, "墓園（506）", "Cemetery (506)", "墓地（506）", { parts: ["ee-cemeteries-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("教堂、墓園", "Church / cemetery", "教会・墓地") },
    fields: [
      { prop: "alias", label: l3("別名", "Alias", "別名"), unlessSameAs: "name" },
      { prop: "note", label: l3("教會（原文）", "Congregation (source)", "教会組織（原文）"), unlessSameAs: "name" },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 教堂 559 處、墓園 506 處；放大後顯示", "Huvipunktid: 559 churches and 506 cemeteries; shown when zoomed in", "Huvipunktid：教会 559・墓地 506。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞教堂墓園載入中", "Loading Estonia churches and cemeteries", "エストニアの教会・墓地を読み込み中"),
  },
  {
    key: "eePostAtm", file: "ee_post_atm.pmtiles", sourceId: "ee-post-atm", srcMinzoom: 9, srcMaxzoom: 14, color: "#ffa41b", count: 2_057,
    parts: [
      point("ee-post-circle", "post", 9, mapGetter("category", { postkontor: "office", postipunkt: "office" }, "locker")),
      point("ee-atm-circle", "atm", 9, constGetter("atm"), { small: true }),
    ],
    cats: [
      cat("office", ["office"], ORANGE, "郵局、郵務點（51）", "Post office / postal point (51)", "郵便局・郵便取扱所（51）", { parts: ["ee-post-circle"], radius: 5 }),
      cat("locker", ["locker"], AMBER, "包裹櫃（1,268）", "Parcel locker (1,268)", "宅配ロッカー（1,268）", { parts: ["ee-post-circle"] }),
      cat("atm", ["atm"], BLUE, "提款機（738）", "ATM (738)", "ATM（738）", { parts: ["ee-atm-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("郵政、提款機", "Post / ATM", "郵便・ATM") },
    fields: [
      { prop: "alias", label: l3("位置、別名", "Location / alias", "設置場所・別名"), unlessSameAs: "name" },
      { prop: "type", label: l3("類型（原文）", "Type (source)", "種別（原文）") },
      { prop: "note", label: l3("備註（原文）", "Note (source)", "備考（原文）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("Huvipunktid 郵局與包裹櫃 1,319 處、提款機 738 台（Swedbank、SEB、LHV、Luminor）；放大後顯示", "Huvipunktid: 1,319 post offices and parcel lockers, 738 ATMs (Swedbank, SEB, LHV, Luminor); shown when zoomed in", "Huvipunktid：郵便・宅配ロッカー 1,319、ATM 738（Swedbank・SEB・LHV・Luminor）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: HP_ORG, sourceUrl: HP_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞郵政提款機載入中", "Loading Estonia post and ATMs", "エストニアの郵便・ATM を読み込み中"),
  },
  {
    key: "eeMires", file: "ee_mires.pmtiles", sourceId: "ee-mires", srcMinzoom: 7, srcMaxzoom: 13, color: "#00b6a6", count: 11_514,
    parts: [{ id: "ee-mires-fill", sourceLayer: "mires", geom: "fill", minzoom: 7, cat: propGetter("overall"), fillOpacity: 0.55, lowZoomHalo: { maxzoom: 10 } }],
    cats: [
      cat("A", ["A"], GREEN, "整體評價 A（優，428）", "Overall A (excellent, 428)", "総合評価 A（優、428）"),
      cat("B", ["B"], TEAL, "B（良，2,863）", "B (good, 2,863)", "B（良、2,863）"),
      cat("C", ["C"], AMBER, "C（普通，5,019）", "C (average, 5,019)", "C（普通、5,019）"),
      cat("D", ["D"], ORANGE, "D（受損，3,173）", "D (degraded, 3,173)", "D（劣化、3,173）"),
    ],
    otherColor: GREY, otherLabel: l3("未評（31）", "Not assessed (31)", "未評価（31）"),
    title: { props: ["name"], fallback: l3("濕地沼澤", "Mire", "湿原") },
    fields: [
      { prop: "overall", label: l3("整體評價", "Overall assessment", "総合評価"), kind: "code" },
      { prop: "condition", label: l3("自然狀態", "Naturalness", "自然度"), kind: "code" },
      { prop: "natura_type", label: l3("Natura 棲地代碼", "Natura habitat code", "Natura 生息地コード"), kind: "code" },
      { prop: "habitat_code", label: l3("沼澤類型代碼", "Mire type code", "湿原タイプコード"), kind: "code" },
      { prop: "drainage", label: l3("排水影響（0–3）", "Drainage impact (0–3)", "排水影響（0–3）"), kind: "code" },
      { prop: "surveyed", label: l3("調查日", "Surveyed", "調査日"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [l3("EELIS 沼澤調查 11,514 處（2009–2012 年為主）：依整體評價 A–D 分色；調查員姓名不輸出", "EELIS mire inventory: 11,514 sites (mostly 2009–2012), coloured by overall assessment A–D; surveyor names omitted", "EELIS 湿原調査 11,514（主に 2009–2012 年）。総合評価 A–D で色分け。調査者名は出力しない")],
    popupNotes: [], sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): sood", sourceUrl: EELIS_URL,
    license: MAA_LIC, fetchedAt: EE_FETCHED_AT, loading: loading("愛沙尼亞沼澤載入中", "Loading Estonia mires", "エストニアの湿原を読み込み中"),
  },
  ...EE_FILL_SPECS, // 補洞 6 層（2026-12-15）
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const eeCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const EE_SPEC_BY_KEY: Readonly<Record<EeDataKey, EeLayerSpec>> = Object.fromEntries(EE_DATA_SPECS.map((s) => [s.key, s])) as Record<EeDataKey, EeLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 愛沙尼亞各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const EE_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(EE_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
