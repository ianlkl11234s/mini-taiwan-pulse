import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { selectMedicalStatisticsVariant } from '../medicalStatisticsSelection';
import { regionalStatisticsStore } from '../regionalStatisticsStore';
import { layerVisibilityStore, buildDefaultVisibility } from '../layerVisibilityStore';
import { statisticsDisplayModeStore } from '../statisticsDisplayModeStore';
import { ensureStatisticsRecipeDetails } from '../../data/statisticsRecipeDetails';
import { STATISTICS_TOGGLE_GROUPS, getMedicalStatisticsGroup, resolveMedicalStatisticsGroupKey } from '../../data/medicalStatisticsGroups';
import { STATISTICS_RECIPES, type StatisticsRenderKey } from '../../data/regionalStatisticsRecipes';
import { statisticsRecipe } from '../../data/statisticsSelection';

beforeAll(() => ensureStatisticsRecipeDetails());
beforeEach(() => {
  statisticsDisplayModeStore.reset();
  layerVisibilityStore.setAll(buildDefaultVisibility());
});

const transformOf = (key: string) => (STATISTICS_RECIPES as Record<string, { valueTransform?: string }>)[key]?.valueTransform;

/** 群組選單切換（selectMedicalStatisticsVariant）與直接開啟該層，必須得到同一組與期別無關的 recipe 欄位。 */
describe('toggle-group variant switch keeps the target recipe own transform', () => {
  const pairs = STATISTICS_TOGGLE_GROUPS.flatMap((group) => {
    const keys = group.options.map((option) => option.key as string).filter((key) => key in STATISTICS_RECIPES);
    return keys.flatMap((from) => keys.filter((to) => to !== from && transformOf(to)).map((to) => ({ group: group.key, keys, from, to })));
  });
  const seed = (from: string) => {
    regionalStatisticsStore.setSelection(from as never, null);
    regionalStatisticsStore.setSelection(from as never, { ...statisticsRecipe(from as StatisticsRenderKey) });
  };

  it('has transform-bearing targets to scan', () => {
    expect(pairs.length).toBeGreaterThan(0);
  });

  it.each(pairs.map((pair) => [`${pair.group}: ${pair.from} -> ${pair.to}`, pair] as const))('%s', (_name, { keys, from, to }) => {
    seed(from);
    regionalStatisticsStore.setSelection(to as never, null);
    const done = selectMedicalStatisticsVariant(from as never, to as never, keys as never);
    if (!done) return; // 兩邊沒有可對上的期別：選單本來就不會切換
    const direct = statisticsRecipe(to as StatisticsRenderKey);
    const selection = regionalStatisticsStore.getSnapshot(to as never).selection!;
    expect(selection.valueTransform).toBe(direct.valueTransform);
    expect(selection.sourceLayerKey).toBe(direct.sourceLayerKey);
    expect(selection.datasetId).toBe(direct.datasetId);
    expect(selection.indicatorId).toBe(direct.indicatorId);
    expect(selection.level).toBe(direct.level);
  });

  it('actually switches at least one transform-bearing pair (guards against a vacuous scan)', () => {
    const switched = pairs.filter(({ keys, from, to }) => {
      seed(from);
      return selectMedicalStatisticsVariant(from as never, to as never, keys as never);
    });
    expect(switched.length).toBeGreaterThan(0);
  });
});

describe('search-result row controls follow the visible group member', () => {
  it('county row expanded + village visible -> controls target the village layer', () => {
    const county = 'statsDemographicsCountyTertiaryShare';
    const village = 'statsDemographicsVillageTertiaryShare';
    const group = getMedicalStatisticsGroup(county)!;
    expect(resolveMedicalStatisticsGroupKey(group, { ...buildDefaultVisibility(), [village]: true }, county)).toBe(village);
  });
});
