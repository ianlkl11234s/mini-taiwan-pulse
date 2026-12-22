import { describe, expect, it } from "vitest";
import { normalizeSportsEvents } from "../sportsEventsLoader";
import { SPORTS_EVENT_CATEGORIES, SPORTS_EVENT_STATUSES, sportsActivityPredicate, sportsMainCategory, sportsRouteFocusFilter, sportsVenueColorExpr, taipeiToday } from "../sportsEventTypes";
import { buildSportsVenueDisplay } from "../../hooks/useSportsEventsLayer";
import { sportsRouteFocusOf } from "../../hooks/useSportsEventRouteHighlight";

const act = (id: string, start: string, category: string, status: string, end: string | null = null) => ({
  activity_id: id, title: id, start_date: start, end_date: end, category, subtype: null, status,
  distances_km: [42.195, 21], url: `https://example.org/${id}`, organizer: null,
});

const raw = {
  type: "FeatureCollection",
  meta: { snapshot_date: "2026-12-16", unlocated_activities: 3 },
  features: [
    { type: "Feature", geometry: { type: "Point", coordinates: [121.5, 25.07] }, properties: {
      venue_id: "V1", name: "河濱公園", county: "臺北市", kind: "venue",
      activities: [act("a1", "2026-03-15", "馬拉松", "finished"), act("a2", "2027-01-20", "路跑", "registration_open"), act("a3", "2026-12-20", "滑板", "weird")],
    } },
    { type: "Feature", geometry: { type: "Point", coordinates: [120.5, 23.5] }, properties: {
      venue_id: "V2", name: "某鄉", county: "嘉義縣", kind: "approximate", coord_suspect: true,
      activities: [act("b1", "2026-12-30", "單車", "announced", "2026-12-31")],
    } },
    { type: "Feature", geometry: null, properties: { venue_id: "V3", activities: [] } },
  ],
};

const mask = (values: readonly string[], on: string[]) => values.reduce((m, v, i) => (on.includes(v) ? m | (1 << i) : m), 0);
const CATS = SPORTS_EVENT_CATEGORIES.map((c) => c.value);
const STATUSES = SPORTS_EVENT_STATUSES.map((s) => s.value);

describe("運動賽事場館", () => {
  const data = normalizeSportsEvents(raw);

  it("正規化：沒有座標的列不收，大概位置與座標待確認照實保留", () => {
    expect(data.venues.map((v) => v.venueId)).toEqual(["V1", "V2"]);
    expect(data.venues[1]).toMatchObject({ approximate: true, coordSuspect: true });
    expect(data.meta).toEqual({ snapshotDate: "2026-12-16", unlocated: 3 });
  });

  it("不篩時場數＝活動數，未知類別／狀態不被篩掉", () => {
    const d = buildSportsVenueDisplay(data.venues, {}, "2026-12-17");
    expect(d.fc.features.map((f) => f.properties?.n)).toEqual([3, 1]);
    expect(d).toMatchObject({ venues: 2, activities: 4, maxN: 3 });
  });

  it("類別篩選：未知類別歸「其他運動」；篩到 0 場的館不上圖", () => {
    const d = buildSportsVenueDisplay(data.venues, { categoryMask: mask(CATS, ["其他運動"]) }, "2026-12-17");
    expect(d.fc.features).toHaveLength(1);
    expect(d.fc.features[0]!.properties).toMatchObject({ venue_id: "V1", n: 1 });
    expect(JSON.parse(String(d.fc.features[0]!.properties!.acts)).map((a: { activity_id: string }) => a.activity_id)).toEqual(["a3"]);
  });

  it("主要類別：取篩選後場次最多的；一樣多＝mixed；單色模式不看類別", () => {
    expect(sportsMainCategory([{ category: "單車" }, { category: "單車" }, { category: "路跑" }])).toBe("單車");
    expect(sportsMainCategory([{ category: "單車" }, { category: "路跑" }])).toBe("mixed");
    expect(sportsMainCategory([{ category: "滑板" }])).toBe("其他運動");
    const all = buildSportsVenueDisplay(data.venues, {}, "2026-12-17");
    expect(all.fc.features.map((f) => f.properties?.main)).toEqual(["mixed", "單車"]);
    const run = buildSportsVenueDisplay(data.venues, { categoryMask: mask(CATS, ["路跑"]) }, "2026-12-17");
    expect([...run.mainCategories]).toEqual(["路跑"]);
    expect(sportsVenueColorExpr(0, true)).toBe("#2d82ff");
    expect(sportsVenueColorExpr(undefined, true)).toEqual(sportsVenueColorExpr(1, true));
    expect(sportsVenueColorExpr(1, true)).toEqual(expect.arrayContaining(["match", "馬拉松", "mixed"]));
  });

  it("狀態篩選：未知狀態歸「未知」", () => {
    const d = buildSportsVenueDisplay(data.venues, { statusMask: mask(STATUSES, ["unknown"]) }, "2026-12-17");
    expect(d.activities).toBe(1);
  });

  it("期間以今天判斷（結束日優先）；月份不分年", () => {
    const today = "2026-12-17";
    const keep = (f: Parameters<typeof sportsActivityPredicate>[0]) => data.venues.flatMap((v) => v.activities).filter(sportsActivityPredicate(f, today)).map((a) => a.activity_id).sort();
    expect(keep({ period: "past" })).toEqual(["a1"]);
    expect(keep({ period: "upcoming" })).toEqual(["a2", "a3", "b1"]);
    expect(keep({ period: "next30" })).toEqual(["a3", "b1"]);
    expect(keep({ monthMask: 1 << 11 })).toEqual(["a3", "b1"]);
    expect(keep({ monthMask: 1 << 0 })).toEqual(["a2"]);
  });

  it("台北日：UTC 16:30 已是隔天", () => {
    expect(taipeiToday(new Date("2026-12-16T16:30:00Z"))).toBe("2026-12-17");
  });

  it("路線高亮：只有點選場館才亮（venue_id，一館多條）；點路線本身、其他圖層不亮", () => {
    expect(sportsRouteFocusOf({ layerType: "sportsEventVenue", properties: { venue_id: "V1" } })).toBe("V1");
    expect(sportsRouteFocusOf({ layerType: "sportsEventRoute", properties: { activity_id: "a1", venue_id: "V1" } })).toBeNull();
    expect(sportsRouteFocusOf({ layerType: "publicToilet", properties: {} })).toBeNull();
    expect(sportsRouteFocusOf(null)).toBeNull();
    expect(sportsRouteFocusFilter("V1")).toEqual(["==", ["get", "venue_id"], "V1"]);
    expect(sportsRouteFocusFilter(null)).toEqual(["==", ["get", "venue_id"], "__none__"]);
  });
});
