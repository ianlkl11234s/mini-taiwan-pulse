// 國道看板文字回放（FWY-5）：LED 折行、前後一小時清單、沿線走廊排序、當天曲線口徑、與國道車速回放同開時的時間對齊。
import { afterEach, describe, expect, it } from "vitest";
import {
  CMS_KIND, cmsCell, cmsCorridorGroups, cmsEventSeries, cmsHistory, cmsLedLines, decodeFreewayCmsDay,
  FREEWAY_CMS_DAY_SCHEMA, type FreewayCmsBoard, type FreewayCmsDayFile,
} from "../freewayCmsReplayTypes";
import { freewayCmsRoot, freewayCmsFileUrl } from "../freewayCmsReplayLoader";
import { freewayCmsDays, freewayCmsEffectiveSlot } from "../freewayCmsLongTerm";
import { setFreewayCmsState } from "../freewayCmsReplayStore";
import { freewayGantryEffectiveDate, freewayGantryEffectiveSlot } from "../freewayGantryLongTerm";
import { intradayLeadKey, longTermBarStore, periodsOf, trackOpened } from "../../state/longTermBarStore";
import { layerVisibilityStore } from "../../state/layerVisibilityStore";
import { longTermSpecOf } from "../longTermLayers";

function board(id: string, road: string, dir: string, mile_km: number | null): FreewayCmsBoard {
  return { id, lon: 121, lat: 25, road, dir, mile: mile_km == null ? "" : `${mile_km}K`, mile_km };
}

function fixture(): FreewayCmsDayFile {
  const slots = 144;
  const g = (fill: number) => Array.from({ length: slots }, () => fill);
  const grid = [g(0), g(1), g(-3), g(-4)];
  grid[0]![10] = 2; grid[0]![11] = 2; grid[0]![12] = 0;
  const slot_src: (string | null)[] = Array.from({ length: slots }, (_, i) => `${String(Math.floor(i / 6)).padStart(2, "0")}${(i % 6) * 10}`.padEnd(4, "0"));
  slot_src[5] = null;
  for (const row of grid) row[5] = -1;
  const ev = Array.from({ length: slots }, (_, i) => (i === 5 ? 0 : 1));
  return {
    schema: FREEWAY_CMS_DAY_SCHEMA, date: "2026-12-02", slot_minutes: 10, slots, slot_src,
    boards: [board("A", "國道1號", "S", 47.51), board("B", "國道1號", "S", 10), board("C", "國道1號", "N", 30), board("D", "國1高架", "0", null)],
    texts: [["國2 西向大竹出口壅塞", "7", "35"], ["至中壢約17分", "1", "20"], ["勿任意     變換車道", "6", "10"]],
    grid, status: { "2": { "3": "1" } },
    slot_counts: { "7": ev, "1": [], "6": [], other: [], blank: [], abnormal: [], absent: [] },
  };
}

describe("LED 折行（每行 20 個半形＝10 個中文字，超過就平均分行）", () => {
  it("總寬 ≤20 一行；全形空白原樣保留", () => {
    expect(cmsLedLines("至　桃園機場約14分")).toEqual(["至　桃園機場約14分"]);
    expect(cmsLedLines("國2 西向大竹出口壅塞")).toEqual(["國2 西向大竹出口壅塞"]);
    expect(cmsLedLines("勿任意     變換車道")).toEqual(["勿任意     變換車道"]);
  });
  it("超過 20 分兩行且平均；數字＋單位、括號不拆", () => {
    const ls = cmsLedLines("2-3日23-6時封(國3)南中和至土城主線施工");
    expect(ls).toHaveLength(2);
    expect(ls.join("")).toBe("2-3日23-6時封(國3)南中和至土城主線施工");
    for (const tok of ["2-3日", "23-6時", "(國3)"]) expect(ls.some((l) => l.includes(tok))).toBe(true);
    expect(cmsLedLines("至中壢約21分至楊梅約26分")).toEqual(["至中壢約21分", "至楊梅約26分"]);
  });
  it("優先在原文空白段斷，空白不印在行首行尾", () => {
    expect(cmsLedLines("10日9時(台76)八卦山   隧道演練封閉")).toEqual(["10日9時(台76)八卦山", "隧道演練封閉"]);
    expect(cmsLedLines(" 繫上安全帶  行車保平安")).toEqual([" 繫上安全帶", "行車保平安"]);
    // 有兩段空白時取最長那段
    expect(cmsLedLines("往高科經國1  7分      經台1 16分")).toEqual(["往高科經國1  7分", "經台1 16分"]);
  });
  it("行首不放標點或單位字；只有空白的行不印；全空白回空陣列", () => {
    for (const l of cmsLedLines("前方事故，請減速慢行注意前車保持車距")) expect(l).not.toMatch(/^[，、。分時日K]/);
    expect(cmsLedLines("　　　　　　   　　　標誌燈號")).toEqual(["標誌燈號"]);
    expect(cmsLedLines("   ")).toEqual([]);
  });
  it("常用詞不從中間斷；「請」「至」前面是好斷點", () => {
    expect(cmsLedLines("中壢出口壅塞請小心駕駛")).toEqual(["中壢出口壅塞", "請小心駕駛"]);
    expect(cmsLedLines("交通壅塞(圖)林口出口壅塞請小心駕駛")).toEqual(["交通壅塞(圖)林口", "出口壅塞請小心駕駛"]);
  });
  it("半形 20 個剛好一行", () => {
    expect(cmsLedLines("0123456789ABCDEFGHIJ")).toEqual(["0123456789ABCDEFGHIJ"]);
  });
});

describe("日檔解讀", () => {
  const day = decodeFreewayCmsDay(fixture());
  it("四種缺值分開，不當成某一類", () => {
    expect(cmsCell(day, 0, 5).kind).toBe("noSnapshot");
    expect(cmsCell(day, 2, 3)).toMatchObject({ kind: "abnormal", code: CMS_KIND.abnormal, status: "1" });
    expect(cmsCell(day, 3, 0).kind).toBe("blank");
    expect(cmsCell(day, 0, 0)).toMatchObject({ kind: "event", type: "7" });
    expect(cmsCell(day, 1, 0).kind).toBe("travelTime");
    expect(day.slotHasData[5]).toBe(0);
    expect(day.lastSlotWithData).toBe(143);
  });
  it("前後一小時：連續相同合成一段，目前那段高亮", () => {
    const h = cmsHistory(day, 0, 11);
    expect(h.map((e) => [e.slot, e.cell.raw, e.current])).toEqual([[5, -1, false], [6, 0, false], [10, 2, true], [12, 0, false]]);
  });
  it("當天曲線＝每格路況與施工看板數，沒有快照為 NaN；Σ×10/60＝每日數值", () => {
    const s = cmsEventSeries(day);
    expect(Number.isNaN(s[5]!)).toBe(true);
    let sum = 0;
    for (const v of s) if (Number.isFinite(v)) sum += v;
    expect(sum * 10 / 60).toBeCloseTo(143 * 10 / 60);
  });
});

describe("沿線走廊排序", () => {
  it("road＋dir 分組；S 遞增、N 遞減；方向未標遞增並標記；里程缺排最後", () => {
    const boards = [board("a", "國道1號", "S", 47.5), board("b", "國道1號", "S", 10), board("c", "國道1號", "N", 30), board("d", "國道1號", "N", 50),
      board("e", "國1高架", "S", 5), board("f", "國道1號", "0", null), board("g", "國道1號", "0", 3)];
    const groups = cmsCorridorGroups(boards);
    const by = Object.fromEntries(groups.map((g) => [g.id, g.boards.map((i) => boards[i]!.id)]));
    expect(by["國道1號|S"]).toEqual(["b", "a"]);
    expect(by["國道1號|N"]).toEqual(["d", "c"]);
    expect(by["國1高架|S"]).toEqual(["e"]);
    expect(by["國道1號|0"]).toEqual(["g", "f"]);
    expect(groups.find((g) => g.id === "國道1號|0")?.dirUnknown).toBe(true);
  });
});

describe("登記與讀取路徑", () => {
  it("每日數值＋可展開成當天：10 分鐘 144 格", () => {
    const spec = longTermSpecOf("freewayCmsReplay")!;
    expect(spec.kind).toBe("dailyValue");
    expect(spec.data.form === "series" && spec.data.intraday?.slotsPerDay).toBe(144);
  });
  it("DEV 覆寫只在 DEV 生效；路徑不可離開根目錄", () => {
    expect(freewayCmsRoot({ DEV: false, VITE_FREEWAY_CMS_BASE: "http://127.0.0.1/x/" })).toBe("https://data.itsmigu.com/freeway-cms/v1/");
    expect(freewayCmsRoot({ DEV: true, VITE_FREEWAY_CMS_BASE: "http://127.0.0.1/x" })).toBe("http://127.0.0.1/x/");
    expect(() => freewayCmsFileUrl("https://data.itsmigu.com/freeway-cms/v1/", "../a.json")).toThrow();
  });
  it("index 每日數值缺＝null（不當 0）", () => {
    const days = freewayCmsDays({ schema: "", generated_at: "", slot_minutes: 10, slots_per_day: 144, time_zone: "", source: "", type_codes: {},
      days: [{ date: "2026-12-02", file: "x", boards: 1, slots_present: 144, slots_missing: 0, event_board_hours: null, provisional: true }] });
    expect(days.byDate.get("2026-12-02")).toEqual({ state: "provisional", value: null, slotsMissing: 0 });
  });
});

describe("與國道車速回放同開：跟著最後打開的那層", () => {
  afterEach(() => {
    longTermBarStore.reset();
    layerVisibilityStore.setVisibility("freewayGantryReplay", false);
    layerVisibilityStore.setVisibility("freewayCmsReplay", false);
    setFreewayCmsState({ index: null, day: null, status: { state: "idle" } });
  });
  const vis = (k: string) => layerVisibilityStore.getVisibility(k as "freewayCmsReplay");

  it("看板層帶頭：車速層用同一天、同一個當天分鐘（10 分格 → 5 分格）", () => {
    const day = decodeFreewayCmsDay(fixture());
    setFreewayCmsState({ day, status: { state: "ready", date: day.date } });
    layerVisibilityStore.setVisibility("freewayGantryReplay", true); trackOpened(vis);
    layerVisibilityStore.setVisibility("freewayCmsReplay", true); trackOpened(vis);
    expect(intradayLeadKey()).toBe("freewayCmsReplay");
    const p = periodsOf("freewayCmsReplay").findIndex((x) => x.start === "2026-12-02");
    longTermBarStore.expandDay("freewayCmsReplay", p, 46);
    expect(freewayGantryEffectiveDate(longTermBarStore.getSnapshot(), null)).toBe("2026-12-02");
    expect(freewayGantryEffectiveSlot(null, null)).toBe(92);
  });
  it("車速層帶頭：看板層取所屬的 10 分鐘格（07:45 → 07:40）", () => {
    layerVisibilityStore.setVisibility("freewayCmsReplay", true); trackOpened(vis);
    layerVisibilityStore.setVisibility("freewayGantryReplay", true); trackOpened(vis);
    expect(intradayLeadKey()).toBe("freewayGantryReplay");
    const p = periodsOf("freewayGantryReplay").findIndex((x) => x.start === "2026-12-02");
    longTermBarStore.expandDay("freewayGantryReplay", p, 93);
    expect(freewayCmsEffectiveSlot(null, null)).toBe(46);
  });
  it("只開一層時用自己的選取", () => {
    layerVisibilityStore.setVisibility("freewayCmsReplay", true); trackOpened(vis);
    longTermBarStore.setSlot("freewayCmsReplay", 10);
    expect(freewayCmsEffectiveSlot(10, null)).toBe(10);
  });
});

describe("時間條起點（Codex review #1372，comment 4782643088）", () => {
  it("可選日期從 R2 index 實際最早的一天 2026-06-02 起，不是只有最後一週", () => {
    expect(periodsOf("freewayCmsReplay")[0]!.start).toBe("2026-06-02");
  });
});
