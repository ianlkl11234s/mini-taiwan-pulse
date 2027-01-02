import { describe, expect, it } from "vitest";
import { classifyPrecipRaster, resolvePrecipRasterStatus, precipStaleThresholdHours, PRECIP_RASTER_START_DATE, type ClassifyInput } from "../precipRasterStatus";

const NOW = Date.parse("2026-12-17T08:00:00Z");
const H = 3_600_000;

function input(over: Partial<ClassifyInput> = {}): ClassifyInput {
  const t = NOW - H;
  return {
    cumulativeHours: 1,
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

  describe("停更超過時間窗：stopped（#204）", () => {
    const none = { frameCount: 0, latestFrameMs: null, chosenFrameMs: null, chosenFrameIso: null };
    const last = new Date(NOW - 76 * H).toISOString();

    it("今天、時間窗沒有影格、最後一張 76 小時前：帶最後時間與時數，observedAt 仍為 null", () => {
      expect(classifyPrecipRaster(input({ ...none, lastFrameIso: last }))).toEqual({ kind: "stopped", observedAtIso: null, staleHours: 76, lastFrameIso: last });
    });

    it("選停更之後的過去日子也是 stopped", () => {
      const older = new Date(NOW - 240 * H).toISOString();
      expect(classifyPrecipRaster(input({ ...none, dateKey: "2026-12-14", lastFrameIso: older })).kind).toBe("stopped");
    });

    it("最後一張比選到的日子晚（歷史空窗，後來有恢復）：仍是 empty", () => {
      expect(classifyPrecipRaster(input({ ...none, dateKey: "2026-10-01", lastFrameIso: last })).kind).toBe("empty");
    });

    it("查不到最後時間：維持 empty；起始日前與載入失敗不受影響", () => {
      expect(classifyPrecipRaster(input({ ...none, lastFrameIso: null })).kind).toBe("empty");
      expect(classifyPrecipRaster(input({ ...none, dateKey: "2026-06-04", lastFrameIso: last })).kind).toBe("beforeStart");
      expect(resolvePrecipRasterStatus(true, input({ ...none, lastFrameIso: last })).kind).toBe("error");
    });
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

  it("逾時門檻依時距：1h→3、3h→6、6h→9、24h→30", () => {
    expect([1, 3, 6, 24].map(precipStaleThresholdHours)).toEqual([3, 6, 9, 30]);
  });

  it.each([[1, 3.5, "stale"], [3, 5.5, "ok"], [3, 6.5, "stale"], [6, 8, "ok"], [6, 10, "stale"], [24, 26, "ok"], [24, 31, "stale"]] as const)(
    "%ih 產品最新影格 %f 小時前 → %s",
    (ch, ageH, kind) => {
      const t = NOW - ageH * H;
      const r = classifyPrecipRaster(input({ cumulativeHours: ch, latestFrameMs: t, chosenFrameMs: t, chosenFrameIso: new Date(t).toISOString() }));
      expect(r.kind).toBe(kind);
    },
  );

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

describe("resolvePrecipRasterStatus（載入失敗不可被後續 pick 蓋掉）", () => {
  it("loadFailed 時即使仍有殘留影格也回 error", () => {
    const r = resolvePrecipRasterStatus(true, input());
    expect(r.kind).toBe("error");
    expect(r.observedAtIso).toBeNull();
  });

  it("loadFailed 時沒有影格也是 error，不是 empty", () => {
    const r = resolvePrecipRasterStatus(true, input({ frameCount: 0, latestFrameMs: null, chosenFrameMs: null, chosenFrameIso: null }));
    expect(r.kind).toBe("error");
  });

  it("沒失敗時沿用 classifyPrecipRaster", () => {
    expect(resolvePrecipRasterStatus(false, input())).toEqual(classifyPrecipRaster(input()));
  });
});
