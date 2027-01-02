import { describe, expect, it } from "vitest";
import {
  gfwToGeoJSON,
  type GfwVesselPresence,
} from "../globalMaritimeLoader";

const gfw = (patch: Partial<GfwVesselPresence> = {}): GfwVesselPresence => ({
  provider: "global_fishing_watch",
  vesselId: "gfw-1",
  mmsi: "987654321",
  shipName: "TEST GFW",
  vesselType: "fishing",
  flag: "TW",
  longitude: 123.5,
  latitude: 25.2,
  sourceSnapshotDate: "2026-08-23",
  observedAt: "2026-08-23T00:00:00Z",
  receivedAt: "2026-08-24T01:00:00Z",
  ageHours: 25,
  presenceQuality: "medium",
  qualityFlags: { matched: true },
  sourceDatasetId: "gfw-public-v1",
  ...patch,
});

describe("global maritime loader GeoJSON guards", () => {
  it("跳過 GFW invalid coordinates", () => {
    const gfwFc = gfwToGeoJSON([gfw(), gfw({ vesselId: "bad", latitude: Infinity })]);

    expect(gfwFc.features).toHaveLength(1);
    expect(gfwFc.features[0]?.properties?.layer_source).toBe("gfw");
  });

  it("保留來源的 quality、觀測/接收時間與 freshness 欄位", () => {
    const gfwProps = gfwToGeoJSON([gfw()]).features[0]!.properties!;

    expect(gfwProps).toMatchObject({
      quality_flags: { matched: true },
      presence_quality: "medium",
      source_snapshot_date: "2026-08-23",
      observed_at: "2026-08-23T00:00:00Z",
      received_at: "2026-08-24T01:00:00Z",
      age_hours: 25,
    });
  });
});
