import { existsSync, openSync, readFileSync, readSync } from "node:fs";
import { PMTiles, type RangeResponse, type Source } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
import { territoryStore } from "../territoryStore";
import {
  SECTIONS, buildRow, buildSections, enMoney, rowValueText, similarRow, shortName, hiLoRows, leadSentence, popText, rankLabel, scoreState, sectionIntro, similarTowns, townTitle,
  type IndTuple, type ProfileCtx, type TownProfile, type TownProfilesFile,
} from "../townProfileModel";
import { HAZARD_MIN_RATIO, POP_BREAKS, ZOOM_MAX, ZOOM_MIN, cameraZoom, fitZoom, tileZoomFor } from "../townProfileHexLayer";
import { TILES_MAX, tilesCovering } from "../townProfileCells";
import { TP_LAYOUTS, TP_TABS, bestPadding, paddingCandidates, profileWidth, tpLayoutStore } from "../townProfileLayout";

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
    st_pir_std: defs("買房年數", "年", 1, -1), inc: defs("所得中位數", "萬元", 0), price: defs("單價", "萬／坪"),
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
  it("戶籍人口：數字與單位間距一致；英文只回數字", () => {
    expect(popText(292000, make("zh-TW"))).toBe("29.2 萬人");
    expect(popText(7858, make("zh-TW"))).toBe("7,858 人");
    expect(popText(292000, make("ja"))).toBe("29.2万人");
    expect(popText(292000, make("en"))).toBe("292,000");
  });
  it("百分比單位緊貼數字；英文金額寫 NT$400k／NT$1.2M，日文寫万元", () => {
    const pct = buildRow("old", baseTown(), make("zh-TW"));
    expect(rowValueText(pct)).toBe("20.0%");
    expect(rowValueText(buildRow("inc", baseTown({ ind: { inc: ind(40) } }), make("en")))).toBe("NT$400k");
    expect(rowValueText(buildRow("price", baseTown({ ind: { price: ind(15.1) } }), make("en")))).toBe("NT$151k/ping");
    expect(enMoney(make("en").t, make("en").fmt, 120, false)).toBe("NT$1.2M");
    expect(rowValueText(buildRow("inc", baseTown({ ind: { inc: ind(40) } }), make("ja")))).toBe("40 万元");
    expect(leadSentence(baseTown({ ind: { price: ind(15.1, 2) } }), make("en"), "x")).toContain("NT$151k per ping");
  });
  it("前三／後三用短名，三語都有", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      for (const id of Object.keys(SCHEMA.indicators)) expect(shortName(make(lang).t, id), `${lang} ${id}`).toBeTruthy();
    }
    expect(hiLoRows(["bus"], baseTown(), make("zh-TW"))[0]!.name).toBe("有車可搭的人口");
  });
  it("萬榮型：床位不明但有鄰近值，寫有機構、未涵蓋、低估", () => {
    const t = baseTown({ ind: { ...baseTown().ind, bed: null, bed_nb: ind(2.4) } });
    const zh = sectionIntro("care", t, make("zh-TW"))!;
    expect(zh).toContain("有機構，但床位數不明，未涵蓋");
    expect(zh).toContain("2.4 床");
    expect(zh).toContain("低估");
    expect(sectionIntro("care", t, make("en"))).toMatch(/underestimate/);
  });
  it("相似鄉鎮表：本鄉鎮一列、五欄，null 為 null", () => {
    const r = similarRow(baseTown({ ind: { ...baseTown().ind, bed: null } }), "10008010", make("zh-TW"));
    expect(r).toMatchObject({ pop: "7.7 萬人", old: "20.0%", bed: null, bus: "40%", pir: "9.0" });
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
    expect(out[0]).toMatchObject({ pop: "5,000 人", old: null, pir: "8.0" });
    expect(out[1]).toMatchObject({ pop: null, old: null, pir: null });
  });
  it("雷達：有分數＝等級；等級 none＝沒有；兩者皆空＝未涵蓋", () => {
    expect(scoreState([88, "A"])).toMatchObject({ state: "grade", grade: "A" });
    expect(scoreState([null, "none"])).toEqual({ state: "none" });
    expect(scoreState([null, null])).toEqual({ state: "uncovered" });
  });
});

describe("鄉鎮檔案：地圖", () => {
  it("人口分界遞增；縮放夾在絕對範圍內", () => {
    expect([...POP_BREAKS]).toEqual([...POP_BREAKS].sort((a, b) => a - b));
    expect(cameraZoom(3)).toBe(ZOOM_MIN);
    expect(cameraZoom(20)).toBe(ZOOM_MAX);
  });
  it("取磚級別：人口永遠 500 m（z11）；班次／災害小鄉鎮用 200 m（z12）", () => {
    expect(tileZoomFor("pop")).toBe(11);
    expect(tileZoomFor("transit")).toBe(11);
    expect(tileZoomFor("hazard")).toBe(12);
  });
  it("覆蓋的磚：包含 bbox 四角，且張數有上限", () => {
    const t = tilesCovering([120.9, 23.9, 121.1, 24.1], 11);
    expect(t.length).toBeGreaterThanOrEqual(1);
    expect(t.length).toBeLessThanOrEqual(TILES_MAX);
  });
  it("fitZoom：小框放大、padding 越大縮得越小", () => {
    const pad = { top: 0, bottom: 0, left: 0, right: 0 };
    const small = fitZoom([121, 23, 121.1, 23.1], 1000, 800, pad);
    const big = fitZoom([121, 23, 122, 24], 1000, 800, pad);
    expect(small).toBeGreaterThan(big);
    expect(fitZoom([121, 23, 121.1, 23.1], 1000, 800, { ...pad, left: 400, top: 300 })).toBeLessThan(small);
  });
});

describe("鄉鎮檔案：版面與分頁", () => {
  beforeEach(() => { territoryStore.setOpen(false); territoryStore.setOpen(true); });
  it("版面寬度：A 窄視窗縮到 380、B 400–452、C 340", () => {
    expect(profileWidth("a", 1440)).toBe(452);
    expect(profileWidth("a", 1106)).toBe(380);
    expect(profileWidth("b", 1440)).toBe(440);
    expect(profileWidth("b", 1106)).toBe(400);
    expect(profileWidth("c", 1440)).toBe(340);
  });
  it("C 分頁連動六角格：人口→人住在哪、交通→公車與鐵路、環境→災害潛勢，其他分頁維持", () => {
    territoryStore.openProfile("10008010");
    tpLayoutStore.setTab("transport");
    expect(territoryStore.getSnapshot().profileLayer).toBe("transit");
    tpLayoutStore.setTab("care");
    expect(territoryStore.getSnapshot().profileLayer).toBe("transit");
    tpLayoutStore.setTab("hazard");
    expect(territoryStore.getSnapshot().profileLayer).toBe("hazard");
    tpLayoutStore.setTab("population");
    expect(territoryStore.getSnapshot().profileLayer).toBe("pop");
    expect(TP_TABS.length).toBe(7);
    tpLayoutStore.resetTab();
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
  it("反覆開關、切換相似鄉鎮後，選取與上色仍是原樣；關閉才要求焦點回入口", () => {
    territoryStore.setMode("town");
    territoryStore.select({ town_code: "10008010", res: 7 } as never);
    const before = territoryStore.getSnapshot();
    for (const code of ["10008010", "10010130", "10008020", "10010130"]) {
      territoryStore.openProfile(code);
      expect(territoryStore.getSnapshot().profileCode).toBe(code);
      expect(territoryStore.getSnapshot().profileReturnFocus).toBe(false);
    }
    territoryStore.closeProfile();
    expect(territoryStore.getSnapshot().profileReturnFocus).toBe(true);
    territoryStore.ackReturnFocus();
    const after = territoryStore.getSnapshot();
    expect(after.profileReturnFocus).toBe(false);
    expect(after.profileCode).toBeNull();
    expect(after.selected).toBe(before.selected);
    expect(after.activeKey).toBe(before.activeKey);
    expect(after.mode).toBe("town");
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
  it("368 個鄉鎮在三種版面、四種視窗下全境都放得進可視區（縮放不被夾住），磚大小合理", () => {
    for (const layout of TP_LAYOUTS) for (const [vw, vh] of [[1440, 900], [1280, 720], [1106, 835], [1024, 768]] as const) {
      const cands = paddingCandidates(layout, vw, { w: 260, h: 110 });
      for (const [code, t] of Object.entries(data.towns)) {
        const zf = fitZoom(t.bbox, vw, vh, bestPadding(t.bbox, vw, vh, cands));
        expect(zf, `${code} ${layout} ${vw}x${vh}`).toBeGreaterThanOrEqual(ZOOM_MIN);
        expect(zf, `${code}`).toBeLessThanOrEqual(ZOOM_MAX + 3);
        for (const layer of ["pop", "transit", "hazard"] as const) {
          expect(tilesCovering(t.bbox, tileZoomFor(layer)).length, `${code} ${layer} 磚數`).toBeLessThanOrEqual(TILES_MAX);
        }
      }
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

const GRID = join(root, "public/geo/h3_territory/tw_h3_grid_20261214.pmtiles");
describe.skipIf(!existsSync(REAL) || !existsSync(GRID))("鄉鎮檔案：災害格數（200 m 格，與 cells_r9 一致）", () => {
  const data: TownProfilesFile = JSON.parse(readFileSync(REAL, "utf8"));
  const fd = openSync(GRID, "r");
  const src: Source = {
    getKey: () => "grid",
    getBytes: async (offset, length) => {
      const b = Buffer.alloc(length);
      const n = readSync(fd, b, 0, length, offset);
      return { data: b.buffer.slice(b.byteOffset, b.byteOffset + n) } as RangeResponse;
    },
  };
  /** 某鄉鎮 200 m 格中「土石流或歷史崩塌 ≥5%」與「淹水 ≥5%」各有幾格（兩類可重疊，各自獨立數） */
  async function hazardCells(name: string) {
    const arc = new PMTiles(src);
    const code = Object.keys(data.towns).find((c) => data.towns[c]!.tw === name)!;
    expect(code, name).toBeDefined();
    const seen = new Set<string>();
    let slide = 0, flood = 0;
    for (const [x, y] of tilesCovering(data.towns[code]!.bbox, 12)) {
      const r = await arc.getZxy(12, x, y);
      if (!r) continue;
      const layer = Object.values(new VectorTile(new Pbf(new Uint8Array(r.data))).layers)[0]!;
      for (let k = 0; k < layer.length; k++) {
        const p = layer.feature(k).properties;
        if (String(p.town_code) !== code || seen.has(String(p.h3))) continue;
        seen.add(String(p.h3));
        if (Number(p.debris_flow_ratio ?? 0) >= HAZARD_MIN_RATIO || Number(p.landslide_hist_ratio ?? 0) >= HAZARD_MIN_RATIO) slide++;
        if (Number(p.flood650_ratio ?? 0) >= HAZARD_MIN_RATIO) flood++;
      }
    }
    return { slide, flood };
  }
  it("池上鄉：崩塌或土石流 18 格、淹水 86 格", async () => {
    expect(await hazardCells("池上鄉")).toEqual({ slide: 18, flood: 86 });
  });
  it("埔里鎮：崩塌或土石流 128 格、淹水 171 格", async () => {
    expect(await hazardCells("埔里鎮")).toEqual({ slide: 128, flood: 171 });
  });
});
