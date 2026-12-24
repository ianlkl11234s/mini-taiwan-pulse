/**
 * 英文介面：鄉鎮名要用官方英譯、來源行要有三語。讀 gitignored 的資料檔，CI 沒有檔就略過資料段。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { CATEGORY_I18N, SCORE_TEXT_I18N } from "../cardTextTranslations";
import { SOURCE_LABEL_I18N } from "../sourceLabelTranslations";
import { buildSections, hiLoRows, leadSentence, rowsOf, similarTowns, townTitle, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const ATTRS = join(root, "public/geo/h3_territory/attributes_20261215.json");
const load = (lang: string, f = "territory"): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, `${f}.json`), "utf8"));
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const HANT_ONLY = /[鄉縣沒與點這為說從們來對會還體號樣處應當關證據價顯變區]/;
const SAMPLE = ["10009080", "63000030", "63000010", "10015110", "09007020"]; // 大埤、大安、松山、秀林、北竿

describe("來源行三語表", () => {
  it("英文沒有漢字、日文沒有繁體專用字", () => {
    for (const [zh, v] of Object.entries(SOURCE_LABEL_I18N)) {
      expect(v.en, zh).not.toMatch(CJK);
      expect(v.ja, zh).not.toMatch(HANT_ONLY);
      expect(v.en.length && v.ja.length, zh).toBeGreaterThan(0);
    }
  });
  it.skipIf(!existsSync(ATTRS))("attributes 檔每個 source_label、分數提示、類別值都有譯文", () => {
    type A = { key: string; source_label?: string; note?: string; formula?: string; level_formula?: Record<string, string>; categories?: { label: string }[] };
    const attrs = JSON.parse(readFileSync(ATTRS, "utf8")).attributes as A[];
    const miss = [...new Set(attrs.map((a) => a.source_label).filter((s): s is string => !!s && !SOURCE_LABEL_I18N[s]))];
    expect(miss).toEqual([]);
    const scores = attrs.filter((a) => /^score_[a-z]+$/.test(a.key));
    const texts = scores.flatMap((a) => [a.note, a.formula, ...Object.values(a.level_formula ?? {})]).filter((x): x is string => !!x);
    expect(texts.filter((x) => !SCORE_TEXT_I18N[x])).toEqual([]);
    const cats = attrs.filter((a) => a.key === "crop_top" || a.key === "complaint_top").flatMap((a) => a.categories ?? []).map((c) => c.label);
    expect(cats.filter((x) => !CATEGORY_I18N[x])).toEqual([]);
  });
});

describe.skipIf(!existsSync(PROFILES))("鄉鎮英文名（本機有檔才跑）", () => {
  const profiles = (existsSync(PROFILES) ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  const places = load("en", "enums.place");
  const locales = [load("en"), load("zh-TW")];
  const ctx: ProfileCtx = {
    t: ((k: string, v?: Record<string, string | number>) => translate(locales, "en-US", k, v)) as ProfileCtx["t"],
    fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat("en-US", o).format(n)) as ProfileCtx["fmt"],
    lang: "en", schema: profiles._schema, towns: profiles.towns, bizName: (c) => profiles._schema.industry_div[c] ?? c,
    countyName: (zh, code) => places[`enum.place.${code}`] ?? places[`enum.place.${zh}`] ?? zh,
  };

  it("368 個鄉鎮都有英文名、無漢字", () => {
    const entries = Object.entries(profiles.towns);
    expect(entries.length).toBe(368);
    for (const [code, t] of entries) {
      expect(places[`enum.place.${code}`], code).toBe(t.en);
      expect(t.en, code).toBeTruthy();
      expect(t.en, code).not.toMatch(CJK);
    }
  });

  it("5 個樣本鄉鎮：標題、定位句、相似鄉鎮、高低項在英文下沒有漢字", () => {
    for (const code of SAMPLE) {
      const t = profiles.towns[code]!;
      const texts = [townTitle(t, code, ctx), leadSentence(t, ctx, code)];
      for (const s of similarTowns(t, ctx)) texts.push(s.name);
      for (const r of [...hiLoRows(t.hi, t, ctx), ...hiLoRows(t.lo, t, ctx)]) texts.push(r.name, r.value ?? "", r.unit);
      for (const sec of buildSections(t, ctx)) for (const r of rowsOf(sec)) texts.push(r.name, r.list ? "" : r.value ?? "", r.unit);
      for (const s of texts) expect(String(s ?? ""), `${code}: ${s}`).not.toMatch(CJK);
    }
  });
});
