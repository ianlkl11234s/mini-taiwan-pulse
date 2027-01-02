/**
 * 用連結開圖層時，資料可能比地圖來源先到：第一次餵料落空，map 就緒後必須補餵，否則圖層開著卻 0 點。
 * 加油站（正式站 v2.86.0 用 ?layers=gasStationCanonical 重現過）與畜牧場走同一種寫法，一起驗。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import type { RefObject } from "react";
import type { LayerVisibility } from "../../types";

vi.mock("react", async () => (await import("./hookHarness")).reactMock);

const point = (id: string): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121, 24] }, properties: { id } }],
});
const gas = vi.hoisted(() => ({ fetchGasStationLayers: vi.fn(), fetchFossilFuelLockedLayers: vi.fn() }));
const livestock = vi.hoisted(() => ({ fetchLivestockFarms: vi.fn(), fetchLivestockSlaughterhouses: vi.fn() }));
vi.mock("../../data/fossilFuelLoader", async (original) => ({ ...(await original<object>()), ...gas }));
vi.mock("../../data/livestockLoader", async (original) => ({ ...(await original<object>()), ...livestock }));

import { createFakeMap, harness } from "./hookHarness";
import { useFossilFuelLayers } from "../useFossilFuelLayers";
import { useLivestockLayers } from "../useLivestockLayers";

const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

describe("資料比地圖來源先到", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { harness.cleanup(); vi.useRealTimers(); });

  it.each([
    {
      name: "加油站", sourceId: "fossil-gas-station-canonical", visibility: { gasStationCanonical: true },
      arrange: () => gas.fetchGasStationLayers.mockResolvedValue({ gasStationCanonical: point("gas") }),
      run: useFossilFuelLayers, expected: point("gas"),
    },
    {
      name: "畜牧場", sourceId: "livestock-farms", visibility: { livestockFarmPig: true },
      arrange: () => livestock.fetchLivestockFarms.mockResolvedValue(point("farm")),
      run: useLivestockLayers, expected: point("farm"),
    },
  ])("$name：map 就緒後補餵", async ({ sourceId, visibility, arrange, run, expected }) => {
    arrange();
    const mapRef = { current: null } as unknown as { current: MapboxMap | null };
    const render = () => {
      harness.begin();
      run({ mapRef: mapRef as RefObject<MapboxMap | null>, visibility: visibility as unknown as LayerVisibility });
    };
    render();
    await flush(); // 資料到了，但 mapRef 還是 null → 這次餵不進去

    const fake = createFakeMap();
    fake.raw.addSource(sourceId);
    mapRef.current = fake.map;
    vi.advanceTimersByTime(250); // useMapReadyTick 的輪詢
    render(); // setTick 觸發的重繪

    expect(fake.raw.getSource(sourceId)!.setData).toHaveBeenLastCalledWith(expected);
  });
});
