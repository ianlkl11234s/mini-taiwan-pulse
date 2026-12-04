import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { RoadExcavationLegend } from "../roadExcavationLegends";
import { RoadExcavationPanel } from "../../featureInfo/roadExcavationPanels";
import { parseExcavationDay, setRoadExcavationMeta } from "../../../data/roadExcavationLoader";

afterEach(() => setRoadExcavationMeta(null));

function metaOf(extra: Record<string, unknown>) {
  return parseExcavationDay("2026-12-02", { meta: { date: "2026-12-02", sources: [], ...extra }, features: [] }).meta;
}

describe("道路挖掘施工圖例", () => {
  it("沒有 meta 時仍有類別、狀態與涵蓋說明", () => {
    const html = renderToStaticMarkup(createElement(RoadExcavationLegend));
    expect(html).toContain("電力");
    expect(html).toContain("未提供");
    expect(html).toContain("尚未開工");
    expect(html).toContain("桃園、臺南、嘉義市等縣市的市區道路未涵蓋");
    expect(html).toContain("最長回看 7 天");
  });
  it("截斷與超範圍提示", () => {
    setRoadExcavationMeta({ date: "2026-12-02", outOfRange: false, error: false, meta: metaOf({ truncated: true }) });
    expect(renderToStaticMarkup(createElement(RoadExcavationLegend))).toContain("資料已截斷");
    setRoadExcavationMeta({ date: "2026-11-01", outOfRange: true, error: false, meta: metaOf({ out_of_range: true }) });
    expect(renderToStaticMarkup(createElement(RoadExcavationLegend))).toContain("道路挖掘只能回看 7 天");
  });
  it("不健康單位寫「資料停在 HH:mm」，公路局寫更新日", () => {
    const meta = metaOf({
      sources: [
        { fetch_unit: "ntpc", src: "ntpc", healthy: false, last_ok_at: "2026-12-02T01:30:00+00:00" },
        { fetch_unit: "thb:基隆市", src: "thb", healthy: true, last_ok_at: "2026-12-02T04:00:00+00:00", source_last_modified: "2026-11-29T11:01:56+00:00" },
      ],
    });
    setRoadExcavationMeta({ date: "2026-12-02", outOfRange: false, error: false, meta });
    const html = renderToStaticMarkup(createElement(RoadExcavationLegend));
    expect(html).toContain("新北市 資料停在 09:30");
    expect(html).toContain("公路局資料更新於 11/29");
  });
});

describe("道路挖掘施工 popup", () => {
  const props = {
    id: 1, src: "ntpc", county: "新北市", district: "板橋區", status: "working", pipe_group: "power", pipe_raw: "電力管線",
    location: "文化路一段 100 號", purpose: "管線汰換", applicant: "台灣電力公司", contractor: "某某工程行",
    approved_start: "2026-11-30", approved_end: "2026-12-01", past_end: "Y", hours: "22:00-05:00",
    length_m: 20, width_m: 2, permit_no: "A-123", t0: Date.parse("2026-12-02T01:00:00Z"), t1: null,
    // 白名單之外的欄位（防呆：就算資料夾帶也不顯示）
    contact_name: "王大明", contact_phone: "0912-345-678",
  };
  it("顯示規格欄位，核准訖日已過時中性標示", () => {
    const html = renderToStaticMarkup(createElement(RoadExcavationPanel, { props }));
    for (const s of ["文化路一段 100 號", "今日施工中", "電力管線", "管線汰換", "台灣電力公司", "某某工程行", "2026-11-30 ～ 2026-12-01", "核准訖日已過，來源仍列今日施工", "22:00-05:00", "A-123", "新北市政府工務局", "2026-12-02 09:00"]) {
      expect(html).toContain(s);
    }
    expect(html).not.toContain("逾期");
  });
  it("不顯示任何人名電話", () => {
    const html = renderToStaticMarkup(createElement(RoadExcavationPanel, { props }));
    expect(html).not.toContain("王大明");
    expect(html).not.toContain("0912");
  });
  it("缺值不補：沒有核准期間就不顯示該列；標題退回路線＋樁號", () => {
    const html = renderToStaticMarkup(createElement(RoadExcavationPanel, { props: { src: "thb", status: "permitted", pipe_group: "unknown", road: "台1線", mileage: "10K+200", t0: 1_795_000_000_000 } }));
    expect(html).toContain("台1線 10K+200");
    expect(html).not.toContain(">核准期間<");
    expect(html).toContain("未提供");
    expect(html).toContain("交通部公路局");
  });
});
