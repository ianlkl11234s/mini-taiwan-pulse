import { describe, expect, it, vi } from "vitest";
import { placedProportionalLabelRanks, proportionalLabelLayerId } from "../analysisResultOverlay";

/** 兩個比例結果同時顯示：結果 0 的第 1 名標籤被碰撞擋掉，結果 1 的第 1 名有畫出來。 */
function fakeMap() {
  const drawn: Record<string, number[]> = { [proportionalLabelLayerId(0)]: [2], [proportionalLabelLayerId(1)]: [1, 2] };
  return {
    getLayer: (id: string) => (id in drawn ? ({ id } as never) : undefined),
    queryRenderedFeatures: vi.fn((options?: { layers?: string[] }) =>
      (options?.layers ?? Object.keys(drawn)).flatMap(id => (drawn[id] ?? []).map(rank => ({ properties: { _label_rank: rank } })))) as never,
  };
}

describe("placedProportionalLabelRanks", () => {
  it("reads only the selected result's label layer, so another result's rank 1 does not count", () => {
    const map = fakeMap();
    expect([...placedProportionalLabelRanks(map, 0, "_label_rank")]).toEqual([2]);
    expect([...placedProportionalLabelRanks(map, 1, "_label_rank")].sort()).toEqual([1, 2]);
  });

  it("returns an empty set when the result has no label layer", () => {
    expect(placedProportionalLabelRanks(fakeMap(), 5, "_label_rank").size).toBe(0);
  });
});
