/**
 * 地方輪廓「狀態」清單（含各大類屬性）按鈕的 hover 提示（title）：英日文介面不可出現中文。
 * title ＝ attrHint ＋「涵蓋：…」（TerritoryPanel ItemRow）；attributes 檔在 gitignored 的 public/，檔案不在時略過。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { attrHint, coverageText, levelFormula, levelNote, type TerritoryAttribute } from "../territoryAttributes";
import { ATTR_TEXT_I18N } from "../attrNoteTranslations";

const root = join(__dirname, "..", "..", "..");
const FILE = join(root, "public/geo/h3_territory/attributes_20261215.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
// 日文可用的漢字很多；用「繁體中文專有字」當檢查（這些字日文不會這樣用）
const ZH_ONLY = /[鄉縣沒與點這為說從們來對會還體號樣處應當關證據價顯變區]/;

describe("狀態清單 title 的三語（attrHint＋涵蓋）", () => {
  it("每句有說明的中文原句，在英日文表裡都有譯文，且英文沒有 CJK", () => {
    for (const [zh, p] of Object.entries(ATTR_TEXT_I18N)) {
      expect(CJK.test(p.en), `en: ${zh.slice(0, 20)}`).toBe(false);
      expect(p.ja.length, zh.slice(0, 20)).toBeGreaterThan(0);
      expect(ZH_ONLY.test(p.ja), `ja: ${p.ja.slice(0, 30)}`).toBe(false);
    }
  });

  const HAS = existsSync(FILE);
  describe.skipIf(!HAS)("實際 attributes 檔（本機有檔才跑）", () => {
    const attrs = (HAS ? JSON.parse(readFileSync(FILE, "utf8")).attributes : []) as TerritoryAttribute[];
    const T = (lang: "en" | "ja") => {
      const locales = [load(lang), load("zh-TW")];
      return {
        allExcept: (list: string) => translate(locales, INTL[lang], "territory.allExcept", { list }),
        coverageOnly: (areas: string) => translate(locales, INTL[lang], "territory.coverageOnly", { areas }),
      };
    };
    const titleOf = (a: TerritoryAttribute, level: string, lang: "en" | "ja") => {
      const t = T(lang);
      const cov = coverageText(a, t.allExcept, lang);
      return [attrHint(a, level, lang), cov ? t.coverageOnly(cov) : null].filter(Boolean).join("\n");
    };

    it("全部屬性 × 全部等級：英文 title 沒有中文；日文沒有繁體中文專有字；有中文說明的屬性不會變成空白", () => {
      let n = 0;
      for (const a of attrs) for (const level of a.levels ?? ["town"]) {
        const en = titleOf(a, String(level), "en"), ja = titleOf(a, String(level), "ja");
        expect(CJK.test(en), `en ${a.key} ${level}: ${en.slice(0, 60)}`).toBe(false);
        expect(ZH_ONLY.test(ja), `ja ${a.key} ${level}: ${ja.slice(0, 60)}`).toBe(false);
        if (levelNote(a, String(level)) || levelFormula(a, String(level))) { expect(en.length, `en 空白 ${a.key} ${level}`).toBeGreaterThan(0); expect(ja.length, `ja 空白 ${a.key} ${level}`).toBeGreaterThan(0); }
        n++;
      }
      expect(n).toBeGreaterThan(500);
    });

    it("應變速度（score_response）的提示在英文介面是英文", () => {
      const a = attrs.find((x) => x.key === "score_response")!;
      expect(attrHint(a, "town", "en")).toMatch(/nearest fire station/i);
      expect(attrHint(a, "town", "zh-TW")).toContain("只反映到最近消防隊");
    });
  });
});
