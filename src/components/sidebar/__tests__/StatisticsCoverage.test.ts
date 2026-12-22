import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StatisticsLegendView, statisticsCoverageIncomplete } from '../StatisticsDetails';
import { STATISTICS_RENDER_KEYS } from '../../../data/regionalStatisticsRecipes';
import { regionalStatisticsStore } from '../../../state/regionalStatisticsStore';

// 圖例的「說明」預設收合：測試時展開，才看得到收在裡面的涵蓋細節。
vi.mock('../../legend/legendKit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../legend/legendKit')>()),
  LegendNotesDisclosure: ({ children }: { children: ReactNode }) => h('div', { 'data-disclosure': true }, children),
}));

// Codex review #1585：發布的 coverage_status 不得被「分子＝分母」蓋掉；PARTIAL 的完整細節（含未分配）要留在圖例「說明」裡。
const key = STATISTICS_RENDER_KEYS[0]!;
const withHealth = (health: Record<string, unknown> | null) => {
  const base = regionalStatisticsStore.getSnapshot(key);
  vi.spyOn(regionalStatisticsStore, 'getSnapshot').mockImplementation(k => (k === key ? { ...base, health } as never : regionalStatisticsStore.getSnapshot.call(regionalStatisticsStore, k)));
};
const render = () => renderToStaticMarkup(h(StatisticsLegendView, { layerKey: key }));
const disclosure = (html: string) => html.slice(html.indexOf('data-disclosure'));
afterEach(() => vi.restoreAllMocks());

describe('統計涵蓋狀態不被計數蓋掉', () => {
  it('statisticsCoverageIncomplete 只看發布的 coverage_status', () => {
    expect(statisticsCoverageIncomplete({ coverage_status: 'PARTIAL' })).toBe(true);
    expect(statisticsCoverageIncomplete({ coverage_status: 'COMPLETE' })).toBe(false);
    expect(statisticsCoverageIncomplete({})).toBe(false);
    expect(statisticsCoverageIncomplete(null)).toBe(false);
  });

  it('PARTIAL 且分子＝分母：圖例標「地區齊全，部分項目未納入」，說明內有完整涵蓋行', () => {
    withHealth({ coverage_status: 'PARTIAL', coverage_numerator: 22, coverage_denominator: 22, unallocated_total: 1234, currency: 'TWD' });
    const html = render();
    expect(html.slice(0, html.indexOf('data-disclosure'))).toContain('地區齊全，部分項目未納入');
    expect(html).not.toMatch(/涵蓋 22 \/ 22/);
    expect(disclosure(html)).toMatch(/地區齊全，部分項目未納入.*22.*22/);
    expect(disclosure(html)).toContain('未分配');
  });

  it('PARTIAL 且分子 < 分母：預設顯示比例，說明內也有完整涵蓋行', () => {
    withHealth({ coverage_status: 'PARTIAL', coverage_numerator: 20, coverage_denominator: 22, unallocated_total: 5, currency: 'TWD' });
    const html = render();
    expect(html).toMatch(/涵蓋 20 \/ 22/);
    expect(disclosure(html)).toMatch(/部分縣市有資料.*20.*22/);
  });

  it('COMPLETE：預設圖例與說明都不出現涵蓋提示（維持 #1585 的精簡）', () => {
    withHealth({ coverage_status: 'COMPLETE', coverage_numerator: 22, coverage_denominator: 22 });
    const html = render();
    expect(html).not.toContain('涵蓋不完整');
    expect(html).not.toContain('PARTIAL');
    expect(html).not.toContain('COMPLETE');
  });
});
