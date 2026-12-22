import { describe, expect, it } from "vitest";
import { ID_DATA_SPECS } from "../id/idDataLayers";
import { ID_PACK_PARAMS } from "../id/params";
import { VN_DATA_SPECS } from "../vn/vnDataLayers";
import { VN_PACK_PARAMS } from "../vn/params";
import { PH_PACK_PARAMS } from "../ph/params";
import { LU_DATA_SPECS } from "../lu/luDataLayers";
import { phPartCatFilter } from "../../hooks/intlPhSpecLayers";
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";

// Codex review #1493 r4924408491：只開印尼時，印尼規格驅動層的參數（透明度／類別／大小）要由印尼包自己登記
describe("國家包參數自含", () => {
  it("ID_PACK_PARAMS 涵蓋每個 ID_DATA_SPECS 層，且不再由菲律賓包代登", () => {
    for (const spec of ID_DATA_SPECS) {
      expect(ID_PACK_PARAMS, spec.key).toHaveProperty(spec.key);
      expect(PH_PACK_PARAMS, spec.key).not.toHaveProperty(spec.key);
    }
  });
  it("VN_PACK_PARAMS 涵蓋每個 VN_DATA_SPECS 層，且不再由菲律賓包代登", () => {
    for (const spec of VN_DATA_SPECS) {
      expect(VN_PACK_PARAMS, spec.key).toHaveProperty(spec.key);
      expect(PH_PACK_PARAMS, spec.key).not.toHaveProperty(spec.key);
    }
  });
});

// Codex review #1509 r4932964482：沒標供應商的 293 面不能被畫成 Creos 色，且取消供應商勾選時不能消失
describe("盧森堡天然氣供應區", () => {
  const spec = LU_DATA_SPECS.find((s) => s.key === "luGasZones")!;
  const part = spec.parts[0]!;
  it("有獨立的供應商未標註類別（灰色，非 Creos 色）", () => {
    expect(spec.otherLabel?.zh).toBe("供應商未標註");
    expect(spec.otherColor).toBeTruthy();
    expect(spec.otherColor).not.toBe(spec.cats[0]!.color);
  });
  it("只留 Creos 時濾掉未標註；勾選「其他」時保留未標註", () => {
    expect(phPartCatFilter(spec, part, 1)).toEqual(["in", part.cat.expr, ["literal", ["Creos"]]]);
    const withOther = phPartCatFilter(spec, part, 1 | (1 << spec.cats.length));
    expect(JSON.stringify(withOther)).toContain('"!"');
    expect(PH_CAT_OTHER_ID).toBeTruthy();
  });
});
