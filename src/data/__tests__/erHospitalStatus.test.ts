import { describe, expect, it } from "vitest";
import { ER_STALE_MINUTES, isErStale, summarizeErStatus, withErStaleness } from "../erHospitalStatus";
import { judgeFreshness } from "../../components/intel/monitor/monitorFreshness";
import { MONITOR_CARD_META } from "../../components/intel/monitor/monitorCardMeta";

const NOW = Date.parse("2027-01-02T05:15:00Z");
const MIN = 60_000;
const fc = (...rows: [name: string, minutesAgo: number][]): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
  type: "FeatureCollection",
  features: rows.map(([hosp_name, ago]) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [121, 25] },
    properties: { hosp_name, observed_ts: (NOW - ago * MIN) / 1000, level: "severe", has_icu: 1 },
  })),
});

describe("急診壅塞新鮮度（pulse-board #398）", () => {
  it("資料正常：不標過期", () => {
    expect(summarizeErStatus(fc(["甲", 10], ["乙", 25]), NOW)).toEqual({
      kind: "ok", latestMs: NOW - 10 * MIN, staleHours: null, lagging: [], hasStale: false, refreshFailed: false,
    });
  });

  it("整個來源停更：寫出最後觀測與停了幾小時", () => {
    const s = summarizeErStatus(fc(["甲", 39.5 * 60], ["乙", 39.5 * 60]), NOW);
    expect(s).toMatchObject({ kind: "ok", latestMs: NOW - 39.5 * 60 * MIN, staleHours: 39, lagging: [], hasStale: true });
  });

  it("單一醫院比較舊：不會被整層最新時間蓋掉，來源正常或停更都列出來", () => {
    const old = 126 * 24 * 60;
    for (const ago of [10, 39 * 60]) {
      const s = summarizeErStatus(fc(["甲", ago], ["北市聯醫", old]), NOW);
      expect(s).toMatchObject({ lagging: [{ name: "北市聯醫", observedMs: NOW - old * MIN }], hasStale: true });
    }
  });

  it("沒有資料與正常資料分開", () => {
    expect(summarizeErStatus(fc(), NOW)).toEqual({ kind: "empty" });
  });

  it("地圖屬性：只有過期的醫院 stale=1，原分級保留", () => {
    const out = withErStaleness(fc(["甲", ER_STALE_MINUTES], ["乙", ER_STALE_MINUTES + 1]), NOW);
    expect(out.features.map((f) => f.properties?.stale)).toEqual([0, 1]);
    expect(out.features[1]!.properties?.level).toBe("severe");
  });

  it("觀測時間讀不出來時不當成現況", () => {
    expect(isErStale(Number.NaN, NOW)).toBe(true);
  });

  it("門檻與監測頁急診卡一致", () => {
    const spec = MONITOR_CARD_META.erCongestion.fresh;
    const state = (min: number) => judgeFreshness(spec, NOW - min * MIN, NOW).state;
    expect(state(ER_STALE_MINUTES)).not.toBe("stale");
    expect(state(ER_STALE_MINUTES + 1)).toBe("stale");
  });
});
