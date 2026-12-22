import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ISOBATH_BANDS, ISOBATH_LINE_DEPTHS } from "../../../data/isobathTypes";
import { IsobathLegend } from "../maritimeLegends";

const swatches = (showBands: boolean) => renderToStaticMarkup(createElement(IsobathLegend, { showBands }));

describe("等深線圖例跟著「分帶填色」切換", () => {
  it("開：每個深度分帶一塊色；關：改列等深線的線色與深度（不再是整排灰塊）", () => {
    expect(swatches(true)).not.toContain("<line");
    expect(swatches(true).match(/–/g)?.length).toBeGreaterThanOrEqual(ISOBATH_BANDS.length);
    expect(swatches(false).match(/<line/g)).toHaveLength(ISOBATH_LINE_DEPTHS.length);
  });
});
