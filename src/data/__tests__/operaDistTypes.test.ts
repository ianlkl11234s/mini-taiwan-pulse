import { describe, expect, it } from "vitest";
import {
  OPERA_DIST_CLASSES, OPERA_DIST_COLOR_RANGE, operaDistAlertAvailability, operaDistMixValue, operaDistRasterColor, operaDistRgb,
} from "../operaDistTypes";

/** 模擬 mapbox step：回傳 raster-value 落到的那一段的顏色 */
function stepLookup(expr: unknown[], value: number): unknown {
  let color = expr[2];
  for (let i = 3; i < expr.length; i += 2) {
    if (value >= (expr[i] as number)) color = expr[i + 1];
  }
  return color;
}

describe("OPERA DIST raster-color 去背", () => {
  const expr = operaDistRasterColor();

  it("每個官方狀態色都對回自己的顏色，只有「無擾動」透明", () => {
    for (const c of OPERA_DIST_CLASSES) {
      expect(stepLookup(expr, operaDistMixValue(c.rgb))).toBe(c.code === 0 ? "rgba(0, 0, 0, 0)" : operaDistRgb(c));
    }
  });

  it("各類混合值在 range 內且彼此至少隔 20 格 ramp（1024 格），取樣誤差不會跨類", () => {
    const values = OPERA_DIST_CLASSES.map((c) => operaDistMixValue(c.rgb)).sort((a, b) => a - b);
    const [lo, hi] = OPERA_DIST_COLOR_RANGE;
    const bin = (hi - lo) / 1024;
    expect(values[0]!).toBeGreaterThan(lo);
    expect(values[values.length - 1]!).toBeLessThan(hi);
    for (let i = 1; i < values.length; i++) expect(values[i]! - values[i - 1]!).toBeGreaterThan(20 * bin);
  });
});

describe("逐日警報可用日期", () => {
  const today = "2026-12-09";
  it("範圍內為 ok，起始前、缺日、還沒發布各自標明", () => {
    expect(operaDistAlertAvailability("2024-04-16", today)).toBe("ok");
    expect(operaDistAlertAvailability("2022-12-31", today)).toBe("before_start");
    expect(operaDistAlertAvailability("2025-06-03", today)).toBe("gap");
    expect(operaDistAlertAvailability("2026-02-09", today)).toBe("gap");
    expect(operaDistAlertAvailability("2026-12-06", today)).toBe("ok");
    expect(operaDistAlertAvailability("2026-12-07", today)).toBe("not_published");
    expect(operaDistAlertAvailability(today, today)).toBe("not_published");
  });
});
