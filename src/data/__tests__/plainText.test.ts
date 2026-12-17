/**
 * 讀者看得到的圖層說明不可夾帶技術字眼（2026-12-17 站主拍板全站白話）。
 *
 * - 「說明・來源」頂端的說明（manifest `description`，經 humanizeStatisticsText 換掉邊界代碼後的樣子）
 * - 派生分析區塊（`upstream.processingText`；pulse_only 層有技術版 processing 的就必須有白話版）
 *
 * 技術版 `upstream.processing` 不受限：搜尋、MCP、capability-audit 讀它。
 * 不在圖層清單的 orphan（section === null）讀者看不到，不檢查。
 * 判準見 `src/data/plainTextGuard.ts`；還沒改完的列在 PENDING，改好就要移出（測試會擋）。
 */
import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST } from "../layerManifest";
import { loadAllPacks } from "../../countries/packs";
import { UPSTREAM_REGISTRY } from "../upstreamRegistry";
import { resolveSourceText } from "../layerSourceInfo";
import { humanizeStatisticsText } from "../statisticsLabels";
import { technicalTerms } from "../plainTextGuard";

await loadAllPacks();

/** 尚待改寫（只減不增）。 */
const PENDING_DESCRIPTION = new Set<string>([
  "statsCrimeCarTheftCasesCounty",
  "statsCrimeCarTheftCasesTownship",
  "statsCrimeCarTheftPer100kCounty",
  "statsCrimeCarTheftPer100kTownship",
  "statsCrimeDrugCasesCounty",
  "statsCrimeDrugCasesTownship",
  "statsCrimeDrugPer100kCounty",
  "statsCrimeDrugPer100kTownship",
  "statsCrimeMotorcycleTheftCasesTownship",
  "statsCrimeMotorcycleTheftPer100kTownship",
  "statsCrimeRobberyCasesCounty",
  "statsCrimeRobberyCasesTownship",
  "statsCrimeRobberyPer100kCounty",
  "statsCrimeRobberyPer100kTownship",
  "statsCrimeSexualAssaultCasesCounty",
  "statsCrimeSexualAssaultCasesTownship",
  "statsCrimeSexualAssaultPer100kCounty",
  "statsCrimeSexualAssaultPer100kTownship",
  "statsCrimeSnatchingCasesCounty",
  "statsCrimeSnatchingCasesTownship",
  "statsCrimeSnatchingPer100kCounty",
  "statsCrimeSnatchingPer100kTownship",
  "statsCultureStreetPerformersCounty",
  "statsCultureStreetPerformersTown",
  "statsDebitMerchantAddresses",
  "statsDebitMerchants",
  "statsDebitMerchantsExclBulk",
  "statsDebitMerchantsPer10k",
  "statsDemographicsCountyAgingIndex",
  "statsDemographicsCountyCrudeBirthRate",
  "statsDemographicsCountyCrudeDeathRate",
  "statsDemographicsCountyCrudeDivorceRate",
  "statsDemographicsCountyCrudeMarriageRate",
  "statsDemographicsCountyForeignOriginShare",
  "statsDemographicsCountyHouseholdSize",
  "statsDemographicsCountyIndigenousShare",
  "statsDemographicsCountyMedianAge",
  "statsDemographicsCountyNaturalIncreaseRate",
  "statsDemographicsCountyNetMigrationRate",
  "statsDemographicsCountyPopulationDensity",
  "statsDemographicsTownshipAgingIndex",
  "statsDemographicsTownshipCrudeBirthRate",
  "statsDemographicsTownshipCrudeDeathRate",
  "statsDemographicsTownshipCrudeDivorceRate",
  "statsDemographicsTownshipCrudeMarriageRate",
  "statsDemographicsTownshipForeignOriginShare",
  "statsDemographicsTownshipHouseholdSize",
  "statsDemographicsTownshipIndigenousShare",
  "statsDemographicsTownshipMedianAge",
  "statsDemographicsTownshipNaturalIncreaseRate",
  "statsDemographicsTownshipNetMigrationRate",
  "statsDemographicsTownshipPopulationDensity",
  "statsDemographicsVillageAgingIndex",
  "statsDemographicsVillageHouseholdSize",
  "statsDemographicsVillageIndigenousShare",
  "statsDemographicsVillageMedianAge",
  "statsDemographicsVillagePopulationDensity",
  "statsEducationCountyClassCount",
  "statsEducationCountyInstitutionCount",
  "statsEducationCountySmallSchoolCount",
  "statsEducationCountySmallSchoolSharePct",
  "statsEducationCountyStaffCount",
  "statsEducationCountyStudentCount",
  "statsEducationCountyStudentTeacherRatio",
  "statsEducationCountyStudentYearChange",
  "statsEducationCountyStudentYearChangePct",
  "statsEducationCountyStudentsPerClass",
  "statsEducationCountyTeacherCount",
  "statsFinanceEstablishments",
  "statsFinanceEstablishmentsPer10k",
  "statsFinanceUnderserved",
  "statsFinanceUnderservedInstitutions",
  "statsFinancialBranches",
  "statsFinancialBranchesPer10k",
  "statsGbHousePrice",
  "statsGbHousePriceChange",
  "statsGbPrivateRent",
  "statsGbPrivateRentChange",
  "statsIeAgeOldShareEd",
  "statsIeAgeOldShareLa",
  "statsIeAgeWorkingShareEd",
  "statsIeAgeWorkingShareLa",
  "statsIeAgeYoungShareEd",
  "statsIeAgeYoungShareLa",
  "statsIeDegreeShareEd",
  "statsIeDegreeShareLa",
  "statsIeEmploymentRateEd",
  "statsIeEmploymentRateLa",
  "statsIeOwnerOccupiedEd",
  "statsIeOwnerOccupiedLa",
  "statsIeParticipationRateEd",
  "statsIeParticipationRateLa",
  "statsIePrivateRentedEd",
  "statsIePrivateRentedLa",
  "statsIeSocialRentedEd",
  "statsIeSocialRentedLa",
  "statsIeUnemploymentRateEd",
  "statsIeUnemploymentRateLa",
  "statsIncomeTaxMean",
  "statsIncomeTaxMedian",
  "statsIncomeTaxQ1",
  "statsIncomeTaxQ3",
  "statsIncomeTaxTotal",
  "statsIncomeTaxUnits",
  "statsLandslideAreaCounty",
  "statsLandslideCountCounty",
  "statsLivestockFarmCountTownship",
  "statsLivestockHeadCountTownship",
  "statsOpenDataCoordDatasets",
  "statsOpenDataCoordShare",
  "statsOpenDataDatasets",
  "statsOpenDataSpatialShare",
  "statsOpenDataThemesWithCoords",
  "statsSlopeWorksCostCounty",
  "statsSwcDisasterLossCounty",
  "statsTaisugarAnnouncedArea",
  "statsTaisugarAnnouncedListings",
  "statsTaisugarAnnouncedParcels",
  "statsTaisugarRentableArea",
  "statsTaisugarRentableParcels",
  "statsTelecomFraudCasesTownship",
  "statsTelecomFraudPer100kTownship",
]);
const PENDING_PROCESSING_TEXT = new Set<string>([]);

const zh = { active: "zh-TW" as const, lookup: () => null };
const visible = Object.entries(LAYER_MANIFEST as Record<string, { section: unknown; description?: string }>)
  .filter(([, e]) => e.section !== null);

function check(problems: Map<string, string[]>, pending: Set<string>) {
  const unexpected = [...problems].filter(([key]) => !pending.has(key)).map(([key, hits]) => `${key}：${hits.join("、")}`);
  const fixed = [...pending].filter((key) => !problems.has(key));
  expect(unexpected, "讀者看得到的說明含技術字眼").toEqual([]);
  expect(fixed, "已改好，請從 PENDING 移除").toEqual([]);
}

describe("讀者看得到的圖層說明是白話", () => {
  it("description 不含技術字眼", () => {
    const problems = new Map<string, string[]>();
    for (const [key, e] of visible) {
      const hits = technicalTerms(humanizeStatisticsText(e.description ?? ""));
      if (hits.length) problems.set(key, hits);
    }
    check(problems, PENDING_DESCRIPTION);
  });

  it("派生分析區塊顯示的 processingText 必填且不含技術字眼", () => {
    const problems = new Map<string, string[]>();
    for (const [key] of visible) {
      const ref = UPSTREAM_REGISTRY[key as keyof typeof UPSTREAM_REGISTRY];
      if (ref?.status !== "pulse_only") continue;
      if (!ref.processingText) {
        if (ref.processing) problems.set(key, ["有技術版 processing 但缺白話 processingText"]);
        continue;
      }
      const hits = technicalTerms(resolveSourceText(ref.processingText, zh));
      if (hits.length) problems.set(key, hits);
    }
    check(problems, PENDING_PROCESSING_TEXT);
  });
});
