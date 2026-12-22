import { expect, test } from "vitest";
import { gatheringItem, type Gathering, type Gatherings } from "../gatherings";

const now = Date.parse("2026-12-22T19:00:00+08:00");
const row = (name: string, start: string, more: Partial<Gathering> = {}): Gathering => ({
  name, category: "集會遊行", start_date: start, end_date: start, county: "臺北市", town: "中正區", lat: 25, lon: 121.5,
  status: "announced", sources: [{ name: "甲報", url: "https://example.com/" + name }], ...more,
});
const doc = (activities: Gathering[], more: Partial<Gatherings> = {}): Gatherings => ({
  generated_at: "2026-12-22T06:00:00Z", sources: { news: { ok: true } }, activities, ...more,
});

test("讀不到或過期寫無法判斷，空清單不寫成沒有活動", () => {
  expect(gatheringItem(null, now).tag).toBe("無法判斷");
  expect(gatheringItem(doc([], { generated_at: "2026-12-20T06:00:00Z" }), now).tag).toBe("無法判斷");
  expect(gatheringItem(doc([]), now).title).toBe("未來兩週沒有查到會影響交通的活動");
});

test("最近一場進標題，附來源連結；長期活動另列；太多時按日期合計", () => {
  const r = gatheringItem(doc([
    row("耶誕城", "2026-11-13", { end_date: "2026-12-27" }), row("愛國西路集會", "2026-12-23"), row("已結束", "2026-12-20"),
    ...["a", "b", "c", "d", "e", "f"].map((n) => row(n, "2026-12-31")),
  ]), now);
  expect(r.title).toBe("下一場是明天的愛國西路集會");
  expect(r.rows[0]).toEqual({ label: "明天", text: "愛國西路集會，臺北市中正區", href: "https://example.com/愛國西路集會" });
  expect(r.rows.find((x) => x.label === "之後")?.text).toBe("12/31 還有 2 場");
  expect(r.rows.find((x) => x.label === "進行中")?.text).toBe("耶誕城（到 12/27）");
  expect(JSON.stringify(r)).not.toContain("已結束");
});

test("取消的不當成下一場；沒有縣市的不上地圖；來源缺漏要講", () => {
  const r = gatheringItem(doc([
    row("甲", "2026-12-23", { status: "cancelled" }), row("嘉義遶境", "2026-12-25", { county: null, town: null, lat: null, lon: null }),
  ], { sources: { news: { ok: false } } }), now);
  expect(r.title).toBe("下一場是12/25的嘉義遶境");
  expect(r.rows[0]!.text).toContain("甲（取消）");
  expect(r.places?.map((p) => p.label)).toEqual(["甲（12/23）"]);
  expect(r.rows.find((x) => x.label === "怎麼看")?.text).toContain("可能不完整");
});

test("只剩進行中的活動時，標題不寫成沒有活動；進行中但已取消的不算", () => {
  const fair = { end_date: "2026-12-27" };
  expect(gatheringItem(doc([row("耶誕城", "2026-11-13", fair)]), now).title).toBe("耶誕城進行中，到 12/27；沒有查到接下來的新活動");
  expect(gatheringItem(doc([row("耶誕城", "2026-11-13", { ...fair, status: "cancelled" })]), now).title).toBe("未來兩週沒有查到會影響交通的活動");
});
