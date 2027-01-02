import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import type { RefObject } from "react";

vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
const loader = vi.hoisted(() => ({ fc: vi.fn<() => Promise<unknown>>() }));
vi.mock("../../data/erHospitalLoader", () => ({ fetchErHospitalFC: loader.fc, invalidateErHospitalLatest: vi.fn() }));

import { getErHospitalStatus, setErHospitalStatus } from "../../data/erHospitalStatus";
import { useErHospitalLayer } from "../useErHospitalLayer";
import { harness } from "./hookHarness";

const setData = vi.fn();
const mapRef = { current: { getSource: () => ({ setData }), on: vi.fn(), off: vi.fn() } } as unknown as RefObject<MapboxMap | null>;
const START = Date.parse("2027-01-02T05:00:00Z");
const fc = () => ({
  type: "FeatureCollection",
  features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121, 25] }, properties: { hosp_name: "甲", observed_ts: START / 1000, level: "severe" } }],
});
const drawnStale = () => setData.mock.lastCall![0].features.map((f: GeoJSON.Feature) => f.properties?.stale);

describe("useErHospitalLayer 停更標示（pulse-board #398）", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    vi.stubGlobal("window", globalThis);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    setData.mockClear();
    loader.fc.mockReset();
    setErHospitalStatus({ kind: "loading" });
    harness.begin();
  });
  afterEach(() => { harness.cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("第一次就讀取失敗：說讀取失敗，不說沒有資料", async () => {
    loader.fc.mockRejectedValue(new Error("x"));
    useErHospitalLayer(mapRef, true);
    await vi.advanceTimersByTimeAsync(0);
    expect(getErHospitalStatus()).toEqual({ kind: "error" });
  });

  it("重抓一直失敗：保留上次資料，但時間到了會改標過期", async () => {
    loader.fc.mockResolvedValueOnce(fc()).mockRejectedValue(new Error("x"));
    useErHospitalLayer(mapRef, true);
    await vi.advanceTimersByTimeAsync(0);
    expect(drawnStale()).toEqual([0]);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(getErHospitalStatus()).toMatchObject({ kind: "ok", staleHours: null, refreshFailed: true });
    await vi.advanceTimersByTimeAsync(95 * 60_000);
    expect(getErHospitalStatus()).toMatchObject({ kind: "ok", staleHours: 1, refreshFailed: true });
    expect(drawnStale()).toEqual([1]);
  });
});
