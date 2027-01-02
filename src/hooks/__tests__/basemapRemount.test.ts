import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 換底圖（setStyle）會清掉自建 source／layer；底圖未載好時開圖層也不能就此放棄（pulse-board #413）。
// 每支圖層都走同一套：開啟 → 換底圖 → 圖層、可見狀態與資料都要回來。

const one = { type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121, 24] }, properties: {} }] } as never;
const row = { lng: 121, lat: 24, lon: 121, station_id: "a", stn_id: "a", shelter_pkid: 1, species_counts: {}, observed_at: "2027-01-02T00:00:00Z" };

vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("mapbox-pmtiles/dist/mapbox-pmtiles.js", () => ({ PmTilesSource: class { static SOURCE_TYPE = "pmtile-source"; } }));
vi.mock("mapbox-gl", () => ({ default: { Style: { setSourceType: vi.fn() } } }));
vi.mock("../../map/pmtilesSourceType", () => ({ registerPmtilesSourceTypeOnce: vi.fn() }));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn(), withLoading: (_i: string, _l: string, p: unknown) => p }));
vi.mock("../../data/freewayLoader", () => ({
  fetchFreewayDay: vi.fn(async () => ({ sections: [{ timeline: [{ ts: 0, level: 1, speed: 90 }] }] })), buildFreewayGeoJSON: (d: unknown) => (d ? one : { features: [] }),
}));
vi.mock("../../data/roadEventsLoader", async (original) => ({ ...(await original<object>()), fetchRoadEventsDay: vi.fn(async () => []), roadEventsToGeoJSON: () => one, roadEventsDisplayKey: () => "same" }));
vi.mock("../../data/disasterAlertLoader", () => ({ fetchDisasterAlertsDay: vi.fn(async () => []), alertsToGeoJSON: () => one }));
vi.mock("../../data/animalAdoptionLoader", () => ({ fetchAnimalAdoptionSummary: vi.fn(async () => [row]) }));
vi.mock("../../data/animalShelterOutcomesLoader", () => ({ fetchAnimalShelterPressureLatest: vi.fn(async () => [{ county_code: "63000", capacity_utilization: 80 }]) }));
vi.mock("../../data/propertyValueAdminLoader", () => ({ loadPropertyValueAdmin: vi.fn(async () => ({ meta: {}, county: [{ name: "臺北市", code: "63000", value_all: 1, value_market_corrected: 1, gfa_m2: 1 }], township: [] })) }));
vi.mock("../../data/wicTaipeiLoader", () => ({ fetchTaipeiEvacuateLatest: vi.fn(async () => [row]), fetchTaipeiSewerLatest: vi.fn(async () => [row]) }));
vi.mock("../../data/floodSensorLoader", () => ({ fetchFloodSensorLatest: vi.fn(async () => []) }));
vi.mock("../../data/groundwaterLoader", () => ({ fetchGroundwaterLatest: vi.fn(async () => [row]) }));
vi.mock("../../data/reservoirContextLoader", () => ({
  fetchReservoirContext: vi.fn(async () => ({ watershed: one, network: one, basin: one })), fetchReservoirWatershedRivers: vi.fn(async () => one),
}));
vi.mock("../../data/typhoonAgencyForecastsLoader", () => ({
  fetchTyphoonAgencyForecasts: vi.fn(async () => []), refetchTyphoonAgencyForecasts: vi.fn(async () => []), groupAgencyTracks: () => [], agencyForecastsToGeoJSON: () => ({ lines: one, points: one }),
}));
vi.mock("../../data/typhoonTracksLoader", () => ({
  fetchTyphoonPoints: vi.fn(async () => []), typhoonPointsToGeoJSON: () => ({ lines: one, points: one, current: one, radii: one, prob70: one }),
}));
vi.mock("../../data/worldTrashDebrisLoader", () => ({ fetchWorldTrashDebris: vi.fn(async () => one) }));
vi.mock("../../data/marineObservationLoader", async (original) => ({ ...(await original<object>()), loadMarineObservationFeatures: vi.fn(async () => one) }));
vi.mock("../../data/precipRasterLoader", () => ({
  fetchPrecipRasterFrames: vi.fn(async () => [{ url: "blob:a", observedAtMs: 0, observedAtIso: "1970-01-01T00:00:00Z", ulLng: 118, ulLat: 26, brLng: 123, brLat: 21 }]), fetchPrecipLastFrameIso: vi.fn(async () => null),
}));
vi.mock("../../data/precipRasterStatus", async (original) => ({ ...(await original<object>()), PRECIP_RASTER_START_DATE: "1970-01-01" }));
vi.mock("../../data/climateFrames", () => ({ loadClimateManifest: vi.fn(async () => null) }));
vi.mock("../../map/lazyThreeLayers", () => ({
  POWER_REGION_BARS_LAYER_ID: "power-region-bars", powerRegionBarsModule: {}, mountLazyCustomLayer: (map: { addLayer(l: object): void }, id: string) => map.addLayer({ id }),
}));

const { harness, createFakeMap } = await import("./hookHarness");
const H = {
  ...(await import("../useFreewayLayer")), ...(await import("../useRoadEventsLayer")), ...(await import("../useDisasterAlertLayer")),
  ...(await import("../useAnimalAdoptionLayer")), ...(await import("../useAnimalShelterPressureLayer")), ...(await import("../usePropertyValueAdminLayer")),
  ...(await import("../useTaipeiEvacuateLayer")), ...(await import("../useTaipeiSewerLayer")), ...(await import("../useFloodSensorIsochroneLayer")),
  ...(await import("../useGroundwaterWellsLayer")), ...(await import("../usePowerPolesLayer")), ...(await import("../useReservoirContextLayer")),
  ...(await import("../useTyphoonAgencyForecastsLayer")), ...(await import("../useTyphoonTracksLayer")), ...(await import("../useWorldTrashDebrisLayer")),
  ...(await import("../useMarineObservationLayer")), ...(await import("../usePrecipRasterLayer")), ...(await import("../usePowerRegionBarsLayer")),
  ...(await import("../useDustForecastLayer")), ...(await import("../useNewsTimeline")),
};

/** hookHarness 的假地圖沒有 feature-state，這裡補上 */
const setFeatureState = vi.fn();
const newMap = (opts?: { styleLoaded?: boolean }) => {
  const fake = createFakeMap(opts);
  Object.assign(fake.raw, { isSourceLoaded: () => true, setFeatureState });
  return fake;
};

type Fake = ReturnType<typeof createFakeMap>;
type Ref = { current: Fake["map"] | null };
/** geo＝有自建 GeoJSON 資料，換底圖後要重灌 */
const CASES: [name: string, render: (ref: Ref, on: boolean) => unknown, geo: boolean][] = [
  ["國道壅塞", (r, on) => H.useFreewayLayer(r, on, 1, true, 1), true],
  ["即時路況", (r, on) => H.useRoadEventsLayer(r, on), true],
  ["災害示警", (r, on) => H.useDisasterAlertLayer(r, { lifelineAlerts: on, floodAlerts: on, weatherAlerts: on, transitAlerts: on, safetyAlerts: on }), true],
  ["動物認領養", (r, on) => H.useAnimalAdoptionLayer(r, on), true],
  ["動物收容壓力", (r, on) => H.useAnimalShelterPressureLayer(r, on, 0.8), false],
  ["房產價值行政區", (r, on) => H.usePropertyValueAdminLayer(r, on, 0, 0.7), false],
  ["臺北疏散門", (r, on) => H.useTaipeiEvacuateLayer(r, on, 1, 1), true],
  ["臺北下水道水位", (r, on) => H.useTaipeiSewerLayer(r, on, 1, 1), true],
  ["淹水感測器等時圈", (r, on) => H.useFloodSensorIsochroneLayer(r, on, 0.5), false],
  ["水井點位", (r, on) => H.useGroundwaterWellsLayer(r, on, true), true],
  ["電桿", (r, on) => H.usePowerPolesLayer(r, on, true, 1, 1, 1, 1), false],
  ["水庫集水區脈絡", (r, on) => H.useReservoirContextLayer(r, on ? 1 : null), false],
  ["颱風各國預報", (r, on) => H.useTyphoonAgencyForecastsLayer(r, on), true],
  ["颱風路徑", (r, on) => H.useTyphoonTracksLayer(r, on), true],
  ["全球垃圾殘骸", (r, on) => H.useWorldTrashDebrisLayer(r, on), true],
  ["海洋觀測站", (r, on) => H.useMarineObservationLayer(r, "cwa", on), true],
  ["降雨格點", (r, on) => H.usePrecipRasterLayer(r, on, 1, 1), false],
  ["區域用電柱狀", (r, on) => H.usePowerRegionBarsLayer(r, on, 1, { current: null }), false],
  ["沙塵預報", (r, on) => H.useDustForecastLayer(r, on, 1), false],
];

/** 各 source 目前的 feature 數（setData 最後一次，沒有就看 addSource 帶的 data） */
const featureCounts = (fake: Fake) => Object.fromEntries([...fake.sources].map(([id, source]) => {
  const added = (fake.raw.addSource.mock.calls as unknown as [string, { data?: GeoJSON.FeatureCollection }][]).filter(([added]) => added === id).pop()?.[1].data;
  const data = (source.setData.mock.lastCall?.[0] ?? added) as GeoJSON.FeatureCollection | undefined;
  return [id, data?.features?.length ?? 0];
}));
const state = (fake: Fake) => ({ layers: [...fake.layers.keys()].sort(), visible: [...fake.layers.keys()].sort().map((id) => fake.visibility(id) ?? "visible"), data: featureCounts(fake) });

describe("底圖重載後圖層要回來", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("fetch", async () => ({ json: async () => ({ bbox: [118, 21, 123, 26], width: 1, height: 1, dust_min: 0, dust_max: 1 }) }));
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => { harness.cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

  /** 重繪到穩定：抓資料、計時器與 setState 都跑完 */
  const settle = async (render: () => unknown) => {
    for (let i = 0; i < 5; i++) { harness.begin(); render(); await vi.advanceTimersByTimeAsync(250); }
    harness.begin(); render();
  };

  it.each(CASES)("%s：換底圖後圖層、可見狀態與資料都回來", async (_name, hook, geo) => {
    const fake = newMap();
    const ref = { current: fake.map };
    await settle(() => hook(ref, true));
    const before = state(fake);
    expect(before.layers.length).toBeGreaterThan(0);
    if (geo) expect(Object.values(before.data).every((n) => n > 0)).toBe(true);

    // 暗 → 淡 → 暗：第二次才會碰到「資料沒變就不重畫」的快取
    for (let i = 0; i < 2; i++) {
      fake.restyle();
      await settle(() => hook(ref, true));
      expect(state(fake)).toEqual(before);
    }
  });

  it.each(CASES)("%s：關著時換底圖，重開仍會出現", async (_name, hook) => {
    const fake = newMap();
    const ref = { current: fake.map };
    await settle(() => hook(ref, true));
    const before = state(fake);
    await settle(() => hook(ref, false));
    fake.restyle();
    await settle(() => hook(ref, false));
    await settle(() => hook(ref, true));
    expect(state(fake)).toEqual(before);
  });

  it.each(CASES)("%s：地圖還沒就緒時開啟，就緒後會出現", async (_name, hook) => {
    const fake = newMap();
    const ref: Ref = { current: null };
    await settle(() => hook(ref, true));
    ref.current = fake.map;
    await settle(() => hook(ref, true));
    expect(fake.layers.size).toBeGreaterThan(0);
  });

  it.each(CASES.filter(([name]) => ["動物收容壓力", "房產價值行政區"].includes(name)))("%s：換底圖後行政區顏色（feature-state）要重寫", async (_name, hook) => {
    const fake = newMap();
    const ref = { current: fake.map };
    await settle(() => hook(ref, true));
    expect(setFeatureState).toHaveBeenCalled();
    setFeatureState.mockClear();
    fake.restyle();
    await settle(() => hook(ref, true));
    expect(setFeatureState).toHaveBeenCalled();
  });

  // 圖磚載入中 isStyleLoaded() 會一直是 false，而 style.load 早已發生過，不會再來
  it.each(CASES.filter(([name]) => ["海洋觀測站", "區域用電柱狀", "沙塵預報", "全球垃圾殘骸", "水井點位", "電桿", "淹水感測器等時圈"].includes(name)))("%s：isStyleLoaded() 為 false 且沒有 style.load，也要出現", async (_name, hook) => {
    const fake = newMap({ styleLoaded: false });
    const ref = { current: fake.map };
    await settle(() => hook(ref, true));
    expect(fake.layers.size).toBeGreaterThan(0);
  });

  it.each(CASES.filter(([name]) => ["海洋觀測站", "區域用電柱狀", "水井點位", "電桿", "淹水感測器等時圈"].includes(name)))("%s：底圖切換途中不能寫入時，idle 後補上", async (_name, hook) => {
    const fake = newMap({ styleLoaded: false });
    const ref = { current: fake.map };
    const fail = () => { throw new Error("Style is not done loading"); };
    fake.raw.addSource.mockImplementationOnce(fail);
    fake.raw.addLayer.mockImplementationOnce(fail);
    await settle(() => hook(ref, true));
    for (let i = 0; i < 2; i++) { fake.emit("idle"); await settle(() => hook(ref, true)); }
    expect(fake.layers.size).toBeGreaterThan(0);
    expect(fake.count("idle")).toBe(0);
  });

  it("新聞時間軸：換底圖後時間篩選要重新套上", async () => {
    const fake = newMap();
    const seed = () => { fake.raw.addSource("news-events"); for (const id of ["news-events-glow", "news-events-circle"]) fake.raw.addLayer({ id }); };
    seed();
    fake.raw.on("style.load", seed); // useNewsEventsLayer 自己會重建
    const ref = { current: fake.map };
    await settle(() => H.useNewsTimeline(ref, true, true, false));
    expect(fake.raw.setFilter).toHaveBeenCalled();
    fake.raw.setFilter.mockClear();
    fake.restyle();
    await settle(() => H.useNewsTimeline(ref, true, true, false));
    expect(fake.raw.setFilter).toHaveBeenCalled();
  });
});
