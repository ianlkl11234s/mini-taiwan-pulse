/**
 * 領土格原型：attributes.json 契約型別、載入、色階與 Mapbox 上色表達式。
 *
 * 契約（taipei-gis-analytics data/processed/analysis/tw_h3_grid/）：
 *   - 磚內每格屬性缺席＝未涵蓋／無資料；0＝確實是 0 → 上色一律先 `["has", key]`，絕不 coalesce 成 0。
 *   - 斷點全部從 attributes.json 的 stats[res] 讀，這裡不寫死任何資料數值；
 *     只有「比例 0–1」「分數 0–100」兩類依契約的值域線性切 5 階。
 */
import { CATEGORY_I18N } from "./cardTextTranslations";
import type { ExpressionSpecification } from "mapbox-gl";
import { withLoading } from "../lib/loadingRegistry";
import { STATISTICS_SEQUENTIAL_SCHEMES, statisticsVisualColors } from "../data/statisticsVisuals";
import { resampleRamp } from "../map/palettes";
import { categoricalColor, categoricalNeutral } from "../map/mapStyleScale";
import { ATTR_TEXT_I18N } from "./attrNoteTranslations";
import { TERRITORY_LOADING_LABEL } from "./territoryText";

// 資產換版（S3／R2 只寫不覆蓋）：20261230 只換鄉鎮屬性（電信人口改 2025-09），格子圖磚內容沒變所以沿用 20261215
export const TERRITORY_ATTRIBUTES_URL = "./geo/h3_territory/attributes_20261230.json";
export const TERRITORY_PMTILES_URL = "./geo/h3_territory/tw_h3_grid_20261215.pmtiles";
/** 鄉鎮／村里界面（圖層 town、village），鄉鎮屬性有變就換版 */
export const TERRITORY_ADMIN_PMTILES_URL = "./geo/h3_territory/tw_h3_admin_20261230.pmtiles";
export const TERRITORY_SOURCE_LAYER = "cells";
export const TERRITORY_RESOLUTIONS = [5, 6, 7, 8, 9] as const;
export type TerritoryRes = (typeof TERRITORY_RESOLUTIONS)[number];

/** 面板模式：格子（H3 res5–9，隨縮放換大小）／鄉鎮／村里（行政區面） */
export const TERRITORY_MODES = ["grid", "town", "village"] as const;
export type TerritoryMode = (typeof TERRITORY_MODES)[number];
/** 資料級別：格子 res（5–9）或行政區 "town"／"village"；attributes.json 的 levels／stats／level_notes 都用這個字串當鍵 */
export type TerritoryLevel = TerritoryRes | "town" | "village";
export const levelOf = (mode: TerritoryMode, res: TerritoryRes): TerritoryLevel => (mode === "grid" ? res : mode);
const ALL_LEVELS: readonly TerritoryLevel[] = [...TERRITORY_RESOLUTIONS, "town", "village"];

/** flag＝0／1 旗標（是／否，地圖兩色類別）；density＝每平方公里件數（原始量，整數分界） */
export type AttrKind = "count" | "length" | "ratio" | "median" | "mean" | "distance" | "village_value" | "town_value" | "category" | "score" | "weighted_sum" | "flag" | "density";

export interface AttrStats {
  non_null?: number;
  min?: number;
  max?: number;
  /** p10、p20、p50、p95… 有幾個用幾個 */
  [percentile: `p${number}`]: number | undefined;
}

/** 分數類的等級規則（attributes.json grades）：S≥90、A≥70、B≥40、C≥15、D≥0；原始值確實是 0＝none，分數 null＝未涵蓋 */
export interface AttrGrades {
  column: string;
  thresholds: Partial<Record<Grade, number>>;
  text?: Record<string, string>;
  rule?: string;
}

export interface TerritoryAttribute {
  key: string;
  label: string;
  tag: string;
  /** 大類（地形、資源、人口、產業、地價、生活機能、交通、應變…）；舊契約沒有時由 tag 推 */
  group?: string;
  kind: AttrKind;
  unit?: string;
  source?: string;
  /** 給人看的來源一句話（機關＋資料名＋時間）；有就用它，不再從 source 拆內部檔名 */
  source_label?: string;
  source_date?: string;
  /** "全台"、縣市陣列，或一句說明文字（例 DEM 範圍） */
  coverage?: string | string[];
  rollup?: string;
  min_res?: number;
  /** 有值的級別（"9"…"5"、"town"、"village"）；有就以它為準，沒有才退回 min_res */
  levels?: string[];
  formula?: string;
  note?: string;
  method?: string;
  /** 以級別為鍵的白話說明／算式；有對應級別就用它取代 note／formula */
  level_notes?: Record<string, string>;
  level_formula?: Record<string, string>;
  stats?: Partial<Record<string, AttrStats>>;
  /** 形狀契約未定：接受字串陣列或 { value|key, label?, count? } 物件陣列 */
  categories?: unknown;
  grades?: AttrGrades;
  /** 英日文介面用的屬性名與單位（TERR-3）；沒有就退回中文 label／unit */
  name_en?: string;
  name_ja?: string;
  unit_en?: string;
  unit_ja?: string;
  /** 說明文字（formula）的英日文 */
  formula_en?: string;
  formula_ja?: string;
  /**
   * "town"＝鄉鎮值（20261201 狀態大類）：格子與村里顯示所在鄉鎮的值。數值欄 kind＝town_value，
   * 分數、等級、類別、旗標維持原 kind，所以判斷鄉鎮值一律看這欄，不看 kind。
   */
  value_level?: string;
  /** 固定級距（n 個切點 → n+1 級；第一級 < breaks[0]、最後一級 ≥ breaks[n-1]）：有就不用分位數 */
  breaks?: number[];
  scale?: "sequential" | "diverging";
  /** 雙向色階的中心（語意分界） */
  center?: number;
  higher_is?: "better" | "worse" | "neutral";
  /** percent＝0–1 比例，顯示 ×100 加 %；number＝照原數字 */
  format?: "percent" | "number";
  /** 有 S–D 等級（true）；false／缺＝沒有等級，卡片不出等級格 */
  graded?: boolean | null;
  /** 有等級者的分數欄：[全台, 縣市內, 同類型] */
  score_keys?: string[];
}

export interface TerritoryAttributesFile {
  version?: string;
  generated_at?: string;
  cell_counts?: Record<string, number>;
  admin_counts?: Record<string, number>;
  /** 大類順序（含尚無資料的大類；面板只列有屬性的） */
  groups?: string[];
  /** 大類的英日文名（groups 仍是中文字串陣列） */
  group_names?: Record<string, { en?: string; ja?: string }>;
  attributes: TerritoryAttribute[];
}

let attributesPromise: Promise<TerritoryAttributesFile> | null = null;

export function loadTerritoryAttributes(): Promise<TerritoryAttributesFile> {
  if (!attributesPromise) {
    attributesPromise = withLoading(
      "territory-attributes",
      TERRITORY_LOADING_LABEL,
      fetch(TERRITORY_ATTRIBUTES_URL).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<TerritoryAttributesFile>;
      }),
    ).catch((err) => {
      attributesPromise = null; // 失敗可重試
      throw err;
    });
  }
  return attributesPromise;
}

// ── 大類（group）──────────────────────────────────────────────────
/** 契約 groups 的預設順序（attributes.json 有 groups 時以檔案為準）；面板只列「有屬性」的大類 */
export const GROUP_ORDER = ["地形", "資源", "人口", "產業", "地價", "生活機能", "交通", "應變", "災害", "觀光文化", "狀態"] as const;
/** 舊契約只有 tag：tag → 大類 */
const TAG_TO_GROUP: Record<string, string> = { 土地: "資源", 房價: "地價" };
export const groupOf = (a: Pick<TerritoryAttribute, "group" | "tag">): string => a.group ?? TAG_TO_GROUP[a.tag] ?? a.tag;

// ── 狀態大類（20261201）：五個主屬性，各帶輔助數字 ─────────────────────
/**
 * 主屬性 → 輔助數字（面板收在主屬性底下、卡片寫在主值下方，同組成型的「代表項＋細項」）。
 * 資料沒有主／輔的連結欄（月租金÷月所得也有 breaks），所以明確列表；scheme＝輔助數字分位數上色用的單色系。
 */
export const STATE_FAMILIES = [
  { key: "st_pop_growth", id: "population", scheme: "population", aux: ["st_natural_inc_permille", "st_social_inc_permille", "st_aging_index"] },
  { key: "st_pir_std", id: "housing", scheme: "housing", aux: ["st_rent_income_ratio", "st_income_median_kntd"] },
  { key: "st_jobs_ratio", id: "jobs", scheme: "labor", aux: ["st_prod_per_worker", "st_persons_engaged"] },
  { key: "st_shelter_indoor_per100", id: "shelter", scheme: "health", aux: ["st_shelter_outdoor_per100", "st_shelter_unlabeled_share", "st_shelter_n"] },
  { key: "st_power_ratio", id: "power", scheme: "utilities", aux: ["st_power_net", "st_power_gen", "st_power_cons", "st_power_loc_uncertain"] },
  // 20261214：老人照顧量能（無等級、不評好壞）與公共運輸服務（有等級；公車登錄偏少旗標只在卡片以一句提示顯示）
  { key: "st_care_beds_per100", id: "care", scheme: "environment", aux: ["st_care_beds_nbr_per100", "st_care_beds"] },
  { key: "st_transit_share", id: "transit", scheme: "transport", aux: ["st_transit_any_share", "st_transit_low_registry"] },
] as const;
export type StateFamilyId = (typeof STATE_FAMILIES)[number]["id"];
function STATE_FAMILIES_KEYS(): string[] { return STATE_FAMILIES.flatMap((f) => [f.key, ...f.aux]); }
/** 這個 key 屬於哪個狀態家族（主屬性或輔助數字）；不是狀態大類回 null */
export const stateFamilyOf = (key: string) => STATE_FAMILIES.find((f) => f.key === key || (f.aux as readonly string[]).includes(key)) ?? null;
export const isStateMain = (key: string) => STATE_FAMILIES.some((f) => f.key === key);
/** 電力家族在新竹市、嘉義市各區是全市合計÷全市用電（st_power_ratio_src＝city） */
const POWER_CITY_KEYS: ReadonlySet<string> = new Set(["st_power_ratio", "st_power_net", "st_power_gen", "st_power_cons"]);

/** 鄉鎮值：看 value_level，不看 kind（分數、等級、類別、旗標維持原 kind） */
export const isTownValue = (a: Pick<TerritoryAttribute, "value_level">): boolean => a.value_level === "town";
/**
 * 值旁的小標：town＝鄉鎮值（格子、村里卡；鄉鎮卡是本身的值不標）；city＝全市的值（電力在新竹市、嘉義市各區，三種卡都標）；null＝不標。
 */
export function townValueTag(a: Pick<TerritoryAttribute, "key" | "value_level">, mode: TerritoryMode, props: Record<string, unknown>): "town" | "city" | null {
  if (!isTownValue(a)) return null;
  if (POWER_CITY_KEYS.has(a.key) && props.st_power_ratio_src === "city") return "city";
  return mode === "town" ? null : "town";
}
/** 主屬性在該排名方式下的分數欄（score_keys：[全台, 縣市內, 同類型]）；沒有等級（graded 不是 true）回 null */
export function stateScoreField(a: Pick<TerritoryAttribute, "graded" | "score_keys">, scope: RankScope): string | null {
  if (a.graded !== true || !a.score_keys?.length) return null;
  const i = RANK_SCOPES.indexOf(scope);
  return a.score_keys[i] ?? null;
}

// ── 屬性性質：強度型／組成型／原始量 ─────────────────────────────────
/**
 * strength＝數值越高越強（六個分數標籤）：才有 S–D 等級、雷達軸、連續色階上色。
 * composition＝佔比、沒有高低（產業大類、森林農地水域、鄉鎮村里類型）：不給等級、不上雷達；地圖用「最多的那一類」上類別色。
 * raw＝數值原始量（高程、坡度、家數、站數、距離、面積比、密度…）：顯示原始值，不排名。
 * flag＝0／1 旗標（例：近十年崩塌面積擴大）：顯示「是／否」，地圖兩色類別。
 */
export type AttrNature = "strength" | "composition" | "raw" | "flag";

const BIZ_DIV_KEYS = "ABCDEFGHIJKLMNOPQRS".split("").map((c) => `biz_div_${c}`);
/** 每個（列在面板上的）屬性屬於哪一種：明確列表，新屬性要在這裡登記（測試鎖住） */
export const ATTR_NATURE: Readonly<Record<string, AttrNature>> = {
  score_response: "strength",
  score_wealth: "strength",
  score_convenience: "strength",
  score_prosperity: "strength",
  score_tourism: "strength",
  score_stability: "strength",
  forest_ratio: "composition",
  farm_ratio: "composition",
  lake_ratio: "composition",
  biz_top_div: "composition",
  spec_div: "composition",
  unit_type: "composition",
  ...Object.fromEntries(BIZ_DIV_KEYS.map((k) => [k, "composition" as const])),
  station_count: "raw",
  rail_len_m: "raw",
  company_count: "raw",
  sale_unit_price_median: "raw",
  sale_count: "raw",
  school_count: "raw",
  medical_count: "raw",
  cvs_count: "raw",
  fire_dist_m: "raw",
  police_dist_m: "raw",
  aed_dist_m: "raw",
  er_hospital_dist_m: "raw",
  ghsl_pop_2020: "raw",
  reg_pop: "raw",
  vil_pop_density: "raw",
  vil_elderly_ratio: "raw",
  elev_mean_m: "raw",
  slope_mean_deg: "raw",
  conv_access: "raw",
  prosper_access: "raw",
  spec_lq: "raw",
  spec_n: "raw",
  // 20261130 第一批新類別
  tour_attraction_count: "raw",
  tour_heritage_count: "raw",
  tour_lodging_count: "raw",
  tour_camp_count: "raw",
  temple_count: "raw",
  church_count: "raw",
  tour_access: "raw",
  landslide_hist_ratio: "raw",
  landslide_114_ratio: "raw",
  debris_flow_ratio: "raw",
  flood650_ratio: "raw",
  flood350_ratio: "raw",
  fish_ratio: "raw",
  protected_ratio: "raw",
  accident_count: "raw",
  accident_per_km2: "raw",
  fin_count: "raw",
  fin_access: "raw",
  edu_count: "raw",
  edu_access: "raw",
  factory_count: "raw",
  factory_access: "raw",
  landslide_growing: "flag",
  // 20261214 交通：公共運輸班次等級（格心類別，只有 res9、res8）
  transit_level: "raw",
  // 20261215 鄉鎮值（只有鄉鎮層級）：數字與類別都是原始量，不排名（排名只在鄉鎮檔案）
  ...Object.fromEntries(
    ["commute_out", "unused_housing", "gfr", "solo_hh", "kwh_hh", "crop_top", "crop_top_share", "debris_red", "night_vs_reg", "weekend_ratio", "smr", "complaint_top", "complaint_top_share"]
      .map((k) => [k, "raw" as AttrNature]),
  ),
  // 20261201 狀態大類：主屬性與輔助數字都是原始量（主屬性用固定級距上色，有等級者另讀 score_keys），位置未確認是旗標
  ...Object.fromEntries(
    STATE_FAMILIES_KEYS().map((k) => [k, (k === "st_power_loc_uncertain" || k === "st_transit_low_registry" ? "flag" : "raw") as AttrNature]),
  ),
};

/** 不是屬性、是其他欄位的說明（例：房價中位數取自哪個解析度、狀態大類的來源層級），面板與卡片不列；卡片另寫成小字 */
export const META_KEYS: ReadonlySet<string> = new Set(["sale_median_src_res", "unit_type_src", "st_pir_price_src", "st_rent_src", "st_power_ratio_src"]);
/**
 * 面板／卡片列不列：排名變體（_cty、_typ）、等級欄（_grade）與說明欄由主屬性代表；
 * 狀態大類的排名分數（st_*_score）由主屬性的等級列代表（分數 key 不是 score_ 開頭）。
 */
export const isListed = (a: { key: string }): boolean => !META_KEYS.has(a.key) && !/(_cty|_typ|_grade|_score)$/.test(a.key);

export function natureOf(a: Pick<TerritoryAttribute, "key" | "kind">): AttrNature {
  if (a.key === RESOURCE_COMPOSITION_KEY) return "composition";
  return ATTR_NATURE[baseScoreKey(a.key)] ?? (a.kind === "score" ? "strength" : a.kind === "flag" ? "flag" : "raw");
}

// ── 組成型 ────────────────────────────────────────────────────────
/** 資源組成（森林、農地、水域取最大）沒有現成欄位：前端用表達式算，key 是虛擬的 */
export const RESOURCE_COMPOSITION_KEY = "comp:resource";
export const RESOURCE_PARTS = ["forest_ratio", "farm_ratio", "lake_ratio"] as const;
export const RESOURCE_NONE = "none";
/** 組成型在面板上的代表項（點了地圖依「最多的那一類」上色）與它的組成細項 */
export const COMPOSITIONS: readonly { key: string; group: string; parts: readonly string[] }[] = [
  { key: "biz_top_div", group: "產業", parts: BIZ_DIV_KEYS },
  { key: RESOURCE_COMPOSITION_KEY, group: "資源", parts: RESOURCE_PARTS },
  { key: "unit_type", group: "人口", parts: [] },
];
export const compositionOfPart = (key: string) => COMPOSITIONS.find((c) => c.parts.includes(key)) ?? null;
/** 面板上掛在哪個代表項底下：組成細項 → 組成代表項；狀態輔助數字 → 狀態主屬性 */
const parentOf = (key: string): string | null => compositionOfPart(key)?.key ?? STATE_FAMILIES.find((f) => (f.aux as readonly string[]).includes(key))?.key ?? null;
/** 產業組成的「沒有」：該格公司數 0（biz_top_div 缺席但 company_count 有值） */
const INDUSTRY_COUNT_KEY = "company_count";

/**
 * 產業組成的地圖有兩種上色（站主 2026-11-28：兩種都做來比，預設特產）：
 *   spec＝特產（spec_div：≥5 家且 LQ>1 的最高者；null＝沒有特產）、top＝最多的一類（biz_top_div）。
 * 面板上仍是「產業組成」一列（代表項 biz_top_div），底下切換；spec_div 本身不另列。
 */
export type IndustryView = "spec" | "top";
export const INDUSTRY_VIEWS: readonly IndustryView[] = ["spec", "top"];
export const INDUSTRY_TOP_KEY = "biz_top_div";
export const INDUSTRY_SPEC_KEY = "spec_div";
/** 特產的倍數與家數：卡片併成一句「特產：…」，不再各列一行 */
export const SPEC_DETAIL_KEYS: readonly string[] = ["spec_lq", "spec_n"];
/** 面板主清單不列的組成「另一種看法」（由代表項底下的切換決定） */
const COMPOSITION_ALT_VIEWS: ReadonlySet<string> = new Set([INDUSTRY_SPEC_KEY]);

/**
 * 補上虛擬的資源組成屬性（沿用森林面積比的級別、涵蓋、來源）。
 * names：顯示名與三類名稱（介面語系，由呼叫端給）。
 */
export function withCompositionAttrs(
  list: readonly TerritoryAttribute[],
  names: { resource: string; forest: string; farm: string; lake: string },
): TerritoryAttribute[] {
  const forest = list.find((a) => a.key === "forest_ratio");
  if (!forest || list.some((a) => a.key === RESOURCE_COMPOSITION_KEY)) return [...list];
  const resource: TerritoryAttribute = {
    key: RESOURCE_COMPOSITION_KEY, label: names.resource, tag: forest.tag, group: groupOf(forest), kind: "category",
    levels: forest.levels, min_res: forest.min_res, coverage: forest.coverage,
    categories: [{ value: "forest_ratio", label: names.forest }, { value: "farm_ratio", label: names.farm }, { value: "lake_ratio", label: names.lake }],
  };
  const out = [...list];
  out.splice(out.indexOf(forest), 0, resource);
  return out;
}

/**
 * 產業上色：19 個行業大類（A–S）併成 8 組，每組一個類別色（站主 2026-11-29 選乙）。
 * 類別色盤只有 8 色（mapStyleScale C-5），併組後不再有「其他」；灰色只留給「沒有」與斜線「未涵蓋」。
 * 兩種地圖（特產／最多的一類）、圖例、卡片比例條都用同一套組色；卡片文字仍寫精確大類。
 */
export const INDUSTRY_GROUPS = [
  { id: "primary", codes: ["A", "B"] },          // 農林漁牧礦
  { id: "manufacturing", codes: ["C"] },        // 製造
  { id: "utilities", codes: ["D", "E"] },       // 能源與水務
  { id: "construction", codes: ["F", "L"] },    // 營建與不動產
  { id: "commerce", codes: ["G", "H"] },        // 商業
  { id: "leisure", codes: ["I", "R"] },         // 觀光休閒
  { id: "knowledge", codes: ["J", "K", "M", "N"] }, // 知識服務
  { id: "public", codes: ["O", "P", "Q", "S"] },    // 公共與社福
] as const;
export type IndustryGroupId = (typeof INDUSTRY_GROUPS)[number]["id"];
const INDUSTRY_GROUP_INDEX: ReadonlyMap<string, number> = new Map(INDUSTRY_GROUPS.flatMap((g, i) => g.codes.map((c) => [c, i] as const)));
/** 大類代碼（A–S）→ 所屬組；不在 19 類內回 null */
export const industryGroupOf = (code: string): IndustryGroupId | null => {
  const i = INDUSTRY_GROUP_INDEX.get(code);
  return i === undefined ? null : INDUSTRY_GROUPS[i]!.id;
};
/** 公共運輸班次等級（格心類別，res9／8）：hi 班次夠多、lo 班次較少、none 附近沒有站、unk 班表不全（未涵蓋，畫斜線，不當 none） */
export const TRANSIT_LEVEL_KEY = "transit_level";
export const TRANSIT_LEVELS = ["hi", "lo", "none", "unk"] as const;
export type TransitLevel = (typeof TRANSIT_LEVELS)[number];
export const TRANSIT_UNKNOWN = "unk";
const isIndustryAttr = (key: string) => key === INDUSTRY_TOP_KEY || key === INDUSTRY_SPEC_KEY;

// ── 色系 ──────────────────────────────────────────────────────────
// 單色系 5 階（ColorBrewer），沿用統計圖層已調好暗底版的 STATISTICS_SEQUENTIAL_SCHEMES，不另造色號（spec §3.16 資料色）。
type SchemeId = keyof typeof STATISTICS_SEQUENTIAL_SCHEMES;

const SCORE_SCHEME: Record<string, SchemeId> = {
  score_response: "health", // 綠：救得到
  score_wealth: "housing", // 橘金：財力
  score_convenience: "education", // 紫：便利
  score_prosperity: "utilities", // 青藍：繁榮
  score_tourism: "population", // 洋紅：觀光
  score_stability: "agriculture", // 黃綠：土地安穩
};

// ── 排名方式（全台／縣市內／同類型）──────────────────────────────────
export type RankScope = "nation" | "county" | "type";
export const RANK_SCOPES: readonly RankScope[] = ["nation", "county", "type"];
const SCOPE_SUFFIX: Record<RankScope, string> = { nation: "", county: "_cty", type: "_typ" };
/** 「同類型」只有鄉鎮、村里級有（依 unit_type 互比） */
export const scopeAvailable = (scope: RankScope, mode: TerritoryMode) => scope !== "type" || mode !== "grid";
export const baseScoreKey = (key: string) => key.replace(/_(cty|typ)$/, "");
export const isScoreKey = (key: string) => baseScoreKey(key) in SCORE_SCHEME;
/**
 * 六個分數標籤，順序＝雷達軸順序（順時針，相鄰語意相近）：
 * 應變（救得到）→ 便利（生活服務）→ 繁榮（公司）→ 財力（房價）→ 觀光（景點）→ 土地安穩（災害潛勢）→ 回到應變（都和安全有關）
 */
export const SCORE_KEYS = ["score_response", "score_convenience", "score_prosperity", "score_wealth", "score_tourism", "score_stability"] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];
/** 標籤分數在該排名方式下的磚內欄名（縣市內＝score_*_cty、同類型＝score_*_typ） */
export const scoreFieldFor = (key: string, scope: RankScope) => isScoreKey(key) ? `${baseScoreKey(key)}${SCOPE_SUFFIX[scope]}` : key;
/** 分數欄對應的等級欄（attributes.json grades.column 的命名規則：<分數欄>_grade） */
export const gradeFieldFor = (scoreField: string) => `${scoreField}_grade`;

// ── 等級 ──────────────────────────────────────────────────────────
export const GRADES = ["S", "A", "B", "C", "D"] as const;
export type Grade = (typeof GRADES)[number];
const DEFAULT_THRESHOLDS: Record<Grade, number> = { S: 90, A: 70, B: 40, C: 15, D: 0 };
export function gradeThresholds(attr?: Pick<TerritoryAttribute, "grades"> | null): Record<Grade, number> {
  return { ...DEFAULT_THRESHOLDS, ...(attr?.grades?.thresholds ?? {}) } as Record<Grade, number>;
}
/** 由低到高的分界（D|C|B|A|S）：step 表達式與圖例共用 */
export const gradeBreaks = (th: Record<Grade, number>) => [th.C, th.B, th.A, th.S];
export function gradeOfScore(score: number, th: Record<Grade, number>): Grade {
  return score >= th.S ? "S" : score >= th.A ? "A" : score >= th.B ? "B" : score >= th.C ? "C" : "D";
}

/** 一格（或鄉鎮、村里）在某分數欄的等級狀態：有分數＝S–D；分數缺席但等級欄寫 none＝沒有（原始值 0）；兩者都缺＝未涵蓋 */
export type GradeState =
  | { state: "grade"; grade: Grade; score: number }
  | { state: "none" }
  | { state: "uncovered" };
export function gradeStateOf(props: Record<string, unknown>, scoreField: string, th: Record<Grade, number> = DEFAULT_THRESHOLDS): GradeState {
  const raw = props[scoreField];
  const score = raw === undefined || raw === null || raw === "" ? NaN : Number(raw);
  const g = props[gradeFieldFor(scoreField)];
  if (Number.isFinite(score)) {
    const grade = (GRADES as readonly string[]).includes(String(g)) ? (String(g) as Grade) : gradeOfScore(score, th);
    return { state: "grade", grade, score };
  }
  return g === "none" ? { state: "none" } : { state: "uncovered" };
}

/** 財力與房價中位數：格子級本格成交不足時往上借值（sale_median_src_res 比本格 res 小），卡片要加小標並寫出借自哪一級；鄉鎮、村里不借 */
const NEIGHBOUR_FILLED_KEYS: ReadonlySet<string> = new Set(["score_wealth", "score_wealth_cty", "sale_unit_price_median"]);
export function borrowedFromRes(props: Record<string, unknown>, key: string): number | null {
  const res = Number(props.res);
  const src = Number(props.sale_median_src_res);
  if (!NEIGHBOUR_FILLED_KEYS.has(key) || !Number.isFinite(res) || !Number.isFinite(src) || props[key] === undefined || props[key] === null) return null;
  return src < res ? src : null;
}
export const isNeighbourFilled = (props: Record<string, unknown>, key: string): boolean => borrowedFromRes(props, key) !== null;

/** 目前上色的屬性：標籤分數依排名方式換成 *_cty／*_typ 欄（attributes.json 有就用它，沒有就沿用全台那筆的說明）、標題加後綴 */
export function resolveActiveAttr(
  list: readonly TerritoryAttribute[], activeKey: string | null, scope: RankScope, scopeSuffix: string | ((scope: RankScope) => string),
  /** 標籤分數的顯示名（介面語系）；省略＝用 attributes.json 的 label */
  scoreLabel?: string,
): TerritoryAttribute | null {
  if (!activeKey) return null;
  const found = list.find((a) => a.key === activeKey) ?? null;
  const base = found && scoreLabel ? { ...found, label: scoreLabel } : found;
  const field = scoreFieldFor(activeKey, scope);
  if (!base || field === activeKey) return base;
  const variant = list.find((a) => a.key === field);
  const suffix = typeof scopeSuffix === "function" ? scopeSuffix(scope) : scopeSuffix;
  return { ...(variant ?? base), key: field, label: `${base.label}${suffix}`, grades: variant?.grades ?? base.grades };
}

/** 產業組成列被選中時，地圖實際上色的欄位：特產看法且有 spec_div 才換，否則維持最多的一類 */
export function industryViewAttr(list: readonly TerritoryAttribute[], activeKey: string | null, view: IndustryView): string | null {
  if (activeKey !== INDUSTRY_TOP_KEY || view !== "spec") return activeKey;
  return list.some((a) => a.key === INDUSTRY_SPEC_KEY) ? INDUSTRY_SPEC_KEY : activeKey;
}

const GROUP_SCHEME: Record<string, SchemeId> = {
  交通: "transport",
  生活機能: "education",
  應變: "health",
  地價: "housing",
  產業: "livestock",
  資源: "agriculture",
  人口: "population",
  地形: "forestry",
  災害: "security", // 紅：比例越高潛勢越大
  觀光文化: "environment",
  狀態: "labor",
};

function schemeOf(attr: { key: string; tag: string; group?: string }) {
  return STATISTICS_SEQUENTIAL_SCHEMES[SCORE_SCHEME[baseScoreKey(attr.key)] ?? stateFamilyOf(attr.key)?.scheme ?? GROUP_SCHEME[groupOf(attr)] ?? "fallback"];
}

export function rampFor(attr: TerritoryAttribute, isDark: boolean): readonly string[] {
  const scheme = schemeOf(attr);
  return isDark ? scheme.darkColors : shiftDeeper(scheme.colors);
}

/** 淡色底圖：最淺階（近白）和淡底圖對比太弱 → 五階各往下一階移 LIGHT_SHIFT（同一組色號內插，不另造色），最淺仍明顯淺於中間階 */
const LIGHT_SHIFT = 0.35;
function shiftDeeper(colors: readonly string[]): string[] {
  return colors.map((c, i) => mixHex(c, colors[Math.min(i + 1, colors.length - 1)]!, i < colors.length - 1 ? LIGHT_SHIFT : 0));
}
function mixHex(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, k) => Math.round(v + (y[k]! - v) * t).toString(16).padStart(2, "0")).join("");
}

/** 選中按鈕／能力條用的代表色（色階第 4 階，夠飽和又不沉進底圖） */
export function accentFor(attr: { key: string; tag: string; group?: string }, isDark: boolean): string {
  const scheme = schemeOf(attr);
  const colors: readonly string[] = isDark ? scheme.darkColors : scheme.colors;
  return colors[Math.min(3, colors.length - 1)]!;
}

/** 等級色（D→S 由淺到深，同地圖色階）；徽章與雷達點用 */
export function gradeColor(scoreKey: string, grade: Grade, isDark: boolean): string {
  const ramp = rampFor({ key: baseScoreKey(scoreKey), label: "", tag: "標籤", kind: "score" }, isDark);
  return ramp[GRADES.length - 1 - GRADES.indexOf(grade)]!;
}

/** 灰格底（未上色、或該格沒有該屬性＝未涵蓋）：深淺底圖各一組，細邊＋低透明度 */
export const GRID_BASE = {
  dark: { fill: "#9ca3af", fillOpacity: 0.07, line: "#9ca3af", lineOpacity: 0.28 },
  light: { fill: "#6b7280", fillOpacity: 0.06, line: "#4b5563", lineOpacity: 0.3 },
} as const;
export const gridBase = (isDark: boolean) => (isDark ? GRID_BASE.dark : GRID_BASE.light);
/** 「沒有」（原始值確實是 0：3 公里內沒有設施、1 公里內沒有公司、沒有登記公司）：實心灰，和未涵蓋的斜線、未上色的淡灰底分開 */
export const NONE_FILL = { dark: "#525a66", light: "#a3aab5" } as const;
export const noneFill = (isDark: boolean) => (isDark ? NONE_FILL.dark : NONE_FILL.light);

// ── 斷點 ──────────────────────────────────────────────────────────

export type ColorScale =
  | {
    type: "steps"; colors: string[]; breaksByRes: Partial<Record<TerritoryLevel, number[]>>;
    /** 該級別（格子 res 或 town／village）是「0 一階＋非零值對數分級」（零值極多、分位數全是 0 時） */
    zeroSplitRes: TerritoryLevel[];
    /** 固定級距（attributes.json breaks，各級同一組）：colors 長度剛好 breaks+1；diverging 有 center */
    fixed?: { diverging: boolean; center?: number };
  }
  /** 強度型：依 grades.thresholds 切 S–D 五級（colors 由 D 到 S） */
  | { type: "grades"; colors: string[]; breaks: number[] }
  | {
      type: "categories"; entries: { value: string; label: string; color: string }[]; otherColor: string;
      /** 產業：19 類併成 8 組上色時，圖例改列組（entries 仍是 19 類各自的組色，給地圖與卡片用） */
      groups?: { id: IndustryGroupId; color: string }[];
    };

function percentileEntries(stats: AttrStats): [number, number][] {
  return Object.entries(stats)
    .filter(([k, v]) => /^p\d+$/.test(k) && typeof v === "number" && Number.isFinite(v))
    .map(([k, v]) => [Number(k.slice(1)), v as number] as [number, number])
    .sort((a, b) => a[0] - b[0]);
}

/** 嚴格遞增（step 表達式要求）：重複或倒退的斷點丟掉，級數跟著變少 */
function strictlyAscending(values: number[]): number[] {
  const out: number[] = [];
  for (const v of values) if (Number.isFinite(v) && (out.length === 0 || v > out[out.length - 1]!)) out.push(v);
  return out;
}

/** 好讀的分界：取兩位有效數字（1,234→1,200、0.374→0.37），圖例與地圖用同一組 */
export function niceBreak(v: number): number {
  if (v === 0 || !Number.isFinite(v)) return v;
  return Number(v.toPrecision(2));
}

/**
 * 分位數斷點（個數／長度／距離／中位數／村里值）。
 * 理想：stats 有 p20/p40/p60/p80 → 直接用。契約目前只保證 min/p50/p95/max →
 * 退而用 [min~p50 中點, p50, p50~p95 中點, p95]（皆由 stats 推得，不寫死數值）。
 */
export function quantileBreaks(stats: AttrStats | undefined, kind?: AttrKind): number[] {
  if (!stats) return [];
  // 密度（每 km² 件數）用整數分界：0.84 → 1、3.3 → 3（小於 0.5 的分界四捨五入成 0，由 insideRange 丟掉）
  const nice = (v: number) => (kind === "density" ? Math.round(niceBreak(v)) : niceBreak(v));
  return insideRange(strictlyAscending(rawQuantileBreaks(stats).map(nice)), stats.min, stats.max);
}

/** 零值極多時第一個斷點（「>0」）；個數類直接用 1 */
export const ZERO_SPLIT_EPS = 1e-9;

/**
 * 零值極多（p20…p80 全是 0）時分位數切不出級距：改成「0 一階＋非零值依對數分 4 階」。
 * 非零下界：個數類 1、其他連續值 max/1000；上界 max。全部由 stats 推得。
 */
export function zeroSplitBreaks(stats: AttrStats | undefined, kind: AttrKind): number[] | null {
  if (!stats || stats.min !== 0 || !(typeof stats.max === "number" && stats.max > 0)) return null;
  if (quantileBreaks(stats, kind).length >= 2) return null;
  const max = stats.max;
  const integer = kind === "count" || kind === "density";
  const lo = integer ? 1 : max / 1000;
  if (lo >= max) return integer ? [] : null;
  const geo = [1, 2, 3].map((i) => lo * (max / lo) ** (i / 4)).map((v) => (integer ? Math.ceil(v) : Number(v.toPrecision(2))));
  return strictlyAscending([integer ? 1 : ZERO_SPLIT_EPS, ...geo]).filter((b) => b < max);
}

/**
 * 斷點等於最小值（零值很多時 min＝p50＝0 常見）會讓「確實是 0」的格子跳過最淺一階、圖例印出「0 0 …」；
 * 等於最大值同理。只留 min < b < max 的斷點。
 */
function insideRange(breaks: number[], min: number | undefined, max: number | undefined): number[] {
  return breaks.filter((b) => (min === undefined || b > min) && (max === undefined || b < max));
}

function rawQuantileBreaks(stats: AttrStats): number[] {
  const ps = percentileEntries(stats);
  const wanted = [20, 40, 60, 80];
  const exact = wanted.map((p) => ps.find(([q]) => q === p)?.[1]);
  if (exact.every((v) => v !== undefined)) return strictlyAscending(exact as number[]);
  const p50 = ps.find(([q]) => q === 50)?.[1];
  const p95 = ps.find(([q]) => q === 95)?.[1];
  const min = stats.min;
  if (p50 === undefined || p95 === undefined || min === undefined) return strictlyAscending(ps.map(([, v]) => v));
  return strictlyAscending([(min + p50) / 2, p50, (p50 + p95) / 2, p95]);
}

const LINEAR_5 = (lo: number, hi: number) => [1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 5);

/** 類別的計數級別：格子模式各 res 共用一組顏色（加總格子各級），鄉鎮／村里用該級 */
export type CategoryLevel = TerritoryLevel | "grid";
const GRID_LEVEL_KEYS = TERRITORY_RESOLUTIONS.map(String);

export function normaliseCategories(raw: unknown, level: CategoryLevel = "grid"): { value: string; label: string; count: number }[] {
  if (!Array.isArray(raw)) return [];
  const out: { value: string; label: string; count: number }[] = [];
  for (const item of raw) {
    if (typeof item === "string" || typeof item === "number") out.push({ value: String(item), label: String(item), count: 0 });
    else if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      const value = o.value ?? o.key ?? o.code ?? o.label;
      if (value === undefined || value === null) continue;
      // count 可能是數字或 {"9":n,…,"town":n}：物件依目前級別取（格子模式加總各 res）
      const rawCount = o.count ?? o.n ?? 0;
      let count: number;
      if (rawCount && typeof rawCount === "object") {
        const byLevel = rawCount as Record<string, unknown>;
        count = level === "grid"
          ? GRID_LEVEL_KEYS.reduce((n, k) => n + (Number(byLevel[k]) || 0), 0)
          : Number(byLevel[String(level)] ?? 0);
      } else count = Number(rawCount);
      out.push({ value: String(value), label: String(o.label ?? o.name ?? value).replace(/^[A-Za-z]+：/, ""), count: Number.isFinite(count) ? count : 0 });
    }
  }
  // 有 count 就由多到少排，取前 8 色；沒 count 保留檔案順序
  return out.some((c) => c.count > 0) ? [...out].sort((a, b) => b.count - a.count) : out;
}

const MAX_CATEGORY_COLORS = 8;

/** 旗標的兩類（1＝是、0＝否）：是＝暖色（類別色第 2 色）、否＝冷色（第 1 色）；標籤由介面給（圖例、卡片） */
export const FLAG_VALUES = ["1", "0"] as const;

export function buildColorScale(attr: TerritoryAttribute, isDark: boolean, level: CategoryLevel = "grid"): ColorScale {
  if (attr.kind === "flag") {
    return {
      type: "categories",
      entries: [{ value: "1", label: "1", color: categoricalColor(1, isDark) }, { value: "0", label: "0", color: categoricalColor(0, isDark) }],
      otherColor: categoricalNeutral(isDark),
    };
  }
  if (attr.key === TRANSIT_LEVEL_KEY) {
    // 固定順序與色：hi／lo 類別色、none 實心灰（附近真的沒有站）；unk 不上色（斜線＝未涵蓋）
    return {
      type: "categories",
      entries: [
        { value: "hi", label: "hi", color: categoricalColor(0, isDark) },
        { value: "lo", label: "lo", color: categoricalColor(1, isDark) },
        { value: "none", label: "none", color: noneFill(isDark) },
      ],
      otherColor: categoricalNeutral(isDark),
    };
  }
  if (attr.kind === "category" && isIndustryAttr(attr.key)) {
    const labels = new Map(normaliseCategories(attr.categories, level).map((c) => [c.value, c.label] as const));
    return {
      type: "categories",
      entries: INDUSTRY_GROUPS.flatMap((g, i) => g.codes.map((code) => ({ value: code, label: labels.get(code) ?? code, color: categoricalColor(i, isDark) }))),
      otherColor: categoricalNeutral(isDark),
      groups: INDUSTRY_GROUPS.map((g, i) => ({ id: g.id, color: categoricalColor(i, isDark) })),
    };
  }
  if (attr.kind === "category") {
    const labels = new Map(normaliseCategories(attr.categories, level).map((c) => [c.value, c.label] as const));
    const cats = normaliseCategories(attr.categories, level)
      .filter((c, _, all) => all.every((x) => x.count === 0) || c.count > 0).slice(0, MAX_CATEGORY_COLORS)
      .map((c) => ({ ...c, label: labels.get(c.value) ?? c.label }));
    return {
      type: "categories",
      entries: cats.map((c, i) => ({ value: c.value, label: c.label, color: categoricalColor(i, isDark) })),
      otherColor: categoricalNeutral(isDark),
    };
  }
  if (attr.breaks && attr.breaks.length > 0 && attr.kind !== "score") return fixedBreaksScale(attr, attr.breaks, isDark);
  const colors = [...rampFor(attr, isDark)];
  if (natureOf(attr) === "strength") return { type: "grades", colors, breaks: gradeBreaks(gradeThresholds(attr)) };
  const breaksByRes: Partial<Record<TerritoryLevel, number[]>> = {};
  const zeroSplitRes: TerritoryLevel[] = [];
  for (const res of ALL_LEVELS) {
    if (linearFraction(attr)) breaksByRes[res] = LINEAR_5(0, 1);
    else if (attr.kind === "score") breaksByRes[res] = LINEAR_5(0, 100);
    else {
      const stats = attr.stats?.[String(res)];
      if (!stats) continue;
      const zero = zeroSplitBreaks(stats, attr.kind);
      if (zero) { breaksByRes[res] = zero; zeroSplitRes.push(res); }
      else breaksByRes[res] = quantileBreaks(stats, attr.kind);
    }
  }
  return { type: "steps", colors, breaksByRes, zeroSplitRes };
}

/**
 * 固定級距（狀態大類主屬性、月租金÷月所得）：不用分位數，各級同一組切點；色數剛好 breaks+1（step 表達式、固定格子逐格上色、圖例三處共用）。
 *   sequential：該屬性的單色系重新取樣成 n+1 階。
 *   diverging：PuOr（棕橘＝低於中心、紫＝高於中心，同統計圖層雙向規則），依 center 拆兩半各自取樣，
 *     中心兩側級數不對稱（在地工作量 3｜2、發電÷用電 4｜3）也不偏；跨過中心的那一級（人口增減 −3%～+3%）取兩側最淺色的中間。
 */
function fixedBreaksScale(attr: TerritoryAttribute, rawBreaks: readonly number[], isDark: boolean): ColorScale {
  const breaks = strictlyAscending([...rawBreaks]);
  const n = breaks.length + 1;
  const diverging = attr.scale === "diverging" && typeof attr.center === "number";
  let colors: string[];
  if (diverging) {
    const center = attr.center!;
    // 取 6 色 PuOr（對稱切點 → 原樣回傳）：[棕深, 棕, 棕淺, 紫淺, 紫, 紫深]
    const puor = statisticsVisualColors("", "", [-2, -1, 0, 1, 2], "diverging", { isDark });
    const low = puor.slice(0, 3);
    const high = puor.slice(3);
    // 第 i 級的範圍：[breaks[i-1], breaks[i])
    const lowCount = breaks.filter((b) => b <= center).length; // 上界 ≤ center 的級數
    const highCount = breaks.filter((b) => b >= center).length; // 下界 ≥ center 的級數
    const straddle = n - lowCount - highCount; // 0 或 1：跨過中心的一級
    const lowColors = lowCount > 0 ? resampleRamp(low, Math.max(2, lowCount)).slice(0, lowCount) : [];
    const highColors = highCount > 0 ? resampleRamp(high, Math.max(2, highCount)).slice(-highCount) : [];
    if (lowCount === 1) lowColors[0] = low[1]!;
    if (highCount === 1) highColors[0] = high[1]!;
    colors = [...lowColors, ...(straddle > 0 ? [mixHex(low[2]!, high[0]!, 0.5)] : []), ...highColors];
  } else {
    colors = resampleRamp(rampFor(attr, isDark), n);
  }
  const breaksByRes: Partial<Record<TerritoryLevel, number[]>> = {};
  for (const level of ALL_LEVELS) if (availableAtRes(attr, level)) breaksByRes[level] = breaks;
  return { type: "steps", colors, breaksByRes, zeroSplitRes: [], fixed: { diverging, center: diverging ? attr.center : undefined } };
}

/** 斷點 n 個 → 用色 n+1 階；從 5 階中平均取，保留最淺與最深 */
export function colorsForBreaks(colors: readonly string[], nBreaks: number): string[] {
  const n = nBreaks + 1;
  if (n >= colors.length) return [...colors];
  if (n <= 1) return [colors[Math.floor(colors.length / 2)]!];
  return Array.from({ length: n }, (_, i) => colors[Math.round((i * (colors.length - 1)) / (n - 1))]!);
}

function stepExpr(key: string, colors: readonly string[], breaks: number[]): ExpressionSpecification {
  const cs = colorsForBreaks(colors, breaks.length);
  if (breaks.length === 0) return cs[0]! as unknown as ExpressionSpecification;
  const expr: unknown[] = ["step", ["to-number", ["get", key]], cs[0]];
  breaks.forEach((b, i) => expr.push(b, cs[i + 1]));
  return expr as ExpressionSpecification;
}

// ── 三種狀態：有值／沒有（0）／未涵蓋 ────────────────────────────────
type Expr = unknown;
const num = (k: string) => ["to-number", ["get", k]];

/** 資源組成：森林、農地、水域三者取最大（同值依此順序）；三者皆 0＝none（三類都沒有）。三比例可能重疊，合計可超過 1 */
export function dominantResourceExpr(): Expr {
  const [f, fa, l] = RESOURCE_PARTS.map(num);
  return ["case",
    ["all", [">=", f, fa], [">=", f, l], [">", f, 0]], "forest_ratio",
    ["all", [">=", fa, l], [">", fa, 0]], "farm_ratio",
    [">", l, 0], "lake_ratio",
    RESOURCE_NONE];
}
/** 卡片用：同 dominantResourceExpr 的 JS 版；未涵蓋回 null */
export function dominantResource(props: Record<string, unknown>): string | null {
  const v = RESOURCE_PARTS.map((k) => (props[k] === undefined || props[k] === null ? NaN : Number(props[k])));
  if (!Number.isFinite(v[0]!)) return null;
  const [f, fa, l] = v.map((x) => (Number.isFinite(x) ? x : 0)) as [number, number, number];
  if (f >= fa && f >= l && f > 0) return "forest_ratio";
  if (fa >= l && fa > 0) return "farm_ratio";
  if (l > 0) return "lake_ratio";
  return RESOURCE_NONE;
}

/** 「有值」條件（上色）：一般＝該欄存在；資源組成看森林面積比 */
export function presentExpr(attr: TerritoryAttribute): Expr {
  if (attr.key === TRANSIT_LEVEL_KEY) return ["all", ["has", attr.key], ["!=", ["to-string", ["get", attr.key]], TRANSIT_UNKNOWN]];
  return attr.key === RESOURCE_COMPOSITION_KEY ? ["has", RESOURCE_PARTS[0]] : ["has", attr.key];
}
/** 「沒有」條件（原始值確實是 0，畫實心灰）：分數看等級欄 none、產業組成看公司數有值、資源組成三類皆 0；其他屬性的 0 本身就是有值 */
export function noneExpr(attr: TerritoryAttribute): Expr | null {
  if (natureOf(attr) === "strength") return ["==", ["get", gradeFieldFor(attr.key)], "none"];
  // 產業組成兩種看法：公司數有值（含 0）但沒有最大類／沒有特產＝「沒有」，畫實心灰；公司數也缺＝未涵蓋
  if (attr.key === INDUSTRY_TOP_KEY || attr.key === INDUSTRY_SPEC_KEY) return ["all", ["!", ["has", attr.key]], ["has", INDUSTRY_COUNT_KEY]];
  if (attr.key === RESOURCE_COMPOSITION_KEY) return ["all", ["has", RESOURCE_PARTS[0]], ["==", dominantResourceExpr(), RESOURCE_NONE]];
  return null;
}
/** 缺值斜線（未涵蓋）的 filter：不是有值、也不是「沒有」 */
export function uncoveredFilter(attr: TerritoryAttribute): ExpressionSpecification {
  const none = noneExpr(attr);
  return (none ? ["all", ["!", presentExpr(attr)], ["!", none]] : ["!", presentExpr(attr)]) as ExpressionSpecification;
}

function wrapStates(attr: TerritoryAttribute, colored: Expr, isDark: boolean): ExpressionSpecification {
  const none = noneExpr(attr);
  const gray = gridBase(isDark).fill;
  // 資源組成的「三類都沒有」：dominant 表達式本身回 none → match 落到 noneFill，不必另外判斷
  return (none ? ["case", presentExpr(attr), colored, none, noneFill(isDark), gray] : ["case", presentExpr(attr), colored, gray]) as ExpressionSpecification;
}

/** fill-color：有值上色、沒有（0）實心灰、缺席維持灰底（未涵蓋，另有斜線層）；格子模式斷點依格子本身的 res 選，鄉鎮／村里模式用該級斷點 */
export function fillColorExpr(attr: TerritoryAttribute, scale: ColorScale, isDark: boolean, mode: TerritoryMode = "grid"): ExpressionSpecification {
  const gray = gridBase(isDark).fill;
  if (scale.type === "categories") {
    const value = attr.key === RESOURCE_COMPOSITION_KEY ? dominantResourceExpr() : ["to-string", ["get", attr.key]];
    const match: unknown[] = ["match", value];
    for (const e of scale.entries) match.push(e.value, e.color);
    if (attr.key === RESOURCE_COMPOSITION_KEY) match.push(RESOURCE_NONE, noneFill(isDark));
    match.push(scale.otherColor);
    return wrapStates(attr, scale.entries.length ? match : scale.otherColor, isDark);
  }
  if (scale.type === "grades") return wrapStates(attr, stepExpr(attr.key, scale.colors, scale.breaks), isDark);
  if (mode !== "grid") {
    const breaks = scale.breaksByRes[mode];
    if (!breaks) return gray as unknown as ExpressionSpecification; // 該級沒 stats：整層灰
    return wrapStates(attr, stepExpr(attr.key, scale.colors, breaks), isDark);
  }
  const byRes: unknown[] = ["match", ["to-number", ["get", "res"]]];
  let fallback: ExpressionSpecification | null = null;
  for (const res of TERRITORY_RESOLUTIONS) {
    const breaks = scale.breaksByRes[res];
    if (!breaks) continue;
    const e = stepExpr(attr.key, scale.colors, breaks);
    byRes.push(res, e);
    fallback = e;
  }
  if (!fallback) return gray as unknown as ExpressionSpecification; // 所有解析度都沒 stats：整層灰
  byRes.push(fallback);
  return wrapStates(attr, byRes, isDark);
}

/** fill-opacity：有值與「沒有」＝滑桿值（各階一致，圖例色塊即地圖實色）；未涵蓋＝灰底透明度 */
export function fillOpacityExpr(attr: TerritoryAttribute | null, opacity: number, isDark: boolean): ExpressionSpecification | number {
  const base = gridBase(isDark).fillOpacity;
  if (!attr) return base;
  const none = noneExpr(attr);
  return ["case", none ? ["any", presentExpr(attr), none] : presentExpr(attr), opacity, base] as unknown as ExpressionSpecification;
}

/** 退路用：此 PMTiles source 實測以 round(zoom) 取磚（z8.5 已是 res8 磚），不是 floor。磚分配：res5 z4–7、res6 z8、res7 z9–10、res8 z11、res9 z12 */
export function zoomToRes(zoom: number): TerritoryRes {
  const z = Math.round(zoom);
  if (z <= 7) return 5;
  if (z === 8) return 6;
  if (z <= 10) return 7;
  if (z === 11) return 8;
  return 9;
}

/** 村里界面從 z6 才有磚（round(zoom) < 6 沒資料） */
export const VILLAGE_MIN_ZOOM = 6;
export const villageTooFar = (zoom: number): boolean => Math.round(zoom) < VILLAGE_MIN_ZOOM;

// ── 數值顯示 ──────────────────────────────────────────────────────

/** 介面語系（zh-TW 用資料本身的中文；en／ja 讀 name_en／unit_en 等欄） */
export type TerritoryLang = "zh-TW" | "en" | "ja";
export const territoryLang = (locale: string): TerritoryLang => (locale === "en" || locale === "ja" ? locale : "zh-TW");

/** 屬性名（介面語系）：英日文讀 name_en／name_ja，沒有才退回中文 label */
export function attrName(attr: TerritoryAttribute, lang: TerritoryLang = "zh-TW"): string {
  if (lang === "en") return attr.name_en ?? attr.label;
  if (lang === "ja") return attr.name_ja ?? attr.label;
  return attr.label;
}
/** 列在清單裡的短名：村里值拿掉「（村里值）」尾巴（旁邊另有小標）；產業 19 大類拿掉「家數」 */
export function attrShortName(attr: TerritoryAttribute, lang: TerritoryLang = "zh-TW"): string {
  const name = attrName(attr, lang).replace(/\s*[（(](?:村里值|village value|里単位の値|鄉鎮值|township value|郷鎮単位の値)[）)]$/i, "");
  return /^biz_div_/.test(attr.key) ? name.replace(/(?:家數|\s+firms|の会社数)$/, "") : name;
}

/** 原始單位是公尺（距離、長度）：≥1000 換成公里顯示（判斷用資料的中文 unit，不受語系影響） */
export const isMeters = (attr: TerritoryAttribute): boolean => (attr.unit ?? "").trim() === "m";

/** 契約的 unit 欄給人看的版本：值域說明（0–1、0–100）不當單位；括號內換算說明拿掉；m → 公尺（英日文照 unit_en／unit_ja） */
export function displayUnit(attr: TerritoryAttribute, lang: TerritoryLang = "zh-TW"): string {
  const raw = lang === "en" ? attr.unit_en ?? attr.unit : lang === "ja" ? attr.unit_ja ?? attr.unit : attr.unit;
  const u = (raw ?? "").replace(/\s*[（(].*$/, "").trim();
  // format percent（0–1 比例）顯示成百分比，單位欄的「比例／share／比率」不當單位
  if (attr.format === "percent") return "";
  if (!u || u === "0–1" || u === "0–100" || u === "%" || u === "比例") return "";
  if (lang !== "zh-TW") return u;
  return u === "m" ? "公尺" : u === "km" ? "公里" : u;
}

/**
 * 比例是否用 0–100% 線性五階：組成細項（森林、農地、水域）維持；原始量的面積比（崩塌、淹水、保護區…）
 * 常集中在幾個百分點內（鄉鎮崩塌比最大 12%），線性切會整片落在最淺一階，改用 stats 分位數（零值多時零值分級）。
 */
export const linearFraction = (attr: TerritoryAttribute): boolean => isFraction(attr) && attr.kind === "ratio" && natureOf(attr) !== "raw";

/** 0–1 的比例（kind ratio，或村里值單位寫 0–1）以百分比顯示 */
export function isFraction(attr: TerritoryAttribute): boolean {
  // 倍數（例：特產區位商數，unit「倍（對全台）」）也是 ratio，但不是 0–1 的占比：照原數字＋倍，依分位數切
  if (attr.kind === "ratio" && /^倍/.test(attr.unit ?? "")) return false;
  return attr.kind === "ratio" || attr.unit === "0–1" || attr.format === "percent";
}

/**
 * 這個屬性在這個級別（格子 res 數字，或 "town"／"village"）是否有資料。
 * 有 levels 以它為準；沒有才退回舊契約的 min_res（最細可用級；更細的級磚內沒有該欄），行政區級則看 stats 有沒有該鍵。
 */
export function availableAtRes(attr: TerritoryAttribute, level: number | string): boolean {
  const key = String(level);
  if (attr.levels) return attr.levels.includes(key);
  const res = Number(level);
  if (attr.min_res !== undefined && Number.isFinite(res) && res > attr.min_res) return false;
  return attr.kind === "ratio" || attr.kind === "score" || attr.kind === "category" || !!attr.stats?.[key] || !attr.stats;
}

/**
 * 不可用的原因，決定提示字：zoomIn＝格子太大（放大看才有）、zoomOut＝格子太細（縮小看才有）、
 * notAtLevel＝這一級（鄉鎮／村里，或這屬性根本沒有格子級）不提供。
 */
export type UnavailableReason = "zoomIn" | "zoomOut" | "notAtLevel";
export function unavailableReason(attr: TerritoryAttribute, level: number | string): UnavailableReason {
  if (level === "town" || level === "village") return "notAtLevel";
  const res = Number(level);
  const gridLevels = attr.levels
    ? attr.levels.map(Number).filter((n) => Number.isFinite(n))
    : attr.min_res !== undefined ? TERRITORY_RESOLUTIONS.filter((r) => r <= attr.min_res!) : [];
  if (gridLevels.length === 0) return attr.levels ? "notAtLevel" : "zoomOut";
  return res < Math.min(...gridLevels) ? "zoomIn" : "zoomOut";
}

/**
 * 格子級沒有資料時面板列與圖例的提示種類：放大才有（zoomIn）、或固定格子大小沒有（fixed）時，
 * 屬性若有鄉鎮級（levels 含 "town"，例：狀態大類、村里值）就帶出路「或切到鄉鎮檢視」（…OrTown）。
 */
export type ZoomHint = "zoomIn" | "zoomInOrTown" | "zoomOut" | "fixed" | "fixedOrTown" | "notAtLevel";
export function zoomHint(attr: TerritoryAttribute, level: number | string, fixedSize: boolean): ZoomHint {
  const reason = unavailableReason(attr, level);
  if (reason === "notAtLevel") return "notAtLevel";
  const town = attr.levels?.includes("town") ?? false;
  if (fixedSize) return town ? "fixedOrTown" : "fixed";
  if (reason === "zoomIn") return town ? "zoomInOrTown" : "zoomIn";
  return "zoomOut";
}

/**
 * 介面語系的說明（面板 title、卡片提示）：英日文優先用 formula_en／formula_ja；沒有就逐句查 ATTR_TEXT_I18N
 * （levelNote、levelFormula 的中文原句 → 英日譯），查不到的句子不顯示（絕不在英日文介面露出中文）。中文照舊 levelNote＋levelFormula。
 */
export function attrHint(attr: TerritoryAttribute, level: number | string, lang: TerritoryLang): string | undefined {
  const translated = lang === "en" ? attr.formula_en : lang === "ja" ? attr.formula_ja : undefined;
  if (translated) return translated;
  const parts = [levelNote(attr, level), levelFormula(attr, level)].filter((p): p is string => !!p);
  if (lang === "zh-TW") return parts.join("\n") || undefined;
  return parts.map((p) => ATTR_TEXT_I18N[p]?.[lang]).filter(Boolean).join("\n") || undefined;
}
/** 卡片說明文字（狀態大類）：formula 依語系 */
export function attrFormula(attr: TerritoryAttribute, lang: TerritoryLang): string | undefined {
  return (lang === "en" ? attr.formula_en : lang === "ja" ? attr.formula_ja : undefined) ?? attr.formula;
}

/** 屬性在該級別的白話說明與算式（level_notes／level_formula 優先，沒有退回通用的 note／formula） */
export function levelNote(attr: TerritoryAttribute, level: number | string): string | undefined {
  return attr.level_notes?.[String(level)] ?? attr.note;
}
export function levelFormula(attr: TerritoryAttribute, level: number | string): string | undefined {
  return attr.level_formula?.[String(level)] ?? attr.formula;
}

export function formatAttrValue(
  attr: TerritoryAttribute, raw: unknown, formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string,
  /** 語系與旗標的「是／否」字（介面給） */
  opts: { lang?: TerritoryLang; yes?: string; no?: string } = {},
): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (attr.kind === "category") {
    const zh = categoryLabel(attr, raw);
    return opts.lang && opts.lang !== "zh-TW" ? CATEGORY_I18N[zh]?.[opts.lang] ?? zh : zh;
  }
  const v = Number(raw);
  if (!Number.isFinite(v)) return String(raw);
  if (attr.kind === "flag") return v === 1 ? opts.yes ?? "1" : v === 0 ? opts.no ?? "0" : String(raw);
  if (isTownValue(attr)) {
    const state = formatStateValue(attr, v, formatNumber, opts.lang ?? "zh-TW");
    if (state !== null) return state;
  }
  if (isFraction(attr)) return `${formatNumber(v * 100, { maximumFractionDigits: v !== 0 && Math.abs(v) < 0.01 ? 2 : 1 })}%`;
  const lang = opts.lang ?? "zh-TW";
  const unit = displayUnit(attr, lang);
  if (isMeters(attr) && Math.abs(v) >= 1000) return `${formatNumber(v / 1000, { maximumFractionDigits: 1 })} ${lang === "zh-TW" ? "公里" : "km"}`;
  const abs = Math.abs(v);
  const digits = attr.kind === "score" || (attr.kind === "count" && Number.isInteger(v)) ? 0 : abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  const num = formatNumber(v, { maximumFractionDigits: digits });
  // displayUnit 不把 % 當單位（面板單位欄不列），數字後面要自己接
  if ((attr.unit ?? "").trim() === "%") return `${num}%`;
  return unit ? `${num} ${unit}` : num;
}

/** 帶正負號的狀態值（增減率、淨輸出）：雙向百分比、‰、淨輸出 */
const SIGNED_STATE_KEYS: ReadonlySet<string> = new Set(["st_power_net"]);
const signed = (v: number, text: string) => (v > 0 ? `+${text}` : text);
/** 電量單位（原始值是萬度）：中文億度／萬度、日文億kWh／万kWh、英文 GWh／MWh（1 萬度＝10 MWh＝0.01 GWh） */
function formatEnergy(v: number, fmt: (n: number, o?: Intl.NumberFormatOptions) => string, lang: TerritoryLang): string {
  const abs = Math.abs(v);
  if (lang === "en") {
    const gwh = v / 100;
    if (Math.abs(gwh) >= 1) return `${fmt(gwh, { maximumFractionDigits: Math.abs(gwh) >= 100 ? 0 : 1 })} GWh`;
    return `${fmt(v * 10, { maximumFractionDigits: 0 })} MWh`;
  }
  const [yi, wan] = lang === "ja" ? ["億kWh", "万kWh"] : ["億度", "萬度"];
  if (abs >= 10000) return `${fmt(v / 10000, { maximumFractionDigits: abs >= 1_000_000 ? 0 : 1 })} ${yi}`;
  return `${fmt(v, { maximumFractionDigits: 0 })} ${wan}`;
}
/**
 * 狀態大類（鄉鎮值）的數字格式；回 null＝照一般規則。判斷用資料的中文 unit 與 format（不受語系影響）：
 *   比例（format percent）→ 百分比（雙向者帶正負號）；年 → 1 位小數；每百人 → 1 位小數；
 *   倍 → <1 顯示百分比、≥1 顯示「N 倍」；萬度 → 億度／萬度；‰ → 1 位小數帶正負號。
 */
export function formatStateValue(attr: TerritoryAttribute, v: number, fmt: (n: number, o?: Intl.NumberFormatOptions) => string, lang: TerritoryLang): string | null {
  const unit = (attr.unit ?? "").trim();
  const u = displayUnit(attr, lang);
  const withUnit = (num: string) => (u ? `${num} ${u}` : num);
  if (attr.format === "percent") {
    const pct = Math.abs(v * 100);
    const text = `${fmt(v * 100, { maximumFractionDigits: pct !== 0 && pct < 1 ? 2 : 1 })}%`;
    return attr.scale === "diverging" ? signed(v, text) : text;
  }
  if (unit === "倍") {
    if (v < 1) { const pct = v * 100; return `${fmt(pct, { maximumFractionDigits: pct === 0 ? 0 : pct < 1 ? 2 : pct < 10 ? 1 : 0 })}%`; }
    const num = fmt(v, { maximumFractionDigits: v >= 10 ? 0 : 1 });
    return lang === "en" ? `${num}×` : `${num} ${u || "倍"}`;
  }
  if (unit === "萬度") { const text = formatEnergy(v, fmt, lang); return SIGNED_STATE_KEYS.has(attr.key) ? signed(v, text) : text; }
  // 金額：英文的「10,000 TWD／thousand TWD」不能直接接在數字後，換算成 NT$…M／k
  if (unit === "萬元" && lang === "en") return `NT$${fmt(v / 100, { maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 1 })}M`;
  if (unit === "千元" && lang === "en") return `NT$${fmt(v, { maximumFractionDigits: 0 })}k`;
  // 每百位老人的照顧床位：單位欄太長，值後只接「床」
  if (unit.startsWith("床／百位")) return `${fmt(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${lang === "en" ? "beds" : "床"}`;
  // 名稱已寫「每百人」；英日文的單位欄太長會把主值擠成兩行，值後只接「人」
  if (unit === "人／百人" && lang !== "zh-TW") return `${fmt(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${lang === "en" ? "people" : "人"}`;
  if (unit === "年" || unit === "人／百人") return withUnit(fmt(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  if (unit === "‰") return signed(v, `${fmt(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${lang === "zh-TW" ? "‰" : ` ${u}`}`);
  return null;
}

export function categoryLabel(attr: TerritoryAttribute, raw: unknown): string {
  const value = String(raw);
  return normaliseCategories(attr.categories).find((c) => c.value === value)?.label ?? value;
}

const ALL_COUNTIES = ["臺北市", "新北市", "桃園市", "臺中市", "臺南市", "高雄市", "基隆市", "新竹市", "嘉義市", "新竹縣", "苗栗縣", "彰化縣", "南投縣", "雲林縣", "嘉義縣", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"];

/** 涵蓋範圍白話：全台→null；縣市清單多於一半→「全台（不含 X）」（allExcept 由介面字提供）；說明文字照原文 */
/** 涵蓋範圍文字的英日文（attributes 檔的 coverage 是中文長句；縣市名與「全台（N 個鄉鎮未涵蓋…）」另處理） */
const COUNTY_I18N: Record<string, { en: string; ja: string }> = {
  臺北市: { en: "Taipei", ja: "台北市" }, 新北市: { en: "New Taipei", ja: "新北市" }, 桃園市: { en: "Taoyuan", ja: "桃園市" }, 臺中市: { en: "Taichung", ja: "台中市" },
  臺南市: { en: "Tainan", ja: "台南市" }, 高雄市: { en: "Kaohsiung", ja: "高雄市" }, 基隆市: { en: "Keelung", ja: "基隆市" }, 新竹市: { en: "Hsinchu City", ja: "新竹市" },
  嘉義市: { en: "Chiayi City", ja: "嘉義市" }, 新竹縣: { en: "Hsinchu County", ja: "新竹県" }, 苗栗縣: { en: "Miaoli", ja: "苗栗県" }, 彰化縣: { en: "Changhua", ja: "彰化県" },
  南投縣: { en: "Nantou", ja: "南投県" }, 雲林縣: { en: "Yunlin", ja: "雲林県" }, 嘉義縣: { en: "Chiayi County", ja: "嘉義県" }, 屏東縣: { en: "Pingtung", ja: "屏東県" },
  宜蘭縣: { en: "Yilan", ja: "宜蘭県" }, 花蓮縣: { en: "Hualien", ja: "花蓮県" }, 臺東縣: { en: "Taitung", ja: "台東県" }, 澎湖縣: { en: "Penghu", ja: "澎湖県" },
  金門縣: { en: "Kinmen", ja: "金門県" }, 連江縣: { en: "Lienchiang (Matsu)", ja: "連江県（馬祖）" },
};
const COVERAGE_I18N: Record<string, { en: string; ja: string }> = {
  "臺灣本島與蘭嶼等 20 m DEM 有資料處（不含澎湖、金門、連江、東沙、南沙；小琉球、綠島在 DEM 範圍內但該 DEM 圖幅沒有高程資料）": {
    en: "Main island of Taiwan and places such as Orchid Island where the 20 m DEM has data (excluding Penghu, Kinmen, Lienchiang, Pratas and the Spratlys; Xiaoliuqiu and Green Island are inside the DEM extent, but that DEM sheet has no elevation data)",
    ja: "台湾本島と蘭嶼など20m DEMにデータがある場所（澎湖・金門・連江・東沙・南沙を除く。小琉球・緑島はDEMの範囲内だが、そのDEM図幅に標高データがない）" },
  "臺灣本島（含龜山島）；澎湖、金門、連江不在 DEM／raster 範圍內（未計算，不是來源沒有）；蘭嶼、綠島、小琉球的崩塌檔與土石流檔沒有任何資料，視為未涵蓋": {
    en: "Main island of Taiwan (including Guishan Island); Penghu, Kinmen and Lienchiang are outside the DEM/raster extent (not calculated, which is different from the source having no data); the landslide and debris-flow files have no data for Orchid Island, Green Island or Xiaoliuqiu, so they count as not covered",
    ja: "台湾本島（亀山島を含む）。澎湖・金門・連江はDEM／ラスターの範囲外（未計算であり、ソースにデータがないわけではない）。蘭嶼・緑島・小琉球は崩壊ファイルと土石流ファイルにデータがなく、対象外として扱う" },
  "臺灣本島與 DEM 範圍內小島（不含澎湖、金門、連江、東沙、南沙：raster 範圍外未計算）（來源涵蓋全台 22 縣市）": {
    en: "Main island of Taiwan and small islands inside the DEM extent (excluding Penghu, Kinmen, Lienchiang, Pratas and the Spratlys: outside the raster extent, not calculated) (the source covers all 22 counties and cities)",
    ja: "台湾本島とDEM範囲内の小島（澎湖・金門・連江・東沙・南沙を除く：ラスター範囲外のため未計算）（ソースは全22県市をカバー）" },
  "臺灣本島與 DEM 範圍內小島（不含澎湖、金門、連江、東沙、南沙：raster 範圍外未計算）（來源涵蓋 22 縣市）": {
    en: "Main island of Taiwan and small islands inside the DEM extent (excluding Penghu, Kinmen, Lienchiang, Pratas and the Spratlys: outside the raster extent, not calculated) (the source covers 22 counties and cities)",
    ja: "台湾本島とDEM範囲内の小島（澎湖・金門・連江・東沙・南沙を除く：ラスター範囲外のため未計算）（ソースは22県市をカバー）" },
  "臺灣本島（無金門、澎湖、連江）；DEM 範圍外未計算": { en: "Main island of Taiwan (no Kinmen, Penghu or Lienchiang); outside the DEM extent, not calculated", ja: "台湾本島（金門・澎湖・連江を除く）。DEM範囲外は未計算" },
  "臺灣本島與 DEM 範圍內小島（不含澎湖、金門、連江、東沙、南沙：raster 範圍外未計算）": {
    en: "Main island of Taiwan and small islands inside the DEM extent (excluding Penghu, Kinmen, Lienchiang, Pratas and the Spratlys: outside the raster extent, not calculated)",
    ja: "台湾本島とDEM範囲内の小島（澎湖・金門・連江・東沙・南沙を除く：ラスター範囲外のため未計算）" },
  "全台（金門縣、連江縣未涵蓋）": { en: "All of Taiwan (Kinmen and Lienchiang not covered)", ja: "台湾全域（金門県・連江県は対象外）" },
  "全台（1 個鄉鎮未涵蓋：花蓮縣萬榮鄉，有機構但床位全不明）": { en: "All of Taiwan (1 township not covered: Wanrong, Hualien, which has facilities but no known bed counts)", ja: "台湾全域（1郷鎮は対象外：花蓮県萬榮郷。施設はあるがベッド数がすべて不明）" },
  "全台（11 個鄉鎮未涵蓋：沒有陸地相鄰鄉鎮的離島；花蓮縣萬榮鄉有值但低估）": { en: "All of Taiwan (11 townships not covered: islands with no land-adjacent township; Wanrong, Hualien, has a value but it is an underestimate)", ja: "台湾全域（11郷鎮は対象外：陸続きの隣接郷鎮がない離島。花蓮県萬榮郷は値があるが過小評価）" },
  "全台（52 個鄉鎮未涵蓋：班表不明的人口超過兩成，含金門縣）": { en: "All of Taiwan (52 townships not covered: more than 20% of the population has an unknown schedule; includes Kinmen)", ja: "台湾全域（52郷鎮は対象外：勤務時間帯が不明な人口が2割超。金門県を含む）" },
  "全台（368 個鄉鎮都有值）": { en: "All of Taiwan (all 368 townships have a value)", ja: "台湾全域（368郷鎮すべてに値あり）" },
  "全台（只有約 200 公尺與 500 公尺格）": { en: "All of Taiwan (only the roughly 200 m and 500 m grids)", ja: "台湾全域（約200mと500mのグリッドのみ）" },
};
const COVERAGE_N_TOWNS = /^全台（(\d+) 個鄉鎮未涵蓋，原因見鄉鎮檔案與 note）$/;
export function coverageText(attr: TerritoryAttribute, allExcept: (list: string) => string, lang: TerritoryLang = "zh-TW"): string | null {
  const cov = attr.coverage;
  if (!cov || cov === "全台") return null;
  const county = (c: string) => (lang === "zh-TW" ? c : COUNTY_I18N[c]?.[lang] ?? c);
  if (typeof cov === "string") {
    if (lang === "zh-TW") return cov;
    const m = COVERAGE_N_TOWNS.exec(cov);
    if (m) return lang === "en" ? `All of Taiwan (${m[1]} townships not covered; reasons are in the town profile and notes)` : `台湾全域（${m[1]}郷鎮は対象外。理由は郷鎮プロフィールと注記を参照）`;
    return COVERAGE_I18N[cov]?.[lang] ?? null;
  }
  if (!cov.length) return null;
  if (cov.length > ALL_COUNTIES.length / 2) {
    const missing = ALL_COUNTIES.filter((c) => !cov.includes(c));
    return missing.length ? allExcept(missing.map(county).join(lang === "en" ? ", " : "、")) : null;
  }
  return cov.map(county).join(lang === "en" ? ", " : "、");
}

// ── 面板分組 ──────────────────────────────────────────────────────

/** 有屬性的大類（依檔案 groups 順序，沒有就用 GROUP_ORDER）；沒有資料的大類不出現（spec §1 不放沒有功能的按鈕） */
export function groupsWithData(list: readonly TerritoryAttribute[], order: readonly string[] = GROUP_ORDER): string[] {
  const has = new Set(list.filter(isListed).map(groupOf));
  return [...order, ...[...has].filter((g) => !order.includes(g))].filter((g) => has.has(g));
}

const NATURE_RANK: Record<AttrNature, number> = { strength: 0, composition: 1, raw: 2, flag: 2 };
/**
 * 某大類在面板上列的項目：強度型 → 組成型代表項 → 原始量（同性質維持檔案順序）。
 * 組成細項（產業 19 大類家數、森林／農地／水域面積比）不在主清單，掛在代表項底下（parts）。
 */
export function groupItems(list: readonly TerritoryAttribute[], group: string): { main: TerritoryAttribute[]; parts: Map<string, TerritoryAttribute[]> } {
  const inGroup = list.filter((a) => isListed(a) && groupOf(a) === group && !COMPOSITION_ALT_VIEWS.has(a.key));
  const parts = new Map<string, TerritoryAttribute[]>();
  const main: TerritoryAttribute[] = [];
  for (const a of inGroup) {
    const parent = parentOf(a.key);
    if (parent && inGroup.some((x) => x.key === parent)) {
      parts.set(parent, [...(parts.get(parent) ?? []), a]);
    } else main.push(a);
  }
  main.sort((x, y) => NATURE_RANK[natureOf(x)] - NATURE_RANK[natureOf(y)]);
  return { main, parts };
}
