/**
 * 東帝汶第 0–8 波（2026-12-18）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），比照馬爾他國家包。
 * 範圍：東帝汶全境（14 municipality、65 administrative post、442 suco），含 Oecusse 飛地與 Atauro 島；專屬經濟海域圖層含海上範圍。
 * 行政歸屬以 COD-AB 面空間判定（`post_method`＝within／nearest／outside）；OSM 與官方來源分開成層（ODbL），GBIF 部分紀錄為非商業授權（NC）、WDPCA 保護區只發圖磚。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/timorleste_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 佔位 `__N_<ds>__`（底線數字）、`__F_<ds>__`（千分位數字）、`__MAXZ_<ds>__`（來源最大縮放）、`__ORG_<ds>__`／`__URL_<ds>__`（來源名稱與網址）由 gen_tl_pack.py 依 manifest 填入。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。分區類面層預設透明度 ≤0.3（多層疊在一起時不遮底圖）。地名照來源語言（葡語、德頓語），欄位與類別標籤放中英日。
 * 缺值規則：null、無資料顯示「無資料」，不畫成 0（例：Atauro 的 MPI、人口未對上的 suco 與 post）。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { TlDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface TlLayerSpec extends PhLayerSpec<TlDataKey> {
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
/** 數值分級（`breaks` 遞增；非數值＝nodata，顯示「無資料」，不當 0）。 */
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
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`東帝汶${zh}載入中`, `Loading Timor-Leste ${en}`, `東ティモールの${ja}を読み込み中`);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同馬爾他、丹麥規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const TL_FETCHED_AT = "2026-12-18";
export const TL_SCOPE_NOTE = l3(
  "範圍：東帝汶全境（14 municipality、65 administrative post、442 suco），含 Oecusse 飛地與 Atauro 島",
  "Scope: all of Timor-Leste (14 municipalities, 65 administrative posts, 442 sucos), including the Oecusse enclave and Atauro island",
  "範囲：東ティモール全土（14 municipality・65 administrative post・442 suco）、オエクシ飛び地とアタウロ島を含む",
);
export const TL_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const CCBY3IGO = l3("CC BY 3.0 IGO（須標出處）", "CC BY 3.0 IGO (attribution required)", "CC BY 3.0 IGO（出典表示必須）");
const CCBYSA4 = l3("CC BY-SA 4.0（相同方式分享，須標出處）", "CC BY-SA 4.0 (share-alike, attribution required)", "CC BY-SA 4.0（継承・出典表示必須）");
const PD = l3("公有領域（public domain）", "Public domain", "パブリックドメイン");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const OTHER_LIC = l3("授權：其他（見來源條款）", "Licence: other (see source terms)", "ライセンス：その他（出典の条件を参照）");
const GBIF_LIC = l3("混合：CC BY 4.0／CC0 1.0；部分紀錄為非商業授權（CC BY-NC 4.0）", "Mixed: CC BY 4.0 / CC0 1.0; some records are non-commercial (CC BY-NC 4.0)", "混在：CC BY 4.0／CC0 1.0。一部は非営利ライセンス（CC BY-NC 4.0）");
const WDPCA_LIC = l3("UNEP-WCMC WDPCA 條款（非商用、禁再散布；只發圖磚）", "UNEP-WCMC WDPCA terms (non-commercial, no redistribution; tiles only)", "UNEP-WCMC WDPCA 規約（非営利・再配布禁止・タイルのみ）");

const OSM_NOTE = l3("OSM 快照（2026-12-16，Geofabrik）：ODbL，與官方來源分開成層；只收到有人標註的地點，沒有點不代表沒有設施", "OSM snapshot (2026-12-16, Geofabrik): ODbL, kept separate from official sources; only mapped places appear, and a missing point does not mean no facility", "OSM スナップショット（2026-12-16、Geofabrik）：ODbL のため公式データと別レイヤ。登録済みの地点のみで、点がないことは施設がないことを意味しない");

const LC_FIELDS: readonly PhField[] = [
  { prop: "post_name", label: l3("行政區（post）", "Administrative post", "行政区（post）") },
  { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
];
const NEAREST: PhNote = { text: l3("位置落在 post 界外（海岸、離島），post 取最近者", "Feature lies outside post polygons (coast or islet); nearest post used", "post の境界外（海岸・離島）にあり、最寄りの post を採用"), when: (p) => str(p.post_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上要素，不歸屬任何 post", "Offshore feature, not assigned to a post", "海上の要素で、post には属さない"), when: (p) => str(p.post_method) === "outside" };
const LOC_NOTES: readonly PhNote[] = [NEAREST, OFFSHORE];
const OP: PhField = { prop: "operator", label: l3("營運者", "Operator", "運営者") };
const NAME_F: PhField = { prop: "name", label: l3("名稱", "Name", "名称") };
const ORIG = (prop: string): PhField => ({ prop, label: l3("類型（原文）", "Type (original)", "種別（原文）") });
const ID = (prop: string): PhField => ({ prop, label: l3("來源編號", "Source ID", "ソース ID"), kind: "code" });
const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", ...o });
const PCT = (prop: string, zh: string, en: string, ja: string, digits = 1): PhField => NUM(prop, zh, en, ja, { digits, unit: "%" });

/** 單一類別的點層共用寫法。 */
const CONST_POINT = (key: TlDataKey, slug: string, layer: string, color: string, count: number, label: L3, extra: Omit<TlLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "srcMaxzoom" | "color" | "count" | "parts" | "cats">, ds: string, maxz: number, small = false): TlLayerSpec => ({
  key, file: `tl_${ds}.pmtiles`, sourceId: `tl-${slug}`, srcMinzoom: 4, srcMaxzoom: maxz, color, count,
  parts: [point(`tl-${slug}-circle`, layer, 4, constGetter("all"), small ? { small: true } : {})],
  cats: [idc("all", color, label.zh, label.en, label.ja)],
  ...extra,
});

/** 規格預設值（srcMinzoom 4、fetchedAt、檔名由資料集代號推）。 */
const D = (key: TlDataKey, ds: string, slug: string, o: Omit<TlLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "fetchedAt"> & { file?: string; srcMinzoom?: number; sourceId?: string }): TlLayerSpec => ({
  key, file: `tl_${ds}.pmtiles`, sourceId: `tl-${slug}`, srcMinzoom: 4, fetchedAt: TL_FETCHED_AT, ...o,
});

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界（z2 起）", "National boundary (from z2)", "国境（z2 以上）", { parts: ["tl-admin-country-line"] }),
  idc("municipality", "#94a3b8", "縣市界（municipality 14，z3 起）", "Municipality boundary (14, from z3)", "県境（municipality 14、z3 以上）", { parts: ["tl-admin-municipality-line"] }),
  idc("post", "#64748b", "行政區界（administrative post 65，z4 起）", "Administrative post boundary (65, from z4)", "行政区境界（administrative post 65、z4 以上）", { parts: ["tl-admin-post-line", "tl-admin-post-fill"] }),
];
export const TL_DENSITY_BREAKS = [25, 50, 100, 200, 1000] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_NODATA = idc("nodata", TL_NOT_COVERED_COLOR, "無資料（人口未對上）", "No data (population not matched)", "データなし（人口未照合）");
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<25 人／km²", "<25 /km²", "<25 人／km²"),
  idc("p1", POP_COLORS[1], "25–49", "25–49", "25–49"),
  idc("p2", POP_COLORS[2], "50–99", "50–99", "50–99"),
  idc("p3", POP_COLORS[3], "100–199", "100–199", "100–199"),
  idc("p4", POP_COLORS[4], "200–999", "200–999", "200–999"),
  idc("p5", POP_COLORS[5], "≥1,000", "≥1,000", "≥1,000"),
  POP_NODATA,
];
const POP_IDS = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
export const TL_SUCO_BREAKS = [500, 1000, 2000, 3500, 6000] as const;
const SUCO_CATS: readonly PhCat[] = [
  idc("s0", POP_COLORS[0], "<500 人", "<500", "<500 人"),
  idc("s1", POP_COLORS[1], "500–999", "500–999", "500–999"),
  idc("s2", POP_COLORS[2], "1,000–1,999", "1,000–1,999", "1,000–1,999"),
  idc("s3", POP_COLORS[3], "2,000–3,499", "2,000–3,499", "2,000–3,499"),
  idc("s4", POP_COLORS[4], "3,500–5,999", "3,500–5,999", "3,500–5,999"),
  idc("s5", POP_COLORS[5], "≥6,000", "≥6,000", "≥6,000"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料（普查名稱未對上）", "No data (census name not matched)", "データなし（国勢調査の名称が未照合）"),
];
const SUCO_IDS = ["s0", "s1", "s2", "s3", "s4", "s5"] as const;

// ═════════════════════════ 類別定義 ═════════════════════════

const PLACE_CATS: readonly PhCat[] = [
  cat("city", ["city"], ORANGE, "城市（city）", "City", "市（city）", { radius: 7 }),
  cat("town", ["town"], AMBER, "鎮（town）", "Town", "町（town）", { radius: 6 }),
  cat("village", ["village"], CYAN, "村（village）", "Village", "村（village）", { radius: 5 }),
  cat("neighbourhood", ["neighbourhood", "quarter"], MAGENTA, "街區（neighbourhood、quarter）", "Neighbourhood or quarter", "地区（neighbourhood・quarter）"),
  cat("hamlet", ["hamlet"], TEAL, "小聚落（hamlet）", "Hamlet", "集落（hamlet）"),
  cat("locality", ["locality"], GREY, "地點（locality）", "Locality", "地点（locality）"),
];
const LC_MAP: Readonly<Record<string, string>> = { "10": "tree", "20": "shrub", "30": "grass", "40": "crop", "50": "built", "60": "bare", "80": "water", "90": "wetland", "95": "mangrove" };
const LC_CATS: readonly PhCat[] = [
  idc("tree", "#006400", "樹木覆蓋", "Tree cover", "樹木被覆"),
  idc("shrub", "#ffbb22", "灌木叢", "Shrubland", "低木林"),
  idc("grass", "#ffff4c", "草地", "Grassland", "草地"),
  idc("crop", "#f096ff", "農地", "Cropland", "農地"),
  idc("built", "#fa0000", "建成區", "Built-up", "市街地"),
  idc("bare", "#b4b4b4", "裸地或稀疏植被", "Bare or sparse vegetation", "裸地・疎植生"),
  idc("water", "#0064c8", "永久水體", "Permanent water", "恒久的水域"),
  idc("wetland", "#0096a0", "草本濕地", "Herbaceous wetland", "草本湿地"),
  idc("mangrove", "#00cf75", "紅樹林", "Mangroves", "マングローブ"),
];
const LIT_BREAKS = [60, 65, 70, 75] as const;
const LIT_IDS = ["l0", "l1", "l2", "l3", "l4"] as const;
const LIT_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#f9895f", "#feca8d"] as const;
const LIT_CATS: readonly PhCat[] = [
  idc("l0", LIT_COLORS[0], "<60%", "<60%", "<60%"),
  idc("l1", LIT_COLORS[1], "60–64.9%", "60–64.9%", "60–64.9%"),
  idc("l2", LIT_COLORS[2], "65–69.9%", "65–69.9%", "65–69.9%"),
  idc("l3", LIT_COLORS[3], "70–74.9%", "70–74.9%", "70–74.9%"),
  idc("l4", LIT_COLORS[4], "≥75%", "≥75%", "≥75%"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料", "No data", "データなし"),
];
const MPI_BREAKS = [0.15, 0.22, 0.26, 0.3] as const;
const MPI_IDS = ["m0", "m1", "m2", "m3", "m4"] as const;
const MPI_CATS: readonly PhCat[] = [
  idc("m0", LIT_COLORS[4], "<0.15（較低）", "<0.15 (lower)", "<0.15（低い）"),
  idc("m1", LIT_COLORS[3], "0.15–0.219", "0.15–0.219", "0.15–0.219"),
  idc("m2", LIT_COLORS[2], "0.22–0.259", "0.22–0.259", "0.22–0.259"),
  idc("m3", LIT_COLORS[1], "0.26–0.299", "0.26–0.299", "0.26–0.299"),
  idc("m4", LIT_COLORS[0], "≥0.30（較高）", "≥0.30 (higher)", "≥0.30（高い）"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料（Atauro 無估計值）", "No data (no estimate for Atauro)", "データなし（アタウロは推定値なし）"),
];
const SCHOOL_MAP: Readonly<Record<string, string>> = { EBF: "ebf", PS: "ps", EBC: "ebc", ESG: "esg", ETP: "etp" };
const SCHOOL_CATS: readonly PhCat[] = [
  idc("ebf", CYAN, "基礎教育分校（EBF）", "Basic education branch (EBF)", "基礎教育分校（EBF）"),
  idc("ps", AMBER, "學前學校（PS）", "Pre-school (PS)", "就学前学校（PS）"),
  idc("ebc", BLUE, "基礎教育中心校（EBC）", "Basic education central school (EBC)", "基礎教育中心校（EBC）", { radius: 5 }),
  idc("esg", MAGENTA, "普通中學（ESG）", "General secondary school (ESG)", "普通中等学校（ESG）", { radius: 6 }),
  idc("etp", ORANGE, "技職學校（ETP）", "Technical-professional school (ETP)", "技術職業学校（ETP）", { radius: 6 }),
  idc("other", GREY, "其他", "Other", "その他"),
];
const FIELD_MAP: Readonly<Record<string, string>> = { Oil: "oil", Gas: "gas", GasCondensate: "condensate" };
const FIELD_CATS: readonly PhCat[] = [
  idc("oil", ORANGE, "油田", "Oil field", "油田", { parts: ["tl-anp-fields-fill"] }),
  idc("gas", CYAN, "氣田", "Gas field", "ガス田", { parts: ["tl-anp-fields-fill"] }),
  idc("condensate", MAGENTA, "凝結油氣田", "Gas-condensate field", "コンデンセートガス田", { parts: ["tl-anp-fields-fill"] }),
  idc("psc", AMBER, "產量分享合約（PSC）區塊", "Production-sharing contract (PSC) block", "生産分与契約（PSC）鉱区", { parts: ["tl-anp-psc-line", "tl-anp-psc-fill"] }),
];
const NDVI_BREAKS = [-10, -5, -2, 2, 5] as const;
const NDVI_IDS = ["n0", "n1", "n2", "n3", "n4", "n5"] as const;
const NDVI_CATS: readonly PhCat[] = [
  idc("n0", "#8c510a", "<−10%（明顯偏乾）", "<−10% (much drier)", "<−10%（かなり乾燥）"),
  idc("n1", "#d8b365", "−10 至 −5%", "−10 to −5%", "−10〜−5%"),
  idc("n2", "#f6e8c3", "−5 至 −2%", "−5 to −2%", "−5〜−2%"),
  idc("n3", "#c7eae5", "−2 至 +2%（接近長期平均）", "−2 to +2% (near the long-term mean)", "−2〜+2%（長期平均に近い）"),
  idc("n4", "#5ab4ac", "+2 至 +5%", "+2 to +5%", "+2〜+5%"),
  idc("n5", "#01665e", "≥+5%（明顯偏綠）", "≥+5% (much greener)", "≥+5%（かなり緑）"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料（Nain Feto 缺值）", "No data (Nain Feto missing)", "データなし（ナイン・フェト欠損）"),
];
const QUAKE_BREAKS = [4.5, 5, 6] as const;
const QUAKE_CATS: readonly PhCat[] = [
  idc("q4", AMBER, "M4.0–4.4", "M4.0–4.4", "M4.0–4.4"),
  idc("q45", ORANGE, "M4.5–4.9", "M4.5–4.9", "M4.5–4.9", { radius: 5 }),
  idc("q5", MAGENTA, "M5.0–5.9", "M5.0–5.9", "M5.0–5.9", { radius: 7 }),
  idc("q6", VIOLET, "M6.0 以上", "M6.0 and above", "M6.0 以上", { radius: 9 }),
  idc("nodata", GREY, "規模未填", "Magnitude not recorded", "規模未記入"),
];
const FLOOD_BREAKS = [1, 50, 200, 500] as const;
const FLOOD_IDS = ["f0", "f1", "f2", "f3", "f4"] as const;
const FLOOD_CATS: readonly PhCat[] = [
  idc("f0", "#3a4a66", "0 人（模型未算出暴露）", "0 people (no exposure modelled)", "0 人（モデルで暴露なし）"),
  idc("f1", "#6baed6", "1–49 人", "1–49 people", "1–49 人"),
  idc("f2", "#3182bd", "50–199 人", "50–199 people", "50–199 人"),
  idc("f3", "#08519c", "200–499 人", "200–499 people", "200–499 人"),
  idc("f4", "#d749c7", "≥500 人", "≥500 people", "≥500 人"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料", "No data", "データなし"),
];
const GAR_BREAKS = [250, 1000, 5000, 20000] as const;
const GAR_CATS: readonly PhCat[] = [
  idc("g0", "#fde0c5", "<250 人", "<250 people", "<250 人"),
  idc("g1", "#facba6", "250–999", "250–999", "250–999", { radius: 4 }),
  idc("g2", "#f59e72", "1,000–4,999", "1,000–4,999", "1,000–4,999", { radius: 5 }),
  idc("g3", "#f2855d", "5,000–19,999", "5,000–19,999", "5,000–19,999", { radius: 7 }),
  idc("g4", "#ef4614", "≥20,000", "≥20,000", "≥20,000", { radius: 9 }),
  idc("nodata", GREY, "無資料", "No data", "データなし"),
];
const GAR_IDS = ["g0", "g1", "g2", "g3", "g4"] as const;
const HAZ_MAP: Readonly<Record<string, string>> = { FL: "fl", FF: "ff", DR: "dr", EP: "ep", TC: "tc" };
const HAZ_CATS: readonly PhCat[] = [
  idc("fl", BLUE, "洪水（FL）", "Flood (FL)", "洪水（FL）", { parts: ["tl-hazard-events-events-circle"] }),
  idc("ff", CYAN, "暴洪（FF）", "Flash flood (FF)", "鉄砲水（FF）", { parts: ["tl-hazard-events-events-circle"] }),
  idc("dr", AMBER, "乾旱（DR）", "Drought (DR)", "干ばつ（DR）", { parts: ["tl-hazard-events-events-circle"] }),
  idc("ep", MAGENTA, "疫病（EP）", "Epidemic (EP)", "感染症（EP）", { parts: ["tl-hazard-events-events-circle"] }),
  idc("tc", ORANGE, "熱帶氣旋（TC）", "Tropical cyclone (TC)", "熱帯低気圧（TC）", { parts: ["tl-hazard-events-events-circle"] }),
  idc("other", GREY, "其他事件", "Other event", "その他", { parts: ["tl-hazard-events-events-circle"] }),
  idc("track", VIOLET, "氣旋路徑（IBTrACS，z4–9）", "Cyclone track (IBTrACS, z4–9)", "サイクロン経路（IBTrACS、z4–9）", { parts: ["tl-hazard-events-tracks-line"] }),
];
const ACCESS_BREAKS = [2500, 7500, 15000, 30000] as const;
const ACCESS_IDS = ["a0", "a1", "a2", "a3", "a4"] as const;
const ACCESS_CATS: readonly PhCat[] = [
  idc("a0", LIT_COLORS[0], "<2,500 人", "<2,500 people", "<2,500 人"),
  idc("a1", LIT_COLORS[1], "2,500–7,499", "2,500–7,499", "2,500–7,499"),
  idc("a2", LIT_COLORS[2], "7,500–14,999", "7,500–14,999", "7,500–14,999"),
  idc("a3", LIT_COLORS[3], "15,000–29,999", "15,000–29,999", "15,000–29,999"),
  idc("a4", LIT_COLORS[4], "≥30,000", "≥30,000", "≥30,000"),
  idc("nodata", TL_NOT_COVERED_COLOR, "無資料", "No data", "データなし"),
];
const AID_MAP: Readonly<Record<string, string>> = { Implementation: "impl", Finalisation: "final", Closed: "closed", "Pipeline/identification": "pipeline" };
const AID_CATS: readonly PhCat[] = [
  idc("impl", GREEN, "執行中", "Implementation", "実施中"),
  idc("final", CYAN, "收尾中（Finalisation）", "Finalisation", "完了手続き中"),
  idc("closed", GREY, "已結案", "Closed", "終了"),
  idc("pipeline", AMBER, "規劃中（Pipeline）", "Pipeline or identification", "計画中"),
  idc("other", MAGENTA, "其他、未填", "Other or not recorded", "その他・未記入"),
];
const WORKS_MAP: Readonly<Record<string, string>> = { "Kontrolu inundasaun": "flood", Estrada: "road", Ponte: "bridge", "Edifísiu públiku": "building" };
const WORKS_CATS: readonly PhCat[] = [
  idc("flood", BLUE, "防洪工程（Kontrolu inundasaun）", "Flood control", "洪水対策"),
  idc("road", ORANGE, "道路（Estrada）", "Road", "道路"),
  idc("bridge", AMBER, "橋梁（Ponte）", "Bridge", "橋"),
  idc("building", MAGENTA, "公共建築（Edifísiu públiku）", "Public building", "公共建築"),
  idc("other", GREY, "其他", "Other", "その他"),
];
const HEALTH_CATS: readonly PhCat[] = [
  cat("hospital", ["amenity=hospital", "healthcare=hospital"], ORANGE, "醫院", "Hospital", "病院", { radius: 6 }),
  cat("clinic", ["amenity=clinic", "healthcare=clinic", "healthcare=centre"], CYAN, "診所、衛生中心", "Clinic or health centre", "診療所・保健センター"),
  cat("pharmacy", ["amenity=pharmacy", "healthcare=pharmacy"], GREEN, "藥局", "Pharmacy", "薬局"),
  cat("doctor", ["amenity=doctors", "healthcare=doctor"], MAGENTA, "醫師診所", "Doctor's office", "医院"),
];
const SPORT_CATS: readonly PhCat[] = [
  cat("pitch", ["leisure=pitch"], GREEN, "球場、場地（pitch）", "Pitch", "競技場（pitch）"),
  cat("pool", ["leisure=swimming_pool"], CYAN, "游泳池", "Swimming pool", "プール"),
  cat("centre", ["leisure=sports_centre", "leisure=sports_hall"], BLUE, "運動中心、體育館", "Sports centre or hall", "スポーツセンター・体育館", { radius: 5 }),
  cat("stadium", ["leisure=stadium"], ORANGE, "體育場", "Stadium", "スタジアム", { radius: 6 }),
  cat("fitness", ["leisure=fitness_centre"], MAGENTA, "健身中心", "Fitness centre", "フィットネスセンター"),
];
const BANK_CATS: readonly PhCat[] = [
  cat("bank", ["amenity=bank"], BLUE, "銀行", "Bank", "銀行", { radius: 5 }),
  cat("atm", ["amenity=atm"], CYAN, "提款機", "ATM", "ATM"),
  cat("other", ["office=insurance", "amenity=money_transfer"], AMBER, "保險、匯款", "Insurance or money transfer", "保険・送金"),
];
const POST_CATS: readonly PhCat[] = [
  cat("post_office", ["amenity=post_office"], ORANGE, "郵局", "Post office", "郵便局", { radius: 6 }),
  cat("market", ["amenity=marketplace"], GREEN, "市集", "Marketplace", "市場", { radius: 5 }),
  cat("supermarket", ["shop=supermarket"], BLUE, "超市", "Supermarket", "スーパー"),
  cat("shop", ["shop=convenience", "shop=kiosk", "shop=variety_store"], AMBER, "便利商店、小賣店", "Convenience shop or kiosk", "コンビニ・売店"),
];
const NATURE_CATS: readonly PhCat[] = [
  cat("beach", ["natural=beach"], CYAN, "海灘", "Beach", "ビーチ"),
  cat("peak", ["natural=peak"], ORANGE, "山峰", "Peak", "山頂"),
  cat("attraction", ["tourism=attraction"], MAGENTA, "景點", "Attraction", "観光地"),
  cat("viewpoint", ["tourism=viewpoint"], AMBER, "觀景點", "Viewpoint", "展望台"),
  cat("camp", ["tourism=camp_site", "tourism=picnic_site"], GREEN, "露營地、野餐地", "Camp or picnic site", "キャンプ場・ピクニック場"),
  cat("cave", ["natural=cave_entrance", "natural=hot_spring"], VIOLET, "洞口、溫泉", "Cave entrance or hot spring", "洞窟・温泉"),
];
const STAY_CATS: readonly PhCat[] = [
  cat("hotel", ["tourism=hotel", "tourism=motel"], BLUE, "旅館、汽車旅館", "Hotel or motel", "ホテル・モーテル", { radius: 5 }),
  cat("guest", ["tourism=guest_house", "tourism=hostel", "tourism=apartment"], CYAN, "民宿、青旅、公寓", "Guest house, hostel or apartment", "ゲストハウス・ホステル・アパート"),
  cat("restaurant", ["amenity=restaurant", "amenity=fast_food"], ORANGE, "餐廳、速食", "Restaurant or fast food", "レストラン・ファストフード"),
  cat("cafe", ["amenity=cafe", "amenity=bar"], AMBER, "咖啡館、酒吧", "Café or bar", "カフェ・バー"),
];
const AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], ORANGE, "大型機場", "Large airport", "大型空港", { radius: 8 }),
  cat("medium", ["medium_airport"], AMBER, "中型機場", "Medium airport", "中型空港", { radius: 7 }),
  cat("small", ["small_airport"], CYAN, "小型機場", "Small airport", "小型空港", { radius: 5 }),
  cat("heliport", ["heliport"], VIOLET, "直升機場", "Heliport", "ヘリポート", { radius: 5 }),
];
const HUB_CATS: readonly PhCat[] = [
  cat("aerodrome", ["aeroway=aerodrome"], VIOLET, "機場（OSM）", "Aerodrome (OSM)", "空港（OSM）", { radius: 6 }),
  cat("helipad", ["aeroway=helipad"], MAGENTA, "直升機坪", "Helipad", "ヘリパッド"),
  cat("ferry", ["amenity=ferry_terminal"], CYAN, "渡輪碼頭", "Ferry terminal", "フェリーターミナル", { radius: 6 }),
  cat("pier", ["man_made=pier"], BLUE, "碼頭、棧橋", "Pier", "桟橋"),
  cat("port", ["landuse=industrial"], AMBER, "港區（工業港）", "Port area (industrial)", "港湾地区（工業港）"),
];
const ROAD_MAP: Readonly<Record<string, string>> = { motorway: "motorway", motorway_link: "motorway", trunk: "trunk", trunk_link: "trunk", primary: "primary", primary_link: "primary", secondary: "secondary", secondary_link: "secondary", tertiary: "tertiary", tertiary_link: "tertiary", unclassified: "minor", residential: "minor", living_street: "minor", road: "minor", service: "service" };
const ROAD_CATS: readonly PhCat[] = [
  idc("motorway", MAGENTA, "高速公路、快速道路（motorway）", "Motorway", "高速道路（motorway）"),
  idc("trunk", ORANGE, "幹道（trunk）", "Trunk road", "幹線道路（trunk）"),
  idc("primary", AMBER, "主要道路（primary）", "Primary road", "主要道路（primary）"),
  idc("secondary", CYAN, "次要道路（secondary）", "Secondary road", "二級道路（secondary）"),
  idc("tertiary", TEAL, "三級道路（tertiary）", "Tertiary road", "三級道路（tertiary）"),
  idc("minor", GREY, "地方道路、住宅區街道", "Local and residential streets", "地方道路・住宅街"),
  idc("service", "#64748b", "服務道路（service）", "Service road", "サービス道路（service）"),
];
const TRAIL_MAP: Readonly<Record<string, string>> = { path: "path", track: "track", footway: "footway", steps: "footway", bridleway: "path", cycleway: "path" };
const TRAIL_CATS: readonly PhCat[] = [
  idc("path", GREEN, "小徑（path、bridleway、cycleway）", "Path, bridleway or cycleway", "小道（path・bridleway・cycleway）"),
  idc("track", AMBER, "林道、農路（track）", "Forest or farm track", "林道・農道（track）"),
  idc("footway", CYAN, "人行道、階梯（footway、steps）", "Footway or steps", "歩道・階段（footway・steps）"),
];
const BRIDGE_CATS: readonly PhCat[] = [
  idc("bridge", ORANGE, "橋梁", "Bridge", "橋", { parts: ["tl-bridges-tunnels-bridges-line"] }),
  idc("tunnel", VIOLET, "隧道、涵洞、騎樓通道", "Tunnel, culvert or building passage", "トンネル・ボックスカルバート・建物通路", { parts: ["tl-bridges-tunnels-tunnels-line"] }),
];
const WATERWAY_MAP: Readonly<Record<string, string>> = { river: "river", stream: "stream", canal: "drain", drain: "drain", ditch: "drain" };
const WATER_CATS: readonly PhCat[] = [
  idc("river", BLUE, "河（river）", "River", "河川（river）", { parts: ["tl-water-network-waterways-line"] }),
  idc("stream", TEAL, "溪流（stream）", "Stream", "渓流（stream）", { parts: ["tl-water-network-waterways-line"] }),
  idc("drain", GREY, "排水溝、渠道、運河", "Drain, ditch or canal", "排水路・水路・運河", { parts: ["tl-water-network-waterways-line"] }),
  idc("lake", CYAN, "水體（湖、池、水庫、河面）", "Water body (lake, pond, reservoir, river area)", "水域（湖・池・貯水池・河川面）", { parts: ["tl-water-network-water-fill"] }),
  idc("wetland", GREEN, "濕地", "Wetland", "湿地", { parts: ["tl-water-network-water-fill"] }),
];
const WFAC_CATS: readonly PhCat[] = [
  cat("well", ["man_made=water_well"], CYAN, "水井", "Water well", "井戸"),
  cat("storage", ["man_made=reservoir_covered", "man_made=water_tower"], BLUE, "蓄水池、水塔", "Reservoir or water tower", "貯水槽・給水塔", { radius: 5 }),
  cat("works", ["man_made=pumping_station", "man_made=water_works"], TEAL, "泵站、水廠", "Pumping station or water works", "ポンプ場・浄水場", { radius: 5 }),
  cat("dam", ["waterway=dam", "waterway=weir", "waterway=lock_gate"], ORANGE, "壩、堰、閘門", "Dam, weir or lock gate", "ダム・堰・水門", { radius: 5 }),
];
const CULT_CATS: readonly PhCat[] = [
  cat("community", ["amenity=community_centre"], CYAN, "社區中心", "Community centre", "コミュニティセンター"),
  cat("museum", ["tourism=museum", "tourism=gallery"], ORANGE, "博物館、藝廊", "Museum or gallery", "博物館・ギャラリー", { radius: 5 }),
  cat("library", ["amenity=library"], BLUE, "圖書館", "Library", "図書館"),
  cat("events", ["amenity=events_venue", "amenity=cinema"], MAGENTA, "活動場地、電影院", "Events venue or cinema", "イベント会場・映画館"),
];
const HERITAGE_CATS: readonly PhCat[] = [
  cat("memorial", ["historic=monument", "historic=memorial"], ORANGE, "紀念碑、紀念物", "Monument or memorial", "記念碑・慰霊碑"),
  cat("religious", ["historic=wayside_shrine", "historic=wayside_cross"], VIOLET, "路旁神龕、十字架", "Wayside shrine or cross", "路傍の祠・十字架"),
  cat("site", ["historic=ruins", "historic=fort", "historic=castle", "historic=archaeological_site", "historic=manor", "historic=building", "historic=tomb", "historic=yes"], AMBER, "遺址、堡壘、古建築、墓", "Ruins, fort, historic building or tomb", "遺跡・砦・歴史的建築・墓", { radius: 5 }),
];
const WORSHIP_MAP: Readonly<Record<string, string>> = { christian: "christian", muslim: "muslim" };
const WORSHIP_CATS: readonly PhCat[] = [
  idc("christian", AMBER, "基督宗教（教堂、小教堂）", "Christian (churches, chapels)", "キリスト教（教会・礼拝堂）"),
  idc("muslim", GREEN, "伊斯蘭（清真寺）", "Muslim (mosques)", "イスラム教（モスク）", { radius: 5 }),
  idc("other", MAGENTA, "其他宗教、未填", "Other religions or not recorded", "その他の宗教・未記入"),
];
const GRID_CATS: readonly PhCat[] = [
  idc("line", ORANGE, "輸配電線（power=line）", "Power line", "送配電線（power=line）", { parts: ["tl-power-grid-lines-line"] }),
  idc("minor_line", AMBER, "配電線（minor_line）", "Minor line", "配電線（minor_line）", { parts: ["tl-power-grid-lines-line"] }),
  idc("substation", MAGENTA, "變電站", "Substation", "変電所", { parts: ["tl-power-grid-substations-circle"], radius: 6 }),
  idc("tower", TEAL, "鐵塔、電桿", "Tower or pole", "鉄塔・電柱", { parts: ["tl-power-grid-towers-circle"] }),
];
const GEN_CATS: readonly PhCat[] = [
  idc("solar", AMBER, "太陽光電", "Solar", "太陽光"),
  idc("thermal", ORANGE, "電廠與柴油發電機", "Power plant or diesel generator", "発電所・ディーゼル発電機", { radius: 6 }),
];
const CEM_CATS: readonly PhCat[] = [
  idc("area", VIOLET, "墓區範圍", "Cemetery area", "墓地の範囲", { parts: ["tl-cemeteries-areas-fill"] }),
  idc("point", MAGENTA, "墓區（點）", "Cemetery (point)", "墓地（点）", { parts: ["tl-cemeteries-points-circle"] }),
];
const TREE_CATS: readonly PhCat[] = [
  idc("tree", GREEN, "單株樹木", "Single tree", "単木", { parts: ["tl-urban-trees-trees-circle"] }),
  idc("row", TEAL, "行道樹列", "Tree row", "並木", { parts: ["tl-urban-trees-rows-line"] }),
];
const OGF_CATS: readonly PhCat[] = [
  idc("pipeline", ORANGE, "油氣管線", "Oil and gas pipeline", "石油・ガスパイプライン", { parts: ["tl-oil-gas-facilities-pipelines-line"] }),
  idc("facility", MAGENTA, "油品儲槽、設施", "Oil storage or facility", "油貯蔵・施設", { parts: ["tl-oil-gas-facilities-facilities-circle"], radius: 6 }),
];
const SPECIES_MAP: Readonly<Record<string, string>> = { LC: "lc", NT: "nt", VU: "vu", EN: "threatened", CR: "threatened", EW: "threatened", DD: "unrated", NE: "unrated" };
const SPECIES_CATS: readonly PhCat[] = [
  idc("threatened", MAGENTA, "瀕危以上（EN、CR、EW）", "Endangered or worse (EN, CR, EW)", "絶滅危惧IB類以上（EN・CR・EW）", { radius: 4 }),
  idc("vu", ORANGE, "易危（VU）", "Vulnerable (VU)", "絶滅危惧II類（VU）"),
  idc("nt", AMBER, "近危（NT）", "Near threatened (NT)", "準絶滅危惧（NT）"),
  idc("lc", GREEN, "無危（LC）", "Least concern (LC)", "軽度懸念（LC）"),
  idc("unrated", GREY, "未評估、資料不足（NE、DD）", "Not evaluated or data deficient (NE, DD)", "未評価・情報不足（NE・DD）"),
];
const BLD_CATS: readonly PhCat[] = [idc("all", AMBER, "建物輪廓（z10 起）", "Building footprint (from z10)", "建物の外形（z10 以上）")];

// ═════════════════════════ 規格 ═════════════════════════

export const TL_DATA_SPECS: readonly TlLayerSpec[] = [
  // ───────── 底圖 ─────────
  D("tlAdminBoundaries", "admin_boundaries", "admin-boundaries", {
    srcMinzoom: 2, srcMaxzoom: 14, color: "#9ca3af", count: 80,
    parts: [
      line("tl-admin-post-line", "post", 4, constGetter("post"), { lineWidth: { post: [0.4, 1] } }),
      line("tl-admin-municipality-line", "municipality", 3, constGetter("municipality"), { lineWidth: { municipality: [1.2, 2] } }),
      line("tl-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍
      fill("tl-admin-post-fill", "post", 4, constGetter("post"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["post_name", "mun_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
      { prop: "post_code", label: l3("post 代碼", "Post code", "post コード"), kind: "code" },
      NUM("population", "人口（2022 普查）", "Population (2022 census)", "人口（2022 国勢調査）"),
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
    ],
    legendNotes: [
      l3("COD-AB 行政界：14 個 municipality、65 個 administrative post（國界 z2、縣市界 z3、行政區界 z4 起）；人口為 2022 普查，post 面積與人口對不上的 2 個 post（Hatolia、Lospalos）不顯示人口", "COD-AB boundaries: 14 municipalities and 65 administrative posts (country z2, municipality z3, post z4 and up); population is from the 2022 census, and 2 posts whose population did not match (Hatolia, Lospalos) show none", "COD-AB 行政境界：14 municipality・65 administrative post（国境 z2、県境 z3、行政区 z4 以上）。人口は 2022 国勢調査で、人口が照合できなかった 2 post（ハトリア・ロスパロス）は人口を表示しない"),
      TL_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "OCHA FISS／UN OCHA ROAP（HDX COD-AB Timor-Leste，CC BY-IGO）；© Ministério da Administração Estatal（MAE，municipality 邊界）；© INETL（2022 人口與住宅普查）", sourceUrl: "https://data.humdata.org/dataset/ee4a485c-9180-43db-9672-55e18dac5f96/resource/b3428788-bc80-41c4-a472-279920de22a1/download/tls_admin_boundaries.geojson.zip",
    license: CCBY3IGO, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  }),
  D("tlPopulation", "admin_boundaries", "population", {
    srcMinzoom: 2, srcMaxzoom: 14, color: "#f59e0b", count: 65,
    parts: [fill("tl-population-post-fill", "post", 4, bandGetter("density_per_km2", TL_DENSITY_BREAKS, POP_IDS))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²，administrative post）", "Population density (people per km², administrative posts)", "人口密度（km² あたり、administrative post）"),
    title: { props: ["post_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      NUM("population", "人口（2022 普查）", "Population (2022 census)", "人口（2022 国勢調査）"),
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
    ],
    legendNotes: [
      l3("INETL 2022 人口與住宅普查（實際普查數，非推估）÷ post 面積：65 個 post 的合計為 1,266,237 人；Hatolia、Lospalos 兩個 post 普查名稱未對上，顯示「無資料」灰色，不當 0", "INETL 2022 population and housing census (actual counts, not estimates) ÷ post area: the 65 posts total 1,266,237 people; Hatolia and Lospalos could not be matched to census names and show gray “No data”, not 0", "INETL 2022 人口・住宅国勢調査（実数、推計ではない）÷ post 面積：65 post の合計は 1,266,237 人。ハトリア・ロスパロスは国勢調査の名称が照合できず、グレーの「データなし」で表示（0 ではない）"),
    ],
    popupNotes: [], sourceOrg: "OCHA FISS／UN OCHA ROAP（HDX COD-AB Timor-Leste，CC BY-IGO）；© Ministério da Administração Estatal（MAE，municipality 邊界）；© INETL（2022 人口與住宅普查）", sourceUrl: "https://data.humdata.org/dataset/ee4a485c-9180-43db-9672-55e18dac5f96/resource/b3428788-bc80-41c4-a472-279920de22a1/download/tls_admin_boundaries.geojson.zip",
    license: UNSTATED, opacity: 0.3, loading: loading("人口密度", "population density", "人口密度"),
  }),
  D("tlPopulationSuco", "population_suco", "population-suco", {
    srcMaxzoom: 14, color: "#f59e0b", count: 442,
    parts: [fill("tl-population-suco-fill", "sucos", 4, bandGetter("population", TL_SUCO_BREAKS, SUCO_IDS))],
    cats: SUCO_CATS, legendTitleNote: l3("村（suco）人口數（2022 普查）", "Suco population (2022 census)", "村（suco）の人口（2022 国勢調査）"),
    title: { props: ["suco_name"], fallback: l3("村（suco）", "Suco", "村（suco）") },
    fields: [
      NUM("population", "人口（2022 普查）", "Population (2022 census)", "人口（2022 国勢調査）"),
      NUM("pop_male", "男性", "Male", "男性"), NUM("pop_female", "女性", "Female", "女性"),
      NUM("pop_urban", "城區人口", "Urban population", "都市人口"), NUM("pop_rural", "鄉村人口", "Rural population", "農村人口"),
      { prop: "census_post_name", label: l3("普查 post 名稱", "Census post name", "国勢調査の post 名") },
    ],
    legendNotes: [l3("INETL 2022 普查（實際普查數，非推估）對上 COD-AB 的 suco 面：442 個 suco 中 434 個有人口，8 個名稱未對上顯示「無資料」灰色，不當 0", "INETL 2022 census (actual counts, not estimates) joined to COD-AB suco polygons: 434 of 442 sucos have a population and 8 could not be matched and show gray “No data”, not 0", "INETL 2022 国勢調査（実数、推計ではない）を COD-AB の suco ポリゴンに結合：442 suco のうち 434 に人口があり、8 は名称が照合できずグレーの「データなし」（0 ではない）")],
    popupNotes: [{ text: l3("這個 suco 的普查名稱沒有對上，沒有人口數", "This suco could not be matched to a census name, so it has no population figure", "この suco は国勢調査の名称が照合できず、人口がありません"), when: (p) => typeof p.population !== "number" }],
    sourceOrg: "INETL（Instituto Nacional de Estatística de Timor-Leste，2022 人口與住宅普查）；幾何 © OCHA FISS（HDX COD-AB，CC BY-IGO）", sourceUrl: "https://inetl-ip.gov.tl/wp-content/uploads/2023/05/Chapter-4-TLPHC-Census-report-Basic-tables.xlsx",
    license: UNSTATED, opacity: 0.3, loading: loading("村人口", "suco population", "村の人口"),
  }),
  D("tlPlaces", "places", "places", {
    srcMaxzoom: 14, color: "#ef4614", count: 2_897,
    parts: [point("tl-places-circle", "places", 4, raw("place"), { small: true })],
    cats: PLACE_CATS, defaultCats: ["city", "town", "village", "neighbourhood", "locality"],
    title: { props: ["name"], fallback: l3("聚落", "Settlement", "集落") },
    fields: [NUM("population", "人口（OSM 標註）", "Population (OSM tag)", "人口（OSM タグ）"), ORIG("place")],
    legendNotes: [l3("OSM place 聚落 2,897 處（小聚落 hamlet 2,660、村 120、街區 57、鎮 53、城市 4）；預設不開 hamlet（太密），可在類別選項打開", "OSM place nodes: 2,897 (hamlets 2,660, villages 120, neighbourhoods 57, towns 53, cities 4); hamlets are off by default because they are dense and can be turned on in the category options", "OSM place ノード 2,897 件（hamlet 2,660・村 120・地区 57・町 53・市 4）。hamlet は密集するため既定で非表示（カテゴリで表示可）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("聚落", "places", "集落"),
  }),
  D("tlBuildings", "buildings", "buildings", {
    srcMaxzoom: 14, color: "#ffa41b", count: 429_133,
    parts: [
      fill("tl-buildings-west-fill", "buildings_west", 10, constGetter("all"), { fillOpacity: 0.7 }),
      fill("tl-buildings-east-fill", "buildings_east", 10, constGetter("all"), { fillOpacity: 0.7 }),
    ],
    cats: BLD_CATS,
    title: { props: ["name"], fallback: l3("建物", "Building", "建物") },
    fields: [ORIG("building"), { prop: "amenity", label: l3("用途（OSM amenity）", "Use (OSM amenity)", "用途（OSM amenity）") }, ID("osm_id")],
    legendNotes: [l3("OSM 建物輪廓 429,133 棟（分西、東兩份圖磚，經度 125.62° 為界）；放大到 z10 起才顯示", "OSM building footprints: 429,133 (split into west and east tilesets at 125.62°E); visible from z10 and up", "OSM 建物の外形 429,133 棟（東経 125.62° で西・東の 2 タイルに分割）。z10 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, opacity: 0.85, loading: loading("建物", "buildings", "建物"),
  }),
  D("tlLandCover", "land_cover", "land-cover", {
    srcMaxzoom: 12, color: "#006400", count: 8_648,
    parts: [fill("tl-land-cover-fill", "classes", 4, mapGetter("class_code", LC_MAP, "other"))],
    cats: LC_CATS,
    title: { props: ["class_name"], fallback: l3("土地覆蓋", "Land cover", "土地被覆") },
    fields: [{ prop: "class_name", label: l3("類別", "Class", "区分") }, { prop: "class_code", label: l3("ESA 類別代碼", "ESA class code", "ESA 区分コード"), kind: "code" }],
    legendNotes: [l3("ESA WorldCover 2021 v200（約 10 m 分類向量化後依類別合併，約 100 m 精度）：9 類；草地與樹木占大宗", "ESA WorldCover 2021 v200 (10 m classification vectorised and merged by class, roughly 100 m detail): 9 classes, dominated by grassland and trees", "ESA WorldCover 2021 v200（10 m 分類をベクター化し区分ごとに統合、約 100 m 精度）：9 区分、草地と樹木が大半")],
    popupNotes: [], sourceOrg: "ESA WorldCover 2021 v200（ESA／VITO／Brockmann Consult／CS／GAMMA／IIASA／WUR）", sourceUrl: "https://esa-worldcover.org/en/data-access",
    license: CCBY4, opacity: 0.3, loading: loading("土地覆蓋", "land cover", "土地被覆"),
  }),
  // ───────── 人口社經 ─────────
  D("tlCensusSocioeconomic", "census_socioeconomic", "census-socioeconomic", {
    srcMaxzoom: 12, color: "#b73779", count: 14,
    parts: [fill("tl-census-socioeconomic-fill", "municipalities", 4, bandGetter("literate_pct_age5plus", LIT_BREAKS, LIT_IDS))],
    cats: LIT_CATS, legendTitleNote: l3("5 歲以上識字率（municipality，2022 普查）", "Literacy rate, age 5 and over (municipality, 2022 census)", "5 歳以上の識字率（municipality、2022 国勢調査）"),
    title: { props: ["mun_name"], fallback: l3("縣市社經", "Municipality socioeconomics", "県の社会経済") },
    fields: [
      PCT("literate_pct_age5plus", "5 歲以上識字率", "Literacy rate (5+)", "5 歳以上識字率"),
      NUM("literate", "識字人數", "Literate people", "識字者数"), NUM("illiterate", "不識字人數", "Illiterate people", "非識字者数"),
      PCT("school_attendance_pct_age3to29", "3–29 歲在學率", "School attendance (age 3–29)", "3〜29 歳の就学率"),
      NUM("dwellings_total", "住宅總數", "Dwellings", "住宅総数"), PCT("vacant_pct", "住宅空置率", "Vacant dwellings", "空き家率"),
    ],
    legendNotes: [l3("INETL 2022 人口與住宅普查表 4.11、4.12、4.22（實際普查數）：14 個 municipality 的識字、在學與住宅占用；Atauro 的 municipality 對照已修正", "INETL 2022 population and housing census tables 4.11, 4.12 and 4.22 (actual counts): literacy, school attendance and dwelling occupancy for the 14 municipalities; the Atauro municipality mapping was corrected", "INETL 2022 人口・住宅国勢調査の表 4.11・4.12・4.22（実数）：14 municipality の識字・就学・住宅の占有状況。アタウロの対応は修正済み")],
    popupNotes: [], sourceOrg: "INETL（2022 人口與住宅普查 Table 4.11、4.12、4.22）；幾何 © MAE／OCHA FISS", sourceUrl: "https://inetl-ip.gov.tl/wp-content/uploads/2023/05/Chapter-4-TLPHC-Census-report-Basic-tables.xlsx",
    license: UNSTATED, opacity: 0.3, loading: loading("縣市社經", "municipality socioeconomics", "県の社会経済"),
  }),
  D("tlMpiPoverty", "mpi_poverty", "mpi-poverty", {
    srcMaxzoom: 12, color: "#7b2382", count: 14,
    parts: [fill("tl-mpi-poverty-fill", "municipalities", 4, bandGetter("mpi", MPI_BREAKS, MPI_IDS))],
    cats: MPI_CATS, legendTitleNote: l3("多維貧窮指數 MPI（推估，DHS 2016）", "Multidimensional Poverty Index (estimate, DHS 2016)", "多次元貧困指数 MPI（推計、DHS 2016）"),
    title: { props: ["mun_name"], fallback: l3("多維貧窮", "Multidimensional poverty", "多次元貧困") },
    fields: [
      NUM("mpi", "MPI（推估）", "MPI (estimate)", "MPI（推計）", { digits: 3 }),
      PCT("headcount_ratio_pct", "貧窮人口比（推估）", "Headcount ratio (estimate)", "貧困者比率（推計）", 2),
      PCT("intensity_pct", "貧窮強度（推估）", "Intensity (estimate)", "貧困の深さ（推計）", 2),
      PCT("severe_poverty_pct", "嚴重貧窮比（推估）", "Severe poverty (estimate)", "深刻な貧困（推計）", 2),
      { prop: "survey", label: l3("調查", "Survey", "調査"), kind: "code" },
    ],
    legendNotes: [l3("Oxford OPHI 全球 MPI，依 DHS 2016 調查推估（推估值，不是普查）；來源 13 個 admin1 對上 14 個 municipality，Atauro 沒有估計值，顯示「無資料」灰色，不當 0", "Oxford OPHI global MPI estimated from the 2016 DHS survey (estimates, not a census); 13 source admin1 units map onto 14 municipalities, and Atauro has no estimate and shows gray “No data”, not 0", "Oxford OPHI のグローバル MPI（DHS 2016 調査からの推計。国勢調査ではない）。出典の 13 admin1 を 14 municipality に対応づけ、アタウロは推定値がなくグレーの「データなし」（0 ではない）")],
    popupNotes: [{ text: l3("Atauro 沒有 MPI 估計值（無資料，不是 0）", "Atauro has no MPI estimate (no data, not 0)", "アタウロには MPI の推定値がありません（データなし。0 ではない）"), when: (p) => typeof p.mpi !== "number" }],
    sourceOrg: "Oxford Poverty and Human Development Initiative（OPHI），Global MPI；經 HDX", sourceUrl: "https://data.humdata.org/dataset/4274dc06-519d-43c3-ae91-007bee4b8377/resource/80fc841d-2c05-4af6-8fe7-43277cf7acee/download/tls_mpi.csv",
    license: PD, opacity: 0.3, loading: loading("多維貧窮", "multidimensional poverty", "多次元貧困"),
  }),
  D("tlWfpMarkets", "wfp_markets", "wfp-markets", {
    srcMaxzoom: 14, color: "#0c9743", count: 43,
    parts: [point("tl-wfp-markets-circle", "markets", 4, constGetter("all"))],
    cats: [idc("all", GREEN, "WFP 監測市場", "WFP monitored market", "WFP 監視対象の市場", { radius: 5 })],
    title: { props: ["market"], fallback: l3("市場", "Market", "市場") },
    fields: [
      NUM("rice_usd_per_unit", "米價（最近一筆，USD）", "Rice price (latest, USD)", "米価格（最新・USD）", { digits: 2 }),
      { prop: "rice_unit", label: l3("米價單位", "Rice price unit", "米価格の単位") },
      { prop: "rice_price_date", label: l3("米價日期", "Rice price date", "米価格の日付") },
      NUM("n_commodities", "追蹤品項數", "Commodities tracked", "追跡品目数"), NUM("price_records", "價格紀錄數", "Price records", "価格記録数"),
      { prop: "last_price_date", label: l3("最近價格日期", "Latest price date", "最新価格日") },
      { prop: "admin1", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
    ],
    legendNotes: [l3("WFP 糧價資料庫在東帝汶的 43 個市場；座標只有小數 2 位（約 1 公里），點位是市場所在城鎮的概略位置", "WFP food-price markets in Timor-Leste: 43; coordinates have only 2 decimals (about 1 km), so points show the approximate town position", "WFP 食料価格データベースの東ティモールの市場 43 か所。座標は小数 2 桁（約 1 km）のため、点は町のおおよその位置")],
    popupNotes: [], sourceOrg: "WFP VAM（Food Prices，經 HDX）", sourceUrl: "https://data.humdata.org/dataset/59420553-73fb-4d44-82f1-96bf97ad8c6e/resource/121fb945-5005-4306-8ab4-08da937c2f27/download/wfp_markets_tls.csv",
    license: CCBY3IGO, loading: loading("糧價市場", "food-price markets", "食料価格市場"),
  }),
  // ───────── 教育 ─────────
  D("tlSchools", "schools", "schools", {
    srcMaxzoom: 14, color: "#2d82ff", count: 1_514,
    parts: [point("tl-schools-circle", "schools", 4, mapGetter("type", SCHOOL_MAP, "other"), { small: true })],
    cats: SCHOOL_CATS,
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [{ prop: "type_name", label: l3("學校類型", "School type", "学校種別") }, { prop: "category", label: l3("辦學性質", "Sector", "設置区分") }, { prop: "district", label: l3("縣市", "District", "県") }, ID("school_id")],
    legendNotes: [l3("教育部 Mapa Eskola 學校 1,514 所（基礎教育分校 775、學前 467、中心校 180、中學 74、技職 18；公立 307、天主教 92、私立 67，其餘未填）", "Ministry of Education Mapa Eskola schools: 1,514 (branch basic 775, pre-school 467, central 180, secondary 74, technical 18; public 307, Catholic 92, private 67, the rest not recorded)", "教育省 Mapa Eskola の学校 1,514 校（基礎教育分校 775・就学前 467・中心校 180・中等 74・技術職業 18。公立 307・カトリック 92・私立 67、残りは未記入）")],
    popupNotes: [], sourceOrg: "Ministério da Educação, Juventude e Desportos（Mapa Eskola，mapa-eskola.pykafe.org）", sourceUrl: "https://mapa-eskola.pykafe.org/tet/",
    license: UNSTATED, loading: loading("學校", "schools", "学校"),
  }),
  D("tlSchoolGrounds", "school_grounds", "school-grounds", {
    srcMaxzoom: 14, color: "#2d82ff", count: 671,
    parts: [fill("tl-school-grounds-fill", "grounds", 9, constGetter("all"), { fillOpacity: 0.55 })],
    cats: [idc("all", BLUE, "校地範圍（z9 起）", "School grounds (from z9)", "校地の範囲（z9 以上）")],
    title: { props: ["name"], fallback: l3("校地", "School grounds", "校地") },
    fields: [{ prop: "amenity", label: l3("類型（OSM amenity）", "Type (OSM amenity)", "種別（OSM amenity）") }, ID("osm_id")],
    legendNotes: [l3("OSM 校地範圍 671 處（學校 580、幼兒園 50、大學 26、學院 15）；單一校地很小，放大到 z9 起才顯示", "OSM school grounds: 671 (schools 580, kindergartens 50, universities 26, colleges 15); each is small, so they appear from z9", "OSM 校地 671 か所（学校 580・幼稚園 50・大学 26・カレッジ 15）。1 件が小さいため z9 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, opacity: 0.85, loading: loading("校地", "school grounds", "校地"),
  }),
  // ───────── 自然保育 ─────────
  D("tlSpeciesOccurrences", "species_occurrences", "species-occurrences", {
    srcMaxzoom: 14, color: "#0c9743", count: 110_202,
    parts: [point("tl-species-occurrences-circle", "occurrences", 4, mapGetter("iucn_category", SPECIES_MAP, "unrated"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.4, opacity: 0.35, stroke: 0 } })],
    cats: SPECIES_CATS,
    title: { props: ["species", "scientific_name"], fallback: l3("物種紀錄", "Species record", "種の記録") },
    fields: [
      { prop: "scientific_name", label: l3("學名", "Scientific name", "学名") }, { prop: "family", label: l3("科", "Family", "科") }, { prop: "class", label: l3("綱", "Class", "綱") },
      { prop: "year", label: l3("年", "Year", "年"), kind: "year" }, { prop: "iucn_category", label: l3("IUCN 類別", "IUCN category", "IUCN カテゴリー"), kind: "code" },
      NUM("coord_uncertainty_m", "座標不確定度", "Coordinate uncertainty", "座標の不確実性", { unit: "m" }),
      { prop: "record_license", label: l3("紀錄授權", "Record licence", "記録のライセンス") }, { prop: "institution", label: l3("提供機構", "Institution", "提供機関") }, { prop: "basis_of_record", label: l3("紀錄方式", "Basis of record", "記録方法") },
    ],
    legendNotes: [
      l3("GBIF 物種出現紀錄 110,202 筆；部分紀錄為非商業授權（NC）：CC BY 4.0 約 85,347、CC0 約 6,039、CC BY-NC 4.0 約 18,816，逐筆授權見 popup；低縮放圖磚已稀疏抽點（z4 約 14,561 點）並縮小變淡，放大後才完整", "GBIF species occurrence records: 110,202; some records are non-commercial (NC): about 85,347 CC BY 4.0, 6,039 CC0 and 18,816 CC BY-NC 4.0, with each record's licence in the popup; low zoom tiles are thinned (about 14,561 points at z4) and shown small and faded, and become complete when zoomed in", "GBIF の種の出現記録 110,202 件。一部の記録は非営利（NC）：CC BY 4.0 約 85,347・CC0 約 6,039・CC BY-NC 4.0 約 18,816、記録ごとのライセンスはポップアップに表示。低ズームのタイルは間引き済み（z4 で約 14,561 点）で小さく淡く表示、拡大すると全点"),
      l3("類別色依 IUCN 紅色名錄（紅＝EN／CR／EW、橘＝VU、黃＝NT、綠＝LC、灰＝未評估或資料不足）；紀錄座標不確定度各筆不同，見 popup", "Colour follows the IUCN Red List (magenta EN/CR/EW, orange VU, amber NT, green LC, gray not evaluated or data deficient); coordinate uncertainty varies per record and is shown in the popup", "色は IUCN レッドリスト（マゼンタ EN/CR/EW・橙 VU・黄 NT・緑 LC・灰 未評価または情報不足）。座標の不確実性は記録ごとにポップアップで表示"),
    ],
    popupNotes: [{ text: l3("這筆紀錄為非商業授權（NC），僅限非商業使用", "This record is licensed for non-commercial use only (NC)", "この記録は非営利利用のみのライセンス（NC）です"), when: (p) => p.non_commercial_only === true || str(p.non_commercial_only) === "true" }],
    sourceOrg: "GBIF.org occurrence download（country=TL）；各資料集授權見每筆 record_license", sourceUrl: "https://www.gbif.org/occurrence/search?country=TL",
    license: GBIF_LIC, opacity: 0.8, loading: loading("物種紀錄", "species records", "種の記録"),
  }),
  D("tlGmwMangroves", "gmw_mangroves", "gmw-mangroves", {
    srcMaxzoom: 14, color: "#10d98a", count: 412,
    parts: [fill("tl-gmw-mangroves-fill", "mangroves", 4, constGetter("all"), { fillOpacity: 0.85 })],
    cats: [idc("all", "#10d98a", "紅樹林（2025）", "Mangroves (2025)", "マングローブ（2025）")],
    title: { props: [], fallback: l3("紅樹林", "Mangrove", "マングローブ") },
    fields: [{ prop: "year", label: l3("年份", "Year", "年"), kind: "year" }],
    legendNotes: [l3("Global Mangrove Watch v4.1.12 的 2025 年紅樹林範圍 412 塊；單塊面積小，低縮放時看起來只是細點", "Global Mangrove Watch v4.1.12 mangrove extent for 2025: 412 polygons; each is small and looks like a thin speck at low zoom", "Global Mangrove Watch v4.1.12 の 2025 年マングローブ範囲 412 ポリゴン。1 件が小さく、低ズームでは細い点に見える")],
    popupNotes: [], sourceOrg: "Global Mangrove Watch（Bunting et al.；Aberystwyth University、solo Earth Observation、Wetlands International）v4.1.12", sourceUrl: "https://www.globalmangrovewatch.org/",
    license: CCBY4, opacity: 0.85, loading: loading("紅樹林", "mangroves", "マングローブ"),
  }),
  D("tlProtectedAreas", "protected_areas", "protected-areas", {
    srcMinzoom: 3, srcMaxzoom: 12, color: "#4fe38a", count: 47,
    parts: [
      line("tl-protected-areas-line", "areas", 3, constGetter("all"), { lineWidth: { all: [1.4, 2.4] } }),
      fill("tl-protected-areas-fill", "areas", 3, constGetter("all"), { fillOpacity: 0.7 }),
    ],
    cats: [idc("all", "#4fe38a", "WDPCA 保護區（非商用）", "WDPCA protected area (non-commercial)", "WDPCA 保護地域（非営利）")],
    title: { props: ["name", "name_local"], fallback: l3("保護區", "Protected area", "保護地域") },
    fields: [
      { prop: "designation", label: l3("指定類型", "Designation", "指定種別") }, { prop: "designation_type", label: l3("指定層級", "Designation level", "指定レベル") },
      { prop: "iucn_cat", label: l3("IUCN 管理類別", "IUCN category", "IUCN カテゴリー"), kind: "code" }, { prop: "status", label: l3("狀態", "Status", "状況") },
      { prop: "status_year", label: l3("指定年", "Year", "年"), kind: "year" }, { prop: "area_km2_reported", label: l3("通報面積", "Reported area", "報告面積"), kind: "area" },
      { prop: "mang_auth", label: l3("管理機關", "Management authority", "管理機関") },
      ...LC_FIELDS,
    ],
    legendNotes: [l3("UNEP-WCMC WDPCA（Protected Planet）保護區 47 處；授權為非商用、禁再散布，網站只發圖磚、不提供下載；32／65 個 post 有保護區，其餘地區沒有登記不代表沒有保護需求", "UNEP-WCMC WDPCA (Protected Planet) protected areas: 47; the licence is non-commercial and no redistribution, so the site serves tiles only with no download; 32 of 65 posts have a registered area, and no record elsewhere does not mean no protection need", "UNEP-WCMC WDPCA（Protected Planet）の保護地域 47 か所。非営利・再配布禁止のためタイル配信のみでダウンロードは提供しない。保護地域がある post は 65 中 32")],
    popupNotes: LOC_NOTES, sourceOrg: "UNEP-WCMC and IUCN (2026), Protected Planet: WDPCA（非商用、禁再散布）", sourceUrl: "https://www.protectedplanet.net/country/TLS",
    license: WDPCA_LIC, opacity: 0.3, loading: loading("保護區", "protected areas", "保護地域"),
  }),
  // ───────── 文化 ─────────
  D("tlCemeteries", "cemeteries", "cemeteries", {
    srcMaxzoom: 14, color: "#978fff", count: 503,
    parts: [
      fill("tl-cemeteries-areas-fill", "areas", 9, constGetter("area"), { fillOpacity: 0.55 }),
      point("tl-cemeteries-points-circle", "points", 6, constGetter("point")),
    ],
    cats: CEM_CATS,
    title: { props: ["name"], fallback: l3("墓區", "Cemetery", "墓地") },
    fields: [{ prop: "religion", label: l3("宗教（OSM）", "Religion (OSM)", "宗教（OSM）") }, ID("osm_id")],
    legendNotes: [l3("OSM 墓區 503 處（範圍面 474、點 29）；範圍面小，放大到 z9 起才顯示", "OSM cemeteries: 503 (474 areas, 29 points); the areas are small and appear from z9", "OSM 墓地 503 か所（範囲 474・点 29）。範囲は小さく z9 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("墓區", "cemeteries", "墓地"),
  }),
  D("tlCulturalVenues", "cultural_venues", "cultural-venues", {
    srcMaxzoom: 14, color: "#d749c7", count: 47,
    parts: [point("tl-cultural-venues-circle", "venues", 4, raw("kind"))],
    cats: CULT_CATS,
    title: { props: ["name"], fallback: l3("文化場館", "Cultural venue", "文化施設") },
    fields: [NAME_F, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 文化與藝文場館 47 處（社區中心 24、博物館 8、圖書館 7、活動場地 6、電影院與藝廊各 1）", "OSM cultural venues: 47 (community centres 24, museums 8, libraries 7, events venues 6, one cinema and one gallery)", "OSM 文化施設 47 か所（コミュニティセンター 24・博物館 8・図書館 7・イベント会場 6・映画館とギャラリー各 1）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("文化場館", "cultural venues", "文化施設"),
  }),
  D("tlHeritageSites", "heritage_sites", "heritage-sites", {
    srcMaxzoom: 14, color: "#ffa41b", count: 108,
    parts: [point("tl-heritage-sites-circle", "sites", 4, raw("kind"))],
    cats: HERITAGE_CATS,
    title: { props: ["name"], fallback: l3("歷史與紀念地", "Historic site", "史跡・記念地") },
    fields: [NAME_F, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 歷史與紀念地 108 處（紀念碑 33、紀念物 25、路旁神龕 25、遺址 8、堡壘 3 等）", "OSM historic sites: 108 (monuments 33, memorials 25, wayside shrines 25, ruins 8, forts 3 and others)", "OSM 史跡・記念地 108 か所（記念碑 33・慰霊碑 25・路傍の祠 25・遺跡 8・砦 3 ほか）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("歷史與紀念地", "historic sites", "史跡・記念地"),
  }),
  D("tlWorshipPlaces", "worship_places", "worship-places", {
    srcMaxzoom: 14, color: "#ffa41b", count: 319,
    parts: [point("tl-worship-places-circle", "places", 4, mapGetter("religion", WORSHIP_MAP, "other"), { small: true })],
    cats: WORSHIP_CATS,
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") },
    fields: [{ prop: "religion", label: l3("宗教（OSM）", "Religion (OSM)", "宗教（OSM）") }, { prop: "denomination", label: l3("教派（OSM）", "Denomination (OSM)", "宗派（OSM）") }, ...LC_FIELDS],
    legendNotes: [l3("OSM 宗教場所 319 處（基督宗教 269、伊斯蘭 4，其餘為佛、印度、民間信仰等少數）；多數沒有名稱", "OSM places of worship: 319 (Christian 269, Muslim 4, the rest a few Buddhist, Hindu or folk sites); most have no name", "OSM 宗教施設 319 か所（キリスト教 269・イスラム教 4、残りは仏教・ヒンドゥー・民間信仰など少数）。名称のないものが多い"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("宗教場所", "places of worship", "宗教施設"),
  }),
  // ───────── 能源 ─────────
  D("tlAnpOilGasFields", "anp_oil_gas_fields", "anp-oil-gas-fields", {
    srcMaxzoom: 14, color: "#ef4614", count: 32,
    parts: [
      fill("tl-anp-fields-fill", "fields", 4, mapGetter("field_type", FIELD_MAP, "oil"), { fillOpacity: 0.7 }),
      line("tl-anp-psc-line", "psc_blocks", 4, constGetter("psc"), { lineWidth: { psc: [0.8, 1.6] } }),
      fill("tl-anp-psc-fill", "psc_blocks", 4, constGetter("psc"), { fillOpacity: 0.12 }),
    ],
    cats: FIELD_CATS,
    title: { props: ["name", "block"], fallback: l3("油氣田或區塊", "Field or block", "油ガス田・鉱区") },
    fields: [
      { prop: "field_type", label: l3("類型", "Type", "種別") }, { prop: "block", label: l3("區塊", "Block", "鉱区") }, { prop: "status", label: l3("狀態", "Status", "状況") },
      { prop: "area_sqkm", label: l3("面積（km²）", "Area (km²)", "面積（km²）"), kind: "num", digits: 0 }, { prop: "remark", label: l3("備註", "Remark", "備考") },
    ],
    legendNotes: [l3("ANP 互動地圖資料：油氣田 20 處（油 13、氣 4、凝結油氣 3）與 12 個產量分享合約（PSC）區塊（皆 Active）；區塊多在海上", "ANP interactive map data: 20 oil and gas fields (oil 13, gas 4, gas-condensate 3) and 12 production-sharing contract (PSC) blocks (all active); most blocks are offshore", "ANP のインタラクティブマップのデータ：油ガス田 20 か所（油 13・ガス 4・コンデンセート 3）と生産分与契約（PSC）鉱区 12（すべて Active）。鉱区の多くは海上")],
    popupNotes: [], sourceOrg: "Autoridade Nacional do Petróleo e Minerais（ANP，anp.tl 互動地圖）", sourceUrl: "https://www.anp.tl/",
    license: UNSTATED, opacity: 0.3, loading: loading("油氣田", "oil and gas fields", "油ガス田"),
  }),
  CONST_POINT("tlFuelStations", "fuel-stations", "fuel", "#ffa41b", 54, l3("加油站", "Fuel station", "ガソリンスタンド"), {
    title: { props: ["operator"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [OP, ID("osm_id"), ...LC_FIELDS],
    legendNotes: [l3("OSM 加油站 54 處（補缺用，官方名冊未取得）", "OSM fuel stations: 54 (gap-filling; no official register obtained)", "OSM ガソリンスタンド 54 か所（補完用。公式名簿は未取得）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, fetchedAt: TL_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  }, "fuel_stations", 14),
  D("tlOilGasFacilities", "oil_gas_facilities", "oil-gas-facilities", {
    srcMaxzoom: 14, color: "#ef4614", count: 4,
    parts: [
      line("tl-oil-gas-facilities-pipelines-line", "pipelines", 4, constGetter("pipeline"), { lineWidth: { pipeline: [1, 2.2] } }),
      point("tl-oil-gas-facilities-facilities-circle", "facilities", 4, constGetter("facility")),
    ],
    cats: OGF_CATS,
    title: { props: ["name"], fallback: l3("油氣設施", "Oil and gas facility", "石油・ガス施設") },
    fields: [NAME_F, OP, ORIG("kind"), ID("osm_id")],
    legendNotes: [l3("OSM 油氣管線 3 條與油品儲槽 1 處（補缺用）；海底與跨境管線多未標註", "OSM: 3 oil and gas pipelines and 1 oil storage site (gap-filling); subsea and cross-border pipelines are mostly unmapped", "OSM：石油・ガスパイプライン 3 本と油貯蔵 1 か所（補完用）。海底・越境のパイプラインは多くが未記載"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("油氣設施", "oil and gas facilities", "石油・ガス施設"),
  }),
  D("tlPowerGeneration", "power_generation", "power-generation", {
    srcMaxzoom: 14, color: "#ffa41b", count: 22,
    parts: [point("tl-power-generation-circle", "gen", 4, mapGetter("source", { solar: "solar" }, "thermal"))],
    cats: GEN_CATS,
    title: { props: ["name"], fallback: l3("發電設施", "Power generation", "発電設備") },
    fields: [NAME_F, OP, { prop: "plant_output", label: l3("裝置容量（OSM）", "Output (OSM)", "出力（OSM）") }, { prop: "plant_source", label: l3("燃料（OSM）", "Fuel (OSM)", "燃料（OSM）") }, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 發電設施 22 處（太陽光電 17、電廠 4、柴油發電機 1；電廠含 119 MW、136 MW 等標註容量）", "OSM power generation: 22 (solar 17, plants 4, diesel generator 1; plants carry mapped capacities such as 119 MW and 136 MW)", "OSM 発電設備 22 か所（太陽光 17・発電所 4・ディーゼル発電機 1。発電所には 119 MW・136 MW などの出力注記あり）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("發電設施", "power generation", "発電設備"),
  }),
  D("tlPowerGrid", "power_grid", "power-grid", {
    srcMaxzoom: 14, color: "#ef4614", count: 1_462,
    parts: [
      line("tl-power-grid-lines-line", "lines", 4, mapGetter("power", { line: "line", minor_line: "minor_line" }, "line"), { lineWidth: { line: [1, 2], minor_line: [0.6, 1.4] } }),
      point("tl-power-grid-substations-circle", "substations", 4, constGetter("substation")),
      point("tl-power-grid-towers-circle", "towers", 9, constGetter("tower"), { small: true }),
    ],
    cats: GRID_CATS,
    title: { props: ["name"], fallback: l3("電網設施", "Grid asset", "電力設備") },
    fields: [NAME_F, ORIG("power"), ID("osm_id")],
    legendNotes: [l3("OSM 電網：輸配電線 52 條、變電站 17 處、鐵塔與電桿 1,393 個（鐵塔放大到 z9 起才顯示）", "OSM grid: 52 power lines, 17 substations and 1,393 towers or poles (towers appear from z9)", "OSM 電力網：送配電線 52 本・変電所 17 か所・鉄塔と電柱 1,393 本（鉄塔は z9 以上で表示）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("電網", "power grid", "電力網"),
  }),
  // ───────── 環境氣候 ─────────
  D("tlNdviPost", "ndvi_post", "ndvi-post", {
    srcMaxzoom: 12, color: "#5ab4ac", count: 65,
    parts: [fill("tl-ndvi-post-fill", "posts", 4, bandGetter("ndvi_anomaly_pct", NDVI_BREAKS, NDVI_IDS))],
    cats: NDVI_CATS, legendTitleNote: l3("植被距平（最近一期 NDVI 對長期平均，各 post）", "Vegetation anomaly (latest NDVI vs long-term mean, by post)", "植生偏差（最新 NDVI の長期平均との差、post 別）"),
    title: { props: ["post_name"], fallback: l3("植被狀況", "Vegetation condition", "植生状況") },
    fields: [
      PCT("ndvi_anomaly_pct", "NDVI 距平", "NDVI anomaly", "NDVI 偏差"), NUM("ndvi", "NDVI（最近一期）", "NDVI (latest)", "NDVI（最新）", { digits: 3 }),
      NUM("ndvi_longterm_avg", "NDVI 長期平均", "NDVI long-term mean", "NDVI 長期平均", { digits: 3 }), NUM("vegetation_condition_index", "植被狀況指數 VCI", "Vegetation Condition Index", "植生状況指数 VCI", { digits: 1 }),
      { prop: "latest_date", label: l3("資料日期", "Data date", "データ日") }, { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
    ],
    legendNotes: [l3("WFP／VAM 各 post 最近一期 NDVI 與長期平均的百分比差（MODIS／VIIRS 衍生）：棕＝偏乾、綠＝偏綠；65 個 post 中 64 個有值，Nain Feto 缺值顯示「無資料」灰色", "WFP/VAM latest NDVI vs the long-term mean by post (MODIS/VIIRS-derived): brown is drier and green is greener; 64 of 65 posts have values and Nain Feto is missing and shows gray “No data”", "WFP/VAM の post 別の最新 NDVI と長期平均の差（MODIS/VIIRS 由来）：茶＝乾燥傾向、緑＝緑が濃い。65 post 中 64 に値があり、ナイン・フェトは欠損でグレーの「データなし」")],
    popupNotes: [], sourceOrg: "WFP VAM（Subnational NDVI，經 HDX）；MODIS／VIIRS 衍生", sourceUrl: "https://data.humdata.org/dataset/fd5fef63-778b-4c16-b453-428cb4196968/resource/0fe73aa8-55ac-4232-9190-19618a9c6f92/download/tls-ndvi-subnat-5ytd.csv",
    license: CCBY4, opacity: 0.3, loading: loading("植被狀況", "vegetation condition", "植生状況"),
  }),
  D("tlUrbanTrees", "urban_trees", "urban-trees", {
    srcMaxzoom: 14, color: "#0c9743", count: 2_671,
    parts: [
      line("tl-urban-trees-rows-line", "tree_rows", 9, constGetter("row"), { lineWidth: { row: [0.8, 1.6] } }),
      point("tl-urban-trees-trees-circle", "trees", 9, constGetter("tree"), { small: true }),
    ],
    cats: TREE_CATS,
    title: { props: [], fallback: l3("樹木", "Tree", "樹木") },
    fields: [ID("osm_id")],
    legendNotes: [l3("OSM 單株樹木 2,396 株與行道樹列 275 條；放大到 z9 起才顯示，多集中在 Dili 一帶", "OSM single trees (2,396) and tree rows (275); visible from z9 and concentrated around Dili", "OSM 単木 2,396 本と並木 275 列。z9 以上で表示、ディリ周辺に集中"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("樹木", "trees", "樹木"),
  }),
  // ───────── 災害 ─────────
  D("tlEarthquakes", "earthquakes", "earthquakes", {
    srcMaxzoom: 14, color: "#ef4614", count: 261,
    parts: [point("tl-earthquakes-circle", "events", 4, bandGetter("mag", QUAKE_BREAKS, ["q4", "q45", "q5", "q6"]), { largeOnTop: { fillOpacity: 0.55 } })],
    cats: QUAKE_CATS,
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      NUM("mag", "規模", "Magnitude", "規模", { digits: 1 }), { prop: "mag_type", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" },
      NUM("depth_km", "深度", "Depth", "深さ", { unit: "km", digits: 1 }), { prop: "time", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") }, ID("event_id"),
    ],
    legendNotes: [l3("USGS ComCat 2000 年起、東帝汶周邊 M4.0 以上地震 261 筆（最大 M6.2）；多數在海上或周邊海域", "USGS ComCat earthquakes of M4.0 and above around Timor-Leste since 2000: 261 events (max M6.2); most are offshore", "USGS ComCat の 2000 年以降、東ティモール周辺の M4.0 以上の地震 261 件（最大 M6.2）。多くは沖合")],
    popupNotes: [], sourceOrg: "U.S. Geological Survey（ComCat，earthquake.usgs.gov）", sourceUrl: "https://earthquake.usgs.gov/earthquakes/search/",
    license: PD, opacity: 0.85, loading: loading("地震", "earthquakes", "地震"),
  }),
  D("tlFloodExposure", "flood_exposure", "flood-exposure", {
    srcMaxzoom: 12, color: "#3182bd", count: 65,
    parts: [fill("tl-flood-exposure-fill", "posts", 4, bandGetter("RP100_pop_u15_30cm", FLOOD_BREAKS, FLOOD_IDS))],
    cats: FLOOD_CATS, legendTitleNote: l3("百年洪水淹水 30 cm 以上暴露的 15 歲以下人口（推估）", "Under-15s exposed to 30 cm+ flooding in a 100-year event (estimate)", "100 年洪水で 30 cm 以上浸水にさらされる 15 歳未満人口（推計）"),
    title: { props: ["post_name"], fallback: l3("洪水暴露", "Flood exposure", "洪水暴露") },
    fields: [
      NUM("RP100_pop_u15_30cm", "百年洪水：15 歲以下暴露人口（推估）", "100-year: under-15s exposed (estimate)", "100 年洪水：15 歳未満の暴露人口（推計）"),
      NUM("RP100_female_pop_30cm", "百年洪水：女性暴露人口（推估）", "100-year: women exposed (estimate)", "100 年洪水：女性の暴露人口（推計）"),
      NUM("RP100_children_u5_30cm", "百年洪水：5 歲以下暴露人口（推估）", "100-year: under-5s exposed (estimate)", "100 年洪水：5 歳未満の暴露人口（推計）"),
      NUM("RP100_elderly_30cm", "百年洪水：長者暴露人口（推估）", "100-year: elderly exposed (estimate)", "100 年洪水：高齢者の暴露人口（推計）"),
      NUM("RP10_pop_u15_30cm", "十年洪水：15 歲以下暴露人口（推估）", "10-year: under-15s exposed (estimate)", "10 年洪水：15 歳未満の暴露人口（推計）"),
      NUM("RP500_pop_u15_30cm", "五百年洪水：15 歲以下暴露人口（推估）", "500-year: under-15s exposed (estimate)", "500 年洪水：15 歳未満の暴露人口（推計）"),
      { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
    ],
    legendNotes: [l3("HeiGIT 風險指標（模型推估，重現期 10／50／100／500 年）：只有 22 個 post 有暴露人口，其餘為 0（模型未算出暴露）；來源的農地、教育設施、基層醫療三組欄位 65 個 post 全為 0，沒有資訊量，不放進圖例與 popup", "HeiGIT risk indicators (modelled estimates, return periods 10/50/100/500 years): only 22 posts have exposed population and the rest are 0 (no exposure modelled); the source's crops, education and primary-healthcare columns are 0 in all 65 posts, carry no information and are left out of the legend and popup", "HeiGIT リスク指標（モデル推計、再現期間 10・50・100・500 年）：暴露人口があるのは 22 post のみで、残りは 0（モデルで暴露なし）。出典の農地・教育施設・一次医療の列は 65 post すべて 0 で情報がないため、凡例とポップアップから除外")],
    popupNotes: [], sourceOrg: "HeiGIT Risk Assessment Indicators，經 HDX", sourceUrl: "https://hot.storage.heigit.org/heigit-hdx-public/risk_assessment_inputs/tls/TLS_ADM2_flood_exposure.csv",
    license: CCBYSA4, opacity: 0.3, loading: loading("洪水暴露", "flood exposure", "洪水暴露"),
  }),
  D("tlGar15Exposure", "gar15_exposure", "gar15-exposure", {
    srcMaxzoom: 14, color: "#ef4614", count: 775,
    parts: [point("tl-gar15-exposure-circle", "cells", 4, bandGetter("tot_pob", GAR_BREAKS, GAR_IDS))],
    cats: GAR_CATS, legendTitleNote: l3("格點人口（GAR15，2015 年推估）", "Grid-cell population (GAR15, 2015 estimate)", "格子の人口（GAR15、2015 年推計）"),
    title: { props: ["post_name"], fallback: l3("暴露格點", "Exposure cell", "暴露格子") },
    fields: [
      NUM("tot_pob", "格點人口（2015 推估）", "Cell population (2015 estimate)", "格子人口（2015 年推計）", { digits: 0 }),
      NUM("tot_val", "資本存量（GAR15 原單位，2015 推估）", "Capital stock (GAR15 units, 2015 estimate)", "資本ストック（GAR15 の単位、2015 年推計）", { digits: 2 }),
      ID("cell_id"), ...LC_FIELDS,
    ],
    legendNotes: [l3("UNDRR GAR15 全球暴露資料集（2015 年基準的舊版推估，模型格點 775 個）：已被 2022 普查取代，只當資本存量與暴露的歷史參考；授權條款來源未明確寫出，標「其他」", "UNDRR GAR15 Global Exposure Dataset (older 2015-baseline estimates, 775 model cells): superseded by the 2022 census and kept only as a historical reference for capital stock and exposure; the source terms are not explicit, so the licence reads “other”", "UNDRR GAR15 全球暴露データセット（2015 年基準の旧推計、モデル格子 775 個）：2022 年国勢調査に置き換わっており、資本ストックと暴露の歴史的参考としてのみ掲載。出典の条件が明記されていないためライセンスは「その他」")],
    popupNotes: [], sourceOrg: "UNDRR（GAR15 Global Exposure Dataset，經 HDX）", sourceUrl: "https://data.humdata.org/dataset/d0b6f5d1-cd1d-404c-93bc-46bc4cd14891/resource/7a49b43f-857c-40be-8d1d-0c358a642b47/download/tls.zip",
    license: OTHER_LIC, opacity: 0.75, loading: loading("暴露格點", "exposure cells", "暴露格子"),
  }),
  D("tlHazardEvents", "hazard_events", "hazard-events", {
    srcMaxzoom: 14, color: "#d749c7", count: 52,
    parts: [
      line("tl-hazard-events-tracks-line", "cyclone_tracks", 4, constGetter("track"), { lineWidth: { track: [0.8, 1.6] } }),
      point("tl-hazard-events-events-circle", "events", 4, mapGetter("event", HAZ_MAP, "other")),
    ],
    cats: HAZ_CATS,
    title: { props: ["glide_number", "sid"], fallback: l3("災害事件", "Hazard event", "災害事象") },
    fields: [
      { prop: "event", label: l3("事件類型（GLIDE）", "Event type (GLIDE)", "事象種別（GLIDE）"), kind: "code" }, { prop: "year", label: l3("年", "Year", "年"), kind: "year" },
      { prop: "month", label: l3("月", "Month", "月") }, { prop: "source", label: l3("通報來源", "Reporting source", "報告元") },
      { prop: "basin", label: l3("海盆（IBTrACS）", "Basin (IBTrACS)", "海域（IBTrACS）"), kind: "code" }, { prop: "start_time", label: l3("氣旋起始", "Cyclone start", "サイクロン開始") }, { prop: "end_time", label: l3("氣旋結束", "Cyclone end", "サイクロン終了") },
    ],
    legendNotes: [l3("GLIDE 災害事件 13 筆（洪水 6、乾旱 2、疫病 2、暴洪 2、氣旋 1；日期為 GLIDE 登錄，缺值為空白，不補 0）與 IBTrACS 氣旋路徑 39 段；路徑只在 z4–9 顯示", "GLIDE hazard events: 13 (floods 6, droughts 2, epidemics 2, flash floods 2, cyclone 1; dates as registered in GLIDE, blanks left blank and never filled with 0) and 39 IBTrACS cyclone track segments; tracks show at z4–9 only", "GLIDE 災害事象 13 件（洪水 6・干ばつ 2・感染症 2・鉄砲水 2・サイクロン 1。日付は GLIDE の登録どおりで、欠損は空欄のまま 0 で埋めない）と IBTrACS サイクロン経路 39 区間。経路は z4–9 のみ表示")],
    popupNotes: [], sourceOrg: "GLIDE（ADRC）經 HDX；© NOAA NCEI IBTrACS v04r01，經 HDX", sourceUrl: "https://data.humdata.org/dataset/5ec88525-5ac7-4233-b41d-00ebfa8ab596/resource/cd28656b-5f40-46bb-b902-e0e85228759b/download/tls_glide_events.geojson",
    license: CCBY3IGO, opacity: 0.85, loading: loading("災害事件", "hazard events", "災害事象"),
  }),
  // ───────── 醫療 ─────────
  D("tlHealthFacilities", "health_facilities", "health-facilities", {
    srcMaxzoom: 14, color: "#ef4614", count: 284,
    parts: [point("tl-health-facilities-circle", "facilities", 4, raw("kind"))],
    cats: HEALTH_CATS,
    title: { props: ["name"], fallback: l3("醫療設施", "Health facility", "医療施設") },
    fields: [NAME_F, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 醫療設施 284 處（醫院 169、診所與衛生中心 74、藥局 26、醫師診所 15）；醫院數含 OSM 標為 hospital 的衛生站，不等於床位規模", "OSM health facilities: 284 (hospitals 169, clinics and health centres 74, pharmacies 26, doctors 15); the hospital count includes health posts tagged hospital in OSM and does not reflect bed capacity", "OSM 医療施設 284 か所（病院 169・診療所と保健センター 74・薬局 26・医院 15）。病院数は OSM で hospital とタグ付けされた保健所を含み、病床規模を表さない"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("醫療設施", "health facilities", "医療施設"),
  }),
  D("tlHeigitAccess", "heigit_access", "heigit-access", {
    srcMaxzoom: 12, color: "#b73779", count: 65,
    parts: [fill("tl-heigit-access-fill", "posts", 4, bandGetter("access_pop_hospitals_1h", ACCESS_BREAKS, ACCESS_IDS))],
    cats: ACCESS_CATS, legendTitleNote: l3("1 小時內可到醫院的人口（推估，各 post）", "Population within 1 hour of a hospital (estimate, by post)", "病院まで 1 時間以内の人口（推計、post 別）"),
    title: { props: ["post_name"], fallback: l3("設施可及性", "Facility access", "施設アクセス") },
    fields: [
      NUM("access_pop_hospitals_1h", "1 小時內可到醫院人口（推估）", "Population within 1 h of a hospital (estimate)", "病院 1 時間圏の人口（推計）"),
      NUM("access_pop_hospitals_30min", "30 分鐘內可到醫院人口（推估）", "Population within 30 min of a hospital (estimate)", "病院 30 分圏の人口（推計）"),
      NUM("access_pop_hospitals_2h", "2 小時內可到醫院人口（推估）", "Population within 2 h of a hospital (estimate)", "病院 2 時間圏の人口（推計）"),
      NUM("access_pop_primary_healthcare_1h", "1 小時內可到基層醫療人口（推估）", "Population within 1 h of primary care (estimate)", "一次医療 1 時間圏の人口（推計）"),
      NUM("access_pop_education_5km", "5 公里內可到學校人口（推估）", "Population within 5 km of a school (estimate)", "学校 5 km 圏の人口（推計）"),
      NUM("access_pop_education_10km", "10 公里內可到學校人口（推估）", "Population within 10 km of a school (estimate)", "学校 10 km 圏の人口（推計）"),
      { prop: "mun_name", label: l3("縣市（municipality）", "Municipality", "県（municipality）") },
    ],
    legendNotes: [l3("HeiGIT 風險指標（路網與設施位置的模型推估）：各 post 在 30 分鐘、1、2 小時內到得了醫院、基層醫療，以及 5、10、20 公里內到得了學校的人口；數值為人口，不是比例，各 post 人口規模不同", "HeiGIT risk indicators (modelled from the road network and facility locations): people in each post who can reach a hospital or primary care within 30 min, 1 h or 2 h, or a school within 5, 10 or 20 km; values are people, not shares, and posts differ in size", "HeiGIT リスク指標（道路網と施設位置からのモデル推計）：各 post で病院・一次医療に 30 分・1・2 時間以内、学校に 5・10・20 km 以内で到達できる人口。割合ではなく人数で、post の人口規模は異なる")],
    popupNotes: [], sourceOrg: "HeiGIT（Heidelberg Institute for Geoinformation Technology）Risk Assessment Indicators，經 HDX；路網資料 © OpenStreetMap contributors", sourceUrl: "https://hot.storage.heigit.org/heigit-hdx-public/risk_assessment_inputs/tls/TLS_ADM2_access.csv",
    license: CCBYSA4, opacity: 0.3, loading: loading("設施可及性", "facility access", "施設アクセス"),
  }),
  // ───────── 基礎建設 ─────────
  D("tlIatiAidLocations", "iati_aid_locations", "iati-aid-locations", {
    srcMaxzoom: 14, color: "#00b6a6", count: 1_772,
    parts: [point("tl-iati-aid-locations-circle", "locations", 4, mapGetter("status", AID_MAP, "other"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.5, opacity: 0.5, stroke: 0 } })],
    cats: AID_CATS, defaultCats: ["impl", "final", "pipeline", "other"],
    title: { props: ["title"], fallback: l3("援助專案", "Aid activity", "援助事業") },
    fields: [
      { prop: "reporting_org", label: l3("報告機構", "Reporting organisation", "報告機関") }, { prop: "status", label: l3("專案狀態", "Status", "状況") },
      { prop: "location_name", label: l3("地點名稱", "Location name", "地点名") }, { prop: "start", label: l3("開始日", "Start", "開始日") }, { prop: "end", label: l3("結束日", "End", "終了日") },
      ID("aid"),
    ],
    legendNotes: [l3("IATI 登錄的援助專案地點 1,772 筆（執行中 635、收尾中 679、已結案 276、規劃中 182）；一個專案可有多個地點，座標精度各異（多為縣市或城鎮等級），金額欄幣別混雜，不在此顯示", "IATI-registered aid activity locations: 1,772 (implementation 635, finalisation 679, closed 276, pipeline 182); one activity can have several locations, coordinate precision varies (mostly municipality or town level), and amount columns mix currencies so they are not shown here", "IATI 登録の援助事業の地点 1,772 件（実施中 635・完了手続き中 679・終了 276・計画中 182）。1 事業に複数地点があり、座標精度はまちまち（県・町レベルが多い）。金額列は通貨が混在するためここでは表示しない"), l3("預設不顯示已結案專案", "Closed activities are hidden by default", "終了済みの事業は既定で非表示")],
    popupNotes: [], sourceOrg: "IATI Registry 各報告機構（經 HDX 彙整）", sourceUrl: "https://data.humdata.org/dataset/c61c654c-ffcb-4d81-8a40-6022cbf81c13/resource/ad614592-d545-4224-95c1-b4a3eaae3cfd/download/iati-activity-locations-in-timor-leste.csv",
    license: CCBY4, opacity: 0.8, loading: loading("援助專案", "aid activities", "援助事業"),
  }),
  D("tlPublicWorksProjects", "public_works_projects", "public-works-projects", {
    srcMaxzoom: 14, color: "#ffa41b", count: 133,
    parts: [point("tl-public-works-projects-circle", "projects", 4, mapGetter("sector", WORKS_MAP, "other"))],
    cats: WORKS_CATS,
    title: { props: ["name"], fallback: l3("公共工程案", "Public works project", "公共工事") },
    fields: [
      NUM("progress_percent", "進度", "Progress", "進捗", { digits: 1, unit: "%" }), { prop: "status", label: l3("狀態", "Status", "状況") },
      NUM("contract_value", "合約金額（USD）", "Contract value (USD)", "契約額（USD）"), { prop: "start_date", label: l3("開工日", "Start date", "開始日") }, { prop: "end_date", label: l3("預定完工日", "End date", "完了予定日") },
      { prop: "contract_no", label: l3("合約編號", "Contract number", "契約番号"), kind: "code" }, { prop: "municipality", label: l3("縣市", "Municipality", "県") },
    ],
    legendNotes: [l3("公共工程部（MOP）公開資料中有座標的 133 件工程（防洪 81、道路 48、橋梁 3、公共建築 1；施工中 113、完工 20）；只含有座標者，不是全部工程", "Ministry of Public Works (MOP) projects with coordinates: 133 (flood control 81, roads 48, bridges 3, public building 1; ongoing 113, completed 20); only projects with coordinates, not all projects", "公共事業省（MOP）の公開データで座標のある工事 133 件（洪水対策 81・道路 48・橋 3・公共建築 1。施工中 113・完工 20）。座標のあるものだけで、全工事ではない")],
    popupNotes: LOC_NOTES, sourceOrg: "Ministério das Obras Públicas（MOP）Timor-Leste，open-data projects.csv", sourceUrl: "https://mop.gov.tl/tt/open-data/projects.csv",
    license: UNSTATED, loading: loading("公共工程", "public works", "公共工事"),
  }),
  // ───────── 海洋 ─────────
  D("tlMarineEez", "marine_eez", "marine-eez", {
    srcMaxzoom: 10, color: "#2d82ff", count: 2,
    parts: [
      line("tl-marine-eez-line", "eez", 4, constGetter("all"), { lineWidth: { all: [0.8, 1.6] } }),
      fill("tl-marine-eez-fill", "eez", 4, constGetter("all"), { fillOpacity: 0.7 }),
    ],
    cats: [idc("all", BLUE, "專屬經濟海域（含與澳洲共管的聯合區）", "Exclusive economic zone (including the joint area with Australia)", "排他的経済水域（オーストラリアとの共同区域を含む）")],
    title: { props: ["name"], fallback: l3("專屬經濟海域", "Exclusive economic zone", "排他的経済水域") },
    fields: [{ prop: "territory", label: l3("領域", "Territory", "領域") }, { prop: "sovereign", label: l3("主權國", "Sovereign", "主権国") }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "mrgid", label: l3("Marine Regions 編號", "Marine Regions ID", "Marine Regions ID"), kind: "code" }],
    legendNotes: [l3("Marine Regions 海洋邊界 v12 的東帝汶專屬經濟海域與聯合區；範圍是海上界線，遠大於陸地，低縮放時只畫細線，放大後才看得到面", "Marine Regions Maritime Boundaries v12: the Timor-Leste EEZ and the joint area; these are sea boundaries much larger than the land and draw only a thin outline at low zoom, with the fill visible once zoomed in", "Marine Regions Maritime Boundaries v12 の東ティモール EEZ と共同区域。海上の境界で陸地よりはるかに広く、低ズームでは細い輪郭のみで、拡大すると面が見える")],
    popupNotes: [], sourceOrg: "Flanders Marine Institute（VLIZ），Maritime Boundaries v12（marineregions.org）", sourceUrl: "https://www.marineregions.org/",
    license: CCBY4, opacity: 0.3, loading: loading("專屬經濟海域", "exclusive economic zone", "排他的経済水域"),
  }),
  // ───────── 運動休閒、服務、旅遊 ─────────
  D("tlSportsVenues", "sports_venues", "sports-venues", {
    srcMaxzoom: 14, color: "#0c9743", count: 356,
    parts: [point("tl-sports-venues-circle", "venues", 4, raw("kind"), { small: true })],
    cats: SPORT_CATS,
    title: { props: ["name"], fallback: l3("運動場館", "Sports venue", "スポーツ施設") },
    fields: [NAME_F, { prop: "sport", label: l3("運動項目（OSM）", "Sport (OSM)", "競技（OSM）") }, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 運動場館 356 處（球場與場地 293、游泳池 34、運動中心 11、體育場 9、健身中心 8、體育館 1）", "OSM sports venues: 356 (pitches 293, swimming pools 34, sports centres 11, stadiums 9, fitness centres 8, sports hall 1)", "OSM スポーツ施設 356 か所（競技場 293・プール 34・スポーツセンター 11・スタジアム 9・フィットネス 8・体育館 1）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("運動場館", "sports venues", "スポーツ施設"),
  }),
  D("tlBanksAtm", "banks_atm", "banks-atm", {
    srcMaxzoom: 14, color: "#2d82ff", count: 68,
    parts: [point("tl-banks-atm-circle", "points", 4, raw("kind"))],
    cats: BANK_CATS,
    title: { props: ["operator"], fallback: l3("金融據點", "Financial point", "金融拠点") },
    fields: [OP, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 銀行與提款機 68 處（銀行 34、提款機 30、保險 2、匯款 2）", "OSM banks and ATMs: 68 (banks 34, ATMs 30, insurance 2, money transfer 2)", "OSM 銀行と ATM 68 か所（銀行 34・ATM 30・保険 2・送金 2）"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("銀行與提款機", "banks and ATMs", "銀行と ATM"),
  }),
  D("tlPostalServices", "postal_services", "postal-services", {
    srcMaxzoom: 14, color: "#ffa41b", count: 546,
    parts: [point("tl-postal-services-circle", "points", 4, raw("kind"), { small: true })],
    cats: POST_CATS,
    title: { props: ["name"], fallback: l3("郵局與商店", "Post office or shop", "郵便局・店舗") },
    fields: [NAME_F, ORIG("kind"), ...LC_FIELDS],
    legendNotes: [l3("OSM 郵局 3、市集 97、超市 74、便利商店與小賣店 372（共 546 處）；郵局很少，小賣店（kiosk）占多數", "OSM post offices 3, marketplaces 97, supermarkets 74 and convenience shops or kiosks 372 (546 in total); post offices are few and kiosks are the majority", "OSM 郵便局 3・市場 97・スーパー 74・コンビニと売店 372（計 546 か所）。郵便局は少なく売店（kiosk）が大半"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("郵局與商店", "post offices and shops", "郵便局・店舗"),
  }),
  D("tlNatureAttractions", "nature_attractions", "nature-attractions", {
    srcMaxzoom: 14, color: "#00daff", count: 358,
    parts: [point("tl-nature-attractions-circle", "sites", 4, raw("kind"), { small: true })],
    cats: NATURE_CATS,
    title: { props: [], fallback: l3("自然景點", "Natural attraction", "自然景勝") },
    fields: [ORIG("kind"), ID("osm_id")],
    legendNotes: [l3("OSM 自然景點 358 處（海灘 155、山峰 94、景點 62、觀景點 29、露營地 8、洞口 7、野餐地 2、溫泉 1）；多數沒有名稱", "OSM natural attractions: 358 (beaches 155, peaks 94, attractions 62, viewpoints 29, camp sites 8, cave entrances 7, picnic sites 2, hot spring 1); most have no name", "OSM 自然景勝 358 か所（ビーチ 155・山頂 94・観光地 62・展望台 29・キャンプ場 8・洞窟 7・ピクニック場 2・温泉 1）。名称のないものが多い"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("自然景點", "natural attractions", "自然景勝"),
  }),
  D("tlStayEat", "stay_eat", "stay-eat", {
    srcMaxzoom: 14, color: "#2d82ff", count: 529,
    parts: [point("tl-stay-eat-circle", "places", 4, raw("kind"), { small: true })],
    cats: STAY_CATS,
    title: { props: ["name"], fallback: l3("旅宿與餐飲", "Lodging or dining", "宿泊・飲食") },
    fields: [NAME_F, ORIG("kind"), { prop: "stars", label: l3("星級（OSM）", "Stars (OSM)", "星（OSM）") }, ...LC_FIELDS],
    legendNotes: [l3("OSM 旅宿與餐飲 529 處（餐廳 263、旅館 95、民宿 76、咖啡館 45、青旅 20 等）；約一半在 Dili", "OSM lodging and dining: 529 (restaurants 263, hotels 95, guest houses 76, cafés 45, hostels 20 and others); about half are in Dili", "OSM 宿泊・飲食 529 か所（レストラン 263・ホテル 95・ゲストハウス 76・カフェ 45・ホステル 20 ほか）。約半数がディリ"), OSM_NOTE],
    popupNotes: LOC_NOTES, sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("旅宿與餐飲", "lodging and dining", "宿泊・飲食"),
  }),
  // ───────── 交通 ─────────
  D("tlRoads", "roads", "roads", {
    srcMaxzoom: 14, color: "#ef4614", count: 14_505,
    parts: [
      line("tl-roads-minor-line", "minor", 9, mapGetter("highway", ROAD_MAP, "minor"), { lineWidth: { minor: [0.3, 0.9], service: [0.25, 0.7] } }),
      line("tl-roads-major-line", "major", 4, mapGetter("highway", ROAD_MAP, "minor"), { lineWidth: { motorway: [1.2, 2.6], trunk: [1, 2.4], primary: [0.9, 2], secondary: [0.7, 1.6], tertiary: [0.6, 1.3], minor: [0.3, 0.9] } }),
    ],
    cats: ROAD_CATS, defaultCats: ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"],
    title: { props: ["name", "ref"], fallback: l3("道路", "Road", "道路") },
    fields: [ORIG("highway"), { prop: "surface", label: l3("路面（OSM）", "Surface (OSM)", "路面（OSM）") }, ID("osm_id")],
    legendNotes: [l3("OSM 道路 14,505 段（幹線與主次要 1,846 段、地方與服務道路 12,659 段；地方道路放大到 z9 起才顯示）", "OSM roads: 14,505 segments (1,846 major segments and 12,659 local or service segments; local roads appear from z9)", "OSM 道路 14,505 区間（幹線・主要・二級 1,846 区間、地方・サービス道路 12,659 区間。地方道路は z9 以上で表示）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("道路", "roads", "道路"),
  }),
  D("tlTrailsTracks", "trails_tracks", "trails-tracks", {
    srcMaxzoom: 14, color: "#0c9743", count: 5_554,
    parts: [line("tl-trails-tracks-line", "ways", 9, mapGetter("highway", TRAIL_MAP, "path"), { lineWidth: { path: [0.3, 1], track: [0.3, 1], footway: [0.3, 1] } })],
    cats: TRAIL_CATS,
    title: { props: ["name"], fallback: l3("步道與林道", "Trail or track", "小道・林道") },
    fields: [ORIG("highway"), { prop: "surface", label: l3("路面（OSM）", "Surface (OSM)", "路面（OSM）") }, ID("osm_id")],
    legendNotes: [l3("OSM 步道、林道與農路 5,554 段（小徑 2,621、林道 2,036、人行道與階梯 897）；放大到 z9 起才顯示", "OSM trails, tracks and farm roads: 5,554 segments (paths 2,621, tracks 2,036, footways and steps 897); visible from z9", "OSM 小道・林道・農道 5,554 区間（小道 2,621・林道 2,036・歩道と階段 897）。z9 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("步道與林道", "trails and tracks", "小道・林道"),
  }),
  D("tlBridgesTunnels", "bridges_tunnels", "bridges-tunnels", {
    srcMaxzoom: 14, color: "#ef4614", count: 759,
    parts: [
      line("tl-bridges-tunnels-tunnels-line", "tunnels", 7, constGetter("tunnel"), { lineWidth: { tunnel: [1, 2] } }),
      line("tl-bridges-tunnels-bridges-line", "bridges", 7, constGetter("bridge"), { lineWidth: { bridge: [1, 2.2] } }),
    ],
    cats: BRIDGE_CATS,
    title: { props: ["name"], fallback: l3("橋梁或隧道", "Bridge or tunnel", "橋・トンネル") },
    fields: [{ prop: "highway", label: l3("道路等級（OSM）", "Road class (OSM)", "道路等級（OSM）") }, { prop: "bridge", label: l3("橋型（OSM）", "Bridge type (OSM)", "橋の種類（OSM）") }, { prop: "tunnel", label: l3("隧道型（OSM）", "Tunnel type (OSM)", "トンネルの種類（OSM）") }, ID("osm_id")],
    legendNotes: [l3("OSM 橋梁 711 段與隧道 48 段（隧道含涵洞與騎樓通道，真正的山岳隧道很少）；放大到 z7 起才顯示", "OSM bridges (711 segments) and tunnels (48, including culverts and building passages, with very few real mountain tunnels); visible from z7", "OSM 橋 711 区間とトンネル 48 区間（暗渠・建物通路を含み、本格的な山岳トンネルはごく少ない）。z7 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("橋梁與隧道", "bridges and tunnels", "橋・トンネル"),
  }),
  D("tlFerryRoutes", "ferry_routes", "ferry-routes", {
    srcMaxzoom: 14, color: "#00daff", count: 12,
    parts: [line("tl-ferry-routes-line", "routes", 4, constGetter("all"), { lineWidth: { all: [1, 2.2] } })],
    cats: [idc("all", CYAN, "渡輪航線", "Ferry route", "フェリー航路")],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [{ prop: "from", label: l3("起點", "From", "起点") }, { prop: "to", label: l3("終點", "To", "終点") }, OP, ID("osm_id")],
    legendNotes: [l3("OSM 渡輪航線 12 條（Dili–Atauro、Dili–Oecusse，以及與印尼 Kupang、Atapupu 等的跨境航線）", "OSM ferry routes: 12 (Dili–Atauro, Dili–Oecusse and cross-border routes to Kupang, Atapupu and others in Indonesia)", "OSM フェリー航路 12 本（ディリ〜アタウロ、ディリ〜オエクシ、インドネシアのクパン・アタププなどへの越境航路）"), OSM_NOTE],
    popupNotes: [OFFSHORE], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  }),
  CONST_POINT("tlParking", "parking", "parking", "#2d82ff", 117, l3("停車場", "Parking", "駐車場"), {
    title: { props: ["name"], fallback: l3("停車場", "Parking", "駐車場") },
    fields: [NAME_F, { prop: "amenity", label: l3("類型（OSM amenity）", "Type (OSM amenity)", "種別（OSM amenity）") }, ID("osm_id")],
    legendNotes: [l3("OSM 停車場 117 處（停車場 110、車位 7）", "OSM parking: 117 (parking lots 110, spaces 7)", "OSM 駐車場 117 か所（駐車場 110・駐車スペース 7）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, fetchedAt: TL_FETCHED_AT, loading: loading("停車場", "parking", "駐車場"),
  }, "parking", 14, true),
  D("tlPortsAirports", "ports_airports", "ports-airports", {
    srcMaxzoom: 14, color: "#978fff", count: 32,
    parts: [point("tl-ports-airports-circle", "hubs", 4, raw("kind"))],
    cats: HUB_CATS,
    title: { props: ["name"], fallback: l3("機場、港口或碼頭", "Airport, port or terminal", "空港・港・ターミナル") },
    fields: [NAME_F, ORIG("kind"), ID("osm_id")],
    legendNotes: [l3("OSM 機場 8、直升機坪 10、渡輪碼頭 9、棧橋 3、工業港區 2（共 32 處）", "OSM aerodromes 8, helipads 10, ferry terminals 9, piers 3 and industrial port areas 2 (32 in total)", "OSM 空港 8・ヘリパッド 10・フェリーターミナル 9・桟橋 3・工業港区 2（計 32 か所）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("機場與港口", "airports and ports", "空港・港"),
  }),
  D("tlAirportsOurairports", "airports_ourairports", "airports-ourairports", {
    srcMaxzoom: 14, color: "#00daff", count: 13,
    parts: [point("tl-airports-ourairports-circle", "airports", 4, raw("type"))],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [{ prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" }, NUM("elevation_ft", "標高", "Elevation", "標高", { unit: "ft" }), ORIG("type")],
    legendNotes: [l3("OurAirports 東帝汶機場名冊 13 筆（大型 2、中型 2、小型 7、直升機場 2）；名冊的類型依 OurAirports 標註，與實際營運規模不一定相符", "OurAirports register for Timor-Leste: 13 (large 2, medium 2, small 7, heliports 2); types follow OurAirports tagging and may not match actual operations", "OurAirports の東ティモール空港名簿 13 件（大型 2・中型 2・小型 7・ヘリポート 2）。種別は OurAirports の分類で、実際の運用規模と一致しないことがある")],
    popupNotes: [], sourceOrg: "OurAirports（ourairports.com，HDX 轉存，public domain）", sourceUrl: "https://davidmegginson.github.io/ourairports-data/airports.csv",
    license: PD, loading: loading("機場", "airports", "空港"),
  }),
  // ───────── 水資源 ─────────
  D("tlWaterNetwork", "water_network", "water-network", {
    srcMaxzoom: 14, color: "#2d82ff", count: 10_351,
    parts: [
      fill("tl-water-network-water-fill", "water_bodies", 5, mapGetter("natural", { water: "lake", wetland: "wetland" }, "lake"), { fillOpacity: 0.6 }),
      line("tl-water-network-waterways-line", "waterways", 6, mapGetter("waterway", WATERWAY_MAP, "stream"), { lineWidth: { river: [0.8, 2], stream: [0.3, 1], drain: [0.3, 0.8] } }),
    ],
    cats: WATER_CATS,
    title: { props: ["name"], fallback: l3("水體或水道", "Water body or waterway", "水域・水路") },
    fields: [{ prop: "waterway", label: l3("水道類型（OSM）", "Waterway type (OSM)", "水路の種類（OSM）") }, { prop: "water", label: l3("水體類型（OSM）", "Water type (OSM)", "水域の種類（OSM）") }, ORIG("natural"), ID("osm_id")],
    legendNotes: [l3("OSM 水道 9,697 條（溪流 8,032、河 1,097、排水溝與渠道 568）與水體 654 塊（水體 539、濕地 112）；東帝汶多為間歇河，OSM 標註的是河道線，不代表常年有水；放大到 z5–6 起才顯示", "OSM waterways: 9,697 (streams 8,032, rivers 1,097, drains and canals 568) and 654 water bodies (water 539, wetland 112); many rivers in Timor-Leste are intermittent and OSM maps the channel line, which does not mean year-round water; visible from z5–6", "OSM 水路 9,697 本（渓流 8,032・河川 1,097・排水路と水路 568）と水域 654 か所（水域 539・湿地 112）。東ティモールには季節河川が多く、OSM は河道の線を記載しており、年間を通じて水があるとは限らない。z5〜6 以上で表示"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, opacity: 0.85, loading: loading("河川水系", "waterways", "河川水系"),
  }),
  D("tlWaterFacilitiesOsm", "water_facilities_osm", "water-facilities-osm", {
    srcMaxzoom: 14, color: "#00b6a6", count: 65,
    parts: [point("tl-water-facilities-osm-circle", "facilities", 4, raw("kind"))],
    cats: WFAC_CATS, otherColor: GREY, otherLabel: l3("其他、類型未標（OSM 只有名稱或其他標籤）", "Other or type not tagged (OSM has only a name or other tags)", "その他・種別未タグ（OSM には名称または他のタグのみ）"),
    title: { props: ["name"], fallback: l3("水利設施", "Water facility", "水利施設") },
    fields: [ORIG("kind"), ID("osm_id")],
    legendNotes: [l3("OSM 水利設施 65 處（水井 14、壩 4、泵站 4、蓄水池 4、水塔 3、水廠 2、閘門 2、堰 1；其餘 31 處沒有標準類型標籤，歸「其他」）", "OSM water facilities: 65 (wells 14, dams 4, pumping stations 4, reservoirs 4, water towers 3, water works 2, lock gates 2, weir 1; the other 31 carry no standard type tag and fall under “other”)", "OSM 水利施設 65 か所（井戸 14・ダム 4・ポンプ場 4・貯水槽 4・給水塔 3・浄水場 2・水門 2・堰 1。残り 31 は標準の種別タグがなく「その他」）"), OSM_NOTE],
    popupNotes: [], sourceOrg: "OpenStreetMap contributors（Geofabrik east-timor-261216.osm.pbf），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/east-timor/east-timor-261216.osm.pbf",
    license: ODBL, loading: loading("水利設施", "water facilities", "水利施設"),
  }),
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const tlCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const TL_SPEC_BY_KEY: Readonly<Record<TlDataKey, TlLayerSpec>> = Object.fromEntries(TL_DATA_SPECS.map((s) => [s.key, s])) as Record<TlDataKey, TlLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 東帝汶各層來源表；sourceInfo.ts 展開進國家包。 */
export const TL_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(TL_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: TL_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
