/**
 * 柬埔寨第 0–7 波（2026-12-18）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：25 個省（khet）、203 個郡（district／srok／khan）；行政區歸屬依 COD-AB 2026-12 空間判定（`dt_method`＝within／nearest／outside）。
 * 授權：ODC（Open Development Cambodia）轉載的官方資料多為 CC BY 4.0，逐層標在授權欄；OSM（ODbL）與官方資料分開成層；GBIF 海豚逐筆授權含 CC BY-NC，整層標「非商業授權（NC）」。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/cambodia_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（高棉文或羅馬拼音），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { KhDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface KhLayerSpec extends PhLayerSpec<KhDataKey> {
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
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`柬埔寨${zh}載入中`, `Loading Cambodia ${en}`, `カンボジアの${ja}を読み込み中`);

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同奧地利、丹麥規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";


export const KH_FETCHED_AT = "2026-12-18";
export const KH_SCOPE_NOTE = l3(
  "範圍：柬埔寨 25 省（khet）、203 郡（district）；行政區歸屬依 COD-AB 2026-12 判定",
  "Scope: Cambodia, 25 provinces (khet) and 203 districts; admin units assigned from COD-AB 2026-12",
  "範囲：カンボジア 25 州（khet）・203 郡（district）。行政区は COD-AB 2026-12 で判定",
);
export const KH_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");

const ODC_ORG = "Open Development Cambodia（ODC）轉載之官方資料";
const OSM = "OpenStreetMap contributors（Geofabrik cambodia-261216，2026-12-16 快照）";
const OSM_URL = "https://download.geofabrik.de/asia/cambodia.html";
const OSM_NOTE = l3("OSM 快照（2026-12-16）：ODbL，與官方資料分開成層；OSM 只收到有人標註的地點，沒有點不代表沒有設施", "OSM snapshot (2026-12-16): ODbL, kept apart from official data; OSM only holds mapped places, so a missing point does not mean no facility", "OSM スナップショット（2026-12-16）：ODbL のため公式データと別レイヤ。OSM は登録済みの地点のみで、点がないことは施設がないことを意味しない");

const DT_FIELDS: readonly PhField[] = [
  { prop: "dt_name", label: l3("郡（district）", "District", "郡（district）") },
  { prop: "kt_name", label: l3("省（khet）", "Province (khet)", "州（khet）") },
];
const NEAREST: PhNote = { text: l3("位置落在郡界外（海岸、邊界），郡取最近者", "Feature lies outside district polygons (coast or border); nearest district used", "郡の境界外（海岸・国境）にあり、最寄りの郡を採用"), when: (p) => str(p.dt_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上要素，不歸屬任何郡", "Offshore feature, not assigned to a district", "海上の要素で、郡には属さない"), when: (p) => str(p.dt_method) === "outside" };
const LOC_NOTES: readonly PhNote[] = [NEAREST, OFFSHORE];

const ORIG = (prop: string): PhField => ({ prop, label: l3("類型（原文）", "Type (original)", "種別（原文）") });

/** 單一類別的點層共用寫法。 */
const CONST_POINT = (key: KhDataKey, slug: string, layer: string, color: string, count: number, label: L3, extra: Omit<KhLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "srcMaxzoom" | "color" | "count" | "parts" | "cats">): KhLayerSpec => ({
  key, file: `kh_${slug.replace(/-/g, "_")}.pmtiles`, sourceId: `kh-${slug}`, srcMinzoom: 4, srcMaxzoom: 14, color, count,
  parts: [point(`kh-${slug}-circle`, layer, 4, constGetter("all"))],
  cats: [idc("all", color, label.zh, label.en, label.ja)],
  ...extra,
});

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界（z2 起）", "National boundary (from z2)", "国境（z2 以上）", { parts: ["kh-admin-country-line"] }),
  idc("khet", "#94a3b8", "省界（khet 25，z3 起）", "Province boundary (khet, 25; from z3)", "州境界（khet 25、z3 以上）", { parts: ["kh-admin-khet-line", "kh-admin-khet-fill"] }),
  idc("district", "#64748b", "郡界（district 203，z6 起）", "District boundary (203; from z6)", "郡境界（203、z6 以上）", { parts: ["kh-admin-district-line", "kh-admin-district-fill"] }),
  idc("khum", "#475569", "鄉界（khum 1,646，z9 起）", "Commune boundary (khum, 1,646; from z9)", "コミューン境界（khum 1,646、z9 以上）", { parts: ["kh-admin-khum-line", "kh-admin-khum-fill"] }),
];
export const KH_DENSITY_BREAKS = [20, 50, 100, 200, 400] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<20 人／km²", "<20 /km²", "<20 人／km²"),
  idc("p1", POP_COLORS[1], "20–49", "20–49", "20–49"),
  idc("p2", POP_COLORS[2], "50–99", "50–99", "50–99"),
  idc("p3", POP_COLORS[3], "100–199", "100–199", "100–199"),
  idc("p4", POP_COLORS[4], "200–399", "200–399", "200–399"),
  idc("p5", POP_COLORS[5], "≥400（金邊 3,717）", "≥400 (Phnom Penh 3,717)", "≥400（プノンペン 3,717）"),
  idc("nodata", KH_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
export const KH_HEX_BREAKS = [10, 50, 200, 500, 2000] as const;
const HEX_CATS: readonly PhCat[] = [
  idc("h0", POP_COLORS[0], "<10 人／格", "<10 per cell", "<10 人／セル"),
  idc("h1", POP_COLORS[1], "10–49", "10–49", "10–49"),
  idc("h2", POP_COLORS[2], "50–199", "50–199", "50–199"),
  idc("h3", POP_COLORS[3], "200–499", "200–499", "200–499"),
  idc("h4", POP_COLORS[4], "500–1,999", "500–1,999", "500–1,999"),
  idc("h5", POP_COLORS[5], "≥2,000", "≥2,000", "≥2,000"),
  idc("nodata", KH_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const HEX_BANDS = ["h0", "h1", "h2", "h3", "h4", "h5"] as const;

const KH_SPECS_BASE: readonly KhLayerSpec[] = [
  {
    key: "khAdminBoundaries", file: "kh_admin_boundaries.pmtiles", sourceId: "kh-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 14, color: "#9ca3af", count: 1_875,
    parts: [
      line("kh-admin-khum-line", "khum", 9, constGetter("khum"), { lineWidth: { khum: [0.3, 0.8] } }),
      line("kh-admin-district-line", "district", 6, constGetter("district"), { lineWidth: { district: [0.5, 1.1] } }),
      line("kh-admin-khet-line", "khet", 3, constGetter("khet"), { lineWidth: { khet: [1.2, 2] } }),
      line("kh-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍
      fill("kh-admin-khum-fill", "khum", 9, constGetter("khum"), { fillOpacity: 0 }),
      fill("kh-admin-district-fill", "district", 6, constGetter("district"), { fillOpacity: 0 }),
      fill("kh-admin-khet-fill", "khet", 3, constGetter("khet"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["km_name", "dt_name", "kt_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "level", label: l3("層級", "Level", "区分"), kind: "code" },
      { prop: "km_name", label: l3("鄉（khum）", "Commune (khum)", "コミューン（khum）") },
      { prop: "dt_name", label: l3("郡（district）", "District", "郡（district）") },
      { prop: "kt_name", label: l3("省（khet）", "Province (khet)", "州（khet）") },
      { prop: "population", label: l3("人口（COD-PS 2024，省級）", "Population (COD-PS 2024, province level)", "人口（COD-PS 2024、州単位）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "km_code", label: l3("行政代碼", "Admin code", "行政コード"), kind: "code" },
    ],
    legendNotes: [
      l3("COD-AB 2026-12 行政區：25 省（khet）、203 郡（district）、1,646 鄉（khum）；ODC 2014 舊版為 197 郡，只作對照。陸界與鄰國依 COD-AB 原樣，不代表任何立場", "COD-AB 2026-12 administrative units: 25 provinces (khet), 203 districts, 1,646 communes (khum); the older ODC 2014 set (197 districts) is for comparison only. Land borders follow COD-AB as published", "COD-AB 2026-12 の行政区域：25 州（khet）・203 郡（district）・1,646 コミューン（khum）。ODC 2014 の旧版（197 郡）は比較用のみ。陸上国境は COD-AB の原データのまま"),
      KH_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "UN OCHA — Common Operational Datasets（COD-AB；HDX）", sourceUrl: "https://data.humdata.org/dataset/cod-ab-khm",
    license: l3("CC BY-IGO（可商用，須標出處）", "CC BY-IGO (commercial use allowed, attribution required)", "CC BY-IGO（商用可・出典表示必須）"), fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "khPopulation", file: "kh_admin_boundaries.pmtiles", sourceId: "kh-population", srcMinzoom: 2, srcMaxzoom: 14, color: "#f59e0b", count: 25,
    parts: [fill("kh-population-khet-fill", "khet", 3, bandGetter("density_per_km2", KH_DENSITY_BREAKS, BANDS6))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²，省級）", "Population density (people per km², province level)", "人口密度（km² あたり、州単位）"),
    title: { props: ["kt_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口（COD-PS 2024）", "Population (COD-PS 2024)", "人口（COD-PS 2024）"), kind: "num" },
      { prop: "pct_0_14", label: l3("0–14 歲比例", "Aged 0–14", "0–14 歳の割合"), kind: "num", digits: 1, unit: "%" },
      { prop: "pct_65plus", label: l3("65 歲以上比例", "Aged 65+", "65 歳以上の割合"), kind: "num", digits: 1, unit: "%" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
    ],
    legendNotes: [
      l3("COD-PS 2024（以 2019 年普查推計）省級人口 ÷ 省陸地面積；25 省合計 17,336,307 人，等於全國總數。此版人口只到省級，郡級人口缺資料，不補 0", "COD-PS 2024 (projected from the 2019 census) province population ÷ province land area; the 25 provinces total 17,336,307, equal to the national total. This release has no district-level population; gaps are not filled with zero", "COD-PS 2024（2019 年国勢調査からの推計）の州人口÷州の陸地面積。25 州合計 17,336,307 人で全国総数と一致。この版の人口は州単位までで、郡単位は欠測（0 で埋めない）"),
    ],
    popupNotes: [], sourceOrg: "UN OCHA — Common Operational Datasets（COD-PS 2024；HDX）", sourceUrl: "https://data.humdata.org/dataset/cod-ps-khm",
    license: l3("CC BY-IGO（可商用，須標出處）", "CC BY-IGO (commercial use allowed, attribution required)", "CC BY-IGO（商用可・出典表示必須）"), fetchedAt: KH_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "khPopulationKontur", file: "kh_population_kontur.pmtiles", sourceId: "kh-population-kontur", srcMinzoom: 4, srcMaxzoom: 14, color: "#e75264", count: 82_050,
    parts: [fill("kh-population-kontur-fill", "population", 6, bandGetter("population", KH_HEX_BREAKS, HEX_BANDS))],
    cats: HEX_CATS, legendTitleNote: l3("推估人口（人／400 m 六角格，放大後顯示）", "Estimated population (people per 400 m hexagon; shown when zoomed in)", "推計人口（400 m 六角形セルあたり、拡大後に表示）"),
    title: { props: ["dt_name"], fallback: l3("推估人口格網", "Estimated population cell", "推計人口セル") },
    fields: [
      { prop: "population", label: l3("推估人口（每格）", "Estimated population (per cell)", "推計人口（セルあたり）"), kind: "num" },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("推估：Kontur Population 20261201，以衛星建物與人口模型分配的 400 m H3 六角格，不是普查；格網加總 17,577,760 人，與 COD-PS 省級 2024 人口（17,336,307）不同。WorldPop 本輪連不上，改用本資料補郡級缺口", "Estimate: Kontur Population 20261201, 400 m H3 hexagons allocated by a building and population model, not a census; the grid sums to 17,577,760 versus 17,336,307 in COD-PS 2024. WorldPop was unreachable this round, so this fills the district-level gap", "推計：Kontur Population 20261201。建物と人口モデルで配分した 400 m H3 六角形で、国勢調査ではない。格子合計 17,577,760 人は COD-PS 2024（17,336,307）と異なる。WorldPop に接続できなかったため、郡単位の欠測を補う"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Kontur Population（HDX）", sourceUrl: "https://data.humdata.org/dataset/kontur-population-cambodia",
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.55, loading: loading("推估人口格網", "estimated population grid", "推計人口グリッド"),
  },
];

// ═════════════════════════ A 組：農業、地名、土地、保育、文化、教育、選舉、能源、漁林 ═════════════════════════

const A_NUM = (prop: string, label: L3, unit?: string | L3): PhField => (unit === undefined ? { prop, label, kind: "num" } : { prop, label, kind: "num", unit });
const A_HA = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", unit: "ha" });
const A_WFS = (name: string) => `https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:${name}`;
const A_ODC = (what: string) => `${ODC_ORG} — ${what}`;
const A_TXT = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja) });
/** 序列色（淺到深）。 */
const A_AMBER_RAMP = ["#fde68a", "#fbbf24", "#f59e0b", "#d97706", "#92400e"] as const;
const A_TEAL_RAMP = ["#99f6e4", "#5eead4", "#14b8a6", "#0f766e", "#134e4a"] as const;
const A_BLUE_RAMP = ["#bfdbfe", "#93c5fd", "#60a5fa", "#3b82f6", "#1d4ed8"] as const;
const A_NODATA = idc("nodata", GREY, "無資料（來源未列）", "No data (not listed in source)", "データなし（出典に記載なし）");
const A_OUTLINE_W = { all: [0.8, 1.6] } as const;

// ───────── 農地、稻作生態系 ─────────
const A_CROP_FILL = "kh-cropland-odc-cropland-fill";
const A_CROP_LINE = "kh-cropland-odc-cropland-line";
const A_RICE_FILL = "kh-cropland-odc-rice-fill";
const A_RICE_LINE = "kh-cropland-odc-rice-line";
const A_CROP_MAP: Readonly<Record<string, string>> = {
  "Paddy field": "paddy", "Paddy field with villages": "paddy", "Receding and Floating rice fields": "paddy",
  "Swidden agriculture (Slash and burn)": "swidden", "Village garden crop": "garden", "Garden crop": "garden", "Field crop": "field",
};
const A_CROP_GETTER = mapGetter("name", A_CROP_MAP);
const A_CROP_CATS: readonly PhCat[] = [
  idc("paddy", AMBER, "水稻田（含村落夾雜、退水與浮稻田）", "Paddy (incl. with villages, receding and floating rice)", "水田（集落混在・減水期・浮稲を含む）", { parts: [A_CROP_FILL, A_CROP_LINE] }),
  idc("swidden", ORANGE, "游耕地（刀耕火種）", "Swidden (slash and burn)", "焼畑", { parts: [A_CROP_FILL, A_CROP_LINE] }),
  idc("garden", GREEN, "園藝作物地（含村落園地）", "Garden crops (incl. village gardens)", "園芸作物地（集落内の園地を含む）", { parts: [A_CROP_FILL, A_CROP_LINE] }),
  idc("field", CYAN, "旱作農地", "Field crops", "畑作地", { parts: [A_CROP_FILL, A_CROP_LINE] }),
  idc("rice", VIOLET, "稻作生態系（概略範圍）", "Rice ecosystems (approximate extent)", "稲作生態系（概略範囲）", { parts: [A_RICE_FILL, A_RICE_LINE] }),
];

// ───────── 土壤 ─────────
const A_FAO_MAP: Readonly<Record<string, string>> = { Af: "acri", Ao: "acri", Ag: "acri", Ge: "alluv", Je: "alluv", Jt: "alluv", Vp: "vert", Fr: "reds", Nd: "reds", Lg: "reds", I: "reds" };
const A_FAO_GETTER = mapGetter("dominant_soil", A_FAO_MAP);
const A_SOIL_CATS: readonly PhCat[] = [
  idc("acri", ORANGE, "酸性強風化土（Acrisols：Af、Ao、Ag）", "Acrisols (Af, Ao, Ag)", "アクリソル（Af・Ao・Ag）", { parts: ["kh-soils-odc-fao-fill", "kh-soils-odc-fao-line"] }),
  idc("alluv", BLUE, "潛育土與沖積土（Ge、Je、Jt）", "Gleysols and Fluvisols (Ge, Je, Jt)", "グライソル・フルビソル（Ge・Je・Jt）", { parts: ["kh-soils-odc-fao-fill", "kh-soils-odc-fao-line"] }),
  idc("vert", VIOLET, "變性土（Vp）", "Vertisols (Vp)", "バーティソル（Vp）", { parts: ["kh-soils-odc-fao-fill", "kh-soils-odc-fao-line"] }),
  idc("reds", AMBER, "鐵鋁土、黏化土與石質土（Fr、Nd、Lg、I）", "Ferralsols, Nitosols, Luvisols and Lithosols (Fr, Nd, Lg, I)", "フェラルソル・ニトソル・ルビソル・リソソル（Fr・Nd・Lg・I）", { parts: ["kh-soils-odc-fao-fill", "kh-soils-odc-fao-line"] }),
  cat("fert_low", ["Low Fertility Soil"], ORANGE, "肥力低", "Low fertility", "肥沃度 低", { parts: ["kh-soils-odc-fertility-fill", "kh-soils-odc-fertility-line"] }),
  cat("fert_mid", ["Medium Fertility Soil"], AMBER, "肥力中", "Medium fertility", "肥沃度 中", { parts: ["kh-soils-odc-fertility-fill", "kh-soils-odc-fertility-line"] }),
  cat("fert_high", ["High Fertility Soil"], GREEN, "肥力高", "High fertility", "肥沃度 高", { parts: ["kh-soils-odc-fertility-fill", "kh-soils-odc-fertility-line"] }),
  idc("soiltype", TEAL, "土壤類型圖（17 類，點選看名稱）", "Soil type map (17 types; click for name)", "土壌タイプ図（17 種、クリックで名称）", { parts: ["kh-soils-odc-type-fill", "kh-soils-odc-type-line"] }),
];

// ───────── 牲畜、人口式分級 ─────────
const A_CATTLE_BREAKS = [200, 600, 1500, 3000] as const;
const A_CATTLE_IDS = ["c0", "c1", "c2", "c3", "c4"] as const;
const A_CATTLE_CATS: readonly PhCat[] = [
  idc("c0", A_AMBER_RAMP[0], "< 200 頭", "< 200 head", "200 頭未満"),
  idc("c1", A_AMBER_RAMP[1], "200–599 頭", "200–599 head", "200–599 頭"),
  idc("c2", A_AMBER_RAMP[2], "600–1,499 頭", "600–1,499 head", "600–1,499 頭"),
  idc("c3", A_AMBER_RAMP[3], "1,500–2,999 頭", "1,500–2,999 head", "1,500–2,999 頭"),
  idc("c4", A_AMBER_RAMP[4], "≥ 3,000 頭", "≥ 3,000 head", "3,000 頭以上"),
  A_NODATA,
];

// ───────── 地名 ─────────
const A_PLACE_CATS: readonly PhCat[] = [
  cat("populated", ["P"], ORANGE, "聚落（P）", "Populated place (P)", "集落（P）", { radius: 5 }),
  cat("hydro", ["H"], BLUE, "水文（H：河、溪、湖、湖濱）", "Hydrographic (H: rivers, streams, lakes)", "水文（H：河川・小川・湖）"),
  cat("terrain", ["T"], TEAL, "山丘、地形（T）", "Mountains and landforms (T)", "山・地形（T）"),
  cat("spot", ["S"], MAGENTA, "設施、建物（S）", "Spots and buildings (S)", "施設・建物（S）"),
];
const A_PLACE_OSM_CATS: readonly PhCat[] = [
  cat("city", ["city", "town"], ORANGE, "城市、鎮（city、town）", "City or town", "市・町（city・town）", { radius: 6 }),
  cat("village", ["village"], AMBER, "村（village）", "Village", "村（village）"),
  cat("hamlet", ["hamlet", "isolated_dwelling"], CYAN, "小聚落、孤立住戶（hamlet、isolated_dwelling）", "Hamlet or isolated dwelling", "小集落・孤立住居"),
  cat("urban", ["suburb", "quarter", "neighbourhood"], MAGENTA, "市區內區域（suburb、quarter、neighbourhood）", "Urban subdivision (suburb, quarter, neighbourhood)", "市街地内の区域（suburb・quarter・neighbourhood）"),
  cat("locality", ["locality"], GREY, "地點（locality）", "Locality", "地点（locality）"),
];

// ───────── 保育 ─────────
const A_PA_MAP: Readonly<Record<string, string>> = {
  "Wildlife Sanctuary": "ws", "National Park": "np", "Marine National Park": "np", "Protected Landscape": "pl", "Natural Heritage Site": "pl",
  "Multiple Use Management Area": "mu", "Ramsar Site": "intl", "Biosphere Reserve": "intl",
};
const A_PA_PARTS = ["kh-protected-areas-odc-fill", "kh-protected-areas-odc-line"] as const;
const A_PA_CATS: readonly PhCat[] = [
  idc("ws", GREEN, "野生動物保護區", "Wildlife sanctuary", "野生生物保護区", { parts: A_PA_PARTS }),
  idc("np", TEAL, "國家公園（含海洋國家公園）", "National park (incl. marine)", "国立公園（海洋を含む）", { parts: A_PA_PARTS }),
  idc("pl", AMBER, "保護景觀區、自然遺產地", "Protected landscape and natural heritage site", "保護景観地・自然遺産地", { parts: A_PA_PARTS }),
  idc("mu", VIOLET, "多用途管理區", "Multiple use management area", "多目的管理地域", { parts: A_PA_PARTS }),
  idc("intl", BLUE, "拉姆薩爾濕地、生物圈保留區", "Ramsar site and biosphere reserve", "ラムサール湿地・生物圏保存地域", { parts: A_PA_PARTS }),
];
const A_COR_MAP: Readonly<Record<string, string>> = { "Natural Protected Area": "npa", "Biodiversity Conservation Corridor": "corridor" };
const A_COR_PARTS = ["kh-biodiversity-corridors-odc-fill", "kh-biodiversity-corridors-odc-line"] as const;
const A_COR_CATS: readonly PhCat[] = [
  idc("corridor", ORANGE, "生物多樣性保育廊道", "Biodiversity conservation corridor", "生物多様性保全回廊", { parts: A_COR_PARTS }),
  idc("npa", GREEN, "自然保護區（2019 年版；範圍與保護區圖層重疊）", "Natural protected area (2019 edition; overlaps the protected areas layer)", "自然保護区（2019 年版。保護区レイヤと範囲が重なる）", { parts: A_COR_PARTS }),
];
const A_WET_PARTS = ["kh-wetlands-odc-mekong-fill", "kh-wetlands-odc-mekong-line", "kh-wetlands-odc-flooded-fill", "kh-wetlands-odc-flooded-line"] as const;
const A_WETOSM_MAP: Readonly<Record<string, string>> = { marsh: "marsh", swamp: "swamp", mangrove: "mangrove", tidalflat: "tidal" };
const A_WETOSM_PARTS = ["kh-wetlands-osm-fill", "kh-wetlands-osm-line"] as const;
const A_WETOSM_CATS: readonly PhCat[] = [
  idc("marsh", BLUE, "沼澤（marsh）", "Marsh", "湿地（marsh）", { parts: A_WETOSM_PARTS }),
  idc("swamp", TEAL, "林澤（swamp）", "Swamp", "スワンプ（swamp）", { parts: A_WETOSM_PARTS }),
  idc("mangrove", GREEN, "紅樹林（mangrove）", "Mangrove", "マングローブ", { parts: A_WETOSM_PARTS }),
  idc("tidal", AMBER, "潮灘（tidalflat）", "Tidal flat", "干潟（tidalflat）", { parts: A_WETOSM_PARTS }),
];
const A_DOLPHIN_LICENSE: Readonly<Record<string, L3>> = {
  "http://creativecommons.org/licenses/by-nc/4.0/legalcode": l3("CC BY-NC 4.0（非商業）", "CC BY-NC 4.0 (non-commercial)", "CC BY-NC 4.0（非商用）"),
  "http://creativecommons.org/licenses/by/4.0/legalcode": l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0"),
  "http://creativecommons.org/publicdomain/zero/1.0/legalcode": l3("CC0 1.0", "CC0 1.0", "CC0 1.0"),
};

// ───────── 文化、教育 ─────────
const A_CULTURE_CATS: readonly PhCat[] = [
  cat("community", ["amenity=community_centre"], AMBER, "社區中心", "Community centre", "コミュニティセンター"),
  cat("museum", ["tourism=museum", "tourism=gallery"], MAGENTA, "博物館、藝廊", "Museum or gallery", "博物館・ギャラリー", { radius: 5 }),
  cat("library", ["amenity=library"], CYAN, "圖書館", "Library", "図書館"),
  cat("stage", ["amenity=theatre", "amenity=cinema", "amenity=arts_centre"], VIOLET, "劇場、電影院、藝術中心", "Theatre, cinema or arts centre", "劇場・映画館・アートセンター"),
];
const A_HERITAGE_CATS: readonly PhCat[] = [
  cat("ruins", ["ruins", "archaeological_site"], AMBER, "遺跡、考古遺址（ruins、archaeological_site）", "Ruins and archaeological sites", "遺跡・考古遺跡"),
  cat("monument", ["monument", "memorial"], MAGENTA, "紀念碑、紀念物（monument、memorial）", "Monuments and memorials", "記念碑・記念物"),
  cat("shrine", ["wayside_shrine", "wayside_cross"], VIOLET, "路邊神龕、十字架（wayside_shrine、wayside_cross）", "Wayside shrines and crosses", "路傍の祠・十字架"),
  cat("fort", ["city_gate", "castle"], ORANGE, "城門、城堡（city_gate、castle）", "City gates and castles", "城門・城"),
  cat("tomb", ["tomb", "grave"], TEAL, "墓葬（tomb、grave）", "Tombs and graves", "墓（tomb・grave）"),
];
const A_ROAP_MAP: Readonly<Record<string, string>> = { Primary: "primary", "Pre school": "preschool", College: "college", "Lycee G7-12": "lycee", "Lycee G10-12": "lycee" };
const A_ROAP_CATS: readonly PhCat[] = [
  idc("primary", AMBER, "小學（Primary）", "Primary school", "小学校（Primary）"),
  idc("college", ORANGE, "初級中學（College）", "Lower secondary (College)", "前期中等教育（College）"),
  idc("lycee", VIOLET, "高中（Lycée；G7–12 或 G10–12）", "Upper secondary (Lycée; G7–12 or G10–12)", "後期中等教育（Lycée・G7–12 または G10–12）"),
  idc("preschool", BLUE, "幼兒園（另有幼兒園圖層，預設不開）", "Pre-school (separate layer exists; off by default)", "幼稚園（別レイヤあり・既定は非表示）"),
];
const A_SCHOOL_SIZE_NOTE = l3("學生數、教師數、班級數為 2012 年", "Enrolment, teacher and class counts are 2012", "児童生徒数・教員数・学級数は 2012 年");

// ───────── 選舉 ─────────
const A_CPP_BREAKS = [0.78, 0.82, 0.86, 0.9] as const;
const A_CPP_IDS = ["s0", "s1", "s2", "s3", "s4"] as const;
const A_CPP_SHARE: PhCatGetter = (() => {
  const share = ["/", ["to-number", ["get", "cpp"]], ["to-number", ["get", "valid_vote"]]];
  const bad = ["any", ["!=", ["typeof", ["get", "cpp"]], "number"], ["!=", ["typeof", ["get", "valid_vote"]], "number"], ["==", ["to-number", ["get", "valid_vote"]], 0]];
  const expr: unknown[] = ["case", bad, "nodata"];
  A_CPP_BREAKS.forEach((b, i) => expr.push(["<", share, b], A_CPP_IDS[i]!));
  expr.push(A_CPP_IDS[A_CPP_BREAKS.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const c = p.cpp, v = p.valid_vote;
      if (typeof c !== "number" || typeof v !== "number" || !Number.isFinite(c) || !Number.isFinite(v) || v === 0) return "nodata";
      const x = c / v;
      const i = A_CPP_BREAKS.findIndex((b) => x < b);
      return A_CPP_IDS[i < 0 ? A_CPP_BREAKS.length : i]!;
    },
  };
})();
const A_CPP_CATS: readonly PhCat[] = [
  idc("s0", A_BLUE_RAMP[0], "< 78%", "< 78%", "78% 未満"),
  idc("s1", A_BLUE_RAMP[1], "78–82%", "78–82%", "78–82%"),
  idc("s2", A_BLUE_RAMP[2], "82–86%", "82–86%", "82–86%"),
  idc("s3", A_BLUE_RAMP[3], "86–90%", "86–90%", "86–90%"),
  idc("s4", A_BLUE_RAMP[4], "≥ 90%", "≥ 90%", "90% 以上"),
  A_NODATA,
];
const A_PARTY = (prop: string, abbr: string): PhField => ({ prop, label: l3(`${abbr} 得票`, `${abbr} votes`, `${abbr} 得票`), kind: "num" });

// ───────── 能源 ─────────
const A_ELEC_MAP: Readonly<Record<string, string>> = {
  "Grid Connected": "grid", "Isolated System 24 hours": "isolated", "Isolated System 24 hours.": "isolated", "Isolated System 24 Hours": "isolated",
  "Isolated system 24 hours": "isolated", "Isolated System 15 Hours": "isolated", "Not Operated in 2016": "notop",
};
const A_ELEC_PARTS = ["kh-electricity-licenses-odc-fill", "kh-electricity-licenses-odc-line"] as const;
const A_ELEC_CATS: readonly PhCat[] = [
  idc("grid", BLUE, "併入電網", "Grid connected", "系統連系", { parts: A_ELEC_PARTS }),
  idc("isolated", AMBER, "獨立供電系統（24 小時或 15 小時）", "Isolated system (24 h or 15 h)", "独立系統（24 時間または 15 時間）", { parts: A_ELEC_PARTS }),
  idc("notop", GREY, "2016 年未運作", "Not operated in 2016", "2016 年は未稼働", { parts: A_ELEC_PARTS }),
];
const A_FUEL_CATS: readonly PhCat[] = [
  idc("fuel", ORANGE, "加油站（amenity=fuel）", "Fuel station (amenity=fuel)", "ガソリンスタンド（amenity=fuel）", { parts: ["kh-fuel-osm-fuel-circle"] }),
  idc("pipeline", CYAN, "管線（man_made=pipeline）", "Pipeline (man_made=pipeline)", "パイプライン（man_made=pipeline）", { parts: ["kh-fuel-osm-pipelines-line"] }),
];
const A_OILGAS_PARTS = ["kh-oil-gas-blocks-odc-fill", "kh-oil-gas-blocks-odc-line"] as const;
const A_OILGAS_CATS: readonly PhCat[] = [
  cat("onshore", ["Onshore"], ORANGE, "陸域區塊", "Onshore block", "陸域ブロック", { parts: A_OILGAS_PARTS }),
  cat("offshore", ["Offshore"], BLUE, "海域區塊", "Offshore block", "海域ブロック", { parts: A_OILGAS_PARTS }),
];
const A_VOLT_MAP: Readonly<Record<string, string>> = { "230000": "line230", "230000;115000": "line230", "115000": "line115" };
const A_POWER_CATS: readonly PhCat[] = [
  cat("plant_thermal", ["oil", "coal", "oil;gas"], ORANGE, "火力電廠（煤、油、天然氣）", "Thermal plant (coal, oil, gas)", "火力発電所（石炭・石油・ガス）", { parts: ["kh-power-osm-plants-circle"], radius: 6 }),
  cat("plant_hydro", ["hydro"], BLUE, "水力電廠", "Hydropower plant", "水力発電所", { parts: ["kh-power-osm-plants-circle"], radius: 6 }),
  cat("plant_solar", ["solar"], AMBER, "太陽光電廠", "Solar plant", "太陽光発電所", { parts: ["kh-power-osm-plants-circle"], radius: 6 }),
  idc("generator", CYAN, "發電機組（太陽能、風力、水力）", "Generator (solar, wind, hydro)", "発電機（太陽光・風力・水力）", { parts: ["kh-power-osm-generators-circle"] }),
  idc("substation", TEAL, "變電站", "Substation", "変電所", { parts: ["kh-power-osm-substations-circle"], radius: 5 }),
  idc("line230", ORANGE, "輸電線 230 kV（含與 115 kV 共架）", "230 kV line (incl. shared with 115 kV)", "230 kV 送電線（115 kV 併架を含む）", { parts: ["kh-power-osm-lines-line"] }),
  idc("line115", AMBER, "輸電線 115 kV", "115 kV line", "115 kV 送電線", { parts: ["kh-power-osm-lines-line"] }),
];
const A_PLANT_SIZE = {
  prop: "capacity_mw", title: l3("圖示大小：裝置容量（MW）", "Symbol size: capacity (MW)", "記号の大きさ：設備容量（MW）"),
  bands: [{ min: 0, radius: 3, label: "< 10" }, { min: 10, radius: 4.5, label: "10–100" }, { min: 100, radius: 6.5, label: "≥ 100" }],
};
const A_PLANT_MAP: Readonly<Record<string, string>> = { Hydro: "hydro", Solar: "solar", Coal: "thermal", Oil: "thermal", "Mixed Fossil Fuel": "thermal", Waste: "bio", Biomass: "bio", Wind: "wind" };
const A_PLANT_CATS: readonly PhCat[] = [
  idc("hydro", BLUE, "水力", "Hydro", "水力"),
  idc("thermal", ORANGE, "火力（煤、油、混合化石燃料）", "Thermal (coal, oil, mixed fossil)", "火力（石炭・石油・混合化石燃料）"),
  idc("solar", AMBER, "太陽光電", "Solar", "太陽光"),
  idc("bio", GREEN, "廢棄物、生質能", "Waste and biomass", "廃棄物・バイオマス"),
  idc("wind", CYAN, "風力", "Wind", "風力"),
];
const A_PLANT_NOT_OP = ["!=", ["to-string", ["coalesce", ["get", "status"], ""]], "Operational"];
const A_SUBST_MAP: Readonly<Record<string, string>> = {
  "230": "kv230", "230;22": "kv230", "230;115;22": "kv230", "230;115": "kv230", "115": "kv115", "115;22": "kv115", "115;22;15": "kv115",
};
const A_SUBST_CATS: readonly PhCat[] = [
  idc("kv230", MAGENTA, "最高電壓 230 kV", "Highest voltage 230 kV", "最高電圧 230 kV", { radius: 5 }),
  idc("kv115", VIOLET, "最高電壓 115 kV", "Highest voltage 115 kV", "最高電圧 115 kV"),
];
const A_TL_MAP: Readonly<Record<string, string>> = { Existing: "existing", "Under construction": "building", "Under study": "study" };
const A_TL_CATS: readonly PhCat[] = [
  idc("existing", BLUE, "已建（Existing）", "Existing", "既設", { parts: ["kh-transmission-lines-odc-line"] }),
  idc("building", CYAN, "施工中（Under construction）", "Under construction", "建設中", { parts: ["kh-transmission-lines-odc-line"] }),
  idc("study", GREY, "研究中（Under study；虛線）", "Under study (dashed)", "検討中（破線）", { parts: ["kh-transmission-lines-odc-study-line"] }),
];
const A_EMIT_MAP: Readonly<Record<string, string>> = {
  "textiles-leather-apparel": "textile", cement: "cement", "electricity-generation": "power",
  "international-shipping": "ship", "domestic-shipping": "ship", "domestic-aviation": "air", "international-aviation": "air",
};
const A_EMIT_CATS: readonly PhCat[] = [
  idc("textile", VIOLET, "紡織、皮革、成衣（製造業）", "Textiles, leather, apparel (manufacturing)", "繊維・皮革・衣料（製造業）"),
  idc("cement", ORANGE, "水泥（製造業）", "Cement (manufacturing)", "セメント（製造業）", { radius: 5 }),
  idc("power", AMBER, "發電", "Electricity generation", "発電", { radius: 5 }),
  idc("ship", BLUE, "船運（國內、國際）", "Shipping (domestic, international)", "海運（国内・国際）"),
  idc("air", CYAN, "航空（國內、國際）", "Aviation (domestic, international)", "航空（国内・国際）"),
];
const A_EMIT_SIZE = {
  prop: "pm25_t", title: l3("圖示大小：PM2.5 年排放估計（t）", "Symbol size: estimated annual PM2.5 (t)", "記号の大きさ：PM2.5 年間排出推計（t）"),
  bands: [{ min: 0, radius: 3, label: "< 1" }, { min: 1, radius: 4.5, label: "1–3" }, { min: 3, radius: 6.5, label: "≥ 3" }],
};

// ───────── 金融、漁業、林業 ─────────
const A_BANK_CATS: readonly PhCat[] = [
  cat("bank", ["amenity=bank"], BLUE, "銀行", "Bank", "銀行"),
  cat("atm", ["amenity=atm"], CYAN, "自動提款機（ATM）", "ATM", "ATM"),
  cat("exchange", ["amenity=bureau_de_change", "amenity=money_transfer"], AMBER, "外幣兌換、匯款", "Currency exchange and money transfer", "両替・送金"),
  cat("post", ["amenity=post_office"], MAGENTA, "郵局", "Post office", "郵便局", { radius: 5 }),
];
const A_AQUA_BREAKS = [100, 1500, 3500, 5000] as const;
const A_AQUA_IDS = ["a0", "a1", "a2", "a3", "a4"] as const;
const A_AQUA_CATS: readonly PhCat[] = [
  idc("a0", A_TEAL_RAMP[0], "< 100", "< 100", "100 未満"),
  idc("a1", A_TEAL_RAMP[1], "100–1,499", "100–1,499", "100–1,499"),
  idc("a2", A_TEAL_RAMP[2], "1,500–3,499", "1,500–3,499", "1,500–3,499"),
  idc("a3", A_TEAL_RAMP[3], "3,500–4,999", "3,500–4,999", "3,500–4,999"),
  idc("a4", A_TEAL_RAMP[4], "≥ 5,000", "≥ 5,000", "5,000 以上"),
  A_NODATA,
];
const A_FISH_MAP: Readonly<Record<string, string>> = { "Community Fishery": "cf", "Fish Sanctuary": "sanct", "Flooded Forest": "flooded" };
const A_FISH_PARTS = ["kh-fisheries-areas-odc-fill", "kh-fisheries-areas-odc-line"] as const;
const A_FISH_CATS: readonly PhCat[] = [
  idc("cf", BLUE, "社區漁業", "Community fishery", "コミュニティ漁業", { parts: A_FISH_PARTS }),
  idc("sanct", AMBER, "漁業保護區", "Fish sanctuary", "漁業保護区", { parts: A_FISH_PARTS }),
  idc("flooded", TEAL, "氾濫林（洞里薩湖）", "Flooded forest (Tonle Sap)", "冠水林（トンレサップ湖）", { parts: A_FISH_PARTS }),
];
const A_MFA_MAP: Readonly<Record<string, string>> = {
  Conservation: "cons", "Multiple use": "multi", "Recreational and research diving": "dive", "Fisheries refugia": "refugia", "Community fisheries": "comm", "Fisheries protection": "protect",
};
const A_MFA_PARTS = ["kh-marine-fisheries-areas-fill", "kh-marine-fisheries-areas-line"] as const;
const A_MFA_CATS: readonly PhCat[] = [
  idc("cons", GREEN, "保育區", "Conservation", "保全区", { parts: A_MFA_PARTS }),
  idc("multi", AMBER, "多用途區", "Multiple use", "多目的区", { parts: A_MFA_PARTS }),
  idc("dive", CYAN, "休閒潛水與研究區", "Recreational and research diving", "レクリエーション・調査ダイビング区", { parts: A_MFA_PARTS }),
  idc("refugia", BLUE, "漁業避難所", "Fisheries refugia", "漁業リフュジア", { parts: A_MFA_PARTS }),
  idc("comm", TEAL, "社區漁業區", "Community fisheries", "コミュニティ漁業区", { parts: A_MFA_PARTS }),
  idc("protect", VIOLET, "漁業保護區", "Fisheries protection", "漁業保護区", { parts: A_MFA_PARTS }),
];
const A_CF_PARTS = ["kh-community-forests-odc-forestry-fill", "kh-community-forests-odc-forestry-line"] as const;
const A_CPA_PARTS = ["kh-community-forests-odc-cpa-fill", "kh-community-forests-odc-cpa-line"] as const;
const A_CF_CATS: readonly PhCat[] = [
  idc("cf", GREEN, "社區林（Community forestry）", "Community forestry", "コミュニティ林業", { parts: A_CF_PARTS }),
  idc("cpa", MAGENTA, "社區保護區（Community protected area）", "Community protected area", "コミュニティ保護区", { parts: A_CPA_PARTS }),
];

const KH_SPECS_A: readonly KhLayerSpec[] = [
  // ───────── 農業 ─────────
  {
    key: "khCroplandOdc", file: "kh_cropland_odc.pmtiles", sourceId: "kh-cropland-odc", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 16091,
    parts: [
      fill("kh-cropland-odc-cropland-fill", "cropland", 8, A_CROP_GETTER, { fillOpacity: 0.3 }),
      line("kh-cropland-odc-cropland-line", "cropland", 6, A_CROP_GETTER),
      fill("kh-cropland-odc-rice-fill", "rice_ecosystem", 6, constGetter("rice"), { fillOpacity: 0.3 }),
      line("kh-cropland-odc-rice-line", "rice_ecosystem", 5, constGetter("rice"), { lineWidth: { rice: [0.8, 1.6] } }),
    ],
    cats: A_CROP_CATS, otherColor: GREY, otherLabel: l3("其他農地", "Other cropland", "その他の農地"), defaultCats: ["paddy", "swidden", "garden", "field", PH_CAT_OTHER_ID],
    title: { props: ["name"], fallback: l3("農地", "Cropland", "農地") },
    fields: [A_NUM("area_m2", l3("面積", "Area", "面積"), "m²"), ...DT_FIELDS],
    legendNotes: [
      l3("ODC 轉載農地圖與稻作生態系圖，合計 16,091 面（農地 15,941、稻作生態系 150）；農地約 2002–2006 年、稻作生態系 2014 年上傳", "Cropland and rice ecosystem maps republished by ODC: 16,091 polygons (cropland 15,941; rice ecosystems 150); cropland about 2002–2006, rice ecosystems uploaded 2014", "ODC 転載の農地図と稲作生態系図：計 16,091 面（農地 15,941・稲作生態系 150）。農地は約 2002–2006 年、稲作生態系は 2014 年掲載"),
      l3("放大到 z6 起畫外框、z8 起填色；稻作生態系預設不開，須另外勾選", "Outlines from z6, fill from z8; rice ecosystems are off by default", "z6 から輪郭、z8 から塗りつぶし。稲作生態系は既定で非表示"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Cropland、Rice ecosystem"), sourceUrl: A_WFS("cropland"),
    sourceNotes: [l3("稻作生態系圖來源：ODCambodia:Map_rice_ecosystem（2014 年上傳）", "Rice ecosystem map source: ODCambodia:Map_rice_ecosystem (uploaded 2014)", "稲作生態系図の出典：ODCambodia:Map_rice_ecosystem（2014 年掲載）")],
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("農地", "cropland", "農地"),
  },
  {
    key: "khLivestock2011", file: "kh_livestock_2011.pmtiles", sourceId: "kh-livestock-2011", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 1621,
    parts: [fill("kh-livestock-2011-fill", "livestock", 5, bandGetter("cattle_heads", A_CATTLE_BREAKS, A_CATTLE_IDS), { fillOpacity: 0.6 })],
    cats: A_CATTLE_CATS, legendTitleNote: l3("牛隻頭數（commune 級，2011）", "Cattle heads (commune level, 2011)", "牛の頭数（commune 単位、2011）"),
    title: { props: ["commune"], fallback: l3("Commune", "Commune", "Commune") },
    fields: [
      A_NUM("cattle_heads", l3("牛（頭）", "Cattle (heads)", "牛（頭）")), A_NUM("cattle_farms", l3("養牛戶", "Cattle farms", "牛飼育農家")),
      A_NUM("buffalo_heads", l3("水牛（頭）", "Buffalo (heads)", "水牛（頭）")), A_NUM("buffalo_farms", l3("養水牛戶", "Buffalo farms", "水牛飼育農家")),
      A_NUM("pig_heads", l3("豬（頭）", "Pigs (heads)", "豚（頭）")), A_NUM("pig_farms", l3("養豬戶", "Pig farms", "養豚農家")),
      A_NUM("chicken_heads", l3("雞（隻）", "Chickens (birds)", "鶏（羽）")), A_NUM("chicken_farms", l3("養雞戶", "Chicken farms", "養鶏農家")),
      A_NUM("duck_heads", l3("鴨（隻）", "Ducks (birds)", "アヒル（羽）")), A_NUM("duck_farms", l3("養鴨戶", "Duck farms", "アヒル飼育農家")),
      A_NUM("households", l3("戶數", "Households", "世帯数")), { prop: "comm_code", label: l3("Commune 代碼", "Commune code", "Commune コード"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [l3("2011 年農戶調查，commune 級 1,621 面（舊 commune 界）；依牛隻頭數分級，豬、雞、鴨、水牛頭數見點選資料", "2011 household survey at commune level: 1,621 polygons (old commune boundaries); classed by cattle heads, other species in the popup", "2011 年の農家調査（commune 単位）1,621 面（旧 commune 境界）。牛の頭数で分級し、他の家畜はポップアップに表示")],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Map_poultry_distribution 等 4 張畜牧圖層（commune 代碼合併）"), sourceUrl: A_WFS("Map_poultry_distribution"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("畜牧統計", "livestock statistics", "畜産統計"),
  },
  {
    key: "khSoilsOdc", file: "kh_soils_odc.pmtiles", sourceId: "kh-soils-odc", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 405,
    parts: [
      fill("kh-soils-odc-fao-fill", "fao_soil", 5, A_FAO_GETTER, { fillOpacity: 0.3 }),
      line("kh-soils-odc-fao-line", "fao_soil", 4, A_FAO_GETTER),
      fill("kh-soils-odc-fertility-fill", "soil_fertility", 5, raw("name"), { fillOpacity: 0.3 }),
      line("kh-soils-odc-fertility-line", "soil_fertility", 4, raw("name")),
      fill("kh-soils-odc-type-fill", "soil_type", 5, constGetter("soiltype"), { fillOpacity: 0.3 }),
      line("kh-soils-odc-type-line", "soil_type", 4, constGetter("soiltype"), { lineWidth: { soiltype: [0.8, 1.6] } }),
    ],
    cats: A_SOIL_CATS, otherColor: GREY, otherLabel: l3("其他土壤單元（WR 等）", "Other soil units (WR etc.)", "その他の土壌単位（WR など）"), defaultCats: ["acri", "alluv", "vert", "reds", PH_CAT_OTHER_ID],
    title: { props: ["name", "fao_soil"], fallback: l3("土壤", "Soil", "土壌") },
    fields: [
      { prop: "dominant_soil", label: l3("優勢土壤單元（FAO 原碼）", "Dominant soil unit (FAO code)", "優占土壌単位（FAO コード）"), kind: "code" },
      { prop: "fao_soil", label: l3("土壤圖單元（原碼）", "Soil map unit (raw code)", "土壌図単位（原コード）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 土壤三張圖：FAO 土壤單元 153 面（依優勢單元分 4 類）、肥力 235 面、土壤類型 17 面；年份來源未標（土壤圖 2014 年上傳），三張圖範圍相互重疊，預設只開 FAO 土壤單元", "Three ODC soil maps: FAO soil units 153 polygons (grouped by dominant unit), fertility 235, soil types 17; years not stated (soil maps uploaded 2014); the maps overlap, so only FAO units are on by default", "ODC の土壌図 3 枚：FAO 土壌単位 153 面（優占単位で 4 分類）・肥沃度 235 面・土壌タイプ 17 面。年次は不明（土壌図は 2014 年掲載）。範囲が重なるため既定は FAO 土壌単位のみ"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Map_soil_type、Map_soil_fertility、khmgmssoil（FAO 土壤）"), sourceUrl: A_WFS("khmgmssoil"),
    sourceNotes: [l3("土壤類型：ODCambodia:Map_soil_type；肥力：ODCambodia:Map_soil_fertility", "Soil types: ODCambodia:Map_soil_type; fertility: ODCambodia:Map_soil_fertility", "土壌タイプ：ODCambodia:Map_soil_type。肥沃度：ODCambodia:Map_soil_fertility")],
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("土壤", "soils", "土壌"),
  },
  {
    key: "khTracksOsm", file: "kh_tracks_osm.pmtiles", sourceId: "kh-tracks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 22518,
    parts: [line("kh-tracks-osm-line", "tracks", 8, constGetter("track"), { lineWidth: { track: [0.4, 1.1] } })],
    cats: [idc("track", TEAL, "農林產業道路（highway=track）", "Agricultural and forest track (highway=track)", "農林業用道路（highway=track）")],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("農林道路", "Track", "農林道") },
    fields: [
      { prop: "tracktype", label: l3("路況等級（tracktype）", "Track grade (tracktype)", "路面等級（tracktype）"), kind: "code" },
      { prop: "surface", label: l3("路面（原文）", "Surface (original)", "路面（原文）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM highway=track 22,518 段，放大到 z8 起顯示；不是官方林道或防火線資料（官方未見），沒有線不代表沒有道路", "OSM highway=track: 22,518 segments, shown from z8; not an official forest-road or fire-break dataset (none found), so a missing line does not mean no road", "OSM highway=track 22,518 区間、z8 以上で表示。公式の林道・防火線データではない（未確認）。線がなくても道路がないとは限らない"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("農林道路", "tracks", "農林道"),
  },
  // ───────── 底圖：地名 ─────────
  {
    key: "khPlaceNames", file: "kh_place_names.pmtiles", sourceId: "kh-place-names", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 17549, heat: { intensity: 1 },
    parts: [point("kh-place-names-circle", "places", 8, raw("feature_class"), { small: true })],
    cats: A_PLACE_CATS, otherColor: GREY, otherLabel: l3("區域、道路鐵路（L、R）", "Areas, roads and railways (L, R)", "地域・道路鉄道（L・R）"), defaultCats: ["populated", "hydro", "terrain", "spot"],
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [
      { prop: "feature_code", label: l3("GeoNames 類型代碼", "GeoNames feature code", "GeoNames 種別コード"), kind: "code" },
      A_NUM("elevation_m", l3("標高", "Elevation", "標高"), "m"), A_NUM("population", l3("人口（GeoNames）", "Population (GeoNames)", "人口（GeoNames）")), ...DT_FIELDS,
    ],
    legendNotes: [
      l3("GeoNames 柬埔寨地名 17,549 筆（聚落 11,218、水文 3,788、山丘 1,625、設施 881、區域與道路鐵路 37）；放大到 z8 起顯示，拉遠為密度熱區；行政單位類不收（已有行政邊界）", "GeoNames Cambodia: 17,549 names (populated 11,218, hydrographic 3,788, mountains 1,625, spots 881, areas and roads 37); shown from z8 with a density heat layer when zoomed out; administrative units are excluded (see boundaries)", "GeoNames カンボジア地名 17,549 件（集落 11,218・水文 3,788・山 1,625・施設 881・地域と道路鉄道 37）。z8 以上で表示、引くと密度ヒート。行政単位は含まない（行政境界あり）"),
      l3("官方村（phum）名冊不存在，聚落以 GeoNames 補缺，不是官方村名冊", "No official village (phum) register exists; GeoNames fills the gap and is not an official register", "公式の村（phum）名簿は存在せず、集落は GeoNames で補完（公式名簿ではない）"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "GeoNames", sourceUrl: "https://download.geonames.org/export/dump/KH.zip", license: CCBY4, fetchedAt: KH_FETCHED_AT, loading: loading("地名", "place names", "地名"),
  },
  {
    key: "khPlacesOsm", file: "kh_places_osm.pmtiles", sourceId: "kh-places-osm", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 1991,
    parts: [point("kh-places-osm-circle", "places", 6, raw("place"), { small: true })],
    cats: A_PLACE_OSM_CATS,
    title: { props: ["name"], fallback: l3("聚落", "Settlement", "集落") },
    fields: [{ prop: "place", label: l3("聚落類型（place）", "Place type (place)", "集落種別（place）"), kind: "code" }, A_NUM("population", l3("人口（OSM 標註）", "Population (tagged in OSM)", "人口（OSM 記載）")), ...DT_FIELDS],
    legendNotes: [
      l3("OSM place=* 節點 1,991 處（村 1,030、小聚落 570、鎮 200、城市 28 等）；放大到 z6 起顯示；與 GeoNames 地名重疊，兩層授權不同所以分開", "OSM place=* nodes: 1,991 (villages 1,030, hamlets 570, towns 200, cities 28 and others); shown from z6; overlaps the GeoNames layer, kept apart because the licences differ", "OSM place=* ノード 1,991（村 1,030・小集落 570・町 200・市 28 ほか）。z6 以上で表示。GeoNames と重なるが、ライセンスが異なるため別レイヤ"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("聚落地名", "settlements", "集落地名"),
  },
  // ───────── 土地 ─────────
  {
    key: "khEconomicLandConcessions", file: "kh_economic_land_concessions.pmtiles", sourceId: "kh-economic-land-concessions", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 290,
    parts: [
      fill("kh-economic-land-concessions-fill", "elc", 6, constGetter("all"), { fillOpacity: 0.25 }),
      line("kh-economic-land-concessions-line", "elc", 4, constGetter("all"), { lineWidth: A_OUTLINE_W }),
    ],
    cats: [idc("all", ORANGE, "經濟土地租讓（ELC）範圍", "Economic land concession (ELC) extent", "経済的土地コンセッション（ELC）の範囲")],
    dashLabel: null,
    title: { props: ["map_id"], fallback: l3("經濟土地租讓", "Economic land concession", "経済的土地コンセッション") },
    fields: [
      A_HA("original_ha", "原核定面積", "Original area", "当初認可面積"), A_NUM("contract_years", l3("租期", "Contract term", "契約期間"), l3("年", "years", "年")),
      { prop: "contract_date", label: l3("簽約日（原文）", "Contract date (original)", "契約日（原文）") },
      { prop: "investment_intent", label: l3("投資用途", "Investment intent", "投資の目的"), map: {
        "Agro-industry": l3("農業產業", "Agro-industry", "アグロインダストリー"), "Agro-industry; Processing factory": l3("農業產業、加工廠", "Agro-industry; processing factory", "アグロインダストリー・加工工場"),
        "Agro-industry; Infrastructure": l3("農業產業、基礎設施", "Agro-industry; infrastructure", "アグロインダストリー・インフラ"), "Agro-tourism": l3("農業觀光", "Agro-tourism", "アグロツーリズム") } },
      { prop: "intended_products", label: l3("預定作物（原文）", "Intended products (original)", "予定作物（原文）") },
      { prop: "adjustment", label: l3("範圍調整紀錄", "Adjustment record", "範囲の調整記録"), map: {
        "No evidence of adjustment": l3("無調整紀錄", "No evidence of adjustment", "調整記録なし"), Downsized: l3("已縮減面積", "Downsized", "面積縮小"),
        Revoked: l3("已撤銷", "Revoked", "取消"), "Downsized after revocation": l3("撤銷後縮減", "Downsized after revocation", "取消後に縮小") } },
      { prop: "contracting_ministry", label: l3("簽約部會（原文）", "Contracting ministry (original)", "契約省庁（原文）") },
      { prop: "data_class", label: l3("資料完整度（原文）", "Data class (original)", "データ区分（原文）") },
      { prop: "last_update", label: l3("來源更新日（原文）", "Source last update (original)", "出典更新日（原文）") }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 經濟土地租讓（ELC）290 面；MAFF 與 LICADHO 彙整，更新多止於 2015 年；只輸出範圍與合約屬性，公司名、負責人、國籍、地址、投資額不輸出", "ODC economic land concessions (ELC): 290 polygons, compiled by MAFF and LICADHO, mostly updated up to 2015; only extents and contract attributes are published, not company names, directors, nationality, addresses or investment amounts", "ODC の経済的土地コンセッション（ELC）290 面。MAFF と LICADHO の集成で更新は主に 2015 年まで。範囲と契約属性のみ掲載し、企業名・代表者・国籍・住所・投資額は掲載しない"),
      l3("放大到 z6 起填色，z4 起畫外框", "Fill from z6, outline from z4", "z6 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("all_elc_en（MAFF、LICADHO 彙整）"), sourceUrl: A_WFS("all_elc_en"),
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("經濟土地租讓", "economic land concessions", "経済的土地コンセッション"),
  },
  {
    key: "khLandRegistrationProgress", file: "kh_land_registration_progress.pmtiles", sourceId: "kh-land-registration-progress", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 349,
    parts: [
      fill("kh-land-registration-progress-fill", "slr", 6, constGetter("all"), { fillOpacity: 0.25 }),
      line("kh-land-registration-progress-line", "slr", 5, constGetter("all"), { lineWidth: A_OUTLINE_W }),
    ],
    cats: [idc("all", GREEN, "系統性土地登記進行中或已完成的 commune（2014）", "Communes with systematic land registration underway or finished (2014)", "系統的土地登記が進行中または完了した commune（2014）")],
    dashLabel: null,
    title: { props: ["commune"], fallback: l3("Commune", "Commune", "Commune") },
    fields: [{ prop: "comm_code", label: l3("Commune 代碼", "Commune code", "Commune コード"), kind: "code" }, { prop: "last_update", label: l3("來源更新時間（原文）", "Source update time (original)", "出典更新日時（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("2014 年 3 月進度：349 個 commune；來源狀態欄全為「進行中或已完成」，兩者不分；沒有畫到的 commune 不代表未登記（舊版圖層只含 349 個 commune）", "Progress as of March 2014: 349 communes; the status field has one value (underway or finished), so the two are not distinguished; communes not drawn are not necessarily unregistered", "2014 年 3 月時点：349 commune。状態欄は「進行中または完了」の 1 値のみで両者は区別できない。描かれていない commune が未登記とは限らない"),
      l3("放大到 z6 起填色，z5 起畫外框", "Fill from z6, outline from z5", "z6 から塗りつぶし、z5 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Map_systematic_land_registration_ongoing_or_finished"), sourceUrl: A_WFS("Map_systematic_land_registration_ongoing_or_finished"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("土地登記進度", "land registration progress", "土地登記の進捗"),
  },
  {
    key: "khSocialLandConcessions", file: "kh_social_land_concessions.pmtiles", sourceId: "kh-social-land-concessions", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 95,
    parts: [
      fill("kh-social-land-concessions-reserved-fill", "slc_reserved", 6, constGetter("reserved"), { fillOpacity: 0.25 }),
      line("kh-social-land-concessions-reserved-line", "slc_reserved", 4, constGetter("reserved"), { lineWidth: { reserved: [0.8, 1.6] } }),
      fill("kh-social-land-concessions-allocated-fill", "slc_allocated", 6, constGetter("allocated"), { fillOpacity: 0.3 }),
      line("kh-social-land-concessions-allocated-line", "slc_allocated", 4, constGetter("allocated"), { lineWidth: { allocated: [0.8, 1.6] } }),
    ],
    cats: [
      idc("allocated", VIOLET, "已分配（次法令登記）", "Allocated (registered by sub-decree)", "配分済み（政令登録）", { parts: ["kh-social-land-concessions-allocated-fill", "kh-social-land-concessions-allocated-line"] }),
      idc("reserved", AMBER, "預留土地", "Reserved land", "留保地", { parts: ["kh-social-land-concessions-reserved-fill", "kh-social-land-concessions-reserved-line"] }),
    ],
    dashLabel: null,
    title: { props: ["site"], fallback: l3("社會土地租讓", "Social land concession", "社会的土地コンセッション") },
    fields: [
      A_HA("total_ha", "面積（已分配）", "Area (allocated)", "面積（配分済み）"), A_HA("original_ha", "面積（預留）", "Area (reserved)", "面積（留保）"),
      { prop: "decree_date", label: l3("次法令日期（原文）", "Sub-decree date (original)", "政令日（原文）") },
      { prop: "land_cover", label: l3("土地覆蓋（原文）", "Land cover (original)", "土地被覆（原文）") },
      { prop: "recipient_group", label: l3("預定受益群體（原文）", "Intended recipient group (original)", "対象グループ（原文）") },
      { prop: "reference", label: l3("次法令檔名", "Sub-decree file", "政令ファイル名"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 社會土地租讓（SLC）：已分配 27 面、預留 68 面（合計 95）；次法令登記，最新 2016 年；只輸出範圍，村名與受益人欄位不輸出", "ODC social land concessions (SLC): 27 allocated and 68 reserved polygons (95 in total), registered by sub-decree, latest 2016; only extents are published, not village names or recipient fields", "ODC の社会的土地コンセッション（SLC）：配分済み 27 面・留保 68 面（計 95）。政令登録で最新は 2016 年。範囲のみ掲載し、村名と受益者欄は掲載しない"),
      l3("放大到 z6 起填色，z4 起畫外框", "Fill from z6, outline from z4", "z6 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("en_allocated_slc、en_reserved_land_slc"), sourceUrl: A_WFS("en_allocated_slc"),
    sourceNotes: [l3("預留土地來源：ODCambodia:en_reserved_land_slc", "Reserved land source: ODCambodia:en_reserved_land_slc", "留保地の出典：ODCambodia:en_reserved_land_slc")],
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("社會土地租讓", "social land concessions", "社会的土地コンセッション"),
  },
  // ───────── 自然保育 ─────────
  {
    key: "khBiodiversityCorridorsOdc", file: "kh_biodiversity_corridors_odc.pmtiles", sourceId: "kh-biodiversity-corridors-odc", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 122,
    parts: [
      fill("kh-biodiversity-corridors-odc-fill", "corridors", 6, mapGetter("category", A_COR_MAP, "corridor"), { fillOpacity: 0.25 }),
      line("kh-biodiversity-corridors-odc-line", "corridors", 4, mapGetter("category", A_COR_MAP, "corridor"), { lineWidth: { corridor: [0.8, 1.6], npa: [0.8, 1.6] } }),
    ],
    cats: A_COR_CATS, defaultCats: ["corridor"],
    title: { props: ["name_en", "name"], fallback: l3("保護區或廊道", "Protected area or corridor", "保護区・回廊") },
    fields: [
      { prop: "pa_type", label: l3("類型", "Type", "種別"), map: {
        "Wildlife Sanctuary": l3("野生動物保護區", "Wildlife sanctuary", "野生生物保護区"), Corridors: l3("保育廊道", "Corridor", "回廊"), "National Park": l3("國家公園", "National park", "国立公園"),
        "Protected Landscape": l3("保護景觀區", "Protected landscape", "保護景観地"), "Multiple Use Area": l3("多用途區", "Multiple use area", "多目的地域"), Ramsar: l3("拉姆薩爾濕地", "Ramsar site", "ラムサール湿地"),
        "Protected Natural Heritage": l3("自然遺產保護區", "Protected natural heritage", "自然遺産保護地") } },
      A_HA("decree_ha", "公告面積", "Decreed area", "公示面積"), A_HA("gis_ha", "GIS 量測面積", "GIS-measured area", "GIS 計測面積"),
      { prop: "issuedate", label: l3("公告日（原文）", "Issue date (original)", "公示日（原文）") }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("環境部 2019 年版：生物多樣性保育廊道 33 面（預設顯示）與自然保護區 89 面（與「自然保護區」圖層為不同年份版本，範圍重疊，預設不開）；合計 122 面", "Ministry of Environment 2019 edition: 33 biodiversity conservation corridors (on by default) and 89 natural protected areas (a different edition of the protected areas layer, overlapping, off by default); 122 polygons in total", "環境省 2019 年版：生物多様性保全回廊 33 面（既定で表示）と自然保護区 89 面（「自然保護区」レイヤとは年版が異なり重なるため既定は非表示）。計 122 面"),
      l3("放大到 z6 起填色，z4 起畫外框", "Fill from z6, outline from z4", "z6 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Natural protected areas and biodiversity conservation corridor 2019"), sourceUrl: A_WFS("natural-protected-areas-and-biodiversity-conservation-corridor-2019"),
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("保育廊道", "conservation corridors", "保全回廊"),
  },
  CONST_POINT("khIrrawaddyDolphinGbif", "irrawaddy-dolphin-gbif", "dolphin", MAGENTA, 107, l3("伊洛瓦底海豚觀察紀錄", "Irrawaddy dolphin record", "イラワジイルカの観察記録"), {
    title: { props: [], fallback: l3("伊洛瓦底海豚觀察紀錄", "Irrawaddy dolphin record", "イラワジイルカの観察記録") },
    fields: [
      { prop: "year", label: l3("觀察年份", "Year", "観察年"), kind: "year" },
      A_NUM("uncertainty_m", l3("位置不確定度", "Coordinate uncertainty", "位置の不確かさ"), "m"),
      A_TXT("dataset", "資料集（原文）", "Dataset (original)", "データセット（原文）"),
      { prop: "license", label: l3("該筆授權", "Licence of this record", "この記録のライセンス"), map: A_DOLPHIN_LICENSE }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("GBIF 伊洛瓦底海豚（Orcaella brevirostris）人類觀察紀錄 107 筆（多為 iNaturalist），年份 2005 起至 2026；非商業授權（NC）：95 筆為 CC BY-NC 4.0，整層不可商用", "GBIF Irrawaddy dolphin (Orcaella brevirostris) human observations: 107 records (mostly iNaturalist); non-commercial licence (NC): 95 records are CC BY-NC 4.0, so the whole layer is not for commercial use", "GBIF イラワジイルカ（Orcaella brevirostris）の人による観察記録 107 件（主に iNaturalist）。非商用ライセンス（NC）：95 件が CC BY-NC 4.0 のため、レイヤ全体で商用不可"),
      l3("點位為來源座標，水域紀錄不裁到陸地界線（湄公河、洞里薩湖）；位置不確定度從數公尺到逾 3 萬公尺不等，見點選資料", "Points use source coordinates and water records are not clipped to land boundaries (Mekong, Tonle Sap); coordinate uncertainty ranges from a few metres to over 30 km, see the popup", "点は出典の座標で、水域の記録は陸地境界で切らない（メコン川・トンレサップ湖）。位置の不確かさは数 m から 3 万 m 超まで、ポップアップ参照"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "GBIF.org — Orcaella brevirostris occurrences (country=KH)", sourceUrl: "https://api.gbif.org/v1/occurrence/search?taxonKey=2440460&country=KH",
    sourceNotes: [l3("非商業授權（NC）：逐筆授權 CC0／CC BY 4.0／CC BY-NC 4.0；整層不可商用。觀察者、鑑定者與備註欄不輸出", "Non-commercial licence (NC): per-record CC0 / CC BY 4.0 / CC BY-NC 4.0; the whole layer is not for commercial use. Recorder, identifier and remarks fields are not published", "非商用ライセンス（NC）：記録ごとに CC0／CC BY 4.0／CC BY-NC 4.0。レイヤ全体で商用不可。観察者・同定者・備考欄は掲載しない")],
    license: l3("非商業授權（NC）：逐筆授權 CC0／CC BY 4.0／CC BY-NC 4.0；整層不可商用", "Non-commercial licence (NC): per-record CC0 / CC BY 4.0 / CC BY-NC 4.0; the whole layer is not for commercial use", "非商用ライセンス（NC）：記録ごとに CC0／CC BY 4.0／CC BY-NC 4.0。レイヤ全体で商用不可"),
    fetchedAt: KH_FETCHED_AT, loading: loading("海豚觀察紀錄", "dolphin records", "イルカ観察記録"),
  }),
  {
    key: "khMangrovesOdc", file: "kh_mangroves_odc.pmtiles", sourceId: "kh-mangroves-odc", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 3791,
    parts: [
      fill("kh-mangroves-odc-fill", "mangroves", 7, constGetter("all"), { fillOpacity: 0.3 }),
      line("kh-mangroves-odc-line", "mangroves", 5, constGetter("all"), { lineWidth: { all: [0.6, 1.4] } }),
    ],
    cats: [idc("all", CYAN, "紅樹林（2011）", "Mangroves (2011)", "マングローブ（2011）")],
    dashLabel: null,
    title: { props: [], fallback: l3("紅樹林", "Mangrove", "マングローブ") },
    fields: [A_NUM("area_km2", l3("面積", "Area", "面積"), "km²"), ...DT_FIELDS],
    legendNotes: [
      l3("USGS 全球紅樹林 2011（ODC 轉載）3,791 面；2011 年資料，現況林面已有變動；放大到 z7 起填色，z5 起畫外框", "USGS Global Mangrove 2011 (republished by ODC): 3,791 polygons; 2011 data, current extent has changed; fill from z7, outline from z5", "USGS 全球マングローブ 2011（ODC 転載）3,791 面。2011 年データで現況とは異なる。z7 から塗りつぶし、z5 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("mangrove2011（USGS 全球紅樹林 2011）"), sourceUrl: A_WFS("mangrove2011"),
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("紅樹林", "mangroves", "マングローブ"),
  },
  {
    key: "khProtectedAreasOdc", file: "kh_protected_areas_odc.pmtiles", sourceId: "kh-protected-areas-odc", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 89,
    parts: [
      fill("kh-protected-areas-odc-fill", "protected_areas", 6, mapGetter("category", A_PA_MAP), { fillOpacity: 0.25 }),
      line("kh-protected-areas-odc-line", "protected_areas", 4, mapGetter("category", A_PA_MAP)),
    ],
    cats: A_PA_CATS,
    title: { props: ["name"], fallback: l3("自然保護區", "Natural protected area", "自然保護区") },
    fields: [
      { prop: "category", label: l3("類型", "Category", "種別"), map: {
        "Wildlife Sanctuary": l3("野生動物保護區", "Wildlife sanctuary", "野生生物保護区"), "Protected Landscape": l3("保護景觀區", "Protected landscape", "保護景観地"),
        "Natural Heritage Site": l3("自然遺產地", "Natural heritage site", "自然遺産地"), "National Park": l3("國家公園", "National park", "国立公園"),
        "Multiple Use Management Area": l3("多用途管理區", "Multiple use management area", "多目的管理地域"), "Ramsar Site": l3("拉姆薩爾濕地", "Ramsar site", "ラムサール湿地"),
        "Biosphere Reserve": l3("生物圈保留區", "Biosphere reserve", "生物圏保存地域"), "Marine National Park": l3("海洋國家公園", "Marine national park", "海洋国立公園") } },
      A_HA("size_ha", "面積", "Area", "面積"), { prop: "province", label: l3("省（原文）", "Province (original)", "州（原文）") },
      { prop: "issuedate", label: l3("公告日（原文）", "Issue date (original)", "公示日（原文）") },
      { prop: "reference", label: l3("次法令檔名", "Sub-decree file", "政令ファイル名"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 自然保護區 89 區（野生動物保護區 23、保護景觀區 18、自然遺產地 17、國家公園 12、多用途管理區 12、拉姆薩爾 5 等）；2016 年次法令登記範圍，非實地測量；名稱欄被來源截斷為 25 字元", "ODC natural protected areas: 89 areas (wildlife sanctuaries 23, protected landscapes 18, natural heritage sites 17, national parks 12, multiple use areas 12, Ramsar 5 and others); extents registered by sub-decree (2016), not surveyed; names truncated to 25 characters by the source", "ODC の自然保護区 89 区（野生生物保護区 23・保護景観地 18・自然遺産地 17・国立公園 12・多目的管理地域 12・ラムサール 5 ほか）。2016 年の政令登録範囲で実測ではない。名称は出典側で 25 文字に切り詰め"),
      l3("放大到 z6 起填色，z4 起畫外框", "Fill from z6, outline from z4", "z6 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Natural protected areas（npa_en）"), sourceUrl: A_WFS("npa_en"),
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("自然保護區", "protected areas", "自然保護区"),
  },
  {
    key: "khWetlandsOdc", file: "kh_wetlands_odc.pmtiles", sourceId: "kh-wetlands-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 2,
    parts: [
      fill("kh-wetlands-odc-mekong-fill", "wetland_mekong", 4, constGetter("mekong"), { fillOpacity: 0.2 }),
      line("kh-wetlands-odc-mekong-line", "wetland_mekong", 4, constGetter("mekong"), { lineWidth: { mekong: [0.8, 1.6] } }),
      fill("kh-wetlands-odc-flooded-fill", "flooded_forest", 4, constGetter("flooded"), { fillOpacity: 0.25 }),
      line("kh-wetlands-odc-flooded-line", "flooded_forest", 4, constGetter("flooded"), { lineWidth: { flooded: [0.8, 1.6] } }),
    ],
    cats: [
      idc("mekong", BLUE, "全國濕地外包絡（概略範圍）", "National wetland envelope (approximate extent)", "全国湿地の外周（概略範囲）", { parts: [A_WET_PARTS[0], A_WET_PARTS[1]] }),
      idc("flooded", TEAL, "洞里薩湖氾濫林公告區（概略範圍）", "Tonle Sap flooded forest area (approximate extent)", "トンレサップ湖の冠水林公示区域（概略範囲）", { parts: [A_WET_PARTS[2], A_WET_PARTS[3]] }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("濕地範圍", "Wetland extent", "湿地の範囲") },
    fields: [A_HA("hectares", "面積（濕地外包絡）", "Area (wetland envelope)", "面積（湿地外周）"), A_HA("size_ha", "面積（氾濫林）", "Area (flooded forest)", "面積（冠水林）"), { prop: "issuedate", label: l3("公告日（原文）", "Issue date (original)", "公示日（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("各 1 面：全國濕地外包絡（ODMekong，來源為 MRC，年份未標）與洞里薩湖氾濫林公告區（2011 年公告，64.7 萬公頃）；皆為舊資料的概略範圍，不是現況濕地界線", "One polygon each: national wetland envelope (ODMekong, from MRC, year not stated) and the Tonle Sap flooded forest area (announced 2011, 647,406 ha); both are approximate extents from old data, not current wetland boundaries", "各 1 面：全国湿地の外周（ODMekong、MRC 由来、年次不明）とトンレサップ湖の冠水林公示区域（2011 年公示・64.7 万 ha）。いずれも古いデータの概略範囲で、現況の湿地境界ではない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("ODMekong wetland、Flooded_forestPolygon"), sourceUrl: A_WFS("Flooded_forestPolygon"),
    sourceNotes: [l3("全國濕地外包絡來源：ODMekong:wetland（https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs）", "National wetland envelope source: ODMekong:wetland (https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs)", "全国湿地の外周の出典：ODMekong:wetland（https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs）")],
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("濕地範圍", "wetland extents", "湿地の範囲"),
  },
  {
    key: "khWetlandsOsm", file: "kh_wetlands_osm.pmtiles", sourceId: "kh-wetlands-osm", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 743,
    parts: [
      fill("kh-wetlands-osm-fill", "wetlands", 7, mapGetter("wetland", A_WETOSM_MAP), { fillOpacity: 0.3 }),
      line("kh-wetlands-osm-line", "wetlands", 5, mapGetter("wetland", A_WETOSM_MAP)),
    ],
    cats: A_WETOSM_CATS, otherColor: GREY, otherLabel: l3("其他濕地（濕草地、泥炭沼、鹽沼等）", "Other wetland (wet meadow, bog, saltmarsh, etc.)", "その他の湿地（湿草地・泥炭湿原・塩性湿地など）"),
    title: { props: ["name"], fallback: l3("濕地", "Wetland", "湿地") },
    fields: [{ prop: "wetland", label: l3("濕地類型（wetland）", "Wetland type (wetland)", "湿地種別（wetland）"), kind: "code" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM natural=wetland 面 743 處（沼澤 144、紅樹林 137、潮灘 123、林澤 122 等）；放大到 z7 起填色，z5 起畫外框", "OSM natural=wetland polygons: 743 (marsh 144, mangrove 137, tidal flat 123, swamp 122 and others); fill from z7, outline from z5", "OSM natural=wetland 面 743（湿地 144・マングローブ 137・干潟 123・スワンプ 122 ほか）。z7 から塗りつぶし、z5 から輪郭"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("濕地", "wetlands", "湿地"),
  },
  // ───────── 文化 ─────────
  {
    key: "khCultureOsm", file: "kh_culture_osm.pmtiles", sourceId: "kh-culture-osm", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 434,
    parts: [point("kh-culture-osm-circle", "culture", 5, raw("kind"))],
    cats: A_CULTURE_CATS,
    title: { props: ["name"], fallback: l3("文化設施", "Cultural facility", "文化施設") },
    fields: [{ prop: "kind", label: l3("類型（OSM 標籤）", "Type (OSM tag)", "種別（OSM タグ）"), kind: "code" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 文化設施 434 處（社區中心 288、博物館 57、圖書館 24、劇場 22、電影院 19、藝廊 15、藝術中心 9）；官方文化設施名冊未見", "OSM cultural facilities: 434 (community centres 288, museums 57, libraries 24, theatres 22, cinemas 19, galleries 15, arts centres 9); no official register found", "OSM 文化施設 434（コミュニティセンター 288・博物館 57・図書館 24・劇場 22・映画館 19・ギャラリー 15・アートセンター 9）。公式名簿は未確認"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("文化設施", "cultural facilities", "文化施設"),
  },
  {
    key: "khHeritageOsm", file: "kh_heritage_osm.pmtiles", sourceId: "kh-heritage-osm", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 927,
    parts: [point("kh-heritage-osm-circle", "heritage", 5, raw("historic"))],
    cats: A_HERITAGE_CATS, otherColor: GREY, otherLabel: l3("其他、類型未填（yes、house、building 等）", "Other or untyped (yes, house, building, etc.)", "その他・種別未記入（yes・house・building など）"),
    title: { props: ["name"], fallback: l3("古蹟或遺址", "Heritage site", "史跡・遺跡") },
    fields: [{ prop: "historic", label: l3("類型（historic）", "Type (historic)", "種別（historic）"), kind: "code" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM historic=* 927 處（紀念碑 311、遺跡 252、紀念物 71、路邊神龕 51、考古遺址 49、城門 43 等，含吳哥一帶寺院與遺址）；官方吳哥考古公園分區面與 UNESCO 範圍本輪未取", "OSM historic=*: 927 (monuments 311, ruins 252, memorials 71, wayside shrines 51, archaeological sites 49, city gates 43 and others, including temples and ruins around Angkor); official Angkor archaeological park zoning and the UNESCO boundary are not included this round", "OSM historic=* 927（記念碑 311・遺跡 252・記念物 71・路傍の祠 51・考古遺跡 49・城門 43 ほか。アンコール周辺の寺院・遺跡を含む）。公式のアンコール考古公園ゾーニングと UNESCO 範囲は今回含まない"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("古蹟與遺址", "heritage sites", "史跡・遺跡"),
  },
  // ───────── 教育 ─────────
  {
    key: "khPreschoolsOdc", file: "kh_preschools_odc.pmtiles", sourceId: "kh-preschools-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 2559,
    parts: [point("kh-preschools-odc-circle", "preschools", 7, constGetter("all"), { small: true })],
    cats: [idc("all", BLUE, "幼兒園（2012）", "Pre-school (2012)", "幼稚園（2012）")],
    title: { props: ["name"], fallback: l3("幼兒園", "Pre-school", "幼稚園") },
    fields: [
      A_NUM("enrolment", l3("學生數", "Enrolment", "児童数")), A_NUM("teachers", l3("教師數", "Teachers", "教員数")), A_NUM("classes", l3("班級數", "Classes", "学級数")), A_NUM("rooms", l3("教室數", "Rooms", "教室数")), ...DT_FIELDS,
    ],
    legendNotes: [
      l3("MoEYS 2012 年幼兒園名冊（ODC 轉載）2,559 所；放大到 z7 起顯示；學生數、教師數為 2012 年；村名與學校代碼不輸出", "MoEYS 2012 pre-school register (via ODC): 2,559 schools, shown from z7; enrolment and teacher counts are 2012; village names and school codes are not published", "MoEYS 2012 年の幼稚園名簿（ODC 転載）2,559 校。z7 以上で表示。児童数・教員数は 2012 年。村名と学校コードは掲載しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Pre_school（MoEYS 2012）"), sourceUrl: A_WFS("Pre_school"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("幼兒園", "pre-schools", "幼稚園"),
  },
  {
    key: "khSchoolsOsm", file: "kh_schools_osm.pmtiles", sourceId: "kh-schools-osm", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 2661,
    parts: [point("kh-schools-osm-circle", "schools", 6, raw("kind"), { small: true })],
    cats: [
      cat("school", ["amenity=school"], TEAL, "學校（amenity=school）", "School (amenity=school)", "学校（amenity=school）"),
      cat("higher", ["amenity=university", "amenity=college"], MAGENTA, "大學、學院（university、college）", "University or college", "大学・カレッジ", { radius: 5 }),
      cat("kindergarten", ["amenity=kindergarten"], CYAN, "幼兒園（kindergarten）", "Kindergarten", "幼稚園（kindergarten）"),
    ],
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [{ prop: "kind", label: l3("類型（OSM 標籤）", "Type (OSM tag)", "種別（OSM タグ）"), kind: "code" }, { prop: "isced", label: l3("ISCED 層級（OSM 標註）", "ISCED level (OSM)", "ISCED 段階（OSM）"), kind: "code" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 學校 2,661 處（學校 2,528、大學 59、學院 50、幼兒園 24）；比 2012 年官方名冊新，但只收有人標註的學校；放大到 z6 起顯示", "OSM schools: 2,661 (schools 2,528, universities 59, colleges 50, kindergartens 24); newer than the 2012 official register but limited to mapped schools; shown from z6", "OSM 学校 2,661（学校 2,528・大学 59・カレッジ 50・幼稚園 24）。2012 年の公式名簿より新しいが、登録済みの学校のみ。z6 以上で表示"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("學校（OSM）", "schools (OSM)", "学校（OSM）"),
  },
  {
    key: "khSchoolsRoap", file: "kh_schools_roap.pmtiles", sourceId: "kh-schools-roap", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 10987, heat: { intensity: 1 },
    parts: [point("kh-schools-roap-circle", "schools", 8, mapGetter("school_type", A_ROAP_MAP), { small: true })],
    cats: A_ROAP_CATS, defaultCats: ["primary", "college", "lycee"],
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      { prop: "school_type", label: l3("學校類型", "School type", "学校種別"), map: {
        Primary: l3("小學", "Primary", "小学校"), "Pre school": l3("幼兒園", "Pre-school", "幼稚園"), College: l3("初級中學（College）", "Lower secondary (College)", "前期中等教育（College）"),
        "Lycee G7-12": l3("高中（G7–12）", "Upper secondary (G7–12)", "後期中等教育（G7–12）"), "Lycee G10-12": l3("高中（G10–12）", "Upper secondary (G10–12)", "後期中等教育（G10–12）") } },
      { prop: "location", label: l3("區位", "Location", "区分"), map: { Rural: l3("農村", "Rural", "農村"), Urban: l3("都市", "Urban", "都市") } },
      A_NUM("enrolment", l3("學生數", "Enrolment", "児童生徒数")), A_NUM("teachers", l3("教師數", "Teachers", "教員数")), A_NUM("other_staff", l3("其他職員數", "Other staff", "その他職員数")),
      A_NUM("classes", l3("班級數", "Classes", "学級数")), A_NUM("rooms", l3("教室數", "Rooms", "教室数")), ...DT_FIELDS,
    ],
    legendNotes: [
      l3("HDX 學校名冊（資料日期 2012 年）10,987 校（小學 6,813、幼兒園 2,559、初中 1,191、高中 424）；幼兒園另有圖層，本層預設不開；放大到 z8 起顯示，拉遠為密度熱區", "HDX school register (data date 2012): 10,987 schools (primary 6,813, pre-school 2,559, lower secondary 1,191, upper secondary 424); pre-schools have their own layer and are off here by default; shown from z8 with a density heat layer when zoomed out", "HDX の学校名簿（データ日付 2012 年）10,987 校（小学校 6,813・幼稚園 2,559・前期中等 1,191・後期中等 424）。幼稚園は別レイヤがあり既定で非表示。z8 以上で表示、引くと密度ヒート"),
      A_SCHOOL_SIZE_NOTE,
      l3("2012 年舊版名冊；座標由 Indian 1960 UTM 48N 轉換，已以 ODC 幼兒園與 OSM 學校對照驗證；村名與學校代碼不輸出", "2012 edition; coordinates converted from Indian 1960 UTM 48N and checked against ODC pre-schools and OSM schools; village names and school codes are not published", "2012 年版の名簿。座標は Indian 1960 UTM 48N から変換し、ODC 幼稚園と OSM 学校で照合済み。村名と学校コードは掲載しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "HDX — Cambodia education facilities (MoEYS, 2012)", sourceUrl: "https://data.humdata.org/dataset/d5c037a3-7ed9-48b0-a910-9c7553bac1f4",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("學校名冊", "school register", "学校名簿"),
  },
  // ───────── 政治 ─────────
  {
    key: "khElection2023", file: "kh_election_2023.pmtiles", sourceId: "kh-election-2023", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 25,
    parts: [
      fill("kh-election-2023-fill", "election", 4, A_CPP_SHARE, { fillOpacity: 0.6 }),
      line("kh-election-2023-line", "election", 4, A_CPP_SHARE, { lineWidth: { s0: [0.8, 1.4], s1: [0.8, 1.4], s2: [0.8, 1.4], s3: [0.8, 1.4], s4: [0.8, 1.4], nodata: [0.8, 1.4] } }),
    ],
    cats: A_CPP_CATS, legendTitleNote: l3("人民黨（CPP）得票率（占有效票，2023 國會選舉，省級）", "CPP vote share (of valid votes, 2023 National Assembly election, by province)", "人民党（CPP）得票率（有効票に占める割合、2023 年国民議会選挙、州別）"),
    title: { props: ["prov_en"], fallback: l3("省", "Province", "州") },
    fields: [
      A_NUM("valid_vote", l3("有效票", "Valid votes", "有効票")), A_NUM("invalid_vo", l3("無效票", "Invalid votes", "無効票")), A_NUM("total_vote", l3("投票總數", "Total votes", "総投票数")),
      A_NUM("total_seat", l3("該省議席數", "Seats in province", "州の議席数")), A_NUM("cpp_seat", l3("CPP 議席", "CPP seats", "CPP 議席")), A_NUM("fun_seat", l3("FUNCINPEC 議席", "FUNCINPEC seats", "FUNCINPEC 議席")),
      A_PARTY("cpp", "CPP"), A_PARTY("funcinpec", "FUNCINPEC"), A_PARTY("knup", "KNUP"), A_PARTY("kedp", "KEDP"), A_PARTY("ecp", "ECP"), A_PARTY("gdp", "GDP"), A_PARTY("bsdp", "BSDP"),
      A_PARTY("kcp", "KCP"), A_PARTY("ppp", "PPP"), A_PARTY("dpp", "DPP"), A_PARTY("cyp", "CYP"), A_PARTY("dp", "DP"), A_PARTY("kapp", "KAPP"), A_PARTY("cipdp", "CIPDP"),
      A_PARTY("wpfw", "WPFW"), A_PARTY("kup", "KUP"), A_PARTY("cnp", "CNP"), A_PARTY("fp", "FP"),
    ],
    legendNotes: [
      l3("2023 年 7 月第 7 屆國會選舉各省得票（NEC 公告，ODC 轉載）25 省；顏色為 CPP 得票占該省有效票的比例，政黨欄位為來源縮寫，缺值為空、不補 0", "July 2023 National Assembly election results by province (NEC announcement, via ODC): 25 provinces; colour is CPP votes as a share of valid votes in the province; party columns use the source abbreviations and missing values are left blank, not zero", "2023 年 7 月の第 7 期国民議会選挙の州別得票（NEC 公表、ODC 転載）25 州。色は州の有効票に占める CPP 得票の割合。政党欄は出典の略称で、欠損は空欄（0 にしない）"),
    ],
    popupNotes: [], sourceOrg: A_ODC("national_election__2023_en（NEC 公告）"), sourceUrl: A_WFS("national_election__2023_en"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("選舉結果", "election results", "選挙結果"),
  },
  {
    key: "khPollingStationsPp", file: "kh_polling_stations_pp.pmtiles", sourceId: "kh-polling-stations-pp", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 1690,
    parts: [point("kh-polling-stations-pp-circle", "polling", 8, constGetter("all"), { small: true })],
    cats: [idc("all", VIOLET, "投票所（金邊，2013）", "Polling station (Phnom Penh, 2013)", "投票所（プノンペン、2013）")],
    title: { props: ["name"], fallback: l3("投票所", "Polling station", "投票所") },
    fields: [
      { prop: "commune", label: l3("Commune（原文）", "Commune (original)", "Commune（原文）") }, A_NUM("voters_2012", l3("登記選民數（2012）", "Registered voters (2012)", "登録有権者数（2012）")), ...DT_FIELDS,
    ],
    legendNotes: [
      l3("2013 年國會選舉金邊投票所 1,690 站（ODC 轉載）；只含金邊，全國投票所名冊未見；放大到 z8 起顯示；選民數為 2012 年登記", "Phnom Penh polling stations for the 2013 election: 1,690 (via ODC); Phnom Penh only, no national register found; shown from z8; voter counts are 2012 registrations", "2013 年選挙のプノンペン投票所 1,690（ODC 転載）。プノンペンのみで全国名簿は未確認。z8 以上で表示。有権者数は 2012 年登録"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("phnom_penh_polling_stations_2013"), sourceUrl: A_WFS("phnom_penh_polling_stations_2013"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("投票所", "polling stations", "投票所"),
  },
  // ───────── 能源 ─────────
  {
    key: "khElectricityLicensesOdc", file: "kh_electricity_licenses_odc.pmtiles", sourceId: "kh-electricity-licenses-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 366,
    parts: [
      fill("kh-electricity-licenses-odc-fill", "licenses", 7, mapGetter("connection", A_ELEC_MAP), { fillOpacity: 0.25 }),
      line("kh-electricity-licenses-odc-line", "licenses", 5, mapGetter("connection", A_ELEC_MAP)),
    ],
    cats: A_ELEC_CATS, otherColor: "#64748b", otherLabel: l3("連線方式未填", "Connection type not recorded", "接続方式の記載なし"),
    title: { props: ["province"], fallback: l3("供電執照範圍", "Electricity licence area", "電力ライセンス区域") },
    fields: [
      { prop: "license_type", label: l3("執照類型", "Licence type", "ライセンス種別"), map: {
        Distribution: l3("配電", "Distribution", "配電"), "Consolidate (Generation + Distribution)": l3("發電加配電", "Generation + distribution", "発電＋配電"),
        "Consolidate (Generation + Distribution + Transmission)": l3("發電、配電加輸電", "Generation + distribution + transmission", "発電＋配電＋送電"),
        "Consolidate (Distribution+ Spl Purpose Transmission)": l3("配電加專用輸電", "Distribution + special-purpose transmission", "配電＋専用送電"), Retail: l3("零售", "Retail", "小売") } },
      { prop: "connection", label: l3("供電方式（原文）", "Connection (original)", "供給方式（原文）") },
      { prop: "status", label: l3("經營性質", "Ownership", "事業形態"), map: { private: l3("民營", "Private", "民間"), State: l3("國營", "State", "国営") } },
      { prop: "last_update", label: l3("來源更新日（原文）", "Source last update (original)", "出典更新日（原文）") }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("EAC 2018 年報：供電執照涵蓋範圍 366 面（併入電網 303、獨立供電系統 27、2016 年未運作 4）；執照持有人名不輸出；電價資料未見", "EAC 2018 annual report: electricity licence coverage, 366 polygons (grid connected 303, isolated systems 27, not operated in 2016: 4); licence-holder names are not published; no tariff data found", "EAC 2018 年報：電力ライセンスの範囲 366 面（系統連系 303・独立系統 27・2016 年未稼働 4）。ライセンス保有者名は掲載しない。料金データは未確認"),
      l3("放大到 z7 起填色，z5 起畫外框", "Fill from z7, outline from z5", "z7 から塗りつぶし、z5 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Electricity license coverage by status（EAC 2018 年報）"), sourceUrl: A_WFS("Electricity license coverage by status"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("供電執照範圍", "electricity licence areas", "電力ライセンス区域"),
  },
  {
    key: "khFuelOsm", file: "kh_fuel_osm.pmtiles", sourceId: "kh-fuel-osm", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1688,
    parts: [
      line("kh-fuel-osm-pipelines-line", "pipelines", 6, constGetter("pipeline"), { lineWidth: { pipeline: [0.8, 1.8] } }),
      point("kh-fuel-osm-fuel-circle", "fuel", 7, constGetter("fuel"), { small: true }),
    ],
    cats: A_FUEL_CATS, dashLabel: null,
    title: { props: ["name", "brand"], fallback: l3("加油站或管線", "Fuel station or pipeline", "ガソリンスタンド・パイプライン") },
    fields: [
      { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "substance", label: l3("輸送物質（OSM 標註）", "Substance (OSM)", "輸送物質（OSM 記載）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM 加油站 1,653 處與 man_made=pipeline 管線 35 段（合計 1,688；輸送物質多未標註，有標註者皆為水）；官方無加油站位置資料，OSM 為補缺；放大到 z7 起顯示", "OSM fuel stations 1,653 and man_made=pipeline segments 35 (1,688 in total; substance mostly untagged, tagged ones are water); no official fuel-station locations exist, OSM fills the gap; shown from z7", "OSM ガソリンスタンド 1,653 と man_made=pipeline 35 区間（計 1,688。輸送物質は多くが未記載で、記載ありは水）。公式のスタンド位置データはなく OSM で補完。z7 以上で表示"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "khOilGasBlocksOdc", file: "kh_oil_gas_blocks_odc.pmtiles", sourceId: "kh-oil-gas-blocks-odc", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 29,
    parts: [
      fill("kh-oil-gas-blocks-odc-fill", "blocks", 5, raw("rig_type"), { fillOpacity: 0.25 }),
      line("kh-oil-gas-blocks-odc-line", "blocks", 4, raw("rig_type"), { lineWidth: { Onshore: [0.8, 1.6], Offshore: [0.8, 1.6] } }),
    ],
    cats: A_OILGAS_CATS,
    title: { props: ["block"], fallback: l3("油氣區塊", "Oil and gas block", "石油・ガスブロック") },
    fields: [
      { prop: "rig_type", label: l3("區位", "Setting", "区分"), map: { Onshore: l3("陸域", "Onshore", "陸域"), Offshore: l3("海域", "Offshore", "海域") } },
      A_NUM("ssize_skm", l3("面積", "Area", "面積"), "km²"), { prop: "operator", label: l3("作業者（原文）", "Operator (original)", "オペレーター（原文）") },
      { prop: "co_oper", label: l3("共同作業者（原文）", "Co-operator (original)", "共同事業者（原文）") }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 油氣區塊 29 個（陸域 19、海域 10）；是礦權區塊範圍，不是石化設施；資料 2007–2020 年，作業者欄多為來源未填；海域區塊不歸屬任何郡", "ODC oil and gas blocks: 29 (onshore 19, offshore 10); these are licence block extents, not petroleum facilities; data from 2007–2020, and the operator field is mostly blank in the source; offshore blocks are not assigned to a district", "ODC の石油・ガスブロック 29（陸域 19・海域 10）。鉱区の範囲であり石油関連施設ではない。データは 2007–2020 年で、オペレーター欄は出典で空欄が多い。海域ブロックは郡に属さない"),
      l3("放大到 z5 起填色，z4 起畫外框", "Fill from z5, outline from z4", "z5 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Oil_gas_block"), sourceUrl: A_WFS("Oil_gas_block"),
    license: l3("CC BY（ODC 資料集頁標示）", "CC BY (stated on the ODC dataset page)", "CC BY（ODC データセットページの記載）"), fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("油氣區塊", "oil and gas blocks", "石油・ガスブロック"),
  },
  {
    key: "khPowerOsm", file: "kh_power_osm.pmtiles", sourceId: "kh-power-osm", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 377,
    parts: [
      line("kh-power-osm-lines-line", "lines", 4, mapGetter("voltage", A_VOLT_MAP, "line115"), { lineWidth: { line230: [0.9, 2], line115: [0.7, 1.6] } }),
      point("kh-power-osm-substations-circle", "substations", 5, constGetter("substation"), { small: true }),
      point("kh-power-osm-generators-circle", "generators", 5, constGetter("generator")),
      point("kh-power-osm-plants-circle", "plants", 4, raw("plant:source")),
    ],
    cats: A_POWER_CATS, dashLabel: null,
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力施設") },
    fields: [
      { prop: "operator", label: l3("營運者（原文）", "Operator (original)", "運営者（原文）") }, { prop: "plant:output:electricity", label: l3("輸出功率（OSM 標註）", "Output (OSM)", "出力（OSM 記載）") },
      { prop: "voltage", label: l3("電壓（V，原值）", "Voltage (V, raw)", "電圧（V・原値）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM 電廠 40、發電機組 16、變電站 66、輸電線 255 段（合計 377；不含電桿與中低壓線）；OSM 較稀疏，官方 EAC、EDC 現行名冊未取得", "OSM power plants 40, generators 16, substations 66 and lines 255 segments (377 in total; poles and minor lines excluded); OSM is sparse and the current official EAC/EDC registers were not obtained", "OSM 発電所 40・発電機 16・変電所 66・送電線 255 区間（計 377。電柱と配電線は除く）。OSM は疎で、公式の EAC・EDC 現行名簿は未取得"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("電力設施", "power facilities", "電力施設"),
  },
  {
    key: "khPowerPlantsOdc", file: "kh_power_plants_odc.pmtiles", sourceId: "kh-power-plants-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 116,
    parts: [point("kh-power-plants-odc-circle", "plants", 4, mapGetter("subtype", A_PLANT_MAP, "thermal"), {
      size: A_PLANT_SIZE,
      hollow: { when: A_PLANT_NOT_OP, js: (p) => str(p.status) !== "Operational", label: l3("空心＝規劃、施工中、延後或狀態未明", "Hollow = planned, under construction, postponed or status unknown", "白抜き＝計画・建設中・延期・状態不明") },
    })],
    cats: A_PLANT_CATS, sizeLegend: [A_PLANT_SIZE],
    title: { props: ["name"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: {
        Operational: l3("營運中", "Operational", "稼働中"), Planned: l3("規劃中", "Planned", "計画中"), "Under Construction": l3("施工中", "Under construction", "建設中"),
        Postponed: l3("已延後", "Postponed", "延期"), Unknown: l3("不明", "Unknown", "不明") } },
      A_NUM("capacity_mw", l3("裝置容量", "Capacity", "設備容量"), "MW"), { prop: "year", label: l3("年份（來源欄）", "Year (source field)", "年（出典欄）"), kind: "year" },
      A_TXT("river", "河川（原文）", "River (original)", "河川（原文）"), { prop: "latest_update", label: l3("來源更新日（原文）", "Source last update (original)", "出典更新日（原文）") },
      { prop: "location_precision", label: l3("位置精度說明（原文）", "Location precision (original)", "位置精度（原文）") }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 電力資料集 116 筆：水力 74、太陽能 16、煤 8、廢棄物 6、油 6、生質 3、風力 2、混合化石 1；營運中 38、規劃 68、施工中 6、延後 3；含規劃與施工中，不是現有電廠清單；多為 2020 年前資料", "ODC power generation dataset: 116 records (hydro 74, solar 16, coal 8, waste 6, oil 6, biomass 3, wind 2, mixed fossil 1; operational 38, planned 68, under construction 6, postponed 3); includes planned and under-construction plants, not a list of existing plants; mostly pre-2020 data", "ODC の電源データ 116 件（水力 74・太陽光 16・石炭 8・廃棄物 6・石油 6・バイオマス 3・風力 2・混合化石 1。稼働中 38・計画 68・建設中 6・延期 3）。計画・建設中を含み、現存発電所の一覧ではない。多くは 2020 年以前のデータ"),
      l3("其中 20 筆座標為「實際位置不明，取公告地名附近」的近似位置；開發商、融資者、施工者欄不輸出", "20 records use approximate locations (actual site unknown, placed at the announced locality); sponsor, lender and contractor fields are not published", "うち 20 件は「実際の位置は不明で公示地名付近」の近似位置。事業者・融資者・施工者欄は掲載しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Power generation in Cambodia"), sourceUrl: "https://data.opendevelopmentcambodia.net/datastore/dump/03828092-90a2-467a-9486-de598d1eab6e",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("電廠", "power plants", "発電所"),
  },
  {
    key: "khSubstationsOdc", file: "kh_substations_odc.pmtiles", sourceId: "kh-substations-odc", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 45,
    parts: [point("kh-substations-odc-circle", "substations", 4, mapGetter("rate_voltage_kv", A_SUBST_MAP, "kv115"))],
    cats: A_SUBST_CATS,
    title: { props: ["name"], fallback: l3("變電站", "Substation", "変電所") },
    fields: [
      { prop: "rate_voltage_kv", label: l3("額定電壓（kV，原值）", "Rated voltage (kV, raw)", "定格電圧（kV・原値）"), kind: "code" }, A_NUM("capacity_mva", l3("容量", "Capacity", "容量"), "MVA"),
      A_NUM("transformer", l3("變壓器數", "Transformers", "変圧器数")), { prop: "operation_year", label: l3("啟用年（原文）", "Operation year (original)", "運転開始年（原文）"), kind: "year" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("EDC 2014 年報變電站 45 座（2014 年舊版，啟用年 1999–2014）；現況已大幅擴建；OSM 變電站見「電廠、輸電線與變電站（OSM）」", "EDC 2014 annual report substations: 45 (2014 edition, commissioned 1999–2014); the grid has expanded considerably since; OSM substations are in the OSM power layer", "EDC 2014 年報の変電所 45 座（2014 年版、運転開始 1999–2014）。その後系統は大幅に拡張。OSM の変電所は「電力施設（OSM）」を参照"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Substations（EDC Annual Report 2014）"), sourceUrl: A_WFS("Substations"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("變電站", "substations", "変電所"),
  },
  {
    key: "khTransmissionLinesOdc", file: "kh_transmission_lines_odc.pmtiles", sourceId: "kh-transmission-lines-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 49,
    parts: [
      line("kh-transmission-lines-odc-study-line", "lines", 4, mapGetter("status", A_TL_MAP, "study"), { dashed: true, filter: ["==", ["to-string", ["coalesce", ["get", "status"], ""]], "Under study"], lineWidth: { study: [0.8, 1.8] } }),
      line("kh-transmission-lines-odc-line", "lines", 4, mapGetter("status", A_TL_MAP, "existing"), { filter: ["!=", ["to-string", ["coalesce", ["get", "status"], ""]], "Under study"], lineWidth: { existing: [1, 2.2], building: [1, 2.2] } }),
    ],
    cats: A_TL_CATS, dashLabel: null,
    title: { props: [], fallback: l3("輸電線", "Transmission line", "送電線") },
    fields: [
      A_NUM("voltage_kv", l3("電壓", "Voltage", "電圧"), "kV"), { prop: "year", label: l3("年份（來源欄）", "Year (source field)", "年（出典欄）"), kind: "year" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: { Existing: l3("已建", "Existing", "既設"), "Under construction": l3("施工中", "Under construction", "建設中"), "Under study": l3("研究中", "Under study", "検討中") } }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("EDC 2014 年報輸電線 49 段（230 kV 28、115 kV 21；已建 23、研究中 21、施工中 5）；2014 年舊版，現況已大幅擴建；來源狀態欄為高棉文，已對照成英文", "EDC 2014 annual report transmission lines: 49 segments (230 kV 28, 115 kV 21; existing 23, under study 21, under construction 5); 2014 edition, the grid has expanded considerably since; the source status field was in Khmer and is mapped to English", "EDC 2014 年報の送電線 49 区間（230 kV 28・115 kV 21。既設 23・検討中 21・建設中 5）。2014 年版でその後大幅に拡張。出典の状態欄はクメール語で、英語に対応づけた"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Transmission lines in Cambodia 2009–2014（EDC Annual Report 2014）"), sourceUrl: A_WFS("transmission-lines-in-cambodia-2009-2014"),
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("輸電線", "transmission lines", "送電線"),
  },
  // ───────── 環境、金融 ─────────
  {
    key: "khEmissionSourcesClimateTrace", file: "kh_emission_sources_climate_trace.pmtiles", sourceId: "kh-emission-sources-climate-trace", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 288,
    parts: [point("kh-emission-sources-climate-trace-circle", "emissions", 4, mapGetter("subsector", A_EMIT_MAP, "textile"), { size: A_EMIT_SIZE })],
    cats: A_EMIT_CATS, sizeLegend: [A_EMIT_SIZE],
    title: { props: ["name"], fallback: l3("排放源", "Emission source", "排出源") },
    fields: [
      A_NUM("pm25_t", l3("PM2.5 年排放估計", "Estimated annual PM2.5", "PM2.5 年間排出推計"), "t"),
      { prop: "sector", label: l3("部門（原文）", "Sector (original)", "部門（原文）"), kind: "code" }, { prop: "subsector", label: l3("子部門（原文）", "Subsector (original)", "サブ部門（原文）"), kind: "code" },
      A_NUM("capacity", l3("設施規模（來源欄）", "Capacity (source field)", "規模（出典欄）")), { prop: "capacity_unit", label: l3("規模單位（原文）", "Capacity unit (original)", "規模の単位（原文）") },
      { prop: "year", label: l3("年份", "Year", "年"), kind: "year" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("Climate TRACE 2025 年 PM2.5 點源排放 288 筆（紡織成衣 245、船運 20、航空 11、水泥 6、發電 6）；為衛星與模型推估的估計值，非實測；圖示大小＝年排放估計", "Climate TRACE 2025 PM2.5 point sources: 288 (textiles and apparel 245, shipping 20, aviation 11, cement 6, power 6); satellite and model estimates, not measurements; symbol size = estimated annual emission", "Climate TRACE 2025 年の PM2.5 点源 288 件（繊維・衣料 245・海運 20・航空 11・セメント 6・発電 6）。衛星とモデルによる推計で実測ではない。記号の大きさ＝年間排出推計"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Climate TRACE（HDX khm_pm2_5_source）", sourceUrl: "https://data.humdata.org/dataset/fceb4889-a4a2-4278-a2bf-271ef77bf1b4",
    license: CCBY4, fetchedAt: KH_FETCHED_AT, loading: loading("PM2.5 排放源", "PM2.5 emission sources", "PM2.5 排出源"),
  },
  {
    key: "khPostBanksOsm", file: "kh_post_banks_osm.pmtiles", sourceId: "kh-post-banks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1258,
    parts: [point("kh-post-banks-osm-circle", "finance", 7, raw("kind"), { small: true })],
    cats: A_BANK_CATS,
    title: { props: ["name", "brand"], fallback: l3("金融或郵政據點", "Bank or post point", "金融・郵便拠点") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "kind", label: l3("類型（OSM 標籤）", "Type (OSM tag)", "種別（OSM タグ）"), kind: "code" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 銀行 571、ATM 488、外幣兌換 146、郵局 48、匯款 5（合計 1,258）；官方銀行分行名冊（NBC）未見，OSM 較稀疏；放大到 z7 起顯示", "OSM banks 571, ATMs 488, currency exchange 146, post offices 48, money transfer 5 (1,258 in total); no official NBC branch register found and OSM is sparse; shown from z7", "OSM 銀行 571・ATM 488・両替 146・郵便局 48・送金 5（計 1,258）。公式の銀行支店名簿（NBC）は未確認で OSM は疎。z7 以上で表示"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("銀行與郵局", "banks and post offices", "銀行・郵便局"),
  },
  // ───────── 漁業、林業 ─────────
  {
    key: "khAquaculture2011", file: "kh_aquaculture_2011.pmtiles", sourceId: "kh-aquaculture-2011", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 24,
    parts: [
      fill("kh-aquaculture-2011-fill", "aquaculture", 4, bandGetter("aquaculture_production", A_AQUA_BREAKS, A_AQUA_IDS), { fillOpacity: 0.6 }),
      line("kh-aquaculture-2011-line", "aquaculture", 4, bandGetter("aquaculture_production", A_AQUA_BREAKS, A_AQUA_IDS)),
    ],
    cats: A_AQUA_CATS, legendTitleNote: l3("養殖產量欄（各省，單位來源未標）", "Aquaculture production field (by province; unit not stated)", "養殖生産量欄（州別。単位は出典に記載なし）"),
    title: { props: ["province"], fallback: l3("省", "Province", "州") },
    fields: [
      A_NUM("aquaculture_production", l3("養殖產量", "Aquaculture production", "養殖生産量")), A_NUM("small_scale_fish", l3("小規模漁業", "Small-scale fish", "小規模漁業")), A_NUM("commercial", l3("商業漁業", "Commercial", "商業漁業")),
      A_NUM("marine_fish", l3("海洋魚類", "Marine fish", "海産魚")), A_NUM("total", l3("合計", "Total", "合計")), A_NUM("consumption", l3("消費量（來源欄）", "Consumption (source field)", "消費量（出典欄）")),
      A_NUM("fish_per_1000", l3("fish_per_1000（欄位原名，來源未說明）", "fish_per_1000 (original field name, not explained)", "fish_per_1000（欄名のまま・説明なし）")),
    ],
    legendNotes: [
      l3("ODC 各省養殖與漁獲統計（2011–2014 年）24 省（無 Kep 單獨列）；顏色依「養殖產量」欄分級，來源未標單位，所以不寫單位；其他欄位見點選資料", "ODC aquaculture and fish statistics by province (2011–2014): 24 provinces (Kep not listed separately); colour classes the production field, and no unit is shown because the source does not state one; other fields in the popup", "ODC の州別養殖・漁獲統計（2011–2014 年）24 州（Kep は単独では記載なし）。色は「養殖生産量」欄の分級。出典に単位の記載がないため単位は表示しない。他の欄はポップアップ参照"),
    ],
    popupNotes: [], sourceOrg: A_ODC("Map_aquaculture_production"), sourceUrl: A_WFS("Map_aquaculture_production"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("養殖統計", "aquaculture statistics", "養殖統計"),
  },
  {
    key: "khFisheriesAreasOdc", file: "kh_fisheries_areas_odc.pmtiles", sourceId: "kh-fisheries-areas-odc", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 354,
    parts: [
      fill("kh-fisheries-areas-odc-fill", "fisheries_areas", 7, mapGetter("category", A_FISH_MAP, "cf"), { fillOpacity: 0.3 }),
      line("kh-fisheries-areas-odc-line", "fisheries_areas", 5, mapGetter("category", A_FISH_MAP, "cf")),
    ],
    cats: A_FISH_CATS,
    title: { props: ["name"], fallback: l3("漁業區", "Fishery area", "漁業区域") },
    fields: [
      { prop: "fishery_region", label: l3("內陸或海洋", "Inland or marine", "内水面・海面"), map: { "Inland fishery": l3("內陸漁業", "Inland fishery", "内水面漁業"), "Marine fishery": l3("海洋漁業", "Marine fishery", "海面漁業") } },
      A_HA("size_ha", "面積", "Area", "面積"), { prop: "province", label: l3("省（原文）", "Province (original)", "州（原文）") },
      { prop: "issuedate", label: l3("公告日（原文）", "Issue date (original)", "公示日（原文）") }, { prop: "reference", label: l3("公告文號（原文）", "Proclamation reference (original)", "公示文書（原文）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("FiA 漁業區 354 面（社區漁業 343：內陸 299、海洋 44；漁業保護區 10；氾濫林 1，洞里薩湖 64.7 萬公頃）；來源更新至 2014 年", "FiA fishery areas: 354 polygons (community fisheries 343: inland 299, marine 44; fish sanctuaries 10; flooded forest 1, Tonle Sap, 647,406 ha); source updated up to 2014", "FiA の漁業区域 354 面（コミュニティ漁業 343：内水面 299・海面 44、漁業保護区 10、冠水林 1＝トンレサップ湖 64.7 万 ha）。出典の更新は 2014 年まで"),
      l3("放大到 z7 起填色，z5 起畫外框", "Fill from z7, outline from z5", "z7 から塗りつぶし、z5 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("fca_en（Fisheries Administration）"), sourceUrl: A_WFS("fca_en"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("漁業區", "fishery areas", "漁業区域"),
  },
  {
    key: "khMarineFisheriesAreas", file: "kh_marine_fisheries_areas.pmtiles", sourceId: "kh-marine-fisheries-areas", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 56,
    parts: [
      fill("kh-marine-fisheries-areas-fill", "marine_areas", 6, mapGetter("zone", A_MFA_MAP, "multi"), { fillOpacity: 0.3 }),
      line("kh-marine-fisheries-areas-line", "marine_areas", 4, mapGetter("zone", A_MFA_MAP, "multi")),
    ],
    cats: A_MFA_CATS,
    title: { props: [], fallback: l3("海洋漁業管理區", "Marine fisheries management area", "海洋漁業管理区域") },
    fields: [
      { prop: "zone", label: l3("分區", "Zone", "区分"), map: {
        Conservation: l3("保育區", "Conservation", "保全区"), "Multiple use": l3("多用途區", "Multiple use", "多目的区"), "Recreational and research diving": l3("休閒潛水與研究區", "Recreational and research diving", "レクリエーション・調査ダイビング区"),
        "Fisheries refugia": l3("漁業避難所", "Fisheries refugia", "漁業リフュジア"), "Community fisheries": l3("社區漁業區", "Community fisheries", "コミュニティ漁業区"), "Fisheries protection": l3("漁業保護區", "Fisheries protection", "漁業保護区") } },
      A_HA("size_ha", "面積", "Area", "面積"), { prop: "established", label: l3("設立日（原文）", "Established (original)", "設立日（原文）") },
      { prop: "reference", label: l3("公告文號", "Proclamation", "公示文書"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("海洋漁業管理區 56 面（休閒潛水與研究 17、保育 16、多用途 13、漁業避難所 5、社區漁業 3、漁業保護 2）；Prakas 364（2016）與 Prakas 193（2018）；來源分區欄為高棉文，已對照成英文；英文版圖層只有 47 面，取高棉文完整版；海上面不裁到陸地界線", "Marine fisheries management areas: 56 polygons (diving and research 17, conservation 16, multiple use 13, refugia 5, community 3, protection 2); Prakas 364 (2016) and Prakas 193 (2018); the source zone field was Khmer and is mapped to English; the English layer has only 47 polygons so the complete Khmer version is used; sea polygons are not clipped to land boundaries", "海洋漁業管理区域 56 面（ダイビング・調査 17・保全 16・多目的 13・リフュジア 5・コミュニティ 3・保護 2）。Prakas 364（2016）と Prakas 193（2018）。出典の区分欄はクメール語で英語に対応づけた。英語版は 47 面のみのため完全なクメール語版を採用。海上の面は陸地境界で切らない"),
      l3("放大到 z6 起填色，z4 起畫外框", "Fill from z6, outline from z4", "z6 から塗りつぶし、z4 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("Marine fisheries management area（Prakas 364）"), sourceUrl: A_WFS("marine-fisheries-management-area"),
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("海洋漁業管理區", "marine fisheries areas", "海洋漁業管理区域"),
  },
  {
    key: "khCommunityForestsOdc", file: "kh_community_forests_odc.pmtiles", sourceId: "kh-community-forests-odc", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 447,
    parts: [
      fill("kh-community-forests-odc-forestry-fill", "community_forestry", 7, constGetter("cf"), { fillOpacity: 0.3 }),
      line("kh-community-forests-odc-forestry-line", "community_forestry", 5, constGetter("cf"), { lineWidth: { cf: [0.6, 1.4] } }),
      fill("kh-community-forests-odc-cpa-fill", "community_protected_areas", 6, constGetter("cpa"), { fillOpacity: 0.3 }),
      line("kh-community-forests-odc-cpa-line", "community_protected_areas", 5, constGetter("cpa"), { lineWidth: { cpa: [0.8, 1.6] } }),
    ],
    cats: A_CF_CATS, dashLabel: null,
    title: { props: ["name"], fallback: l3("社區林或社區保護區", "Community forest or protected area", "コミュニティ林・保護区") },
    fields: [
      A_HA("size_ha", "面積", "Area", "面積"), A_TXT("npa_name", "所屬保護區（原文）", "Parent protected area (original)", "所属保護区（原文）"),
      A_TXT("commune", "Commune（原文）", "Commune (original)", "Commune（原文）"), A_TXT("issuedate", "公告日（原文）", "Issue date (original)", "公示日（原文）"),
      A_TXT("issued_dat", "公告日（社區保護區，原文）", "Issue date (CPA, original)", "公示日（CPA・原文）"), { prop: "reference", label: l3("公告文號（原文）", "Proclamation reference (original)", "公示文書（原文）"), kind: "code" }, ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC 社區林 348 面（更新至 2014 年）與社區保護區 99 面（2026 年 3 月更新），合計 447；兩者為不同的法定類別，分開成層；只輸出範圍與地名、公告文號，不輸出社區組織資料", "ODC community forestry 348 polygons (updated to 2014) and community protected areas 99 polygons (updated March 2026), 447 in total; two separate legal categories, kept apart; only extents, place names and proclamation references are published, not community organisation data", "ODC のコミュニティ林 348 面（2014 年更新）とコミュニティ保護区 99 面（2026 年 3 月更新）、計 447。法的に別カテゴリのため別レイヤ。範囲・地名・公示文書のみ掲載し、コミュニティ組織のデータは掲載しない"),
      l3("放大到 z6–7 起填色，z5 起畫外框", "Fill from z6–7, outline from z5", "z6–7 から塗りつぶし、z5 から輪郭"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: A_ODC("communityforestry_en、CPAs_en"), sourceUrl: A_WFS("communityforestry_en"),
    sourceNotes: [l3("社區保護區來源：ODCambodia:CPAs_en", "Community protected areas source: ODCambodia:CPAs_en", "コミュニティ保護区の出典：ODCambodia:CPAs_en")],
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("社區林", "community forests", "コミュニティ林"),
  },
];

// ═════════════════════════ B 組：災害、醫療、工商、土地使用、宗教社福、觀光、交通、水資源、氣象（37 個 dataset） ═════════════════════════

const B_CCBYSA4 = l3("CC BY-SA 4.0（可商用，須標出處並以相同方式分享）", "CC BY-SA 4.0 (commercial use allowed, attribution and share-alike required)", "CC BY-SA 4.0（商用可・出典表示と継承が必須）");
const B_MAGMA5 = ["#3b0f70", "#8a2a81", "#d1426a", "#f78a5b", "#feca8d"] as const;
const B_BLUE5 = ["#1e3a8a", "#1d4ed8", "#3b82f6", "#7dd3fc", "#e0f2fe"] as const;
const B_AMBER5 = ["#7c4a03", "#b45309", "#f59e0b", "#fcd34d", "#fef3c7"] as const;
const B_TEAL4 = ["#164e63", "#0e7490", "#22d3ee", "#a5f3fc"] as const;
const B_GREEN4 = ["#14532d", "#15803d", "#4ade80", "#bbf7d0"] as const;
const B_NODATA = idc("nodata", KH_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）");
const B_BANDS5 = ["b0", "b1", "b2", "b3", "b4"] as const;
const B_BANDS4 = ["b0", "b1", "b2", "b3"] as const;
const B_OP: PhField = { prop: "operator", label: l3("營運者（原文）", "Operator (original)", "運営者（原文）") };

// ───────── 類別常數 ─────────

const B_BOMB_CATS: readonly PhCat[] = [
  idc("gp", ORANGE, "通用炸彈（General Purpose）", "General-purpose bomb", "汎用爆弾（General Purpose）"),
  idc("ammo", AMBER, "彈藥（Ammunition，機砲彈等）", "Ammunition (cannon rounds etc.)", "弾薬（Ammunition、機関砲弾など）"),
  idc("incendiary", MAGENTA, "燃燒彈（Incendiary）", "Incendiary", "焼夷弾（Incendiary）"),
  idc("cluster", VIOLET, "集束炸彈（Cluster Bomb）", "Cluster bomb", "クラスター爆弾（Cluster Bomb）"),
  idc("rocket", CYAN, "火箭彈（Rocket）", "Rocket", "ロケット弾（Rocket）"),
  idc("other", GREY, "其他（砲彈、飛彈、照明彈、地雷等）", "Other (artillery, missiles, flares, mines, etc.)", "その他（砲弾・ミサイル・照明弾・地雷など）"),
];
const B_BOMB_MAP: Readonly<Record<string, string>> = { General_Purpose: "gp", Ammunition: "ammo", Incendiary: "incendiary", Cluster_Bomb: "cluster", Rocket: "rocket" };
const B_FEAR_CATS: readonly PhCat[] = [
  idc("high", ORANGE, "High（高）", "High", "High（高）"),
  idc("medium", AMBER, "Medium（中）", "Medium", "Medium（中）"),
  idc("low", CYAN, "Low（低）", "Low", "Low（低）"),
  idc("blank", GREY, "調查未填", "Not recorded in survey", "調査で未記入"),
];
const B_ERWCAS_CATS: readonly PhCat[] = [
  idc("b0", B_MAGMA5[0], "0 人", "0 people", "0 人"),
  idc("b1", B_MAGMA5[1], "1–2 人", "1–2 people", "1–2 人"),
  idc("b2", B_MAGMA5[2], "3–5 人", "3–5 people", "3–5 人"),
  idc("b3", B_MAGMA5[3], "6–10 人", "6–10 people", "6–10 人"),
  idc("b4", B_MAGMA5[4], "≥11 人", "≥11 people", "≥11 人"),
  B_NODATA,
];
const B_FLOODDIS_CATS: readonly PhCat[] = [
  idc("b0", B_BLUE5[0], "<5 萬戶", "<50,000 families", "<5 万世帯"),
  idc("b1", B_BLUE5[1], "5–25 萬戶", "50,000–250,000", "5–25 万世帯"),
  idc("b2", B_BLUE5[2], "25–50 萬戶", "250,000–500,000", "25–50 万世帯"),
  idc("b3", B_BLUE5[3], "50–100 萬戶", "500,000–1,000,000", "50–100 万世帯"),
  idc("b4", B_BLUE5[4], "≥100 萬戶", "≥1,000,000", "≥100 万世帯"),
  B_NODATA,
];
const B_HEALTHODC_CATS: readonly PhCat[] = [
  idc("center", ORANGE, "衛生中心（health center）", "Health center", "ヘルスセンター（health center）", { parts: ["kh-health-odc-centers-circle"], radius: 5 }),
  idc("post", AMBER, "衛生站（health post）", "Health post", "ヘルスポスト（health post）", { parts: ["kh-health-odc-posts-circle"] }),
];
const B_HEALTHOSM_CATS: readonly PhCat[] = [
  cat("hospital", ["amenity=hospital"], MAGENTA, "醫院", "Hospital", "病院", { radius: 6 }),
  cat("clinic", ["amenity=clinic", "healthcare=clinic", "healthcare=centre"], CYAN, "診所、醫療中心", "Clinic or health centre", "診療所・医療センター"),
  cat("doctors", ["amenity=doctors", "healthcare=doctor"], BLUE, "醫師診間", "Doctors", "医院"),
  cat("dentist", ["amenity=dentist", "healthcare=dentist"], VIOLET, "牙醫", "Dentist", "歯科"),
  cat("pharmacy", ["amenity=pharmacy"], GREEN, "藥局", "Pharmacy", "薬局"),
];
const B_LANDPRICE_CATS: readonly PhCat[] = [
  idc("b0", B_AMBER5[0], "<100 美元／m²", "<100 USD/m²", "<100 米ドル／m²"),
  idc("b1", B_AMBER5[1], "100–299", "100–299", "100–299"),
  idc("b2", B_AMBER5[2], "300–749", "300–749", "300–749"),
  idc("b3", B_AMBER5[3], "750–1,499", "750–1,499", "750–1,499"),
  idc("b4", B_AMBER5[4], "≥1,500", "≥1,500", "≥1,500"),
  B_NODATA,
];
const B_LANDUSE_MAP: Readonly<Record<string, string>> = {
  residential: "residential", farmland: "farmland", forest: "forest", religious: "religious", retail: "commercial", commercial: "commercial",
  industrial: "industrial", military: "military", construction: "works", quarry: "works", landfill: "works",
};
const B_LANDUSE_CATS: readonly PhCat[] = [
  idc("residential", AMBER, "住宅（residential）", "Residential", "住宅（residential）"),
  idc("farmland", GREEN, "農地（farmland）", "Farmland", "農地（farmland）"),
  idc("forest", TEAL, "森林（forest）", "Forest", "森林（forest）"),
  idc("religious", VIOLET, "宗教用地（religious）", "Religious", "宗教用地（religious）"),
  idc("commercial", MAGENTA, "商業、零售（commercial、retail）", "Commercial and retail", "商業・小売（commercial、retail）"),
  idc("industrial", ORANGE, "工業（industrial）", "Industrial", "工業（industrial）"),
  idc("military", BLUE, "軍事（military）", "Military", "軍事（military）"),
  idc("works", CYAN, "工地、採石、掩埋場（construction、quarry、landfill）", "Construction, quarry, landfill", "工事・採石・埋立（construction、quarry、landfill）"),
  idc("other", GREY, "其他（墓地、教育用地）", "Other (cemetery, education)", "その他（墓地・教育用地）"),
];
const B_MARKET_CATS: readonly PhCat[] = [
  cat("market", ["amenity=marketplace"], ORANGE, "市場（marketplace）", "Marketplace", "市場（marketplace）", { radius: 5 }),
  cat("orchard", ["landuse=orchard"], GREEN, "果園（orchard）", "Orchard", "果樹園（orchard）"),
  cat("farm", ["landuse=farmyard", "landuse=plant_nursery", "landuse=vineyard"], AMBER, "農家庭院、苗圃、葡萄園", "Farmyard, plant nursery, vineyard", "農家の敷地・苗畑・ブドウ園"),
  cat("storage", ["man_made=silo", "shop=agrarian"], CYAN, "穀倉、農資店", "Silo, agrarian shop", "サイロ・農業資材店"),
];
const B_RELIGION_CATS: readonly PhCat[] = [
  cat("buddhist", ["buddhist"], AMBER, "佛教", "Buddhist", "仏教"),
  cat("hindu", ["hindu"], ORANGE, "印度教", "Hindu", "ヒンドゥー教"),
  cat("muslim", ["muslim"], GREEN, "伊斯蘭教", "Muslim", "イスラム教"),
  cat("christian", ["christian"], BLUE, "基督宗教", "Christian", "キリスト教"),
];
const B_INDIG_CATS: readonly PhCat[] = [
  idc("b0", B_GREEN4[0], "<2,000 ha", "<2,000 ha", "<2,000 ha"),
  idc("b1", B_GREEN4[1], "2,000–4,999 ha", "2,000–4,999 ha", "2,000–4,999 ha"),
  idc("b2", B_GREEN4[2], "5,000–9,999 ha", "5,000–9,999 ha", "5,000–9,999 ha"),
  idc("b3", B_GREEN4[3], "≥10,000 ha", "≥10,000 ha", "≥10,000 ha"),
  idc("nodata", KH_NOT_COVERED_COLOR, "無登記資料（不是 0）", "No registered data (not zero)", "登録データなし（0 ではない）"),
];
const B_POVERTY_CATS: readonly PhCat[] = [
  idc("k0", B_MAGMA5[0], "省級 <12%", "Province <12%", "州 <12%", { parts: ["kh-poverty-odc-khet-fill"] }),
  idc("k1", B_MAGMA5[1], "省級 12–15%", "Province 12–15%", "州 12–15%", { parts: ["kh-poverty-odc-khet-fill"] }),
  idc("k2", B_MAGMA5[2], "省級 16–19%", "Province 16–19%", "州 16–19%", { parts: ["kh-poverty-odc-khet-fill"] }),
  idc("k3", B_MAGMA5[4], "省級 ≥20%", "Province ≥20%", "州 ≥20%", { parts: ["kh-poverty-odc-khet-fill"] }),
  idc("d0", B_TEAL4[0], "郡級 <15%", "District <15%", "郡 <15%", { parts: ["kh-poverty-odc-district-fill"] }),
  idc("d1", B_TEAL4[1], "郡級 15–19.9%", "District 15–19.9%", "郡 15–19.9%", { parts: ["kh-poverty-odc-district-fill"] }),
  idc("d2", B_TEAL4[2], "郡級 20–24.9%", "District 20–24.9%", "郡 20–24.9%", { parts: ["kh-poverty-odc-district-fill"] }),
  idc("d3", B_TEAL4[3], "郡級 ≥25%", "District ≥25%", "郡 ≥25%", { parts: ["kh-poverty-odc-district-fill"] }),
  idc("nodata", KH_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const B_STAYEAT_MAP: Readonly<Record<string, string>> = {
  "tourism=hotel": "hotel", "tourism=motel": "hotel", "tourism=resort": "hotel",
  "tourism=guest_house": "guest", "tourism=hostel": "guest", "tourism=apartment": "guest",
  "amenity=restaurant": "restaurant", "amenity=cafe": "cafe", "amenity=fast_food": "cafe", "amenity=bar": "bar",
};
const B_STAYEAT_CATS: readonly PhCat[] = [
  idc("hotel", MAGENTA, "旅館、汽車旅館、度假村", "Hotel, motel, resort", "ホテル・モーテル・リゾート"),
  idc("guest", VIOLET, "民宿、青年旅舍、公寓式住宿", "Guest house, hostel, apartment", "ゲストハウス・ホステル・アパート"),
  idc("restaurant", ORANGE, "餐廳", "Restaurant", "レストラン"),
  idc("cafe", AMBER, "咖啡館、速食", "Cafe, fast food", "カフェ・ファストフード"),
  idc("bar", BLUE, "酒吧", "Bar", "バー"),
  idc("other", GREY, "其他（景點、野餐區）", "Other (attraction, picnic site)", "その他（観光地・ピクニックサイト）"),
];
const B_TOURISM_CATS: readonly PhCat[] = [
  idc("attraction", AMBER, "景點（attraction）", "Attraction", "観光地（attraction）"),
  idc("viewpoint", CYAN, "觀景點（viewpoint）", "Viewpoint", "展望地点（viewpoint）"),
  idc("beach", BLUE, "海灘（beach）", "Beach", "ビーチ（beach）"),
  idc("camp", GREEN, "露營地、野餐區", "Camp site, picnic site", "キャンプ場・ピクニックサイト"),
  idc("park", MAGENTA, "主題樂園、動物園", "Theme park, zoo", "テーマパーク・動物園"),
  idc("other", GREY, "其他（洞穴入口、溫泉等）", "Other (cave entrance, hot spring, etc.)", "その他（洞窟入口・温泉など）"),
];
const B_TOURISM_MAP: Readonly<Record<string, string>> = {
  "tourism=attraction": "attraction", "tourism=viewpoint": "viewpoint", "natural=beach": "beach",
  "tourism=camp_site": "camp", "tourism=picnic_site": "camp", "tourism=theme_park": "park", "tourism=zoo": "park",
};
const B_AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], CYAN, "大型機場（large_airport）", "Large airport", "大型空港（large_airport）", { radius: 7 }),
  cat("medium", ["medium_airport"], BLUE, "中型機場（medium_airport）", "Medium airport", "中型空港（medium_airport）", { radius: 6 }),
  cat("small", ["small_airport"], TEAL, "小型機場（small_airport）", "Small airport", "小型空港（small_airport）", { radius: 5 }),
  cat("heliport", ["heliport"], VIOLET, "直升機場（heliport）", "Heliport", "ヘリポート（heliport）"),
];
const B_BRIDGE_CATS: readonly PhCat[] = [
  idc("road", ORANGE, "公路橋", "Road bridge", "道路橋"),
  idc("rail", CYAN, "鐵路橋", "Rail bridge", "鉄道橋"),
  idc("culvert", GREY, "涵洞（culvert）", "Culvert", "カルバート（culvert）"),
  idc("tunnel", VIOLET, "隧道、穿越通道", "Tunnel or passage", "トンネル・通路"),
];
const B_BRIDGE_GETTER: PhCatGetter = {
  expr: ["case",
    ["!=", ["to-string", ["coalesce", ["get", "tunnel"], ""]], ""],
    ["case", ["==", ["to-string", ["coalesce", ["get", "tunnel"], ""]], "culvert"], "culvert", "tunnel"],
    ["!=", ["to-string", ["coalesce", ["get", "railway"], ""]], ""], "rail",
    "road"],
  js: (p) => (str(p.tunnel) ? (str(p.tunnel) === "culvert" ? "culvert" : "tunnel") : str(p.railway) ? "rail" : "road"),
};
const B_HUB_CATS: readonly PhCat[] = [
  cat("aerodrome", ["aeroway=aerodrome"], VIOLET, "機場（OSM）", "Aerodrome (OSM)", "空港（OSM）", { parts: ["kh-hubs-osm-hubs-circle"] }),
  cat("port", ["landuse=industrial", "harbour=yes", "landuse=harbour"], BLUE, "港區", "Port or harbour area", "港湾地区", { parts: ["kh-hubs-osm-hubs-circle"] }),
  cat("marina", ["leisure=marina"], CYAN, "遊艇港", "Marina", "マリーナ", { parts: ["kh-hubs-osm-hubs-circle"] }),
  cat("lighthouse", ["man_made=lighthouse"], AMBER, "燈塔", "Lighthouse", "灯台", { parts: ["kh-hubs-osm-hubs-circle"], radius: 5 }),
  cat("pier", ["pier"], GREY, "碼頭棧橋（pier）", "Pier", "桟橋（pier）", { parts: ["kh-hubs-osm-piers-line"] }),
  cat("breakwater", ["breakwater"], TEAL, "防波堤", "Breakwater", "防波堤", { parts: ["kh-hubs-osm-piers-line"] }),
];
const B_RAILODC_CATS: readonly PhCat[] = [
  idc("existing", AMBER, "既有路線（Existing）", "Existing line", "既存路線（Existing）", { parts: ["kh-railways-odc-existing-line"] }),
  idc("proposed", MAGENTA, "規劃新線（Proposed，虛線）", "Proposed new line (dashed)", "計画新線（Proposed、破線）", { parts: ["kh-railways-odc-proposed-line"] }),
];
const B_RAILOSM_CATS: readonly PhCat[] = [
  idc("main", BLUE, "鐵路（rail）", "Railway", "鉄道（rail）", { parts: ["kh-railways-osm-rail-line"] }),
  idc("service", CYAN, "調車場、側線、支線（yard、siding、spur）", "Yard, siding, spur", "操車場・側線・引込線（yard、siding、spur）", { parts: ["kh-railways-osm-rail-line"] }),
  idc("abandoned", GREY, "廢線（abandoned，虛線）", "Abandoned (dashed)", "廃線（abandoned、破線）", { parts: ["kh-railways-osm-abandoned-line"] }),
];
const B_RAILOSM_GETTER: PhCatGetter = {
  expr: ["case", ["!=", ["to-string", ["coalesce", ["get", "service"], ""]], ""], "service", "main"],
  js: (p) => (str(p.service) ? "service" : "main"),
};
const B_ROADFAC_CATS: readonly PhCat[] = [
  cat("signal", ["highway=traffic_signals"], AMBER, "紅綠燈", "Traffic signals", "信号機"),
  cat("toll", ["barrier=toll_booth"], ORANGE, "收費站", "Toll booth", "料金所", { radius: 5 }),
  cat("rest", ["highway=rest_area"], CYAN, "休息區", "Rest area", "休憩エリア", { radius: 5 }),
  cat("camera", ["highway=speed_camera"], MAGENTA, "測速照相", "Speed camera", "速度カメラ", { radius: 5 }),
];
const B_ROAD_MAP: Readonly<Record<string, string>> = {
  motorway: "motorway", motorway_link: "motorway", trunk: "trunk", trunk_link: "trunk", primary: "primary", primary_link: "primary",
  secondary: "secondary", secondary_link: "secondary", tertiary: "tertiary", tertiary_link: "tertiary",
  unclassified: "minor", residential: "minor", living_street: "minor",
};
const B_ROAD_CATS: readonly PhCat[] = [
  idc("motorway", MAGENTA, "高速公路（motorway）", "Motorway", "高速道路（motorway）", { parts: ["kh-roads-osm-major-line"] }),
  idc("trunk", ORANGE, "國道、幹道（trunk）", "Trunk road", "幹線道路（trunk）", { parts: ["kh-roads-osm-major-line"] }),
  idc("primary", AMBER, "主要道路（primary）", "Primary road", "主要道路（primary）", { parts: ["kh-roads-osm-major-line"] }),
  idc("secondary", CYAN, "次要道路（secondary）", "Secondary road", "二級道路（secondary）", { parts: ["kh-roads-osm-major-line"] }),
  idc("tertiary", TEAL, "三級道路（tertiary）", "Tertiary road", "三級道路（tertiary）", { parts: ["kh-roads-osm-major-line"] }),
  idc("minor", GREY, "地方道路、住宅區街道（z9 起）", "Local and residential streets (from z9)", "地方道路・住宅街（z9 以上）", { parts: ["kh-roads-osm-minor-line"] }),
];
const B_ROAD_MINOR = ["unclassified", "residential", "living_street"] as const;
const B_STATION_CATS: readonly PhCat[] = [
  idc("rail", ORANGE, "鐵道站（station、halt）", "Railway station or halt", "鉄道駅（station、halt）", { parts: ["kh-stations-osm-rail-circle"], radius: 6 }),
  idc("bus_stop", CYAN, "公車站牌（bus_stop）", "Bus stop", "バス停（bus_stop）", { parts: ["kh-stations-osm-bus-circle"] }),
  idc("bus_station", BLUE, "客運站（bus_station）", "Bus station", "バスターミナル（bus_station）", { parts: ["kh-stations-osm-bus-circle"], radius: 5 }),
  idc("ferry", TEAL, "渡輪碼頭", "Ferry terminal", "フェリーターミナル", { parts: ["kh-stations-osm-ferry-circle"], radius: 5 }),
];
const B_CANAL_CATS: readonly PhCat[] = [
  idc("large", TEAL, "大運河（Canal Large）", "Large canal", "大運河（Canal Large）", { parts: ["kh-canals-odc-large-line"] }),
  idc("small", CYAN, "小運河（Canal Small，z8 起）", "Small canal (from z8)", "小運河（Canal Small、z8 以上）", { parts: ["kh-canals-odc-small-line"] }),
  idc("abandoned", GREY, "廢棄運河（虛線）", "Abandoned canal (dashed)", "廃運河（破線）", { parts: ["kh-canals-odc-abandoned-line"] }),
];
const B_DAM_CATS: readonly PhCat[] = [
  idc("levee", AMBER, "堤防（Levee）", "Levee", "堤防（Levee）"),
  idc("dam", ORANGE, "水壩（土壩 Earthen Dam、砌石壩 Masonry Dam）", "Dam (earthen, masonry)", "ダム（土堰堤・石積み堰堤）"),
];
const B_HYDRO_CATS: readonly PhCat[] = [
  idc("river", BLUE, "河（river）", "River", "河川（river）", { parts: ["kh-hydro-osm-river-line"] }),
  idc("stream", CYAN, "溪（stream，z8 起）", "Stream (from z8)", "小川（stream、z8 以上）", { parts: ["kh-hydro-osm-minor-line"] }),
  idc("canal", TEAL, "運河（canal，z8 起）", "Canal (from z8)", "運河（canal、z8 以上）", { parts: ["kh-hydro-osm-minor-line"] }),
  idc("lake", "#3b82f6", "湖、水庫、蓄水池（z8 起填色）", "Lake, reservoir, basin (filled from z8)", "湖・貯水池・水槽（z8 以上で塗り）", { parts: ["kh-hydro-osm-water-fill", "kh-hydro-osm-water-line"] }),
  idc("other", "#38bdf8", "池塘、河道及未標類型的水體（z8 起填色）", "Ponds, channels and untyped water (filled from z8)", "池・水路・種別なしの水域（z8 以上で塗り）", { parts: ["kh-hydro-osm-water-fill", "kh-hydro-osm-water-line"] }),
];
const B_HYDRO_WATER_MAP: Readonly<Record<string, string>> = { lake: "lake", reservoir: "lake", basin: "lake" };
const B_RIVER_CATS: readonly PhCat[] = [
  idc("high", BLUE, "高階河流（Strahler 4–6）", "Higher-order river (Strahler 4–6)", "高次河川（Strahler 4–6）", { parts: ["kh-rivers-odc-rivers-line"] }),
  idc("mid", CYAN, "中階河流（Strahler 3）", "Mid-order river (Strahler 3)", "中次河川（Strahler 3）", { parts: ["kh-rivers-odc-rivers-line"] }),
  idc("low", TEAL, "低階河流（Strahler 1–2）", "Lower-order river (Strahler 1–2)", "低次河川（Strahler 1–2）", { parts: ["kh-rivers-odc-rivers-line"] }),
  idc("major", "#60a5fa", "主要河流面", "Major river polygon", "主要河川の水面", { parts: ["kh-rivers-odc-major-fill"] }),
];
const B_WATERFAC_CATS: readonly PhCat[] = [
  cat("supply", ["amenity=drinking_water", "man_made=water_well", "man_made=water_tower", "man_made=water_works", "man_made=reservoir_covered"], BLUE, "取水、供水（飲水點、水井、水塔、水廠、蓄水槽）", "Water supply (drinking water, wells, towers, works, covered reservoirs)", "取水・給水（水飲み場・井戸・給水塔・浄水場・蓋付き貯水槽）"),
  cat("control", ["waterway=lock_gate", "waterway=weir", "waterway=dam"], AMBER, "水閘、堰、壩", "Lock gate, weir, dam", "水門・堰・ダム"),
  cat("wastewater", ["man_made=wastewater_plant"], VIOLET, "污水處理廠", "Wastewater plant", "下水処理場", { radius: 5 }),
];

// ═════════════════════════ 規格 ═════════════════════════

const KH_SPECS_B: readonly KhLayerSpec[] = [
  // ───────── 災害 ─────────
  {
    key: "khBombing19651975", file: "kh_bombing_1965_1975.pmtiles", sourceId: "kh-bombing-1965-1975", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 115_267,
    parts: [point("kh-bombing-1965-1975-circle", "bombing", 4, mapGetter("category", B_BOMB_MAP), { small: true })],
    cats: B_BOMB_CATS, heat: { intensity: 0.5 },
    title: { props: ["ordnance"], fallback: l3("投彈紀錄", "Bombing record", "投弾記録") },
    fields: [
      { prop: "DATE", label: l3("日期（原文）", "Date (original)", "日付（原文）") },
      { prop: "aircraft", label: l3("機型（原文）", "Aircraft (original)", "機種（原文）") },
      { prop: "load_qty", label: l3("數量", "Quantity", "数量"), kind: "num" },
      { prop: "load_lbs", label: l3("載彈重量", "Load weight", "搭載重量"), kind: "num", unit: "lb" },
      ORIG("category"),
      { prop: "target", label: l3("目標類型（原文）", "Target type (original)", "目標種別（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("美軍投彈紀錄 115,267 筆，涵蓋期間 1965–1975；圖例依紀錄的彈種分類（category）", "US bombing records: 115,267 entries covering 1965–1975; legend follows the record's munition category", "米軍の投弾記録 115,267 件、対象期間 1965–1975。凡例は記録の弾種区分（category）による"),
      l3("座標是紀錄中的目標位置，不是實際落彈位置；落在國界外 3 km 容差以外的紀錄已剔除；z12 起顯示個別點，拉遠為密度熱區", "Coordinates are the target positions in the records, not impact points; records beyond a 3 km tolerance outside the border were dropped; individual points from z12, a density heatmap when zoomed out", "座標は記録上の目標位置で、実際の着弾点ではない。国境外 3 km の許容を超える記録は除外。z12 以上で個別点、縮小時は密度ヒートマップ"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Open Development Mekong（ODMekong）轉載之美國政府投彈紀錄", sourceUrl: "https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs?typeNames=ODMekong:cambodia-sites-targeted-in-us-bombing-1965-1975",
    license: l3("公有領域（美國政府資料；ODMekong 授權欄未標）", "Public domain (US government data; licence field not filled on ODMekong)", "パブリックドメイン（米国政府データ。ODMekong の許諾欄は未記入）"), fetchedAt: KH_FETCHED_AT, opacity: 0.8,
    loading: loading("美軍轟炸紀錄", "US bombing records", "米軍の投弾記録"),
  },
  {
    key: "khErwBaseline", file: "kh_erw_baseline.pmtiles", sourceId: "kh-erw-baseline", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 16_224,
    parts: [point("kh-erw-baseline-circle", "erw", 4, mapGetter("fear_level", { High: "high", Medium: "medium", Low: "low" }, "blank"), { small: true })],
    cats: B_FEAR_CATS, heat: { intensity: 0.5 },
    title: { props: [], fallback: l3("未爆彈調查村落", "ERW survey village", "不発弾調査対象の村") },
    fields: [
      { prop: "fear_level", label: l3("恐懼程度（fear level，調查欄位）", "Fear level (survey field)", "恐怖の程度（fear level、調査項目）"), map: { High: l3("高", "High", "高"), Medium: l3("中", "Medium", "中"), Low: l3("低", "Low", "低") } },
      { prop: "land_class", label: l3("土地類別（調查代碼）", "Land class (survey code)", "土地区分（調査コード）"), kind: "code" },
      { prop: "proximity", label: l3("距離分級（proximity，調查欄位）", "Proximity (survey field)", "距離区分（proximity、調査項目）"), map: { "Very Near": l3("極近", "Very near", "極めて近い"), Near: l3("近", "Near", "近い"), Far: l3("遠", "Far", "遠い"), "Very Far": l3("極遠", "Very far", "極めて遠い") } },
      { prop: "survey_year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      { prop: "commune", label: l3("社區（commune，原文）", "Commune (original)", "コミューン（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("未爆彈（ERW）基線調查的村中心點 16,224 個，調查年 2009–2014（ODC 中繼資料 2020）；顏色是調查表的「恐懼程度」欄", "ERW baseline survey village centroids: 16,224 points, surveyed 2009–2014 (ODC metadata 2020); colour follows the survey's fear-level field", "不発弾（ERW）ベースライン調査の村中心点 16,224 点、調査年 2009–2014（ODC メタデータ 2020）。色は調査票の fear level 欄による"),
      l3("點位是村中心，不是污染位置；只輸出到 commune 級的地名，不輸出村名；調查之後的清除與變動不在資料內，只能當歷史基線；z10 起顯示個別點，拉遠為密度熱區", "Points are village centres, not contamination locations; place names only down to commune level, no village names; later clearance is not reflected, so this is a historical baseline; individual points from z10, a density heatmap when zoomed out", "点は村の中心で汚染位置ではない。地名はコミューン級まで（村名は出力しない）。調査後の除去・変化は反映されず、過去のベースライン。z10 以上で個別点、縮小時は密度ヒートマップ"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}：未爆彈基線調查`, sourceUrl: "https://data.opendevelopmentcambodia.net/datastore/dump/26fddd90-5f4c-412c-93c3-6c6566554fda",
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("未爆彈調查村落", "ERW survey villages", "不発弾調査の村"),
  },
  {
    key: "khErwCasualtiesKhet", file: "kh_erw_casualties_khet.pmtiles", sourceId: "kh-erw-casualties-khet", srcMinzoom: 4, srcMaxzoom: 14, color: "#d1426a", count: 25,
    parts: [fill("kh-erw-casualties-khet-fill", "erw_casualties", 4, bandGetter("total_2018_2019", [1, 3, 6, 11], B_BANDS5), { fillOpacity: 0.85 })],
    cats: B_ERWCAS_CATS, legendTitleNote: l3("2018–2019 累計傷亡人數（省）", "Casualties 2018–2019 total (province)", "2018–2019 年の死傷者数累計（州）"),
    title: { props: ["province"], fallback: l3("省", "Province", "州") },
    fields: [
      { prop: "total_2018_2019", label: l3("傷亡人數（2018–2019 累計）", "Casualties (2018–2019 total)", "死傷者数（2018–2019 累計）"), kind: "num", unit: l3("人", "people", "人") },
      { prop: "mine", label: l3("其中地雷", "of which landmines", "うち地雷"), kind: "num", unit: l3("人", "people", "人") },
      { prop: "erw", label: l3("其中未爆彈（ERW）", "of which ERW", "うち不発弾（ERW）"), kind: "num", unit: l3("人", "people", "人") },
    ],
    legendNotes: [
      l3("CMAA 月報 2018 年 1 月至 2019 年 12 月的各省累計傷亡人數，25 省；月別欄不輸出，只留累計", "CMAA monthly reports, January 2018 to December 2019: cumulative casualties for 25 provinces; monthly columns are not published, only the total", "CMAA 月報（2018 年 1 月〜2019 年 12 月）の州別死傷者数累計、25 州。月別の列は出力せず累計のみ"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（CMAA 月報）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:mine_erw_cas_2018-19",
    license: B_CCBYSA4, fetchedAt: KH_FETCHED_AT, opacity: 0.75, loading: loading("未爆彈傷亡", "ERW casualties", "不発弾の死傷者"),
  },
  {
    key: "khFloodDisastersKhet", file: "kh_flood_disasters_khet.pmtiles", sourceId: "kh-flood-disasters-khet", srcMinzoom: 4, srcMaxzoom: 14, color: "#3b82f6", count: 25,
    parts: [fill("kh-flood-disasters-khet-fill", "flood_khet", 4, bandGetter("families_affected", [50000, 250000, 500000, 1000000], B_BANDS5), { fillOpacity: 0.85 })],
    cats: B_FLOODDIS_CATS, legendTitleNote: l3("洪災受災戶數（1996–2021 累計，省）", "Flood-affected families (1996–2021 total, province)", "洪水の被災世帯数（1996–2021 累計、州）"),
    title: { props: ["province"], fallback: l3("省", "Province", "州") },
    fields: [
      { prop: "families_affected", label: l3("受災戶數", "Families affected", "被災世帯数"), kind: "num" },
      { prop: "persons_affected", label: l3("受災人數", "Persons affected", "被災者数"), kind: "num" },
      { prop: "death", label: l3("死亡", "Deaths", "死者"), kind: "num" },
      { prop: "injure", label: l3("受傷", "Injured", "負傷者"), kind: "num" },
      { prop: "missing", label: l3("失蹤", "Missing", "行方不明者"), kind: "num" },
      { prop: "evacuated", label: l3("疏散人數", "Evacuated", "避難者数"), kind: "num" },
      { prop: "relocate", label: l3("遷居人數", "Relocated", "移転者数"), kind: "num" },
      { prop: "houses_destroyed", label: l3("房屋全毀", "Houses destroyed", "全壊家屋"), kind: "num" },
      { prop: "houses_damaged", label: l3("房屋受損", "Houses damaged", "損壊家屋"), kind: "num" },
      { prop: "crop_ha_damaged", label: l3("作物受損面積", "Crop area damaged", "被害農地面積"), kind: "num", unit: "ha" },
      { prop: "los_cattle", label: l3("牲畜損失", "Cattle lost", "家畜の損失"), kind: "num" },
    ],
    legendNotes: [
      l3("NCDM 1996–2021 洪災累計，25 省；顏色依受災戶數分級，缺值為空（不補 0），灰色＝該省無此欄資料", "NCDM flood totals 1996–2021 for 25 provinces; colour follows families affected, missing values stay empty (not filled with 0), grey = no value for that province", "NCDM の洪水被害累計（1996–2021）、25 州。色は被災世帯数の区分。欠損は空（0 で補わない）、灰色＝その州に値なし"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（NCDM 洪水災害統計）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:flood_1996-2021",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.75, loading: loading("洪災統計", "flood disaster statistics", "洪水被害統計"),
  },
  {
    key: "khFloodExtentWfp", file: "kh_flood_extent_wfp.pmtiles", sourceId: "kh-flood-extent-wfp", srcMinzoom: 4, srcMaxzoom: 14, color: "#3b82f6", count: 65,
    parts: [
      fill("kh-flood-extent-wfp-fill", "flood_extent", 5, constGetter("all"), { fillOpacity: 0.3 }),
      line("kh-flood-extent-wfp-line", "flood_extent", 4, constGetter("all"), { lineWidth: { all: [0.6, 1.4] } }),
    ],
    cats: [idc("all", BLUE, "歷史洪水最大範圍（2011 年資料）", "Historical maximum flood extent (2011 data)", "過去の最大洪水範囲（2011 年データ）")],
    title: { props: [], fallback: l3("歷史洪水最大範圍", "Historical maximum flood extent", "過去の最大洪水範囲") },
    fields: [...DT_FIELDS],
    legendNotes: [
      l3("WFP 歷史洪水最大範圍 65 面，HDX 資料日期 2011；是過去的範圍，不代表現在的淹水狀況；z5 起填色，z4 只畫外框", "WFP historical maximum flood extent: 65 polygons, HDX data date 2011; a past extent, not current flooding; filled from z5, outline only at z4", "WFP の過去の最大洪水範囲 65 面、HDX データ日付 2011。過去の範囲で現在の浸水状況ではない。z5 以上で塗り、z4 は輪郭のみ"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "WFP（World Food Programme）via HDX", sourceUrl: "https://data.humdata.org/dataset/e7113a40-f9be-41d6-8753-18790d0ab0cc",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("歷史洪水範圍", "historical flood extent", "過去の洪水範囲"),
  },
  // ───────── 醫療 ─────────
  {
    key: "khHealthOdc", file: "kh_health_odc.pmtiles", sourceId: "kh-health-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 1_044,
    parts: [
      point("kh-health-odc-centers-circle", "health_centers", 4, constGetter("center")),
      point("kh-health-odc-posts-circle", "health_posts", 4, constGetter("post")),
    ],
    cats: B_HEALTHODC_CATS,
    title: { props: ["name"], fallback: l3("衛生設施", "Health facility", "保健施設") },
    fields: [
      { prop: "facility_code", label: l3("設施代碼", "Facility code", "施設コード"), kind: "code" },
      { prop: "commune", label: l3("社區（commune，原文）", "Commune (original)", "コミューン（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("MoH 衛生設施名冊（ODC 轉載）：衛生中心 956、衛生站 88（另 1 筆無座標未收），合計 1,044 處；名冊年份未標（約 2010 前後）", "MoH health facility register (via ODC): 956 health centers and 88 health posts (1 more without coordinates omitted), 1,044 in total; register year not stated (around 2010)", "MoH 保健施設名簿（ODC 転載）：ヘルスセンター 956・ヘルスポスト 88（座標なし 1 件は除外）、合計 1,044。名簿の年次は不明（2010 年前後）"),
      l3("村名欄不輸出；與 OSM 醫療院所未比對重疊", "Village column not published; overlap with OSM health facilities not checked", "村名の列は出力しない。OSM の医療機関との重複は未照合"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（衛生部 MoH 名冊）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:healthcenter",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("衛生中心與衛生站", "health centers and posts", "保健センターとポスト"),
  },
  {
    key: "khHealthOsm", file: "kh_health_osm.pmtiles", sourceId: "kh-health-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_374,
    parts: [point("kh-health-osm-circle", "health", 4, raw("kind"), { small: true })],
    cats: B_HEALTHOSM_CATS,
    title: { props: ["name"], fallback: l3("醫療院所", "Health facility", "医療機関") },
    fields: [
      ORIG("kind"),
      { prop: "emergency", label: l3("急診（emergency）", "Emergency", "救急（emergency）"), map: { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") } },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM amenity／healthcare 標籤：藥局 666、醫院 248、診所 245（含 healthcare 標籤）、牙醫 136、醫師診間 74 等，合計 1,374 處", "OSM amenity/healthcare tags: pharmacies 666, hospitals 248, clinics 245 (incl. healthcare tag), dentists 136, doctors 74 and others, 1,374 in total", "OSM の amenity／healthcare タグ：薬局 666・病院 248・診療所 245（healthcare タグ含む）・歯科 136・医院 74 ほか、合計 1,374"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("醫療院所", "health facilities", "医療機関"),
  },
  // ───────── 房地產 ─────────
  {
    key: "khLandPricesPp", file: "kh_land_prices_pp.pmtiles", sourceId: "kh-land-prices-pp", srcMinzoom: 4, srcMaxzoom: 14, color: "#f59e0b", count: 1_465,
    parts: [line("kh-land-prices-pp-line", "land_price", 8, bandGetter("price_usd_per_sqm", [100, 300, 750, 1500], B_BANDS5), { lineWidth: { b0: [1, 2.4], b1: [1, 2.4], b2: [1, 2.4], b3: [1, 2.4], b4: [1, 2.4], nodata: [1, 2.4] } })],
    cats: B_LANDPRICE_CATS, legendTitleNote: l3("金邊公告地價（美元／m²，z8 起顯示）", "Phnom Penh official land price (USD/m², from z8)", "プノンペン公示地価（米ドル／m²、z8 以上）"),
    title: { props: ["district"], fallback: l3("路段", "Road segment", "路線区間") },
    fields: [
      { prop: "price_usd_per_sqm", label: l3("公告地價", "Official land price", "公示地価"), kind: "num", unit: l3("美元／m²", "USD/m²", "米ドル／m²") },
      ORIG("road_class"),
      { prop: "district", label: l3("區（原文）", "District (original)", "区（原文）") },
    ],
    legendNotes: [
      l3("金邊 1,465 個路段的課稅用公告地價（Prakas 371，2011-05-05；ODC 更新 2018-08-21）；不是成交價，只涵蓋金邊，其他省未涵蓋", "Official land values for property tax on 1,465 Phnom Penh road segments (Prakas 371, 2011-05-05; ODC updated 2018-08-21); not transaction prices, Phnom Penh only, other provinces not covered", "プノンペン 1,465 路線区間の課税用公示地価（Prakas 371、2011-05-05。ODC 更新 2018-08-21）。取引価格ではなくプノンペンのみ、他の州は未収録"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（財經部 Prakas 371 公告地價）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:land_price_for_immovable_property_tax_en",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.9, loading: loading("金邊公告地價", "Phnom Penh land prices", "プノンペン公示地価"),
  },
  // ───────── 工商 ─────────
  CONST_POINT("khFactoriesOsm", "factories-osm", "factories", "#ef4614", 92, l3("工廠（OSM）", "Factory (OSM)", "工場（OSM）"), {
    title: { props: ["name"], fallback: l3("工廠", "Factory", "工場") },
    fields: [ORIG("kind"), { prop: "product", label: l3("產品（原文）", "Product (original)", "製品（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM man_made=works／industrial=factory 的工廠 92 處；官方工廠名冊（成衣廠 BFC、勞動部）沒有座標，未納入；OSM 稀疏，只能補缺", "OSM man_made=works / industrial=factory sites: 92; the official factory registers (garment factories, BFC, MoLVT) have no coordinates and are not included; OSM is sparse and only fills gaps", "OSM の man_made=works／industrial=factory の工場 92 件。公式の工場名簿（縫製工場 BFC・労働省）は座標がなく未収録。OSM は疎で補完用"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("工廠", "factories", "工場"),
  }),
  {
    key: "khIndustrialZonesOsm", file: "kh_industrial_zones_osm.pmtiles", sourceId: "kh-industrial-zones-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 194,
    parts: [
      fill("kh-industrial-zones-osm-fill", "industrial", 8, constGetter("all"), { fillOpacity: 0.25 }),
      line("kh-industrial-zones-osm-line", "industrial", 5, constGetter("all"), { lineWidth: { all: [0.6, 1.4] } }),
    ],
    cats: [idc("all", VIOLET, "工業用地（landuse=industrial）", "Industrial land (landuse=industrial)", "工業用地（landuse=industrial）")],
    title: { props: ["name"], fallback: l3("工業用地", "Industrial land", "工業用地") },
    fields: [...DT_FIELDS],
    legendNotes: [
      l3("OSM landuse=industrial 面 194 處；現況用地標註，不是法定工業區；z8 起填色，z5–7 只畫外框", "OSM landuse=industrial polygons: 194; a mapped land-use tag, not statutory industrial zoning; filled from z8, outline only at z5–7", "OSM の landuse=industrial 面 194 件。現況の土地利用タグで法定の工業地域ではない。z8 以上で塗り、z5〜7 は輪郭のみ"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("工業用地", "industrial land", "工業用地"),
  },
  {
    key: "khMiningConcessions", file: "kh_mining_concessions.pmtiles", sourceId: "kh-mining-concessions", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 55,
    parts: [
      fill("kh-mining-concessions-fill", "mining", 7, constGetter("all"), { fillOpacity: 0.25 }),
      line("kh-mining-concessions-line", "mining", 4, constGetter("all"), { lineWidth: { all: [0.8, 1.6] } }),
    ],
    cats: [idc("all", AMBER, "礦權範圍", "Mining concession area", "鉱業権区域")],
    title: { props: ["area_name"], fallback: l3("礦權範圍", "Mining concession", "鉱業権区域") },
    fields: [
      { prop: "commodity", label: l3("礦種（原文）", "Commodity (original)", "鉱種（原文）") },
      { prop: "concession_ha", label: l3("礦權面積", "Concession area", "鉱業権面積"), kind: "num", unit: "ha" },
      { prop: "status", label: l3("狀態（原文）", "Status (original)", "状況（原文）") },
      { prop: "investment_intent", label: l3("投資意向（原文）", "Investment intent (original)", "投資意向（原文）") },
      { prop: "province", label: l3("省（原文）", "Province (original)", "州（原文）") },
      { prop: "con_date", label: l3("核發日（原文）", "Concession date (original)", "付与日（原文）") },
      { prop: "duration", label: l3("期間（原文）", "Duration (original)", "期間（原文）") },
    ],
    legendNotes: [
      l3("MIME 礦權範圍 55 面（ODC 更新 2020-03；最新狀態日期到 2021-12）；只輸出範圍與狀態，公司名、負責人、地址不輸出；z7 起填色，z4–6 只畫外框", "MIME mining concession areas: 55 polygons (ODC updated 2020-03; latest status date 2021-12); only extent and status are published, no company names, directors or addresses; filled from z7, outline only at z4–6", "MIME の鉱業権区域 55 面（ODC 更新 2020-03、最新の状況日付 2021-12）。範囲と状況のみ出力し、会社名・代表者・住所は出さない。z7 以上で塗り、z4〜6 は輪郭のみ"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（礦產能源部 MIME）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:mining_data_complete_en",
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("礦權範圍", "mining concessions", "鉱業権区域"),
  },
  {
    key: "khSpecialEconomicZones", file: "kh_special_economic_zones.pmtiles", sourceId: "kh-special-economic-zones", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 109,
    parts: [
      fill("kh-special-economic-zones-area-fill", "sez_areas", 7, constGetter("area"), { fillOpacity: 0.25 }),
      line("kh-special-economic-zones-area-line", "sez_areas", 4, constGetter("area"), { lineWidth: { area: [0.8, 1.6] } }),
      point("kh-special-economic-zones-point-circle", "sez_points", 4, constGetter("point")),
    ],
    cats: [
      idc("point", MAGENTA, "經濟特區位置（點）", "Special economic zone (point)", "経済特区の位置（点）", { parts: ["kh-special-economic-zones-point-circle"], radius: 5 }),
      idc("area", MAGENTA, "經濟特區範圍（面，z7 起填色）", "Special economic zone (area, filled from z7)", "経済特区の範囲（面、z7 以上で塗り）", { parts: ["kh-special-economic-zones-area-fill", "kh-special-economic-zones-area-line"] }),
    ],
    title: { props: ["name"], fallback: l3("經濟特區", "Special economic zone", "経済特区") },
    fields: [
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", unit: "ha" },
      { prop: "cdc_num", label: l3("CDC 登記號（原文）", "CDC number (original)", "CDC 登録番号（原文）"), kind: "code" },
      { prop: "date_cdc", label: l3("CDC 核准日（原文）", "CDC approval date (original)", "CDC 承認日（原文）") },
      { prop: "cur_status", label: l3("現況（原文，含填報年月）", "Status (original, with report date)", "現況（原文、報告年月を含む）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("CDC 經濟特區名單：位置點 74（2016）、範圍面 35（2019 更新），合計 109；點與面來自不同資料表，未逐一配對；開發商名與資本額不輸出", "CDC special economic zone lists: 74 points (2016) and 35 polygons (2019 update), 109 in total; points and polygons come from different tables and are not matched one to one; developer names and capital are not published", "CDC の経済特区リスト：位置点 74（2016）・範囲面 35（2019 更新）、合計 109。点と面は別表で 1 対 1 の照合はしていない。開発業者名・資本額は出力しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（柬埔寨發展理事會 CDC）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:sez_en__290720",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("經濟特區", "special economic zones", "経済特区"),
  },
  // ───────── 土地使用 ─────────
  {
    key: "khLanduseOsm", file: "kh_landuse_osm.pmtiles", sourceId: "kh-landuse-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 5_759,
    parts: [
      fill("kh-landuse-osm-fill", "landuse", 8, mapGetter("landuse", B_LANDUSE_MAP), { fillOpacity: 0.3 }),
      line("kh-landuse-osm-line", "landuse", 6, mapGetter("landuse", B_LANDUSE_MAP), { lineWidth: { residential: [0.5, 1.2], farmland: [0.5, 1.2], forest: [0.5, 1.2], religious: [0.5, 1.2], commercial: [0.5, 1.2], industrial: [0.5, 1.2], military: [0.5, 1.2], works: [0.5, 1.2], other: [0.5, 1.2] } }),
    ],
    cats: B_LANDUSE_CATS,
    title: { props: ["name"], fallback: l3("用地", "Land use", "土地利用") },
    fields: [ORIG("landuse"), ...DT_FIELDS],
    legendNotes: [
      l3("OSM landuse 面 5,759 處（住宅 2,653、農地 1,644、森林 397、宗教 237、零售 223、工業 194 等）；是 OSM 標註的現況用地，不是法定土地使用規劃；z8 起填色，z6–7 只畫外框", "OSM landuse polygons: 5,759 (residential 2,653, farmland 1,644, forest 397, religious 237, retail 223, industrial 194, etc.); mapped current land use, not statutory land-use planning; filled from z8, outline only at z6–7", "OSM の landuse 面 5,759 件（住宅 2,653・農地 1,644・森林 397・宗教 237・小売 223・工業 194 ほか）。OSM に記載された現況の土地利用で法定の土地利用計画ではない。z8 以上で塗り、z6〜7 は輪郭のみ"),
      l3("官方土地使用規劃只有 6 個市省的掃描圖（授權多未標），本輪未收", "Official land-use plans exist only as scanned maps for 6 cities/provinces (licences mostly not stated) and are not included this round", "公式の土地利用計画は 6 市州のスキャン図のみ（許諾は多くが未記載）で、今回は未収録"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("OSM 用地", "OSM land use", "OSM 土地利用"),
  },
  // ───────── 農業設施、公共服務、宗教、社福 ─────────
  {
    key: "khMarketsOsm", file: "kh_markets_osm.pmtiles", sourceId: "kh-markets-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 1_935,
    parts: [point("kh-markets-osm-circle", "agri", 4, raw("kind"), { small: true })],
    cats: B_MARKET_CATS,
    title: { props: ["name"], fallback: l3("市場、農業設施", "Market or agricultural site", "市場・農業施設") },
    fields: [ORIG("kind"), ...DT_FIELDS],
    legendNotes: [
      l3("OSM 果園 1,526、市場 323、農家庭院 49、穀倉 21 等，合計 1,935 處；官方農業設施名冊未見，OSM 稀疏", "OSM orchards 1,526, marketplaces 323, farmyards 49, silos 21 and others: 1,935 in total; no official agricultural facility register found, OSM is sparse", "OSM の果樹園 1,526・市場 323・農家の敷地 49・サイロ 21 ほか、合計 1,935。公式の農業施設名簿は見当たらず、OSM は疎"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("市場與農業設施", "markets and agricultural sites", "市場・農業施設"),
  },
  CONST_POINT("khPostOffices", "post-offices", "post_offices", "#00daff", 72, l3("郵局", "Post office", "郵便局"), {
    title: { props: ["name"], fallback: l3("郵局", "Post office", "郵便局") },
    fields: [...DT_FIELDS],
    legendNotes: [
      l3("柬埔寨郵政（ODC 轉載，由截圖轉繪）郵局 72 處，年份未標；各局營業時間皆為 07:30–17:30；電話與地址不輸出", "Cambodia Post offices (via ODC, redrawn from a screenshot): 72, year not stated; all list opening hours of 07:30–17:30; phone numbers and addresses not published", "カンボジア郵便の郵便局（ODC 転載、スクリーンショットから作図）72 件、年次不明。営業時間はいずれも 07:30–17:30。電話・住所は出力しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（柬埔寨郵政）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:Cambodia_post_office",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("郵局", "post offices", "郵便局"),
  }),
  {
    key: "khReligiousOsm", file: "kh_religious_osm.pmtiles", sourceId: "kh-religious-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 3_370,
    parts: [point("kh-religious-osm-circle", "worship", 6, raw("religion"), { small: true })],
    cats: B_RELIGION_CATS, otherColor: MAGENTA, otherLabel: l3("其他（道教、民間信仰、巴哈伊等）", "Other (Taoist, folk, Baha'i, etc.)", "その他（道教・民間信仰・バハイなど）"),
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") },
    fields: [
      { prop: "religion", label: l3("宗教（原文）", "Religion (original)", "宗教（原文）") },
      { prop: "denomination", label: l3("教派（原文）", "Denomination (original)", "宗派（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM amenity=place_of_worship：佛教 2,481、印度教 348、伊斯蘭 96、基督宗教 88、其他 357，合計 3,370 處；放大到 z6 起顯示；官方寺院名冊（宗教部）未見，OSM 稀疏", "OSM amenity=place_of_worship: Buddhist 2,481, Hindu 348, Muslim 96, Christian 88, other and untagged 357, 3,370 in total; shown from z6; the official pagoda register (Ministry of Cults and Religion) was not found and OSM is sparse", "OSM の amenity=place_of_worship：仏教 2,481・ヒンドゥー教 348・イスラム教 96・キリスト教 88・その他 357、合計 3,370。z6 以上で表示。公式の寺院名簿（宗教省）は見当たらず、OSM は疎"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("宗教場所", "places of worship", "宗教施設"),
  },
  {
    key: "khIndigenousKhet", file: "kh_indigenous_khet.pmtiles", sourceId: "kh-indigenous-khet", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 25,
    parts: [fill("kh-indigenous-khet-fill", "indigenous", 4, bandGetter("land_ha", [2000, 5000, 10000], B_BANDS4), { fillOpacity: 0.8 })],
    cats: B_INDIG_CATS, legendTitleNote: l3("登記原住民共有土地面積（省加總）", "Registered indigenous communal land (province total)", "登録済み先住民共有地の面積（州合計）"),
    title: { props: ["kt_name", "name"], fallback: l3("省", "Province", "州") },
    fields: [
      { prop: "communities", label: l3("已登記社區數", "Registered communities", "登録済みコミュニティ数"), kind: "num" },
      { prop: "families", label: l3("戶數", "Families", "世帯数"), kind: "num" },
      { prop: "land_ha", label: l3("登記共有土地面積", "Registered communal land", "登録済み共有地面積"), kind: "num", unit: "ha", digits: 1 },
    ],
    legendNotes: [
      l3("ODC 已登記原住民共有土地（登記資料至 2016）：25 省中只有 Mondul Kiri、Ratanak Kiri、Kratie、Stung Treng 4 省有值，其餘 21 省是無登記資料（灰色，不是 0）", "ODC registered indigenous communal land (registrations up to 2016): only 4 of 25 provinces have values (Mondul Kiri, Ratanak Kiri, Kratie, Stung Treng); the other 21 have no registered data (grey, not zero)", "ODC の登録済み先住民共有地（登録データは 2016 年まで）：25 州のうち値があるのは Mondul Kiri・Ratanak Kiri・Kratie・Stung Treng の 4 州のみ。残り 21 州は登録データなし（灰色、0 ではない）"),
      l3("只含已登記的社區，不等於全國原住民族的分布；只輸出各省的社區數、戶數、土地面積加總，不輸出社區點位、村名與族名", "Only registered communities, not the national distribution of indigenous peoples; only per-province totals of communities, families and land area are published, no community locations, village names or ethnic names", "登録済みのコミュニティのみで、全国の先住民族の分布ではない。出力は州ごとのコミュニティ数・世帯数・土地面積の合計のみで、コミュニティの位置・村名・民族名は出さない"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（已登記原住民共有土地）`, sourceUrl: "https://data.opendevelopmentcambodia.net/datastore/dump/1f8edb87-31fa-4451-82d7-f6b492113872",
    license: CCBY4, fetchedAt: KH_FETCHED_AT, opacity: 0.75, loading: loading("原住民共有土地", "indigenous communal land", "先住民共有地"),
  },
  {
    key: "khPovertyOdc", file: "kh_poverty_odc.pmtiles", sourceId: "kh-poverty-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#d1426a", count: 222,
    parts: [
      fill("kh-poverty-odc-khet-fill", "idpoor_khet", 4, bandGetter("poor_pct", [12, 16, 20], ["k0", "k1", "k2", "k3"]), { fillOpacity: 0.85 }),
      fill("kh-poverty-odc-district-fill", "poverty_district", 4, bandGetter("poverty_rate_pct", [15, 20, 25], ["d0", "d1", "d2", "d3"]), { fillOpacity: 0.85 }),
    ],
    cats: B_POVERTY_CATS, defaultCats: ["k0", "k1", "k2", "k3", "nodata"],
    title: { props: ["province", "district"], fallback: l3("貧困率", "Poverty rate", "貧困率") },
    fields: [
      { prop: "poor_pct", label: l3("貧困戶比例（IDPoor 2020，省）", "Poor households (IDPoor 2020, province)", "貧困世帯の割合（IDPoor 2020、州）"), kind: "num", unit: "%" },
      { prop: "poor_households", label: l3("貧困戶數（IDPoor 2020，省）", "Poor households count (IDPoor 2020, province)", "貧困世帯数（IDPoor 2020、州）"), kind: "num" },
      { prop: "poverty_rate_pct", label: l3("貧困率（MoP，郡）", "Poverty rate (MoP, district)", "貧困率（MoP、郡）"), kind: "num", unit: "%", digits: 1 },
      { prop: "families", label: l3("戶數（郡）", "Families (district)", "世帯数（郡）"), kind: "num" },
      { prop: "population", label: l3("人口（郡）", "Population (district)", "人口（郡）"), kind: "num" },
      { prop: "communes", label: l3("社區數（郡）", "Communes (district)", "コミューン数（郡）"), kind: "num" },
    ],
    legendNotes: [
      l3("兩套尺度擇一看（預設省級）：省級＝IDPoor 2020 貧困戶比例（25 省）；郡級＝MoP 貧困率（年份未標，約 2013），使用舊的 197 郡界，不是現行 203 郡。兩者指標與年份不同，不能互相比較，同時勾選會互相覆蓋", "Two scales, pick one (province by default): province = IDPoor 2020 share of poor households (25 provinces); district = MoP poverty rate (year not stated, around 2013) on the old 197-district boundaries, not today's 203. The two measures and years differ and cannot be compared; ticking both makes them overlap", "2 つの尺度から 1 つを選ぶ（既定は州）：州＝IDPoor 2020 の貧困世帯割合（25 州）、郡＝MoP の貧困率（年次不明、2013 年頃）で旧 197 郡の境界（現行の 203 郡ではない）。指標と年次が異なり比較できない。両方を選ぶと重なる"),
    ],
    popupNotes: [], sourceOrg: `${ODC_ORG}（IDPoor、計畫部 MoP）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:poor_household_2020_en",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.75, loading: loading("貧困率", "poverty rates", "貧困率"),
  },
  {
    key: "khTelecomTowersOsm", file: "kh_telecom_towers_osm.pmtiles", sourceId: "kh-telecom-towers-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 61,
    parts: [point("kh-telecom-towers-osm-circle", "towers", 4, constGetter("all"))],
    cats: [idc("all", AMBER, "通訊塔、桅桿（man_made=tower／mast）", "Tower or mast (man_made=tower/mast)", "通信塔・マスト（man_made=tower／mast）")],
    title: { props: ["name"], fallback: l3("塔、桅桿", "Tower or mast", "塔・マスト") },
    fields: [ORIG("kind"), { prop: "height", label: l3("高度（原文）", "Height (original)", "高さ（原文）"), unit: "m" }, B_OP, ...DT_FIELDS],
    legendNotes: [
      l3("OSM man_made=tower／mast 61 處（桅桿 32、塔 29），只是站點代理；官方基地台名冊未見，三家業者涵蓋範圍（raster）授權未標，本輪未收；OSM 稀疏", "OSM man_made=tower/mast: 61 (masts 32, towers 29), a proxy for sites only; no official base-station register found, and the operators' coverage rasters have no stated licence and are not included this round; OSM is sparse", "OSM の man_made=tower／mast 61 件（マスト 32・塔 29）。局の代替にすぎない。公式の基地局名簿は見当たらず、事業者のカバレッジ（ラスター）は許諾未記載のため今回は未収録。OSM は疎"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("通訊塔", "telecom towers", "通信塔"),
  },
  // ───────── 觀光 ─────────
  {
    key: "khStayEatOsm", file: "kh_stay_eat_osm.pmtiles", sourceId: "kh-stay-eat-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 8_423,
    parts: [point("kh-stay-eat-osm-circle", "stay_eat", 8, mapGetter("kind", B_STAYEAT_MAP, "other"), { small: true })],
    cats: B_STAYEAT_CATS, heat: { intensity: 0.8 },
    title: { props: ["name"], fallback: l3("旅宿、餐飲", "Lodging or eating place", "宿泊・飲食") },
    fields: [ORIG("kind"), { prop: "stars", label: l3("星級（OSM 標註）", "Stars (OSM tag)", "星の数（OSM タグ）"), kind: "num" }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 旅宿與餐飲 8,423 處（餐廳 3,471、旅館 1,378、咖啡館 1,296、民宿 1,103、酒吧 438 等）；z8 起顯示個別點，拉遠為密度熱區；電話、網站、營業時間不輸出", "OSM lodging and eating places: 8,423 (restaurants 3,471, hotels 1,378, cafes 1,296, guest houses 1,103, bars 438 and others); individual points from z8, a density heatmap when zoomed out; phone, website and opening hours not published", "OSM の宿泊・飲食 8,423 件（レストラン 3,471・ホテル 1,378・カフェ 1,296・ゲストハウス 1,103・バー 438 ほか）。z8 以上で個別点、縮小時は密度ヒートマップ。電話・サイト・営業時間は出力しない"),
      l3("官方旅宿名冊（觀光部）未見；OSM 稀疏，旅宿與餐飲多集中在觀光區", "No official lodging register (Ministry of Tourism) found; OSM is sparse and mostly covers tourist areas", "公式の宿泊施設名簿（観光省）は見当たらない。OSM は疎で観光地に偏る"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.8, loading: loading("旅宿與餐飲", "lodging and eating places", "宿泊・飲食"),
  },
  {
    key: "khTourismOsm", file: "kh_tourism_osm.pmtiles", sourceId: "kh-tourism-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 1_277,
    parts: [point("kh-tourism-osm-circle", "tourism", 4, mapGetter("kind", B_TOURISM_MAP, "other"), { small: true })],
    cats: B_TOURISM_CATS,
    title: { props: ["name"], fallback: l3("觀光地點", "Tourist site", "観光地点") },
    fields: [ORIG("kind"), ...DT_FIELDS],
    legendNotes: [
      l3("OSM 觀光標註 1,277 處（景點 616、觀景點 390、海灘 113、露營地 67 等）；街頭藝術（artwork）排除；官方景點名冊未見", "OSM tourism tags: 1,277 (attractions 616, viewpoints 390, beaches 113, camp sites 67 and others); street art (artwork) excluded; no official attraction register found", "OSM の観光タグ 1,277 件（観光地 616・展望地点 390・ビーチ 113・キャンプ場 67 ほか）。ストリートアート（artwork）は除外。公式の観光地名簿は見当たらない"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("觀光地點", "tourist sites", "観光地点"),
  },
  // ───────── 交通 ─────────
  {
    key: "khAirports", file: "kh_airports.pmtiles", sourceId: "kh-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 17,
    parts: [point("kh-airports-circle", "airports", 4, raw("type"))],
    cats: B_AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      ORIG("type"),
      { prop: "iata", label: l3("IATA 代碼", "IATA code", "IATA コード"), kind: "code" },
      { prop: "icao", label: l3("識別碼（OurAirports）", "Identifier (OurAirports)", "識別コード（OurAirports）"), kind: "code" },
      { prop: "elevation_ft", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "ft" },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OurAirports 柬埔寨機場 17 處（含 2025 年啟用的 Techo 國際機場），分類為 OurAirports 的 type；已關閉的機場不輸出", "OurAirports Cambodian airports: 17 (including Techo International Airport, opened 2025), classified by the OurAirports type; closed airports are not published", "OurAirports のカンボジアの空港 17 件（2025 年開港の Techo 国際空港を含む）。分類は OurAirports の type。閉鎖済みの空港は出力しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "OurAirports", sourceUrl: "https://davidmegginson.github.io/ourairports-data/airports.csv",
    license: l3("公有領域（OurAirports 專案自述）", "Public domain (as stated by the OurAirports project)", "パブリックドメイン（OurAirports プロジェクトの記載）"), fetchedAt: KH_FETCHED_AT, loading: loading("機場", "airports", "空港"),
  },
  {
    key: "khBridgesOsm", file: "kh_bridges_osm.pmtiles", sourceId: "kh-bridges-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 9_134,
    parts: [line("kh-bridges-osm-line", "bridges", 6, B_BRIDGE_GETTER, { lineWidth: { road: [1.2, 3], rail: [1.2, 3], culvert: [0.8, 2], tunnel: [1.2, 3] } })],
    cats: B_BRIDGE_CATS,
    title: { props: ["name"], fallback: l3("橋梁、涵洞路段", "Bridge or culvert segment", "橋・カルバートの区間") },
    fields: [
      { prop: "bridge", label: l3("橋型（bridge，原文）", "Bridge type (original)", "橋の種別（bridge、原文）") },
      { prop: "tunnel", label: l3("隧道類型（tunnel，原文）", "Tunnel type (original)", "トンネル種別（tunnel、原文）") },
      { prop: "highway", label: l3("所屬道路等級（原文）", "Road class (original)", "道路区分（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("OSM bridge=*／tunnel=* 路段 9,134 段（逐段，不是逐座橋）；涵洞 1,568、隧道與穿越通道 317、鐵路橋 76；官方橋梁名冊（MPWT）未見，這份 OSM 路段也是橋梁研究的代理資料，沒有官方檢測資料；z6 起顯示", "OSM bridge=* / tunnel=* segments: 9,134 (per segment, not per bridge); culverts 1,568, tunnels and passages 317, rail bridges 76; no official bridge register (MPWT) found and these OSM segments serve as a proxy with no official inspection data; shown from z6", "OSM の bridge=*／tunnel=* 区間 9,134 件（区間単位で橋 1 本ごとではない）。カルバート 1,568・トンネルと通路 317・鉄道橋 76。公式の橋梁名簿（MPWT）は見当たらず、OSM 区間は代替で公式の点検データはない。z6 以上で表示"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("橋梁與涵洞", "bridges and culverts", "橋とカルバート"),
  },
  CONST_POINT("khEvChargingOdc", "ev-charging-odc", "ev", "#0c9743", 104, l3("電動車充電站", "EV charging station", "EV 充電ステーション"), {
    title: { props: ["name"], fallback: l3("充電站", "Charging station", "充電ステーション") },
    fields: [
      { prop: "plug_types", label: l3("插頭類型（原文）", "Plug types (original)", "プラグ種別（原文）") },
      { prop: "operation_time", label: l3("營業時間（原文）", "Opening hours (original)", "営業時間（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC ev_station_2025 電動車充電站 104 站（插頭類型：GB/T 與 CCS2 為主）；不輸出營運商聯絡欄", "ODC ev_station_2025 EV charging stations: 104 (plug types mostly GB/T and CCS2); operator contact columns not published", "ODC ev_station_2025 の EV 充電ステーション 104 か所（プラグは GB/T と CCS2 が中心）。事業者の連絡先の列は出力しない"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（ev_station_2025）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:ev_station_2025",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("電動車充電站", "EV charging stations", "EV 充電ステーション"),
  }),
  {
    key: "khHubsOsm", file: "kh_hubs_osm.pmtiles", sourceId: "kh-hubs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 241,
    parts: [
      line("kh-hubs-osm-piers-line", "piers", 4, raw("man_made"), { lineWidth: { pier: [0.6, 1.6], breakwater: [1, 2.4] } }),
      point("kh-hubs-osm-hubs-circle", "hubs", 4, raw("kind")),
    ],
    cats: B_HUB_CATS,
    title: { props: ["name"], fallback: l3("港埠設施", "Port facility", "港湾施設") },
    fields: [ORIG("kind"), { prop: "man_made", label: l3("人造設施類型（man_made，原文）", "Man-made type (original)", "人工物の種別（man_made、原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 機場 14、港區 11、遊艇港 3、燈塔 1（代表點），碼頭棧橋 211、防波堤 1（線）；官方港口名冊（PPAP、西哈努克港自治港）未取得；OSM 稀疏", "OSM aerodromes 14, port areas 11, marinas 3, lighthouse 1 (points); piers 211 and breakwater 1 (lines); official port registers (PPAP, Sihanoukville Autonomous Port) not obtained; OSM is sparse", "OSM の空港 14・港湾地区 11・マリーナ 3・灯台 1（代表点）、桟橋 211・防波堤 1（線）。公式の港湾名簿（PPAP・シアヌークビル自治港）は未入手。OSM は疎"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("港埠與機場設施", "port and aerodrome facilities", "港湾・空港施設"),
  },
  {
    key: "khRailwaysOdc", file: "kh_railways_odc.pmtiles", sourceId: "kh-railways-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 46,
    parts: [
      line("kh-railways-odc-existing-line", "railways", 4, constGetter("existing"), { filter: ["==", ["get", "status"], "Existing"], lineWidth: { existing: [1.2, 2.4] } }),
      line("kh-railways-odc-proposed-line", "railways", 4, constGetter("proposed"), { filter: ["==", ["get", "status"], "Proposed New Lines"], dashed: true, lineWidth: { proposed: [1.2, 2.4] } }),
    ],
    cats: B_RAILODC_CATS, dashLabel: null,
    title: { props: [], fallback: l3("鐵道路段（2014 年版）", "Railway segment (2014 edition)", "鉄道区間（2014 年版）") },
    fields: [
      { prop: "from", label: l3("起點（原文）", "From (original)", "起点（原文）") },
      { prop: "to", label: l3("迄點（原文）", "To (original)", "終点（原文）") },
      { prop: "length_km", label: l3("所屬路線里程（原文）", "Route length (original)", "所属路線の距離（原文）") },
      { prop: "status", label: l3("狀態（原文）", "Status (original)", "状況（原文）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODC GMS 鐵道圖 46 段（既有 41、規劃新線 5），圖層更新 2014-02；是舊版，現況已有變動，可對照 OSM 鐵道；授權未明示", "ODC GMS railway map: 46 segments (existing 41, proposed new lines 5), layer updated 2014-02; an old edition, the network has changed since, compare with the OSM railways; licence not stated", "ODC の GMS 鉄道図 46 区間（既存 41・計画新線 5）、レイヤ更新 2014-02。古い版で現況とは異なる。OSM の鉄道と比較のこと。許諾は未記載"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（GMS 鐵道圖）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:Map_railway",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.9, loading: loading("鐵道（ODC 2014 版）", "railways (ODC 2014)", "鉄道（ODC 2014 年版）"),
  },
  {
    key: "khRailwaysOsm", file: "kh_railways_osm.pmtiles", sourceId: "kh-railways-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 237,
    parts: [
      line("kh-railways-osm-rail-line", "railways", 4, B_RAILOSM_GETTER, { filter: ["!=", ["get", "railway"], "abandoned"], lineWidth: { main: [1.2, 2.4], service: [0.6, 1.4] } }),
      line("kh-railways-osm-abandoned-line", "railways", 4, constGetter("abandoned"), { filter: ["==", ["get", "railway"], "abandoned"], dashed: true, lineWidth: { abandoned: [0.8, 1.6] } }),
    ],
    cats: B_RAILOSM_CATS, dashLabel: null,
    title: { props: ["name"], fallback: l3("鐵道路段", "Railway segment", "鉄道区間") },
    fields: [ORIG("railway"), { prop: "service", label: l3("用途（service，原文）", "Service (original)", "用途（service、原文）") }, B_OP, ...DT_FIELDS],
    legendNotes: [
      l3("OSM railway=rail 與廢線 237 段（rail 231、廢線 6；其中調車場、側線等 69 段）；營運者標註為柬埔寨皇家鐵路公司（Royal Railway）", "OSM railway=rail and abandoned: 237 segments (rail 231, abandoned 6; 69 of them yard, siding and similar); operator tagged as Royal Railway", "OSM の railway=rail と廃線 237 区間（rail 231・廃線 6、うち操車場・側線など 69 区間）。運営者タグはカンボジア王立鉄道（Royal Railway）"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.9, loading: loading("鐵道（OSM）", "railways (OSM)", "鉄道（OSM）"),
  },
  {
    key: "khRoadFacilitiesOsm", file: "kh_road_facilities_osm.pmtiles", sourceId: "kh-road-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 565,
    parts: [point("kh-road-facilities-osm-circle", "facilities", 7, raw("kind"), { small: true })],
    cats: B_ROADFAC_CATS,
    title: { props: ["name"], fallback: l3("道路設施", "Road facility", "道路施設") },
    fields: [ORIG("kind"), ...DT_FIELDS],
    legendNotes: [
      l3("OSM 紅綠燈 498、收費站 41、休息區 23、測速照相 3，合計 565 處；多在金邊與暹粒；官方道路設施名冊未見，OSM 稀疏；z7 起顯示", "OSM traffic signals 498, toll booths 41, rest areas 23, speed cameras 3: 565 in total; mostly in Phnom Penh and Siem Reap; no official road facility register found, OSM is sparse; shown from z7", "OSM の信号機 498・料金所 41・休憩エリア 23・速度カメラ 3、合計 565。プノンペンとシェムリアップに集中。公式の道路施設名簿は見当たらず、OSM は疎。z7 以上で表示"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("道路設施", "road facilities", "道路施設"),
  },
  {
    key: "khRoadsOsm", file: "kh_roads_osm.pmtiles", sourceId: "kh-roads-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#ef4614", count: 148_094,
    parts: [
      line("kh-roads-osm-major-line", "roads", 5, mapGetter("highway", B_ROAD_MAP), {
        filter: ["!", ["in", ["get", "highway"], ["literal", [...B_ROAD_MINOR]]]],
        lineWidth: { motorway: [1.4, 3], trunk: [1.2, 2.6], primary: [1, 2.2], secondary: [0.8, 1.8], tertiary: [0.6, 1.4] },
      }),
      line("kh-roads-osm-minor-line", "roads", 9, mapGetter("highway", B_ROAD_MAP), {
        filter: ["in", ["get", "highway"], ["literal", [...B_ROAD_MINOR]]],
        lineWidth: { minor: [0.3, 0.9] },
      }),
    ],
    cats: B_ROAD_CATS, defaultCats: ["motorway", "trunk", "primary", "secondary"],
    title: { props: ["name", "ref"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "ref", label: l3("道路編號", "Road number", "道路番号"), kind: "code" }, ORIG("highway"), { prop: "surface", label: l3("路面（原文）", "Surface (original)", "路面（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM highway 道路 148,094 段（住宅區街道 115,723、一般道路 18,557、三級 5,400、次要 2,846、主要 2,289、幹道 2,031、高速 194 等），只含高速到住宅區街道，不含服務道路、土路、步道；預設只開高速到次要，其餘在圖例勾選；地方道路 z9 起顯示", "OSM highways: 148,094 segments (residential 115,723, unclassified 18,557, tertiary 5,400, secondary 2,846, primary 2,289, trunk 2,031, motorway 194 and others), motorway to residential only, no service roads, tracks or paths; only motorway to secondary are on by default, others via the legend; local roads from z9", "OSM の道路 148,094 区間（住宅街 115,723・unclassified 18,557・三級 5,400・二級 2,846・主要 2,289・幹線 2,031・高速 194 ほか）。高速から住宅街までで、サービス道路・未舗装路・歩道は含まない。既定は高速〜二級のみで、他は凡例で選択。地方道路は z9 以上"),
      l3("官方道路 GIS 未取得（MPWT 逾時；ODC main_road_2022 為 2022 年 OSM 衍生而較舊）；國道分級依 OSM 的 highway 與 ref，不是官方分級", "No official road GIS obtained (MPWT timed out; ODC main_road_2022 is derived from OSM in 2022 and older); road classes follow OSM highway and ref tags, not the official classification", "公式の道路 GIS は未入手（MPWT はタイムアウト。ODC の main_road_2022 は 2022 年の OSM 由来で古い）。道路の区分は OSM の highway と ref による公式分類ではない"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("道路", "roads", "道路"),
  },
  {
    key: "khStationsOsm", file: "kh_stations_osm.pmtiles", sourceId: "kh-stations-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 932,
    parts: [
      point("kh-stations-osm-rail-circle", "rail_stations", 4, constGetter("rail")),
      point("kh-stations-osm-bus-circle", "bus_stops", 7, mapGetter("kind", { "highway=bus_stop": "bus_stop", "amenity=bus_station": "bus_station" }, "bus_stop"), {
        small: true, filter: ["in", ["get", "kind"], ["literal", ["highway=bus_stop", "amenity=bus_station"]]],
      }),
      point("kh-stations-osm-ferry-circle", "ferry_terminals", 6, constGetter("ferry")),
    ],
    cats: B_STATION_CATS,
    title: { props: ["name"], fallback: l3("車站、碼頭", "Station or terminal", "駅・ターミナル") },
    fields: [ORIG("kind"), B_OP, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 鐵道站 19、公車站牌 490、客運站 214、渡輪碼頭 208（另有 1 筆誤標餐廳的公車站資料不畫），合計 932 處；公車站牌 z7 起、渡輪碼頭 z6 起顯示；官方站點 GIS 未見（MPWT 逾時），金邊公車路線圖只有 PDF、沒有座標", "OSM railway stations 19, bus stops 490, bus stations 214, ferry terminals 208 (1 more record tagged as a restaurant in the bus layer is not drawn), 932 in total; bus stops from z7, ferry terminals from z6; no official station GIS found (MPWT timed out) and the Phnom Penh bus route map is PDF-only without coordinates", "OSM の鉄道駅 19・バス停 490・バスターミナル 214・フェリーターミナル 208（バス層でレストランと誤記された 1 件は描画しない）、合計 932。バス停は z7 以上、フェリーは z6 以上で表示。公式の駅・停留所 GIS は見当たらず（MPWT はタイムアウト）、プノンペンのバス路線図は PDF のみで座標なし"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("車站與碼頭", "stations and terminals", "駅・ターミナル"),
  },
  // ───────── 水資源 ─────────
  {
    key: "khCanalsOdc", file: "kh_canals_odc.pmtiles", sourceId: "kh-canals-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 13_667,
    parts: [
      line("kh-canals-odc-large-line", "canals", 4, constGetter("large"), { filter: ["==", ["get", "type"], "Canal Large"], lineWidth: { large: [1, 2.2] } }),
      line("kh-canals-odc-small-line", "canals", 8, constGetter("small"), { filter: ["==", ["get", "type"], "Canal Small"], lineWidth: { small: [0.5, 1.2] } }),
      line("kh-canals-odc-abandoned-line", "canals", 6, constGetter("abandoned"), { filter: ["==", ["get", "type"], "Abandoned Canal"], dashed: true, lineWidth: { abandoned: [0.6, 1.4] } }),
    ],
    cats: B_CANAL_CATS, dashLabel: null,
    title: { props: [], fallback: l3("運河", "Canal", "運河") },
    fields: [ORIG("type"), ...DT_FIELDS],
    legendNotes: [
      l3("ODC 運河圖（2008）13,667 段：小運河 13,240、大運河 409、廢棄 18；授權未明示", "ODC Canals in Cambodia (2008): 13,667 segments (small 13,240, large 409, abandoned 18); licence not stated", "ODC のカンボジア運河図（2008）13,667 区間：小運河 13,240・大運河 409・廃棄 18。許諾は未記載"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: `${ODC_ORG}（Canals in Cambodia 2008）`, sourceUrl: "https://data.opendevelopmentcambodia.net/geoserver/ODCambodia/wfs?typeNames=ODCambodia:canal",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("運河", "canals", "運河"),
  },
  {
    key: "khDamsLeveesOdc", file: "kh_dams_levees_odc.pmtiles", sourceId: "kh-dams-levees-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 3_794,
    parts: [line("kh-dams-levees-odc-line", "dams", 5, mapGetter("type", { Levee: "levee", "Earthen Dam": "dam", "Masonry Dam": "dam" }, "levee"), { lineWidth: { levee: [0.7, 1.6], dam: [1.2, 2.6] } })],
    cats: B_DAM_CATS,
    title: { props: [], fallback: l3("堤防、水壩", "Levee or dam", "堤防・ダム") },
    fields: [ORIG("type"), ...DT_FIELDS],
    legendNotes: [
      l3("ODMekong Dams in Cambodia（2008）3,794 段：堤防 3,674、土壩 117、砌石壩 3；多數是堤防，不是水壩（來源檔名為 Dams）；水力發電壩見電力圖層", "ODMekong Dams in Cambodia (2008): 3,794 segments (levees 3,674, earthen dams 117, masonry dams 3); most are levees rather than dams (the source file is named Dams); hydropower dams are in the power layers", "ODMekong の Dams in Cambodia（2008）3,794 区間：堤防 3,674・土堰堤 117・石積み堰堤 3。大半は堤防でダムではない（ソースのファイル名は Dams）。水力発電ダムは電力レイヤを参照"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Open Development Mekong（ODMekong）轉載之官方資料", sourceUrl: "https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs?typeNames=ODMekong:Dams in Cambodia (2008)",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("堤防與水壩", "levees and dams", "堤防とダム"),
  },
  {
    key: "khHydroOsm", file: "kh_hydro_osm.pmtiles", sourceId: "kh-hydro-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 25_946,
    parts: [
      fill("kh-hydro-osm-water-fill", "water_bodies", 8, mapGetter("water", B_HYDRO_WATER_MAP, "other"), { fillOpacity: 0.4 }),
      line("kh-hydro-osm-water-line", "water_bodies", 6, mapGetter("water", B_HYDRO_WATER_MAP, "other"), { lineWidth: { lake: [0.5, 1.2], other: [0.5, 1.2] } }),
      line("kh-hydro-osm-river-line", "waterways", 4, constGetter("river"), { filter: ["==", ["get", "waterway"], "river"], lineWidth: { river: [0.8, 2] } }),
      line("kh-hydro-osm-minor-line", "waterways", 8, mapGetter("waterway", { stream: "stream", canal: "canal" }, "stream"), { filter: ["in", ["get", "waterway"], ["literal", ["stream", "canal"]]], lineWidth: { stream: [0.4, 1], canal: [0.4, 1] } }),
    ],
    cats: B_HYDRO_CATS,
    title: { props: ["name"], fallback: l3("水系", "Waterway or water body", "水系") },
    fields: [ORIG("waterway"), { prop: "water", label: l3("水體類型（原文）", "Water type (original)", "水域種別（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("OSM 水系 25,946 筆：河、溪、運河等水道 10,142 段與 natural=water 水體 15,804 面（池塘 4,309、水庫與蓄水池 791、湖 197 等；9,796 面未標類型）；水體 z8 起填色、z6–7 只畫外框，溪與運河 z8 起；排水溝（ditch、drain）排除", "OSM hydrography: 25,946 features, 10,142 waterway segments (river, stream, canal) and 15,804 natural=water polygons (ponds 4,309, reservoirs and basins 791, lakes 197; 9,796 untyped); water bodies filled from z8 with outline only at z6–7, streams and canals from z8; ditches and drains excluded", "OSM の水系 25,946 件：河川・小川・運河などの水路 10,142 区間と natural=water の水域 15,804 面（池 4,309・貯水池と水槽 791・湖 197、種別なし 9,796）。水域は z8 以上で塗り、z6〜7 は輪郭のみ、小川と運河は z8 以上。排水路（ditch、drain）は除外"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("水系", "hydrography", "水系"),
  },
  CONST_POINT("khRainfallStationsOdc", "rainfall-stations-odc", "rainfall", "#2d82ff", 98, l3("雨量站", "Rainfall station", "雨量観測所"), {
    title: { props: ["name"], fallback: l3("雨量站", "Rainfall station", "雨量観測所") },
    fields: [{ prop: "mrc_code", label: l3("MRC 站碼", "MRC station code", "MRC 観測所コード"), kind: "code" }, { prop: "province", label: l3("省（原文）", "Province (original)", "州（原文）") }, ...DT_FIELDS],
    legendNotes: [
      l3("ODMekong 雨量站 98 站（資料 2019）；是站位清冊，沒有觀測值，觀測年欄多為空", "ODMekong rainfall stations: 98 (data 2019); a station list without observations, the observation-year column is mostly empty", "ODMekong の雨量観測所 98 か所（データ 2019）。観測所の名簿で観測値はなく、観測年の列は多くが空"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Open Development Mekong（ODMekong）轉載之官方資料（湄公河委員會 MRC 站位）", sourceUrl: "https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs?typeNames=ODMekong:rainfall_stations",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, loading: loading("雨量站", "rainfall stations", "雨量観測所"),
  }),
  {
    key: "khRiversOdc", file: "kh_rivers_odc.pmtiles", sourceId: "kh-rivers-odc", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 426,
    parts: [
      fill("kh-rivers-odc-major-fill", "major_rivers", 4, constGetter("major"), { fillOpacity: 0.4 }),
      line("kh-rivers-odc-rivers-line", "rivers", 4, mapGetter("Strahler", { "1": "low", "2": "low", "3": "mid", "4": "high", "5": "high", "6": "high" }, "low"), { lineWidth: { high: [1.4, 3], mid: [0.9, 2], low: [0.5, 1.2] } }),
    ],
    cats: B_RIVER_CATS,
    title: { props: ["sub_basin"], fallback: l3("河流", "River", "河川") },
    fields: [
      { prop: "sub_basin", label: l3("子流域（原文）", "Sub-basin (original)", "小流域（原文）") },
      { prop: "major_basin", label: l3("主流域（原文）", "Major basin (original)", "主流域（原文）") },
      { prop: "Strahler", label: l3("Strahler 階序", "Strahler order", "Strahler 次数"), kind: "num" },
      { prop: "sub_basin_km2", label: l3("子流域面積", "Sub-basin area", "小流域面積"), kind: "num", unit: "km²" },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("ODMekong／ODC 河網 337 段（Strahler 階序 1–6）與主要河流面 89，合計 426；年份未標；授權未明示", "ODMekong/ODC river network: 337 segments (Strahler order 1–6) and 89 major-river polygons, 426 in total; year not stated; licence not stated", "ODMekong／ODC の河川網 337 区間（Strahler 次数 1–6）と主要河川の水面 89 面、合計 426。年次・許諾は未記載"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "Open Development Mekong（ODMekong）與 ODC 轉載之官方資料", sourceUrl: "https://data.opendevelopmentmekong.net/geoserver/ODMekong/wfs?typeNames=ODMekong:KHM_rivers",
    license: UNSTATED, fetchedAt: KH_FETCHED_AT, opacity: 0.85, loading: loading("河流", "rivers", "河川"),
  },
  {
    key: "khWaterFacilitiesOsm", file: "kh_water_facilities_osm.pmtiles", sourceId: "kh-water-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 126,
    parts: [point("kh-water-facilities-osm-circle", "water_facilities", 4, raw("kind"))],
    cats: B_WATERFAC_CATS,
    title: { props: ["name"], fallback: l3("水務設施", "Water facility", "水道施設") },
    fields: [ORIG("kind"), ...DT_FIELDS],
    legendNotes: [
      l3("OSM 飲水點 43、水井 24、水塔 20、水閘 16、污水處理廠 11 等，合計 126 處；官方水務設施名冊未見，OSM 稀疏", "OSM drinking-water points 43, wells 24, water towers 20, lock gates 16, wastewater plants 11 and others: 126 in total; no official water facility register found, OSM is sparse", "OSM の水飲み場 43・井戸 24・給水塔 20・水門 16・下水処理場 11 ほか、合計 126。公式の水道施設名簿は見当たらず、OSM は疎"),
      OSM_NOTE,
    ],
    popupNotes: LOC_NOTES, sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: KH_FETCHED_AT, loading: loading("水務設施", "water facilities", "水道施設"),
  },
  // ───────── 氣象 ─────────
  CONST_POINT("khWeatherStationsIsd", "weather-stations-isd", "isd", "#ffa41b", 23, l3("氣象站（NOAA ISD）", "Weather station (NOAA ISD)", "気象観測所（NOAA ISD）"), {
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [
      { prop: "usaf", label: l3("USAF 站碼", "USAF ID", "USAF 局番"), kind: "code" },
      { prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" },
      { prop: "elevation_m", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "m" },
      { prop: "begin", label: l3("紀錄起日（YYYYMMDD）", "Record start (YYYYMMDD)", "記録開始日（YYYYMMDD）") },
      { prop: "end", label: l3("紀錄迄日（YYYYMMDD）", "Record end (YYYYMMDD)", "記録終了日（YYYYMMDD）") },
      ...DT_FIELDS,
    ],
    legendNotes: [
      l3("NOAA ISD 柬埔寨（CTRY=CB）氣象站 23 站（isd-history 2026-12 下載）；是站表，沒有觀測值，紀錄起訖日見點選資訊", "NOAA ISD stations for Cambodia (CTRY=CB): 23 (isd-history downloaded 2026-12); a station list without observations, record start and end dates are in the popup", "NOAA ISD のカンボジア（CTRY=CB）観測所 23 か所（isd-history を 2026-12 に取得）。観測所の一覧で観測値はなく、記録の開始・終了日はポップアップに表示"),
    ],
    popupNotes: LOC_NOTES, sourceOrg: "NOAA National Centers for Environmental Information — Integrated Surface Database 站表", sourceUrl: "https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv",
    license: l3("公有領域（NOAA）", "Public domain (NOAA)", "パブリックドメイン（NOAA）"), fetchedAt: KH_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  }),
];


// ═════════════════════════ 彙整 ═════════════════════════

export const KH_DATA_SPECS: readonly KhLayerSpec[] = [...KH_SPECS_BASE, ...KH_SPECS_A, ...KH_SPECS_B];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const khCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const KH_SPEC_BY_KEY: Readonly<Record<KhDataKey, KhLayerSpec>> = Object.fromEntries(KH_DATA_SPECS.map((s) => [s.key, s])) as Record<KhDataKey, KhLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 馬爾他各層來源表；sourceInfo.ts 展開進國家包。 */
export const KH_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(KH_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: KH_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
