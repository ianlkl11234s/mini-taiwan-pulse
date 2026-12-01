import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, resolve, sep } from "node:path";
import { webcrypto } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { TW_GAPFILL_STATISTICS_DOCUMENT } from "../twGapfillStatisticsRecipes";
import { loadRegionalStatistics, clearRegionalStatisticsCdnCache } from "../regionalStatisticsLoader";
import { statisticsGeometryCache } from "../statisticsGeometryCache";

/**
 * 真資料閘門（本機、未上傳 R2 前的驗收）：在 taipei-gis-analytics 的 gapfill-stats worktree 跑
 *   docs/topic-research/tw_gapfill_stats_20261201/assemble_gapfill_frontend.py docs/handoff/tw-gapfill-statistics-recipes.json <out>/v1
 * 後，設 TW_GAPFILL_CDN＝<out>/v1、TW_GAPFILL_GEOMETRY_DIR＝線上參考界快取目錄
 * （data/raw/demographics/statistics_reference_geometry）。沒設就略過。
 */
const cdn = process.env.TW_GAPFILL_CDN;
const geometryDir = process.env.TW_GAPFILL_GEOMETRY_DIR;
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

function stubCdn(base: string, dir: string, geometries: string) {
  vi.stubEnv("VITE_STATISTICS_CDN_BASE", base);
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("fetch", async (input: string | URL | Request) => {
    const url = new URL(String(input));
    expect(url.origin).toBe(base);
    const local = resolve(dir, "." + url.pathname);
    expect(local.startsWith(dir + sep)).toBe(true);
    const path = existsSync(local) ? local : resolve(geometries, basename(url.pathname));
    return new Response(await readFile(path));
  });
  clearRegionalStatisticsCdnCache(); statisticsGeometryCache.clear();
}

it.skipIf(!cdn || !geometryDir)("loads all 205 selectors through the real hash-validating loader (368 townships each, missing is null)", async () => {
  stubCdn("https://gapfill-delivery.test", cdn!, geometryDir!);
  let selectors = 0;
  const facts: Record<string, { observed: number; missing: number }> = {};
  for (const recipe of TW_GAPFILL_STATISTICS_DOCUMENT.recipes) {
    for (const option of recipe.release_options!) {
      const result = await loadRegionalStatistics({
        layerKey: recipe.layer_key, datasetId: recipe.dataset_id, indicatorId: recipe.indicator_id,
        level: recipe.level, releaseId: option.release_id, dimensions: option.dimensions, includeHealth: true,
      });
      selectors += 1;
      const obs = result.values.observations;
      expect(result.features).toHaveLength(368);
      expect(new Set(obs.map((o) => o.areaCode ?? (o as { area_code?: string }).area_code)).size).toBe(368);
      // 缺值一律 missing 且 value 為 null，不補 0
      expect(obs.every((o) => o.status === "observed" || (o.status === "missing" && o.value === null))).toBe(true);
      const observed = obs.filter((o) => o.status === "observed").length;
      const f = facts[recipe.layer_key] ?? { observed: 0, missing: 0 };
      f.observed += observed; f.missing += obs.length - observed; facts[recipe.layer_key] = f;
    }
  }
  expect(selectors).toBe(205);
  expect(facts).toEqual({
    statsParkGreenspaceAreaTownship: { observed: 368, missing: 0 }, statsParkGreenspacePerResidentTownship: { observed: 368, missing: 0 },
    statsLandUseClassAreaTownship: { observed: 3312, missing: 0 },
    statsNhiDisabledInsuredTownship: { observed: 47874, missing: 702 }, statsNhiDisabledInsuredPer1000Township: { observed: 17400, missing: 264 },
    statsMobileBaseStationLicencesTownship: { observed: 5103, missing: 49 },
  });
}, 900000);
