/**
 * 鄉鎮檔案第 7 批（資料 20261221）：站主定案口徑的 20 題。
 * 讀 gitignored 的 town_profiles；CI 沒有檔，所以 describe 本體先判斷檔案存在才讀。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { SECTION_DEFS } from "../townProfileSections";
import { buildSections, rowsOf, rowValueText, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261230.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const DAAN = "63000030", XIULIN = "10015110", DAPI = "10009080", BEIGAN = "09007020", GUKENG = "10009070";
const NEW = ["day_night", "fire", "fire_resp", "asset_income", "rice_share", "uninsured", "ped_share", "kg_public", "acc_casualty", "biz_new3", "rooms_100", "chicken_pp", "big_slide", "flood_years", "green_m2", "eco_core", "complaint_rate", "deity_top", "price_yoy", "river_rpi"];
const NEUTRAL = ["day_night", "asset_income", "rice_share", "ped_share", "kg_public", "biz_new3", "rooms_100", "chicken_pp", "eco_core", "complaint_rate", "deity_top", "price_yoy"];

describe("鄉鎮檔案設定：第 7 批放哪一段", () => {
  it("20 題都有位置、沒有重複，主畫面仍 ≤ 6", () => {
    const placed = SECTION_DEFS.filter((s) => s.id !== "kids").flatMap((s) => [...s.main, ...s.more]);
    for (const k of NEW) expect(placed.filter((p) => p === k).length, k).toBe(1);
    for (const s of SECTION_DEFS) expect(s.main.length, s.id).toBeLessThanOrEqual(6);
    const where = (k: string) => SECTION_DEFS.filter((s) => s.id !== "kids").find((s) => [...s.main, ...s.more].includes(k))!.id;
    expect(where("day_night")).toBe("flow");
    expect(["fire", "fire_resp", "uninsured", "kg_public"].map(where)).toEqual(["care", "care", "care", "care"]);
    expect(["acc_casualty", "ped_share"].map(where)).toEqual(["transport", "transport"]);
    expect(["biz_new3", "rooms_100"].map(where)).toEqual(["work", "work"]);
    expect(["rice_share", "chicken_pp"].map(where)).toEqual(["agri", "agri"]);
    expect(["asset_income", "price_yoy"].map(where)).toEqual(["housing", "housing"]);
    expect(["big_slide", "flood_years", "green_m2", "eco_core"].map(where)).toEqual(["hazard", "hazard", "hazard", "hazard"]);
    expect(["complaint_rate", "river_rpi"].map(where)).toEqual(["pollution", "pollution"]);
    expect(where("deity_top")).toBe("ethnic");
  });
});

const HAS = existsSync(PROFILES);
describe.skipIf(!HAS)("鄉鎮檔案第 7 批：實際資料（本機有檔才跑）", () => {
  const profiles = (HAS ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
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

  it("電信三題（2025-09）：說明附 2020-11 與 2023-11 的值，三語、有值的鄉鎮都有", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) for (const [code, t] of Object.entries(profiles.towns)) for (const k of ["night_vs_reg", "weekend_ratio", "day_night"]) {
      const r = rowOf(code, k, lang);
      if (!r || r.value === null) continue;
      const x = t.asp![k]!.x as { y20: number | null; y23: number | null };
      if (x.y20 === null || x.y23 === null) continue;
      const txt = r.notes.join(" ");
      for (const v of [x.y20, x.y23]) expect(txt, `${lang} ${code} ${k}`).toContain(`${new Intl.NumberFormat(INTL[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)}%`);
    }
    const BAOSHAN = "10004100";
    expect(["night_vs_reg", "weekend_ratio", "day_night"].map((k) => rowValueText(rowOf(BAOSHAN, k)!))).toEqual(["220.9%", "52.7%", "192.9%"]);
    expect(rowOf(BAOSHAN, "night_vs_reg")!.year).toBe("2025 年 9 月");
    expect(rowOf(BAOSHAN, "night_vs_reg")!.notes.join("")).toContain("不是住在這裡的人數");
    expect(rowOf(DAAN, "day_night")!.rank).toMatch(/高$/);
  }, 30000);

  it("火災：件數附三年共幾件、到場時間附件數；前三後三只來自資料端的列表", () => {
    expect(rowValueText(rowOf(DAAN, "fire")!)).toBe("4.4 件");
    expect(rowOf(DAAN, "fire")!.notes.join("")).toContain("385 件");
    expect(rowValueText(rowOf(DAAN, "fire_resp")!)).toBe("5.0 分鐘");
    expect(rowOf(DAAN, "fire_resp")!.notes.join("")).toContain("381 件");
    for (const t of Object.values(profiles.towns)) for (const id of [...t.hi, ...t.lo]) expect(NEUTRAL, id).not.toContain(id);
    const some = Object.values(profiles.towns).some((t) => [...t.hi, ...t.lo].some((id) => ["fire", "fire_resp", "big_slide", "flood_years", "green_m2"].includes(id)));
    expect(some).toBe(true);
  });

  it("資產所得：村里中位數與鄉鎮加總版都顯示", () => {
    const r = rowOf(DAAN, "asset_income")!;
    expect(r.value).toBe("40.1");
    expect(r.notes.join("")).toContain("鄉鎮加總版 44.0%");
  });

  it("房價走勢：不排名、帶正負號；null 顯示原因", () => {
    const r = rowOf(DAAN, "price_yoy")!;
    expect(r.value).toBe("+1.1"); expect(r.rank).toBeNull();
    expect(rowOf("09020030", "price_yoy")!.value).toBe("−7.3");
    const x = rowOf(XIULIN, "price_yoy")!;
    expect(x.value).toBeNull(); expect(x.missing).toContain("成交筆數不足");
    expect(rowOf(XIULIN, "price_yoy", "en")!.missing).not.toMatch(CJK);
  });

  it("稻作占比可超過 100%，註記兩期作；雞比人", () => {
    const r = rowOf(DAPI, "rice_share")!;
    expect(r.value).toBe("115.7"); expect(r.notes.join("")).toContain("兩期作");
    expect(rowOf(GUKENG, "chicken_pp")!.value).toBe("26.9");
    expect(rowOf(DAAN, "chicken_pp")!.missing).toContain("沒有公布");
  });

  it("環境與災害：0 寫「沒有」（不排名）、有值照寫；公園綠地、生態", () => {
    expect(rowOf(DAAN, "big_slide")!.value).toBe("沒有"); expect(rowOf(DAAN, "big_slide")!.rank).toBeNull();
    expect(rowOf(BEIGAN, "flood_years")!.value).toBe("沒有");
    expect(rowOf(DAAN, "eco_core")!.value).toBe("沒有");
    expect(rowOf(XIULIN, "big_slide")!.value).toBe("71");
    expect(rowOf(XIULIN, "big_slide")!.rank).toMatch(/多$/);
    expect(rowValueText(rowOf(XIULIN, "green_m2")!)).toBe("9.5 ㎡／人");
    expect(rowOf(DAAN, "big_slide", "en")!.value).toBe("None");
  });

  it("河川污染：沒有測站寫未涵蓋；有測站附測站數與最髒測站", () => {
    expect(rowOf(DAAN, "river_rpi")!.value).toBeNull();
    expect(rowOf(DAAN, "river_rpi")!.missing).toContain("未涵蓋");
    expect(rowOf(DAAN, "river_rpi", "en")!.missing).toContain("not covered");
    expect(rowOf(XIULIN, "river_rpi")!.notes.join("")).toContain("2.08");
    expect(secs(DAAN).find((s) => s.id === "pollution")!.rows.map((r) => r.id)).toEqual(["complaint_top", "pm25", "soilgw", "complaint_rate", "river_rpi"]);
  });

  it("主祀神：不排名；並列的要寫並列；三語名稱", () => {
    const r = rowOf(DAAN, "deity_top")!;
    expect(r.value).toBe("土地公 45.5%"); expect(r.rank).toBeNull();
    expect(rowOf(DAAN, "deity_top", "en")!.value).toBe("Tudigong (Earth God) 45.5%");
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const tie = rowOf(BEIGAN, "deity_top", lang)!;
      expect(tie.notes.length, lang).toBeGreaterThan(0);
    }
    expect(rowOf(BEIGAN, "deity_top")!.notes.join("")).toContain("並列");
    for (const [code, t] of Object.entries(profiles.towns)) {
      const x = (t.asp?.deity_top?.x ?? {}) as { tie?: boolean };
      if (x.tie) expect(rowOf(code, "deity_top")!.notes.join(""), code).toContain("並列");
    }
    expect(rowOf("09007010", "deity_top")).toBeDefined();
  });

  it("中性題不寫有利／不利、不用好壞字眼", () => {
    for (const code of [DAAN, XIULIN, DAPI]) for (const id of NEUTRAL) {
      const r = rowOf(code, id);
      if (r?.rank) expect(r.rank, `${code} ${id}`).toMatch(/^(並列)?第 \d+ (高|低|多|少)$/);
    }
  });

  it("英日文：新題不出現中文（368 鄉鎮）", () => {
    for (const lang of ["en", "ja"] as const) for (const code of Object.keys(profiles.towns)) {
      const zh = secs(code, "zh-TW").flatMap((s) => rowsOf(s)).filter((r) => NEW.includes(r.id));
      const loc = secs(code, lang).flatMap((s) => rowsOf(s)).filter((r) => NEW.includes(r.id));
      expect(loc.length).toBe(zh.length);
      loc.forEach((r, i) => {
        const parts = [r.name, r.value ?? "", r.unit, r.year ?? "", r.missing ?? "", r.rank ?? "", ...r.notes];
        if (lang === "en") expect(parts.join("|"), `en ${code} ${r.id}`).not.toMatch(CJK);
        else {
          const z = zh[i]!;
          for (const [a, b] of [[r.name, z.name], [r.missing, z.missing], ...r.notes.map((n, k) => [n, z.notes[k]])] as [string | null, string | null | undefined][]) if (a && b) expect(a, `ja ${code} ${r.id}`).not.toBe(b);
          expect(parts.join("|"), `ja ${code} ${r.id}`).not.toMatch(/鄉鎮|沒有|未涵蓋|{alt}|公頃/);
        }
      });
    }
  }, 60000);
});
