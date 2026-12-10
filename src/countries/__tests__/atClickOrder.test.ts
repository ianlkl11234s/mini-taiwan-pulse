import { describe, expect, it } from "vitest";
import { AT_PACK_CLICK_SLOTS } from "../at/clicks";

// Codex review #1391 r4805757004：全國範圍的面（法院／勞動市場區）不能排在站點、學校等 POI 之前
// （gisHitCandidates 依登記順序、第一個命中就停）
describe("奧地利點擊順序", () => {
  const entries = Object.keys(AT_PACK_CLICK_SLOTS).map(Number).sort((a, b) => a - b).flatMap((k) => AT_PACK_CLICK_SLOTS[k]!);
  const isFill = (e: (typeof entries)[number]) => e.layers.some((l) => l.endsWith("-fill"));

  it("含面（-fill）的條目全部排在純點／線條目之後（混合條目 atCemeteries 除外）", () => {
    const firstFill = entries.findIndex((e) => isFill(e) && e.type !== "atCemeteries");
    expect(firstFill).toBeGreaterThanOrEqual(0);
    const pureAfter = entries.slice(firstFill).filter((e) => !isFill(e)).map((e) => e.type);
    expect(pureAfter).toEqual([]);
  });
});
