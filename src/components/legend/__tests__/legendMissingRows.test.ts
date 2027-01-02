/** 地圖有畫的東西圖例要寫（2027-01-02 正式站目視）：廢棄物四類原本沒有圖例；預設畫點的密集圖層拉遠畫熱區，要有密度色階（LG-8）。 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST } from "../../../data/layerManifest";
import { legendKeys } from "../../../data/legendGroups";
import { REP_POINT_LAYERS, repPointDense } from "../../../data/repPointLayers";
import { WASTE_FACILITY_COLORS } from "../../../data/wasteFacilityColors";
import { WASTE_FACILITY_LABELS } from "../../../data/wasteLoader";
import type { LayerVisibility } from "../../../types";
import { LEGEND_REGISTRY } from "../../LegendPanel";
import { WasteFacilityLegend } from "../environmentWeatherLegends";

const only = (...keys: string[]) =>
  Object.fromEntries(Object.keys(LAYER_MANIFEST).map((k) => [k, keys.includes(k)])) as unknown as LayerVisibility;
const i18n = { t: (k: string) => k, active: "zh-TW" };

describe("圖例不漏寫地圖上有的內容", () => {
  it.each([
    ["wfRecycling", "recycling_plant"], ["wfScrapYard", "scrap_yard"], ["wfMonitoring", "monitoring_well"], ["wfOther", "other"],
    ["wfIncinerator", "incinerator"], ["wfMedical", "medical_waste"],
  ])("廢棄物 %s", (key, type) => {
    expect(legendKeys("wfIncinerator")).toContain(key);
    const html = renderToStaticMarkup(createElement(WasteFacilityLegend, { visibility: only(key) }));
    expect(html).toContain(WASTE_FACILITY_LABELS[type]);
    expect(html).toContain(WASTE_FACILITY_COLORS[type]);
    expect(html.includes("立體效果")).toBe(key === "wfIncinerator" || key === "wfMedical");
  });

  it("台灣預設畫點、拉遠畫熱區的圖層都有密度色階", () => {
    const keys = [...new Set(REP_POINT_LAYERS.filter((l) => repPointDense(l) && l.family === "registry" && l.def === "point").map((l) => l.key))];
    expect(keys.length).toBeGreaterThan(5);
    const missing = keys.filter((key) => {
      const entry = LEGEND_REGISTRY.find((e) => legendKeys(e.id).includes(key as keyof LayerVisibility));
      const html = entry && renderToStaticMarkup(createElement("div", null,
        entry.render({ visibility: only(key), overlayParams: {}, isDark: true, i18n } as never)));
      return !html?.includes("gradient(");
    });
    // operaDistEvents 的圖例以文字說明縮小時的畫法
    expect(missing).toEqual(["operaDistEvents"]);
  });
});
