/**
 * 奧地利第 1–5 波（2026-12-05）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：9 個邦（Bundesland）、94 個政治區（Bezirk）、2,092 個市鎮（Gemeinde；Statistik Austria 2026-01-01，維也納 23 區合為 1 個市鎮）。
 * 市鎮歸屬一律以市鎮面空間判定（`gd_method`＝within／nearest）。
 * 授權：官方 CC BY 與 OSM（ODbL）來源分開成層，ODbL 層圖例寫「© OpenStreetMap contributors，ODbL」；「授權未明示」者照公開資料使用並標註。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/austria_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（德文），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID, lineWidthByCatValues } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { AtDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { AT_FILL_SPECS } from "./atFillSpecs";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface AtLayerSpec extends PhLayerSpec<AtDataKey> {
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
 * 電壓分級（OSM `voltage` 可能是「110000;20000」這種多回路清單）：含 380／400 kV＝ehv、含 220 kV＝220、
 * 含 110–150 kV＝110、空值＝unknown，其餘（配電）＝dist。取清單中最高的一級。
 */
const voltageGetter = (prop: string): PhCatGetter => {
  const s = ["to-string", ["coalesce", ["get", prop], ""]];
  const has = (k: string) => ["in", k, s];
  return {
    expr: ["case", ["==", s, ""], "unknown", ["any", has("380000"), has("400000")], "ehv", has("220000"), "220",
      ["any", has("110000"), has("132000"), has("150000")], "110", "dist"],
    js: (p) => {
      const v = str(p[prop]);
      if (!v) return "unknown";
      if (v.includes("380000") || v.includes("400000")) return "ehv";
      if (v.includes("220000")) return "220";
      if (v.includes("110000") || v.includes("132000") || v.includes("150000")) return "110";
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
const loading = (zh: string, en: string, ja: string) => l3(`奧地利${zh}載入中`, `Loading Austria ${en}`, `オーストリアの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [idc(id, color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同瑞士、盧森堡、法國規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const AT_FETCHED_AT = "2026-12-05";
export const AT_SCOPE_NOTE = l3(
  "範圍：奧地利 9 邦、94 政治區、2,092 市鎮（Statistik Austria 2026-01-01；維也納 23 區合為 1 個市鎮）",
  "Scope: Austria — 9 states, 94 political districts, 2,092 municipalities (Statistik Austria 2026-01-01; Vienna's 23 districts count as one municipality)",
  "範囲：オーストリア 9 州・94 郡・2,092 市町村（Statistik Austria 2026-01-01。ウィーン 23 区は 1 市町村として集計）",
);
export const AT_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const CCBY3AT = l3("CC BY 3.0 AT（可商用，須標出處）", "CC BY 3.0 AT (commercial use allowed, attribution required)", "CC BY 3.0 AT（商用可・出典表示必須）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");

const BEV = "BEV — Digitales Landschaftsmodell（DLM 2026-03-23）";
const BEV_URL = "https://data.bev.gv.at/";
const STAT_URL = "https://data.statistik.gv.at/";
const WIEN = "Stadt Wien — data.wien.gv.at";
const WIEN_URL = "https://data.wien.gv.at/";
const UBA = "BMLUK／Umweltbundesamt";
const UBA_URL = "https://docs.umweltbundesamt.at/";
const UBA_SG = "Umweltbundesamt — Schutzgebiete Österreich 2025";
const UBA_SG_URL = "https://www.umweltbundesamt.at/umweltthemen/naturschutz/schutzgebiete";
const OSM = "OpenStreetMap contributors（Geofabrik austria 2026-12-03）";
const OSM_URL = "https://download.geofabrik.de/europe/austria.html";
const LFRZ_URL = "https://gis.lfrz.gv.at/";

const DLM_NOTE = l3("BEV 數值地景模型（DLM）的建物、交通、土地使用圖層；面轉成代表點（落在面內）", "BEV Digital Landscape Model (DLM) building, transport and land-use layers; polygons converted to a representative point inside each polygon", "BEV デジタル地形モデル（DLM）の建物・交通・土地利用レイヤー。面は代表点（面の内側）に変換");
const OSM_NOTE = l3("OSM 快照（2026-12-03）：以奧地利國界 50 m 內為範圍，ODbL 與官方來源分開成層", "OSM snapshot (2026-12-03), clipped to within 50 m of the Austrian border; kept as a separate layer from official sources because of ODbL", "OSM スナップショット（2026-12-03）。国境から 50 m 以内を対象。ODbL のため公的データとは別レイヤー");
const WIEN_ONLY = l3("只有維也納（Stadt Wien 開放資料）；其他邦未涵蓋", "Vienna only (Stadt Wien open data); other states not covered", "ウィーンのみ（Stadt Wien オープンデータ）。他州は未収録");

const GD_FIELDS: readonly PhField[] = [
  { prop: "gd_name", label: l3("市鎮（Gemeinde）", "Municipality", "市町村（ゲマインデ）") },
  { prop: "bl_name", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）"), unlessSameAs: "gd_name" },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（國界、湖面），市鎮取最近者", "Feature lies outside municipality polygons (border or lake); nearest used", "市町村境界の外（国境・湖面）にあり、最寄りの市町村を採用"), when: (p) => str(p.gd_method) === "nearest" };
const YES_NO: Record<string, L3> = { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ"), Ja: l3("是", "Yes", "はい"), Nein: l3("否", "No", "いいえ"), Unbekannt: l3("不明", "Unknown", "不明") };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界", "National boundary", "国境", { parts: ["at-admin-country-line"] }),
  idc("bundesland", "#94a3b8", "邦界（Bundesland 9）", "State boundary (9)", "州境界（9）", { parts: ["at-admin-bundesland-line"] }),
  idc("bezirk", "#64748b", "政治區界（Bezirk 94）", "District boundary (94)", "郡境界（94）", { parts: ["at-admin-bezirk-line"] }),
  idc("gemeinde", "#475569", "市鎮界（Gemeinde 2,092，放大後顯示）", "Municipality boundary (2,092, shown when zoomed in)", "市町村境界（2,092、拡大時に表示）", { parts: ["at-admin-gemeinde-line", "at-admin-gemeinde-fill"] }),
  idc("wien_bezirk", "#7c8aa5", "維也納區界（23 區，放大後顯示）", "Vienna district boundary (23, shown when zoomed in)", "ウィーン区境界（23、拡大時に表示）", { parts: ["at-admin-wien-bezirk-line"] }),
];
export const AT_DENSITY_BREAKS = [25, 50, 100, 250, 1000] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<25 人／km²", "<25 /km²", "<25 人／km²"),
  idc("p1", POP_COLORS[1], "25–49", "25–49", "25–49"),
  idc("p2", POP_COLORS[2], "50–99", "50–99", "50–99"),
  idc("p3", POP_COLORS[3], "100–249", "100–249", "100–249"),
  idc("p4", POP_COLORS[4], "250–999", "250–999", "250–999"),
  idc("p5", POP_COLORS[5], "≥1,000", "≥1,000", "≥1,000"),
  idc("nodata", AT_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const DENSITY_BANDS = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const PCT = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", digits: 1, unit: "%" });

// ═════════════════════════ 交通 ═════════════════════════

const WIEN_MODE_CATS: readonly PhCat[] = [
  cat("ubahn", ["ubahn"], ORANGE, "地鐵（U-Bahn）", "Metro (U-Bahn)", "地下鉄（U-Bahn）", { radius: 5 }),
  cat("tram", ["tram"], MAGENTA, "路面電車", "Tram", "路面電車"),
  cat("bus", ["bus"], BLUE, "公車", "Bus", "バス"),
  cat("night", ["night"], VIOLET, "只有夜間公車", "Night bus only", "夜行バスのみ"),
];
const RAIL_LINE_MAP: Readonly<Record<string, string>> = {
  Normalspurbahn: "standard", Schmalspurbahn: "narrow", Anschlussbahn: "siding", "U-Bahn": "urban", "Straßenbahn": "urban", Zahnradbahn: "rack",
};
const RAIL_STATION_MAP: Readonly<Record<string, string>> = {
  Hauptbahnhof: "st_main", Bahnhof: "st_main", Haltestelle: "st_halt", "Güterbahnhof": "st_freight", Verschiebebahnhof: "st_freight",
};
const L = ["at-railways-line"];
const S = ["at-railways-stations-circle"];
const RAIL_CATS: readonly PhCat[] = [
  idc("standard", BLUE, "標準軌鐵路", "Standard-gauge railway", "標準軌鉄道", { parts: L }),
  idc("narrow", TEAL, "窄軌鐵路", "Narrow-gauge railway", "狭軌鉄道", { parts: L }),
  idc("rack", MAGENTA, "齒軌鐵路", "Rack railway", "ラック式鉄道", { parts: L }),
  idc("urban", CYAN, "地鐵、路面電車", "Metro, tram", "地下鉄・路面電車", { parts: L }),
  idc("siding", GREY, "專用側線（Anschlussbahn）", "Industrial siding (Anschlussbahn)", "専用側線（Anschlussbahn）", { parts: L }),
  idc("st_main", ORANGE, "車站（含總站）", "Station (incl. main station)", "駅（中央駅を含む）", { parts: S, radius: 5 }),
  idc("st_halt", AMBER, "招呼站（Haltestelle）", "Halt (Haltestelle)", "停留所（Haltestelle）", { parts: S }),
  idc("st_freight", VIOLET, "貨運站、調車場", "Freight or marshalling yard", "貨物駅・操車場", { parts: S }),
];
const HUB_CATS: readonly PhCat[] = [
  cat("airport", ["Flughafen"], ORANGE, "機場（Flughafen）", "Airport (Flughafen)", "空港（Flughafen）", { parts: ["at-transport-hubs-airfields-circle"], radius: 7 }),
  cat("airfield", ["Flugplatz"], AMBER, "小型機場（Flugplatz）", "Airfield (Flugplatz)", "飛行場（Flugplatz）", { parts: ["at-transport-hubs-airfields-circle"] }),
  cat("heliport", ["heliport"], VIOLET, "直升機場", "Heliport", "ヘリポート", { parts: ["at-transport-hubs-heliports-circle"] }),
  cat("pier", ["Schiffsstation"], BLUE, "船舶停靠站", "Boat landing", "船着き場", { parts: ["at-transport-hubs-piers-circle"] }),
  cat("ferry", ["Fähranlegestelle"], CYAN, "渡輪碼頭", "Ferry landing", "フェリー乗り場", { parts: ["at-transport-hubs-piers-circle"] }),
];
const MOTORWAY_CATS: readonly PhCat[] = [
  cat("autobahn", ["Bundesstraße A"], ORANGE, "高速公路（Autobahn，A 線）", "Motorway (Autobahn, A roads)", "高速道路（Autobahn、A 線）", { parts: ["at-motorways-line"] }),
  cat("schnell", ["Bundesstraße R"], AMBER, "快速道路（Schnellstraße，S 線）", "Expressway (Schnellstraße, S roads)", "高速自動車道（Schnellstraße、S 線）", { parts: ["at-motorways-line"] }),
  cat("toll", ["toll"], MAGENTA, "收費站", "Toll station", "料金所", { parts: ["at-motorways-toll-circle"] }),
  cat("rest", ["Raststation"], CYAN, "服務區（Raststation）", "Service area (Raststation)", "サービスエリア（Raststation）", { parts: ["at-motorways-rest-circle"] }),
  cat("rastplatz", ["Rastplatz"], TEAL, "休息區（Rastplatz）", "Rest area (Rastplatz)", "パーキングエリア（Rastplatz）", { parts: ["at-motorways-rest-circle"] }),
];

// ═════════════════════════ 能源 ═════════════════════════

const PLANT_CATS: readonly PhCat[] = [
  cat("ror", ["Laufkraftwerk"], BLUE, "川流式水力", "Run-of-river hydro", "流れ込み式水力", { parts: ["at-power-plants-plants-circle"] }),
  cat("storage", ["Speicherkraftwerk"], CYAN, "蓄水式水力", "Storage hydro", "貯水式水力", { parts: ["at-power-plants-plants-circle"], radius: 5 }),
  cat("pv", ["Photovoltaikanlage"], AMBER, "太陽光電", "Solar PV", "太陽光", { parts: ["at-power-plants-plants-circle"] }),
  cat("biomass", ["Biomasse"], GREEN, "生質能", "Biomass", "バイオマス", { parts: ["at-power-plants-plants-circle"] }),
  cat("thermal", ["Kalorisches Kraftwerk"], ORANGE, "火力", "Thermal", "火力", { parts: ["at-power-plants-plants-circle"], radius: 6 }),
  cat("substation", ["substation"], VIOLET, "變電所", "Substation", "変電所", { parts: ["at-power-plants-substations-circle"] }),
];
const JRC_MAP: Readonly<Record<string, string>> = {
  "Fossil Gas": "gas", "Fossil Hard coal": "coal", "Fossil Oil": "oil",
  "Hydro Pumped Storage": "pumped", "Hydro Run-of-river and poundage": "ror", "Hydro Water Reservoir": "reservoir", Biomass: "biomass",
};
const JRC_CATS: readonly PhCat[] = [
  idc("gas", ORANGE, "天然氣", "Natural gas", "天然ガス", { radius: 6 }),
  idc("coal", MAGENTA, "燃煤（多已停機）", "Hard coal (mostly closed)", "石炭（多くは廃止）", { radius: 6 }),
  idc("oil", VIOLET, "燃油", "Oil", "石油", { radius: 6 }),
  idc("pumped", CYAN, "抽蓄水力", "Pumped-storage hydro", "揚水発電", { radius: 6 }),
  idc("ror", BLUE, "川流式水力", "Run-of-river hydro", "流れ込み式水力", { radius: 6 }),
  idc("reservoir", TEAL, "水庫式水力", "Reservoir hydro", "貯水池式水力", { radius: 6 }),
  idc("biomass", GREEN, "生質能", "Biomass", "バイオマス", { radius: 6 }),
];
const NOE_WIND_MAP: Readonly<Record<string, string>> = { Errichtet: "built", Genehmigt: "approved", Beantragt: "applied", Abgebaut: "gone", "Zurückgezogen": "gone" };
const NOE_WIND_CATS: readonly PhCat[] = [
  idc("built", CYAN, "已建（Errichtet）", "Built (Errichtet)", "建設済み（Errichtet）"),
  idc("approved", AMBER, "已核准（Genehmigt）", "Approved (Genehmigt)", "許可済み（Genehmigt）"),
  idc("applied", MAGENTA, "申請中（Beantragt）", "Applied (Beantragt)", "申請中（Beantragt）"),
  idc("gone", GREY, "已拆除、撤回", "Dismantled or withdrawn", "撤去・取り下げ"),
];
const GRID_LINES = ["at-power-grid-lines-line"];
const GRID_CATS: readonly PhCat[] = [
  idc("ehv", ORANGE, "380／400 kV", "380/400 kV", "380／400 kV", { parts: GRID_LINES }),
  idc("220", AMBER, "220 kV", "220 kV", "220 kV", { parts: GRID_LINES }),
  idc("110", BLUE, "110–150 kV", "110–150 kV", "110–150 kV", { parts: GRID_LINES }),
  idc("dist", TEAL, "配電（<110 kV）", "Distribution (<110 kV)", "配電（110 kV 未満）", { parts: GRID_LINES }),
  idc("unknown", GREY, "電壓未填", "Voltage not tagged", "電圧未記入", { parts: GRID_LINES }),
  idc("substation", VIOLET, "變電所（放大後顯示）", "Substation (when zoomed in)", "変電所（拡大時に表示）", { parts: ["at-power-grid-sub-areas-circle", "at-power-grid-sub-points-circle"] }),
];
const PIPE_MAP: Readonly<Record<string, string>> = {
  gas: "gas", natural_gas: "gas", LNG: "gas", methane: "gas",
  hydrocarbons: "oil", oil: "oil", fuel: "oil",
  water: "water",
  hot_water: "heat", heat: "heat", steam: "heat",
  sewage: "sewage", rainwater: "sewage", drain: "sewage", cleaned_wastewater: "sewage",
};
const PIPE_CATS: readonly PhCat[] = [
  idc("gas", ORANGE, "天然氣", "Gas", "ガス"),
  idc("oil", MAGENTA, "油品", "Oil and fuel", "石油・燃料"),
  idc("water", BLUE, "自來水", "Water", "水道"),
  idc("heat", AMBER, "區域供熱", "District heating", "地域熱供給"),
  idc("sewage", TEAL, "污水、雨水", "Sewage, stormwater", "下水・雨水"),
];
const INDUSTRIAL_CATS: readonly PhCat[] = [
  cat("mining", ["Abbau-, Aufbereitungsfläche"], AMBER, "採礦、砂石場", "Quarry or mining area", "採掘・砕石場"),
  cat("wwtp", ["Kläranlage"], TEAL, "污水處理廠", "Wastewater treatment", "下水処理場"),
  cat("plant", ["Kraftwerk"], ORANGE, "發電廠", "Power plant", "発電所"),
  cat("substation", ["Umspannwerk"], VIOLET, "變電所", "Substation", "変電所"),
];

// ═════════════════════════ 水 ═════════════════════════

const BATH_CATS: readonly PhCat[] = [
  cat("A", ["A"], CYAN, "A 級（最佳）", "Class A (best)", "A 等級（最良）"),
  cat("B", ["B"], BLUE, "B 級", "Class B", "B 等級"),
  cat("C", ["C"], AMBER, "C 級", "Class C", "C 等級"),
  cat("D", ["D"], ORANGE, "D 級", "Class D", "D 等級"),
];
const HYDRO_CATS: readonly PhCat[] = [
  idc("surface", BLUE, "河川水位、流量站", "Surface-water gauge", "河川水位・流量観測所", { parts: ["at-hydro-stations-surface-circle"] }),
  idc("groundwater", TEAL, "地下水觀測井", "Groundwater well", "地下水観測井", { parts: ["at-hydro-stations-groundwater-circle"] }),
  idc("precipitation", VIOLET, "雨量站", "Precipitation gauge", "雨量観測所", { parts: ["at-hydro-stations-precipitation-circle"] }),
];
const WWTP_MAP: Readonly<Record<string, string>> = { CNDP: "cndp", "CNDP+SF": "advanced", "CNDP+UV": "advanced", "CNDP+UV+SF": "advanced", "CNDP+MF": "advanced", CNP: "cnp", CP: "cp" };
const WWTP_CATS: readonly PhCat[] = [
  idc("advanced", MAGENTA, "脫氮除磷＋過濾或消毒", "N/P removal + filtration or disinfection", "窒素・リン除去＋ろ過・消毒", { radius: 5 }),
  idc("cndp", BLUE, "脫氮除磷（CNDP）", "Nitrogen and phosphorus removal (CNDP)", "窒素・リン除去（CNDP）"),
  idc("cnp", CYAN, "硝化除磷（CNP）", "Nitrification and phosphorus removal (CNP)", "硝化・リン除去（CNP）"),
  idc("cp", AMBER, "除碳除磷（CP）", "Carbon and phosphorus removal (CP)", "有機物・リン除去（CP）"),
];
const BARRIER_CATS: readonly PhCat[] = [
  cat("blocked", ["nicht fischpassierbar"], ORANGE, "魚無法通過", "Not passable for fish", "魚が通れない"),
  cat("passable", ["fischpassierbar"], TEAL, "魚可通過", "Passable for fish", "魚が通れる"),
];
const BARRIER_PURPOSE: Record<string, L3> = {
  Hochwasserschutz: l3("防洪", "Flood protection", "洪水防御"), Wasserkraftnutzung: l3("水力發電", "Hydropower", "水力発電"),
  "Siedlungsraum und Infrastruktur (z.B. Brücken)": l3("聚落與基礎設施（如橋梁）", "Settlement and infrastructure (e.g. bridges)", "集落・インフラ（橋など）"),
  "Land- und Forstwirtschaft": l3("農林業", "Agriculture and forestry", "農林業"), Fischerei: l3("漁業", "Fisheries", "漁業"),
  "Freizeitnutzung/Tourismus - Beschneiung": l3("觀光（人工造雪）", "Tourism (snowmaking)", "観光（人工降雪）"), "Freizeitnutzung/Tourismus - sonstiges": l3("觀光、休閒", "Tourism, recreation", "観光・レジャー"),
  "Industrie/Gewerbe": l3("工業", "Industry", "工業"), Wasserversorgung: l3("供水", "Water supply", "給水"), Schifffahrt: l3("航運", "Navigation", "舟運"),
  sonstige: l3("其他", "Other", "その他"), unbekannt: l3("不明", "Unknown", "不明"),
};
const WPZ_MAP: Readonly<Record<string, string>> = {
  "Schutzzone I (Fassungszone)": "z1", "Schutzzone 1": "z1", "Fassungszone (Zone I)": "z1", "engeres Schutzgebiet (Zone I)": "z1", "Schutzzone I": "z1", "Schutzzone Ib (Fassungszone)": "z1", "Schutzzone Ia (Fassungszone)": "z1",
  "engeres Schutzgebiet (Zone II)": "z2", "engeres Schutzgebiet": "z2", "Schutzzone II (Engere Schutzzone)": "z2", "Schutzzone 2": "z2", "weiteres Schutzgebiet (Zone II)": "z2", "Schutzzone 2a": "z2", "Schutzzone 2b": "z2", "Schutzzone II/1": "z2", "Schutzzone II": "z2",
  "weiteres Schutzgebiet": "z3", "Schutzzone IIIa": "z3", "weiteres Schutzgebiet (Zone III)": "z3", "Schutzzone III (Weitere Schutzzone)": "z3", "Schutzzone 3": "z3", "Schutzzone IIIb": "z3", "erweitertes Schutzgebiet (Zone III)": "z3", "Schutzzone III": "z3", "Schutzzone III/": "z3", "Schutzzone III (Weiteres Schutzgebiet)": "z3",
  Schutzgebiet: "area",
};
const WPZ_CATS: readonly PhCat[] = [
  idc("z1", ORANGE, "取水區（第 I 區）", "Abstraction zone (zone I)", "取水区域（第 I 区）"),
  idc("z2", AMBER, "近域保護區（第 II 區）", "Inner protection zone (zone II)", "近接保護区域（第 II 区）"),
  idc("z3", BLUE, "遠域保護區（第 III 區）", "Outer protection zone (zone III)", "外側保護区域（第 III 区）"),
  idc("area", TEAL, "保護區（未分區）", "Protection area (no zone given)", "保護区域（区分なし）"),
];
const RIVER_MAP: Readonly<Record<string, string>> = {
  "10000 km² Gewässer": "large", "4000 km² Gewässer": "large", "1000 km² Gewässer": "large",
  "500 km² Gewässer": "medium", "100 km² Gewässer": "medium", "10 km² Gewässer": "small", "< 10 km² Gewässer": "stream",
};
const RIVER_CATS: readonly PhCat[] = [
  idc("large", BLUE, "大河（集水 ≥1,000 km²）", "Large river (catchment ≥1,000 km²)", "大河川（流域 1,000 km² 以上）", { parts: ["at-river-network-rivers-line"] }),
  idc("medium", CYAN, "中型河川（100–999 km²）", "Medium river (100–999 km²)", "中河川（100–999 km²）", { parts: ["at-river-network-rivers-line"] }),
  idc("small", TEAL, "小河（10–99 km²）", "Small river (10–99 km²)", "小河川（10–99 km²）", { parts: ["at-river-network-rivers-line"] }),
  idc("stream", "#5b8db8", "溪流（<10 km²，放大後顯示）", "Stream (<10 km², shown when zoomed in)", "渓流（10 km² 未満、拡大時に表示）", { parts: ["at-river-network-streams-line"] }),
];
const WATERWORKS_CATS: readonly PhCat[] = [
  cat("works", ["water_works"], BLUE, "淨水、供水設施", "Waterworks", "浄水・給水施設"),
  cat("tower", ["water_tower"], CYAN, "水塔", "Water tower", "給水塔"),
];

// ═════════════════════════ 災害 ═════════════════════════

const MASS_CATS: readonly PhCat[] = [
  cat("slide", ["gravity slide or flow"], ORANGE, "滑動、流動（地滑、土石流）", "Slide or flow", "地すべり・流動"),
  cat("rockfall", ["rockfall"], AMBER, "落石", "Rockfall", "落石"),
  cat("dsgsd", ["deep seated rock slope deformation"], MAGENTA, "深層岩體邊坡變形", "Deep-seated rock slope deformation", "深層岩盤斜面変形"),
  cat("collapse", ["collapse, sinkhole"], VIOLET, "塌陷、天坑", "Collapse, sinkhole", "陥没・シンクホール"),
  cat("undefined", ["mass movement (undefined type)"], GREY, "未分類的崩塌", "Mass movement (type undefined)", "種類不明の斜面移動"),
];
const WLV_CATS: readonly PhCat[] = [
  cat("water", ["Wasser"], BLUE, "溪流洪水、土砂（Wasser）", "Torrent flood and sediment (Wasser)", "渓流の洪水・土砂（Wasser）"),
  cat("avalanche", ["Lawine"], CYAN, "雪崩", "Avalanche", "雪崩"),
  cat("slide", ["Rutschung"], ORANGE, "地滑", "Landslide", "地すべり"),
  cat("rockfall", ["Steinschlag"], AMBER, "落石", "Rockfall", "落石"),
];
const WLV_INTENSITY: Record<string, L3> = {
  Gering: l3("輕微", "Low", "軽微"), Mittel: l3("中等", "Medium", "中程度"), Stark: l3("嚴重", "High", "大"), Extrem: l3("極端", "Extreme", "極端"), unbekannt: l3("不明", "Unknown", "不明"),
};

// ═════════════════════════ 觀光、通訊、氣象 ═════════════════════════

const HUT_CATS: readonly PhCat[] = [
  cat("hut", ["Schutzhütte"], AMBER, "山屋（Schutzhütte）", "Mountain hut (Schutzhütte)", "山小屋（Schutzhütte）"),
  cat("bivouac", ["Biwakschachtel"], VIOLET, "避難小屋（Biwak）", "Bivouac shelter", "避難小屋（ビバーク）"),
];
const AERIAL_CATS: readonly PhCat[] = [
  cat("gondola", ["Kabinenumlaufseilbahn"], ORANGE, "循環式纜車（廂型）", "Gondola lift", "ゴンドラリフト"),
  cat("aerial", ["Personenseilbahn"], MAGENTA, "往復式纜車", "Aerial tramway", "交走式ロープウェイ"),
  cat("chair", ["Sessellift"], AMBER, "吊椅", "Chairlift", "チェアリフト"),
  cat("drag", ["Schlepplift"], CYAN, "拖牽式（T-bar）", "Drag lift", "Tバーリフト"),
  cat("incline", ["Schrägaufzug"], TEAL, "斜坡電梯", "Inclined lift", "斜行エレベーター"),
  cat("zipline", ["Seilrutsche"], VIOLET, "滑索", "Zip line", "ジップライン"),
];

// ═════════════════════════ 自然保育 ═════════════════════════

const PA_CATS: readonly PhCat[] = [
  idc("np", GREEN, "國家公園", "National park", "国立公園", { parts: ["at-protected-areas-np-fill"] }),
  idc("nsg", TEAL, "自然保護區（Naturschutzgebiet）", "Nature reserve (Naturschutzgebiet)", "自然保護区（Naturschutzgebiet）", { parts: ["at-protected-areas-nsg-fill"] }),
  idc("natura", CYAN, "Natura 2000（歐洲保護區）", "Natura 2000 (European protected site)", "Natura 2000（欧州保護地域）", { parts: ["at-protected-areas-natura-fill"] }),
  idc("lsg", AMBER, "景觀保護區（Landschaftsschutzgebiet）", "Landscape protection area", "景観保護地域", { parts: ["at-protected-areas-lsg-fill"] }),
  idc("nap", VIOLET, "自然公園（Naturpark）", "Nature park (Naturpark)", "自然公園（Naturpark）", { parts: ["at-protected-areas-nap-fill"] }),
  idc("bp", MAGENTA, "生物圈保留區", "Biosphere reserve", "生物圏保存地域", { parts: ["at-protected-areas-bp-fill"] }),
];
const PA_CODE: Record<string, L3> = {
  NP: l3("國家公園", "National park", "国立公園"), NPZ: l3("國家公園分區", "National park zone", "国立公園の区域"),
  NSG: l3("自然保護區", "Nature reserve", "自然保護区"), NSGZ: l3("自然保護區分區", "Nature reserve zone", "自然保護区の区域"),
  ESG: l3("歐洲保護區（Natura 2000）", "European protected site (Natura 2000)", "欧州保護地域（Natura 2000）"), "ESG-Z": l3("歐洲保護區分區", "European protected site zone", "欧州保護地域の区域"),
  LSG: l3("景觀保護區", "Landscape protection area", "景観保護地域"), LSGZ: l3("景觀保護區分區", "Landscape protection zone", "景観保護地域の区域"),
  NAP: l3("自然公園", "Nature park", "自然公園"), BP: l3("生物圈保留區", "Biosphere reserve", "生物圏保存地域"), BPZ: l3("生物圈保留區分區", "Biosphere reserve zone", "生物圏保存地域の区域"),
};
const MONUMENT_CATS: readonly PhCat[] = [
  cat("monument", ["Naturdenkmal"], GREEN, "自然紀念物（Naturdenkmal）", "Natural monument (Naturdenkmal)", "天然記念物（Naturdenkmal）"),
  cat("landscape", ["Geschützter Landschaftsteil"], TEAL, "受保護景觀元素", "Protected landscape feature", "保護景観要素"),
  cat("unesco", ["UNESCO Welterbe"], AMBER, "UNESCO 世界遺產範圍", "UNESCO World Heritage area", "ユネスコ世界遺産の範囲"),
];

// ═════════════════════════ 公共服務 ═════════════════════════

const SCHOOL_MAP: Readonly<Record<string, string>> = {
  VS: "primary", NMSH: "middle", NMSA: "middle", AHS: "ahs", PS: "voc",
  BMHST: "voc", BMHSK: "voc", BMHSW: "voc", BMHSS: "voc", BMHSP: "voc", BS: "voc", LFMS: "voc", LFHS: "voc", BSTAT: "voc",
  SS: "special",
};
const SCHOOL_CATS: readonly PhCat[] = [
  idc("primary", BLUE, "小學（Volksschule）", "Primary school (Volksschule)", "小学校（Volksschule）", { radius: 2.5 }),
  idc("middle", CYAN, "中學（Mittelschule）", "Lower secondary (Mittelschule)", "中学校（Mittelschule）"),
  idc("ahs", AMBER, "文理中學（AHS）", "Academic secondary school (AHS)", "ギムナジウム（AHS）"),
  idc("voc", ORANGE, "職業學校、技職（BMHS、BS、PS 等）", "Vocational schools (BMHS, BS, PS…)", "職業学校（BMHS・BS・PS など）"),
  idc("special", VIOLET, "特殊教育學校", "Special-needs school", "特別支援学校"),
];
const FIRE_MAP: Readonly<Record<string, string>> = {
  "Freiwillige Feuerwehr": "volunteer", Berufsfeuerwehr: "professional", Betriebsfeuerwehr: "company",
  Bezirksfeuerwehrkommando: "command", Landesfeuerwehrverband: "command",
};
const FIRE_CATS: readonly PhCat[] = [
  idc("volunteer", ORANGE, "義勇消防隊", "Volunteer fire brigade", "消防団（志願）", { parts: ["at-fire-stations-fire-circle"] }),
  idc("professional", MAGENTA, "職業消防隊", "Professional fire brigade", "職業消防", { parts: ["at-fire-stations-fire-circle"], radius: 5 }),
  idc("company", AMBER, "企業消防隊", "Company fire brigade", "企業消防", { parts: ["at-fire-stations-fire-circle"] }),
  idc("command", VIOLET, "區、邦消防指揮部", "District or state fire command", "郡・州の消防本部", { parts: ["at-fire-stations-fire-circle"] }),
  idc("rescue", TEAL, "救護站（紅十字會等）", "Ambulance station (Red Cross etc.)", "救急ステーション（赤十字など）", { parts: ["at-fire-stations-rescue-circle"] }),
];
const POLICE_MAP: Readonly<Record<string, string>> = {
  Polizeiinspektion: "station", "Polizeiinspektion (FGP-SB)": "station", "Polizeiinspektion (SB PDH)": "station", "Polizeiinspektion (BLS bei LLZ)": "station",
  Autobahnpolizeiinspektion: "traffic", "Autobahnpolizeiinspektion (FGP-SB)": "traffic", Verkehrsinspektion: "traffic",
  Bezirkspolizeikommando: "command", Stadtpolizeikommando: "command", "Stadtpolizeikommando/Bezirkspolizeikommando": "command", Landespolizeidirektion: "command",
  "Grenzpolizeiinspektion (GREKO)": "border",
};
const POLICE_CATS: readonly PhCat[] = [
  idc("station", BLUE, "警察分駐所（Polizeiinspektion）", "Police station (Polizeiinspektion)", "警察署（Polizeiinspektion）"),
  idc("traffic", AMBER, "高速公路、交通警察", "Motorway and traffic police", "高速道路・交通警察"),
  idc("command", VIOLET, "區、市、邦警察指揮部", "District, city or state police command", "郡・市・州の警察本部", { radius: 5 }),
  idc("border", ORANGE, "邊境警察", "Border police", "国境警察"),
];
const HEALTH_MAP: Readonly<Record<string, string>> = {
  "Bettenführende Krankenanstalt - Akutversorgung": "acute", "Bettenführende Krankenanstalt - Sonstige": "hospital", Ambulatorium: "clinic",
};
const HEALTH_CATS: readonly PhCat[] = [
  idc("acute", ORANGE, "急性醫院", "Acute-care hospital", "急性期病院", { parts: ["at-health-facilities-medical-circle"], radius: 6 }),
  idc("hospital", AMBER, "其他住院醫院（復健、療養等）", "Other in-patient hospital (rehab, convalescence…)", "その他の入院病院（リハビリ・療養など）", { parts: ["at-health-facilities-medical-circle"] }),
  idc("clinic", BLUE, "門診中心（Ambulatorium）", "Outpatient clinic (Ambulatorium)", "外来診療所（Ambulatorium）", { parts: ["at-health-facilities-medical-circle"] }),
  idc("pharmacy", TEAL, "藥局", "Pharmacy", "薬局", { parts: ["at-health-facilities-pharmacies-circle"] }),
];
const KG_CATS: readonly PhCat[] = [
  cat("public", ["Öffentlich"], BLUE, "公立", "Public", "公立"),
  cat("private", ["Privat"], AMBER, "私立", "Private", "私立"),
];

// ═════════════════════════ 文化、運動、殯葬 ═════════════════════════

const RELIGIOUS_MAP: Readonly<Record<string, string>> = {
  Kapelle: "chapel",
  "Kirche eintürmig": "church", "Kirche mehrtürmig": "church",
  "Kirche, Kloster eintürmig": "abbey", "Kirche, Kloster mehrtürmig": "abbey", "Kirche, Stift eintürmig": "abbey", "Kirche, Stift mehrtürmig": "abbey",
};
const RELIGIOUS_CATS: readonly PhCat[] = [
  idc("church", AMBER, "教堂", "Church", "教会", { radius: 3.5 }),
  idc("abbey", ORANGE, "修道院、修院教堂（Stift）", "Monastery or abbey church (Stift)", "修道院・修道院教会（Stift）", { radius: 5 }),
  idc("chapel", VIOLET, "小禮拜堂（Kapelle）", "Chapel (Kapelle)", "礼拝堂（Kapelle）"),
];
const CASTLE_CATS: readonly PhCat[] = [
  cat("castle", ["Burg, Schloss"], AMBER, "城堡、宮殿", "Castle or palace", "城・宮殿"),
  cat("ruin", ["Ruine"], VIOLET, "遺跡、城堡廢墟", "Ruin", "遺跡・城跡"),
  cat("tower", ["Turm, Warte"], CYAN, "塔、瞭望塔", "Tower or lookout", "塔・見張り台"),
];
const CEM_MAP: Readonly<Record<string, string>> = {
  "Friedhof konventionell": "conventional", "Historischer Friedhof": "historic", Waldfriedhof: "forest", Tierfriedhof: "pet",
};
const CEM_P = ["at-cemeteries-circle"];
const CEM_CATS: readonly PhCat[] = [
  idc("conventional", GREY, "一般墓園", "Cemetery", "一般墓地", { parts: CEM_P }),
  idc("historic", AMBER, "歷史墓園", "Historic cemetery", "歴史的墓地", { parts: CEM_P }),
  idc("forest", GREEN, "森林墓園", "Woodland cemetery", "樹林墓地", { parts: CEM_P }),
  idc("pet", VIOLET, "寵物墓園", "Pet cemetery", "ペット墓地", { parts: CEM_P }),
  idc("area", "#64748b", "墓園範圍（放大後顯示）", "Cemetery area (when zoomed in)", "墓地の範囲（拡大時に表示）", { parts: ["at-cemeteries-area-fill"] }),
];
const SPORT_MAP: Readonly<Record<string, string>> = {
  Sportplatz: "sports", Sportanlage: "sports", Stadion: "stadium", "Golfplatz Clubgebäude": "golf",
  Bad: "bath", Park: "park", "Ausstellungsgelände": "park", Tierpark: "zoo", "Kulturstätte": "culture", "Campingplatz Rezeption": "camping",
};
const SPORT_CATS: readonly PhCat[] = [
  idc("stadium", ORANGE, "體育場", "Stadium", "スタジアム", { radius: 6 }),
  idc("sports", BLUE, "運動場、運動設施（放大後顯示）", "Sports ground or facility (when zoomed in)", "運動場・スポーツ施設（拡大時に表示）", { radius: 2.5 }),
  idc("golf", GREEN, "高爾夫球場", "Golf course", "ゴルフ場"),
  idc("bath", CYAN, "游泳池、浴場", "Swimming pool or lido", "プール・水浴場"),
  idc("park", TEAL, "公園、展覽場", "Park or exhibition grounds", "公園・展示場"),
  idc("zoo", AMBER, "動物園、野生動物園", "Zoo or wildlife park", "動物園・野生動物公園"),
  idc("culture", MAGENTA, "露天博物館、考古遺址等", "Open-air museum, archaeological site…", "野外博物館・遺跡など"),
  idc("camping", VIOLET, "露營場", "Campsite", "キャンプ場"),
];

// ═════════════════════════ 規格 ═════════════════════════

export const AT_DATA_SPECS: readonly AtLayerSpec[] = [
  // ───────── 底圖 ─────────
  {
    key: "atAdminBoundaries", file: "at_admin_boundaries.pmtiles", sourceId: "at-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 13, color: "#9ca3af", count: 2_219,
    parts: [
      line("at-admin-gemeinde-line", "gemeinde", 8, constGetter("gemeinde"), { lineWidth: { gemeinde: [0.4, 0.9] } }),
      line("at-admin-wien-bezirk-line", "wien_bezirk", 9, constGetter("wien_bezirk"), { lineWidth: { wien_bezirk: [0.5, 1] } }),
      line("at-admin-bezirk-line", "bezirk", 6, constGetter("bezirk"), { lineWidth: { bezirk: [0.7, 1.2] } }),
      line("at-admin-bundesland-line", "bundesland", 3, constGetter("bundesland"), { lineWidth: { bundesland: [1.2, 2] } }),
      line("at-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍（市鎮 z5 起）
      fill("at-admin-gemeinde-fill", "gemeinde", 5, constGetter("gemeinde"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["gd_name", "pb_name", "bl_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "gd_code", label: l3("市鎮代碼（GKZ）", "Municipality code (GKZ)", "市町村コード（GKZ）"), kind: "code" },
      { prop: "pb_name", label: l3("政治區（Bezirk）", "Political district", "郡（ベツィルク）"), unlessSameAs: "gd_name" },
      { prop: "bl_name", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）"), unlessSameAs: "gd_name" },
      { prop: "population", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
    ],
    legendNotes: [
      l3("Statistik Austria 行政區 2026-01-01：9 邦、94 政治區、2,092 市鎮，另有維也納 23 區；人口為 2026-01-01 人口統計", "Statistik Austria boundaries as of 2026-01-01: 9 states, 94 political districts, 2,092 municipalities, plus Vienna's 23 districts; population as of 2026-01-01", "Statistik Austria 行政区域 2026-01-01：9 州・94 郡・2,092 市町村、ウィーン 23 区。人口は 2026-01-01 時点"),
      l3("國界、邦界、政治區界越細的層級越晚出現，放大到一定程度後由市鎮界接手（市鎮界與上級界重合）", "National, state and district lines stop at successively closer zooms; when zoomed in further the municipality lines (which coincide with them) take over", "国境・州境・郡境は細かい区分ほど近くまで表示され、さらに拡大すると重なる市町村境界で表示"),
      l3("國家選單的判國框 163 個：瑞士、列支敦斯登、德國邊境城鎮不會被當成奧地利；國界上極窄的地帶可能不會自動切到奧地利", "Country picker uses 163 boxes: Swiss, Liechtenstein and German border towns are not treated as Austria; very thin border strips may not switch automatically", "国の自動判定は 163 枠：スイス・リヒテンシュタイン・ドイツの国境の町はオーストリア扱いにならない。国境のごく細い帯は自動で切り替わらない場合がある"),
      AT_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "Statistik Austria — Gemeinden／Politische Bezirke 2026-01-01", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "atPopulation", file: "at_admin_boundaries.pmtiles", sourceId: "at-population", srcMinzoom: 2, srcMaxzoom: 13, color: "#f59e0b", count: 2_092,
    parts: [fill("at-population-gemeinde-fill", "gemeinde", 5, bandGetter("density_per_km2", AT_DENSITY_BREAKS, DENSITY_BANDS))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²，市鎮）", "Population density (people/km², municipalities)", "人口密度（人／km²、市町村）"),
    title: { props: ["gd_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口（2026-01-01）", "Population (2026-01-01)", "人口（2026-01-01）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      PCT("pct_under15", "未滿 15 歲", "Under 15", "15 歳未満"),
      PCT("pct_over65", "65 歲以上", "65 and over", "65 歳以上"),
      PCT("pct_foreign", "外國籍", "Foreign nationals", "外国籍"),
      PCT("employment_rate_15_64", "就業率（15–64 歲）", "Employment rate (15–64)", "就業率（15–64 歳）"),
      PCT("unemployment_rate", "失業率", "Unemployment rate", "失業率"),
      PCT("pct_tertiary", "大專以上學歷", "Tertiary education", "高等教育修了"),
      PCT("pct_outcommuters", "跨市鎮通勤比例", "Out-commuters", "他市町村への通勤者"),
      { prop: "household_size", label: l3("平均戶量", "Average household size", "平均世帯人員"), kind: "num", digits: 2 },
      { prop: "pb_name", label: l3("政治區（Bezirk）", "Political district", "郡（ベツィルク）"), unlessSameAs: "gd_name" },
    ],
    legendNotes: [
      l3("Statistik Austria 2026-01-01 人口÷市鎮面積：2,092 市鎮（維也納為 1 個）；社經欄取 AEST 2024 市鎮表", "Statistik Austria population on 2026-01-01 ÷ municipality area: 2,092 municipalities (Vienna counted once); socio-economic fields from the AEST 2024 municipality table", "Statistik Austria 2026-01-01 人口÷市町村面積：2,092 市町村（ウィーンは 1）。社会経済欄は AEST 2024 市町村表"),
      l3("放大後才有市鎮面", "Municipality polygons appear when zoomed in", "市町村の面は拡大時に表示"),
    ],
    popupNotes: [], sourceOrg: "Statistik Austria — Bevölkerungsstand 2026；Abgestimmte Erwerbsstatistik 2024", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "atFunctionalDistricts", file: "at_functional_districts.pmtiles", sourceId: "at-functional-districts", srcMinzoom: 5, srcMaxzoom: 12, color: "#978fff", count: 215,
    parts: [
      line("at-functional-districts-court-line", "court_districts", 5, constGetter("court"), { lineWidth: { court: [0.9, 1.6] } }),
      line("at-functional-districts-labour-line", "labour_market_districts", 5, constGetter("labour"), { lineWidth: { labour: [0.9, 1.6] }, dashed: true }),
      fill("at-functional-districts-court-fill", "court_districts", 5, constGetter("court"), { fillOpacity: 0 }),
      fill("at-functional-districts-labour-fill", "labour_market_districts", 5, constGetter("labour"), { fillOpacity: 0 }),
    ],
    cats: [
      idc("court", VIOLET, "地方法院轄區（Gerichtsbezirk 112）", "District-court area (Gerichtsbezirk, 112)", "区裁判所管轄区（Gerichtsbezirk 112）", { parts: ["at-functional-districts-court-line", "at-functional-districts-court-fill"] }),
      idc("labour", TEAL, "就業服務轄區（AMS 103）", "Labour-market district (AMS, 103)", "職業安定区（AMS 103）", { parts: ["at-functional-districts-labour-line", "at-functional-districts-labour-fill"] }),
    ],
    defaultCats: ["court"], dashLabel: null,
    title: { props: ["name"], fallback: l3("轄區", "District", "管轄区") },
    fields: [{ prop: "code", label: l3("代碼", "Code", "コード"), kind: "code" }, { prop: "bl_name", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）") }],
    legendNotes: [l3("Statistik Austria 2026-01-01：地方法院轄區 112、就業服務（AMS）轄區 103；預設只開法院轄區", "Statistik Austria 2026-01-01: 112 district-court areas and 103 labour-market (AMS) districts; only court areas are shown by default", "Statistik Austria 2026-01-01：区裁判所管轄区 112・職業安定区（AMS）103。既定では裁判所管轄区のみ表示")],
    popupNotes: [], sourceOrg: "Statistik Austria — Gerichtsbezirke／Arbeitsmarktbezirke 2026-01-01", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.85, loading: loading("法院與就業轄區", "court and labour-market districts", "裁判所・職業安定管轄区"),
  },
  {
    key: "atPlaces", file: "at_places.pmtiles", sourceId: "at-places", srcMinzoom: 5, srcMaxzoom: 14, color: "#cbd5e1", count: 16_979,
    parts: [point("at-places-circle", "places", 5, constGetter("place"), { small: true })],
    cats: one("place", "#cbd5e1", "聚落（Ortschaft）", "Locality (Ortschaft)", "集落（Ortschaft）"),
    title: { props: ["name"], fallback: l3("聚落", "Locality", "集落") },
    fields: [{ prop: "place_id", label: l3("聚落代碼", "Locality code", "集落コード"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("Statistik Austria 聚落中心點（Ortschaften）16,979 處（2026-01-01）；拉遠時只顯示部分點，放大才是全部", "Statistik Austria locality centre points (Ortschaften): 16,979 (2026-01-01); zoomed out shows a thinned subset, zoom in for all", "Statistik Austria 集落の中心点（Ortschaften）16,979（2026-01-01）。縮小時は一部の点のみ表示")],
    popupNotes: [], sourceOrg: "Statistik Austria — Ortschaften 2026-01-01", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("聚落", "localities", "集落"),
  },
  // ───────── 交通 ─────────
  {
    key: "atWienTransitStops", file: "at_wien_transit_stops.pmtiles", sourceId: "at-wien-transit-stops", srcMinzoom: 9, srcMaxzoom: 15, color: "#ef4614", count: 7_105,
    parts: [point("at-wien-transit-stops-circle", "stops", 9, mapGetter("mode", { ubahn: "ubahn", tram: "tram", bus: "bus", night: "night" }))],
    cats: WIEN_MODE_CATS,
    title: { props: ["name"], fallback: l3("維也納站點", "Vienna stop", "ウィーンの停留所") },
    fields: [
      { prop: "lines", label: l3("路線", "Lines", "路線") },
      { prop: "line_count", label: l3("路線數", "Lines (count)", "路線数"), kind: "num" },
    ],
    legendNotes: [l3("Wiener Linien 站點 7,105 處（地鐵 113、電車 3,929、公車 2,865、只有夜間公車 198；每個月台一點）；放大後顯示", "Wiener Linien stops: 7,105 (U-Bahn 113, tram 3,929, bus 2,865, night-bus only 198; one point per platform); shown when zoomed in", "Wiener Linien 停留所 7,105（地下鉄 113・路面電車 3,929・バス 2,865・夜行バスのみ 198、乗り場ごとに 1 点）。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: "Stadt Wien — Wiener Linien Haltestellen", sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納大眾運輸站點", "Vienna transit stops", "ウィーンの公共交通停留所"),
  },
  {
    key: "atTransitStopsOsm", file: "at_transit_stops_osm.pmtiles", sourceId: "at-transit-stops-osm", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 63_102,
    parts: [
      point("at-transit-stops-osm-rail-circle", "rail", 5, mapGetter("railway", { station: "station", halt: "halt" })),
      point("at-transit-stops-osm-tram-circle", "tram", 9, constGetter("tram"), { small: true }),
      point("at-transit-stops-osm-bus-circle", "bus", 9, constGetter("bus"), { small: true }),
    ],
    cats: [
      idc("station", ORANGE, "火車站（station）", "Railway station", "鉄道駅", { parts: ["at-transit-stops-osm-rail-circle"], radius: 5 }),
      idc("halt", AMBER, "鐵路招呼站（halt）", "Railway halt", "鉄道停留所", { parts: ["at-transit-stops-osm-rail-circle"] }),
      idc("tram", MAGENTA, "電車站（放大後顯示）", "Tram stop (when zoomed in)", "路面電車停留所（拡大時に表示）", { parts: ["at-transit-stops-osm-tram-circle"] }),
      idc("bus", BLUE, "公車站（放大後顯示）", "Bus stop (when zoomed in)", "バス停（拡大時に表示）", { parts: ["at-transit-stops-osm-bus-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("大眾運輸站點", "Public transport stop", "公共交通の停留所") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...GD_FIELDS],
    legendNotes: [l3("OSM 全國站點 63,102 處：鐵路站 1,684、電車站 1,522、公車站 59,896；電車與公車要放大後才畫", "OSM stops nationwide: 63,102 — railway 1,684, tram 1,522, bus 59,896; tram and bus stops drawn when zoomed in", "OSM 全国の停留所 63,102：鉄道 1,684・路面電車 1,522・バス 59,896。路面電車とバスは拡大時に表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT_FETCHED_AT, loading: loading("大眾運輸站點", "public transport stops", "公共交通の停留所"),
  },
  {
    key: "atRailways", file: "at_railways.pmtiles", sourceId: "at-railways", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 26_820,
    parts: [
      line("at-railways-line", "lines", 5, mapGetter("category", RAIL_LINE_MAP), { lineWidth: { standard: [1.2, 2], narrow: [0.9, 1.5], rack: [0.9, 1.5], urban: [0.8, 1.4], siding: [0.4, 0.9] } }),
      point("at-railways-stations-circle", "stations", 5, mapGetter("type", RAIL_STATION_MAP)),
    ],
    cats: RAIL_CATS, defaultCats: ["standard", "narrow", "rack", "urban", "st_main", "st_halt"],
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "electrified", label: l3("電氣化", "Electrified", "電化"), map: YES_NO },
      { prop: "level", label: l3("高程層（0＝地面，正＝高架，負＝地下）", "Level (0 ground, + elevated, − underground)", "階層（0＝地上、＋＝高架、−＝地下）"), kind: "num" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "code", label: l3("站碼", "Station code", "駅コード"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BEV DLM 鐵路路段 24,745 段（標準軌 19,349、專用側線 3,474、窄軌 1,382、地鐵與電車 462、齒軌 78）與車站 2,075 處；預設不開側線與貨運站", "BEV DLM railway segments: 24,745 (standard gauge 19,349, sidings 3,474, narrow gauge 1,382, metro and tram 462, rack 78) and 2,075 stations; sidings and freight yards are off by default", "BEV DLM 鉄道区間 24,745（標準軌 19,349・専用側線 3,474・狭軌 1,382・地下鉄と路面電車 462・ラック式 78）と駅 2,075。側線と貨物駅は既定で非表示")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atTransportHubs", file: "at_transport_hubs.pmtiles", sourceId: "at-transport-hubs", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 464,
    parts: [
      point("at-transport-hubs-airfields-circle", "airfields", 5, mapGetter("type", { Flughafen: "Flughafen", Flugplatz: "Flugplatz" })),
      point("at-transport-hubs-heliports-circle", "heliports", 5, constGetter("heliport")),
      point("at-transport-hubs-piers-circle", "piers", 5, mapGetter("category", { Schiffsstation: "Schiffsstation", "Fähranlegestelle": "Fähranlegestelle" })),
    ],
    cats: HUB_CATS,
    title: { props: ["name"], fallback: l3("機場與碼頭", "Airport or landing", "空港・船着き場") },
    fields: [
      { prop: "code", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" },
      { prop: "type", label: l3("類型（BEV）", "Type (BEV)", "種別（BEV）") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BEV DLM：機場與小型機場 56（其中機場 7）、直升機場 197、船舶與渡輪碼頭 211", "BEV DLM: 56 airports and airfields (7 airports), 197 heliports, 211 boat and ferry landings", "BEV DLM：空港・飛行場 56（うち空港 7）・ヘリポート 197・船着き場とフェリー乗り場 211")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("機場與碼頭", "airports and landings", "空港・船着き場"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atMotorways", file: "at_motorways.pmtiles", sourceId: "at-motorways", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 15_180,
    parts: [
      line("at-motorways-line", "lines", 5, mapGetter("category", { "Bundesstraße A": "Bundesstraße A", "Bundesstraße R": "Bundesstraße R" }), { lineWidth: lineWidthByCatValues(MOTORWAY_CATS, { autobahn: [1.4, 2.4], schnell: [1.1, 2] }) }),
      point("at-motorways-toll-circle", "toll_stations", 5, constGetter("toll")),
      point("at-motorways-rest-circle", "rest_areas", 5, mapGetter("type", { Raststation: "Raststation", Rastplatz: "Rastplatz" })),
    ],
    cats: MOTORWAY_CATS,
    title: { props: ["road_no", "name"], fallback: l3("高速公路", "Motorway", "高速道路") },
    fields: [
      { prop: "road_no", label: l3("路線編號", "Road number", "路線番号"), kind: "code" },
      { prop: "e_road", label: l3("歐洲公路編號", "E-road", "欧州自動車道番号"), kind: "code" },
      { prop: "level", label: l3("高程層（0＝地面，正＝高架，負＝隧道）", "Level (0 ground, + elevated, − tunnel)", "階層（0＝地上、＋＝高架、−＝トンネル）"), kind: "num" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BEV DLM 高速公路（A 線）9,692 段、快速道路（S 線）5,212 段，收費站 122、服務區與休息區 154", "BEV DLM: 9,692 motorway (A) and 5,212 expressway (S) segments, 122 toll stations, 154 service and rest areas", "BEV DLM：高速道路（A 線）9,692 区間・高速自動車道（S 線）5,212 区間、料金所 122・サービスエリアとパーキング 154")],
    popupNotes: [], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("高速公路", "motorways", "高速道路"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atParking", file: "at_parking.pmtiles", sourceId: "at-parking", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 7_491,
    parts: [point("at-parking-circle", "lots", 5, constGetter("lot"), { small: true })],
    cats: one("lot", BLUE, "停車場", "Car park", "駐車場"),
    title: { props: ["name"], fallback: l3("停車場", "Car park", "駐車場") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BEV DLM 停車場 7,491 處（面轉代表點）", "BEV DLM car parks: 7,491 (polygons as points)", "BEV DLM 駐車場 7,491（面を代表点に変換）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("停車場", "car parks", "駐車場"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atWienParkingCharging", file: "at_wien_parking_charging.pmtiles", sourceId: "at-wien-parking-charging", srcMinzoom: 10, srcMaxzoom: 15, color: "#00b6a6", count: 1_489,
    parts: [
      point("at-wien-parking-charging-garages-circle", "garages", 10, constGetter("garage")),
      point("at-wien-parking-charging-chargers-circle", "chargers", 10, constGetter("charger")),
    ],
    cats: [
      idc("garage", BLUE, "停車庫（Garage）", "Parking garage", "立体駐車場", { parts: ["at-wien-parking-charging-garages-circle"] }),
      idc("charger", TEAL, "公共充電樁（Wien Energie）", "Public charger (Wien Energie)", "公共充電器（Wien Energie）", { parts: ["at-wien-parking-charging-chargers-circle"] }),
    ],
    title: { props: ["name", "address"], fallback: l3("停車與充電", "Parking and charging", "駐車・充電") },
    fields: [{ prop: "address", label: l3("地址", "Address", "住所") }, { prop: "evse_id", label: l3("充電樁編號（EVSE）", "Charger ID (EVSE)", "充電器 ID（EVSE）"), kind: "code" }],
    legendNotes: [l3("維也納停車庫 373、公共充電樁 1,116（Wien Energie）；放大後顯示", "Vienna: 373 parking garages and 1,116 public chargers (Wien Energie); shown when zoomed in", "ウィーン：立体駐車場 373・公共充電器 1,116（Wien Energie）。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: WIEN, sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納停車與充電", "Vienna parking and charging", "ウィーンの駐車・充電"),
  },
  // ───────── 能源 ─────────
  {
    key: "atFuelStations", file: "at_fuel_stations.pmtiles", sourceId: "at-fuel-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 3_091,
    parts: [point("at-fuel-stations-circle", "stations", 5, constGetter("fuel"), { small: true })],
    cats: one("fuel", AMBER, "加油站", "Fuel station", "ガソリンスタンド"),
    title: { props: ["name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BEV DLM 加油站 3,091 處", "BEV DLM fuel stations: 3,091", "BEV DLM ガソリンスタンド 3,091")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atPowerPlants", file: "at_power_plants.pmtiles", sourceId: "at-power-plants", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 2_698,
    parts: [
      point("at-power-plants-plants-circle", "plants", 5, mapGetter("type", { Laufkraftwerk: "Laufkraftwerk", Speicherkraftwerk: "Speicherkraftwerk", Photovoltaikanlage: "Photovoltaikanlage", Biomasse: "Biomasse", "Kalorisches Kraftwerk": "Kalorisches Kraftwerk" })),
      point("at-power-plants-substations-circle", "substations", 5, constGetter("substation"), { small: true }),
    ],
    cats: PLANT_CATS, otherLabel: l3("類型未填", "Type not stated", "種別未記入"),
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "type", label: l3("類型（BEV）", "Type (BEV)", "種別（BEV）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 發電廠 2,053 處（川流式水力 983、太陽光電 614、生質能 306、蓄水式水力 111、火力 39）與變電所 645", "BEV DLM power plants: 2,053 (run-of-river 983, solar 614, biomass 306, storage hydro 111, thermal 39) and 645 substations", "BEV DLM 発電所 2,053（流れ込み式水力 983・太陽光 614・バイオマス 306・貯水式水力 111・火力 39）と変電所 645")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atPowerPlantsJrc", file: "at_power_plants_jrc.pmtiles", sourceId: "at-power-plants-jrc", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 46,
    parts: [point("at-power-plants-jrc-circle", "units", 5, mapGetter("fuel", JRC_MAP))],
    cats: JRC_CATS,
    title: { props: ["name", "unit"], fallback: l3("大型電廠機組", "Large power unit", "大型発電ユニット") },
    fields: [
      { prop: "unit", label: l3("機組", "Unit", "ユニット") },
      { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW" },
      { prop: "year_commissioned", label: l3("商轉年", "Commissioned", "運転開始年"), kind: "year" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { COMMISSIONED: l3("運轉中", "In operation", "運転中"), RESERVE: l3("備轉", "Reserve", "予備") } },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("歐盟 JRC 大型電廠機組 46 個（≥100 MW 級，2019 版）：天然氣 16、抽蓄 10、川流式 9、水庫式 5、燃煤 4（多已停機）", "EU JRC large power units: 46 (≥100 MW class, 2019 edition) — gas 16, pumped storage 10, run-of-river 9, reservoir 5, coal 4 (mostly closed)", "EU JRC 大型発電ユニット 46（100 MW 級以上、2019 年版）：ガス 16・揚水 10・流れ込み式 9・貯水池式 5・石炭 4（多くは廃止）")],
    popupNotes: [NEAREST], sourceOrg: "European Commission JRC — JRC-PPDB-OPEN v1.0", sourceUrl: "https://zenodo.org/records/3574566",
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("大型電廠機組", "large power units", "大型発電ユニット"),
    sourceNotes: [l3("2019 年快照，之後停機或新建者未反映", "2019 snapshot; later closures or new units not reflected", "2019 年時点。以降の廃止・新設は未反映")],
  },
  {
    key: "atWindTurbines", file: "at_wind_turbines.pmtiles", sourceId: "at-wind-turbines", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 1_499,
    parts: [point("at-wind-turbines-circle", "turbines", 5, constGetter("turbine"), { small: true })],
    cats: one("turbine", CYAN, "風機", "Wind turbine", "風車"),
    title: { props: ["name"], fallback: l3("風機", "Wind turbine", "風車") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "height_m", label: l3("海拔（BEV HOEHE）", "Elevation (BEV HOEHE)", "標高（BEV HOEHE）"), kind: "num", digits: 1, unit: "m" },
      { prop: "rotor_radius_m", label: l3("葉片半徑", "Rotor radius", "ローター半径"), kind: "num", unit: "m" },
      { prop: "since_year", label: l3("建置年", "Since", "設置年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BEV DLM 風機 1,499 座（下奧地利、布爾根蘭最多）", "BEV DLM wind turbines: 1,499 (mostly Lower Austria and Burgenland)", "BEV DLM 風車 1,499（ニーダーエスターライヒ州・ブルゲンラント州に集中）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("風機", "wind turbines", "風車"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atNoeWindPermits", file: "at_noe_wind_permits.pmtiles", sourceId: "at-noe-wind-permits", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 1_403,
    parts: [point("at-noe-wind-permits-circle", "turbines", 6, mapGetter("status", NOE_WIND_MAP))],
    cats: NOE_WIND_CATS, defaultCats: ["built", "approved", "applied"],
    title: { props: ["project"], fallback: l3("風機許可", "Wind turbine permit", "風車の許可") },
    fields: [
      { prop: "operator", label: l3("業者", "Operator", "事業者") },
      { prop: "capacity_mw", label: l3("單機容量", "Turbine capacity", "単機容量"), kind: "num", digits: 1, unit: "MW" },
      { prop: "height_m", label: l3("總高度", "Total height", "全高"), kind: "num", unit: "m" },
      { prop: "model", label: l3("機型", "Model", "機種") },
      { prop: "repowering", label: l3("汰舊換新", "Repowering", "リパワリング"), map: YES_NO },
      { prop: "permit_date", label: l3("核准日", "Permit date", "許可日") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("下奧地利邦風機許可登記 1,403 座：已建 814、已核准 249、申請中 336；只有下奧地利", "Lower Austria wind turbine permits: 1,403 — built 814, approved 249, applied 336; Lower Austria only", "ニーダーエスターライヒ州の風車許可 1,403：建設済み 814・許可済み 249・申請中 336。同州のみ")],
    popupNotes: [NEAREST], sourceOrg: "Amt der NÖ Landesregierung — RRU Windkraftanlagen", sourceUrl: "https://sdi.noe.gv.at/",
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("下奧地利風機許可", "Lower Austria wind permits", "ニーダーエスターライヒ州の風車許可"),
  },
  {
    key: "atPowerGridOsm", file: "at_power_grid_osm.pmtiles", sourceId: "at-power-grid-osm", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 22_690,
    parts: [
      line("at-power-grid-lines-line", "lines", 5, voltageGetter("voltage"), { lineWidth: { ehv: [1.6, 2.6], 220: [1.3, 2.2], 110: [0.9, 1.6], dist: [0.5, 1], unknown: [0.5, 1] }, filter: ["==", ["get", "power"], "line"] }),
      point("at-power-grid-sub-areas-circle", "substation_areas", 8, constGetter("substation"), { small: true }),
      point("at-power-grid-sub-points-circle", "substation_points", 8, constGetter("substation"), { small: true }),
    ],
    cats: GRID_CATS, defaultCats: ["ehv", "220", "110", "substation"],
    title: { props: ["name", "operator"], fallback: l3("電網", "Power grid", "送電網") },
    fields: [
      { prop: "voltage", label: l3("電壓（V，多回路以 ; 分隔）", "Voltage (V; circuits separated by ;)", "電圧（V、回線は ; 区切り）"), kind: "code" },
      { prop: "cables", label: l3("導線數", "Cables", "導体数"), kind: "code" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
    ],
    legendNotes: [l3("OSM 架空輸電線 5,710 段（地下電纜 3,816 段不畫）、變電所 13,164 處（放大後顯示）；預設不開配電與電壓未填", "OSM overhead lines: 5,710 segments (3,816 underground cable segments not drawn); 13,164 substations (when zoomed in); distribution and untagged lines are off by default", "OSM 架空送電線 5,710 区間（地中ケーブル 3,816 は非表示）、変電所 13,164（拡大時に表示）。配電と電圧未記入は既定で非表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT_FETCHED_AT, opacity: 0.85, loading: loading("電網", "power grid", "送電網"),
  },
  {
    key: "atPipelinesOsm", file: "at_pipelines_osm.pmtiles", sourceId: "at-pipelines-osm", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 6_430,
    parts: [line("at-pipelines-osm-line", "lines", 5, mapGetter("substance", PIPE_MAP), { lineWidth: { gas: [1, 1.8], oil: [1, 1.8], water: [0.7, 1.3], heat: [0.7, 1.3], sewage: [0.6, 1.1], other: [0.5, 1] } })],
    cats: PIPE_CATS, otherLabel: l3("其他、未填", "Other or not tagged", "その他・未記入"), defaultCats: ["gas", "oil"],
    title: { props: ["name", "operator"], fallback: l3("管線", "Pipeline", "パイプライン") },
    fields: [
      { prop: "substance", label: l3("輸送物質（OSM）", "Substance (OSM)", "輸送物（OSM）"), kind: "code" },
      { prop: "location", label: l3("位置（OSM）", "Location (OSM)", "位置（OSM）"), map: { underground: l3("地下", "Underground", "地下"), overground: l3("地上", "Above ground", "地上"), overhead: l3("架空", "Overhead", "架空") } },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
    ],
    legendNotes: [l3("OSM 管線 6,430 段：天然氣 3,574、自來水 1,284、油品 563、區域供熱 375；預設只開天然氣與油品", "OSM pipelines: 6,430 segments — gas 3,574, water 1,284, oil and fuel 563, district heating 375; only gas and oil are on by default", "OSM パイプライン 6,430 区間：ガス 3,574・水道 1,284・石油燃料 563・地域熱供給 375。既定ではガスと石油のみ"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT_FETCHED_AT, loading: loading("油氣管線", "pipelines", "パイプライン"),
  },
  {
    key: "atIndustrialSites", file: "at_industrial_sites.pmtiles", sourceId: "at-industrial-sites", srcMinzoom: 9, srcMaxzoom: 14, color: "#ffa41b", count: 3_970,
    parts: [fill("at-industrial-sites-fill", "areas", 9, mapGetter("category", { "Abbau-, Aufbereitungsfläche": "Abbau-, Aufbereitungsfläche", "Kläranlage": "Kläranlage", Kraftwerk: "Kraftwerk", Umspannwerk: "Umspannwerk" }))],
    cats: INDUSTRIAL_CATS,
    title: { props: ["name"], fallback: l3("工業用地", "Industrial site", "産業用地") },
    fields: [{ prop: "category", label: l3("類型（BEV）", "Type (BEV)", "種別（BEV）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 土地使用面 3,970 塊：採礦砂石 1,892、污水廠 846、發電廠 629、變電所 603；放大後顯示", "BEV DLM land-use polygons: 3,970 — quarries and mining 1,892, wastewater plants 846, power plants 629, substations 603; shown when zoomed in", "BEV DLM 土地利用の面 3,970：採掘・砕石 1,892・下水処理場 846・発電所 629・変電所 603。拡大時に表示")],
    popupNotes: [], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("工業用地", "industrial sites", "産業用地"),
  },
  // ───────── 水資源 ─────────
  {
    key: "atBathingWaters", file: "at_bathing_waters.pmtiles", sourceId: "at-bathing-waters", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 259,
    parts: [point("at-bathing-waters-circle", "sites", 5, mapGetter("quality_2025", { A: "A", B: "B", C: "C", D: "D" }))],
    cats: BATH_CATS, otherLabel: l3("2025 未評等", "Not classified in 2025", "2025 年未評価"),
    title: { props: ["name"], fallback: l3("浴場水域", "Bathing water", "水浴場") },
    fields: [
      { prop: "quality_2025", label: l3("2025 水質等級", "2025 quality class", "2025 年水質等級"), kind: "code" },
      { prop: "quality_2024", label: l3("2024 水質等級", "2024 quality class", "2024 年水質等級"), kind: "code" },
      { prop: "quality_2023", label: l3("2023 水質等級", "2023 quality class", "2023 年水質等級"), kind: "code" },
      { prop: "bathing_id", label: l3("EU 浴場代碼", "EU bathing-water ID", "EU 水浴場コード"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("AGES 官方浴場水域 259 處（湖泊、河川浴場），2025 等級 A 250、B 7、C 1、D 1", "AGES official bathing waters: 259 (lakes and river lidos); 2025 classes A 250, B 7, C 1, D 1", "AGES 公式水浴場 259（湖・河川）。2025 年等級 A 250・B 7・C 1・D 1"),
      l3("等級代碼照 AGES 資料庫原值，A 為最佳（EU 浴場水質指令分級）", "Class codes as given in the AGES database; A is best (EU Bathing Water Directive classes)", "等級コードは AGES データベースの原値。A が最良（EU 水浴指令の区分）"),
    ],
    popupNotes: [NEAREST], sourceOrg: "AGES — Badegewässerdatenbank", sourceUrl: "https://www.ages.at/umwelt/wasser/badegewaesser",
    license: CCBY3AT, fetchedAt: AT_FETCHED_AT, loading: loading("浴場水域", "bathing waters", "水浴場"),
  },
  {
    key: "atHydroStations", file: "at_hydro_stations.pmtiles", sourceId: "at-hydro-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 5_442,
    parts: [
      point("at-hydro-stations-surface-circle", "surface", 5, constGetter("surface")),
      point("at-hydro-stations-groundwater-circle", "groundwater", 5, constGetter("groundwater"), { small: true }),
      point("at-hydro-stations-precipitation-circle", "precipitation", 5, constGetter("precipitation"), { small: true }),
    ],
    cats: HYDRO_CATS, defaultCats: ["surface", "precipitation"],
    title: { props: ["name"], fallback: l3("水文測站", "Hydrological station", "水文観測所") },
    fields: [
      { prop: "station_no", label: l3("測站編號（HZB）", "Station no. (HZB)", "観測所番号（HZB）"), kind: "code" },
      { prop: "water_body", label: l3("河川", "River", "河川") },
      { prop: "type", label: l3("觀測項目（原文）", "Measurements (original)", "観測項目（原文）") },
      { prop: "since", label: l3("起始年", "Since", "観測開始年"), kind: "year" },
      { prop: "agency", label: l3("管理機關", "Agency", "管理機関") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("水文局（HZB）測站 5,442 處：河川 792、地下水 3,727、雨量 923；預設不開地下水井", "Hydrographic Service (HZB) stations: 5,442 — river 792, groundwater 3,727, precipitation 923; groundwater wells off by default", "水文局（HZB）観測所 5,442：河川 792・地下水 3,727・雨量 923。地下水井は既定で非表示")],
    popupNotes: [NEAREST], sourceOrg: "BMLUK — Hydrographischer Dienst Österreich（eHYD）", sourceUrl: LFRZ_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("水文測站", "hydrological stations", "水文観測所"),
  },
  {
    key: "atWaterQualityStations", file: "at_water_quality_stations.pmtiles", sourceId: "at-water-quality-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 3_788,
    parts: [point("at-water-quality-stations-circle", "stations", 5, constGetter("station"), { small: true })],
    cats: one("station", TEAL, "水質監測點（GZÜV）", "Water-quality monitoring site (GZÜV)", "水質監視地点（GZÜV）"),
    title: { props: ["name"], fallback: l3("水質監測點", "Water-quality site", "水質監視地点") },
    fields: [
      { prop: "station_id", label: l3("監測點代碼", "Site ID", "地点コード"), kind: "code" },
      { prop: "obs_type_code", label: l3("觀測類型代碼（BEOB_ART）", "Observation type code (BEOB_ART)", "観測種別コード（BEOB_ART）"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("水質監測條例（GZÜV）監測網 3,788 點，含地表水與地下水；觀測類型照原代碼（來源未附代碼表）", "Water-quality monitoring network (GZÜV): 3,788 sites, surface and groundwater; observation type shown as the original code (no code list published)", "水質監視令（GZÜV）の監視網 3,788 地点（地表水・地下水）。観測種別は原コードのまま（コード表なし）")],
    popupNotes: [NEAREST], sourceOrg: UBA, sourceUrl: UBA_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("水質監測點", "water-quality sites", "水質監視地点"),
  },
  {
    key: "atWastewaterPlants", file: "at_wastewater_plants.pmtiles", sourceId: "at-wastewater-plants", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 631,
    parts: [point("at-wastewater-plants-circle", "plants", 5, mapGetter("treatment", WWTP_MAP))],
    cats: WWTP_CATS,
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater plant", "下水処理場") },
    fields: [
      { prop: "treatment", label: l3("處理等級代碼", "Treatment code", "処理レベルコード"), kind: "code" },
      { prop: "capacity_pe", label: l3("設計規模", "Design capacity", "計画処理規模"), kind: "num", unit: l3("人口當量", "PE", "人口当量") },
      { prop: "plant_id", label: l3("廠代碼", "Plant ID", "施設コード"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("污水處理廠報告 2024（參考年 2022）631 座（設計規模 ≥2,000 人口當量）", "Wastewater report 2024 (reference year 2022): 631 plants (design capacity ≥2,000 PE)", "下水処理報告 2024（基準年 2022）631 施設（計画規模 2,000 人口当量以上）")],
    popupNotes: [NEAREST], sourceOrg: UBA, sourceUrl: UBA_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  },
  {
    key: "atRiverBarriers", file: "at_river_barriers.pmtiles", sourceId: "at-river-barriers", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 71_100,
    parts: [point("at-river-barriers-circle", "barriers", 5, mapGetter("fish_passable", { "nicht fischpassierbar": "nicht fischpassierbar", fischpassierbar: "fischpassierbar" }), { small: true })],
    cats: BARRIER_CATS,
    title: { props: ["river"], fallback: l3("河川橫向構造物", "River barrier", "河川横断構造物") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") },
      { prop: "purpose", label: l3("用途", "Purpose", "目的"), map: BARRIER_PURPOSE },
      { prop: "drop_height_m", label: l3("落差", "Drop height", "落差"), kind: "num", digits: 2, unit: "m" },
      { prop: "bundesland", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）") },
    ],
    legendNotes: [l3("國家水資源管理計畫（NGP 2021）河川橫向構造物 71,100 處：魚無法通過 39,509、可通過 31,591；拉遠時只顯示部分點，放大才是全部", "National River Basin Management Plan (NGP 2021) river barriers: 71,100 — 39,509 impassable and 31,591 passable for fish; zoomed out shows a thinned subset, zoom in for all", "国家河川流域管理計画（NGP 2021）河川横断構造物 71,100：魚が通れない 39,509・通れる 31,591。縮小時は一部の点のみ表示")],
    popupNotes: [], sourceOrg: UBA, sourceUrl: UBA_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("河川橫向構造物", "river barriers", "河川横断構造物"),
  },
  {
    key: "atWaterProtection", file: "at_water_protection.pmtiles", sourceId: "at-water-protection", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 26_847,
    parts: [fill("at-water-protection-fill", "areas", 7, mapGetter("zone_type", WPZ_MAP))],
    cats: WPZ_CATS, otherLabel: l3("其他、未分類", "Other or unassigned", "その他・未分類"),
    title: { props: ["zone_type"], fallback: l3("水源保護區", "Water protection area", "水源保護区域") },
    fields: [{ prop: "area_id", label: l3("區域代碼", "Area ID", "区域コード"), kind: "code" }],
    legendNotes: [l3("水源保護區與保護分區 26,847 塊（NGP，最近編修 2022）；各邦分區寫法不同，統整成三區；放大後顯示", "Water protection areas and zones: 26,847 polygons (NGP, last revised 2022); zone names differ by state and are grouped into three zones; shown when zoomed in", "水源保護区域と区分 26,847（NGP、最終改訂 2022）。州ごとに表記が異なるため 3 区分に整理。拡大時に表示")],
    popupNotes: [], sourceOrg: UBA, sourceUrl: UBA_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.5, loading: loading("水源保護區", "water protection areas", "水源保護区域"),
  },
  {
    key: "atRiverNetwork", file: "at_river_network.pmtiles", sourceId: "at-river-network", srcMinzoom: 5, srcMaxzoom: 13, color: "#2d82ff", count: 89_577,
    parts: [
      line("at-river-network-rivers-line", "rivers", 5, mapGetter("catchment_class", RIVER_MAP), { lineWidth: { large: [1.6, 2.8], medium: [1, 1.8], small: [0.6, 1.1] } }),
      line("at-river-network-streams-line", "streams", 10, mapGetter("catchment_class", RIVER_MAP), { lineWidth: { stream: [0.4, 0.8] } }),
    ],
    cats: RIVER_CATS,
    title: { props: ["name"], fallback: l3("河川", "River", "河川") },
    fields: [
      { prop: "catchment_class", label: l3("集水區分級（原文）", "Catchment class (original)", "流域区分（原文）") },
      { prop: "length_km", label: l3("長度", "Length", "長さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "basin", label: l3("流域", "Basin", "流域"), map: { Donau: l3("多瑙河", "Danube", "ドナウ川"), Rhein: l3("萊茵河", "Rhine", "ライン川"), Elbe: l3("易北河", "Elbe", "エルベ川") } },
    ],
    legendNotes: [l3("全國河網 GGN v19（2026-06）：集水 ≥10 km² 河川 3,980 段、溪流 85,597 段（放大後顯示）", "National river network GGN v19 (2026-06): 3,980 rivers with catchment ≥10 km² and 85,597 streams (when zoomed in)", "全国河川網 GGN v19（2026-06）：流域 10 km² 以上の河川 3,980・渓流 85,597（拡大時に表示）")],
    popupNotes: [], sourceOrg: UBA, sourceUrl: UBA_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("河川", "rivers", "河川"),
  },
  {
    key: "atWaterworksOsm", file: "at_waterworks_osm.pmtiles", sourceId: "at-waterworks-osm", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 525,
    parts: [
      point("at-waterworks-osm-points-circle", "points", 5, mapGetter("man_made", { water_works: "water_works", water_tower: "water_tower" })),
      point("at-waterworks-osm-areas-circle", "areas", 5, mapGetter("man_made", { water_works: "water_works", water_tower: "water_tower" })),
    ],
    cats: WATERWORKS_CATS,
    title: { props: ["name", "operator"], fallback: l3("供水設施", "Waterworks", "給水施設") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }],
    legendNotes: [l3("OSM 淨水與供水設施 455、水塔 70（面轉代表點）", "OSM waterworks 455 and water towers 70 (polygons as points)", "OSM 浄水・給水施設 455・給水塔 70（面を代表点に変換）"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT_FETCHED_AT, loading: loading("供水設施", "waterworks", "給水施設"),
  },
  // ───────── 災害 ─────────
  {
    key: "atMassMovements", file: "at_mass_movements.pmtiles", sourceId: "at-mass-movements", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 8_640,
    parts: [point("at-mass-movements-circle", "events", 5, mapGetter("type", { "gravity slide or flow": "gravity slide or flow", rockfall: "rockfall", "deep seated rock slope deformation": "deep seated rock slope deformation", "collapse, sinkhole": "collapse, sinkhole", "mass movement (undefined type)": "mass movement (undefined type)" }), { small: true })],
    cats: MASS_CATS,
    title: { props: ["date"], fallback: l3("崩塌事件", "Mass-movement event", "斜面移動の事象") },
    fields: [{ prop: "date", label: l3("日期", "Date", "日付") }, { prop: "event_id", label: l3("事件代碼", "Event ID", "事象コード"), kind: "code" }, ...GD_FIELDS],
    legendNotes: [l3("GeoSphere Austria 崩塌事件目錄 8,640 筆（INSPIRE；滑動流動 5,773、落石 2,223）", "GeoSphere Austria mass-movement event inventory: 8,640 (INSPIRE; slides and flows 5,773, rockfall 2,223)", "GeoSphere Austria 斜面移動事象目録 8,640（INSPIRE。地すべり・流動 5,773、落石 2,223）")],
    popupNotes: [NEAREST], sourceOrg: "GeoSphere Austria — gemrnz（INSPIRE）", sourceUrl: "https://www.geosphere.at/",
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("崩塌事件", "mass movements", "斜面移動"),
  },
  {
    key: "atWlvEvents", file: "at_wlv_events.pmtiles", sourceId: "at-wlv-events", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 36_581,
    parts: [point("at-wlv-events-circle", "events", 5, mapGetter("process", { Wasser: "Wasser", Lawine: "Lawine", Rutschung: "Rutschung", Steinschlag: "Steinschlag" }), { small: true })],
    cats: WLV_CATS,
    title: { props: ["event"], fallback: l3("山區災害事件", "Torrent or avalanche event", "山地災害の事象") },
    fields: [
      { prop: "intensity", label: l3("強度", "Intensity", "強度"), map: WLV_INTENSITY },
      { prop: "valid_from", label: l3("發生日", "Date", "発生日") },
      { prop: "location", label: l3("位置（原文）", "Location (original)", "位置（原文）") },
    ],
    legendNotes: [l3("林業技術局溪流與雪崩防治處（WLV）事件紀錄 36,581 筆：溪流洪水土砂 25,509、雪崩 8,715、地滑 1,742、落石 615；拉遠時只顯示部分點，放大才是全部", "Torrent and Avalanche Control (WLV) event records: 36,581 — torrent floods and sediment 25,509, avalanches 8,715, landslides 1,742, rockfall 615; zoomed out shows a thinned subset, zoom in for all", "渓流・雪崩防止局（WLV）事象記録 36,581：渓流の洪水・土砂 25,509・雪崩 8,715・地すべり 1,742・落石 615。縮小時は一部の点のみ表示")],
    popupNotes: [], sourceOrg: "BMLUK — Wildbach- und Lawinenverbauung（WLV）", sourceUrl: LFRZ_URL,
    license: UNSTATED, fetchedAt: AT_FETCHED_AT, loading: loading("山區災害事件", "torrent and avalanche events", "山地災害の事象"),
  },
  {
    key: "atWienSirens", file: "at_wien_sirens.pmtiles", sourceId: "at-wien-sirens", srcMinzoom: 9, srcMaxzoom: 15, color: "#ef4614", count: 180,
    parts: [point("at-wien-sirens-circle", "sirens", 9, constGetter("siren"))],
    cats: one("siren", ORANGE, "民防警報器", "Civil-protection siren", "防災サイレン"),
    title: { props: ["name"], fallback: l3("警報器", "Siren", "サイレン") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("維也納民防警報器 180 座；放大後顯示", "Vienna civil-protection sirens: 180; shown when zoomed in", "ウィーンの防災サイレン 180。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: WIEN, sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納警報器", "Vienna sirens", "ウィーンのサイレン"),
  },
  // ───────── 觀光、通訊、氣象 ─────────
  {
    key: "atMountainHuts", file: "at_mountain_huts.pmtiles", sourceId: "at-mountain-huts", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 449,
    parts: [point("at-mountain-huts-circle", "huts", 5, mapGetter("category", { "Schutzhütte": "Schutzhütte", Biwakschachtel: "Biwakschachtel" }))],
    cats: HUT_CATS,
    title: { props: ["name"], fallback: l3("山屋", "Mountain hut", "山小屋") },
    fields: [
      { prop: "operator", label: l3("管理團體", "Operator", "運営団体") },
      { prop: "altitude_m", label: l3("海拔", "Altitude", "標高"), kind: "num", unit: "m" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("BEV DLM 山屋 405、避難小屋 44（阿爾卑斯協會、自然之友等提供）", "BEV DLM: 405 mountain huts and 44 bivouac shelters (supplied by the Alpine clubs)", "BEV DLM：山小屋 405・避難小屋 44（山岳会などの提供）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("山屋", "mountain huts", "山小屋"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atAerialways", file: "at_aerialways.pmtiles", sourceId: "at-aerialways", srcMinzoom: 7, srcMaxzoom: 14, color: "#d749c7", count: 2_346,
    parts: [line("at-aerialways-line", "lines", 7, mapGetter("category", { Kabinenumlaufseilbahn: "Kabinenumlaufseilbahn", Personenseilbahn: "Personenseilbahn", Sessellift: "Sessellift", Schlepplift: "Schlepplift", "Schrägaufzug": "Schrägaufzug", Seilrutsche: "Seilrutsche" }), { lineWidth: lineWidthByCatValues(AERIAL_CATS, { gondola: [1.2, 2], aerial: [1.2, 2], chair: [1, 1.8], drag: [0.7, 1.3], incline: [0.8, 1.4], zipline: [0.6, 1.1] }) })],
    cats: AERIAL_CATS,
    title: { props: ["name"], fallback: l3("纜車", "Aerial lift", "索道") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BEV DLM 纜車與滑雪纜索 2,346 條（拖牽 1,075、吊椅 698、廂型 363）；放大後顯示", "BEV DLM aerial lifts: 2,346 (drag lifts 1,075, chairlifts 698, gondolas 363); shown when zoomed in", "BEV DLM 索道 2,346（Tバー 1,075・チェア 698・ゴンドラ 363）。拡大時に表示")],
    popupNotes: [], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("纜車", "aerial lifts", "索道"),
  },
  {
    key: "atTransmitters", file: "at_transmitters.pmtiles", sourceId: "at-transmitters", srcMinzoom: 5, srcMaxzoom: 14, color: "#978fff", count: 6_696,
    parts: [point("at-transmitters-circle", "sites", 5, constGetter("tx"), { small: true })],
    cats: one("tx", VIOLET, "發射站、通訊塔", "Transmitter or mast", "送信所・通信塔"),
    title: { props: ["name"], fallback: l3("發射站", "Transmitter", "送信所") },
    fields: [...GD_FIELDS],
    legendNotes: [l3("BEV DLM 發射站與通訊塔 6,696 處（未分業者與用途）", "BEV DLM transmitters and masts: 6,696 (operator and use not recorded)", "BEV DLM 送信所・通信塔 6,696（事業者・用途の記録なし）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("發射站", "transmitters", "送信所"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atWeatherStations", file: "at_weather_stations.pmtiles", sourceId: "at-weather-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 285,
    parts: [point("at-weather-stations-circle", "stations", 5, constGetter("tawes"))],
    cats: one("tawes", CYAN, "自動氣象站（TAWES）", "Automatic weather station (TAWES)", "自動気象観測所（TAWES）"),
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [
      { prop: "station_id", label: l3("站號", "Station ID", "観測所番号"), kind: "code" },
      { prop: "altitude_m", label: l3("海拔", "Altitude", "標高"), kind: "num", unit: "m" },
      { prop: "valid_from", label: l3("啟用日", "In service since", "運用開始日") },
      { prop: "state", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）") },
    ],
    legendNotes: [l3("GeoSphere Austria TAWES 自動氣象站 285 站（站網 metadata，不含即時觀測值）", "GeoSphere Austria TAWES automatic weather stations: 285 (network metadata; no live readings)", "GeoSphere Austria TAWES 自動気象観測所 285（観測網メタデータ、リアルタイム値なし）")],
    popupNotes: [], sourceOrg: "GeoSphere Austria — Data Hub（TAWES）", sourceUrl: "https://data.hub.geosphere.at/",
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  },
  // ───────── 自然保育 ─────────
  {
    key: "atProtectedAreas", file: "at_protected_areas.pmtiles", sourceId: "at-protected-areas", srcMinzoom: 5, srcMaxzoom: 13, color: "#0c9743", count: 1_142,
    parts: [
      fill("at-protected-areas-lsg-fill", "landscape", 5, constGetter("lsg")),
      fill("at-protected-areas-nap-fill", "nature_parks", 5, constGetter("nap")),
      fill("at-protected-areas-bp-fill", "biosphere", 5, constGetter("bp")),
      fill("at-protected-areas-natura-fill", "natura2000", 5, constGetter("natura")),
      fill("at-protected-areas-np-fill", "national_parks", 5, constGetter("np")),
      fill("at-protected-areas-nsg-fill", "nature_reserves", 5, constGetter("nsg")),
    ],
    cats: PA_CATS, defaultCats: ["np", "nsg", "natura"],
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護地域") },
    fields: [
      { prop: "category", label: l3("類別", "Category", "区分"), map: PA_CODE },
      { prop: "iucn", label: l3("IUCN 類別", "IUCN category", "IUCN カテゴリー"), kind: "code" },
      { prop: "law_year", label: l3("公告年", "Designated", "指定年"), kind: "year" },
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", unit: "ha" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("環境署保護區 2025：國家公園 29、自然保護區 499、Natura 2000 275、景觀保護區 277、自然公園 52、生物圈保留區 10；預設不開景觀、自然公園與生物圈", "Umweltbundesamt protected areas 2025: national parks 29, nature reserves 499, Natura 2000 275, landscape protection 277, nature parks 52, biosphere reserves 10; landscape, nature-park and biosphere areas are off by default", "環境庁保護地域 2025：国立公園 29・自然保護区 499・Natura 2000 275・景観保護 277・自然公園 52・生物圏保存地域 10。景観・自然公園・生物圏は既定で非表示")],
    popupNotes: [], sourceOrg: UBA_SG, sourceUrl: UBA_SG_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.5, loading: loading("保護區", "protected areas", "保護地域"),
  },
  {
    key: "atRamsar", file: "at_ramsar.pmtiles", sourceId: "at-ramsar", srcMinzoom: 5, srcMaxzoom: 13, color: "#00b6a6", count: 24,
    parts: [fill("at-ramsar-fill", "sites", 5, constGetter("ramsar"), { lowZoomHalo: { maxzoom: 9 } })],
    cats: one("ramsar", TEAL, "Ramsar 濕地", "Ramsar wetland", "ラムサール条約湿地"),
    title: { props: ["name"], fallback: l3("Ramsar 濕地", "Ramsar site", "ラムサール条約湿地") },
    fields: [{ prop: "law_year", label: l3("登錄年", "Listed", "登録年"), kind: "year" }, { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", unit: "ha" }, ...GD_FIELDS],
    legendNotes: [l3("環境署保護區 2025：Ramsar 濕地 24 處", "Umweltbundesamt protected areas 2025: 24 Ramsar sites", "環境庁保護地域 2025：ラムサール条約湿地 24")],
    popupNotes: [], sourceOrg: UBA_SG, sourceUrl: UBA_SG_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("Ramsar 濕地", "Ramsar sites", "ラムサール条約湿地"),
  },
  {
    key: "atBannwald", file: "at_bannwald.pmtiles", sourceId: "at-bannwald", srcMinzoom: 6, srcMaxzoom: 14, color: "#0c9743", count: 799,
    parts: [fill("at-bannwald-fill", "areas", 6, constGetter("bannwald"), { lowZoomHalo: { maxzoom: 10 } })],
    cats: one("bannwald", GREEN, "保安林（Bannwald）", "Protection forest (Bannwald)", "保安林（Bannwald）"),
    title: { props: ["name"], fallback: l3("保安林", "Protection forest", "保安林") },
    fields: [
      { prop: "decision", label: l3("公告文號", "Decision no.", "告示番号"), kind: "code" },
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", digits: 1, unit: "ha" },
      { prop: "bezirk", label: l3("政治區（Bezirk）", "Political district", "郡（ベツィルク）") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("聯邦森林研究中心（BFW）保安林 799 塊（7 邦，維也納、布爾根蘭無）", "BFW protection forests (Bannwald): 799 polygons in 7 states (none in Vienna or Burgenland)", "BFW 保安林 799（7 州。ウィーンとブルゲンラントはなし）")],
    popupNotes: [], sourceOrg: "BMLUK／BFW — Bannwald（i000505）", sourceUrl: LFRZ_URL,
    license: UNSTATED, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("保安林", "protection forests", "保安林"),
  },
  {
    key: "atNaturalMonuments", file: "at_natural_monuments.pmtiles", sourceId: "at-natural-monuments", srcMinzoom: 9, srcMaxzoom: 14, color: "#0c9743", count: 4_287,
    parts: [fill("at-natural-monuments-fill", "areas", 9, mapGetter("category", { Naturdenkmal: "Naturdenkmal", "Geschützter Landschaftsteil": "Geschützter Landschaftsteil", "UNESCO Welterbe": "UNESCO Welterbe" }), { lowZoomHalo: { maxzoom: 12 } })],
    cats: MONUMENT_CATS,
    title: { props: ["name"], fallback: l3("自然紀念物", "Natural monument", "天然記念物") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 自然紀念物 3,945（樹木 2,973 等）、受保護景觀元素 326、UNESCO 世界遺產範圍 16；放大後顯示", "BEV DLM natural monuments 3,945 (2,973 trees etc.), protected landscape features 326, UNESCO World Heritage areas 16; shown when zoomed in", "BEV DLM 天然記念物 3,945（樹木 2,973 など）・保護景観要素 326・ユネスコ世界遺産の範囲 16。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.7, loading: loading("自然紀念物", "natural monuments", "天然記念物"),
  },
  // ───────── 教育、醫療、治安 ─────────
  {
    key: "atSchools", file: "at_schools.pmtiles", sourceId: "at-schools", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 5_752,
    parts: [point("at-schools-circle", "schools", 5, mapGetter("type", SCHOOL_MAP), { small: true })],
    cats: SCHOOL_CATS, otherLabel: l3("其他（章程學校、護理學校等）", "Other (statute schools, nursing schools…)", "その他（認可私立校・看護学校など）"),
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      { prop: "type", label: l3("學校類型代碼", "School type code", "学校種別コード"), kind: "code" },
      { prop: "provider", label: l3("設立", "Provider", "設置者"), map: { "öffentl.": l3("公立", "Public", "公立"), privat: l3("私立", "Private", "私立") } },
      { prop: "school_id", label: l3("學校代碼（SKZ）", "School code (SKZ)", "学校コード（SKZ）"), kind: "code" },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("Statistik Austria 學校 5,752 所（2024/25 學年）：小學 2,939、中學 1,116、文理中學 350；大專院校不在內", "Statistik Austria schools: 5,752 (2024/25) — primary 2,939, lower secondary 1,116, academic secondary 350; higher education not included", "Statistik Austria 学校 5,752（2024/25 年度）：小学校 2,939・中学校 1,116・ギムナジウム 350。大学は含まない")],
    popupNotes: [NEAREST], sourceOrg: "Statistik Austria — Schulen 2024/25", sourceUrl: STAT_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "atWienKindergartens", file: "at_wien_kindergartens.pmtiles", sourceId: "at-wien-kindergartens", srcMinzoom: 10, srcMaxzoom: 15, color: "#00daff", count: 1_548,
    parts: [point("at-wien-kindergartens-circle", "sites", 10, mapGetter("sector", { "Öffentlich": "Öffentlich", Privat: "Privat" }))],
    cats: KG_CATS,
    title: { props: ["name"], fallback: l3("幼兒園", "Kindergarten", "幼稚園") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }],
    legendNotes: [l3("維也納幼兒園與托育 1,548 處（公立 392、私立 1,156）；放大後顯示", "Vienna kindergartens and childcare: 1,548 (public 392, private 1,156); shown when zoomed in", "ウィーンの幼稚園・保育施設 1,548（公立 392・私立 1,156）。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: WIEN, sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納幼兒園", "Vienna kindergartens", "ウィーンの幼稚園"),
  },
  {
    key: "atHealthFacilities", file: "at_health_facilities.pmtiles", sourceId: "at-health-facilities", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 2_760,
    parts: [
      point("at-health-facilities-medical-circle", "medical", 5, mapGetter("type", HEALTH_MAP)),
      point("at-health-facilities-pharmacies-circle", "pharmacies", 5, constGetter("pharmacy"), { small: true }),
    ],
    cats: HEALTH_CATS,
    title: { props: ["name"], fallback: l3("醫療院所", "Health facility", "医療施設") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 醫院與門診 1,254（急性醫院 185）、藥局 1,506（衛生部、藥師公會提供）", "BEV DLM hospitals and clinics: 1,254 (185 acute-care hospitals) and 1,506 pharmacies (supplied by the health ministry and the chamber of pharmacists)", "BEV DLM 病院・外来 1,254（急性期病院 185）と薬局 1,506（保健省・薬剤師会の提供）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("醫療院所", "health facilities", "医療施設"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atFireStations", file: "at_fire_stations.pmtiles", sourceId: "at-fire-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 5_606,
    parts: [
      point("at-fire-stations-fire-circle", "fire", 5, mapGetter("type", FIRE_MAP), { small: true }),
      point("at-fire-stations-rescue-circle", "rescue", 5, constGetter("rescue"), { small: true }),
    ],
    cats: FIRE_CATS,
    title: { props: ["name"], fallback: l3("消防與救護", "Fire and ambulance", "消防・救急") },
    fields: [{ prop: "operator", label: l3("救護組織", "Ambulance operator", "救急の運営団体") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 消防隊 5,067（義勇消防 4,686）、救護站 539（紅十字會 451）", "BEV DLM fire brigades: 5,067 (volunteer 4,686) and 539 ambulance stations (Red Cross 451)", "BEV DLM 消防 5,067（志願消防 4,686）と救急ステーション 539（赤十字 451）")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("消防與救護", "fire and ambulance stations", "消防・救急"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atPolice", file: "at_police.pmtiles", sourceId: "at-police", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 924,
    parts: [point("at-police-circle", "stations", 5, mapGetter("type", POLICE_MAP))],
    cats: POLICE_CATS,
    title: { props: ["name"], fallback: l3("警察機關", "Police office", "警察機関") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") },
      { prop: "wheelchair", label: l3("無障礙", "Wheelchair accessible", "バリアフリー"), map: YES_NO },
      { prop: "parking", label: l3("附停車位", "Parking", "駐車場"), map: YES_NO },
      { prop: "bezirk", label: l3("政治區（Bezirk）", "Political district", "郡（ベツィルク）") },
      ...GD_FIELDS,
    ],
    legendNotes: [l3("內政部警察機關 924 處（2026-11-11）：分駐所 757、高速公路與交通警察 49、指揮部 112、邊境警察 6", "Ministry of the Interior police offices: 924 (2026-11-11) — stations 757, motorway and traffic police 49, commands 112, border police 6", "内務省の警察機関 924（2026-11-11）：警察署 757・高速道路と交通警察 49・本部 112・国境警察 6")],
    popupNotes: [NEAREST], sourceOrg: "Bundesministerium für Inneres — Polizeidienststellen", sourceUrl: "https://www.data.gv.at/",
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("警察機關", "police offices", "警察機関"),
  },
  // ───────── 文化、運動、殯葬、公共設施 ─────────
  {
    key: "atReligiousSites", file: "at_religious_sites.pmtiles", sourceId: "at-religious-sites", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 18_338,
    parts: [point("at-religious-sites-circle", "sites", 5, mapGetter("type", RELIGIOUS_MAP), { small: true })],
    cats: RELIGIOUS_CATS, otherLabel: l3("其他宗教聚會所", "Other places of worship", "その他の礼拝所"),
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 宗教建物 18,338 處：小禮拜堂 13,022、教堂 4,916、修院教堂 175；拉遠時只顯示部分點，放大才是全部", "BEV DLM religious buildings: 18,338 — chapels 13,022, churches 4,916, monastery and abbey churches 175; zoomed out shows a thinned subset, zoom in for all", "BEV DLM 宗教建物 18,338：礼拝堂 13,022・教会 4,916・修道院教会 175。縮小時は一部の点のみ表示")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("宗教場所", "places of worship", "宗教施設"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atCastlesHeritage", file: "at_castles_heritage.pmtiles", sourceId: "at-castles-heritage", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 2_053,
    parts: [point("at-castles-heritage-circle", "sites", 5, mapGetter("category", { "Burg, Schloss": "Burg, Schloss", Ruine: "Ruine", "Turm, Warte": "Turm, Warte" }))],
    cats: CASTLE_CATS,
    title: { props: ["name"], fallback: l3("城堡、遺跡", "Castle or ruin", "城・遺跡") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 城堡宮殿 1,321、遺跡 406、塔與瞭望塔 326", "BEV DLM: 1,321 castles and palaces, 406 ruins, 326 towers and lookouts", "BEV DLM：城・宮殿 1,321・遺跡 406・塔と見張り台 326")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("城堡與遺跡", "castles and ruins", "城・遺跡"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atWienCulture", file: "at_wien_culture.pmtiles", sourceId: "at-wien-culture", srcMinzoom: 9, srcMaxzoom: 15, color: "#d749c7", count: 177,
    parts: [
      point("at-wien-culture-museums-circle", "museums", 9, constGetter("museum")),
      point("at-wien-culture-libraries-circle", "libraries", 9, constGetter("library")),
    ],
    cats: [
      idc("museum", MAGENTA, "博物館", "Museum", "博物館", { parts: ["at-wien-culture-museums-circle"] }),
      idc("library", BLUE, "市立圖書館", "Public library", "市立図書館", { parts: ["at-wien-culture-libraries-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("博物館、圖書館", "Museum or library", "博物館・図書館") },
    fields: [{ prop: "address", label: l3("地址", "Address", "住所") }, { prop: "website", label: l3("網站", "Website", "ウェブサイト") }],
    legendNotes: [l3("維也納博物館 140、市立圖書館 37；放大後顯示", "Vienna: 140 museums and 37 public libraries; shown when zoomed in", "ウィーン：博物館 140・市立図書館 37。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: WIEN, sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納博物館與圖書館", "Vienna museums and libraries", "ウィーンの博物館・図書館"),
  },
  {
    key: "atSportsLeisure", file: "at_sports_leisure.pmtiles", sourceId: "at-sports-leisure", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 21_681,
    parts: [
      point("at-sports-leisure-sports-circle", "sports", 8, mapGetter("category", SPORT_MAP), { small: true }),
      point("at-sports-leisure-baths-circle", "baths", 5, mapGetter("category", SPORT_MAP)),
      point("at-sports-leisure-parks-circle", "parks_zoos", 5, mapGetter("category", SPORT_MAP)),
      point("at-sports-leisure-camping-circle", "camping", 5, mapGetter("category", SPORT_MAP)),
    ],
    cats: SPORT_CATS, defaultCats: ["stadium", "golf", "bath", "zoo", "camping"],
    title: { props: ["name"], fallback: l3("運動休閒", "Sports and leisure", "スポーツ・レジャー") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 運動場與設施 18,622（放大後顯示）、游泳池浴場 1,316、公園與動物園 1,234、露營場 509；預設不開一般運動場、公園與文化場所", "BEV DLM sports grounds and facilities 18,622 (when zoomed in), pools and lidos 1,316, parks and zoos 1,234, campsites 509; ordinary sports grounds, parks and cultural sites are off by default", "BEV DLM 運動場・施設 18,622（拡大時に表示）・プールと水浴場 1,316・公園と動物園 1,234・キャンプ場 509。一般の運動場・公園・文化施設は既定で非表示")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("運動休閒", "sports and leisure", "スポーツ・レジャー"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atCemeteries", file: "at_cemeteries.pmtiles", sourceId: "at-cemeteries", srcMinzoom: 5, srcMaxzoom: 14, color: "#94a3b8", count: 7_426,
    parts: [
      point("at-cemeteries-circle", "cemeteries", 5, mapGetter("type", CEM_MAP), { small: true }),
      fill("at-cemeteries-area-fill", "areas", 11, constGetter("area"), { fillOpacity: 0.5 }),
    ],
    cats: CEM_CATS,
    title: { props: ["name"], fallback: l3("墓園", "Cemetery", "墓地") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") }, ...GD_FIELDS],
    legendNotes: [l3("BEV DLM 墓園 3,713 處（點；歷史墓園 148、森林墓園 33），放大後另畫墓園範圍", "BEV DLM cemeteries: 3,713 (points; 148 historic, 33 woodland); cemetery outlines when zoomed in", "BEV DLM 墓地 3,713（点。歴史的墓地 148・樹林墓地 33）。拡大時は範囲も表示")],
    popupNotes: [NEAREST], sourceOrg: BEV, sourceUrl: BEV_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, opacity: 0.6, loading: loading("墓園", "cemeteries", "墓地"), sourceNotes: [DLM_NOTE],
  },
  {
    key: "atWienPublicAmenities", file: "at_wien_public_amenities.pmtiles", sourceId: "at-wien-public-amenities", srcMinzoom: 10, srcMaxzoom: 15, color: "#00daff", count: 3_370,
    parts: [
      point("at-wien-public-amenities-water-circle", "drinking_water", 11, constGetter("water"), { small: true }),
      point("at-wien-public-amenities-toilets-circle", "toilets", 10, constGetter("toilet")),
      point("at-wien-public-amenities-playgrounds-circle", "playgrounds", 10, constGetter("playground")),
    ],
    cats: [
      idc("water", CYAN, "飲水機、噴泉（放大後顯示）", "Drinking fountain (when zoomed in)", "水飲み場・噴水（拡大時に表示）", { parts: ["at-wien-public-amenities-water-circle"] }),
      idc("toilet", AMBER, "公共廁所", "Public toilet", "公衆トイレ", { parts: ["at-wien-public-amenities-toilets-circle"] }),
      idc("playground", MAGENTA, "遊戲場", "Playground", "遊び場", { parts: ["at-wien-public-amenities-playgrounds-circle"] }),
    ],
    title: { props: ["name", "street"], fallback: l3("公共設施", "Public amenity", "公共施設") },
    fields: [
      { prop: "type", label: l3("類型（原文）", "Type (original)", "種別（原文）") },
      { prop: "street", label: l3("位置", "Location", "場所") },
      { prop: "opening_hours", label: l3("開放時間", "Opening hours", "利用時間") },
      { prop: "equipment", label: l3("遊具", "Equipment", "遊具") },
    ],
    legendNotes: [l3("維也納飲水機與噴泉 2,323、公共廁所 273、遊戲場 774；放大後顯示", "Vienna: 2,323 drinking fountains, 273 public toilets, 774 playgrounds; shown when zoomed in", "ウィーン：水飲み場・噴水 2,323・公衆トイレ 273・遊び場 774。拡大時に表示"), WIEN_ONLY],
    popupNotes: [], sourceOrg: WIEN, sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納公共設施", "Vienna public amenities", "ウィーンの公共施設"),
  },
  {
    key: "atWienWaste", file: "at_wien_waste.pmtiles", sourceId: "at-wien-waste", srcMinzoom: 9, srcMaxzoom: 15, color: "#0c9743", count: 4_349,
    parts: [
      point("at-wien-waste-collection-circle", "collection_points", 11, constGetter("collection"), { small: true }),
      point("at-wien-waste-problem-circle", "problem_waste", 9, constGetter("problem")),
    ],
    cats: [
      idc("collection", GREEN, "資源回收點（放大後顯示）", "Recycling point (when zoomed in)", "資源回収拠点（拡大時に表示）", { parts: ["at-wien-waste-collection-circle"] }),
      idc("problem", ORANGE, "有害廢棄物收集站", "Hazardous-waste collection", "有害廃棄物の回収拠点", { parts: ["at-wien-waste-problem-circle"], radius: 5 }),
    ],
    title: { props: ["street", "address"], fallback: l3("回收點", "Recycling point", "回収拠点") },
    fields: [
      { prop: "fractions", label: l3("回收類別（原文）", "Fractions (original)", "回収品目（原文）") },
      { prop: "address", label: l3("地址", "Address", "住所") },
      { prop: "opening_hours", label: l3("開放時間", "Opening hours", "受付時間") },
    ],
    legendNotes: [l3("維也納（MA 48）資源回收點 4,330、有害廢棄物收集站 19", "Vienna (MA 48): 4,330 recycling points and 19 hazardous-waste collection sites", "ウィーン（MA 48）：資源回収拠点 4,330・有害廃棄物回収拠点 19"), WIEN_ONLY],
    popupNotes: [], sourceOrg: "Stadt Wien — data.wien.gv.at（MA 48）", sourceUrl: WIEN_URL,
    license: CCBY4, fetchedAt: AT_FETCHED_AT, loading: loading("維也納回收點", "Vienna recycling points", "ウィーンの回収拠点"),
  },
  ...AT_FILL_SPECS, // 補洞（2026-12-16）
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const atCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const AT_SPEC_BY_KEY: Readonly<Record<AtDataKey, AtLayerSpec>> = Object.fromEntries(AT_DATA_SPECS.map((s) => [s.key, s])) as Record<AtDataKey, AtLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 奧地利各層來源表；sourceInfo.ts 展開進國家包。 */
export const AT_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(AT_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
