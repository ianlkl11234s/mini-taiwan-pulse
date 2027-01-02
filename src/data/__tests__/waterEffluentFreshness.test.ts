import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));

import { fetchEnvLiveFC, getEnvLiveStatus, invalidateEnvLive } from "../environmentLiveLoaders";
import { summarizeEffluentFreshness } from "../waterEffluentFreshness";
import { WaterEffluentLiveLegend } from "../../components/legend/environmentLegends";

const NOW = Date.parse("2027-01-02T05:15:00Z");
const row = (cno: string, county: string, observed_at: string, is_stale = false) =>
  ({ cno, facility_name: cno, county, observed_at, is_stale, exceed_count: 0, abnormal_count: 0, lon: 120.5, lat: 23.7 });
const FUTURE = row("P5500191", "雲林縣", "2027-12-31T15:55:00+00:00");
const LIVE = row("A", "桃園市", "2027-01-02T04:25:00+00:00");
const OLD = row("B", "臺中市", "2024-12-20T06:10:00+00:00", true);

const load = async (rows: unknown[] | Error) => {
  rpc.mockResolvedValue(rows instanceof Error ? { data: null, error: rows } : { data: rows, error: null });
  invalidateEnvLive("waterEffluentLive");
  const fc = await fetchEnvLiveFC("waterEffluentLive").catch(() => null);
  return { fc, 
    // 日期格式會帶特殊空白，統一成一般空白再比
    html: renderToStaticMarkup(createElement(WaterEffluentLiveLegend)).replace(/\s/g, " ") };
};

describe("放流水新鮮度（pulse-board #402）", () => {
  beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ["Date"] }); });
  afterEach(() => { vi.useRealTimers(); });

  it("未來時間不算最新觀測，該處畫成灰色空心而不是正常", async () => {
    const { fc, html } = await load([FUTURE, LIVE]);
    expect(getEnvLiveStatus("waterEffluentLive").latestObservedAt).toBe(LIVE.observed_at);
    expect(fc!.features.map((f) => [f.properties!.status, f.properties!.future_time])).toEqual([["stale", true], ["normal", false]]);
    expect(html).not.toContain("2027/12/31");
    expect(html).toContain("1 處的來源時間在未來");
  });

  it("10 分鐘內的時鐘誤差照常當成現況", async () => {
    const near = row("C", "桃園市", "2027-01-02T05:25:00+00:00");
    const { fc } = await load([near]);
    expect(fc!.features[0]!.properties!.status).toBe("normal");
    expect(getEnvLiveStatus("waterEffluentLive").latestObservedAt).toBe(near.observed_at);
  });

  it("列出停更縣市與最後時間，最久的在前；同縣市還有一處在更新就不列", async () => {
    const { html } = await load([
      LIVE, row("A2", "桃園市", "2026-12-01T00:00:00+00:00", true),
      row("D", "屏東縣", "2026-12-27T13:35:00+00:00", true), OLD, row("E", "花蓮縣", "2027-01-02T01:00:00+00:00", true),
    ]);
    expect(html).toContain("3 個縣市超過 3 小時沒有新資料，最後觀測：臺中市 2024/12/20、屏東縣 2026/12/27、花蓮縣 01/02 09:00");
  });

  it("未來時間不會讓停更的縣市看起來還在更新", () => {
    const f = summarizeEffluentFreshness([FUTURE, row("F", "雲林縣", "2026-12-30T00:00:00+00:00", true), LIVE], NOW);
    expect(f).toEqual({ paused: [{ county: "雲林縣", lastIso: "2026-12-30T00:00:00+00:00" }], allPaused: false, futureCount: 1, empty: false });
  });

  it("正常、全部停更、沒有資料、讀取失敗說法分開", async () => {
    const ok = (await load([LIVE])).html;
    const allPaused = (await load([OLD])).html;
    const empty = (await load([])).html;
    const error = (await load(new Error("x"))).html;
    const marks = ["所有縣市都超過", "目前沒有放流水資料", "資料沒有載入"];
    expect([ok, allPaused, empty, error].map((h) => marks.map((m) => h.includes(m)))).toEqual([
      [false, false, false], [true, false, false], [false, true, false], [false, false, true],
    ]);
  });
});
