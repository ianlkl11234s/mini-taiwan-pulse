// 台灣統計：學校與升學（國小學生數［鄉鎮］、高中職應屆畢業生升學率與未升學未就業比率［縣市］；民國學年）（2026-12-19）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twSchools（先跑 stage_tw_schools_lifelong_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twSchoolsStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_SCHOOLS_ENABLED_STATISTICS_KEYS = [
  "statsEducationTownshipElementaryStudents", "statsEducationCountySeniorProgression", "statsEducationCountySeniorNeither",
] as const;
export type TwSchoolsStatisticsLayerKey = typeof TW_SCHOOLS_ENABLED_STATISTICS_KEYS[number];

export const TW_SCHOOLS_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
