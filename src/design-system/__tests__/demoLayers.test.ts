// 元件頁示範的圖層要查得到，否則整頁畫不出來（2026-11-25 圖層搬進國家包後壞掉，到 2027-01-02 才發現）。
import { expect, it } from "vitest";
import { ensureCountryPacks } from "../../countries/packs";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { DEMO_LAYERS, DEMO_PACKS } from "../demoLayers";

it("載入示範用的國家包後，每個示範圖層都有名稱、顏色與圖示", async () => {
  await ensureCountryPacks(DEMO_PACKS);
  for (const key of DEMO_LAYERS) {
    const entry = LAYER_MANIFEST[key] as { name?: string; color?: string; icon?: unknown } | undefined;
    expect(entry?.name, key).toBeTruthy();
    expect(entry?.color, key).toBeTruthy();
    expect(entry?.icon, key).toBeTruthy();
  }
});
