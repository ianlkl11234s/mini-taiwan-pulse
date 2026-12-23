import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readableJpStatus } from "../japanPanels";

const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(process.cwd(), "src/i18n/locales", lang, "popup.japan.json"), "utf8"));

describe("日本觀光 popup 的狀態碼", () => {
  for (const lang of ["zh-TW", "en", "ja"]) {
    const msgs = load(lang);
    const t = ((k: string) => msgs[k] ?? `MISSING:${k}`) as never;
    it(`${lang}：位置精度與授權碼翻成使用者語言，名稱比對與行政區中心點可區分`, () => {
      const hold = readableJpStatus("HOLD_GEOMETRY", t), admin = readableJpStatus("ADMIN_OR_OTHER_CENTROID", t), name = readableJpStatus("NAME_MATCH", t);
      for (const v of [hold, admin, name, readableJpStatus("LICENSE_UNVERIFIED", t), readableJpStatus("NON_COMMERCIAL_ONLY", t)]) {
        expect(v).not.toBe("");
        expect(v).not.toMatch(/MISSING|_/);
      }
      expect(new Set([hold, admin, name]).size).toBe(3);
    });
  }
  it("其他內部碼仍不外露；一般文字原樣", () => {
    const t = (() => "x") as never;
    expect(readableJpStatus("PARTIAL_DEDUP_CONSERVATIVE", t)).toBe("");
    expect(readableJpStatus("source_polygon", t)).toBe("");
    expect(readableJpStatus("僅供參考", t)).toBe("僅供參考");
    expect(readableJpStatus(null, t)).toBe("");
  });
});
