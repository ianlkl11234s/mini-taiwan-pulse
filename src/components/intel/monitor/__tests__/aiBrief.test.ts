import { expect, it } from "vitest";
import { noteFor, noteKey, parseBrief, summaryFor } from "../aiBrief";
import type { PlainItem } from "../livelihoodItems";

const now = Date.parse("2026-12-22T12:00:00+08:00");
const egg = (n: number, state: PlainItem["state"] = "unusual", what = "蛋價"): PlainItem => ({ id: "food", name: "食物價格", state, tag: "", title: `${what}比平常貴 ${n}%`, rows: [] });
const file = (o: Record<string, unknown> = {}) => JSON.stringify({
  version: 1, generated_at: "2026-12-22T00:00:00Z", expires_at: "2026-12-22T14:00:00Z",
  summary: { keys: [noteKey(egg(20))], text: "蛋價變貴" },
  notes: [{ key: noteKey(egg(20)), text: "據報導產量減少", sources: [{ title: "某報", url: "https://a.example" }] }], ...o,
});

it("數字更新仍是同一件事；換主題或解除後不顯示", () => {
  const b = parseBrief(file());
  expect(noteFor(b, egg(21), now)?.text).toBe("據報導產量減少");
  expect(noteFor(b, egg(20, "unusual", "菜價"), now)).toBeNull();
  expect(noteFor(b, egg(20, "normal"), now)).toBeNull();
  expect(summaryFor(b, [egg(22)], now)).toBe("蛋價變貴");
  expect(summaryFor(b, [], now)).toBeNull();
});
it("過期後不顯示", () => {
  expect(noteFor(parseBrief(file()), egg(20), now + 11 * 3600000)).toBeNull();
});
it("壞檔、沒有來源或來源不是 https 都不顯示", () => {
  expect(parseBrief("<html>")).toBeNull();
  expect(parseBrief(file({ version: 2 }))).toBeNull();
  expect(parseBrief(file({ notes: [{ key: "k", text: "x", sources: [{ title: "a", url: "javascript:1" }] }] }))!.notes).toEqual([]);
});
