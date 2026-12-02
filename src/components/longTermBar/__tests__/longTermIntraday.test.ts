// 長期時間條「可展開成當天」（STANDARD.md §5）：store 的展開／時刻／播放，與每日長條畫法。
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getLongTermSlot, hasLongTermSelection, longTermBarStore, periodsOf, selectionOf,
} from "../../../state/longTermBarStore";
import { intradayMsPerSlot, LONG_TERM_INTRADAY_MINUTES_PER_SECOND_AT_1X } from "../../../lib/longTermTime";
import { intradayBarDraw, intradayDayClickable, type IntradayDayInfo } from "../../../data/longTermIntraday";
import { freewayGantryDays, freewayGantryEffectiveDate, freewayGantryEffectiveSlot } from "../../../data/freewayGantryLongTerm";
import { isLiveTimelineLayer, longTermSpecOf } from "../../../data/longTermLayers";
import type { FreewayGantryIndex } from "../../../data/freewayGantryReplayTypes";

const K = "freewayGantryReplay";

describe("可展開成當天：常數與登記", () => {
  it("1× 每秒 30 分鐘；5 分鐘一格＝每格約 167 ms，4× 約 42 ms", () => {
    expect(LONG_TERM_INTRADAY_MINUTES_PER_SECOND_AT_1X).toBe(30);
    expect(intradayMsPerSlot(5, 1)).toBeCloseTo(1000 / 6);
    expect(intradayMsPerSlot(5, 4)).toBeCloseTo(1000 / 24);
    expect(intradayMsPerSlot(60, 1)).toBe(2000);
  });
  it("國道車速回放登記為每日數值＋intraday，不再算即時圖層", () => {
    const spec = longTermSpecOf(K)!;
    expect(spec.kind).toBe("dailyValue");
    expect(spec.data.form === "series" && spec.data.intraday?.slotsPerDay).toBe(288);
    expect(isLiveTimelineLayer(K)).toBe(false);
  });
});

describe("longTermBarStore：展開成當天", () => {
  afterEach(() => { longTermBarStore.reset(); vi.useRealTimers(); });

  it("展開／收回：選那天、時刻預設 null（＝最後一格）；收回保留日期與時刻", () => {
    expect(hasLongTermSelection(longTermBarStore.getSnapshot(), K)).toBe(false);
    longTermBarStore.expandDay(K, 5);
    const st = longTermBarStore.getSnapshot();
    expect(st.expanded[K]).toBe(true);
    expect(selectionOf(st, K)).toEqual([5, 5]);
    expect(getLongTermSlot(K)).toBeNull();
    longTermBarStore.setSlot(K, 210);
    longTermBarStore.collapseDay(K);
    expect(longTermBarStore.getSnapshot().expanded[K]).toBeUndefined();
    expect(selectionOf(longTermBarStore.getSnapshot(), K)).toEqual([5, 5]);
    expect(getLongTermSlot(K)).toBe(210);
  });

  it("播放逐格跳，1× 每格 1/6 秒；播到當天最後一格停住，不跳到隔天", () => {
    vi.useFakeTimers();
    longTermBarStore.expandDay(K, 5, 280);
    longTermBarStore.playIntraday(K, 5, 283);
    expect(longTermBarStore.getSnapshot().playing).toBe(true);
    vi.advanceTimersByTime(Math.ceil(intradayMsPerSlot(5, 1)) * 2);
    expect(getLongTermSlot(K)).toBe(282);
    vi.advanceTimersByTime(5000);
    expect(getLongTermSlot(K)).toBe(283);
    expect(longTermBarStore.getSnapshot().playing).toBe(false);
    expect(selectionOf(longTermBarStore.getSnapshot(), K)).toEqual([5, 5]);
  });

  it("在最後一格按播放從 0 開始；拖動、收回、切即時時間軸都會停止播放", () => {
    vi.useFakeTimers();
    longTermBarStore.expandDay(K, 2, 287);
    longTermBarStore.playIntraday(K, 5, 287);
    expect(getLongTermSlot(K)).toBe(0);
    longTermBarStore.setSlot(K, 100);
    expect(longTermBarStore.getSnapshot().playing).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(getLongTermSlot(K)).toBe(100);
    longTermBarStore.playIntraday(K, 5, 287);
    longTermBarStore.pin("live");
    expect(longTermBarStore.getSnapshot().playing).toBe(false);
    longTermBarStore.playIntraday(K, 5, 287);
    longTermBarStore.collapseDay(K);
    expect(longTermBarStore.getSnapshot().playing).toBe(false);
  });

  it("沒宣告 intraday 的圖層不受影響：火災逐期播放照舊", () => {
    vi.useFakeTimers();
    longTermBarStore.expandDay(K, 1);
    longTermBarStore.select("fireEvents", [33, 33]);
    longTermBarStore.play("fireEvents");
    vi.advanceTimersByTime(1000);
    expect(selectionOf(longTermBarStore.getSnapshot(), "fireEvents")).toEqual([34, 34]);
    expect(longTermBarStore.getSnapshot().expanded.fireEvents).toBeUndefined();
  });
});

describe("每日長條畫法", () => {
  const d = (x: Partial<IntradayDayInfo>): IntradayDayInfo => ({ state: "data", value: 100, slotsMissing: 0, ...x });
  it("缺整天斜線、超過一半缺格斜線、缺數值淡斜線、超過 10% 缺格加淡斜線、今天以後留白", () => {
    expect(intradayBarDraw(d({ state: "missing" }), "2026-11-15", "2026-12-01", 288)).toBe("hatch");
    expect(intradayBarDraw(undefined, "2026-11-15", "2026-12-01", 288)).toBe("hatch");
    expect(intradayBarDraw(undefined, "2026-12-02", "2026-12-01", 288)).toBe("future");
    expect(intradayBarDraw(d({ slotsMissing: 150 }), "2026-12-01", "2026-12-01", 288)).toBe("hatch");
    expect(intradayBarDraw(d({ value: null }), "2026-11-20", "2026-12-01", 288)).toBe("noValue");
    expect(intradayBarDraw(d({ slotsMissing: 40 }), "2026-11-20", "2026-12-01", 288)).toBe("barPartial");
    expect(intradayBarDraw(d({ slotsMissing: 28 }), "2026-11-20", "2026-12-01", 288)).toBe("bar");
  });
  it("能不能點開看檔案在不在，不看數值", () => {
    expect(intradayDayClickable(d({ value: null }))).toBe(true);
    expect(intradayDayClickable(d({ state: "provisional" }))).toBe(true);
    expect(intradayDayClickable(d({ state: "missing" }))).toBe(false);
    expect(intradayDayClickable(undefined)).toBe(false);
  });
});

describe("國道車速回放：日期與時刻", () => {
  afterEach(() => { longTermBarStore.reset(); });
  const index = {
    schema: "pulse-freeway-gantry-index-v1", attribution: "", network: { pairs: { path: "a" }, gantries: { path: "b" } },
    days: [
      { date: "2026-10-21", provisional: false, meta: "m", bin: "b", congested_km_h: 812.5 },
      { date: "2026-10-23", provisional: true, meta: "m", bin: "b", slots_missing: 30 },
    ],
    missing_dates: ["2026-10-22"],
  } as FreewayGantryIndex;

  it("沒選過＝index 最新一天（不是期別軸的今天）；選過＝那一期", () => {
    expect(freewayGantryEffectiveDate(longTermBarStore.getSnapshot(), index)).toBe("2026-10-23");
    longTermBarStore.select(K, [0, 0]);
    expect(freewayGantryEffectiveDate(longTermBarStore.getSnapshot(), index)).toBe(periodsOf(K)[0]!.start);
    expect(periodsOf(K)[0]!.start).toBe("2026-10-21");
  });
  it("每日數值讀 congested_km_h，沒有這欄＝null（不畫成 0）；以日期比對", () => {
    const days = freewayGantryDays(index);
    expect(days.byDate.get("2026-10-21")).toEqual({ state: "data", value: 812.5, slotsMissing: 0 });
    expect(days.byDate.get("2026-10-22")?.state).toBe("missing");
    expect(days.byDate.get("2026-10-23")).toEqual({ state: "provisional", value: null, slotsMissing: 30 });
    expect(days.latestDate).toBe("2026-10-23");
  });
  it("時刻沒指定＝那天最後一個有資料的格子", () => {
    expect(freewayGantryEffectiveSlot(null, { slots: 288, lastSlotWithData: 150 })).toBe(150);
    expect(freewayGantryEffectiveSlot(null, { slots: 288, lastSlotWithData: -1 })).toBe(287);
    expect(freewayGantryEffectiveSlot(400, { slots: 288, lastSlotWithData: 150 })).toBe(287);
    expect(freewayGantryEffectiveSlot(210, { slots: 288, lastSlotWithData: 150 })).toBe(210);
  });
});
