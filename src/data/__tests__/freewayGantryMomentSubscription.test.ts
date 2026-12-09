import { afterEach, describe, expect, it, vi } from "vitest";

// Codex review #1375（comment 4783128701）：兩層同開、CMS 帶頭時，車速層的 popup／圖例要跟著 CMS 的當天時鐘重繪
const snapshots = vi.hoisted(() => [] as (() => unknown)[]);
vi.mock("react", () => ({
  useSyncExternalStore: (_sub: unknown, get: () => unknown) => { snapshots.push(get); return get(); },
}));

const { useFreewayGantryMoment } = await import("../freewayGantryLongTerm");
const { freewayCmsSnapshot } = await import("../freewayCmsReplayStore");
await import("../freewayCmsLongTerm"); // 登記 CMS 的當天時刻
const { longTermBarStore, periodsOf, trackOpened } = await import("../../state/longTermBarStore");
const { layerVisibilityStore } = await import("../../state/layerVisibilityStore");

const vis = (k: string) => layerVisibilityStore.getVisibility(k as "freewayCmsReplay");

describe("車速回放 popup／圖例的格子訂閱", () => {
  afterEach(() => {
    longTermBarStore.reset();
    layerVisibilityStore.setVisibility("freewayGantryReplay", false);
    layerVisibilityStore.setVisibility("freewayCmsReplay", false);
  });

  it("CMS 帶頭時，CMS 時鐘移動會改變車速層訂閱的快照（才會觸發重繪）", () => {
    expect(freewayCmsSnapshot()).toBeTruthy();
    layerVisibilityStore.setVisibility("freewayGantryReplay", true); trackOpened(vis);
    layerVisibilityStore.setVisibility("freewayCmsReplay", true); trackOpened(vis);
    const p = periodsOf("freewayCmsReplay").findIndex((x) => x.start === "2026-12-02");
    longTermBarStore.expandDay("freewayCmsReplay", p, 46); // 07:40

    snapshots.length = 0;
    expect(useFreewayGantryMoment(null).slot).toBe(92);
    const before = snapshots.map((g) => g());
    longTermBarStore.setSlot("freewayCmsReplay", 60); // 10:00
    const after = snapshots.map((g) => g());
    expect(after).not.toEqual(before);
    snapshots.length = 0;
    expect(useFreewayGantryMoment(null).slot).toBe(120);
  });
});
