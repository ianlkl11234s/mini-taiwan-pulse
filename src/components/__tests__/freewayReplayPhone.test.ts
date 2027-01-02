import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FREEWAY_CMS_DAY_SCHEMA, decodeFreewayCmsDay } from "../../data/freewayCmsReplayTypes";

// 長期時間條與沿線走廊只掛在桌機版面：手機不能留下按了沒反應的按鈕，也不能叫人去用不存在的時間條
vi.mock("../../state/localeStore", () => ({ useLocale: () => ({ t: (k: string) => k }) }));
const phone = { isMobile: false };
vi.mock("../../hooks/useIsMobile", () => ({ useIsMobile: () => ({ isMobile: phone.isMobile, isLandscape: false }) }));

const { FreewayCmsReplayPanel } = await import("../featureInfo/freewayCmsReplayPanels");
const { FreewayCmsReplayLegend } = await import("../legend/freewayCmsReplayLegends");
const { setFreewayCmsState } = await import("../../data/freewayCmsReplayStore");

const day = decodeFreewayCmsDay({
  schema: FREEWAY_CMS_DAY_SCHEMA, date: "2026-12-02", slot_minutes: 10, slots: 144, slot_src: Array.from({ length: 144 }, () => "0000"),
  boards: [{ id: "A", lon: 121, lat: 25, road: "國道1號", dir: "S", mile: "1K", mile_km: 1 }], texts: [["x", "7", "35"]],
  grid: [Array.from({ length: 144 }, () => 0)], status: {},
  slot_counts: { "7": [], "1": [], "6": [], other: [], blank: [], abnormal: [], absent: [] },
} as never);

describe("國道看板文字回放：手機與桌機的操作提示", () => {
  afterEach(() => { phone.isMobile = false; setFreewayCmsState({ status: { state: "idle" }, day: null }); });

  it.each([
    [false, "legend.freewayCms.useTimebar", true],
    [true, "longTerm.phoneLatestOnly", false],
  ])("手機=%s → 圖例提示 %s、沿線看板按鈕 %s", (isMobile, hint, hasButton) => {
    phone.isMobile = isMobile;
    setFreewayCmsState({ status: { state: "ready", date: day.date }, day });
    expect(renderToStaticMarkup(createElement(FreewayCmsReplayLegend))).toContain(hint);
    const popup = renderToStaticMarkup(createElement(FreewayCmsReplayPanel, { props: { id: "A" } }));
    expect(popup).toContain("國道1號");
    expect(popup.includes("popup.freewayCms.corridor")).toBe(hasButton);
  });
});
