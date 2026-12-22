import { describe, it, expect } from "vitest";
import { episodes, reference, related, visibleSignals, reviewScore } from "../observation";
import { replay, basinScore, days } from "../replay";

const week = 604800000;
const target = { time: 10 * week, place: "A", holiday: false, value: 0, received: 10 * week, valid: true };
const history = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
  ...target,
  time: target.time - i * week,
  received: target.time - i * week,
}));
describe("觀測基準與回放", () => {
  it("真零與零變異仍可比較，極端值不改中位數", () => {
    expect(reference(target, history)).toEqual({ median: 0, count: 8, low: 0, high: 0, delta: 0 });
    expect(
      reference(target, [...history, { ...history[0]!, value: 10000, received: target.time }])?.median,
    ).toBe(0);
  });
  it("不同假日、地點、時間、缺值、停更、未來及未收到的紀錄不可補足四日", () => {
    const bad = [
      { holiday: true },
      { place: "B" },
      { time: 1 },
      { value: null },
      { valid: false },
      { time: 11 * week },
      { received: target.time + 1 },
      { time: week },
    ];
    expect(
      reference(target, [...history.slice(0, 3), ...bad.map((change) => ({ ...history[3]!, ...change }))]),
    ).toBeNull();
    expect(reference(target, history.slice(0, 4))?.count).toBe(4);
  });
  it("更正取代原值，缺測不解除也不中途觸發", () => {
    expect(
      reference(target, [...history, { ...history[0]!, valid: false, received: target.time }])?.count,
    ).toBe(7);
    expect(episodes([21, null, 21, 22, 24, null, 5], 20, 2)).toEqual([
      "待確認",
      "缺測",
      "待確認",
      "出現",
      "持續",
      "缺測",
      "解除",
    ]);
  });
  it("晚到、修訂、重複及不相關事件", () => {
    const day = "2026-12-19";
    const { rows, now } = replay(day, 5);
    expect(replay(day, 4).rows).toHaveLength(3);
    expect(rows).toHaveLength(4);
    const [wind, rain, level] = rows;
    expect(related(rain!, wind!)).toBe(false);
    expect(related(rain!, level!)).toBe(true);
    expect(related(rain!, { ...level!, start: now + week })).toBe(false);
    const revised = { ...rain!, revision: 2, value: 123, received: now };
    expect(visibleSignals([revised, rain!, rain!], now)).toEqual([revised]);
    expect(visibleSignals([revised, rain!], now - 1)).toEqual([rain]);
    expect(replay(day, 7).rows.every((s) => s.end! <= replay(day, 7).now)).toBe(true);
  });
  it("比較兩個閾值，固定合成標註事件區間 2–4、7–8", () => {
    const values = [4, 15, 22, 37, 48, 5, 2, 17, 17, 1];
    const metrics = (threshold: number, required: number) => {
      const flags = episodes(values, threshold, required).flatMap((status, i) =>
        status === "出現" ? [i] : [],
      );
      const truth = [
        [2, 4],
        [7, 8],
      ] as const;
      const matched = truth.map(([a, b]) => flags.filter((i) => i >= a && i <= b));
      return {
        falsePositive: flags.filter((i) => !truth.some(([a, b]) => i >= a && i <= b)).length,
        missed: matched.filter((group) => !group.length).length,
        duplicate: matched.reduce((n, g) => n + Math.max(0, g.length - 1), 0),
        delay: matched.flatMap((g, i) => (g.length ? [(g[0]! - truth[i]![0]) * 10] : [])),
      };
    };
    expect(metrics(13.3, 1)).toEqual({ falsePositive: 1, missed: 1, duplicate: 0, delay: [0] });
    expect(metrics(18.3, 2)).toEqual({ falsePositive: 0, missed: 1, duplicate: 0, delay: [10] });
  });
});
describe("監看試算", () => {
  const a = { severity: 3, sent_ts: 100, expires_ts: 30000 };
  it("依發布時距取整段，加分有上限", () => {
    expect([0, 3599, 3600, 21600].map((t) => reviewScore(a, (100 + t) * 1000)?.total)).toEqual([
      80, 80, 70, 60,
    ]);
    expect(reviewScore({ ...a, severity: 4 }, 100000)?.total).toBe(100);
  });
  it("不替缺漏、未發布或已到期資料打分", () => {
    for (const row of [
      { ...a, severity: 0 },
      { ...a, sent_ts: 0 },
      { ...a, sent_ts: 101 },
      { ...a, expires_ts: 100 },
      { ...a, expires_ts: 0 },
    ])
      expect(reviewScore(row, 100000)).toBeNull();
  });
  it("合成訊號僅計已到達的有效來源，排除重複、異地與過期通報", () => {
    const totals = Array.from({ length: 8 }, (_, i) => {
      const { rows, now } = replay(days[0]!, i);
      return basinScore([...rows, ...rows], now).total;
    });
    expect(totals).toEqual([0, 0, 0, 40, 70, 100, 60, 0]);
    const full = replay(days[0]!, 5);
    expect(basinScore(full.rows, full.now - 600000).total).toBe(70);
  });
});
