import { describe, expect, it } from "vitest";
import { datePosition, segmentLayout, cursorMeaning } from "./cargoTimeline";
import type { CargoSegment } from "./cargoData";
const windowSegment: CargoSegment = { id: "test", label: "運輸窗口", kind: "unknown", timing: "window", start: null, end: null, displayStart: "2025-03-24", displayEnd: "2025-05-01", status: "planned", from: null, to: null, note: "", sourceUrl: "https://example.com", sourcePublishedAt: "2025-01-06" };
describe("cargo Gantt date semantics", () => {
  it("positions civil dates without device timezone shifts and clamps bounds", () => {
    expect(datePosition("2025-01-06", "2025-01-01", "2025-01-11")).toBe(50);
    expect(datePosition("2024-12-31", "2025-01-01", "2025-01-11")).toBe(0);
    expect(datePosition("2025-02-01", "2025-01-01", "2025-01-11")).toBe(100);
  });
  it("draws a planning window without filling unknown event dates", () => {
    expect(segmentLayout(windowSegment, "2025-01-01", "2025-09-15")).not.toBeNull();
    expect(windowSegment.start).toBeNull(); expect(windowSegment.end).toBeNull();
    expect(cursorMeaning(windowSegment, "2025-04-01")).toContain("當日位置未知");
    expect(windowSegment.status).toBe("planned");
  });
  it("never fabricates a bar for undated stages or out of range data", () => {
    expect(segmentLayout({ ...windowSegment, timing: "undated", displayStart: null, displayEnd: null }, "2025-01-01", "2025-09-15")).toBeNull();
    expect(segmentLayout(windowSegment, "2026-01-01", "2026-09-15")).toBeNull();
  });
});
