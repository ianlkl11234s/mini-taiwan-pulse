import { describe, expect, it } from "vitest";
import { normalizePelyr } from "../pelyrVesselsLoader";

const f = (props: Record<string, unknown>, geometry: unknown = { type: "Point", coordinates: [139.7, 35.1] }) =>
  ({ type: "Feature", geometry, properties: props });

describe("normalizePelyr", () => {
  it("依 AIS 船種代碼分桶，缺值保留 null、停船保留 0", () => {
    const d = normalizePelyr({
      features: [f({ mmsi: "431000001", ship_type: 30, speed_knots: 0 }), f({ mmsi: "431000002", ship_type: null, speed_knots: null })],
      meta: { truncated: false, latest_observed_at: "2026-12-24T04:00:00+00:00" },
    });
    expect(d.fc.features.map((x) => x.properties?.bucket)).toEqual(["fishing", "other"]);
    expect(d.fc.features.map((x) => x.properties?.speed_knots)).toEqual([0, null]);
    expect(d.latestObservedAt).toBe("2026-12-24T04:00:00+00:00");
  });

  it("沒座標或沒 MMSI 的列不上圖；空回應不出錯，最新時間仍保留", () => {
    expect(normalizePelyr({ features: [f({ mmsi: "431000001" }, null), f({})] }).fc.features).toEqual([]);
    const empty = normalizePelyr({ features: [], meta: { truncated: true, latest_observed_at: "2026-12-23T00:00:00Z" } });
    expect(empty).toMatchObject({ truncated: true, latestObservedAt: "2026-12-23T00:00:00Z" });
    expect(normalizePelyr(null)).toMatchObject({ truncated: false, latestObservedAt: null });
  });
});
