import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LargeLandslideSitesPanel } from "../largeLandslidePanels";
import { LargeLandslideSitesLegend } from "../../legend/largeLandslideLegends";
import { LARGE_LANDSLIDE_RECOVERY_CLASSES, largeLandslideRadiusExpr, largeLandslideRecoveryColorExpr } from "../../../data/largeLandslideSitesTypes";

const render = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(LargeLandslideSitesPanel, { props }));

const SITE_155 = {
  site_id: 155, first_event: "0604豪雨、0809豪雨、聖帕颱風、韋帕颱風、柯羅莎颱風、米塔颱風", first_year: 2007,
  before_date: "2007-07-20", after_date: "2008-07-02", county: "花蓮縣", town: "萬榮鄉",
  area_first_ha: 11.2, area_max_ha: 718.8, n_later: 2, later_events: "2008 卡玫基颱風 ; 2009 莫拉克颱風",
  elev_m: 1244, slope_deg: 37, ri: -0.085, ri_class: "bare",
  area_note: "最大一筆記錄範圍沿溪谷拉長，面積含大片堆積與河道，不等於單一崩塌面積；官方公告約 500 公頃",
};

describe("大型崩塌地點 popup", () => {
  it("數字、日期標明影像日期、再被記錄事件收合，負的 RI 顯示 0% 而非負數", () => {
    const html = render(SITE_155);
    expect(html).toContain("花蓮縣萬榮鄉");
    expect(html).toContain("仍大多裸露");
    expect(html).toContain("周邊森林的 0%");
    expect(html).not.toContain("-8");
    expect(html).toContain("影像日期（非發生日）");
    expect(html).toContain("2007-07-20 至 2008-07-02");
    expect(html).toContain("718.8 公頃");
    expect(html).toContain("不等於單一崩塌面積");
    expect(html).toContain("之後被記錄的事件（2）");
    expect(html).toContain("2009 莫拉克颱風");
  });

  it("缺值不寫 0：沒有高程、坡度、RI、恢復分數、低坡度旗標時整列不出現", () => {
    const html = render({ site_id: 1, first_event: "x豪雨", first_year: 2004, county: "桃園市", town: "復興區", area_first_ha: 12.6, area_max_ha: 12.6, n_later: 0 });
    expect(html).toContain("無資料");
    expect(html).not.toContain("高程");
    expect(html).not.toContain("坡度");
    expect(html).not.toContain("事件後回補（2015 後事件）");
    expect(html).not.toContain("河道或堆積區");
    expect(html).not.toContain("之後被記錄的事件（");
  });

  it("有恢復分數與低坡度旗標才顯示；不露出內部欄位名", () => {
    const html = render({ ...SITE_155, ri: 0.5, ri_class: "partial", rec_score: 0.38, low_slope: true, ri_weak: true });
    expect(html).toContain("事件後回補（2015 後事件）");
    expect(html).toContain("38%");
    expect(html).toContain("坡度低，可能是河道或堆積區");
    expect(html).toContain("僅供參考");
    for (const internal of ["ri_class", "rec_score", "area_max_ha", "low_slope", "n_later"]) expect(html).not.toContain(internal);
  });
});

describe("大型崩塌地點 圖例與樣式", () => {
  it("圖例列四級恢復程度加無資料，並說明點大小", () => {
    const html = renderToStaticMarkup(createElement(LargeLandslideSitesLegend));
    for (const c of LARGE_LANDSLIDE_RECOVERY_CLASSES) expect(html).toContain(c.label);
    expect(html).toContain("記錄到的最大面積");
  });

  it("顏色運算式涵蓋四級與缺值預設色；半徑隨最大面積分四級並乘大小比例", () => {
    const color = largeLandslideRecoveryColorExpr();
    expect(color.slice(0, 2)).toEqual(["match", ["get", "ri_class"]]);
    expect(color).toContain("forest");
    expect(color[color.length - 1]).toBe("#94a3b8");
    expect(largeLandslideRadiusExpr(1)).toEqual(["step", ["to-number", ["get", "area_max_ha"], 10], 4, 20, 5.5, 50, 7.5, 100, 10]);
    expect(largeLandslideRadiusExpr(2)).toEqual(["step", ["to-number", ["get", "area_max_ha"], 10], 8, 20, 11, 50, 15, 100, 20]);
  });
});
