import { describe, expect, it } from "vitest";
import type { ActiveAlert } from "../../../../data/alertsLoader";
import type { TrendingRow } from "../../../../data/intelLoaders";
import type { IntelCardEvent } from "../../IntelCard";
import { socialAnalysis } from "../socialAnalysis";

const now = Date.parse("2026-12-20T04:00:00Z");
const day = "2026-12-20";
const event = (patch: Partial<IntelCardEvent> = {}): IntelCardEvent => ({
  id: 1,
  title: "臺北交通事故消息",
  summary: null,
  category: "traffic",
  source: "甲媒體",
  url: "https://example.test/1",
  published_ts: now / 1000 - 600,
  confidence: null,
  gis_relevance: null,
  severity: null,
  is_event: true,
  county: "臺北市",
  ...patch,
});
const trend = (patch: Partial<TrendingRow> = {}): TrendingRow => ({
  county: "臺北市",
  category: "traffic",
  cnt: 4,
  baseline_avg: 1,
  surge_ratio: 4,
  ...patch,
});
const alert = (patch: Partial<ActiveAlert> = {}): ActiveAlert => ({
  id: "a",
  group: "transit",
  term: "事故",
  severity: 2,
  urgency: "Expected",
  headline: "交通警報",
  area_desc: "臺北市",
  area_count: 1,
  sent_ts: now / 1000 - 900,
  expires_ts: now / 1000 + 1,
  description: null,
  instruction: null,
  magnitude: null,
  depth_km: null,
  occurred_ts: null,
  county: "臺北市",
  ...patch,
});

describe("socialAnalysis", () => {
  it("以既有兩倍門檻呈現升溫，去除重複新聞並交叉有效警報", () => {
    const r = socialAnalysis({
      news: [event(), event({ id: 2, source: "乙媒體" })],
      trending: [trend(), trend()],
      alerts: [alert()],
      health: { total: 2, ok: 2, lagging: 0, degraded: 0, unknown: 0, rows: [] },
      now,
      day,
    });
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ label: "臺北市・交通", value: "×2.0", flag: true });
    expect(r.rows[0]?.detail).toContain("交叉 1 則／1 個來源");
    expect(r.note).toContain("不能推論因果");
  });

  it("基準為零不判異常，未達兩倍時仍列量大的比較列", () => {
    const r = socialAnalysis({
      news: [event()],
      trending: [
        trend({ county: "花蓮縣", category: "disaster", cnt: 8, baseline_avg: 0 }),
        trend({ county: "臺中市", category: "crime", cnt: 3, baseline_avg: 2 }),
      ],
      alerts: [],
      health: null,
      now,
      day,
    });
    expect(r.rows).toHaveLength(2);
    expect(r.title).toContain("未見明確");
    expect(r.rows[0]).toMatchObject({ label: "花蓮縣・災害", value: "—" });
    expect(r.rows[0]?.detail).toContain("不判作異常");
    expect(r.rows[1]).toMatchObject({ label: "臺中市・治安", value: "×0.8" });
  });

  it("排除錯日、未來與重複事件，且健康異常只作限制說明", () => {
    const r = socialAnalysis({
      news: [
        event(),
        event({ id: 2, url: null, title: "明日", published_ts: now / 1000 + 1 }),
        event({ id: 3, url: null, title: "昨日", published_ts: now / 1000 - 86400 }),
      ],
      trending: [trend()],
      alerts: [],
      health: { total: 2, ok: 1, lagging: 1, degraded: 0, unknown: 0, rows: [] },
      now,
      day,
    });
    expect(r.rows[0]?.detail).toContain("交叉 1 則／1 個來源");
    expect(r.note).toContain("1/2 個來源延遲");
  });

  it("歷史日或缺少資料時不把空值當成平靜", () => {
    expect(
      socialAnalysis({
        news: [event()],
        trending: [trend()],
        alerts: [],
        health: null,
        now,
        day: "2026-12-19",
      }).summary,
    ).toContain("歷史日期");
    const missing = socialAnalysis({ news: null, trending: [trend()], alerts: [], health: null, now, day });
    expect(missing.rows).toEqual([]);
    expect(missing.note).toContain("缺少資料不代表沒有事件");
  });

  it("同縣市但無關的警報不升旗", () => {
    const r = socialAnalysis({
      news: [event()],
      trending: [trend()],
      alerts: [alert({ group: "weather", term: "豪雨", headline: "豪雨特報" })],
      health: null,
      now,
      day,
    });
    expect(r.rows[0]?.flag).toBeUndefined();
  });
});

it("週比較只取相同時刻並排除重複報導，不把缺日當零", () => {
  const previous = [
    event({ published_ts: now / 1000 - 604800 - 200 }),
    event({ url: "later", published_ts: now / 1000 - 604800 + 300 }),
  ];
  const input = {
    day,
    now,
    news: [event(), event(), event({ url: "two" })],
    trending: [],
    health: null,
    alerts: [],
    previous,
  };
  const result = socialAnalysis(input);
  expect(result.rows[0]?.value).toBe("多 1 則");
  expect(result.rows[0]?.detail).toContain("交通多 1 則");
  expect(socialAnalysis({ ...input, previous: [] }).rows).toHaveLength(0);
});
