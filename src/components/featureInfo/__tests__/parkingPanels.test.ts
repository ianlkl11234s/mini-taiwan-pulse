import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
// @ts-expect-error — style-spec CJS entry has no exported typings; test-only evaluator.
import { expression } from "mapbox-gl/dist/style-spec/index.cjs";
import { describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock("../../../lib/supabase", () => ({ supabase: { rpc: async () => ({ data: rpc.rows, error: null }) } }));
vi.mock("../../../lib/cachedRpc", () => ({ cachedRpc: async () => ({ data: rpc.rows, error: null }) }));

import { AVAILABILITY_NULL_COLOR, availabilityColorExpr, fetchParkingLotsDay, fetchParkingLotsFC, fetchParkingSegmentsFC, invalidateParkingLots, invalidateParkingSegments, isDeclaredNotParking, normalizeParkingCounts, parkingAvailabilityColor } from "../../../data/parkingLoader";
import { ParkingOffstreetPanel, ParkingOnstreetPanel } from "../parkingPanels";

// 來源的填充值與錯誤值不當正常值顯示（pulse-board #415）；例子取自 2027-01-02 實際資料
const counts = (total_spaces: number | null, available_spaces: number | null, availability_rate: number | null = null) => normalizeParkingCounts({ total_spaces, available_spaces, availability_rate });
const text = (panel: typeof ParkingOffstreetPanel, props: object) =>
  renderToStaticMarkup(createElement(panel, { props: { source_category: "city", ...props } })).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
const lot = (total: number | null, available: number | null, rate: number | null = null) => text(ParkingOffstreetPanel, counts(total, available, rate));

describe("停車場車位數", () => {
  it("正常值照常顯示，滿位的 0 是真的 0", () => {
    expect(lot(40, 10, 0.25)).toMatch(/總車位\|40\|剩餘空位\|10\|空位率\|25%/);
    expect(lot(40, 0, 0)).toMatch(/剩餘空位\|0\|空位率\|0%/);
  });

  it("總車位 0 但有剩餘：總車位寫來源未提供、剩餘照來源，不說沒有即時資料", () => {
    const html = lot(0, 28);
    expect(html).toMatch(/總車位\|來源未提供\|剩餘空位\|28\|/);
    expect(html).not.toMatch(/無即時空位/);
  });

  it("總車位與剩餘都是 0：當成來源沒填，不寫 0", () => {
    expect(lot(0, 0)).toMatch(/總車位\|來源未提供\|⚠️ 來源沒給總車位/);
    expect(lot(0, 0)).not.toContain("剩餘空位");
  });

  it("剩餘 -1 是來源的「無即時資料」代號，其他負數是來源異常", () => {
    expect(lot(22, -1)).toMatch(/總車位\|22\|⚠️ 此場無即時空位資料/);
    const html = lot(1234, -31, -0.03);
    expect(html).toMatch(/總車位\|1,234\|剩餘空位\|來源數值異常/);
    expect(html).not.toMatch(/31|無即時|空位率/);
    expect(text(ParkingOnstreetPanel, { segment_name: "安和路1段B", ...counts(17, -6) })).toContain("來源數值異常");
  });

  it("台北路邊有空位就照常顯示，來源該時間沒給才說明（pulse-board #419）", () => {
    const taipei = (total: number, available: number, rate: number | null) => text(ParkingOnstreetPanel, { city: "Taipei", segment_name: "北安路400巷1弄", ...counts(total, available, rate) });
    expect(taipei(15, 7, 0.467)).toMatch(/總車格\|15\|剩餘空位\|7\|空位率\|47%/);
    expect(taipei(1, -1, null)).toMatch(/總車格\|1\|⚠️ 來源在這個時間沒有提供空位資料/);
  });

  it("剩餘比總車位多：兩個原始數字都留，不算空位率", () => {
    const html = lot(8, 999, 124.875);
    expect(html).toMatch(/總車位\|8\|剩餘空位\|999\|⚠️ 來源的剩餘數比總數還多/);
    expect(html).not.toMatch(/%/);
  });

  it("異常值不進顏色分級", () => {
    for (const c of [counts(0, 28, 0.5), counts(1234, -31, -0.03), counts(8, 999, 124.875), counts(22, -1, -0.05)]) {
      expect(c.availability_rate).toBeNull();
      expect(parkingAvailabilityColor(c.availability_rate)).toBe(AVAILABILITY_NULL_COLOR);
    }
  });

  it("地圖上色：沒有空位率畫中性灰，不可變成滿位的紅", () => {
    const parsed = expression.createExpression(availabilityColorExpr(), { type: "color", "property-type": "data-driven", expression: { interpolated: true, parameters: ["zoom", "feature"] } });
    if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
    const paint = (availability_rate: unknown) => String(parsed.value.evaluate({ zoom: 12 }, { type: 1, properties: { availability_rate } }));
    const gray = paint(-1);
    expect(paint(null)).toBe(gray);
    expect(paint(undefined)).toBe(gray);
    expect(paint(0)).not.toBe(gray);
    expect(paint(1)).not.toBe(paint(0));
  });

  it("載入時就整理好，並移出來源註明「(非停車場)」的充電站", async () => {
    const base = { car_park_uid: "A", source_category: "city", lon: 121, lat: 24, timeline: "-".repeat(96) };
    rpc.rows = [
      { ...base, car_park_name: "行一大客車平面停車場", total_spaces: 0, available_spaces: 28, availability_rate: null },
      { ...base, car_park_name: "烏日區-電動車充電站(非停車場)-7-11成功嶺門市", total_spaces: 0, available_spaces: 0, availability_rate: null },
    ];
    invalidateParkingLots();
    expect((await fetchParkingLotsFC()).features.map((f) => f.properties)).toEqual([expect.objectContaining({ total_spaces: null, available_spaces: 28, count_issue: null })]);
    const day = await fetchParkingLotsDay("2027-01-02");
    expect(day.fc.features.map((f) => f.properties!.total_spaces)).toEqual([null]);
    expect(day.timelines).toHaveLength(1);

    rpc.rows = [{ segment_id: "30470B0", city: "Taipei", lon: 121, lat: 25, total_spaces: 17, available_spaces: -6, availability_rate: null }];
    invalidateParkingSegments();
    expect((await fetchParkingSegmentsFC()).features[0]!.properties).toMatchObject({ available_spaces: null, count_issue: "negative" });
    expect(isDeclaredNotParking("某某停車場(附電動車充電站)")).toBe(false);
  });
});
