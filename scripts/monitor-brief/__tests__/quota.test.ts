import { describe, expect, it } from "vitest";
import { spend, usage } from "../quota";

const day = "2026-12-23";
describe("監看說明的每日上限", () => {
  it("白天用完 8 次，傍晚固定重寫照樣能跑（12-23 那天被擋）", () => {
    const used = usage({ day, calls: 8 }, day);
    expect(spend(used, false)).toBeNull();
    expect(spend(used, true)).toEqual({ day, calls: 8, forced: 1 });
  });
  it("固定重寫一天最多 2 次，不佔每小時的 8 次", () => {
    expect(spend({ day, calls: 0, forced: 2 }, true)).toBeNull();
    expect(spend({ day, calls: 7, forced: 2 }, false)).toEqual({ day, calls: 8, forced: 2 });
  });
  it("換日歸零", () => {
    expect(usage({ day, calls: 8, forced: 2 }, "2026-12-24")).toEqual({ day: "2026-12-24", calls: 0, forced: 0 });
  });
});
