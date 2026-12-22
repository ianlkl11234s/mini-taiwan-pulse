import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { buildTable, type AspectDef, type ProfileCtx, type TownProfile, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const load = (l: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", l, "territory.json"), "utf8"));
const LOCALES = [load("zh-TW")];
const aspect = (zh: string, year?: string): AspectDef => ({ zh, en: zh, ja: zh, unit: "km", decimals: 1, kind: "number", ranked: false, year });
const mkCtx = (years: Record<string, string | undefined>): ProfileCtx => {
  const aspects: Record<string, AspectDef> = {};
  for (const [k, y] of Object.entries(years)) aspects[k] = aspect(k, y);
  const schema = { n_towns: 1, scores_order: [], indicators: {}, industry_div: {}, aspects } as unknown as TownProfilesFile["_schema"];
  return {
    t: ((k: string, v?: Record<string, string | number>) => translate(LOCALES, "zh-TW", k, v)) as ProfileCtx["t"],
    fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat("zh-TW", o).format(n)) as ProfileCtx["fmt"],
    lang: "zh-TW", schema, towns: {}, bizName: (c) => c, countyName: (z) => z,
  };
};
const town = { co: "X", tw: "Y", en: "Y", ty: "town", sc: [], ind: {}, asp: { dist_elem: { v: 1.2, x: { n: 3 } }, dist_police: { v: 2.5, x: { n: 1 } }, dist_fire: { v: 3.1, x: { n: 2 } } } } as unknown as TownProfile;

describe("距離表年份", () => {
  it("各列年份一致：放表頭，列內不重複寫", () => {
    const tb = buildTable("dist", town, mkCtx({ dist_elem: "2024", dist_police: "2024", dist_fire: "2024" }))!;
    expect(tb.year).toBe("2024 年");
    expect(tb.rows.every((r) => !r.year)).toBe(true);
  });
  it("各列年份不同：表頭不寫年份，各列寫自己的年份", () => {
    const tb = buildTable("dist", town, mkCtx({ dist_elem: "2024", dist_police: "2026-06", dist_fire: "2026-07" }))!;
    expect(tb.year).toBeNull();
    const by = Object.fromEntries(tb.rows.map((r) => [r.id, r.year]));
    expect(by.dist_elem).toBe("2024 年");
    expect(by.dist_police).toBe("2026 年 6 月");
    expect(by.dist_fire).toBe("2026 年 7 月");
  });
});
