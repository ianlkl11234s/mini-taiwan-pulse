/**
 * 鄉鎮檔案的章節設定表（資料驅動）：新增欄位只改這張表（＋ i18n 標題），不動元件。
 * - main：主畫面的指標 key（indicators 或 aspects 的 key；「key#2」＝該題的第 2 名項目，例如第 2 名作物）（每段最多 MAIN_MAX 個）；more：收合（展開才看）的指標 key。key 對應 town_profiles 的 _schema.indicators。
 * - 標題是 i18n key（territory.profile.sec.<id>，三語各一）。
 * - 整段沒有任何有值欄位時不顯示（沒有 key 的段落＝尚未接資料，自然隱藏）。
 * - introIsData：開頭一句本身就是資料（不是「未涵蓋」說明），即使列都沒值也算有資料。
 */
import type { StaticMessageKey } from "../i18n/keys";

export type SectionId =
  | "population" | "flow" | "kids" | "culture" | "climate" | "care" | "transport" | "work" | "agri"
  | "housing" | "hazard" | "pollution" | "ethnic" | "politics";

export interface SectionDef {
  id: SectionId;
  titleKey: StaticMessageKey;
  main: readonly string[];
  more: readonly string[];
  introIsData?: boolean;
  /** 展開裡的小標分組：從 ids 的第一列前面插入標題（ids 要排在 more 的最後） */
  moreGroup?: { titleKey: StaticMessageKey; ids: readonly string[] };
  /** 圖表區塊（要等圖表資料）：main 接在主畫面列的後面，more 放在展開裡 */
  blocks?: { main?: readonly BlockId[]; more?: readonly BlockId[] };
  /** 小表（一個表算一張圖，不計入主畫面的數字上限；資料就在鄉鎮檔案，不用等圖表資料） */
  tables?: { main?: readonly TableId[]; more?: readonly TableId[] };
}

/** 小表：到各種設施的距離、畜禽在養數、2024 總統／政黨票、2026 縣市長各黨得票率 */
export type TableId = "dist" | "livestock" | "pres24" | "party24" | "mayor26";

/** 圖表區塊：人口金字塔、婚姻與教育與行業組成橫條、所得中位數趨勢（出生率、死亡率的年序列接在列下，不算區塊） */
export type BlockId = "climate" | "poptrend" | "kwhtrend" | "students" | "pyramid" | "marital" | "edu" | "industry" | "income" | "pres" | "hp";

/** 主畫面每段最多幾個數字 */
export const MAIN_MAX = 6;

/** 中性的氣候與災害補充題：不挑地方重點、不挑並排「差最多」（hi／lo／sim 由資料檔決定） */
export const NO_PICK_IDS: ReadonlySet<string> = new Set(["closure_days", "lsls_zone", "lssz_pct", "hydrant_km2", "seismic_sds", "fault_zone_pct", "isolated"]);

/** 十四段，依序。輔助指標 bed_nb、stop、flood、debris 也列，但不進前三／後三 */
/** 生活與照顧展開裡的「網路與日常服務」 */
const DAILY = ["net_mobile", "net_fixed", "water_pct", "gas_pct", "pharmacy_10k", "atm_10k", "ev_n"] as const;

export const SECTION_DEFS: readonly SectionDef[] = [
  { id: "population", titleKey: "territory.profile.sec.population", main: ["reg_pop", "growth", "old", "solo_hh", "gfr"], more: ["birth_rate", "death_rate"], introIsData: true, blocks: { main: ["pyramid", "poptrend"], more: ["marital", "edu"] } },
  { id: "flow", titleKey: "territory.profile.sec.flow", main: ["night_vs_reg", "commute_out", "weekend_ratio", "day_night"], more: [] },
  { id: "kids", titleKey: "territory.profile.sec.kids", main: ["kids_0_1", "kids_3_5", "elem_students", "elem_chg", "elem_schools", "nanny_ratio_cty"], more: ["kids_0_2", "elem_class_size", "remote_schools", "cram_density", "family_center"], blocks: { main: ["students"] } },
  { id: "care", titleKey: "territory.profile.sec.care", main: ["bed", "bed_nb", "cvs", "smr", "doctors", "fire"], more: ["fire_resp", "clinic_peds", "clinic_obgyn", "bed_acute", "bed_chronic", "bed_psych", "finance_branch", "home_death", "uninsured", "kg_public", ...DAILY], moreGroup: { titleKey: "territory.profile.group.daily", ids: DAILY }, tables: { main: ["dist"] } },
  { id: "transport", titleKey: "territory.profile.sec.transport", main: ["bus", "stop", "accident_per_km2", "acc_casualty", "ped_share"], more: [] },
  { id: "work", titleKey: "territory.profile.sec.work", main: ["st_jobs_ratio", "st_prod_per_worker", "tour_lodging_count", "work_pop", "biz_age", "factory"], more: ["biz_new3", "rooms_100"], introIsData: true, blocks: { main: ["industry"] } },
  { id: "culture", titleKey: "territory.profile.sec.culture", main: ["landmark", "attr_n", "herit_n", "museum"], more: ["trail_km", "camping_n"] },
  { id: "agri", titleKey: "territory.profile.sec.agri", main: ["farmland", "crop_top", "soil_top", "aqua_land", "rice_share", "chicken_pp"], more: ["crop_top#2", "crop_top#3", "soil_ph"], tables: { main: ["livestock"] } },
  { id: "housing", titleKey: "territory.profile.sec.housing", main: ["st_pir_std", "inc", "price", "unused_housing", "kwh_hh", "income_spread"], more: ["asset_income", "price_yoy", "price5y"], blocks: { main: ["kwhtrend"], more: ["hp", "income"] } },
  { id: "climate", titleKey: "territory.profile.sec.climate", main: ["temp_year", "rain_year", "lst_summer"], more: [], blocks: { main: ["climate"] } },
  { id: "hazard", titleKey: "territory.profile.sec.hazard", main: ["forest", "flood", "debris", "st_shelter_indoor_per100", "closure_days", "seismic_sds"], more: ["debris_red", "debris_streams", "big_slide", "lsls_zone", "flood_years", "lssz_pct", "fault_zone_pct", "isolated", "hydrant_km2", "green_m2", "eco_core"] },
  { id: "pollution", titleKey: "territory.profile.sec.pollution", main: ["complaint_top", "pm25", "soilgw", "complaint_rate", "river_rpi"], more: ["complaint_top#2", "complaint_top#3", "penalty", "livestock_water"] },
  { id: "ethnic", titleKey: "territory.profile.sec.ethnic", main: ["indigenous", "nrc", "foreign_origin", "surname", "deity_top"], more: [] },
  { id: "politics", titleKey: "territory.profile.sec.politics", main: ["turnout26"], more: [], tables: { main: ["pres24", "party24", "mayor26"] }, blocks: { more: ["pres"] } },
];

/** 主列依既有順序分為前兩項與其餘項目。政治只有一列，保留原表格。 */
export const PROFILE_GROUPS: Partial<Record<SectionId, readonly [StaticMessageKey, StaticMessageKey]>> = {
  population: ["territory.profile.detailView.population0", "territory.profile.detailView.population1"],
  kids: ["territory.profile.group.kids0", "territory.profile.group.kids1"],
  flow: ["territory.profile.detailView.flow0", "territory.profile.detailView.flow1"],
  climate: ["territory.profile.cl.group.air", "territory.profile.cl.group.surface"],
  care: ["territory.profile.detailView.care0", "territory.profile.detailView.care1"],
  transport: ["territory.profile.detailView.transport0", "territory.profile.detailView.transport1"],
  work: ["territory.profile.detailView.work0", "territory.profile.detailView.work1"],
  agri: ["territory.profile.detailView.agri0", "territory.profile.detailView.agri1"],
  housing: ["territory.profile.detailView.housing0", "territory.profile.detailView.housing1"],
  hazard: ["territory.profile.detailView.hazard0", "territory.profile.detailView.hazard1"],
  pollution: ["territory.profile.detailView.pollution0", "territory.profile.detailView.pollution1"],
  ethnic: ["territory.profile.detailView.ethnic0", "territory.profile.detailView.ethnic1"],
};
