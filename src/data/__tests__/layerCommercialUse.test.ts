import { describe, expect, it } from "vitest";
import { loadAllPacks } from "../../countries/packs";
import generated from "../layerCommercialUse.generated.json";
import { LAYER_MANIFEST } from "../layerManifest";
import { LAYER_SOURCE_INFO } from "../layerSourceInfo";

await loadAllPacks();
const uses = generated as Record<string, string>;

/** 可否商用的正本在 pulse-data 登記簿；這裡守前端產物沒過時、也沒和前端自己寫的使用限制互相矛盾。 */
describe("圖層可否商用（npm run gen:layer-commercial-use）", () => {
  it("只有三種值，圖層都還在", () => {
    expect([...new Set(Object.values(uses))].sort()).toEqual(["allowed", "mixed", "non_commercial"]);
    expect(Object.keys(uses).filter((k) => !(k in LAYER_MANIFEST))).toEqual([]);
  });

  it("前端寫了「不可商用」的圖層，登記簿不可標成可商用", () => {
    const wrong = Object.entries(LAYER_SOURCE_INFO)
      .filter(([k, v]) => v?.restrictions?.some((r) => r.kind === "nonCommercial") && uses[k] === "allowed")
      .map(([k]) => k);
    expect(wrong).toEqual([]);
  });
});
