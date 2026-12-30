/**
 * PF-7：統計配方「同步目錄」派生規則（唯一實作）。
 *
 * 交付的完整配方 JSON（`agriStatisticsRecipes.json`／`socialStatisticsRecipes.json`）仍是 SSOT，
 * 但其中 `release_options` 等大欄位只在開統計圖層／切換期別／研究查詢時才需要，改為 dynamic import。
 * 首屏需要的名稱、群組、圖例、來源與期別摘要由本檔從同一份 SSOT 派生成 `*.catalog.json`：
 * - 產生：`npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts`
 * - 一致性：`src/data/__tests__/statisticsRecipeCatalog.test.ts` 以本函式重算並比對已提交的 catalog。
 * 本檔不得 import 任何配方 JSON，避免把明細拉回首屏。
 */

export interface StatisticsReleaseRef {
  release_id: string;
  period_start: string;
  period_end: string;
  dimensions: Record<string, string>;
}

export interface StatisticsReleaseSummary {
  /** `release_options.length`（含未公開者；公開與否仍由執行期 release 清單交集決定）。 */
  count: number;
  /** `release_options[0]`（交付原始順序的第一筆，不是最新期）；沒有選項時為 null。 */
  first: StatisticsReleaseRef | null;
  /** 只有選項帶 `dimensions.education_stage` 時才存在；latest 依 period_end、period_start 由新到舊穩定排序。 */
  education_stages?: Record<string, { count: number; latest: StatisticsReleaseRef }>;
  /** 只有 spec 帶 `periodCount` 時才存在：不重複的（period_start, period_end）數（atlas 的「N 個已交付期別」）。 */
  period_count?: number;
}

type ReleaseOptionLike = { release_id: string; period_start: string; period_end: string; dimensions: Record<string, string> };
type RecipeLike = { release_options: readonly ReleaseOptionLike[] } & Record<string, unknown>;
type RecipeDocumentLike = { recipes: readonly RecipeLike[] } & Record<string, unknown>;

/** 只保留 exact selector 身分，不帶 bundle_path／coverage／health 等明細欄位。 */
function releaseRef(option: ReleaseOptionLike): StatisticsReleaseRef {
  return { release_id: option.release_id, period_start: option.period_start, period_end: option.period_end, dimensions: option.dimensions };
}

export function summarizeStatisticsReleaseOptions(options: readonly ReleaseOptionLike[], { periodCount = false }: { periodCount?: boolean } = {}): StatisticsReleaseSummary {
  const summary: StatisticsReleaseSummary = { count: options.length, first: options[0] ? releaseRef(options[0]) : null };
  if (periodCount) summary.period_count = new Set(options.map((option) => `${option.period_start}|${option.period_end}`)).size;
  const byStage = new Map<string, ReleaseOptionLike[]>();
  for (const option of options) {
    const stage = option.dimensions.education_stage;
    if (typeof stage !== "string") continue;
    byStage.set(stage, [...(byStage.get(stage) ?? []), option]);
  }
  if (byStage.size > 0) {
    summary.education_stages = Object.fromEntries([...byStage].map(([stage, stageOptions]) => {
      const latest = [...stageOptions].sort((a, b) => b.period_end.localeCompare(a.period_end) || b.period_start.localeCompare(a.period_start))[0]!;
      return [stage, { count: stageOptions.length, latest: releaseRef(latest) }];
    }));
  }
  return summary;
}

/**
 * 目錄 = 完整文件去掉 `omitRecipeKeys`（預設連 release_options 一起移除，並加上 release_summary）。
 * `keepReleaseOptions`（PF-10 勞動）：release_options 首屏就要用且很小，原樣保留、不加 summary，只去掉 omitRecipeKeys。
 * `periodCount`：summary 另帶不重複期別數（atlas 首屏的「N 個已交付期別」頻率字串要用）。
 */
export function deriveStatisticsRecipeCatalog(
  document: RecipeDocumentLike,
  omitRecipeKeys: readonly string[],
  generatedFrom: string,
  options: { keepReleaseOptions?: boolean; periodCount?: boolean } = {},
): Record<string, unknown> {
  const omit = new Set(options.keepReleaseOptions ? omitRecipeKeys : ["release_options", ...omitRecipeKeys]);
  return {
    ...document,
    catalog_generated_from: generatedFrom,
    catalog_generator: "src/data/statisticsRecipeCatalog.ts via scripts/statistics/build_statistics_recipe_catalogs.ts",
    recipes: document.recipes.map((recipe) => ({
      ...Object.fromEntries(Object.entries(recipe).filter(([key]) => !omit.has(key))),
      ...(options.keepReleaseOptions ? {} : { release_summary: summarizeStatisticsReleaseOptions(recipe.release_options, { periodCount: options.periodCount }) }),
    })),
  };
}

/**
 * 各家族從目錄移到明細的欄位；目錄與明細一致性測試共用這份設定。
 * - agri／social：明細（release_options 等）由 statisticsRecipeDetails 依家族 dynamic import。
 * - labor（PF-10）：release_options 首屏即用（STATISTICS_RECIPES 的 frequency／dimensions）故保留；
 *   `fragment_context` 是交付紀錄，前端執行期無讀取者，只留在交付 JSON（SSOT），不進 bundle。
 * - environment：同 labor 保留 release_options（STATISTICS_RECIPES 預設 dimensions 與期別白名單首屏即用）；
 *   `delivery`（breaks 依據、raw SHA、coverage 收據）只留在交付 JSON。
 * - demographics：同 labor 保留 release_options；`fragment_context`／`source_fragment` 是交付收據，只留在交付 JSON。
 * - addiction：同 environment 保留 release_options；`delivery`（breaks 依據、觀察狀態計數、raw SHA 收據）只留在交付 JSON。
 * - landslide：同 addiction 保留 release_options；`delivery`（觀察狀態計數、raw SHA 收據）只留在交付 JSON。
 * - atlas 六家族（health／fiscal／indigenousRural／sports／hazard／marine）與治安 crime：同 landslide；release_options 帶 dimensions，首屏即用。
 * - 臺北市局處 taipeiAgency：月資料 9,696 個 selector（產業別一層 6,216 個），同 agri 移到明細按需載入；
 *   summary 帶 period_count 供首屏頻率字串，`delivery` 也只留在交付 JSON。
 * - Roadmap 第二批 culture（G23 街頭藝人）、stateAssets（G16 國有資產，251 selector）、financeAccess（G10 金融可及性，144 selector）：同 crime，selector 少、首屏即用。
 * - financeAccessExt（G10 延伸，1,175 selector；兩個金融卡交易層各 531 期×類型）：catalog 約 0.36 MB，仍小於 demographics 的 0.9 MB 內嵌目錄，
 *   且 Statistics 首屏要期別與交易類型維度，故同 financeAccess 保留 release_options。
 * - 死因 mortality（G20）：縣市 2,322＋鄉鎮 1,541＝3,863 個 selector（死因 43×性別×期別），同 taipeiAgency 按需載入。
 * - 英國 gb（2026-10-29，ONS LAD 361 區，100 selector）：同 crime，selector 少、首屏即用；`delivery`（草稿斷點、狀態計數、bundle 路徑）只留在交付 JSON。
 * - 南韓 kr（2026-10-31，道級 16／市郡區 256，33 selector）：同 gb。
 * - 加拿大 ca（2026-11-04，省／地區 13／普查區 293，24 selector）：同 gb。
 * - 愛爾蘭 ie（2026-11-07，地方政府 31／選舉分區 3,420，38 selector）：同 gb。
 * - 選舉 election（2026-11-04，村里／鄉鎮／縣市，390 selector）：同 gb。
 * - comparison 不拆：172/188 筆只有 1 個 release_option，改 summary 反而更大；其餘欄位首屏皆需要。
 */
export const STATISTICS_RECIPE_CATALOG_SPECS = [
  { family: "agri", source: "src/data/agriStatisticsRecipes.json", catalog: "src/data/agriStatisticsRecipes.catalog.json", omitRecipeKeys: [], keepReleaseOptions: false },
  { family: "social", source: "src/data/socialStatisticsRecipes.json", catalog: "src/data/socialStatisticsRecipes.catalog.json", omitRecipeKeys: ["fragment_context"], keepReleaseOptions: false },
  { family: "labor", source: "src/data/laborStatisticsRecipes.json", catalog: "src/data/laborStatisticsRecipes.catalog.json", omitRecipeKeys: ["fragment_context"], keepReleaseOptions: true },
  { family: "environment", source: "src/data/environmentStatisticsRecipes.json", catalog: "src/data/environmentStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "demographics", source: "src/data/demographicsStatisticsRecipes.json", catalog: "src/data/demographicsStatisticsRecipes.catalog.json", omitRecipeKeys: ["fragment_context", "source_fragment"], keepReleaseOptions: true },
  { family: "addiction", source: "src/data/addictionStatisticsRecipes.json", catalog: "src/data/addictionStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "landslide", source: "src/data/landslideStatisticsRecipes.json", catalog: "src/data/landslideStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "health", source: "src/data/healthStatisticsRecipes.json", catalog: "src/data/healthStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "fiscal", source: "src/data/fiscalStatisticsRecipes.json", catalog: "src/data/fiscalStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "indigenousRural", source: "src/data/indigenousRuralStatisticsRecipes.json", catalog: "src/data/indigenousRuralStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "sports", source: "src/data/sportsStatisticsRecipes.json", catalog: "src/data/sportsStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "hazard", source: "src/data/hazardStatisticsRecipes.json", catalog: "src/data/hazardStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "marine", source: "src/data/marineStatisticsRecipes.json", catalog: "src/data/marineStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "crime", source: "src/data/crimeStatisticsRecipes.json", catalog: "src/data/crimeStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "taipeiAgency", source: "src/data/taipeiAgencyStatisticsRecipes.json", catalog: "src/data/taipeiAgencyStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: false, periodCount: true },
  { family: "mortality", source: "src/data/mortalityStatisticsRecipes.json", catalog: "src/data/mortalityStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: false, periodCount: true },
  { family: "culture", source: "src/data/cultureStatisticsRecipes.json", catalog: "src/data/cultureStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twExtB1", source: "src/data/twExtB1StatisticsRecipes.json", catalog: "src/data/twExtB1StatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twExtB2", source: "src/data/twExtB2StatisticsRecipes.json", catalog: "src/data/twExtB2StatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twExtB4", source: "src/data/twExtB4StatisticsRecipes.json", catalog: "src/data/twExtB4StatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twGapfill", source: "src/data/twGapfillStatisticsRecipes.json", catalog: "src/data/twGapfillStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twElec", source: "src/data/twElecStatisticsRecipes.json", catalog: "src/data/twElecStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twTraffic", source: "src/data/twTrafficStatisticsRecipes.json", catalog: "src/data/twTrafficStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twSchools", source: "src/data/twSchoolsStatisticsRecipes.json", catalog: "src/data/twSchoolsStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twEnergy1", source: "src/data/twEnergyStatisticsRecipes.json", catalog: "src/data/twEnergyStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twLifelong1", source: "src/data/twLifelongStatisticsRecipes.json", catalog: "src/data/twLifelongStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twTelecom", source: "src/data/twTelecomStatisticsRecipes.json", catalog: "src/data/twTelecomStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twEdu", source: "src/data/twEduStatisticsRecipes.json", catalog: "src/data/twEduStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twAdminRollup", source: "src/data/twAdminRollupStatisticsRecipes.json", catalog: "src/data/twAdminRollupStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "twExtB5", source: "src/data/twExtB5StatisticsRecipes.json", catalog: "src/data/twExtB5StatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "openData", source: "src/data/openDataStatisticsRecipes.json", catalog: "src/data/openDataStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "stateAssets", source: "src/data/stateAssetsStatisticsRecipes.json", catalog: "src/data/stateAssetsStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "financeAccess", source: "src/data/financeAccessStatisticsRecipes.json", catalog: "src/data/financeAccessStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "financeAccessExt", source: "src/data/financeAccessExtStatisticsRecipes.json", catalog: "src/data/financeAccessExtStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "gb", source: "src/data/gbStatisticsRecipes.json", catalog: "src/data/gbStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "kr", source: "src/data/krStatisticsRecipes.json", catalog: "src/data/krStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "ca", source: "src/data/caStatisticsRecipes.json", catalog: "src/data/caStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "ie", source: "src/data/ieStatisticsRecipes.json", catalog: "src/data/ieStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
  { family: "election", source: "src/data/electionStatisticsRecipes.json", catalog: "src/data/electionStatisticsRecipes.catalog.json", omitRecipeKeys: ["delivery"], keepReleaseOptions: true },
] as const;
