/**
 * 鄉鎮檔案的圖表資料（town_details_20261224.json，約 870 KB）：人口金字塔、出生與死亡率年序列、婚姻與教育與行業組成、所得趨勢。
 * 只有展開或捲到圖表時才載入（TownProfileCharts 的 DetailSlot），不跟 town_profiles 一起抓；失敗要顯示錯誤、不能變成 0。
 * 這裡只放契約、載入與把陣列變成圖表模型的純函式；畫圖在 TownProfileCharts.tsx。
 * 契約正本：taipei-gis-analytics …/tw_h3_grid_20261216/FRONTEND_HANDOFF.md §9、§13（pres）。
 */
import { withLoading } from "../lib/loadingRegistry";
import type { TerritoryLang } from "./territoryAttributes";

/** 鄉鎮檔案（小檔）與六角格（大檔）各有自己的版本標籤：第 2 批只換了鄉鎮檔案，格子仍用 20261215 */
export const TOWN_DETAILS_URL = "./geo/h3_territory/town_details_20261224.json";

export interface TrilingualLabel { zh: string; en: string; ja: string }
export interface PyramidData { m: number[]; f: number[] }
export interface VitalData { years: number[]; birth_rate: (number | null)[]; death_rate: (number | null)[]; births: (number | null)[]; deaths: (number | null)[] }
export interface CompositionData<K extends string> { n15: number; pct: Record<K, number | null>; n: Record<K, number | null> }
export interface IncomeData { years: number[]; median_wan: (number | null)[] }
export interface IndustryData { emp: number; pct: Record<"agri" | "industry" | "service", number> | null; detail_pct: Record<string, number> | null }
/** 總統選舉三屆：各黨得票率（%）；民眾黨 2016、2020 沒有候選人＝null；other 每屆名單不同，不畫 */
export interface PresData { years: number[]; dpp: (number | null)[]; kmt: (number | null)[]; tpp: (number | null)[]; other: (number | null)[] }
/** 逐年成交單價中位數（萬元／坪）與筆數：筆數 <30 的年份 med 為 null（畫成斷點，不是 0）；2026 只到 9 月 */
export interface HpData { years: number[]; med: (number | null)[]; n: (number | null)[] }
/** 國小與國中學生數逐年（學年起始的西元年；依學校所在地；null＝該年沒有資料，不是 0） */
export interface StudentData { years: number[]; elem: (number | null)[]; junior: (number | null)[] }
/** 逐月推估氣溫（℃）與雨量（mm），1–12 月 */
export interface ClimateData { t: (number | null)[]; p: (number | null)[] }
/** 逐年停班、停課天數 */
export interface ClosureData { years: number[]; work: (number | null)[]; school: (number | null)[] }
export interface TrendData { pop_years: number[]; pop: (number | null)[]; old_pct: (number | null)[]; kwh_years: number[]; kwh: (number | null)[] }
export interface CompanyData { years: number[]; setup: (number | null)[]; exit: (number | null)[] }
export interface TownDetail {
  company?: CompanyData | null;
  /** 育兒條件各項的全台位置：[0–1 位置, 由高到低名次, 有值數] */
  child_pos?: Record<string, [number, number, number] | null> | null;
  climate?: ClimateData | null;
  closure?: ClosureData | null;
  trend?: TrendData | null;
  stu?: StudentData | null;
  pyramid: PyramidData | null; vital: VitalData | null;
  marital: CompositionData<"single" | "married" | "divorced" | "widowed"> | null;
  edu: CompositionData<"grad" | "univ" | "college" | "senior" | "junior" | "primary" | "none"> | null;
  income: IncomeData | null; industry: IndustryData | null;
  pres: PresData | null;
  hp?: HpData | null;
}
export interface TownDetailsFile {
  _schema: { version: string; labels: Record<string, Record<string, TrilingualLabel>>; pres_labels?: Record<string, TrilingualLabel> };
  towns: Record<string, TownDetail>;
}

let promise: Promise<TownDetailsFile> | null = null;
/** 第一次需要圖表才抓；註冊 loadingRegistry；失敗可重試（下次呼叫重抓）。契約不符也算失敗 */
export function loadTownDetails(label: string): Promise<TownDetailsFile> {
  if (!promise) {
    promise = withLoading("territory-town-details", label, fetch(TOWN_DETAILS_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<TownDetailsFile>;
    }).then((data) => {
      if (!data?._schema?.labels || !data.towns) throw new Error("town_details 契約不符");
      return data;
    })).catch((err) => { promise = null; throw err; });
  }
  return promise;
}
/** 測試用：清掉模組層快取 */
export function resetTownDetailsCache(): void { promise = null; }

export const detailOf = (file: TownDetailsFile, code: string | null | undefined): TownDetail | null => (code ? file.towns[code] ?? null : null);

// ── 金字塔 ────────────────────────────────────────────────────────
export interface PyramidBand { label: string; m: number; f: number }
export interface PyramidModel { bands: PyramidBand[]; max: number; male: number; female: number; total: number }
/** 5 歲一組（0–4 … 90–94），最後一組 95 歲以上（含 100 歲以上）；每組男女人數照原樣加總 */
export function pyramidModel(p: PyramidData | null): PyramidModel | null {
  if (!p || p.m.length !== 101 || p.f.length !== 101) return null;
  const bands: PyramidBand[] = [];
  for (let a = 0; a < 95; a += 5) {
    let m = 0, f = 0;
    for (let i = a; i < a + 5; i++) { m += p.m[i]!; f += p.f[i]!; }
    bands.push({ label: `${a}–${a + 4}`, m, f });
  }
  let m = 0, f = 0;
  for (let i = 95; i <= 100; i++) { m += p.m[i]!; f += p.f[i]!; }
  bands.push({ label: "95+", m, f });
  const male = bands.reduce((s, b) => s + b.m, 0), female = bands.reduce((s, b) => s + b.f, 0);
  return { bands, max: Math.max(1, ...bands.flatMap((b) => [b.m, b.f])), male, female, total: male + female };
}

// ── 組成橫條（婚姻、教育、農工服務）─────────────────────────────────
export interface StackSegment { key: string; label: string; pct: number }
export type StackId = "marital" | "edu" | "industry";
/** 各組成的固定順序（顏色依順序取，換鄉鎮不變色） */
export const STACK_ORDER: Record<StackId, readonly string[]> = {
  marital: ["single", "married", "divorced", "widowed"],
  edu: ["grad", "univ", "college", "senior", "junior", "primary", "none"],
  industry: ["agri", "industry", "service"],
};
const labelOf = (labels: TownDetailsFile["_schema"]["labels"], group: string, key: string, lang: TerritoryLang): string => {
  const l = labels[group]?.[key];
  return l ? (lang === "en" ? l.en : lang === "ja" ? l.ja : l.zh) : key;
};
/** 只給占比、不給等級；占比 0 的組不畫；全部沒有值（null）回 null（畫面寫未涵蓋，不畫成 0） */
export function stackModel(id: StackId, d: TownDetail | null, labels: TownDetailsFile["_schema"]["labels"], lang: TerritoryLang): StackSegment[] | null {
  let pct: Record<string, number | null> | null = null;
  if (id === "marital") pct = d?.marital?.pct ?? null;
  else if (id === "edu") pct = d?.edu?.pct ?? null;
  else pct = d?.industry?.pct ?? null;
  if (!pct) return null;
  const segs = STACK_ORDER[id].flatMap((k) => (typeof pct![k] === "number" && pct![k]! > 0 ? [{ key: k, label: labelOf(labels, id, k, lang), pct: pct![k] as number }] : []));
  return segs.length ? segs : null;
}

// ── 折線（出生率、死亡率、所得中位數）─────────────────────────────────
export interface SparkPoint { year: number; v: number | null }
export interface SparkModel { points: SparkPoint[]; max: number; first: SparkPoint | null; last: SparkPoint | null }
/** 缺值（null）保留為斷點，不補 0；全部缺值回 null */
export function sparkModel(years: number[] | undefined, values: (number | null)[] | undefined): SparkModel | null {
  if (!years || !values || years.length !== values.length) return null;
  const points = years.map((year, i) => ({ year, v: values[i] ?? null }));
  const valued = points.filter((p) => p.v !== null);
  if (valued.length === 0) return null;
  return { points, max: Math.max(...valued.map((p) => p.v!)), first: valued[0]!, last: valued[valued.length - 1]! };
}
/** 所得年份在檔內是民國年（108–112）：中文照寫，英日文換成西元 */
export const incomeYear = (y: number, lang: TerritoryLang): number => (y < 1000 && lang !== "zh-TW" ? y + 1911 : y);
