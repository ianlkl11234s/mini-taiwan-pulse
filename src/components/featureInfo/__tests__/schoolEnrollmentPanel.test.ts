import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SCHOOL_YEARS } from "../../../data/schoolEnrollmentTypes";

const overlay = vi.hoisted(() => ({ schoolEnrollmentYearIdx: 0 }));
vi.mock("../../../layers/layerParamsAccess", () => ({ useKeyOverlayParams: () => overlay }));

import { SchoolEnrollmentPanel } from "../schoolEnrollmentPanels";

const render = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(SchoolEnrollmentPanel, { props }));
/** ib114 與 ib110 故意給不同級距：ib114=1（未滿 10%）、ib110=4（60% 以上）。 */
const school = { name: "測試國小", level: "elementary", n114: 100, n110: 120, ib114: 1, ib110: 4 };

describe("學校學生數資訊卡：原住民占比級距跟學年選單", () => {
  beforeEach(() => { overlay.schoolEnrollmentYearIdx = 0; });
  it("預設 114 學年讀 ib114", () => {
    const html = render(school);
    expect(html).toContain("未滿 10%");
    expect(html).not.toContain("60% 以上");
  });
  it("選 110 學年讀 ib110，並標明學年", () => {
    overlay.schoolEnrollmentYearIdx = SCHOOL_YEARS.indexOf(110);
    const html = render(school);
    expect(html).toContain("60% 以上");
    expect(html).not.toContain("未滿 10%");
    expect(html).toContain("民國 110");
  });
  it("選的學年沒有 ib 欄位時顯示無資料級距，不借用 ib114", () => {
    overlay.schoolEnrollmentYearIdx = SCHOOL_YEARS.indexOf(110);
    const html = render({ ...school, ib110: undefined });
    expect(html).not.toContain("未滿 10%");
  });
});
