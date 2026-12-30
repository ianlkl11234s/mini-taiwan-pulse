import { describe, expect, it, vi } from "vitest";
import { capHeaderMaxzoom, CappedPmTilesSource } from "../pmtilesSourceType";

const HEADER = { minZoom: 4, maxZoom: 12, minLon: -1, minLat: -1, maxLon: 1, maxLat: 1, tileType: 1 };

async function loadWith(maxzoom: number | undefined) {
  const Source = CappedPmTilesSource as unknown as new (...args: unknown[]) => Record<string, any>;
  const source = new Source("s", { type: "pmtile-source", url: "https://example.test/a.pmtiles", maxzoom }, {}, undefined);
  source._instance = { getHeader: async () => ({ ...HEADER }), getMetadata: async () => ({ maxzoom: "12" }) };
  await source.load();
  return source;
}

describe("PMTiles 來源的 maxzoom", () => {
  it("呼叫端給較小值：不被檔頭蓋掉，tileBounds 一致", async () => {
    const source = await loadWith(10);
    expect(source.maxzoom).toBe(10);
    expect(source.tileBounds.maxzoom).toBe(10);
    expect(source.header.maxZoom).toBe(10);
  });

  it.each([undefined, 12, 15])("呼叫端給 %s：用檔頭值", async (maxzoom) => {
    const source = await loadWith(maxzoom);
    expect(source.maxzoom).toBe(12);
    expect(source.tileBounds.maxzoom).toBe(12);
  });

  it("比檔頭 minZoom 還小的值不採用", () => {
    expect(capHeaderMaxzoom(HEADER, 2)).toBe(HEADER);
  });
});

describe("PMTiles 來源延後讀檔頭（deferHeader）", () => {
  const TILE = { canonical: { z: 5, x: 16, y: 15 } };
  function deferred(getHeader: () => Promise<unknown>) {
    const Source = CappedPmTilesSource as unknown as new (...args: unknown[]) => Record<string, any>;
    const source = new Source("s", { type: "pmtile-source", url: "https://example.test/a.pmtiles", deferHeader: true }, {}, undefined);
    const spy = vi.fn(getHeader);
    source._instance = { getHeader: spy, getMetadata: async () => ({}) };
    const events: string[] = [];
    source.on("data", (e: { sourceDataType: string }) => events.push(e.sourceDataType));
    source.on("error", () => events.push("error"));
    return { source, spy, events };
  }

  it("建立時不讀檔頭，但回報已載入，map 才會 idle", async () => {
    const { source, spy, events } = deferred(async () => ({ ...HEADER }));
    await source.load();
    expect(spy).not.toHaveBeenCalled();
    expect(source._loaded).toBe(true);
    expect(events).toEqual(["metadata"]);
  });

  it("第一次要圖磚才讀、只讀一次，讀完發 content 事件並開始給圖磚", async () => {
    const { source, spy, events } = deferred(async () => ({ ...HEADER }));
    await source.load();
    expect(source.hasTile(TILE)).toBe(false);
    expect(source.hasTile(TILE)).toBe(false);
    expect(source._loaded).toBe(false);
    await vi.waitFor(() => expect(events).toContain("content"));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(source._loaded).toBe(true);
    expect(source.maxzoom).toBe(12);
    expect(source.hasTile(TILE)).toBe(true);
  });

  it("檔頭讀取失敗：報錯，不再要圖磚", async () => {
    const { source, spy, events } = deferred(async () => { throw new Error("404"); });
    await source.load();
    source.hasTile(TILE);
    await vi.waitFor(() => expect(events).toContain("error"));
    expect(source.hasTile(TILE)).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
