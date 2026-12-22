import { expect, it } from "vitest";
import type { FoodPriceSummary } from "../../../../data/intelLoaders";
import type { PowerStatus } from "../../../../data/energyLoader";
import { erItem, foodItem, networkItem, plainHeadline, powerItem, sortItems, waterItem } from "../livelihoodItems";

// 2026-12-22（二）11:12 臺灣時間
const now = Date.parse("2026-12-22T11:12:00+08:00");
const DAY = 86400000;
const outage = (over: Record<string, string> = {}) => ({
  案件編號: "a", 案件日期時間: "2026-12-22 09:00:00", 恢復日期時間: "2026-12-22 18:30:00", 案件類型: "非計畫性",
  影響戶數: "5536", 影響縣市: "苗栗縣", 影響行政區: "竹南鎮", 停水原因: "[管線搶修]", ...over,
});
const er = (values: Record<number, number>, hosp = 59) => [
  { bucket_ts: 0, total_wait: 0, hosp_cnt: 1 },
  ...Object.entries(values).map(([d, total_wait]) => ({
    bucket_ts: (Date.parse("2026-12-22T10:00:00+08:00") - Number(d) * DAY) / 1000, total_wait, hosp_cnt: hosp,
  })),
];

it("停水：讀不到與沒有案件分開，沒讀到不能寫成平常", () => {
  expect(waterItem(null, now).state).toBe("unknown");
  expect(waterItem([], now).state).toBe("normal");
  expect(waterItem([outage({ 恢復日期時間: "2026-12-22 11:00:00" })], now).state).toBe("normal");
  expect(waterItem([outage({ 案件日期時間: "2026-12-22 13:00:00" })], now).state).toBe("normal");
});
it("停水：同案件去重，缺戶數與缺原因照實寫", () => {
  const r = waterItem([outage(), outage(), outage({ 案件編號: "b", 影響戶數: "", 停水原因: "[]", 影響縣市: "屏東縣", 影響行政區: "恆春鎮" })], now);
  expect(r.state).toBe("affected");
  expect(r.title).toBe("2 個縣市有地方停水，約 5,536 戶");
  expect(r.places?.map((p) => p.label)).toEqual(["苗栗竹南鎮 5,536 戶", "屏東恆春鎮"]);
  expect(r.rows.find((x) => x.label === "為什麼")?.text).toBe("苗栗竹南鎮：管線搶修；屏東恆春鎮：原因未公布");
  expect(r.rows.find((x) => x.label === "件數")?.text).toContain("1 件沒寫戶數");
});
it("急診：平日只跟平日比，週末低值不會把今天變成異常", () => {
  // 12-22 實測：混入週末會變成「多 65 人」，只比平日是少 9%
  const r = erItem(er({ 0: 1079, 1: 939, 2: 665, 3: 767, 4: 1014, 5: 1090, 6: 1205, 7: 1282, 8: 1186, 9: 743, 10: 782, 13: 1450 }), now);
  expect(r.state).toBe("normal");
  expect(r.title).toBe("急診等床 1,079 人，比平日少 9%");
  expect(r.chart?.usual).toBe(1186);
  expect(r.chart?.points).toHaveLength(8);
});
it("急診：超過所有可比日且多一成才算比平常多；樣本不足或回報院數不同不判斷", () => {
  expect(erItem(er({ 0: 1500, 1: 1000, 4: 1010, 5: 990, 6: 1005 }), now).state).toBe("unusual");
  expect(erItem(er({ 0: 1030, 1: 1000, 4: 1010, 5: 990, 6: 1005 }), now).state).toBe("normal");
  expect(erItem(er({ 0: 1500, 1: 1000, 4: 1010, 5: 990 }), now).state).toBe("unknown");
  expect(erItem([...er({ 0: 1500 }), ...er({ 1: 1, 4: 1, 5: 1, 6: 1 }, 48)], now).state).toBe("unknown");
  expect(erItem(null, now).state).toBe("unknown");
});
const food = (over: Partial<FoodPriceSummary>) =>
  ({ indicator: "EPI", latestDate: "2026-12-20", latestLight: "amber", latestDev: 20.1, ...over }) as FoodPriceSummary;
it("食物：說貴或便宜，舊報價列為沒列入而非平常", () => {
  const r = foodItem([food({}), food({ indicator: "FPI", latestDate: "2026-12-18", latestDev: 15 })], null, now);
  expect(r).toMatchObject({ state: "unusual", tag: "比平常貴", title: "蛋價比平常貴 20%", chart: undefined });
  expect(r.rows.find((x) => x.label === "沒列入")?.text).toContain("魚價");
  expect(foodItem([food({ latestDev: -12 })], null, now).tag).toBe("比平常便宜");
  expect(foodItem([food({ latestDate: "2026-12-10" })], null, now).state).toBe("unknown");
  expect(foodItem([food({ latestLight: "green", latestDev: 1 })], null, now).state).toBe("normal");
});
it("用電與網路：過期或缺資料是無法判斷", () => {
  const status = { observed_at: "2026-12-22T03:00:00Z", reserve_indicator: "G", reserve_rate_pct: 28.29 } as PowerStatus;
  expect(powerItem(status, now)).toMatchObject({ state: "normal", title: "供電充足，今天尖峰預估還有 28% 餘裕" });
  expect(powerItem({ ...status, reserve_indicator: "O" } as PowerStatus, now).tag).toBe("供電警戒");
  expect(powerItem({ ...status, observed_at: "2026-12-22T01:00:00Z" } as PowerStatus, now).state).toBe("unknown");
  expect(powerItem(null, now).state).toBe("unknown");
  expect(networkItem(null, now).state).toBe("unknown");
});
it("整頁標題：有影響在前，缺資料不宣稱全部平常", () => {
  const items = [foodItem([food({})], null, now), waterItem([outage()], now), powerItem(null, now)];
  expect(sortItems(items).map((i) => i.id)).toEqual(["water", "food", "power"]);
  expect(plainHeadline(items)).toEqual({ title: "停水有影響，蛋價比平常貴 20%", note: "用電無法判斷" });
  expect(plainHeadline([powerItem(null, now), waterItem([], now)]).title).toBe("已讀到的項目都在平常範圍");
});
