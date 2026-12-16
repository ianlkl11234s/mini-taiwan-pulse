import { describe, expect, it } from "vitest";
import { classifyPrecipRaster, PRECIP_RASTER_START_DATE, type ClassifyInput } from "../precipRasterStatus";

const NOW = Date.parse("2026-12-17T08:00:00Z");
const H = 3_600_000;

function input(over: Partial<ClassifyInput> = {}): ClassifyInput {
  const t = NOW - H;
  return {
    dateKey: "2026-12-17",
    todayKey: "2026-12-17",
    nowMs: NOW,
    frameCount: 5,
    latestFrameMs: t,
    chosenFrameMs: t,
    chosenFrameIso: new Date(t).toISOString(),
    ...over,
  };
}

describe("classifyPrecipRaster（FB-067／COL-PRECIP-1）", () => {
  it("正常：回觀測時間", () => {
    const r = classifyPrecipRaster(input());
    expect(r.kind).toBe("ok");
    expect(r.observedAtIso).toBe(new Date(NOW - H).toISOString());
  });

  it("選到起始日前：beforeStart，不論有沒有影格", () => {
    expect(classifyPrecipRaster(input({ dateKey: "2026-06-04" })).kind).toBe("beforeStart");
    expect(classifyPrecipRaster(input({ dateKey: "2020-01-01", frameCount: 3 })).kind).toBe("beforeStart");
  });

  it("起始日當天不算起始日前", () => {
    expect(classifyPrecipRaster(input({ dateKey: PRECIP_RASTER_START_DATE })).kind).toBe("ok");
  });

  it("空窗：沒有影格或沒有可畫的影格 → empty，observedAt 為 null", () => {
    const a = classifyPrecipRaster(input({ frameCount: 0, latestFrameMs: null, chosenFrameMs: null, chosenFrameIso: null }));
    expect(a).toEqual({ kind: "empty", observedAtIso: null, staleHours: null });
    const b = classifyPrecipRaster(input({ dateKey: "2026-10-01", chosenFrameMs: null, chosenFrameIso: null }));
    expect(b.kind).toBe("empty");
  });

  it("即時模式最新影格超過 3 小時：stale，帶整小時數", () => {
    const t = NOW - 5.5 * H;
    const r = classifyPrecipRaster(input({ latestFrameMs: t, chosenFrameMs: t, chosenFrameIso: new Date(t).toISOString() }));
    expect(r.kind).toBe("stale");
    expect(r.staleHours).toBe(5);
  });

  it("剛好 3 小時不算逾時", () => {
    const t = NOW - 3 * H;
    expect(classifyPrecipRaster(input({ latestFrameMs: t, chosenFrameMs: t })).kind).toBe("ok");
  });

  it("非即時（看過去的日子）不判逾時", () => {
    const t = NOW - 30 * H;
    const r = classifyPrecipRaster(input({ dateKey: "2026-12-16", latestFrameMs: t, chosenFrameMs: t }));
    expect(r.kind).toBe("ok");
  });

  it("即時模式拖回今天稍早：以最新影格判斷，不誤報逾時", () => {
    const r = classifyPrecipRaster(input({ chosenFrameMs: NOW - 6 * H, latestFrameMs: NOW - 1 * H }));
    expect(r.kind).toBe("ok");
  });
});
