/**
 * layerRegistryKeys.generated.json 必須和目前的 LAYER_MANIFEST 一致（CI 會跑，不依賴 pulse-data）。
 * pulse-data CI 用這個檔精確比對登記簿；過期＝登記守門看不到新圖層。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GENERATED_PATH, REGEN_COMMAND, renderLayerRegistryKeys } from "./layerRegistryKeysCodegen";

describe("layerRegistryKeys.generated.json", () => {
  it("和 LAYER_MANIFEST（含國家包）一致", async () => {
    const actual = readFileSync(join(__dirname, "..", "..", "..", GENERATED_PATH), "utf8");
    expect(
      actual === (await renderLayerRegistryKeys()),
      `${GENERATED_PATH} 已過期（新增／改名／刪除圖層，或改了 upstream.datasets）。請執行 \`${REGEN_COMMAND}\` 重產並一併提交。` +
        `新圖層另須在 pulse-data registry 建條目並寫更新契約（runner／detect／cadence 或 recheck）。`,
    ).toBe(true);
  });
});
