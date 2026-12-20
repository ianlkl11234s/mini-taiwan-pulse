import { expect, it } from "vitest";
import {
  compareSignals,
  erComparison,
  waterComparison,
  foodComparison,
  trainComparison,
  recentRoads,
} from "../topicEvidence";
import type {
  PressureIndexNow,
  SignalsTimelinePoint,
  TraDelayDay,
  FoodPriceSummary,
} from "../../../../data/intelLoaders";
import type { RoadEvent } from "../../../../data/roadEventsLoader";
import type { FloodSensorRow } from "../../../../data/floodSensorLoader";
import type { RainGaugeLatestRow } from "../../../../data/rainGaugeLoader";
const now = Date.parse("2026-12-20T06:00:00Z"),
  day = 86400000;
const time = (d: number) => new Date(now - d * day).toISOString();
const index = {
  asof: time(0),
  per_signal: [
    { id: "road", score: 42 },
    { id: "freeway", score: 52 },
    { id: "flight", score: 50 },
  ],
} as PressureIndexNow;
const history = [1, 7, 8, 14, 15, 21, 22, 28, 29, 4, 0, -1].flatMap((d) =>
  ["road", "freeway", "flight"].map(
    (signal) =>
      ({
        signal,
        score: [29, 4, 0, -1].includes(d) ? 100 : 20,
        level: null,
        hour: time(d),
      }) as SignalsTimelinePoint,
  ),
);
it("週末同時段排除今天、平日、超窗及重複值，空域量不標延誤", () => {
  const rows = compareSignals("交通", now, index, [...history, ...history]);
  expect(rows.map((x) => x.delta)).toEqual([22, 32, 30]);
  expect(rows.map((x) => x.flag)).toEqual([true, true, false]);
  expect(rows[0]?.detail).toContain("8 日");
});
it("過期、未來、缺樣不作判斷", () => {
  for (const asof of [time(1), time(-1), ""])
    expect(compareSignals("交通", now, { ...index, asof }, history).every((x) => x.delta === null)).toBe(
      true,
    );
  expect(compareSignals("交通", now, index, history.slice(0, 6)).every((x) => !x.flag)).toBe(true);
});
it("急診只比完整小時同回報院數，不用未結束的當前小時", () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    bucket_ts: (now - (9 - i) * day - 3600000) / 1000,
    total_wait: i === 9 ? 200 : 100,
    hosp_cnt: i === 1 ? 48 : 59,
  }));
  const result = erComparison([...rows, { ...rows[9]!, bucket_ts: now / 1000, total_wait: 500 }], now);
  expect(result.value).toBe("+100 人");
  expect(result.detail).toContain("7 日");
});
it("價格低覆蓋不入選，舊報價不當成今日異常", () => {
  const r = foodComparison(
    [
      { indicator: "VPI", latestLight: "low_coverage", latestDev: 80, latestDate: "2026-12-20" },
      { indicator: "EPI", latestLight: "red", latestDev: -11, latestDate: "2026-12-12" },
    ] as FoodPriceSummary[],
    now,
  );
  expect(r.value).toBe("-11%");
  expect(r.flag).toBe(false);
});
it("台鐵分母為接近終點可判班次、排除今天", () => {
  const rows = Array.from({ length: 8 }, (_, i) => ({
    serviceDate: time(i * 7 + 1).slice(0, 10),
    nearDestTrains: 100,
    nearDestOver5: i ? 5 : 12,
  })) as TraDelayDay[];
  expect(
    trainComparison([{ ...rows[0]!, serviceDate: time(0).slice(0, 10), nearDestOver5: 82 }, ...rows], now)
      .value,
  ).toBe("+7 百分點");
});
const road = {
  title: "道路封閉",
  geometry: { type: "Point", coordinates: [121, 25] },
  source: "live_highway",
  start_ts: now / 1000 - 600,
  last_updated_ts: now / 1000 - 60,
  end_ts: now / 1000 + 30,
} as RoadEvent;
const rain = { observed_at: time(0), lat: 25, lng: 121, precipitation_1hr: 5 } as RainGaugeLatestRow;
const flood = { observed_at: time(0), lat: 25, lng: 121, si_unit: "m", value: 0.12 } as FloodSensorRow;
it("公尺換算、同時同地三來源才關聯", () => {
  const r = waterComparison([rain], [flood], [road], now);
  expect(r.linked).toBe(true);
  expect(r.rows[1]?.value).toBe("12 cm");
  for (const f of [
    { ...flood, lat: 26 },
    { ...flood, observed_at: time(1) },
    { ...flood, si_unit: "" },
    { ...flood, value: null },
    { ...flood, value: 0 },
  ])
    expect(waterComparison([rain], [f], [road], now).linked).toBe(false);
});
it("過期、預告、解除與重複道路通報排除", () => {
  expect(
    recentRoads([road, road, { ...road, source: "event_city" }, { ...road, end_ts: now / 1000 }], now),
  ).toHaveLength(1);
  expect(waterComparison([rain], [flood], [{ ...road, title: "解除道路封閉" }], now).linked).toBe(false);
});
