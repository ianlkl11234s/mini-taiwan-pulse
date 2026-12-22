/**
 * 匯出「前端畫圖實際用到哪些欄位」：每個 overlay 的網址、source-layer、style expression 裡 ["get", 欄位]。
 *   npx vite-node scripts/audit/layers/dump-used-fields.ts <out.json>
 * 之後用 check_field_drift.py 和線上檔案實際的欄位比對。
 */
import { writeFileSync } from "node:fs";
import { loadAllPacks } from "../../../src/countries/packs";
import { OVERLAY_REGISTRY } from "../../../src/map/overlayRegistry";

const out = process.argv[2];
if (!out) throw new Error("用法：dump-used-fields.ts <out.json>");
await loadAllPacks();

function fields(node: unknown, acc: Set<string>) {
  if (!Array.isArray(node)) {
    if (node && typeof node === "object") Object.values(node).forEach((v) => fields(v, acc));
    return;
  }
  if ((node[0] === "get" || node[0] === "has") && typeof node[1] === "string" && node.length === 2) acc.add(node[1]);
  node.forEach((v) => fields(v, acc));
}
const call = (v: unknown, ...args: unknown[]) => (typeof v === "function" ? (v as (...a: unknown[]) => unknown)(...args) : v);

const rows = OVERLAY_REGISTRY.filter((c) => !c.dynamicData).map((c) => {
  const acc = new Set<string>();
  const errors: string[] = [];
  for (const l of c.layers) {
    for (const get of [() => call(l.paint, false, {}), () => call(l.layout, {}), () => call(l.filter, {}), () => call(c.filter, {})]) {
      try { fields(get(), acc); } catch (e) { errors.push(`${l.suffix}: ${String(e).slice(0, 80)}`); }
    }
  }
  return { id: c.id, url: c.sourceUrl, sourceLayer: c.pmtiles?.sourceLayer ?? null, pmtiles: !!c.pmtiles, fields: [...acc].sort(), errors };
});
writeFileSync(out, JSON.stringify(rows));
console.log(`${rows.length} 個靜態來源，${rows.filter((r) => r.pmtiles).length} 個向量磚`);
