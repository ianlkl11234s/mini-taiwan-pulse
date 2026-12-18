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

beforeAll(() => ensureStatisticsRecipeDetails());
beforeEach(() => {
  statisticsDisplayModeStore.reset();
  layerVisibilityStore.setAll(buildDefaultVisibility());
});

const groupOf = (key: string) => (STATISTICS_TOGGLE_GROUPS.find((g) => g.options.some((o) => (o.key as string) === key))?.options ?? []).map((o) => o.key as string);
const seed = (from: string, releaseId?: string) => {
  regionalStatisticsStore.setSelection(from as never, null);
  regionalStatisticsStore.setSelection(from as never, { ...statisticsRecipe(from as StatisticsRenderKey), ...(releaseId ? { releaseId } : {}) });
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
const optionWhere = (key: string, startsWith: string) => getAtlasRecipe(key as never)!.release_options!.find((o) => o.period_start.startsWith(startsWith) && (o.dimensions as Record<string, string> | undefined)?.ownership !== 'national')!;

const [AT, AP, ST, SP] = ['statsCommunityCollegeEnrolAnnualTotalCounty', 'statsCommunityCollegeEnrolAnnualPer1000County', 'statsCommunityCollegeEnrolSpringTotalCounty', 'statsCommunityCollegeEnrolSpringPer1000County'] as [string, string, string, string];
const CC = [AT, AP, ST, SP];
const [CRAM_COUNT, CRAM_RATE] = ['statsCramSchoolCountTownship', 'statsCramSchoolPer1000Township'] as [string, string];
const CRAM = [CRAM_COUNT, CRAM_RATE];
const [GRAD_UP, GRAD_NEITHER] = ['statsEducationCountySeniorProgression', 'statsEducationCountySeniorNeither'] as [string, string];
const GRAD = [GRAD_UP, GRAD_NEITHER];

describe('學校與終身學習：群組選單切換後的 recipe＝直接開啟的 recipe', () => {
  it('選單分組：社區大學 4 個、補習班 2 個、畢業生去向 2 個各在同一個群組', () => {
    expect(new Set(groupOf(AT))).toEqual(new Set(CC));
    expect(new Set(groupOf(CRAM_COUNT))).toEqual(new Set(CRAM));
    expect(new Set(groupOf(GRAD_UP))).toEqual(new Set(GRAD));
  });

  it.each([...CRAM, ...GRAD].map((to) => [to] as const))('同期別群組：任一選項 -> %s', (to) => {
    const members = groupOf(to);
    const from = members.find((k) => k !== to)!;
    seed(from);
    regionalStatisticsStore.setSelection(to as never, null);
    expect(selectMedicalStatisticsVariant(from as never, to as never, members as never)).toBe(true);
    expectDirect(to);
  });

  it('社區大學：全年 2025 -> 春季班（同一年 2025 年 1–6 月），再切回全年 2025', () => {
    seed(AT, getAtlasRecipe(AT as never)!.release_options!.find((o) => o.period_start === '2025-01-01')!.release_id);
    regionalStatisticsStore.setSelection(ST as never, null);
    expect(canSelectMedicalStatisticsVariant(AT as never, ST as never)).toBe(true);
    expect(selectMedicalStatisticsVariant(AT as never, ST as never, CC as never)).toBe(true);
    expectDirect(ST);
    const spring = regionalStatisticsStore.getSnapshot(ST as never).selection!;
    expect(spring.releaseId).toBe(optionWhere(ST, '2025').release_id);
    regionalStatisticsStore.setSelection(AT as never, null);
    expect(selectMedicalStatisticsVariant(ST as never, AT as never, CC as never)).toBe(true);
    expectDirect(AT);
  });

  it('社區大學：春季班 2026 沒有對應的全年，選單停用且不切換', () => {
    seed(ST, getAtlasRecipe(ST as never)!.release_options!.find((o) => o.period_start === '2026-01-01')!.release_id);
    expect(canSelectMedicalStatisticsVariant(ST as never, AT as never)).toBe(false);
    expect(canSelectMedicalStatisticsVariant(ST as never, SP as never)).toBe(true);
    regionalStatisticsStore.setSelection(AT as never, null);
    expect(selectMedicalStatisticsVariant(ST as never, AT as never, CC as never)).toBe(false);
  });

  it('社區大學：同期別的口徑（全年 人次 -> 每千人）直接切換', () => {
    seed(AT);
    regionalStatisticsStore.setSelection(AP as never, null);
    expect(selectMedicalStatisticsVariant(AT as never, AP as never, CC as never)).toBe(true);
    expectDirect(AP);
  });
});
