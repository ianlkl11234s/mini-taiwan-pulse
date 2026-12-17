import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGlobalEventMonth, globalEventMonthFile, globalEventMonthOptions, globalEventMonthRange, globalEventMonthToRecords, parseGlobalEventMonth } from "../globalEventMonths";

const file = (rows: unknown[], extra: Record<string, unknown> = {}) => ({
  format: "global-events-month-v1", month: "2026-10", timezone: "Asia/Taipei", partial: false, candidates: 5, noise_excluded: 2, no_location: 1,
  cols: ["id", "t", "cat", "sev", "title", "pts"], rows, ...extra,
});

describe("全球重大事件每月期別檔", () => {
  it("檔名依月份、放在 static-rpc", () => {
    expect(globalEventMonthFile("2026-10")).toBe("/static-rpc/get_global_event_month_202610.json");
  });

  it("每列一個候選、地點陣列攤成物件，地點種類用全名", () => {
    const month = parseGlobalEventMonth(file([["afb6ff66259d", 1793462400, "other", 2, "烏克蘭居民撤離", [[32.31, 46.5, "c"], [32, 49, "n"]]]]));
    expect(month).toMatchObject({ month: "2026-10", partial: false, candidates: 5, noiseExcluded: 2, noLocation: 1 });
    expect(month.events).toEqual([{ id: "afb6ff66259d", t: 1793462400, category: "other", severity: 2, title: "烏克蘭居民撤離",
      places: [{ lng: 32.31, lat: 46.5, kind: "city_center" }, { lng: 32, lat: 49, kind: "country_center" }] }]);
  });

  it("座標缺漏或超出範圍的地點不補 0、沒有地點的列略過，缺的嚴重度保持 null", () => {
    const month = parseGlobalEventMonth(file([
      ["a", 1, "conflict", null, "x", [[null, null, "c"], [200, 10, "c"], [10, 20, "e"]]],
      ["b", 2, "conflict", 3, "y", []],
      ["c", 3, "conflict", 3, "z", [["", "", "c"]]],
    ]));
    expect(month.events.map((event) => event.id)).toEqual(["a"]);
    expect(month.events[0]).toMatchObject({ severity: null, places: [{ lng: 10, lat: 20, kind: "event_point" }] });
  });

  it("格式或欄位不符時明確報錯", () => {
    expect(() => parseGlobalEventMonth({ ...file([]), format: "v0" })).toThrow(/unknown format/);
    expect(() => parseGlobalEventMonth({ ...file([]), cols: ["id", "t"] })).toThrow(/missing columns/);
  });
});

describe("每月回看（GNEWS-6）", () => {
  it("月份清單從 2026-09 到台北時間的當月（跨年、UTC 與台北差一天的邊界都對）", () => {
    expect(globalEventMonthOptions(Date.parse("2026-12-17T00:00:00Z"))).toEqual(["2026-09", "2026-10", "2026-11", "2026-12"]);
    // UTC 11-30 17:00 ＝ 台北 12-01 01:00，已經是 12 月
    expect(globalEventMonthOptions(Date.parse("2026-11-30T17:00:00Z")).pop()).toBe("2026-12");
    expect(globalEventMonthOptions(Date.parse("2027-02-10T00:00:00Z"))).toHaveLength(6);
    expect(globalEventMonthOptions(Date.parse("2027-02-10T00:00:00Z")).pop()).toBe("2027-02");
  });

  it("月範圍以台北時間切，天數正確", () => {
    const dec = globalEventMonthRange("2026-12")!;
    expect(dec.days).toBe(31);
    expect(dec.startSec).toBe(Date.parse("2026-11-30T16:00:00Z") / 1000);
    expect(globalEventMonthRange("2026-11")!.days).toBe(30);
    expect(globalEventMonthRange("2026-13")).toBeNull();
    expect(globalEventMonthRange("abc")).toBeNull();
  });

  it("月檔事件轉成候選列：每個地點一列、同事件共用 versionId，缺的欄位是 null 不補值", () => {
    const month = parseGlobalEventMonth(file([["e1", 1793462400, "conflict", 4, "標題", [[10, 20, "c"], [30, 40, "o"]]]]));
    const rows = globalEventMonthToRecords(month);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.eventPlaceId)).toEqual(["e1:0", "e1:1"]);
    expect(new Set(rows.map((r) => r.versionId)).size).toBe(1);
    expect(rows[0]).toMatchObject({ candidateId: "e1", titleZhTw: "標題", severity: 4, coordinates: [10, 20], locationKind: "city_center", summaryZhTw: null, confidence: null });
    expect(rows[1]!.locationKind).toBeNull();
    expect(rows[0]!.validFrom).toBe(new Date(1793462400 * 1000).toISOString());
  });

  describe("fetchGlobalEventMonth", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("404 → missing（該月尚無資料，不是 0 筆）", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
      await expect(fetchGlobalEventMonth("2027-03")).resolves.toEqual({ status: "missing" });
    });

    it("200 → 解析月檔", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(file([["a", 1, "x", 1, "t", [[1, 2, "e"]]]])), { status: 200 })));
      const r = await fetchGlobalEventMonth("2026-10");
      expect(r.status).toBe("ready");
      if (r.status === "ready") expect(r.month.events).toHaveLength(1);
    });

    it("5xx 或壞格式 → throw，不當成沒資料", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
      await expect(fetchGlobalEventMonth("2026-09")).rejects.toThrow();
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ hello: 1 }), { status: 200 })));
      await expect(fetchGlobalEventMonth("2026-08")).rejects.toThrow();
    });
  });
});
