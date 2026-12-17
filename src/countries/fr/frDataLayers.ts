/**
 * 法國第 0–6 波（2026-12-05）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：本土＋科西嘉＋5 個海外省（瓜地洛普 971、馬丁尼克 972、法屬圭亞那 973、留尼旺 974、馬約特 976），18 大區、101 省（IGN ADMIN EXPRESS COG 2026）。
 * 省歸屬一律以省界面空間判定（`dep_method`＝within／nearest）；聖皮耶與密克隆、聖馬丁等海外集體不在範圍。
 * 授權：Licence Ouverte 與 ODbL 來源分開成層（使用者 2026-12-05 §6 第 2 題選甲），ODbL 層圖例寫「© 來源，ODbL」。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/france_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（法文），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID, lineWidthByCatValues } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { FrDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { FR_FILL_SPECS } from "./frFillSpecs";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface FrLayerSpec extends PhLayerSpec<FrDataKey> {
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
/** 比值分級（省層沒有密度欄，用 population ÷ area_km2 即時算；任一非數值或面積 ≤0＝nodata）。 */
const ratioBandGetter = (num: string, den: string, breaks: readonly number[], ids: readonly string[]): PhCatGetter => {
  const v = ["/", ["to-number", ["get", num]], ["to-number", ["get", den]]];
  const expr: unknown[] = ["case",
    ["any", ["!=", ["typeof", ["get", num]], "number"], ["!=", ["typeof", ["get", den]], "number"], ["<=", ["to-number", ["get", den]], 0]], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], ids[i]!));
  expr.push(ids[breaks.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const n = p[num], d = p[den];
      if (typeof n !== "number" || typeof d !== "number" || !(d > 0)) return "nodata";
      const x = n / d;
      const i = breaks.findIndex((b) => x < b);
      return ids[i < 0 ? breaks.length : i]!;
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
const loading = (zh: string, en: string, ja: string) => l3(`法國${zh}載入中`, `Loading France ${en}`, `フランスの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [cat(id, [id], color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同瑞士、盧森堡規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const FR_FETCHED_AT = "2026-12-05";
export const FR_SCOPE_NOTE = l3(
  "範圍：法國本土、科西嘉與 5 個海外省（瓜地洛普、馬丁尼克、法屬圭亞那、留尼旺、馬約特），18 大區、101 省；聖皮耶與密克隆等海外集體不在範圍",
  "Scope: metropolitan France, Corsica and the 5 overseas departments (Guadeloupe, Martinique, French Guiana, Réunion, Mayotte) — 18 regions, 101 departments; overseas collectivities such as Saint-Pierre-et-Miquelon are excluded",
  "範囲：フランス本土・コルシカ・海外県 5（グアドループ、マルティニーク、仏領ギアナ、レユニオン、マヨット）、18 地域圏・101 県。サンピエール島・ミクロン島など海外準県は対象外",
);
export const FR_NOT_COVERED_COLOR = "#6b7280";
const LO2_L = l3("Licence Ouverte 2.0（Etalab，可商用，須標出處）", "Licence Ouverte 2.0 (Etalab; commercial use allowed, attribution required)", "Licence Ouverte 2.0（Etalab、商用可・出典表示必須）");
const LO1_L = l3("Licence Ouverte 1.0（Etalab，可商用，須標出處）", "Licence Ouverte 1.0 (Etalab; commercial use allowed, attribution required)", "Licence Ouverte 1.0（Etalab、商用可・出典表示必須）");
const ODBL_SNCF_L = l3("© SNCF Réseau，ODbL 1.0（相同方式分享）", "© SNCF Réseau, ODbL 1.0 (share-alike)", "© SNCF Réseau、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const GEORISQUES_NOTE = l3("Géorisques 網站頁尾聲明 Licence Ouverte 2.0，不是逐資料集的授權欄", "Géorisques states Licence Ouverte 2.0 in its site footer, not per dataset", "Géorisques はサイトのフッターで Licence Ouverte 2.0 を表示（データセットごとの表示ではない）");
const IGN = "IGN — BD TOPO®（Géoplateforme）";
const IGN_URL = "https://geoservices.ign.fr/bdtopo";
const INPN = "PatriNat（OFB／MNHN）— INPN（Géoplateforme）";
const INPN_URL = "https://inpn.mnhn.fr/";
const GEORISQUES = "BRGM／Ministère de la Transition écologique — Géorisques";
const GEORISQUES_URL = "https://www.georisques.gouv.fr/";
const AREA_NOTE = l3("BD TOPO 的面轉成代表點（落在面內）", "BD TOPO polygons converted to a representative point inside each polygon", "BD TOPO の面を代表点（面の内側）に変換");

const DEP_FIELDS: readonly PhField[] = [
  { prop: "dep_name", label: l3("省（Département）", "Department", "県（デパルトマン）") },
  { prop: "reg_name", label: l3("大區（Région）", "Region", "地域圏（レジオン）"), unlessSameAs: "dep_name" },
];
const NEAREST: PhNote = { text: l3("點落在省界外（海岸、邊界），省取最近者", "Feature lies outside department polygons (coast or border); nearest used", "県境の外（海岸・国境）にあり、最寄りの県を採用"), when: (p) => str(p.dep_method) === "nearest" };
const STATE_MAP: Record<string, L3> = {
  "En service": l3("使用中", "In service", "使用中"), "Non exploité": l3("停用", "Not in use", "休止"),
  "En construction": l3("興建中", "Under construction", "建設中"), "En projet": l3("規劃中", "Planned", "計画中"),
};
const STATE: PhField = { prop: "state", label: l3("狀態", "Status", "状態"), map: STATE_MAP };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界", "National boundary", "国境", { parts: ["fr-admin-country-line"] }),
  cat("region", ["region"], "#94a3b8", "大區界（Région 18）", "Region boundary (18)", "地域圏境界（18）", { parts: ["fr-admin-region-line"] }),
  cat("departement", ["departement"], "#64748b", "省界（Département 101，放大後顯示）", "Department boundary (101, shown when zoomed in)", "県境界（101、拡大時に表示）", { parts: ["fr-admin-departement-line", "fr-admin-departement-fill"] }),
  cat("commune", ["commune"], "#475569", "市鎮界（Commune 34,875，放大後顯示）", "Commune boundary (34,875, shown when zoomed in)", "コミューン境界（34,875、拡大時に表示）", { parts: ["fr-admin-commune-line", "fr-admin-commune-fill"] }),
];
export const FR_DENSITY_BREAKS = [20, 50, 150, 500, 2000] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<20 人／km²", "<20 /km²", "<20 人／km²"),
  idc("p1", POP_COLORS[1], "20–49", "20–49", "20–49"),
  idc("p2", POP_COLORS[2], "50–149", "50–149", "50–149"),
  idc("p3", POP_COLORS[3], "150–499", "150–499", "150–499"),
  idc("p4", POP_COLORS[4], "500–1,999", "500–1,999", "500–1,999"),
  idc("p5", POP_COLORS[5], "≥2,000", "≥2,000", "≥2,000"),
  idc("nodata", FR_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const DENSITY_BANDS = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;

// ═════════════════════════ 交通 ═════════════════════════

const SNCF_CATS: readonly PhCat[] = [
  idc("both", ORANGE, "客貨運站", "Passenger & freight", "旅客・貨物駅"),
  idc("passenger", BLUE, "客運站", "Passenger", "旅客駅"),
  idc("freight", AMBER, "貨運站", "Freight only", "貨物駅"),
  idc("none", GREY, "無客貨業務（號誌站、停用站等）", "No passenger or freight service (signal posts, closed stations…)", "旅客・貨物扱いなし（信号場・廃駅など）"),
];
const RAIL_CATS: readonly PhCat[] = [
  cat("lgv", ["LGV"], ORANGE, "高速鐵路（LGV）", "High-speed line (LGV)", "高速新線（LGV）"),
  cat("main", ["Voie ferrée principale"], BLUE, "主線", "Main line", "本線"),
  cat("service", ["Voie de service"], GREY, "側線、場站線", "Service track", "側線・構内線"),
  cat("urban", ["Tramway", "Métro"], CYAN, "電車、地鐵", "Tram, metro", "路面電車・地下鉄"),
  cat("funicular", ["Funiculaire ou crémaillère"], MAGENTA, "纜索、齒軌鐵路", "Funicular, rack railway", "ケーブルカー・ラック式鉄道"),
  cat("unspecified", ["Sans objet"], VIOLET, "未分類（來源寫 Sans objet）", "Unclassified (source: Sans objet)", "未分類（出典：Sans objet）"),
];
const AIRPORT_CATS: readonly PhCat[] = [
  cat("intl", ["Internationale"], ORANGE, "國際機場", "International", "国際空港", { radius: 7 }),
  cat("national", ["Nationale"], BLUE, "國內機場", "National", "国内空港", { radius: 5 }),
  cat("other", ["Autre"], GREY, "其他（小型機場、直升機場等）", "Other (small aerodromes, heliports…)", "その他（小型飛行場・ヘリポートなど）", { radius: 3 }),
];
const AIRPORT_NATURE: Record<string, L3> = {
  "Aérodrome": l3("機場", "Aerodrome", "飛行場"), "Héliport": l3("直升機場", "Heliport", "ヘリポート"),
  "Altiport": l3("高山機場", "Altiport", "山岳飛行場"), "Hydrobase": l3("水上機場", "Seaplane base", "水上機基地"),
};
const PORT_DETAIL: Record<string, L3> = {
  "Port de plaisance": l3("遊艇港", "Marina", "マリーナ"), "Halte fluviale": l3("河川停靠點", "River halt", "河川係留地"),
  "Dégrad": l3("河岸碼頭（Dégrad）", "Riverside landing (dégrad)", "河岸の船着き場（Dégrad）"), "Port de commerce": l3("商港", "Commercial port", "商港"),
  "Bassin": l3("港池", "Basin", "船だまり"), "Port de pêche": l3("漁港", "Fishing port", "漁港"),
};
const PORT_CATS: readonly PhCat[] = [
  cat("commerce", ["Port de commerce"], ORANGE, "商港", "Commercial port", "商港", { parts: ["fr-ports-ports-circle"], radius: 6 }),
  cat("fishing", ["Port de pêche"], CYAN, "漁港", "Fishing port", "漁港", { parts: ["fr-ports-ports-circle"] }),
  cat("marina", ["Port de plaisance"], BLUE, "遊艇港", "Marina", "マリーナ", { parts: ["fr-ports-ports-circle"] }),
  cat("river", ["Halte fluviale", "Dégrad", "Bassin"], TEAL, "河港、停靠點、港池", "River port, halt, basin", "河港・係留地・船だまり", { parts: ["fr-ports-ports-circle"] }),
  cat("lighthouse", ["Phare"], AMBER, "燈塔", "Lighthouse", "灯台", { parts: ["fr-ports-lighthouses-circle"] }),
];
const ROAD_CLASS_MAP: Readonly<Record<string, string>> = {
  "Autoroute": "autoroute", "Autoroute/Route nommée": "autoroute",
  "Nationale": "nationale", "Nationale/Route nommée": "nationale", "Départementale/Nationale": "nationale",
  "Départementale": "departementale", "Départementale/Route nommée": "departementale",
};
const ROAD_CATS: readonly PhCat[] = [
  idc("autoroute", ORANGE, "高速公路", "Motorway (autoroute)", "高速道路（オートルート）"),
  idc("nationale", AMBER, "國道", "National road", "国道"),
  idc("departementale", BLUE, "省道", "Departmental road", "県道"),
  idc("other", GREY, "其他（市鎮聯合道路、具名道路）", "Other (intercommunal or named roads)", "その他（広域連合道路・名称付き道路）"),
];
const ROAD_NATURE: Record<string, L3> = {
  "Type autoroutier": l3("高速公路型", "Motorway-type", "高速道路型"), "Route à 2 chaussées": l3("雙向分隔道路", "Dual carriageway", "中央分離帯付き道路"),
  "Route à 1 chaussée": l3("單一車道路", "Single carriageway", "非分離道路"), "Bretelle": l3("匝道", "Slip road", "ランプ"),
  "Rond-point": l3("圓環", "Roundabout", "ラウンドアバウト"),
};
const ACCIDENT_CATS: readonly PhCat[] = [
  idc("fatal", ORANGE, "有人死亡", "Fatal", "死亡事故", { radius: 5 }),
  idc("hospitalised", AMBER, "有人住院", "Hospitalised", "入院を伴う事故", { radius: 3.5 }),
  idc("light", BLUE, "輕傷", "Slight injury", "軽傷", { radius: 2.5 }),
];
const LIGHT_MAP: Record<string, L3> = {
  "1": l3("白天", "Daylight", "昼間"), "2": l3("黃昏或清晨", "Dusk or dawn", "薄暮・夜明け"), "3": l3("夜間、無路燈", "Night, no street lighting", "夜間・街灯なし"),
  "4": l3("夜間、路燈未亮", "Night, lighting off", "夜間・街灯消灯"), "5": l3("夜間、路燈亮", "Night, lighting on", "夜間・街灯点灯"),
};

// ═════════════════════════ 能源 ═════════════════════════

const PLANT_CATS: readonly PhCat[] = [
  cat("thermal", ["Centrale thermique"], ORANGE, "火力（含生質、汽電共生）", "Thermal (incl. biomass, cogeneration)", "火力（バイオマス・コージェネを含む）", { radius: 6 }),
  cat("hydro", ["Centrale hydroélectrique", "Centrale marémotrice", "Ferme hydrolienne"], BLUE, "水力、潮汐、潮流", "Hydro, tidal", "水力・潮汐・潮流"),
  cat("solar", ["Centrale photovoltaïque sol ou agrivoltaïque", "Centrale photovoltaïque sur bâti", "Centrale photovoltaïque flottante"], AMBER, "太陽光電", "Solar PV", "太陽光"),
  cat("wind", ["Parc éolien"], CYAN, "風場", "Wind farm", "風力発電所"),
  cat("geothermal", ["Centrale géothermique"], MAGENTA, "地熱", "Geothermal", "地熱"),
];
const GRID_CATS: readonly PhCat[] = [
  cat("400", ["400 kV"], ORANGE, "400 kV", "400 kV", "400 kV", { parts: ["fr-power-grid-lines-line"] }),
  cat("225", ["225 kV"], AMBER, "225 kV", "225 kV", "225 kV", { parts: ["fr-power-grid-lines-line"] }),
  cat("150", ["150 kV", "90 kV", "63 kV"], BLUE, "63–150 kV", "63–150 kV", "63–150 kV", { parts: ["fr-power-grid-lines-line"] }),
  cat("low", ["<63 kV", "Hors tension", "Inconnue"], GREY, "<63 kV、斷電、未知", "<63 kV / de-energised / unknown", "63 kV 未満・休止・不明", { parts: ["fr-power-grid-lines-line"] }),
  cat("substation", ["substation"], CYAN, "變電所（放大後顯示）", "Substation (when zoomed in)", "変電所（拡大時に表示）", { parts: ["fr-power-grid-substations-circle"] }),
];
const EV_CATS: readonly PhCat[] = [
  idc("ultra", MAGENTA, "超快充（≥150 kW）", "Ultra-fast (≥150 kW)", "超急速（150 kW 以上）", { radius: 5 }),
  idc("fast", ORANGE, "快充（50–149 kW）", "Fast (50–149 kW)", "急速（50–149 kW）", { radius: 4 }),
  idc("normal", BLUE, "一般（22–49 kW）", "Standard (22–49 kW)", "普通（22–49 kW）"),
  idc("slow", CYAN, "慢充（<22 kW）", "Slow (<22 kW)", "低速（22 kW 未満）"),
  idc("nodata", GREY, "功率未填", "Power not stated", "出力未記入"),
];
const FUEL_CATS: readonly PhCat[] = [
  idc("A", ORANGE, "高速公路服務區", "Motorway service area", "高速道路サービスエリア", { radius: 4 }),
  idc("R", BLUE, "一般道路", "Ordinary road", "一般道路"),
];
const GAS_CATS: readonly PhCat[] = [
  cat("natran", ["natran"], ORANGE, "天然氣輸送幹線（NaTran，約 250 m 精度）", "Gas transmission network (NaTran, ~250 m accuracy)", "ガス幹線（NaTran、精度約 250 m）", { parts: ["fr-gas-pipelines-natran-line"] }),
  cat("oil", ["Hydrocarbures"], MAGENTA, "油品管線（BD TOPO，放大後顯示）", "Oil pipeline (BD TOPO, shown when zoomed in)", "石油パイプライン（BD TOPO、拡大時に表示）", { parts: ["fr-gas-pipelines-bdtopo-line"] }),
];

// ═════════════════════════ 災害 ═════════════════════════

const NUCLEAR_CATS: readonly PhCat[] = [
  cat("power", ["Centrales nucléaires"], MAGENTA, "核電廠", "Nuclear power plant", "原子力発電所", { radius: 7 }),
  cat("fuel", ["Cycle du combustible"], ORANGE, "燃料循環設施", "Fuel cycle", "核燃料サイクル施設"),
  cat("decom", ["Installations en démantèlement"], GREY, "除役拆除中", "Being decommissioned", "廃止措置中"),
  cat("waste", ["Gestion des déchets radioactifs"], AMBER, "放射性廢棄物管理", "Radioactive waste management", "放射性廃棄物管理"),
  cat("research", ["Activités de recherche"], CYAN, "研究設施", "Research", "研究施設"),
  cat("industry", ["Autres activités industrielles", "Autre installation nucléaire"], VIOLET, "其他工業、核設施", "Other industrial / nuclear", "その他の産業・原子力施設"),
];
const QUAKE_CATS: readonly PhCat[] = [
  idc("m2", AMBER, "M2.0–2.9", "M2.0–2.9", "M2.0–2.9"),
  idc("m3", ORANGE, "M3.0–3.9", "M3.0–3.9", "M3.0–3.9"),
  idc("m4", MAGENTA, "M≥4.0", "M≥4.0", "M4.0 以上"),
];
const LANDSLIDE_CATS: readonly PhCat[] = [
  cat("glissement", ["Glissement"], ORANGE, "滑動（地滑）", "Landslide (slide)", "地すべり"),
  cat("eboulement", ["Eboulement", "Chute de blocs / Eboulement", "Chute de blocs"], AMBER, "落石、崩落", "Rockfall", "落石・崩落"),
  cat("coulee", ["Coulée"], MAGENTA, "土石流、泥流", "Debris or mud flow", "土石流・泥流"),
  cat("effondrement", ["Effondrement"], VIOLET, "塌陷", "Collapse", "陥没"),
  cat("erosion", ["Erosion de berges"], CYAN, "河岸侵蝕", "Bank erosion", "河岸侵食"),
];
const CLAY_CATS: readonly PhCat[] = [
  cat("high", ["3.0", "3"], ORANGE, "高暴露", "High exposure", "高い"),
  cat("medium", ["2.0", "2"], AMBER, "中暴露", "Medium exposure", "中程度"),
  cat("low", ["1.0", "1"], BLUE, "低暴露", "Low exposure", "低い"),
];

// ═════════════════════════ 水 ═════════════════════════

const HYDRO_CATS: readonly PhCat[] = [
  idc("true", BLUE, "使用中", "In service", "稼働中"),
  idc("false", GREY, "停用", "Closed", "休止"),
];
const COASTAL_CATS: readonly PhCat[] = [
  cat("substitute", ["Ouvrages se substituant au trait de côte"], ORANGE, "取代海岸線的構造物（海堤、護岸）", "Structures replacing the shoreline (sea walls, revetments)", "海岸線に代わる構造物（護岸・防潮壁）"),
  cat("erosion", ["Ouvrages de lutte contre l'érosion"], AMBER, "抗侵蝕構造物（突堤、離岸堤）", "Erosion control (groynes, breakwaters)", "侵食対策構造物（突堤・離岸堤）"),
  cat("port", ["Infrastructures portuaires et de navigation"], BLUE, "港灣、航行構造物", "Port and navigation structures", "港湾・航行構造物"),
  cat("built", ["Bâtis", "Accès"], VIOLET, "臨海建物、出入通道", "Seafront buildings, access ramps", "臨海建物・アクセス路"),
];

// ═════════════════════════ 自然保護 ═════════════════════════

const PARK_CATS: readonly PhCat[] = [
  idc("pn", GREEN, "國家公園（核心區與加盟區）", "National park (core and adhesion areas)", "国立公園（コア・協力区域）", { parts: ["fr-parks-national-fill"] }),
  idc("pnr", AMBER, "區域自然公園（PNR）", "Regional nature park (PNR)", "地方自然公園（PNR）", { parts: ["fr-parks-regional-fill"] }),
];
const RESERVE_CATS: readonly PhCat[] = [
  idc("rnn", GREEN, "國家自然保留區（RNN）", "National nature reserve (RNN)", "国立自然保護区（RNN）", { parts: ["fr-nature-reserves-national-fill"] }),
  idc("rnr", TEAL, "區域自然保留區（RNR）", "Regional nature reserve (RNR)", "地域自然保護区（RNR）", { parts: ["fr-nature-reserves-regional-fill"] }),
];
const NATURA_CATS: readonly PhCat[] = [
  idc("sic", GREEN, "棲地指令區（SIC／ZSC）", "Habitats Directive site (SIC/ZSC)", "生息地指令地域（SIC／ZSC）", { parts: ["fr-natura2000-habitats-fill"] }),
  idc("zps", CYAN, "鳥類指令區（ZPS）", "Birds Directive site (ZPS)", "鳥類指令地域（ZPS）", { parts: ["fr-natura2000-birds-fill"] }),
];

// ═════════════════════════ 公共服務 ═════════════════════════

const SCHOOL_CATS: readonly PhCat[] = [
  cat("ecole", ["Ecole"], BLUE, "小學、幼兒學校（École）", "Primary / nursery school (école)", "小学校・幼稚園（École）", { radius: 2.5 }),
  cat("college", ["Collège"], CYAN, "初中（Collège）", "Lower secondary (collège)", "中学校（Collège）"),
  cat("lycee", ["Lycée"], AMBER, "高中（Lycée）", "Upper secondary (lycée)", "高校（Lycée）"),
  cat("other", ["Médico-social", "Information et orientation", "EREA", "Service Administratif", "Autre"], GREY, "醫療社福、輔導等其他機構", "Medico-social, guidance and other", "医療福祉・進路指導などその他"),
];
const SECTOR_MAP: Record<string, L3> = { "Public": l3("公立", "Public", "公立"), "Privé": l3("私立", "Private", "私立") };
const HEALTH_CATS: readonly PhCat[] = [
  cat("hospital", ["Hôpital"], ORANGE, "醫院", "Hospital", "病院", { radius: 5 }),
  cat("care", ["Etablissement hospitalier", "Etablissement thermal"], AMBER, "醫療院所（復健、精神、療養、溫泉療養等）", "Care establishment (rehab, psychiatric, convalescence, spa…)", "医療施設（リハビリ・精神・療養・温泉療養など）"),
  cat("elderly", ["Maison de retraite", "Résidence autonomie"], VIOLET, "安養、長照機構", "Care home for the elderly", "高齢者施設"),
];
const AED_CATS: readonly PhCat[] = [
  cat("t", ["t"], TEAL, "公眾可自由取用", "Freely accessible to the public", "誰でも利用可"),
  cat("f", ["f"], AMBER, "限特定人員或時段", "Restricted access", "利用制限あり"),
];
const POLICE_CATS: readonly PhCat[] = [
  cat("gendarmerie", ["Gendarmerie"], BLUE, "憲兵隊（Gendarmerie）", "Gendarmerie", "ジャンダルムリ（国家憲兵）"),
  cat("police", ["Police"], CYAN, "警察局（Police，含市警）", "Police station (incl. municipal police)", "警察署（自治体警察を含む）"),
];
const JUSTICE_CATS: readonly PhCat[] = [
  cat("court", ["Palais de justice"], VIOLET, "法院", "Courthouse", "裁判所"),
  cat("prison", ["Etablissement pénitentiaire"], ORANGE, "監所", "Prison", "刑務所"),
];

// ═════════════════════════ 規格 ═════════════════════════

const ZAI_FIELDS: readonly PhField[] = [
  { prop: "nature_detail", label: l3("類型（BD TOPO）", "Type (BD TOPO)", "種別（BD TOPO）") },
  ...DEP_FIELDS,
];

export const FR_DATA_SPECS: readonly FrLayerSpec[] = [
  {
    key: "frAdminBoundaries", file: "fr_admin_boundaries.pmtiles", sourceId: "fr-admin-boundaries", srcMinzoom: 0, srcMaxzoom: 13, color: "#9ca3af", count: 34_995,
    parts: [
      line("fr-admin-commune-line", "commune", 9, constGetter("commune"), { lineWidth: { commune: [0.4, 0.9] } }),
      line("fr-admin-departement-line", "departement", 5, constGetter("departement"), { lineWidth: { departement: [0.8, 1.4] } }),
      line("fr-admin-region-line", "region", 3, constGetter("region"), { lineWidth: { region: [1.2, 2] } }),
      line("fr-admin-country-line", "country", 0, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍（省 z5 起、市鎮 z9 起）
      fill("fr-admin-departement-fill", "departement", 5, constGetter("departement"), { fillOpacity: 0 }),
      fill("fr-admin-commune-fill", "commune", 9, constGetter("commune"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["com_name", "dep_name", "reg_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "com_code", label: l3("市鎮代碼（INSEE）", "Commune code (INSEE)", "コミューンコード（INSEE）"), kind: "code" },
      { prop: "dep_code", label: l3("省碼", "Department code", "県コード"), kind: "code" },
      { prop: "dep_name", label: l3("省（Département）", "Department", "県（デパルトマン）"), unlessSameAs: "com_name" },
      { prop: "reg_name", label: l3("大區（Région）", "Region", "地域圏（レジオン）"), unlessSameAs: "dep_name" },
      { prop: "population", label: l3("人口（INSEE 法定人口）", "Population (INSEE legal population)", "人口（INSEE 法定人口）"), kind: "num" },
      { prop: "census_date", label: l3("人口基準日", "Population reference date", "人口基準日") },
      { prop: "com_count", label: l3("市鎮數", "Communes", "コミューン数"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
    ],
    legendNotes: [
      l3("IGN ADMIN EXPRESS COG 2026：18 大區、101 省、34,875 市鎮；人口為各市鎮自帶的 INSEE 法定人口（多數 2023-01-01，馬約特 2017）", "IGN ADMIN EXPRESS COG 2026: 18 regions, 101 departments, 34,875 communes; population is the INSEE legal population carried by each commune (mostly 2023-01-01; Mayotte 2017)", "IGN ADMIN EXPRESS COG 2026：18 地域圏・101 県・34,875 コミューン。人口は各コミューンの INSEE 法定人口（多くは 2023-01-01、マヨットは 2017）"),
      l3("國家選單的判國框 374 個：瑞士日內瓦、巴塞爾一帶與盧森堡不會被當成法國；國界上極窄的地帶（例如 Saint-Gingolph）可能不會自動切到法國", "Country picker uses 374 boxes: Geneva, Basel and Luxembourg are not treated as France; very thin strips on the border (e.g. Saint-Gingolph) may not switch to France automatically", "国の自動判定は 374 枠：ジュネーブ・バーゼル周辺とルクセンブルクはフランス扱いにならない。国境のごく細い帯（Saint-Gingolph など）は自動で切り替わらない場合がある"),
      FR_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "IGN — ADMIN EXPRESS-COG-CARTO；INSEE 法定人口", sourceUrl: "https://geoservices.ign.fr/adminexpress",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "frPopulation", file: "fr_admin_boundaries.pmtiles", sourceId: "fr-population", srcMinzoom: 0, srcMaxzoom: 13, color: "#f59e0b", count: 34_976,
    parts: [
      // 低縮放畫省（z8 起交給市鎮，避免兩層半透明疊色）
      fill("fr-population-departement-fill", "departement", 4, ratioBandGetter("population", "area_km2", FR_DENSITY_BREAKS, DENSITY_BANDS), { filter: ["<", ["zoom"], 8] }),
      fill("fr-population-commune-fill", "commune", 8, bandGetter("density_per_km2", FR_DENSITY_BREAKS, DENSITY_BANDS)),
    ],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²；拉遠為省、放大後為市鎮）", "Population density (people/km²; departments when zoomed out, communes when zoomed in)", "人口密度（人／km²。縮小時は県、拡大するとコミューン）"),
    title: { props: ["com_name", "dep_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "census_date", label: l3("人口基準日", "Population reference date", "人口基準日") },
      { prop: "dep_name", label: l3("省（Département）", "Department", "県（デパルトマン）"), unlessSameAs: "com_name" },
    ],
    legendNotes: [
      l3("INSEE 法定人口÷面積（以等積投影計算面積）：101 省、34,875 市鎮，全國 6,835 萬人；INSEE 200 m 格網（Filosofi）下載點 2026-12-05 失效，暫用市鎮", "INSEE legal population ÷ area (equal-area projection): 101 departments and 34,875 communes, 68.35 million people in total; the INSEE 200 m grid (Filosofi) download failed on 2026-12-05, so communes are used for now", "INSEE 法定人口÷面積（正積図法）：101 県・34,875 コミューン、全国 6,835 万人。INSEE 200 m メッシュ（Filosofi）は 2026-12-05 時点で取得不可のためコミューン単位"),
    ],
    popupNotes: [], sourceOrg: "INSEE — Populations légales；IGN ADMIN EXPRESS", sourceUrl: "https://www.insee.fr/fr/statistiques/zones/7725600",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "frSncfStations", file: "fr_sncf_stations.pmtiles", sourceId: "fr-sncf-stations", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 6_469,
    parts: [point("fr-sncf-stations-circle", "stations", 6, propGetter("use"))],
    cats: SNCF_CATS, defaultCats: ["both", "passenger", "freight"],
    title: { props: ["name"], fallback: l3("鐵路車站", "Railway station", "鉄道駅") },
    fields: [
      { prop: "uic", label: l3("UIC 站碼", "UIC code", "UIC コード"), kind: "code" },
      { prop: "line_code", label: l3("路線編號", "Line code", "路線番号"), kind: "code" },
      { prop: "pk", label: l3("里程（PK）", "Chainage (PK)", "キロ程（PK）"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("SNCF Réseau 車站清單 6,469 處（含號誌站與停用站，預設只開有客貨業務者）；海外省無鐵路", "SNCF Réseau station list: 6,469 entries (incl. signal posts and closed stations; only those with passenger or freight service are shown by default); no railways in the overseas departments", "SNCF Réseau 駅リスト 6,469（信号場・廃駅を含む。既定では旅客・貨物扱いのある駅のみ表示）。海外県に鉄道はない"),
      l3("ODbL 來源，與 IGN 鐵路線（Licence Ouverte）分開成兩層", "ODbL source, kept as a separate layer from the IGN railway lines (Licence Ouverte)", "ODbL のため、IGN の鉄道線（Licence Ouverte）とは別レイヤー"),
    ],
    popupNotes: [NEAREST], sourceOrg: "SNCF Réseau — Liste des gares", sourceUrl: "https://ressources.data.sncf.com/explore/dataset/liste-des-gares/",
    license: ODBL_SNCF_L, fetchedAt: FR_FETCHED_AT, loading: loading("鐵路車站", "railway stations", "鉄道駅"),
  },
  {
    key: "frRailways", file: "fr_railways.pmtiles", sourceId: "fr-railways", srcMinzoom: 5, srcMaxzoom: 13, color: "#2d82ff", count: 104_400,
    parts: [line("fr-railways-line", "lines", 5, propGetter("nature"), { lineWidth: lineWidthByCatValues(RAIL_CATS, { lgv: [1.6, 2.6], main: [1.2, 2], service: [0.5, 1], urban: [0.8, 1.4], funicular: [0.8, 1.4], unspecified: [0.6, 1.2] }) })],
    cats: RAIL_CATS, defaultCats: ["lgv", "main", "urban", "funicular"],
    title: { props: ["name"], fallback: l3("鐵路路段", "Railway segment", "鉄道区間") },
    fields: [
      STATE,
      { prop: "electrified", label: l3("電氣化", "Electrified", "電化"), map: { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") } },
      { prop: "tracks", label: l3("軌道數", "Tracks", "線路数"), kind: "num" },
      { prop: "max_speed", label: l3("最高速限", "Max speed", "最高速度"), kind: "num", unit: "km/h" },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("IGN BD TOPO 鐵路路段 10.4 萬段：高鐵 4,309、主線 6 萬、電車與地鐵 3,071；含停用、在建路段（狀態欄）；預設不開側線與未分類段", "IGN BD TOPO railway segments: 104,400 — high-speed 4,309, main lines 60,000, tram and metro 3,071; closed and under-construction segments included (status field); service tracks and unclassified segments are off by default", "IGN BD TOPO 鉄道区間 10.4 万：高速新線 4,309・本線 6 万・路面電車と地下鉄 3,071。休止・建設中を含む（状態欄）。側線と未分類は既定で非表示"),
    ],
    popupNotes: [], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"),
  },
  {
    key: "frAirports", file: "fr_airports.pmtiles", sourceId: "fr-airports", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 1_363,
    parts: [point("fr-airports-circle", "aerodromes", 5, propGetter("category"))],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      { prop: "nature", label: l3("類型", "Type", "種別"), map: AIRPORT_NATURE },
      { prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" },
      { prop: "iata", label: l3("IATA 代碼", "IATA code", "IATA コード"), kind: "code" },
      { prop: "usage", label: l3("用途", "Use", "用途"), map: { Civil: l3("民用", "Civil", "民間"), Militaire: l3("軍用", "Military", "軍用"), "Privé": l3("私人", "Private", "私有"), "Civil et militaire": l3("軍民合用", "Civil and military", "軍民共用") } },
      STATE,
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("IGN BD TOPO 機場 1,363 處（面轉代表點）：國際 95、國內 337，其餘為小型機場與直升機場 703", "IGN BD TOPO aerodromes: 1,363 (polygons as points) — 95 international, 337 national; the rest are small airfields and 703 heliports", "IGN BD TOPO 飛行場 1,363（面を代表点に変換）：国際 95・国内 337。残りは小型飛行場とヘリポート 703")],
    popupNotes: [], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("機場", "airports", "空港"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frPorts", file: "fr_ports.pmtiles", sourceId: "fr-ports", srcMinzoom: 6, srcMaxzoom: 14, color: "#2d82ff", count: 3_069,
    parts: [
      point("fr-ports-ports-circle", "ports", 6, propGetter("nature_detail")),
      point("fr-ports-lighthouses-circle", "lighthouses", 6, propGetter("nature")),
    ],
    cats: PORT_CATS, otherLabel: l3("其他港口", "Other port", "その他の港"),
    title: { props: ["name"], fallback: l3("港口", "Port", "港") },
    fields: [
      { prop: "nature_detail", label: l3("類型", "Type", "種別"), map: PORT_DETAIL },
      { prop: "height_m", label: l3("燈塔高度", "Lighthouse height", "灯台の高さ"), kind: "num", digits: 1, unit: "m" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("IGN BD TOPO 港口 2,842 處（商港 116、漁港 100、遊艇港 988、河港等）與燈塔 227 座", "IGN BD TOPO ports: 2,842 (116 commercial, 100 fishing, 988 marinas, river ports…) and 227 lighthouses", "IGN BD TOPO 港 2,842（商港 116・漁港 100・マリーナ 988・河港など）と灯台 227")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("港口", "ports", "港"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frMainRoads", file: "fr_main_roads.pmtiles", sourceId: "fr-main-roads", srcMinzoom: 4, srcMaxzoom: 13, color: "#ffa41b", count: 68_587,
    parts: [line("fr-main-roads-line", "roads", 4, mapGetter("road_class", ROAD_CLASS_MAP), { lineWidth: { autoroute: [1.4, 2.4], nationale: [1, 1.8], departementale: [0.8, 1.4], other: [0.6, 1] } })],
    cats: ROAD_CATS,
    title: { props: ["road_number"], fallback: l3("主要道路", "Main road", "主要道路") },
    fields: [
      { prop: "nature", label: l3("道路型態", "Road type", "道路形態"), map: ROAD_NATURE },
      { prop: "lanes", label: l3("車道數", "Lanes", "車線数"), kind: "num" },
      { prop: "toll", label: l3("小客車通行", "Light-vehicle access", "乗用車の通行"), map: { "Payant": l3("收費", "Toll", "有料"), "Libre": l3("免費", "Free", "無料"), "Physiquement impossible": l3("無法通行", "Not possible", "通行不可"), "A péage": l3("收費", "Toll", "有料") } },
      STATE,
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("IGN BD TOPO 重要度 1 的路段 68,587 段（高速公路與主幹國道）；全量 2,057 萬段屬大檔，未上", "IGN BD TOPO segments of importance 1: 68,587 (motorways and trunk national roads); the full 20.57 million segments are too large and not included", "IGN BD TOPO 重要度 1 の区間 68,587（高速道路と幹線国道）。全 2,057 万区間は大容量のため未掲載")],
    popupNotes: [], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("主要道路", "main roads", "主要道路"),
  },
  {
    key: "frRoadAccidents", file: "fr_road_accidents.pmtiles", sourceId: "fr-road-accidents", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 54_565, heat: { intensity: 0.6 },
    parts: [point("fr-road-accidents-circle", "accidents", 5, propGetter("severity"))],
    cats: ACCIDENT_CATS,
    title: { props: ["date"], fallback: l3("交通事故", "Road accident", "交通事故") },
    fields: [
      { prop: "date", label: l3("日期", "Date", "日付") },
      { prop: "hour", label: l3("時間", "Time", "時刻") },
      { prop: "light", label: l3("光線", "Lighting", "明るさ"), map: LIGHT_MAP },
      { prop: "in_urban", label: l3("市區內", "In built-up area", "市街地内"), map: { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") } },
      { prop: "acc_id", label: l3("事故編號", "Accident ID", "事故番号"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("BAAC 2025 人身傷亡事故 54,565 件（有座標者）：有人死亡 3,254、有人住院 16,667、輕傷 34,644；顏色是同一事故中最重的傷勢", "BAAC 2025 injury accidents with coordinates: 54,565 — 3,254 fatal, 16,667 with hospitalisation, 34,644 slight; colour is the most serious injury in the accident", "BAAC 2025 人身事故（座標あり）54,565 件：死亡 3,254・入院 16,667・軽傷 34,644。色は事故内で最も重い負傷")],
    popupNotes: [NEAREST], sourceOrg: "ONISR — Bases de données annuelles des accidents corporels", sourceUrl: "https://www.data.gouv.fr/datasets/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2025",
    license: LO1_L, fetchedAt: FR_FETCHED_AT, loading: loading("交通事故", "road accidents", "交通事故"),
  },
  {
    key: "frPowerPlants", file: "fr_power_plants.pmtiles", sourceId: "fr-power-plants", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 3_753,
    parts: [point("fr-power-plants-circle", "plants", 5, propGetter("nature_detail"))],
    cats: PLANT_CATS, otherLabel: l3("其他、未分類", "Other / unclassified", "その他・未分類"),
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [...ZAI_FIELDS],
    legendNotes: [l3("IGN BD TOPO「發電廠」區域 3,753 處（面轉代表點）：地面型光電 1,959、風場 837、水力 477；只有類型、沒有裝置容量；核電廠見「核設施」層", "IGN BD TOPO power-plant areas: 3,753 (polygons as points) — 1,959 ground-mounted solar, 837 wind farms, 477 hydro; type only, no capacity; nuclear power plants are in the nuclear installations layer", "IGN BD TOPO の発電所区域 3,753（面を代表点に変換）：地上設置太陽光 1,959・風力発電所 837・水力 477。種別のみで設備容量はない。原子力発電所は「原子力施設」レイヤー")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frPowerGrid", file: "fr_power_grid.pmtiles", sourceId: "fr-power-grid", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 18_610,
    parts: [
      line("fr-power-grid-lines-line", "lines", 4, propGetter("voltage"), { lineWidth: lineWidthByCatValues(GRID_CATS, { "400": [1.4, 2.4], "225": [1, 1.8], "150": [0.7, 1.2], low: [0.5, 0.9] }) }),
      point("fr-power-grid-substations-circle", "substations", 7, constGetter("substation"), { small: true }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("電網", "Power grid", "電力網") },
    fields: [
      { prop: "voltage", label: l3("電壓", "Voltage", "電圧") },
      { prop: "operator", label: l3("管理者", "Operator", "管理者") },
      STATE,
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("IGN BD TOPO 輸電線 14,479 段與變電所 4,131 處（上游 RTE）；電塔 26 萬支與 Enedis 配電網屬大檔，未上", "IGN BD TOPO transmission lines and substations (upstream RTE); 260,000 pylons and the Enedis distribution grid are too large and not included", "IGN BD TOPO 送電線と変電所（元データ RTE）。鉄塔 26 万基と Enedis 配電網は大容量のため未掲載")],
    popupNotes: [], sourceOrg: `${IGN}（RTE）`, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("電網", "power grid", "電力網"),
  },
  {
    key: "frWindTurbines", file: "fr_wind_turbines.pmtiles", sourceId: "fr-wind-turbines", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 10_689,
    parts: [point("fr-wind-turbines-circle", "turbines", 6, propGetter("state"), { small: true })],
    cats: [
      cat("service", ["En service"], CYAN, "運轉中", "In service", "運転中"),
      cat("construction", ["En construction", "En projet"], AMBER, "興建、規劃中", "Under construction / planned", "建設・計画中"),
      cat("closed", ["Non exploité"], GREY, "停用", "Not in use", "休止"),
    ],
    title: { props: [], fallback: l3("風力發電機", "Wind turbine", "風力発電機") },
    fields: [{ prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", digits: 1, unit: "m" }, ...DEP_FIELDS],
    legendNotes: [l3("IGN BD TOPO 風機 10,689 支（運轉中 10,374），只有高度、沒有裝置容量", "IGN BD TOPO wind turbines: 11,000, with height but no capacity", "IGN BD TOPO 風車 1.1 万基。高さのみで設備容量はない")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("風機", "wind turbines", "風車"),
  },
  {
    key: "frEvCharging", file: "fr_ev_charging.pmtiles", sourceId: "fr-ev-charging", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 57_872, heat: { intensity: 0.5 },
    parts: [point("fr-ev-charging-circle", "stations", 5, mapGetter("power_class", { ultra: "ultra", fast: "fast", normal: "normal", slow: "slow" }, "nodata"))],
    cats: EV_CATS,
    title: { props: ["name"], fallback: l3("充電站", "Charging station", "充電ステーション") },
    fields: [
      { prop: "operator", label: l3("營運商", "Operator", "運営者") },
      { prop: "network", label: l3("品牌", "Network", "ブランド"), unlessSameAs: "operator" },
      { prop: "charge_points", label: l3("充電點數", "Charge points", "充電口数"), kind: "num" },
      { prop: "max_kw", label: l3("最大功率", "Max power", "最大出力"), kind: "num", digits: 1, unit: "kW" },
      { prop: "access", label: l3("使用條件", "Access", "利用条件") },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("IRVE 全國統整檔（2026-12-04 版）依站聚合成 57,872 站：一點一站，顏色是站內最大額定功率", "IRVE national consolidated file (2026-12-04) aggregated by station: one point per station, coloured by its highest rated power", "IRVE 全国統合ファイル（2026-12-04 版）を拠点単位に集約。1 点 1 拠点、色は拠点内の最大定格出力")],
    popupNotes: [NEAREST], sourceOrg: "data.gouv.fr — Base nationale des IRVE", sourceUrl: "https://www.data.gouv.fr/datasets/fichier-consolide-des-bornes-de-recharge-pour-vehicules-electriques",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("充電站", "EV charging", "充電ステーション"),
  },
  {
    key: "frFuelStations", file: "fr_fuel_stations.pmtiles", sourceId: "fr-fuel-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 9_836,
    parts: [point("fr-fuel-stations-circle", "stations", 5, propGetter("highway"))],
    cats: FUEL_CATS,
    title: { props: ["city"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      { prop: "fuels", label: l3("供應油品", "Fuels", "燃料") },
      { prop: "gazole_eur", label: l3("柴油價", "Diesel price", "軽油価格"), kind: "num", digits: 3, unit: "€/L" },
      { prop: "e10_eur", label: l3("E10 汽油價", "E10 price", "E10 価格"), kind: "num", digits: 3, unit: "€/L" },
      { prop: "sp95_eur", label: l3("SP95 汽油價", "SP95 price", "SP95 価格"), kind: "num", digits: 3, unit: "€/L" },
      { prop: "price_updated", label: l3("油價更新日", "Price updated", "価格更新日") },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("經濟部油價即時檔 2026-12-05 快照 9,836 站（高速公路 434）：油價是抓取當下，不是即時", "Ministry of Economy fuel-price feed, snapshot of 2026-12-05: prices are as of the download, not live", "経済省の燃料価格フィード 2026-12-05 時点のスナップショット。価格は取得時点で、リアルタイムではない"),
      l3("海外省未涵蓋（來源不含）", "Overseas departments not covered (not in the source)", "海外県は未収録（出典に含まれない）"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Ministère de l'Économie — Prix des carburants", sourceUrl: "https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "frGasPipelines", file: "fr_gas_pipelines.pmtiles", sourceId: "fr-gas-pipelines", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 12_789,
    parts: [
      line("fr-gas-pipelines-natran-line", "natran", 4, constGetter("natran"), { lineWidth: { natran: [1.2, 2] } }),
      line("fr-gas-pipelines-bdtopo-line", "bdtopo", 6, propGetter("nature"), { lineWidth: lineWidthByCatValues(GAS_CATS, { oil: [0.8, 1.4] }), dashed: true }),
    ],
    cats: GAS_CATS, dashLabel: l3("虛線＝BD TOPO 管線", "Dashed = BD TOPO pipelines", "破線＝BD TOPO の管路"),
    title: { props: ["operator"], fallback: l3("油氣管線", "Pipeline", "パイプライン") },
    fields: [
      { prop: "diameter_mm", label: l3("管徑", "Diameter", "管径"), kind: "num", unit: "mm" },
      { prop: "pressure_bar", label: l3("最大工作壓力", "Max operating pressure", "最大運転圧力"), kind: "num", unit: "bar" },
      STATE,
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("NaTran 天然氣輸送網 11,615 段（約 250 m 精度）＋IGN BD TOPO 輸油管 1,174 段；西南部 Térega 網未併", "NaTran gas transmission network (~250 m accuracy) plus IGN BD TOPO oil and gas pipelines; the Térega network in the south-west is not included", "NaTran ガス幹線（精度約 250 m）と IGN BD TOPO の石油・ガス管。南西部の Térega 網は未収録")],
    popupNotes: [], sourceOrg: "NaTran（ODRÉ）；IGN BD TOPO", sourceUrl: "https://odre.opendatasoft.com/explore/dataset/trace-du-reseau-grt-250/",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("油氣管線", "pipelines", "パイプライン"),
  },
  {
    key: "frNuclearSites", file: "fr_nuclear_sites.pmtiles", sourceId: "fr-nuclear-sites", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 85,
    parts: [point("fr-nuclear-sites-circle", "inb", 4, propGetter("type"))],
    cats: NUCLEAR_CATS,
    title: { props: ["name"], fallback: l3("核設施", "Nuclear installation", "原子力施設") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "事業者") },
      { prop: "site", label: l3("所在場址", "Site", "サイト"), unlessSameAs: "name" },
      { prop: "ppi_radius_m", label: l3("特定應變計畫（PPI）半徑", "Off-site emergency plan (PPI) radius", "特定緊急時計画（PPI）半径"), kind: "num", unit: "m" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("Géorisques 核設施 85 處：核電廠 19、燃料循環 16、除役中 15、廢棄物管理 11、研究 11；未與 ASNR 官方清單逐一核對", "Géorisques nuclear installations: 85 — 19 power plants, 16 fuel-cycle, 15 being decommissioned, 11 waste management, 11 research; not checked item by item against the ASNR list", "Géorisques 原子力施設 85：発電所 19・燃料サイクル 16・廃止措置中 15・廃棄物管理 11・研究 11。ASNR 公式リストとの照合は未実施")],
    popupNotes: [], sourceOrg: GEORISQUES, sourceUrl: GEORISQUES_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("核設施", "nuclear installations", "原子力施設"), sourceNotes: [GEORISQUES_NOTE],
  },
  {
    key: "frEarthquakes", file: "fr_earthquakes.pmtiles", sourceId: "fr-earthquakes", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 10_566,
    parts: [point("fr-earthquakes-circle", "events", 4, bandGetter("mag", [3, 4], ["m2", "m3", "m4"]), {
      size: { prop: "mag", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: -9, radius: 2, label: "2.0–2.9" }, { min: 3, radius: 4.5, label: "3.0–3.9" }, { min: 4, radius: 8, label: "≥4.0" }] },
    })],
    cats: QUAKE_CATS,
    title: { props: ["time_utc"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      { prop: "mag", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "mag_type", label: l3("規模類型", "Magnitude type", "マグニチュード種別"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "time_utc", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") },
      { prop: "event_id", label: l3("事件編號", "Event ID", "イベント ID"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("BCSF-Rénass 地震目錄 2000 年起 M≥2.0，法國境內 10,566 筆（鄰國事件已丟棄；不含採石爆破）", "BCSF-Rénass catalogue since 2000, M≥2.0: 10,566 events in France (neighbouring countries dropped; quarry blasts excluded)", "BCSF-Rénass カタログ 2000 年以降 M2.0 以上：フランス国内 10,566（近隣国の事象は除外、採石発破は含まない）"),
      l3("海外省未涵蓋（不在此目錄）", "Overseas departments not covered (not in this catalogue)", "海外県は未収録（このカタログに含まれない）"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BCSF-Rénass（franceseisme.fr）", sourceUrl: "https://www.franceseisme.fr/",
    license: UNSTATED, fetchedAt: FR_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "frLandslides", file: "fr_landslides.pmtiles", sourceId: "fr-landslides", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 67_527, heat: { intensity: 2 },
    parts: [point("fr-landslides-circle", "events", 5, propGetter("type"), { small: true })],
    cats: LANDSLIDE_CATS, otherLabel: l3("其他、未分類", "Other / unclassified", "その他・未分類"),
    title: { props: [], fallback: l3("坡地災害事件", "Ground-movement event", "斜面災害") },
    fields: [
      { prop: "date", label: l3("發生日（來源有填才有）", "Start date (when recorded)", "発生日（記録がある場合）") },
      { prop: "reliability", label: l3("可靠度等級（BRGM 代碼）", "Reliability (BRGM code)", "信頼度（BRGM コード）"), kind: "code" },
      { prop: "commune_insee", label: l3("市鎮代碼（INSEE）", "Commune code (INSEE)", "コミューンコード（INSEE）"), kind: "code" },
      { prop: "mvt_id", label: l3("事件編號", "Event ID", "イベント ID"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("BRGM BDMvt 坡地災害事件 67,527 件（塌陷 25,771、滑動 18,450、落石 15,373、河岸侵蝕 4,786、流動 3,147）；類別由來源代碼 1–5 對照，約三成沒有發生日", "BRGM BDMvt ground-movement events (slides, rockfalls, flows, collapses, bank erosion)", "BRGM BDMvt の斜面災害（地すべり・落石・土石流・陥没・河岸侵食）")],
    popupNotes: [NEAREST], sourceOrg: GEORISQUES, sourceUrl: GEORISQUES_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("坡地災害", "ground movements", "斜面災害"), sourceNotes: [GEORISQUES_NOTE],
  },
  {
    key: "frClayShrinkSwell", file: "fr_clay_shrink_swell.pmtiles", sourceId: "fr-clay-shrink-swell", srcMinzoom: 5, srcMaxzoom: 12, color: "#ef4614", count: 122_140,
    parts: [fill("fr-clay-shrink-swell-fill", "zones", 5, propGetter("level"))],
    cats: CLAY_CATS, defaultCats: ["high", "medium"],
    title: { props: [], fallback: l3("黏土收縮膨脹暴露區", "Clay shrink-swell exposure zone", "粘土の収縮・膨張の曝露区域") },
    fields: [
      { prop: "level", label: l3("暴露等級", "Exposure level", "曝露度"), map: { "3.0": l3("高", "High", "高"), "2.0": l3("中", "Medium", "中"), "1.0": l3("低", "Low", "低") } },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("黏土收縮膨脹，非液化：乾濕季黏土體積變化造成地基沉陷與房屋龜裂的暴露程度（BRGM 2019 年版，122,140 面；高 7.3 萬、中 19.1 萬、低 13.0 萬 km²），只有本土；未劃區＝暴露極低或無黏土", "Clay shrink-swell, not liquefaction: exposure to ground movement from seasonal swelling and shrinking of clay, which cracks foundations (BRGM, 2019 edition; 122,140 zones — high 73k, medium 191k, low 130k km²); metropolitan France only; unzoned areas = negligible exposure or no clay", "粘土の収縮・膨張（液状化ではない）：乾湿による粘土の体積変化で基礎が沈下・亀裂する曝露度（BRGM 2019 年版、122,140 区域。高 7.3 万・中 19.1 万・低 13.0 万 km²）。本土のみ。区域外＝曝露ごく低い・粘土なし"),
      l3("海外省未涵蓋", "Overseas departments not covered", "海外県は未収録"),
    ],
    popupNotes: [], sourceOrg: "BRGM — Exposition au retrait-gonflement des argiles（Géorisques）", sourceUrl: "https://www.georisques.gouv.fr/donnees/bases-de-donnees/retrait-gonflement-des-argiles",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.55, loading: loading("黏土收縮膨脹", "clay shrink-swell", "粘土の収縮・膨張"), sourceNotes: [GEORISQUES_NOTE],
  },
  {
    key: "frHydroStations", file: "fr_hydro_stations.pmtiles", sourceId: "fr-hydro-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 6_478,
    parts: [point("fr-hydro-stations-circle", "stations", 5, propGetter("active"), { small: true })],
    cats: HYDRO_CATS, defaultCats: ["true"],
    title: { props: ["name"], fallback: l3("水文測站", "Hydrometric station", "水文観測所") },
    fields: [
      { prop: "river", label: l3("河川", "River", "河川") },
      { prop: "code", label: l3("測站代碼", "Station code", "観測所コード"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("Hub'Eau 水文測站 6,478 站（使用中 4,148，預設只開使用中）；只有站點，沒有水位流量值", "Hub'Eau hydrometric stations: 6,478 (4,148 in service; only those are shown by default); locations only, no water-level or flow values", "Hub'Eau 水文観測所 6,478（稼働中 4,148、既定では稼働中のみ）。位置のみで水位・流量値はない")],
    popupNotes: [NEAREST], sourceOrg: "Hub'Eau／Eaufrance — Hydrométrie", sourceUrl: "https://hubeau.eaufrance.fr/page/api-hydrometrie",
    license: UNSTATED, fetchedAt: FR_FETCHED_AT, loading: loading("水文測站", "hydrometric stations", "水文観測所"),
  },
  {
    key: "frWaterQualityStations", file: "fr_water_quality_stations.pmtiles", sourceId: "fr-water-quality-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#00daff", count: 25_606, heat: { intensity: 2.5 },
    parts: [point("fr-water-quality-stations-circle", "stations", 5, constGetter("station"), { small: true })],
    cats: one("station", CYAN, "河川水質測站", "River water-quality station", "河川水質観測点"),
    title: { props: ["name"], fallback: l3("水質測站", "Water-quality station", "水質観測点") },
    fields: [
      { prop: "river", label: l3("河川", "River", "河川") },
      { prop: "code", label: l3("測站代碼", "Station code", "観測点コード"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("Hub'Eau 河川物化水質測站 25,606 站（Naïades）；只有站點，沒有量測值", "Hub'Eau river physico-chemical quality stations (Naïades); locations only, no measurements", "Hub'Eau 河川の理化学水質観測点（Naïades）。位置のみで測定値はない")],
    popupNotes: [NEAREST], sourceOrg: "Hub'Eau／Eaufrance — Qualité des cours d'eau", sourceUrl: "https://hubeau.eaufrance.fr/page/api-qualite-cours-deau",
    license: UNSTATED, fetchedAt: FR_FETCHED_AT, loading: loading("水質測站", "water-quality stations", "水質観測点"),
  },
  {
    key: "frCoastalStructures", file: "fr_coastal_structures.pmtiles", sourceId: "fr-coastal-structures", srcMinzoom: 5, srcMaxzoom: 14, color: "#ffa41b", count: 18_277,
    parts: [line("fr-coastal-structures-line", "structures", 5, propGetter("class"), { lineWidth: lineWidthByCatValues(COASTAL_CATS, { erosion: [1, 2], substitute: [1, 2], port: [1, 2], built: [0.8, 1.6] }) })],
    cats: COASTAL_CATS, otherLabel: l3("其他構造物", "Other structures", "その他の構造物"),
    title: { props: ["type"], fallback: l3("沿海構造物", "Coastal structure", "沿岸構造物") },
    fields: [
      { prop: "orientation", label: l3("走向", "Orientation", "向き"), map: { Transversale: l3("垂直海岸", "Transverse", "汀線に直交"), Longitudinale: l3("平行海岸", "Longitudinal", "汀線に平行") } },
      { prop: "year_seen", label: l3("首次出現於航照", "First seen in imagery", "空中写真での初出"), kind: "year" },
      { prop: "length_m", label: l3("長度", "Length", "長さ"), kind: "num", digits: 1, unit: "m" },
      { prop: "struct_id", label: l3("編號", "ID", "番号"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("Cerema 沿海構造物 2026 年版（本土）18,277 段：突堤、海堤、護岸、港灣堤等，以航照判讀", "Cerema coastal structures, 2026 edition (metropolitan France): groynes, sea walls, revetments, harbour jetties — interpreted from aerial imagery", "Cerema 沿岸構造物 2026 年版（本土）：突堤・護岸・防潮壁・港湾堤など。空中写真から判読"), l3("海外省未涵蓋（另有分檔未併）", "Overseas departments not covered (separate files not merged)", "海外県は未収録（別ファイル未統合）")],
    popupNotes: [], sourceOrg: "Cerema — Ouvrages et aménagements littoraux", sourceUrl: "https://www.geolittoral.developpement-durable.gouv.fr/",
    license: UNSTATED, fetchedAt: FR_FETCHED_AT, loading: loading("沿海構造物", "coastal structures", "沿岸構造物"),
  },
  {
    key: "frParks", file: "fr_parks.pmtiles", sourceId: "fr-parks", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 79,
    parts: [
      fill("fr-parks-national-fill", "national", 4, constGetter("pn")),
      fill("fr-parks-regional-fill", "regional", 4, constGetter("pnr")),
    ],
    cats: PARK_CATS,
    title: { props: ["name"], fallback: l3("自然公園", "Nature park", "自然公園") },
    fields: [{ prop: "code", label: l3("INPN 代碼", "INPN code", "INPN コード"), kind: "code" }, ...DEP_FIELDS],
    legendNotes: [l3("INPN 國家公園 19 個面（核心區、加盟區）與區域自然公園（PNR）60 處", "INPN national parks (core and adhesion areas) and regional nature parks (PNR)", "INPN 国立公園（コア・協力区域）と地方自然公園（PNR）")],
    popupNotes: [], sourceOrg: INPN, sourceUrl: INPN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.45, loading: loading("自然公園", "nature parks", "自然公園"),
  },
  {
    key: "frNatureReserves", file: "fr_nature_reserves.pmtiles", sourceId: "fr-nature-reserves", srcMinzoom: 5, srcMaxzoom: 13, color: "#0c9743", count: 378,
    parts: [
      fill("fr-nature-reserves-national-fill", "national", 5, constGetter("rnn"), { lowZoomHalo: { maxzoom: 9 } }),
      fill("fr-nature-reserves-regional-fill", "regional", 5, constGetter("rnr"), { lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: RESERVE_CATS,
    title: { props: ["name"], fallback: l3("自然保留區", "Nature reserve", "自然保護区") },
    fields: [{ prop: "code", label: l3("INPN 代碼", "INPN code", "INPN コード"), kind: "code" }, ...DEP_FIELDS],
    legendNotes: [l3("INPN 國家自然保留區（RNN）183 處與區域自然保留區（RNR）195 處", "INPN national (RNN) and regional (RNR) nature reserves", "INPN 国立自然保護区（RNN）と地域自然保護区（RNR）")],
    popupNotes: [], sourceOrg: INPN, sourceUrl: INPN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.6, loading: loading("自然保留區", "nature reserves", "自然保護区"),
  },
  {
    key: "frNatura2000", file: "fr_natura2000.pmtiles", sourceId: "fr-natura2000", srcMinzoom: 5, srcMaxzoom: 12, color: "#0c9743", count: 1_683,
    parts: [
      fill("fr-natura2000-habitats-fill", "habitats", 5, constGetter("sic")),
      fill("fr-natura2000-birds-fill", "birds", 5, constGetter("zps")),
    ],
    cats: NATURA_CATS,
    title: { props: ["name"], fallback: l3("Natura 2000 區", "Natura 2000 site", "Natura 2000 地域") },
    fields: [{ prop: "code", label: l3("站點代碼", "Site code", "サイトコード"), kind: "code" }, ...DEP_FIELDS],
    legendNotes: [l3("INPN Natura 2000：棲地指令區（SIC／ZSC）1,308 處與鳥類指令區（ZPS）375 處，兩者常重疊", "INPN Natura 2000: Habitats Directive sites (SIC/ZSC) and Birds Directive sites (ZPS), which often overlap", "INPN Natura 2000：生息地指令地域（SIC／ZSC）と鳥類指令地域（ZPS）。重なることが多い")],
    popupNotes: [], sourceOrg: INPN, sourceUrl: INPN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.45, loading: loading("Natura 2000", "Natura 2000", "Natura 2000"),
  },
  {
    key: "frRamsar", file: "fr_ramsar.pmtiles", sourceId: "fr-ramsar", srcMinzoom: 4, srcMaxzoom: 12, color: "#00daff", count: 51,
    parts: [fill("fr-ramsar-fill", "sites", 4, constGetter("ramsar"))],
    cats: one("ramsar", CYAN, "Ramsar 國際重要濕地", "Ramsar wetland of international importance", "ラムサール条約湿地"),
    title: { props: ["name"], fallback: l3("Ramsar 濕地", "Ramsar site", "ラムサール条約湿地") },
    fields: [{ prop: "code", label: l3("INPN 代碼", "INPN code", "INPN コード"), kind: "code" }, ...DEP_FIELDS],
    legendNotes: [l3("INPN Ramsar 國際重要濕地 51 處（含海外省；海外集體與南方領地的濕地不在範圍）", "INPN Ramsar wetlands of international importance (incl. overseas departments)", "INPN ラムサール条約湿地（海外県を含む）")],
    popupNotes: [], sourceOrg: INPN, sourceUrl: INPN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.5, loading: loading("Ramsar 濕地", "Ramsar sites", "ラムサール条約湿地"),
  },
  {
    key: "frBiotopeProtection", file: "fr_biotope_protection.pmtiles", sourceId: "fr-biotope-protection", srcMinzoom: 6, srcMaxzoom: 13, color: "#00b6a6", count: 1_107,
    parts: [fill("fr-biotope-protection-fill", "sites", 6, constGetter("apb"), { lowZoomHalo: { maxzoom: 10 } })],
    cats: one("apb", TEAL, "生物棲地保護令區（APPB）", "Biotope protection order (APPB)", "生息環境保護令区域（APPB）"),
    title: { props: ["name"], fallback: l3("棲地保護區", "Biotope protection area", "生息環境保護区域") },
    fields: [{ prop: "code", label: l3("INPN 代碼", "INPN code", "INPN コード"), kind: "code" }, ...DEP_FIELDS],
    legendNotes: [l3("INPN 省長令劃設的生物棲地保護區（APPB）1,107 處，多為小面積", "INPN prefectural biotope protection orders (APPB), mostly small", "INPN 県知事令による生息環境保護区域（APPB）。多くは小面積")],
    popupNotes: [], sourceOrg: INPN, sourceUrl: INPN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, opacity: 0.6, loading: loading("棲地保護區", "biotope protection areas", "生息環境保護区域"),
  },
  {
    key: "frSchools", file: "fr_schools.pmtiles", sourceId: "fr-schools", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 67_741, heat: { intensity: 2 },
    parts: [point("fr-schools-circle", "schools", 5, propGetter("type"))],
    cats: SCHOOL_CATS, otherLabel: l3("其他", "Other", "その他"),
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      { prop: "nature", label: l3("類型", "Type", "種別") },
      { prop: "sector", label: l3("公私立", "Sector", "設置者"), map: SECTOR_MAP },
      { prop: "priority_ed", label: l3("優先教育網（REP）", "Priority education network (REP)", "優先教育網（REP）") },
      { prop: "uai", label: l3("學校代碼（UAI）", "School code (UAI)", "学校コード（UAI）"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("教育部學校名錄 67,741 所（只取開辦中；小學 47,821、初中 9,028、高中 5,568）；電話、email、地址不輸出", "Ministry of Education school directory (open schools only); phone, email and address omitted", "国民教育省の学校名簿（開校中のみ）。電話・メール・住所は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Ministère de l'Éducation nationale — Annuaire de l'éducation", sourceUrl: "https://data.education.gouv.fr/explore/dataset/fr-en-annuaire-education/",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "frHealthFacilities", file: "fr_health_facilities.pmtiles", sourceId: "fr-health-facilities", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 9_819,
    parts: [point("fr-health-facilities-circle", "facilities", 5, propGetter("nature"))],
    cats: HEALTH_CATS, otherLabel: l3("其他醫療設施", "Other health facility", "その他の医療施設"),
    title: { props: ["name"], fallback: l3("醫療設施", "Health facility", "医療施設") },
    fields: [...ZAI_FIELDS],
    legendNotes: [l3("IGN BD TOPO「醫療」類區域 9,819 處（面轉代表點）：醫院 1,983、醫療院所 1,932、安養 5,904", "IGN BD TOPO health-category areas: 9,819 (polygons as points) — 1,983 hospitals, 1,932 care establishments, 5,904 care homes", "IGN BD TOPO「医療」区域 9,819（面を代表点に変換）：病院 1,983・医療施設 1,932・高齢者施設 5,904")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("醫療設施", "health facilities", "医療施設"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frDefibrillators", file: "fr_defibrillators.pmtiles", sourceId: "fr-defibrillators", srcMinzoom: 5, srcMaxzoom: 14, color: "#00b6a6", count: 191_895, heat: { intensity: 0.4 },
    parts: [point("fr-defibrillators-circle", "aed", 5, propGetter("access_free"), { small: true })],
    cats: AED_CATS, otherLabel: l3("取用條件未填", "Access not stated", "利用条件未記入"),
    title: { props: ["city"], fallback: l3("AED", "AED", "AED") },
    fields: [
      { prop: "access", label: l3("室內外", "Indoor / outdoor", "屋内外"), map: { "Intérieur": l3("室內", "Indoor", "屋内"), "Extérieur": l3("室外", "Outdoor", "屋外") } },
      { prop: "dae_id", label: l3("編號", "ID", "番号"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("衛生部 Géo'DAE 全國 AED 名冊 191,895 台（2026-12-04 版；公眾可自由取用 120,578）；設置單位聯絡人、電話、email 不輸出", "Ministry of Health Géo'DAE national AED register (2026-12-04); operator contact, phone and email omitted", "保健省 Géo'DAE 全国 AED 台帳（2026-12-04 版）。設置者の担当者・電話・メールは出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Ministère de la Santé — Géo'DAE", sourceUrl: "https://www.data.gouv.fr/datasets/geodae-base-nationale-des-defibrillateurs",
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("AED", "AEDs", "AED"),
  },
  {
    key: "frFireStations", file: "fr_fire_stations.pmtiles", sourceId: "fr-fire-stations", srcMinzoom: 5, srcMaxzoom: 14, color: "#ef4614", count: 5_703,
    parts: [point("fr-fire-stations-circle", "stations", 5, constGetter("fire"), { small: true })],
    cats: one("fire", ORANGE, "消防隊", "Fire station", "消防署"),
    title: { props: ["name"], fallback: l3("消防隊", "Fire station", "消防署") },
    fields: [...DEP_FIELDS],
    legendNotes: [l3("IGN BD TOPO「消防隊」區域 5,703 處（面轉代表點）", "IGN BD TOPO fire-station areas (polygons as points)", "IGN BD TOPO の消防署区域（面を代表点に変換）")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("消防隊", "fire stations", "消防署"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frPolice", file: "fr_police.pmtiles", sourceId: "fr-police", srcMinzoom: 5, srcMaxzoom: 14, color: "#2d82ff", count: 3_865,
    parts: [point("fr-police-circle", "stations", 5, propGetter("nature"))],
    cats: POLICE_CATS,
    title: { props: ["name"], fallback: l3("警察、憲兵", "Police / gendarmerie", "警察・憲兵") },
    fields: [{ prop: "nature_detail", label: l3("類型（BD TOPO）", "Type (BD TOPO)", "種別（BD TOPO）") }, ...DEP_FIELDS],
    legendNotes: [l3("IGN BD TOPO 憲兵隊 3,163 處與警察局 702 處（面轉代表點）；鄉間多由憲兵、城市由警察負責", "IGN BD TOPO police stations and gendarmeries (polygons as points); gendarmerie covers rural areas, police the cities", "IGN BD TOPO 警察署と憲兵隊（面を代表点に変換）。農村部は憲兵、都市部は警察が担当")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("警察、憲兵", "police", "警察・憲兵"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frJustice", file: "fr_justice.pmtiles", sourceId: "fr-justice", srcMinzoom: 5, srcMaxzoom: 14, color: "#978fff", count: 678,
    parts: [point("fr-justice-circle", "sites", 5, propGetter("nature"))],
    cats: JUSTICE_CATS,
    title: { props: ["name"], fallback: l3("法院、監所", "Court / prison", "裁判所・刑務所") },
    fields: [{ prop: "nature_detail", label: l3("類型（BD TOPO）", "Type (BD TOPO)", "種別（BD TOPO）") }, ...DEP_FIELDS],
    legendNotes: [l3("IGN BD TOPO 法院 479 處與監所 199 處（面轉代表點）", "IGN BD TOPO courthouses and prisons (polygons as points)", "IGN BD TOPO 裁判所と刑務所（面を代表点に変換）")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("法院、監所", "courts and prisons", "裁判所・刑務所"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frMuseums", file: "fr_museums_v2.pmtiles", sourceId: "fr-museums", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 2_140,
    parts: [point("fr-museums-circle", "museums", 4, propGetter("kind"))],
    cats: [
      idc("mdf", MAGENTA, "「法國博物館」認證館", "Musée de France (accredited museum)", "Musée de France（認定博物館）"),
      idc("other", VIOLET, "其他博物館（IGN 地形資料庫區域，未對應到認證名冊）", "Other museums (IGN BD TOPO areas not matched to the accredited register)", "その他の博物館（BD TOPO 区域、認定名簿と未対応）"),
    ],
    title: { props: ["name"], fallback: l3("博物館", "Museum", "博物館") },
    fields: [
      { prop: "domain", label: l3("主題領域（第一項）", "Main subject area", "主分野"), map: {
        archaeology: l3("考古", "Archaeology", "考古学"), decorative: l3("裝飾藝術", "Decorative arts", "装飾美術"), fine_arts: l3("美術", "Fine arts", "美術"),
        ethnology: l3("民族學", "Ethnology", "民族学"), history: l3("歷史", "History", "歴史"), modern_art: l3("現當代藝術", "Modern and contemporary art", "近現代美術"),
        nature_science: l3("自然科學", "Natural sciences", "自然科学"), technology: l3("技術與產業", "Technology and industry", "技術・産業"), photo: l3("攝影", "Photography", "写真"),
        science: l3("基礎科學", "Basic sciences", "基礎科学"), other: l3("其他", "Other", "その他") } },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      { prop: "appellation_date", label: l3("獲認證日期", "Accreditation date", "認定日") },
      ...DEP_FIELDS,
    ],
    legendNotes: [l3("博物館 2,140 處（v2）：文化部 Muséofile 的 Musée de France 認證博物館 1,214 處（含主題領域），加上 IGN BD TOPO 博物館區域中 300 m 內沒有認證館者 926 處（BD TOPO 另有 542 處與認證館同址，不重複收）；取代 2026-12-05 版（只有 BD TOPO 1,468 處、無分類）；電話不輸出", "Museums v2: 2,140 — 1,214 Musées de France accredited museums from the Ministry of Culture's Muséofile (with subject area) plus 926 IGN BD TOPO museum areas with no accredited museum within 300 m (another 542 BD TOPO areas coincide with accredited museums and are not repeated); replaces the 2026-12-05 version (BD TOPO only, 1,468, no categories); phone omitted", "博物館 v2：2,140 件。文化省 Muséofile の Musée de France 認定博物館 1,214 件（主分野つき）と、認定館が 300 m 以内にない IGN BD TOPO 博物館区域 926 件（認定館と同地点の 542 件は重複として除外）。2026-12-05 版（BD TOPO のみ 1,468 件・分類なし）を置換。電話は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Ministère de la Culture — Muséofile；IGN — BD TOPO®", sourceUrl: "https://www.data.gouv.fr/datasets/musees-de-france-base-museofile",
    license: LO2_L, fetchedAt: "2026-12-16", loading: loading("博物館", "museums", "博物館"), sourceNotes: [AREA_NOTE],
  },
  {
    key: "frCemeteries", file: "fr_cemeteries.pmtiles", sourceId: "fr-cemeteries", srcMinzoom: 5, srcMaxzoom: 14, color: "#94a3b8", count: 49_860, heat: { intensity: 2.5 },
    parts: [point("fr-cemeteries-circle", "cemeteries", 5, propGetter("nature"), { small: true })],
    cats: [
      cat("civil", ["Civil"], GREY, "一般墓園", "Civil cemetery", "一般墓地"),
      cat("military", ["Militaire"], AMBER, "法國軍人墓園", "French military cemetery", "フランス軍人墓地"),
      cat("foreign", ["Militaire étranger"], TEAL, "外國軍人墓園（英、美、德等）", "Foreign military cemetery (British, American, German…)", "外国軍人墓地（英・米・独など）"),
    ],
    otherLabel: l3("其他", "Other", "その他"),
    title: { props: ["name"], fallback: l3("墓園", "Cemetery", "墓地") },
    fields: [{ prop: "nature_detail", label: l3("類型（BD TOPO）", "Type (BD TOPO)", "種別（BD TOPO）") }, ...DEP_FIELDS],
    legendNotes: [l3("IGN BD TOPO 墓園 49,860 處（面轉代表點，低縮放抽稀）", "IGN BD TOPO cemeteries (polygons as points, thinned at low zoom)", "IGN BD TOPO 墓地（面を代表点に変換、低ズームでは間引き）")],
    popupNotes: [NEAREST], sourceOrg: IGN, sourceUrl: IGN_URL,
    license: LO2_L, fetchedAt: FR_FETCHED_AT, loading: loading("墓園", "cemeteries", "墓地"), sourceNotes: [AREA_NOTE],
  },
  ...FR_FILL_SPECS, // 補洞 10 層（2026-12-16）
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const frCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const FR_SPEC_BY_KEY: Readonly<Record<FrDataKey, FrLayerSpec>> = Object.fromEntries(FR_DATA_SPECS.map((s) => [s.key, s])) as Record<FrDataKey, FrLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 法國各層來源表；sourceInfo.ts 展開進國家包。 */
export const FR_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(FR_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
