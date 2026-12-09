/**
 * 重產 src/data/layerRegistryKeys.generated.json（新增／改名／刪除圖層後執行，產生檔要提交）：
 *
 *   npm run gen:layer-registry-keys
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { GENERATED_PATH, renderLayerRegistryKeys } from "../../src/data/__tests__/layerRegistryKeysCodegen";

const out = await renderLayerRegistryKeys();
writeFileSync(join(import.meta.dirname, "..", "..", GENERATED_PATH), out);
console.log(`已更新 ${GENERATED_PATH}（${(JSON.parse(out) as unknown[]).length} 層）`);
