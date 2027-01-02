import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import type { RefObject } from "react";

const loader = vi.hoisted(() => ({
  frames: vi.fn<() => Promise<unknown[]>>(),
  last: vi.fn<() => Promise<string | null>>(),
}));

vi.mock("react", async (orig) => ({
  ...(await orig<typeof import("react")>()),
  useRef: <T,>(initial: T) => ({ current: initial }),
  useEffect: (effect: () => void) => { effect(); },
}));
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../data/precipRasterLoader", () => ({ fetchPrecipRasterFrames: loader.frames, fetchPrecipLastFrameIso: loader.last }));
vi.mock("../../map/cwaImageryLayer", () => ({
  createCwaImageryLayer: () => ({ setUrl: vi.fn(), setOpacity: vi.fn(), setVisible: vi.fn() }),
}));
const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
vi.mock("../../state/timeStore", () => ({
  timeStore: {
    getTime: () => Date.now() / 1000,
    getDateKey: () => today,
    subscribeDate: () => () => {},
    subscribeThrottled: () => () => {},
  },
}));

import { getPrecipRasterStatus } from "../../data/precipRasterStatus";
import { usePrecipRasterLayer } from "../usePrecipRasterLayer";

const mapRef = { current: { isStyleLoaded: () => true, getLayer: () => undefined, on: () => {}, off: () => {} } } as unknown as RefObject<MapboxMap | null>;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

describe("usePrecipRasterLayer 停更說明（#204）", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval"] });
    loader.frames.mockReset();
    loader.last.mockReset();
  });

  it("時間窗沒有影格：查最後一張的時間，圖例狀態為 stopped", async () => {
    const last = hoursAgo(76);
    loader.frames.mockResolvedValue([]);
    loader.last.mockResolvedValue(last);
    usePrecipRasterLayer(mapRef, true, 1, 0.7);
    await vi.waitFor(() => expect(getPrecipRasterStatus().kind).toBe("stopped"));
    expect(getPrecipRasterStatus()).toMatchObject({ observedAtIso: null, staleHours: 76, lastFrameIso: last });
  });

  it("時間窗有影格：不多抓 latest.json", async () => {
    const iso = hoursAgo(1);
    loader.frames.mockResolvedValue([{ observedAtIso: iso, observedAtMs: Date.parse(iso), url: "https://x/a.png", ulLat: 25, ulLng: 120, brLat: 22, brLng: 122 }]);
    usePrecipRasterLayer(mapRef, true, 1, 0.7);
    await vi.waitFor(() => expect(getPrecipRasterStatus().kind).toBe("ok"));
    expect(loader.last).not.toHaveBeenCalled();
  });
});
