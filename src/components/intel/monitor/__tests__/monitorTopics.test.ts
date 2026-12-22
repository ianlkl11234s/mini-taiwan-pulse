import { expect, it } from "vitest";
import { pressureItems, topicOf, topics } from "../monitorTopics";
import { MONITOR_SPLIT_VISIBLE_LAYOUT } from "../monitorSplitLayout";

it("24 卡各有單一主題，戰情概覽保留於總覽", () => {
  const cards = [...Object.values(topics).flat(), "situationOverview"];
  expect(cards.sort()).toEqual(MONITOR_SPLIT_VISIBLE_LAYOUT.map(row => row.i).sort());
  expect(topicOf("traDelay")).toBe("交通");
  expect(topicOf("situationOverview")).toBeNull();
  expect(topics).not.toHaveProperty("水情");
  expect(topics.威脅).toEqual(["plaBoard","vesselZone","isrSatellitePasses"]);
});
it("壓力分項區分零、缺值和無效值，保留來源抽水站代碼", () => {
  const rows = [{id:"pumb",label:"抽水站",score:0},{id:"rain",label:"降雨",score:110},{id:"alert",label:"警報",score:28.6}];
  expect(pressureItems("災防", rows).map(x=>x.score)).toEqual([null,0,null,29]);
  expect(pressureItems("交通", rows).every(x=>x.score===null)).toBe(true);
});
