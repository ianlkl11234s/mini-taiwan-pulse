import { describe, expect, it } from "vitest";
import type { Map as MapboxMap, MapboxGeoJSONFeature, Point } from "mapbox-gl";
import { gisHitCandidates } from "../gisClickQuery";

// 植被擾動塊小又密：±5px 容錯框同時框到鄰塊，且 Mapbox 把鄰塊排在前面（實測點 20.88 公頃那塊跳出 0.18 公頃那塊）
const feature = (id: string, layer: string) => ({ properties: { event_id: id }, layer: { id: layer, type: "fill" } }) as unknown as MapboxGeoJSONFeature;

function fakeMap(prefix: string, exactHit: boolean): MapboxMap {
  const ids = new Set([`${prefix}-fill`, `${prefix}-outline`]);
  return {
    getLayer: (id: string) => (ids.has(id) ? { id, type: id.endsWith("-fill") ? "fill" : "line" } : undefined),
    getStyle: () => ({ layers: [] }),
    getZoom: () => 12.6,
    getPaintProperty: () => undefined,
    queryRenderedFeatures: (geometry: unknown, options: { layers: string[] }) => {
      const isBox = Array.isArray(geometry);
      const fill = options.layers.find((id) => id.endsWith("-fill"));
      if (!fill) return [];
      if (isBox) return [feature("鄰塊", fill), feature("點到的塊", fill)];
      return exactHit ? [feature("點到的塊", fill)] : [];
    },
  } as unknown as MapboxMap;
}

const point = { x: 400, y: 300 } as Point;

describe.each(["opera-dist-events", "opera-dist-quake"])("%s 點擊取塊", (prefix) => {
  it("點擊點落在塊內：取那一塊，不取容錯框裡排前面的鄰塊", () => {
    const hit = gisHitCandidates(fakeMap(prefix, true), point).next().value;
    expect(hit?.features[0]?.properties?.event_id).toBe("點到的塊");
  });

  it("點在塊與塊之間的空隙：退回容錯框，小塊仍點得到", () => {
    const hit = gisHitCandidates(fakeMap(prefix, false), point).next().value;
    expect(hit?.features.length).toBe(2);
  });
});
