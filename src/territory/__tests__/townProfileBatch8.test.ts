/**
 * 鄉鎮檔案第 8 批（資料 20261224）：孩子與教育、觀光與文化、網路與日常服務。
 * 讀 gitignored 的 town_profiles／town_details；CI 沒有檔，所以 describe 本體先判斷檔案存在才讀。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { SECTION_DEFS } from "../townProfileSections";
import { buildSections, rowsOf, rowValueText, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";
import { compareSections, type PlaceSide } from "../placeCompareModel";
import { sparkModel, type TownDetailsFile } from "../townProfileDetails";

const root = join(__dirname, "..", "..", "..");
const PROFILES = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const DETAILS = join(root, "public/geo/h3_territory/town_details_20261224.json");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
const CJK = /[　-〿㐀-鿿豈-﫿＀-￯]/;
const SHILIN = "63000110", PULI = "10008020", MAILIAO = "10009130", NANGAN = "09007010";
const KIDS = ["kids_0_1", "kids_3_5", "elem_students", "elem_chg", "elem_schools", "nanny_ratio_cty", "kids_0_2", "elem_class_size", "remote_schools", "cram_density", "family_center"];
const CULTURE = ["landmark", "attr_n", "herit_n", "museum", "trail_km", "camping_n"];
const DAILY = ["net_mobile", "net_fixed", "water_pct", "gas_pct", "pharmacy_10k", "atm_10k", "ev_n"];
const KIDS_ALL = [...KIDS, "daycare_cap_100u2", "daycare_n", "daycare_public_pct", "kg_cap_100", "kg_pubnp_pct", "kg_quasi_pct", "clinic_peds", "green_m2", "dist_elem", "st_pir_std", "daycare_cap", "kg_n", "kg_cap"];
const NEW = [...KIDS, ...CULTURE, ...DAILY];

describe("鄉鎮檔案設定：第 8 批放哪一段", () => {
  const def = (id: string) => SECTION_DEFS.find((s) => s.id === id)!;
  const order = SECTION_DEFS.map((s) => s.id);

  it("段落順序與題目位置；主畫面仍 ≤ 6、生活段的新題全在展開", () => {
    expect(order.slice(0, 4)).toEqual(["population", "flow", "kids", "care"]);
    expect(order[order.indexOf("work") + 1]).toBe("culture");
    expect(order[order.indexOf("hazard") - 1]).toBe("climate");
    expect([...def("kids").main, ...def("kids").more].sort()).toEqual([...KIDS_ALL].sort());
    expect([...def("culture").main, ...def("culture").more]).toEqual(CULTURE);
    expect(def("care").more.slice(-DAILY.length)).toEqual(DAILY);
    expect(def("care").moreGroup!.ids).toEqual(DAILY);
    for (const s of SECTION_DEFS) expect(s.main.length, s.id).toBeLessThanOrEqual(6);
    expect(def("work").main).toContain("tour_lodging_count");
  });
});

const HAS = existsSync(PROFILES) && existsSync(DETAILS);
describe.skipIf(!HAS)("鄉鎮檔案第 8 批：實際資料（本機有檔才跑）", () => {
  const profiles = (HAS ? JSON.parse(readFileSync(PROFILES, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  const details = (HAS ? JSON.parse(readFileSync(DETAILS, "utf8")) : { towns: {} }) as TownDetailsFile;
  const mk = (lang: "zh-TW" | "en" | "ja" = "zh-TW"): ProfileCtx => {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    return {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: profiles._schema, towns: profiles.towns, bizName: (c) => profiles._schema.industry_div[c] ?? c, countyName: (z) => z,
    };
  };
  const secs = (code: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildSections(profiles.towns[code]!, mk(lang));
  const rowOf = (code: string, id: string, lang: "zh-TW" | "en" | "ja" = "zh-TW") => secs(code, lang).flatMap((s) => rowsOf(s)).find((r) => r.id === id)!;

  it("有資料的段落出現", () => {
    const ids = secs(PULI).map((s) => s.id);
    expect(ids).toContain("kids");
    expect(ids).toContain("culture");
    expect(ids).toContain("climate");
  });

  it("清單型：列名稱不顯示筆數、不排名；代表景點附人次或國定分級", () => {
    const lm = rowOf(SHILIN, "landmark");
    expect(lm.list![0]).toEqual({ name: "國立臺灣科學教育館", sub: "2024 年 298 萬人次" });
    expect(lm.rank).toBeNull();
    expect(rowOf(MAILIAO, "landmark").list).toEqual([{ name: "麥寮拱範宮", sub: "國定古蹟" }]);
    expect(rowOf(SHILIN, "landmark", "en").list![0]!.sub).toBe("3.0 million visits in 2024");
    expect(rowOf(SHILIN, "museum").list).toHaveLength(7);
    expect(rowOf(PULI, "family_center").list).toEqual([{ name: "埔里區親子館", sub: null }]);
  });

  it("未滿 2 歲的年齡定義收在說明；沒有數字的列也有說明", () => {
    const kids = rowOf(SHILIN, "kids_0_1");
    expect(kids.name).toBe("未滿 2 歲人數");
    expect(kids.notes.join("")).toContain("0、1 歲");
    for (const [code, id] of [[MAILIAO, "gas_pct"], [MAILIAO, "museum"], [NANGAN, "camping_n"], [NANGAN, "ev_n"], [PULI, "elem_schools"]] as const) {
      expect(rowOf(code, id).notes.length, `${code} ${id}`).toBeGreaterThan(0);
    }
  });

  it("固定顯示的一行：小校、合法露營場、測速次數、全縣市", () => {
    expect(rowValueText(rowOf(PULI, "elem_schools"))).toBe("15 所");
    expect(rowOf(PULI, "elem_schools").sub).toBe("其中 4 所不到 50 人");
    expect(rowOf(PULI, "camping_n").sub).toBe("其中符合法規 2 處");
    expect(rowOf(PULI, "net_mobile").sub).toBe("測速 1,311 次");
    expect(rowOf(NANGAN, "net_mobile").sub).toBe("測速 36 次");
    const n = rowOf(PULI, "nanny_ratio_cty");
    expect(n.name).toContain("全縣市");
    expect(n.sub).toBe("全縣市數字，不是本鄉鎮");
    expect(n.rank).toBeNull();
  });

  it("0、未涵蓋、名冊沒有三種文字分開", () => {
    expect(rowValueText(rowOf(MAILIAO, "camping_n"))).toBe("0 處");
    expect(rowOf(NANGAN, "camping_n").missing).toContain("名冊沒有本縣市");
    expect(rowOf(MAILIAO, "museum").missing).toBe("名冊沒有");
    expect(rowOf(NANGAN, "water_pct").missing).toContain("台水年報未涵蓋");
    const gas = rowOf(MAILIAO, "gas_pct");
    expect(gas.value).toBeNull();
    expect(gas.missing).toBe("沒有天然氣管線");
    expect(rowValueText(rowOf(MAILIAO, "ev_n"))).toBe("0 站");
    expect(rowOf(NANGAN, "ev_n").missing).toContain("TDX");
  });

  it("中性排名只寫第 N 高／低；增減帶正負號；不進三項有利不利", () => {
    expect(rowValueText(rowOf(SHILIN, "elem_chg"))).toBe("−3.9%");
    expect(rowValueText(rowOf(NANGAN, "elem_chg"))).toBe("+13.7%");
    for (const id of ["kids_0_1", "elem_students", "elem_chg", "attr_n", "herit_n", "cram_density"]) {
      expect(rowOf(SHILIN, id).rank, id).toMatch(/^(並列)?第 \d+ (高|低)$/);
    }
    for (const t of Object.values(profiles.towns)) for (const id of [...t.hi, ...t.lo]) expect(NEW).not.toContain(id);
  });

  it("英日文：清單名稱以外不出現中文原文（368 鄉鎮）", () => {
    for (const lang of ["en", "ja"] as const) for (const code of Object.keys(profiles.towns)) {
      for (const r of secs(code, lang).flatMap((s) => rowsOf(s)).filter((r) => NEW.includes(r.id))) {
        const parts = [r.name, r.list ? "" : r.value ?? "", r.unit, r.year ?? "", r.missing ?? "", r.rank ?? "", r.sub ?? "", ...(r.list ?? []).map((i) => i.sub ?? ""), ...r.notes].join("|");
        if (lang === "en") expect(parts, `en ${code} ${r.id}`).not.toMatch(CJK);
        else expect(parts, `ja ${code} ${r.id}`).not.toMatch(/鄉鎮|沒有|未涵蓋|名冊|territory\.profile/);
      }
    }
  }, 60000);

  it("學生折線：每鄉鎮都有 2015–2025；缺值保留為斷點不補 0", () => {
    expect(secs(SHILIN).find((s) => s.id === "kids")!.blocks.map((b) => b.id)).toEqual(["students"]);
    const stu = details.towns[SHILIN]!.stu!;
    expect([stu.years[0], stu.years[stu.years.length - 1], stu.years.length]).toEqual([2015, 2025, 11]);
    expect(sparkModel(stu.years, stu.elem)!.last!.v).toBe(12324);
    expect(sparkModel([2015, 2016], [null, 5])!.points[0]!.v).toBeNull();
  });

  it("兩地並排：新段出現、清單帶到格子、兩邊都沒有管線仍列出", () => {
    const side = (code: string): PlaceSide => ({ code, name: profiles.towns[code]!.tw, town: profiles.towns[code]! });
    const out = compareSections(side(MAILIAO), side(NANGAN), mk());
    const row = (sid: string, id: string) => { const s = out.find((x) => x.id === sid)!; return [...s.rows, ...s.more].find((r) => r.id === id)!; };
    expect(row("culture", "landmark").a.list).toHaveLength(1);
    expect(row("culture", "landmark").b.list).toHaveLength(2);
    expect(row("kids", "elem_schools").b.sub).toBe("沒有不到 50 人的學校");
    expect(row("care", "gas_pct").a.missing).toBe("沒有天然氣管線");
    expect(out.find((s) => s.id === "care")!.moreGroup!.ids).toContain("gas_pct");
  });
});
