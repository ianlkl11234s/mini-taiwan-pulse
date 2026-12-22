import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicGatherings, normalizeGatherings } from "../publicGatheringsLoader";
import {
  GATHERING_CATEGORIES, GATHERING_RADIUS_MAX, gatheringCategoryBucket, gatheringMainCategory,
  gatheringPredicate, gatheringRadius, safeHttpUrl, type GatheringEvent,
} from "../publicGatheringTypes";
import { buildGatheringsDisplay } from "../../hooks/usePublicGatheringsLayer";
import { taipeiToday } from "../sportsEventTypes";

const ev = (more: Partial<GatheringEvent> = {}): GatheringEvent => ({
  id: "e", name: "活動", category: "市集", start: "2026-12-22", end: "2026-12-22",
  status: "announced", crowd: false, organizer: null, sources: [], ...more,
});
const place = (events: GatheringEvent[]) => ({ id: "p", place: "廣場", county: "臺北市", town: null, coordinates: [121.5, 25] as [number, number], events });
const TODAY = "2026-12-22";

describe("期間篩選（台北日期、區間重疊）", () => {
  const keep = (e: GatheringEvent, period: "today" | "next7" | "next14" | "all") => gatheringPredicate({ period }, TODAY)(e);

  it("台北日期：UTC 晚間已是隔天", () => {
    expect(taipeiToday(new Date("2026-12-21T16:30:00Z"))).toBe(TODAY);
    expect(taipeiToday(new Date("2026-12-21T15:30:00Z"))).toBe("2026-12-21");
  });
  it("已過結束日在任何期間都排除", () => {
    for (const p of ["today", "next7", "next14", "all"] as const) {
      expect(keep(ev({ start: "2026-12-01", end: "2026-12-21" }), p)).toBe(false);
    }
  });
  it("跨期間的長展期算今天有", () => {
    expect(keep(ev({ start: "2026-10-01", end: "2027-03-01" }), "today")).toBe(true);
  });
  it("開始日超出期間就不算", () => {
    expect(keep(ev({ start: "2026-12-23", end: "2026-12-23" }), "today")).toBe(false);
    expect(keep(ev({ start: "2026-12-29", end: "2026-12-29" }), "next7")).toBe(true);
    expect(keep(ev({ start: "2026-12-30", end: "2026-12-30" }), "next7")).toBe(false);
    expect(keep(ev({ start: "2027-01-05", end: "2027-01-05" }), "next14")).toBe(true);
    expect(keep(ev({ start: "2027-01-06", end: "2027-01-06" }), "next14")).toBe(false);
    expect(keep(ev({ start: "2027-01-06", end: "2027-01-06" }), "all")).toBe(true);
  });
  it("預設是未來 14 天；沒有日期只在全部出現", () => {
    expect(gatheringPredicate({}, TODAY)(ev({ start: "2027-01-06", end: null }))).toBe(false);
    expect(keep(ev({ start: null, end: null }), "next14")).toBe(false);
    expect(keep(ev({ start: null, end: null }), "all")).toBe(true);
  });
});

describe("類別、交通、主要類別、網址", () => {
  it("未知類別歸其他，不丟掉", () => {
    expect(gatheringCategoryBucket("快閃")).toBe("其他");
    const other = 1 << GATHERING_CATEGORIES.findIndex((c) => c.value === "其他");
    expect(gatheringPredicate({ categoryMask: other }, TODAY)(ev({ category: "快閃" }))).toBe(true);
    expect(gatheringPredicate({ categoryMask: other }, TODAY)(ev({ category: "市集" }))).toBe(false);
  });
  it("只看可能影響交通", () => {
    expect(gatheringPredicate({ trafficOnly: true }, TODAY)(ev())).toBe(false);
    expect(gatheringPredicate({ trafficOnly: true }, TODAY)(ev({ crowd: true }))).toBe(true);
  });
  it("取消／延期不計主要類別；只剩取消是 stopped", () => {
    expect(gatheringMainCategory([ev({ category: "展覽", status: "cancelled" }), ev({ category: "展覽", status: "postponed" }), ev()])).toBe("市集");
    expect(gatheringMainCategory([ev({ status: "cancelled" })])).toBe("stopped");
  });
  it("來源網址只收 http(s)", () => {
    expect(safeHttpUrl("https://a.tw/x")).toBe("https://a.tw/x");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,1")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
  });
  it("點半徑封頂", () => {
    expect(gatheringRadius(68)).toBe(GATHERING_RADIUS_MAX);
    expect(gatheringRadius(1)).toBeLessThan(gatheringRadius(4));
  });
});

describe("筆數重算", () => {
  it("取消保留在清單、不計入場數；篩光的地點不上圖", () => {
    const d = buildGatheringsDisplay(
      [place([ev(), ev({ status: "cancelled" })]), { ...place([ev({ end: "2026-12-01", start: "2026-12-01" })]), id: "old" }, { ...place([ev({ status: "postponed" })]), id: "stop" }],
      {}, TODAY,
    );
    expect({ places: d.places, events: d.events, stopped: d.stopped, maxN: d.maxN }).toEqual({ places: 1, events: 1, stopped: 2, maxN: 1 });
    expect(d.fc.features.map((f) => f.properties?.n)).toEqual([1, 0]);
    expect(d.eventsByPlace.get("p")).toHaveLength(2);
    expect(d.eventsByPlace.has("old")).toBe(false);
  });
});

describe("讀檔", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("meta：資料時間、未定位、來源沒讀到", () => {
    const d = normalizeGatherings({
      type: "FeatureCollection",
      meta: { generated_at: "2026-12-22T11:27:56Z", unlocated: 148, sources: { news: { ok: false }, moc: { ok: true } } },
      features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121, 25] }, properties: { place: null, events: [{ id: "a", sources: [{ name: "x", url: "ftp://x" }] }] } }],
    });
    expect(d.meta).toEqual({ generatedAt: "2026-12-22T11:27:56Z", unlocated: 148, incomplete: true });
    expect(d.places[0]!.events[0]!.sources).toEqual([{ name: "x", url: null }]);
  });
  it("讀不到或形狀不對要丟錯，不可當成沒有活動", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 404 })));
    await expect(fetchPublicGatherings()).rejects.toThrow("HTTP 404");
    expect(() => normalizeGatherings({ error: "x" })).toThrow();
  });
});
