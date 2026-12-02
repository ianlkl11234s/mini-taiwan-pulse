/**
 * 國家選單的純邏輯（spec §5.41，2026-12-01 搜尋／分洲／圖層數）：圖層數計數、搜尋比對、依洲分組。
 * 不碰 React、不載入國家包，單元測試在 `components/__tests__/countryMenuModel.test.ts`。
 */
import type { CountryRegion } from "../../constants/countries";

/** 分組順序（空的組不畫）。 */
export const REGION_ORDER: readonly CountryRegion[] = [
  "east_asia", "southeast_asia", "south_asia", "oceania", "western_europe", "northern_europe", "southern_europe", "eastern_europe", "north_america", "latin_america_caribbean", "middle_east", "africa",
];

/** 組名 i18n 鍵（寫成字面值，i18n 的「沒人用的 key」檢查才找得到）。 */
export const REGION_LABEL_KEYS = {
  east_asia: "country.region.east_asia",
  southeast_asia: "country.region.southeast_asia",
  south_asia: "country.region.south_asia",
  oceania: "country.region.oceania",
  western_europe: "country.region.western_europe",
  northern_europe: "country.region.northern_europe",
  southern_europe: "country.region.southern_europe",
  eastern_europe: "country.region.eastern_europe",
  north_america: "country.region.north_america",
  latin_america_caribbean: "country.region.latin_america_caribbean",
  middle_east: "country.region.middle_east",
  africa: "country.region.africa",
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

/** 彈出層裡清單以外固定不捲的列高（px）：搜尋框下「在地球上看全部國家」一列（padding 7＋字高約 19＋邊框 1＋間距 4） */
export const COUNTRY_POPOVER_FIXED_ROWS = 36;

export interface PopoverPlacement {
  left: number;
  width: number;
  /** 往下長：距視窗上緣；往上長（下方空間不夠、上方較多）：只給 bottom（距視窗下緣） */
  top?: number;
  bottom?: number;
  maxHeight: number;
}

/**
 * 國家選單彈出層的位置（`position: fixed`，透過 portal 掛在 body，不被面板的 overflow 裁掉）。
 * `rect`＝選單那一列（含左右 padding）的視窗座標；左右各內縮 `inset` 對齊整列。
 * 預設往下長，高度上限＝min(cap, 視窗底部以上的可用高度)；下方不足 `flipBelow` 且上方更寬裕時改往上長（手機底部面板）。
 */
export function placeCountryPopover(
  rect: { left: number; right: number; top: number; bottom: number },
  viewportHeight: number,
  { inset = 12, gap = 6, margin = 12, cap = 520, floor = 160, flipBelow = 300, fixedRows = 0 } = {},
): PopoverPlacement {
  const below = viewportHeight - rect.bottom - gap - margin;
  const above = rect.top - gap - margin;
  // fixedRows：清單以外固定不捲的列（搜尋框下的地球總覽入口），算進下限與翻轉門檻，清單本身仍保有 floor／flipBelow 的高度
  const flipUp = below < flipBelow + fixedRows && above > below;
  const room = flipUp ? above : below;
  const base = { left: rect.left + inset, width: Math.max(0, rect.right - rect.left - inset * 2), maxHeight: Math.max(floor + fixedRows, Math.min(cap + fixedRows, room)) };
  return flipUp ? { ...base, bottom: viewportHeight - rect.top + gap } : { ...base, top: rect.bottom + gap };
}
