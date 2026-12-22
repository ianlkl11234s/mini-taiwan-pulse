import { describe, it, expect, vi } from "vitest";
import { matchesBulletin } from "../observation";
import { geometryView, parseHistory, phase, localDay } from "../monitorHistory";
vi.mock("../../../../lib/supabase", () => ({ supabase: {} }));
const start = Date.parse("2026-12-19T23:50:00+08:00");
const original = {
  identifier: "day-test",
  event_term: "強風",
  event: null,
  area_desc: "臺北市士林區",
  sent_ts: start / 1000,
  effective_ts: start / 1000,
  onset_ts: null,
  expires_ts: start / 1000 + 3600,
  msg_type: "Alert",
  severity: "Severe",
  geom: null,
};
const current = parseHistory([original])[0]!;
describe("historical Monitor evidence", () => {
  it("preserves missing event time, crosses Taipei midnight and never equates expiry with cancellation", () => {
    expect(current.onset).toBeNull();
    expect(localDay(start + 600000)).toBe("2026-12-20");
    expect(phase(current, start - 1)).toBe("尚未發布");
    expect(phase(current, start)).toBe("有效");
    expect(phase(current, start + 600000)).toBe("跨日有效");
    expect(phase(current, start + 3600000)).toBe("已到期");
    expect(phase({ ...current, cancelled: true }, start)).toBe("取消通報");
  });
  it("does not synthesize a six hour expiry or infer sent time and deduplicates the same identifier", () => {
    const rows = parseHistory([original, { ...original, expires_ts: null, sent_ts: null }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sent: null, expires: null });
    expect(phase(rows[0]!, start)).toBe("發布未知");
    expect(phase({ ...current, expires: null }, start)).toBe("效期不全");
    expect(phase({ ...current, effective: start + 10000 }, start)).toBe("待生效");
  });
  it("distinguishes a source point from area extent and rejects damaged data", () => {
    expect(geometryView(JSON.stringify({ type: "Point", coordinates: [121, 24] }))).toEqual({
      lon: 121,
      lat: 24,
      point: true,
    });
    expect(
      geometryView(
        JSON.stringify({
          type: "Polygon",
          coordinates: [
            [
              [120, 23],
              [122, 23],
              [122, 25],
              [120, 23],
            ],
          ],
        }),
      ),
    ).toEqual({ lon: 121, lat: 24, point: false, bounds: [120,23,122,25] });
    for (const g of [
      null,
      "{",
      "{}",
      '{"type":"Point","coordinates":[200,23]}',
      '{"type":"LineString","coordinates":[]}',
    ])
      expect(geometryView(g)).toBeNull();
  });
  it("requires topic, jurisdiction and time; excludes simulated items and global reports", () => {
    const a = { term: "強風", area_desc: "臺北市士林區", sent_ts: 100, expires_ts: 150 };
    const n = { title: "北部沿岸強風", county: "台北市", published_ts: 105, source: "測試" };
    expect(matchesBulletin(a, n)).toBe(true);
    for (const change of [
      { title: "暴雨" },
      { county: "新北市" },
      { published_ts: 99 },
      { published_ts: 150 },
      { source: "合成案例" },
      { scope: "global" as const },
    ])
      expect(matchesBulletin(a, { ...n, ...change })).toBe(false);
  });
});
