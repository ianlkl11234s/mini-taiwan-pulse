import { expect, it } from "vitest";
import { parkingDayEvidence } from "../parkingEvidence";
import type { ParkingDayData } from "../../../../data/parkingLoader";

const now = Date.parse("2026-12-20T06:00:00Z");
const day = (date: string, timeline: string, spaces = 20): ParkingDayData => ({
  date,
  fc: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [121, 25] },
        properties: { car_park_uid: "A", total_spaces: spaces },
      },
    ],
  },
  timelines: [timeline],
  lastPopulatedSlot: 95,
});
const at = (slot: number, value: string) => "-".repeat(slot) + value + "-".repeat(95 - slot);

it("以同場、同一 15 分鐘槽與穩定容量比較路外空位率", () => {
  const result = parkingDayEvidence(day("2026-12-20", at(56, "3")), day("2026-12-13", at(56, "6")), now);
  expect(result?.value).toBe("約 33%");
  expect(result?.detail).toContain("少 33 個百分點");
  expect(result?.detail).toContain("同場 1 場、穩定容量 20 格");
  expect(result?.detail).toContain("14:00");
});

it("容量變動或任一時點缺空位率時不做跨期推論", () => {
  expect(
    parkingDayEvidence(day("2026-12-20", at(56, "3")), day("2026-12-13", at(56, "6"), 21), now),
  ).toBeNull();
  expect(parkingDayEvidence(day("2026-12-20", at(56, "-")), day("2026-12-13", at(56, "6")), now)).toBeNull();
});
