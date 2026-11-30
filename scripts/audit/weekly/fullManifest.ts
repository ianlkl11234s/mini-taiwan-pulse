/**
 * 週巡檢收集器共用：先載入全部國家包，再讀 LAYER_MANIFEST。
 *
 * B1 P5（2026-11-24）把 10 國圖層搬進延後載入的國家包（src/countries/*），靜態 import 的
 * LAYER_MANIFEST 只剩 1,599 key；載入國家包後才是完整的 2,219（W49 報告 🟡1：D1 總數偏低、
 * A5 把 world/ 115 檔 2.8 GB 誤判成孤兒、A3 沒涵蓋國家包資產）。
 *
 * 載入失敗一律丟錯，不回傳「少算」的 manifest：少算會變成誤報，比明確失敗更難發現。
 * 這個檔案只能用 vite-node 執行（國家包會 import localeStore 的 import.meta.glob，tsx 不支援）。
 */
import { LAYER_MANIFEST } from "../../../src/data/layerManifest";
import { allPacksReady, loadAllPacks, packCountries } from "../../../src/countries/packs";

export async function loadFullManifest(): Promise<{ manifest: typeof LAYER_MANIFEST; packCount: number }> {
  await loadAllPacks();
  if (!allPacksReady()) throw new Error("國家包沒有全部載入完成，拒絕用不完整的 manifest 巡檢（請用 vite-node 執行，見 weekly-audit SKILL 陷阱 8）");
  return { manifest: LAYER_MANIFEST, packCount: packCountries().length };
}
