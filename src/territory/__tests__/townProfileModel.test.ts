import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { territoryStore } from "../territoryStore";
import {
  SECTIONS, buildRow, buildSections, hiLoRows, leadSentence, popText, rankLabel, scoreState, sectionIntro, similarTowns, townTitle,
  type IndTuple, type ProfileCtx, type TownProfile, type TownProfilesFile,
} from "../townProfileModel";
import { POP_BREAKS, clampZoom } from "../townProfileHexLayer";

const root = join(__dirname, "..", "..", "..");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const LOCALES = { "zh-TW": [load("zh-TW")], en: [load("en"), load("zh-TW")], ja: [load("ja"), load("zh-TW")] } as const;
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;

const defs = (zh: string, unit: string, decimals = 1, direction = 1) => ({ zh, en: zh, ja: zh, unit, decimals, direction, aux: false });
const SCHEMA: TownProfilesFile["_schema"] = {
  n_towns: 368, scores_order: [],
  indicators: {
    reg_pop: defs("戶籍人口", "人", 0), growth: defs("七年人口變化", "%"), old: defs("65 歲以上人口比例", "%"),
    bed: defs("每百位老人的照顧床位", "床"), bed_nb: defs("含鄰近鄉鎮的照顧床位", "床"), er: defs("到急救責任醫院距離", "km"), cvs: defs("每萬人便利商店", "家"),
    bus: defs("公車鐵路服務", "%", 0), stop: defs("附近有站", "%", 0), accident_per_km2: defs("事故密度", "件"),
    st_jobs_ratio: defs("在地工作量", "倍", 2), st_prod_per_worker: defs("每工作者產值", "萬元"), tour_lodging_count: defs("旅宿家數", "家", 0),
    st_pir_std: defs("買房年數", "年", 1, -1), inc: defs("所得中位數", "萬元"), price: defs("單價", "萬元"),
    forest: defs("森林占比", "%"), flood: defs("淹水潛勢占比", "%"), debris: defs("土石流占比", "%"), st_shelter_indoor_per100: defs("室內避難容量", "人", 0),
  },
  industry_div: { C: "製造業", I: "住宿及餐飲業", G: "批發及零售業" },
};
const ind = (v: number, rank = 10, total = 368, pos = 0.5, tie = 1): IndTuple => [v, rank, total, pos, null, null, tie];
const baseTown = (over: Partial<TownProfile> = {}): TownProfile => ({
  co: "南投縣", tw: "埔里鎮", en: "Puli Township", ty: "town",
  sc: [], ind: {
    reg_pop: ind(77000, 70), growth: ind(-1.5), old: ind(20), bed: ind(6, 100), bed_nb: ind(7, 120), er: ind(3), cvs: ind(5),
    bus: ind(40), stop: ind(70), accident_per_km2: ind(2), st_jobs_ratio: ind(0.8), st_prod_per_worker: ind(90), tour_lodging_count: ind(150, 11),
    st_pir_std: ind(9), inc: ind(70), price: ind(15), forest: ind(60), flood: ind(4), debris: ind(2), st_shelter_indoor_per100: ind(80),
  },
  nat: -3.2, soc: 1.4, occ: 80, pir_src: "town", low_reg: 0, comp: 1200, div: [["G", 300], ["I", 200]], spec: ["I", 2.1, 60],
  sim: [], stn: 1, elev: 400, attr: 3, herit: 2, hi: ["tour_lodging_count"], lo: ["growth"], bbox: [120.9, 23.9, 121.1, 24.1], ...over,
});
const make = (lang: "zh-TW" | "en" | "ja", towns: TownProfilesFile["towns"] = {}): ProfileCtx => {
  const t = ((key: string, vars?: Record<string, string | number>) => translate(LOCALES[lang], INTL[lang], key, vars)) as ProfileCtx["t"];
  const fmt = ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"];
  return { t, fmt, lang, schema: SCHEMA, towns, bizName: (c) => SCHEMA.industry_div[c] ?? c, countyName: (zh) => zh };
};

describe("鄉鎮檔案：句子", () => {
  it("三語定位句都有句號、沒有未替換的 {x}、沒有 key 字串", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const s = leadSentence(baseTown(), make(lang), "10008010");
      expect(s).not.toMatch(/\{|territory\.profile/);
      expect(s.length).toBeGreaterThan(10);
    }
    expect(leadSentence(baseTown(), make("zh-TW"), "10008010")).toContain("七年來減少 1.5%");
    expect(leadSentence(baseTown(), make("en"), "10008010")).toMatch(/^A town township in/i);
  });

  it("缺值時句子仍通順：沒有人口、沒有類型、沒有成長", () => {
    const t = baseTown({ ty: null, ind: {} });
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const s = leadSentence(t, make(lang), "09020020");
      expect(s).not.toMatch(/undefined|NaN|\{/);
    }
    expect(leadSentence(t, make("zh-TW"), "09020020")).toBe("南投縣的鄉鎮。");
  });

  it("最突出的名次事實只在前 30%、非大量並列、值大於 0 時寫", () => {
    const lodging = baseTown({ ind: { ...baseTown().ind, price: ind(15, 300), st_shelter_indoor_per100: ind(80, 300) } });
    expect(leadSentence(lodging, make("zh-TW"), "x")).toContain("合法旅宿 150 家，全台第 11 多");
    const none = baseTown({ ind: { ...baseTown().ind, tour_lodging_count: ind(0, 1, 368, 0, 200), price: ind(5, 300), st_shelter_indoor_per100: ind(5, 300) } });
    expect(leadSentence(none, make("zh-TW"), "x")).not.toContain("全台");
  });

  it("照顧床位：0 床寫「沒有住宿型照顧機構」、不寫成倒數；有相鄰值才補相鄰", () => {
    const zero = baseTown({ ind: { ...baseTown().ind, bed: ind(0, 200, 368, 0, 150), bed_nb: ind(3.4, 180) } });
    const s = sectionIntro("care", zero, make("zh-TW"));
    expect(s).toContain("鄉鎮內沒有住宿型照顧機構");
    expect(s).toContain("3.4 床");
    expect(s).not.toMatch(/倒數/);
    const zeroNoNb = baseTown({ ind: { ...baseTown().ind, bed: ind(0, 200, 368, 0, 150), bed_nb: null } });
    expect(sectionIntro("care", zeroNoNb, make("en"))).toBe("There is no residential care facility in the township.");
    expect(sectionIntro("care", baseTown({ ind: { ...baseTown().ind, bed: null } }), make("zh-TW"))).toContain("未涵蓋");
  });

  it("特產只在家數 ≥10 時寫；沒有公司時寫沒有登記公司", () => {
    expect(sectionIntro("work", baseTown(), make("zh-TW"))).toContain("住宿及餐飲業的占比是全台平均的 2.1 倍");
    expect(sectionIntro("work", baseTown({ spec: ["I", 3, 9] }), make("zh-TW"))).not.toContain("全台平均");
    expect(sectionIntro("work", baseTown({ comp: 0, div: [], spec: null }), make("zh-TW"))).toBe("沒有登記公司。");
    expect(sectionIntro("work", baseTown({ comp: null }), make("zh-TW"))).toBeNull();
  });

  it("交通：班次不全只講附近有站；房價用全縣值要加註", () => {
    const noBus = baseTown({ ind: { ...baseTown().ind, bus: null, stop: ind(55) } });
    expect(sectionIntro("transport", noBus, make("zh-TW"))).toBe("班次資料不全，未涵蓋；55% 的人附近有站。");
    expect(sectionIntro("transport", baseTown(), make("zh-TW"))).toContain("40% 的人走得到");
    expect(sectionIntro("housing", baseTown({ pir_src: "county" }), make("zh-TW"))).toContain("全縣");
    expect(sectionIntro("housing", baseTown({ ind: { ...baseTown().ind, st_pir_std: null } }), make("ja"))).toContain("対象外");
  });

  it("公車登錄不全旗標加註（低登錄）", () => {
    const secs = buildSections(baseTown({ low_reg: 1 }), make("zh-TW"));
    expect(secs.find((s) => s.id === "transport")!.notes.length).toBe(2);
    expect(buildSections(baseTown(), make("zh-TW")).find((s) => s.id === "transport")!.notes.length).toBe(1);
  });
});

describe("鄉鎮檔案：列、名次、並列", () => {
  it("null 值＝未涵蓋：沒有位置、沒有名次", () => {
    const r = buildRow("bed", baseTown({ ind: { bed: null } }), make("zh-TW"));
    expect(r).toMatchObject({ value: null, position: null, rank: null });
  });
  it("0 是真值：有值、有名次", () => {
    const r = buildRow("bed", baseTown({ ind: { bed: ind(0, 200, 368, 0, 150) } }), make("zh-TW"));
    expect(r.value).toBe("0.0");
    expect(r.rank).toBe("並列第 200 名");
    expect(r.rankTitle).toContain("150");
  });
  it("名次：單一寫「第 r 名」，並列寫「並列第 r 名」三語", () => {
    expect(rankLabel(make("zh-TW").t, ind(1, 5)).text).toBe("第 5 名");
    expect(rankLabel(make("en").t, ind(1, 5, 368, 0.5, 3)).text).toBe("Tied no. 5");
    expect(rankLabel(make("ja").t, ind(1, 5, 368, 0.5, 3)).text).toBe("5位タイ");
  });
  it("位置夾在 0–1；前三／後三丟掉沒值的", () => {
    expect(buildRow("growth", baseTown({ ind: { growth: ind(1, 1, 368, 1.4) } }), make("zh-TW")).position).toBe(1);
    expect(hiLoRows(["growth", "nope", "bed"], baseTown({ ind: { growth: ind(1), bed: null } }), make("zh-TW")).map((r) => r.id)).toEqual(["growth"]);
  });
  it("六段都有列，輔助指標也列", () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(["population", "care", "transport", "work", "housing", "hazard"]);
    for (const s of SECTIONS) for (const id of s.ids) expect(SCHEMA.indicators[id], id).toBeDefined();
  });
  it("戶籍人口：中日文 ≥1 萬寫萬、英文寫全數", () => {
    expect(popText(292000, make("zh-TW"))).toBe("29.2 萬");
    expect(popText(7858, make("zh-TW"))).toBe("7,858");
    expect(popText(292000, make("en"))).toBe("292,000");
  });
});

describe("鄉鎮檔案：標題、相似鄉鎮、雷達", () => {
  it("標題：中文縣市＋鄉鎮，英文鄉鎮, 縣市", () => {
    expect(townTitle(baseTown(), "10008010", make("zh-TW"))).toBe("南投縣 埔里鎮");
    expect(townTitle(baseTown(), "10008010", make("en"))).toBe("Puli Township, 南投縣");
  });
  it("相似鄉鎮少於 3 個、檔案裡找不到的代碼會略過", () => {
    const sim = baseTown({ ty: "rural", sim: ["A", "B", "ZZ"] });
    const towns = { A: baseTown({ tw: "甲", ind: { reg_pop: ind(5000), old: null, st_pir_std: ind(8) } }), B: baseTown({ tw: "乙", ind: {} }) };
    const out = similarTowns(sim, make("zh-TW", towns));
    expect(out.map((s) => s.code)).toEqual(["A", "B"]);
    expect(out[0]).toMatchObject({ pop: "5,000", old: null, pir: "8.0" });
    expect(out[1]).toMatchObject({ pop: null, old: null, pir: null });
  });
  it("雷達：有分數＝等級；等級 none＝沒有；兩者皆空＝未涵蓋", () => {
    expect(scoreState([88, "A"])).toMatchObject({ state: "grade", grade: "A" });
    expect(scoreState([null, "none"])).toEqual({ state: "none" });
    expect(scoreState([null, null])).toEqual({ state: "uncovered" });
  });
});

describe("鄉鎮檔案：地圖", () => {
  it("人口分界遞增；鏡頭縮放夾在各看法的範圍內", () => {
    expect([...POP_BREAKS]).toEqual([...POP_BREAKS].sort((a, b) => a - b));
    expect(clampZoom("pop", 14)).toBe(11.4);
    expect(clampZoom("transit", 8)).toBe(10.5);
    expect(clampZoom("hazard", 11)).toBe(11);
  });
});

describe("鄉鎮檔案：開關與還原", () => {
  beforeEach(() => { territoryStore.setOpen(false); territoryStore.setOpen(true); });
  it("開檔案不動地圖上色與選取；關閉回到原狀", () => {
    territoryStore.setMode("town");
    territoryStore.select({ town_code: "10008010", res: 7 } as never);
    const before = territoryStore.getSnapshot();
    territoryStore.openProfile("10008010");
    territoryStore.setProfileLayer("hazard");
    const during = territoryStore.getSnapshot();
    expect(during.profileCode).toBe("10008010");
    expect(during.selected).toBe(before.selected);
    expect(during.activeKey).toBe(before.activeKey);
    expect(during.mode).toBe("town");
    territoryStore.closeProfile();
    const after = territoryStore.getSnapshot();
    expect(after.profileCode).toBeNull();
    expect(after.selected).toBe(before.selected);
    expect(after.activeKey).toBe(before.activeKey);
  });
  it("面板沒開時不能開檔案；關面板連檔案一起關", () => {
    territoryStore.setOpen(false);
    territoryStore.openProfile("10008010");
    expect(territoryStore.getSnapshot().profileCode).toBeNull();
    territoryStore.setOpen(true);
    territoryStore.openProfile("10008010");
    territoryStore.setOpen(false);
    expect(territoryStore.getSnapshot().profileCode).toBeNull();
  });
});

const REAL = join(root, "public/geo/h3_territory/town_profiles_20261214.json");
describe.skipIf(!existsSync(REAL))("鄉鎮檔案：資料契約（本機有檔才跑）", () => {
  const data: TownProfilesFile = existsSync(REAL) ? JSON.parse(readFileSync(REAL, "utf8")) : ({} as never);
  it("368 個鄉鎮，每個都有 bbox、sim 代碼存在、ind 是 7 欄", () => {
    const codes = Object.keys(data.towns);
    expect(codes.length).toBe(data._schema.n_towns);
    for (const [code, t] of Object.entries(data.towns)) {
      expect(t.bbox.length, code).toBe(4);
      expect(t.bbox[0]).toBeLessThan(t.bbox[2]);
      for (const s of t.sim) expect(data.towns[s], `${code} sim ${s}`).toBeDefined();
      for (const v of Object.values(t.ind)) if (v) expect(v.length).toBe(7);
      for (const id of [...t.hi, ...t.lo]) expect(data._schema.indicators[id], `${code} ${id}`).toBeDefined();
    }
  });
  it("缺值鄉鎮（金沙鎮、烏坵鄉、萬榮鄉）與少於 3 個相似的鄉鎮，三語都組得出句子", () => {
    const picks = ["09020020", "09020060", "10015120", ...Object.keys(data.towns).filter((c) => data.towns[c]!.sim.length < 3)];
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const ctx = make(lang, data.towns);
      Object.assign(ctx, { schema: data._schema, bizName: (c: string) => data._schema.industry_div[c] ?? c });
      for (const code of picks) {
        const t = data.towns[code];
        if (!t) continue;
        const all = [leadSentence(t, ctx, code), ...buildSections(t, ctx).flatMap((s) => [s.intro ?? "", ...s.notes])];
        for (const s of all) expect(s, `${lang} ${code}`).not.toMatch(/undefined|NaN|\{|territory\.profile|\bnull\b/);
        similarTowns(t, ctx);
      }
    }
  });
});
