/**
 * 產生 layerRegistryKeys.generated.json 的內容（腳本 scripts/registry/gen-layer-registry-keys.ts 與測試共用）。
 *
 * 用途：pulse-data CI 讀不到 mini 的 TypeScript，用 regex 近似 layerManifest.ts 只看得到約 620 層，
 * 看不到國家包（src/countries/*）與 recipe 產生的圖層。這個檔是載入完整 LAYER_MANIFEST 後的精確清單，
 * pulse-data CI sparse-checkout 它即可精確比對登記簿。格式：[{ key, country, datasets }]，依 key 排序。
 */
import { loadAllPacks } from "../../countries/packs";
import { LAYER_MANIFEST } from "../layerManifest";

export const GENERATED_PATH = "src/data/layerRegistryKeys.generated.json";
export const REGEN_COMMAND = "npm run gen:layer-registry-keys";

/** 先載入全部國家包（外國圖層是執行期才併入 LAYER_MANIFEST），再輸出完整清單。 */
export async function renderLayerRegistryKeys(): Promise<string> {
  await loadAllPacks();
  const rows = (Object.values(LAYER_MANIFEST) as { key: string; country?: string; upstream?: { datasets?: { datasetId: string }[] } }[])
    .map((e) => ({
      key: e.key,
      country: e.country ?? "TW",
      datasets: (e.upstream?.datasets ?? []).map((d) => d.datasetId),
    }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return JSON.stringify(rows, null, 1) + "\n";
}
