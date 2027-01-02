/** 重大裁處的外框（連續處罰／停工）要一眼看得出來；圖例 penaltyNote 寫的就是這個外框。 */
// @ts-expect-error — style-spec 的 CJS 入口無型別宣告（mapbox-gl 未導出），僅測試用
import { expression } from "mapbox-gl/dist/style-spec/index.cjs";
import { describe, expect, it } from "vitest";
import { OVERLAY_REGISTRY } from "../overlayRegistry";

const layers = OVERLAY_REGISTRY.find((c) => c.id === "pollutionPenaltyCritical")!.layers;
const layer = (suffix: string) => layers.find((l) => l.suffix === suffix)!;
const paintOf = (suffix: string, isDark: boolean, params: Record<string, number> = {}) =>
  (layer(suffix).paint as (d: boolean, p?: Record<string, number>) => Record<string, unknown>)(isDark, params);
const evaluate = (value: unknown, properties: Record<string, unknown>, zoom = 13) => {
  const parsed = expression.createExpression(value);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluate({ zoom }, { type: 1, properties });
};

describe("重大裁處外框", () => {
  it("只框連續處罰／停工，而且畫在所有點之上（同址多筆不會蓋住框）", () => {
    const filter = layer("critical-frame").filter;
    const shown = (props: Record<string, unknown>) => evaluate(filter, { severity_event: "critical", ...props });
    expect(shown({ is_continuous: 1 })).toBe(true);
    expect(shown({ is_stop_order: 1 })).toBe(true);
    expect(shown({ is_continuous: 0, is_stop_order: 0 })).toBe(false);
    expect(shown({})).toBe(false);
    expect(shown({ is_stop_order: 1, severity_event: "normal" })).toBe(false);
    expect(layers[layers.length - 1]!.suffix).toBe("critical-frame");
  });

  it.each([[true, "#ffffff"], [false, "#111827"]])("isDark=%s：不透明的粗框，和填色隔一道反差細縫", (isDark, frame) => {
    const point = paintOf("critical-circle", isDark);
    const ring = paintOf("critical-frame", isDark);
    expect([ring["circle-stroke-color"], ring["circle-stroke-width"], ring["circle-stroke-opacity"], ring["circle-opacity"]]).toEqual([frame, 2, 1, 0]);
    expect(point["circle-stroke-color"]).not.toBe(frame);
    for (const zoom of [5, 11, 14]) for (const penalty_money of [1e5, 5e6]) {
      const gap = evaluate(ring["circle-radius"], { penalty_money }, zoom) - evaluate(point["circle-radius"], { penalty_money }, zoom);
      expect(gap).toBeCloseTo(point["circle-stroke-width"] as number);
    }
  });

  it("跟著透明度與大小滑桿", () => {
    expect(paintOf("critical-frame", true, { pollutionPenaltyOpacity: 0.3 })["circle-stroke-opacity"]).toBe(0.5);
    const r = (scale: number) => evaluate(paintOf("critical-frame", true, { pollutionPenaltyScale: scale })["circle-radius"], { penalty_money: 1e6 });
    expect(r(2) - 1).toBeCloseTo((r(1) - 1) * 2);
  });
});
