import { describe, expect, it } from "vitest";
import { boundsOfPositions, buildFramingCheck, occludedShareOf, safeCoverageOf, topLabelsPlacedOf, type FramingRank } from "../framingCheck";

const safe = { left: 100, top: 0, right: 500, bottom: 400 };
// 1 degree = 100 px, origin (0,0) at screen (0, 400): x = lng*100, y = 400 - lat*100
const project = ([lng, lat]: [number, number]) => ({ x: lng * 100, y: 400 - lat * 100 });

describe("safeCoverageOf", () => {
  it("full cover", () => expect(safeCoverageOf(project, safe, [0, 0, 6, 4])).toBe(1));
  it("partly outside the safe rect", () => expect(safeCoverageOf(project, safe, [1, 0, 3, 4])).toBe(0.5)); // 200x400 / 400x400
  it("bbox smaller than safe", () => expect(safeCoverageOf(project, safe, [2, 1, 4, 3])).toBe(0.25));
  it("fully off screen is 0", () => expect(safeCoverageOf(project, safe, [10, 10, 12, 12])).toBe(0));
  it("hidden behind a rail (inside viewport, outside safe) is 0", () => expect(safeCoverageOf(project, safe, [0, 0, 0.5, 4])).toBe(0));
  it("no results is null", () => expect(safeCoverageOf(project, safe, null)).toBeNull());
  it("tiny bbox inside stays distinguishable from off screen (0.01)", () => {
    const v = safeCoverageOf(project, safe, [3, 2, 3, 2]);
    expect(v).toBe(0.01);
    expect(v).not.toBeNull();
  });
  it("non-finite projection counts as off screen", () => expect(safeCoverageOf(() => ({ x: NaN, y: 0 }), safe, [0, 0, 1, 1])).toBe(0));
  it("empty safe rect is null", () => expect(safeCoverageOf(project, { left: 5, top: 5, right: 5, bottom: 9 }, [0, 0, 1, 1])).toBeNull());
});

describe("boundsOfPositions / buildFramingCheck", () => {
  it("merges positions and skips junk", () => {
    expect(boundsOfPositions([[1, 2], [3, 4], [NaN, 1], [0, 5]])).toEqual([0, 2, 3, 5]);
    expect(boundsOfPositions([])).toBeNull();
  });
  it("assembles the contract shape", () => {
    expect(buildFramingCheck({ project, safe, bounds: null, outlineOnlyResultIds: ["a"], legendCount: 2 })).toEqual({ safeCoverage: null, outlineOnlyResultIds: ["a"], legendCount: 2 });
  });
});

describe("topLabelsPlaced / occludedShare", () => {
  const viewport = { left: 0, top: 0, right: 600, bottom: 400 };
  // ranks 1..4 at x = 150, 250, 350, 450 (lng 1.5..4.5), rank 4 sits under a legend card
  const ranked = [1, 2, 3, 4].map(rank => ({ rank, lngLat: [rank + 0.5, 2] as const }));
  const legend = { left: 400, top: 100, right: 600, bottom: 400 };
  const base: FramingRank = { topN: 4, ranked, placedRanks: [1, 2, 3, 4], allPositions: [], overlays: [legend], viewport };

  it("counts a label only when Mapbox drew it and it is on the map, not under a panel", () => {
    expect(topLabelsPlacedOf(project, base)).toBe(0.75); // rank 4 is under the legend
    expect(topLabelsPlacedOf(project, { ...base, placedRanks: [1, 2] })).toBe(0.5); // 3 was culled by label collision
    expect(topLabelsPlacedOf(project, { ...base, overlays: [], placedRanks: [] })).toBe(0);
  });
  it("normalizes by the ranked points actually present when there are fewer than topN", () => {
    // labelTopN 5 但只有 1 個有排名的點：標籤完整可見＝1，不是 0.2
    const one: FramingRank = { ...base, topN: 5, ranked: [ranked[0]!], placedRanks: [1], overlays: [] };
    expect(topLabelsPlacedOf(project, one)).toBe(1);
    expect(topLabelsPlacedOf(project, { ...one, placedRanks: [] })).toBe(0);
  });
  it("is null when no ranked point is eligible", () => expect(topLabelsPlacedOf(project, { ...base, ranked: [] })).toBeNull());
  it("is null without a labelled ranking", () => expect(topLabelsPlacedOf(project, { ...base, topN: 0 })).toBeNull());
  it("occludedShare: share of ranked points under a panel; off-screen points are not counted", () => {
    expect(occludedShareOf(project, base)).toBe(0.25);
    expect(occludedShareOf(project, { ...base, ranked: [...ranked, { rank: 2, lngLat: [50, 50] as const }] })).toBeCloseTo(0.2, 2);
  });
  it("falls back to all drawn positions when there is no ranking, null when nothing is drawn", () => {
    expect(occludedShareOf(project, { ...base, topN: 0, ranked: [], allPositions: [[1, 2], [4.5, 2]] })).toBe(0.5);
    expect(occludedShareOf(project, { ...base, topN: 0, ranked: [], allPositions: [] })).toBeNull();
  });
  it("buildFramingCheck adds both fields only when rank info is passed", () => {
    const withRank = buildFramingCheck({ project, safe, bounds: null, outlineOnlyResultIds: [], legendCount: 0, rank: base });
    expect(withRank).toMatchObject({ topLabelsPlaced: 0.75, occludedShare: 0.25 });
    expect(buildFramingCheck({ project, safe, bounds: null, outlineOnlyResultIds: [], legendCount: 0 })).not.toHaveProperty("topLabelsPlaced");
  });
});
