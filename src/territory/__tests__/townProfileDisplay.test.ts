/**
 * 鄉鎮檔案十一段改版的回歸：5 個鄉鎮（臺北中山、埔里、烏坵、瑪家、池上）×三語，
 * 每個數字、名次文字、句子與改版前（六段）逐字相同；只有「整段沒有有值欄位」的段落可以消失。
 * 基準：fixtures/townProfileDisplay.baseline.json（改版前以同一份 20261214 資料產生）。
 * town_profiles 檔被 gitignore（CI 沒有），檔案不在時略過。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { buildSections, hiLoRows, leadSentence, rowValueText, similarTowns, townTitle, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const DATA = join(root, "public/geo/h3_territory/town_profiles_20261214.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CODES = { 臺北中山: "63000040", 埔里: "10008020", 烏坵: "09020060", 瑪家: "10013280", 池上: "10014060" };

interface BaseRow { id: string; name: string; value: string | null; rank: string | null; rankTitle: string | null; position: number | null }
interface BaseSection { id: string; intro: string | null; notes: string[]; rows: BaseRow[] }
interface Base { title: string; lead: string; sections: BaseSection[]; hi: unknown; lo: unknown; sim: unknown }

describe.skipIf(!existsSync(DATA))("鄉鎮檔案：十一段改版前後的顯示值", () => {
  const file = JSON.parse(readFileSync(DATA, "utf8")) as TownProfilesFile;
  const baseline = JSON.parse(readFileSync(join(__dirname, "fixtures/townProfileDisplay.baseline.json"), "utf8")) as Record<string, Base>;
  for (const lang of ["zh-TW", "en", "ja"] as const) {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    const ctx: ProfileCtx = {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: file._schema, towns: file.towns, bizName: (c) => file._schema.industry_div[c] ?? c, countyName: (zh) => zh,
    };
    for (const [label, code] of Object.entries(CODES)) {
      it(`${lang} ${label}：標題、定位句、前三後三、相似鄉鎮、每段的數字與名次與改版前相同`, () => {
        const base = baseline[`${lang}/${code}`]!;
        const town = file.towns[code]!;
        expect(townTitle(town, code, ctx)).toBe(base.title);
        expect(leadSentence(town, ctx, code)).toBe(base.lead);
        const pick = (rows: ReturnType<typeof hiLoRows>) => rows.map((r) => [r.id, rowValueText(r), r.rank]);
        expect(pick(hiLoRows(town.hi, town, ctx))).toEqual(base.hi);
        expect(pick(hiLoRows(town.lo, town, ctx))).toEqual(base.lo);
        expect(JSON.parse(JSON.stringify(similarTowns(town, ctx)))).toEqual(base.sim);

        const now = buildSections(town, ctx);
        const byId = new Map(now.map((s) => [s.id, s]));
        // 不會多出舊六段以外的段落（新段落尚未接資料）
        expect(now.every((s) => base.sections.some((b) => b.id === s.id))).toBe(true);
        for (const b of base.sections) {
          const s = byId.get(b.id as never);
          if (!s) {
            // 消失的段落：舊版所有列都是「未涵蓋」（人口與產業的開頭句本身是資料，不能消失）
            expect(b.rows.every((r) => r.value === null), `${lang} ${label} ${b.id} 被隱藏但舊版有值`).toBe(true);
            if (b.id === "population" || b.id === "work") expect(b.intro, `${lang} ${label} ${b.id}`).toBeNull();
            continue;
          }
          expect(s.intro, `${b.id} intro`).toBe(b.intro);
          expect(s.notes, `${b.id} notes`).toEqual(b.notes);
          const rows = [...s.rows, ...s.more].map((r) => ({ id: r.id, name: r.name, value: rowValueText(r), rank: r.rank, rankTitle: r.rankTitle, position: r.position }));
          expect(rows, `${b.id} rows`).toEqual(b.rows);
        }
        // 所有顯示值清單（含名次）：舊版所有有值列，新版一個不少
        const flat = (rows: { id: string; value: string | null; rank: string | null }[]) => rows.filter((r) => r.value !== null).map((r) => `${r.id}|${r.value}|${r.rank ?? ""}`).sort();
        expect(flat(now.flatMap((s) => [...s.rows, ...s.more].map((r) => ({ id: r.id, value: rowValueText(r), rank: r.rank }))))).toEqual(flat(base.sections.flatMap((s) => s.rows)));
      });
    }
  }
  it("烏坵：沒有有值欄位的段落整段隱藏", () => {
    const ids = buildSections(file.towns[CODES.烏坵]!, { t: ((k: string) => k) as ProfileCtx["t"], fmt: ((n: number) => String(n)) as ProfileCtx["fmt"], lang: "zh-TW", schema: file._schema, towns: file.towns, bizName: (c) => c, countyName: (z) => z }).map((s) => s.id);
    expect(ids).not.toContain("hazard");
    expect(ids).not.toContain("flow");
    expect(ids).not.toContain("politics");
  });
});
