import { describe, expect, it } from "vitest";
import { buildFC, groupByStation } from "../useGroundwaterLayer";
import type { GroundwaterDayRow } from "../../data/groundwaterLoader";

// Codex review #1352（comment 4764976665）：動態地下水層要帶真正的 24h 差（delta_24h），不是當日起始差
const row = (iso: string, level: number | null, id = "S1"): GroundwaterDayRow => ({
  station_id: id, well_name: "井", lat: 23, lng: 120, bucket_at: iso, observed_at: iso, water_level_m: level,
});
const t = (iso: string) => Date.parse(iso) / 1000;
const props = (fc: GeoJSON.FeatureCollection) => fc.features[0]!.properties as Record<string, unknown>;

describe("動態地下水 delta_24h", () => {
  const prior = [row("2026-12-01T10:00:00Z", 10.0), row("2026-12-01T22:00:00Z", 10.5)];
  const today = [row("2026-12-02T00:00:00Z", 10.6), row("2026-12-02T10:00:00Z", 11.0)];

  it("取選定時刻 24h 前的前一天讀值；不等於 delta_m（當日起始差）", () => {
    const fc = buildFC(groupByStation(today, prior), t("2026-12-02T10:00:00Z"));
    expect(props(fc).delta_24h).toBeCloseTo(1.0); // 11.0 − 10.0（前一天 10:00）
    expect(props(fc).delta_m).toBeCloseTo(0.4);   // 11.0 − 10.6（當日起始）
  });

  it("24h 前沒有（或超過 6h 落差）讀值時為 null，不補 0", () => {
    const fc = buildFC(groupByStation(today, []), t("2026-12-02T10:00:00Z"));
    expect(props(fc).delta_24h).toBeNull();
    const far = buildFC(groupByStation(today, [row("2026-12-01T01:00:00Z", 9)]), t("2026-12-02T10:00:00Z"));
    expect(props(far).delta_24h).toBeNull();
  });
});
