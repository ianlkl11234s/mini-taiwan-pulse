import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { GlobalEventsLegend } from "../hazardLegends";
import { globalEventsViewStore } from "../../../state/globalEventsViewStore";

const base = { entries: [], message: null, windowLabel: "2026-01", noiseHidden: 0 } as const;
const render = () => renderToStaticMarkup(createElement(GlobalEventsLegend));

afterEach(() => globalEventsViewStore.set({ ...base, status: "idle", windowLabel: "最近七天" }));

describe("全球事件圖例件數（缺資料不當 0）", () => {
  it("月份檔缺漏（unavailable）不顯示件數，只顯示原因", () => {
    globalEventsViewStore.set({ ...base, status: "unavailable", message: "該月尚無資料" });
    const html = render();
    expect(html).toContain("該月尚無資料");
    expect(html).not.toContain("地圖上 0 件");
  });

  it("載入失敗（error）不顯示件數", () => {
    globalEventsViewStore.set({ ...base, status: "error", message: "每月回看載入失敗：x" });
    const html = render();
    expect(html).toContain("每月回看載入失敗");
    expect(html).not.toContain("地圖上 0 件");
  });

  it("成功載入但確實沒事件（ready）仍顯示 0 件", () => {
    globalEventsViewStore.set({ ...base, status: "ready" });
    expect(render()).toContain("地圖上 0 件");
  });
});
