import { afterEach, describe, expect, it, vi } from "vitest";

// 換底圖（map.setStyle）會清掉自建 source／layer：回放中收到 style.load 要重建圖層並重灌幾何
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
const loader = vi.hoisted(() => ({ events: vi.fn(), detail: vi.fn() }));
vi.mock("../../data/earthquakeReplayLoader", () => ({ fetchReplayEvents: loader.events, fetchReplayDetail: loader.detail }));
vi.mock("../../map/earthquakeReplayLayerFactory", async (orig) => ({
  ...(await orig<typeof import("../../map/earthquakeReplayLayerFactory")>()),
  createBeachballMarker: vi.fn(() => null),
  removeBeachballMarker: vi.fn(),
}));

const { harness, createFakeMap } = await import("./hookHarness");
const { useEarthquakeReplayLayer } = await import("../useEarthquakeReplayLayer");
const { EQ_REPLAY_EPICENTER_LAYER, EQ_REPLAY_EPICENTER_SOURCE } = await import("../../map/earthquakeReplayLayerFactory");

const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

describe("地震回放圖層：換底圖", () => {
  afterEach(() => { harness.cleanup(); loader.events.mockReset(); loader.detail.mockReset(); vi.unstubAllGlobals(); });

  it("style.load 後重建圖層並重灌震央資料", async () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const event = { event_id: "E1", magnitude: 5, epicenter_lng: 121, epicenter_lat: 24 };
    loader.events.mockResolvedValue([event]);
    loader.detail.mockResolvedValue({ event, stations: [], towns: [], grid: [], tensor: null, tier: "B", maxDistKm: 100 });
    const fake = createFakeMap();
    Object.assign(fake.raw, { removeFeatureState: vi.fn(), isSourceLoaded: vi.fn(() => true), setFeatureState: vi.fn(), getZoom: vi.fn(() => 8) });
    // 假地圖的 source 沒有 type；工廠只對 geojson source 灌資料
    fake.raw.addSource.mockImplementation((id: string) => { fake.sources.set(id, Object.assign({ setData: vi.fn() }, { type: "geojson" })); });
    const ref = { current: fake.map };
    const render = () => { harness.begin(); useEarthquakeReplayLayer(ref, true, 1, "E1", false); };
    render(); await flush(); render();
    expect(fake.layers.has(EQ_REPLAY_EPICENTER_LAYER)).toBe(true);

    fake.restyle();
    expect(fake.layers.has(EQ_REPLAY_EPICENTER_LAYER)).toBe(true);
    const calls = fake.sources.get(EQ_REPLAY_EPICENTER_SOURCE)!.setData.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    expect((calls[calls.length - 1]![0] as GeoJSON.FeatureCollection).features.length).toBe(1);
  });
});
