/**
 * 馬爾他第 0–8 波（2026-12-12）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：Malta、Gozo、Comino 三島，6 個 region、68 個 local council（Comino 屬 Għajnsielem）；海上圖層含 25 海浬漁業管理區內的官方站位，不含義大利 Sicilia 側。
 * council 歸屬以 Planning Authority INSPIRE 行政區面空間判定（`lc_method`＝within／nearest／outside；outside＝海上，不歸 council）。
 * 授權：Malta 的 INSPIRE 服務（haleconnect 託管）很多是 CC BY-NC-ND 4.0，照上但原樣單獨成層、圖例標「非商用」；OSM（ODbL）與官方來源分開成層。
 * 免登入原則：13 個 403 入口網站本輪 HOLD、不開第三出口；替代來源圖例標「替代」。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/malta_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知；土地覆蓋用 Corine 標準色。地名照來源語言（馬爾他語），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { MtDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface MtLayerSpec extends PhLayerSpec<MtDataKey> {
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
/** 原值（類別 values 直接寫來源值時用）。 */
const raw = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
/** 字串前 n 字對照（地質單元代碼等）。 */
const prefixGetter = (prop: string, n: number, m: Readonly<Record<string, string>>, fallback = "other"): PhCatGetter => ({
  expr: ["match", ["slice", ["to-string", ["coalesce", ["get", prop], ""]], 0, n], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop]).slice(0, n)] ?? fallback,
});
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`馬爾他${zh}載入中`, `Loading Malta ${en}`, `マルタの${ja}を読み込み中`);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同奧地利、丹麥規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const MT_FETCHED_AT = "2026-12-12";
export const MT_SCOPE_NOTE = l3(
  "範圍：馬爾他 Malta、Gozo、Comino 三島，6 個 region、68 個 local council；海上圖層含官方站位，不含義大利 Sicilia 側",
  "Scope: Malta, Gozo and Comino — 6 regions, 68 local councils; marine layers include official offshore sites; the Sicilian side is not included",
  "範囲：マルタ・ゴゾ・コミノの 3 島、6 地域・68 地方議会。海域レイヤは公式の沖合地点を含む。シチリア側は対象外",
);
export const MT_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const NCND = l3("CC BY-NC-ND 4.0（非商用、不可改作，須標出處）", "CC BY-NC-ND 4.0 (non-commercial, no derivatives, attribution required)", "CC BY-NC-ND 4.0（非営利・改変禁止・出典表示必須）");
const NOCOND = l3("無使用條件（INSPIRE 服務 Fees：noConditionsApply），須標來源", "No conditions apply (INSPIRE service Fees: noConditionsApply); cite the source", "利用条件なし（INSPIRE サービス Fees：noConditionsApply）。出典表示");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const GISCO_LIC = l3("歐盟執委會再利用政策（2011/833/EU），須標出處", "European Commission reuse policy (2011/833/EU), attribution required", "欧州委員会の再利用方針（2011/833/EU）、出典表示必須");

const NC_NOTE = l3("非商用授權（CC BY-NC-ND 4.0）：原樣單獨成層，不與其他來源合併", "Non-commercial licence (CC BY-NC-ND 4.0): kept as published in its own layer, not merged with other sources", "非営利ライセンス（CC BY-NC-ND 4.0）：原データのまま単独レイヤとし、他ソースと統合しない");

/** haleconnect 託管的 Malta INSPIRE 服務 GetCapabilities。 */
const HC = (uuid: string) => `https://haleconnect.com/ows/services/org.1261.${uuid}_wfs?SERVICE=WFS&REQUEST=GetCapabilities`;
const PA = "Planning Authority Malta — INSPIRE（haleconnect）";
const ERA = "Environment and Resources Authority（ERA）— INSPIRE（haleconnect）";
const INSPIRE_MT = "Malta INSPIRE 服務（haleconnect 託管）";
const OSM = "OpenStreetMap contributors（Geofabrik malta 2026-12-10）";
const OSM_URL = "https://download.geofabrik.de/europe/malta.html";

const OSM_NOTE = l3("OSM 快照（2026-12-10）：馬爾他三島陸界 500 m 內，ODbL 與官方來源分開成層", "OSM snapshot (2026-12-10) within 500 m of the three islands; kept separate from official sources because of ODbL", "OSM スナップショット（2026-12-10）：3 島の陸地 500 m 以内。ODbL のため公式データと別レイヤ");
const OSM_ALT = l3("替代資料：官方名冊在 403 入口網站（本輪 HOLD），以 OSM 暫代；OSM 只收到有人標註的地點，沒有點不代表沒有設施", "Substitute data: the official register sits on a portal that returns 403 (on hold this round), so OSM is used; OSM only holds mapped places, and a missing point does not mean no facility", "代替データ：公式名簿は 403 を返すポータルにあり（今回は保留）、OSM で代用。OSM は登録済みの地点のみで、点がなくても施設がないとは限らない");

const LC_FIELDS: readonly PhField[] = [
  { prop: "lc_name", label: l3("地方議會（local council）", "Local council", "地方議会（local council）") },
  { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）") },
];
const NEAREST: PhNote = { text: l3("位置落在 council 界外（海岸、港區），council 取最近者", "Feature lies outside council polygons (coast or harbour); nearest council used", "地方議会の境界外（海岸・港湾）にあり、最寄りの議会を採用"), when: (p) => str(p.lc_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上要素，不歸屬任何 council", "Offshore feature, not assigned to a council", "海上の要素で、地方議会には属さない"), when: (p) => str(p.lc_method) === "outside" };
const LOC_NOTES: readonly PhNote[] = [NEAREST, OFFSHORE];
const OP: PhField = { prop: "operator", label: l3("營運者", "Operator", "運営者") };

const DESC: PhField = { prop: "description", label: l3("說明（原文）", "Description (original)", "説明（原文）") };
const ORIG = (prop: string): PhField => ({ prop, label: l3("類型（原文）", "Type (original)", "種別（原文）") });
const ID = (prop: string): PhField => ({ prop, label: l3("來源編號", "Source ID", "ソース ID"), kind: "code" });

/** 單一類別的點層共用寫法。 */
const CONST_POINT = (key: MtDataKey, slug: string, layer: string, color: string, count: number, label: L3, extra: Omit<MtLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "srcMaxzoom" | "color" | "count" | "parts" | "cats">): MtLayerSpec => ({
  key, file: `mt_${slug.replace(/-/g, "_")}.pmtiles`, sourceId: `mt-${slug}`, srcMinzoom: 4, srcMaxzoom: 14, color, count,
  parts: [point(`mt-${slug}-circle`, layer, 4, constGetter("all"))],
  cats: [idc("all", color, label.zh, label.en, label.ja)],
  ...extra,
});
/** 單一類別的面層共用寫法。 */
const CONST_FILL = (key: MtDataKey, slug: string, layer: string, color: string, count: number, label: L3, extra: Omit<MtLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "srcMaxzoom" | "color" | "count" | "parts" | "cats">, fillOpacity = 0.35): MtLayerSpec => ({
  key, file: `mt_${slug.replace(/-/g, "_")}.pmtiles`, sourceId: `mt-${slug}`, srcMinzoom: 4, srcMaxzoom: 14, color, count,
  parts: [fill(`mt-${slug}-fill`, layer, 4, constGetter("all"), { fillOpacity })],
  cats: [idc("all", color, label.zh, label.en, label.ja)],
  ...extra,
});

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界（放大後顯示）", "National boundary (when zoomed in)", "国境（拡大時に表示）", { parts: ["mt-admin-country-line"] }),
  idc("region", "#94a3b8", "區界（region 6，放大後顯示）", "Region boundary (6, shown when zoomed in)", "地域境界（6、拡大時に表示）", { parts: ["mt-admin-region-line"] }),
  idc("council", "#64748b", "地方議會界（local council 68，放大後顯示）", "Local council boundary (68, shown when zoomed in)", "地方議会境界（68、拡大時に表示）", { parts: ["mt-admin-council-line", "mt-admin-council-fill"] }),
];
export const MT_DENSITY_BREAKS = [500, 1000, 2000, 4000, 8000] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<500 人／km²", "<500 /km²", "<500 人／km²"),
  idc("p1", POP_COLORS[1], "500–999", "500–999", "500–999"),
  idc("p2", POP_COLORS[2], "1,000–1,999", "1,000–1,999", "1,000–1,999"),
  idc("p3", POP_COLORS[3], "2,000–3,999", "2,000–3,999", "2,000–3,999"),
  idc("p4", POP_COLORS[4], "4,000–7,999", "4,000–7,999", "4,000–7,999"),
  idc("p5", POP_COLORS[5], "≥8,000", "≥8,000", "≥8,000"),
  idc("nodata", MT_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;

// ═════════════════════════ 各層類別 ═════════════════════════

const PLACE_CATS: readonly PhCat[] = [
  cat("populated", ["P"], ORANGE, "聚落（P）", "Populated place (P)", "集落（P）", { radius: 5 }),
  cat("admin", ["A"], AMBER, "行政區（A）", "Administrative (A)", "行政区（A）"),
  cat("local", ["L"], GREY, "地區、區域（L）", "Locality or area (L)", "地区・区域（L）"),
  cat("spot", ["S"], MAGENTA, "建物、設施（S：飯店、教堂、堡壘等）", "Spot feature (S: hotels, churches, forts)", "建物・施設（S：ホテル・教会・砦など）"),
  cat("hydro", ["H"], BLUE, "水文（H：海灣、溪谷、港）", "Hydrographic (H: bays, valleys, harbours)", "水文（H：湾・涸れ谷・港）"),
  cat("terrain", ["T", "V", "R", "U"], TEAL, "地形、植被、道路、海底（T／V／R／U）", "Terrain, vegetation, roads, undersea (T/V/R/U)", "地形・植生・道路・海底（T／V／R／U）"),
];
const SCHOOL_CATS: readonly PhCat[] = [
  idc("early", CYAN, "學前（ISCED 0）", "Early childhood (ISCED 0)", "就学前（ISCED 0）"),
  idc("primary", AMBER, "初等（ISCED 1）", "Primary (ISCED 1)", "初等（ISCED 1）"),
  idc("secondary", ORANGE, "中等（ISCED 2–3，含跨級）", "Secondary (ISCED 2–3, incl. mixed)", "中等（ISCED 2–3、複数段階含む）"),
  idc("tertiary", MAGENTA, "高等（ISCED 5+）", "Tertiary (ISCED 5+)", "高等（ISCED 5+）", { radius: 5 }),
];
const SCHOOL_MAP: Readonly<Record<string, string>> = { "0": "early", "0-1": "early", "0-1-2": "early", "0-1-2-3": "early", "1": "primary", "1-2": "secondary", "1-2-3": "secondary", "2": "secondary", "2-3": "secondary", "3": "secondary", "5-6-7": "tertiary" };
const GRID_CATS: readonly PhCat[] = [
  idc("kv33", ORANGE, "33 kV 架空線", "33 kV overhead line", "33 kV 架空線", { parts: ["mt-enemalta-grid-33kv-line"] }),
  idc("kv11", AMBER, "11 kV 架空線", "11 kV overhead line", "11 kV 架空線", { parts: ["mt-enemalta-grid-11kv-line"] }),
  idc("substation", MAGENTA, "變電站", "Substation", "変電所", { parts: ["mt-enemalta-grid-substations-circle"] }),
];
const FUEL_CATS: readonly PhCat[] = [
  idc("fuel", ORANGE, "加油站", "Fuel station", "ガソリンスタンド", { parts: ["mt-fuel-oil-osm-fuel-circle"] }),
  cat("tank_fuel", ["fuel"], AMBER, "油品儲槽（燃料）", "Storage tank (fuel)", "貯油タンク（燃料）", { parts: ["mt-fuel-oil-osm-oil-circle"] }),
  cat("tank_oil", ["oil"], VIOLET, "油品儲槽（油）", "Storage tank (oil)", "貯油タンク（石油）", { parts: ["mt-fuel-oil-osm-oil-circle"] }),
];
const POWER_CATS: readonly PhCat[] = [
  idc("plant_fossil", ORANGE, "火力電廠（天然氣、柴油）", "Thermal plant (gas, gasoil)", "火力発電所（ガス・軽油）", { parts: ["mt-power-osm-plants-circle"], radius: 6 }),
  idc("plant_solar", AMBER, "太陽光電場", "Solar farm", "太陽光発電所", { parts: ["mt-power-osm-plants-circle"] }),
  idc("substation", MAGENTA, "變電站", "Substation", "変電所", { parts: ["mt-power-osm-substations-circle"] }),
  idc("cable", CYAN, "地下、海底電纜（含馬爾他–西西里聯絡線）", "Underground or submarine cable (incl. Malta–Sicily interconnector)", "地中・海底ケーブル（マルタ–シチリア連系線含む）", { parts: ["mt-power-osm-lines-line"] }),
  idc("line", BLUE, "架空線", "Overhead line", "架空線", { parts: ["mt-power-osm-lines-line"] }),
];
const SOLAR_CATS: readonly PhCat[] = [
  idc("solar", AMBER, "太陽光電", "Solar PV", "太陽光発電"),
  idc("wind", CYAN, "小型風機", "Small wind turbine", "小型風車", { radius: 5 }),
];
const ENV_CATS: readonly PhCat[] = [
  idc("air", CYAN, "空品測站", "Air quality station", "大気測定局", { parts: ["mt-env-monitoring-air-circle"], radius: 6 }),
  idc("prtr", ORANGE, "污染物排放登記設施（E-PRTR）", "Pollutant release register facility (E-PRTR)", "汚染物質排出登録施設（E-PRTR）", { parts: ["mt-env-monitoring-prtr-circle"] }),
];
const FLOOD_CATS: readonly PhCat[] = [
  cat("d0", ["0 to 0.1", "0 to 0.10"], "#bae6fd", "水深 0–0.1 m", "Depth 0–0.1 m", "水深 0–0.1 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d1", ["0.1 to 0.25", "0.10 to 0.25"], "#7dd3fc", "0.1–0.25 m", "0.1–0.25 m", "0.1–0.25 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d2", ["0.25 to 0.50"], "#38bdf8", "0.25–0.5 m", "0.25–0.5 m", "0.25–0.5 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d3", ["0.50 to 0.75"], "#0ea5e9", "0.5–0.75 m", "0.5–0.75 m", "0.5–0.75 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d4", ["0.75 to 1.00"], "#2563eb", "0.75–1 m", "0.75–1 m", "0.75–1 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d5", ["1.00 to 1.50"], "#4f46e5", "1–1.5 m", "1–1.5 m", "1–1.5 m", { parts: ["mt-flood-hazard-fill"] }),
  cat("d6", ["more than 1.50"], "#7c3aed", ">1.5 m", ">1.5 m", ">1.5 m", { parts: ["mt-flood-hazard-fill"] }),
  idc("risk", ORANGE, "顯著風險區（外框）", "Significant risk zone (outline)", "重大リスク区域（輪郭）", { parts: ["mt-flood-risk-line"] }),
];
const GEO_CATS: readonly PhCat[] = [
  idc("uc", "#d6a75c", "上珊瑚灰岩（Upper Coralline）", "Upper Coralline Limestone", "上部サンゴ石灰岩", { parts: ["mt-geology-bedrock-fill"] }),
  idc("gs", "#5f9e6e", "綠砂層（Greensand）", "Greensand", "グリーンサンド", { parts: ["mt-geology-bedrock-fill"] }),
  idc("bc", "#6b8fb3", "藍黏土（Blue Clay）", "Blue Clay", "ブルークレイ", { parts: ["mt-geology-bedrock-fill"] }),
  idc("gl", "#e8d9a8", "抱球蟲灰岩（Globigerina）", "Globigerina Limestone", "グロビゲリナ石灰岩", { parts: ["mt-geology-bedrock-fill"] }),
  idc("lc", "#b88a6a", "下珊瑚灰岩（Lower Coralline）", "Lower Coralline Limestone", "下部サンゴ石灰岩", { parts: ["mt-geology-bedrock-fill"] }),
  idc("fault", ORANGE, "斷層", "Fault", "断層", { parts: ["mt-geology-faults-line"] }),
  idc("doline", MAGENTA, "溶蝕沉陷邊界（doline）", "Doline or sinkhole margin", "ドリーネ・陥没穴の縁", { parts: ["mt-geology-subsidence-line"] }),
];
const GEO_MAP: Readonly<Record<string, string>> = { UC: "uc", GS: "gs", BC: "bc", Gu: "gl", Gm: "gl", Gl: "gl", LC: "lc" };
const RAD_CATS: readonly PhCat[] = [
  idc("air", CYAN, "空氣取樣點", "Air sampling point", "大気採取地点", { parts: ["mt-radiation-air-circle"] }),
  idc("soil", AMBER, "土壤取樣點", "Soil sampling point", "土壌採取地点", { parts: ["mt-radiation-soil-circle"] }),
  idc("water", BLUE, "水體取樣點", "Water sampling point", "水採取地点", { parts: ["mt-radiation-water-circle"] }),
];
const CARE_CATS: readonly PhCat[] = [
  cat("elderly", ["social_facility=nursing_home", "social_facility=assisted_living", "amenity=nursing_home"], VIOLET, "護理之家、輔助生活", "Nursing home, assisted living", "介護施設・サービス付き住宅", { radius: 5 }),
  cat("social", ["social_facility=group_home", "social_facility=shelter", "social_facility=day_care", "social_facility=office", "amenity=social_facility"], MAGENTA, "團體家屋、庇護、日照、社福據點", "Group home, shelter, day care, social facility", "グループホーム・シェルター・デイケア・福祉拠点"),
  cat("community", ["amenity=community_centre", "amenity=social_centre"], AMBER, "社區中心", "Community centre", "コミュニティセンター"),
  cat("ngo", ["office=ngo"], TEAL, "非營利組織辦公室", "NGO office", "NGO 事務所"),
];
const HEALTH_CATS: readonly PhCat[] = [
  cat("hospital", ["amenity=hospital"], ORANGE, "醫院", "Hospital", "病院", { radius: 6 }),
  cat("clinic", ["amenity=clinic"], AMBER, "診所、衛生所（health centre）", "Clinic or health centre", "診療所・保健センター"),
  cat("doctors", ["amenity=doctors"], CYAN, "醫師診間", "Doctors", "医院"),
  cat("dentist", ["amenity=dentist"], VIOLET, "牙醫", "Dentist", "歯科"),
];
const FISH_CATS: readonly PhCat[] = [
  idc("fmz", BLUE, "25 海浬漁業管理區與內水（外框）", "25 nm fisheries management zone and internal waters (outline)", "25 海里漁業管理水域と内水（輪郭）", { parts: ["mt-fisheries-fmz-line"] }),
  idc("trawl", AMBER, "拖網作業區（2012 修正）", "Trawling areas (2012 amendment)", "トロール操業区域（2012 改正）", { parts: ["mt-fisheries-trawling-fill"] }),
  idc("fad", ORANGE, "集魚裝置（FAD）佈放線", "Fish aggregating device (FAD) lines", "集魚装置（FAD）の敷設線", { parts: ["mt-fisheries-fads-line"] }),
];
const HARBOUR_CATS: readonly PhCat[] = [
  cat("route", ["Harbour Approach Route"], CYAN, "港口進場航道", "Harbour approach route", "港の進入航路"),
  cat("comms", ["Communication Infrastructure"], MAGENTA, "通訊設施廊道", "Communication infrastructure corridor", "通信施設の回廊"),
];
const PLATFORM_CATS: readonly PhCat[] = [
  cat("tide", ["Tide Gauge"], BLUE, "潮位站", "Tide gauge", "検潮所", { radius: 5 }),
  cat("mooring", ["Mooring"], TEAL, "錨碇觀測站", "Mooring", "係留観測点"),
  cat("radar", ["HF Radar Radial", "HF Radar Total"], MAGENTA, "高頻海流雷達", "HF radar", "HF 海洋レーダー"),
  cat("profile", ["XBT or XCTD Profiles", "Bottle Data"], AMBER, "剖面與採水（XBT／XCTD、採水瓶）", "Profiles and bottle data (XBT/XCTD, bottles)", "鉛直観測・採水（XBT／XCTD・採水瓶）"),
  cat("animal", ["Sea Mammals"], VIOLET, "海洋哺乳類標識", "Sea mammal tag", "海獣標識"),
];
const MEDITS_CATS: readonly PhCat[] = [
  cat("maerl", ["mixed maerl"], MAGENTA, "混合 Maerl（石灰藻床）", "Mixed maerl", "混合マール（石灰藻床）", { radius: 5 }),
  cat("silt", ["coarse silt", "medium silt", "very coarse silt"], AMBER, "粉砂", "Silt", "シルト"),
  cat("sand", ["very fine sand", "fine sand", "medium sand"], CYAN, "砂", "Sand", "砂"),
  cat("gravel", ["very fine gravel"], VIOLET, "礫", "Gravel", "礫"),
];
const MSFD_CATS: readonly PhCat[] = [
  idc("spoil", AMBER, "指定傾倒場（疏浚土石）", "Designated spoil ground", "指定投棄場（浚渫土）", { parts: ["mt-msfd-spoil-fill"] }),
  idc("ro", CYAN, "海水淡化廠（逆滲透）", "Reverse-osmosis desalination plant", "海水淡水化プラント（逆浸透）", { parts: ["mt-msfd-ro-circle"], radius: 6 }),
];
const OIL_CATS: readonly PhCat[] = [
  idc("area", AMBER, "油氣探勘開採指定區（外框）", "Designated hydrocarbon exploration area (outline)", "炭化水素探鉱指定区域（輪郭）", { parts: ["mt-offshore-oil-area-line"] }),
  idc("well", ORANGE, "離岸探勘井", "Offshore exploration well", "沖合探鉱井", { parts: ["mt-offshore-oil-wells-circle"], radius: 5 }),
];
const SEABED_CATS: readonly PhCat[] = [
  idc("posidonia", GREEN, "海神草（Posidonia）海草床", "Posidonia seagrass meadows", "ポシドニア海草藻場", { parts: ["mt-seabed-posidonia-fill"] }),
  idc("lithophyllum", MAGENTA, "Lithophyllum 石灰藻礁台", "Lithophyllum rims", "リソフィラム石灰藻礁", { parts: ["mt-seabed-lithophyllum-circle"] }),
];
const SEAMARK_MAP: Readonly<Record<string, string>> = {
  light_major: "light", light_minor: "light", landmark: "light",
  beacon_special_purpose: "beacon", beacon_cardinal: "beacon", buoy: "beacon", buoy_safe_water: "beacon", buoy_cardinal: "beacon", buoy_special_purpose: "beacon",
  wreck: "hazard", obstruction: "hazard", rock: "hazard", restricted_area: "hazard",
  harbour: "harbour", small_craft_facility: "harbour", mooring: "harbour", crane: "harbour",
};
const SEAMARK_CATS: readonly PhCat[] = [
  idc("light", AMBER, "燈塔、燈標、陸標", "Lights and landmarks", "灯台・灯標・陸標", { radius: 5 }),
  idc("beacon", CYAN, "立標、浮標", "Beacons and buoys", "立標・浮標"),
  idc("hazard", ORANGE, "沉船、障礙物、礁石、限制區", "Wrecks, obstructions, rocks, restricted areas", "沈船・障害物・岩礁・制限区域"),
  idc("harbour", BLUE, "港區設施（港、繫泊、小艇設施、起重機）", "Harbour facilities (harbours, moorings, small-craft facilities, cranes)", "港湾施設（港・係留・小型船施設・クレーン）"),
];
const SWIM_CATS: readonly PhCat[] = [
  cat("swim", ["Swimming Zone"], CYAN, "游泳區", "Swimming zone", "遊泳区域"),
  cat("dive", ["Dive Site"], VIOLET, "潛水點", "Dive site", "ダイビングスポット"),
];
const WRECK_CATS: readonly PhCat[] = [
  idc("marker", ORANGE, "沉船位置（代表點）", "Wreck (representative point)", "沈船位置（代表点）", { parts: ["mt-wreck-markers-circle"], radius: 5 }),
  idc("zone", AMBER, "禁區範圍（放大後顯示）", "Exclusion zone (when zoomed in)", "立入禁止範囲（拡大時に表示）", { parts: ["mt-wreck-zones-line"] }),
];
const ART17_CATS: readonly PhCat[] = [
  idc("marine", BLUE, "海域與海岸棲地（11xx–12xx）", "Marine and coastal habitats (11xx–12xx)", "海域・海岸の生息地（11xx–12xx）"),
  idc("dune", AMBER, "沙丘、鹽沼（13xx–21xx）", "Salt marshes and dunes (13xx–21xx)", "塩沼・砂丘（13xx–21xx）"),
  idc("scrub", GREEN, "灌叢、草地、林地（5xxx–9xxx）", "Scrub, grassland and woodland (5xxx–9xxx)", "低木林・草地・森林（5xxx–9xxx）"),
  idc("rock", VIOLET, "岩壁、洞穴與其他（3xxx、8xxx）", "Rocky habitats, caves and others (3xxx, 8xxx)", "岩場・洞窟ほか（3xxx、8xxx）"),
];
/** 棲地代碼首碼 → 大類（Habitats Directive Annex I）。 */
const ART17_GETTER: PhCatGetter = {
  expr: ["match", ["slice", ["to-string", ["coalesce", ["get", "code"], ""]], 0, 1], "1", ["case", ["<", ["to-number", ["get", "code"]], 1300], "marine", "dune"], "2", "dune", "3", "rock", "8", "rock", "scrub"],
  js: (p) => {
    const c = str(p.code);
    if (c.startsWith("1")) return Number(c) < 1300 ? "marine" : "dune";
    if (c.startsWith("2")) return "dune";
    if (c.startsWith("3") || c.startsWith("8")) return "rock";
    return "scrub";
  },
};
const IAS_CATS: readonly PhCat[] = [
  cat("pennisetum", ["Pennisetum setaceum"], AMBER, "羽絨狼尾草（Pennisetum setaceum）", "Fountain grass (Pennisetum setaceum)", "ファウンテングラス（Pennisetum setaceum）"),
  cat("crayfish", ["Procambarus clarkii", "Procambarus virginalis", "Pacifastacus leniusculus"], ORANGE, "外來螯蝦（克氏原螯蝦等 3 種）", "Invasive crayfish (3 species)", "外来ザリガニ（3 種）"),
  cat("other_sp", ["Eichhornia crassipes", "Trachemys scripta"], VIOLET, "布袋蓮、紅耳龜", "Water hyacinth, pond slider", "ホテイアオイ・アカミミガメ"),
];
const SPED_CATS: readonly PhCat[] = [
  idc("landscape", GREEN, "高景觀敏感區（AHLS）", "Areas of high landscape sensitivity", "景観重要地域（AHLS）", { parts: ["mt-landscape-sped-landscape-fill"] }),
  idc("coastal", CYAN, "海岸帶（Coastal Zone）", "Coastal zone", "沿岸帯", { parts: ["mt-landscape-sped-coastal-fill"] }),
];
/** Corine L2 代碼 → 類別（顏色取 Corine 標準色）。 */
const CLC_MAP: Readonly<Record<string, string>> = { "11": "urban", "12": "industrial", "13": "mine", "14": "green_urban", "21": "arable", "22": "permanent", "24": "mixed_agri", "31": "forest", "32": "shrub", "33": "sparse", "42": "saline" };
const CLC_CATS: readonly PhCat[] = [
  idc("urban", "#e6004d", "城市紋理（111、112）", "Urban fabric (111, 112)", "市街地（111、112）"),
  idc("industrial", "#cc4df2", "工商業與交通用地（121–124）", "Industrial, commercial and transport units (121–124)", "工業・商業・交通用地（121–124）"),
  idc("mine", "#a600cc", "採礦、棄置場、工地（131–133）", "Mines, dumps and construction sites (131–133)", "採掘地・投棄場・工事現場（131–133）"),
  idc("green_urban", "#ffa6ff", "都市綠地與休閒設施（141、142）", "Green urban and leisure areas (141, 142)", "都市緑地・レジャー施設（141、142）"),
  idc("arable", "#ffffa8", "旱作耕地（211）", "Non-irrigated arable land (211)", "非灌漑耕地（211）"),
  idc("permanent", "#e68000", "葡萄園（221）", "Vineyards (221)", "ブドウ園（221）"),
  idc("mixed_agri", "#ffe64d", "混合農地（242、243）", "Heterogeneous agricultural areas (242, 243)", "混合農地（242、243）"),
  idc("forest", "#80ff00", "森林（312、313）", "Forests (312, 313)", "森林（312、313）"),
  idc("shrub", "#a6e64d", "硬葉灌叢（323）", "Sclerophyllous vegetation (323)", "硬葉樹低木林（323）"),
  idc("sparse", "#ccffcc", "稀疏植被（333）", "Sparsely vegetated areas (333)", "植生がまばらな土地（333）"),
  idc("saline", "#e6e6ff", "鹽田（422）", "Salines (422)", "塩田（422）"),
];
const EMERGENCY_CATS: readonly PhCat[] = [
  cat("police", ["amenity=police"], BLUE, "警察局、派出所", "Police station", "警察署・交番"),
  cat("fire", ["amenity=fire_station"], ORANGE, "消防站", "Fire station", "消防署", { radius: 5 }),
  cat("court", ["amenity=courthouse"], VIOLET, "法院", "Courthouse", "裁判所"),
  cat("prison", ["amenity=prison"], GREY, "監獄", "Prison", "刑務所"),
];
const AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], CYAN, "國際機場", "International airport", "国際空港", { radius: 7 }),
  cat("heliport", ["heliport"], VIOLET, "直升機場", "Heliport", "ヘリポート", { radius: 5 }),
];
const FERRY_CATS: readonly PhCat[] = [
  idc("route", CYAN, "渡輪、遊船航線", "Ferry or cruise route", "フェリー・遊覧船航路", { parts: ["mt-ferry-osm-routes-line"] }),
  idc("terminal", BLUE, "渡輪碼頭", "Ferry terminal", "フェリーターミナル", { parts: ["mt-ferry-osm-terminals-circle"], radius: 5 }),
];
const HUB_CATS: readonly PhCat[] = [
  cat("marina", ["leisure=marina"], CYAN, "遊艇港", "Marina", "マリーナ", { parts: ["mt-hubs-osm-hubs-circle"] }),
  cat("lighthouse", ["man_made=lighthouse"], AMBER, "燈塔", "Lighthouse", "灯台", { parts: ["mt-hubs-osm-hubs-circle"], radius: 5 }),
  cat("port", ["landuse=industrial"], BLUE, "港區（工業港）", "Port area (industrial)", "港湾地区（工業港）", { parts: ["mt-hubs-osm-hubs-circle"] }),
  cat("aerodrome", ["aeroway=aerodrome"], VIOLET, "機場（OSM）", "Aerodrome (OSM)", "空港（OSM）", { parts: ["mt-hubs-osm-hubs-circle"] }),
  cat("pier", ["pier"], GREY, "突堤、棧橋", "Pier", "桟橋", { parts: ["mt-hubs-osm-breakwaters-line"] }),
  cat("breakwater", ["breakwater"], TEAL, "防波堤", "Breakwater", "防波堤", { parts: ["mt-hubs-osm-breakwaters-line"] }),
];
const ROAD_MAP: Readonly<Record<string, string>> = { trunk: "trunk", trunk_link: "trunk", primary: "primary", primary_link: "primary", secondary: "secondary", secondary_link: "secondary", tertiary: "tertiary", tertiary_link: "tertiary", unclassified: "minor", residential: "minor", living_street: "minor", pedestrian: "minor", service: "service" };
const ROAD_CATS: readonly PhCat[] = [
  idc("trunk", ORANGE, "幹道（trunk）", "Trunk road", "幹線道路（trunk）"),
  idc("primary", AMBER, "主要道路（primary）", "Primary road", "主要道路（primary）"),
  idc("secondary", CYAN, "次要道路（secondary）", "Secondary road", "二級道路（secondary）"),
  idc("tertiary", TEAL, "三級道路（tertiary）", "Tertiary road", "三級道路（tertiary）"),
  idc("minor", GREY, "地方道路、住宅區街道、行人街", "Local, residential and pedestrian streets", "地方道路・住宅街・歩行者道路"),
  idc("service", "#64748b", "服務道路（service）", "Service road", "サービス道路（service）"),
];
const STOP_CATS: readonly PhCat[] = [
  cat("shelter", ["yes"], CYAN, "公車站（有候車亭）", "Bus stop with shelter", "バス停（上屋あり）", { parts: ["mt-transit-stops-osm-stops-circle"] }),
  cat("no_shelter", ["no"], BLUE, "公車站（無候車亭）", "Bus stop without shelter", "バス停（上屋なし）", { parts: ["mt-transit-stops-osm-stops-circle"] }),
  idc("unknown", GREY, "公車站（候車亭未填）", "Bus stop (shelter not recorded)", "バス停（上屋の記入なし）", { parts: ["mt-transit-stops-osm-stops-circle"] }),
  idc("station", ORANGE, "公車轉運站", "Bus station", "バスターミナル", { parts: ["mt-transit-stops-osm-stations-circle"], radius: 6 }),
];
const BUILDING_MAP: Readonly<Record<string, string>> = {
  house: "residential", apartments: "residential", residential: "residential", semidetached_house: "residential", detached: "residential", bungalow: "residential", terrace: "residential",
  industrial: "industrial", warehouse: "industrial", greenhouse: "industrial", farm_auxiliary: "industrial", farm: "industrial",
  retail: "commercial", commercial: "commercial", office: "commercial", hotel: "commercial",
  school: "public", university: "public", hospital: "public", church: "public", chapel: "public",
};
const BUILDING_CATS: readonly PhCat[] = [
  idc("residential", AMBER, "住宅", "Residential", "住宅"),
  idc("commercial", MAGENTA, "商業、辦公、旅館", "Commercial, office, hotel", "商業・事務所・ホテル"),
  idc("industrial", VIOLET, "工業、倉儲、農用", "Industrial, warehouse, farm", "工業・倉庫・農業用"),
  idc("public", CYAN, "學校、醫院、教堂", "Schools, hospitals, churches", "学校・病院・教会"),
];
const WASTE_CATS: readonly PhCat[] = [
  cat("container", ["container"], GREEN, "回收箱", "Recycling container", "回収ボックス", { parts: ["mt-waste-osm-recycling-circle"] }),
  cat("centre", ["centre", "reverse_vending_machine"], TEAL, "回收中心、自動回收機", "Recycling centre or reverse vending machine", "リサイクルセンター・自動回収機", { parts: ["mt-waste-osm-recycling-circle"], radius: 5 }),
  cat("wastewater", ["man_made=wastewater_plant"], CYAN, "污水處理廠", "Wastewater plant", "下水処理場", { parts: ["mt-waste-osm-facilities-circle"], radius: 6 }),
  cat("waste_site", ["landuse=industrial", "amenity=waste_transfer_station", "landuse=landfill"], ORANGE, "轉運站、掩埋場、資源場", "Transfer station, landfill, civic amenity site", "中継施設・埋立地・資源回収場", { parts: ["mt-waste-osm-facilities-circle"], radius: 6 }),
];
const GW_CATS: readonly PhCat[] = [
  idc("gw", BLUE, "地下水監測站", "Groundwater monitoring station", "地下水観測所", { parts: ["mt-groundwater-gw-circle"] }),
  idc("gwsw", TEAL, "地下水、地表水監測站（WFD）", "Groundwater/surface-water station (WFD)", "地下水・地表水観測所（WFD）", { parts: ["mt-groundwater-gwsw-circle"] }),
];
const WATER_CATS: readonly PhCat[] = [
  cat("reservoir", ["reservoir", "basin"], BLUE, "蓄水池、蓄水槽", "Reservoir or basin", "貯水池・貯水槽", { parts: ["mt-water-osm-water-fill"] }),
  cat("wastewater", ["wastewater"], VIOLET, "污水池", "Wastewater pond", "汚水池", { parts: ["mt-water-osm-water-fill"] }),
  cat("natural", ["pond", "lake", "lagoon", "river", "canal", "fjord", "fountain"], CYAN, "池塘、湖、潟湖、水道", "Pond, lake, lagoon, channel", "池・湖・潟湖・水路", { parts: ["mt-water-osm-water-fill"] }),
  cat("stream", ["stream", "river"], TEAL, "溪谷水道（wied）", "Valley stream (wied)", "涸れ谷の水路（wied）", { parts: ["mt-water-osm-waterways-line"] }),
  cat("drain", ["drain", "ditch", "canal"], GREY, "排水溝、渠道", "Drain, ditch or canal", "排水路・溝・運河", { parts: ["mt-water-osm-waterways-line"] }),
];

// ═════════════════════════ 規格 ═════════════════════════

export const MT_DATA_SPECS: readonly MtLayerSpec[] = [
  // ───────── 底圖 ─────────
  {
    key: "mtAdminBoundaries", file: "mt_admin_boundaries.pmtiles", sourceId: "mt-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 14, color: "#9ca3af", count: 75,
    parts: [
      line("mt-admin-council-line", "council", 4, constGetter("council"), { lineWidth: { council: [0.4, 1] } }),
      line("mt-admin-region-line", "region", 3, constGetter("region"), { lineWidth: { region: [1.2, 2] } }),
      line("mt-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍
      fill("mt-admin-council-fill", "council", 4, constGetter("council"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["lc_name", "rg_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "lc_name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "lc_name" },
      { prop: "lc_code", label: l3("council 代碼", "Council code", "議会コード"), kind: "code" },
      { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）") },
      { prop: "population", label: l3("人口（NSO 2025）", "Population (NSO 2025)", "人口（NSO 2025）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
    ],
    legendNotes: [
      l3("Planning Authority INSPIRE 行政區：6 個 region、68 個 local council（Comino 屬 Għajnsielem）；人口為 NSO 2025，68 council 合計 588,254 人，等於全國總數", "Planning Authority INSPIRE administrative units: 6 regions and 68 local councils (Comino belongs to Għajnsielem); population from NSO 2025, the 68 councils total 588,254, equal to the national total", "Planning Authority の INSPIRE 行政区域：6 地域・68 地方議会（コミノはガージンシーレム所属）。人口は NSO 2025、68 議会合計 588,254 人で全国総数と一致"),
      MT_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: `${PA} AdministrativeUnit；NSO IRIS；Office of the Address Registrar`, sourceUrl: HC("27899a9f-4361-4e9c-a73e-148512500919"),
    license: CCBY4, fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "mtPopulation", file: "mt_admin_boundaries.pmtiles", sourceId: "mt-population", srcMinzoom: 2, srcMaxzoom: 14, color: "#f59e0b", count: 68,
    parts: [fill("mt-population-council-fill", "council", 4, bandGetter("density_per_km2", MT_DENSITY_BREAKS, BANDS6))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²，local council）", "Population density (people per km², local councils)", "人口密度（km² あたり、地方議会）"),
    title: { props: ["lc_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口（NSO 2025）", "Population (NSO 2025)", "人口（NSO 2025）"), kind: "num" },
      { prop: "pct_female", label: l3("女性比例", "Female share", "女性比率"), kind: "num", digits: 1, unit: "%" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）") },
    ],
    legendNotes: [
      l3("NSO IRIS 2025 人口÷council 陸地面積：68 council 合計 588,254 人；密度 104（Għarb 一帶）到 18,187 人／km²（港區小 council）", "NSO IRIS 2025 population ÷ council land area: 68 councils total 588,254; density ranges from 104 to 18,187 people/km² (small harbour councils)", "NSO IRIS 2025 人口÷議会の陸地面積：68 議会合計 588,254 人。密度は 104 から 18,187 人／km²（港湾部の小議会）"),
    ],
    popupNotes: [], sourceOrg: "National Statistics Office Malta — IRIS DF_TOT_POP_BY_REG_DIST_LOC", sourceUrl: "https://irisapi.nso.gov.mt/",
    license: UNSTATED, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "mtPlacenames", file: "mt_placenames.pmtiles", sourceId: "mt-placenames", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 2_924,
    parts: [point("mt-placenames-circle", "places", 4, raw("fclass"), { small: true })],
    cats: PLACE_CATS, otherColor: GREY, otherLabel: l3("其他", "Other", "その他"), defaultCats: ["populated", "admin", "spot", "hydro", "terrain"],
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [{ prop: "fcode", label: l3("GeoNames 類型代碼", "GeoNames feature code", "GeoNames 種別コード"), kind: "code" }, { prop: "population", label: l3("人口（GeoNames）", "Population (GeoNames)", "人口（GeoNames）"), kind: "num" }, ...LC_FIELDS],
    legendNotes: [l3("GeoNames 馬爾他地名 2,924 筆（地區 1,191、設施 833、水文 291、聚落 287、地形 242、行政 75）；預設不開「地區」類（多為 LCTY 小地名）", "GeoNames Malta: 2,924 names (localities 1,191, spots 833, hydrographic 291, populated places 287, terrain 242, administrative 75); the locality class (mostly small LCTY names) is off by default", "GeoNames マルタ地名 2,924 件（地区 1,191・施設 833・水文 291・集落 287・地形 242・行政 75）。「地区」は既定で非表示（主に LCTY の小地名）")],
    popupNotes: [NEAREST], sourceOrg: "GeoNames", sourceUrl: "https://download.geonames.org/export/dump/",
    license: CCBY4, fetchedAt: MT_FETCHED_AT, loading: loading("地名", "place names", "地名"),
  },
  // ───────── 交通 ─────────
  {
    key: "mtRoadsOsm", file: "mt_roads_osm.pmtiles", sourceId: "mt-roads-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 27_469,
    parts: [line("mt-roads-osm-line", "roads", 4, mapGetter("highway", ROAD_MAP), { lineWidth: { trunk: [1, 2.4], primary: [0.9, 2], secondary: [0.7, 1.6], tertiary: [0.6, 1.3], minor: [0.3, 0.9], service: [0.25, 0.7], other: [0.3, 0.8] } })],
    cats: ROAD_CATS, defaultCats: ["trunk", "primary", "secondary", "tertiary"],
    title: { props: ["name", "ref"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "ref", label: l3("道路編號", "Road number", "道路番号"), kind: "code" }, ORIG("highway"), ...LC_FIELDS],
    legendNotes: [l3("OSM highway 道路 27,469 段（住宅區街道 9,828、服務道路 8,819、幹道 1,307、主要 1,113、次要 1,747、三級 1,944）；預設只開三級以上", "OSM highways: 27,469 segments (residential 9,828, service 8,819, trunk 1,307, primary 1,113, secondary 1,747, tertiary 1,944); only tertiary and above are on by default", "OSM 道路 27,469 区間（住宅街 9,828・サービス道路 8,819・幹線 1,307・主要 1,113・二級 1,747・三級 1,944）。既定は三級以上のみ表示"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("道路", "roads", "道路"),
  },
  {
    key: "mtTransitStopsOsm", file: "mt_transit_stops_osm.pmtiles", sourceId: "mt-transit-stops-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 2_164,
    parts: [
      point("mt-transit-stops-osm-stops-circle", "bus_stops", 4, mapGetter("shelter", { yes: "yes", no: "no" }, "unknown"), { small: true }),
      point("mt-transit-stops-osm-stations-circle", "bus_stations", 4, constGetter("station")),
    ],
    cats: STOP_CATS,
    title: { props: ["name"], fallback: l3("公車站", "Bus stop", "バス停") },
    fields: [{ prop: "ref", label: l3("站牌編號", "Stop number", "停留所番号"), kind: "code" }, ...LC_FIELDS],
    legendNotes: [l3("OSM 公車站 2,154 處（有候車亭 477、無 1,028、未填 649）與轉運站 10 處；Malta Public Transport 官方 GTFS 在 403 入口網站，本輪 HOLD", "OSM bus stops: 2,154 (with shelter 477, without 1,028, not recorded 649) and 10 bus stations; the official Malta Public Transport GTFS is on a portal that returns 403 and is on hold this round", "OSM バス停 2,154（上屋あり 477・なし 1,028・未記入 649）とバスターミナル 10。Malta Public Transport の公式 GTFS は 403 ポータルにあり今回は保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("公車站", "bus stops", "バス停"),
  },
  {
    key: "mtAirports", file: "mt_airports.pmtiles", sourceId: "mt-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 3,
    parts: [point("mt-airports-circle", "airports", 4, raw("type"))],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [{ prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" }, { prop: "iata", label: l3("IATA", "IATA", "IATA"), kind: "code" }, { prop: "elevation_ft", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "ft" }, ...LC_FIELDS],
    legendNotes: [l3("OurAirports：Malta International（LMML）與 2 座直升機場（含 Gozo Xewkija）", "OurAirports: Malta International (LMML) and 2 heliports (incl. Xewkija, Gozo)", "OurAirports：マルタ国際空港（LMML）とヘリポート 2（ゴゾのシェウキヤ含む）")],
    popupNotes: [], sourceOrg: "OurAirports", sourceUrl: "https://ourairports.com/countries/MT/",
    license: l3("Public Domain（OurAirports 專案自述）", "Public Domain (as stated by OurAirports)", "パブリックドメイン（OurAirports の記載）"), fetchedAt: MT_FETCHED_AT, loading: loading("機場", "airports", "空港"),
  },
  {
    key: "mtFerryOsm", file: "mt_ferry_osm.pmtiles", sourceId: "mt-ferry-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 53,
    parts: [
      line("mt-ferry-osm-routes-line", "routes", 4, constGetter("route"), { dashed: true, lineWidth: { route: [0.8, 1.8] } }),
      point("mt-ferry-osm-terminals-circle", "terminals", 4, constGetter("terminal")),
    ],
    cats: FERRY_CATS,
    // 虛線已有自己的分類列；不顯示共用預設「虛線：地下、海底電纜」
    dashLabel: null,
    title: { props: ["name"], fallback: l3("渡輪", "Ferry", "フェリー") },
    fields: [OP, ...LC_FIELDS],
    legendNotes: [l3("開放街圖的渡輪航線 18 條（Gozo Channel、Valletta–Sliema、港灣遊船等）與碼頭 35 處；Transport Malta 官方航線在 403 入口網站，本次未收錄", "OSM ferry routes: 18 (Gozo Channel, Valletta–Sliema, harbour cruises) and 35 terminals; official Transport Malta routes are on a 403 portal and on hold this round", "OSM のフェリー航路 18（ゴゾ海峡・バレッタ–スリーマ・港内遊覧など）とターミナル 35。Transport Malta の公式航路は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("渡輪", "ferries", "フェリー"),
  },
  {
    key: "mtHubsOsm", file: "mt_hubs_osm.pmtiles", sourceId: "mt-hubs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 143,
    parts: [
      line("mt-hubs-osm-breakwaters-line", "breakwaters", 4, raw("man_made"), { lineWidth: { pier: [0.6, 1.6], breakwater: [1, 2.4], other: [0.6, 1.6] } }),
      point("mt-hubs-osm-hubs-circle", "hubs", 4, raw("kind")),
    ],
    cats: HUB_CATS,
    title: { props: ["name"], fallback: l3("港埠設施", "Port facility", "港湾施設") },
    fields: [ORIG("kind"), ORIG("man_made"), ...LC_FIELDS],
    legendNotes: [l3("OSM 遊艇港 11、燈塔 6、港區 3、機場 2（代表點），突堤 117、防波堤 4（線）；官方港埠名冊在 403 入口網站，本輪 HOLD", "OSM marinas 11, lighthouses 6, port areas 3, aerodromes 2 (points); piers 117 and breakwaters 4 (lines); the official port register is on a 403 portal and on hold this round", "OSM マリーナ 11・灯台 6・港湾地区 3・空港 2（代表点）、桟橋 117・防波堤 4（線）。公式の港湾名簿は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("港埠設施", "port facilities", "港湾施設"),
  },
  CONST_POINT("mtPortsEmodnet", "ports-emodnet", "ports", "#00b6a6", 4, l3("港口（統計代表點）", "Port (statistical point)", "港湾（統計代表点）"), {
    title: { props: ["name"], fallback: l3("港口", "Port", "港湾") },
    fields: [{ prop: "port_id", label: l3("UN/LOCODE", "UN/LOCODE", "UN/LOCODE"), kind: "code" }, ...LC_FIELDS],
    legendNotes: [l3("EMODnet 港口位置（源自 Eurostat 港口名單）：Valletta、Marsaxlokk、Ċirkewwa、Mġarr 4 港；點位為統計用代表點，可能離碼頭數百公尺", "EMODnet port locations (from the Eurostat port list): Valletta, Marsaxlokk, Ċirkewwa and Mġarr; points are statistical representatives and may be a few hundred metres off the quay", "EMODnet 港湾位置（Eurostat 港湾リスト由来）：バレッタ・マルサシュロック・チルケウワ・イムジャールの 4 港。統計用の代表点で岸壁から数百 m ずれることがある")],
    popupNotes: [NEAREST], sourceOrg: "EMODnet Human Activities — portlocations", sourceUrl: "https://emodnet.ec.europa.eu/en/human-activities",
    license: UNSTATED, fetchedAt: MT_FETCHED_AT, loading: loading("港口", "ports", "港湾"),
  }),
  // ───────── 教育、醫療、社福 ─────────
  {
    key: "mtSchools", file: "mt_schools.pmtiles", sourceId: "mt-schools", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 200,
    parts: [point("mt-schools-circle", "schools", 4, mapGetter("levels", SCHOOL_MAP))],
    cats: SCHOOL_CATS, otherColor: GREY, otherLabel: l3("層級未填（X）", "Level not recorded (X)", "段階未記入（X）"),
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [{ prop: "levels", label: l3("ISCED 層級（原碼）", "ISCED levels (raw)", "ISCED 段階（原コード）"), kind: "code" }, ...LC_FIELDS],
    legendNotes: [l3("Eurostat GISCO 教育機構（源自馬爾他官方名冊）：200 所；以 ISCED 最低層級分類，跨級學校歸中等；電話、地址不輸出", "Eurostat GISCO education (from the Maltese official register): 200 institutions, classed by lowest ISCED level; schools spanning levels count as secondary; phone and address not published", "Eurostat GISCO 教育機関（マルタ公式名簿由来）：200。ISCED の最低段階で分類し、複数段階の学校は中等扱い。電話・住所は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Eurostat GISCO — education", sourceUrl: "https://ec.europa.eu/eurostat/web/gisco/geodata/basic-services",
    license: GISCO_LIC, fetchedAt: MT_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "mtHospitalsOsm", file: "mt_hospitals_osm.pmtiles", sourceId: "mt-hospitals-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 76,
    parts: [point("mt-hospitals-osm-circle", "health", 4, raw("kind"))],
    cats: HEALTH_CATS,
    title: { props: ["name"], fallback: l3("醫療院所", "Health facility", "医療機関") },
    fields: [OP, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 醫院 14、診所與衛生所 32、醫師診間 10、牙醫 20；衛生部名冊在 403 入口網站，本輪 HOLD", "OSM hospitals 14, clinics and health centres 32, doctors 10, dentists 20; the Ministry for Health register is on a 403 portal and on hold this round", "OSM 病院 14・診療所と保健センター 32・医院 10・歯科 20。保健省の名簿は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("醫療院所", "health facilities", "医療機関"),
  },
  CONST_POINT("mtPharmacies", "pharmacies", "pharmacies", "#00b6a6", 260, l3("持照藥局", "Licensed pharmacy", "許可薬局"), {
    title: { props: ["name"], fallback: l3("藥局", "Pharmacy", "薬局") },
    fields: [{ prop: "locality", label: l3("所在地（原文）", "Locality (original)", "所在地（原文）"), unlessSameAs: "lc_name" }, ...LC_FIELDS],
    legendNotes: [l3("Medicines Authority 持照藥局名冊 260 家（data.gov.mt Pharmacy API）；營業時間、電話不輸出", "Medicines Authority licensed pharmacies: 260 (data.gov.mt Pharmacy API); opening hours and phone not published", "医薬品庁の許可薬局 260（data.gov.mt Pharmacy API）。営業時間・電話は出力しない")],
    popupNotes: [], sourceOrg: "Medicines Authority Malta — data.gov.mt Pharmacy API", sourceUrl: "https://data.gov.mt/",
    license: CCBY4, fetchedAt: MT_FETCHED_AT, loading: loading("藥局", "pharmacies", "薬局"),
  }),
  {
    key: "mtCareOsm", file: "mt_care_osm.pmtiles", sourceId: "mt-care-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 68,
    parts: [point("mt-care-osm-circle", "care", 4, raw("kind"))],
    cats: CARE_CATS,
    title: { props: ["name"], fallback: l3("社福據點", "Social facility", "福祉拠点") },
    fields: [OP, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 護理之家與輔助生活 9、團體家屋與社福據點 18、社區中心 22、非營利組織 19；Active Ageing 官方名冊在 403 入口網站，本輪 HOLD", "OSM nursing homes and assisted living 9, group homes and social facilities 18, community centres 22, NGOs 19; the official Active Ageing register is on a 403 portal and on hold this round", "OSM 介護施設等 9・グループホーム等 18・コミュニティセンター 22・NGO 19。Active Ageing の公式名簿は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("社福據點", "social facilities", "福祉拠点"),
  },
  // ───────── 安全 ─────────
  {
    key: "mtEmergencyOsm", file: "mt_emergency_osm.pmtiles", sourceId: "mt-emergency-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 85,
    parts: [point("mt-emergency-osm-circle", "stations", 4, raw("kind"))],
    cats: EMERGENCY_CATS,
    title: { props: ["name"], fallback: l3("警消據點", "Emergency facility", "警察・消防") },
    fields: [OP, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 警察 66、消防 12、法院 4、監獄 3；民防局官方據點另見「民防局據點」層", "OSM police 66, fire stations 12, courthouses 4, prisons 3; official Civil Protection sites are in their own layer", "OSM 警察 66・消防 12・裁判所 4・刑務所 3。民間防護局の公式拠点は別レイヤ"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("警消據點", "emergency services", "警察・消防"),
  },
  CONST_POINT("mtCpdSites", "cpd-sites", "sites", "#ef4614", 9, l3("民防局據點", "Civil Protection site", "民間防護局拠点"), {
    title: { props: ["name"], fallback: l3("民防局據點", "Civil Protection site", "民間防護局拠点") },
    fields: [...LC_FIELDS],
    legendNotes: [l3("Civil Protection Department 消防救災據點 9 處（INSPIRE 政府服務）", "Civil Protection Department fire and rescue sites: 9 (INSPIRE government services)", "民間防護局の消防・救助拠点 9（INSPIRE 政府サービス）"), NC_NOTE],
    popupNotes: [], sourceOrg: `Civil Protection Department — ${INSPIRE_MT}`, sourceUrl: HC("d6ef3ad5-30c5-43a0-9648-a55c0931ab33"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("民防局據點", "Civil Protection sites", "民間防護局拠点"),
  }),
  // ───────── 能源 ─────────
  {
    key: "mtEnemaltaGrid", file: "mt_enemalta_grid.pmtiles", sourceId: "mt-enemalta-grid", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_710,
    parts: [
      line("mt-enemalta-grid-33kv-line", "lines_33kv", 4, constGetter("kv33"), { lineWidth: { kv33: [1, 2.2] } }),
      line("mt-enemalta-grid-11kv-line", "lines_11kv", 4, constGetter("kv11"), { lineWidth: { kv11: [0.6, 1.4] } }),
      point("mt-enemalta-grid-substations-circle", "substations", 4, constGetter("substation"), { small: true }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("Enemalta 電網", "Enemalta grid", "Enemalta 送配電網") },
    fields: [DESC, ...LC_FIELDS],
    legendNotes: [l3("Enemalta INSPIRE 公用設施：33 kV 架空線 8 段、11 kV 架空線 167 段、變電站 1,535 處；只有架空線，地下電纜未公開；電壓以外屬性服務端未提供", "Enemalta INSPIRE utility network: 8 × 33 kV and 167 × 11 kV overhead line segments, 1,535 substations; overhead lines only (underground cables not published); the service gives no attributes beyond voltage", "Enemalta の INSPIRE 公益施設：33 kV 架空線 8・11 kV 架空線 167・変電所 1,535。架空線のみ（地中ケーブルは非公開）、電圧以外の属性なし"), NC_NOTE],
    popupNotes: [], sourceOrg: `Enemalta plc — ${INSPIRE_MT}`, sourceUrl: HC("1b8e6e86-e8e4-49da-a3e8-1af7599897b1"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("Enemalta 電網", "Enemalta grid", "Enemalta 送配電網"),
  },
  {
    key: "mtPowerOsm", file: "mt_power_osm.pmtiles", sourceId: "mt-power-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 133,
    parts: [
      line("mt-power-osm-lines-line", "lines", 4, mapGetter("power", { cable: "cable", line: "line", minor_line: "line" }), { lineWidth: { cable: [0.8, 1.8], line: [0.8, 1.8], other: [0.6, 1.4] } }),
      point("mt-power-osm-substations-circle", "substations", 4, constGetter("substation"), { small: true }),
      point("mt-power-osm-plants-circle", "plants", 4, mapGetter("plant:source", { solar: "plant_solar", gas: "plant_fossil", "gas;oil": "plant_fossil", "gas;gasoil": "plant_fossil", gasoil: "plant_fossil" })),
    ],
    cats: POWER_CATS,
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力施設") },
    fields: [OP, { prop: "plant:source", label: l3("燃料（原文）", "Fuel (original)", "燃料（原文）") }, { prop: "voltage", label: l3("電壓", "Voltage", "電圧"), unit: "V" }, ...LC_FIELDS],
    legendNotes: [l3("OSM 電廠 15（Delimara 等火力 5、太陽光電場 10）、變電站 94、輸電線 24 段（含馬爾他–西西里海底聯絡線）；官方電廠名冊在 403 入口網站，本輪 HOLD", "OSM power plants 15 (5 thermal incl. Delimara, 10 solar farms), substations 94, 24 line segments (incl. the Malta–Sicily interconnector); the official plant register is on a 403 portal and on hold this round", "OSM 発電所 15（デリマーラ等の火力 5・太陽光 10）・変電所 94・送電線 24（マルタ–シチリア連系線含む）。公式の発電所名簿は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("電力設施", "power facilities", "電力施設"),
  },
  {
    key: "mtSolarOsm", file: "mt_solar_osm.pmtiles", sourceId: "mt-solar-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 7_558,
    parts: [point("mt-solar-osm-circle", "generators", 4, mapGetter("source", { solar: "solar", wind: "wind" }), { small: true })],
    cats: SOLAR_CATS,
    title: { props: ["source"], fallback: l3("發電設備", "Generator", "発電設備") },
    fields: [{ prop: "method", label: l3("發電方式（原文）", "Method (original)", "発電方式（原文）") }, ...LC_FIELDS],
    legendNotes: [l3("OSM generator 7,558 處：屋頂太陽光電 7,556、小型風機 2；只收到有人標註的屋頂，不是全國光電普查", "OSM generators: 7,558 (rooftop solar 7,556, small wind turbines 2); only mapped rooftops, not a national PV census", "OSM 発電設備 7,558（屋根上太陽光 7,556・小型風車 2）。登録された屋根のみで全国調査ではない"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("太陽光電", "solar generators", "太陽光発電"),
  },
  {
    key: "mtFuelOilOsm", file: "mt_fuel_oil_osm.pmtiles", sourceId: "mt-fuel-oil-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 143,
    parts: [
      point("mt-fuel-oil-osm-fuel-circle", "fuel", 4, constGetter("fuel")),
      point("mt-fuel-oil-osm-oil-circle", "oil", 4, raw("content"), { small: true }),
    ],
    cats: FUEL_CATS,
    title: { props: ["name", "brand"], fallback: l3("油品設施", "Fuel facility", "燃料施設") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, OP, ...LC_FIELDS],
    legendNotes: [l3("OSM 加油站 78、油品儲槽 65（燃料 36、油 29，多在 Marsaxlokk、Birżebbuġa 油庫）", "OSM fuel stations 78 and storage tanks 65 (fuel 36, oil 29, mostly at the Marsaxlokk and Birżebbuġa terminals)", "OSM ガソリンスタンド 78・貯油タンク 65（燃料 36・石油 29、主にマルサシュロック・ビルゼブジャの油槽所）"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("加油站與儲槽", "fuel stations and tanks", "ガソリンスタンドと貯油タンク"),
  },
  CONST_POINT("mtComahSites", "comah-sites", "sites", "#ef4614", 10, l3("重大危害場址", "Major-hazard site", "重大災害リスク施設"), {
    title: { props: ["name"], fallback: l3("重大危害場址", "Major-hazard site", "重大災害リスク施設") },
    fields: [{ prop: "status|StatusType|description", label: l3("Seveso 等級", "Seveso tier", "セベソ区分"), map: { "Upper-tier": l3("上層級（Upper-tier）", "Upper tier", "上位区分（Upper-tier）"), "Lower-tier": l3("下層級（Lower-tier）", "Lower tier", "下位区分（Lower-tier）") } }, DESC, ...LC_FIELDS],
    legendNotes: [l3("ERA COMAH（Seveso III）名冊 10 處：上層級 7、下層級 3（油庫、LPG、電廠）", "ERA COMAH (Seveso III) register: 10 sites (upper tier 7, lower tier 3: oil terminals, LPG, power stations)", "ERA の COMAH（セベソ III）名簿 10（上位 7・下位 3：油槽所・LPG・発電所）"), NC_NOTE],
    popupNotes: [], sourceOrg: ERA, sourceUrl: HC("788483ea-2500-4bff-8d2e-6cc906db62a4"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("重大危害場址", "major-hazard sites", "重大災害リスク施設"),
  }),
  // ───────── 環境、災害 ─────────
  {
    key: "mtEnvMonitoring", file: "mt_env_monitoring.pmtiles", sourceId: "mt-env-monitoring", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 28,
    parts: [
      point("mt-env-monitoring-air-circle", "air_stations", 4, constGetter("air")),
      point("mt-env-monitoring-prtr-circle", "prtr", 4, constGetter("prtr")),
    ],
    cats: ENV_CATS,
    title: { props: ["name", "facility_id"], fallback: l3("環境監測", "Environmental monitoring", "環境モニタリング") },
    fields: [{ prop: "note", label: l3("說明（原文）", "Note (original)", "説明（原文）") }, ID("facility_id"), ...LC_FIELDS],
    legendNotes: [l3("ERA 空品測站 4 處與 E-PRTR 排放登記設施 24 處；設施名稱服務端未提供，只有設施編號", "ERA air quality stations 4 and E-PRTR facilities 24; the service gives facility IDs only, no names", "ERA 大気測定局 4・E-PRTR 施設 24。施設名はサービスになく施設 ID のみ"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: ERA, sourceUrl: HC("8c0ce286-574b-451c-8834-03f5be5d3237"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("環境監測站", "monitoring sites", "環境観測地点"),
  },
  {
    key: "mtRadiationPoints", file: "mt_radiation_points.pmtiles", sourceId: "mt-radiation-points", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 12,
    parts: [
      point("mt-radiation-air-circle", "air", 4, constGetter("air")),
      point("mt-radiation-soil-circle", "soil", 4, constGetter("soil")),
      point("mt-radiation-water-circle", "water", 4, constGetter("water")),
    ],
    cats: RAD_CATS,
    title: { props: ["name"], fallback: l3("輻射取樣點", "Radiation sampling point", "放射線採取地点") },
    fields: [{ prop: "timePosition", label: l3("資料日期", "Data date", "データ日付") }, ...LC_FIELDS],
    legendNotes: [l3("輻射監測取樣點：空氣 4、土壤 5、水 3（2019 名冊）；只有位置，量測值不在服務內", "Radiation sampling points: air 4, soil 5, water 3 (2019 register); locations only, no measurements in the service", "放射線採取地点：大気 4・土壌 5・水 3（2019 名簿）。位置のみで測定値はない"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: INSPIRE_MT, sourceUrl: HC("f7ff3ac8-4664-4062-8493-e135a90ac86b"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("輻射取樣點", "radiation sampling points", "放射線採取地点"),
  },
  {
    key: "mtFloodHazard", file: "mt_flood_hazard.pmtiles", sourceId: "mt-flood-hazard", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 391,
    parts: [
      fill("mt-flood-hazard-fill", "hazard", 4, raw("qualitativeValue"), { fillOpacity: 0.5 }),
      line("mt-flood-risk-line", "risk", 4, constGetter("risk"), { lineWidth: { risk: [0.8, 1.6] } }),
    ],
    cats: FLOOD_CATS,
    title: { props: ["qualitativeValue"], fallback: l3("洪水", "Flood", "洪水") },
    fields: [{ prop: "qualitativeValue", label: l3("淹水深度區間（m）／風險", "Flood depth band (m) / risk", "浸水深の区間（m）／リスク") }, DESC, { prop: "determinationMethod", label: l3("判定方式", "Determination method", "判定方法") }, ...LC_FIELDS],
    legendNotes: [l3("Floods Directive 申報：淹水深度模擬 192 面（7 級，來源同一級有兩種寫法已合併）、顯著風險區 199 面（住宅 171、商業 28）", "Floods Directive reporting: 192 modelled depth polygons (7 bands; two spellings of the same band in the source are merged) and 199 significant-risk zones (residential 171, commercial 28)", "洪水指令の報告：浸水深モデル 192 面（7 区分、同じ区分の 2 表記は統合）、重大リスク区域 199 面（住宅 171・商業 28）"), NC_NOTE],
    popupNotes: [], sourceOrg: `${INSPIRE_MT} — Floods Directive`, sourceUrl: HC("88b609e2-a072-46e7-9ab0-8372067ca184"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.6, loading: loading("洪水危害區", "flood hazard", "洪水危険区域"),
  },
  {
    key: "mtBurntAreas", file: "mt_burnt_areas.pmtiles", sourceId: "mt-burnt-areas", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 5,
    parts: [fill("mt-burnt-areas-fill", "burnt", 4, constGetter("all"), { fillOpacity: 0.6, lowZoomHalo: { maxzoom: 10 } })],
    cats: [idc("all", ORANGE, "野火燒毀範圍", "Burnt area", "林野火災の焼失範囲")],
    title: { props: ["place"], fallback: l3("燒毀範圍", "Burnt area", "焼失範囲") },
    fields: [{ prop: "firedate", label: l3("起火日", "Fire date", "出火日") }, { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", unit: "ha" }, ...LC_FIELDS],
    legendNotes: [l3("Copernicus EFFIS MODIS 燒毀範圍 5 面（≥約 30 ha 才偵測得到，小型火災不在內）", "Copernicus EFFIS MODIS burnt areas: 5 polygons (only fires of roughly 30 ha or more are detected)", "Copernicus EFFIS MODIS 焼失範囲 5 面（おおむね 30 ha 以上のみ検出）")],
    popupNotes: [], sourceOrg: "Copernicus EFFIS", sourceUrl: "https://forest-fire.emergency.copernicus.eu/",
    license: l3("Copernicus EFFIS 資料政策（免費開放，須標來源）", "Copernicus EFFIS data policy (free and open, cite the source)", "Copernicus EFFIS データポリシー（無償公開、出典表示）"), fetchedAt: MT_FETCHED_AT, loading: loading("燒毀範圍", "burnt areas", "焼失範囲"),
  },
  {
    key: "mtEarthquakes", file: "mt_earthquakes.pmtiles", sourceId: "mt-earthquakes", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 91,
    parts: [point("mt-earthquakes-circle", "events", 4, bandGetter("mag", [3, 4], ["m2", "m3", "m4"]))],
    cats: [
      idc("m2", AMBER, "M2.0–2.9", "M2.0–2.9", "M2.0–2.9"),
      idc("m3", ORANGE, "M3.0–3.9", "M3.0–3.9", "M3.0–3.9", { radius: 5 }),
      idc("m4", MAGENTA, "M4.0 以上", "M4.0 and above", "M4.0 以上", { radius: 7 }),
      idc("nodata", GREY, "規模未填", "Magnitude not recorded", "規模未記入"),
    ],
    title: { props: ["region"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "time", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") }, { prop: "mag", label: l3("規模", "Magnitude", "規模"), kind: "num", digits: 1 }, { prop: "mag_type", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" }, { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", unit: "km" }, ...LC_FIELDS],
    legendNotes: [l3("EMSC 1990 起 M≥2 地震 91 筆（最大 M4.4）；範圍為三島與 25 海浬漁業管理區，多數在海上", "EMSC earthquakes M≥2 since 1990: 91 events (max M4.4) within the islands and the 25 nm fisheries zone; most are offshore", "EMSC 1990 年以降の M2 以上の地震 91 件（最大 M4.4）。3 島と 25 海里漁業水域の範囲で、多くは海上")],
    popupNotes: [OFFSHORE], sourceOrg: "EMSC — Euro-Mediterranean Seismological Centre", sourceUrl: "https://www.seismicportal.eu/",
    license: l3("EMSC 資料使用條款（須標來源）", "EMSC terms of use (cite the source)", "EMSC の利用条件（出典表示）"), fetchedAt: MT_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "mtGeology", file: "mt_geology.pmtiles", sourceId: "mt-geology", srcMinzoom: 4, srcMaxzoom: 14, color: "#d6a75c", count: 2_327,
    parts: [
      fill("mt-geology-bedrock-fill", "bedrock", 4, prefixGetter("unit", 2, GEO_MAP), { fillOpacity: 0.45 }),
      line("mt-geology-faults-line", "faults", 4, constGetter("fault"), { lineWidth: { fault: [0.6, 1.4] } }),
      line("mt-geology-subsidence-line", "subsidence", 4, constGetter("doline"), { lineWidth: { doline: [0.8, 1.6] } }),
    ],
    cats: GEO_CATS, otherColor: GREY, otherLabel: l3("未知或其他岩層（BEDU、San Leonardo）", "Unknown or other units (BEDU, San Leonardo)", "不明・その他の地層（BEDU、San Leonardo）"),
    title: { props: ["unit_name", "description"], fallback: l3("地質", "Geology", "地質") },
    fields: [{ prop: "unit", label: l3("地層代碼", "Unit code", "地層コード"), kind: "code" }, { prop: "unit_name", label: l3("地層", "Unit", "地層") }, DESC, ...LC_FIELDS],
    legendNotes: [l3("1:10,000 地質圖：岩層面 1,570、斷層 711 條、溶蝕沉陷邊界 46 條；依地層代碼前兩字分成五大地層", "1:10,000 geological map: 1,570 bedrock polygons, 711 faults and 46 doline margins; units grouped into five formations by code prefix", "1:10,000 地質図：岩層 1,570 面・断層 711 本・ドリーネ縁 46 本。地層コードの先頭 2 文字で 5 層群に分類")],
    popupNotes: [], sourceOrg: INSPIRE_MT, sourceUrl: HC("b67296ce-b2e4-4a5b-8ca5-be7b28ad7c0f"),
    license: CCBY4, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("地質圖", "geology", "地質図"),
  },
  CONST_FILL("mtQuarries", "quarries", "quarries", "#ffa41b", 63, l3("採石場", "Quarry", "採石場"), {
    title: { props: ["place", "quarry_id"], fallback: l3("採石場", "Quarry", "採石場") },
    fields: [ID("quarry_id"), { prop: "place", label: l3("地點（原文）", "Place (original)", "場所（原文）") }, ...LC_FIELDS],
    legendNotes: [l3("採石場範圍 63 處（INSPIRE 礦產資源，含營運中與已停採）", "Quarry footprints: 63 (INSPIRE mineral resources, active and disused)", "採石場の範囲 63（INSPIRE 鉱物資源、操業中・休止含む）"), NC_NOTE],
    popupNotes: [], sourceOrg: `Mineral Resources — ${INSPIRE_MT}`, sourceUrl: HC("5ec28fc4-f9b4-4369-b074-149e93aeae62"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("採石場", "quarries", "採石場"),
  }, 0.55),
  // ───────── 海洋 ─────────
  {
    key: "mtFisheries", file: "mt_fisheries.pmtiles", sourceId: "mt-fisheries", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 152,
    parts: [
      line("mt-fisheries-fmz-line", "fmz", 4, constGetter("fmz"), { dashed: true, lineWidth: { fmz: [1, 2] } }),
      fill("mt-fisheries-trawling-fill", "trawling", 4, constGetter("trawl"), { fillOpacity: 0.3 }),
      line("mt-fisheries-fads-line", "fads", 4, constGetter("fad"), { lineWidth: { fad: [0.6, 1.4] } }),
    ],
    cats: FISH_CATS,
    // 虛線已有自己的分類列；不顯示共用預設「虛線：地下、海底電纜」
    dashLabel: null,
    title: { props: ["name", "fad_id", "site_id"], fallback: l3("漁業管理", "Fisheries management", "漁業管理") },
    fields: [ID("fad_id"), ID("site_id")],
    legendNotes: [l3("25 海浬漁業管理區與內水（1971）、拖網作業區 12 面（2012 修正）、集魚裝置佈放線 139 條；服務端只有編號", "25 nm fisheries management zone and internal waters (1971), 12 trawling areas (2012 amendment) and 139 FAD lines; the service gives IDs only", "25 海里漁業管理水域と内水（1971）、トロール区域 12 面（2012 改正）、集魚装置の敷設線 139 本。サービスは ID のみ"), NC_NOTE],
    popupNotes: [OFFSHORE], sourceOrg: `Department of Fisheries and Aquaculture — ${INSPIRE_MT}`, sourceUrl: HC("4c7fe626-297d-41b3-81f9-d38f50a23d25"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("漁業管理區", "fisheries zones", "漁業管理水域"),
  },
  CONST_FILL("mtAquaculture", "aquaculture", "farms", "#00b6a6", 10, l3("海上養殖場", "Fish farm", "海上養殖場"), {
    title: { props: ["farm_id"], fallback: l3("養殖場", "Fish farm", "養殖場") },
    fields: [ID("farm_id"), ...LC_FIELDS],
    legendNotes: [l3("海上養殖場範圍 10 處（鮪魚、海鱺等網箱）；服務端只有編號", "Offshore fish-farm zones: 10 (tuna and sea-bream cages); the service gives IDs only", "海上養殖場の範囲 10（マグロ・タイ等の生け簀）。サービスは ID のみ"), NC_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: INSPIRE_MT, sourceUrl: HC("aeb752e3-ef12-4349-b339-a5d76df06264"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("養殖場", "fish farms", "養殖場"),
  }, 0.55),
  CONST_FILL("mtBunkeringAreas", "bunkering-areas", "areas", "#ffa41b", 6, l3("海上加油錨地", "Offshore bunkering area", "洋上給油錨地"), {
    title: { props: ["localId"], fallback: l3("加油錨地", "Bunkering area", "給油錨地") },
    fields: [ID("localId"), DESC],
    legendNotes: [l3("MSFD D6 海上加油錨地 6 區（2020 版）", "MSFD D6 offshore bunkering areas: 6 (2020 edition)", "MSFD D6 洋上給油錨地 6（2020 版）")],
    popupNotes: [OFFSHORE], sourceOrg: `Transport Malta — ${INSPIRE_MT}`, sourceUrl: HC("52316317-f1e8-411e-9c1d-6b3aa9f21339"),
    license: l3("Transport Malta：免費下載，須標示 Authority for Transport in Malta", "Transport Malta: free download, credit the Authority for Transport in Malta", "Transport Malta：無料ダウンロード、Authority for Transport in Malta の表示が必要"), fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("加油錨地", "bunkering areas", "給油錨地"),
  }, 0.35),
  {
    key: "mtHarbourApproach", file: "mt_harbour_approach.pmtiles", sourceId: "mt-harbour-approach", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 6,
    parts: [line("mt-harbour-approach-line", "routes", 4, raw("type"), { lineWidth: { "Harbour Approach Route": [1, 2.2], "Communication Infrastructure": [0.8, 1.8] } })],
    cats: HARBOUR_CATS,
    title: { props: ["type"], fallback: l3("進場航道", "Approach route", "進入航路") },
    fields: [ID("localId")],
    legendNotes: [l3("PA SPED 港口進場航道 2 條與通訊設施廊道 4 條", "PA SPED harbour approach routes (2) and communication infrastructure corridors (4)", "PA SPED 港の進入航路 2 本・通信施設回廊 4 本")],
    popupNotes: [OFFSHORE], sourceOrg: PA, sourceUrl: HC("4796a5e3-19ac-43a7-94a6-e8f9a158ffc8"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, loading: loading("進場航道", "approach routes", "進入航路"),
  },
  {
    key: "mtSeamarksOsm", file: "mt_seamarks_osm.pmtiles", sourceId: "mt-seamarks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 150,
    parts: [point("mt-seamarks-osm-circle", "seamarks", 4, mapGetter("type", SEAMARK_MAP))],
    cats: SEAMARK_CATS, otherColor: GREY, otherLabel: l3("其他（雷達站、海上養殖）", "Other (radar station, marine farm)", "その他（レーダー局・海上養殖）"),
    title: { props: ["name", "type"], fallback: l3("航標", "Seamark", "航路標識") },
    fields: [ORIG("type"), { prop: "light_character", label: l3("燈質", "Light character", "灯質"), kind: "code" }, { prop: "light_colour", label: l3("燈色", "Light colour", "灯色") }, ...LC_FIELDS],
    legendNotes: [l3("OSM seamark 150 處：燈塔與陸標 17、立標與浮標 14、沉船與障礙 34、港區設施 85；Transport Malta 官方航標表在 403 入口網站，本輪 HOLD；不可用於航行", "OSM seamarks: 150 (lights and landmarks 17, beacons and buoys 14, wrecks and hazards 34, harbour facilities 85); the official Transport Malta list is on a 403 portal and on hold this round; not for navigation", "OSM 航路標識 150（灯台・陸標 17・立標・浮標 14・沈船・障害物 34・港湾施設 85）。Transport Malta の公式一覧は 403 ポータルで今回保留。航海には使用不可"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("航標", "seamarks", "航路標識"),
  },
  {
    key: "mtWreckZones", file: "mt_wreck_zones.pmtiles", sourceId: "mt-wreck-zones", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 14,
    parts: [
      line("mt-wreck-zones-line", "zones", 6, constGetter("zone"), { lineWidth: { zone: [0.8, 1.6] } }),
      point("mt-wreck-markers-circle", "markers", 4, constGetter("marker")),
    ],
    cats: WRECK_CATS,
    title: { props: ["name"], fallback: l3("受保護沉船", "Protected wreck", "保護沈船") },
    fields: [{ prop: "since", label: l3("劃設日", "Designated", "指定日") }, ...LC_FIELDS],
    legendNotes: [l3("受保護沉船周邊禁區 7 處（2008 劃設，如 Blenheim 轟炸機）；禁區為環狀範圍，代表點取中心", "Exclusion zones around 7 protected wrecks (designated 2008, e.g. the Blenheim bomber); zones are rings, markers are their centres", "保護沈船周辺の立入禁止区域 7（2008 指定、ブレニム爆撃機など）。区域は環状、代表点は中心"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: INSPIRE_MT, sourceUrl: HC("1ea70633-7954-4a2c-86e5-f639bb2bf3bd"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("受保護沉船", "protected wrecks", "保護沈船"),
  },
  {
    key: "mtSwimDiveZones", file: "mt_swim_dive_zones.pmtiles", sourceId: "mt-swim-dive-zones", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 74,
    parts: [point("mt-swim-dive-zones-circle", "sites", 4, raw("type"))],
    cats: SWIM_CATS,
    title: { props: ["type"], fallback: l3("游泳、潛水", "Swimming or diving", "遊泳・ダイビング") },
    fields: [ID("localId"), ...LC_FIELDS],
    legendNotes: [l3("PA SPED 海岸與海洋基礎設施：游泳區 43、潛水點 31（2015）；無名稱，只有編號", "PA SPED coastal and marine infrastructure: 43 swimming zones and 31 dive sites (2015); IDs only, no names", "PA SPED 沿岸・海洋インフラ：遊泳区域 43・ダイビングスポット 31（2015）。名称なし、ID のみ"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: PA, sourceUrl: HC("1cc518e8-38ee-4152-884f-0cc62eea4177"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("游泳潛水點", "swimming and dive sites", "遊泳・ダイビング地点"),
  },
  CONST_POINT("mtBathingSites", "bathing-sites", "sites", "#2d82ff", 87, l3("浴場水質監測點", "Bathing water site", "海水浴場の水質測定点"), {
    title: { props: ["name"], fallback: l3("浴場", "Bathing site", "海水浴場") },
    fields: [ID("site_id"), ...LC_FIELDS],
    legendNotes: [l3("環境衛生處浴場水質監測點 87 處（監測期 2016 名冊）；水質分級不在服務內", "Environmental Health Directorate bathing-water sites: 87 (2016 monitoring list); quality classes are not in the service", "環境衛生局の海水浴場水質測定点 87（2016 年の名簿）。水質区分はサービスにない"), NC_NOTE],
    popupNotes: [], sourceOrg: `Environmental Health Directorate — ${INSPIRE_MT}`, sourceUrl: HC("f30eaa98-f15e-45db-8d80-1e7af5d55fe0"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("浴場", "bathing sites", "海水浴場"),
  }),
  CONST_POINT("mtMarineMonitoring", "marine-monitoring", "sites", "#00b6a6", 13_961, l3("海洋監測站位", "Marine monitoring station", "海洋観測地点"), {
    title: { props: ["name"], fallback: l3("海洋監測站位", "Marine monitoring station", "海洋観測地点") },
    fields: [{ prop: "note", label: l3("座標說明（原文）", "Coordinate note (original)", "座標の説明（原文）") }, ...LC_FIELDS],
    legendNotes: [l3("ERA EMFF 8.3.1 海洋監測站位 13,961 筆（不同座標 8,193 個，同一站位多次調查會重疊）；534 筆是航段起點、16 筆座標未知而放在管理區中心", "ERA EMFF 8.3.1 marine monitoring stations: 13,961 records (8,193 distinct positions; repeated surveys overlap); 534 are sector start points and 16 have unknown positions placed at the centre of the management unit", "ERA EMFF 8.3.1 海洋観測地点 13,961 件（座標 8,193 種、同じ地点の繰り返し調査は重なる）。534 件は区間の始点、16 件は座標不明のため管理区の重心に配置")],
    popupNotes: [{ text: l3("來源註明座標未知，點位放在管理區中心，不是實際站位", "The source marks this position as unknown; the point sits at the management-unit centroid, not the real station", "ソースが座標不明としており、点は管理区の重心で実際の地点ではない"), when: (p) => str(p.note).includes("Unknown real coordinate") }, NEAREST],
    sourceOrg: ERA, sourceUrl: HC("a65c85ae-71f8-4e28-8d08-cd3ca47a8393"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, opacity: 0.6, loading: loading("海洋監測站位", "marine monitoring", "海洋観測地点"),
  }),
  {
    key: "mtMarinePlatforms", file: "mt_marine_platforms.pmtiles", sourceId: "mt-marine-platforms", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 31,
    parts: [point("mt-marine-platforms-circle", "platforms", 4, raw("type"))],
    cats: PLATFORM_CATS,
    title: { props: ["type", "platform"], fallback: l3("海洋觀測平台", "Ocean platform", "海洋観測プラットフォーム") },
    fields: [ID("platform"), { prop: "owner", label: l3("管理單位", "Owner", "管理者") }, { prop: "last_obs", label: l3("最後觀測日", "Last observation", "最終観測日") }, ...LC_FIELDS],
    legendNotes: [l3("EMODnet Physics 固定平台 31 處（潮位站 12、錨碇 6、高頻雷達 6、剖面與採水 6、海洋哺乳類 1）；移動式平台（浮標漂流、船測）不收", "EMODnet Physics fixed platforms: 31 (tide gauges 12, moorings 6, HF radar 6, profiles and bottles 6, sea mammals 1); moving platforms (drifters, ships) are excluded", "EMODnet Physics の固定プラットフォーム 31（検潮所 12・係留 6・HF レーダー 6・鉛直観測と採水 6・海獣 1）。漂流ブイ・船舶など移動式は除外")],
    popupNotes: LOC_NOTES, sourceOrg: "EMODnet Physics — ERDDAP platform metadata", sourceUrl: "https://erddap.emodnet-physics.eu/",
    license: UNSTATED, fetchedAt: MT_FETCHED_AT, loading: loading("海洋觀測平台", "ocean platforms", "海洋観測プラットフォーム"),
  },
  {
    key: "mtMeditsMaerl", file: "mt_medits_maerl.pmtiles", sourceId: "mt-medits-maerl", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 69,
    parts: [point("mt-medits-maerl-circle", "stations", 4, raw("description"))],
    cats: MEDITS_CATS,
    title: { props: ["description"], fallback: l3("底質站位", "Seabed station", "底質地点") },
    fields: [{ prop: "description", label: l3("底質（原文）", "Sediment (original)", "底質（原文）") }, ...LC_FIELDS],
    legendNotes: [l3("MEDITS 拖網調查底質站位 69 處：粉砂 42、Maerl 19、砂 7、礫 1", "MEDITS trawl-survey seabed stations: 69 (silt 42, maerl 19, sand 7, gravel 1)", "MEDITS トロール調査の底質地点 69（シルト 42・マール 19・砂 7・礫 1）"), NC_NOTE],
    popupNotes: [OFFSHORE], sourceOrg: INSPIRE_MT, sourceUrl: HC("05f1b691-0020-42e2-a354-bff130813224"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("底質站位", "seabed stations", "底質地点"),
  },
  {
    key: "mtSeabedHabitats", file: "mt_seabed_habitats.pmtiles", sourceId: "mt-seabed-habitats", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 94,
    parts: [
      fill("mt-seabed-posidonia-fill", "posidonia", 4, constGetter("posidonia"), { fillOpacity: 0.45 }),
      point("mt-seabed-lithophyllum-circle", "lithophyllum", 4, constGetter("lithophyllum")),
    ],
    cats: SEABED_CATS,
    title: { props: ["site_id"], fallback: l3("海底棲地", "Seabed habitat", "海底生息地") },
    fields: [ID("site_id"), ...LC_FIELDS],
    legendNotes: [l3("MSFD D1／D6：海神草海草床 70 面、Lithophyllum 礁台 24 處（2020 版）；服務端只有編號", "MSFD D1/D6: 70 Posidonia meadow polygons and 24 Lithophyllum rims (2020 edition); the service gives IDs only", "MSFD D1／D6：ポシドニア藻場 70 面・リソフィラム礁 24（2020 版）。サービスは ID のみ")],
    popupNotes: [NEAREST], sourceOrg: INSPIRE_MT, sourceUrl: HC("33a02539-b020-4e19-8f44-069f6ddf4b38"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, opacity: 0.8, loading: loading("海底棲地", "seabed habitats", "海底生息地"),
  },
  {
    key: "mtMsfdFacilities", file: "mt_msfd_facilities.pmtiles", sourceId: "mt-msfd-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 4,
    parts: [
      fill("mt-msfd-spoil-fill", "spoil_ground", 4, constGetter("spoil"), { fillOpacity: 0.35 }),
      point("mt-msfd-ro-circle", "ro_plants", 4, constGetter("ro")),
    ],
    cats: MSFD_CATS,
    title: { props: ["name", "localId"], fallback: l3("海洋設施", "Marine facility", "海洋施設") },
    fields: [DESC, ...LC_FIELDS],
    legendNotes: [l3("MSFD 2020：疏浚土石指定傾倒場 1 區、逆滲透海水淡化廠 3 座（Lapsi、Pembroke、Ċirkewwa）", "MSFD 2020: 1 designated spoil ground and 3 reverse-osmosis desalination plants (Lapsi, Pembroke, Ċirkewwa)", "MSFD 2020：浚渫土の指定投棄場 1・逆浸透の海水淡水化プラント 3（ラプシ・ペンブローク・チルケウワ）")],
    popupNotes: [OFFSHORE], sourceOrg: INSPIRE_MT, sourceUrl: HC("0962f7ed-5c68-43c1-920a-518f647d1f3c"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, loading: loading("海洋設施", "marine facilities", "海洋施設"),
  },
  {
    key: "mtOffshoreOil", file: "mt_offshore_oil.pmtiles", sourceId: "mt-offshore-oil", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 12,
    parts: [
      line("mt-offshore-oil-area-line", "area", 4, constGetter("area"), { dashed: true, lineWidth: { area: [1, 2] } }),
      point("mt-offshore-oil-wells-circle", "wells", 4, constGetter("well")),
    ],
    cats: OIL_CATS,
    // 虛線已有自己的分類列；不顯示共用預設「虛線：地下、海底電纜」
    dashLabel: null,
    title: { props: ["name"], fallback: l3("油氣探勘", "Hydrocarbon exploration", "炭化水素探鉱") },
    fields: [{ prop: "year", label: l3("鑽井年", "Year drilled", "掘削年"), kind: "year" }],
    legendNotes: [l3("油氣探勘開採指定區（1966 指定，外框）與離岸探勘井 11 口（1971 起）；馬爾他至今無商業油氣生產", "Designated hydrocarbon exploration area (1966, outline) and 11 offshore exploration wells (from 1971); Malta has no commercial oil or gas production", "炭化水素探鉱指定区域（1966 指定、輪郭）と沖合探鉱井 11（1971 年以降）。マルタに商業生産はない"), NC_NOTE],
    popupNotes: [OFFSHORE], sourceOrg: `Continental Shelf Department — ${INSPIRE_MT}`, sourceUrl: HC("67e99aa8-d392-4c07-a708-6367b10d2e03"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("油氣探勘", "hydrocarbon exploration", "炭化水素探鉱"),
  },
  // ───────── 自然保育 ─────────
  CONST_FILL("mtProtectedAreas", "protected-areas", "sites", "#0c9743", 272, l3("國家指定保護區", "Nationally designated area", "国指定保護区域"), {
    title: { props: ["text"], fallback: l3("保護區", "Protected area", "保護区域") },
    fields: [...LC_FIELDS],
    legendNotes: [l3("ERA 國家指定保護區（NatDA）272 面，含海域保護區，所以合計面積遠大於陸地", "ERA nationally designated areas (NatDA): 272 polygons, including marine sites, so the total area far exceeds the land area", "ERA の国指定保護区域（NatDA）272 面。海域を含むため合計面積は陸地より大きい")],
    popupNotes: LOC_NOTES, sourceOrg: ERA, sourceUrl: HC("66c5d44a-30be-4cb6-85aa-ba8e715fe964"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("保護區", "protected areas", "保護区域"),
  }, 0.25),
  CONST_FILL("mtTreeProtected", "tree-protected", "areas", "#0c9743", 60, l3("樹木保護區", "Tree Protection Area", "樹木保護区域"), {
    title: { props: ["text"], fallback: l3("樹木保護區", "Tree Protection Area", "樹木保護区域") },
    fields: [{ prop: "legalFoundationDate", label: l3("公告日", "Designated", "指定日") }, ...LC_FIELDS],
    legendNotes: [l3("樹木保護區 60 處（S.L. 549.123）", "Tree Protection Areas: 60 (S.L. 549.123)", "樹木保護区域 60（S.L. 549.123）")],
    popupNotes: [], sourceOrg: ERA, sourceUrl: HC("b0c83670-649f-41cf-a1d4-e2492fb74d38"),
    license: NOCOND, fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("樹木保護區", "tree protection areas", "樹木保護区域"),
  }, 0.45),
  {
    key: "mtHabitatsArt17", file: "mt_habitats_art17.pmtiles", sourceId: "mt-habitats-art17", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 60,
    parts: [fill("mt-habitats-art17-fill", "distribution", 4, ART17_GETTER, { fillOpacity: 0.3 })],
    cats: ART17_CATS,
    title: { props: ["habitat"], fallback: l3("棲地", "Habitat", "生息地") },
    fields: [{ prop: "code", label: l3("Annex I 代碼", "Annex I code", "附属書 I コード"), kind: "code" }, ...LC_FIELDS],
    legendNotes: [l3("棲地指令第 17 條申報：30 種棲地的分布面（每種 1 面）；同一份資料的「範圍」面與分布大致重疊，本層只畫分布", "Habitats Directive Article 17 reporting: distribution polygons for 30 habitat types (one each); the matching range polygons largely overlap and are not drawn", "生息地指令第 17 条報告：30 種の分布面（各 1 面）。同じデータの「範囲」面は分布とほぼ重なるため描画しない"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: ERA, sourceUrl: HC("250386ce-5c41-4d44-a845-4466b50525a5"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("棲地分布", "habitat distribution", "生息地分布"),
  },
  {
    key: "mtNaturaBiotopes", file: "mt_natura_biotopes.pmtiles", sourceId: "mt-natura-biotopes", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 662,
    parts: [fill("mt-natura-biotopes-fill", "biotopes", 4, constGetter("all"), { fillOpacity: 0.3 })],
    cats: [idc("all", GREEN, "Natura 2000 生物群落", "Natura 2000 biotope", "Natura 2000 ビオトープ")],
    title: { props: ["biotope_id"], fallback: l3("生物群落", "Biotope", "ビオトープ") },
    fields: [ID("biotope_id"), ...LC_FIELDS],
    legendNotes: [l3("Natura 2000 生物群落圖 662 面；服務端只有編號，群落類型未提供", "Natura 2000 biotope map: 662 polygons; the service gives IDs only, no biotope types", "Natura 2000 ビオトープ図 662 面。サービスは ID のみで種別なし"), NC_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: ERA, sourceUrl: HC("c9f9892b-eb18-48c9-bcb7-48ecf132ec30"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("生物群落", "biotopes", "ビオトープ"),
  },
  {
    key: "mtLandscapeSped", file: "mt_landscape_sped.pmtiles", sourceId: "mt-landscape-sped", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 33,
    parts: [
      fill("mt-landscape-sped-coastal-fill", "coastal", 4, constGetter("coastal"), { fillOpacity: 0.25 }),
      fill("mt-landscape-sped-landscape-fill", "landscape", 4, constGetter("landscape"), { fillOpacity: 0.3 }),
    ],
    cats: SPED_CATS,
    title: { props: ["zone_id"], fallback: l3("景觀分區", "Landscape zone", "景観区域") },
    fields: [ID("zone_id"), ...LC_FIELDS],
    legendNotes: [l3("PA SPED（2015）：高景觀敏感區 7 面、海岸帶 26 面；服務端只有編號", "PA SPED (2015): 7 areas of high landscape sensitivity and 26 coastal-zone polygons; the service gives IDs only", "PA SPED（2015）：景観重要地域 7 面・沿岸帯 26 面。サービスは ID のみ"), NC_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: PA, sourceUrl: HC("967ac641-b93b-4044-8252-6a76d7cdae0d"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("景觀分區", "landscape zones", "景観区域"),
  },
  {
    key: "mtInvasiveSpecies", file: "mt_invasive_species.pmtiles", sourceId: "mt-invasive-species", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 71,
    parts: [fill("mt-invasive-species-fill", "units", 4, raw("species"), { fillOpacity: 0.5, lowZoomHalo: { maxzoom: 10 } })],
    cats: IAS_CATS,
    title: { props: ["species"], fallback: l3("入侵種", "Invasive species", "侵略的外来種") },
    fields: [{ prop: "reference", label: l3("文獻", "Reference", "文献") }, ...LC_FIELDS],
    legendNotes: [l3("歐盟關注入侵外來種分布格（ERA 2019）71 格：羽絨狼尾草 59、螯蝦 10、其他 2", "EU-concern invasive alien species grid cells (ERA 2019): 71 (fountain grass 59, crayfish 10, others 2)", "EU 懸念の侵略的外来種の分布格子（ERA 2019）71（ファウンテングラス 59・ザリガニ 10・その他 2）"), NC_NOTE],
    popupNotes: [], sourceOrg: ERA, sourceUrl: HC("850c5d4c-16b1-4492-a681-0199f5a36b9e"),
    license: NCND, fetchedAt: MT_FETCHED_AT, opacity: 0.8, loading: loading("入侵種", "invasive species", "侵略的外来種"),
  },
  // ───────── 土地、建物 ─────────
  {
    key: "mtLandCover", file: "mt_land_cover.pmtiles", sourceId: "mt-land-cover", srcMinzoom: 4, srcMaxzoom: 14, color: "#e6004d", count: 159,
    parts: [fill("mt-land-cover-fill", "landcover", 4, mapGetter("clc_l2", CLC_MAP), { fillOpacity: 0.5 })],
    cats: CLC_CATS,
    title: { props: ["clc_code"], fallback: l3("土地覆蓋", "Land cover", "土地被覆") },
    fields: [{ prop: "clc_code", label: l3("Corine 代碼", "Corine code", "Corine コード"), kind: "code" }, ...LC_FIELDS],
    legendNotes: [l3("Corine Land Cover 2018（最小製圖單元 25 ha）159 面，合計 315.7 km²；海域（523）不輸出，不會被算進面積", "Corine Land Cover 2018 (25 ha minimum mapping unit): 159 polygons, 315.7 km² in total; the sea class (523) is excluded so it never enters area totals", "Corine Land Cover 2018（最小図化単位 25 ha）159 面、合計 315.7 km²。海域（523）は出力せず面積に含まない")],
    popupNotes: [], sourceOrg: `Copernicus Land Monitoring Service — ${INSPIRE_MT}`, sourceUrl: HC("169038a1-ffb2-47af-ba91-1ac3aa66d878"),
    license: l3("Copernicus 資料政策（免費、完整、開放；須標來源、改作須註明）", "Copernicus data policy (free, full and open; cite the source and note modifications)", "Copernicus データポリシー（無償・完全・公開。出典表示、改変は明記）"), fetchedAt: MT_FETCHED_AT, opacity: 0.7, loading: loading("土地覆蓋", "land cover", "土地被覆"),
  },
  {
    key: "mtBuildingsOsm", file: "mt_buildings_osm.pmtiles", sourceId: "mt-buildings-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 38_648,
    parts: [fill("mt-buildings-osm-fill", "buildings", 4, mapGetter("building", BUILDING_MAP), { fillOpacity: 0.6 })],
    cats: BUILDING_CATS, otherColor: GREY, otherLabel: l3("未分類（只標為建物）", "Unclassified (tagged only as a building)", "未分類（建物とだけ記載）"),
    title: { props: ["building"], fallback: l3("建物", "Building", "建物") },
    fields: [ORIG("building"), { prop: "levels", label: l3("樓層數", "Levels", "階数") }, ...LC_FIELDS],
    legendNotes: [l3("OSM 建物輪廓 38,648 棟（合計約 12 km²，未分類 30,003 棟）；覆蓋不完整，官方建物圖在 403 入口網站，本輪 HOLD", "OSM building footprints: 38,648 (about 12 km² in total, 30,003 unclassified); coverage is partial, and the official building map is on a 403 portal and on hold this round", "OSM 建物輪郭 38,648 棟（合計約 12 km²、未分類 30,003）。網羅は不完全で、公式の建物図は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, opacity: 0.8, loading: loading("建物", "buildings", "建物"),
  },
  // ───────── 水資源、廢棄物 ─────────
  {
    key: "mtWaterOsm", file: "mt_water_osm.pmtiles", sourceId: "mt-water-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_361,
    parts: [
      fill("mt-water-osm-water-fill", "water", 4, raw("water"), { fillOpacity: 0.6 }),
      line("mt-water-osm-waterways-line", "waterways", 4, raw("waterway"), { lineWidth: { stream: [0.6, 1.4], drain: [0.4, 1], other: [0.4, 1] } }),
    ],
    cats: WATER_CATS, otherColor: GREY, otherLabel: l3("水體類型未填", "Water type not recorded", "水域の種類未記入"),
    title: { props: ["name"], fallback: l3("水體", "Water", "水域") },
    fields: [ORIG("water"), ORIG("waterway"), ...LC_FIELDS],
    legendNotes: [l3("OSM 水體 1,151 面（蓄水池 1,007、污水池 51、自然水體 52、未填 41）與溪谷水道 210 條；Malta 沒有常流河", "OSM water bodies: 1,151 polygons (reservoirs 1,007, wastewater 51, natural 52, not recorded 41) and 210 valley waterways; Malta has no permanent rivers", "OSM 水域 1,151 面（貯水池 1,007・汚水池 51・自然水域 52・未記入 41）と涸れ谷の水路 210 本。マルタに常流河川はない"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, opacity: 0.85, loading: loading("水體", "water bodies", "水域"),
  },
  {
    key: "mtGroundwaterMonitoring", file: "mt_groundwater_monitoring.pmtiles", sourceId: "mt-groundwater-monitoring", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 234,
    parts: [
      point("mt-groundwater-gw-circle", "groundwater", 4, constGetter("gw")),
      point("mt-groundwater-gwsw-circle", "gw_sw_stations", 4, constGetter("gwsw"), { small: true }),
    ],
    cats: GW_CATS,
    title: { props: ["station_id"], fallback: l3("水質監測站", "Monitoring station", "水質観測所") },
    fields: [ID("station_id"), ...LC_FIELDS],
    legendNotes: [l3("水框架指令（WFD）監測網：地下水站 123、地下水與地表水站 111（兩份名冊多數站號相同，位置重疊）；服務端只有站號", "Water Framework Directive networks: 123 groundwater stations and 111 groundwater/surface-water stations (most IDs appear in both lists, so points overlap); IDs only", "水枠組み指令（WFD）観測網：地下水 123・地下水と地表水 111（多くの局番が両名簿にあり位置が重なる）。局番のみ"), NC_NOTE],
    popupNotes: [NEAREST], sourceOrg: INSPIRE_MT, sourceUrl: HC("c8cc5de1-4b3d-4645-9a54-11c22ee59454"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("水質監測站", "water monitoring", "水質観測所"),
  },
  CONST_POINT("mtWaterFacilities", "water-facilities", "plants", "#00b6a6", 4, l3("污水處理廠", "Wastewater treatment plant", "下水処理場"), {
    title: { props: ["text"], fallback: l3("污水處理廠", "Wastewater treatment plant", "下水処理場") },
    fields: [{ prop: "name", label: l3("依據法規", "Legal basis", "根拠法令") }, { prop: "timePosition", label: l3("啟用日", "In service", "供用開始") }, ...LC_FIELDS],
    legendNotes: [l3("ERA 都市污水處理廠 4 座（Ta' Barkat、Ċumnija、Ras il-Ħobż 等，依 91/271/EEC）", "ERA urban wastewater treatment plants: 4 (Ta' Barkat, Ċumnija, Ras il-Ħobż and others, under 91/271/EEC)", "ERA の都市下水処理場 4（タ・バルカット・チュムニヤ・ラス・イル・ホブズなど、91/271/EEC）"), NC_NOTE],
    popupNotes: [], sourceOrg: ERA, sourceUrl: HC("6f331648-1c7c-4774-9941-4c8ccac3d955"),
    license: NCND, fetchedAt: MT_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  }),
  {
    key: "mtWasteOsm", file: "mt_waste_osm.pmtiles", sourceId: "mt-waste-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 251,
    parts: [
      point("mt-waste-osm-recycling-circle", "recycling", 4, mapGetter("recycling_type", { container: "container", centre: "centre", reverse_vending_machine: "reverse_vending_machine" }, "container_unknown"), { small: true }),
      point("mt-waste-osm-facilities-circle", "facilities", 4, raw("kind")),
    ],
    cats: [...WASTE_CATS, idc("container_unknown", GREY, "回收點（類型未填）", "Recycling point (type not recorded)", "回収地点（種類未記入）", { parts: ["mt-waste-osm-recycling-circle"] })],
    title: { props: ["name"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設") },
    fields: [OP, ORIG("recycling_type"), ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 回收點 241（回收箱 209、回收中心與自動回收機 8、類型未填 24）、處理設施 10（污水廠 4、資源場與轉運站等 6）；WasteServ 官方名冊在 403 入口網站，本輪 HOLD", "OSM recycling points 241 (containers 209, centres and reverse vending 8, type not recorded 24) and facilities 10 (wastewater plants 4, civic amenity and transfer sites 6); the official WasteServ register is on a 403 portal and on hold this round", "OSM 回収地点 241（回収ボックス 209・センターと自動回収機 8・未記入 24）、処理施設 10（下水処理場 4・資源回収場と中継施設 6）。WasteServ の公式名簿は 403 ポータルで今回保留"), OSM_ALT, OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MT_FETCHED_AT, loading: loading("回收與廢棄物", "recycling and waste", "リサイクル・廃棄物"),
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const mtCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const MT_SPEC_BY_KEY: Readonly<Record<MtDataKey, MtLayerSpec>> = Object.fromEntries(MT_DATA_SPECS.map((s) => [s.key, s])) as Record<MtDataKey, MtLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 馬爾他各層來源表；sourceInfo.ts 展開進國家包。 */
export const MT_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(MT_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: MT_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
