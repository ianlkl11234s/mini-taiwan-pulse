/**
 * 鄉鎮檔案第 2 批（資料 20261216）：人口與社經組成 9 題。
 * 上半是不需要資料檔的測試（圖表模型、載入失敗要顯示錯誤）；下半讀 gitignored 的 town_profiles／town_details，
 * CI 沒有這兩個檔，所以每個 describe 本體先判斷檔案存在才讀（skipIf 擋不住 describe 本體執行）。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "../../i18n/translate";
import { DARK_FEATURE } from "../../components/featureInfo/featureTheme";
import { DetailView } from "../TownProfileCharts";
import { INDUSTRY_NAMES } from "../townProfileGlossary";
import { loadTownDetails, pyramidModel, resetTownDetailsCache, sparkModel, stackModel, type TownDetailsFile } from "../townProfileDetails";
import { rowsOf, buildSections, rowValueText, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const DETAILS = join(root, "public/geo/h3_territory/town_details_20261224.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const UWU = "09020060", ALISHAN = "10010180", ZHONGSHAN = "63000040";

describe("鄉鎮檔案圖表資料：載入", () => {
  afterEach(() => { vi.unstubAllGlobals(); resetTownDetailsCache(); });

  it("載入失敗會丟錯（讓畫面顯示錯誤），之後可重試成功；成功後只抓一次", async () => {
    const ok = { ok: true, status: 200, json: async () => ({ _schema: { labels: {} }, towns: {} }) };
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(ok);
    vi.stubGlobal("fetch", fetchMock);
    await expect(loadTownDetails("x")).rejects.toThrow("offline");
    await expect(loadTownDetails("x")).resolves.toBeTruthy();
    await loadTownDetails("x");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]![0])).toContain("town_details_20261224.json");
  });
  it("HTTP 錯誤與契約不符都算失敗", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }));
    await expect(loadTownDetails("x")).rejects.toThrow("404");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ towns: {} }) }));
    await expect(loadTownDetails("x")).rejects.toThrow("契約不符");
  });
  it("載入失敗時畫面是錯誤訊息＋重試鈕，不渲染圖、不出現 0；載入中有提示", () => {
    const render = (state: Parameters<typeof DetailView>[0]["state"]) => renderToStaticMarkup(
      createElement(DetailView, { state, retry: () => {}, code: "x", theme: DARK_FEATURE, isDark: true, children: () => "CHART" }));
    const err = render({ status: "error" });
    expect(err).toContain('role="alert"');
    expect(err).toContain("圖表資料載入失敗");
    expect(err).toContain("重試");
    expect(err).not.toContain("CHART");
    expect(err).not.toMatch(/>0</);
    expect(render({ status: "loading" })).toContain("圖表載入中");
    expect(render({ status: "loading" })).not.toContain("CHART");
  });
});

describe("鄉鎮檔案圖表模型", () => {
  it("金字塔：5 歲一組、最後一組 95 歲以上，加總不變", () => {
    const m = Array.from({ length: 101 }, (_, i) => i + 1), f = Array.from({ length: 101 }, (_, i) => 2 * i);
    const p = pyramidModel({ m, f })!;
    expect(p.bands).toHaveLength(20);
    expect(p.bands[0]).toMatchObject({ label: "0–4", m: 1 + 2 + 3 + 4 + 5, f: 0 + 2 + 4 + 6 + 8 });
    expect(p.bands[19]!.label).toBe("95+");
    expect(p.male).toBe(m.reduce((a, b) => a + b, 0));
    expect(p.total).toBe(m.reduce((a, b) => a + b, 0) + f.reduce((a, b) => a + b, 0));
    expect(pyramidModel({ m: [1], f: [1] })).toBeNull();
    expect(pyramidModel(null)).toBeNull();
  });
  it("折線：缺值保留成斷點、不補 0；全缺回 null", () => {
    const s = sparkModel([2019, 2020, 2021], [1.5, null, 3])!;
    expect(s.points.map((p) => p.v)).toEqual([1.5, null, 3]);
    expect(s.max).toBe(3);
    expect(s.first!.year).toBe(2019);
    expect(sparkModel([2019], [null])).toBeNull();
    expect(sparkModel(undefined, undefined)).toBeNull();
  });
  it("組成橫條：占比 0 的組不畫；沒有資料（null）回 null", () => {
    const labels = { industry: { agri: { zh: "農", en: "Agri", ja: "農業" }, industry: { zh: "工", en: "Ind", ja: "工業" }, service: { zh: "服", en: "Svc", ja: "サ" } } };
    const d = { industry: { emp: 5, pct: { agri: 0, industry: 40, service: 60 }, detail_pct: null } } as never;
    expect(stackModel("industry", d, labels, "en")!.map((s) => s.key)).toEqual(["industry", "service"]);
    expect(stackModel("industry", { industry: { emp: 0, pct: null, detail_pct: null } } as never, labels, "en")).toBeNull();
    expect(stackModel("marital", null, labels, "en")).toBeNull();
  });
});

const HAS = existsSync(PROFILES) && existsSync(DETAILS);
describe.skipIf(!HAS)("鄉鎮檔案第 2 批：實際資料（本機有檔才跑）", () => {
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
  const rowOf = (code: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildSections(profiles.towns[code]!, mk(lang)).flatMap((s) => rowsOf(s)).find((r) => r.id === id);

  it("金字塔加總＝登記的 2025-06 戶籍人口（368 鄉鎮逐一）", () => {
    for (const [code, t] of Object.entries(profiles.towns)) {
      const p = pyramidModel(details.towns[code]!.pyramid)!;
      expect(p.total, code).toBe((t.asp!.pyramid!.x as { total: number }).total);
      expect(p.bands.reduce((s, b) => s + b.m + b.f, 0), code).toBe(p.total);
    }
  });
  it("每個鄉鎮都有圖表資料；組成加總 100±0.5", () => {
    expect(Object.keys(details.towns).sort()).toEqual(Object.keys(profiles.towns).sort());
    for (const [code, d] of Object.entries(details.towns)) {
      for (const g of [d.marital?.pct, d.edu?.pct, d.industry?.pct, d.industry?.detail_pct]) {
        if (!g) continue;
        expect(Math.abs((Object.values(g) as (number | null)[]).reduce<number>((s, v) => s + (v ?? 0), 0) - 100), code).toBeLessThanOrEqual(0.5);
      }
    }
  });
  it("烏坵缺值：在家過世、有工作人口顯示原因（三語），不顯示 0；店齡加註記", () => {
    for (const [lang, hd, wp] of [["zh-TW", "人數太少（5 年死亡數 <30）", "人數太少（15 歲以上常住人口 <100）"],
      ["en", "Too few people (fewer than 30 deaths over 5 years)", "Too few people (fewer than 100 residents aged 15+)"],
      ["ja", "人数が少なすぎます（5年間の死亡が30人未満）", "人数が少なすぎます（15歳以上常住人口が100人未満）"]] as const) {
      const a = rowOf(UWU, "home_death", lang)!, b = rowOf(UWU, "work_pop", lang)!;
      expect(a.value, lang).toBeNull(); expect(a.missing, lang).toBe(hd);
      expect(b.value, lang).toBeNull(); expect(b.missing, lang).toBe(wp);
    }
    expect(rowOf(UWU, "biz_age")!.notes.join("")).toContain("不穩");
    expect(rowOf(UWU, "biz_age", "en")!.notes.join("")).toContain("unstable");
  });
  it("阿里山：有工作人口、店齡、所得差距都寫方向（高／低），不用有利／不利；數值有單位", () => {
    const wp = rowOf(ALISHAN, "work_pop")!;
    expect(rowValueText(wp)).toBe("77.5%");
    expect(wp.rank).toMatch(/高/);
    expect(wp.rank).not.toMatch(/有利|不利/);
    expect(rowOf(ALISHAN, "biz_age")!.rank).toMatch(/高/);
    expect(rowOf(ALISHAN, "income_spread")!.rank).toMatch(/[高低]/);
    expect(rowOf(ALISHAN, "home_death")!.value).toBe("40.2");
    expect(rowOf(ALISHAN, "home_death", "en")!.notes.join(" ")).toContain("good death");
  });
  it("有工作人口：名稱不叫就業率，並寫明分母含退休與學生", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const r = rowOf(ZHONGSHAN, "work_pop", lang)!;
      expect(r.name).not.toMatch(/就業率|employment rate|labou?r.force/i);
      expect(r.notes.join(" ")).toMatch(lang === "zh-TW" ? /15 歲以上.*退休.*學生/ : lang === "en" ? /aged 15\+.*retirees.*students/ : /15歳以上.*退職者.*学生/);
    }
  });
  it("三個中性名次不進前三／後三、不進相似鄉鎮欄", () => {
    for (const t of Object.values(profiles.towns)) for (const k of ["income_spread", "work_pop", "biz_age", "birth_rate", "death_rate", "home_death"]) {
      expect(t.hi).not.toContain(k); expect(t.lo).not.toContain(k);
    }
  });
  it("出生率、死亡率列帶年序列旗標；其他列沒有", () => {
    expect(rowOf(ZHONGSHAN, "birth_rate")!.spark).toBe("birth_rate");
    expect(rowValueText(rowOf(ZHONGSHAN, "birth_rate")!)).toBe("5.2‰");
    expect(rowOf(ZHONGSHAN, "death_rate")!.spark).toBe("death_rate");
    expect(rowOf(ZHONGSHAN, "work_pop")!.spark).toBeUndefined();
  });
  it("各段放對位置：人口（金字塔、婚姻、教育）、生活與照顧（在家過世）、產業（行業）、居住與所得（所得）", () => {
    const secs = buildSections(profiles.towns[ZHONGSHAN]!, mk());
    const by = (id: string) => secs.find((s) => s.id === id)!;
    expect(by("population").blocks.map((b) => b.id)).toEqual(["pyramid", "poptrend"]);
    expect(by("population").moreBlocks.map((b) => b.id)).toEqual(["marital", "edu"]);
    expect(by("population").rows.map((r) => r.id)).toEqual(["reg_pop", "growth", "old", "solo_hh", "gfr"]);
    expect(by("population").more.map((r) => r.id)).toEqual(["birth_rate", "death_rate"]);
    expect(by("care").more.map((r) => r.id)).toContain("home_death");
    expect(by("work").rows.map((r) => r.id)).toEqual(expect.arrayContaining(["work_pop", "biz_age"]));
    expect(by("work").blocks[0]!.caption).toContain("批發及零售業");
    expect(by("housing").rows.map((r) => r.id)).toContain("income_spread");
    expect(by("housing").moreBlocks.map((b) => b.id)).toEqual(["hp", "income"]);
    expect(by("population").blocks[0]!.year).toBe("2025 年 6 月");
  });
  it("烏坵：行業有主值照樣出區塊；沒有主值的題整塊不出現（不畫 0）", () => {
    const secs = buildSections(profiles.towns[UWU]!, mk());
    expect(secs.find((s) => s.id === "work")!.blocks.map((b) => b.id)).toEqual(["industry", "company"]);
    const t = structuredClone(profiles.towns[UWU]!);
    t.asp!.industry!.v = null;
    expect(buildSections(t, mk()).find((s) => s.id === "work")!.blocks.map((b) => b.id)).toEqual(["company"]);
  });
  it("最大行業名稱的英日文對照與圖表資料的 labels 一致", () => {
    const labels = details._schema.labels.industry!;
    for (const [zh, [en, ja]] of Object.entries(INDUSTRY_NAMES)) expect([zh, en, ja], zh).toEqual([zh, labels[zh]!.en, labels[zh]!.ja]);
    for (const t of Object.values(profiles.towns)) { const n = (t.asp!.industry!.x as { name?: string }).name; if (n) expect(n in INDUSTRY_NAMES, n).toBe(true); }
  });
  it("英日文：新區塊與新列的文字沒有中文原文，日文每段文字都和中文不同（全部 368 鄉鎮）", () => {
    const NEW = ["birth_rate", "death_rate", "home_death", "income_spread", "work_pop", "biz_age"];
    const textsOf = (lang: "zh-TW" | "en" | "ja", code: string) => buildSections(profiles.towns[code]!, mk(lang)).flatMap((s) => [
      ...[...s.blocks, ...s.moreBlocks].flatMap((b) => [b.title, b.caption ?? "", b.hint ?? ""]),
      ...rowsOf(s).filter((r) => NEW.includes(r.id)).flatMap((r) => [r.name, r.missing ?? "", r.hint ?? "", ...r.notes]),
    ]);
    for (const code of Object.keys(profiles.towns)) {
      const zh = textsOf("zh-TW", code), en = textsOf("en", code), ja = textsOf("ja", code);
      expect(en.length).toBe(zh.length);
      zh.forEach((z, i) => {
        if (!z) return;
        expect(CJK.test(en[i]!), `en ${code}: ${en[i]}`).toBe(false);
        expect(ja[i], `ja ${code}: ${z}`).not.toBe(z);
      });
    }
  }, 30000);
});
