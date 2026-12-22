import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { SportsEventRoutePanel, SportsEventVenuePanel, parseSourceUrls } from "../sportsEventPanels";
import { setSportsEventsSummary } from "../../../data/sportsEventsLoader";

const act = (id: string) => ({
  activity_id: id, title: `賽事${id}`, start_date: "2026-12-20", end_date: null, category: "路跑", subtype: null,
  status: "announced", distances_km: [10], url: null, organizer: null,
});
const clickProps = { venue_id: "V1", name: "河濱", county: "臺北市", kind: "venue", acts: JSON.stringify([act("a1"), act("a2")]) };
/** 「場數」列的數值（標籤與數字分兩個 span） */
const countOf = (html: string) => /場數<\/span><span[^>]*>(\d+)</.exec(html)?.[1];
const summary = (m: Map<string, ReturnType<typeof act>[]>) => ({
  meta: { snapshotDate: "2026-12-16", unlocated: null }, venues: m.size, activities: 0, maxN: 0, actsByVenue: m, mainCategories: new Set<string>(),
});

describe("運動賽事 popup", () => {
  afterEach(() => setSportsEventsSummary(null));

  it("場館清單跟著目前篩選：改篩選後讀新清單，不讀點擊當下的舊清單", () => {
    setSportsEventsSummary(summary(new Map([["V1", [act("a2")]]])));
    const html = renderToStaticMarkup(createElement(SportsEventVenuePanel, { props: clickProps }));
    expect(html).toContain("賽事a2");
    expect(html).not.toContain("賽事a1");
    expect(countOf(html)).toBe("1");
  });

  it("場館被篩光：顯示空狀態與 0 場", () => {
    setSportsEventsSummary(summary(new Map()));
    const html = renderToStaticMarkup(createElement(SportsEventVenuePanel, { props: clickProps }));
    expect(countOf(html)).toBe("0");
    expect(html).toContain("沒有符合的活動");
    expect(html).not.toContain("賽事a1");
  });

  it("圖層尚未回報篩選結果：退回點擊當下的清單", () => {
    const html = renderToStaticMarkup(createElement(SportsEventVenuePanel, { props: clickProps }));
    expect(html).toContain("賽事a1");
    expect(countOf(html)).toBe("2");
  });

  it("路線 popup：有 source_urls 就列連結（只收 http/https）；沒有此欄位時不顯示", () => {
    expect(parseSourceUrls(JSON.stringify(["https://a.example/map", "javascript:alert(1)"]))).toEqual(["https://a.example/map"]);
    expect(parseSourceUrls(undefined)).toEqual([]);
    const withUrls = renderToStaticMarkup(createElement(SportsEventRoutePanel, { props: { title: "路線", source_urls: JSON.stringify(["https://a.example/map"]) } }));
    expect(withUrls).toContain('href="https://a.example/map"');
    expect(withUrls).toContain("a.example");
    const without = renderToStaticMarkup(createElement(SportsEventRoutePanel, { props: { title: "路線" } }));
    expect(without).not.toContain("描線依據</span>");
  });
});
