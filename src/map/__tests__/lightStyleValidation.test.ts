import { describe, expect, it, vi } from "vitest";
import { addAllOverlays, withLightStyleValidation, type OverlayMap } from "../overlayManager";
import type { LayerVisibility, OverlayConfig } from "../../types";

const overlay = (id: string): OverlayConfig => ({
  id, sourceUrl: "./geo/_empty.geojson", sourceId: `src-${id}`, dynamicData: true,
  layers: [{ suffix: "fill", type: "fill", paint: () => ({}) }],
} as unknown as OverlayConfig);

/** 仿 mapbox-gl：map.addLayer 每次都用 style.serialize() 的結果驗證，來源不存在就不加、只記錯誤 */
class FakeStyle {
  stylesheet = { version: 8, glyphs: "g", sprite: "s", imports: undefined };
  sources: Record<string, { serialize(): unknown }> = {};
  layers: { id: string }[] = [];
  full = vi.fn();
  serialize() { this.full(); return { ...this.stylesheet, sources: this.sources, layers: this.layers }; }
  getOwnSource(id: string) { return this.sources[id]; }
}
function fakeMap(style = new FakeStyle()) {
  const seen: { glyphs?: string; hasSource: boolean }[] = [];
  const map = {
    style,
    getSource: (id: string) => style.getOwnSource(id),
    addSource: (id: string, s: { type: string }) => { style.serialize(); style.sources[id] = { serialize: () => s }; },
    getLayer: (id: string) => style.layers.find((l) => l.id === id),
    addLayer: (l: { id: string; source: string }) => {
      const st = style.serialize() as { glyphs?: string; sources: Record<string, unknown> };
      seen.push({ glyphs: st.glyphs, hasSource: !!st.sources[l.source] });
      if (st.sources[l.source]) style.layers.push(l);
    },
    getLayoutProperty: () => undefined, setLayoutProperty: () => {}, setPaintProperty: () => {}, removeLayer: () => {}, removeSource: () => {},
  };
  return { map: map as unknown as OverlayMap, style, seen };
}

describe("開站批次加圖層：驗證照做，但不重複序列化整份樣式", () => {
  it("整批期間完整序列化 0 次；每層驗證仍看得到自己的 source 與 glyphs", () => {
    const { map, style, seen } = fakeMap();
    addAllOverlays(map, ["a", "b", "c"].map(overlay), true, {} as LayerVisibility);
    expect(style.full).not.toHaveBeenCalled();
    expect(style.layers).toHaveLength(3);
    expect(seen).toEqual(Array(3).fill({ glyphs: "g", hasSource: true }));
  });

  it("結束後還原，丟例外也還原", () => {
    const { map, style } = fakeMap();
    withLightStyleValidation(map, () => {});
    expect(() => withLightStyleValidation(map, () => { throw new Error("x"); })).toThrow("x");
    expect(style.serialize()).toMatchObject({ layers: [] });
    expect(style.full).toHaveBeenCalledTimes(1);
  });

  it("還原成原本那個方法，不是刪掉（刪除會讓 V8 把整個 style 物件切到慢速模式；巢狀呼叫也要還原到外層）", () => {
    const { map, style } = fakeMap();
    const outer = vi.fn(() => ({ ...style.stylesheet, sources: {}, layers: [] }));
    style.serialize = outer as unknown as FakeStyle["serialize"];
    withLightStyleValidation(map, () => {});
    expect(style.serialize).toBe(outer);
  });

  it("來源不存在：和原本一樣驗得出來", () => {
    const { map } = fakeMap();
    withLightStyleValidation(map, () => { map.addLayer({ id: "bad", type: "fill", source: "nope" }); });
    expect(map.getLayer("bad")).toBeUndefined();
  });

  it("沒有這些內部方法的引擎：直接執行", () => {
    const fn = vi.fn();
    withLightStyleValidation({} as OverlayMap, fn);
    withLightStyleValidation({ style: { serialize: () => ({}) } } as unknown as OverlayMap, fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
