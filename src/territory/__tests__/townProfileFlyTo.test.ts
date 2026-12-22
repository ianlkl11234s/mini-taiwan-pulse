import { describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import { flyToTown } from "../townProfileHexLayer";

// Codex review #1478/#1481 comment 4913912230：fitZoom 以正北俯視算，easeTo 必須同時歸零 bearing／pitch
describe("flyToTown", () => {
  it("easeTo 帶 bearing:0、pitch:0", () => {
    const easeTo = vi.fn();
    const map = { getContainer: () => ({ clientWidth: 1200, clientHeight: 800 }), easeTo } as unknown as MapboxMap;
    flyToTown(map, [121.4, 25.0, 121.6, 25.2], { top: 0, bottom: 0, left: 300, right: 400 });
    expect(easeTo).toHaveBeenCalledWith(expect.objectContaining({ bearing: 0, pitch: 0 }));
  });
});
