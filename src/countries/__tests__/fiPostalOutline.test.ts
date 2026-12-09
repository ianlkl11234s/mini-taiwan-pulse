import { describe, expect, it } from "vitest";
import { FI_SPEC_BY_KEY } from "../fi/fiDataLayers";
import { phPartCatFilter } from "../../hooks/intlPhSpecLayers";

// Codex review #1396 r4809315376：郵遞區外框要和面用同一個所得級距分類，類別多選才不會一邊留一邊關
describe("芬蘭郵遞區外框分類", () => {
  const spec = FI_SPEC_BY_KEY.fiPostalAreas;
  const fill = spec.parts.find((p) => p.geom === "fill")!;
  const line = spec.parts.find((p) => p.geom === "line")!;

  it("外框與面的類別函式對同一筆資料給同一級距", () => {
    for (const income of [10000, 23000, 26000, 30000, 35000, 50000, undefined]) {
      const props = { median_income: income };
      expect(line.cat.js(props)).toBe(fill.cat.js(props));
    }
  });

  it("多選篩選對外框與面產生相同的 filter", () => {
    const mask = 1 << 5;
    expect(phPartCatFilter(spec, line, mask)).toEqual(phPartCatFilter(spec, fill, mask));
  });
});
