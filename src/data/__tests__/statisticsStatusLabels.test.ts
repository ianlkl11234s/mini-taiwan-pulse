import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STATISTICS_AVAILABILITY_CODES, STATISTICS_COVERAGE_CODES, statisticsAvailabilityLabel, statisticsCoverageStatusText } from '../statisticsLabels';
import { localeStore } from '../../state/localeStore';

const enums = (lang: string) => JSON.parse(readFileSync(`src/i18n/locales/${lang}/enums.statistics.json`, 'utf8')) as Record<string, string>;
const CODE = /^[A-Z][A-Z_]+$/;

describe('統計資訊卡的可用狀態與涵蓋狀態：只顯示白話，不顯示英文代碼', () => {
  it.each(['en', 'ja'])('%s：每個已知代碼都有譯文，且不含英文代碼', (lang) => {
    const d = enums(lang);
    for (const code of STATISTICS_AVAILABILITY_CODES) {
      const text = d[`enum.statAvailability.${code}`];
      expect(text, `statAvailability.${code}`).toBeTruthy();
      expect(text, code).not.toMatch(new RegExp(`\\b${code}\\b`));
    }
    for (const code of STATISTICS_COVERAGE_CODES) {
      const text = d[`enum.statCoverage.${code}`];
      expect(text, `statCoverage.${code}`).toBeTruthy();
      expect(text, code).not.toMatch(new RegExp(`\\b${code}\\b`));
    }
    // 譯檔不得有程式沒登記的代碼（新增代碼要同時登記到 STATISTICS_*_CODES）
    expect(Object.keys(d).filter((k) => k.startsWith('enum.statAvailability.')).map((k) => k.split('.').pop()).sort()).toEqual([...STATISTICS_AVAILABILITY_CODES].sort());
    expect(Object.keys(d).filter((k) => k.startsWith('enum.statCoverage.')).map((k) => k.split('.').pop()).sort()).toEqual([...STATISTICS_COVERAGE_CODES].sort());
  });

  it('中文：已知代碼是白話、未知代碼顯示「狀態未知」', () => {
    expect(statisticsAvailabilityLabel('CURRENT')).toBe('資料可用');
    expect(statisticsAvailabilityLabel('STALE')).toMatch(/^歷史期別/);
    for (const code of STATISTICS_AVAILABILITY_CODES) expect(statisticsAvailabilityLabel(code), code).not.toMatch(CODE);
    expect(statisticsAvailabilityLabel('SOMETHING_NEW')).toBe('狀態未知');
    expect(statisticsCoverageStatusText('COMPLETE')).toBe('完整');
    expect(statisticsCoverageStatusText('PARTIAL', undefined, '縣市')).toBe('部分縣市有資料');
    expect(statisticsCoverageStatusText('PARTIAL', undefined, '鄉鎮市區')).toBe('部分鄉鎮市區有資料');
    expect(statisticsCoverageStatusText('PARTIAL')).toBe('部分地區有資料');
    // 筆數齊全但狀態 PARTIAL（正式資料：交通舉發的署所屬機關）不可寫成「部分縣市有資料」
    expect(statisticsCoverageStatusText('PARTIAL', undefined, '縣市', true)).toBe('地區齊全，部分項目未納入');
    expect(statisticsCoverageStatusText('COMPLETE', undefined, '縣市', true)).toBe('完整');
    expect(statisticsCoverageStatusText('SOMETHING_NEW')).toBe('狀態未知');
    expect(statisticsCoverageStatusText(undefined)).toBe('狀態未知');
  });

  it('外文：未知代碼也是「狀態未知」的譯文，不冒充完整或最新', () => {
    const snap = localeStore.getSnapshot();
    for (const lang of ['en', 'ja'] as const) {
      const d = enums(lang);
      const fake = { ...snap, active: lang, lookup: (key: string) => d[key] ?? null } as unknown as Parameters<typeof statisticsAvailabilityLabel>[1];
      expect(statisticsAvailabilityLabel('SOMETHING_NEW', fake)).toBe(d['enum.statAvailability.UNKNOWN']);
      expect(statisticsCoverageStatusText('SOMETHING_NEW', fake)).toBe(d['enum.statCoverage.UNKNOWN']);
      expect(statisticsCoverageStatusText('COMPLETE', fake)).toBe(d['enum.statCoverage.COMPLETE']);
      expect(statisticsAvailabilityLabel('CURRENT', fake)).not.toBe(d['enum.statAvailability.UNKNOWN']);
    }
  });
});
