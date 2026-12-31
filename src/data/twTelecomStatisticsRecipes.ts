// 台灣統計：電信信令人口（鄉鎮／縣市；平日・假日停留／活動人數與三個比率；2020-11、2023-11、2025-09）（2026-12-30）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twTelecom
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twTelecomStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

const METRICS = ["WeekdayNight", "WeekdayDay", "WeekendNight", "WeekendDay", "WeekdayDayNightRatio", "WeekendDayRatio", "NightRegisteredRatio"] as const;
export type TwTelecomStatisticsLayerKey = `statsTelecom${"Township" | "County"}${typeof METRICS[number]}`;
export const TW_TELECOM_ENABLED_STATISTICS_KEYS: readonly TwTelecomStatisticsLayerKey[] =
  (["Township", "County"] as const).flatMap((level) => METRICS.map((metric) => `statsTelecom${level}${metric}` as const));

export const TW_TELECOM_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
