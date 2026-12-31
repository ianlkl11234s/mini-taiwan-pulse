import { describe, expect, it } from "vitest";
import type { MapboxGeoJSONFeature } from "mapbox-gl";
import { phCatOf, type PhLayerSpec } from "../intlLayerShared";
import { US_DATA_SPECS } from "../../countries/us/usDataLayers";
import { gisHitProperties } from "../../map/gisClickQuery";
import { registerPhPartIds } from "../intlHitParts";

// Codex review #1246 r4684163586：同一規格裡固定類別的子圖層（油氣井 well、太陽能 solar）不可搶走別的子圖層的 popup 分類
const spec = (key: string) => US_DATA_SPECS.find((s) => s.key === key) as PhLayerSpec<string>;

function clicked(layerId: string, properties: Record<string, unknown>) {
  registerPhPartIds([layerId]);
  const feature = { layer: { id: layerId }, sourceLayer: "x", properties, geometry: { type: "Point", coordinates: [-95, 30] } } as unknown as MapboxGeoJSONFeature;
  return gisHitProperties("usOilGas" as never, feature, [feature], { lng: -95, lat: 30 }).properties;
}

describe("phCatOf 依命中的子圖層分類", () => {
  it("點煉油廠：popup 類別是 refinery，不是油氣井", () => {
    expect(phCatOf(spec("usOilGas"), clicked("us-oil-gas-facilities-circle", { kind: "refinery", name: "Baytown" }))?.id).toBe("refinery");
  });

  it("點外海平台：popup 類別是 platform", () => {
    expect(phCatOf(spec("usOilGas"), clicked("us-oil-gas-facilities-circle", { kind: "platform" }))?.id).toBe("platform");
  });

  it("點油氣井仍是 well", () => {
    expect(phCatOf(spec("usOilGas"), clicked("us-oil-gas-wells-circle", { well_name: "A-1" }))?.id).toBe("well");
  });

  it("點風機：popup 類別是 wind，不是太陽能", () => {
    expect(phCatOf(spec("usRenewables"), clicked("us-wind-turbines-circle", { energy: "wind" }))?.id).toBe("wind");
  });

  it("沒有命中資訊（舊資料）時照舊依序比對", () => {
    expect(phCatOf(spec("usRenewables"), { energy: "solar" })?.id).toBe("solar");
  });
});
