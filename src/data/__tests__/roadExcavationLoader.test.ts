import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import {
  ROAD_EXCAVATION_CACHE_MAX,
  ROAD_EXCAVATION_CACHE_TTL_MS,
  fetchRoadExcavationDay,
  lastOkBySrc,
  parseExcavationDay,
  resetRoadExcavationCache,
  roadExcavationCachedDates,
  staleUnits,
  taipeiHHmm,
  thbUpdatedMonthDay,
} from "../roadExcavationLoader";
import { zonedDateKey } from "../../lib/zonedTime";

const NOW = Date.parse("2026-12-02T12:00:00+08:00");
const day = (offset: number) => zonedDateKey(NOW - offset * 86_400_000);

const feat = (id: number, props: Record<string, unknown> = {}, geometry: unknown = { type: "Point", coordinates: [121.5, 25] }) => ({
  type: "Feature",
  geometry,
  properties: { id, status: "working", pipe_group: "power", t0: 1_795_000_000_000, t1: null, ax: 121.5, ay: 25, ...props },
});
const payload = (date: string, features: unknown[], meta: Record<string, unknown> = {}) => ({
  type: "FeatureCollection",
  meta: { date, out_of_range: false, truncated: false, sources: [], ...meta },
  features,
});

beforeEach(() => {
  rpc.mockReset();
  resetRoadExcavationCache();
});

describe("parseExcavationDay", () => {
  it("丟掉沒有幾何、沒有 t0 的 feature；t1 為 null 的不帶 t1 屬性", () => {
    const d = parseExcavationDay("2026-12-02", payload("2026-12-02", [
      feat(1),
      feat(2, { t1: 1_795_000_100_000 }),
      feat(3, { t0: null }),
      { type: "Feature", geometry: null, properties: { id: 4, t0: 1 } },
    ]));
    expect(d.features).toHaveLength(2);
    expect("t1" in (d.features[0]!.properties as object)).toBe(false);
    expect((d.features[1]!.properties as { t1: number }).t1).toBe(1_795_000_100_000);
    expect(d.breakpoints.starts).toHaveLength(2);
    expect(d.breakpoints.ends).toHaveLength(1);
  });
  it("meta.out_of_range 為 true 不畫", () => {
    const d = parseExcavationDay("2026-11-01", payload("2026-11-01", [feat(1)], { out_of_range: true }));
    expect(d.meta.out_of_range).toBe(true);
    expect(d.features).toHaveLength(0);
  });
  it("保留 truncated 與來源健康", () => {
    const d = parseExcavationDay("2026-12-02", payload("2026-12-02", [], {
      truncated: true,
      sources: [{ fetch_unit: "tpe", src: "tpe", state: "stale", healthy: false, last_ok_at: "2026-12-02T03:05:00+00:00" }],
    }));
    expect(d.meta.truncated).toBe(true);
    expect(staleUnits(d.meta)).toEqual([{ unit: "tpe", src: "tpe", hhmm: "11:05" }]);
  });
  it("壞掉的回應不丟例外", () => {
    expect(parseExcavationDay("2026-12-02", null).features).toEqual([]);
  });
});

describe("fetchRoadExcavationDay", () => {
  const ok = (date: string) => ({ data: payload(date, [feat(1)]), error: null });

  it("日期變才打 RPC，參數是台北日期且不傳 bbox", async () => {
    rpc.mockResolvedValue(ok(day(0)));
    await fetchRoadExcavationDay(day(0), () => NOW);
    expect(rpc).toHaveBeenCalledWith("get_road_excavation_day", { p_date: day(0), p_bbox: null });
    await fetchRoadExcavationDay(day(0), () => NOW);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("超出回看 7 天不打 RPC，回 out_of_range", async () => {
    const d = await fetchRoadExcavationDay(day(7), () => NOW);
    expect(rpc).not.toHaveBeenCalled();
    expect(d.meta.out_of_range).toBe(true);
    expect(d.features).toHaveLength(0);
  });

  it("往前 6 天（第 7 天）可查", async () => {
    rpc.mockResolvedValue(ok(day(6)));
    const d = await fetchRoadExcavationDay(day(6), () => NOW);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(d.meta.out_of_range).toBe(false);
  });

  it("同日期併發共用一次請求", async () => {
    rpc.mockResolvedValue(ok(day(1)));
    await Promise.all([fetchRoadExcavationDay(day(1), () => NOW), fetchRoadExcavationDay(day(1), () => NOW)]);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("LRU：最多 7 天，最久沒用的先丟", async () => {
    rpc.mockImplementation((_n: string, a: { p_date: string }) => Promise.resolve(ok(a.p_date)));
    // 7 天窗口內最多 7 個不同日期；用較晚的 now 讓更多日期合法：每個日期各取一次
    let t = NOW;
    const dates: string[] = [];
    for (let i = 0; i < ROAD_EXCAVATION_CACHE_MAX + 1; i++) {
      t = NOW + i * 86_400_000;
      const d = zonedDateKey(t);
      dates.push(d);
      await fetchRoadExcavationDay(d, () => t);
    }
    const cached = roadExcavationCachedDates();
    expect(cached).toHaveLength(ROAD_EXCAVATION_CACHE_MAX);
    expect(cached).not.toContain(dates[0]);
    expect(cached).toContain(dates[dates.length - 1]);
  });

  it("TTL 到期後再取會重抓（今天的資料會被收集器更新）", async () => {
    rpc.mockResolvedValue(ok(day(0)));
    let t = NOW;
    await fetchRoadExcavationDay(day(0), () => t);
    t += ROAD_EXCAVATION_CACHE_TTL_MS + 1;
    await fetchRoadExcavationDay(day(0), () => t);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("RPC 錯誤丟例外，失敗不進快取", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    await expect(fetchRoadExcavationDay(day(0), () => NOW)).rejects.toThrow(/boom/);
    expect(roadExcavationCachedDates()).toHaveLength(0);
  });
});

describe("來源健康（圖例）", () => {
  const meta = parseExcavationDay("2026-12-02", payload("2026-12-02", [], {
    sources: [
      { fetch_unit: "thb:基隆市", src: "thb", healthy: true, last_ok_at: "2026-12-02T04:00:00+00:00", source_last_modified: "2026-11-29T11:01:56+00:00" },
      { fetch_unit: "thb:臺北市", src: "thb", healthy: false, last_ok_at: "2026-12-02T01:10:00+00:00", source_last_modified: "2026-11-28T11:01:56+00:00" },
      { fetch_unit: "ntpc", src: "ntpc", healthy: true, last_ok_at: "2026-12-02T05:20:00+00:00" },
    ],
  })).meta;
  it("不健康單位列出縣市與最後成功時間（台北 HH:mm）", () => {
    expect(staleUnits(meta)).toEqual([{ unit: "臺北市", src: "thb", hhmm: "09:10" }]);
  });
  it("公路局更新日取最新的 source_last_modified（台北 MM/DD）", () => {
    expect(thbUpdatedMonthDay(meta)).toBe("11/29");
    expect(thbUpdatedMonthDay(null)).toBeNull();
  });
  it("各來源最後成功時間", () => {
    expect(lastOkBySrc(meta)).toEqual({ thb: "12:00", ntpc: "13:20" });
    expect(taipeiHHmm(null)).toBeNull();
  });
});
