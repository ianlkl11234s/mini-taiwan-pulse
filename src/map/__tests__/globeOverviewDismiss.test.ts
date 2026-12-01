import { describe, expect, it } from "vitest";
import { globeOverviewAllowed, parseGlobeDismissMode } from "../globeOverviewDismiss";

// 地球總覽關閉方式三案試用版：選定一案後連同本檔一起整理
const base = { dismissed: false, forced: false, toggleOn: true, globeScale: true };

describe("網址 go= 解析", () => {
  it("只認 a／b／c／d，其他當沒帶", () => {
    expect(parseGlobeDismissMode("?go=a")).toBe("a");
    expect(parseGlobeDismissMode("?v=1&go=c")).toBe("c");
    expect(parseGlobeDismissMode("?go=d")).toBe("d");
    expect(parseGlobeDismissMode("?go=x")).toBeNull();
    expect(parseGlobeDismissMode("")).toBeNull();
  });
});

describe("允不允許出現", () => {
  it("沒帶 go：一律允許", () => {
    expect(globeOverviewAllowed(null, { ...base, dismissed: true, toggleOn: false }, true)).toBe(true);
  });
  it("甲：世界圖層開著或已關掉時不出現；選單叫出（forced）一定出現", () => {
    expect(globeOverviewAllowed("a", base, false)).toBe(true);
    expect(globeOverviewAllowed("a", base, true)).toBe(false);
    expect(globeOverviewAllowed("a", { ...base, dismissed: true }, false)).toBe(false);
    expect(globeOverviewAllowed("a", { ...base, dismissed: true, forced: true }, true)).toBe(true);
  });
  it("乙：只看關閉記錄，世界圖層開著照樣出現", () => {
    expect(globeOverviewAllowed("b", base, true)).toBe(true);
    expect(globeOverviewAllowed("b", { ...base, dismissed: true }, false)).toBe(false);
  });
  it("丙：只看世界面板開關", () => {
    expect(globeOverviewAllowed("c", base, true)).toBe(true);
    expect(globeOverviewAllowed("c", { ...base, toggleOn: false }, false)).toBe(false);
  });
  it("丁：只看圖層面板開關，世界圖層開著照樣出現", () => {
    expect(globeOverviewAllowed("d", base, true)).toBe(true);
    expect(globeOverviewAllowed("d", { ...base, toggleOn: false }, false)).toBe(false);
  });
});
