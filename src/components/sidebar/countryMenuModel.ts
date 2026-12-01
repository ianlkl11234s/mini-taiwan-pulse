/**
 * 國家選單的純邏輯（spec §5.41，2026-12-01 搜尋／分洲／圖層數）：圖層數計數、搜尋比對、依洲分組。
 * 不碰 React、不載入國家包，單元測試在 `components/__tests__/countryMenuModel.test.ts`。
 */
import type { CountryRegion } from "../../constants/countries";

/** 分組順序（空的組不畫）。 */
export const REGION_ORDER: readonly CountryRegion[] = ["asia_pacific", "europe", "americas", "africa", "middle_east"];

/** 組名 i18n 鍵（寫成字面值，i18n 的「沒人用的 key」檢查才找得到）。 */
export const REGION_LABEL_KEYS = {
  asia_pacific: "country.region.asia_pacific",
  europe: "country.region.europe",
  americas: "country.region.americas",
  africa: "country.region.africa",
  middle_east: "country.region.middle_east",
} as const satisfies Record<CountryRegion, string>;

/**
 * 某國「這位使用者看得到」的圖層數：圖層入口主題樹裡的圖層 key（不含統計、世界、模擬）去重後，
 * 非站主扣掉站主限定（gated）圖層。
 */
export function countVisibleLayers(keys: Iterable<string>, gated: ReadonlySet<string>, isOwner: boolean): number {
  const seen = new Set<string>();
  for (const key of keys) {
    if (!isOwner && gated.has(key)) continue;
    seen.add(key);
  }
  return seen.size;
}

export interface SearchableCountry {
  code: string;
  name: { zh: string; en: string; local: string };
}

const norm = (text: string) => text.trim().toLocaleLowerCase();

/** 比對目前語系國名、英文名、當地名、兩字國碼（不分大小寫）；空字串＝全部符合。 */
export function matchesCountry(country: SearchableCountry, localizedName: string, query: string): boolean {
  const q = norm(query);
  if (!q) return true;
  return [localizedName, country.name.zh, country.name.en, country.name.local, country.code].some((text) => norm(text).includes(q));
}

export function filterCountries<T extends SearchableCountry>(countries: readonly T[], query: string, localizedName: (country: T) => string): T[] {
  return countries.filter((country) => matchesCountry(country, localizedName(country), query));
}

export interface RegionGroup<T> {
  region: CountryRegion;
  countries: T[];
}

/** 依洲分組：組順序固定為 `REGION_ORDER`，空組不出現，組內維持輸入順序（＝`COUNTRIES` 原順序）。 */
export function groupByRegion<T extends { region: CountryRegion }>(countries: readonly T[]): RegionGroup<T>[] {
  return REGION_ORDER.map((region) => ({ region, countries: countries.filter((country) => country.region === region) })).filter((group) => group.countries.length > 0);
}
