/**
 * 撤權整合測試：重載樣式 → 撤權 → 延遲回應，之後地圖、3D 船位、圖說都不可留下私有船位。
 * 環境是 node（沒有 DOM／testing-library），所以用最小的 hook 執行器跑真正的 usePelyrVesselsLayer。
 * 船位全部是合成資料。
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rt = vi.hoisted(() => {
  type Slot = { value?: unknown; deps?: unknown[]; cleanup?: (() => void) | void };
  const r = {
    active: false, slots: [] as Slot[], i: 0, dirty: false, effects: [] as (() => void)[],
    slot(init: () => Slot): Slot { return (r.slots[r.i++] ??= init()); },
    state(initial: unknown) {
      const s = r.slot(() => ({ value: typeof initial === "function" ? (initial as () => unknown)() : initial }));
      return [s.value, (next: unknown) => {
        const v = typeof next === "function" ? (next as (p: unknown) => unknown)(s.value) : next;
        if (!Object.is(v, s.value)) { s.value = v; r.dirty = true; }
      }];
    },
    ref(initial: unknown) { return r.slot(() => ({ value: { current: initial } })).value; },
    effect(run: () => (() => void) | void, deps?: unknown[]) {
      const s = r.slot(() => ({}));
      if (s.deps && deps && deps.every((d, k) => Object.is(d, s.deps![k]))) return;
      s.deps = deps ?? [];
      r.effects.push(() => { s.cleanup?.(); s.cleanup = undefined; });
      r.effects.push(() => { s.cleanup = run(); });
    },
  };
  return r;
});
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: (v: unknown) => (rt.active ? rt.state(v) : actual.useState(v)),
    useRef: (v: unknown) => (rt.active ? rt.ref(v) : actual.useRef(v)),
    useEffect: (f: () => void, d?: unknown[]) => (rt.active ? rt.effect(f, d) : actual.useEffect(f, d)),
  };
});

const net = vi.hoisted(() => ({ calls: [] as { fn: string; resolve: (v: unknown) => void }[] }));
vi.mock("../../lib/supabase", () => ({
  supabase: { rpc: (fn: string) => new Promise((resolve) => { net.calls.push({ fn, resolve }); }) },
}));
vi.mock("../../lib/loadingRegistry", () => ({ withLoading: (_k: string, _l: string, p: unknown) => p, keepLoadingUntilMapIdle: () => {} }));
vi.mock("../../state/timeStore", () => ({ timeStore: { getDateKey: () => "2026-12-24", subscribeDate: () => () => {} } }));
vi.mock("../../data/pelyrSeaRouteClient", () => ({ routeOverSea: async () => new Map(), stopSeaRoute: () => {} }));

import { PELYR_LAYER_POINT, usePelyrVesselsLayer } from "../usePelyrVesselsLayer";
import { PELYR_POLL_MS, pelyrSnapshotStore } from "../../data/pelyrVesselsLoader";
import { PelyrVesselsLegend } from "../../components/legend/maritimeLegends";
import { runOwnerGateResets } from "../../lib/ownerGateRevoke";
import { pelyrTrails } from "../../state/pelyrTrails";
import type { ShipScene } from "../../three/ShipScene";

const NOW = Date.parse("2026-12-24T04:00:00Z");
const MMSI = "799999001";
const ok = (data: unknown) => ({ data, error: null, status: 200 });
const missing = { data: null, error: { message: "Could not find the function", code: "PGRST202" }, status: 404 };
const trails = ok({
  meta: { latest_collected_at: "2026-12-24T03:50:00Z" },
  rounds: [[NOW / 1000 - 600, [Number(MMSI)], [3500000], [13970000], [0], [50], [0]]],
  vessels: [],
});
const points = ok({
  features: [{ type: "Feature", geometry: { type: "Point", coordinates: [139.7, 35] }, properties: { mmsi: MMSI, ship_type: 70 } }],
  meta: { latest_observed_at: "2026-12-24T03:50:00Z" },
});

/** 只做到這個 hook 會用到的部分；換樣式時和 Mapbox 一樣丟掉自訂的 source 與 layer。 */
function fakeMap() {
  const sources = new Map<string, { data: GeoJSON.FeatureCollection; setData: (d: GeoJSON.FeatureCollection) => void }>();
  const layers = new Set<string>();
  const handlers = new Set<() => void>();
  return {
    on: (_t: string, cb: () => void) => { handlers.add(cb); },
    off: (_t: string, cb: () => void) => { handlers.delete(cb); },
    getSource: (id: string) => sources.get(id),
    addSource: (id: string, s: { data: GeoJSON.FeatureCollection }) => {
      const src = { data: s.data, setData: (d: GeoJSON.FeatureCollection) => { src.data = d; } };
      sources.set(id, src);
    },
    removeSource: (id: string) => { sources.delete(id); },
    getLayer: (id: string) => (layers.has(id) ? { id } : undefined),
    addLayer: (l: { id: string }) => { layers.add(l.id); },
    removeLayer: (id: string) => { layers.delete(id); },
    setLayoutProperty: () => {}, setPaintProperty: () => {},
    reloadStyle: () => { sources.clear(); layers.clear(); for (const h of [...handlers]) h(); },
    vessels: () => [...sources.values()].flatMap((s) => s.data.features).length,
    listeners: handlers,
  };
}

let map: ReturnType<typeof fakeMap>;
let visible: boolean;
const scene = { clearData: vi.fn() };

function commit() {
  for (let n = 0; n < 20; n += 1) {
    rt.dirty = false; rt.i = 0; rt.effects = []; rt.active = true;
    try { usePelyrVesselsLayer(mapRef as never, visible, true); } finally { rt.active = false; }
    // React 先跑完所有清理，再跑新的 effect
    rt.effects.filter((_, k) => k % 2 === 0).forEach((f) => f());
    rt.effects.filter((_, k) => k % 2 === 1).forEach((f) => f());
    if (!rt.dirty) return;
  }
  throw new Error("hook 一直重繪");
}
let mapRef: { current: unknown };
const settle = async () => { await vi.advanceTimersByTimeAsync(0); if (rt.dirty) commit(); await vi.advanceTimersByTimeAsync(0); };
const answer = async (fn: string, value: unknown) => {
  const hit = net.calls.filter((c) => c.fn === fn);
  expect(hit.length, `沒有等待中的 ${fn}`).toBeGreaterThan(0);
  net.calls = net.calls.filter((c) => c.fn !== fn);
  hit.forEach((c) => c.resolve(value));
  await settle();
};
const legend = () => renderToStaticMarkup(createElement(PelyrVesselsLegend));

/** 和 App 的撤權順序相同：先排入關層，再同步清除，最後才重繪。 */
function revoke() {
  visible = false;
  runOwnerGateResets(new Set(["pelyrVessels"]));
}

function expectNothingLeft(emptyLegend: string) {
  expect(map.vessels()).toBe(0);
  expect(map.getLayer(PELYR_LAYER_POINT)).toBeUndefined();
  expect(pelyrTrails.ships).toEqual([]);
  expect(pelyrTrails.getInfo).toBeNull();
  expect(pelyrTrails.catchUp).toBeNull();
  expect(pelyrSnapshotStore.getSnapshot()).toBeNull();
  expect(legend()).toBe(emptyLegend);
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal("window", globalThis);
  runOwnerGateResets(new Set(["pelyrVessels"]));
  rt.slots = [];
  net.calls = [];
  map = fakeMap();
  mapRef = { current: map };
  visible = true;
  scene.clearData.mockClear();
  pelyrTrails.scene = scene as unknown as ShipScene;
});
afterEach(() => {
  rt.slots.forEach((s) => s.cleanup?.());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("日本周邊船舶撤權：重載樣式 → 撤權 → 延遲回應", () => {
  it("點圖層：沒有重載樣式時，撤權當下就移除地圖資料", async () => {
    commit();
    await answer("get_pelyr_vessel_trails", missing);
    await answer("get_pelyr_vessels_live", points);
    expect(map.vessels()).toBe(1);
    revoke();
    expect(map.vessels()).toBe(0);
  });

  it("點圖層：撤權後才到的回應不進模組快取，重新開圖層時不會閃出舊船位", async () => {
    commit();
    await answer("get_pelyr_vessel_trails", missing);
    revoke();
    await answer("get_pelyr_vessels_live", points);
    commit();

    rt.slots.forEach((s) => s.cleanup?.());
    rt.slots = [];
    net.calls = [];
    visible = true;
    commit();
    await answer("get_pelyr_vessel_trails", missing);
    expect(map.vessels()).toBe(0);
    expect(pelyrSnapshotStore.getSnapshot()).toBeNull();
  });

  for (const commitFirst of [true, false]) {
    const when = commitFirst ? "重繪之後" : "重繪之前";

    it(`點圖層：延遲回應與樣式計時器在${when}才到，都不會把船位帶回來`, async () => {
      const empty = legend();
      commit();
      await answer("get_pelyr_vessel_trails", missing);
      await answer("get_pelyr_vessels_live", points);
      expect(map.vessels()).toBe(1);
      expect(legend()).not.toBe(empty);

      await vi.advanceTimersByTimeAsync(PELYR_POLL_MS); // 下一輪已送出、還沒回來
      map.reloadStyle(); // 樣式重載，重套的計時器已排入
      revoke();
      if (commitFirst) commit();
      await answer("get_pelyr_vessels_live", points);
      if (!commitFirst) commit();
      await settle();
      expect(map.vessels()).toBe(0); // 要在下一次重載之前看：重載本身會清空地圖，會遮住殘留
      map.reloadStyle();
      await vi.advanceTimersByTimeAsync(PELYR_POLL_MS * 2);

      expectNothingLeft(empty);
      expect(net.calls).toEqual([]); // 不再輪詢
      expect(map.listeners.size).toBe(0);
    });

    it(`航跡：延遲回應與樣式計時器在${when}才到，都不會把船位帶回來`, async () => {
      const empty = legend();
      commit();
      await answer("get_pelyr_vessel_trails", trails);
      await answer("get_pelyr_vessel_dates", ok([{ date: "2026-12-24" }]));
      expect(pelyrTrails.ships).toHaveLength(1);
      expect(legend()).not.toBe(empty);

      await vi.advanceTimersByTimeAsync(PELYR_POLL_MS);
      map.reloadStyle();
      revoke();
      expect(scene.clearData).toHaveBeenCalled();
      if (commitFirst) commit();
      await answer("get_pelyr_vessel_trails", trails);
      if (!commitFirst) commit();
      await settle();
      expect(map.vessels()).toBe(0); // 要在下一次重載之前看：重載本身會清空地圖，會遮住殘留
      map.reloadStyle();
      await vi.advanceTimersByTimeAsync(PELYR_POLL_MS * 2);

      expectNothingLeft(empty);
      expect(net.calls).toEqual([]);
      expect(map.listeners.size).toBe(0);
    });
  }
});
