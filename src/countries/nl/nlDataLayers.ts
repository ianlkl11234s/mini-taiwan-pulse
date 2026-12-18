/**
 * 荷蘭第 0–13 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：歐洲本土荷蘭（含 Wadden 群島），12 provincie／342 gemeente（indeling 2026）；加勒比荷蘭、阿魯巴、古拉索、荷屬聖馬丁不含。
 * gemeente 歸屬一律以 PDOK BRK gemeentegebied（含內水與沿海水域）空間判定；北海設施（離岸風機、油氣平台、漁業管制區）不判 gemeente。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/netherlands_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。來源欄位多為荷蘭文原文，popup 以「（原文）」標示，主要類別另附中英日對照。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { NlDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { NL_FILL_SPECS } from "./nlFillSpecs";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface NlLayerSpec extends PhLayerSpec<NlDataKey> {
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
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`荷蘭${zh}載入中`, `Loading Netherlands ${en}`, `オランダの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [cat(id, [id], color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈，mapStyleScale 會帶進 import.meta.glob（同美國、挪威、愛沙尼亞規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const NL_FETCHED_AT = "2026-12-01";
export const NL_SCOPE_NOTE = l3("範圍：歐洲本土荷蘭（含 Wadden 群島），12 省（provincie）、342 市鎮（gemeente）；加勒比荷蘭不含", "Scope: European Netherlands (incl. Wadden Islands), 12 provinces and 342 municipalities (gemeente); Caribbean Netherlands not included", "範囲：オランダ本土（ワッデン諸島含む）、12 州・342 基礎自治体（gemeente）。カリブ・オランダは含まない");
export const NL_NOT_COVERED_COLOR = "#6b7280";
const CC0_L = l3("CC0 1.0（公眾領域貢獻）", "CC0 1.0", "CC0 1.0");
const CC_BY_L = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const PDM_L = l3("公眾領域標章（Public Domain Mark 1.0）", "Public Domain Mark 1.0", "パブリックドメイン・マーク 1.0");
const CC_BY_SA_L = l3("CC BY-SA 4.0（相同方式分享）", "CC BY-SA 4.0 (share-alike)", "CC BY-SA 4.0（継承）");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const OSM_ORG = "OpenStreetMap contributors（Geofabrik netherlands-latest, 2026-12-01）";
const OSM_URL = "https://www.openstreetmap.org/copyright";
const OSM_NOTE = l3("OpenStreetMap 志工繪製，覆蓋率依社群，不是官方名冊；電話、email、門牌不輸出", "Mapped by OpenStreetMap volunteers; coverage varies and this is not an official register; phone, email and street addresses omitted", "OpenStreetMap のボランティア作成。網羅性は地域差があり公式名簿ではない。電話・メール・番地は出力しない");
const PDOK_URL = "https://www.pdok.nl/";

const GM_FIELDS: readonly PhField[] = [
  { prop: "gm_name", label: l3("市鎮（gemeente）", "Municipality (gemeente)", "基礎自治体（gemeente）") },
  { prop: "pv_name", label: l3("省（provincie）", "Province (provincie)", "州（provincie）") },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（岸邊、外海），市鎮取最近者", "Point lies outside municipal polygons (shore, offshore); nearest used", "点が自治体境界の外（海岸・沖合）にあり、最寄りを採用"), when: (p) => str(p.gm_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("位於北海或境外，不歸任何市鎮", "In the North Sea or outside the country; no municipality", "北海または国外にあり、自治体に属さない"), when: (p) => !p.gm_code };
const NAME_OP: readonly PhField[] = [
  { prop: "operator", label: l3("營運者", "Operator", "運営者"), unlessSameAs: "name" },
];
const YES_NO: Record<string, L3> = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ"), true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ"), ja: l3("是", "Yes", "はい"), nee: l3("否", "No", "いいえ") };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界", "National boundary", "国境", { parts: ["nl-admin-country-line"] }),
  cat("provincie", ["provincie"], "#94a3b8", "省界（12）", "Province boundary (12)", "州境（12）", { parts: ["nl-admin-provincie-line", "nl-admin-provincie-fill"] }),
  cat("gemeente", ["gemeente"], "#64748b", "市鎮界（342，放大後顯示）", "Municipal boundary (342, shown when zoomed in)", "自治体境界（342、拡大時に表示）", { parts: ["nl-admin-gemeente-line", "nl-admin-gemeente-fill"] }),
  cat("wijk", ["wijk"], "#475569", "區界（wijk 3,423，放大後顯示）", "District boundary (wijk, 3,423, shown when zoomed in)", "地区境界（wijk 3,423、拡大時に表示）", { parts: ["nl-admin-wijk-line", "nl-admin-wijk-fill"] }),
];
export const NL_DENSITY_BREAKS = [150, 300, 600, 1000, 2000] as const;
/** 序列色（暗底越亮越多）。 */
const DENSITY_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#f1605d", "#feb078", "#fcfdbf"] as const;
const dens = ["to-number", ["get", "density_per_km2"]];
const densityGetter: PhCatGetter = {
  expr: ["case", ["!", ["has", "density_per_km2"]], "nodata", ["<", dens, 150], "d0", ["<", dens, 300], "d1", ["<", dens, 600], "d2", ["<", dens, 1000], "d3", ["<", dens, 2000], "d4", "d5"],
  js: (p) => {
    const v = Number(p.density_per_km2);
    if (p.density_per_km2 == null || !Number.isFinite(v)) return "nodata";
    return v < 150 ? "d0" : v < 300 ? "d1" : v < 600 ? "d2" : v < 1000 ? "d3" : v < 2000 ? "d4" : "d5";
  },
};
const DENSITY_CATS: readonly PhCat[] = [
  cat("d0", ["d0"], DENSITY_COLORS[0], "<150 人／km²", "<150 people/km²", "<150 人／km²"),
  cat("d1", ["d1"], DENSITY_COLORS[1], "150–300", "150–300", "150–300"),
  cat("d2", ["d2"], DENSITY_COLORS[2], "300–600", "300–600", "300–600"),
  cat("d3", ["d3"], DENSITY_COLORS[3], "600–1,000", "600–1,000", "600–1,000"),
  cat("d4", ["d4"], DENSITY_COLORS[4], "1,000–2,000", "1,000–2,000", "1,000–2,000"),
  cat("d5", ["d5"], DENSITY_COLORS[5], "≥2,000", "≥2,000", "≥2,000"),
  cat("nodata", ["nodata"], NL_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];

// ═════════════════════════ 交通 ═════════════════════════

const TRANSIT_CATS: readonly PhCat[] = [
  cat("metro", ["metro"], VIOLET, "地鐵站", "Metro station", "地下鉄駅", { radius: 5 }),
  cat("tram", ["tram"], AMBER, "電車站", "Tram stop", "路面電車停留所"),
  cat("ferry", ["ferry"], CYAN, "渡輪碼頭", "Ferry pier", "フェリー乗り場", { radius: 5 }),
  cat("bus", ["bus"], BLUE, "公車站", "Bus stop", "バス停"),
  cat("other", ["other", "train"], GREY, "其他（含火車月台）", "Other (incl. rail platforms)", "その他（鉄道ホーム含む）"),
];
const TRANSIT_MODE: Record<string, L3> = {
  bus: l3("公車", "Bus", "バス"), tram: l3("電車", "Tram", "路面電車"), metro: l3("地鐵", "Metro", "地下鉄"), ferry: l3("渡輪", "Ferry", "フェリー"), train: l3("火車", "Train", "鉄道"), rail: l3("火車", "Train", "鉄道"),
};
const STOP_TYPE: Record<string, L3> = {
  onstreetBus: l3("路邊公車站", "On-street bus stop", "路上バス停"), busStation: l3("公車總站", "Bus station", "バスターミナル"), onstreetTram: l3("路面電車站", "On-street tram stop", "路面電車停留所"),
  combiTramBus: l3("電車公車共站", "Tram & bus stop", "路面電車・バス共用"), metroStation: l3("地鐵站", "Metro station", "地下鉄駅"), combiMetroTram: l3("地鐵電車共站", "Metro & tram stop", "地下鉄・路面電車共用"),
  ferryPort: l3("渡輪港", "Ferry port", "フェリー港"), railStation: l3("火車站", "Railway station", "鉄道駅"), other: l3("其他", "Other", "その他"),
};
const ROAD_CATS: readonly PhCat[] = [
  cat("R", ["R"], ORANGE, "國道（Rijkswaterstaat 管）", "National road (Rijkswaterstaat)", "国道（Rijkswaterstaat 管理）", { parts: ["nl-main-roads-rijk-line"] }),
  cat("P", ["P"], AMBER, "省道（放大後顯示）", "Provincial road (when zoomed in)", "州道（拡大時に表示）", { parts: ["nl-main-roads-prov-line"] }),
];
const ROAD_TYPE: Record<string, L3> = {
  HR: l3("主車道（HR）", "Main carriageway (HR)", "本線（HR）"), AFR: l3("出口匝道（AFR）", "Exit ramp (AFR)", "出口ランプ（AFR）"), OPR: l3("入口匝道（OPR）", "Entry ramp (OPR)", "入口ランプ（OPR）"),
  PST: l3("連絡道（PST）", "Connector (PST)", "連絡路（PST）"), VBW: l3("輔助道路（VBW）", "Link road (VBW)", "連結路（VBW）"), PAR: l3("平行道路（PAR）", "Parallel road (PAR)", "並行道路（PAR）"),
  RB: l3("圓環（RB）", "Roundabout (RB)", "ラウンドアバウト（RB）"), BU: l3("公車道（BU）", "Bus lane (BU)", "バス専用道（BU）"), TN: l3("加油站連絡道（TN）", "Service-station link (TN)", "給油所連絡路（TN）"),
};
const RAIL_CATS: readonly PhCat[] = [
  cat("line", ["line"], VIOLET, "鐵路線（ProRail）", "Railway line (ProRail)", "鉄道線（ProRail）", { parts: ["nl-railways-line"] }),
  cat("station", ["station"], CYAN, "車站（放大後顯示）", "Station (when zoomed in)", "駅（拡大時に表示）", { parts: ["nl-railways-stations-circle"], radius: 4 }),
];
const ACC_CATS: readonly PhCat[] = [
  cat("Dodelijk", ["Dodelijk"], MAGENTA, "死亡", "Fatal", "死亡", { radius: 5 }),
  cat("Letsel", ["Letsel"], ORANGE, "受傷", "Injury", "負傷"),
  cat("UMS", ["Uitsluitend materiele schade"], GREY, "只有財損（UMS）", "Property damage only (UMS)", "物損のみ（UMS）"),
];
const STRUCT_GROUPS: Readonly<Record<string, readonly string[]>> = { brug: ["Brug", "Vaste brug", "Brug beweegbaar", "Loopbrug", "Vonder", "Plankier"], viaduct: ["Viaduct", "Fly-over"], tunnel: ["Tunnel", "Aquaduct", "Onderdoorgang", "Open tunnelbak", "Overkluizing"], sluis: ["Schutsluis", "Uitwateringssluis", "Inlaatsluis", "Keersluis", "Spuisluis", "Sluis", "Inundatiesluis", "Stuw", "Stormvloedkering", "Waterreguleringswerk", "Hoogwaterkering", "Gemaal"], eco: ["Ecoduct", "Ecotunnel"] };
const STRUCT_MAP: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(STRUCT_GROUPS).flatMap(([g, vs]) => vs.map((v) => [v, g])));
const STRUCT_CATS: readonly PhCat[] = [
  cat("brug", ["brug"], AMBER, "橋（含活動橋、人行橋）", "Bridge (incl. movable, footbridge)", "橋（可動橋・歩道橋含む）"),
  cat("viaduct", ["viaduct"], ORANGE, "高架橋", "Viaduct / fly-over", "高架橋"),
  cat("tunnel", ["tunnel"], VIOLET, "隧道、渡槽、地下道", "Tunnel / aqueduct / underpass", "トンネル・水路橋・地下道"),
  cat("sluis", ["sluis"], CYAN, "水工（船閘、堰、擋潮閘、抽水站）", "Water works (locks, weirs, storm barriers, pumps)", "水工（閘門・堰・高潮堰・ポンプ場）"),
  cat("eco", ["eco"], GREEN, "生態廊道（ecoduct）", "Wildlife crossing (ecoduct)", "エコダクト"),
  cat("other", ["other"], GREY, "其他（涵洞、碼頭設施等）", "Other (culverts, mooring, etc.)", "その他（暗渠・係留設備など）"),
];
const WATERWAY_CLASS: Record<string, L3> = {
  D: l3("主航道（穿越段）", "Through route", "本航路"), H: l3("港池", "Harbour basin", "港湾水域"), V: l3("進港水道", "Approach channel", "取付水路"),
};

// ═════════════════════════ 能源 ═════════════════════════

const PLANT_CATS: readonly PhCat[] = [
  cat("solar", ["solar"], AMBER, "太陽能", "Solar", "太陽光"),
  cat("wind", ["wind"], CYAN, "風力", "Wind", "風力"),
  cat("gas", ["gas"], ORANGE, "燃氣、燃油、燃煤", "Gas / oil / coal", "ガス・石油・石炭", { radius: 6 }),
  cat("biomass", ["biomass"], GREEN, "生質、沼氣、廢棄物", "Biomass / biogas / waste", "バイオマス・バイオガス・廃棄物"),
  cat("nuclear", ["nuclear"], MAGENTA, "核能", "Nuclear", "原子力", { radius: 7 }),
  cat("other", ["other"], GREY, "其他、未標", "Other / not tagged", "その他・未記載"),
];
const plantGetter = mapGetter("source_type", { solar: "solar", wind: "wind", gas: "gas", oil: "gas", coal: "gas", biomass: "biomass", biogas: "biomass", waste: "biomass", nuclear: "nuclear" });
const GRID_CATS: readonly PhCat[] = [
  cat("hv", ["hv"], MAGENTA, "380／220 kV 輸電線", "380 / 220 kV transmission", "380／220 kV 送電線", { parts: ["nl-power-grid-line", "nl-power-grid-cable-line"] }),
  cat("mv", ["mv"], ORANGE, "150／110 kV 輸電線", "150 / 110 kV transmission", "150／110 kV 送電線", { parts: ["nl-power-grid-line", "nl-power-grid-cable-line"] }),
  cat("lv", ["lv"], GREY, "其他電壓、未標", "Other / unknown voltage", "その他・不明電圧", { parts: ["nl-power-grid-line", "nl-power-grid-cable-line"] }),
  cat("substation", ["substation"], CYAN, "變電所（放大後顯示）", "Substation (when zoomed in)", "変電所（拡大時に表示）", { parts: ["nl-power-substations-circle", "nl-power-substations-pt-circle"] }),
];
const vmax = ["to-number", ["slice", ["concat", ["coalesce", ["get", "voltage"], "0"], ";"], 0, ["index-of", ";", ["concat", ["coalesce", ["get", "voltage"], "0"], ";"]]], 0];
const gridLineGetter: PhCatGetter = {
  expr: ["case", [">=", vmax, 220000], "hv", [">=", vmax, 110000], "mv", "lv"],
  js: (p) => { const v = Number(str(p.voltage).split(";")[0]); return v >= 220000 ? "hv" : v >= 110000 ? "mv" : "lv"; },
};
const WIND_CATS: readonly PhCat[] = [
  cat("land", ["land"], CYAN, "陸上風機", "Onshore", "陸上風車"),
  cat("binnenwater", ["binnenwater"], TEAL, "內陸水域風機（IJsselmeer 等）", "Inland water (IJsselmeer etc.)", "内水面（IJsselmeer など）"),
  cat("zee", ["zee"], BLUE, "離岸風機（北海）", "Offshore (North Sea)", "洋上風車（北海）"),
  cat("unk", [""], GREY, "位置類型未標", "Siting not stated", "設置場所未記載"),
];
const EV_CATS: readonly PhCat[] = [
  cat("fast", ["fast"], ORANGE, "快充（≥50 kW）", "Fast (≥50 kW)", "急速（≥50 kW）", { radius: 4 }),
  cat("ac", ["ac"], CYAN, "一般充電（AC ≤22 kW）", "Standard (AC ≤22 kW)", "普通充電（AC ≤22 kW）"),
];
const OILGAS_CATS: readonly PhCat[] = [
  cat("USE", ["USE"], ORANGE, "使用中", "In use", "稼働中", { radius: 5 }),
  cat("NUS", ["NUS"], AMBER, "停用（未拆）", "Not in use", "休止中"),
  cat("ABN", ["ABN"], GREY, "已除役", "Decommissioned", "廃止"),
  cat("REM", ["REM"], "#64748b", "已移除", "Removed", "撤去済み"),
  cat("unk", [""], "#cbd5e1", "狀態未標", "Status not stated", "状態未記載"),
];
const FACILITY_TYPE: Record<string, L3> = {
  "Production location": l3("陸上生產場址", "Production location", "陸上生産地点"), "Production platform": l3("生產平台", "Production platform", "生産プラットフォーム"),
  "Production satellite": l3("衛星平台", "Production satellite", "サテライト"), "Geothermal installation": l3("地熱設施", "Geothermal installation", "地熱設備"),
  Plant: l3("處理廠", "Plant", "処理プラント"), Refinery: l3("煉油廠", "Refinery", "製油所"), "Off-load Terminal": l3("卸載碼頭", "Off-load terminal", "荷揚げ施設"), Sidetap: l3("分接點", "Sidetap", "分岐点"),
};

// ═════════════════════════ 水 ═════════════════════════

const DIKE_CATS: readonly PhCat[] = [
  cat("high", ["high"], MAGENTA, "最嚴（≥1/30,000 年）", "Strictest (≥1/30,000 per year)", "最も厳しい（≥1/30,000 年）"),
  cat("mid", ["mid"], ORANGE, "1/3,000–1/10,000 年", "1/3,000–1/10,000 per year", "1/3,000–1/10,000 年"),
  cat("low", ["low"], AMBER, "≤1/1,000 年", "≤1/1,000 per year", "≤1/1,000 年"),
];
const dikeGetter: PhCatGetter = {
  expr: ["case", [">=", ["to-number", ["get", "norm_limit"], 0], 30000], "high", [">=", ["to-number", ["get", "norm_limit"], 0], 3000], "mid", "low"],
  js: (p) => { const v = Number(p.norm_limit); return v >= 30000 ? "high" : v >= 3000 ? "mid" : "low"; },
};
const PUMP_CATS: readonly PhCat[] = [
  cat("Afvoeren", ["Afvoeren"], BLUE, "排水（afvoeren）", "Drainage (afvoeren)", "排水（afvoeren）"),
  cat("Onderbemalen", ["Onderbemalen"], CYAN, "低區抽排（onderbemalen）", "Sub-polder drainage", "低地区排水（onderbemalen）"),
  cat("Aanvoeren", ["Aanvoeren"], TEAL, "引水、排引兩用", "Supply / both ways", "導水・排導水兼用"),
  cat("other", ["other"], GREY, "沖洗、緊急、未知", "Flushing / emergency / unknown", "洗浄・緊急・不明"),
];
const QUAKE_CATS: readonly PhCat[] = [
  cat("induced", ["induced or triggered event"], ORANGE, "誘發地震（天然氣開採等）", "Induced / triggered (gas extraction etc.)", "誘発地震（ガス採掘など）"),
  cat("earthquake", ["earthquake"], MAGENTA, "天然地震", "Tectonic earthquake", "自然地震"),
  cat("other", ["other"], GREY, "爆炸、採石、音爆等", "Explosion / quarry blast / sonic boom etc.", "爆発・採石発破・ソニックブーム等"),
];
const QUAKE_TYPE: Record<string, L3> = {
  earthquake: l3("天然地震", "Earthquake", "地震"), "induced or triggered event": l3("誘發地震", "Induced or triggered event", "誘発地震"),
  explosion: l3("爆炸", "Explosion", "爆発"), "quarry blast": l3("採石爆破", "Quarry blast", "採石発破"), "controlled explosion": l3("受控爆破", "Controlled explosion", "制御爆破"),
  "sonic boom": l3("音爆", "Sonic boom", "ソニックブーム"), "other event": l3("其他事件", "Other event", "その他"),
};
const WELL_CATS: readonly PhCat[] = [
  cat("stand", ["stand", "kwaliteitStand"], CYAN, "水位監測", "Water level", "水位観測"),
  cat("kwaliteit", ["kwaliteit"], TEAL, "水質監測", "Water quality", "水質観測"),
  cat("other", ["onttrekking", "brandput", "onbekend", "other"], GREY, "抽水、消防井、未知", "Abstraction / fire well / unknown", "揚水・消防井・不明"),
  cat("removed", ["removed"], "#64748b", "已拆除", "Removed", "撤去済み"),
];
const wellGetter: PhCatGetter = {
  expr: ["case", ["has", "removed"], "removed", ["to-string", ["coalesce", ["get", "function"], "other"]]],
  js: (p) => (p.removed ? "removed" : str(p.function) || "other"),
};
const WELL_FN: Record<string, L3> = {
  stand: l3("水位", "Water level", "水位"), kwaliteit: l3("水質", "Water quality", "水質"), kwaliteitStand: l3("水質＋水位", "Quality and level", "水質＋水位"),
  onttrekking: l3("抽水", "Abstraction", "揚水"), brandput: l3("消防井", "Fire well", "消防井"), onbekend: l3("未知", "Unknown", "不明"),
};

// ═════════════════════════ 自然、海洋、文化 ═════════════════════════

const MON_CATS: readonly PhCat[] = [
  cat("Woningen", ["Woningen"], AMBER, "住宅", "Dwellings", "住宅"),
  cat("Religieuze", ["Religieuze"], VIOLET, "宗教建物", "Religious buildings", "宗教建築"),
  cat("Boerderijen", ["Boerderijen"], GREEN, "農莊、風車、作坊", "Farms, mills, workshops", "農家・風車・作業所"),
  cat("Bestuur", ["Bestuur"], BLUE, "公共、行政建物", "Public / government buildings", "公共・行政建築"),
  cat("Verdedigingswerken", ["Verdedigingswerken"], ORANGE, "防禦工事、軍事", "Fortifications / military", "防御施設・軍事"),
  cat("Kastelen", ["Kastelen"], TEAL, "城堡、莊園、公園", "Castles, country houses, parks", "城・荘園・庭園"),
  cat("Archeologie", ["Archeologie"], MAGENTA, "考古", "Archaeology", "考古"),
  cat("other", ["other"], GREY, "其他", "Other", "その他"),
];
const monGetter = mapGetter("category", {
  "Woningen en woningbouwcomplexen": "Woningen", "Religieuze gebouwen": "Religieuze", "Boerderijen, molens en bedrijven": "Boerderijen",
  "Bestuursgebouwen, rechtsgebouwen en overheidsgebouwen": "Bestuur", "Openbare gebouwen": "Bestuur", "Verdedigingswerken en militaire gebouwen": "Verdedigingswerken", "Archeologie (N)": "Archeologie", "Kastelen, landhuizen en parken": "Kastelen",
});
const POST_CATS: readonly PhCat[] = [
  cat("post", ["post"], AMBER, "郵局（放大後顯示）", "Post office (when zoomed in)", "郵便局（拡大時に表示）", { parts: ["nl-post-circle"] }),
  cat("atm", ["atm"], GREEN, "ATM（放大後顯示）", "ATM (when zoomed in)", "ATM（拡大時に表示）", { parts: ["nl-atm-circle"] }),
  cat("bank", ["bank"], BLUE, "銀行（放大後顯示）", "Bank (when zoomed in)", "銀行（拡大時に表示）", { parts: ["nl-bank-circle"] }),
];

// ═════════════════════════ 規格 ═════════════════════════

export const NL_DATA_SPECS: readonly NlLayerSpec[] = [
  {
    key: "nlAdminBoundaries", file: "nl_admin_boundaries.pmtiles", sourceId: "nl-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 13, color: "#9ca3af", count: 3_778,
    parts: [
      line("nl-admin-wijk-line", "wijk", 9, constGetter("wijk"), { lineWidth: { wijk: [0.4, 0.8] } }),
      line("nl-admin-gemeente-line", "gemeente", 5, constGetter("gemeente"), { lineWidth: { gemeente: [0.8, 1.4] } }),
      line("nl-admin-provincie-line", "provincie", 3, constGetter("provincie"), { lineWidth: { provincie: [1.2, 2] } }),
      line("nl-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍（wijk z10 起、gemeente z5 起、z3–5 點到省）
      fill("nl-admin-provincie-fill", "provincie", 3, constGetter("provincie"), { fillOpacity: 0 }),
      fill("nl-admin-gemeente-fill", "gemeente", 5, constGetter("gemeente"), { fillOpacity: 0 }),
      fill("nl-admin-wijk-fill", "wijk", 10, constGetter("wijk"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["wk_name", "gm_name", "pv_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "wk_code", label: l3("區代碼（CBS）", "District code (CBS)", "地区コード（CBS）"), kind: "code" },
      { prop: "gm_name", label: l3("市鎮（gemeente）", "Municipality (gemeente)", "基礎自治体（gemeente）"), unlessSameAs: "wk_name" },
      { prop: "gm_code", label: l3("市鎮代碼（CBS）", "Municipality code (CBS)", "自治体コード（CBS）"), kind: "code" },
      { prop: "pv_name", label: l3("省（provincie）", "Province (provincie)", "州（provincie）"), unlessSameAs: "gm_name" },
      { prop: "pv_code", label: l3("省代碼", "Province code", "州コード"), kind: "code" },
      { prop: "gm_count", label: l3("市鎮數", "Municipalities", "自治体数"), kind: "num" },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
    ],
    legendNotes: [
      l3("CBS Gebiedsindelingen 2026：省 12、市鎮 342（陸域面）；區（wijk）用 2025 版 3,423 個", "CBS Gebiedsindelingen 2026: 12 provinces, 342 municipalities (land); districts (wijk) from the 2025 edition (3,423)", "CBS Gebiedsindelingen 2026：州 12・自治体 342（陸域）。地区（wijk）は 2025 年版 3,423"),
      l3("其他圖層的市鎮歸屬改用 Kadaster BRK 含內水與沿海水域的市鎮面判定", "Other layers assign municipalities with the Kadaster BRK polygons, which include inland and coastal waters", "他レイヤーの自治体判定は内水・沿岸水域を含む Kadaster BRK 境界を使用"),
      NL_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "CBS — Gebiedsindelingen 2026; Kadaster — BRK Bestuurlijke Gebieden", sourceUrl: "https://www.pdok.nl/introductie/-/article/cbs-gebiedsindelingen",
    license: CC_BY_L, fetchedAt: NL_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "nlPopulation", file: "nl_population.pmtiles", sourceId: "nl-population", srcMinzoom: 4, srcMaxzoom: 11, color: "#f59e0b", count: 342,
    parts: [fill("nl-population-fill", "gemeente", 4, densityGetter)],
    cats: DENSITY_CATS, legendTitleNote: l3("人口密度（人／km² 陸地，2026-01-01）", "Population density (people/km² of land, 2026-01-01)", "人口密度（人／km² 陸地、2026-01-01）"),
    title: { props: ["gm_name"], fallback: l3("市鎮", "Municipality", "自治体") },
    fields: [
      { prop: "population", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "area_land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" },
      { prop: "pv_name", label: l3("省（provincie）", "Province (provincie)", "州（provincie）") },
    ],
    legendNotes: [
      l3("CBS 表 86358NED（Kerncijfers wijken en buurten 2026，2026-01-01 人口），342 市鎮合計 18,130,208＝全國值；級距依荷蘭分布，與其他國家不可直接比色", "CBS table 86358NED (key figures 2026, population 2026-01-01); 342 municipalities sum to 18,130,208, the national total; classes follow the Dutch distribution", "CBS 表 86358NED（2026 年主要指標、2026-01-01 人口）。342 自治体合計 18,130,208＝全国値。区分はオランダ内の分布"),
    ],
    popupNotes: [], sourceOrg: "CBS — Kerncijfers wijken en buurten 2026 (86358NED); CBS Gebiedsindelingen 2026", sourceUrl: "https://opendata.cbs.nl/statline/#/CBS/nl/dataset/86358NED/table",
    license: CC_BY_L, fetchedAt: NL_FETCHED_AT, opacity: 0.7, loading: loading("人口", "population", "人口"),
  },
  {
    key: "nlTransitStops", file: "nl_transit_stops.pmtiles", sourceId: "nl-transit-stops", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 23_421, heat: { intensity: 2 },
    parts: [point("nl-transit-stops-circle", "stops", 9, propGetter("mode"), { small: true })],
    cats: TRANSIT_CATS,
    title: { props: ["name"], fallback: l3("大眾運輸站", "Public transport stop", "公共交通の停留所") },
    fields: [
      { prop: "town", label: l3("地名", "Town", "地名") },
      { prop: "stop_type", label: l3("站型", "Stop type", "停留所種別"), map: STOP_TYPE },
      { prop: "mode", label: l3("主要運具", "Main mode", "主な交通手段"), map: TRANSIT_MODE },
      { prop: "modes", label: l3("所有運具（原文）", "All modes (source)", "全交通手段（原文）"), kind: "code" },
      { prop: "quays", label: l3("月台、站牌數", "Platforms / poles", "乗り場数"), kind: "num" },
      { prop: "stop_code", label: l3("站碼（CHB）", "Stop code (CHB)", "停留所コード（CHB）"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("NDOV Loket 全國站點庫（CHB）營運中站點 23,421 處（一站一點，座標＝各月台平均）；放大後畫點、低縮放熱區；火車站看「鐵路與車站」", "NDOV Loket national stop database (CHB): 23,421 stops in service (one point per stop place, averaged over platforms); points when zoomed in, heat map below; for railway stations see Railways", "NDOV Loket 全国停留所データベース（CHB）：運行中 23,421 か所（1 停留所 1 点、乗り場の平均座標）。点は拡大時に表示、低ズームはヒートマップ。鉄道駅は「鉄道と駅」")],
    popupNotes: [NEAREST], sourceOrg: "NDOV Loket — Centraal Haltebestand (CHB)", sourceUrl: "https://data.ndovloket.nl/haltes/",
    license: UNSTATED, fetchedAt: NL_FETCHED_AT, loading: loading("大眾運輸站", "public transport stops", "公共交通の停留所"),
  },
  {
    key: "nlPortsAirports", file: "nl_ports_airports.pmtiles", sourceId: "nl-ports-airports", srcMinzoom: 5, srcMaxzoom: 13, color: "#00daff", count: 2_156,
    parts: [
      fill("nl-airports-fill", "airports", 5, constGetter("airport")),
      fill("nl-ports-fill", "ports", 8, constGetter("port")),
    ],
    cats: [
      cat("airport", ["airport"], BLUE, "機場、飛行場（含軍用）", "Airport / airfield (incl. military)", "空港・飛行場（軍用含む）", { parts: ["nl-airports-fill"] }),
      cat("port", ["port"], CYAN, "港區（含遊艇港，放大後顯示）", "Port area (incl. marinas, shown when zoomed in)", "港湾区域（マリーナ含む、拡大時に表示）", { parts: ["nl-ports-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("機場或港區", "Airport or port", "空港・港湾") },
    fields: [...GM_FIELDS],
    legendNotes: [l3("Kadaster TOP10NL 運輸網：機場面 26、港區面 2,130（未分級，含小碼頭）", "Kadaster TOP10NL transport network: 26 airfield polygons and 2,130 port areas (not graded; small harbours included)", "Kadaster TOP10NL 交通網：飛行場 26・港湾区域 2,130（等級なし、小規模港含む）")],
    popupNotes: [], sourceOrg: "Kadaster — BRT TOP10NL vervoersnetwerken", sourceUrl: "https://www.pdok.nl/ogc-apis/-/article/brt-vervoersnetwerken",
    license: PDM_L, fetchedAt: NL_FETCHED_AT, opacity: 0.6, loading: loading("機場與港區", "airports and ports", "空港と港湾"),
  },
  {
    key: "nlMainRoads", file: "nl_main_roads.pmtiles", sourceId: "nl-main-roads", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 92_020,
    parts: [
      line("nl-main-roads-prov-line", "provinciale_wegen", 6, constGetter("P"), { lineWidth: { P: [0.8, 2] } }),
      line("nl-main-roads-rijk-line", "rijkswegen", 4, constGetter("R"), { lineWidth: { R: [1.2, 3] } }),
    ],
    cats: ROAD_CATS,
    title: { props: ["road_no", "street"], fallback: l3("道路", "Road", "道路") },
    fields: [
      { prop: "street", label: l3("路名", "Street", "道路名"), unlessSameAs: "road_no" },
      { prop: "road_type", label: l3("路段類型", "Section type", "区間種別"), map: ROAD_TYPE },
      { prop: "manager", label: l3("管理機關", "Road authority", "管理者") },
      { prop: "direction", label: l3("行車方向（原文）", "Direction (source)", "走行方向（原文）"), kind: "code" },
    ],
    legendNotes: [l3("Rijkswaterstaat 全國道路檔（NWB）國道 20,447 段、省道 71,573 段；市道與水利會道路不含", "Rijkswaterstaat National Road Database (NWB): 20,447 national and 71,573 provincial road sections; municipal and water-board roads not included", "Rijkswaterstaat 全国道路ファイル（NWB）：国道 20,447 区間・州道 71,573 区間。市道・水管理組合道路は含まない")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Nationaal Wegenbestand (NWB) Wegen", sourceUrl: "https://www.pdok.nl/ogc-apis/-/article/nationaal-wegenbestand-nwb-",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("國道與省道", "main roads", "国道・州道"),
  },
  {
    key: "nlRailways", file: "nl_railways.pmtiles", sourceId: "nl-railways", srcMinzoom: 5, srcMaxzoom: 14, color: "#978fff", count: 1_031,
    parts: [
      line("nl-railways-line", "lines", 5, constGetter("line"), { lineWidth: { line: [1, 2.4] } }),
      point("nl-railways-stations-circle", "stations", 6, constGetter("station")),
    ],
    cats: RAIL_CATS,
    title: { props: ["name", "line", "geocode_name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "code", label: l3("車站代碼", "Station code", "駅コード"), kind: "code" },
      { prop: "manager", label: l3("站體管理者（原文）", "Station manager (source)", "駅管理者（原文）") },
      { prop: "geocode_name", label: l3("區段名稱", "Section name", "区間名"), unlessSameAs: "line" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("ProRail 路線中心線 612 段、車站 419 處（含 ProRail 登記的跨境對接站，落在國外的不畫）", "ProRail track centrelines (612 sections) and 419 stations (cross-border stations outside the Netherlands omitted)", "ProRail 線路中心線 612 区間・駅 419（国外の接続駅は描かない）")],
    popupNotes: [], sourceOrg: "ProRail — Spoorwegen (PDOK)", sourceUrl: "https://www.pdok.nl/ogc-apis/-/article/spoorwegen",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"),
  },
  {
    key: "nlTrafficAccidents", file: "nl_traffic_accidents.pmtiles", sourceId: "nl-traffic-accidents", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 126_380, heat: { intensity: 1.5 },
    parts: [point("nl-traffic-accidents-circle", "accidents", 10, propGetter("outcome"), { small: true })],
    cats: ACC_CATS, defaultCats: ["Dodelijk", "Letsel"],
    title: { props: [], fallback: l3("交通事故（2024）", "Traffic accident (2024)", "交通事故（2024）"), fallbackBy: { prop: "outcome", map: { Dodelijk: l3("死亡事故（2024）", "Fatal accident (2024)", "死亡事故（2024）"), Letsel: l3("受傷事故（2024）", "Injury accident (2024)", "負傷事故（2024）"), "Uitsluitend materiele schade": l3("財損事故（2024）", "Damage-only accident (2024)", "物損事故（2024）") } } },
    fields: [
      { prop: "kind", label: l3("事故型態（原文）", "Accident type (source)", "事故類型（原文）") },
      { prop: "party1", label: l3("第一方（原文）", "First party (source)", "第一当事者（原文）") },
      { prop: "party2", label: l3("第二方（原文）", "Second party (source)", "第二当事者（原文）") },
      { prop: "parties", label: l3("當事方數", "Parties", "当事者数"), kind: "num" },
      { prop: "road_situation", label: l3("道路情況（原文）", "Road situation (source)", "道路状況（原文）") },
      { prop: "speed_limit", label: l3("速限", "Speed limit", "制限速度"), kind: "num", unit: "km/h" },
      { prop: "built_up", label: l3("市區內", "Built-up area", "市街地"), map: { Binnen: l3("是", "Yes", "はい"), Buiten: l3("否", "No", "いいえ") } },
      { prop: "light", label: l3("路燈", "Street lighting", "街灯"), map: { Brandend: l3("有，亮著", "Present, on", "あり（点灯）"), "Niet brandend": l3("有，未亮", "Present, off", "あり（消灯）"), "Niet aanwezig": l3("無", "None", "なし") } },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("Rijkswaterstaat BRON 2024 年事故 126,380 件（死亡、受傷、只有財損）；財損預設不開；放大後畫點、低縮放熱區", "Rijkswaterstaat BRON 2024: 126,380 accidents (fatal, injury, damage only); damage-only off by default; points when zoomed in, heat map below", "Rijkswaterstaat BRON 2024 年の事故 126,380 件（死亡・負傷・物損のみ）。物損は既定で非表示。点は拡大時に表示、低ズームはヒートマップ")],
    popupNotes: [NEAREST], sourceOrg: "Rijkswaterstaat — Verkeersongevallen Nederland (BRON) 2024", sourceUrl: "https://www.rijkswaterstaat.nl/apps/geoservices/geodata/dmc/bron/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("交通事故", "traffic accidents", "交通事故"),
  },
  {
    key: "nlRoadStructures", file: "nl_road_structures.pmtiles", sourceId: "nl-road-structures", srcMinzoom: 11, srcMaxzoom: 14, color: "#ffa41b", count: 57_583,
    parts: [fill("nl-road-structures-fill", "structures", 11, mapGetter("type", STRUCT_MAP))],
    cats: STRUCT_CATS,
    title: { props: [], fallback: l3("國管構造物", "National structure", "国管理構造物"), fallbackBy: { prop: "type", map: { Brug: l3("橋", "Bridge", "橋"), "Vaste brug": l3("固定橋", "Fixed bridge", "固定橋"), "Brug beweegbaar": l3("活動橋", "Movable bridge", "可動橋"), Loopbrug: l3("人行橋", "Footbridge", "歩道橋"), Viaduct: l3("高架橋", "Viaduct", "高架橋"), Tunnel: l3("隧道", "Tunnel", "トンネル"), Aquaduct: l3("渡槽", "Aqueduct", "水路橋"), Schutsluis: l3("船閘", "Navigation lock", "閘門"), Stuw: l3("堰", "Weir", "堰"), Stormvloedkering: l3("擋潮閘", "Storm surge barrier", "高潮堰"), Gemaal: l3("抽水站", "Pumping station", "ポンプ場"), Duiker: l3("涵洞", "Culvert", "暗渠"), Ecoduct: l3("生態廊道", "Ecoduct", "エコダクト") } } },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (source)", "種別（原文）") },
      { prop: "material", label: l3("材質（原文）", "Material (source)", "材質（原文）") },
      { prop: "built", label: l3("興建年", "Built", "建設年"), kind: "year" },
      { prop: "manager", label: l3("管理單位（原文）", "Manager (source)", "管理者（原文）") },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("Rijkswaterstaat 地理資產登記（GRAR）橋、高架橋、隧道、水工等 57,583 面，以國道與國有航道沿線為主（部分由市、省、水利會管理）；放大後顯示", "Rijkswaterstaat asset register (GRAR): 57,583 bridges, viaducts, tunnels, water works etc., mainly along national roads and waterways (some managed by municipalities, provinces or water boards); shown when zoomed in", "Rijkswaterstaat 資産登録（GRAR）：橋・高架橋・トンネル・水工など 57,583。国道・国管理航路沿いが中心（一部は市・州・水管理組合の管理）。拡大時に表示")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Geografische Areaalregistratie (GRAR)", sourceUrl: "https://www.rijkswaterstaat.nl/apps/geoservices/geodata/dmc/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.8, loading: loading("橋梁與隧道", "structures", "橋・トンネル"),
  },
  {
    key: "nlCyclingNetwork", file: "nl_cycling_network.pmtiles", sourceId: "nl-cycling-network", srcMinzoom: 8, srcMaxzoom: 13, color: "#0c9743", count: 19_099,
    parts: [line("nl-cycling-network-line", "network", 8, constGetter("network"), { lineWidth: { network: [0.8, 2] } })],
    cats: one("network", GREEN, "自行車節點網路線段", "Cycle node-network segment", "自転車ノードネットワーク区間"),
    title: { props: ["region"], fallback: l3("自行車路網", "Cycle network", "自転車ネットワーク") },
    fields: [{ prop: "province", label: l3("省（原文）", "Province (source)", "州（原文）") }],
    legendNotes: [l3("Rijkswaterstaat 自行車資產（fietsareaal）節點網路線段 19,099 段；節點編號點位無開放向量；放大後顯示", "Rijkswaterstaat cycling assets: 19,099 node-network segments; node numbers not available as open vectors; shown when zoomed in", "Rijkswaterstaat 自転車資産：ノードネットワーク区間 19,099。ノード番号の点データは非公開。拡大時に表示")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Fietsareaal (fietsnetwerken)", sourceUrl: "https://www.rijkswaterstaat.nl/apps/geoservices/geodata/dmc/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("自行車路網", "cycle network", "自転車ネットワーク"),
  },
  {
    key: "nlWaterways", file: "nl_waterways.pmtiles", sourceId: "nl-waterways", srcMinzoom: 6, srcMaxzoom: 13, color: "#00daff", count: 4_825,
    parts: [line("nl-waterways-line", "waterways", 6, constGetter("waterway"), { lineWidth: { waterway: [0.8, 2.2] } })],
    cats: one("waterway", CYAN, "航道（NWB vaarwegen）", "Waterway (NWB vaarwegen)", "航路（NWB vaarwegen）"),
    title: { props: ["name", "route"], fallback: l3("航道", "Waterway", "航路") },
    fields: [
      { prop: "route", label: l3("航路", "Route", "航路"), unlessSameAs: "name" },
      { prop: "class", label: l3("類型", "Type", "種別"), map: WATERWAY_CLASS },
    ],
    legendNotes: [l3("Rijkswaterstaat 全國航道檔 4,825 段", "Rijkswaterstaat national waterway database: 4,825 sections", "Rijkswaterstaat 全国航路ファイル：4,825 区間")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Nationaal Wegenbestand Vaarwegen", sourceUrl: "https://www.pdok.nl/ogc-apis/-/article/nationaal-wegenbestand-nwb-",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("航道", "waterways", "航路"),
  },
  // ───────── 能源 ─────────
  {
    key: "nlPowerPlants", file: "nl_power_plants.pmtiles", sourceId: "nl-power-plants", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 872,
    parts: [point("nl-power-plants-circle", "plants", 5, plantGetter), point("nl-power-plants-pt-circle", "plants_pt", 5, plantGetter)],
    cats: PLANT_CATS,
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [
      { prop: "source_type", label: l3("能源（原文）", "Source (tag)", "電源（タグ）"), kind: "code" },
      { prop: "method", label: l3("發電方式（原文）", "Method (tag)", "方式（タグ）"), kind: "code" },
      { prop: "output", label: l3("裝置容量（原文）", "Capacity (tag)", "設備容量（タグ）"), kind: "code" },
      ...NAME_OP, ...GM_FIELDS,
    ],
    legendNotes: [l3("OpenStreetMap 電廠 872 處（含太陽能場、生質、燃氣、Borssele 核電廠）；官方電廠點位找不到開放資料", "OpenStreetMap power plants: 872 (solar farms, biomass, gas, Borssele nuclear); no open official plant register found", "OpenStreetMap の発電所：872（太陽光発電所・バイオマス・ガス・Borssele 原発を含む）。公式の発電所点データは見つからない"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"),
  },
  {
    key: "nlPowerGrid", file: "nl_power_grid.pmtiles", sourceId: "nl-power-grid", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 26_449,
    parts: [
      line("nl-power-grid-line", "lines", 5, gridLineGetter, { filter: ["!=", ["get", "kind"], "cable"], lineWidth: { hv: [1.4, 2.6], mv: [1, 2], lv: [0.6, 1.2] } }),
      line("nl-power-grid-cable-line", "lines", 5, gridLineGetter, { dashed: true, filter: ["==", ["get", "kind"], "cable"], lineWidth: { hv: [1.4, 2.6], mv: [1, 2], lv: [0.6, 1.2] } }),
      point("nl-power-substations-circle", "substations", 9, constGetter("substation"), { small: true }),
      point("nl-power-substations-pt-circle", "substations_pt", 9, constGetter("substation"), { small: true }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力設備"), fallbackBy: { prop: "kind", map: { line: l3("架空輸電線", "Overhead line", "架空送電線"), cable: l3("地下、海底電纜", "Underground / submarine cable", "地中・海底ケーブル") } } },
    fields: [
      { prop: "voltage", label: l3("電壓（V，原文）", "Voltage (V, tag)", "電圧（V、タグ）"), kind: "code" },
      { prop: "circuits", label: l3("迴路數", "Circuits", "回線数"), kind: "code" },
      { prop: "substation", label: l3("變電所類型（原文）", "Substation type (tag)", "変電所種別（タグ）"), kind: "code" },
      ...NAME_OP,
    ],
    legendNotes: [l3("OpenStreetMap 輸電線與電纜 20,276 段（虛線＝地下、海底電纜）、變電所 6,173 處（放大後顯示）；TenneT 官方網路圖不開放", "OpenStreetMap power lines and cables: 20,276 segments (dashed = underground / submarine) and 6,173 substations (when zoomed in); TenneT's official grid map is not open", "OpenStreetMap 送電線・ケーブル 20,276 区間（破線＝地中・海底）、変電所 6,173（拡大時に表示）。TenneT 公式系統図は非公開"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, dashLabel: l3("地下、海底電纜", "Underground / submarine cable", "地中・海底ケーブル"), loading: loading("電網", "power grid", "電力網"),
  },
  {
    key: "nlWindTurbines", file: "nl_wind_turbines.pmtiles", sourceId: "nl-wind-turbines", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 4_263,
    parts: [point("nl-wind-turbines-circle", "turbines", 6, propGetter("ground"), { small: true })],
    cats: WIND_CATS,
    title: { props: ["name"], fallback: l3("風機", "Wind turbine", "風車") },
    fields: [
      { prop: "kw", label: l3("額定功率", "Rated power", "定格出力"), kind: "num", unit: "kW" },
      { prop: "hub_height_m", label: l3("輪轂高度", "Hub height", "ハブ高"), kind: "num", unit: "m" },
      { prop: "rotor_m", label: l3("轉子直徑", "Rotor diameter", "ローター直径"), kind: "num", unit: "m" },
      { prop: "model", label: l3("機型", "Model", "機種"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("RIVM 環境地圖集風機（2026-01-01 版）4,263 座，含北海離岸風場；比利時、德國境內的不畫", "RIVM Atlas Leefomgeving wind turbines (2026-01-01): 4,263 turbines including North Sea wind farms; turbines in Belgium and Germany omitted", "RIVM 環境アトラスの風車（2026-01-01 版）4,263 基、北海洋上風力を含む。ベルギー・ドイツ国内分は描かない")],
    popupNotes: [OFFSHORE], sourceOrg: "RIVM — Windturbines met vermogen (Atlas Leefomgeving)", sourceUrl: "https://www.atlasleefomgeving.nl/",
    license: PDM_L, fetchedAt: NL_FETCHED_AT, loading: loading("風機", "wind turbines", "風車"),
  },
  {
    key: "nlEvCharging", file: "nl_ev_charging.pmtiles", sourceId: "nl-ev-charging", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 75_409, heat: { intensity: 1 },
    parts: [point("nl-ev-charging-circle", "charging", 10, mapGetter("power_class", { "snel ≥50 kW": "fast", "AC ≤22 kW": "ac" }, "ac"), { small: true })],
    cats: EV_CATS,
    title: { props: ["operator"], fallback: l3("充電站", "Charging location", "充電スポット") },
    fields: [
      { prop: "points", label: l3("充電槍數", "Charge points", "充電口数"), kind: "num" },
      { prop: "power_max_kw", label: l3("最大功率", "Max power", "最大出力"), kind: "num", digits: 1, unit: "kW" },
      { prop: "power_type", label: l3("電流型式", "Power type", "電流方式"), kind: "code" },
      { prop: "connectors", label: l3("接頭", "Connectors", "コネクタ"), kind: "code" },
      { prop: "updated", label: l3("資料更新", "Updated", "更新日"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("NDW 公共充電點（AFIR 開放資料）75,409 處（一地點一點）；放大後畫點、低縮放熱區；地址不輸出", "NDW public charging locations (AFIR open data): 75,409 locations; points when zoomed in, heat map below; addresses omitted", "NDW 公共充電スポット（AFIR オープンデータ）75,409 か所。点は拡大時に表示、低ズームはヒートマップ。住所は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "NDW — charging_point_locations (AFIR)", sourceUrl: "https://opendata.ndw.nu/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("充電站", "charging locations", "充電スポット"),
  },
  {
    key: "nlFuelStations", file: "nl_fuel_stations.pmtiles", sourceId: "nl-fuel-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 4_060,
    parts: [point("nl-fuel-circle", "fuel", 7, constGetter("fuel")), point("nl-fuel-pt-circle", "fuel_pt", 7, constGetter("fuel"))],
    cats: one("fuel", ORANGE, "加油站", "Fuel station", "ガソリンスタンド"),
    title: { props: ["name", "brand"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      { prop: "brand", label: l3("品牌", "Brand", "ブランド"), unlessSameAs: "name" },
      { prop: "lpg", label: l3("LPG", "LPG", "LPG"), map: YES_NO },
      { prop: "cng", label: l3("CNG", "CNG", "CNG"), map: YES_NO },
      { prop: "h2", label: l3("氫氣", "Hydrogen", "水素"), map: YES_NO },
      ...NAME_OP, ...GM_FIELDS,
    ],
    legendNotes: [l3("OpenStreetMap 加油站 4,060 處；無官方全國名冊", "OpenStreetMap fuel stations: 4,060; no official national register", "OpenStreetMap の給油所：4,060 か所。公式の全国名簿はない"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "nlOilGas", file: "nl_oil_gas.pmtiles", sourceId: "nl-oil-gas", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 655,
    parts: [point("nl-oil-gas-circle", "facilities", 5, propGetter("STATUS_CODE"))],
    cats: OILGAS_CATS, defaultCats: ["USE", "NUS", "unk"],
    title: { props: ["FACILITY_NAME"], fallback: l3("油氣設施", "Oil & gas facility", "石油・ガス施設") },
    fields: [
      { prop: "FACILITY_TYPE_DESCRIPTION", label: l3("設施類型", "Facility type", "施設種別"), map: FACILITY_TYPE },
      { prop: "FACILITY_CODE", label: l3("設施代碼", "Facility code", "施設コード"), kind: "code" },
      { prop: "OPERATOR", label: l3("營運者", "Operator", "事業者") },
      { prop: "BOREHOLES", label: l3("井號", "Boreholes", "坑井"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("NLOG（TNO）油氣與地熱設施 655 處，含北海平台；已除役、已移除預設不開", "NLOG (TNO) oil, gas and geothermal facilities: 655 including North Sea platforms; decommissioned and removed off by default", "NLOG（TNO）石油・ガス・地熱施設 655（北海プラットフォーム含む）。廃止・撤去済みは既定で非表示")],
    popupNotes: [OFFSHORE], sourceOrg: "NLOG — Nederlandse Olie- en Gasportaal (TNO)", sourceUrl: "https://www.nlog.nl/",
    license: UNSTATED, fetchedAt: NL_FETCHED_AT, loading: loading("油氣設施", "oil and gas facilities", "石油・ガス施設"),
  },
  // ───────── 水 ─────────
  {
    key: "nlWaterBoards", file: "nl_water_boards.pmtiles", sourceId: "nl-water-boards", srcMinzoom: 4, srcMaxzoom: 11, color: "#00b6a6", count: 21,
    parts: [
      line("nl-water-boards-line", "boards", 4, constGetter("board"), { lineWidth: { board: [1, 1.8] } }),
      fill("nl-water-boards-fill", "boards", 4, constGetter("board"), { fillOpacity: 0.15 }),
    ],
    cats: one("board", TEAL, "水利會轄區（waterschap）", "Water board area (waterschap)", "水管理組合区域（waterschap）"),
    title: { props: ["name"], fallback: l3("水利會", "Water board", "水管理組合") },
    fields: [],
    legendNotes: [l3("Het Waterschapshuis 水利會轄區 21 個：荷蘭治水、堤防與水質由水利會（民選機關）負責，與市鎮、省分開", "Het Waterschapshuis: 21 water board areas; Dutch water boards (elected bodies) manage flood defences, water levels and quality separately from municipalities and provinces", "Het Waterschapshuis：水管理組合 21。治水・堤防・水質は自治体・州とは別の公選機関が担う")],
    popupNotes: [], sourceOrg: "Het Waterschapshuis — Waterschapsgrenzen IMSO", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.8, loading: loading("水利會轄區", "water boards", "水管理組合"),
  },
  {
    key: "nlPrimaryDikes", file: "nl_primary_dikes.pmtiles", sourceId: "nl-primary-dikes", srcMinzoom: 5, srcMaxzoom: 13, color: "#d749c7", count: 237,
    parts: [line("nl-primary-dikes-line", "trajecten", 5, dikeGetter, { lineWidth: { high: [1.6, 3.2], mid: [1.3, 2.6], low: [1, 2] } })],
    cats: DIKE_CATS, legendTitleNote: l3("法定最低防護（每年淹水機率）", "Legal lower limit (annual flood probability)", "法定下限（年間浸水確率）"),
    title: { props: ["traject_id"], fallback: l3("主要堤防堤段", "Primary flood defence section", "主要堤防区間") },
    fields: [
      { prop: "norm_limit", label: l3("法定最低防護（1/N 年的 N）", "Lower limit (N in 1/N per year)", "法定下限（1/N 年の N）"), kind: "num" },
      { prop: "norm_signal", label: l3("預警值（1/N 年的 N）", "Signalling value (N in 1/N per year)", "警戒値（1/N 年の N）"), kind: "num" },
      { prop: "norm_type", label: l3("標準類型（原文）", "Standard type (source)", "基準種別（原文）") },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("Rijkswaterstaat 主要水防設施（NBPW）堤段 237 段；依水法規定的每年淹水機率分色，不是實際淹水潛勢", "Rijkswaterstaat primary flood defences (NBPW): 237 sections, coloured by the legal annual flood-probability standard, not actual flood hazard", "Rijkswaterstaat 主要治水施設（NBPW）237 区間。水法の年間浸水確率基準で色分け（実際の浸水想定ではない）")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Nationaal Basisbestand Primaire Waterkeringen (NBPW)", sourceUrl: "https://www.rijkswaterstaat.nl/apps/geoservices/geodata/dmc/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("主要堤防", "primary dikes", "主要堤防"),
  },
  {
    key: "nlPumpingStations", file: "nl_pumping_stations.pmtiles", sourceId: "nl-pumping-stations", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 8_563,
    parts: [point("nl-pumping-stations-circle", "gemalen", 8, mapGetter("function", { Afvoeren: "Afvoeren", Onderbemalen: "Onderbemalen", Aanvoeren: "Aanvoeren", "Af- en Aanvoeren": "Aanvoeren" }), { small: true })],
    cats: PUMP_CATS,
    title: { props: ["name"], fallback: l3("抽水站", "Pumping station", "排水機場") },
    fields: [
      { prop: "function", label: l3("功能（原文）", "Function (source)", "機能（原文）") },
      { prop: "capacity", label: l3("最大抽水量（m³／分，原文）", "Max capacity (m³/min, source)", "最大排水量（m³／分、原文）"), kind: "num", digits: 2 },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("水利會資產（IMWA）抽水站 8,563 座；放大後顯示", "Water-board assets (IMWA): 8,563 pumping stations; shown when zoomed in", "水管理組合資産（IMWA）排水機場 8,563。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: "Het Waterschapshuis — Waterschappen Kunstwerken IMWA", sourceUrl: PDOK_URL,
    license: CC_BY_SA_L, fetchedAt: NL_FETCHED_AT, loading: loading("抽水站", "pumping stations", "排水機場"),
  },
  {
    key: "nlWastewaterPlants", file: "nl_wastewater_plants.pmtiles", sourceId: "nl-wastewater-plants", srcMinzoom: 6, srcMaxzoom: 14, color: "#00b6a6", count: 323,
    parts: [point("nl-wastewater-circle", "plants", 6, constGetter("plant"), { size: { prop: "capacity_pe", title: l3("設計容量（人口當量）", "Design capacity (p.e.)", "設計容量（人口当量）"), bands: [{ min: 0, radius: 3, label: "<50k" }, { min: 50000, radius: 5, label: "50k–200k" }, { min: 200000, radius: 7.5, label: "≥200k" }] } })],
    cats: one("plant", TEAL, "污水處理廠", "Wastewater treatment plant", "下水処理場"),
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater treatment plant", "下水処理場") },
    fields: [
      { prop: "capacity_pe", label: l3("設計容量（人口當量）", "Design capacity (p.e.)", "設計容量（人口当量）"), kind: "num" },
      { prop: "load_entering", label: l3("實際進流負荷（人口當量）", "Load entering (p.e.)", "流入負荷（人口当量）"), kind: "num" },
      { prop: "treatment", label: l3("處理等級（原文）", "Treatment (source)", "処理レベル（原文）"), kind: "code" },
      { prop: "code", label: l3("UWWTD 代碼", "UWWTD code", "UWWTD コード"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("Rijkswaterstaat 依歐盟都市污水指令 2022 年報告的處理廠 323 座，點大小＝設計容量", "Rijkswaterstaat, EU Urban Waste Water Directive 2022 report: 323 plants; size = design capacity", "Rijkswaterstaat、EU 都市排水指令 2022 年報告の処理場 323。点の大きさ＝設計容量")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Richtlijn Stedelijk Afvalwater (UWWTD) 2022", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  },
  {
    key: "nlGroundwaterWells", file: "nl_groundwater_wells.pmtiles", sourceId: "nl-groundwater-wells", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 98_629, heat: { intensity: 1 },
    parts: [point("nl-groundwater-wells-circle", "wells", 11, wellGetter, { small: true })],
    cats: WELL_CATS, defaultCats: ["stand", "kwaliteit", "other"],
    title: { props: ["well_code", "bro_id"], fallback: l3("地下水監測井", "Groundwater monitoring well", "地下水観測井") },
    fields: [
      { prop: "bro_id", label: l3("BRO 編號", "BRO ID", "BRO ID"), kind: "code", unlessSameAs: "well_code" },
      { prop: "function", label: l3("用途", "Function", "用途"), map: WELL_FN },
      { prop: "tubes", label: l3("觀測管數", "Monitoring tubes", "観測管数"), kind: "num" },
      { prop: "built", label: l3("設置日", "Built", "設置日"), kind: "code" },
      { prop: "removed", label: l3("拆除日", "Removed", "撤去日"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("BRO 地下水監測井（GMW）98,629 口（含已拆除，預設不開）；放大後畫點、低縮放熱區；所有權人不輸出", "BRO groundwater monitoring wells (GMW): 98,629 wells (removed wells off by default); points when zoomed in, heat map below; owners omitted", "BRO 地下水観測井（GMW）98,629 本（撤去済みは既定で非表示）。点は拡大時に表示、低ズームはヒートマップ。所有者は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "TNO / BRO — Grondwatermonitoringput (GMW)", sourceUrl: "https://www.broloket.nl/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("地下水監測井", "groundwater wells", "地下水観測井"),
  },
  // ───────── 災害 ─────────
  {
    key: "nlEarthquakes", file: "nl_earthquakes.pmtiles", sourceId: "nl-earthquakes", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 5_514,
    parts: [point("nl-earthquakes-circle", "events", 5, mapGetter("event_type", { "induced or triggered event": "induced or triggered event", earthquake: "earthquake" }), {
      size: { prop: "magnitude", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: -9, radius: 2.5, label: "<1.5" }, { min: 1.5, radius: 4, label: "1.5–2.5" }, { min: 2.5, radius: 6, label: "2.5–3.5" }, { min: 3.5, radius: 9, label: "≥3.5" }] },
    })],
    cats: QUAKE_CATS, defaultCats: ["induced", "earthquake"],
    title: { props: ["place"], fallback: l3("地震事件", "Seismic event", "地震イベント") },
    fields: [
      { prop: "time", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）"), kind: "code" },
      { prop: "magnitude", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "mag_type", label: l3("規模類型", "Magnitude type", "マグニチュード種別"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "event_type", label: l3("事件類型", "Event type", "イベント種別"), map: QUAKE_TYPE },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("KNMI 地震目錄 5,514 筆（1911 起），Groningen 天然氣田一帶以誘發地震為主；爆炸、採石、音爆預設不開；目錄也收錄德國、比利時邊境一帶事件；點大小＝規模", "KNMI seismic catalogue: 5,514 events since 1911; around the Groningen gas field most are induced; explosions, quarry blasts and sonic booms off by default; the catalogue also includes events in the German and Belgian border areas; size = magnitude", "KNMI 地震カタログ 5,514 件（1911 年以降）。Groningen ガス田周辺は誘発地震が中心。爆発・採石発破・ソニックブームは既定で非表示。ドイツ・ベルギー国境付近の地震も含む。点の大きさ＝マグニチュード")],
    popupNotes: [OFFSHORE], sourceOrg: "KNMI — FDSN event catalogue", sourceUrl: "https://rdsa.knmi.nl/fdsnws/event/1/",
    license: UNSTATED, fetchedAt: NL_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  // ───────── 醫療、治安 ─────────
  {
    key: "nlHospitals", file: "nl_hospitals.pmtiles", sourceId: "nl-hospitals", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 250,
    parts: [point("nl-hospitals-circle", "hospitals", 6, propGetter("facility_type"))],
    cats: [
      cat("academic", ["ACADEMISCH ZIEKENHUIS"], MAGENTA, "大學醫學中心", "University medical centre", "大学医療センター", { radius: 7 }),
      cat("general", ["ALGEMEEN ZIEKENHUIS"], ORANGE, "綜合醫院", "General hospital", "総合病院", { radius: 5 }),
      cat("children", ["KINDERZIEKENHUIS"], AMBER, "兒童醫院", "Children's hospital", "小児病院", { radius: 5 }),
      cat("outpatient", ["BUITENPOLIKLINIEK"], BLUE, "門診分院（buitenpolikliniek）", "Outpatient branch (buitenpolikliniek)", "外来分院（buitenpolikliniek）"),
    ],
    title: { props: ["site_name", "name"], fallback: l3("醫院", "Hospital", "病院") },
    fields: [
      { prop: "name", label: l3("醫院", "Hospital", "病院"), unlessSameAs: "site_name" },
      { prop: "city", label: l3("城市", "City", "都市") },
      { prop: "ref_date", label: l3("資料基準日", "Reference date", "基準日"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("歐盟 GISCO 醫療設施（荷蘭）醫院院區 250 處（含門診分院）；急診、病床數來源未填，不顯示", "EU GISCO healthcare services (Netherlands): 250 hospital sites incl. outpatient branches; emergency and bed counts are blank in the source", "EU GISCO 医療施設（オランダ）：病院 250 か所（外来分院含む）。救急・病床数は出典で空欄")],
    popupNotes: [], sourceOrg: "EuroGeographics / GISCO — Healthcare services", sourceUrl: "https://gisco-services.ec.europa.eu/pub/healthcare/",
    license: UNSTATED, fetchedAt: NL_FETCHED_AT, loading: loading("醫院", "hospitals", "病院"),
  },
  {
    key: "nlFireStations", file: "nl_fire_stations.pmtiles", sourceId: "nl-fire-stations", srcMinzoom: 8, srcMaxzoom: 14, color: "#ef4614", count: 1_014,
    parts: [point("nl-fire-circle", "fire", 8, constGetter("fire")), point("nl-fire-pt-circle", "fire_pt", 8, constGetter("fire"))],
    cats: one("fire", ORANGE, "消防站", "Fire station", "消防署"),
    title: { props: ["name"], fallback: l3("消防站", "Fire station", "消防署") },
    fields: [...NAME_OP, ...GM_FIELDS],
    legendNotes: [l3("OpenStreetMap 消防站 1,014 處；NIPV 官方消防站名冊沒有下載管道", "OpenStreetMap fire stations: 1,014; the official NIPV list has no download", "OpenStreetMap の消防署：1,014。NIPV の公式一覧はダウンロード不可"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, loading: loading("消防站", "fire stations", "消防署"),
  },
  {
    key: "nlPoliceStations", file: "nl_police_stations.pmtiles", sourceId: "nl-police-stations", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 463,
    parts: [point("nl-police-circle", "police", 8, constGetter("police")), point("nl-police-pt-circle", "police_pt", 8, constGetter("police"))],
    cats: one("police", BLUE, "警察局", "Police station", "警察署"),
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") },
    fields: [...NAME_OP, ...GM_FIELDS],
    legendNotes: [l3("OpenStreetMap 警察局 463 處；警方官方 API 從本機連線被拒（403），先用 OSM", "OpenStreetMap police stations: 463; the official Politie API refused our connection (403)", "OpenStreetMap の警察署：463。警察の公式 API は接続拒否（403）のため OSM を使用"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, loading: loading("警察局", "police stations", "警察署"),
  },
  {
    key: "nlSafetyRegions", file: "nl_safety_regions.pmtiles", sourceId: "nl-safety-regions", srcMinzoom: 4, srcMaxzoom: 11, color: "#ef4614", count: 36,
    parts: [
      line("nl-safety-regions-line", "veiligheidsregio", 4, constGetter("vr"), { lineWidth: { vr: [1, 2] } }),
      line("nl-arrondissement-line", "arrondissement", 4, constGetter("arr"), { dashed: true, lineWidth: { arr: [1, 1.8] } }),
      fill("nl-safety-regions-fill", "veiligheidsregio", 4, constGetter("vr"), { fillOpacity: 0 }),
    ],
    cats: [
      cat("vr", ["vr"], ORANGE, "安全區（veiligheidsregio，消防、醫療救護、災防）", "Safety region (fire, ambulance, disaster management)", "安全地域（消防・救急・防災）", { parts: ["nl-safety-regions-line", "nl-safety-regions-fill"] }),
      cat("arr", ["arr"], VIOLET, "法院轄區（arrondissement）", "Court district (arrondissement)", "裁判所管轄区（arrondissement）", { parts: ["nl-arrondissement-line"] }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("轄區", "District", "管轄区") },
    fields: [{ prop: "code", label: l3("代碼（CBS）", "Code (CBS)", "コード（CBS）"), kind: "code" }],
    legendNotes: [l3("CBS 區域劃分 2025：安全區 25、法院轄區 11（虛線）", "CBS area divisions 2025: 25 safety regions and 11 court districts (dashed)", "CBS 地域区分 2025：安全地域 25・裁判所管轄区 11（破線）")],
    popupNotes: [], sourceOrg: "CBS — Gebiedsindelingen 2025", sourceUrl: "https://www.pdok.nl/introductie/-/article/cbs-gebiedsindelingen",
    license: CC_BY_L, fetchedAt: NL_FETCHED_AT, opacity: 0.85, loading: loading("安全區", "safety regions", "安全地域"),
  },
  // ───────── 自然保育、海洋 ─────────
  {
    key: "nlNatura2000", file: "nl_natura2000.pmtiles", sourceId: "nl-natura2000", srcMinzoom: 5, srcMaxzoom: 12, color: "#0c9743", count: 209,
    parts: [fill("nl-natura2000-fill", "sites", 5, propGetter("protection"))],
    cats: [
  cat("both", ["VR+HR"], GREEN, "鳥類＋棲地指令", "Birds + Habitats Directive", "鳥類＋生息地指令"),
  cat("hr", ["HR", "HR groeve"], TEAL, "棲地指令（HR）", "Habitats Directive (HR)", "生息地指令（HR）"),
  cat("vr", ["VR"], CYAN, "鳥類指令（VR）", "Birds Directive (VR)", "鳥類指令（VR）"),
],
    title: { props: ["name"], fallback: l3("Natura 2000 保護區", "Natura 2000 site", "Natura 2000 保護区") },
    fields: [
      { prop: "nr", label: l3("編號", "Number", "番号"), kind: "code" },
      { prop: "protection", label: l3("保護依據", "Designation", "指定根拠"), map: { HR: l3("棲地指令", "Habitats Directive", "生息地指令"), "HR groeve": l3("棲地指令（礦坑）", "Habitats Directive (quarry)", "生息地指令（採掘跡）"), VR: l3("鳥類指令", "Birds Directive", "鳥類指令"), "VR+HR": l3("鳥類＋棲地指令", "Birds + Habitats Directive", "鳥類＋生息地指令") } },
      { prop: "habitat_site", label: l3("棲地指令代碼", "Habitats Directive code", "生息地指令コード"), kind: "code" },
      { prop: "bird_site", label: l3("鳥類指令代碼", "Birds Directive code", "鳥類指令コード"), kind: "code" },
      { prop: "status", label: l3("狀態（原文）", "Status (source)", "状態（原文）") },
    ],
    legendNotes: [l3("RVO Natura 2000 保護區 162 處、209 塊面（含 Waddenzee、北海海域）", "RVO Natura 2000: 162 sites in 209 polygons (including the Wadden Sea and North Sea areas)", "RVO Natura 2000 保護区 162 か所・209 面（Waddenzee・北海海域含む）")],
    popupNotes: [], sourceOrg: "RVO / Ministerie van LVVN — Natura 2000", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.5, loading: loading("Natura 2000", "Natura 2000 sites", "Natura 2000"),
  },
  {
    key: "nlNationalParks", file: "nl_national_parks.pmtiles", sourceId: "nl-national-parks", srcMinzoom: 5, srcMaxzoom: 12, color: "#0c9743", count: 22,
    parts: [fill("nl-national-parks-fill", "parks", 5, constGetter("park"))],
    cats: one("park", GREEN, "國家公園", "National park", "国立公園"),
    title: { props: ["name"], fallback: l3("國家公園", "National park", "国立公園") },
    fields: [
      { prop: "hectares", label: l3("面積", "Area", "面積"), kind: "num", unit: l3("公頃", "ha", "ha") },
      { prop: "instrument", label: l3("設立依據（原文）", "Instrument (source)", "設置根拠（原文）") },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("RVO 國家公園 21 處", "RVO national parks: 21", "RVO 国立公園 21")],
    popupNotes: [], sourceOrg: "RVO — Nationale Parken", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.5, loading: loading("國家公園", "national parks", "国立公園"),
  },
  {
    key: "nlRamsarWetlands", file: "nl_ramsar_wetlands.pmtiles", sourceId: "nl-ramsar-wetlands", srcMinzoom: 5, srcMaxzoom: 12, color: "#00b6a6", count: 537,
    parts: [fill("nl-ramsar-fill", "wetlands", 5, constGetter("ramsar"))],
    cats: one("ramsar", TEAL, "Ramsar 國際重要濕地", "Ramsar wetland", "ラムサール条約湿地"),
    title: { props: ["name"], fallback: l3("Ramsar 濕地", "Ramsar wetland", "ラムサール湿地") },
    fields: [
      { prop: "site_code", label: l3("代碼", "Site code", "サイトコード"), kind: "code" },
      { prop: "decided", label: l3("指定日", "Designated", "指定日"), kind: "code" },
    ],
    legendNotes: [l3("RVO Ramsar 濕地 43 處、537 塊面", "RVO Ramsar wetlands: 43 sites in 537 polygons", "RVO ラムサール湿地 43 か所・537 面")],
    popupNotes: [], sourceOrg: "RVO — Wetlands (Ramsar)", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.5, loading: loading("Ramsar 濕地", "Ramsar wetlands", "ラムサール湿地"),
  },
  {
    key: "nlBathingSites", file: "nl_bathing_sites.pmtiles", sourceId: "nl-bathing-sites", srcMinzoom: 7, srcMaxzoom: 14, color: "#00daff", count: 739,
    parts: [point("nl-bathing-circle", "sites", 7, constGetter("bathing"))],
    cats: one("bathing", CYAN, "官方游泳水域", "Official bathing site", "公式遊泳水域"),
    title: { props: ["name"], fallback: l3("游泳水域", "Bathing site", "遊泳水域") },
    fields: [...GM_FIELDS],
    legendNotes: [l3("省與國管水域的官方游泳地點 739 處（歐盟游泳水指令登記）", "Official bathing sites in provincial and national waters: 739 (EU Bathing Water Directive)", "州・国管理水域の公式遊泳地点 739（EU 水浴指令登録）")],
    popupNotes: [NEAREST], sourceOrg: "Provincies / Rijkswaterstaat — Zwemwaterlocaties", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("游泳水域", "bathing sites", "遊泳水域"),
  },
  {
    key: "nlFisheriesMeasures", file: "nl_fisheries_measures.pmtiles", sourceId: "nl-fisheries-measures", srcMinzoom: 5, srcMaxzoom: 11, color: "#2d82ff", count: 32,
    parts: [
      fill("nl-fisheries-fill", "measures", 5, constGetter("measure"), { fillOpacity: 0.25 }),
      line("nl-fisheries-line", "measures", 5, constGetter("measure"), { lineWidth: { measure: [0.8, 1.6] } }),
    ],
    cats: one("measure", BLUE, "北海漁業管制區", "North Sea fisheries measure area", "北海漁業規制区域"),
    title: { props: ["name"], fallback: l3("漁業管制區", "Fisheries measure", "漁業規制区域") },
    fields: [
      { prop: "measure", label: l3("措施（原文）", "Measure (source)", "措置（原文）") },
      { prop: "reason", label: l3("關閉原因（原文）", "Reason closed (source)", "閉鎖理由（原文）") },
      { prop: "period", label: l3("期間（原文）", "Period (source)", "期間（原文）") },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { Actueel: l3("現行", "In force", "施行中"), Toekomstig: l3("規劃中", "Planned", "予定") } },
    ],
    legendNotes: [l3("RVO 北海漁業管制區 32 面（禁漁、限網具等）", "RVO North Sea fisheries measures: 32 areas (closures, gear restrictions)", "RVO 北海漁業規制区域 32（禁漁・漁具制限など）")],
    popupNotes: [], sourceOrg: "RVO — Visserijmaatregelen Noordzee", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.8, loading: loading("漁業管制區", "fisheries measures", "漁業規制区域"),
  },
  {
    key: "nlShellfishPlots", file: "nl_shellfish_plots.pmtiles", sourceId: "nl-shellfish-plots", srcMinzoom: 8, srcMaxzoom: 13, color: "#ffa41b", count: 1_477,
    parts: [fill("nl-shellfish-fill", "plots", 8, propGetter("plot"), { lowZoomHalo: { maxzoom: 10 } })],
    cats: [
      cat("MSL", ["MSL"], AMBER, "淡菜養殖地塊", "Mussel plot", "ムール貝区画"),
      cat("OTR", ["OTR"], MAGENTA, "牡蠣養殖地塊", "Oyster plot", "カキ区画"),
      cat("VWR", ["VWR"], CYAN, "暫養（verwater）地塊", "Relaying plot (verwaterperceel)", "畜養（verwater）区画"),
    ],
    title: { props: ["name"], fallback: l3("貝類養殖地塊", "Shellfish plot", "貝類養殖区画") },
    fields: [{ prop: "plot", label: l3("類型", "Type", "種別"), map: { MSL: l3("淡菜", "Mussel", "ムール貝"), OTR: l3("牡蠣", "Oyster", "カキ"), VWR: l3("暫養", "Relaying", "畜養") } }, ...GM_FIELDS],
    legendNotes: [l3("RVO 貝類（淡菜、牡蠣）養殖租用地塊 1,477 塊，多在 Oosterschelde 與 Waddenzee；放大後顯示", "RVO shellfish (mussel, oyster) culture plots: 1,477, mostly in the Oosterschelde and Wadden Sea; shown when zoomed in", "RVO 貝類（ムール貝・カキ）養殖区画 1,477（主に Oosterschelde と Waddenzee）。拡大時に表示")],
    popupNotes: [], sourceOrg: "RVO — Schelpdierpercelen", sourceUrl: PDOK_URL,
    license: CC0_L, fetchedAt: NL_FETCHED_AT, opacity: 0.7, loading: loading("貝類養殖地塊", "shellfish plots", "貝類養殖区画"),
  },
  {
    key: "nlCoastline", file: "nl_coastline.pmtiles", sourceId: "nl-coastline", srcMinzoom: 5, srcMaxzoom: 13, color: "#00daff", count: 18,
    parts: [line("nl-coastline-line", "basiskustlijn", 5, constGetter("bkl"), { lineWidth: { bkl: [1.2, 2.6] } })],
    cats: one("bkl", CYAN, "基準海岸線（Basiskustlijn）", "Basic coastline (Basiskustlijn)", "基準海岸線（Basiskustlijn）"),
    title: { props: ["section"], fallback: l3("基準海岸線", "Basic coastline", "基準海岸線") },
    fields: [{ prop: "section", label: l3("海岸段（kustvak）", "Coastal section (kustvak)", "海岸区間（kustvak）") }],
    legendNotes: [l3("Rijkswaterstaat 基準海岸線 18 段：法定的沙灘海岸線位置，海岸後退超過此線就補沙", "Rijkswaterstaat basic coastline: 18 sections — the legal reference position; sand is nourished when the coast retreats behind it", "Rijkswaterstaat 基準海岸線 18 区間：法定の基準位置。海岸線がこれより後退すると養浜を実施")],
    popupNotes: [], sourceOrg: "Rijkswaterstaat — Kustlijnzorg Basiskustlijn", sourceUrl: "https://www.rijkswaterstaat.nl/apps/geoservices/geodata/dmc/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("基準海岸線", "basic coastline", "基準海岸線"),
  },
  // ───────── 文化、生活、工業 ─────────
  {
    key: "nlMuseums", file: "nl_museums.pmtiles", sourceId: "nl-museums", srcMinzoom: 7, srcMaxzoom: 14, color: "#d749c7", count: 629,
    parts: [point("nl-museums-circle", "museums", 7, constGetter("museum"))],
    cats: one("museum", MAGENTA, "博物館", "Museum", "博物館"),
    title: { props: ["name"], fallback: l3("博物館", "Museum", "博物館") },
    fields: [{ prop: "town", label: l3("地名", "Town", "地名") }, ...GM_FIELDS],
    legendNotes: [l3("RCE「荷蘭博物館」名冊 629 館", "RCE Musea in Nederland: 629 museums", "RCE「オランダの博物館」629 館")],
    popupNotes: [NEAREST], sourceOrg: "Rijksdienst voor het Cultureel Erfgoed — Musea in Nederland", sourceUrl: "https://www.cultureelerfgoed.nl/onderwerpen/bronnen-en-kaarten",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("博物館", "museums", "博物館"),
  },
  {
    key: "nlMonuments", file: "nl_monuments.pmtiles", sourceId: "nl-monuments", srcMinzoom: 6, srcMaxzoom: 14, color: "#ffa41b", count: 63_118, heat: { intensity: 1 },
    parts: [point("nl-monuments-circle", "monuments", 11, monGetter, { small: true })],
    cats: MON_CATS,
    title: { props: ["nr"], fallback: l3("國定古蹟", "National monument", "国指定記念物"), fallbackBy: { prop: "category", map: { "Religieuze gebouwen": l3("國定古蹟（宗教建物）", "National monument (religious)", "国指定記念物（宗教建築）") } } },
    fields: [
      { prop: "category", label: l3("主類（原文）", "Main category (source)", "主分類（原文）") },
      { prop: "subcategory", label: l3("子類（原文）", "Subcategory (source)", "副分類（原文）") },
      { prop: "kind", label: l3("性質（原文）", "Nature (source)", "性質（原文）") },
      { prop: "url", label: l3("登錄頁", "Register page", "登録ページ"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("RCE 國定古蹟（rijksmonument）63,118 筆；放大後畫點、低縮放熱區", "RCE national monuments (rijksmonumenten): 63,118; points when zoomed in, heat map below", "RCE 国指定記念物（rijksmonument）63,118 件。点は拡大時に表示、低ズームはヒートマップ")],
    popupNotes: [], sourceOrg: "Rijksdienst voor het Cultureel Erfgoed — Rijksmonumenten", sourceUrl: "https://monumentenregister.cultureelerfgoed.nl/",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("國定古蹟", "national monuments", "国指定記念物"),
  },
  {
    key: "nlCemeteries", file: "nl_cemeteries.pmtiles", sourceId: "nl-cemeteries", srcMinzoom: 9, srcMaxzoom: 14, color: "#978fff", count: 4_285,
    parts: [point("nl-cemeteries-circle", "cemeteries", 9, constGetter("cemetery"), { small: true })],
    cats: one("cemetery", VIOLET, "墓園", "Cemetery", "墓地"),
    title: { props: ["name"], fallback: l3("墓園", "Cemetery", "墓地") },
    fields: [
      { prop: "place", label: l3("地名", "Place", "地名") },
      { prop: "status", label: l3("狀態（原文）", "Status (source)", "状態（原文）") },
      { prop: "protected", label: l3("受保護", "Protected", "保護対象"), map: { Ja: l3("是", "Yes", "はい"), Nee: l3("否", "No", "いいえ") } },
      ...GM_FIELDS,
    ],
    legendNotes: [l3("RCE 地景圖集「荷蘭墓園」4,285 處；放大後顯示；攝影者姓名不輸出", "RCE Landscape Atlas — cemeteries in the Netherlands: 4,285; shown when zoomed in; photographer names omitted", "RCE 景観アトラス「オランダの墓地」4,285。拡大時に表示。撮影者名は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Rijksdienst voor het Cultureel Erfgoed — Begraafplaatsen in Nederland", sourceUrl: "https://www.cultureelerfgoed.nl/onderwerpen/bronnen-en-kaarten",
    license: CC0_L, fetchedAt: NL_FETCHED_AT, loading: loading("墓園", "cemeteries", "墓地"),
  },
  {
    key: "nlPostAtm", file: "nl_post_atm.pmtiles", sourceId: "nl-post-atm", srcMinzoom: 9, srcMaxzoom: 14, color: "#ffa41b", count: 5_832,
    parts: [
      point("nl-post-circle", "post", 9, constGetter("post"), { small: true }),
      point("nl-atm-circle", "atm", 10, constGetter("atm"), { small: true }),
      point("nl-bank-circle", "bank", 10, constGetter("bank"), { small: true }),
    ],
    cats: POST_CATS,
    title: { props: ["name", "brand", "operator"], fallback: l3("郵局、ATM、銀行", "Post / ATM / bank", "郵便局・ATM・銀行") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド"), unlessSameAs: "name" }, ...NAME_OP, ...GM_FIELDS],
    legendNotes: [l3("OpenStreetMap 郵局 483、ATM 4,853、銀行 496（只取點）；PostNL 代辦點多標在商店，覆蓋率依 OSM", "OpenStreetMap: 483 post offices, 4,853 ATMs, 496 banks (nodes only); PostNL service points in shops depend on OSM coverage", "OpenStreetMap：郵便局 483・ATM 4,853・銀行 496（点のみ）。PostNL 取次店の網羅性は OSM 次第"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: NL_FETCHED_AT, loading: loading("郵局與 ATM", "post offices and ATMs", "郵便局と ATM"),
  },
  {
    key: "nlIndustrialFacilities", file: "nl_industrial_facilities.pmtiles", sourceId: "nl-industrial-facilities", srcMinzoom: 8, srcMaxzoom: 14, color: "#978fff", count: 445,
    parts: [point("nl-industrial-circle", "facilities", 8, constGetter("facility"), { small: true })],
    cats: one("facility", VIOLET, "工業設施", "Industrial facility", "産業施設"),
    title: { props: ["name"], fallback: l3("工業設施", "Industrial facility", "産業施設") },
    fields: [{ prop: "activity", label: l3("行業（NACE，原文）", "Activity (NACE, source)", "業種（NACE、原文）"), kind: "code" }, ...GM_FIELDS],
    legendNotes: [l3("Rijkswaterstaat 生產與工業設施（INSPIRE PF）445 處；放大後顯示；個人商號名稱不顯示", "Rijkswaterstaat production and industrial facilities (INSPIRE PF): 445; shown when zoomed in; sole-trader names omitted", "Rijkswaterstaat 生産・産業施設（INSPIRE PF）445。拡大時に表示。個人事業者名は非表示")],
    popupNotes: [NEAREST], sourceOrg: "Rijkswaterstaat — Productie en industrie (INSPIRE PF)", sourceUrl: PDOK_URL,
    license: UNSTATED, fetchedAt: NL_FETCHED_AT, loading: loading("工業設施", "industrial facilities", "産業施設"),
  },
  ...NL_FILL_SPECS, // 補洞 8 層（2026-12-15）
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const nlCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const NL_SPEC_BY_KEY: Readonly<Record<NlDataKey, NlLayerSpec>> = Object.fromEntries(NL_DATA_SPECS.map((s) => [s.key, s])) as Record<NlDataKey, NlLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 荷蘭各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const NL_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(NL_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
