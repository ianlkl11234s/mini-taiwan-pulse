import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  dateKey: "2026-12-24",
  onDate: null as ((d: string) => void) | null,
  trails: vi.fn(),
  dates: vi.fn(async () => ["2026-12-24"]),
  snapshot: vi.fn(),
  route: vi.fn(async (_p: unknown): Promise<Map<string, unknown> | null> => new Map()),
  stopRoute: vi.fn(),
}));
vi.mock("../../state/timeStore", () => ({
  timeStore: {
    getDateKey: () => mocks.dateKey,
    subscribeDate: (cb: (d: string) => void) => { mocks.onDate = cb; return () => { mocks.onDate = null; }; },
  },
}));
vi.mock("../../data/pelyrVesselsLoader", () => ({
  fetchPelyrTrails: mocks.trails, fetchPelyrDates: mocks.dates, setPelyrSnapshot: mocks.snapshot,
}));

vi.mock("../../data/pelyrSeaRouteClient", () => ({ routeOverSea: mocks.route, stopSeaRoute: mocks.stopRoute }));

import { clearPelyrTrails, startPelyrTrails } from "../pelyrTrailsController";
import { pelyrTrails } from "../../state/pelyrTrails";

// 合成資料；台灣時間 2026-12-24 12:00
const NOW = Date.parse("2026-12-24T04:00:00Z");
const payload = (iso: string, lat: number, id = 799999001) => ({
  meta: { latest_collected_at: iso },
  rounds: [[Date.parse(iso) / 1000, [id], [lat], [13970000], [0], [50], [0]]],
  vessels: [],
});
const flush = () => vi.advanceTimersByTimeAsync(0);
const cb = () => ({ onReady: vi.fn(), onMissing: vi.fn() });

describe("航跡載入控制", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.stubGlobal("window", globalThis);
    mocks.dateKey = "2026-12-24";
    mocks.trails.mockReset();
    mocks.snapshot.mockReset();
    clearPelyrTrails();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("今天：先載整日，之後只用游標補新輪次，並從原位置接續", async () => {
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:40:00Z", 3510000));
    const c = cb();
    const stop = startPelyrTrails(c, 1000);
    await flush();
    expect(mocks.trails).toHaveBeenLastCalledWith("2026-12-24", null);
    expect(c.onReady).toHaveBeenCalled();
    expect(pelyrTrails.ships).toHaveLength(1);
    expect(pelyrTrails.catchUp).toBeNull();
    mocks.trails.mockResolvedValue(payload("2026-12-24T03:50:00Z", 3511000));
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.trails).toHaveBeenLastCalledWith("2026-12-24", "2026-12-24T03:40:00Z");
    expect(pelyrTrails.ships[0]!.path).toHaveLength(2);
    expect(pelyrTrails.catchUp?.from.get("799999001")).toBe(Date.parse("2026-12-24T03:40:00Z") / 1000);
    expect(mocks.snapshot.mock.lastCall![0]).toMatchObject({ mode: "today", total: 1 });
    stop();
  });

  it("撤權：關掉算路線的 Worker（快取含船位）；算到一半撤權，結果不會再顯示", async () => {
    let finish!: (v: Map<string, unknown>) => void;
    mocks.route.mockImplementationOnce(() => new Promise((r) => { finish = r; }));
    mocks.trails.mockResolvedValue(payload("2026-12-24T03:40:00Z", 3510000));
    const stop = startPelyrTrails(cb(), 1000);
    await flush();
    expect(pelyrTrails.ships).toHaveLength(0); // 路線還沒算好，不先顯示
    mocks.stopRoute.mockClear();
    clearPelyrTrails();
    expect(mocks.stopRoute).toHaveBeenCalledTimes(1);
    finish(new Map());
    await flush();
    expect(pelyrTrails.ships).toHaveLength(0);
    stop();
  });

  it("算路線失敗時照樣以直線顯示", async () => {
    mocks.route.mockResolvedValueOnce(null);
    mocks.trails.mockResolvedValue(payload("2026-12-24T03:40:00Z", 3510000));
    const stop = startPelyrTrails(cb(), 1000);
    await flush();
    expect(pelyrTrails.ships).toHaveLength(1);
    stop();
  });

  it("路線算到一半圖層被關掉：重開後即使沒有新輪次，也會把沒算完的船補算", async () => {
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:40:00Z", 3510000));
    const stop1 = startPelyrTrails(cb(), 1000);
    await flush();
    let finish!: (v: Map<string, unknown>) => void;
    mocks.route.mockImplementationOnce(() => new Promise((r) => { finish = r; }));
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:50:00Z", 3511000));
    await vi.advanceTimersByTimeAsync(1000);
    stop1(); // 關圖層；路線結果被丟棄
    finish(new Map());
    await flush();
    mocks.route.mockClear();
    mocks.trails.mockResolvedValue({ meta: { latest_collected_at: "2026-12-24T03:50:00Z" }, rounds: [], vessels: [] });
    const stop2 = startPelyrTrails(cb(), 1000);
    await flush();
    expect(mocks.route).toHaveBeenCalledTimes(1);
    expect((mocks.route.mock.calls[0]![0] as [string, unknown][]).map(([m]) => m)).toEqual(["799999001"]);
    stop2();
  });

  it("算路線拋錯：待算的船放回去，下次輪詢再算", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:40:00Z", 3510000));
    const stop = startPelyrTrails(cb(), 1000);
    await flush();
    mocks.route.mockRejectedValueOnce(new Error("boom"));
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:50:00Z", 3511000));
    await vi.advanceTimersByTimeAsync(1000);
    mocks.route.mockClear();
    mocks.trails.mockResolvedValue({ meta: { latest_collected_at: "2026-12-24T03:50:00Z" }, rounds: [], vessels: [] });
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.route).toHaveBeenCalledTimes(1);
    expect((mocks.route.mock.calls[0]![0] as [string, unknown][]).map(([m]) => m)).toEqual(["799999001"]);
    warn.mockRestore();
    stop();
  });

  it("換到已結束的日子只載一次；切換途中較慢的舊日期不會蓋掉新日期", async () => {
    let finishToday!: (v: unknown) => void;
    mocks.trails.mockImplementation((d: string) => d === "2026-12-24"
      ? new Promise((r) => { finishToday = r; }) : Promise.resolve(payload("2026-12-20T03:00:00Z", 3400000, 799999002)));
    const stop = startPelyrTrails(cb(), 1000);
    mocks.onDate!("2026-12-20");
    await flush();
    finishToday(payload("2026-12-24T03:40:00Z", 3510000));
    await flush();
    expect(pelyrTrails.ships[0]!.mmsi).toBe("799999002");
    expect(mocks.snapshot.mock.lastCall![0]).toMatchObject({ mode: "history", date: "2026-12-20", total: 1 });
    const calls = mocks.trails.mock.calls.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(mocks.trails.mock.calls.length).toBe(calls);
    stop();
  });

  it("函式還沒部署：通知一次並停止輪詢", async () => {
    mocks.trails.mockRejectedValue(Object.assign(new Error("Could not find the function"), { code: "PGRST202" }));
    const c = cb();
    startPelyrTrails(c, 1000);
    await flush();
    await vi.advanceTimersByTimeAsync(5000);
    expect(c.onMissing).toHaveBeenCalledTimes(1);
    expect(c.onReady).not.toHaveBeenCalled();
    expect(mocks.trails).toHaveBeenCalledTimes(1);
  });

  it("撤權：清空船位，路上的回應不會再上圖", async () => {
    mocks.trails.mockResolvedValueOnce(payload("2026-12-24T03:40:00Z", 3510000));
    const stop = startPelyrTrails(cb(), 1000);
    await flush();
    let late!: (v: unknown) => void;
    mocks.trails.mockImplementation(() => new Promise((r) => { late = r; }));
    await vi.advanceTimersByTimeAsync(1000);
    clearPelyrTrails();
    late(payload("2026-12-24T03:50:00Z", 3511000));
    await flush();
    expect(pelyrTrails.ships).toEqual([]);
    expect(pelyrTrails.getInfo).toBeNull();
    stop();
  });

  it("撤權：連已載入 Three 場景裡的船位也清掉", () => {
    const clearData = vi.fn();
    pelyrTrails.scene = { clearData } as never;
    clearPelyrTrails();
    expect(clearData).toHaveBeenCalledTimes(1);
    pelyrTrails.scene = null;
  });

  it("前一天的日子要到隔天 03:00 才算結束（觀測時間可偏差 3 小時）", async () => {
    mocks.dateKey = "2026-12-23";
    vi.setSystemTime(Date.parse("2026-12-23T18:30:00Z")); // 台灣 12-24 02:30：過了 26h、未滿 27h
    mocks.trails.mockResolvedValue(payload("2026-12-23T18:00:00Z", 3510000));
    const stop = startPelyrTrails(cb(), 1000);
    await flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.trails).toHaveBeenCalledTimes(2); // 還沒結束，繼續補
    vi.setSystemTime(Date.parse("2026-12-23T19:30:00Z")); // 台灣 03:30
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.trails).toHaveBeenCalledTimes(3); // 03:30 的輪詢還會抓一次（上一次在 02:30）
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.trails).toHaveBeenCalledTimes(3); // 03:30 抓的已是結束後，不再抓
    stop();
  });

  it("一般錯誤：警告但保留輪詢，下次成功就恢復", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.trails.mockRejectedValueOnce(new Error("timeout")).mockResolvedValue(payload("2026-12-24T03:40:00Z", 3510000));
    const c = cb();
    const stop = startPelyrTrails(c, 1000);
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(c.onReady).toHaveBeenCalled();
    expect(pelyrTrails.ships).toHaveLength(1);
    warn.mockRestore();
    stop();
  });
});
