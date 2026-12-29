import { describe, expect, it } from "vitest";
import { HK_SPEC_BY_KEY } from "../../countries/hk/hkDataLayers";
import { phGeneratedLayerIds } from "../intlPhSpecLayers";

// Codex review #1717／#1718：撤權清除漏了 heatmap 層，Mapbox 不讓移除仍被引用的私有 source
describe("phGeneratedLayerIds", () => {
  it("有 heat 的香港圖層：清除清單含 heatmap，多個點 part 各自一層", () => {
    for (const spec of Object.values(HK_SPEC_BY_KEY)) {
      if (!spec.heat) continue;
      const ids = phGeneratedLayerIds(spec);
      const points = spec.parts.filter((p) => p.geom === "point");
      const heat = ids.filter((id) => id.endsWith("-heatmap"));
      expect(heat.length, spec.key).toBe(points.length);
      for (const part of spec.parts) expect(ids, spec.key).toContain(part.id);
    }
  });

  it("至少涵蓋 Codex 提到的四層", () => {
    for (const key of ["hkTrees", "hkBuildingAge", "hkLandslides", "hkMeteredParking"] as const) {
      const spec = HK_SPEC_BY_KEY[key];
      expect(spec.heat, key).toBeTruthy();
      expect(phGeneratedLayerIds(spec).some((id) => id.endsWith("-heatmap")), key).toBe(true);
    }
  });
});
