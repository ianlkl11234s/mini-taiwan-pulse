/**
 * 鄉鎮檔案十一段改版的回歸：5 個鄉鎮（臺北中山、埔里、烏坵、瑪家、池上）×三語，
 * 每個數字、名次文字、句子與改版前（六段、20261214 資料）逐字相同；只有「整段沒有有值欄位」的段落可以消失。
 * 20261215 資料換版的白名單（資料本身變動）：公車與附近有站的數字、名次、橫條位置（人口校正）與交通段開頭句、前三／後三、相似鄉鎮表的公車欄。
 * 基準：fixtures/townProfileDisplay.baseline.json（改版前以 20261214 資料產生）。
 * 另外驗 20261215 新欄位：缺值原因、0 的顯示、類別、不排名的欄位。
 * town_profiles 檔被 gitignore（CI 沒有），檔案不在時略過。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { COMPLAINT_TYPES, CROPS, MISSING_REASONS, NOTES } from "../townProfileGlossary";
import { rowsOf, buildSections, hiLoRows, leadSentence, rowValueText, similarTowns, townTitle, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const DATA = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CODES = { 臺北中山: "63000040", 埔里: "10008020", 烏坵: "09020060", 瑪家: "10013280", 池上: "10014060" };

interface BaseRow { id: string; name: string; value: string | null; rank: string | null; rankTitle: string | null; position: number | null }
interface BaseSection { id: string; intro: string | null; notes: string[]; rows: BaseRow[] }
interface Base { title: string; lead: string; sections: BaseSection[]; hi: unknown; lo: unknown; sim: unknown }

const HAS_DATA = existsSync(DATA);
// CI 沒有這份 gitignored 資料檔；skipIf 的 describe 本體仍會執行，所以讀檔也要先判斷
describe.skipIf(!HAS_DATA)("鄉鎮檔案：十一段改版前後的顯示值", () => {
  const file = (HAS_DATA ? JSON.parse(readFileSync(DATA, "utf8")) : { towns: {} }) as TownProfilesFile;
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
        // 白名單：前三／後三（20261215 起新增未使用住宅、土石流紅色警戒，且公車數字變動）只驗形狀；相似鄉鎮的名單與每格相同，只有公車欄可變
        for (const rows of [pick(hiLoRows(town.hi, town, ctx)), pick(hiLoRows(town.lo, town, ctx))]) { expect(rows.length).toBeLessThanOrEqual(3); for (const r of rows) expect(r[1]).not.toBeNull(); }
        const dropBus = (xs: unknown) => (xs as Record<string, unknown>[]).map(({ bus: _b, ...rest }) => rest);
        expect(dropBus(JSON.parse(JSON.stringify(similarTowns(town, ctx))))).toEqual(dropBus(base.sim));

        const now = buildSections(town, ctx);
        const byId = new Map(now.map((s) => [s.id, s]));
        for (const b of base.sections) {
          const s = byId.get(b.id as never);
          if (!s) {
            // 消失的段落：舊版所有列都是「未涵蓋」（人口與產業的開頭句本身是資料，不能消失）
            expect(b.rows.every((r) => r.value === null), `${lang} ${label} ${b.id} 被隱藏但舊版有值`).toBe(true);
            if (b.id === "population" || b.id === "work") expect(b.intro, `${lang} ${label} ${b.id}`).toBeNull();
            continue;
          }
          if (b.id !== "transport") expect(s.intro, `${b.id} intro`).toBe(b.intro);
          expect(s.notes, `${b.id} notes`).toEqual(b.notes);
          const rows = rowsOf(s).filter((r) => b.rows.some((o) => o.id === r.id)).map((r) => ({ id: r.id, name: r.name, value: rowValueText(r), rank: r.rank, rankTitle: r.rankTitle, position: r.position })).sort((p, q) => b.rows.findIndex((o) => o.id === p.id) - b.rows.findIndex((o) => o.id === q.id)); // 改版後 er 在距離表裡，順序不比
          // 公車（bus）與附近有站（stop）：人口校正後數字、名次、位置會變，其餘欄位（名稱）仍須相同
          const keep = (rs: typeof rows) => rs.map((r) => (r.id === "bus" || r.id === "stop" ? { id: r.id, name: r.name } : r));
          expect(keep(rows), `${b.id} rows`).toEqual(keep(b.rows));
        }
        // 所有顯示值清單（含名次）：舊版所有有值列，新版一個不少
        const flat = (rows: { id: string; value: string | null; rank: string | null }[]) => rows.filter((r) => r.value !== null && r.id !== "bus" && r.id !== "stop").map((r) => `${r.id}|${r.value}|${r.rank ?? ""}`).sort();
        const oldIds = new Set(base.sections.flatMap((s) => s.rows.map((r) => r.id)));
        // 孩子段的育兒條件會重列別段的題（公園綠地、房價年數、到國小距離），不重複計
        expect(flat(now.filter((s) => s.id !== "kids").flatMap((s) => rowsOf(s).filter((r) => oldIds.has(r.id)).map((r) => ({ id: r.id, value: rowValueText(r), rank: r.rank }))))).toEqual(flat(base.sections.flatMap((s) => s.rows)));
      });
    }
  }
  describe("20261215 新欄位", () => {
    const mk = (lang: "zh-TW" | "en" | "ja" = "zh-TW"): ProfileCtx => {
      const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
      return {
        t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
        fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
        lang, schema: file._schema, towns: file.towns, bizName: (c) => file._schema.industry_div[c] ?? c, countyName: (z) => z,
      };
    };
    const row = (code: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildSections(file.towns[code]!, mk(lang)).flatMap((s) => rowsOf(s)).find((r) => r.id === id);
    const ids = (code: string) => buildSections(file.towns[code]!, mk()).map((s) => s.id);

    it("烏坵每戶用電：顯示缺值原因，不顯示 0", () => {
      const r = row("09020060", "kwh_hh")!;
      expect(r.value).toBeNull();
      expect(r.missing).toBe("用戶數被遮蔽");
      expect(r.name).toBe("每戶每月用電（表燈非營業用）");
      expect(row("09020060", "kwh_hh", "en")!.name).toContain("non-business");
    });
    it("莒光外出上班：0 顯示成 0%，不排名、不畫橫條、標 2020 年 11 月", () => {
      const r = row("09007030", "commute_out")!;
      expect(rowValueText(r)).toBe("0%");
      expect(r.rank).toBeNull();
      expect(r.bar).toBe(false);
      expect(r.year).toBe("2020 年 11 月");
    });
    it("池上主要作物：稻 89%，第 2、3 名收在展開裡、不排名", () => {
      const r = row("10014060", "crop_top")!;
      expect(rowValueText(r)).toBe("稻 89%");
      expect(r.rank).toBeNull();
      const sec = buildSections(file.towns["10014060"]!, mk()).find((s) => s.id === "agri")!;
      expect(sec.rows.map((x) => x.id)).toEqual(["farmland", "crop_top", "soil_top", "aqua_land", "rice_share", "chicken_pp"]);
      expect(sec.more.filter((x) => x.id.startsWith("crop_top#")).map((x) => rowValueText(x))).toEqual(["梅", "檳榔"]);
    });
    it("中山標準化死亡比：只有數字與「全國＝100」，沒有名次與橫條", () => {
      const r = row("63000040", "smr")!;
      expect(rowValueText(r)).toBe("76.8 全國＝100");
      expect(r.rank).toBeNull();
      expect(r.rankTitle).toBeNull();
      expect(r.bar).toBe(false);
      expect(r.year).toBe("2021–2025 年");
    });
    it("人數少的 SMR 註記要顯示；原鄉的夜間停留註記要顯示", () => {
      expect(row("09007030", "smr")!.notes.join("")).toContain("人數少");
      expect(row("10014160", "night_vs_reg")!.notes.join("")).toContain("原鄉");
    });
    it("土石流紅色警戒：0 不給名次、不適用顯示原因、有值才有名次", () => {
      const zero = Object.entries(file.towns).find(([, t]) => t.asp?.debris_red?.v === 0);
      expect(zero).toBeDefined();
      const rz = row(zero![0], "debris_red")!;
      expect(rowValueText(rz)).toBe("0 次");
      expect(rz.rank).toBeNull();
      const sec = buildSections(file.towns["63000040"]!, mk()).find((s) => s.id === "hazard")!;
      expect(sec.more.find((r) => r.id === "debris_red")!.missing).toBe("不適用");
      expect(row("10015120", "debris_red")!.rank).toMatch(/第 \d+ 高/);
    });
    it("政治只放投票率、附開票當晚統計註記、不排名；族群與政治不進前三後三與相似鄉鎮欄", () => {
      const r = row("10015120", "turnout26")!;
      expect(rowValueText(r)).toBe("71.74%");
      expect(r.rank).toBeNull();
      expect(r.bar).toBe(false);
      expect(r.notes.join("")).toContain("開票當晚統計，非正式公告");
      expect(r.year).toBe("2026 年 11 月 28 日");
      for (const t of Object.values(file.towns)) for (const id of [...t.hi, ...t.lo]) expect(["turnout26", "smr", "crop_top", "complaint_top", "commute_out"]).not.toContain(id);
    });
    it("污染：類型＋占比，不排名；件數不足顯示原因", () => {
      expect(rowValueText(row("63000040", "complaint_top")!)).toBe("吵 52%");
      expect(row("63000040", "complaint_top")!.rank).toBeNull();
      // 蘭嶼：陳情件數不足，沒有主值、寫原因（不畫成 0）
      const lan = row("10014160", "complaint_top")!;
      expect(lan.value).toBeNull();
      expect(lan.missing).toBeTruthy();
    });
    it("沒有資料的段落整段隱藏：中山沒有農漁牧；有資料的段落依序出現", () => {
      expect(ids("63000040")).toEqual(["population", "flow", "kids", "care", "transport", "work", "culture", "agri", "housing", "climate", "hazard", "pollution", "ethnic", "politics"]);
      expect(ids("10014060")).toContain("agri");
    });
    it("三語都不出現 key 字串、undefined、NaN", () => {
      for (const lang of ["zh-TW", "en", "ja"] as const) for (const code of Object.values(CODES)) for (const s of buildSections(file.towns[code]!, mk(lang)))
        for (const r of rowsOf(s)) expect([r.name, r.value ?? "", r.year ?? "", ...r.notes].join("|"), `${lang} ${code} ${r.id}`).not.toMatch(/undefined|NaN|territory\.profile|\{/);
    });
  });

  describe("英日文介面：新欄位的資料文字都有翻譯，不顯示中文原文", () => {
    const CJK = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
    const ctxOf = (lang: "en" | "ja"): ProfileCtx => {
      const locales = [load(lang), load("zh-TW")];
      return {
        t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
        fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
        lang, schema: file._schema, towns: file.towns, countyName: (z) => z,
        // 行業名：英日文取檔案內的 industry_div_en_ja（App 取 attributes 的 biz_div_*，同樣有英日文）
        bizName: (c) => ((file._schema as unknown as { industry_div_en_ja?: Record<string, { en: string; ja: string }> }).industry_div_en_ja?.[c]?.[lang]) ?? c,
      };
    };
    const textOf = (code: string, ctx: ProfileCtx): string[] => {
      const town = file.towns[code]!;
      const out: string[] = [];
      for (const sec of buildSections(town, ctx)) {
        out.push(sec.heading, sec.intro ?? "", ...sec.notes);
        for (const b of [...sec.blocks, ...sec.moreBlocks]) out.push(b.title, b.year ?? "", b.caption ?? "", b.hint ?? "");
        // 清單型的名稱是專有名詞（保留中文），只檢查名稱下的說明行
        for (const r of rowsOf(sec)) out.push(...(r.list ?? []).map((i) => i.sub ?? ""), r.sub ?? "", r.name, r.list ? "" : r.value ?? "", r.unit, r.year ?? "", r.missing ?? "", r.rank ?? "", r.rankTitle ?? "", r.hint ?? "", ...r.notes);
      }
      // 斷層名同清單名稱：專有名詞
      // 斷層名英文走資料端對照（不剝除），日文維持中文
      const faults = (ctx.lang === "en" ? [] as string[] : ["seismic_sds", "fault_zone_pct"].flatMap((k) => ((town.asp?.[k]?.x as { faults?: string[] } | undefined)?.faults ?? [])).concat((town.asp?.fault_dist_km?.x as { fault?: string } | undefined)?.fault ?? [])).concat((town.asp?.hot35_station_days?.x as { station?: string } | undefined)?.station ?? []).sort((a, b) => b.length - a.length);
      return out.map((s) => faults.reduce((acc, f) => acc.split(f).join("").split("、").join(""), s));
    };

    it("20261215 實際出現的每個缺值原因、註記、作物、陳情類型都有翻譯表", () => {
      const missing: string[] = [];
      const noteShapes = new Set<string>();
      for (const [code, t] of Object.entries(file.towns)) {
        for (const [k, a] of Object.entries(t.asp ?? {})) {
          if (a.m && !(a.m in MISSING_REASONS) && !(a.m in (file._schema.aspects2_text?.m ?? {}))) missing.push(`${code} ${k} m: ${a.m}`);
          const x = (a.x ?? {}) as Record<string, unknown>;
          for (const c of k === "crop_top" ? [x.name, x.top2, x.top3] : []) if (typeof c === "string" && !(c in CROPS)) missing.push(`作物 ${c}`);
          if (k === "complaint_top") for (const c of [x.type, ...((x.top3 as [string, number][] | undefined) ?? []).map((e) => e[0])]) if (typeof c === "string" && !(c in COMPLAINT_TYPES)) missing.push(`類型 ${c}`);
          if (a.n && !(a.n in NOTES) && !(a.n in (file._schema.aspects2_text?.n ?? {}))) noteShapes.add(`${k}:${a.n}`);
        }
      }
      expect([...new Set(missing)]).toEqual([]);
      // 含數字的註記走樣板：en／ja 翻出來不能還是原文
      for (const lang of ["en", "ja"] as const) {
        const ctx = ctxOf(lang);
        for (const code of Object.keys(file.towns)) for (const r of buildSections(file.towns[code]!, ctx).flatMap((s) => rowsOf(s))) for (const n of r.notes) expect(lang === "en" ? CJK.test(n) : /人數少|兩份官方|原鄉|僅註記/.test(n), `${lang} ${code} ${r.id} ${n}`).toBe(false);
      }
    });

    it("en：全部 368 鄉鎮的檔案頁文字沒有任何中日文字元", () => {
      const ctx = ctxOf("en");
      for (const code of Object.keys(file.towns)) for (const s of textOf(code, ctx)) expect(CJK.test(s), `en ${code}: ${s}`).toBe(false);
    });

    it("ja：5 個樣本鄉鎮（與全部鄉鎮）的檔案頁文字不含翻譯表裡的中文原文", () => {
      const ctx = ctxOf("ja");
      const zhKeys = (tables: Record<string, readonly [string, string]>[]) => tables.flatMap((t) => Object.entries(t).filter(([zh, p]) => !p[1].includes(zh)).map(([zh]) => zh));
      const banned = [...zhKeys([MISSING_REASONS, NOTES, CROPS, COMPLAINT_TYPES]), "不適用", "來源無資料"];
      // 先把句子裡的日文譯文（長的先）拿掉，剩下的才檢查中文原文（譯文本身可能含原文字，例：青大豆含「大豆」）
      const ja = [MISSING_REASONS, NOTES, CROPS, COMPLAINT_TYPES].flatMap((t) => Object.values(t).map((p) => p[1])).sort((a, b) => b.length - a.length);
      const ja2 = [...Object.values(file._schema.aspects6_names?.surname ?? {}), ...Object.values(file._schema.aspects6_names?.tribe ?? {}), ...Object.values(file._schema.aspects4_names?.soil ?? {}), ...Object.values(file._schema.aspects4_names?.factory ?? {})].map((p) => p.ja);
      ja.push(...ja2); ja.sort((a, b) => b.length - a.length);
      const strip = (str: string) => ja.reduce((acc, j) => acc.split(j).join("□"), str);
      for (const code of Object.keys(file.towns)) for (const s of textOf(code, ctx)) { if (!banned.some((b) => s.includes(b))) continue; const rest = strip(s); for (const b of banned) expect(rest.includes(b), `ja ${code}: 「${s}」含中文原文「${b}」`).toBe(false); }
      for (const code of Object.values(CODES)) expect(textOf(code, ctx).join("")).not.toMatch(/undefined|NaN|territory\.profile/);
    }, 30000);

    it("翻譯抽查：烏坵缺值原因、池上作物、中山陳情、蘭嶼原鄉註記", () => {
      const row = (code: string, id: string, lang: "en" | "ja") => buildSections(file.towns[code]!, ctxOf(lang)).flatMap((s) => rowsOf(s)).find((r) => r.id === id)!;
      expect(row("09020060", "kwh_hh", "en").missing).toBe("Customer count withheld");
      expect(row("09020060", "kwh_hh", "ja").missing).toBe("契約数が非公開");
      expect(rowValueText(row("10014060", "crop_top", "en"))).toBe("Rice 89%");
      expect(rowValueText(row("10014060", "crop_top", "ja"))).toBe("稲 89%");
      expect(rowValueText(row("63000040", "complaint_top", "en"))).toBe("Noise 52%");
      expect(row("10014160", "night_vs_reg", "en").notes.join("")).toContain("Indigenous mountain township (81%");
    });
  });

  it("烏坵：沒有有值欄位的段落整段隱藏", () => {
    const ids = buildSections(file.towns[CODES.烏坵]!, { t: ((k: string) => k) as ProfileCtx["t"], fmt: ((n: number) => String(n)) as ProfileCtx["fmt"], lang: "zh-TW", schema: file._schema, towns: file.towns, bizName: (c) => c, countyName: (z) => z }).map((s) => s.id);
    expect(ids).toContain("hazard"); // 潛勢溪流 0 條寫 0（不是缺值）
    expect(ids).not.toContain("flow");
    expect(ids).toContain("politics"); // 投票率有值
  });
});
