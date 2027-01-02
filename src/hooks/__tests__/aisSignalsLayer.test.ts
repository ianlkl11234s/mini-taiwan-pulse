import { afterEach, describe, expect, it, vi } from "vitest";

// A→B→A：先發出的 A 較晚回來，不能蓋掉後發出的 A（成功或失敗都一樣）
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../lib/styleLoadReapply", () => ({ reapplyOnStyleLoad: () => () => {} }));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn() }));
vi.mock("../../lib/supabase", () => ({ todayTaiwan: () => "2026-12-31" }));
vi.mock("../../map/mapStyleScale", () => ({ pointRadius: () => 3, pointStrokePaint: () => ({ "circle-stroke-color": "#000" }) }));
const loader = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("../../data/aisSignalsLoader", () => ({ fetchAisSignals: loader.fetch }));
const ts = vi.hoisted(() => ({ date: "2026-12-01", dateCb: null as null | ((d: string) => void) }));
vi.mock("../../state/timeStore", () => ({
  timeStore: {
    getTime: () => 1000,
    getDateKey: () => ts.date,
    subscribeDate: (cb: (d: string) => void) => { ts.dateCb = cb; return () => {}; },
    subscribeThrottled: () => () => {},
  },
}));

vi.stubGlobal("window", { setInterval: () => 1, clearInterval: () => {} });

const { harness, createFakeMap } = await import("./hookHarness");
const { useAisSignalsLayer } = await import("../useAisSignalsLayer");

const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const deferred = <T>() => {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
};
const sig = { mmsi: "1", name: "A1", reason: "serial" as const, path: [[24, 120, 0, 0], [24, 120, 0, 2000]] };

const drawn = (fake: ReturnType<typeof createFakeMap>) => [
  ...(fake.raw.addSource.mock.calls as unknown as [string, { data: GeoJSON.FeatureCollection }][]).map((c) => c[1].data),
  ...(fake.sources.get("ais-net-markers-circle")?.setData.mock.calls.map((c) => c[0] as GeoJSON.FeatureCollection) ?? []),
].map((d) => d.features.length);

async function setup() {
  const a1 = deferred<unknown[]>(), b = deferred<unknown[]>(), a2 = deferred<unknown[]>();
  loader.fetch.mockReturnValueOnce(a1.promise).mockReturnValueOnce(b.promise).mockReturnValueOnce(a2.promise);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const fake = createFakeMap();
  harness.begin(); useAisSignalsLayer({ current: fake.map }, "gear", true, 1, 1, false);
  ts.dateCb!("2026-12-02");
  ts.dateCb!("2026-12-01");
  a2.resolve([sig]);
  await flush();
  return { a1, b, fake };
}

describe("AIS 訊號圖層：過期請求（A→B→A）", () => {
  afterEach(() => { harness.cleanup(); loader.fetch.mockReset(); vi.restoreAllMocks(); });

  it("舊 A 晚失敗不會清掉新 A 的點", async () => {
    const { a1, b, fake } = await setup();
    expect(drawn(fake)).toEqual([1]);
    a1.reject(new Error("late")); b.resolve([]);
    await flush();
    expect(drawn(fake)).toEqual([1]);
  });

  it("舊 A 晚成功（較舊資料）不會蓋掉新 A", async () => {
    const { a1, fake } = await setup();
    a1.resolve([]);
    await flush();
    expect(drawn(fake)).toEqual([1]);
  });
});
