import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { canSelectMedicalStatisticsVariant, selectMedicalStatisticsVariant } from '../medicalStatisticsSelection';
import { regionalStatisticsStore } from '../regionalStatisticsStore';
import { layerVisibilityStore, buildDefaultVisibility } from '../layerVisibilityStore';
import { statisticsDisplayModeStore } from '../statisticsDisplayModeStore';
import { ensureStatisticsRecipeDetails } from '../../data/statisticsRecipeDetails';
import { STATISTICS_TOGGLE_GROUPS } from '../../data/medicalStatisticsGroups';
import { type StatisticsRenderKey } from '../../data/regionalStatisticsRecipes';
import { statisticsRecipe } from '../../data/statisticsSelection';
import { getAtlasRecipe } from '../../data/atlasStatisticsRecipes';
import { TW_ENERGY_ENABLED_STATISTICS_KEYS } from '../../data/twEnergyStatisticsRecipes';

beforeAll(() => ensureStatisticsRecipeDetails());
beforeEach(() => {
  statisticsDisplayModeStore.reset();
  layerVisibilityStore.setAll(buildDefaultVisibility());
});

const groupOf = (key: string) => (STATISTICS_TOGGLE_GROUPS.find((g) => g.options.some((o) => (o.key as string) === key))?.options ?? []).map((o) => o.key as string);
const seed = (from: string) => {
  regionalStatisticsStore.setSelection(from as never, null);
  regionalStatisticsStore.setSelection(from as never, statisticsRecipe(from as StatisticsRenderKey));
};
/** 切換後的 recipe 必須等於直接開啟該層的 recipe（資料集、指標、層級、轉換）。 */
const expectDirect = (to: string) => {
  const direct = statisticsRecipe(to as StatisticsRenderKey);
  const selection = regionalStatisticsStore.getSnapshot(to as never).selection!;
  expect(selection.datasetId).toBe(direct.datasetId);
  expect(selection.indicatorId).toBe(direct.indicatorId);
  expect(selection.level).toBe(direct.level);
  expect(selection.sourceLayerKey).toBe(direct.sourceLayerKey);
  expect(selection.valueTransform).toBe(direct.valueTransform);
};

const GROUPS: Record<string, string[]> = {
  tpRenewable: ['statsTpRenewableSolarKwh', 'statsTpRenewableWindKwh', 'statsTpRenewableSolarKw', 'statsTpRenewableWindKw'],
  renewableApprovedCum: ['statsRenewableApprovedCumBiomassKw', 'statsRenewableApprovedCumWasteKw', 'statsRenewableApprovedCumSmallHydroKw', 'statsRenewableApprovedCumGeothermalKw'],
  solarApproved: ['statsSolarApprovedCases', 'statsSolarApprovedKw'],
  gasTownship: ['statsGasTownshipCustomers', 'statsGasTownshipShare'],
  gasCounty: ['statsGasCountyHouseholds', 'statsGasCountyScope'],
  fuelStation: ['statsFuelStationGasolineSales', 'statsFuelStationDieselSales', 'statsFuelStationGasolinePerStation', 'statsFuelStationDieselPerStation'],
  streetlight: ['statsStreetlightFlatKwh', 'statsStreetlightMeteredKwh', 'statsStreetlightLedKwh', 'statsStreetlightFlatPer1000', 'statsStreetlightMeteredPer1000', 'statsStreetlightLedPer1000'],
};

describe('其他能源：群組選單切換後的 recipe＝直接開啟的 recipe', () => {
  it('27 個選項各在自己的群組（10 個側欄圖層）', () => {
    expect(TW_ENERGY_ENABLED_STATISTICS_KEYS).toHaveLength(27);
    // 7 個多選項群組＋3 個單一選項圖層（陸域風力同意備案、桶裝瓦斯均價、LED 路燈占比）＝10 個側欄圖層
    const singles = TW_ENERGY_ENABLED_STATISTICS_KEYS.filter((key) => groupOf(key).length === 0);
    expect(singles).toEqual(['statsWindApprovedKw', 'statsLpg20kgPrice', 'statsStreetlightLedShare']);
    expect(new Set(TW_ENERGY_ENABLED_STATISTICS_KEYS.map((key) => groupOf(key).join('|'))).size - 1 + singles.length).toBe(10);
    for (const members of Object.values(GROUPS)) expect(new Set(groupOf(members[0]!))).toEqual(new Set(members));
  });

  it.each(Object.values(GROUPS).flatMap((members) => members.map((to) => [to, members] as const)))('任一選項 -> %s', (to, members) => {
    const from = members.find((k) => k !== to)!;
    seed(from);
    regionalStatisticsStore.setSelection(to as never, null);
    expect(canSelectMedicalStatisticsVariant(from as never, to as never)).toBe(true);
    expect(selectMedicalStatisticsVariant(from as never, to as never, members as never)).toBe(true);
    expectDirect(to);
  });

  it('預設期別：月資料取最新月、年資料取最新年（2025）、天然氣縣市標 2025 且沒有 2023、2024', () => {
    const latest = (key: string) => getAtlasRecipe(key as never)!.release_options!.find((o) => o.release_id === getAtlasRecipe(key as never)!.default_release_id)!.period_end;
    expect(latest('statsFuelStationGasolineSales')).toBe('2026-11-30');
    expect(latest('statsLpg20kgPrice')).toBe('2026-11-30');
    expect(latest('statsTpRenewableSolarKwh')).toBe('2025-12-31');
    const gas = getAtlasRecipe('statsGasCountyHouseholds' as never)!.release_options!.map((o) => o.period_end.slice(0, 4));
    expect(gas).toEqual(['2018', '2019', '2020', '2021', '2022', '2025']);
  });

  it('天然氣縣市預設是可比較的「占縣市戶籍戶數」，供氣範圍內普及率排第二', () => {
    expect(groupOf('statsGasCountyScope')[0]).toBe('statsGasCountyHouseholds');
  });
});
