import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../lib/supabase", () => ({ supabase: { rpc }, supabaseConfigured: true }));
vi.mock("../../lib/loadingRegistry", () => ({ withLoading: (_key: string, _label: string, promise: unknown) => promise }));

import { fetchGlobalEventCandidateLinksWindow, type GlobalEventPoint } from "../globalEventsLoader";
import {
  GLOBAL_EVENT_STORY_ALL_MIN_ZOOM, buildGlobalEventStories, globalEventStoryRadius, packGlobalEventStoryCircles, visibleGlobalEventStories,
} from "../globalEventStories";

const query = (result: unknown) => ({ abortSignal: () => Promise.resolve(result), then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve) });
const cand = (n: number) => `cand_${n.toString(16).padStart(24, "0")}`;

const row = (eventId: string, extra: Partial<GlobalEventPoint> = {}): GlobalEventPoint => ({
  eventId, versionId: "v", versionNo: null, publicationNo: null, lifecycleState: null, eventPlaceId: `${eventId}/p`,
  titleZhTw: eventId, summaryZhTw: null, category: "disaster", severity: 1, confidence: null, validFrom: "2026-11-29T00:00:00Z",
  publishedAt: null, explicitValidTo: null, displayFrom: null, displayTo: null, placeKey: null, placeName: "Los Angeles",
  countryCode: "US", admin1: null, admin2: null, precision: null, locationSource: "https://news.test/a", displayPlaceId: null,
  locationKind: "city_center", isProxy: true, representativePrecision: null, proxyForEventPlaceId: null, locationLineage: null,
  coordinates: [-118.24, 34.05], countryCodeScheme: "fips10", ...extra,
});

describe("「同一故事」連結分頁（gis-platform 580）", () => {
  beforeEach(() => rpc.mockReset());

  it("依 next_after 分頁讀完，丟掉格式不對的列", async () => {
    rpc.mockReturnValueOnce(query({ data: { format: "links-v1", rows: [[cand(1), cand(2), 0.91], ["bad", cand(3), 0.9]], total_links: 3,
      has_more: true, next_after: { a: cand(1), b: cand(2) } }, error: null }))
      .mockReturnValueOnce(query({ data: { format: "links-v1", rows: [[cand(2), cand(3), 0.88]], total_links: 3, has_more: false, next_after: null }, error: null }));
    const result = await fetchGlobalEventCandidateLinksWindow("2026-11-23T00:00:00Z", "2026-11-30T00:00:00Z", new AbortController().signal);
    expect(rpc.mock.calls[0]![0]).toBe("get_global_event_candidate_links_window");
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_limit_links: 20000, p_after_a: null, p_after_b: null });
    expect(rpc.mock.calls[1]![1]).toMatchObject({ p_after_a: cand(1), p_after_b: cand(2) });
    expect(result).toEqual({ links: [[cand(1), cand(2), 0.91], [cand(2), cand(3), 0.88]], totalLinks: 3, pages: 2 });
  });

  it("RPC 不存在（找不到函式）→ links 為 null，前端不畫圈", async () => {
    rpc.mockReturnValueOnce(query({ data: null, error: { code: "PGRST202", message: "Could not find the function" } }));
    const result = await fetchGlobalEventCandidateLinksWindow("2026-11-23T00:00:00Z", "2026-11-30T00:00:00Z", new AbortController().signal);
    expect(result.links).toBeNull();
  });

  it("分頁沒前進就報錯（不無限迴圈、不默默少邊）", async () => {
    const page = { data: { format: "links-v1", rows: [], total_links: 9, has_more: true, next_after: { a: cand(1), b: cand(2) } }, error: null };
    rpc.mockReturnValueOnce(query(page)).mockReturnValueOnce(query(page));
    await expect(fetchGlobalEventCandidateLinksWindow("2026-11-23T00:00:00Z", "2026-11-30T00:00:00Z", new AbortController().signal))
      .rejects.toThrow(/did not advance/);
  });

  it("視窗超過 31 天時只取結束前 31 天（RPC 上限）", async () => {
    rpc.mockReturnValueOnce(query({ data: { format: "links-v1", rows: [], total_links: 0, has_more: false, next_after: null }, error: null }));
    await fetchGlobalEventCandidateLinksWindow("2026-09-01T00:00:00Z", "2026-11-30T00:00:00Z", new AbortController().signal);
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_window_start: "2026-10-30T00:00:00.000Z", p_window_end: "2026-11-30T00:00:00.000Z" });
  });
});

describe("「同一故事」＝連結的連通分量", () => {
  it("群組事件用成員 candidate_id 對上連結；只留兩端都在畫面上的邊", () => {
    const rows = [
      row("candidate-group:aigroup_a", { candidateIds: [cand(1), cand(2)] }),
      row("candidate:" + cand(3), { candidateId: cand(3), locationSource: "https://other.test/x", validFrom: "2026-11-28T00:00:00Z" }),
      row("candidate:" + cand(4), { candidateId: cand(4) }),
      row("candidate:" + cand(5), { candidateId: cand(5) }),
    ];
    const index = buildGlobalEventStories(rows, [
      [cand(2), cand(3), 0.9], // 群組成員 ↔ 單件
      [cand(1), cand(2), 0.95], // 同一群組內部：不算
      [cand(5), cand(99), 0.9], // 另一端不在畫面（雜訊／被篩掉）
    ]);
    expect(index.stories.size).toBe(1);
    const story = [...index.stories.values()][0]!;
    expect(story.memberIds).toEqual(["candidate:" + cand(3), "candidate-group:aigroup_a"]);
    expect(story).toMatchObject({ size: 2, reports: 3, domains: 2, countries: 1, title: "candidate:" + cand(3) });
    expect(index.storyOf.has("candidate:" + cand(4))).toBe(false);
    expect(index.storyOf.has("candidate:" + cand(5))).toBe(false);
  });

  it("圈放在成員最常出現的真實地點；國家中心票數不到精細地點兩倍時改用精細地點", () => {
    const usa = { coordinates: [-98.58, 39.83] as [number, number], locationKind: "country_center" as const, placeName: "United States" };
    const rows = [
      row("e1", { candidateId: cand(1) }), row("e1", { candidateId: cand(1), ...usa }),
      row("e2", { candidateId: cand(2), ...usa }),
      row("e3", { candidateId: cand(3) }), row("e3", { candidateId: cand(3), ...usa }),
    ];
    const story = [...buildGlobalEventStories(rows, [[cand(1), cand(2), 0.9], [cand(2), cand(3), 0.9]]).stories.values()][0]!;
    expect(story.anchor).toMatchObject({ coordinates: [-118.24, 34.05], name: "Los Angeles", votes: 2 });
  });

  it(`全球縮放只畫 3 則以上，z${GLOBAL_EVENT_STORY_ALL_MIN_ZOOM} 起全部畫`, () => {
    const rows = [1, 2, 3, 4, 5].map((n) => row(`e${n}`, { candidateId: cand(n) }));
    const index = buildGlobalEventStories(rows, [[cand(1), cand(2), 0.9], [cand(3), cand(4), 0.9], [cand(4), cand(5), 0.9]]);
    expect(visibleGlobalEventStories(index, 2).map((story) => story.size)).toEqual([3]);
    expect(visibleGlobalEventStories(index, GLOBAL_EVENT_STORY_ALL_MIN_ZOOM).map((story) => story.size).sort()).toEqual([2, 3]);
  });

  it("同一點的多個故事與數字圈只在螢幕上排開，不互相重疊", () => {
    const rows = Array.from({ length: 12 }, (_, n) => row(`e${n}`, { candidateId: cand(n + 1) }));
    const links = [0, 2, 4, 6, 8, 10].map((n) => [cand(n + 1), cand(n + 2), 0.9] as const);
    const stories = [...buildGlobalEventStories(rows, links).stories.values()];
    const reserved = new Map([["-118.240000,34.050000", 17]]);
    const offsets = packGlobalEventStoryCircles(stories, 3, reserved);
    const discs = stories.map((story) => ({ o: offsets.get(story.storyId)!, r: globalEventStoryRadius(story.size) }));
    for (const disc of discs) expect(Math.hypot(...disc.o)).toBeGreaterThanOrEqual(17 + disc.r);
    for (let i = 0; i < discs.length; i++) for (let j = i + 1; j < discs.length; j++) {
      expect(Math.hypot(discs[i]!.o[0] - discs[j]!.o[0], discs[i]!.o[1] - discs[j]!.o[1])).toBeGreaterThanOrEqual(discs[i]!.r + discs[j]!.r);
    }
  });
});
