import { expect, it } from "vitest";
import type { AqiStation } from "../../../../types";
import { noteFor, noteKey, parseBrief } from "../aiBrief";
import { overviewHeadline, unknownItem, waterItem, type PlainItem } from "../livelihoodItems";
import { airItem } from "../situationItems";

const now = Date.parse("2026-12-22T11:12:00+08:00");
const outage = (county: string, town: string, homes = "100") => ({
  案件編號: "a" + town, 案件日期時間: "2026-12-22 09:00:00", 恢復日期時間: "2026-12-22 18:30:00", 案件類型: "非計畫性",
  影響戶數: homes, 影響縣市: county, 影響行政區: town, 停水原因: "[管線搶修]",
});

it("不同地點的停水不共用 AI 說明；同地點戶數變動仍是同一件事", () => {
  const tainan = waterItem([outage("臺南市", "東區", "100")] as never, now);
  const kaohsiung = waterItem([outage("高雄市", "三民區", "100")] as never, now);
  expect(noteKey(tainan)).not.toBe(noteKey(kaohsiung));
  expect(noteKey(tainan)).toBe(noteKey(waterItem([outage("臺南市", "東區", "900")] as never, now)));
  const b = parseBrief(JSON.stringify({
    version: 1, generated_at: "2026-12-22T00:00:00Z", expires_at: "2026-12-22T14:00:00Z",
    notes: [{ key: noteKey(tainan), text: "x", sources: [{ title: "a", url: "https://a.example" }] }],
  }));
  expect(noteFor(b, tainan, now)).not.toBeNull();
  expect(noteFor(b, kaohsiung, now)).toBeNull();
});

const item = (state: PlainItem["state"]): PlainItem => ({ id: state, name: state, state, tag: state === "unknown" ? "無法判斷" : "", title: "", rows: [] });
it("總覽標題：全是 unknown 不說平常；有異常時不宣稱沒有影響", () => {
  expect(overviewHeadline([unknownItem("a", "A", "x"), unknownItem("b", "B", "x")]).title).toBe("目前還無法判斷");
  expect(overviewHeadline([item("unknown"), item("normal")]).title).toBe("查得到的項目都在平常範圍");
  expect(overviewHeadline([item("normal")]).title).toBe("目前都在平常範圍");
  expect(overviewHeadline([item("unusual"), item("unknown")]).title).toContain("查得到的項目裡沒有影響生活的事");
  expect(overviewHeadline([item("unusual")]).title).toBe("沒有影響生活的事，1 項和平常不同");
  expect(overviewHeadline([item("unusual"), item("unknown")]).note).toContain("無法判斷");
});

it("空氣：部分測站缺資料時不宣稱全台都在 100 以下", () => {
  const iso = new Date(now - 3600000).toISOString();
  const st = (aqi: number | null, id = "1") => ({ stationId: id, stationName: "嘉義" + id, county: "嘉義市", lon: 120, lat: 23, aqi, observedAt: iso }) as AqiStation;
  const part = airItem([st(40), st(null, "2")], now);
  expect(part.state).toBe("normal");
  expect(part.title).not.toContain("全台");
  expect(part.title).toContain("有資料的 1 個測站");
  expect(part.rows.some((r) => r.label === "涵蓋" && r.text.includes("1 個測站"))).toBe(true);
  expect(airItem([st(40), st(50, "2")], now).title).toContain("全台");
});
