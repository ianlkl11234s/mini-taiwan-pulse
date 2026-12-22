import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import type { RefObject } from "react";

const reactHarness = vi.hoisted(() => {
  type Slot = { deps?: readonly unknown[]; cleanup?: void | (() => void) };
  const refs: { current: unknown }[] = [];
  const effects: Slot[] = [];
  let r = 0, e = 0;
  return {
    begin() { r = 0; e = 0; },
    useRef<T>(initial: T) { return (refs[r++] ??= { current: initial }) as { current: T }; },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const i = e++;
      const prev = effects[i];
      if (prev && prev.deps && deps && prev.deps.length === deps.length && prev.deps.every((v, k) => Object.is(v, deps[k]))) return;
      prev?.cleanup?.();
      effects[i] = { deps, cleanup: effect() };
    },
    cleanup() { for (const s of effects) s.cleanup?.(); refs.length = 0; effects.length = 0; },
  };
});

vi.mock("react", () => ({ useRef: reactHarness.useRef, useEffect: reactHarness.useEffect }));
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../data/microSensorsLoader", () => ({
  fetchMicroSensorsLatest: vi.fn().mockResolvedValue([]),
  buildMicroSensorsGeoJSON: () => ({ type: "FeatureCollection", features: [] }),
}));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn() }));

import { useMicroSensorsLayer } from "../useMicroSensorsLayer";
import { pointRadius, pointStrokePaint } from "../../map/mapStyleScale";
import { microSensorModeFilter } from "../../data/microSensorTypes";

function createMap(styleLoaded: boolean) {
  const handlers = new Map<string, Array<() => void>>();
  const sources = new Set<string>();
  const layers = new Set<string>();
  const state = { styleLoaded };
  const map = {
    isStyleLoaded: () => state.styleLoaded,
    getSource: (id: string) => (sources.has(id) ? { setData: vi.fn() } : undefined),
    addSource: vi.fn((id: string, _def?: Record<string, unknown>) => { sources.add(id); }),
    removeSource: (id: string) => sources.delete(id),
    getLayer: (id: string) => (layers.has(id) ? {} : undefined),
    addLayer: vi.fn((l: { id: string }) => { layers.add(l.id); }),
    removeLayer: (id: string) => layers.delete(id),
    setPaintProperty: vi.fn(),
    setFilter: vi.fn(),
    once: vi.fn((ev: string, cb: () => void) => { handlers.set(ev, [...(handlers.get(ev) ?? []), cb]); }),
    off: vi.fn((ev: string, cb: () => void) => { handlers.set(ev, (handlers.get(ev) ?? []).filter((h) => h !== cb)); }),
  };
  const fire = (ev: string) => { const hs = handlers.get(ev) ?? []; handlers.delete(ev); hs.forEach((h) => h()); };
  return { map: map as unknown as MapboxMap, raw: map, layers, fire, state };
}

describe("useMicroSensorsLayer style readiness (R5-1)", () => {
  beforeEach(() => { vi.stubGlobal("window", { setInterval, clearInterval }); });
  afterEach(() => { reactHarness.cleanup(); vi.unstubAllGlobals(); });

  it("style 未就緒時等 idle 而非 load（load 在地圖載入後不會再觸發），idle 後建立圖層", () => {
    const { map, raw, layers, fire } = createMap(false);
    const ref = { current: map } as RefObject<MapboxMap | null>;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 0, 1);
    const events = raw.once.mock.calls.map((c) => c[0]);
    expect(events).toContain("idle");
    expect(events).not.toContain("load");
    expect(layers.size).toBe(0);
    fire("idle");
    expect(layers.has("aqi-micro-circle")).toBe(true);
  });

  it("style 已就緒時立即建立圖層", () => {
    const { map, layers } = createMap(true);
    const ref = { current: map } as RefObject<MapboxMap | null>;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 0, 1);
    expect(layers.has("aqi-micro-circle")).toBe(true);
  });

  it("不聚合、半徑用 M tier；主題切換只改 paint，不重建 source／layer", () => {
    const { map, raw } = createMap(true);
    const ref = { current: map } as RefObject<MapboxMap | null>;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, true, 0, 1);
    expect(raw.addSource).toHaveBeenCalledTimes(1);
    const def = raw.addSource.mock.calls[0]![1]!;
    expect(def).not.toHaveProperty("cluster");
    const layer = raw.addLayer.mock.calls[0]![0] as unknown as { paint: Record<string, unknown> };
    expect(layer.paint["circle-radius"]).toEqual(pointRadius("M", 1));

    raw.setPaintProperty.mockClear();
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 0, 1);
    expect(raw.addSource).toHaveBeenCalledTimes(1);
    expect(raw.addLayer).toHaveBeenCalledTimes(1);
    expect(raw.setPaintProperty).toHaveBeenCalledWith("aqi-micro-circle", "circle-stroke-color", pointStrokePaint(false, 1)["circle-stroke-color"]);
  });

  it("切到溫度模式時套 filter、切回 PM2.5 時清掉", () => {
    const { map, raw } = createMap(true);
    const ref = { current: map } as RefObject<MapboxMap | null>;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 1, 1);
    expect(raw.setFilter).toHaveBeenLastCalledWith("aqi-micro-circle", microSensorModeFilter(1));
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 0, 1);
    expect(raw.setFilter).toHaveBeenLastCalledWith("aqi-micro-circle", null);
  });

  it("isStyleLoaded() 暫時為 false 時切模式仍換色、套 filter、改透明度", () => {
    const { map, raw, state } = createMap(true);
    const ref = { current: map } as RefObject<MapboxMap | null>;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 0, 1);
    state.styleLoaded = false;
    reactHarness.begin();
    useMicroSensorsLayer(ref, true, false, 2, 0.5);
    expect(raw.setPaintProperty).toHaveBeenCalledWith("aqi-micro-circle", "circle-color", ["get", "colorHum"]);
    expect(raw.setFilter).toHaveBeenLastCalledWith("aqi-micro-circle", microSensorModeFilter(2));
    expect(raw.setPaintProperty).toHaveBeenCalledWith("aqi-micro-circle", "circle-opacity", expect.closeTo(0.425));
  });
});
