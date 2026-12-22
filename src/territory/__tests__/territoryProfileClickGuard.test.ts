import { describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";

// Codex review #1478/#1481 comments 4911645496／4913912219：鄉鎮檔案開著時底下圖層已隱藏，地圖點擊不能把要還原的選取清成 null
const h = vi.hoisted(() => {
  const state = { profileCode: null as string | null };
  const select = vi.fn();
  const cleanups: (() => void)[] = [];
  return { state, select, cleanups };
});

vi.mock("react", () => ({
  useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(),
  useEffect: (run: () => void | (() => void)) => { const c = run(); if (typeof c === "function") h.cleanups.push(c); },
  useRef: (initial: unknown) => ({ current: initial }),
}));
vi.mock("../territoryStore", () => ({
  territoryStore: {
    getSnapshot: () => ({ gridSize: "auto", profileCode: h.state.profileCode, selected: null, selectedLngLat: null }),
    select: h.select, setRes: vi.fn(), setVillageTooFar: vi.fn(),
  },
  useTerritory: () => ({ open: true, opacity: 0.8, selected: null, mode: "town", gridSize: "auto", profileCode: h.state.profileCode }),
}));
vi.mock("../useTerritoryAttributes", () => ({ useTerritoryModel: () => ({ active: null }) }));
vi.mock("../useTerritoryFixedLayer", () => ({ useTerritoryFixedLayer: () => {} }));
vi.mock("../../hooks/useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../map/pmtilesSourceType", () => ({ registerPmtilesSourceTypeOnce: () => {} }));

import { useTerritoryGridLayer } from "../useTerritoryGridLayer";

function fakeMap() {
  const handlers = new Map<string, (e: unknown) => void>();
  const base: Record<string, unknown> = {
    on: (ev: string, a: unknown, b?: unknown) => { handlers.set(ev, (typeof a === "function" ? a : b) as (e: unknown) => void); },
    off: () => {},
    isStyleLoaded: () => true,
    getLayer: () => ({}),
    getSource: () => ({}),
    hasImage: () => true,
    getStyle: () => ({ layers: [] }),
    getZoom: () => 10,
    queryRenderedFeatures: () => [],
    getCanvas: () => ({ style: {}, getBoundingClientRect: () => ({ width: 100, height: 100 }) }),
  };
  const map = new Proxy(base, { get: (t, k: string) => t[k] ?? vi.fn() });
  return { map: map as unknown as MapboxMap, handlers };
}

describe("useTerritoryGridLayer 鄉鎮檔案開著時的點擊", () => {
  it("profileCode 有值：點擊不呼叫 territoryStore.select（不清掉選取）", () => {
    h.state.profileCode = "63000010";
    h.select.mockClear();
    const { map, handlers } = fakeMap();
    useTerritoryGridLayer({ current: map }, "dark", true);
    handlers.get("click")!({ point: { x: 1, y: 1 }, lngLat: { lng: 121, lat: 25 } });
    expect(h.select).not.toHaveBeenCalled();
  });

  it("沒開檔案：點擊照舊選取（空白處 → null）", () => {
    h.state.profileCode = null;
    h.select.mockClear();
    const { map, handlers } = fakeMap();
    useTerritoryGridLayer({ current: map }, "dark", true);
    handlers.get("click")!({ point: { x: 1, y: 1 }, lngLat: { lng: 121, lat: 25 } });
    expect(h.select).toHaveBeenCalledWith(null, [121, 25]);
  });
});
