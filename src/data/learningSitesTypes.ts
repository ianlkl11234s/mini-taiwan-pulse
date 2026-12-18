/**
 * 終身學習據點（learningSites）：樂齡學習中心、新住民學習中心、社區大學上課地點，合併成一層用「類型」多選篩選。
 * manifest／overlay／legend／popup／params 共用。資料：public/education/tw_lifelong_learning/（不進 git，走 lock／R2）。
 * 已定位 1,066／來源 1,147 處；未定位的 81 處不放在假座標，只在說明記數。
 */
import { MAP_CATEGORICAL } from "../map/categoricalPalette";
import { selectedMultiSelectValues } from "./multiSelectMapbox";

export const LEARNING_SITES_URL = "./education/tw_lifelong_learning/lifelong_learning_sites_20261218.geojson";
export const LEARNING_SITES_LOCATED = 1066;
export const LEARNING_SITES_TOTAL = 1147;
export const LEARNING_SITES_UNLOCATED = LEARNING_SITES_TOTAL - LEARNING_SITES_LOCATED;
export const LEARNING_SITES_SOURCE = {
  source_org: "教育部終身教育司（樂齡學習中心、新住民學習中心、社區大學）",
  license: "政府資料開放授權條款-第1版",
  source_url: "https://data.gov.tw/dataset/163769",
  fetched_at: "2026-12-18",
} as const;

// 色取 MAP_CATEGORICAL 類別色盤（暗底／淡底各一套），不與學校學制色（索引 0、3、4）重複。
const color = (index: number) => ({ dark: MAP_CATEGORICAL.dark[index]!, light: MAP_CATEGORICAL.light[index]! });
export const LEARNING_KIND_OPTIONS = [
  { value: "elder_center", label: "樂齡學習中心", color: color(5) },
  { value: "new_resident_center", label: "新住民學習中心", color: color(1) },
  { value: "community_college_site", label: "社區大學上課地點", color: color(7) },
] as const;
export const LEARNING_KIND_VALUES: readonly string[] = LEARNING_KIND_OPTIONS.map((option) => option.value);
export const learningKindColor = (kind: string, dark: boolean): string =>
  LEARNING_KIND_OPTIONS.find((option) => option.value === kind)?.color[dark ? "dark" : "light"] ?? MAP_CATEGORICAL.neutral[dark ? "dark" : "light"];

export function learningSitesColor(dark: boolean): unknown {
  return ["match", ["get", "kind"], ...LEARNING_KIND_OPTIONS.flatMap((option) => [option.value, option.color[dark ? "dark" : "light"]]), MAP_CATEGORICAL.neutral[dark ? "dark" : "light"]];
}
/** 類型多選 → filter：全選＝不限制，全關＝不顯示。選項順序＝bitmask 位元，不可任意調動。 */
export function learningSitesFilter(mask?: number): unknown[] {
  if (mask === undefined) return ["has", "kind"];
  const selected = selectedMultiSelectValues(mask, LEARNING_KIND_VALUES);
  if (selected.length === 0) return ["==", ["get", "kind"], "__multi_select_none__"];
  if (selected.length === LEARNING_KIND_VALUES.length) return ["has", "kind"];
  return ["in", ["get", "kind"], ["literal", selected]];
}
