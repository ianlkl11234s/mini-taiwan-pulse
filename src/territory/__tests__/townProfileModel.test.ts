import { existsSync, openSync, readFileSync, readSync } from "node:fs";
import { PMTiles, type RangeResponse, type Source } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { CHILD_IDS } from "../townProfileSections";
import { translate } from "../../i18n/translate";
import { GRID_FIELDS, gridAttribute, profilePins, rowLayer } from "../townProfileThemes";
import { territoryStore } from "../territoryStore";
import {
  SECTION_DEFS, MAIN_MAX, buildRow, buildSections, detailSections, enMoney, rowValueText, similarRow, shortName, hiLoRows, leadSentence, profileParagraph, popText, rankLabel, scoreState, sectionIntro, similarTowns, townTitle,
  type IndTuple, type ProfileCtx, type TownProfile, type TownProfilesFile,
} from "../townProfileModel";
import { HAZARD_MIN_RATIO, POP_BREAKS, ZOOM_MAX, ZOOM_MIN, cameraZoom, fitZoom, tileZoomFor } from "../townProfileHexLayer";
import { TILES_MAX, tilesCovering } from "../townProfileCells";
import { PROFILE_WIDTH, bestPadding, paddingCandidates } from "../townProfileLayout";

const root = join(__dirname, "..", "..", "..");
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));
const LOCALES = { "zh-TW": [load("zh-TW")], en: [load("en"), load("zh-TW")], ja: [load("ja"), load("zh-TW")] } as const;
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;

const defs = (zh: string, unit: string, decimals = 1, direction = 1) => ({ zh, en: zh, ja: zh, unit, decimals, direction, aux: false });
const SCHEMA: TownProfilesFile["_schema"] = {
  n_towns: 368, scores_order: [],
  indicators: {
    reg_pop: defs("戶籍人口", "人", 0), growth: defs("七年人口變化", "%"), old: defs("65 歲以上人口比例", "%"),
    bed: defs("每百位老人的照顧床位", "床"), bed_nb: defs("含鄰近鄉鎮的照顧床位", "床"), er: defs("到急救責任醫院距離", "km", 1, -1), cvs: defs("每萬人便利商店", "家"),
    bus: defs("公車鐵路服務", "%", 0), stop: defs("附近有站", "%", 0), accident_per_km2: defs("事故密度", "件"),
    st_jobs_ratio: defs("在地工作量", "倍", 2), st_prod_per_worker: defs("每工作者產值", "萬元"), tour_lodging_count: defs("旅宿家數", "家", 0),
    st_pir_std: defs("買房年數", "年", 1, -1), inc: defs("所得中位數", "萬元", 0), price: defs("單價", "萬／坪"),
    forest: defs("森林占比", "%"), flood: defs("淹水潛勢占比", "%", 1, -1), debris: defs("土石流占比", "%", 1, -1), st_shelter_indoor_per100: defs("室內避難容量", "人", 0),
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

describe("鄉鎮明細比較", () => {
  it("簡介使用當地實值，保留年份與名次方向，跳過重複的人口和缺值", () => {
    const town = baseTown();
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const ctx = make(lang);
      const row = { ...buildRow("old", town, ctx), year: "2025" };
      const summary = profileParagraph(town, ctx, "10008020", [buildRow("reg_pop", town, ctx), { ...row, value: null, name: "MISSING" }, row]);
      expect(summary).toContain(lang === "en" ? town.en : town.tw);
      expect(summary).toContain("2025");
      expect(summary).toContain(row.rank!);
      expect(summary).not.toMatch(/MISSING|territory\.|[{}]/);
    }
  });

  it("不跨次累積說明，名次與白話排除同值，中位數採各鄉鎮等權", () => {
    const t = baseTown();
    t.ind.bus = ind(84.49, 1, 4, 0.83, 2);
    t.ind.stop = ind(99.51, 1, 4, 1);
    t.ind.flood = ind(2, 1, 4, 0.16, 2);
    t.ind.debris = ind(0, 1, 4, 0.16, 2);
    const ctx = make("zh-TW", { a: t, b: baseTown(), c: baseTown(), d: t });
    const get = () => detailSections(t, ctx).flatMap((s) => s.rows);
    const rows = get();
    const bus = rows.find((r) => r.id === "bus")!;
    expect(bus).toMatchObject({ value: "84.5", comparison: "高於 2 個鄉鎮 · 並列", median: "62.2%", notes: ["公車鐵路服務"] });
    expect(get().find((r) => r.id === "bus")!.notes).toEqual(bus.notes);
    expect(buildRow("reg_pop", t, ctx).notes).toEqual([]);
    expect(rows.find((r) => r.id === "stop")!.value).toBe("99.5");
    expect(rows.find((r) => r.id === "flood")!.comparison).toContain("低於 2 個鄉鎮");
    expect(rows.find((r) => r.id === "debris")!.position).toBeNull();
  });
});

describe("鄉鎮檔案：句子", () => {
  it("三語定位句都有句號、沒有未替換的 {x}、沒有 key 字串", () => {
    for (const lang of ["zh-TW", "en", "ja"] as const) {
      const s = leadSentence(baseTown(), make(lang), "10008010");
      expect(s).not.toMatch(/\{|territory\.profile/);
      expect(s.length).toBeGreaterThan(10);
    }
    expect(leadSentence(baseTown(), make("zh-TW"), "10008010")).toContain("七年來減少 1.5%");
    expect(leadSentence(baseTown(), make("en"), "10008010")).toMatch(/^Town township in/);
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
  it("0 是真值：寫 0、不寫名次，改寫同值鄉鎮數；橫條圓點在最左", () => {
    const r = buildRow("bed", baseTown({ ind: { bed: ind(0, 200, 368, 0.135, 150) } }), make("zh-TW"));
    expect(r.value).toBe("0");
    expect(r.rank).toBe("150 個鄉鎮相同");
    expect(r.rank).not.toMatch(/第/);
    expect(r.position).toBe(0);
    expect(r.rankTitle).toContain("150");
    expect(buildRow("bed", baseTown({ ind: { bed: ind(0, 367, 367, 0, 1) } }), make("zh-TW")).rank).toBeNull();
  });
  it("土石流、淹水的 0 寫範圍文字（土石流是「未劃設影響範圍」）", () => {
    const t = baseTown({ ind: { debris: ind(0, 1, 349, 0.262, 183), flood: ind(0, 1, 352, 0.04, 31) } });
    expect(buildRow("debris", t, make("zh-TW"))).toMatchObject({ name: "土石流影響範圍", value: "0", rank: "未劃設影響範圍", position: 0 });
    expect(buildRow("flood", t, make("zh-TW"))).toMatchObject({ value: "0", rank: "沒有淹水潛勢範圍" });
    expect(buildRow("debris", t, make("en")).rank).toBe("None mapped");
    expect(buildRow("debris", t, make("ja")).rank).toBe("影響範囲の設定なし");
  });
  it("非 0 但四捨五入成 0 的寫「<最小值」，人口變化寫「±」", () => {
    const row = (id: string, v: number, lang: "zh-TW" | "en" | "ja" = "zh-TW") => buildRow(id, baseTown({ ind: { [id]: ind(v, 100) } }), make(lang));
    expect(row("debris", 0.04).value).toBe("<0.1");
    expect(row("flood", 0.01).value).toBe("<0.1");
    expect(row("forest", 0.0039).value).toBe("<0.1");
    expect(row("bus", 0.18).value).toBe("<1");
    expect(row("accident_per_km2", 0.02).value).toBe("<0.1");
    expect(row("growth", -0.01).value).toBe("±<0.1");
    expect(row("growth", 0.02, "en").value).toBe("±<0.1");
    expect(row("debris", 0.04).rank).toMatch(/第/);
    expect(row("debris", 0.06).value).toBe("0.1");
  });
  it("名次一律寫方向：中位數以上寫高、以下寫低；direction=-1 的 rank 從低端起算", () => {
    const zh = make("zh-TW");
    // 一般指標（rank 從高端數）
    expect(buildRow("inc", baseTown({ ind: { inc: ind(80, 5, 368, 0.99) } }), zh).rank).toBe("第 5 高");
    expect(buildRow("inc", baseTown({ ind: { inc: ind(40, 360, 368, 0.02) } }), zh).rank).toBe("第 9 低"); // 368−360−1+2
    // direction=-1（買房年數：rank 1＝最低）：值高（位置 0.99）→ 從高端起算＝total−rank+1
    expect(buildRow("st_pir_std", baseTown({ ind: { st_pir_std: ind(35.6, 361, 364, 0.99) } }), zh).rank).toBe("第 4 高");
    expect(buildRow("st_pir_std", baseTown({ ind: { st_pir_std: ind(4.5, 3, 364, 0.01) } }), zh).rank).toBe("第 3 低");
    // 用詞：多／少、遠／近
    expect(buildRow("tour_lodging_count", baseTown({ ind: { tour_lodging_count: ind(325, 11, 368, 0.97) } }), zh).rank).toBe("第 11 多");
    expect(buildRow("cvs", baseTown({ ind: { cvs: ind(1, 300, 368, 0.1) } }), zh).rank).toBe("第 69 少");
    expect(buildRow("er", baseTown({ ind: { er: ind(1.1, 8, 368, 0.02) } }), zh).rank).toBe("第 8 近");
    expect(buildRow("er", baseTown({ ind: { er: ind(60, 360, 368, 0.97) } }), zh).rank).toBe("第 9 遠");
    // 並列
    expect(buildRow("inc", baseTown({ ind: { inc: ind(40, 300, 368, 0.1, 5) } }), zh).rank).toBe("並列第 65 低"); // 368−300−5+2
    expect(rankLabel(make("en"), "inc", ind(40, 360, 368, 0.02)).text).toBe("9th lowest");
    expect(rankLabel(make("en"), "inc", ind(80, 3, 368, 0.99, 2)).text).toBe("Tied 3rd highest");
    expect(rankLabel(make("en"), "er", ind(1, 2, 368, 0.1)).text).toBe("2nd nearest");
    expect(rankLabel(make("ja"), "inc", ind(80, 5, 368, 0.99)).text).toBe("高い順 5 位");
    expect(rankLabel(make("ja"), "cvs", ind(1, 300, 368, 0.1, 2)).text).toBe("少ない順 68 位タイ");
  });
  it("位置夾在 0–1；前三／後三丟掉沒值的", () => {
    expect(buildRow("growth", baseTown({ ind: { growth: ind(1, 1, 368, 1.4) } }), make("zh-TW")).position).toBe(1);
    expect(hiLoRows(["growth", "nope", "bed"], baseTown({ ind: { growth: ind(1), bed: null } }), make("zh-TW")).map((r) => r.id)).toEqual(["growth"]);
  });
  it("十四段依序；設定表的 key 都在 schema 裡、主畫面每段 ≤ 6 個（MAIN_MAX＝6）、沒有重複列", () => {
    expect(SECTION_DEFS.map((s) => s.id)).toEqual(["population", "flow", "kids", "care", "transport", "work", "culture", "agri", "housing", "climate", "hazard", "pollution", "ethnic", "politics"]);
    const seen = new Set<string>();
    for (const s of SECTION_DEFS) {
      expect(MAIN_MAX).toBe(6);
      expect(s.main.length, s.id).toBeLessThanOrEqual(6);
      const ASPECTS = ["price5y", "commute_out", "unused_housing", "gfr", "solo_hh", "kwh_hh", "crop_top", "debris_red", "night_vs_reg", "weekend_ratio", "smr", "complaint_top", "turnout26", "birth_rate", "death_rate", "home_death", "income_spread", "work_pop", "biz_age", "doctors", "clinic_peds", "clinic_obgyn", "bed_acute", "bed_chronic", "bed_psych", "finance_branch", "farmland", "soil_top", "soil_ph", "aqua_land", "factory", "debris_streams", "pm25", "soilgw", "penalty", "livestock_water", "indigenous", "nrc", "foreign_origin", "surname", "day_night", "fire", "fire_resp", "asset_income", "rice_share", "uninsured", "ped_share", "kg_public", "acc_casualty", "biz_new3", "rooms_100", "chicken_pp", "big_slide", "flood_years", "green_m2", "eco_core", "complaint_rate", "deity_top", "price_yoy", "river_rpi", "kids_0_1", "kids_0_2", "kids_3_5", "elem_students", "elem_chg", "elem_schools", "nanny_ratio_cty", "elem_class_size", "remote_schools", "cram_density", "family_center", "landmark", "attr_n", "herit_n", "museum", "trail_km", "camping_n", "net_mobile", "net_fixed", "water_pct", "gas_pct", "pharmacy_10k", "atm_10k", "ev_n", "temp_year", "rain_year", "lst_summer", "closure_days", "seismic_sds", "lsls_zone", "lssz_pct", "fault_zone_pct", "isolated", "hydrant_km2", "dist_elem", "rain_days", "heavy_rain_days", "cold10_days", "hot35_station_days", "hot30_station_days", "daycare_n", "daycare_cap", "daycare_cap_100u2", "daycare_public_pct", "kg_n", "kg_cap", "kg_cap_100", "kg_pubnp_pct", "kg_quasi_pct", "co_setup_2025", "co_exit_2025", "co_net_2025", "co_net_13y", "liq_high_pct", "fault_dist_km"];
      for (const id of [...s.main, ...s.more]) {
        const base = id.split("#")[0]!; // key#n＝該題第 n 名項目
        expect(!!SCHEMA.indicators[base] || ASPECTS.includes(base), id).toBe(true);
        if (s.id === "kids" && CHILD_IDS.includes(id)) continue; // 育兒條件重列別段的題
        expect(seen.has(id), `重複 ${id}`).toBe(false); seen.add(id);
      }
    }
  });
  it("整段沒有任何有值欄位就不顯示（尚未接資料的段落一律隱藏）", () => {
    const ids = (t: TownProfile) => buildSections(t, make("zh-TW")).map((s) => s.id);
    expect(ids(baseTown())).toEqual(["population", "care", "transport", "work", "housing", "hazard"]);
    const empty = baseTown({ ind: {}, nat: null, soc: null, comp: null });
    expect(ids(empty)).toEqual([]);
    // 只有一段有值
    expect(ids(baseTown({ ind: { forest: ind(60) }, nat: null, soc: null, comp: null }))).toEqual(["hazard"]);
  });
  it("more 欄位收合、主畫面不含", () => {
    const def = SECTION_DEFS.find((s) => s.id === "care")!;
    expect(def.more).toContain("home_death");
    const s = buildSections(baseTown(), make("zh-TW")).find((x) => x.id === "care")!;
    expect(s.more).toEqual([]);
    expect(s.rows.map((r) => r.id)).toEqual(def.main);
    expect(s.more).toEqual([]); // 沒有這題的資料就不列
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

describe("鄉鎮檔案：開關與還原", () => {
  beforeEach(() => { territoryStore.setOpen(false); territoryStore.setOpen(true); });
  it("只釘選特色對應的真實格網，不把死傷、假日人流、火災或空屋率冒充格內值", () => {
    expect(profilePins(["acc_casualty", "weekend_ratio", "fire", "unused_housing", "forest"])).toEqual(["forest_ratio"]);
    expect(profilePins(["inc", "old", "work_pop", "cvs", "stop", "bus"])).toEqual(["cvs_count", "transit"]);
    expect(rowLayer("price")).toBe("sale_count");
    expect(profilePins(["income_spread", "growth"])).toEqual([]);
    expect(rowLayer("acc_casualty")).toBeUndefined();
    expect(GRID_FIELDS.every((key) => tileZoomFor(key) === 11)).toBe(true);
  });
  it("切換明細不覆蓋捷徑，切換鄉鎮不沿用前一地的選項", () => {
    territoryStore.openProfile("10005090");
    territoryStore.setProfilePins("10005090", ["forest_ratio"]);
    expect(territoryStore.getSnapshot().profileLayer).toBe("forest_ratio");
    territoryStore.setProfileLayer("slope_mean_deg");
    territoryStore.setProfilePins("10005090", ["forest_ratio"]);
    expect(territoryStore.getSnapshot()).toMatchObject({ profilePins: ["forest_ratio"], profileLayer: "slope_mean_deg" });
    territoryStore.openProfile("10004010");
    territoryStore.setProfilePins("10005090", ["forest_ratio"]);
    expect(territoryStore.getSnapshot()).toMatchObject({ profilePins: [], profileLayer: "pop" });
  });
  const attributesPath = join(root, "public/geo/h3_territory/attributes_20261215.json");
  it.skipIf(!existsSync(attributesPath))("逐格欄位均有 res8 統計和多語名稱", () => {
    const list = JSON.parse(readFileSync(attributesPath, "utf8")).attributes;
    for (const field of GRID_FIELDS) {
      const attr = gridAttribute(list, field);
      expect(attr?.stats?.["8"], field).toBeTruthy();
      expect(attr?.name_en && attr.name_ja, field).toBeTruthy();
    }
  });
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

const REAL = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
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
  it("檔案面板寬度固定 440", () => { expect(PROFILE_WIDTH).toBe(440); });
  it("368 個鄉鎮在五種視窗下（含 820 寬平板）全境都放得進可視區（縮放不被夾住），磚大小合理", () => {
    for (const [vw, vh] of [[1440, 900], [1280, 720], [1106, 835], [1024, 768], [820, 1180]] as const) {
      const cands = paddingCandidates(vw, { w: 260, h: 110 });
      for (const [code, t] of Object.entries(data.towns)) {
        const zf = fitZoom(t.bbox, vw, vh, bestPadding(t.bbox, vw, vh, cands));
        expect(zf, `${code} ${vw}x${vh}`).toBeGreaterThanOrEqual(ZOOM_MIN);
        expect(zf, `${code}`).toBeLessThanOrEqual(ZOOM_MAX + 3);
        for (const layer of ["pop", "transit", "hazard"] as const) {
          expect(tilesCovering(t.bbox, tileZoomFor(layer)).length, `${code} ${layer} 磚數`).toBeLessThanOrEqual(TILES_MAX);
        }
      }
    }
  });
  const realCtx = (lang: "zh-TW" | "en" | "ja") => {
    const ctx = make(lang, data.towns);
    return Object.assign(ctx, { schema: data._schema, bizName: (c: string) => data._schema.industry_div[c] ?? c });
  };
  const byName = (co: string, tw: string) => Object.entries(data.towns).find(([, t]) => t.co === co && t.tw === tw)!;
  it("368 鄉鎮 × 全指標：名次方向用原始值獨立重算（高／低、並列），0 值不出現名次、非 0 不顯示成 0", () => {
    const ctx = realCtx("zh-TW");
    const all: Record<string, number[]> = {};
    for (const id of Object.keys(data._schema.indicators)) all[id] = Object.values(data.towns).map((t) => (t.ind[id]?.[1] === null && t.ind[id]?.[0] !== 0 ? null : t.ind[id]?.[0])).filter((v): v is number => typeof v === "number" && !(["debris_red", "aqua_land", "factory", "farmland", "big_slide", "flood_years", "eco_core", "rooms_100", "lsls_zone", "lssz_pct"].includes(id) && v === 0)); // 這幾題 0 不排名，名次只在值 > 0 之間
    let checked = 0;
    for (const [code, t] of Object.entries(data.towns)) {
      for (const [id, def] of Object.entries(data._schema.indicators)) {
        const i = t.ind[id];
        if (!i || i[0] === null) { expect(buildRow(id, t, ctx).rank, `${code} ${id}`).toBeNull(); continue; }
        const row = buildRow(id, t, ctx);
        if (id === "cold10_days") { expect(row.rank).toBeNull(); continue; } // 誤差大於鄉鎮間差距，前端不排名
        if (i[1] === null && i[0] !== 0) { expect(row.rank, `${code} ${id} 不排名`).toBeNull(); continue; }
        const vals = all[id]!;
        const v = i[0];
        const high = 1 + vals.filter((x) => x > v).length;
        const low = 1 + vals.filter((x) => x < v).length;
        const tie = vals.filter((x) => x === v).length;
        if (v === 0) {
          expect(row.rank ?? "", `${code} ${id} 0 值`).not.toMatch(/第|\d+ 高|\d+ 低/);
          expect(row.value, `${code} ${id}`).toBe(["big_slide", "flood_years", "green_m2", "eco_core"].includes(id) ? "沒有" : "0"); // 環境與災害四題 0 寫「沒有」
          expect(row.position).toBe(0);
          continue;
        }
        expect(row.value, `${code} ${id} 非 0 值`).not.toMatch(/^[-−]?0(\.0+)?$/);
        const m = /^(並列)?第 (\d+) (高|低|多|少|遠|近)$/.exec(row.rank ?? "");
        expect(m, `${code} ${id} ${row.rank}`).not.toBeNull();
        const up = i[3] >= 0.5;
        expect(Number(m![2]), `${code} ${id} 名次`).toBe(up ? high : low);
        expect(m![1] === "並列", `${code} ${id} 並列`).toBe(tie > 1);
        expect("高多遠".includes(m![3]!), `${code} ${id} 方向與橫條一致`).toBe(up);
        // direction=-1 的檔案名次是從低端數起：檔案 rank 與獨立重算的低端名次一致
        if (def.direction === -1) expect(i[1], `${code} ${id} rank 方向`).toBe(low);
        else expect(i[1], `${code} ${id} rank 方向`).toBe(high);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });
  it("前三／後三只含 direction≠0 的非輔助指標，且名次文字都帶方向", () => {
    const ctx = realCtx("zh-TW");
    for (const [code, t] of Object.entries(data.towns)) {
      for (const id of [...t.hi, ...t.lo]) {
        expect(data._schema.indicators[id]!.direction, `${code} ${id}`).not.toBe(0);
        expect(data._schema.indicators[id]!.aux, `${code} ${id}`).toBe(false);
      }
      for (const r of [...hiLoRows(t.hi, t, ctx), ...hiLoRows(t.lo, t, ctx)]) expect(r.rank ?? "0", `${code} ${r.id}`).toMatch(/^(並列)?第 \d+ (高|低|多|少|遠|近)$|相同$|^0$|範圍/);
    }
  });
  it("固定例：臺北市中山區土石流＝未劃設影響範圍；松山區、埔里鎮的名次", () => {
    const ctx = realCtx("zh-TW");
    const [, zs] = byName("臺北市", "中山區");
    expect(buildRow("debris", zs, ctx)).toMatchObject({ name: "土石流影響範圍", value: "0", rank: "未劃設影響範圍", position: 0 });
    expect(buildRow("debris", zs, ctx).rankTitle).toContain("183");
    expect(buildSections(zs, ctx).find((x) => x.id === "hazard")!.notes).toContain("土石流只計官方劃設的影響範圍；部分潛勢溪流沒有劃設。");
    const [, sy] = byName("臺北市", "松山區");
    expect(buildRow("st_pir_std", sy, ctx).rank).toMatch(/^第 \d+ 高$/);
    expect(buildRow("reg_pop", sy, ctx).rank).toBe("第 35 多");
    expect(buildRow("growth", sy, ctx).rank).toMatch(/^第 \d+ 低$/);
    const [, pl] = byName("南投縣", "埔里鎮");
    expect(buildRow("tour_lodging_count", pl, ctx).rank).toBe("第 11 多");
    expect(buildRow("inc", pl, ctx).rank).toMatch(/^(並列)?第 \d+ 低$/);
    expect(buildRow("er", pl, ctx).rank).toMatch(/^第 \d+ (遠|近)$/);
  });
  it.each(["zh-TW", "en", "ja"] as const)("句子與列的數字一致：森林、淹水、避難容量、床位、買房年數、公車比例（全部鄉鎮、%s）", (lang) => {
    const ctx = realCtx(lang);
    for (const [code, t] of Object.entries(data.towns)) {
      const secs = buildSections(t, ctx);
      const row = (id: string) => secs.flatMap((x) => x.rows).find((r) => r.id === id) ?? { value: null, unit: "" };
      const hz = secs.find((x) => x.id === "hazard");
      for (const id of ["forest", "flood"]) { const r = row(id); if (r.value !== null) expect(hz?.intro, `${lang} ${code} ${id}`).toContain(`${r.value}${r.unit}`); }
      const care = secs.find((x) => x.id === "care");
      const bed = row("bed"); if (bed.value !== null && bed.value !== "0") expect(care?.intro, `${lang} ${code} bed`).toContain(bed.value);
      const hs = secs.find((x) => x.id === "housing");
      const pir = row("st_pir_std"); if (pir.value !== null) expect(hs?.intro, `${lang} ${code} pir`).toContain(pir.value);
      const tr = secs.find((x) => x.id === "transport");
      const bus = row("bus"); if (bus.value !== null && tr?.intro) expect(tr.intro, `${lang} ${code} bus`).toContain(bus.value);
      const lead = leadSentence(t, ctx, code);
      const sh = row("st_shelter_indoor_per100");
      if (sh.value !== null && /避難|shelter|避難/i.test(lead)) expect(lead, `${lang} ${code} 避難`).toContain(sh.value);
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

const GRID = join(root, "public/geo/h3_territory/tw_h3_grid_20261215.pmtiles");
describe.skipIf(!existsSync(REAL) || !existsSync(GRID))("鄉鎮檔案：災害格數（200 m 格，與 cells_r9 一致）", () => {
  // skipIf 仍會執行這個函式本體（CI 沒有資料檔），讀檔要各自判斷
  const data: TownProfilesFile = existsSync(REAL) ? JSON.parse(readFileSync(REAL, "utf8")) : ({} as never);
  const fd = existsSync(GRID) ? openSync(GRID, "r") : -1;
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
