/**
 * 鄉鎮檔案的章節設定表（資料驅動）：新增欄位只改這張表（＋ i18n 標題），不動元件。
 * - main：主畫面的指標 key（indicators 或 aspects 的 key；「key#2」＝該題的第 2 名項目，例如第 2 名作物）（每段最多 MAIN_MAX 個）；more：收合（展開才看）的指標 key。key 對應 town_profiles 的 _schema.indicators。
 * - 標題是 i18n key（territory.profile.sec.<id>，三語各一）。
 * - 整段沒有任何有值欄位時不顯示（沒有 key 的段落＝尚未接資料，自然隱藏）。
 * - introIsData：開頭一句本身就是資料（不是「未涵蓋」說明），即使列都沒值也算有資料。
 */
import type { StaticMessageKey } from "../i18n/keys";

export type SectionId =
  | "population" | "flow" | "care" | "transport" | "work" | "agri"
  | "housing" | "hazard" | "pollution" | "ethnic" | "politics";

export interface SectionDef {
  id: SectionId;
  titleKey: StaticMessageKey;
  main: readonly string[];
  more: readonly string[];
  introIsData?: boolean;
  /** 圖表區塊（要等圖表資料）：main 接在主畫面列的後面，more 放在展開裡 */
  blocks?: { main?: readonly BlockId[]; more?: readonly BlockId[] };
}

/** 圖表區塊：人口金字塔、婚姻與教育與行業組成橫條、所得中位數趨勢（出生率、死亡率的年序列接在列下，不算區塊） */
export type BlockId = "pyramid" | "marital" | "edu" | "industry" | "income";

/** 主畫面每段最多幾個數字 */
export const MAIN_MAX = 7;

/** 十一段，依序。輔助指標 bed_nb、stop、flood、debris 也列，但不進前三／後三 */
export const SECTION_DEFS: readonly SectionDef[] = [
  { id: "population", titleKey: "territory.profile.sec.population", main: ["reg_pop", "growth", "old", "solo_hh", "gfr", "birth_rate", "death_rate"], more: [], introIsData: true, blocks: { main: ["pyramid"], more: ["marital", "edu"] } },
  { id: "flow", titleKey: "territory.profile.sec.flow", main: ["night_vs_reg", "commute_out", "weekend_ratio"], more: [] },
  { id: "care", titleKey: "territory.profile.sec.care", main: ["bed", "bed_nb", "er", "cvs", "smr"], more: ["home_death"] },
  { id: "transport", titleKey: "territory.profile.sec.transport", main: ["bus", "stop", "accident_per_km2"], more: [] },
  { id: "work", titleKey: "territory.profile.sec.work", main: ["st_jobs_ratio", "st_prod_per_worker", "tour_lodging_count", "work_pop", "biz_age"], more: [], introIsData: true, blocks: { main: ["industry"] } },
  { id: "agri", titleKey: "territory.profile.sec.agri", main: ["crop_top"], more: ["crop_top#2", "crop_top#3"] },
  { id: "housing", titleKey: "territory.profile.sec.housing", main: ["st_pir_std", "inc", "price", "unused_housing", "kwh_hh", "income_spread"], more: [], blocks: { more: ["income"] } },
  { id: "hazard", titleKey: "territory.profile.sec.hazard", main: ["forest", "flood", "debris", "st_shelter_indoor_per100", "debris_red"], more: [] },
  { id: "pollution", titleKey: "territory.profile.sec.pollution", main: ["complaint_top"], more: ["complaint_top#2", "complaint_top#3"] },
  { id: "ethnic", titleKey: "territory.profile.sec.ethnic", main: [], more: [] },
  { id: "politics", titleKey: "territory.profile.sec.politics", main: ["turnout26"], more: [] },
];
