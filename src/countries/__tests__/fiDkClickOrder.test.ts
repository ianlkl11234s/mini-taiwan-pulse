import { describe, expect, it } from "vitest";
import { FI_PACK_CLICK_SLOTS } from "../fi/clicks";
import { DK_PACK_CLICK_SLOTS } from "../dk/clicks";

// Codex review #1396 r4809315372／#1403 r4810328602：大範圍的面不能排在站點、學校等 POI 之前
// （gisHitCandidates 依登記順序、第一個命中就停）。混合小面條目（公園／遺產／機場等）例外。
const flat = (slots: Readonly<Record<number, readonly { layers: string[]; type: string }[]>>) =>
  Object.keys(slots).map(Number).sort((a, b) => a - b).flatMap((k) => slots[k]!);

describe.each([
  ["芬蘭", FI_PACK_CLICK_SLOTS, ["fiParksOsm", "fiHeritage"]],
  ["丹麥", DK_PACK_CLICK_SLOTS, ["dkAirports", "dkParksOsm", "dkWasteFacilitiesOsm"]],
] as const)("%s點擊順序", (_name, slots, mixedSmall) => {
  const entries = flat(slots as never);
  const isFill = (e: { layers: string[]; type: string }) => e.layers.some((l) => l.endsWith("-fill")) && !(mixedSmall as readonly string[]).includes(e.type);

  it("大範圍面條目全部排在純點／線條目之後", () => {
    const firstFill = entries.findIndex(isFill);
    expect(firstFill).toBeGreaterThanOrEqual(0);
    const pureAfter = entries.slice(firstFill).filter((e) => !isFill(e)).map((e) => e.type);
    expect(pureAfter).toEqual([]);
  });
});
