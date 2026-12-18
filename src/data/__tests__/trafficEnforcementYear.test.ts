import { describe, expect, it } from "vitest";
import { HOTSPOT_YEARS, HOTSPOT_YEAR_OPTIONS, TAOYUAN_REPORT_YEARS, hotspotYearInFile, taoyuanReportFillOpacity, taoyuanReportProperty } from "../trafficEnforcementTypes";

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

describe("桃園檢舉格網年份與類別索引對照", () => {
  it("認得的索引對到欄位；未設定用預設年", () => {
    expect(taoyuanReportProperty(0, 0)).toBe(`reports_${TAOYUAN_REPORT_YEARS[0]}`);
    expect(taoyuanReportProperty(1, 1)).toBe(`parking_${TAOYUAN_REPORT_YEARS[1]}`);
    expect(taoyuanReportProperty(undefined, undefined)).toMatch(/^reports_\d{4}$/);
  });
  it("未知年份或類別索引回 null、整層不畫（不退回預設年）", () => {
    for (const [y, c] of [[99, 0], [-1, 0], [0, 2], [0, 9]] as const) {
      expect(taoyuanReportProperty(y, c)).toBeNull();
      expect(taoyuanReportFillOpacity(y, c, 0.8)).toBe(0);
    }
  });
});
