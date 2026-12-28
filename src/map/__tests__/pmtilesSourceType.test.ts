import { describe, expect, it } from "vitest";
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
