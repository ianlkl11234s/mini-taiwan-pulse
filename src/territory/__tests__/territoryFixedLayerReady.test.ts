import { describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";

// Codex review #1269 r4730962801／#1271 r4731020158：固定格子大小先選、地圖後就緒時，點擊與游標也要補綁
const h = vi.hoisted(() => {
  type Effect = { run: () => void | (() => void); deps?: unknown[] };
  const refs: { current: unknown }[] = [];
  let cursor = 0;
  let effectCursor = 0;
  const prevDeps: (unknown[] | undefined)[] = [];
  const cleanups: ((() => void) | undefined)[] = [];
  const pending: Effect[] = [];
  return {
    beginRender: () => { cursor = 0; effectCursor = 0; pending.length = 0; },
    useRef: (initial: unknown) => (refs[cursor++] ??= { current: initial }),
    useEffect: (run: Effect["run"], deps?: unknown[]) => { pending[effectCursor++] = { run, deps }; },
    // 照 React 規則：deps 有變（Object.is）才跑，先跑上一次的 cleanup
    commit: () => {
      pending.forEach((effect, i) => {
        const before = prevDeps[i];
        const changed = !before || !effect.deps || effect.deps.some((d, k) => !Object.is(d, before[k]));
        if (!changed) return;
        cleanups[i]?.();
        const cleanup = effect.run();
        cleanups[i] = typeof cleanup === "function" ? cleanup : undefined;
        prevDeps[i] = effect.deps;
      });
    },
  };
});

vi.mock("react", () => ({
  useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(),
  useEffect: h.useEffect,
  useRef: h.useRef,
  useState: (initial: unknown) => [initial, () => {}] as const,
}));
vi.mock("../territoryStore", () => ({
  territoryStore: { select: vi.fn(), setRes: vi.fn() },
  useTerritory: () => ({ open: true, opacity: 0.8, mode: "grid", gridSize: 8, selected: null }),
}));
vi.mock("../territoryText", () => ({ useTerritoryText: () => ({}) }));
vi.mock("../../map/territoryCellsCustomLayer", () => ({
  TERRITORY_CELLS_LAYER_ID: "territory-cells",
  createTerritoryCellsLayer: () => ({ setGeometry: vi.fn(), setColors: vi.fn(), timings: {} }),
}));
vi.mock("../../lib/loadingRegistry", () => ({ withLoading: () => new Promise(() => {}) }));
vi.mock("../territoryColpack", async (orig) => ({
  ...(await orig<typeof import("../territoryColpack")>()),
  loadColpackHeader: () => new Promise(() => {}),
  loadColpackIds: () => new Promise(() => {}),
  loadColpackColumn: () => new Promise(() => {}),
}));

import { useTerritoryFixedLayer } from "../useTerritoryFixedLayer";

function fakeMap() {
  const handlers = new Map<string, unknown[]>();
  return {
    handlers,
    on: vi.fn((event: string, fn: unknown) => { handlers.set(event, [...(handlers.get(event) ?? []), fn]); }),
    off: vi.fn(),
    getLayer: () => undefined,
    addLayer: vi.fn(),
    getSource: () => undefined,
    addSource: vi.fn(),
    getStyle: () => ({ layers: [] }),
    triggerRepaint: vi.fn(),
    getCanvas: () => ({ style: {} }),
  };
}

describe("useTerritoryFixedLayer 地圖晚就緒", () => {
  it("選好固定大小後地圖才就緒（mapTick 變動）→ 綁上點擊與游標", () => {
    const mapRef = { current: null as MapboxMap | null };
    h.beginRender();
    useTerritoryFixedLayer(mapRef, 0, "dark", true, null);
    h.commit();

    const map = fakeMap();
    mapRef.current = map as unknown as MapboxMap;
    h.beginRender();
    useTerritoryFixedLayer(mapRef, 1, "dark", true, null);
    h.commit();

    expect(map.handlers.get("click")).toHaveLength(1);
    expect(map.handlers.get("mousemove")).toHaveLength(1);
  });
});
