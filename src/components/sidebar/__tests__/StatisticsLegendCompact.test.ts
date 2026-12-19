import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StatisticsLegendView, SOURCE_NOTE, availabilityPlain } from '../StatisticsDetails';
import { STATISTICS_RENDER_KEYS } from '../../../data/regionalStatisticsRecipes';
import { ATLAS_ENABLED_STATISTICS_RECIPES } from '../../../data/atlasStatisticsRecipes';
import elec from '../../../data/twElecStatisticsRecipes.catalog.json';
import edu from '../../../data/twEduStatisticsRecipes.catalog.json';
import traffic from '../../../data/twTrafficStatisticsRecipes.catalog.json';
import schools from '../../../data/twSchoolsStatisticsRecipes.catalog.json';
import lifelong from '../../../data/twLifelongStatisticsRecipes.catalog.json';
import energy from '../../../data/twEnergyStatisticsRecipes.catalog.json';

/** spec §5.32：一般模式圖例預設只留標題、期別、單位、色階、缺值色票；出典、授權、data.gov.tw 代號與註記收進「說明 ›」（機關、授權在圖層「說明・來源」§5.22）。 */
const batch = new Set([...elec.recipes, ...edu.recipes, ...traffic.recipes, ...schools.recipes, ...lifelong.recipes, ...energy.recipes].map(r => r.layer_key));
describe('統計圖例預設精簡（spec §5.32）', () => {
  it('全部統計 render key：預設輸出不含出典、授權條款、data.gov.tw，且有收合的「說明」鈕', () => {
    expect(STATISTICS_RENDER_KEYS.length).toBeGreaterThan(900);
    for (const key of STATISTICS_RENDER_KEYS) {
      const html = renderToStaticMarkup(h(StatisticsLegendView, { layerKey: key }));
      expect(html, key).not.toMatch(/出典|授權條款|data\.gov\.tw|CURRENT|COMPLETE|PARTIAL/);
      expect(html, key).not.toMatch(/missing|suppressed（/);
      expect(html, key).toMatch(/<button[^>]*aria-expanded="false"[^>]*>說明/);
    }
  });

  it('比較模式的 notes 不重複標題已有的「淺 → 深」說明', () => {
    for (const key of STATISTICS_RENDER_KEYS.slice(0, 200)) {
      expect(renderToStaticMarkup(h(StatisticsLegendView, { layerKey: key, part: 'notes' })), key).not.toContain('淺 → 深');
    }
  });

  it('可用狀態文字不帶英文狀態碼，預設只留短語', () => {
    expect(availabilityPlain('STALE（歷史期別：已有較新期別，數值本身不受影響）', true)).toBe('歷史期別');
    expect(availabilityPlain('PARTIAL（部分覆蓋：缺值或未分配項目不補 0，詳見來源說明）')).toBe('部分覆蓋：缺值或未分配項目不補 0，詳見來源說明');
    expect(availabilityPlain('STALE (historical period: a newer period exists)', true)).toBe('historical period');
  });

  it('atlas 圖層的註記不再帶出典行（說明・來源已有機關、授權與連結）', () => {
    expect(SOURCE_NOTE.test('出典：台灣電力公司')).toBe(true);
    expect(SOURCE_NOTE.test('只含電動車專用電價用戶')).toBe(false);
    // 這批 22 層：notes 每則 ≤ 48 字（約兩行）、不含資料集代號
    expect(batch.size).toBe(88);
    for (const recipe of ATLAS_ENABLED_STATISTICS_RECIPES.filter(r => batch.has(r.layer_key))) {
      for (const note of recipe.legend.notes ?? []) {
        expect(SOURCE_NOTE.test(note), `${recipe.layer_key}: ${note}`).toBe(false);
        expect(note.length, `${recipe.layer_key}: ${note}`).toBeLessThanOrEqual(48);
        expect(note, recipe.layer_key).not.toMatch(/data\.gov\.tw|\b\d{5}\b/);
      }
    }
  });
});
