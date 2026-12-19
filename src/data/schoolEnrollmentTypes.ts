/**
 * 學校學生數（eduSchoolEnrollment）：4,152 個學校單位點（國小、國中、高中職）的分類、色票、來源與 Mapbox 表達式 SSOT。
 * manifest／overlay／legend／popup／params 共用。資料：public/education/tw_school_enrollment/（不進 git，走 lock／R2）。
 *
 * 與既有「學校總覽」系列（schools、eduSchoolElementary…，4,315 點含大學與特教、沒有學生數）並存，不取代：
 * 本層只有國小／國中／高中職，每點帶 103–114 學年學生數、十年增減與原住民學生占比級距。
 * 缺值規則：n<學年>／ib<學年>／chg_pct 缺鍵＝來源沒有這個值，不是 0；每一處讀值都先判斷 typeof number。
 */
import { DIVERGING_SCHOOL_CHANGE_6, SCHOOL_INDIGENOUS_SHARE_4, MAP_CATEGORICAL } from "../map/categoricalPalette";
import { selectedMultiSelectValues } from "./multiSelectMapbox";

export const SCHOOL_ENROLLMENT_URL = "./education/tw_school_enrollment/schools_enrollment_20261218.geojson";
/** 單位＝（學制×學校代碼）。點位 4,152、單位 4,158：6 個單位尚未定位（不放在假座標，只在說明記數）。 */
export const SCHOOL_ENROLLMENT_POINTS = 4152;
export const SCHOOL_ENROLLMENT_UNITS = 4158;
export const SCHOOL_ENROLLMENT_UNLOCATED = SCHOOL_ENROLLMENT_UNITS - SCHOOL_ENROLLMENT_POINTS;
export const SCHOOL_ENROLLMENT_SOURCE = {
  source_org: "教育部統計處（各級學校校別資料、偏遠地區學校名錄、原住民學生名冊）；座標：教育部 EduGis 113 學年學校名錄",
  license: "政府資料開放授權條款第1版（座標來源名錄授權未確認）",
  source_url: "https://data.gov.tw/dataset/6240",
  fetched_at: "2026-12-18",
} as const;

// ── 學制（色取 MAP_CATEGORICAL 類別色盤，不自挑 hex）──
export const SCHOOL_LEVEL_OPTIONS = [
  { value: "elementary", label: "國小", color: { dark: MAP_CATEGORICAL.dark[0], light: MAP_CATEGORICAL.light[0] } },
  { value: "junior", label: "國中", color: { dark: MAP_CATEGORICAL.dark[3], light: MAP_CATEGORICAL.light[3] } },
  { value: "senior", label: "高中職", color: { dark: MAP_CATEGORICAL.dark[4], light: MAP_CATEGORICAL.light[4] } },
] as const;
export const SCHOOL_LEVEL_VALUES: readonly string[] = SCHOOL_LEVEL_OPTIONS.map((option) => option.value);
export const SCHOOL_LEVEL_DEFAULT = ["elementary"] as const;

// ── 顯示模式、學年、範圍（select 輸出選項索引；明確對照，對照表以外的索引不畫，不默默退回預設）──
export const SCHOOL_MODE_OPTIONS = [
  { value: "enrolment", label: "學生數" },
  { value: "change", label: "十年增減（2015→2025 學年）" },
  { value: "indigenous", label: "原住民學生占比級距" },
] as const;
export type SchoolMode = typeof SCHOOL_MODE_OPTIONS[number]["value"];
const MODE_BY_INDEX: Readonly<Record<number, SchoolMode>> = { 0: "enrolment", 1: "change", 2: "indigenous" };

/** 民國學年；114＝2025 學年。學年選單由新到舊，預設 114。 */
export const SCHOOL_YEARS = [114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103] as const;
export const SCHOOL_YEAR_OPTIONS = SCHOOL_YEARS.map((year) => ({ value: String(year), label: `${year + 1911} 學年（${year}）` }));
export const SCHOOL_YEAR_DEFAULT = 114;
const YEAR_BY_INDEX: Readonly<Record<number, number>> = Object.fromEntries(SCHOOL_YEARS.map((year, index) => [index, year]));
export const schoolYearAt = (index: number | undefined): number | null => YEAR_BY_INDEX[index ?? 0] ?? null;

export const SCHOOL_SCOPE_OPTIONS = [
  { value: "all", label: "全部學校" },
  { value: "mini50", label: "全校 50 人以下（2025 學年）" },
  { value: "remote", label: "偏遠地區學校（含特偏、極偏）" },
  { value: "remote_special", label: "特偏地區學校" },
  { value: "remote_extreme", label: "極偏地區學校" },
] as const;
const SCOPE_BY_INDEX: Readonly<Record<number, typeof SCHOOL_SCOPE_OPTIONS[number]["value"]>> = { 0: "all", 1: "mini50", 2: "remote", 3: "remote_special", 4: "remote_extreme" };

export const schoolModeAt = (index: number | undefined): SchoolMode | null => MODE_BY_INDEX[index ?? 0] ?? null;

type SchoolParams = { mode?: number; year?: number; scope?: number; levelMask?: number; scale?: number };
const hasNumber = (property: string): unknown[] => ["==", ["typeof", ["get", property]], "number"];

/** 目前模式讀哪個學年的學生數：十年增減固定用 114 學年（與 104 學年相比），其餘跟學年選單。 */
function sizeProperty(mode: SchoolMode, year: number): string {
  return mode === "change" ? "n114" : `n${year}`;
}

// ── 篩選 ──
/** 學制多選＋範圍＋（學生數模式）該學年有值。缺該學年值的學校在學生數模式不畫（來源沒有該校，不是 0 人）。 */
export function schoolEnrollmentFilter(params: SchoolParams = {}): unknown[] {
  const mode = schoolModeAt(params.mode);
  const year = schoolYearAt(params.year);
  const scope = SCOPE_BY_INDEX[params.scope ?? 0];
  if (!mode || year === null || !scope) return ["==", ["get", "level"], "__unknown_param__"];
  const levels = params.levelMask === undefined ? [...SCHOOL_LEVEL_DEFAULT] : selectedMultiSelectValues(params.levelMask, SCHOOL_LEVEL_VALUES);
  if (levels.length === 0) return ["==", ["get", "level"], "__multi_select_none__"];
  const scopeFilter: unknown[] = scope === "all" ? ["has", "level"]
    : scope === "mini50" ? ["==", ["get", "mini50"], true]
    : scope === "remote" ? ["has", "remote_class"]
    : ["==", ["get", "remote_class"], scope === "remote_special" ? "特偏" : "極偏"];
  return ["all", ["in", ["get", "level"], ["literal", levels]], scopeFilter, ...(mode === "enrolment" ? [hasNumber(sizeProperty(mode, year))] : [])];
}

// ── 點大小（半徑 px，平方根比例的分段線性；handoff：n=0→2、50→3.5、200→5.5、800→9、2000→13、≥4000→16）──
export const SCHOOL_SIZE_STOPS = [[0, 2], [50, 3.5], [200, 5.5], [800, 9], [2000, 13], [4000, 16]] as const;
/** 圖例用的三個代表學生數。 */
export const SCHOOL_SIZE_CLASSES = [50, 500, 2000] as const;
/** 圖例用：z12 的圓半徑（px）＝分段線性內插 × 大小滑桿。 */
export function schoolLegendRadius(n: number, scale = 1): number {
  const stops = SCHOOL_SIZE_STOPS;
  let r: number = stops[stops.length - 1]![1];
  for (let i = 1; i < stops.length; i += 1) {
    const [x1, y1] = stops[i]!; const [x0, y0] = stops[i - 1]!;
    if (n <= x1) { r = y0 + ((n - x0) / (x1 - x0)) * (y1 - y0); break; }
  }
  return Math.round(r * scale * 10) / 10;
}
const FALLBACK_RADIUS = 3;
/** 無分級（灰色空心）圈的半徑（px，z12）。 */
export const NEUTRAL_RADIUS = 2.6;
const stepsBySize = (r: unknown, scale: number): unknown => ["interpolate", ["linear"], ["zoom"], 5, ["*", 0.45 * scale, r], 12, ["*", scale, r]];
const changeComparable = (): unknown => ["all", ["==", ["get", "chg_status"], "ok"], hasNumber("chg_pct")];
const indigenousKnown = (year: number): unknown => ["all", hasNumber(`ib${year}`), [">", ["get", `ib${year}`], 0]];
export function schoolEnrollmentRadius(params: SchoolParams = {}): unknown {
  const mode = schoolModeAt(params.mode);
  const year = schoolYearAt(params.year);
  const scale = params.scale ?? 1;
  if (!mode || year === null) return 0;
  const property = sizeProperty(mode, year);
  // 缺值（沒有該學年的數字）用固定小半徑，不當 0 人畫成最小點
  const byN = ["case", hasNumber(property), ["interpolate", ["linear"], ["get", property], ...SCHOOL_SIZE_STOPS.flat()], FALLBACK_RADIUS];
  // 十年增減、原住民級距模式：沒有分級的點（不可比、無基期、無資料）固定小圈，不依學生數放大去蓋住有資料的學校
  if (mode === "change") return stepsBySize(["case", changeComparable(), byN, NEUTRAL_RADIUS], scale);
  if (mode === "indigenous") return stepsBySize(["case", indigenousKnown(year), byN, NEUTRAL_RADIUS], scale);
  return ["interpolate", ["linear"], ["zoom"], 5, ["*", 0.45 * scale, byN], 12, ["*", scale, byN]];
}

// ── 顏色 ──
export const SCHOOL_CHANGE_CLASSES = [
  { max: -30, label: "−30% 以下" }, { max: -10, label: "−30～−10%" }, { max: 0, label: "−10～0%" },
  { max: 10, label: "0～+10%" }, { max: 30, label: "+10～+30%" }, { max: Infinity, label: "+30% 以上" },
] as const;
const CHANGE_BREAKS = [-30, -10, 0, 10, 30] as const;
/** 原住民學生占比級距：1＝5 人以上且 <10%、2＝10–<30%、3＝30–<60%、4＝≥60%；0＝人數過少（少於 5 人）或沒有該校資料。精確人數與占比不輸出。 */
export const SCHOOL_INDIGENOUS_CLASSES = [
  { code: 1, label: "未滿 10%" }, { code: 2, label: "10～30%" }, { code: 3, label: "30～60%" }, { code: 4, label: "60% 以上" },
] as const;
const themeOf = (dark: boolean) => (dark ? "dark" : "light");
export const schoolNeutral = (dark: boolean) => MAP_CATEGORICAL.neutral[themeOf(dark)];
export const schoolChangeColors = (dark: boolean) => DIVERGING_SCHOOL_CHANGE_6[themeOf(dark)];
export const schoolIndigenousColors = (dark: boolean) => SCHOOL_INDIGENOUS_SHARE_4[themeOf(dark)];

export function schoolEnrollmentColor(dark: boolean, params: SchoolParams = {}): unknown {
  const mode = schoolModeAt(params.mode);
  const year = schoolYearAt(params.year);
  const neutral = schoolNeutral(dark);
  if (!mode || year === null) return neutral;
  if (mode === "enrolment") {
    return ["match", ["get", "level"], ...SCHOOL_LEVEL_OPTIONS.flatMap((option) => [option.value, option.color[themeOf(dark)]]), neutral];
  }
  if (mode === "change") {
    // 只有 chg_status＝ok 才有增減；不可比、無基期、基期 0 人、高中職（不做十年增減）一律中性灰，不當 0%
    const colors = schoolChangeColors(dark);
    return ["case", changeComparable(),
      ["step", ["get", "chg_pct"], colors[0], CHANGE_BREAKS[0], colors[1], CHANGE_BREAKS[1], colors[2], CHANGE_BREAKS[2], colors[3], CHANGE_BREAKS[3], colors[4], CHANGE_BREAKS[4], colors[5]],
      NEUTRAL_FILL];
  }
  const purples = schoolIndigenousColors(dark);
  const property = `ib${year}`;
  return ["case", hasNumber(property),
    ["match", ["get", property], 1, purples[0], 2, purples[1], 3, purples[2], 4, purples[3], NEUTRAL_FILL],
    NEUTRAL_FILL];
}

/** 無分級的點：填色全透明，只留灰色細框（空心），疊在有資料的點下面也不擋。 */
export const NEUTRAL_FILL = "rgba(0,0,0,0)";
/** 描邊：無分級的點用灰色細框，其餘維持白／深色框。灰框要寫成明確分支：withPointSpec 會把 fallback 換成標準外框。 */
export function schoolEnrollmentStroke(dark: boolean, params: SchoolParams = {}): { color: unknown; width: unknown } {
  const mode = schoolModeAt(params.mode);
  const year = schoolYearAt(params.year);
  const normal = dark ? "#0f172a" : "#fff";
  // zoom 只能當最外層 interpolate 的輸入：先依 zoom 插值，兩端各放一個 case
  const widthBy = (known: unknown) => ["interpolate", ["linear"], ["zoom"], 5, ["case", known, 0.3, 0.8], 12, ["case", known, 0.8, 1.2]];
  if (mode === "change") return { color: ["case", ["!", changeComparable()], schoolNeutral(dark), normal], width: widthBy(changeComparable()) };
  if (mode === "indigenous" && year !== null) return { color: ["case", ["!", indigenousKnown(year)], schoolNeutral(dark), normal], width: widthBy(indigenousKnown(year)) };
  return { color: normal, width: ["interpolate", ["linear"], ["zoom"], 5, 0.3, 12, 0.8] };
}
/** 繪製順序：有分級的畫在上、無分級的在下；同組內學生數大的在下，小校不被大校蓋住（circle-sort-key，值大者在上）。 */
export const SCHOOL_SORT_KEY = ["+",
  ["case", ["all", ["==", ["get", "chg_status"], "ok"], ["==", ["typeof", ["get", "chg_pct"]], "number"]], 1000, 0],
  ["case", ["==", ["typeof", ["get", "ib114"]], "number"], ["case", [">", ["get", "ib114"], 0], 500, 0], 0],
  ["-", 0, ["case", ["==", ["typeof", ["get", "n114"]], "number"], ["get", "n114"], 0]]] as const;
