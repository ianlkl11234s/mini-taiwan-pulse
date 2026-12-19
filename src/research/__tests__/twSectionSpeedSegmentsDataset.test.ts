import { readFile } from "node:fs/promises";
import { expect, it, vi } from "vitest";
import { clearTwSectionSpeedSegmentsSnapshotCache, createTwSectionSpeedSegmentsAdapter, twSectionSpeedSegmentsDescriptor } from "../twSectionSpeedSegmentsDataset";
import { QueryExecutor } from "../queryExecutor";

const asset = new URL("../../../public/police_justice/tw_section_speed_segments/tw_section_speed_segments_20261218.geojson", import.meta.url);

function executor(bytes: Uint8Array) {
  const fetcher = vi.fn(async () => new Response(bytes as BodyInit, { headers: { "content-type": "application/geo+json", "content-length": String(bytes.byteLength) } }));
  return { fetcher, query: new QueryExecutor([createTwSectionSpeedSegmentsAdapter(fetcher)]) };
}

it("reads the SHA-bound 95-feature file: 77 lines become rows, 18 equipment points are excluded and counted, never given a length", async () => {
  clearTwSectionSpeedSegmentsSnapshotCache();
  const { fetcher, query } = executor(await readFile(asset));
  const all = await query.execute({ datasetId: twSectionSpeedSegmentsDescriptor.datasetId, select: ["segment_id", "geometry_kind", "limit_kph", "geometry"], limit: 77 });
  expect(fetcher).toHaveBeenCalledWith("/police_justice/tw_section_speed_segments/tw_section_speed_segments_20261218.geojson", expect.objectContaining({ credentials: "same-origin", redirect: "error" }));
  expect(all.totalMatched).toBe(77);
  expect(all.excludedByReason).toMatchObject({ point_equipment_rows: 18 });
  expect(all.rows.every((row) => (row.geometry as { type: string }).type === "LineString")).toBe(true);
  expect(all.rows.some((row) => row.geometry_kind === "point_only" || row.geometry_kind === "endpoints_only")).toBe(false);
  expect(all.rows.filter((row) => row.limit_kph === null)).toHaveLength(2); // 來源未寫速限＝null，不是 0
  const taoyuan = await query.execute({ datasetId: twSectionSpeedSegmentsDescriptor.datasetId, filters: [{ field: "segment_id", op: "eq", value: "pj_ss_taoyuan_009" }], select: ["segment_id", "location", "limit_kph", "version_note"], limit: 1 });
  expect(taoyuan.rows[0]).toMatchObject({ segment_id: "pj_ss_taoyuan_009", limit_kph: 60, version_note: "2024 下半年" });
});

it("fails closed when the file bytes differ from the recorded SHA", async () => {
  clearTwSectionSpeedSegmentsSnapshotCache();
  const { query } = executor(new TextEncoder().encode('{"type":"FeatureCollection","features":[]}'));
  await expect(query.execute({ datasetId: twSectionSpeedSegmentsDescriptor.datasetId, limit: 1 })).rejects.toThrow("TW_SECTION_SPEED_SEGMENTS_SNAPSHOT_SHA_MISMATCH");
});

it("is a proxy line dataset that is not spatial-analysis eligible and says the points are not sections", () => {
  expect(twSectionSpeedSegmentsDescriptor.geometry).toMatchObject({ type: "LineString", role: "proxy", spatialAnalysisEligible: false });
  expect(twSectionSpeedSegmentsDescriptor.coverage).toContain("不計入路段數或長度");
  expect(twSectionSpeedSegmentsDescriptor.valueSemantics.stale).toContain("不保證目前狀態");
});
