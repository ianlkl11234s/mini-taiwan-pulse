import { OVERLAY_REGISTRY } from "../../map/overlayRegistry";
import { withPointSpec } from "../../map/pointSpec";
import { describe, expect, it } from "vitest";
import {
  SCHOOL_ENROLLMENT_UNLOCATED, SCHOOL_LEVEL_OPTIONS, SCHOOL_SIZE_STOPS, SCHOOL_YEARS, schoolChangeColors, schoolEnrollmentColor, schoolEnrollmentFilter,
  schoolEnrollmentRadius, schoolEnrollmentStroke, schoolNeutral, NEUTRAL_RADIUS, NEUTRAL_FILL, schoolIndigenousColors, schoolLegendRadius, schoolModeAt, schoolYearAt,
} from "../schoolEnrollmentTypes";
import { LEARNING_KIND_OPTIONS, LEARNING_SITES_UNLOCATED, learningSitesFilter } from "../learningSitesTypes";
import { DIVERGING_SCHOOL_CHANGE_6, SCHOOL_INDIGENOUS_SHARE_4, MAP_CATEGORICAL } from "../../map/categoricalPalette";
import { STATISTICS_SEQUENTIAL_SCHEMES } from "../statisticsVisuals";

describe("學校學生數：缺值不當 0、對照表以外的索引不畫", () => {
  it("未登記的模式或學年索引：不畫任何點（不默默退回預設）", () => {
    expect(schoolModeAt(9)).toBeNull();
    expect(schoolYearAt(99)).toBeNull();
    expect(JSON.stringify(schoolEnrollmentFilter({ mode: 9 }))).toContain("__unknown_param__");
    expect(schoolEnrollmentRadius({ year: 99 })).toBe(0);
  });
  it("學生數模式只畫該學年有數字的學校；十年增減與原住民模式不以學生數過濾（缺值畫中性灰）", () => {
    expect(JSON.stringify(schoolEnrollmentFilter({ mode: 0, year: 0 }))).toContain('"n114"');
    expect(JSON.stringify(schoolEnrollmentFilter({ mode: 0, year: 11 }))).toContain('"n103"');
    expect(JSON.stringify(schoolEnrollmentFilter({ mode: 1, year: 0 }))).not.toContain("typeof");
    expect(JSON.stringify(schoolEnrollmentFilter({ mode: 2, year: 3 }))).not.toContain("typeof");
  });
  it("學制多選：預設只有國小；全關＝不顯示", () => {
    expect(JSON.stringify(schoolEnrollmentFilter({}))).toContain('["literal",["elementary"]]');
    expect(JSON.stringify(schoolEnrollmentFilter({ levelMask: 0 }))).toContain("__multi_select_none__");
    expect(JSON.stringify(schoolEnrollmentFilter({ levelMask: 0b111 }))).toContain('["literal",["elementary","junior","senior"]]');
  });
  it("範圍：全校 50 人以下、偏遠、特偏、極偏各自對到欄位", () => {
    expect(JSON.stringify(schoolEnrollmentFilter({ scope: 1 }))).toContain('"mini50"');
    expect(JSON.stringify(schoolEnrollmentFilter({ scope: 2 }))).toContain('["has","remote_class"]');
    expect(JSON.stringify(schoolEnrollmentFilter({ scope: 3 }))).toContain("特偏");
    expect(JSON.stringify(schoolEnrollmentFilter({ scope: 4 }))).toContain("極偏");
  });
  it("圓半徑：缺數字用固定小半徑；十年增減模式讀 2025 學年（n114）", () => {
    const radius = JSON.stringify(schoolEnrollmentRadius({ mode: 0, year: 4 }));
    expect(radius).toContain('"n110"');
    expect(radius).toContain('["==",["typeof",["get","n110"]],"number"]');
    expect(JSON.stringify(schoolEnrollmentRadius({ mode: 1, year: 4 }))).toContain('"n114"');
    expect(schoolLegendRadius(0)).toBe(SCHOOL_SIZE_STOPS[0][1]);
    expect(schoolLegendRadius(4000)).toBe(16);
    expect(schoolLegendRadius(800, 2)).toBe(18);
  });
  it("顏色：十年增減只有 chg_status＝ok 且有數字才上分級色；原住民級距 0 與缺值都是中性灰", () => {
    const change = JSON.stringify(schoolEnrollmentColor(true, { mode: 1, year: 0 }));
    expect(change).toContain('["==",["get","chg_status"],"ok"]');
    expect(change).toContain('["==",["typeof",["get","chg_pct"]],"number"]');
    const ib = JSON.stringify(schoolEnrollmentColor(true, { mode: 2, year: 0 }));
    expect(ib).toContain('["==",["typeof",["get","ib114"]],"number"]');
    expect(ib).toContain(NEUTRAL_FILL);
  });
  it("色票只來自設計系統色盤：學制＝類別色盤、增減＝PuOr、占比級距＝教育 Purples；學制色與據點類型色兩兩不同", () => {
    expect(schoolChangeColors(true)).toEqual(DIVERGING_SCHOOL_CHANGE_6.dark);
    expect(schoolIndigenousColors(false)).toEqual(SCHOOL_INDIGENOUS_SHARE_4.light);
    const income = STATISTICS_SEQUENTIAL_SCHEMES.income;
    expect(SCHOOL_INDIGENOUS_SHARE_4.light).toEqual([1, 3, 5, 7].map((i) => income.colors[i]));
    expect(SCHOOL_INDIGENOUS_SHARE_4.dark).toEqual([1, 3, 5, 7].map((i) => income.darkColors[i]));
    const categorical = new Set<string>(MAP_CATEGORICAL.dark);
    const all = [...SCHOOL_LEVEL_OPTIONS.map((o) => o.color.dark), ...LEARNING_KIND_OPTIONS.map((o) => o.color.dark)];
    for (const color of all) expect(categorical.has(color)).toBe(true);
    expect(new Set(all).size).toBe(all.length);
  });
  it("尚未定位的單位數＝4,158 − 4,152＝6（學校）；終身學習＝1,147 − 1,066＝81", () => {
    expect(SCHOOL_ENROLLMENT_UNLOCATED).toBe(6);
    expect(LEARNING_SITES_UNLOCATED).toBe(81);
    expect(SCHOOL_YEARS[0]).toBe(114);
  });
  it("終身學習類型多選：全選與未設定不限制、全關不顯示", () => {
    expect(learningSitesFilter()).toEqual(["has", "kind"]);
    expect(learningSitesFilter(0b111)).toEqual(["has", "kind"]);
    expect(JSON.stringify(learningSitesFilter(0))).toContain("__multi_select_none__");
    expect(JSON.stringify(learningSitesFilter(0b001))).toContain('["literal",["elder_center"]]');
  });
  it("十年增減：不可比／無基期的點是小的灰色空心圈（不依學生數放大）；有增減的點才用分級色", () => {
    const radius = JSON.stringify(schoolEnrollmentRadius({ mode: 1, year: 0 }));
    expect(radius).toContain(String(NEUTRAL_RADIUS));
    expect(radius).toContain('"chg_status"');
    expect(JSON.stringify(schoolEnrollmentColor(true, { mode: 1, year: 0 }))).toContain(NEUTRAL_FILL);
    const stroke = JSON.stringify(schoolEnrollmentStroke(true, { mode: 1, year: 0 }).color);
    expect(stroke).toContain(schoolNeutral(true));
  });
  it("空心圈的灰框經過全站點圖層規則（withPointSpec）後仍是灰色，不被換成標準外框", () => {
    const config = withPointSpec(OVERLAY_REGISTRY.find((c) => c.id === "eduSchoolEnrollment")!);
    for (const mode of [1, 2]) {
      const color = config.layers[0]!.paint(true, { schoolEnrollmentModeIdx: mode, schoolEnrollmentYearIdx: 0 })["circle-stroke-color"] as unknown[];
      expect(color[0]).toBe("case");
      expect((color[1] as unknown[])[0]).toBe("!");
      expect(color[2]).toBe(schoolNeutral(true));
    }
  });
  it("十年增減 6 級色：相鄰級拉開（RGB 距離 > 60），與灰色框 > 40（灰色另以空心小圈區隔）", () => {
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const dist = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    for (const dark of [true, false]) {
      const colors = schoolChangeColors(dark);
      for (let i = 1; i < colors.length; i += 1) expect(dist(colors[i - 1]!, colors[i]!), `${dark} ${i}`).toBeGreaterThan(60);
      for (const color of colors) expect(dist(color, schoolNeutral(dark)), `${dark} ${color}`).toBeGreaterThan(40);
    }
  });
  it("原住民占比 4 級：相鄰級明度（亮度）逐級下降且差距 > 0.08，暗／亮底都一樣", () => {
    const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    for (const dark of [true, false]) {
      const colors = schoolIndigenousColors(dark);
      for (let i = 1; i < colors.length; i += 1) expect(lum(colors[i - 1]!) - lum(colors[i]!), `${dark} ${i}`).toBeGreaterThan(0.08);
    }
  });
});
