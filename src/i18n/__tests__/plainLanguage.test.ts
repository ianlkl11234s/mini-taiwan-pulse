/**
 * 白話守門（design-system spec §6.7）：中文介面字串不出現工程用語，錯誤訊息不把程式錯誤直接印給使用者。
 *
 * 紅燈怎麼辦：照 spec §6.7 的對照表改寫。確實是正當用法（例：河川的「上游」）才把 key 加進
 * `plainLanguage.allow.json`；清單裡已經不需要的 key 也會紅燈，請刪掉。
 */
import { describe, expect, it } from "vitest";
import allow from "./plainLanguage.allow.json";

const files = import.meta.glob<Record<string, string>>("../locales/zh-TW/*.json", { eager: true, import: "default" });
const messages = Object.assign({}, ...Object.values(files)) as Record<string, string>;

const JARGON = /(?<![A-Za-z{])(canonical|geometry|coverage|null|schema|taxonomy|polygon|segment|fallback|bbox|payload|metadata|raster|membership|pending|popup|zoom|cluster|HOLD)(?![A-Za-z}])|上游|快照|粒度|幾何|(?<![A-Za-z])z\s*[<>≥≤]/i;
const RAW_ERROR = /(失敗|無法|沒有載入).*\{(error|message|msg|reason)\}/;

export function plainLanguageHits(all: Record<string, string>): string[] {
  return Object.entries(all).filter(([, text]) => JARGON.test(text) || RAW_ERROR.test(text)).map(([key]) => key).sort();
}

describe("白話守門（spec §6.7）", () => {
  const hits = plainLanguageHits(messages);
  it("新字串不用工程用語、不直接印程式錯誤", () => {
    expect(hits.filter((key) => !allow.includes(key)).map((key) => `${key}：${messages[key]}`)).toEqual([]);
  });
  it("例外清單沒有過期的 key", () => {
    expect(allow.filter((key) => !hits.includes(key))).toEqual([]);
  });
  it("抓得到工程用語與原始錯誤，不誤判插值變數", () => {
    expect(plainLanguageHits({ a: "點 polygon 看罰則", b: "載入失敗：{error}", c: "放大後顯示", d: "{coverage}" })).toEqual(["a", "b"]);
  });
});
