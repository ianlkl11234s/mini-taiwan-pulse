/**
 * 房價五年變化與逐年單價（資料 20261222）。讀 gitignored 的資料檔；CI 沒有檔時 describe 本體不讀檔、整段略過。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { SECTION_DEFS } from "../townProfileSections";
import { buildBlock, buildSections, rowsOf, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";
import type { TownDetailsFile } from "../townProfileDetails";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const DETAILS = join(root, "public/geo/h3_territory/town_details_20261224.json");
const load = (lang: string, f = "territory"): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, `${f}.json`), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const DAAN = "63000030", DAPI = "10009080", HSINCHU_EAST = "10018010";

describe("設定：房價五年變化與逐年單價放在居住段的展開裡", () => {
  it("price5y 與 price_yoy 同在展開；hp 折線在展開的圖表區", () => {
    const h = SECTION_DEFS.find((s) => s.id === "housing")!;
    expect(h.more).toEqual(expect.arrayContaining(["price_yoy", "price5y"]));
    expect(h.main).not.toContain("price5y");
    expect(h.blocks?.more).toContain("hp");
  });
});

describe("地名表：英文譯名", () => {
  it("沒有黏在一起的「…District／Township」（TaoyuanDistrict 類筆誤）", () => {
    const en = load("en", "enums.place");
    expect(en["enum.place.桃園區"]).toBe("Taoyuan District");
    expect(Object.values(en).filter((v) => /[a-z](District|Township)$/.test(v))).toEqual([]);
  });
});

const HAS = existsSync(PROFILES) && existsSync(DETAILS);
describe.skipIf(!HAS)("房價（本機有檔才跑）", () => {
  const profiles = (HAS ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  const details = (HAS ? JSON.parse(readFileSync(DETAILS, "utf8")) : { towns: {}, _schema: {} }) as TownDetailsFile;
  const mk = (lang: "zh-TW" | "en" | "ja"): ProfileCtx => {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    return {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: profiles._schema, towns: profiles.towns, bizName: (c) => profiles._schema.industry_div[c] ?? c, countyName: (z) => z,
    };
  };
  const row = (code: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") =>
    buildSections(profiles.towns[code]!, mk(lang)).flatMap((s) => rowsOf(s)).find((r) => r.id === "price5y");

  it("大安 price5y ≈ +19.3%，帶正負號、不排名", () => {
    const r = row(DAAN)!;
    expect(r.value).toBe("+19.3");
    expect(r.rank).toBeNull();
    expect(Math.abs(profiles.towns[DAAN]!.asp!.price5y!.v! - 19.3)).toBeLessThan(0.05);
  });
  it("大埤為負值時寫「−」", () => {
    expect(row(DAPI)!.value).toMatch(/^−\d/);
  });
  it("新竹市東區 price5y 是 null，畫面顯示原因而不是 0", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const r = row(HSINCHU_EAST, lang)!;
      expect(r.value, lang).toBeNull();
      expect(r.missing, lang).toBeTruthy();
      if (lang === "en") expect(r.missing).not.toMatch(CJK);
    }
  });
  it("大埤 hp 有 2020 與 2025 的值；筆數不足的年份是 null、不是 0", () => {
    const hp = details.towns[DAPI]!.hp!;
    expect(hp.years).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    expect(hp.med[0]).toBeGreaterThan(0);
    expect(hp.med[5]).toBeGreaterThan(0);
    for (const [i, n] of hp.n.entries()) if ((n ?? 0) < 30) expect(hp.med[i], `${hp.years[i]}`).toBeNull();
    expect(hp.med.filter((v) => v === 0)).toEqual([]);
  });
  it("hp 區塊三語都有標題與兩行註記；英文沒有中文（含價格列與缺值原因，368 鄉鎮）", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const b = buildBlock("hp", profiles.towns[DAAN]!, mk(lang))!;
      expect(b.title).toBeTruthy();
      expect(b.footnotes).toHaveLength(2);
      if (lang === "zh-TW") expect(b.footnotes![0]).toBe("按交易年統計，2025 年可歸入鄉鎮的樣本約為 2024 年的一半。較晚登錄的交易仍會補入，物件組成也會影響中位數。");
      if (lang === "zh-TW") expect(b.footnotes![1]).toBe("2026 年只到 9 月，且最後幾個月登錄不完整");
      if (lang === "en") for (const s of [b.title, ...b.footnotes!]) expect(s).not.toMatch(CJK);
    }
    const ctx = mk("en");
    for (const [code, t] of Object.entries(profiles.towns)) {
      const r = row(code, "en")!;
      for (const s of [r.value ?? "", r.unit, r.name, r.missing ?? "", ...r.notes]) expect(s, code).not.toMatch(CJK);
      expect(buildBlock("hp", t, ctx), code).not.toBeNull();
    }
  });
});
