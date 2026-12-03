import { describe, expect, it } from "vitest";
import { lastPopulatedSlotOf, resolveShownSlot, slotLabel, roadCongestionShownStore } from "../roadCongestionLoader";
import { formatGroundwaterDelta24h } from "../groundwaterLoader";

describe("road congestion shown snapshot", () => {
  it("slotLabel 以 5 分鐘為一槽", () => {
    expect(slotLabel(0)).toBe("00:00");
    expect(slotLabel(173)).toBe("14:25");
    expect(slotLabel(287)).toBe("23:55");
  });
  it("resolveShownSlot clamp 並標記", () => {
    expect(resolveShownSlot(200, 173)).toEqual({ slot: 173, clamped: true });
    expect(resolveShownSlot(100, 173)).toEqual({ slot: 100, clamped: false });
  });
  it("store 內容相同不重複通知", () => {
    let n = 0;
    const un = roadCongestionShownStore.subscribe(() => { n++; });
    roadCongestionShownStore.set({ date: "2026-12-01", slot: 1, clamped: false });
    roadCongestionShownStore.set({ date: "2026-12-01", slot: 1, clamped: false });
    roadCongestionShownStore.set(null);
    un();
    expect(n).toBe(2);
  });
});

describe("formatGroundwaterDelta24h", () => {
  it("帶正負號與單位", () => {
    expect(formatGroundwaterDelta24h(-0.05)).toBe("-0.05 m");
    expect(formatGroundwaterDelta24h(0.123)).toBe("+0.12 m");
  });
  it("缺值顯示 —，不是 0", () => {
    for (const v of [null, undefined, "", "abc", NaN]) expect(formatGroundwaterDelta24h(v)).toBe("—");
  });
  it("真實 0 顯示 0.00 m", () => {
    expect(formatGroundwaterDelta24h(0)).toBe("0.00 m");
    expect(formatGroundwaterDelta24h(-0.001)).toBe("0.00 m");
  });
});

describe("lastPopulatedSlotOf（Codex review #1352 comment 4765087619）", () => {
  const gap = "-".repeat(288);
  const at = (i: number, ch = "2") => gap.slice(0, i) + ch + gap.slice(i + 1);
  it("無路段或全是缺值時回 -1，不是 0", () => {
    expect(lastPopulatedSlotOf([])).toBe(-1);
    expect(lastPopulatedSlotOf([{ timeline: gap }])).toBe(-1);
  });
  it("00:00 槽真的有資料時回 0；多段取最大", () => {
    expect(lastPopulatedSlotOf([{ timeline: at(0) }])).toBe(0);
    expect(lastPopulatedSlotOf([{ timeline: at(0) }, { timeline: at(173, "4") }])).toBe(173);
  });
});
