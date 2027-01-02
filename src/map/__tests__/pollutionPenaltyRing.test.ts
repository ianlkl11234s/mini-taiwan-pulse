/** 重大裁處的外框編碼（連續處罰／停工）要通過共用點樣式後仍看得出來；圖例 penaltyNote 寫的就是這個外框。 */
// @ts-expect-error — style-spec 的 CJS 入口無型別宣告（mapbox-gl 未導出），僅測試用
import { expression } from "mapbox-gl/dist/style-spec/index.cjs";
import { describe, expect, it } from "vitest";
import { OVERLAY_REGISTRY } from "../overlayRegistry";

const layer = OVERLAY_REGISTRY.find((c) => c.id === "pollutionPenaltyCritical")!.layers.find((l) => l.type === "circle")!;
const evaluate = (value: unknown, properties: Record<string, unknown>) => {
  const parsed = expression.createExpression(value);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluate({ zoom: 13 }, { type: 1, properties });
};

describe("重大裁處外框", () => {
  it.each([[true, "#ffffff"], [false, "#111827"]])("isDark=%s：連續或停工才有明顯外框", (isDark, ring) => {
    const paint = (layer.paint as (d: boolean, p?: Record<string, number>) => Record<string, unknown>)(isDark, {});
    const look = (props: Record<string, unknown>) => [evaluate(paint["circle-stroke-color"], props), evaluate(paint["circle-stroke-width"], props)];
    const plain = look({ is_continuous: 0, is_stop_order: 0 });
    for (const props of [{ is_continuous: 1 }, { is_stop_order: 1 }]) expect(look(props)).toEqual([ring, 2]);
    expect(plain[0]).not.toBe(ring);
    expect(plain[1]).toBe(1);
    expect(look({})).toEqual(plain);
  });
});
