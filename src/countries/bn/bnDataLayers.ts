/**
 * 汶萊第 0–10 波（2026-12-18）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：汶萊本土與 Temburong 飛地，4 個 daerah、39 個 mukim、491 個 kampung；不畫海上或有爭議的界線；砂拉越的 Limbang 不屬汶萊。
 * mukim 歸屬以測量局行政邊界面空間判定（`mukim_method`＝within／nearest／outside；outside＝離岸，不歸 mukim）。
 * 授權：測量局（Survey Department）ArcGIS 服務未載明授權，圖例標「授權未明示」；OSM（ODbL）與官方來源分開成層；GBIF 整層標非商用（含 CC BY-NC 紀錄）。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。f_code 等來源類別碼沒有代碼表，不自行命名等級。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/brunei_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart, PhSizeBands } from "../../data/intlLayerShared";
import type { BnDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface BnLayerSpec extends PhLayerSpec<BnDataKey> {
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
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`汶萊${zh}載入中`, `Loading Brunei ${en}`, `ブルネイの${ja}を読み込み中`);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同馬爾他、丹麥規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const BN_FETCHED_AT = "2026-12-18";
export const BN_SCOPE_NOTE = l3(
  "範圍：汶萊本土與 Temburong 飛地，4 個 daerah、39 個 mukim；Limbang（砂拉越）不屬汶萊；不畫海上界線",
  "Scope: Brunei mainland and the Temburong exclave — 4 daerah, 39 mukim; Limbang (Sarawak) is not part of Brunei; no maritime boundary is drawn",
  "範囲：ブルネイ本土とテンブロン飛び地、4 ダエラ・39 ムキム。リンバン（サラワク）はブルネイに含まれない。海上の境界線は描かない",
);
export const BN_NOT_COVERED_COLOR = "#6b7280";

const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const SURVEY = "Survey Department, Ministry of Development, Brunei Darussalam（survey.gov.bn ArcGIS Server）";
const OSM = "OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei 2026-12-16）";
const OSM_URL = "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html";

const FETCH_NOTE = l3("資料取得日 2026-12-18；測量局圖層本身沒有資料日期（現行服務）", "Retrieved 2026-12-18; Survey Department layers carry no data date (current service)", "取得日 2026-12-18。測量局のレイヤにはデータ日付がない（現行サービス）");
const OSM_NOTE = l3("OSM 快照（Geofabrik 2026-12-16）依汶萊 mukim 面裁切；ODbL 與官方來源分開成層，只收到有人標註的地點", "OSM snapshot (Geofabrik 2026-12-16) clipped to the Brunei mukim polygons; kept separate from official sources because of ODbL; only mapped places are included", "OSM スナップショット（Geofabrik 2026-12-16）をブルネイの ムキム面で切り出し。ODbL のため公式データとは別レイヤ。マップ済みの場所のみ");
const NOT_NAMED = l3("f_code 是來源類別碼，來源沒有代碼表，這裡不自行命名等級", "f_code is the source class code; the source has no code table, so no class names are invented", "f_code はソースの分類コード。コード表がないため、区分名は付けない");

const MK_FIELDS: readonly PhField[] = [
  { prop: "mukim_name", label: l3("Mukim（次級行政區）", "Mukim", "ムキム") },
  { prop: "daerah_name", label: l3("Daerah（縣）", "Daerah (district)", "ダエラ（県）") },
];
const NEAREST: PhNote = { text: l3("位置落在 mukim 界外（海岸、河口），mukim 取最近者", "Feature lies outside mukim polygons (coast or estuary); nearest mukim used", "ムキム境界の外（海岸・河口）にあり、最寄りのムキムを採用"), when: (p) => str(p.mukim_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("離岸要素，不歸屬任何 mukim", "Offshore feature, not assigned to a mukim", "沖合の要素で、ムキムには属さない"), when: (p) => str(p.mukim_method) === "outside" };
const LOC_NOTES: readonly PhNote[] = [NEAREST, OFFSHORE];
const NAME: PhField = { prop: "name", label: l3("名稱", "Name", "名称") };
const KIND: PhField = { prop: "kind", label: l3("類型（來源原文）", "Type (original)", "種別（原文）") };
const ORIG = (prop: string, zh = "類型（原文）", en = "Type (original)", ja = "種別（原文）"): PhField => ({ prop, label: l3(zh, en, ja) });
const KAMPUNG: PhField = { prop: "kampung", label: l3("Kampung（村）", "Kampung (village)", "カンポン（村）") };
const ADDRESS: PhField = { prop: "address", label: l3("地址（來源）", "Address (source)", "住所（ソース）") };
const NREC: PhField = { prop: "n_records", label: l3("同址合併筆數", "Merged records", "同一地点の統合件数"), kind: "num" };
const FCODE: PhField = { prop: "f_code", label: l3("來源類別碼", "Source class code", "ソース分類コード"), kind: "code" };



const DISTPLAN_MAP: Readonly<Record<string, string>> = {
  "RESIDENTIAL": "residential",
  "COMMERCIAL": "commercial",
  "GOVERNMENT": "public",
  "COMMUNITY FACILITIES": "public",
  "PUBLIC UTILITY": "public",
  "MAJOR INFRASTRUCTURE": "public",
  "INDUSTRIAL": "industrial",
  "INDUSTRIAL AREA": "industrial",
  "BSP INDUSTRIAL": "industrial",
  "OPEN SPACE": "open",
  "RECREATION FOREST": "open",
  "PRIVATE RECREATION": "open",
  "AGRICULTURE": "agri",
  "PRIORITY AGRICULTURAL INVESTIGATION AREAS": "agri",
  "AQUACULTURE": "agri",
  "AGRICULTURAL PARK": "agri",
  "RIDGE CONSERVATION": "conserve",
  "MANGROVE CONSERVATION": "conserve",
  "WETLAND CONSERVATION": "conserve",
  "ENVIRONMENTAL MANAGEMENT": "conserve",
  "ENVIRONMENTAL PROTECTION": "conserve",
  "PROTECTED AREA": "conserve",
  "NATIONAL PARKS WILDLIFE SANCTUARY NATURE RESERVE WM": "conserve",
  "PROTECTION FOREST": "conserve",
  "PRODUCTION FOREST": "conserve",
  "RESEARCH_FOREST / VACANT - NATURAL VEGETATION": "conserve",
  "OTHER SIGNIFICANT LANDSCAPE FEATURES": "conserve",
  "HEART OF BORNEO": "conserve",
  "HERITAGE PARK": "conserve",
  "GROWTH CENTRE": "future",
  "URBAN CONSOLIDATION": "future",
  "URBAN EXPANSION": "future",
  "FUTURE URBAN": "future"
};
const DISTPLAN_CATS: readonly PhCat[] = [
  idc("residential", "#ffa41b", "住宅", "Residential", "住宅", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("commercial", "#d749c7", "商業", "Commercial", "商業", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("public", "#2d82ff", "政府、社區與公用設施", "Government, community and utilities", "政府・コミュニティ・公共設備", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("industrial", "#978fff", "工業", "Industrial", "工業", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("open", "#00daff", "開放空間與遊憩", "Open space and recreation", "オープンスペース・レクリエーション", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("agri", "#a3e635", "農業與養殖", "Agriculture and aquaculture", "農業・養殖", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("conserve", "#0c9743", "保育與保護（山脊、紅樹林、保護林、國家公園等）", "Conservation and protection (ridge, mangrove, protected forest, national parks, etc.)", "保全・保護（尾根・マングローブ・保安林・国立公園など）", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("future", "#ef4614", "成長中心與未來市區", "Growth centres and future urban", "成長拠点・将来市街地", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("other", "#94a3b8", "其他（矽砂、礦產、Labu 開發區等）", "Other (silica sand, minerals, Labu development area, etc.)", "その他（珪砂・鉱物・ラブ開発区など）", { parts: ["bn-distplan-zones-fill", "bn-distplan-zones-line"] }),
  idc("structure", "#e5e7eb", "都市結構面（22，虛線，z6 起）", "Urban-structure areas (22, dashed, from z6)", "都市構造面（22、破線、z6 以上）", { parts: ["bn-distplan-structure-line", "bn-distplan-structure-fill"] }),
];
export const BN_DENSITY_BREAKS = [10, 50, 200, 500, 1500] as const;
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", "#3b0f70", "<10 人／km²（近無人）", "<10 /km² (almost uninhabited)", "<10 人／km²（ほぼ無人）"),
  idc("p1", "#7b2382", "10–49", "10–49", "10–49"),
  idc("p2", "#b73779", "50–199", "50–199", "50–199"),
  idc("p3", "#e75264", "200–499", "200–499", "200–499"),
  idc("p4", "#f9895f", "500–1,499", "500–1,499", "500–1,499"),
  idc("p5", "#feca8d", "1,500 人／km² 以上", "1,500 /km² and above", "1,500 人／km² 以上"),
];
const EMISSION_SIZE: PhSizeBands = {
  prop: "co2e_20yr_t", title: l3("排放量（t CO2e，20 年 GWP）", "Emissions (t CO2e, 20-yr GWP)", "排出量（t CO2e、20 年 GWP）"),
  bands: [{ min: 0, radius: 4, label: "<10,000" }, { min: 10000, radius: 6, label: "10,000–99,999" }, { min: 100000, radius: 9, label: "100,000–999,999" }, { min: 1000000, radius: 13, label: "≥1,000,000" }],
};
/** 值對照（license URL → 短名）。 */
const l3Map = (m: Record<string, L3>): Readonly<Record<string, L3>> => m;

// ═════════════════════════ 規格 ═════════════════════════

export const BN_DATA_SPECS: readonly BnLayerSpec[] = [
  {
    key: "bnAdminBoundaries", file: "bn_admin_boundaries.pmtiles", sourceId: "bn-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 14, color: "#9ca3af", count: 539,
    parts: [
      line("bn-admin-boundaries-municipal-line", "municipal", 8, constGetter("municipal"), { lineWidth: { municipal: [0.8, 1.6] }, dashed: true }),
      line("bn-admin-boundaries-kampung-line", "kampung", 8, constGetter("kampung"), { lineWidth: { kampung: [0.3, 0.8] } }),
      line("bn-admin-boundaries-mukim-line", "mukim", 4, constGetter("mukim"), { lineWidth: { mukim: [0.5, 1.2] } }),
      line("bn-admin-boundaries-daerah-line", "daerah", 3, constGetter("daerah"), { lineWidth: { daerah: [1.2, 2] } }),
      line("bn-admin-boundaries-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      fill("bn-admin-boundaries-mukim-fill", "mukim", 4, constGetter("mukim"), { fillOpacity: 0 }),
      fill("bn-admin-boundaries-kampung-fill", "kampung", 8, constGetter("kampung"), { fillOpacity: 0 }),
    ],
    cats: [
      idc("country", "#cbd5e1", "國界（z2 起）", "National boundary (from z2)", "国境（z2 以上）", { parts: ["bn-admin-boundaries-country-line"] }),
      idc("daerah", "#94a3b8", "Daerah 縣界（4，z3 起）", "Daerah boundary (4, from z3)", "ダエラ境界（4、z3 以上）", { parts: ["bn-admin-boundaries-daerah-line"] }),
      idc("mukim", "#64748b", "Mukim 界（39，z4 起）", "Mukim boundary (39, from z4)", "ムキム境界（39、z4 以上）", { parts: ["bn-admin-boundaries-mukim-line", "bn-admin-boundaries-mukim-fill"] }),
      idc("kampung", "#475569", "Kampung 村界（491，z8 起）", "Kampung boundary (491, from z8)", "カンポン境界（491、z8 以上）", { parts: ["bn-admin-boundaries-kampung-line", "bn-admin-boundaries-kampung-fill"] }),
      idc("municipal", "#f59e0b", "市政區（4，虛線，z8 起）", "Municipal area (4, dashed, from z8)", "市区（4、破線、z8 以上）", { parts: ["bn-admin-boundaries-municipal-line"] }),
    ],
    title: { props: ["kampung_name", "mukim_name", "municipal_name", "daerah_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [{ prop: "mukim_name", label: l3("Mukim（次級行政區）", "Mukim", "ムキム") }, { prop: "mukim_code", label: l3("Mukim 代碼", "Mukim code", "ムキムコード"), kind: "code" }, { prop: "daerah_name", label: l3("Daerah（縣）", "Daerah (district)", "ダエラ（県）") }, { prop: "daerah_name_zh", label: l3("Daerah 中文名", "Daerah (Chinese)", "ダエラ（中国語）") }, { prop: "island", label: l3("所在島嶼", "Island", "島") }, { prop: "mukim_count", label: l3("所轄 mukim 數", "Mukim count", "ムキム数"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }],
    legendNotes: [l3("測量局行政邊界：4 個 daerah、39 個 mukim、491 個 kampung、4 個市政區（Bandar Seri Begawan 另有市政範圍）；Limbang 屬砂拉越，不在汶萊面內", "Survey Department boundaries: 4 daerah, 39 mukim, 491 kampung and 4 municipal areas; Limbang belongs to Sarawak and is outside the Brunei polygons", "測量局の行政境界：4 ダエラ・39 ムキム・491 カンポン・4 市区。リンバンはサラワク州でブルネイの面には含まれない"), BN_SCOPE_NOTE, FETCH_NOTE],
    popupNotes: [], sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G2_GDBD_BR10/MapServer/12",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "bnPopulation", file: "bn_population.pmtiles", sourceId: "bn-population", srcMinzoom: 4, srcMaxzoom: 14, color: "#f59e0b", count: 39,
    parts: [
      fill("bn-population-mukim-fill", "mukim", 4, bandGetter("density_per_km2", BN_DENSITY_BREAKS, BANDS6)),
    ],
    cats: POP_CATS,
    title: { props: ["mukim_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [{ prop: "density_per_km2", label: l3("人口密度（模型）", "Density (modelled)", "人口密度（推計）"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }, { prop: "pop_2020", label: l3("人口（GHSL 2020 模型值）", "Population (GHSL 2020 model)", "人口（GHSL 2020 推計）"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "daerah_name", label: l3("Daerah（縣）", "Daerah (district)", "ダエラ（県）") }],
    legendNotes: [l3("GHSL GHS-POP 2020 柵格（約 100 m）依 mukim 加總÷面積，全國合計 445,964 人；為遙測推估，不是普查或官方人口統計", "GHSL GHS-POP 2020 raster (~100 m) summed per mukim ÷ area; national total 445,964; a modelled estimate, not census or official statistics", "GHSL GHS-POP 2020 ラスタ（約 100 m）をムキムごとに集計÷面積。全国合計 445,964 人。センサス・公式統計ではなく推計値"), l3("密度 0（無人區）到約 3,400 人／km²（市區 mukim）；沒有官方 mukim 人口表，故以模型值呈現", "Density ranges from 0 (uninhabited) to about 3,400 people/km² (urban mukim); there is no official mukim population table, hence the modelled values", "密度は 0（無人）から約 3,400 人／km²（市街地ムキム）。公式のムキム人口表がないため推計値を使用"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "© European Commission JRC — GHSL GHS-POP R2023A（epoch 2020，CC BY 4.0）；mukim 面為測量局邊界", sourceUrl: "https://human-settlement.emergency.copernicus.eu/ghs_pop2023.php",
    license: CCBY4, fetchedAt: BN_FETCHED_AT, opacity: 0.7, legendTitleNote: l3("人口密度（人／km²，mukim，GHSL 模型值）", "Population density (people per km², mukim, GHSL modelled)", "人口密度（km² あたり、ムキム、GHSL 推計）"), loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "bnCadastre", file: "bn_cadastre.pmtiles", sourceId: "bn-cadastre", srcMinzoom: 4, srcMaxzoom: 14, color: "#94a3b8", count: 112_938,
    parts: [
      line("bn-cadastre-line", "lots", 12, constGetter("all"), { lineWidth: { all: [0.3, 0.7] }, lowZoomLine: { zoom: 14, width: 0.2, opacity: 0.5 } }),
      fill("bn-cadastre-fill", "lots", 12, constGetter("all"), { fillOpacity: 0 }),
    ],
    cats: [
      idc("all", "#94a3b8", "地籍地塊外框（z12 起）", "Cadastral lot outlines (from z12)", "地籍区画の輪郭（z12 以上）"),
    ],
    title: { props: ["lot_number"], fallback: l3("地籍地塊", "Cadastral lot", "地籍区画") },
    fields: [{ prop: "lot_number", label: l3("地塊編號", "Lot number", "区画番号"), kind: "code" }, { prop: "book_code", label: l3("簿冊代碼（來源）", "Book code (source)", "台帳コード（ソース）"), kind: "code" }, { prop: "district_code", label: l3("區代碼（來源）", "District code (source)", "地区コード（ソース）"), kind: "code" }, ...MK_FIELDS],
    legendNotes: [l3("測量局 CADAS 地籍地塊 112,938 筆，只畫外框；放大到 z12 後才顯示", "Survey Department CADAS lots: 112,938 polygons, outlines only; shown from z12", "測量局 CADAS 地籍区画 112,938 筆、輪郭のみ。z12 以上で表示"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G1_GDBD/MapServer/3",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.7, loading: loading("地籍", "cadastre", "地籍"),
  },
  {
    key: "bnContours", file: "bn_contours.pmtiles", sourceId: "bn-contours", srcMinzoom: 4, srcMaxzoom: 14, color: "#a16207", count: 32_881,
    parts: [
      line("bn-contours-line", "contours", 9, bandGetter("elevation_m", [100, 300, 600, 1000], ["e0", "e1", "e2", "e3", "e4"]), { lineWidth: { e0: [0.3, 0.8], e1: [0.3, 0.8], e2: [0.4, 0.9], e3: [0.4, 1], e4: [0.5, 1.1] } }),
    ],
    cats: [
      idc("e0", "#fde68a", "0 m 線（海岸線）", "0 m line (shoreline)", "0 m 線（海岸線）"),
      idc("e1", "#fbbf24", "100–299 m", "100–299 m", "100–299 m"),
      idc("e2", "#f59e0b", "300–599 m", "300–599 m", "300–599 m"),
      idc("e3", "#d97706", "600–999 m", "600–999 m", "600–999 m"),
      idc("e4", "#92400e", "1,000 m 以上", "1,000 m and above", "1,000 m 以上"),
    ],
    title: { props: ["elevation_m"], fallback: l3("等高線", "Contour", "等高線") },
    fields: [{ prop: "elevation_m", label: l3("高程", "Elevation", "標高"), kind: "num", unit: "m" }, ...MK_FIELDS],
    legendNotes: [l3("測量局 100 公尺倍數等高線 32,881 條（沒有 10 公尺線）；放大到 z9 後才顯示", "Survey Department contours at multiples of 100 m: 32,881 lines (no 10 m contours); shown from z9", "測量局の 100 m 刻み等高線 32,881 本（10 m 線はない）。z9 以上で表示"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G6_GDBD_BR1/MapServer/31",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("等高線", "contours", "等高線"),
  },
  {
    key: "bnDistplan", file: "bn_distplan.pmtiles", sourceId: "bn-distplan", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 3_033,
    parts: [
      fill("bn-distplan-zones-fill", "zones", 8, mapGetter("zone", DISTPLAN_MAP), { fillOpacity: 0.3 }),
      line("bn-distplan-zones-line", "zones", 11, mapGetter("zone", DISTPLAN_MAP), { lineWidth: { residential: [0.3, 0.8], commercial: [0.3, 0.8], public: [0.3, 0.8], industrial: [0.3, 0.8], open: [0.3, 0.8], agri: [0.3, 0.8], conserve: [0.3, 0.8], future: [0.3, 0.8], other: [0.3, 0.8] } }),
      line("bn-distplan-structure-line", "urban_structure", 6, constGetter("structure"), { lineWidth: { structure: [0.8, 1.6] }, dashed: true }),
      fill("bn-distplan-structure-fill", "urban_structure", 6, constGetter("structure"), { fillOpacity: 0 }),
    ],
    cats: DISTPLAN_CATS,
    title: { props: ["zone_zh", "zone"], fallback: l3("規劃分區", "Planning zone", "計画ゾーン") },
    fields: [{ prop: "zone_zh", label: l3("分區（中文對照）", "Zone (Chinese)", "ゾーン（中国語）") }, ORIG("zone", "分區（來源原文）", "Zone (source)", "ゾーン（原文）"), ORIG("landuse", "來源土地使用原字", "Land use (source)", "土地利用（原文）"), { prop: "plan_id", label: l3("計畫編號", "Plan ID", "計画番号"), kind: "code" }, ...MK_FIELDS],
    legendNotes: [l3("區域計畫的規劃分區（不是實際使用，也不是地籍邊界）：分區面 3,033 筆含 22 個都市結構面（虛線）；計畫版本無日期；分區面 z8 起半透明，z11 起加外框，放大後看得最清楚", "District plan zoning (not actual use and not cadastral boundaries): 3,033 polygons including 22 urban-structure areas (dashed); the plan has no version date; zones are translucent from z8 with outlines from z11", "地域計画のゾーニング（実際の利用でも地籍境界でもない）：3,033 面（都市構造面 22 を含む、破線）。計画版の日付なし。ゾーンは z8 以上で半透明、z11 以上で輪郭"), l3("類別為本站歸組：住宅；商業；政府、社區與公用設施；工業；開放與遊憩；農業與養殖；保育與保護；成長與未來市區；其他（礦產、開發區等）。來源 36 種原文分區見 popup", "Classes are grouped here: residential; commercial; government, community and utilities; industrial; open space and recreation; agriculture and aquaculture; conservation and protection; growth and future urban; other (minerals, development areas). The 36 source zones are in the popup", "分類は本サイトの集約：住宅、商業、政府・コミュニティ・公共設備、工業、オープンスペース・レクリエーション、農業・養殖、保全・保護、成長・将来市街地、その他。原文 36 区分はポップアップ"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G10_DISTPLAN/MapServer/79",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.6, loading: loading("規劃分區", "planning zones", "計画ゾーン"),
  },
  {
    key: "bnLandCover", file: "bn_land_cover.pmtiles", sourceId: "bn-land-cover", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 39,
    parts: [
      fill("bn-land-cover-fill", "mukim", 4, bandGetter("pct_tree", [40, 60, 80, 95], ["t0", "t1", "t2", "t3", "t4"]), { fillOpacity: 0.6 }),
    ],
    cats: [
      idc("t0", "#fde68a", "樹木 <40%", "Tree cover <40%", "樹木 <40%"),
      idc("t1", "#bef264", "40–59%", "40–59%", "40–59%"),
      idc("t2", "#4ade80", "60–79%", "60–79%", "60–79%"),
      idc("t3", "#16a34a", "80–94%", "80–94%", "80–94%"),
      idc("t4", "#14532d", "95% 以上", "95% and above", "95% 以上"),
    ],
    title: { props: ["mukim_name"], fallback: l3("土地覆蓋", "Land cover", "土地被覆") },
    fields: [{ prop: "pct_tree", label: l3("樹木", "Tree cover", "樹木"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_built", label: l3("建成區", "Built-up", "市街地"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_crop", label: l3("耕地", "Cropland", "耕地"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_mangrove", label: l3("紅樹林", "Mangrove", "マングローブ"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_water", label: l3("水域", "Water", "水域"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_wetland", label: l3("濕地", "Wetland", "湿地"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_shrub", label: l3("灌木", "Shrubland", "低木"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_grass", label: l3("草地", "Grassland", "草地"), kind: "num", digits: 1, unit: "%" }, { prop: "pct_bare", label: l3("裸地", "Bare", "裸地"), kind: "num", digits: 1, unit: "%" }, { prop: "daerah_name", label: l3("Daerah（縣）", "Daerah (district)", "ダエラ（県）") }],
    legendNotes: [l3("ESA WorldCover 2021（10 m）依 mukim 統計各類占比；圖面著色為「樹木覆蓋占比」，其他類別占比見 popup", "ESA WorldCover 2021 (10 m) class shares per mukim; the map is coloured by tree-cover share, other class shares are in the popup", "ESA WorldCover 2021（10 m）のムキム別クラス構成比。地図は樹木被覆率で着色、他クラスはポップアップ"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "ESA WorldCover 2021 v200（© ESA，CC BY 4.0）；mukim 面為測量局邊界", sourceUrl: "https://esa-worldcover.org/",
    license: CCBY4, fetchedAt: BN_FETCHED_AT, opacity: 0.7, legendTitleNote: l3("樹木覆蓋占比（各 mukim）", "Tree-cover share (per mukim)", "樹木被覆率（ムキム別）"), loading: loading("土地覆蓋", "land cover", "土地被覆"),
  },
  {
    key: "bnBuildings", file: "bn_buildings.pmtiles", sourceId: "bn-buildings", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 73_329,
    parts: [
      fill("bn-buildings-fill", "buildings", 11, constGetter("all"), { fillOpacity: 0.6 }),
    ],
    cats: [
      idc("all", AMBER, "建物外框（z11 起）", "Building footprints (from z11)", "建物の輪郭（z11 以上）"),
    ],
    title: { props: ["f_code"], fallback: l3("建物", "Building", "建物") },
    fields: [FCODE, ...MK_FIELDS],
    legendNotes: [l3("測量局建物外框 73,329 筆；來源名稱、樓高欄位全空，只留類別碼。放大到 z11 後才顯示", "Survey Department building footprints: 73,329 polygons; name and height fields are empty in the source, only the class code is kept; shown from z11", "測量局の建物輪郭 73,329 面。名称・階高欄は空で分類コードのみ。z11 以上で表示"), NOT_NAMED, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G2_GDBD_BR10/MapServer/63",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("建物", "buildings", "建物"),
  },
  {
    key: "bnHouseAddress", file: "bn_house_address.pmtiles", sourceId: "bn-house-address", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 9_298,
    parts: [
      fill("bn-house-address-fill", "addresses", 13, constGetter("all"), { fillOpacity: 0.5 }),
    ],
    cats: [
      idc("all", MAGENTA, "門牌地址面（z13 起）", "Address polygons (from z13)", "住所ポリゴン（z13 以上）"),
    ],
    title: { props: ["street"], fallback: l3("門牌地址面", "Address polygon", "住所ポリゴン") },
    fields: [{ prop: "street", label: l3("街道", "Street", "通り") }, KAMPUNG, { prop: "postcode", label: l3("郵遞區號", "Postcode", "郵便番号"), kind: "code" }, ...MK_FIELDS],
    legendNotes: [l3("測量局門牌地址面 9,298 筆；屋主姓名與完整門牌號不輸出，只留街道、kampung、郵遞區號。放大到 z13 後才顯示", "Survey Department address polygons: 9,298; owner names and full house numbers are removed, only street, kampung and postcode remain; shown from z13", "測量局の住所ポリゴン 9,298 面。所有者名・番地は除外し、通り・カンポン・郵便番号のみ。z13 以上で表示"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/105",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("門牌地址", "addresses", "住所"),
  },
  {
    key: "bnRoads", file: "bn_roads.pmtiles", sourceId: "bn-roads", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 34_189,
    parts: [
      line("bn-roads-line", "roads", 4, constGetter("all"), { lineWidth: { all: [0.25, 1.4] }, lowZoomLine: { zoom: 9, width: 0.3, opacity: 0.45 } }),
    ],
    cats: [
      idc("all", ORANGE, "道路中心線", "Road centrelines", "道路中心線"),
    ],
    title: { props: ["road_name"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "road_name", label: l3("道路名稱", "Road name", "道路名") }, FCODE, ...MK_FIELDS],
    legendNotes: [l3("測量局道路中心線 34,189 段（約三成有名稱）；來源沒有代碼表，不分等級。OSM 道路不重複上線", "Survey Department road centrelines: 34,189 segments (about 30% named); the source has no class table, so roads are not graded. OSM roads are not duplicated", "測量局の道路中心線 34,189 本（約 3 割に名称）。コード表がなく等級分けはしない。OSM 道路は重複掲載しない"), NOT_NAMED, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G2_GDBD_BR10/MapServer/7",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("道路", "roads", "道路"),
  },
  {
    key: "bnTracksOsm", file: "bn_tracks_osm.pmtiles", sourceId: "bn-tracks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#a16207", count: 746,
    parts: [
      line("bn-tracks-osm-tracks-line", "tracks", 8, constGetter("track"), { lineWidth: { track: [0.5, 1.2] } }),
      line("bn-tracks-osm-trails-line", "trails", 8, constGetter("trail"), { lineWidth: { trail: [0.5, 1.2] }, dashed: true }),
    ],
    cats: [
      idc("track", AMBER, "農路、林道（highway=track）", "Farm and forest tracks (highway=track)", "農道・林道（highway=track）", { parts: ["bn-tracks-osm-tracks-line"] }),
      idc("trail", TEAL, "步道（footway、path，虛線）", "Trails (footway, path; dashed)", "歩道（footway・path、破線）", { parts: ["bn-tracks-osm-trails-line"] }),
    ],
    title: { props: ["name"], fallback: l3("農路或步道", "Track or trail", "農道・歩道") },
    fields: [ORIG("highway"), ORIG("tracktype", "路況等級（原文）", "Track grade (original)", "道路等級（原文）"), ORIG("surface", "路面（原文）", "Surface (original)", "路面（原文）"), ORIG("sac_scale", "難度（原文）", "Difficulty (original)", "難易度（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 農路／林道 604 段、步道 142 段；路況、路面欄大多空白。放大到 z8 後才顯示", "OSM tracks (604) and trails (142); grade and surface are mostly blank; shown from z8", "OSM の農道・林道 604 本と歩道 142 本。等級・路面はほぼ空欄。z8 以上で表示"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("農路與步道", "tracks and trails", "農道・歩道"),
  },
  {
    key: "bnBusStops", file: "bn_bus_stops.pmtiles", sourceId: "bn-bus-stops", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 306,
    parts: [
      point("bn-bus-stops-circle", "bus_stops", 4, constGetter("all"), { small: true }),
    ],
    cats: [
      idc("all", BLUE, "公車站", "Bus stops", "バス停"),
    ],
    title: { props: ["kind"], fallback: l3("公車站", "Bus stop", "バス停") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("測量局 POI 公車站 306 處，只涵蓋 21／39 個 mukim；來源沒有站名與路線，沒有點不代表沒有站", "Survey Department POI bus stops: 306, covering 21 of 39 mukim; the source has no names or routes, and no point does not mean no stop", "測量局 POI のバス停 306 か所。39 ムキム中 21 のみ。名称・路線なし。点がなくても停留所がないとは限らない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("公車站", "bus stops", "バス停"),
  },
  {
    key: "bnAirports", file: "bn_airports.pmtiles", sourceId: "bn-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 16,
    parts: [
      point("bn-airports-circle", "airports", 4, mapGetter("type", {"large_airport": "airport", "small_airport": "airport", "heliport": "heliport"}, "airport")),
    ],
    cats: [
      idc("airport", CYAN, "機場（含小型機場）", "Airports (incl. small airports)", "空港（小型含む）", { radius: 6 }),
      idc("heliport", AMBER, "直升機場", "Heliports", "ヘリポート"),
    ],
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [{ prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" }, { prop: "iata", label: l3("IATA 代碼", "IATA code", "IATA コード"), kind: "code" }, ORIG("type"), { prop: "elevation_ft", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "ft" }],
    legendNotes: [l3("OurAirports 汶萊 16 處：Brunei International（BWN）、Kuala Belait（KUB）與 14 處直升機場（多為油氣設施用）", "OurAirports Brunei: 16 sites — Brunei International (BWN), Kuala Belait (KUB) and 14 heliports (mostly oil and gas)", "OurAirports のブルネイ 16 か所：ブルネイ国際（BWN）・クアラベライト（KUB）・ヘリポート 14（主に石油・ガス関連）"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "OurAirports（Public Domain）", sourceUrl: "https://ourairports.com/countries/BN/",
    license: l3("Public Domain（OurAirports 自述）", "Public Domain (stated by OurAirports)", "パブリックドメイン（OurAirports 記載）"), fetchedAt: BN_FETCHED_AT, loading: loading("機場", "airports", "空港"),
  },
  {
    key: "bnBridges", file: "bn_bridges.pmtiles", sourceId: "bn-bridges", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 280,
    parts: [
      point("bn-bridges-circle", "bridges", 4, constGetter("all"), { small: true }),
    ],
    cats: [
      idc("all", TEAL, "橋梁點", "Bridge points", "橋の点"),
    ],
    title: { props: ["kind"], fallback: l3("橋梁", "Bridge", "橋") },
    fields: [NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 橋梁點 280 處；來源只有點位，沒有橋名、長度與載重", "Survey Department POI bridge points: 280; the source has locations only, no names, lengths or load limits", "測量局 POI の橋 280 か所。位置のみで名称・長さ・荷重なし"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("橋梁", "bridges", "橋"),
  },
  {
    key: "bnRoadFacilities", file: "bn_road_facilities.pmtiles", sourceId: "bn-road-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 327,
    parts: [
      point("bn-road-facilities-circle", "facilities", 4, mapGetter("kind", {"UTurn": "uturn", "RoundAbout": "roundabout", "IntersectionPoints": "junction", "SignGantries": "gantry", "TunnelPoints": "tunnel"}, "junction"), { small: true }),
    ],
    cats: [
      idc("uturn", BLUE, "迴轉道", "U-turns", "Uターン"),
      idc("roundabout", AMBER, "圓環", "Roundabouts", "ロータリー"),
      idc("junction", MAGENTA, "路口", "Intersections", "交差点"),
      idc("gantry", CYAN, "標誌架", "Sign gantries", "標識門"),
      idc("tunnel", ORANGE, "隧道", "Tunnels", "トンネル", { radius: 6 }),
    ],
    title: { props: ["kind"], fallback: l3("道路設施", "Road facility", "道路施設") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("測量局 POI 道路設施 327 處：迴轉道 114、圓環 94、路口 90、標誌架 27、隧道 2", "Survey Department POI road facilities: 327 — U-turns 114, roundabouts 94, intersections 90, sign gantries 27, tunnels 2", "測量局 POI の道路施設 327 か所：Uターン 114・ロータリー 94・交差点 90・標識門 27・トンネル 2"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("道路設施", "road facilities", "道路施設"),
  },
  {
    key: "bnHubsOsm", file: "bn_hubs_osm.pmtiles", sourceId: "bn-hubs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 15,
    parts: [
      point("bn-hubs-osm-circle", "hubs", 4, mapGetter("kind", {"amenity=ferry_terminal": "ferry", "aeroway=aerodrome": "aerodrome", "man_made=lighthouse": "lighthouse", "man_made=pier": "port", "landuse=industrial": "port", "landuse=harbour": "port", "landuse=construction": "port"}, "port")),
    ],
    cats: [
      idc("ferry", BLUE, "渡輪碼頭", "Ferry terminals", "フェリーターミナル"),
      idc("aerodrome", CYAN, "機場、飛行場（OSM 標註）", "Aerodromes (OSM)", "飛行場（OSM）"),
      idc("lighthouse", AMBER, "燈塔", "Lighthouses", "灯台"),
      idc("port", TEAL, "碼頭、港區（含工業、施工用地標註）", "Piers and harbour areas (incl. industrial and construction land tags)", "桟橋・港湾区域（工業・工事用地タグ含む）"),
    ],
    title: { props: ["name"], fallback: l3("交通樞紐", "Transport hub", "交通拠点") },
    fields: [KIND, ...MK_FIELDS],
    legendNotes: [l3("OSM 補缺：渡輪碼頭 4、飛行場 4、燈塔 3、碼頭與港區 4；與官方機場層重疊者各有出處，不合併", "OSM gap fill: ferry terminals 4, aerodromes 4, lighthouses 3, piers and harbour areas 4; sites that overlap the official airport layer are kept separate", "OSM 補完：フェリー 4・飛行場 4・灯台 3・桟橋/港湾 4。公式空港レイヤと重なるものも統合しない"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("交通樞紐", "transport hubs", "交通拠点"),
  },
  {
    key: "bnParkingOsm", file: "bn_parking_osm.pmtiles", sourceId: "bn-parking-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 514,
    parts: [
      point("bn-parking-osm-circle", "parking", 4, mapGetter("kind", {"parking": "lot", "parking_entrance": "entrance"}, "lot"), { small: true }),
    ],
    cats: [
      idc("lot", VIOLET, "停車場", "Car parks", "駐車場"),
      idc("entrance", AMBER, "停車場出入口", "Car park entrances", "駐車場の出入口"),
    ],
    title: { props: ["name"], fallback: l3("停車場", "Car park", "駐車場") },
    fields: [KIND, ORIG("access", "使用限制（原文）", "Access (original)", "利用制限（原文）"), ORIG("capacity", "車位數（原文）", "Capacity (original)", "駐車台数（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 停車場 483 處、出入口 31 處；車位數只有約 20 筆有填", "OSM car parks 483 and entrances 31; only about 20 records state capacity", "OSM の駐車場 483・出入口 31。台数記載は約 20 件のみ"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("停車場", "car parks", "駐車場"),
  },
  {
    key: "bnWaterwayTransportOsm", file: "bn_waterway_transport_osm.pmtiles", sourceId: "bn-waterway-transport-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 20,
    parts: [
      line("bn-waterway-transport-osm-ferry-line", "ferry_routes", 4, constGetter("ferry"), { lineWidth: { ferry: [1, 2] }, dashed: true }),
      line("bn-waterway-transport-osm-bridges-line", "bridges", 4, constGetter("bridge"), { lineWidth: { bridge: [1, 2.2] } }),
      point("bn-waterway-transport-osm-terminals-circle", "terminals", 4, constGetter("terminal")),
    ],
    cats: [
      idc("ferry", BLUE, "渡輪航線（虛線）", "Ferry routes (dashed)", "フェリー航路（破線）", { parts: ["bn-waterway-transport-osm-ferry-line"] }),
      idc("bridge", AMBER, "跨水橋", "Bridges over water", "水上の橋", { parts: ["bn-waterway-transport-osm-bridges-line"] }),
      idc("terminal", CYAN, "渡輪碼頭", "Ferry terminals", "フェリーターミナル", { parts: ["bn-waterway-transport-osm-terminals-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("水路交通設施", "Waterway transport feature", "水上交通施設") },
    fields: [NAME, ORIG("operator", "營運者", "Operator", "運営者"), ...MK_FIELDS],
    legendNotes: [l3("OSM 渡輪航線 3 條（含 Bandar Seri Begawan–Bangar）、跨水橋 12 座、碼頭 5 處", "OSM ferry routes 3 (incl. Bandar Seri Begawan–Bangar), bridges over water 12, terminals 5", "OSM のフェリー航路 3（バンダルスリブガワン–バンガール含む）・水上の橋 12・ターミナル 5"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("渡輪與跨水橋", "ferries and bridges", "フェリー・水上橋"),
  },
  {
    key: "bnRoadAccidents", file: "bn_road_accidents.pmtiles", sourceId: "bn-road-accidents", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 4,
    parts: [
      fill("bn-road-accidents-fill", "daerah", 4, bandGetter("accidents_2025", [100, 300, 1000], ["a0", "a1", "a2", "a3"]), { fillOpacity: 0.6 }),
    ],
    cats: [
      idc("a0", "#fde68a", "2025 年 <100 件", "<100 in 2025", "2025 年 100 件未満"),
      idc("a1", "#fbbf24", "100–299 件", "100–299", "100–299 件"),
      idc("a2", "#f97316", "300–999 件", "300–999", "300–999 件"),
      idc("a3", "#b91c1c", "1,000 件以上", "1,000 and above", "1,000 件以上"),
    ],
    title: { props: ["daerah_name"], fallback: l3("道路事故", "Road accidents", "交通事故") },
    fields: [{ prop: "accidents_2025", label: l3("2025 年事故件數", "Accidents 2025", "2025 年事故件数"), kind: "num" }, { prop: "deaths_2025", label: l3("2025 年死亡人數", "Deaths 2025", "2025 年死者数"), kind: "num" }, { prop: "accidents_2024", label: l3("2024 年事故件數", "Accidents 2024", "2024 年事故件数"), kind: "num" }, { prop: "deaths_2024", label: l3("2024 年死亡人數", "Deaths 2024", "2024 年死者数"), kind: "num" }, { prop: "accidents_2023", label: l3("2023 年事故件數", "Accidents 2023", "2023 年事故件数"), kind: "num" }, { prop: "deaths_2023", label: l3("2023 年死亡人數", "Deaths 2023", "2023 年死者数"), kind: "num" }],
    legendNotes: [l3("DEPS 各 daerah 道路事故件數與死亡人數（年表 2013–2025；圖面著色為 2025 年件數，其他年度見 popup）；Brunei-Muara 2025 年件數 3,074 為 2024 年（1,279）的 2.4 倍，來源未說明，原樣呈現", "DEPS road accidents and deaths per daerah (annual table 2013–2025; the map shows 2025 counts, other years are in the popup); Brunei-Muara reports 3,074 in 2025 versus 1,279 in 2024 — the source gives no explanation, shown as published", "DEPS のダエラ別交通事故件数・死者数（年表 2013–2025。地図は 2025 年の件数、他年はポップアップ）。ブルネイ・ムアラの 2025 年 3,074 件は 2024 年（1,279 件）の 2.4 倍で、ソースに説明なし。そのまま掲載"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "Road Safety, Department of Electrical…（DEPS；Road-Accidents-by-District.xlsx）", sourceUrl: "https://www.deps.gov.bn/",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.7, legendTitleNote: l3("道路事故件數（2025，各 daerah）", "Road accidents (2025, per daerah)", "交通事故件数（2025、ダエラ別）"), loading: loading("道路事故", "road accidents", "交通事故"),
  },
  {
    key: "bnSchools", file: "bn_schools.pmtiles", sourceId: "bn-schools", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_037,
    parts: [
      point("bn-schools-circle", "schools", 4, mapGetter("level", {"Kindergarten": "kindergarten", "Primary": "primary", "Secondary": "secondary", "Religious": "religious", "University": "higher", "Pre University": "higher", "Technical": "higher"}, "other"), { small: true }),
    ],
    cats: [
      idc("kindergarten", TEAL, "幼兒園", "Kindergartens", "幼稚園"),
      idc("primary", BLUE, "小學", "Primary schools", "小学校"),
      idc("secondary", AMBER, "中學", "Secondary schools", "中学校"),
      idc("religious", GREEN, "宗教學校", "Religious schools", "宗教学校"),
      idc("higher", MAGENTA, "大學、大學預科、技職", "University, pre-university and technical", "大学・大学予科・技術学校", { radius: 6 }),
    ], otherColor: GREY, otherLabel: l3("學制未填、國際學校", "Level not recorded, international school", "段階未記入・インターナショナルスクール"),
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [ORIG("level", "學制（原文）", "Level (original)", "学校段階（原文）"), KIND, KAMPUNG, ADDRESS, NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 學校 1,037 所（公立 884、私立 153）：小學 460、宗教學校 258、中學 192、大學 27、幼兒園 12、技職 12；學制未填 69 所歸「其他、未填」", "Survey Department POI schools: 1,037 (government 884, private 153): primary 460, religious 258, secondary 192, university 27, kindergarten 12, technical 12; 69 with no level fall into other", "測量局 POI の学校 1,037 校（公立 884・私立 153）：小学校 460・宗教学校 258・中学校 192・大学 27・幼稚園 12・技術 12。段階未記入 69 はその他"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "bnSchoolBuildings", file: "bn_school_buildings.pmtiles", sourceId: "bn-school-buildings", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_976,
    parts: [
      fill("bn-school-buildings-fill", "buildings", 10, mapGetter("kind", {"Sekolah Kerajaan": "school", "Sekolah Swasta": "school", "Bangunan Kerajaan": "govt", "Bangunan Swasta": "govt", "Dewan Serbaguna": "govt", "Masjid": "religious", "Surau": "religious", "Balai Ibadat": "religious", "Balai Polis": "safety", "Pos Polis": "safety", "Balai Bomba": "safety", "Klinik Kerajaan": "health", "Klinik Swasta": "health", "Hospital": "health"}, "other"), { fillOpacity: 0.7, filter: ["!=", ["get", "kind"], "Rumah Panjang"] }),
    ],
    cats: [
      idc("school", BLUE, "學校建物", "School buildings", "学校の建物"),
      idc("govt", AMBER, "政府與社區建物", "Government and community buildings", "政府・コミュニティの建物"),
      idc("religious", GREEN, "宗教建物", "Religious buildings", "宗教建物"),
      idc("safety", ORANGE, "警察、消防建物", "Police and fire buildings", "警察・消防の建物"),
      idc("health", MAGENTA, "醫療建物", "Health buildings", "医療建物"),
    ], otherColor: GREY, otherLabel: l3("類型未填", "Type not recorded", "種別未記入"),
    title: { props: ["name"], fallback: l3("公共建物", "Public building", "公共建物") },
    fields: [ORIG("kind", "建物類型（來源）", "Building type (source)", "建物種別（ソース）"), ORIG("level", "學制（原文）", "Level (original)", "学校段階（原文）"), ORIG("ministry", "主管部會（原文）", "Ministry (original)", "所管省庁（原文）"), KAMPUNG, ...MK_FIELDS],
    legendNotes: [l3("測量局學校與公共建物外框 1,976 面；放大到 z10 後才顯示。來源標為 Rumah Panjang（長屋）的 16 面不畫在圖上", "Survey Department outlines of schools and public buildings: 1,976 polygons; shown from z10. The 16 polygons the source labels Rumah Panjang (longhouse) are not drawn", "測量局の学校・公共建物の輪郭 1,976 面。z10 以上で表示。ソースで Rumah Panjang（ロングハウス）とされる 16 面は描画しない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/122",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("公共建物", "public buildings", "公共建物"),
  },
  {
    key: "bnHealthFacilities", file: "bn_health_facilities.pmtiles", sourceId: "bn-health-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 68,
    parts: [
      point("bn-health-facilities-circle", "health", 4, mapGetter("kind", {"Hospital": "hospital", "Klinik Kerajaan": "gov_clinic", "Klinik Swasta": "private_clinic"}, "gov_clinic")),
    ],
    cats: [
      idc("hospital", ORANGE, "醫院", "Hospitals", "病院", { radius: 7 }),
      idc("gov_clinic", BLUE, "公立診所", "Government clinics", "公立クリニック"),
      idc("private_clinic", MAGENTA, "私立診所", "Private clinics", "私立クリニック"),
    ],
    title: { props: ["name"], fallback: l3("醫療院所", "Health facility", "医療機関") },
    fields: [ORIG("kind", "類型（來源）", "Type (source)", "種別（ソース）"), KAMPUNG, ADDRESS, NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 醫院 4 所、公立診所 34、私立診所 30（共 68）", "Survey Department POI: 4 hospitals, 34 government and 30 private clinics (68 in total)", "測量局 POI：病院 4・公立クリニック 34・私立クリニック 30（計 68）"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("醫療院所", "health facilities", "医療機関"),
  },
  {
    key: "bnReligiousSites", file: "bn_religious_sites.pmtiles", sourceId: "bn-religious-sites", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 168,
    parts: [
      point("bn-religious-sites-circle", "religious", 4, mapGetter("kind", {"Masjid": "masjid", "Surau": "surau", "Balai Ibadat": "balai"}, "balai")),
    ],
    cats: [
      idc("masjid", GREEN, "Masjid（清真寺）", "Masjid (mosques)", "Masjid（モスク）", { radius: 6 }),
      idc("surau", TEAL, "Surau（小型禮拜所）", "Surau (prayer halls)", "Surau（礼拝所）"),
      idc("balai", AMBER, "Balai Ibadat（來源另列的禮拜場所）", "Balai Ibadat (separate source class)", "Balai Ibadat（ソースの別区分）"),
    ],
    title: { props: ["name"], fallback: l3("宗教場所", "Religious site", "宗教施設") },
    fields: [ORIG("kind", "類型（來源）", "Type (source)", "種別（ソース）"), KAMPUNG, ADDRESS, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 宗教場所 168 處：清真寺 106、小型禮拜所 49、Balai Ibadat 13；Balai Ibadat 為來源另列類別，不推定教別", "Survey Department POI religious sites: 168 — mosques 106, surau 49, Balai Ibadat 13; Balai Ibadat is a separate source class and no denomination is inferred", "測量局 POI の宗教施設 168：モスク 106・スラウ 49・Balai Ibadat 13。Balai Ibadat はソースの別区分で、宗派は推定しない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("宗教場所", "religious sites", "宗教施設"),
  },
  {
    key: "bnHeritageOsm", file: "bn_heritage_osm.pmtiles", sourceId: "bn-heritage-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 45,
    parts: [
      point("bn-heritage-osm-circle", "heritage", 4, mapGetter("kind", {"historic=monument": "monument", "tourism=artwork": "artwork", "historic=castle": "castle", "historic=building": "castle", "historic=yes": "castle", "historic=tomb": "tomb", "historic=boundary_stone": "tomb", "historic=archaeological_site": "tomb"}, "monument")),
    ],
    cats: [
      idc("monument", AMBER, "紀念碑", "Monuments", "記念碑"),
      idc("artwork", MAGENTA, "藝術品、雕塑", "Artworks", "アート作品"),
      idc("castle", BLUE, "城堡與歷史建物", "Castles and historic buildings", "城・歴史的建物"),
      idc("tomb", VIOLET, "陵墓、界石、考古遺址", "Tombs, boundary stones and archaeological sites", "墓・境界石・遺跡"),
    ],
    title: { props: ["name"], fallback: l3("歷史與文化地點", "Historic or cultural place", "歴史・文化地点") },
    fields: [KIND, ...MK_FIELDS],
    legendNotes: [l3("OSM 歷史與文化地點 45 處：紀念碑 16、藝術品 13、城堡 5、陵墓 5、其他 6", "OSM historic and cultural places: 45 — monuments 16, artworks 13, castles 5, tombs 5, others 6", "OSM の歴史・文化地点 45：記念碑 16・アート 13・城 5・墓 5・その他 6"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("歷史與文化地點", "heritage places", "歴史・文化地点"),
  },
  {
    key: "bnMuseumsOsm", file: "bn_museums_osm.pmtiles", sourceId: "bn-museums-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 48,
    parts: [
      point("bn-museums-osm-circle", "venues", 4, mapGetter("kind", {"amenity=community_centre": "community", "amenity=library": "library", "tourism=museum": "museum", "tourism=gallery": "museum", "amenity=arts_centre": "museum"}, "museum")),
    ],
    cats: [
      idc("museum", MAGENTA, "博物館、美術館、藝文中心", "Museums, galleries and arts centres", "博物館・美術館・文化センター"),
      idc("library", BLUE, "圖書館", "Libraries", "図書館"),
      idc("community", AMBER, "社區中心", "Community centres", "コミュニティセンター"),
    ],
    title: { props: ["name"], fallback: l3("文化場館", "Cultural venue", "文化施設") },
    fields: [KIND, ...MK_FIELDS],
    legendNotes: [l3("OSM 文化場館 48 處：社區中心 22、圖書館 12、博物館 10、美術館 3、藝文中心 1", "OSM cultural venues: 48 — community centres 22, libraries 12, museums 10, galleries 3, arts centre 1", "OSM の文化施設 48：コミュニティセンター 22・図書館 12・博物館 10・ギャラリー 3・文化センター 1"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("文化場館", "cultural venues", "文化施設"),
  },
  {
    key: "bnStayEatOsm", file: "bn_stay_eat_osm.pmtiles", sourceId: "bn-stay-eat-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 1_399,
    parts: [
      point("bn-stay-eat-osm-circle", "venues", 4, mapGetter("kind", {"amenity=restaurant": "restaurant", "amenity=cafe": "cafe", "amenity=fast_food": "fast", "amenity=food_court": "fast", "tourism=hotel": "stay", "tourism=guest_house": "stay", "tourism=hostel": "stay", "tourism=motel": "stay", "tourism=apartment": "stay"}, "other"), { small: true }),
    ],
    cats: [
      idc("restaurant", AMBER, "餐廳", "Restaurants", "レストラン"),
      idc("cafe", TEAL, "咖啡館", "Cafes", "カフェ"),
      idc("fast", ORANGE, "速食、美食廣場", "Fast food and food courts", "ファストフード・フードコート"),
      idc("stay", BLUE, "旅宿（旅館、民宿、青旅、汽車旅館、公寓）", "Accommodation (hotels, guest houses, hostels, motels, apartments)", "宿泊（ホテル・ゲストハウス・ホステル・モーテル・アパート）", { radius: 6 }),
    ], otherColor: GREY, otherLabel: l3("景點標記（tourism=attraction）", "Attraction tag (tourism=attraction)", "観光スポットのタグ（tourism=attraction）"),
    title: { props: ["name"], fallback: l3("旅宿與餐飲", "Stay or eat", "宿泊・飲食") },
    fields: [KIND, ORIG("cuisine", "料理（原文）", "Cuisine (original)", "料理（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 旅宿與餐飲 1,399 處：餐廳 881、咖啡館 301、速食與美食廣場 139、旅宿 77；OSM 只收有人標註的店家", "OSM stay and eat: 1,399 — restaurants 881, cafes 301, fast food and food courts 139, accommodation 77; OSM holds only mapped venues", "OSM の宿泊・飲食 1,399：レストラン 881・カフェ 301・ファストフード等 139・宿泊 77。OSM はマップ済みの店のみ"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("旅宿與餐飲", "stay and eat", "宿泊・飲食"),
  },
  {
    key: "bnTourismOsm", file: "bn_tourism_osm.pmtiles", sourceId: "bn-tourism-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 55,
    parts: [
      point("bn-tourism-osm-circle", "attractions", 4, mapGetter("kind", {"tourism=attraction": "attraction", "tourism=viewpoint": "viewpoint", "tourism=camp_site": "camp", "tourism=theme_park": "leisure", "tourism=zoo": "leisure", "leisure=water_park": "leisure"}, "attraction")),
    ],
    cats: [
      idc("attraction", CYAN, "景點", "Attractions", "観光スポット"),
      idc("viewpoint", AMBER, "觀景點", "Viewpoints", "展望地点"),
      idc("camp", GREEN, "露營地", "Camp sites", "キャンプ場"),
      idc("leisure", MAGENTA, "主題樂園、動物園、水上樂園", "Theme park, zoo and water park", "テーマパーク・動物園・ウォーターパーク"),
    ],
    title: { props: ["name"], fallback: l3("觀光景點", "Tourist attraction", "観光スポット") },
    fields: [KIND, ...MK_FIELDS],
    legendNotes: [l3("OSM 觀光景點 55 處：景點 28、觀景點 20、露營地 4、遊樂設施 3", "OSM tourist places: 55 — attractions 28, viewpoints 20, camp sites 4, leisure venues 3", "OSM の観光地点 55：スポット 28・展望地点 20・キャンプ場 4・レジャー施設 3"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("觀光景點", "tourist places", "観光スポット"),
  },
  {
    key: "bnSportsOsm", file: "bn_sports_osm.pmtiles", sourceId: "bn-sports-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 434,
    parts: [
      point("bn-sports-osm-circle", "venues", 4, mapGetter("kind", {"pitch": "pitch", "track": "track", "swimming_pool": "pool", "sports_centre": "centre", "stadium": "centre", "golf_course": "golf"}, "pitch"), { small: true }),
    ],
    cats: [
      idc("pitch", GREEN, "球場、運動場", "Pitches", "球技場"),
      idc("track", AMBER, "田徑跑道", "Running tracks", "陸上トラック"),
      idc("pool", BLUE, "游泳池", "Swimming pools", "プール"),
      idc("centre", MAGENTA, "運動中心、體育場", "Sports centres and stadiums", "スポーツセンター・競技場", { radius: 6 }),
      idc("golf", TEAL, "高爾夫球場", "Golf courses", "ゴルフ場"),
    ],
    title: { props: ["name"], fallback: l3("運動場館", "Sports venue", "スポーツ施設") },
    fields: [KIND, ORIG("sport", "運動項目（原文）", "Sport (original)", "競技（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 運動場館 434 處：球場 306、跑道 53、泳池 41、運動中心與體育場 27、高爾夫 7；運動項目約四成未填", "OSM sports venues: 434 — pitches 306, tracks 53, pools 41, centres and stadiums 27, golf 7; the sport is blank for about 40%", "OSM のスポーツ施設 434：球技場 306・トラック 53・プール 41・センター等 27・ゴルフ 7。競技は約 4 割が空欄"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("運動場館", "sports venues", "スポーツ施設"),
  },
  {
    key: "bnCemeteriesOsm", file: "bn_cemeteries_osm.pmtiles", sourceId: "bn-cemeteries-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 43,
    parts: [
      fill("bn-cemeteries-osm-areas-fill", "cemeteries", 4, constGetter("area"), { fillOpacity: 0.5 }),
      point("bn-cemeteries-osm-points-circle", "cemetery_points", 4, constGetter("point")),
    ],
    cats: [
      idc("area", VIOLET, "墓區範圍", "Cemetery areas", "墓地の範囲", { parts: ["bn-cemeteries-osm-areas-fill"] }),
      idc("point", AMBER, "墓區（僅有點位）", "Cemetery (point only)", "墓地（点のみ）", { parts: ["bn-cemeteries-osm-points-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("墓區", "Cemetery", "墓地") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("OSM 墓區範圍 42 面、點位 1 處", "OSM cemetery areas 42 and 1 point", "OSM の墓地 42 面と 1 点"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("墓區", "cemeteries", "墓地"),
  },
  {
    key: "bnFuelOsm", file: "bn_fuel_osm.pmtiles", sourceId: "bn-fuel-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 38,
    parts: [
      point("bn-fuel-osm-circle", "fuel", 4, constGetter("all")),
    ],
    cats: [
      idc("all", ORANGE, "加油站", "Fuel stations", "ガソリンスタンド"),
    ],
    title: { props: ["name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...MK_FIELDS],
    legendNotes: [l3("OSM 加油站 38 處（Shell 36）；OSM 補缺，非官方名冊", "OSM fuel stations: 38 (Shell 36); an OSM gap fill, not an official register", "OSM のガソリンスタンド 38（Shell 36）。OSM による補完で公式名簿ではない"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "bnOffshoreOil", file: "bn_offshore_oil.pmtiles", sourceId: "bn-offshore-oil", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 820,
    parts: [
      line("bn-offshore-oil-bsp-line", "pipelines_bsp", 4, constGetter("bsp"), { lineWidth: { bsp: [0.8, 1.8] }, dashed: true }),
      line("bn-offshore-oil-bmc-line", "pipelines_bmc", 4, constGetter("bmc"), { lineWidth: { bmc: [0.8, 1.8] }, dashed: true }),
      line("bn-offshore-oil-total-line", "pipelines_total", 4, constGetter("total"), { lineWidth: { total: [0.8, 1.8] }, dashed: true }),
      point("bn-offshore-oil-platforms-circle", "platforms", 4, constGetter("platform"), { small: true }),
    ],
    cats: [
      idc("platform", ORANGE, "離岸平台", "Offshore platforms", "沖合プラットフォーム", { parts: ["bn-offshore-oil-platforms-circle"] }),
      idc("bsp", AMBER, "BSP 海底管線（虛線）", "BSP subsea pipelines (dashed)", "BSP 海底パイプライン（破線）", { parts: ["bn-offshore-oil-bsp-line"] }),
      idc("bmc", CYAN, "BMC 海底管線（虛線）", "BMC subsea pipelines (dashed)", "BMC 海底パイプライン（破線）", { parts: ["bn-offshore-oil-bmc-line"] }),
      idc("total", MAGENTA, "Total 海底管線（虛線）", "Total subsea pipelines (dashed)", "Total 海底パイプライン（破線）", { parts: ["bn-offshore-oil-total-line"] }),
    ],
    title: { props: ["name"], fallback: l3("離岸油氣設施", "Offshore oil and gas feature", "沖合石油・ガス施設") },
    fields: [NAME, { prop: "company", label: l3("公司", "Company", "会社") }, ORIG("type", "類型（原文）", "Type (original)", "種別（原文）"), ...MK_FIELDS],
    legendNotes: [l3("測量局離岸平台 218 座與海底管線（BSP 598 段、BMC 2 段、Total 4 段）；離岸資料不套陸地容差，不歸 mukim", "Survey Department offshore platforms (218) and subsea pipelines (BSP 598 segments, BMC 2, Total 4); offshore data are not snapped to land and not assigned to mukim", "測量局の沖合プラットフォーム 218 と海底パイプライン（BSP 598・BMC 2・Total 4）。沖合データは陸地補正なし、ムキムにも属さない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G3_MSDI/MapServer/26",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("離岸油氣設施", "offshore oil and gas", "沖合石油・ガス施設"),
  },
  {
    key: "bnPowerGrid", file: "bn_power_grid.pmtiles", sourceId: "bn-power-grid", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 338,
    parts: [
      line("bn-power-grid-line", "lines", 4, constGetter("all"), { lineWidth: { all: [0.5, 1.4] } }),
    ],
    cats: [
      idc("all", AMBER, "電力線", "Power lines", "電力線"),
    ],
    title: { props: ["name"], fallback: l3("電力線", "Power line", "電力線") },
    fields: [NAME, FCODE, ...MK_FIELDS],
    legendNotes: [l3("測量局電力線 338 條；來源沒有電壓欄，不分電壓等級。OSM 輸電線另列於「電廠、變電站與輸電線」", "Survey Department power lines: 338; the source has no voltage field, so lines are not graded. OSM transmission lines are in the OSM power layer", "測量局の電力線 338 本。電圧欄がなく等級分けはしない。OSM の送電線は OSM 電力レイヤに別掲"), NOT_NAMED, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G2_GDBD_BR10/MapServer/8",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("電力線", "power lines", "電力線"),
  },
  {
    key: "bnPowerOsm", file: "bn_power_osm.pmtiles", sourceId: "bn-power-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 110,
    parts: [
      line("bn-power-osm-lines-line", "lines", 4, constGetter("line"), { lineWidth: { line: [0.8, 1.8] } }),
      point("bn-power-osm-substations-circle", "substations", 4, constGetter("substation"), { small: true }),
      point("bn-power-osm-plants-circle", "plants", 4, mapGetter("source", {"gas": "plant_thermal", "coal": "plant_thermal", "diesel": "plant_thermal", "solar": "plant_solar", "hydro": "plant_other"}, "plant_other")),
    ],
    cats: [
      idc("line", AMBER, "輸電線", "Transmission lines", "送電線", { parts: ["bn-power-osm-lines-line"] }),
      idc("substation", CYAN, "變電站", "Substations", "変電所", { parts: ["bn-power-osm-substations-circle"] }),
      idc("plant_thermal", ORANGE, "火力發電廠（天然氣、煤、柴油）", "Thermal plants (gas, coal, diesel)", "火力発電所（ガス・石炭・ディーゼル）", { parts: ["bn-power-osm-plants-circle"], radius: 7 }),
      idc("plant_solar", GREEN, "太陽光電廠", "Solar plants", "太陽光発電所", { parts: ["bn-power-osm-plants-circle"], radius: 6 }),
      idc("plant_other", GREY, "水力與燃料未填", "Hydro and fuel not recorded", "水力・燃料未記入", { parts: ["bn-power-osm-plants-circle"], radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力施設") },
    fields: [ORIG("source", "燃料（原文）", "Fuel (original)", "燃料（原文）"), ORIG("output", "出力（原文）", "Output (original)", "出力（原文）"), ORIG("operator", "營運者（原文）", "Operator (original)", "運営者（原文）"), ORIG("voltage", "電壓（V，原文）", "Voltage (V, original)", "電圧（V、原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 發電廠 10、變電站 56、輸電線 44 段（66／132／275 kV 共 36 段，其餘未填）", "OSM power plants 10, substations 56, transmission lines 44 (36 with 66/132/275 kV, the rest unrecorded)", "OSM の発電所 10・変電所 56・送電線 44（66/132/275 kV は 36 本、残りは未記入）"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("電力設施", "power facilities", "電力施設"),
  },
  {
    key: "bnPowerPlants", file: "bn_power_plants.pmtiles", sourceId: "bn-power-plants", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 4,
    parts: [
      point("bn-power-plants-circle", "plants", 4, constGetter("all")),
    ],
    cats: [
      idc("all", ORANGE, "發電廠（WRI，全為天然氣）", "Power plants (WRI, all gas)", "発電所（WRI、すべてガス）", { radius: 7 }),
    ],
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [{ prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW" }, ORIG("fuel", "燃料（原文）", "Fuel (original)", "燃料（原文）")],
    legendNotes: [l3("WRI 全球電廠資料庫汶萊 4 座（天然氣，102–246 MW）；與 OSM 電廠重疊處各有出處，不合併", "WRI Global Power Plant Database: 4 plants in Brunei (gas, 102–246 MW); where they overlap OSM plants both are kept", "WRI 世界発電所データベースのブルネイ 4 基（ガス、102–246 MW）。OSM の発電所と重なっても統合しない"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "World Resources Institute — Global Power Plant Database", sourceUrl: "https://datasets.wri.org/dataset/globalpowerplantdatabase",
    license: l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）"), fetchedAt: BN_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"),
  },
  {
    key: "bnSolarOsm", file: "bn_solar_osm.pmtiles", sourceId: "bn-solar-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 50,
    parts: [
      point("bn-solar-osm-circle", "generators", 4, constGetter("all")),
    ],
    cats: [
      idc("all", AMBER, "太陽能發電設置點", "Solar generator sites", "太陽光発電設置点"),
    ],
    title: { props: ["name"], fallback: l3("太陽能設置點", "Solar site", "太陽光設置点") },
    fields: [ORIG("method", "發電方式（原文）", "Method (original)", "方式（原文）"), ORIG("output", "出力（原文）", "Output (original)", "出力（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 太陽能設置點 50 處（多數只標 generator:source=solar，沒有容量）", "OSM solar sites: 50 (mostly tagged only as solar, with no capacity)", "OSM の太陽光設置点 50（多くは容量なし）"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("太陽能設置點", "solar sites", "太陽光設置点"),
  },
  {
    key: "bnEmissionSources", file: "bn_emission_sources.pmtiles", sourceId: "bn-emission-sources", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 15,
    parts: [
      point("bn-emission-sources-circle", "sources", 4, mapGetter("sector", {"transportation": "transport", "power": "power", "manufacturing": "industry"}, "industry"), { size: EMISSION_SIZE }),
    ],
    cats: [
      idc("power", ORANGE, "發電", "Power generation", "発電"),
      idc("industry", VIOLET, "製造（甲醇）", "Manufacturing (methanol)", "製造（メタノール）"),
      idc("transport", BLUE, "運輸（航運、航空）", "Transport (shipping, aviation)", "運輸（海運・航空）"),
    ],
    title: { props: ["name"], fallback: l3("排放源", "Emission source", "排出源") },
    fields: [ORIG("subsector", "細分部門（原文）", "Subsector (original)", "サブセクター（原文）"), ORIG("asset_type", "設施類型（原文）", "Asset type (original)", "施設種別（原文）"), { prop: "co2e_20yr_t", label: l3("排放量（20 年 GWP）", "Emissions (20-yr GWP)", "排出量（20 年 GWP）"), kind: "num", digits: 0, unit: "t CO2e" }, { prop: "year", label: l3("年度", "Year", "年"), kind: "year" }, { prop: "capacity", label: l3("規模", "Capacity", "規模"), kind: "num" }, ORIG("capacity_unit", "規模單位", "Capacity unit", "規模単位"), ...MK_FIELDS],
    legendNotes: [l3("Climate TRACE 2025 年點源 15 處（發電 5、運輸 9、製造 1）；點大小＝排放量；海運與航空點位為估計的港口、機場位置", "Climate TRACE 2025 point sources: 15 (power 5, transport 9, manufacturing 1); point size = emissions; shipping and aviation points are estimated at ports and airports", "Climate TRACE 2025 年の点源 15（発電 5・運輸 9・製造 1）。点の大きさ＝排出量。海運・航空は港・空港の推定位置"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "Climate TRACE（HDX）", sourceUrl: "https://data.humdata.org/dataset/d69147dd-df3d-4448-b867-20b4de96667b",
    license: l3("CC BY（HDX 授權欄 cc-by），須標出處", "CC BY (HDX licence field cc-by), attribution required", "CC BY（HDX ライセンス欄 cc-by）、出典表示必須"), fetchedAt: BN_FETCHED_AT, sizeLegend: [EMISSION_SIZE], loading: loading("排放源", "emission sources", "排出源"),
  },
  {
    key: "bnBanksOsm", file: "bn_banks_osm.pmtiles", sourceId: "bn-banks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 102,
    parts: [
      point("bn-banks-osm-circle", "banks", 4, mapGetter("kind", {"amenity=bank": "bank", "amenity=atm": "atm"}, "bank")),
    ],
    cats: [
      idc("bank", TEAL, "銀行", "Banks", "銀行", { radius: 6 }),
      idc("atm", AMBER, "ATM", "ATMs", "ATM"),
    ],
    title: { props: ["name"], fallback: l3("銀行與 ATM", "Bank or ATM", "銀行・ATM") },
    fields: [KIND, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, ...MK_FIELDS],
    legendNotes: [l3("OSM 銀行 50 處、ATM 52 處（BIBD、Standard Chartered、Baiduri 為主）", "OSM banks 50 and ATMs 52 (mainly BIBD, Standard Chartered, Baiduri)", "OSM の銀行 50・ATM 52（BIBD・Standard Chartered・Baiduri が中心）"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("銀行與 ATM", "banks and ATMs", "銀行・ATM"),
  },
  {
    key: "bnEarthquakes", file: "bn_earthquakes.pmtiles", sourceId: "bn-earthquakes", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 30,
    parts: [
      point("bn-earthquakes-circle", "events", 4, bandGetter("mag", [5, 6], ["m4", "m5", "m6"])),
    ],
    cats: [
      idc("m4", AMBER, "M4.0–4.9", "M4.0–4.9", "M4.0–4.9"),
      idc("m5", ORANGE, "M5.0–5.9", "M5.0–5.9", "M5.0–5.9", { radius: 6 }),
      idc("m6", MAGENTA, "M6.0 以上", "M6.0 and above", "M6.0 以上", { radius: 9 }),
      idc("nodata", GREY, "規模未填", "Magnitude not recorded", "規模未記入"),
    ],
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "mag", label: l3("規模", "Magnitude", "規模"), kind: "num", digits: 1 }, { prop: "mag_type", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" }, { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" }, { prop: "year", label: l3("年", "Year", "年"), kind: "year" }],
    legendNotes: [l3("USGS 汶萊周邊 300 公里內地震 30 筆（1900 年起，M4.1 以上，最大 M7.1；深度 7–667 km）；多數震央在砂巴與外海，不在汶萊境內", "USGS earthquakes within 300 km of Brunei: 30 (since 1900, M4.1 and above, max M7.1; depths 7–667 km); most epicentres are in Sabah and offshore, not inside Brunei", "USGS のブルネイ周辺 300 km の地震 30 件（1900 年以降、M4.1 以上、最大 M7.1、深さ 7–667 km）。震源の多くはサバ州や沖合でブルネイ国内ではない"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "USGS Earthquake Catalog", sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/",
    license: l3("USGS 公開資料（美國政府作品；條款未逐項讀，授權未明示）", "USGS public data (US government work; terms not read item by item, licence not stated)", "USGS 公開データ（米国政府作品。条項は個別に未確認、許諾の明示なし）"), fetchedAt: BN_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "bnGeology", file: "bn_geology.pmtiles", sourceId: "bn-geology", srcMinzoom: 4, srcMaxzoom: 14, color: "#a16207", count: 314,
    parts: [
      fill("bn-geology-belait-fill", "belait", 4, constGetter("belait"), { fillOpacity: 0.5 }),
      fill("bn-geology-setap-fill", "setap", 4, constGetter("setap"), { fillOpacity: 0.5 }),
      fill("bn-geology-seria-fill", "seria", 4, constGetter("seria"), { fillOpacity: 0.5 }),
    ],
    cats: [
      idc("belait", AMBER, "Belait 層", "Belait Formation", "Belait 層", { parts: ["bn-geology-belait-fill"] }),
      idc("setap", VIOLET, "Setap 層", "Setap Formation", "Setap 層", { parts: ["bn-geology-setap-fill"] }),
      idc("seria", TEAL, "Seria 層", "Seria Formation", "Seria 層", { parts: ["bn-geology-seria-fill"] }),
    ],
    title: { props: ["formation"], fallback: l3("地層", "Formation", "地層") },
    fields: [{ prop: "formation", label: l3("地層", "Formation", "地層") }, ...MK_FIELDS],
    legendNotes: [l3("測量局（JKR）地質圖三個地層：Belait 209 面、Setap 55 面、Seria 50 面；只有這三層，其餘地層不在來源內，空白處不代表沒有地層", "Survey Department (JKR) geology, three formations only: Belait 209, Setap 55, Seria 50 polygons; other formations are not in the source, so blank areas do not mean no formation", "測量局（JKR）の地質図：Belait 209・Setap 55・Seria 50 面の 3 層のみ。他の地層はソースになく、空白は地層なしを意味しない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G5_JKR_BKT/MapServer/23",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("地質", "geology", "地質"),
  },
  {
    key: "bnSoilBorings", file: "bn_soil_borings.pmtiles", sourceId: "bn-soil-borings", srcMinzoom: 4, srcMaxzoom: 14, color: "#a16207", count: 1_822,
    parts: [
      point("bn-soil-borings-circle", "clay_layers", 4, constGetter("all"), { small: true }),
    ],
    cats: [
      idc("all", "#d97706", "鑽探黏土層紀錄點", "Boring clay-layer records", "ボーリング粘土層の記録点"),
    ],
    title: { props: ["soil"], fallback: l3("鑽探紀錄", "Boring record", "ボーリング記録") },
    fields: [{ prop: "soil", label: l3("土層描述（原文）", "Soil description (original)", "土層記述（原文）") }, { prop: "depth_from_m", label: l3("起始深度", "Depth from", "上端深度"), kind: "num", digits: 1, unit: "m" }, { prop: "depth_to_m", label: l3("結束深度", "Depth to", "下端深度"), kind: "num", digits: 1, unit: "m" }, { prop: "thickness_m", label: l3("厚度", "Thickness", "層厚"), kind: "num", digits: 1, unit: "m" }, { prop: "spt", label: l3("SPT 值", "SPT value", "SPT 値"), kind: "num" }, { prop: "year", label: l3("年", "Year", "年"), kind: "year" }, { prop: "borehole", label: l3("鑽孔編號", "Borehole", "ボーリング番号"), kind: "code" }, ...MK_FIELDS],
    legendNotes: [l3("JKR 鑽探黏土層紀錄 1,822 筆；有 9 筆厚度為負值，來源原樣，未修正", "JKR boring clay-layer records: 1,822; 9 records have negative thickness, kept as in the source and not corrected", "JKR のボーリング粘土層記録 1,822 件。層厚が負の 9 件はソースのまま補正なし"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G5_JKR_BKT/MapServer/28",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("鑽探紀錄", "boring records", "ボーリング記録"),
  },
  {
    key: "bnWaterVillageFires", file: "bn_water_village_fires.pmtiles", sourceId: "bn-water-village-fires", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 27,
    parts: [
      fill("bn-water-village-fires-fill", "kampung", 4, bandGetter("houses_affected_total", [10, 20, 40], ["f0", "f1", "f2", "f3"]), { fillOpacity: 0.7 }),
    ],
    cats: [
      idc("f0", "#fde68a", "累計 1–9 戶", "1–9 houses", "累計 1–9 戸"),
      idc("f1", "#fbbf24", "10–19 戶", "10–19 houses", "10–19 戸"),
      idc("f2", "#f97316", "20–39 戶", "20–39 houses", "20–39 戸"),
      idc("f3", "#b91c1c", "40 戶以上", "40 houses and above", "40 戸以上"),
    ],
    title: { props: ["kampung_name"], fallback: l3("水上屋火災", "Water-village fires", "水上家屋の火災") },
    fields: [{ prop: "houses_affected_total", label: l3("受災戶數（累計）", "Houses affected (total)", "被災戸数（累計）"), kind: "num" }, { prop: "n_years", label: l3("有紀錄的年數", "Years with records", "記録のある年数"), kind: "num" }, { prop: "first_year", label: l3("最早年度", "First year", "最初の年"), kind: "year" }, { prop: "last_year", label: l3("最近年度", "Last year", "最近の年"), kind: "year" }, ...MK_FIELDS],
    legendNotes: [l3("水上屋（Kampong Ayer 一帶）火災受災戶數，依 kampung 累計（1981–2024，27 個 kampung）；只涵蓋有紀錄的 kampung，其餘不代表沒有火災", "Water-village house fires, cumulated per kampung (1981–2024, 27 kampung); only kampung with records are shown, the rest do not mean no fires", "水上家屋の火災被災戸数をカンポン別に累計（1981–2024、27 カンポン）。記録のあるカンポンのみで、他は火災なしを意味しない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "data.gov.bn（Dataset-Statistic-Houses-on-Water-Affected-by-Fire）", sourceUrl: "https://www.data.gov.bn/",
    license: l3("data.gov.bn 使用條款（署名並註明下載日期；加工要標示）", "data.gov.bn terms of use (attribute and state the download date; mark any processing)", "data.gov.bn 利用規約（出典と取得日を明記、加工は明示）"), fetchedAt: BN_FETCHED_AT, opacity: 0.75, legendTitleNote: l3("水上屋火災受災戶數（累計，kampung）", "Water-village fire houses affected (cumulative, per kampung)", "水上家屋火災の被災戸数（累計、カンポン別）"), loading: loading("水上屋火災", "water-village fires", "水上家屋の火災"),
  },
  {
    key: "bnFireStations", file: "bn_fire_stations.pmtiles", sourceId: "bn-fire-stations", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 31,
    parts: [
      point("bn-fire-stations-circle", "fire_stations", 4, constGetter("all")),
    ],
    cats: [
      idc("all", ORANGE, "消防局（Balai Bomba）", "Fire stations (Balai Bomba)", "消防署（Balai Bomba）"),
    ],
    title: { props: ["name"], fallback: l3("消防局", "Fire station", "消防署") },
    fields: [KAMPUNG, ADDRESS, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 消防局 31 處", "Survey Department POI fire stations: 31", "測量局 POI の消防署 31 か所"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("消防局", "fire stations", "消防署"),
  },
  {
    key: "bnPoliceStations", file: "bn_police_stations.pmtiles", sourceId: "bn-police-stations", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 50,
    parts: [
      point("bn-police-stations-circle", "police_stations", 4, constGetter("all")),
    ],
    cats: [
      idc("all", BLUE, "警察局（Balai Polis）", "Police stations (Balai Polis)", "警察署（Balai Polis）"),
    ],
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") },
    fields: [KAMPUNG, ADDRESS, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 警察局 50 處（含派出所 Pos Polis）", "Survey Department POI police stations: 50 (incl. police posts)", "測量局 POI の警察署 50 か所（派出所含む）"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("警察局", "police stations", "警察署"),
  },
  {
    key: "bnCivicBuildings", file: "bn_civic_buildings.pmtiles", sourceId: "bn-civic-buildings", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 563,
    parts: [
      point("bn-civic-buildings-circle", "civic", 4, mapGetter("function", {"government_building": "govt", "community_hall": "hall", "prison": "justice", "immigration_or_cid": "justice", "court": "justice"}, "govt"), { small: true }),
    ],
    cats: [
      idc("govt", VIOLET, "政府建物", "Government buildings", "政府の建物"),
      idc("hall", AMBER, "社區活動中心（Dewan Serbaguna）", "Community halls (Dewan Serbaguna)", "コミュニティホール（Dewan Serbaguna）"),
      idc("justice", ORANGE, "監獄、法院、移民局", "Prisons, courts and immigration", "刑務所・裁判所・入国管理", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("政府與社區建物", "Government or community building", "政府・コミュニティの建物") },
    fields: [ORIG("kind", "類型（來源）", "Type (source)", "種別（ソース）"), KAMPUNG, ADDRESS, NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 政府建物 536、社區活動中心 27（共 563）；監獄、法院、移民局的分類由名稱關鍵字推得，不是來源欄", "Survey Department POI: government buildings 536 and community halls 27 (563 in total); prisons, courts and immigration are inferred from name keywords, not a source field", "測量局 POI：政府の建物 536・コミュニティホール 27（計 563）。刑務所・裁判所・入国管理は名称キーワードによる推定でソース欄ではない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G14_GEOPORTAL/MapServer/128",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("政府與社區建物", "government and community buildings", "政府・コミュニティの建物"),
  },
  {
    key: "bnAquaculture", file: "bn_aquaculture.pmtiles", sourceId: "bn-aquaculture", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 6,
    parts: [
      fill("bn-aquaculture-fill", "sites", 4, constGetter("all"), { fillOpacity: 0.5 }),
    ],
    cats: [
      idc("all", TEAL, "養殖場（規劃中）", "Aquaculture sites (proposed)", "養殖場（計画中）"),
    ],
    title: { props: ["name"], fallback: l3("養殖場", "Aquaculture site", "養殖場") },
    fields: [NAME, { prop: "status", label: l3("狀態（原文）", "Status (original)", "状態（原文）") }, ...MK_FIELDS],
    legendNotes: [l3("測量局 G3_MSDI 養殖場 6 面，狀態皆為 Proposed（規劃中）", "Survey Department G3_MSDI aquaculture: 6 polygons, all with status Proposed", "測量局 G3_MSDI の養殖場 6 面、状態はすべて Proposed（計画中）"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G3_MSDI/MapServer/73",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.75, loading: loading("養殖場", "aquaculture sites", "養殖場"),
  },
  {
    key: "bnSoilProperties", file: "bn_soil_properties.pmtiles", sourceId: "bn-soil-properties", srcMinzoom: 4, srcMaxzoom: 14, color: "#a16207", count: 39,
    parts: [
      fill("bn-soil-properties-fill", "mukim", 4, bandGetter("soc_g_per_kg", [105, 115, 125], ["s0", "s1", "s2", "s3"]), { fillOpacity: 0.6 }),
    ],
    cats: [
      idc("s0", "#fde68a", "有機碳 <105 g/kg", "Organic carbon <105 g/kg", "有機炭素 <105 g/kg"),
      idc("s1", "#d9a441", "105–114", "105–114", "105–114"),
      idc("s2", "#a16207", "115–124", "115–124", "115–124"),
      idc("s3", "#5b3a0a", "125 以上", "125 and above", "125 以上"),
      idc("nodata", GREY, "無資料", "No data", "データなし"),
    ],
    title: { props: ["mukim_name"], fallback: l3("表土性質", "Topsoil properties", "表土の性質") },
    fields: [{ prop: "soc_g_per_kg", label: l3("有機碳", "Organic carbon", "有機炭素"), kind: "num", digits: 1, unit: "g/kg" }, { prop: "clay_pct", label: l3("黏土", "Clay", "粘土"), kind: "num", digits: 1, unit: "%" }, { prop: "sand_pct", label: l3("砂", "Sand", "砂"), kind: "num", digits: 1, unit: "%" }, { prop: "ph_h2o", label: l3("酸鹼值（水）", "pH (water)", "pH（水）"), kind: "num", digits: 1 }, { prop: "daerah_name", label: l3("Daerah（縣）", "Daerah (district)", "ダエラ（県）") }],
    legendNotes: [l3("ISRIC SoilGrids 2.0 表土（0–5 cm）依 mukim 平均；為 250 m 模型預測，不是實測；圖面著色為有機碳，黏土、砂、pH 見 popup", "ISRIC SoilGrids 2.0 topsoil (0–5 cm) averaged per mukim; a 250 m model prediction, not measurements; the map shows organic carbon, clay, sand and pH are in the popup", "ISRIC SoilGrids 2.0 表土（0–5 cm）のムキム別平均。250 m の予測モデルで実測ではない。地図は有機炭素、粘土・砂・pH はポップアップ"), FETCH_NOTE],
    popupNotes: [], sourceOrg: "© ISRIC World Soil Information — SoilGrids 2.0（CC BY 4.0）；mukim 面為測量局邊界", sourceUrl: "https://soilgrids.org/",
    license: CCBY4, fetchedAt: BN_FETCHED_AT, opacity: 0.7, legendTitleNote: l3("表土有機碳（g/kg，各 mukim）", "Topsoil organic carbon (g/kg, per mukim)", "表土有機炭素（g/kg、ムキム別）"), loading: loading("表土性質", "topsoil properties", "表土の性質"),
  },
  {
    key: "bnCoralReefs", file: "bn_coral_reefs.pmtiles", sourceId: "bn-coral-reefs", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 48,
    parts: [
      point("bn-coral-reefs-circle", "reefs", 4, constGetter("all")),
    ],
    cats: [
      idc("all", AMBER, "珊瑚礁站位", "Coral reef sites", "サンゴ礁地点"),
    ],
    title: { props: ["site"], fallback: l3("珊瑚礁站位", "Coral reef site", "サンゴ礁地点") },
    fields: [{ prop: "site", label: l3("站位", "Site", "地点") }, NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 MSDI 珊瑚礁站位 48 處；只有站位點，沒有珊瑚覆蓋率或健康狀態", "Survey Department MSDI coral reef sites: 48; locations only, no coral cover or condition", "測量局 MSDI のサンゴ礁地点 48 か所。位置のみでサンゴ被度や状態はない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G3_MSDI/MapServer/17",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("珊瑚礁", "coral reefs", "サンゴ礁"),
  },
  {
    key: "bnMarineProtected", file: "bn_marine_protected.pmtiles", sourceId: "bn-marine-protected", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 3,
    parts: [
      fill("bn-marine-protected-fill", "mpa", 4, constGetter("all"), { fillOpacity: 0.4 }),
    ],
    cats: [
      idc("all", CYAN, "海洋保護區", "Marine protected areas", "海洋保護区"),
    ],
    title: { props: ["name"], fallback: l3("海洋保護區", "Marine protected area", "海洋保護区") },
    fields: [NAME, ...MK_FIELDS],
    legendNotes: [l3("測量局 MSDI 海洋保護區 3 面；WDPA 保護區面因再散布限制不收", "Survey Department MSDI marine protected areas: 3 polygons; WDPA polygons are not included because of redistribution limits", "測量局 MSDI の海洋保護区 3 面。WDPA は再配布制限のため収録しない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G3_MSDI/MapServer/72",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.7, loading: loading("海洋保護區", "marine protected areas", "海洋保護区"),
  },
  {
    key: "bnGbifOccurrences", file: "bn_gbif_occurrences.pmtiles", sourceId: "bn-gbif-occurrences", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 63_370,
    parts: [
      point("bn-gbif-occurrences-circle", "occurrences", 4, mapGetter("kingdom", {"Animalia": "animalia", "Plantae": "plantae"}, "other"), { small: true }),
    ],
    cats: [
      idc("animalia", ORANGE, "動物界", "Animals", "動物界"),
      idc("plantae", GREEN, "植物界", "Plants", "植物界"),
      idc("other", GREY, "真菌、細菌等其他界與未填", "Fungi, bacteria, other kingdoms and unrecorded", "菌類・細菌などその他の界と未記入"),
    ],
    title: { props: ["name"], fallback: l3("物種紀錄", "Species record", "種の記録") },
    fields: [{ prop: "kingdom", label: l3("界", "Kingdom", "界") }, { prop: "class", label: l3("綱", "Class", "綱") }, { prop: "family", label: l3("科", "Family", "科") }, { prop: "basis", label: l3("紀錄類型", "Record basis", "記録種別") }, { prop: "year", label: l3("年", "Year", "年"), kind: "year" }, { prop: "dataset", label: l3("資料集", "Dataset", "データセット") }, { prop: "uncertainty_m", label: l3("座標不確定度", "Coordinate uncertainty", "座標の不確実性"), kind: "num", digits: 0, unit: "m" }, { prop: "license", label: l3("授權（逐筆）", "Licence (per record)", "ライセンス（個別）"), map: l3Map({ "http://creativecommons.org/licenses/by/4.0/legalcode": l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0"), "http://creativecommons.org/publicdomain/zero/1.0/legalcode": l3("CC0 1.0", "CC0 1.0", "CC0 1.0"), "http://creativecommons.org/licenses/by-nc/4.0/legalcode": l3("CC BY-NC 4.0（非商用）", "CC BY-NC 4.0 (non-commercial)", "CC BY-NC 4.0（非営利）") }) }, { prop: "iucn", label: l3("IUCN 等級", "IUCN category", "IUCN カテゴリ"), kind: "code" }, ...MK_FIELDS],
    legendNotes: [l3("GBIF 物種出現紀錄 63,370 筆（動物 31,692、植物 30,885、其他 793）；紀錄密度反映調查與賞鳥強度，不等於物種分布；座標不確定度大的紀錄位置不準", "GBIF occurrences: 63,370 (animals 31,692, plants 30,885, other 793); density reflects survey and birding effort, not species distribution; records with large uncertainty are imprecise", "GBIF 出現記録 63,370 件（動物 31,692・植物 30,885・その他 793）。密度は調査・バードウォッチングの量を反映し、分布ではない。不確実性の大きい記録は位置が粗い"), l3("授權逐筆不同，含 CC BY-NC 4.0（4,961 筆）：本層整體標「非商用」；保留範圍為 mukim 內或離岸 22.2 km（12 海浬代理）內", "Licences differ per record and include CC BY-NC 4.0 (4,961 records): the whole layer is marked non-commercial; kept records lie inside a mukim or within 22.2 km offshore (12 nm proxy)", "ライセンスは記録ごとで CC BY-NC 4.0（4,961 件）を含む。レイヤ全体を非商用扱い。保持範囲はムキム内または沖 22.2 km（12 海里の代理）以内"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "GBIF.org（資料集提供者見 popup）", sourceUrl: "https://www.gbif.org/country/BN/summary",
    license: l3("逐筆 CC BY 4.0／CC0 1.0／CC BY-NC 4.0；整層標非商用，須標資料集與出處", "Per record CC BY 4.0 / CC0 1.0 / CC BY-NC 4.0; the whole layer is marked non-commercial, cite the dataset and source", "個別に CC BY 4.0／CC0 1.0／CC BY-NC 4.0。レイヤ全体を非商用扱い、データセットと出典を明記"), fetchedAt: BN_FETCHED_AT, heat: { intensity: 0.5 }, loading: loading("物種紀錄", "species records", "種の記録"),
  },
  {
    key: "bnTreesOsm", file: "bn_trees_osm.pmtiles", sourceId: "bn-trees-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 256,
    parts: [
      point("bn-trees-osm-circle", "trees", 4, constGetter("all"), { small: true }),
    ],
    cats: [
      idc("all", GREEN, "樹木", "Trees", "樹木"),
    ],
    title: { props: ["name"], fallback: l3("樹木", "Tree", "樹木") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("OSM 單株樹木 256 處（只有有人標註的樹）", "OSM individual trees: 256 (only mapped trees)", "OSM の単木 256 本（マップ済みのみ）"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("樹木", "trees", "樹木"),
  },
  {
    key: "bnRecyclingOsm", file: "bn_recycling_osm.pmtiles", sourceId: "bn-recycling-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 16,
    parts: [
      point("bn-recycling-osm-circle", "recycling", 4, mapGetter("recycling_type", {"container": "container", "centre": "centre"}, "centre")),
    ],
    cats: [
      idc("centre", TEAL, "回收中心", "Recycling centres", "リサイクルセンター", { radius: 6 }),
      idc("container", GREEN, "回收箱", "Recycling containers", "回収ボックス"),
    ],
    title: { props: ["name"], fallback: l3("回收點", "Recycling point", "リサイクル地点") },
    fields: [ORIG("recycling_type", "回收類型（原文）", "Recycling type (original)", "回収種別（原文）"), ...MK_FIELDS],
    legendNotes: [l3("OSM 回收點 16 處（回收中心 13、回收箱 3）", "OSM recycling points: 16 (centres 13, containers 3)", "OSM のリサイクル地点 16（センター 13・ボックス 3）"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("回收點", "recycling points", "リサイクル地点"),
  },
  {
    key: "bnWasteOsm", file: "bn_waste_osm.pmtiles", sourceId: "bn-waste-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 7,
    parts: [
      point("bn-waste-osm-circle", "facilities", 4, mapGetter("kind", {"man_made=wastewater_plant": "wastewater", "landuse=landfill": "landfill", "amenity=waste_transfer_station": "transfer"}, "transfer")),
    ],
    cats: [
      idc("wastewater", CYAN, "污水處理廠", "Wastewater plants", "下水処理場", { radius: 6 }),
      idc("landfill", ORANGE, "掩埋場", "Landfills", "埋立地", { radius: 6 }),
      idc("transfer", AMBER, "廢棄物轉運站", "Waste transfer stations", "廃棄物中継施設", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設") },
    fields: [KIND, ...MK_FIELDS],
    legendNotes: [l3("OSM 廢棄物設施 7 處：污水處理廠 5、掩埋場 1、轉運站 1", "OSM waste facilities: 7 — wastewater plants 5, landfill 1, transfer station 1", "OSM の廃棄物施設 7：下水処理場 5・埋立地 1・中継施設 1"), OSM_NOTE, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: BN_FETCHED_AT, loading: loading("廢棄物設施", "waste facilities", "廃棄物施設"),
  },
  {
    key: "bnDrainageStructures", file: "bn_drainage_structures.pmtiles", sourceId: "bn-drainage-structures", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 1_271,
    parts: [
      point("bn-drainage-structures-circle", "structures", 4, mapGetter("kind", {"Culverts": "culvert", "Outfall": "outfall", "DropStructure": "drop", "DebrisScreen": "other", "FlapValve": "other"}, "other"), { small: true }),
    ],
    cats: [
      idc("culvert", TEAL, "涵洞", "Culverts", "カルバート"),
      idc("outfall", BLUE, "排水口", "Outfalls", "排水口"),
      idc("drop", AMBER, "跌水工", "Drop structures", "落差工"),
      idc("other", GREY, "攔污柵、止回閥", "Debris screens and flap valves", "ごみ除去柵・逆止弁"),
    ],
    title: { props: ["kind"], fallback: l3("排水結構", "Drainage structure", "排水施設") },
    fields: [NREC, ...MK_FIELDS],
    legendNotes: [l3("測量局 POI 排水結構 1,271 處：涵洞 1,097、排水口 102、跌水 66、攔污柵 4、止回閥 2", "Survey Department POI drainage structures: 1,271 — culverts 1,097, outfalls 102, drop structures 66, debris screens 4, flap valves 2", "測量局 POI の排水施設 1,271：カルバート 1,097・排水口 102・落差工 66・ごみ除去柵 4・逆止弁 2"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("排水結構", "drainage structures", "排水施設"),
  },
  {
    key: "bnHydro", file: "bn_hydro.pmtiles", sourceId: "bn-hydro", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 32_256,
    parts: [
      fill("bn-hydro-water-fill", "water_bodies", 6, constGetter("water"), { fillOpacity: 0.35, filter: ["!=", ["get", "f_code"], 80011800] }),
      line("bn-hydro-streams-line", "streams", 9, constGetter("stream"), { lineWidth: { stream: [0.3, 1.2] } }),
    ],
    cats: [
      idc("water", BLUE, "水體（面）", "Water bodies", "水域（面）", { parts: ["bn-hydro-water-fill"] }),
      idc("stream", CYAN, "河溪（線，z9 起）", "Streams (lines, from z9)", "河川（線、z9 以上）", { parts: ["bn-hydro-streams-line"] }),
    ],
    title: { props: ["name"], fallback: l3("水體與河流", "Water body or stream", "水域・河川") },
    fields: [NAME, FCODE, ...MK_FIELDS],
    legendNotes: [l3("測量局水體 2,525 面與河溪 29,731 條；河溪放大到 z9 後才顯示；來源沒有代碼表，不分類；整片南海（LAUT CHINA SELATAN）大面不畫在圖上", "Survey Department water bodies (2,525 polygons) and streams (29,731 lines); streams are shown from z9; the source has no code table, so no classes are made; the whole-sea polygon (LAUT CHINA SELATAN) is not drawn", "測量局の水域 2,525 面と河川 29,731 本。河川は z9 以上で表示。コード表がなく分類はしない。南シナ海の全域ポリゴンは描画しない"), NOT_NAMED, FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G2_GDBD_BR10/MapServer/16",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, opacity: 0.85, loading: loading("水體與河流", "water bodies and streams", "水域・河川"),
  },
  {
    key: "bnSewerFacilities", file: "bn_sewer_facilities.pmtiles", sourceId: "bn-sewer-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 91,
    parts: [
      point("bn-sewer-facilities-circle", "sewer_facilities", 4, constGetter("all")),
    ],
    cats: [
      idc("all", VIOLET, "污水處理設施點", "Sewer facility points", "下水道施設の点"),
    ],
    title: { props: ["kind"], fallback: l3("污水設施", "Sewer facility", "下水道施設") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("測量局 POI 污水網絡設施 91 處；只有點位，沒有處理量或類型", "Survey Department POI sewer network facilities: 91; locations only, no capacity or type", "測量局 POI の下水道施設 91 か所。位置のみで処理量や種別はない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("污水設施", "sewer facilities", "下水道施設"),
  },
  {
    key: "bnWaterReservoirs", file: "bn_water_reservoirs.pmtiles", sourceId: "bn-water-reservoirs", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 219,
    parts: [
      point("bn-water-reservoirs-circle", "reservoirs", 4, constGetter("all"), { small: true }),
    ],
    cats: [
      idc("all", BLUE, "水務儲水設施點", "Water reservoir points", "貯水施設の点"),
    ],
    title: { props: ["kind"], fallback: l3("儲水設施", "Water reservoir", "貯水施設") },
    fields: [...MK_FIELDS],
    legendNotes: [l3("測量局 POI 水務儲水設施 219 處；只有點位，沒有容量", "Survey Department POI water reservoirs: 219; locations only, no capacity", "測量局 POI の貯水施設 219 か所。位置のみで容量はない"), FETCH_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: SURVEY, sourceUrl: "https://survey.gov.bn/server/rest/services/G15_JKR_POINTS/MapServer/107",
    license: UNSTATED, fetchedAt: BN_FETCHED_AT, loading: loading("儲水設施", "water reservoirs", "貯水施設"),
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const bnCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const BN_SPEC_BY_KEY: Readonly<Record<BnDataKey, BnLayerSpec>> = Object.fromEntries(BN_DATA_SPECS.map((s) => [s.key, s])) as Record<BnDataKey, BnLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 汶萊各層來源表；sourceInfo.ts 展開進國家包。 */
export const BN_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(BN_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: BN_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
