/** 點選資訊不直接露出上游代碼（2027-01-02 正式站目視：路殺「bird」、路側設施「cms」、法院「official_scrape」、工廠定位精度等）。 */
import { createElement, type FunctionComponent, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FREEWAY_ROADKILL_GROUP_OPTIONS, FREEWAY_ROADSIDE_KIND_OPTIONS, NAMR_BUOY_KIND_OPTIONS, NAMR_BUOY_STATUS_LABELS } from "../../../data/atlasLayerTypes";
import { popupSourceMode } from "../../../data/layerSourceInfo";
import { FactoryLocationsPanel } from "../businessRegistryPanels";
import { PANEL_REGISTRY, type PanelProps } from "../registry";
import { RegionalStatisticsPanel } from "../regionalStatisticsPanel";
import { FactoriesPanel } from "../tourismPanels";
import { UrbanZoningPanel } from "../urbanPanels";

const layerText = (layerType: string, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement((PANEL_REGISTRY as Record<string, FunctionComponent<PanelProps>>)[layerType]!, { props })).replace(/<[^>]+>/g, "|");

type Panel = (p: { props: Record<string, unknown> }) => ReactElement | null;
const text = (panel: Panel, props: Record<string, unknown>) => renderToStaticMarkup(createElement(panel, { props }));
const TAIPEI_WIC = import.meta.glob<Record<string, string>>("../../../i18n/locales/*/popup.taipeiWic.json", { eager: true, import: "default" });

describe("中文介面顯示分類名稱，不顯示代碼", () => {
  it.each([
    ...FREEWAY_ROADKILL_GROUP_OPTIONS.map((o) => ["freewayRoadkill", "species_group", o.value, o.label]),
    ...FREEWAY_ROADSIDE_KIND_OPTIONS.map((o) => ["freewayRoadsideDevices", "kind", o.value, o.label]),
    ...NAMR_BUOY_KIND_OPTIONS.map((o) => ["namrBuoys", "buoy_kind", o.value, o.label]),
    ...Object.entries(NAMR_BUOY_STATUS_LABELS).map(([code, label]) => ["namrBuoys", "status", code, label]),
  ])("%s %s=%s", (layerType, field, code, label) => {
    const out = layerText(layerType!, { [field!]: code });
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

describe("資訊卡不直接顯示資料代碼", () => {
  it("定位精度（工廠登記、觀光工廠）", () => {
    for (const panel of [FactoryLocationsPanel, FactoriesPanel] as Panel[]) {
      for (const [code, label] of [["exact", "門牌精確命中"], ["cached", "官方座標"], ["interpolated", "同路段內插"], ["approximate", "概略位置"]] as const) {
        const html = text(panel, { geocode_precision: code });
        expect(html).toContain(label);
        expect(html).not.toContain(code);
      }
    }
  });

  it("都計分區的計畫層級", () => {
    expect(text(UrbanZoningPanel, { plan_level: "detail" })).toContain("細部計畫");
    expect(text(UrbanZoningPanel, { plan_level: "master" })).toContain("主要計畫");
  });

  it("統計的處理版本：只寫版次，完整代碼留在 title", () => {
    const html = text(RegionalStatisticsPanel as Panel, { method_version: "taipei-traffic-violation-citations-v1" });
    expect(html).toContain("第 1 版");
    expect(html).toContain('title="taipei-traffic-violation-citations-v1"');
    expect(html).not.toContain(">taipei-traffic-violation-citations-v1<");
    expect(text(RegionalStatisticsPanel as Panel, { method_version: "mohw-health-regional-v2-nursing" })).toContain("第 2 版");
    expect(text(RegionalStatisticsPanel as Panel, { method_version: "2026-08" })).toContain("2026-08");
  });

  it("北市水情欄名三語都不帶資料欄名", () => {
    expect(Object.keys(TAIPEI_WIC)).toHaveLength(3);
    for (const [file, dict] of Object.entries(TAIPEI_WIC)) {
      for (const key of ["groundFar", "levelOut", "inner", "outer"]) expect(dict[`popup.taipeiWic.${key}`], `${file} ${key}`).not.toMatch(/_| (inner|outer)$|\((inner|outer)\)/);
    }
  });
});
