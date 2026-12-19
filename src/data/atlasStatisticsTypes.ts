// atlas 批次六個統計家族＋治安（crime，G17）共用的 recipe 型別（health／fiscal／indigenousRural／sports／hazard／marine／crime）。
// 只放型別，讓各家族檔與 atlasStatisticsRecipes.ts 共用而不互相 import。
import type { StatisticsLevel } from "./regionalStatisticsLoader";
import type { StatisticsReleaseSummary } from "./statisticsRecipeCatalog";
import type { CountryCode } from "../constants/countries";

export interface AtlasReleaseOption {
  release_id: string;
  period_start: string;
  period_end: string;
  dimensions: Record<string, string>;
  /** 非全年期別的標示（治安：2026 年 1–6 月、2018 年 10–12 月）；全年不帶。 */
  partial_period_label?: string;
}

/** 一個維度（癌別、性別、疫苗劑次…）：預設值照 layer-plan；選項順序＝預設在前，其餘依標籤。 */
export interface AtlasDimension {
  key: string;
  label: string;
  default: string;
  options: Array<{ value: string; label: string }>;
}

/**
 * ascending＝淺 → 深為低 → 高；descending＝反轉（社會脆弱度的能力構面：值越低越深）；
 * diverging＝以 0 為界的雙向 PuOr（棕負紫正；英國房價／租金年變動率），breaks 必為 [a, b, 0, c, d]。
 */
export type AtlasScaleDirection = "ascending" | "descending" | "diverging";

/** 色票：partisan＝藍綠雙向（選舉 kmt_minus_dpp_pp；正值偏藍＝國民黨領先、負值偏綠，0 為中性灰），只配 direction diverging。 */
export type AtlasScalePalette = "partisan";

export interface AtlasScale {
  breaks: number[];
  direction: AtlasScaleDirection;
  palette?: AtlasScalePalette;
}

/**
 * 類別型圖例（legend.method＝categorical，例：最高黨 1=dpp 2=kmt…）：value 為整數碼；color 缺省時以 key
 * 對應 Pulse 政黨色（dpp／kmt／tpp／npp／ind／other，statisticsVisuals STATISTICS_PARTY_COLOR）。
 */
export interface AtlasCategory {
  value: number;
  label: string;
  color?: string;
  key?: string;
  /** 圖例不畫這一列（類別太多時只列主要幾類；地圖上色與 popup 類別名照舊）。 */
  legend_hidden?: boolean;
}

/** 非數值狀態：無資料、不適用（無潛勢溪流、非臨海、無保留地、無此類病床）、來源刪除；都不上數值色。 */
export type AtlasStatusKind = "missing" | "not_applicable" | "suppressed";

export interface AtlasRecipe {
  layer_key: string;
  enabled: boolean;
  family: string;
  /** 國家主體（缺省＝台灣）。英國統計（gb 家族）為 GB，目錄與統計分頁依此分國家。 */
  country?: CountryCode;
  label: string;
  /** Statistics 群組 key（同一概念一列；原始數／比例、縣市／鄉鎮在群組選單內切換）。 */
  group: string;
  group_label: string;
  option_label: string;
  /** 小群組（Layers 目錄的 group，也是 Statistics 分頁主題下的群組標題）。 */
  subgroup: string;
  /** Layers 完整目錄的主題（manifest section）。 */
  data_theme: string;
  /** Statistics 分頁的主題（layerPanels STATISTICS_MACRO_GROUPS）。 */
  tab_theme: string;
  /** 選填：Statistics 分頁要併入既有小群組時的群組標題（缺省用 subgroup）；Layers 完整目錄不看此欄。 */
  tab_group?: string;
  visual_theme: string;
  /** 來源值是 0–1 比率、圖例與 popup 用 %：載入時 ×100（unit 寫 %、breaks 也用 %）。 */
  value_transform?: "times_100";
  /** 發布包原單位（例：比率（0–1））；有 value_transform 時，載入器用它對照發布契約，顯示單位仍用 unit。 */
  source_unit?: string;
  dataset_id: string;
  indicator_id: string;
  level: StatisticsLevel;
  boundary_version: string;
  unit: string;
  aggregation: string;
  default_release_id: string;
  dimensions: AtlasDimension[];
  release_options: AtlasReleaseOption[];
  legend: {
    /** binary＝0／1 旗標（金融服務欠缺鄉鎮）：breaks 固定 [1]，圖例只列 binary_labels 兩級，不顯示門檻區間。 */
    method: "fixed_breaks" | "binary" | "categorical";
    /** 預設維度組合的固定門檻（跨期可比，不依當期重算）。 */
    breaks: number[];
    direction: AtlasScaleDirection;
    /** 取代通用「淺 → 深」說明（社會脆弱度方向）。 */
    scale_note: string | null;
    zero_note: string | null;
    /** 取代最高一級的圖例標籤（例：性別差最淺一級「−2 以上」要寫明含 0 與正值）。 */
    last_class_label?: string | null;
    /** 取代最低一級的圖例標籤（例：電動車專用電價「低於 1」＝來源列 0，要寫成「0（沒有這類用電）」）。 */
    first_class_label?: string | null;
    /** 金額門檻換算、自然值等附註。 */
    display_note: string | null;
    /** 非預設維度組合各自的固定門檻／方向；鍵為 dimensions 依 `dimensions[]` 順序以 `|` 串接。 */
    by_dimension: Record<string, AtlasScale> | null;
    /** 維度組合附註（社會脆弱度子指標的所屬構面與方向依據）。 */
    dimension_notes: Record<string, string> | null;
    /** method＝binary 時的兩級標籤 [值 0, 值 1]；其他層不帶。 */
    binary_labels?: [string, string];
    /** method＝categorical 時的類別（地圖用 match 上色，popup 顯示類別名）；其他層不帶。 */
    categories?: AtlasCategory[];
    /** 色票（目前只有 partisan）；by_dimension 的個別組合也可各自帶。 */
    palette?: AtlasScalePalette;
    /**
     * 依政黨上色的維度鍵（選舉 vote_share 的 party）：所選值是已知政黨 key 時，色階改用該黨色的 sequential；
     * 其他值（all 等）照一般主題色。
     */
    party_dimension?: string;
    /** 圖例逐行固定說明（治安：人口分母、初步統計、查獲地、口徑斷點）；其他家族不帶。 */
    notes?: string[];
  };
  status_labels: Partial<Record<AtlasStatusKind, string>>;
  format: { locale: string; maximumFractionDigits: number };
  derived: boolean;
  location_semantics: string;
  disclosure: string;
  publisher: string;
  license: string;
  source_landing_url: string;
  source_download_url: string;
  source_title: string;
  /** 來源要求的署名原文（英國 OGL）；圖例與 popup 都要顯示。台灣家族不帶。 */
  attribution?: string;
  /** 來源涵蓋／未涵蓋的地區（英國四地）；未涵蓋地區的值為 not_applicable，顯示「未涵蓋」。 */
  scope_nations?: string[];
  uncovered_nations?: string[];
  /** 衍生方法（derived 為 true 且不是「同期分子÷分母」時，例如由小區排名彙整）；資料來源總覽用。 */
  derived_method?: string;
}

export interface AtlasRecipeDocument {
  scope: string;
  family: string;
  recipes: AtlasRecipe[];
}

/**
 * 首屏目錄的 recipe。多數家族原樣帶 release_options；按需載入的家族（臺北市局處統計，selector 9,696 個）
 * 不帶，改帶 release_summary（筆數、期別數），完整 release_options 由 statisticsRecipeDetails 載入。
 */
export type AtlasRecipeCatalogEntry = Omit<AtlasRecipe, "release_options"> & {
  release_options?: AtlasReleaseOption[];
  release_summary?: StatisticsReleaseSummary;
};

export interface AtlasRecipeCatalogDocument {
  scope: string;
  family: string;
  recipes: AtlasRecipeCatalogEntry[];
}
