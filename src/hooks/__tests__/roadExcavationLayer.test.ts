import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExcavationDay, ExcavationGeomEntry } from "../../data/roadExcavationLoader";

// Codex review #1359 r4767109508／r4767109520／r4789275933、#1381 r4794818459、#1388 r4798585149／r4798585157：
// 回到已顯示的日期／範圍要作廢飛行中的請求；資料到達後依現在時間套 filter；換底圖後重建
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn() }));
const time = vi.hoisted(() => ({ now: 1_000, date: "2026-12-01", dateCbs: new Set<(d: string) => void>() }));
vi.mock("../../state/timeStore", () => ({
  timeStore: {
    getTime: () => time.now,
    getDateKey: () => time.date,
    subscribeDate: (cb: (d: string) => void) => { time.dateCbs.add(cb); return () => { time.dateCbs.delete(cb); }; },
    subscribeThrottled: () => () => {},
  },
}));
const loader = vi.hoisted(() => ({ day: vi.fn(), geom: vi.fn() }));
vi.mock("../../data/roadExcavationLoader", async (orig) => ({
  ...(await orig<typeof import("../../data/roadExcavationLoader")>()),
  fetchRoadExcavationDay: loader.day, fetchRoadExcavationGeom: loader.geom,
}));

const { harness, createFakeMap } = await import("./hookHarness");
const { useRoadExcavationLayer } = await import("../useRoadExcavationLayer");
const { NO_FILTER } = await import("../../data/roadExcavationTypes");

const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const rep = (id: string) => ({ type: "Feature", properties: { id }, geometry: { type: "Point", coordinates: [121, 25] } }) as GeoJSON.Feature;
const dayOf = (date: string, ids: string[]) => ({
  date, features: ids.map(rep),
  meta: { out_of_range: false, sources: [] },
  breakpoints: { starts: [0], ends: [9_999_999] },
}) as unknown as ExcavationDay;
const deferred = <T,>() => { let resolve!: (v: T) => void; const promise = new Promise<T>((r) => { resolve = r; }); return { promise, resolve }; };
const lastIds = (fake: ReturnType<typeof createFakeMap>, id: string) => {
  const c = fake.sources.get(id)!.setData.mock.calls;
  return (c[c.length - 1]![0] as GeoJSON.FeatureCollection).features.map((f) => f.properties!.id);
};

describe("道路挖掘圖層：過期請求與換底圖", () => {
  afterEach(() => { harness.cleanup(); loader.day.mockReset(); loader.geom.mockReset(); time.dateCbs.clear(); time.date = "2026-12-01"; time.now = 1_000; });

  function setup(zoom = 8) {
    const fake = createFakeMap();
    let view = [121, 25, 122, 26];
    const getZoom = vi.fn(() => zoom);
    Object.assign(fake.raw, {
      getZoom,
      getBounds: vi.fn(() => ({ getWest: () => view[0], getSouth: () => view[1], getEast: () => view[2], getNorth: () => view[3] })),
    });
    const ref = { current: fake.map };
    const opts = { opacity: 1, scale: 1, isDark: true, filter: NO_FILTER };
    const render = () => { harness.begin(); useRoadExcavationLayer(ref, true, opts); };
    const selectDate = (d: string) => { time.date = d; [...time.dateCbs].forEach((cb) => cb(d)); };
    return { fake, render, selectDate, setView: (v: number[]) => { view = v; }, setZoom: (z: number) => { getZoom.mockReturnValue(z); } };
  }

  it("A 日顯示中選 B 日（下載中）再回 A：B 回來不能蓋掉 A", async () => {
    const { fake, render, selectDate } = setup();
    const b = deferred<ExcavationDay>();
    loader.day.mockImplementation((d: string) => (d === "2026-12-01" ? Promise.resolve(dayOf(d, ["A"])) : b.promise));
    render(); await flush(); render();
    expect(lastIds(fake, "road-excavation-rep")).toEqual(["A"]);

    selectDate("2026-12-02");
    selectDate("2026-12-01");
    b.resolve(dayOf("2026-12-02", ["B"]));
    await flush();
    expect(lastIds(fake, "road-excavation-rep")).toEqual(["A"]);
  });

  it("資料到達時依現在時間套 filter（暫停回放不會再有 tick）", async () => {
    const { fake, render } = setup();
    const a = deferred<ExcavationDay>();
    loader.day.mockImplementation(() => a.promise);
    render(); await flush(); render();
    fake.raw.setFilter.mockClear();
    time.now = 5_000;
    a.resolve(dayOf("2026-12-01", ["A"]));
    await flush();
    expect(fake.raw.setFilter).toHaveBeenCalled();
  });

  it("換底圖（style.load）後 source／layer 重建並重寫當天資料", async () => {
    const { fake, render } = setup();
    loader.day.mockResolvedValue(dayOf("2026-12-01", ["A"]));
    render(); await flush(); render();
    expect(fake.layers.has("road-excavation-point")).toBe(true);

    fake.restyle();
    expect(fake.layers.has("road-excavation-point")).toBe(true);
    expect(lastIds(fake, "road-excavation-rep")).toEqual(["A"]);
  });

  it("面線：在 A 範圍抓了 B 範圍、回到 A 時，B 的回應被丟棄", async () => {
    vi.useFakeTimers();
    try {
      const { fake, render, setView, setZoom } = setup(14);
      loader.day.mockResolvedValue(dayOf("2026-12-01", ["A"]));
      const entry = (bbox: number[], id: string) => ({ date: "2026-12-01", bbox, day: dayOf("2026-12-01", [id]) }) as unknown as ExcavationGeomEntry;
      const bRes = deferred<ExcavationGeomEntry>();
      loader.geom.mockImplementation((_d: string, view: number[]) => (view[0] === 121 ? Promise.resolve(entry([120, 24, 123, 27], "GA")) : bRes.promise));
      render(); await vi.advanceTimersByTimeAsync(10); render(); await vi.advanceTimersByTimeAsync(10);
      expect(lastIds(fake, "road-excavation")).toEqual(["GA"]);

      const moveend = () => fake.emit("moveend");
      setView([130, 30, 131, 31]); moveend(); await vi.advanceTimersByTimeAsync(400); // 抓 B（懸空）
      expect(loader.geom).toHaveBeenCalledTimes(2);
      setView([121, 25, 122, 26]); moveend(); await vi.advanceTimersByTimeAsync(400); // 回到 A（已涵蓋）
      bRes.resolve(entry([129, 29, 132, 32], "GB"));
      await vi.advanceTimersByTimeAsync(10);
      expect(lastIds(fake, "road-excavation")).toEqual(["GA"]);
      setZoom(14);
    } finally { vi.useRealTimers(); }
  });
});
