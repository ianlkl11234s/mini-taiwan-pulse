import { afterEach, describe, expect, it } from "vitest";
import { regionalStatisticsStore } from "../regionalStatisticsStore";
import { statisticsSmallMultiplesStore } from "../statisticsSmallMultiplesStore";

const KEY = "statsSmallMultiplesTestLayer";
const recipe = (indicatorId: string) => ({ datasetId: "d", indicatorId } as never);

describe("statisticsSmallMultiplesStore 視窗實例編號", () => {
  afterEach(() => { statisticsSmallMultiplesStore.close(); regionalStatisticsStore.setSelection(KEY, null); });

  it("重複開同一層、同一選擇：不重新掛載（編號不變）", () => {
    regionalStatisticsStore.setSelection(KEY, recipe("a"));
    statisticsSmallMultiplesStore.open(KEY);
    const epoch = statisticsSmallMultiplesStore.getEpoch();
    statisticsSmallMultiplesStore.open(KEY);
    expect(statisticsSmallMultiplesStore.getEpoch()).toBe(epoch);
  });

  it("視窗開著時該層選擇被改過，再次明確開窗：編號變動，視窗重新拍快照", () => {
    regionalStatisticsStore.setSelection(KEY, recipe("a"));
    statisticsSmallMultiplesStore.open(KEY);
    const epoch = statisticsSmallMultiplesStore.getEpoch();
    regionalStatisticsStore.setSelection(KEY, recipe("b"));
    statisticsSmallMultiplesStore.open(KEY);
    expect(statisticsSmallMultiplesStore.getEpoch()).not.toBe(epoch);
  });

  it("只改勾選年份不會讓視窗重新掛載", () => {
    regionalStatisticsStore.setSelection(KEY, recipe("a"));
    statisticsSmallMultiplesStore.open(KEY);
    const epoch = statisticsSmallMultiplesStore.getEpoch();
    statisticsSmallMultiplesStore.setYears(KEY, ["2023", "2024"]);
    expect(statisticsSmallMultiplesStore.getEpoch()).toBe(epoch);
  });
});
