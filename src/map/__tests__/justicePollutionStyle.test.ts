/** 2027-01-02 使用者選定：檢察署＝外圈＋深色間隙（A2）；裁處介質換亮一階（B）。 */
// @ts-expect-error — style-spec 的 CJS 入口無型別宣告（mapbox-gl 未導出），僅測試用
import { expression } from "mapbox-gl/dist/style-spec/index.cjs";
import { describe, expect, it } from "vitest";
import { PENALTY_MEDIA, pollutionMediumColor } from "../../data/pollutionTypes";
import { OVERLAY_REGISTRY } from "../overlayRegistry";

const paintOf = (id: string, suffix: string, isDark: boolean) =>
  (OVERLAY_REGISTRY.find((c) => c.id === id)!.layers.find((l) => l.suffix === suffix)!.paint as (d: boolean, p?: Record<string, number>) => Record<string, unknown>)(isDark, {});
const at = (value: unknown, zoom: number, properties: Record<string, unknown>) => {
  const parsed = expression.createExpression(value);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluate({ zoom }, { type: 1, properties });
};

describe("檢察署外圈", () => {
  it.each([true, false])("同級同色，圈與法院實心點之間有間隙（isDark=%s）", (isDark) => {
    const court = paintOf("court", "circle", isDark);
    const gap = paintOf("prosecutorsOffice", "gap", isDark);
    const ring = paintOf("prosecutorsOffice", "circle", isDark);
    for (const tier of ["supreme", "high", "district"]) for (const zoom of [6, 7.3, 10, 14]) {
      const courtRadius = at(court["circle-radius"], zoom, { court_type: tier });
      const gapWidth = at(gap["circle-stroke-width"], zoom, {});
      expect(at(gap["circle-radius"], zoom, { pros_type: tier })).toBeCloseTo(courtRadius);
      expect(at(ring["circle-radius"], zoom, { pros_type: tier })).toBeCloseTo(courtRadius + gapWidth);
      expect(gapWidth).toBeGreaterThanOrEqual(1);
      expect(at(ring["circle-stroke-width"], zoom, {})).toBeGreaterThanOrEqual(1);
      expect(at(ring["circle-stroke-color"], zoom, { pros_type: tier })).toBe(at(court["circle-color"], zoom, { court_type: tier }));
    }
    expect(ring["circle-opacity"]).toBe(0);
  });
});

describe("裁處介質色", () => {
  it.each([true, false])("兩層地圖與圖例、點選資訊同色，且七色各不相同（isDark=%s）", (isDark) => {
    const colors = PENALTY_MEDIA.map((m) => pollutionMediumColor(m, isDark));
    expect(new Set(colors).size).toBe(PENALTY_MEDIA.length);
    for (const [id, suffix] of [["pollutionPenaltyCritical", "critical-circle"], ["pollutionPenaltyGeneral", "general-circle"]] as const) {
      const paint = paintOf(id, suffix, isDark);
      expect(PENALTY_MEDIA.map((m) => at(paint["circle-color"], 13, { event_medium: m }))).toEqual(colors);
    }
  });

  it("一般層：高額比一般大且更實；白框只給連續處罰／停工", () => {
    const paint = paintOf("pollutionPenaltyGeneral", "general-circle", true);
    const [high, normal] = ["high", "normal"].map((severity_event) => ({ r: at(paint["circle-radius"], 13, { severity_event }), o: at(paint["circle-opacity"], 13, { severity_event }) }));
    expect(high!.r).toBeGreaterThan(normal!.r);
    expect(high!.o).toBeGreaterThan(normal!.o);
    expect(at(paint["circle-stroke-color"], 13, {})).not.toBe("#ffffff");
    expect(at(paint["circle-stroke-color"], 13, { is_stop_order: 1 })).toBe("#ffffff");
  });
});
