/** 點選資訊不直接露出上游代碼（2027-01-02 正式站目視：路殺「bird」、路側設施「cms」、法院「official_scrape」）。 */
import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PANEL_REGISTRY, type PanelProps } from "../registry";
import { popupSourceMode } from "../../../data/layerSourceInfo";
import { FREEWAY_ROADKILL_GROUP_OPTIONS, FREEWAY_ROADSIDE_KIND_OPTIONS, NAMR_BUOY_KIND_OPTIONS, NAMR_BUOY_STATUS_LABELS } from "../../../data/atlasLayerTypes";

const text = (layerType: string, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement((PANEL_REGISTRY as Record<string, FunctionComponent<PanelProps>>)[layerType]!, { props })).replace(/<[^>]+>/g, "|");

describe("中文介面顯示分類名稱，不顯示代碼", () => {
  it.each([
    ...FREEWAY_ROADKILL_GROUP_OPTIONS.map((o) => ["freewayRoadkill", "species_group", o.value, o.label]),
    ...FREEWAY_ROADSIDE_KIND_OPTIONS.map((o) => ["freewayRoadsideDevices", "kind", o.value, o.label]),
    ...NAMR_BUOY_KIND_OPTIONS.map((o) => ["namrBuoys", "buoy_kind", o.value, o.label]),
    ...Object.entries(NAMR_BUOY_STATUS_LABELS).map(([code, label]) => ["namrBuoys", "status", code, label]),
  ])("%s %s=%s", (layerType, field, code, label) => {
    const out = text(layerType!, { [field!]: code });
    expect(out).toContain(label);
    expect(out).not.toContain(`|${code}|`);
  });

  it("司法治安圖層的來源在圖層側，點選資訊不把 source 代碼當機關名", () => {
    for (const layerType of ["accidentTaipei", "antiCorruptionOffice", "coastGuardStation", "correctionalFacility", "court",
      "investigationBureau", "prosecutorsOffice", "theftTaoyuan", "trafficAccidentYearly", "womenChildWarning"]) {
      expect(popupSourceMode(layerType), layerType).toBe("none");
    }
  });
});
