import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FactoryLocationsPanel } from "../businessRegistryPanels";
import { RegionalStatisticsPanel } from "../regionalStatisticsPanel";
import { FactoriesPanel } from "../tourismPanels";
import { UrbanZoningPanel } from "../urbanPanels";

type Panel = (p: { props: Record<string, unknown> }) => ReactElement | null;
const text = (panel: Panel, props: Record<string, unknown>) => renderToStaticMarkup(createElement(panel, { props }));
const TAIPEI_WIC = import.meta.glob<Record<string, string>>("../../../i18n/locales/*/popup.taipeiWic.json", { eager: true, import: "default" });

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
