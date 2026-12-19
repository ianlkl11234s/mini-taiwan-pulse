import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { selectMedicalStatisticsVariant } from '../medicalStatisticsSelection';
import { regionalStatisticsStore } from '../regionalStatisticsStore';
import { layerVisibilityStore, buildDefaultVisibility } from '../layerVisibilityStore';
import { statisticsDisplayModeStore } from '../statisticsDisplayModeStore';
import { ensureStatisticsRecipeDetails } from '../../data/statisticsRecipeDetails';
import { STATISTICS_TOGGLE_GROUPS } from '../../data/medicalStatisticsGroups';
import { type StatisticsRenderKey } from '../../data/regionalStatisticsRecipes';
import { statisticsRecipe } from '../../data/statisticsSelection';
import { TW_TRAFFIC_ENABLED_STATISTICS_KEYS } from '../../data/twTrafficStatisticsRecipes';

beforeAll(() => ensureStatisticsRecipeDetails());
beforeEach(() => {
  statisticsDisplayModeStore.reset();
  layerVisibilityStore.setAll(buildDefaultVisibility());
});

const group = STATISTICS_TOGGLE_GROUPS.find((g) => g.options.some((o) => (o.key as string) === TW_TRAFFIC_ENABLED_STATISTICS_KEYS[0]));
const keys = (group?.options ?? []).map((o) => o.key as string);

/** 交通違規舉發 30 個選項：群組選單切換後的 recipe 必須等於直接開啟該層的 recipe（資料集、指標、層級、轉換、期別集合）。 */
describe('交通違規舉發：選單切換後的 recipe＝直接開啟的 recipe', () => {
  it('30 個選項都在同一個群組選單', () => {
    expect(group).toBeDefined();
    expect(new Set(keys)).toEqual(new Set(TW_TRAFFIC_ENABLED_STATISTICS_KEYS));
    expect(keys).toHaveLength(30);
  });

  const seed = (from: string) => {
    regionalStatisticsStore.setSelection(from as never, null);
    regionalStatisticsStore.setSelection(from as never, { ...statisticsRecipe(from as StatisticsRenderKey) });
  };

  it.each(keys.map((to) => [to] as const))('任一選項 -> %s', (to) => {
    let switched = 0;
    for (const from of keys.filter((k) => k !== to)) {
      seed(from);
      regionalStatisticsStore.setSelection(to as never, null);
      if (!selectMedicalStatisticsVariant(from as never, to as never, keys as never)) continue; // 沒有同期別：選單不切換
      switched += 1;
      const direct = statisticsRecipe(to as StatisticsRenderKey);
      const selection = regionalStatisticsStore.getSnapshot(to as never).selection!;
      expect(selection.datasetId).toBe(direct.datasetId);
      expect(selection.indicatorId).toBe(direct.indicatorId);
      expect(selection.level).toBe(direct.level);
      expect(selection.sourceLayerKey).toBe(direct.sourceLayerKey);
      expect(selection.valueTransform).toBe(direct.valueTransform);
    }
    expect(switched).toBeGreaterThan(0);
  });

  it('新舊定義各自獨立：舊定義與新定義不會互相切成同一個資料集指標', () => {
    const legacy = statisticsRecipe('statsTrafficSpeedingLegacyCountCounty' as StatisticsRenderKey);
    const current = statisticsRecipe('statsTrafficSpeedingNewCountCounty' as StatisticsRenderKey);
    expect(legacy.indicatorId).not.toBe(current.indicatorId);
  });
});

describe('交通違規舉發：目前期別沒有資料的口徑在選單停用（不等切換才報錯）', () => {
  it('2025 年：每千輛（只有 2023、2024）與舊定義（2003–2022）停用，同為 2025 的口徑可選', async () => {
    const { canSelectMedicalStatisticsVariant } = await import('../medicalStatisticsSelection');
    const from = 'statsTrafficTotalCountCounty';
    regionalStatisticsStore.setSelection(from as never, null);
    regionalStatisticsStore.setSelection(from as never, { ...statisticsRecipe(from as StatisticsRenderKey) });
    expect(canSelectMedicalStatisticsVariant(from as never, 'statsTrafficTotalPer1000County' as never)).toBe(false);
    expect(canSelectMedicalStatisticsVariant(from as never, 'statsTrafficSpeedingLegacyCountCounty' as never)).toBe(false);
    expect(canSelectMedicalStatisticsVariant(from as never, 'statsTrafficCatRedLightCountCounty' as never)).toBe(true);
  });
});
