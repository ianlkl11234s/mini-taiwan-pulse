import { describe, expect, it } from "vitest";
import { readStudySlice, rowBounds, studySlices, switchStudy } from "../studyReviewModel";
import type { PresentableResult } from "../researchAnalysisSession";

function sample(id: string, radius = 300, year = 2025) {
  return {
    resultId: id, datasetId: "warehouse:" + id,
    geometry: { type: "Polygon", role: "derived", spatialAnalysisEligible: false },
    rows: Array.from({ length: 22 }, (_, index) => ({
      study_kind: "school-nearby-v1", study_snapshot: "20261219T170100Z", study_year: year, study_radius: radius,
      name: "county-" + index, _wh_dataset: "npa_accident_incidents_" + year,
      n7: 2, d7: 10, n8: 1, d8: 10, _style_value: 10,
    })),
  } as unknown as PresentableResult;
}

describe("study result controls", () => {
  it("distinguishes no denominator from a measured zero", () => {
    const result = sample("wh-1");
    Object.assign(result.rows[0]!, { n7: 0, d7: 0, n8: 0, _style_value: null });
    const first = readStudySlice(result)!.areas[0]!;
    expect(first.cells.map(c => c.pct)).toEqual([null, 0]);
    expect(first.gap).toBeNull();
  });
  it.each([{ n7: -1 }, { d7: 1 }, { n7: 0.5 }, { study_radius: 100 }, { name: "county-1" },
    { _style_value: 9 }, { _wh_dataset: "traffic_accident" }, { study_snapshot: "other" }])("rejects inconsistent row %j", patch => {
    const result = sample("wh-1");
    Object.assign(result.rows[0]!, patch);
    expect(readStudySlice(result)).toBeNull();
  });
  it("rejects ambiguous pairings and invalid cross-radius comparisons", () => {
    expect(studySlices([sample("wh-1"), sample("wh-2")])).toEqual([]);
    const large = sample("wh-2",500);
    Object.assign(large.rows[1]!, { n7: 1, _style_value: 0 });
    expect(studySlices([sample("wh-1"),large])).toEqual([]);
    Object.assign(large.rows[1]!, { n7: 4, d7: 20, _style_value: 10 });
    expect(studySlices([sample("wh-1"),large])).toEqual([]);
  });
  it("switches only study layers and preserves unrelated items", () => {
    const slices = studySlices([sample("wh-1"),sample("wh-2",500)]);
    const collection = { items: ["wh-1","wh-2","other"].map(resultId => ({ resultId, visible: resultId !== "wh-2", groupId: null })), groups: [] };
    expect(switchStudy(collection,slices,"wh-2").items.map(r => r.visible)).toEqual([false,true,true]);
    expect(switchStudy(collection,slices,"missing")).toBe(collection);
  });
  it("bounds multi polygons without treating missing geometry as a point", () => {
    expect(rowBounds({ geometry: { coordinates: [[[[120,23],[121,24],[122,22],[120,23]]]] } })).toEqual([120,22,122,24]);
    expect(rowBounds({})).toBeNull();
  });
});
