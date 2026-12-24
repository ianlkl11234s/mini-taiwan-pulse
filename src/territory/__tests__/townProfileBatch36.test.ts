/**
 * 鄉鎮檔案第 3–6 批（資料 20261220）：生活與照顧、產業、農漁牧與土壤、環境與災害、污染、族群、政治。
 * 讀 gitignored 的 town_profiles／town_details；CI 沒有檔，所以 describe 本體先判斷檔案存在才讀。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { DARK_FEATURE } from "../../components/featureInfo/featureTheme";
import { PresChart } from "../TownProfileCharts";
import type { TownDetailsFile } from "../townProfileDetails";
import { SECTION_DEFS } from "../townProfileSections";
import { buildSections, rowsOf, rowValueText, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const DETAILS = join(root, "public/geo/h3_territory/town_details_20261224.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const FANGYUAN = "10007230", DAAN = "63000030", LANYU = "10014160", XIULIN = "10015110", MAJIA = "10013280", UWU = "09020060";

describe("鄉鎮檔案設定：主畫面每段最多 6 個數字", () => {
  it("每段 main ≤ 6（站主拍板上限）", () => {
    for (const s of SECTION_DEFS) expect(s.main.length, s.id).toBeLessThanOrEqual(6);
  });
});

const HAS = existsSync(PROFILES) && existsSync(DETAILS);
describe.skipIf(!HAS)("鄉鎮檔案第 3–6 批：實際資料（本機有檔才跑）", () => {
  const profiles = (HAS ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  const details = (HAS ? JSON.parse(readFileSync(DETAILS, "utf8")) : { towns: {}, _schema: { labels: {} } }) as TownDetailsFile;
  const mk = (lang: "zh-TW" | "en" | "ja" = "zh-TW"): ProfileCtx => {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    return {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: profiles._schema, towns: profiles.towns, bizName: (c) => profiles._schema.industry_div[c] ?? c, countyName: (z) => z,
    };
  };
  const secs = (code: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildSections(profiles.towns[code]!, mk(lang));
  const rowOf = (code: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => secs(code, lang).flatMap((s) => rowsOf(s)).find((r) => r.id === id);
  const tableOf = (code: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => secs(code, lang).flatMap((s) => [...s.tables, ...s.moreTables]).find((t) => t.id === id);

  it("實際輸出：每段主畫面數字 ≤ 6（368 鄉鎮）", () => {
    for (const code of Object.keys(profiles.towns)) for (const s of secs(code)) expect(s.rows.length, `${code} ${s.id}`).toBeLessThanOrEqual(6);
  });

  it("人口段：主畫面五題＋金字塔，出生率與死亡率在展開", () => {
    const pop = secs(FANGYUAN).find((s) => s.id === "population")!;
    expect(pop.rows.map((r) => r.id)).toEqual(["reg_pop", "growth", "old", "solo_hh", "gfr"]);
    expect(pop.more.map((r) => r.id)).toEqual(["birth_rate", "death_rate"]);
    expect(pop.more.every((r) => r.spark)).toBe(true);
  });

  it("烏坵：距離表寫「鄉鎮內沒有據點」原因，不顯示 0 或空白", () => {
    const t = tableOf(UWU, "dist")!;
    for (const id of ["dist_elem", "dist_police", "dist_fire"]) {
      const r = t.rows.find((x) => x.id === id)!;
      expect(r.value, id).toBeNull();
      expect(r.missing, id).toContain("鄉鎮內沒有據點");
    }
    expect(t.rows.find((x) => x.id === "dist_ic")!.missing).toContain("離島不計");
    expect(tableOf(UWU, "dist", "en")!.rows.find((x) => x.id === "dist_elem")!.missing).not.toMatch(CJK);
  });

  it("距離表：名次只寫遠近、列出鄉鎮內幾處", () => {
    const t = tableOf(FANGYUAN, "dist")!;
    expect(t.rows.map((r) => r.id)).toEqual(["er", "dist_elem", "dist_police", "dist_fire", "dist_ic"]);
    expect(t.rows[1]!.value).toBe("0.97 公里");
    expect(t.rows[1]!.aux).toBe("鄉鎮內 10 處");
    expect(t.rows[4]!.aux).toBe("鄉鎮內沒有");
    for (const r of t.rows) expect(r.rank ?? "遠").toMatch(/遠|近/);
  });

  it("瑪家：沒有醫院，三種病床寫「鄉鎮內沒有醫院」，不是 0", () => {
    for (const id of ["bed_acute", "bed_chronic", "bed_psych"]) {
      const r = rowOf(MAJIA, id)!;
      expect(r.value, id).toBeNull();
      expect(r.missing, id).toBe("鄉鎮內沒有醫院");
    }
    expect(rowOf(MAJIA, "bed_acute", "en")!.missing).toBe("No hospital in the township");
    // 有醫院但沒有該類病床：0 就寫 0
    expect(rowOf(DAAN, "bed_chronic")!.value).toBe("0");
  });

  it("診所：沒有寫「沒有」；金融據點不足地區加註", () => {
    expect(rowOf(MAJIA, "clinic_peds")!.value).toBe("沒有");
    expect(rowOf(DAAN, "clinic_peds")!.value).toBe("23");
    expect(rowOf(XIULIN, "finance_branch")!.notes.join("")).toContain("金融據點不足地區");
    expect(rowOf(FANGYUAN, "finance_branch")!.notes.join("")).not.toContain("不足地區");
  });

  it("西醫師進前三／後三，名次寫高低", () => {
    expect(rowOf(FANGYUAN, "doctors")!.rank).toMatch(/低$/);
    expect(rowOf(DAAN, "doctors")!.rank).toMatch(/高$/);
  });

  it("花蓮縣（連江、金門）縣市長選舉：沒提名民進黨的鄉鎮寫「未提名」，附開票當晚統計說明", () => {
    for (const [code, t] of Object.entries(profiles.towns)) {
      const x = (t.asp?.mayor26?.x ?? {}) as Record<string, unknown>;
      if (x.dpp !== null && x.dpp !== undefined) continue;
      const row = tableOf(code, "mayor26")!.rows.find((r) => r.id === "dpp")!;
      expect(row.value, code).toBeNull();
      expect(row.missing, code).toBe("未提名");
    }
    const m = tableOf(XIULIN, "mayor26")!;
    expect(m.rows.find((r) => r.id === "dpp")!.missing).toBe("未提名");
    expect(m.rows.find((r) => r.id === "tpp")!.missing).toBe("未提名");
    expect(m.notes.join("")).toContain("開票當晚統計");
    expect(tableOf(XIULIN, "mayor26", "en")!.rows.find((r) => r.id === "dpp")!.missing).toBe("Not nominated");
  });

  it("政治：只寫黨名與得票率，固定順序，沒有名次、沒有「勝出」、沒有陣營字眼", () => {
    for (const code of [FANGYUAN, DAAN, XIULIN, UWU]) for (const lang of ["zh-TW", "en", "ja"] as const) {
      const s = secs(code, lang).find((x) => x.id === "politics")!;
      expect(s.rows.map((r) => r.id)).toEqual(["turnout26"]);
      const text = [...s.tables.flatMap((t) => [t.title, ...t.notes, ...t.rows.flatMap((r) => [r.name, r.value ?? "", r.aux ?? "", r.missing ?? "", r.rank ?? ""])]), ...s.notes].join("|");
      expect(text, `${lang} ${code}`).not.toMatch(/勝出|當選|泛藍|泛綠|藍營|綠營|win|won|bloc|camp|勝利/i);
      for (const t of s.tables) for (const r of t.rows) expect(r.rank, `${code} ${t.id} ${r.id}`).toBeNull();
    }
    expect(tableOf(FANGYUAN, "pres24")!.rows.map((r) => r.id)).toEqual(["dpp", "kmt", "tpp"]);
    expect(tableOf(FANGYUAN, "party24")!.rows.map((r) => r.id)).toEqual(["dpp", "kmt", "tpp", "npp"]);
    expect(tableOf(FANGYUAN, "pres24")!.rows[0]!.aux).toBe("和全國差 +3.3 個百分點");
    expect(tableOf(FANGYUAN, "pres24", "en")!.rows[0]!.aux).toBe("+3.3 points vs national");
    expect(tableOf(FANGYUAN, "mayor26")!.rows.find((r) => r.id === "tpp")!.missing).toBe("未提名");
  });

  it("總統三屆折線：資料有三屆、民眾黨 2016／2020 為空；畫面不畫 other；顏色避開藍綠", () => {
    const d = details.towns[FANGYUAN]!;
    expect(d.pres!.years).toEqual([2016, 2020, 2024]);
    expect(d.pres!.tpp.slice(0, 2)).toEqual([null, null]);
    const html = renderToStaticMarkup(createElement(PresChart, { detail: d, file: details, name: "x", lang: "zh-TW", theme: DARK_FEATURE, isDark: true, fmt: (n) => String(n) }));
    expect(html).toContain("民主進步黨"); expect(html).toContain("<polyline");
    expect(html).not.toContain("其他");
    expect(html).not.toMatch(/#2d82ff|#0c9743/i); // 類別色盤的藍與綠
    const none = renderToStaticMarkup(createElement(PresChart, { detail: null, file: details, name: "x", lang: "zh-TW", theme: DARK_FEATURE, isDark: true, fmt: (n) => String(n) }));
    expect(none).toContain("tp-detail-msg");
  });

  it("芳苑：雞 1,222 萬隻（五種各自列、不相加）；豬另行標「登記規模」", () => {
    const t = tableOf(FANGYUAN, "livestock")!;
    expect(t.rows.find((r) => r.id === "livestock_chicken")!.value).toBe("1,222 萬隻");
    expect(t.rows.find((r) => r.id === "livestock_goose")!.value).toBeNull();
    expect(t.rows.find((r) => r.id === "livestock_goose")!.missing).toContain("不足 3 場");
    expect(t.rows.some((r) => /合計|總計/.test(r.name))).toBe(false);
    const pig = t.rows.find((r) => r.id === "pig_registry")!;
    expect(pig.notes.join("")).toContain("登記規模");
    expect(pig.value).toContain("登記");
    expect(tableOf(FANGYUAN, "livestock", "en")!.rows.find((r) => r.id === "livestock_chicken")!.value).toBe("12.2 million birds");
    expect(tableOf(FANGYUAN, "livestock", "ja")!.rows.find((r) => r.id === "livestock_chicken")!.value).toBe("1,222 万羽");
  });

  it("臺北大安：沒有畜禽數字寫來源原因；沒有土壤調查寫原因；工廠少於 5 家不列產業", () => {
    const t = tableOf(DAAN, "livestock")!;
    const none = t.rows.find((r) => r.id === "livestock_none")!;
    expect(none.name).toBe("雞、鴨、鵝、羊"); // 牛是「不足 3 場」另列
    expect(none.missing).toContain("「-」");
    expect(none.value).toBeNull();
    expect(t.rows.find((r) => r.id === "livestock_cattle")!.missing).toContain("不足 3 場");
    expect(tableOf(UWU, "livestock")!.rows[0]!.name).toBe("雞、鴨、鵝、牛、羊");
    expect(rowOf(DAAN, "soil_top")!.missing).toContain("沒有土壤調查");
    expect(rowOf(DAAN, "soil_ph")).toBeUndefined();
    expect(rowValueText(rowOf(DAAN, "factory")!)).toBe("2 家");
  });

  it("農漁牧：土類名稱、pH、0% 不排名", () => {
    expect(rowValueText(rowOf(FANGYUAN, "soil_top")!)).toBe("粘板岩老沖積土 78%");
    expect(rowValueText(rowOf(FANGYUAN, "soil_top", "en")!)).toBe("Slate old alluvial soil 78%");
    expect(rowOf(FANGYUAN, "soil_ph")!.value).toBe("7.7");
    expect(rowOf(LANYU, "aqua_land")!.rank).toBeNull();
    expect(rowOf(LANYU, "aqua_land")!.value).toBe("0");
    expect(rowOf(XIULIN, "soil_top")!.missing).toContain("不到鄉鎮面積三成");
    expect(rowOf(FANGYUAN, "farmland")!.rank).toMatch(/高$/);
  });

  it("產業：工廠家數＋最多的產業（兩種語言）；0 家寫 0 不排名", () => {
    expect(rowOf(FANGYUAN, "factory")!.notes.join("")).toContain("塑膠製品製造業");
    expect(rowOf(FANGYUAN, "factory", "en")!.notes.join("")).toContain("Plastic products");
    expect(rowValueText(rowOf(LANYU, "factory")!)).toBe("0 家");
    expect(rowOf(LANYU, "factory")!.rank).toBeNull();
  });

  it("污染：PM2.5 附主要來源、不是濃度；列管場址有幾處或沒有；裁處與畜牧水污染只能當下限", () => {
    const pm = rowOf(FANGYUAN, "pm25")!;
    expect(pm.value).toBe("238.9"); expect(pm.unit).toBe("公噸／年");
    expect(pm.notes.join("")).toContain("主要來源：面源");
    expect(rowOf(FANGYUAN, "soilgw")!.value).toBe("沒有");
    expect(rowOf(FANGYUAN, "livestock_water")!.notes.join("")).toContain("下限");
    expect(rowOf(FANGYUAN, "penalty")!.notes.join("")).toContain("車輛");
    expect(secs(FANGYUAN).find((s) => s.id === "pollution")!.more.map((r) => r.id)).toEqual(expect.arrayContaining(["penalty", "livestock_water"]));
  });

  it("環境與災害：潛勢溪流條數附高潛勢；0 條寫 0", () => {
    expect(rowOf(XIULIN, "debris_streams")!.value).toBe("32");
    expect(rowOf(XIULIN, "debris_streams")!.notes.join("")).toContain("高潛勢 20 條");
    expect(rowOf(FANGYUAN, "debris_streams")!.value).toBe("0");
  });

  it("族群：原住民占比＋最大族、新住民子女、外來入籍、第一大姓；只有數字與名稱，沒有名次", () => {
    const e = secs(XIULIN).find((s) => s.id === "ethnic")!;
    expect(e.rows.map((r) => r.id)).toEqual(["indigenous", "nrc", "foreign_origin", "surname", "deity_top"]);
    for (const r of e.rows) expect(r.rank, r.id).toBeNull();
    expect(e.rows[0]!.notes.join("")).toContain("太魯閣族");
    expect(rowOf(UWU, "indigenous")!.notes.join("")).toContain("不列最多的族");
    expect(rowOf(UWU, "nrc")!.missing).toBe("沒有國中小學生");
    expect(rowValueText(rowOf(FANGYUAN, "surname")!)).toBe("洪 19.1%");
  });

  it("有利／不利只收資料端列的題（西醫師、PM2.5），中性題不進", () => {
    for (const t of Object.values(profiles.towns)) for (const id of [...t.hi, ...t.lo]) expect(["farmland", "aqua_land", "factory", "soil_top", "dist_elem", "dist_police", "dist_fire", "dist_ic"]).not.toContain(id);
  });

  it("英日文：新欄位不出現中文（368 鄉鎮；日文姓氏、族名、土類名取資料端日文）", () => {
    const ids = new Set(["doctors", "clinic_peds", "clinic_obgyn", "bed_acute", "bed_chronic", "bed_psych", "finance_branch", "factory", "soil_top", "soil_ph", "aqua_land", "pm25", "soilgw", "penalty", "livestock_water", "debris_streams", "indigenous", "nrc", "foreign_origin", "surname"]);
    for (const lang of ["en", "ja"] as const) for (const code of Object.keys(profiles.towns)) {
      const zh = secs(code, "zh-TW"), loc = secs(code, lang);
      for (const [i, s] of loc.entries()) {
        const rs = [...s.rows, ...s.more].filter((r) => ids.has(r.id));
        const zrs = [...zh[i]!.rows, ...zh[i]!.more].filter((r) => ids.has(r.id));
        expect(rs.length, `${lang} ${code}`).toBe(zrs.length);
        for (const r of rs) {
          const parts = [r.name, r.value ?? "", r.unit, r.missing ?? "", r.rank ?? "", ...r.notes];
          if (lang === "en") expect(parts.join("|"), `en ${code} ${r.id}`).not.toMatch(CJK);
          else expect(parts.join("|"), `ja ${code} ${r.id}`).not.toMatch(/[個鄉縣廠據點]|沒有|登記|未提名|無資料/);
        }
      }
      for (const t of [...loc.flatMap((s) => [...s.tables, ...s.moreTables])]) {
        const txt = [t.title, t.year ?? "", ...t.notes, ...t.rows.flatMap((r) => [r.name, r.value ?? "", r.aux ?? "", r.missing ?? "", r.rank ?? "", ...r.notes])].join("|");
        if (lang === "en") expect(txt, `en ${code} ${t.id}`).not.toMatch(CJK);
        else expect(txt, `ja ${code} ${t.id}`).not.toMatch(/鄉鎮內|沒有|未提名|登記規模|開票當晚|和全國差|公里/);
      }
    }
  }, 60000);
});
