import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { compareStore } from "../state/compareStore";
import { layerVisibilityStore } from "../state/layerVisibilityStore";
import { statisticsDisplayModeStore } from "../state/statisticsDisplayModeStore";
import { forceStatsOverlapForCompare, resetCompareStatsPref, restoreStatsModeAfterCompare, watchCompareForStatsRestore } from "./compareStatsPref";

const mode = () => statisticsDisplayModeStore.getSnapshot().mode;

describe("compareStatsPref", () => {
  let stop: () => void;
  beforeEach(() => { statisticsDisplayModeStore.reset(); resetCompareStatsPref(); compareStore.setEnabled(false); stop = watchCompareForStatsRestore(); });
  afterEach(() => { stop(); compareStore.setEnabled(false); statisticsDisplayModeStore.reset(); resetCompareStatsPref(); });

  it("開比較改成 overlap，比較被關掉時還原成原本的 single", () => {
    compareStore.open("slider");
    forceStatsOverlapForCompare();
    expect(mode()).toBe("overlap");
    compareStore.setEnabled(false);
    expect(mode()).toBe("single");
  });

  it("原本就是 overlap：不動也不還原", () => {
    statisticsDisplayModeStore.setMode("overlap", layerVisibilityStore.getAll());
    compareStore.open("slider");
    forceStatsOverlapForCompare();
    compareStore.setEnabled(false);
    expect(mode()).toBe("overlap");
  });

  it("使用者改成 single 後關比較：維持使用者選的 single（不被覆寫）", () => {
    compareStore.open("slider");
    forceStatsOverlapForCompare();
    statisticsDisplayModeStore.setMode("single", layerVisibilityStore.getAll());
    restoreStatsModeAfterCompare();
    expect(mode()).toBe("single");
  });

  it("重複 force 只記第一次原值", () => {
    compareStore.open("slider");
    forceStatsOverlapForCompare();
    forceStatsOverlapForCompare();
    compareStore.setEnabled(false);
    expect(mode()).toBe("single");
  });

  it("沒有記過原值時關比較不動偏好", () => {
    statisticsDisplayModeStore.setMode("overlap", layerVisibilityStore.getAll());
    compareStore.open("slider");
    compareStore.setEnabled(false);
    expect(mode()).toBe("overlap");
  });
});
