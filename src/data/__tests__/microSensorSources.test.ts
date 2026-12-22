import { afterEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: (...args: unknown[]) => rpc(...args) } }));

import {
  fetchMicroSensorSources,
  microSensorSourceLabelKey,
  microSensorSourceState,
  normalizeMicroSensorSources,
} from "../microSensorsLoader";

const NOW = Date.parse("2026-11-30T06:10:00Z");

describe("microSensorSourceState", () => {
  it("1 小時內＝live、7 天內＝delayed、超過 7 天＝stopped", () => {
    expect(microSensorSourceState(NOW - 59 * 60_000, NOW)).toBe("live");
    expect(microSensorSourceState(NOW - 3 * 60 * 60_000, NOW)).toBe("delayed");
    expect(microSensorSourceState(Date.parse("2026-09-01T16:08:24Z"), NOW)).toBe("stopped");
  });
});

describe("normalizeMicroSensorSources", () => {
  it("下架的 LASS 濾掉；沒有收據的來源保留為 null（不當成 0 或現在）", () => {
    expect(normalizeMicroSensorSources([
      { source: "lass_airbox", latest_observed_at: "2026-09-01T16:08:24+00:00" },
      { source: "taichung", latest_observed_at: null },
    ])).toEqual([
      { source: "taichung", latestObservedMs: null },
    ]);
    expect(normalizeMicroSensorSources(null)).toEqual([]);
  });
});

describe("fetchMicroSensorSources", () => {
  afterEach(() => rpc.mockReset());

  it("RPC 尚未部署（PGRST202）時回空陣列，不丟錯", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
    await expect(fetchMicroSensorSources()).resolves.toEqual([]);
  });
});

describe("microSensorSourceLabelKey", () => {
  it("已知來源有顯示名、未知來源回 null", () => {
    expect(microSensorSourceLabelKey("taichung")).toBe("popup.air.sourceTaichung");
    expect(microSensorSourceLabelKey("colife_epa")).toBe("popup.air.sourceColifeEpa");
    expect(microSensorSourceLabelKey("lass_airbox")).toBeNull();
    expect(microSensorSourceLabelKey("moenv_iot")).toBeNull();
  });
});

describe("fetchMicroSensorsLatest", () => {
  afterEach(() => rpc.mockReset());

  // 每題重新載入模組，避開上一題的 5 分鐘快取
  const load = async () => { vi.resetModules(); return (await import("../microSensorsLoader")).fetchMicroSensorsLatest(); };

  const row = (source: string, pm25: number | null) => ({
    device_id: source, source, area: null, app: null, site_name: null, lon: 121, lat: 25,
    observed_at: "2026-12-22T06:00:00+00:00", pm25, pm10: null, pm1: null, temperature: null, humidity: null,
  });

  it("packed 版不存在時退回舊函式（migration 594 未套，整層不壞）", async () => {
    rpc.mockImplementation((name: string) => Promise.resolve(name === "get_micro_sensors_latest_packed"
      ? { data: null, error: { code: "PGRST202", message: "Could not find the function" } }
      : { data: [row("taichung", 12)], error: null }));
    await expect(load()).resolves.toMatchObject([{ source: "taichung", pm25: 12 }]);
  });

  it("packed 版的陣列照收：缺值保持 null、下架的 LASS 濾掉", async () => {
    rpc.mockResolvedValue({ data: [row("colife_epa", null), row("lass_airbox", 3)], error: null });
    await expect(load()).resolves.toMatchObject([{ source: "colife_epa", pm25: null }]);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("get_micro_sensors_latest_packed");
  });
});
