import { describe, expect, it } from "vitest";
import { HOTSPOT_YEARS, HOTSPOT_YEAR_OPTIONS, hotspotYearInFile } from "../trafficEnforcementTypes";

describe("事故路口群聚年份索引對照", () => {
  it("選單每個選項恰好對到一個年份檔", () => {
    HOTSPOT_YEAR_OPTIONS.forEach((option, index) => {
      const shown = HOTSPOT_YEARS.filter((year) => hotspotYearInFile(index, year));
      expect(shown).toEqual([Number(option.value)]);
    });
  });
  it("未設定索引視為第一個選項（2025）", () => {
    expect(hotspotYearInFile(undefined, 2025)).toBe(true);
    expect(hotspotYearInFile(undefined, 2026)).toBe(false);
  });
  it("未知索引兩年都不顯示，不默默當成 2026", () => {
    for (const idx of [2, 4, -1]) for (const year of HOTSPOT_YEARS) expect(hotspotYearInFile(idx, year)).toBe(false);
  });
});
