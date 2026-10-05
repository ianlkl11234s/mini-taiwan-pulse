import { describe, expect, it } from "vitest";
import { cargoPlaces, cargoViews } from "./cargoData";

describe("cargo Gantt source contract", () => {
  const plan2025 = cargoViews[0]!;
  const context2026 = cargoViews[1]!;

  it("keeps the six official 2025 planning rows and their bounded date range", () => {
    expect(plan2025).toMatchObject({ id: "amr-2025-planned-sets", start: "2025-01-01", end: "2025-09-15", initialDate: "2025-06-01" });
    expect(plan2025.rows).toHaveLength(6);
    expect(plan2025.rows.flatMap(row => row.segments)).toHaveLength(41);
    expect(plan2025.rows.map(row => row.id)).toEqual(["set-1", "set-2", "set-3", "set-4", "set-5", "set-6"]);
    for (const row of plan2025.rows) {
      expect(row.identity).toBe("official-number");
      expect(row.segments.every(segment => segment.status === "planned")).toBe(true);
    }
  });

  it("keeps 2026 aliases separate from 2025 set identities", () => {
    expect(context2026).toMatchObject({ id: "amr-2026-reported-context", start: "2026-07-01", end: "2026-12-10", initialDate: "2026-09-28" });
    expect(context2026.rows).toHaveLength(6);
    expect(context2026.rows.flatMap(row => row.segments)).toHaveLength(18);
    expect(context2026.rows.filter(row => row.identity === "context-alias")).toHaveLength(5);
    expect(context2026.rows.filter(row => row.identity === "unidentified").map(row => row.id)).toEqual(["unidentified-sixth"]);
    expect(context2026.rows.some(row => /^set-\d+$/.test(row.id))).toBe(false);
  });

  it("does not turn windows and approximate durations into observed dates", () => {
    const segments = context2026.rows.flatMap(row => row.segments);
    for (const segment of segments.filter(segment => segment.timing === "window")) {
      expect(segment.start).toBeNull();
      expect(segment.end).toBeNull();
      expect(segment.note).toMatch(/不是.*實際/);
    }
    const sea = segments.find(segment => segment.id === "bahrain-context-sea")!;
    expect(sea).toMatchObject({ timing: "approximate", start: "2026-08-24", end: null, displayEnd: "2026-09-07" });
    expect(sea.note).toContain("不是觀測到的抵達日期");
  });

  it("uses valid manual regional points and retains planned final-race support", () => {
    expect(new Set(cargoPlaces.map(place => place.id)).size).toBe(cargoPlaces.length);
    for (const place of cargoPlaces) {
      expect(Math.abs(place.coordinates[0])).toBeLessThanOrEqual(180);
      expect(Math.abs(place.coordinates[1])).toBeLessThanOrEqual(90);
      expect(place.precisionNote).toContain("代表點");
    }
    const finalPlan = context2026.rows.flatMap(row => row.segments).find(segment => segment.id === "azerbaijan-context-abudhabi-race")!;
    expect(finalPlan.status).toBe("planned");
    for (const segment of context2026.rows.flatMap(row => row.segments).filter(segment => segment.kind === "race" && segment.start! > "2026-09-28")) {
      expect(segment.status).toBe("planned");
      expect(segment.calendarSourceUrl).toBe("https://www.formula1.com/en/racing/2026");
    }
  });
});
