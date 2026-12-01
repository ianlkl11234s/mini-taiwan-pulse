/**
 * 盧森堡第 0–13 波（2026-12-01）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：12 Cantons、100 Communes（ACT limadmin 2026-11-05）；內陸國、單一層級，跨境來源以 limadmin 裁切、境外丟棄。
 * Commune 歸屬一律以 limadmin commune 面空間判定（`cm_method`＝within／nearest）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/luxembourg_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（法／德／盧森堡語），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { LuDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface LuLayerSpec extends PhLayerSpec<LuDataKey> {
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
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`盧森堡${zh}載入中`, `Loading Luxembourg ${en}`, `ルクセンブルクの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [cat(id, [id], color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同瑞士、荷蘭規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const FOREST = "#15803d";

export const LU_FETCHED_AT = "2026-12-01";
export const LU_SCOPE_NOTE = l3("範圍：盧森堡 12 區（Canton）、100 市鎮（Commune，ACT 2026-11-05）；跨境來源只畫境內部分", "Scope: Luxembourg, 12 cantons and 100 communes (ACT, 2026-11-05); cross-border sources are clipped to Luxembourg", "範囲：ルクセンブルク 12 カントン・100 コミューン（ACT 2026-11-05）。越境データは国内部分のみ");
export const LU_NOT_COVERED_COLOR = "#6b7280";
const CC0_L = l3("CC0 1.0（公眾領域，可商用）", "CC0 1.0 (public domain, commercial use allowed)", "CC0 1.0（パブリックドメイン、商用可）");
const CC_BY_L = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可、出典表示必須）");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const GP = "Géoportail national du Grand-Duché de Luxembourg";
const GP_URL = "https://www.geoportail.lu/";
const OSM_ORG = "OpenStreetMap contributors（Geofabrik luxembourg-latest, 2026-12-01）";
const OSM_URL = "https://www.openstreetmap.org/copyright";
const OSM_NOTE = l3("OpenStreetMap 志工繪製，覆蓋率依社群，不是官方名冊；電話、email、門牌不輸出", "Mapped by OpenStreetMap volunteers; coverage varies and this is not an official register; phone, email and street addresses omitted", "OpenStreetMap のボランティア作成。網羅性は地域差があり公式名簿ではない。電話・メール・番地は出力しない");
const UNSTATED_NOTE = l3("Géoportail 服務沒有授權欄位、對應的 data.public.lu 資料集也找不到，授權未明示", "The Géoportail service has no licence field and no matching data.public.lu dataset was found, so the licence is not stated", "Géoportail のサービスに利用許諾の項目がなく、対応する data.public.lu データセットも見つからないため、利用許諾は明示なし");

const CM_FIELDS: readonly PhField[] = [
  { prop: "cm_name", label: l3("市鎮（Commune）", "Municipality (commune)", "コミューン") },
  { prop: "ct_name", label: l3("區（Canton）", "Canton", "カントン") },
];
const NEAREST: PhNote = { text: l3("點落在市鎮界外（河界、邊界），市鎮取最近者", "Feature lies outside commune polygons (border river); nearest used", "コミューン境界の外（国境の川など）にあり、最寄りを採用"), when: (p) => str(p.cm_method) === "nearest" };
const OPERATOR: PhField = { prop: "operator", label: l3("營運者", "Operator", "運営者"), unlessSameAs: "name" };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  cat("country", ["country"], "#cbd5e1", "國界", "National boundary", "国境", { parts: ["lu-admin-country-line"] }),
  cat("canton", ["canton"], "#94a3b8", "區界（Canton 12）", "Canton boundary (12)", "カントン境界（12）", { parts: ["lu-admin-canton-line", "lu-admin-canton-fill"] }),
  cat("district", ["district"], "#64748b", "舊行政區界（District 3，z6 起）", "Former district boundary (3, from z6)", "旧ディストリクト境界（3、z6 以上）", { parts: ["lu-admin-district-line"] }),
  cat("commune", ["commune"], "#475569", "市鎮界（Commune 100，z7 起）", "Commune boundary (100, from z7)", "コミューン境界（100、z7 以上）", { parts: ["lu-admin-commune-line", "lu-admin-commune-fill"] }),
];
export const LU_POP_BREAKS = [1, 50, 250, 1000, 2500] as const;
/** 序列色（暗底越亮越多）。 */
const POP_COLORS = ["#334155", "#3b0f70", "#7b2382", "#b73779", "#f1605d", "#feb078"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "0 人（格內無人居住）", "0 (uninhabited cell)", "0 人（無人のセル）"),
  idc("p1", POP_COLORS[1], "1–49 人", "1–49", "1–49 人"),
  idc("p2", POP_COLORS[2], "50–249", "50–249", "50–249"),
  idc("p3", POP_COLORS[3], "250–999", "250–999", "250–999"),
  idc("p4", POP_COLORS[4], "1,000–2,499", "1,000–2,499", "1,000–2,499"),
  idc("p5", POP_COLORS[5], "≥2,500", "≥2,500", "≥2,500"),
  idc("nodata", LU_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];

// ═════════════════════════ 土地使用 ═════════════════════════

const ZONING_CATS: readonly PhCat[] = [
  cat("hab", ["HAB_1", "HAB_2"], AMBER, "住宅區（HAB）", "Residential (HAB)", "住宅地域（HAB）"),
  cat("mix", ["MIX_u", "MIX_c", "MIX_v", "MIX_r"], ORANGE, "混合使用區（MIX：都市、核心、村落、鄉村）", "Mixed use (MIX: urban, centre, village, rural)", "複合用途（MIX：都市・中心・村落・農村）"),
  cat("eco", ["ECO_c1", "ECO_c2", "ECO_r", "ECO_r1", "ECO_r2", "ECO_n", "COM"], VIOLET, "經濟活動區、商業區（ECO、COM）", "Economic activity / commercial (ECO, COM)", "経済活動・商業地域（ECO・COM）"),
  cat("bep", ["BEP"], BLUE, "公共設施區（BEP）", "Public facilities (BEP)", "公共施設地域（BEP）"),
  cat("green", ["VERD", "PARC", "JAR", "REC"], TEAL, "綠地、公園、庭園、休閒區", "Green space, park, garden, recreation", "緑地・公園・庭園・レクリエーション"),
  cat("agr", ["AGR", "VIT", "HOR"], GREEN, "農業、葡萄園、園藝區", "Agriculture, vineyard, horticulture", "農業・ぶどう園・園芸"),
  cat("for", ["FOR"], FOREST, "森林區（FOR）", "Forest (FOR)", "森林地域（FOR）"),
  cat("spec", ["SPEC", "GARE", "AERO", "MIL", "PORT_m", "SP_n"], MAGENTA, "特殊用途（車站、機場、軍事、港口、國家級特定區）", "Special use (station, airport, military, port, national special zone)", "特別用途（駅・空港・軍用・港湾・国の特定区域）"),
];

// ═════════════════════════ 能源 ═════════════════════════

const PLANT_CATS: readonly PhCat[] = [
  cat("Hydro Pumped Storage", ["Hydro Pumped Storage"], BLUE, "抽蓄水力（Vianden）", "Pumped-storage hydro (Vianden)", "揚水式水力（Vianden）", { radius: 7 }),
  cat("Fossil Gas", ["Fossil Gas"], ORANGE, "天然氣", "Natural gas", "天然ガス", { radius: 7 }),
];

// ═════════════════════════ 災害 ═════════════════════════

const QUAKE_MAP = { ke: "earthquake", se: "earthquake", km: "mine", sm: "mine", kr: "rockburst", sr: "rockburst" } as const;
const QUAKE_TYPE: Record<string, L3> = {
  ke: l3("地震（確認）", "Earthquake (known)", "地震（確認）"), se: l3("地震（推定）", "Earthquake (suspected)", "地震（推定）"),
  km: l3("礦場爆破（確認）", "Mine explosion (known)", "鉱山発破（確認）"), sm: l3("礦場爆破（推定）", "Mine explosion (suspected)", "鉱山発破（推定）"),
  kr: l3("岩爆（確認）", "Rockburst (known)", "山はね（確認）"), sr: l3("岩爆（推定）", "Rockburst (suspected)", "山はね（推定）"),
};
const QUAKE_CATS: readonly PhCat[] = [
  idc("earthquake", MAGENTA, "地震", "Earthquake", "地震", { parts: ["lu-earthquakes-circle"] }),
  idc("mine", AMBER, "礦場爆破", "Mine explosion", "鉱山発破", { parts: ["lu-earthquakes-circle"] }),
  idc("rockburst", ORANGE, "岩爆（推定）", "Rockburst (suspected)", "山はね（推定）", { parts: ["lu-earthquakes-circle"] }),
  idc("station", CYAN, "地震監測站", "Seismic station", "地震観測点", { parts: ["lu-seismic-stations-circle"] }),
];
const FLOOD_CATS: readonly PhCat[] = [
  idc("d1", "#93c5fd", "百年洪水 水深 0–50 cm", "100-year flood, depth 0–50 cm", "100 年洪水 水深 0–50 cm", { parts: ["lu-flood-hq100-fill"] }),
  idc("d2", "#60a5fa", "百年洪水 50–100 cm", "100-year flood, 50–100 cm", "100 年洪水 50–100 cm", { parts: ["lu-flood-hq100-fill"] }),
  idc("d3", BLUE, "百年洪水 100–200 cm", "100-year flood, 100–200 cm", "100 年洪水 100–200 cm", { parts: ["lu-flood-hq100-fill"] }),
  idc("d4", "#1d4ed8", "百年洪水 200–400 cm", "100-year flood, 200–400 cm", "100 年洪水 200–400 cm", { parts: ["lu-flood-hq100-fill"] }),
  idc("d5", "#1e3a8a", "百年洪水 >400 cm", "100-year flood, >400 cm", "100 年洪水 >400 cm", { parts: ["lu-flood-hq100-fill"] }),
  idc("ext", CYAN, "極端洪水範圍（HQextrem，各水深合併）", "Extreme flood extent (HQextreme, all depths)", "極端洪水の範囲（HQextreme、全水深）", { parts: ["lu-flood-hqext-fill"] }),
  idc("hist1995", MAGENTA, "1995 年 Alzette 洪水實際範圍", "1995 Alzette flood, observed extent", "1995 年 Alzette 洪水の実績範囲", { parts: ["lu-flood-hist1995-fill"] }),
];
const RADON_CATS: readonly PhCat[] = [
  idc("r0", "#fde68a", "<100 Bq/m³", "<100 Bq/m³", "<100 Bq/m³"),
  idc("r1", AMBER, "100–149", "100–149", "100–149"),
  idc("r2", ORANGE, "150–299", "150–299", "150–299"),
  idc("r3", "#b91c1c", "≥300（歐盟參考值）", "≥300 (EU reference level)", "≥300（EU 参考レベル）"),
  idc("nodata", LU_NOT_COVERED_COLOR, "無量測（不是 0）", "No measurement (not zero)", "測定なし（0 ではない）"),
];

// ═════════════════════════ 規格 ═════════════════════════

export const LU_DATA_SPECS: readonly LuLayerSpec[] = [
  {
    key: "luAdminBoundaries", file: "lu_admin_boundaries.pmtiles", sourceId: "lu-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 13, color: "#9ca3af", count: 116,
    parts: [
      line("lu-admin-commune-line", "commune", 7, constGetter("commune"), { lineWidth: { commune: [0.5, 1] } }),
      line("lu-admin-district-line", "district", 6, constGetter("district"), { lineWidth: { district: [0.8, 1.2] }, dashed: true }),
      line("lu-admin-canton-line", "canton", 5, constGetter("canton"), { lineWidth: { canton: [1.2, 2] } }),
      line("lu-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍（commune z7 起、z5–7 點到 canton）
      fill("lu-admin-canton-fill", "canton", 5, constGetter("canton"), { fillOpacity: 0 }),
      fill("lu-admin-commune-fill", "commune", 7, constGetter("commune"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["cm_name", "ct_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "cm_code", label: l3("市鎮代碼（LAU2）", "Commune code (LAU2)", "コミューンコード（LAU2）"), kind: "code" },
      { prop: "ct_name", label: l3("區（Canton）", "Canton", "カントン"), unlessSameAs: "cm_name" },
      { prop: "district", label: l3("舊行政區（District）", "Former district", "旧ディストリクト") },
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "cm_count", label: l3("市鎮數", "Communes", "コミューン数"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
    ],
    legendNotes: [
      l3("ACT 行政界 2026-11-05：Canton 12、舊 District 3（2015 起已無行政功能）、Commune 100；人口取 Géoportail 2596（STATEC，年份未標），2023 年後合併的 5 個市鎮對不到、留空", "ACT boundaries 2026-11-05: 12 cantons, 3 former districts (no administrative role since 2015), 100 communes; population from Géoportail 2596 (STATEC, year not stated) — 5 communes merged after 2023 have no match and are left blank", "ACT 行政境界 2026-11-05：カントン 12・旧ディストリクト 3（2015 年以降行政機能なし）・コミューン 100。人口は Géoportail 2596（STATEC、年不明）。2023 年以降に合併した 5 コミューンは対応がなく空欄"),
      l3("國家選單的判國框 74 個，格網涵蓋 99.41%：國界河岸極窄的地帶可能不會自動切到盧森堡，對岸（例如德國 Echternacherbrück）可能被當成盧森堡", "Country picker uses 74 boxes covering 99.41% of the grid: a very thin strip along border rivers may not switch to Luxembourg automatically, and the opposite bank (e.g. Echternacherbrück, Germany) may be treated as Luxembourg", "国の自動判定は 74 枠・格子の 99.41%：国境の川沿いのごく細い帯では自動で切り替わらず、対岸（ドイツの Echternacherbrück など）がルクセンブルク扱いになる場合がある"),
      LU_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "Administration du cadastre et de la topographie (ACT) — Limites administratives", sourceUrl: "https://data.public.lu/datasets/limites-administratives-du-grand-duche-de-luxembourg/",
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "luPopulation", file: "lu_population.pmtiles", sourceId: "lu-population", srcMinzoom: 6, srcMaxzoom: 13, color: "#f59e0b", count: 2_795,
    parts: [fill("lu-population-fill", "grid", 6, bandGetter("population", LU_POP_BREAKS, ["p0", "p1", "p2", "p3", "p4", "p5"]))],
    cats: POP_CATS, legendTitleNote: l3("每 1 km 格人口", "People per 1 km cell", "1 km メッシュあたり人口"),
    title: { props: ["cm_name"], fallback: l3("1 km 人口格", "1 km population cell", "1 km 人口メッシュ") },
    fields: [
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" },
      { prop: "grid_id", label: l3("格網編號（EPSG:3035）", "Grid cell ID (EPSG:3035)", "メッシュ番号（EPSG:3035）"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("STATEC 1 km 人口格網 2,795 格（Géoportail 2514，年份未標，推定 2021 普查）；0 是來源寫的無人居住格，不是缺資料", "STATEC 1 km population grid, 2,795 cells (Géoportail 2514, year not stated, probably the 2021 census); 0 means uninhabited in the source, not missing", "STATEC 1 km 人口メッシュ 2,795（Géoportail 2514、年不明、2021 年国勢調査と推定）。0 は出典上の無人メッシュで欠測ではない")],
    popupNotes: [NEAREST], sourceOrg: `${GP} — STATEC`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, opacity: 0.65, loading: loading("人口格網", "population grid", "人口メッシュ"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luBuildings", file: "lu_buildings.pmtiles", sourceId: "lu-buildings", srcMinzoom: 13, srcMaxzoom: 15, color: "#94a3b8", count: 230_353,
    parts: [fill("lu-buildings-fill", "buildings", 13, constGetter("building"))],
    cats: one("building", "#cbd5e1", "建物輪廓", "Building footprint", "建物外形"),
    title: { props: [], fallback: l3("建物", "Building", "建物") },
    fields: [],
    legendNotes: [l3("ACT BD-L-GeoBase 建物 230,353 面（2026-10-01 版）；來源只有輪廓、沒有用途與樓層；z13 起才畫", "ACT BD-L-GeoBase buildings, 230,353 polygons (2026-10-01); outlines only, no use or height; drawn from z13", "ACT BD-L-GeoBase 建物 230,353 面（2026-10-01 版）。外形のみで用途・階数なし。z13 以上で描画")],
    popupNotes: [], sourceOrg: "Administration du cadastre et de la topographie (ACT) — BD-L-GeoBase", sourceUrl: "https://data.public.lu/datasets/bd-l-geobase/",
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("建物", "buildings", "建物"),
  },
  {
    key: "luZoning", file: "lu_zoning.pmtiles", sourceId: "lu-zoning", srcMinzoom: 10, srcMaxzoom: 15, color: "#ffa41b", count: 46_085,
    parts: [fill("lu-zoning-fill", "zonage", 10, propGetter("category"))],
    cats: ZONING_CATS, otherColor: GREY, otherLabel: l3("其他分區代碼", "Other zone codes", "その他の区分コード"),
    title: { props: ["category"], fallback: l3("土地使用分區", "Land-use zone", "土地利用区分") },
    fields: [
      { prop: "category", label: l3("分區代碼（PAG）", "Zone code (PAG)", "区分コード（PAG）"), kind: "code" },
      { prop: "commune_code", label: l3("市鎮代碼（PAG 編號）", "Commune code (PAG)", "コミューンコード（PAG）"), kind: "code" },
    ],
    legendNotes: [l3("各市鎮 PAG（一般土地利用計畫，2011 制）全國彙整 46,085 面；只收已改採 2011 制的市鎮；z10 起才畫", "National compilation of communal general development plans (PAG, 2011 regime): 46,085 polygons; only communes already on the 2011 regime; drawn from z10", "各コミューンの PAG（一般土地利用計画、2011 年制度）全国集成 46,085 面。2011 年制度に移行済みのコミューンのみ。z10 以上で描画")],
    popupNotes: [], sourceOrg: `${GP} — Ministère des Affaires intérieures (PAG)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.55, loading: loading("土地使用分區", "zoning", "土地利用区分"),
  },
  {
    key: "luBusinessZones", file: "lu_business_zones.pmtiles", sourceId: "lu-business-zones", srcMinzoom: 7, srcMaxzoom: 14, color: "#978fff", count: 43,
    parts: [fill("lu-business-planned-fill", "planned", 7, constGetter("planned")), fill("lu-business-reclass-fill", "reclass", 7, constGetter("reclass"))],
    cats: [
      idc("planned", VIOLET, "國家計畫新設、擴充的經濟活動區", "New or extended business zone (national plan)", "国の計画による新設・拡張の経済活動地域", { parts: ["lu-business-planned-fill"] }),
      idc("reclass", AMBER, "要改劃為其他用途的經濟活動區", "Business zone to be reclassified", "用途変更予定の経済活動地域", { parts: ["lu-business-reclass-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("經濟活動區", "Business zone", "経済活動地域") },
    fields: [{ prop: "remark", label: l3("類型（原文）", "Type (source)", "種別（原文）") }, ...CM_FIELDS],
    legendNotes: [l3("經濟部 PSZAE 部門計畫（2021 規章）：新設與擴充 36 面、改劃 7 面", "Ministry of the Economy sector plan PSZAE (2021 regulation): 36 new/extended and 7 reclassified zones", "経済省 PSZAE 部門計画（2021 年規則）：新設・拡張 36 面、用途変更 7 面")],
    popupNotes: [], sourceOrg: `${GP} — Ministère de l'Économie (PSZAE)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("經濟活動區", "business zones", "経済活動地域"),
  },
  // ───────── 交通 ─────────
  {
    key: "luTransitStops", file: "lu_transit_stops.pmtiles", sourceId: "lu-transit-stops", srcMinzoom: 9, srcMaxzoom: 15, color: "#2d82ff", count: 2_622,
    parts: [point("lu-transit-stops-circle", "stops", 9, propGetter("mode"), { small: true })],
    cats: [
      cat("rail", ["rail"], ORANGE, "火車站", "Railway station", "鉄道駅", { radius: 5 }),
      cat("tram", ["tram"], AMBER, "電車站（Luxtram）", "Tram stop (Luxtram)", "路面電車（Luxtram）", { radius: 4 }),
      cat("bus", ["bus"], BLUE, "公車站", "Bus stop", "バス停"),
    ],
    title: { props: ["name"], fallback: l3("大眾運輸站", "Public transport stop", "公共交通の停留所") },
    fields: [{ prop: "stop_id", label: l3("站碼（GTFS）", "Stop ID (GTFS)", "停留所 ID（GTFS）"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("全國 GTFS（2026-11-25～12-31 時刻表版）有班次的站 2,622 處；全國大眾運輸免費；境外 183 站不畫；z9 起", "National GTFS (timetable 2026-11-25 to 12-31): 2,622 served stops; public transport is free nationwide; 183 stops abroad omitted; from z9", "全国 GTFS（2026-11-25～12-31 ダイヤ）運行のある停留所 2,622。公共交通は全国無料。国外 183 は描画しない。z9 以上")],
    popupNotes: [NEAREST], sourceOrg: "Administration des transports publics (ATP) — GTFS", sourceUrl: "https://data.public.lu/datasets/horaires-et-arrets-des-transport-publics-gtfs/",
    license: CC_BY_L, fetchedAt: LU_FETCHED_AT, loading: loading("大眾運輸站", "public transport stops", "公共交通の停留所"),
  },
  {
    key: "luRailways", file: "lu_railways.pmtiles", sourceId: "lu-railways", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 3_613,
    parts: [line("lu-railways-line", "lines", 6, constGetter("line"), { lineWidth: { line: [1, 2] } }), point("lu-railways-stations-circle", "stations", 7, constGetter("station"))],
    cats: [
      idc("line", ORANGE, "鐵路路線", "Railway line", "鉄道路線", { parts: ["lu-railways-line"] }),
      idc("station", AMBER, "CFL 車站", "CFL station", "CFL 駅", { parts: ["lu-railways-stations-circle"], radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "short_name", label: l3("車站簡碼", "Station code", "駅略号"), kind: "code" },
      { prop: "line", label: l3("路線", "Line", "路線") },
      { prop: "local_id", label: l3("路段編號", "Segment ID", "区間番号"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("ACT INSPIRE 鐵路路段 3,545 段（含調車線）＋ CFL 車站 68 處", "ACT INSPIRE railway links (3,545, incl. sidings) + 68 CFL stations", "ACT INSPIRE 鉄道区間 3,545（側線含む）＋ CFL 駅 68")],
    popupNotes: [], sourceOrg: "ACT — INSPIRE Transport Networks; CFL (Géoportail 423)", sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luAirports", file: "lu_airports.pmtiles", sourceId: "lu-airports", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 33,
    parts: [point("lu-airports-poly-circle", "polys", 6, propGetter("aeroway")), point("lu-airports-pt-circle", "points", 6, propGetter("aeroway"))],
    cats: [
      cat("aerodrome", ["aerodrome"], CYAN, "機場（含 Findel 國際機場）", "Aerodrome (incl. Findel international)", "空港（Findel 国際空港を含む）", { radius: 7 }),
      cat("helipad", ["helipad"], VIOLET, "直升機坪", "Helipad", "ヘリパッド"),
    ],
    title: { props: ["name", "icao"], fallback: l3("機場、直升機坪", "Airfield / helipad", "空港・ヘリパッド") },
    fields: [{ prop: "icao", label: l3("ICAO 代碼", "ICAO code", "ICAO コード"), kind: "code" }, OPERATOR, ...CM_FIELDS],
    legendNotes: [l3("OpenStreetMap aeroway：機場 3、直升機坪 30（面取代表點）", "OpenStreetMap aeroway: 3 aerodromes, 30 helipads (polygons shown as points)", "OpenStreetMap aeroway：空港 3・ヘリパッド 30（面は代表点で表示）")],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: LU_FETCHED_AT, loading: loading("機場", "airports", "空港"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "luParkRide", file: "lu_park_ride.pmtiles", sourceId: "lu-park-ride", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 78,
    parts: [point("lu-park-ride-circle", "pr", 8, constGetter("pr"))],
    cats: one("pr", BLUE, "P+R 轉乘停車場", "Park + Ride", "パーク＆ライド"),
    title: { props: ["name"], fallback: l3("P+R", "Park + Ride", "P+R") },
    fields: [
      { prop: "capacity", label: l3("車位", "Spaces", "台数"), kind: "num" },
      { prop: "chargy_points", label: l3("Chargy 充電車位", "Chargy charging spaces", "Chargy 充電台数"), kind: "num" },
      { prop: "paid", label: l3("收費（原文）", "Paid (source)", "有料（原文）") },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("Géoportail P+R 停車場 78 處（境外的不畫）", "Géoportail Park + Ride sites: 78 (sites abroad omitted)", "Géoportail パーク＆ライド 78 か所（国外は描画しない）")],
    popupNotes: [], sourceOrg: GP, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("P+R 停車場", "Park + Ride", "パーク＆ライド"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luUasZones", file: "lu_uas_zones.pmtiles", sourceId: "lu-uas-zones", srcMinzoom: 6, srcMaxzoom: 13, color: "#d749c7", count: 65,
    parts: [fill("lu-uas-low-fill", "low", 6, propGetter("restriction")), fill("lu-uas-high-fill", "high", 6, propGetter("restriction"))],
    cats: [
      cat("0to50m", ["0to50m"], AMBER, "限制 0–50 m", "Restricted 0–50 m", "制限 0–50 m"),
      cat("50to120m", ["50to120m"], VIOLET, "限制 50–120 m", "Restricted 50–120 m", "制限 50–120 m"),
      cat("0to120m", ["0to120m"], MAGENTA, "限制 0–120 m（全高度）", "Restricted 0–120 m (all heights)", "制限 0–120 m（全高度）"),
    ],
    title: { props: ["zone"], fallback: l3("無人機地理區", "UAS geographical zone", "無人機飛行制限区域") },
    fields: [{ prop: "reason", label: l3("理由代碼（AERO 航空／TERR 地面）", "Reason (AERO aviation / TERR ground)", "理由コード（AERO 航空／TERR 地上）"), kind: "code" }],
    legendNotes: [l3("民航局無人機地理區：低空（0–50 m）32 面、高空（50–120 m）33 面；飛行前以官方 App 為準", "DAC UAS geographical zones: 32 low-level (0–50 m) and 33 high-level (50–120 m); check the official app before flying", "DAC 無人機飛行制限区域：低高度（0–50 m）32 面・高高度（50–120 m）33 面。飛行前は公式アプリで確認")],
    popupNotes: [], sourceOrg: `${GP} — Direction de l'aviation civile`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.45, loading: loading("無人機地理區", "UAS zones", "無人機制限区域"),
  },
  {
    key: "luRoadAccidents", file: "lu_road_accidents.pmtiles", sourceId: "lu-road-accidents", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 168,
    parts: [point("lu-road-accidents-circle", "accidents", 7, mapGetter("vehicle_type", { Motocycle: "moto", "Autre véhicule": "vehicle" }))],
    cats: [
      idc("moto", MAGENTA, "涉及機車", "Motorcycle involved", "二輪車が関与"),
      idc("vehicle", ORANGE, "其他車輛", "Other vehicles", "その他の車両"),
    ],
    title: { props: ["date"], fallback: l3("致命交通事故", "Fatal road accident", "死亡交通事故") },
    fields: [
      { prop: "year", label: l3("年", "Year", "年"), kind: "year" },
      { prop: "hour", label: l3("時刻", "Time", "時刻") },
      { prop: "weekday", label: l3("星期（原文）", "Weekday (source)", "曜日（原文）") },
      { prop: "road_type", label: l3("道路等級（A 高速、N 國道、CR 省道、VC 市鎮道）", "Road class (A motorway, N national, CR regional, VC communal)", "道路種別（A 高速・N 国道・CR 県道・VC 市道）"), kind: "code" },
      { prop: "vehicles", label: l3("涉案車輛", "Vehicles", "関与車両"), kind: "num" },
      { prop: "victims", label: l3("死亡人數", "Deaths", "死者数"), kind: "num" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("Géoportail 致命交通事故 2018–2024 逐年 7 層合併，168 件（點位為官方公布位置）", "Géoportail fatal road accidents 2018–2024, 7 yearly layers merged: 168 accidents (published locations)", "Géoportail 死亡交通事故 2018–2024、年別 7 レイヤーを統合し 168 件（公表位置）")],
    popupNotes: [], sourceOrg: `${GP} — Police grand-ducale`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("致命交通事故", "fatal road accidents", "死亡交通事故"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luSpeedCameras", file: "lu_speed_cameras.pmtiles", sourceId: "lu-speed-cameras", srcMinzoom: 7, srcMaxzoom: 14, color: "#ffa41b", count: 39,
    parts: [line("lu-speed-section-line", "section", 7, constGetter("section"), { lineWidth: { section: [2, 4] } }), point("lu-speed-fixed-circle", "fixed", 7, constGetter("fixed"))],
    cats: [
      idc("fixed", AMBER, "固定測速照相", "Fixed speed camera", "固定式速度取締機", { parts: ["lu-speed-fixed-circle"] }),
      idc("section", ORANGE, "區間測速路段", "Average-speed section", "区間速度取締区間", { parts: ["lu-speed-section-line"] }),
    ],
    title: { props: ["section"], fallback: l3("測速照相", "Speed camera", "速度取締機") },
    fields: [
      { prop: "direction", label: l3("方向", "Direction", "方向"), unlessSameAs: "section" },
      { prop: "year", label: l3("設置年", "Installed", "設置年"), kind: "year" },
      { prop: "cam_id", label: l3("編號", "Camera ID", "番号"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("警方公布的固定測速 33 處、區間測速 6 段", "Police: 33 fixed speed cameras and 6 average-speed sections", "警察公表の固定式 33 か所・区間取締 6 区間")],
    popupNotes: [], sourceOrg: `${GP} — Police grand-ducale`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("測速照相", "speed cameras", "速度取締機"),
  },
  // ───────── 能源 ─────────
  {
    key: "luPowerPlants", file: "lu_power_plants.pmtiles", sourceId: "lu-power-plants", srcMinzoom: 6, srcMaxzoom: 14, color: "#ffa41b", count: 12,
    parts: [point("lu-power-plants-circle", "units", 6, propGetter("fuel"))],
    cats: PLANT_CATS,
    title: { props: ["unit", "name"], fallback: l3("發電機組", "Generating unit", "発電ユニット") },
    fields: [
      { prop: "name", label: l3("電廠", "Plant", "発電所"), unlessSameAs: "unit" },
      { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", digits: 1, unit: "MW" },
      { prop: "year_commissioned", label: l3("商轉年", "Commissioned", "運転開始"), kind: "year" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("JRC 歐洲電廠資料庫（2019）盧森堡境內機組 12 部：Vianden 抽蓄 11 部、Esch-sur-Alzette 燃氣 1 部；小型風電與光電不在此表", "JRC Open Power Plants Database (2019): 12 units in Luxembourg — 11 Vianden pumped-storage units and 1 gas unit at Esch-sur-Alzette; small wind and solar not included", "JRC 欧州発電所データベース（2019）国内 12 ユニット：Vianden 揚水 11・Esch-sur-Alzette ガス 1。小規模の風力・太陽光は含まない")],
    popupNotes: [], sourceOrg: "European Commission JRC — JRC-PPDB-OPEN v1.0", sourceUrl: "https://zenodo.org/records/3574566",
    license: CC_BY_L, fetchedAt: LU_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"),
  },
  {
    key: "luPowerGrid", file: "lu_power_grid.pmtiles", sourceId: "lu-power-grid", srcMinzoom: 6, srcMaxzoom: 14, color: "#d749c7", count: 871,
    parts: [line("lu-power-grid-line", "lines", 6, constGetter("line"), { lineWidth: { line: [1, 2] } }), point("lu-power-grid-stations-circle", "stations", 8, constGetter("station"))],
    cats: [
      idc("line", MAGENTA, "輸電線", "Transmission line", "送電線", { parts: ["lu-power-grid-line"] }),
      idc("station", CYAN, "變電站、電塔設施（z8 起）", "Substation / grid facility (from z8)", "変電所・送電設備（z8 以上）", { parts: ["lu-power-grid-stations-circle"] }),
    ],
    title: { props: [], fallback: l3("電網", "Power grid", "電力網") },
    fields: [...CM_FIELDS],
    legendNotes: [l3("ACT BD-L-TC 的 INSPIRE 電力網：線段 773、設施點 98；來源未附電壓", "ACT BD-L-TC INSPIRE electricity network: 773 line segments, 98 facility points; voltage not provided", "ACT BD-L-TC の INSPIRE 電力網：線 773・設備点 98。電圧は未提供")],
    popupNotes: [], sourceOrg: "ACT — INSPIRE Utility and Governmental Services (BD-L-TC)", sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("電網", "power grid", "電力網"),
  },
  {
    key: "luRenewables", file: "lu_renewables.pmtiles", sourceId: "lu-renewables", srcMinzoom: 6, srcMaxzoom: 14, color: "#00daff", count: 118,
    parts: [point("lu-renewables-circle", "wind", 6, propGetter("status"))],
    cats: [
      cat("existant", ["existant"], CYAN, "運轉中風機", "Operating wind turbine", "運転中の風車"),
      cat("autorisé", ["autorisé"], VIOLET, "已核准、未建", "Authorised, not yet built", "許可済み・未建設"),
    ],
    title: { props: ["name"], fallback: l3("風機", "Wind turbine", "風車") },
    fields: [
      { prop: "type", label: l3("機型", "Model", "機種") },
      { prop: "power_kw", label: l3("額定功率", "Rated power", "定格出力"), kind: "num", unit: "kW" },
      { prop: "hub_height_m", label: l3("輪轂高", "Hub height", "ハブ高"), kind: "num", digits: 1, unit: "m" },
      { prop: "rotor_m", label: l3("葉輪直徑", "Rotor diameter", "ローター径"), kind: "num", digits: 1, unit: "m" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("能源部風機清冊 118 座：運轉中 75、已核准 43", "Ministry of Energy wind turbine register: 118 (75 operating, 43 authorised)", "エネルギー省 風車台帳 118 基：運転中 75・許可済み 43")],
    popupNotes: [], sourceOrg: `${GP} — Ministère de l'Énergie`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("風機", "wind turbines", "風車"),
  },
  {
    key: "luWindRestrictions", file: "lu_wind_restrictions.pmtiles", sourceId: "lu-wind-restrictions", srcMinzoom: 6, srcMaxzoom: 12, color: "#978fff", count: 13,
    parts: [fill("lu-wind-restrictions-fill", "zones", 6, propGetter("zone_kind"))],
    cats: [
      cat("limitation", ["limitation"], MAGENTA, "風機高度限制區（航空、雷達）", "Wind turbine height limitation (aviation, radar)", "風車の高さ制限区域（航空・レーダー）"),
      cat("analysis", ["analysis"], VIOLET, "需個案分析區", "Case-by-case analysis area", "個別審査区域"),
    ],
    title: { props: ["name_fr"], fallback: l3("風機限制區", "Wind restriction zone", "風車制限区域") },
    fields: [
      { prop: "name_de", label: l3("名稱（德）", "Name (German)", "名称（ドイツ語）"), unlessSameAs: "name_fr" },
      { prop: "name_en", label: l3("名稱（英）", "Name (English)", "名称（英語）") },
    ],
    legendNotes: [l3("民航局 13 個風機航空與雷達限制、分析區（Géoportail 3210–3222），範圍重疊；邊界外延到鄰國的部分照來源畫", "DAC: 13 wind-turbine aviation/radar limitation and analysis zones (Géoportail 3210–3222), overlapping; parts extending abroad drawn as published", "DAC 風車の航空・レーダー制限／審査区域 13（Géoportail 3210–3222）。重なりあり、国外にはみ出す部分も出典どおり描画")],
    popupNotes: [], sourceOrg: `${GP} — Direction de l'aviation civile`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.3, loading: loading("風機限制區", "wind restriction zones", "風車制限区域"),
  },
  {
    key: "luGasPipelines", file: "lu_gas_pipelines.pmtiles", sourceId: "lu-gas-pipelines", srcMinzoom: 6, srcMaxzoom: 14, color: "#ef4614", count: 425,
    parts: [line("lu-gas-pipelines-line", "pipelines", 6, constGetter("pipeline"), { lineWidth: { pipeline: [1, 2] } }), point("lu-gas-tanks-circle", "tanks", 9, constGetter("tank"), { small: true })],
    cats: [
      idc("pipeline", ORANGE, "油氣化學管線", "Oil, gas or chemical pipeline", "石油・ガス・化学パイプライン", { parts: ["lu-gas-pipelines-line"] }),
      idc("tank", AMBER, "儲槽（z9 起）", "Storage tank (from z9)", "貯蔵タンク（z9 以上）", { parts: ["lu-gas-tanks-circle"] }),
    ],
    title: { props: [], fallback: l3("油氣管線", "Pipeline", "パイプライン") },
    fields: [...CM_FIELDS],
    legendNotes: [l3("ACT BD-L-TC 的 INSPIRE 油氣化學網：管線 219 段、儲槽 206 處；來源未附口徑與介質", "ACT BD-L-TC INSPIRE oil, gas and chemicals network: 219 pipeline segments, 206 tanks; diameter and product not provided", "ACT BD-L-TC の INSPIRE 石油・ガス・化学網：管路 219・タンク 206。口径と内容物は未提供")],
    popupNotes: [], sourceOrg: "ACT — INSPIRE Oil, Gas and Chemicals Network (BD-L-TC)", sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("油氣管線", "pipelines", "パイプライン"),
  },
  {
    key: "luFuelStations", file: "lu_fuel_stations.pmtiles", sourceId: "lu-fuel-stations", srcMinzoom: 8, srcMaxzoom: 14, color: "#ffa41b", count: 251,
    parts: [point("lu-fuel-pt-circle", "points", 8, constGetter("fuel")), point("lu-fuel-poly-circle", "polys", 8, constGetter("fuel"))],
    cats: one("fuel", AMBER, "加油站", "Fuel station", "ガソリンスタンド"),
    title: { props: ["name", "brand"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド"), unlessSameAs: "name" }, OPERATOR, ...CM_FIELDS],
    legendNotes: [l3("OpenStreetMap amenity=fuel：點 154、面 97（取代表點）", "OpenStreetMap amenity=fuel: 154 points and 97 polygons (shown as points)", "OpenStreetMap amenity=fuel：点 154・面 97（代表点で表示）")],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: LU_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "luEvCharging", file: "lu_ev_charging.pmtiles", sourceId: "lu-ev-charging", srcMinzoom: 8, srcMaxzoom: 14, color: "#00b6a6", count: 900,
    parts: [point("lu-ev-ac-circle", "ac", 9, constGetter("ac"), { small: true }), point("lu-ev-dc-circle", "dc", 8, constGetter("dc"))],
    cats: [
      idc("ac", TEAL, "交流充電站（z9 起）", "AC charging (from z9)", "普通充電（z9 以上）", { parts: ["lu-ev-ac-circle"] }),
      idc("dc", CYAN, "直流快充站", "DC fast charging", "急速充電", { parts: ["lu-ev-dc-circle"], radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("充電站", "Charging station", "充電スタンド") },
    fields: [
      OPERATOR,
      { prop: "ac_max_power_kw", label: l3("交流最大功率", "Max AC power", "AC 最大出力"), kind: "num", unit: "kW" },
      { prop: "ac_connectors", label: l3("交流插座數", "AC connectors", "AC コネクタ数"), kind: "num" },
      { prop: "dc_max_power_kw", label: l3("直流最大功率", "Max DC power", "DC 最大出力"), kind: "num", unit: "kW" },
      { prop: "dc_connectors", label: l3("直流插座數", "DC connectors", "DC コネクタ数"), kind: "num" },
      { prop: "city", label: l3("地點", "Locality", "所在地"), unlessSameAs: "cm_name" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("Géoportail 公共充電站快照（2026-12-01）：交流 772、直流 128；上游為 Chargy 等營運商，數字會每天變", "Géoportail public charging snapshot (2026-12-01): 772 AC and 128 DC sites; operators such as Chargy, changes daily", "Géoportail 公共充電スナップショット（2026-12-01）：AC 772・DC 128。Chargy など事業者のデータで日々変動")],
    popupNotes: [], sourceOrg: `${GP} (Eco-Movement / Chargy)`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("充電站", "charging stations", "充電スタンド"), sourceNotes: [UNSTATED_NOTE],
  },
  // ───────── 安全 ─────────
  {
    key: "luFireStations", file: "lu_fire_stations.pmtiles", sourceId: "lu-fire-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 92,
    parts: [point("lu-fire-stations-circle", "cis", 7, propGetter("zone"))],
    cats: [
      cat("NORD", ["NORD"], CYAN, "北區", "North zone", "北ゾーン"),
      cat("EST", ["EST"], VIOLET, "東區", "East zone", "東ゾーン"),
      cat("CENTRE", ["CENTRE"], AMBER, "中區", "Centre zone", "中央ゾーン"),
      cat("SUD", ["SUD"], ORANGE, "南區", "South zone", "南ゾーン"),
    ],
    title: { props: ["name"], fallback: l3("消防救護站", "Fire and rescue centre", "消防救急署") },
    fields: [{ prop: "group", label: l3("救援群組", "Rescue group", "救助グループ") }, { prop: "town", label: l3("地點", "Locality", "所在地"), unlessSameAs: "cm_name" }, ...CM_FIELDS],
    legendNotes: [l3("CGDIS 消防救護站 92 處，依四個救援區上色；電話與門牌不輸出", "CGDIS fire and rescue centres: 92, coloured by the four rescue zones; phone and street address omitted", "CGDIS 消防救急署 92 か所、4 つの救助ゾーン別に色分け。電話と番地は出力しない")],
    popupNotes: [], sourceOrg: `${GP} — CGDIS`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("消防救護站", "fire stations", "消防署"),
  },
  // ───────── 水資源 ─────────
  {
    key: "luBathingWater", file: "lu_bathing_water.pmtiles", sourceId: "lu-bathing-water", srcMinzoom: 7, srcMaxzoom: 14, color: "#00daff", count: 15,
    parts: [point("lu-bathing-water-circle", "sites", 7, constGetter("site"))],
    cats: one("site", CYAN, "官方浴場水域", "Official bathing site", "公式水浴場"),
    title: { props: ["name"], fallback: l3("浴場水域", "Bathing site", "水浴場") },
    fields: [...CM_FIELDS],
    legendNotes: [l3("AGE 官方浴場水域 15 處（多在 Haute-Sûre 水庫）；12 月抓取時全為非開放季，水質狀態不顯示", "AGE official bathing sites: 15 (mostly at the Upper Sûre lake); all were out of season when fetched in December, so status is not shown", "AGE 公式水浴場 15（主に Haute-Sûre 湖）。12 月取得時は全てシーズン外のため水質状態は表示しない")],
    popupNotes: [], sourceOrg: `${GP} — Administration de la gestion de l'eau (AGE)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("浴場水域", "bathing sites", "水浴場"),
  },
  {
    key: "luWastewaterPlants", file: "lu_wastewater_plants.pmtiles", sourceId: "lu-wastewater-plants", srcMinzoom: 7, srcMaxzoom: 14, color: "#00b6a6", count: 160,
    parts: [point("lu-wastewater-circle", "plants", 7, propGetter("class"))],
    cats: [
      cat("B", ["B"], TEAL, "生物處理廠", "Biological plant", "生物処理場"),
      cat("M", ["M"], AMBER, "機械處理廠", "Mechanical plant", "機械処理場"),
      cat("STEP mobile", ["STEP mobile"], VIOLET, "移動式處理設備", "Mobile treatment unit", "移動式処理設備"),
    ],
    title: { props: ["name"], fallback: l3("污水處理廠", "Wastewater plant", "下水処理場") },
    fields: [
      { prop: "capacity_pe", label: l3("設計容量（人口當量）", "Design capacity (PE)", "設計能力（人口当量）"), kind: "num" },
      { prop: "river", label: l3("放流水體", "Receiving water", "放流先") },
      { prop: "type", label: l3("處理流程代碼", "Process code", "処理方式コード"), kind: "code" },
      { prop: "station_code", label: l3("廠碼", "Plant code", "処理場コード"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("AGE 污水處理廠 160 處：生物 128、機械 31、移動式 1", "AGE wastewater treatment plants: 160 (128 biological, 31 mechanical, 1 mobile)", "AGE 下水処理場 160：生物 128・機械 31・移動式 1")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("污水處理廠", "wastewater plants", "下水処理場"),
  },
  {
    key: "luWaterLevelStations", file: "lu_water_level_stations.pmtiles", sourceId: "lu-water-level-stations", srcMinzoom: 7, srcMaxzoom: 14, color: "#2d82ff", count: 51,
    parts: [point("lu-water-level-circle", "stations", 7, propGetter("status"))],
    cats: [
      cat("En service", ["En service"], BLUE, "運作中", "In service", "稼働中"),
      cat("Hors service", ["Hors service"], GREY, "停用", "Out of service", "停止中"),
    ],
    defaultCats: ["En service"],
    title: { props: ["name"], fallback: l3("水位站", "Water-level station", "水位観測所") },
    fields: [...CM_FIELDS],
    legendNotes: [l3("AGE 河川水位站 51 處（運作中 49、停用 2）；即時水位本輪未接", "AGE river water-level stations: 51 (49 in service, 2 out of service); live readings not connected yet", "AGE 河川水位観測所 51（稼働 49・停止 2）。リアルタイム値は未接続")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("水位站", "water-level stations", "水位観測所"),
  },
  {
    key: "luWatersheds", file: "lu_watersheds.pmtiles", sourceId: "lu-watersheds", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 1_159,
    parts: [fill("lu-watersheds-fill", "basins", 8, propGetter("legend"))],
    cats: [
      cat("Alzette", ["Alzette"], BLUE, "Alzette 流域", "Alzette basin", "Alzette 流域"),
      cat("Mosel", ["Mosel"], CYAN, "Mosel 流域", "Moselle basin", "Mosel 流域"),
      cat("obere Sauer", ["obere Sauer"], TEAL, "Sauer 上游", "Upper Sûre", "Sauer 上流"),
      cat("untere Sauer", ["untere Sauer"], GREEN, "Sauer 下游", "Lower Sûre", "Sauer 下流"),
      cat("Wiltz", ["Wiltz"], VIOLET, "Wiltz 流域", "Wiltz basin", "Wiltz 流域"),
      cat("Our", ["Our"], AMBER, "Our 流域", "Our basin", "Our 流域"),
      cat("Chiers", ["Chiers"], ORANGE, "Chiers 流域", "Chiers basin", "Chiers 流域"),
      cat("small", ["Gaybach", "Prüm"], MAGENTA, "Gaybach、Prüm（邊境小流域）", "Gaybach, Prüm (small border basins)", "Gaybach・Prüm（国境の小流域）"),
    ],
    title: { props: ["legend"], fallback: l3("子流域", "Sub-catchment", "小流域") },
    fields: [
      { prop: "area", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "basin_id", label: l3("流域編號", "Basin ID", "流域番号"), kind: "code" },
      { prop: "river_code", label: l3("河川代碼", "River code", "河川コード"), kind: "code" },
    ],
    legendNotes: [l3("AGE 子流域 1,159 面（境外 441 面不畫），依主流域上色", "AGE sub-catchments: 1,159 polygons (441 abroad omitted), coloured by main basin", "AGE 小流域 1,159 面（国外 441 は描画しない）、主流域別に色分け")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.45, loading: loading("流域", "watersheds", "流域"),
  },
  {
    key: "luDrinkingWater", file: "lu_drinking_water.pmtiles", sourceId: "lu-drinking-water", srcMinzoom: 8, srcMaxzoom: 14, color: "#00daff", count: 753,
    parts: [point("lu-drinking-water-circle", "reservoirs", 8, constGetter("reservoir"), { small: true })],
    cats: one("reservoir", CYAN, "飲用水蓄水池", "Drinking-water reservoir", "上水道配水池"),
    title: { props: ["name"], fallback: l3("蓄水池", "Reservoir", "配水池") },
    fields: [{ prop: "station", label: l3("設施編號", "Facility ID", "施設番号"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("AGE 飲用水蓄水池 753 處", "AGE drinking-water reservoirs: 753", "AGE 上水道配水池 753")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("蓄水池", "reservoirs", "配水池"),
  },
  {
    key: "luRiverBarriers", file: "lu_river_barriers.pmtiles", sourceId: "lu-river-barriers", srcMinzoom: 9, srcMaxzoom: 14, color: "#2d82ff", count: 655,
    parts: [point("lu-river-barriers-circle", "barriers", 9, constGetter("barrier"), { small: true })],
    cats: one("barrier", BLUE, "河川橫向構造物（堰、跌水、固床工）", "Transverse structure (weir, drop, sill)", "横断構造物（堰・落差工・床止め）"),
    title: { props: ["type_de"], fallback: l3("河川構造物", "River barrier", "河川横断構造物") },
    fields: [
      { prop: "passability_5", label: l3("魚類通過性等級（1–5，來源分級）", "Fish passability class (1–5, source scale)", "魚類遡上性等級（1–5、出典の区分）"), kind: "code" },
      { prop: "barrier_id", label: l3("編號", "ID", "番号"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("AGE 2021 河川橫向構造物盤點 655 處；z9 起", "AGE 2021 inventory of transverse river structures: 655; from z9", "AGE 2021 河川横断構造物調査 655 か所。z9 以上")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("河川構造物", "river barriers", "河川横断構造物"),
  },
  {
    key: "luWaterProtection", file: "lu_water_protection.pmtiles", sourceId: "lu-water-protection", srcMinzoom: 8, srcMaxzoom: 14, color: "#00b6a6", count: 526,
    parts: [fill("lu-water-protection-fill", "created", 8, propGetter("class")), fill("lu-water-protection-pending-fill", "pending", 8, constGetter("pending"))],
    cats: [
      cat("ZI", ["ZI"], "#0f766e", "第 I 區（緊鄰取水點）", "Zone I (immediate)", "第 I 区（取水点直近）", { parts: ["lu-water-protection-fill"] }),
      cat("ZII", ["ZII"], TEAL, "第 II 區", "Zone II", "第 II 区", { parts: ["lu-water-protection-fill"] }),
      cat("ZII-V1", ["ZII-V1"], CYAN, "第 II 區 V1（喀斯特、快速入滲）", "Zone II-V1 (karst, rapid infiltration)", "第 II 区 V1（カルスト・速い浸透）", { parts: ["lu-water-protection-fill"] }),
      cat("ZIII", ["ZIII"], "#5eead4", "第 III 區（外圍）", "Zone III (outer)", "第 III 区（外周）", { parts: ["lu-water-protection-fill"] }),
      idc("pending", AMBER, "公告程序中", "Designation in progress", "指定手続き中", { parts: ["lu-water-protection-pending-fill"] }),
    ],
    title: { props: ["catchment"], fallback: l3("飲用水保護區", "Drinking-water protection zone", "水道水源保護区域") },
    fields: [{ prop: "class", label: l3("分區", "Zone", "区分"), kind: "code" }, OPERATOR, { prop: "zone_no", label: l3("公告編號", "Designation no.", "告示番号"), kind: "code" }],
    legendNotes: [l3("AGE 飲用水保護區：已公告 455 面、公告中 71 面", "AGE drinking-water protection zones: 455 designated, 71 in progress", "AGE 水道水源保護区域：指定済み 455 面・手続き中 71 面")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.5, loading: loading("飲用水保護區", "water protection zones", "水源保護区域"),
  },
  // ───────── 災害 ─────────
  {
    key: "luFloodZones", file: "lu_flood_zones.pmtiles", sourceId: "lu-flood-zones", srcMinzoom: 8, srcMaxzoom: 14, color: "#2d82ff", count: 4_734,
    parts: [
      fill("lu-flood-hqext-fill", "hqextreme", 8, constGetter("ext"), { fillOpacity: 0.5 }),
      fill("lu-flood-hq100-fill", "hq100", 8, mapGetter("class", { "1": "d1", "2": "d2", "3": "d3", "4": "d4", "5": "d5" })),
      fill("lu-flood-hist1995-fill", "hist1995", 8, constGetter("hist1995"), { fillOpacity: 0.5 }),
    ],
    cats: FLOOD_CATS, defaultCats: ["d1", "d2", "d3", "d4", "d5"],
    title: { props: ["river"], fallback: l3("洪氾區", "Flood zone", "浸水想定区域") },
    fields: [
      { prop: "depth_class", label: l3("水深級距", "Depth class", "水深区分") },
      { prop: "event", label: l3("事件", "Event", "事象") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("AGE 洪氾圖（2025-04 版）：百年洪水 3,535 面、極端洪水 1,125 面，依水深分級；另附 1995 年 Alzette 洪水實際範圍 74 面。預設只開百年洪水", "AGE flood maps (2025-04): 3,535 polygons for the 100-year flood and 1,125 for the extreme flood, by depth class, plus the observed 1995 Alzette flood (74 polygons). Only the 100-year flood is on by default", "AGE 洪水ハザードマップ（2025-04 版）：100 年洪水 3,535 面・極端洪水 1,125 面（水深別）、1995 年 Alzette 洪水の実績範囲 74 面。初期表示は 100 年洪水のみ"),
      l3("Mosel 是國界河，市鎮歸屬多取最近者", "The Moselle is a border river, so communes are mostly assigned by nearest polygon", "Mosel は国境河川のため、コミューンは多くが最寄りで割り当て"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — AGE (cartes des zones inondables)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("洪氾區", "flood zones", "浸水想定区域"),
  },
  {
    key: "luEarthquakes", file: "lu_earthquakes.pmtiles", sourceId: "lu-earthquakes", srcMinzoom: 5, srcMaxzoom: 14, color: "#d749c7", count: 33,
    parts: [
      point("lu-earthquakes-circle", "events", 5, mapGetter("evtype", QUAKE_MAP), { size: { prop: "mag", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: 0, radius: 4, label: "<2" }, { min: 2, radius: 6, label: "2–2.9" }, { min: 3, radius: 9, label: "≥3" }] } }),
      point("lu-seismic-stations-circle", "stations", 6, constGetter("station"), { hollow: { label: l3("監測站", "Station", "観測点") } }),
    ],
    cats: QUAKE_CATS,
    title: { props: ["region", "place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      { prop: "time_utc", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") },
      { prop: "mag", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "magtype", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" },
      { prop: "evtype", label: l3("事件類型", "Event type", "事象の種類"), map: QUAKE_TYPE },
      { prop: "code", label: l3("測站代碼", "Station code", "観測点コード"), kind: "code" },
    ],
    legendNotes: [l3("EMSC 目錄以盧森堡外框查詢 20 筆（2000 年起），包含德法邊境事件；另有 Géoportail 地震監測站 13 處", "EMSC catalogue queried with Luxembourg's bounding box: 20 events since 2000, including events across the French and German borders; plus 13 Géoportail seismic stations", "EMSC カタログをルクセンブルクの外枠で検索し 20 件（2000 年以降）、独仏国境の事象を含む。Géoportail 地震観測点 13 も表示")],
    popupNotes: [], sourceOrg: "EMSC (European-Mediterranean Seismological Centre); Géoportail 3068", sourceUrl: "https://www.seismicportal.eu/",
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "luMines", file: "lu_mines.pmtiles", sourceId: "lu-mines", srcMinzoom: 6, srcMaxzoom: 14, color: "#ffa41b", count: 45,
    parts: [
      fill("lu-mines-minette-fill", "minette", 6, constGetter("minette"), { fillOpacity: 0.25 }),
      fill("lu-mines-underground-fill", "underground", 7, propGetter("type")),
      point("lu-mines-quarries-circle", "quarries", 7, constGetter("quarry")),
    ],
    cats: [
      cat("MINE", ["MINE"], ORANGE, "地下礦坑", "Underground mine", "地下鉱山", { parts: ["lu-mines-underground-fill"] }),
      cat("CARR", ["CARR"], AMBER, "地下採石場", "Underground quarry", "地下採石場", { parts: ["lu-mines-underground-fill"] }),
      idc("quarry", VIOLET, "營運中露天採石場", "Active open quarry", "稼働中の露天採石場", { parts: ["lu-mines-quarries-circle"], radius: 5 }),
      idc("minette", MAGENTA, "Minette 鐵礦區範圍", "Minette iron-ore area", "ミネット鉄鉱石地域", { parts: ["lu-mines-minette-fill"] }),
    ],
    title: { props: ["name", "place"], fallback: l3("礦區", "Mining area", "鉱山跡") },
    fields: [
      { prop: "place", label: l3("地點", "Locality", "所在地"), unlessSameAs: "name" },
      { prop: "material", label: l3("岩材", "Material", "岩石") },
      { prop: "activity", label: l3("營運（原文）", "Active (source)", "稼働（原文）") },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("地質局：地下採礦區 33 面、營運中採石場 11 處、南部 Minette 鐵礦區 1 面；舊礦坑可能有地層下陷風險", "Geological service: 33 underground mining areas, 11 active quarries and the southern Minette iron-ore area; old workings may pose subsidence risk", "地質局：地下採掘区域 33 面・稼働中の採石場 11・南部ミネット鉄鉱石地域 1 面。旧坑道は地盤沈下の恐れあり")],
    popupNotes: [], sourceOrg: `${GP} — Service géologique (Administration des ponts et chaussées)`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("礦區", "mining areas", "鉱山"), sourceNotes: [UNSTATED_NOTE],
  },
  // ───────── 環境 ─────────
  {
    key: "luRadon", file: "lu_radon.pmtiles", sourceId: "lu-radon", srcMinzoom: 6, srcMaxzoom: 12, color: "#ef4614", count: 102,
    parts: [fill("lu-radon-fill", "commune", 6, bandGetter("radon_bq_m3", [100, 150, 300], ["r0", "r1", "r2", "r3"]))],
    cats: RADON_CATS, legendTitleNote: l3("室內氡氣平均濃度", "Mean indoor radon", "屋内ラドン平均濃度"),
    title: { props: ["commune"], fallback: l3("市鎮", "Commune", "コミューン") },
    fields: [
      { prop: "radon_bq_m3", label: l3("平均", "Mean", "平均"), kind: "num", unit: "Bq/m³" },
      { prop: "radon_min", label: l3("最低", "Min", "最低"), kind: "num", unit: "Bq/m³" },
      { prop: "radon_max", label: l3("最高", "Max", "最高"), kind: "num", unit: "Bq/m³" },
      { prop: "measurements", label: l3("量測戶數", "Measurements", "測定件数"), kind: "num" },
    ],
    legendNotes: [l3("衛生部 2022 年量測（2023 圖），以合併前的 102 個市鎮為單位，與現行 100 市鎮不完全對齊", "Ministry of Health 2022 measurements (2023 map) by the 102 pre-merger communes, which do not exactly match today's 100", "保健省 2022 年測定（2023 年図）。合併前の 102 コミューン単位で、現行 100 とは一致しない")],
    popupNotes: [], sourceOrg: `${GP} — Ministère de la Santé (Division de la radioprotection)`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("氡氣", "radon", "ラドン"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luWasteFacilities", file: "lu_waste_facilities.pmtiles", sourceId: "lu-waste-facilities", srcMinzoom: 7, srcMaxzoom: 14, color: "#d749c7", count: 71,
    parts: [
      fill("lu-waste-old-dumps-fill", "old_dumps", 7, constGetter("old_dump")),
      point("lu-waste-recycling-circle", "recycling", 7, propGetter("type")),
      point("lu-waste-inert-circle", "inert", 7, constGetter("inert")),
      point("lu-waste-nonhaz-circle", "nonhaz", 7, constGetter("nonhaz")),
    ],
    cats: [
      cat("fixe", ["fixe"], TEAL, "回收中心（固定）", "Recycling centre (fixed)", "リサイクルセンター（常設）", { parts: ["lu-waste-recycling-circle"] }),
      cat("mobile", ["mobile"], CYAN, "回收中心（巡迴）", "Recycling centre (mobile)", "リサイクルセンター（巡回）", { parts: ["lu-waste-recycling-circle"] }),
      idc("inert", AMBER, "惰性廢棄物掩埋場", "Inert waste landfill", "不活性廃棄物処分場", { parts: ["lu-waste-inert-circle"] }),
      idc("nonhaz", ORANGE, "一般廢棄物掩埋場", "Non-hazardous waste landfill", "一般廃棄物処分場", { parts: ["lu-waste-nonhaz-circle"], radius: 6 }),
      idc("old_dump", MAGENTA, "舊大型掩埋場（已封場）", "Former large landfill (closed)", "旧大規模処分場（閉鎖）", { parts: ["lu-waste-old-dumps-fill"] }),
    ],
    title: { props: ["name", "place"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設") },
    fields: [
      { prop: "place", label: l3("地點", "Locality", "所在地"), unlessSameAs: "name" },
      { prop: "year", label: l3("年", "Year", "年"), kind: "year" },
      { prop: "no", label: l3("編號", "Reference", "番号"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("環境署：回收中心 26、惰性廢棄物掩埋場 15、一般廢棄物掩埋場 1、舊大型掩埋場 29 面；經營者與門牌不輸出", "Environment Agency: 26 recycling centres, 15 inert landfills, 1 non-hazardous landfill and 29 former large landfills; operator and address omitted", "環境庁：リサイクルセンター 26・不活性処分場 15・一般処分場 1・旧大規模処分場 29 面。事業者と住所は出力しない")],
    popupNotes: [], sourceOrg: `${GP} — Administration de l'environnement`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, opacity: 0.7, loading: loading("廢棄物設施", "waste facilities", "廃棄物施設"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luWeatherStations", file: "lu_weather_stations.pmtiles", sourceId: "lu-weather-stations", srcMinzoom: 6, srcMaxzoom: 14, color: "#978fff", count: 34,
    parts: [point("lu-weather-stations-circle", "asta", 6, constGetter("asta"))],
    cats: one("asta", VIOLET, "ASTA 農業氣象站", "ASTA agrometeorological station", "ASTA 農業気象観測所"),
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [{ prop: "sid", label: l3("站號", "Station ID", "観測所番号"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("農業技術署（ASTA）農業氣象站 34 處；MeteoLux 機場站與即時觀測本輪未接", "ASTA agrometeorological stations: 34; MeteoLux airport station and live readings not connected yet", "ASTA 農業気象観測所 34。MeteoLux の空港観測とリアルタイム値は未接続")],
    popupNotes: [], sourceOrg: `${GP} — ASTA`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  },
  {
    key: "luIndustrialIed", file: "lu_industrial_ied.pmtiles", sourceId: "lu-industrial-ied", srcMinzoom: 7, srcMaxzoom: 14, color: "#ef4614", count: 55,
    parts: [point("lu-industrial-ied-circle", "ied", 7, constGetter("ied"))],
    cats: one("ied", ORANGE, "IED 工業排放許可設施", "IED-permitted installation", "IED 許可施設"),
    title: { props: ["operator"], fallback: l3("工業設施", "Industrial installation", "産業施設") },
    fields: [
      { prop: "activity", label: l3("活動（原文）", "Activity (source)", "活動（原文）") },
      { prop: "activity_code", label: l3("IED 附件一活動碼", "IED Annex I code", "IED 附属書 I コード"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [l3("環境署 IED（工業排放指令）許可設施 55 處：鋼鐵、燃燒、化學、廢棄物處理等", "Environment Agency: 55 installations permitted under the Industrial Emissions Directive (steel, combustion, chemicals, waste…)", "環境庁 IED（産業排出指令）許可施設 55：鉄鋼・燃焼・化学・廃棄物処理など")],
    popupNotes: [], sourceOrg: `${GP} — Administration de l'environnement`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("工業設施", "industrial installations", "産業施設"),
  },
  {
    key: "luVineyards", file: "lu_vineyards.pmtiles", sourceId: "lu-vineyards", srcMinzoom: 10, srcMaxzoom: 15, color: "#d749c7", count: 5_335,
    parts: [fill("lu-vineyards-fill", "parcels", 10, constGetter("vineyard"))],
    cats: one("vineyard", MAGENTA, "葡萄園地塊", "Vineyard parcel", "ぶどう畑区画"),
    title: { props: [], fallback: l3("葡萄園", "Vineyard", "ぶどう畑") },
    fields: [{ prop: "area", label: l3("面積（公畝，來源單位）", "Area (ares, source unit)", "面積（アール、出典単位）"), kind: "num" }, { prop: "flik", label: l3("地塊編號（FLIK）", "Parcel ID (FLIK)", "区画番号（FLIK）"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("葡萄酒研究所（IVV）葡萄園地塊 5,335 面，集中在 Mosel 河谷 15 個市鎮；z10 起", "Institut viti-vinicole (IVV) vineyard parcels: 5,335 in 15 Moselle valley communes; from z10", "ぶどう・ワイン研究所（IVV）ぶどう畑区画 5,335 面、Mosel 渓谷 15 コミューンに集中。z10 以上")],
    popupNotes: [], sourceOrg: `${GP} — Institut viti-vinicole (IVV)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("葡萄園", "vineyards", "ぶどう畑"),
  },
  // ───────── 自然保育 ─────────
  {
    key: "luPublicForests", file: "lu_public_forests.pmtiles", sourceId: "lu-public-forests", srcMinzoom: 7, srcMaxzoom: 14, color: "#0c9743", count: 197,
    parts: [fill("lu-public-forests-fill", "forests", 7, propGetter("category"))],
    cats: [
      cat("Commune", ["Commune"], GREEN, "市鎮有林", "Communal forest", "コミューン有林"),
      cat("Domaine", ["Domaine"], FOREST, "國有林", "State forest", "国有林"),
      cat("Etablissement public", ["Etablissement public"], TEAL, "公法人林", "Public-body forest", "公法人有林"),
    ],
    title: { props: ["name"], fallback: l3("公有林", "Public forest", "公有林") },
    fields: [{ prop: "area", label: l3("面積（公頃，來源值）", "Area (ha, source value)", "面積（ha、出典値）"), kind: "num", digits: 2 }, ...CM_FIELDS],
    legendNotes: [l3("自然與森林署（ANF）公有林 197 面", "Nature and Forest Agency (ANF) public forests: 197 polygons", "自然・森林庁（ANF）公有林 197 面")],
    popupNotes: [], sourceOrg: `${GP} — Administration de la nature et des forêts (ANF)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.5, loading: loading("公有林", "public forests", "公有林"),
  },
  {
    key: "luNatura2000", file: "lu_natura2000.pmtiles", sourceId: "lu-natura2000", srcMinzoom: 6, srcMaxzoom: 13, color: "#0c9743", count: 160,
    parts: [fill("lu-natura-habitats-fill", "habitats", 6, constGetter("habitats")), fill("lu-natura-birds-fill", "birds", 6, constGetter("birds"))],
    cats: [
      idc("habitats", GREEN, "棲地保護區（ZSC，Habitats 指令）", "Habitats Directive site (SAC)", "生息地指令の保護区（SAC）", { parts: ["lu-natura-habitats-fill"] }),
      idc("birds", CYAN, "鳥類保護區（ZPS，Birds 指令）", "Birds Directive site (SPA)", "鳥類指令の保護区（SPA）", { parts: ["lu-natura-birds-fill"] }),
    ],
    title: { props: ["site_name"], fallback: l3("Natura 2000", "Natura 2000", "Natura 2000") },
    fields: [{ prop: "site_code", label: l3("站點代碼", "Site code", "サイトコード"), kind: "code" }, { prop: "area_ha", label: l3("面積（公頃）", "Area (ha)", "面積（ha）"), kind: "num", digits: 1 }],
    legendNotes: [l3("環境部 Natura 2000：棲地保護區 49 處（116 面）、鳥類保護區 18 處（44 面），兩者有重疊", "Ministry of the Environment Natura 2000: 49 habitat sites (116 polygons) and 18 bird sites (44 polygons), overlapping", "環境省 Natura 2000：生息地 49 サイト（116 面）・鳥類 18 サイト（44 面）。重なりあり")],
    popupNotes: [], sourceOrg: `${GP} — Ministère de l'Environnement`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, opacity: 0.4, loading: loading("Natura 2000", "Natura 2000", "Natura 2000"),
  },
  {
    key: "luRamsar", file: "lu_ramsar.pmtiles", sourceId: "lu-ramsar", srcMinzoom: 6, srcMaxzoom: 13, color: "#00daff", count: 2,
    parts: [fill("lu-ramsar-fill", "sites", 6, constGetter("ramsar"))],
    cats: one("ramsar", CYAN, "Ramsar 國際重要濕地", "Ramsar wetland of international importance", "ラムサール条約湿地"),
    title: { props: ["name"], fallback: l3("Ramsar 濕地", "Ramsar site", "ラムサール条約湿地") },
    fields: [{ prop: "code", label: l3("Ramsar 編號", "Ramsar no.", "ラムサール番号"), kind: "code" }, { prop: "created", label: l3("登錄日", "Designated", "登録日") }],
    legendNotes: [l3("SIG-GR 大區域 Ramsar 濕地（2022）境內 2 處：Haute-Sûre 與 Our 河谷", "SIG-GR Greater Region Ramsar sites (2022): 2 in Luxembourg — Upper Sûre and Our valley", "SIG-GR 大地域のラムサール条約湿地（2022）国内 2：Haute-Sûre と Our 渓谷")],
    popupNotes: [], sourceOrg: `${GP} — SIG-GR (Grande Région)`, sourceUrl: GP_URL,
    license: CC_BY_L, fetchedAt: LU_FETCHED_AT, opacity: 0.6, loading: loading("Ramsar 濕地", "Ramsar sites", "ラムサール条約湿地"),
  },
  {
    key: "luEcoConnectivity", file: "lu_eco_connectivity.pmtiles", sourceId: "lu-eco-connectivity", srcMinzoom: 8, srcMaxzoom: 14, color: "#00b6a6", count: 1_337,
    parts: [line("lu-eco-connectivity-line", "links", 8, propGetter("target_type"), { lineWidth: { Kernlebensraum: [1.5, 3], Trittstein: [1.2, 2.4], Verbindungsstrecke: [1, 2], Restriktionsstrecke: [1, 2] } })],
    cats: [
      cat("Kernlebensraum", ["Kernlebensraum"], GREEN, "核心棲地", "Core habitat", "中核生息地"),
      cat("Trittstein", ["Trittstein"], TEAL, "踏腳石棲地", "Stepping stone", "飛び石生息地"),
      cat("Verbindungsstrecke", ["Verbindungsstrecke"], CYAN, "連通段", "Connecting stretch", "連結区間"),
      cat("Restriktionsstrecke", ["Restriktionsstrecke"], ORANGE, "受限段", "Restricted stretch", "制約区間"),
    ],
    title: { props: ["element_id"], fallback: l3("河川生態連通", "River connectivity element", "河川生態連結") },
    fields: [{ prop: "status", label: l3("現況（原文）", "Status (source)", "現況（原文）") }, ...CM_FIELDS],
    legendNotes: [l3("AGE 2021 河川生態連通概念的功能元素 1,337 段", "AGE 2021 river ecological connectivity concept: 1,337 functional elements", "AGE 2021 河川生態連結コンセプトの機能要素 1,337 区間")],
    popupNotes: [], sourceOrg: `${GP} — AGE`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("河川生態連通", "river connectivity", "河川生態連結"),
  },
  {
    key: "luRemarkableTrees", file: "lu_remarkable_trees.pmtiles", sourceId: "lu-remarkable-trees", srcMinzoom: 8, srcMaxzoom: 14, color: "#0c9743", count: 238,
    parts: [point("lu-remarkable-trees-circle", "trees", 8, constGetter("tree"))],
    cats: one("tree", GREEN, "受保護名木", "Protected remarkable tree", "保護名木"),
    title: { props: ["species"], fallback: l3("名木", "Remarkable tree", "名木") },
    fields: [{ prop: "interest", label: l3("價值（原文）", "Interest (source)", "価値（原文）") }, { prop: "commune", label: l3("市鎮（來源）", "Commune (source)", "コミューン（出典）"), unlessSameAs: "cm_name" }, ...CM_FIELDS],
    legendNotes: [l3("ANF 受保護名木 238 株，學名照來源", "ANF protected remarkable trees: 238; scientific names as published", "ANF 保護名木 238 本、学名は出典どおり")],
    popupNotes: [], sourceOrg: `${GP} — ANF`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("名木", "remarkable trees", "名木"),
  },
  // ───────── 觀光、生活、文化 ─────────
  {
    key: "luHikingTrails", file: "lu_hiking_trails.pmtiles", sourceId: "lu-hiking-trails", srcMinzoom: 8, srcMaxzoom: 14, color: "#ffa41b", count: 956,
    parts: [line("lu-hiking-trails-line", "trails", 8, constGetter("trail"), { lineWidth: { trail: [0.8, 1.8] } })],
    cats: one("trail", AMBER, "健行步道", "Hiking trail", "ハイキングコース"),
    title: { props: ["name", "feature_name"], fallback: l3("健行步道", "Hiking trail", "ハイキングコース") },
    fields: [{ prop: "feature_name", label: l3("路段", "Segment", "区間"), unlessSameAs: "name" }, ...CM_FIELDS],
    legendNotes: [l3("Géoportail 全國步道 956 條（含國家、地方、主題步道與連絡線）", "Géoportail national trail layer: 956 trails (national, local, thematic and access routes)", "Géoportail 全国の遊歩道 956 本（国・地方・テーマ別コースと連絡路）")],
    popupNotes: [], sourceOrg: `${GP} — Office national du tourisme`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("健行步道", "hiking trails", "ハイキングコース"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luTourism", file: "lu_tourism.pmtiles", sourceId: "lu-tourism", srcMinzoom: 8, srcMaxzoom: 14, color: "#00daff", count: 203,
    parts: [point("lu-tourism-camping-circle", "camping", 8, constGetter("camping")), point("lu-tourism-hotels-circle", "hotels", 8, constGetter("hotel")), point("lu-tourism-offices-circle", "tourist_offices", 8, constGetter("office"))],
    cats: [
      idc("camping", GREEN, "露營區", "Campsite", "キャンプ場", { parts: ["lu-tourism-camping-circle"] }),
      idc("hotel", VIOLET, "旅館", "Hotel", "ホテル", { parts: ["lu-tourism-hotels-circle"] }),
      idc("office", CYAN, "遊客服務中心", "Tourist information", "観光案内所", { parts: ["lu-tourism-offices-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("觀光設施", "Tourism facility", "観光施設") },
    fields: [{ prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" }, { prop: "city", label: l3("地點", "Locality", "所在地"), unlessSameAs: "cm_name" }, ...CM_FIELDS],
    legendNotes: [l3("Visit Luxembourg：露營區 59、旅館 110、遊客服務中心 34；email、電話、聯絡人、門牌不輸出", "Visit Luxembourg: 59 campsites, 110 hotels, 34 tourist offices; email, phone, contact name and street address omitted", "Visit Luxembourg：キャンプ場 59・ホテル 110・観光案内所 34。メール・電話・担当者・番地は出力しない")],
    popupNotes: [], sourceOrg: `${GP} — Luxembourg for Tourism`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("觀光設施", "tourism", "観光施設"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luCemeteries", file: "lu_cemeteries.pmtiles", sourceId: "lu-cemeteries", srcMinzoom: 8, srcMaxzoom: 14, color: "#94a3b8", count: 462,
    parts: [point("lu-cemeteries-osm-circle", "osm", 10, constGetter("osm"), { small: true }), point("lu-cemeteries-forest-circle", "forest", 8, constGetter("forest"))],
    cats: [
      idc("osm", "#cbd5e1", "墓園（OSM，z10 起）", "Cemetery (OSM, from z10)", "墓地（OSM、z10 以上）", { parts: ["lu-cemeteries-osm-circle"] }),
      idc("forest", GREEN, "森林墓園（ANF）", "Woodland burial site (ANF)", "樹木葬墓地（ANF）", { parts: ["lu-cemeteries-forest-circle"], radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("墓園", "Cemetery", "墓地") },
    fields: [{ prop: "religion", label: l3("宗教（OSM）", "Religion (OSM)", "宗教（OSM）"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("OpenStreetMap 墓園 427 處（面取代表點）＋ ANF 森林墓園 35 處", "OpenStreetMap cemeteries: 427 (polygons as points) + ANF woodland burial sites: 35", "OpenStreetMap 墓地 427（面は代表点）＋ ANF 樹木葬墓地 35")],
    popupNotes: [], sourceOrg: `${OSM_ORG}; ${GP} — ANF`, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: LU_FETCHED_AT, loading: loading("墓園", "cemeteries", "墓地"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "luPostalPoints", file: "lu_postal_points.pmtiles", sourceId: "lu-postal-points", srcMinzoom: 8, srcMaxzoom: 14, color: "#ffa41b", count: 200,
    parts: [point("lu-postal-points-circle", "counters", 8, constGetter("counter"))],
    cats: one("counter", AMBER, "有人員的郵政據點", "Staffed postal point", "有人の郵便窓口"),
    title: { props: ["cm_name"], fallback: l3("郵政據點", "Postal point", "郵便窓口") },
    fields: [{ prop: "operator_logo", label: l3("業者代碼", "Operator code", "事業者コード"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("ILR 郵政服務據點（有人員、可收發信件與包裹）200 處", "ILR staffed postal points (letters and parcels): 200", "ILR 有人郵便窓口（手紙・小包）200 か所")],
    popupNotes: [], sourceOrg: `${GP} — Institut Luxembourgeois de Régulation (ILR)`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("郵政據點", "postal points", "郵便窓口"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luMobileBaseStations", file: "lu_mobile_base_stations.pmtiles", sourceId: "lu-mobile-base-stations", srcMinzoom: 9, srcMaxzoom: 14, color: "#978fff", count: 1_312,
    parts: [point("lu-mobile-base-stations-circle", "stations", 9, constGetter("station"), { small: true })],
    cats: one("station", VIOLET, "行動通訊基地台", "Mobile base station", "携帯電話基地局"),
    title: { props: ["site"], fallback: l3("基地台", "Base station", "基地局") },
    fields: [{ prop: "permit_no", label: l3("許可編號", "Permit no.", "許可番号"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [l3("環境部電波地籍：核准的行動通訊基地台 1,312 處；地籍段號與地址不輸出；z9 起", "Ministry of the Environment radio cadastre: 1,312 permitted mobile base stations; cadastral parcel and address omitted; from z9", "環境省 電波台帳：許可済み携帯電話基地局 1,312。地籍番号と住所は出力しない。z9 以上")],
    popupNotes: [], sourceOrg: `${GP} — Ministère de l'Environnement (cadastre hertzien)`, sourceUrl: GP_URL,
    license: CC0_L, fetchedAt: LU_FETCHED_AT, loading: loading("基地台", "base stations", "基地局"),
  },
  {
    key: "luDrinkingFountains", file: "lu_drinking_fountains.pmtiles", sourceId: "lu-drinking-fountains", srcMinzoom: 9, srcMaxzoom: 14, color: "#00daff", count: 126,
    parts: [point("lu-drinking-fountains-circle", "fountains", 9, constGetter("fountain"))],
    cats: one("fountain", CYAN, "公共飲水台", "Public drinking fountain", "公共水飲み場"),
    title: { props: ["name"], fallback: l3("飲水台", "Drinking fountain", "水飲み場") },
    fields: [{ prop: "commune", label: l3("管理單位", "Managed by", "管理者") }, ...CM_FIELDS],
    legendNotes: [l3("Géoportail 公共飲水台 126 處（各市鎮自行登錄，涵蓋 41 個市鎮）", "Géoportail public drinking fountains: 126 (self-reported by 41 communes)", "Géoportail 公共水飲み場 126（41 コミューンが各自登録）")],
    popupNotes: [], sourceOrg: GP, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: LU_FETCHED_AT, loading: loading("飲水台", "drinking fountains", "水飲み場"), sourceNotes: [UNSTATED_NOTE],
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const luCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const LU_SPEC_BY_KEY: Readonly<Record<LuDataKey, LuLayerSpec>> = Object.fromEntries(LU_DATA_SPECS.map((s) => [s.key, s])) as Record<LuDataKey, LuLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 盧森堡各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const LU_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(LU_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: LU_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
