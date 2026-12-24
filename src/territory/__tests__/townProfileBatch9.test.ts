/** 第 8 批甲：氣候、停班、耐震、災害補充。年均溫、年雨量、逐月值在重算中，這裡不寫死它們的數值。 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/translate";
const INTL = { "zh-TW": "zh-TW", en: "en-US", ja: "ja-JP" } as const;
import { buildBlock, buildRow, buildSections, rowsOf, type ProfileCtx, type TownProfilesFile } from "../townProfileModel";
import { townHighlights } from "../townProfileHighlights";
import { compareSections, topDiffs, type PlaceSide } from "../placeCompareModel";
import { NO_PICK_IDS } from "../townProfileSections";
import { trNote } from "../townProfileGlossary";

const root = join(__dirname, "../../..");
const DATA = join(root, "public/geo/h3_territory/town_profiles_20261224.json");
const HAS = existsSync(DATA);
const load = (lang: string): Record<string, string> => JSON.parse(readFileSync(join(root, "src/i18n/locales", lang, "territory.json"), "utf8"));

it("資料端的譯文寫成 [en, ja] 或 {en, ja} 都能讀", () => {
  expect(trNote("x", "en", { n: { x: ["E", "J"] } })).toBe("E");
  expect(trNote("x", "ja", { n: { x: { en: "E", ja: "J" } } })).toBe("J");
});

describe.skipIf(!HAS)("鄉鎮檔案第 8 批甲：實際資料（本機有檔才跑）", () => {
  const file = (HAS ? JSON.parse(readFileSync(DATA, "utf8")) : { towns: {}, _schema: {} }) as TownProfilesFile;
  const mk = (lang: "zh-TW" | "en" | "ja" = "zh-TW"): ProfileCtx => {
    const locales = lang === "zh-TW" ? [load("zh-TW")] : [load(lang), load("zh-TW")];
    return {
      t: ((k: string, v?: Record<string, string | number>) => translate(locales, INTL[lang], k, v)) as ProfileCtx["t"],
      fmt: ((n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(INTL[lang], o).format(n)) as ProfileCtx["fmt"],
      lang, schema: file._schema, towns: file.towns, bizName: (c) => c, countyName: (z) => z,
    };
  };
  const find = (name: string) => Object.entries(file.towns).find(([, t]) => t.co + t.tw === name)!;
  const rowOf = (name: string, id: string) => buildRow(id, find(name)[1], mk());

  it("中性題：有值不排名的不組名次；0 顯示 0；沒有調查寫原因不寫 0", () => {
    const zhuoxi = rowOf("花蓮縣卓溪鄉", "lst_summer");
    expect(zhuoxi.value).not.toBeNull();
    expect(zhuoxi.rank).toBeNull();
    expect(zhuoxi.sub).toContain("不排名");
    expect(zhuoxi.caption).toContain("不是氣溫");
    expect(rowOf("臺北市士林區", "isolated")).toMatchObject({ value: null, missing: "只調查原住民族地區" });
    expect(rowOf("新北市永和區", "lsls_zone")).toMatchObject({ value: "0", rank: null });
    for (const [name] of [["臺北市士林區"], ["金門縣烏坵鄉"]] as const) for (const r of buildSections(find(name)[1], mk()).flatMap(rowsOf)) expect(r.rank ?? "", r.id).not.toContain("null");
  });

  it("耐震係數列鄰近斷層與白話一句；停班天數附停課", () => {
    const sds = rowOf("花蓮縣卓溪鄉", "seismic_sds");
    expect(sds.sub).toContain("表列鄰近斷層");
    expect(sds.caption).toContain("數字越大");
    expect(rowOf("花蓮縣卓溪鄉", "closure_days").sub).toContain("停課另計");
  });

  it("缺名的斷層（nan、空字串）不顯示", () => {
    for (const code of Object.keys(file.towns)) for (const id of ["seismic_sds", "fault_zone_pct"]) expect(buildRow(id, file.towns[code]!, mk()).sub ?? "", `${code} ${id}`).not.toMatch(/nan|、$|、、/);
  });

  it("高差註記：寫多數居民住的海拔範圍", () => {
    const r = rowOf("臺中市和平區", "temp_year");
    expect(r.sub).toContain("多數居民住在海拔");
    expect(r.notes.join("")).toContain("人口聚居位置");
    expect(rowOf("臺北市士林區", "temp_year").sub).toBeUndefined();
  });

  it("氣候段與折線區塊", () => {
    const [, town] = find("臺北市士林區");
    const secs = buildSections(town, mk());
    expect(secs.find((s) => s.id === "climate")!.rows.map((r) => r.id)).toEqual(["temp_year", "rain_year", "rain_days", "hot35_station_days", "lst_summer"]);
    expect(secs.find((s) => s.id === "climate")!.intro).toContain("推估值");
    for (const id of ["climate", "poptrend", "kwhtrend"] as const) expect(buildBlock(id, town, mk())).not.toBeNull();
  });

  it("新題不進地方重點與並排「差最多」，但並排列得出來", () => {
    const codes = Object.keys(file.towns);
    for (const code of codes) for (const h of townHighlights(buildSections(file.towns[code]!, mk()), file.towns[code]!)) {
      expect(h.section.id).not.toBe("climate");
      expect(NO_PICK_IDS.has(h.row.id), `${code} ${h.row.id}`).toBe(false);
    }
    const side = (name: string): PlaceSide => { const [code, town] = find(name); return { code, name, town }; };
    const a = side("臺北市士林區"), b = side("花蓮縣卓溪鄉");
    const secs = compareSections(a, b, mk());
    const ids = secs.flatMap((s) => [...s.rows, ...s.more].map((r) => r.id));
    for (const id of ["temp_year", "closure_days", "seismic_sds", "hydrant_km2"]) expect(ids).toContain(id);
    for (const d of topDiffs(secs, a, b, mk())) { expect(d.section.id).not.toBe("climate"); expect(NO_PICK_IDS.has(d.row.id)).toBe(false); }
  });
});
