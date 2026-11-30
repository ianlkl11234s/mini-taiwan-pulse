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
  it("沒有收據的來源保留為 null（不當成 0 或現在）", () => {
    expect(normalizeMicroSensorSources([
      { source: "lass_airbox", latest_observed_at: "2026-09-01T16:08:24+00:00" },
      { source: "taichung", latest_observed_at: null },
    ])).toEqual([
      { source: "lass_airbox", latestObservedMs: Date.parse("2026-09-01T16:08:24Z") },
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
    expect(microSensorSourceLabelKey("lass_airbox")).toBe("popup.air.sourceLass");
    expect(microSensorSourceLabelKey("moenv_iot")).toBeNull();
  });
});
