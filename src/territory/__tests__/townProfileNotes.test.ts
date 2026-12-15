/**
 * 鄉鎮檔案：各數字的說明預設收合（站主 2026-12-15）。純 SSR 渲染（專案測試沒有 DOM 環境）：
 * 預設看不到說明文字、按鈕帶 aria-expanded=false；展開（defaultOpen）後文字才出現；鍵盤靠原生 <button>。
 * 資料段讀 gitignored 的鄉鎮檔案，CI 沒有檔就略過。
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { DARK_FEATURE, FeatureThemeProvider } from "../../components/featureInfo/featureTheme";
import { Row, SectionNotes, TableBlock } from "../TownProfile";
import { buildSections, type ProfileCtx, type ProfileRow, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261222.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const SAMPLE = ["63000030", "10009080", "63000040", "10008020", "09020060"]; // 大安、大埤、中山、埔里、烏坵
const wrap = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(FeatureThemeProvider, { palette: DARK_FEATURE, children: el }));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

const base: ProfileRow = { id: "x", name: "房價近一年變化", value: "+1.1", unit: "%", tight: true, position: null, rank: null, rankTitle: null, year: null, missing: null, notes: ["期間全文", "成交 1,098 筆"], bar: false, hint: null };

describe("說明收合元件", () => {
  it("列：預設只有按鈕（aria-expanded=false、aria-controls），說明文字不渲染；展開後出現", () => {
    const closed = wrap(createElement(Row, { row: base, t: DARK_FEATURE }));
    expect(closed).toContain("<button");
    expect(closed).toContain('type="button"');
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).toContain("aria-controls=");
    expect(closed).toContain("+1.1");
    expect(closed).not.toContain("期間全文");
    expect(closed).not.toContain("成交 1,098 筆");
    const open = wrap(createElement(Row, { row: base, t: DARK_FEATURE, defaultOpen: true }));
    expect(open).toContain('aria-expanded="true"');
    expect(open).toContain("期間全文");
    expect(open).toContain("成交 1,098 筆");
  });
  it("缺值原因不收合；沒有說明的列沒有按鈕", () => {
    const na = wrap(createElement(Row, { row: { ...base, value: null, missing: "實價登錄來源沒有標示行政區", notes: [] }, t: DARK_FEATURE }));
    expect(na).toContain("實價登錄來源沒有標示行政區");
    expect(na).not.toContain("<button");
  });
  it("段落註記預設收合", () => {
    const closed = wrap(createElement(SectionNotes, { notes: ["段落註記全文"], name: "居住", palette: DARK_FEATURE }));
    expect(closed).not.toContain("段落註記全文");
    expect(wrap(createElement(SectionNotes, { notes: ["段落註記全文"], name: "居住", palette: DARK_FEATURE, defaultOpen: true }))).toContain("段落註記全文");
  });
});

const HAS = existsSync(PROFILES);
describe.skipIf(!HAS)("5 個樣本鄉鎮：預設看不到說明、展開後才出現（本機有檔才跑）", () => {
  const file = (HAS ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  for (const lang of ["zh-TW", "en"] as const) {
    it(`${lang}：列與小表的說明文字`, () => {
      const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
      const ctx: ProfileCtx = {
        t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
        fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
        lang, schema: file._schema, towns: file.towns, bizName: (c) => file._schema.industry_div[c] ?? c, countyName: (z) => z,
      };
      let checked = 0;
      for (const code of SAMPLE) for (const s of buildSections(file.towns[code]!, ctx)) {
        for (const r of [...s.rows, ...s.more]) {
          if (r.notes.length === 0) continue;
          const closed = wrap(createElement(Row, { row: r, t: DARK_FEATURE }));
          const open = wrap(createElement(Row, { row: r, t: DARK_FEATURE, defaultOpen: true }));
          for (const n of r.notes) { expect(closed, `${code} ${r.id}`).not.toContain(esc(n)); expect(open, `${code} ${r.id}`).toContain(esc(n)); }
          checked++;
        }
        for (const tb of [...s.tables, ...s.moreTables]) {
          const closed = wrap(createElement(TableBlock, { tb, palette: DARK_FEATURE }));
          const open = wrap(createElement(TableBlock, { tb, palette: DARK_FEATURE, defaultOpen: true }));
          for (const n of tb.notes) { expect(closed, `${code} ${tb.id}`).not.toContain(esc(n)); expect(open, `${code} ${tb.id}`).toContain(esc(n)); }
          for (const r of tb.rows) for (const n of [r.aux, ...r.notes]) if (n) { expect(closed, `${code} ${tb.id} ${r.id}`).not.toContain(esc(n)); expect(open, `${code} ${tb.id} ${r.id}`).toContain(esc(n)); }
          checked++;
        }
        if (s.notes.length) {
          expect(wrap(createElement(SectionNotes, { notes: s.notes, name: s.heading, palette: DARK_FEATURE }))).not.toContain(esc(s.notes[0]!));
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(20);
    });
  }
});
