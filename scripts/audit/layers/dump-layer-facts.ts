/**
 * 匯出逐層前端事實（圖層品質與血緣稽核的前端輸入）。只讀程式碼常數，不連網、不讀 env。
 *   npx vite-node scripts/audit/layers/dump-layer-facts.ts <輸出.json>
 */
import { writeFileSync } from "node:fs";
import { GATED_LAYERS } from "../../../src/components/sidebar/layerCatalog";
import { LAYER_MANIFEST } from "../../../src/data/layerManifest";
import { LAYER_SOURCE_INFO, getLayerNotes, popupSourceMode } from "../../../src/data/layerSourceInfo";
import { getStatisticsDataSourceDefinition } from "../../../src/data/statisticsDataSources";
import { loadAllPacks } from "../../../src/countries/packs";

await loadAllPacks();
const out = process.argv[2];
if (!out) throw new Error("用法：dump-layer-facts.ts <輸出.json>");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rows = Object.values(LAYER_MANIFEST as Record<string, any>).map((e) => {
  const info = LAYER_SOURCE_INFO[e.key];
  const sources = Array.isArray(e.source) ? e.source : [e.source];
  const popups: string[] = e.popup == null ? [] : [e.popup].flat();
  return {
    key: e.key, country: e.country ?? null, section: e.section, name: e.name ?? null, gated: GATED_LAYERS.has(e.key as never) || e.country === "CN",
    dataClass: e.dataClass, description: e.description, legend: e.legend, popup: popups, params: e.params,
    datasets: e.upstream?.datasets ?? [], upstreamNote: e.upstream?.note ?? null,
    sources: sources.map((s) => ({ ...s })),
    statistics: Boolean(getStatisticsDataSourceDefinition(e.key)),
    sourceInfo: info ?? null, notes: getLayerNotes(e.key).length,
    popupSourceModes: popups.map((p) => popupSourceMode(p)),
  };
});
writeFileSync(out, JSON.stringify(rows));
console.log(`${rows.length} 層 → ${out}`);
