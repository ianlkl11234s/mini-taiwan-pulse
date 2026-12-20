import { expect, it } from "vitest";
import { watchAnalysis } from "../watchAnalysis";

const series = (values: Array<number | null>, start = 1) =>
  values.map((value, index) => ({ day: `2026-12-${String(start + index).padStart(2, "0")}`, value }));
const watchValue = (history: ReturnType<typeof series>) => {
  const latest = history[history.length - 1]!;
  return { day: latest.day, value: latest.value!, history };
};

it("共同實測日三項都超過歷史 p90 時才稱同步偏高", () => {
  const result = watchAnalysis(
    {
      plaBoard: watchValue(series([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 10])),
      vesselZone: watchValue(series([0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 9])),
      isrSatellitePasses: watchValue(series([2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 12])),
    },
    Date.parse("2026-12-11T04:00:00Z"),
  );
  expect(result.title).toBe("三源同步偏高");
  expect(result.summary).toContain("均高於");
  expect(result.rows.every((row) => row.flag)).toBe(true);
  expect(result.note).toContain("不能推斷意圖");
});

it("資料缺漏或沒有共同非缺值日期時不比較", () => {
  const result = watchAnalysis(
    {
      plaBoard: watchValue(series([1, 2, 3])),
      vesselZone: watchValue(series([1, null, 3], 4)),
      isrSatellitePasses: null,
    },
    Date.now(),
  );
  expect(result.title).toBe("尚無共同觀測日");
  expect(result.summary).toContain("未對齊");
  expect(result.rows.find((row) => row.label === "衛星過境")?.detail).toContain("缺漏");
});
it("同日樣本不足不稱正常，較新的一日不進過去基準", () => {
  const v = watchValue(series([1, 2, 3, 4, 5, 6, 7, 8, 999]));
  const r = watchAnalysis(
    { plaBoard: v, isrSatellitePasses: v, vesselZone: watchValue(series([1, 2, 3, 4, 5, 6, 7, 8])) },
    Date.parse("2026-12-09T04:00:00Z"),
  );
  expect(r.summary).toContain("不足");
  expect(r.rows[0]?.detail).toContain("樣本 7");
});
