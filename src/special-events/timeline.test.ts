import { describe, expect, it } from "vitest";
import { addDays, daysInclusive, isVisibleOn, nextCursor, shouldKeepPlaying } from "./timeline";

describe("special event date-only timeline", () => {
  it("keeps both date boundaries without UTC conversion", () => {
    expect(daysInclusive("2026-05-01", "2026-05-03")).toEqual(["2026-05-01", "2026-05-02", "2026-05-03"]);
    expect(addDays("2026-05-31", 1)).toBe("2026-06-01");
  });

  it("only shows a relation from its known record date; unknowns are not interpolated", () => {
    expect(isVisibleOn("2026-06-10", "2026-06-09")).toBe(false);
    expect(isVisibleOn("2026-06-10", "2026-06-10")).toBe(true);
  });

  it("stops at the endpoint instead of wrapping", () => {
    expect(nextCursor("2026-10-04", "2026-10-05")).toBe("2026-10-05");
    expect(nextCursor("2026-10-05", "2026-10-05")).toBe("2026-10-05");
    expect(shouldKeepPlaying("2026-10-05", "2026-10-05")).toBe(false);
  });
});
