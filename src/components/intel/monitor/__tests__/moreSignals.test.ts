import { expect, it } from "vitest";
import type { PublicHealthWeek } from "../../../../data/intelLoaders";
import { diseaseItem } from "../livelihoodItems";
import { firingItem, securityItems } from "../situationItems";

const now = Date.parse("2026-12-22T12:00:00+08:00");
const report = (yoy: number | null, spark: (number | null)[], week = 50) =>
  ({ week, diseases: [{ id: "flu", label: "類流感", spark, yoy, week }] }) as unknown as PublicHealthWeek;

it("傳染病：比去年多兩成且高於前幾週才算比平常多", () => {
  expect(diseaseItem(report(30, [100, 110, 105, 140]), now)).toMatchObject({ state: "unusual", title: "類流感急診比去年同週多" });
  expect(diseaseItem(report(30, [180, 170, 160, 140]), now).state).toBe("normal");
  expect(diseaseItem(report(5, [100, 110, 105, 140]), now).state).toBe("normal");
});
it("傳染病：讀不到、太舊、去年沒資料都不寫成平常", () => {
  expect(diseaseItem(null, now).state).toBe("unknown");
  expect(diseaseItem(report(5, [1, 2, null]), now).state).toBe("unknown");
  expect(diseaseItem(report(5, [1, 2, 3], 44), now).title).toContain("太舊");
  expect(diseaseItem(report(null, [1, 2, 3]), now)).toMatchObject({ state: "unknown", tag: "還不能比" });
});
it("公務船：沒讀到和 0 艘分開，排在共機後面", () => {
  const days = Array.from({ length: 12 }, (_, i) => ({ day: `2026-12-${String(i + 10).padStart(2, "0")}`, value: i === 11 ? 6 : 1 }));
  const items = securityItems({}, now, { ships: days });
  expect(items.map((i) => i.id)).toEqual(["plaBoard", "officialShips", "vesselZone", "isrSatellitePasses"]);
  expect(items[1]).toMatchObject({ state: "unusual", title: "昨天 6 艘，平常約 1", card: "plaBoard" });
  expect(securityItems({}, now, { ships: null })[1]!.state).toBe("unknown");
  expect(securityItems({}, now)).toHaveLength(3);
});
it("射擊公告：只算今天在時段內的，同一則多塊範圍只算一次", () => {
  const f = (code: string, from: string, to: string, kind = "射擊公告") =>
    ({ properties: { notice_kind: kind, notice_code: code, title: `射擊公告(東區)--${code}海域`, windows: JSON.stringify([{ from, to }]) } });
  const today = ["2026-12-21T08:00:00+08:00", "2026-12-23T17:00:00+08:00"] as const;
  const item = firingItem([f("甲", ...today), f("甲", ...today), f("乙", "2027-01-06T06:00:00+08:00", "2027-01-13T23:59:00+08:00"), f("丙", ...today, "礙航公告"), { properties: null }], now);
  expect(item).toMatchObject({ state: "unknown", tag: "還不能比", title: "今天有 1 則海上射擊公告在時段內" });
  expect(item.rows[0]!.text).toBe("甲海域");
  expect(firingItem([], now).title).toBe("今天沒有海上射擊公告");
  expect(firingItem(null, now).tag).toBe("無法判斷");
});
