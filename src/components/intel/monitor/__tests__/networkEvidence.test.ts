import { describe, expect, it } from "vitest";
import type { InternetHealthTimelineSummary } from "../../../../data/internetHealthLoader";
import { networkEvidenceFromTimeline } from "../networkEvidence";

const now = Date.parse("2026-12-20T06:00:00Z");
const currentAt = Math.floor(now / 1000) - 600;
const ready = (at: number, value: number, sampleCount = 80) => ({
  at,
  value,
  state: "ready" as const,
  sampleCount,
});

function summary(): InternetHealthTimelineSummary {
  const prior = Array.from({ length: 6 }, (_, index) => ready(currentAt - (index + 1) * 86_400, 0.98));
  return {
    range: "7d",
    source: "ripe_atlas",
    metric: "ping_success_ratio",
    unit: "ratio",
    from: currentAt - 7 * 86_400,
    to: currentAt,
    bucketSeconds: 1800,
    ipv4: {
      addressFamily: 4,
      signal: "ping_success_ratio_ipv4",
      points: [...prior, ready(currentAt, 0.92, 76)],
      coverage: 0.9,
      readyBuckets: 324,
      totalBuckets: 360,
    },
    ipv6: {
      addressFamily: 6,
      signal: "ping_success_ratio_ipv6",
      points: [...prior, ready(currentAt, 0.99, 31)],
      coverage: 0.8,
      readyBuckets: 288,
      totalBuckets: 360,
    },
    coverage: 0.85,
    latestAt: currentAt,
    truncated: false,
    partial: true,
    empty: false,
  };
}

describe("networkEvidenceFromTimeline", () => {
  it("以最新有效桶和前序中位數比較，並保留樣本與 coverage 限制", () => {
    const rows = networkEvidenceFromTimeline(summary(), now);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ label: "IPv4 連通率", value: "92.0%" });
    expect(rows[0]?.detail).toContain("76 筆樣本");
    expect(rows[0]?.detail).toContain("較同時段中位 -6.0 個百分點");
    expect(rows[0]?.detail).toContain("覆蓋 324/360 筆、90%");
    expect(rows[0]?.detail).toContain("不能判定攻擊或斷網");
  });

  it("不足歷史或最新桶過期時，不編造和往常的差異", () => {
    const short = summary();
    short.ipv4.points = [ready(currentAt - 8 * 86_400, 0.9), ready(currentAt, 0.92)];
    const insufficient = networkEvidenceFromTimeline(short, now).find((row) => row.label.startsWith("IPv4"));
    expect(insufficient?.value).toBe("92.0%");
    expect(insufficient?.detail).toContain("可比歷史不足 4 筆");

    const stale = summary();
    stale.ipv4.points = stale.ipv4.points.map((point) => ({ ...point, at: point.at - 4 * 60 * 60 }));
    const staleRow = networkEvidenceFromTimeline(stale, now).find((row) => row.label.startsWith("IPv4"));
    expect(staleRow?.value).toBe("—");
    expect(staleRow?.detail).toContain("非近 3 小時讀值");
  });
});
