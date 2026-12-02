/**
 * 產生地球總覽（spec §5.47）的國土形狀 src/map/globeCountryShapes.generated.json。
 * 來源是 devDependency `world-atlas` 的 countries-50m.json（Natural Earth 公有領域），只取國家清單 `COUNTRIES` 裡的國家。
 * 國家清單（countries.generated.ts）改了之後執行：
 *
 *   npx vite-node scripts/countries/gen-globe-shapes.ts
 *
 * 產生檔要提交；`globeShapes` 測試會驗產生檔是最新、每個國家都有形狀。國碼對照在 src/map/__tests__/globeShapesCodegen.ts。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { COUNTRIES } from "../../src/constants/countries";
import { GLOBE_SHAPES_PATH, WORLD_ATLAS_FILE, buildGlobeShapes, renderGlobeShapes, type Topology } from "../../src/map/__tests__/globeShapesCodegen";

const root = join(import.meta.dirname, "..", "..");
const require = createRequire(import.meta.url);
const topology = JSON.parse(readFileSync(require.resolve(WORLD_ATLAS_FILE), "utf8")) as Topology;
const text = renderGlobeShapes(buildGlobeShapes(topology, COUNTRIES.map((c) => c.code)));
writeFileSync(join(root, GLOBE_SHAPES_PATH), text);
console.log(`已更新 ${GLOBE_SHAPES_PATH}（${(Buffer.byteLength(text) / 1024).toFixed(1)} KB）`);
