import { afterEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";

// 圖磚還在載時 map.isStyleLoaded() 是 false；拿它擋「掛六角格」，慢速網路會拖到整張地圖載完才上色（實測晚 3.7 秒）
const h = vi.hoisted(() => ({ cleanups: [] as (() => void)[] }));
vi.mock("react", () => ({
  useEffect: (run: () => void | (() => void)) => { const c = run(); if (typeof c === "function") h.cleanups.push(c); },
  useRef: (initial: unknown) => ({ current: initial }),
  useState: (initial: unknown) => [initial, () => {}],
}));
vi.mock("../../hooks/useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../map/pmtilesSourceType", () => ({ registerPmtilesSourceTypeOnce: () => {} }));
vi.mock("../townProfileCells", () => ({ EMPTY_CELLS: { type: "FeatureCollection", features: [] }, loadTownCells: () => new Promise(() => {}) }));

import { fallbackTransitAttr, useTownProfileHexLayer } from "../townProfileHexLayer";

/** styleReady＝樣式本身好了沒（沒好時 addSource 會丟錯，同 mapbox-gl）；圖磚一直在載，isStyleLoaded 固定 false */
function fakeMap(styleReady: boolean) {
  const s = { styleReady };
  const layers = new Set<string>(), sources = new Set<string>();
  const base: Record<string, unknown> = {
    isStyleLoaded: () => false,
    getStyle: () => ({ layers: [] }),
    getLayer: (id: string) => (layers.has(id) ? {} : undefined),
    getSource: (id: string) => (sources.has(id) ? { setData: () => {} } : undefined),
    addSource: (id: string) => { if (!s.styleReady) throw new Error("Style is not done loading"); sources.add(id); },
    addLayer: (l: { id: string }) => { if (!s.styleReady) throw new Error("Style is not done loading"); layers.add(l.id); },
    hasImage: () => true,
    getContainer: () => ({ clientWidth: 1440, clientHeight: 900 }),
  };
  const map = new Proxy(base, { get: (t, k: string) => t[k] ?? (() => {}) });
  return { map: map as unknown as MapboxMap, layers, s };
}
const mount = (map: MapboxMap) => useTownProfileHexLayer({ current: map }, "dark", {
  code: "10015070", bbox: [121.2, 23.5, 121.6, 23.9], layer: "pop", isDark: true, paintAttr: fallbackTransitAttr(), padding: null,
});

afterEach(() => { h.cleanups.splice(0).forEach((c) => c()); vi.useRealTimers(); });

describe("鄉鎮檔案六角格的掛載時機", () => {
  it("圖磚還在載：立刻掛圖層，不等整張地圖載完", () => {
    const { map, layers } = fakeMap(true);
    mount(map);
    expect(layers.size).toBe(5);
  });

  it("樣式還沒好：不丟錯，好了之後由輪詢補掛", () => {
    vi.useFakeTimers();
    const { map, layers, s } = fakeMap(false);
    mount(map);
    expect(layers.size).toBe(0);
    s.styleReady = true;
    vi.advanceTimersByTime(250);
    expect(layers.size).toBe(5);
  });
});
