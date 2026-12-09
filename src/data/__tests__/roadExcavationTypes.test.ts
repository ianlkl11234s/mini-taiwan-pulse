import { describe, expect, it } from "vitest";
import {
  COUNTY_IDS,
  PIPE_GROUP_IDS,
  STATUS_DEFAULT_IDS,
  activeSetKey,
  approvedRange,
  attributeFilterExpr,
  buildTimeBreakpoints,
  excavationTitle,
  formatTaipeiMinute,
  isActiveAt,
  isRoadExcavationOutOfRange,
  matchesFilters,
  pipeGroupColor,
  pipeGroupColorExpr,
  roadExcavationEarliestDate,
  selectionOrNull,
  sizeParts,
  timeFilterExpr,
  NO_FILTER,
} from "../roadExcavationTypes";
import { MAP_CATEGORICAL } from "../../map/mapStyleScale";

const T0 = 1_795_000_000_000; // ms
const sec = (ms: number) => ms / 1000;

describe("時間點過濾（t0／t1 是毫秒，timeStore 是秒）", () => {
  it("t0 邊界：now == t0 可見、之前不可見", () => {
    expect(isActiveAt({ t0: T0, t1: null }, sec(T0))).toBe(true);
    expect(isActiveAt({ t0: T0, t1: null }, sec(T0 - 1))).toBe(false);
  });
  it("t1 邊界含端點：now == t1 可見、之後不可見", () => {
    expect(isActiveAt({ t0: T0, t1: T0 + 1000 }, sec(T0 + 1000))).toBe(true);
    expect(isActiveAt({ t0: T0, t1: T0 + 1000 }, sec(T0 + 1001))).toBe(false);
  });
  it("t1 為 null＝到現在仍在", () => {
    expect(isActiveAt({ t0: T0, t1: null }, sec(T0 + 86_400_000 * 30))).toBe(true);
  });
  it("非有限數的時間不可見", () => {
    expect(isActiveAt({ t0: T0, t1: null }, Number.NaN)).toBe(false);
    expect(isActiveAt({ t0: Number.NaN, t1: null }, sec(T0))).toBe(false);
  });
  it("activeSetKey 只在跨過 t0 或 t1 時改變", () => {
    const bp = buildTimeBreakpoints([
      { t0: T0, t1: T0 + 10_000 },
      { t0: T0 + 5_000, t1: null },
    ]);
    const k = (ms: number) => activeSetKey(bp, sec(ms));
    expect(k(T0 - 1)).not.toBe(k(T0));
    expect(k(T0)).toBe(k(T0 + 4_999));
    expect(k(T0 + 4_999)).not.toBe(k(T0 + 5_000));
    expect(k(T0 + 5_000)).toBe(k(T0 + 10_000)); // t1 含端點，還沒越過
    expect(k(T0 + 10_000)).not.toBe(k(T0 + 10_001));
  });
  it("Mapbox 時間 filter：毫秒、沒有 t1 屬性的 feature 保留", () => {
    const f = timeFilterExpr(sec(T0));
    expect(JSON.stringify(f)).toContain(String(T0));
    expect(JSON.stringify(f)).toContain('["!",["has","t1"]]');
  });
});

describe("回看範圍（今天往前 6 天，共 7 天）", () => {
  const now = Date.parse("2026-12-02T10:00:00+08:00");
  it("最早日期＝今天往前 6 天", () => {
    expect(roadExcavationEarliestDate(now)).toBe("2026-11-26");
  });
  it("第 7 天（往前 6 天）在範圍內，往前 7 天超範圍", () => {
    expect(isRoadExcavationOutOfRange("2026-11-26", now)).toBe(false);
    expect(isRoadExcavationOutOfRange("2026-11-25", now)).toBe(true);
  });
  it("台北日期換日：台北 00:30 的今天是新的一天", () => {
    const t = Date.parse("2026-12-02T00:30:00+08:00");
    expect(roadExcavationEarliestDate(t)).toBe("2026-11-26");
  });
});

describe("篩選", () => {
  it("全選＝不加條件（來源出現清單外的值也不會被濾掉）", () => {
    expect(selectionOrNull([...COUNTY_IDS], COUNTY_IDS)).toBeNull();
    expect(attributeFilterExpr(NO_FILTER)).toBeNull();
    expect(matchesFilters({ status: "x", pipe_group: "y", county: "z" }, NO_FILTER)).toBe(true);
  });
  it("預設狀態只含今日施工中＋核准期間內", () => {
    expect([...STATUS_DEFAULT_IDS]).toEqual(["working", "permitted"]);
    const state = { ...NO_FILTER, statuses: selectionOrNull([...STATUS_DEFAULT_IDS], ["working", "permitted", "upcoming"]) };
    expect(matchesFilters({ status: "working" }, state)).toBe(true);
    expect(matchesFilters({ status: "upcoming" }, state)).toBe(false);
    expect(JSON.stringify(attributeFilterExpr(state))).not.toContain("upcoming");
  });
  it("全關（空陣列）什麼都不符合", () => {
    const state = { ...NO_FILTER, pipes: [] as string[] };
    expect(matchesFilters({ pipe_group: "power" }, state)).toBe(false);
    expect(JSON.stringify(attributeFilterExpr(state))).toContain("__none__");
  });
  it("三個條件是 AND", () => {
    const state = { statuses: ["working"], pipes: ["power"], counties: ["臺北市"] };
    expect(matchesFilters({ status: "working", pipe_group: "power", county: "臺北市" }, state)).toBe(true);
    expect(matchesFilters({ status: "working", pipe_group: "water", county: "臺北市" }, state)).toBe(false);
    const expr = attributeFilterExpr(state) as unknown[];
    expect(expr[0]).toBe("all");
    expect(expr).toHaveLength(4);
  });
});

describe("類別色（C-5 色盤，不另挑色）", () => {
  it("八個類別兩種底圖都互不相同；其他工程與未提供不共用", () => {
    for (const dark of [true, false]) {
      const colors = PIPE_GROUP_IDS.map((g) => pipeGroupColor(g, dark));
      expect(new Set(colors).size).toBe(PIPE_GROUP_IDS.length);
      expect(pipeGroupColor("other", dark)).not.toBe(pipeGroupColor("unknown", dark));
    }
  });
  it("七類取自 MAP_CATEGORICAL、未提供＝中性灰", () => {
    for (const dark of [true, false]) {
      const pal = dark ? MAP_CATEGORICAL.dark : MAP_CATEGORICAL.light;
      for (const g of PIPE_GROUP_IDS) {
        const c = pipeGroupColor(g, dark);
        if (g === "unknown") expect(c).toBe(dark ? MAP_CATEGORICAL.neutral.dark : MAP_CATEGORICAL.neutral.light);
        else expect((pal as readonly string[]).includes(c)).toBe(true);
      }
    }
  });
  it("「其他工程」用第 7 色（索引 7）", () => {
    expect(pipeGroupColor("other", true)).toBe(MAP_CATEGORICAL.dark[7]);
  });
  it("未知類別落到中性灰", () => {
    expect(pipeGroupColor("???", true)).toBe(MAP_CATEGORICAL.neutral.dark);
    const expr = pipeGroupColorExpr(true);
    expect(expr[expr.length - 1]).toBe(MAP_CATEGORICAL.neutral.dark);
  });
});

describe("popup 純函式", () => {
  it("標題：地點優先，沒有就用路線＋樁號", () => {
    expect(excavationTitle({ location: "中山路 1 號", road: "台1", mileage: "10K" })).toBe("中山路 1 號");
    expect(excavationTitle({ road: "台1", mileage: "10K+200" })).toBe("台1 10K+200");
    expect(excavationTitle({})).toBe("");
  });
  it("核准期間缺值不顯示、缺一邊用破折號，不補 0", () => {
    expect(approvedRange({})).toBeNull();
    expect(approvedRange({ approved_start: "2026-11-30", approved_end: "2027-01-08" })).toBe("2026-11-30 ～ 2027-01-08");
    expect(approvedRange({ approved_start: "2026-11-30" })).toBe("2026-11-30 ～ —");
  });
  it("長寬面積只組有值的欄位", () => {
    expect(sizeParts({})).toBeNull();
    expect(sizeParts({ length_m: 12.5, width_m: "3" })).toEqual({ length: 12.5, width: 3 });
    expect(sizeParts({ area_text: "約 20 平方公尺" })).toEqual({ areaText: "約 20 平方公尺" });
  });
  it("資料時間用台北時間", () => {
    expect(formatTaipeiMinute(Date.parse("2026-12-01T16:30:00Z"))).toBe("2026-12-02 00:30");
    expect(formatTaipeiMinute("abc")).toBeNull();
  });
});
