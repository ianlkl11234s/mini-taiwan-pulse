/** 週巡檢收集器要讀到國家包（AUDIT-1）：載入後的 manifest 必須比靜態登記多，且國家包全部就緒。 */
import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST } from "../data/layerManifest";
import { packCountries } from "../countries/packs";
import { loadFullManifest } from "../../scripts/audit/weekly/fullManifest";

describe("weekly audit loadFullManifest", () => {
  it("loads every country pack so the manifest includes pack layers", async () => {
    const { manifest, packCount } = await loadFullManifest();
    expect(packCount).toBe(packCountries().length);
    expect(packCount).toBeGreaterThan(0);
    // 國家包的 key 只在載入後才進 manifest（修前靜態只有 1,599，修後 2,219）
    expect(Object.keys(manifest).length).toBeGreaterThan(1599);
    expect(manifest).toBe(LAYER_MANIFEST);
  }, 60_000);
});
