import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { compareSections, diffScore, filterPlaces, placeOptions, topDiffs, type PlaceSide } from "../placeCompareModel";
import { dividerX, easeWithDone, pairZooms, panelWidth } from "../PlaceCompare";
import { MAX_TIE } from "../townProfileHighlights";
import { buildRow, buildTable, rowValueText, type ProfileCtx, type TownProfile, type TownProfilesFile } from "../townProfileModel";

const root = process.cwd();
const msgs: Record<string, string> = Object.assign({}, ...["territory", "compare"].map((f) => JSON.parse(readFileSync(join(root, `src/i18n/locales/zh-TW/${f}.json`), "utf8"))));
const t = ((key: string, params?: Record<string, unknown>) => (msgs[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(params?.[k] ?? `{${k}}`))) as ProfileCtx["t"];
const ctxOf = (schema: TownProfilesFile["_schema"], towns: TownProfilesFile["towns"]): ProfileCtx => ({
  t, fmt: (n, o) => new Intl.NumberFormat("zh-TW", o).format(n), lang: "zh-TW", schema, towns, bizName: (c) => c, countyName: (zh) => zh,
});
const base: TownProfile = {
  co: "測試縣", tw: "甲", en: "A", ty: "town", sc: [], ind: {}, nat: null, soc: null, occ: null, pir_src: "town", low_reg: 0, comp: null, div: [], spec: null,
  sim: [], stn: null, elev: null, attr: null, herit: null, hi: [], lo: [], bbox: [0, 0, 0, 0],
};
const ind = (v: number, pos: number, tie = 1): TownProfile["ind"][string] => [v, 1, 100, pos, 1, 30, tie];
/** 全台 100 個鄉鎮：old 平均分布在 0–99 */
const towns = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(10000000 + i), { ...base, ind: { old: ind(i, i / 99), price: ind(i, i / 99), bus: ind(i, i / 99) } }]));
const T = (over: Partial<TownProfile>) => ({ ...base, ...over });

describe("兩地並排：差最多的挑選", () => {
  it("分數＝全台相對位置的差距", () => {
    expect(diffScore("old", T({ ind: { old: ind(90, 0.9) } }), T({ ind: { old: ind(10, 0.1) } }), towns)).toBeCloseTo(0.8);
  });
  it("數值幾乎一樣、只有名次差大的不列", () => {
    expect(diffScore("old", T({ ind: { old: ind(11, 0.9) } }), T({ ind: { old: ind(10, 0.1) } }), towns)).toBeNull();
  });
  it("未涵蓋、0、大量並列不列", () => {
    const ok = T({ ind: { old: ind(90, 0.9) } });
    for (const old of [null, ind(0, 0), ind(10, 0.1, MAX_TIE + 1)]) expect(diffScore("old", ok, T({ ind: { old } }), towns)).toBeNull();
  });
  it("借用全縣房價、公車站牌登錄偏少的不列", () => {
    const hi = { price: ind(90, 0.9), bus: ind(90, 0.9) }, lo = { price: ind(10, 0.1), bus: ind(10, 0.1) };
    expect(diffScore("price", T({ ind: hi }), T({ ind: lo }), towns)).not.toBeNull();
    expect(diffScore("price", T({ ind: hi }), T({ ind: lo, pir_src: "county" }), towns)).toBeNull();
    expect(diffScore("bus", T({ ind: hi, low_reg: 1 }), T({ ind: lo }), towns)).toBeNull();
  });
});

describe("兩地並排：鏡頭", () => {
  const pad = { top: 100, bottom: 100, left: 20, right: 20 };
  const big = { bbox: [120.7, 21.9, 121.0, 22.2] as [number, number, number, number], w: 400, pad };
  const small = { bbox: [121.7, 24.8, 121.8, 24.85] as [number, number, number, number], w: 400, pad };
  const metersPerPx = (z: number, b: number[]) => Math.cos(((b[1]! + b[3]!) / 2 * Math.PI) / 180) / 2 ** z;
  it("比例尺同步：兩邊一公里一樣長，左右誰大都一樣", () => {
    for (const [a, b] of [[big, small], [small, big]] as const) {
      const [za, zb] = pairZooms(a, b, 900, true);
      expect(metersPerPx(za, a.bbox) / metersPerPx(zb, b.bbox)).toBeCloseTo(1, 6);
    }
  });
  it("不同步時小鄉鎮放得比較大", () => {
    const [za, zb] = pairZooms(big, small, 900, false);
    expect(zb).toBeGreaterThan(za + 0.5);
  });
  it("減少動態效果時 easeTo 當場完成，也收得到完成通知；前一段動畫的結束不算", () => {
    let listener: (() => void) | null = null;
    const fire = () => { const l = listener; listener = null; l?.(); };
    const map = { stop: vi.fn(fire), once: vi.fn((_: string, l: () => void) => { listener = l; }), off: vi.fn(), easeTo: vi.fn(fire) };
    const done = vi.fn();
    easeWithDone(map as never, { zoom: 1 }, done);
    expect(done).toHaveBeenCalledTimes(1);
    expect(map.stop.mock.invocationCallOrder[0]!).toBeLessThan(map.once.mock.invocationCallOrder[0]!);
  });
  it("兩塊地圖一樣寬，窄視窗也留得出位置", () => {
    for (const vw of [1024, 1440, 1920]) {
      const dock = 64 + panelWidth(vw), mid = dividerX(vw);
      expect(Math.abs((mid - dock) - (vw - mid))).toBeLessThanOrEqual(1);
      expect(vw - mid).toBeGreaterThan(240);
    }
  });
});

describe("兩地並排：畜禽表", () => {
  it("和鄉鎮檔案一樣有豬（登記規模）那列，不漏", () => {
    const def = { zh: "x", en: "x", ja: "x", unit: "隻", decimals: 0, kind: "number" as const, ranked: false };
    const schema = { n_towns: 2, scores_order: [], indicators: {}, industry_div: {}, aspects: { livestock_chicken: def, pig_registry: def } } as unknown as TownProfilesFile["_schema"];
    const mk = (tw: string): TownProfile => ({ ...base, tw, asp: { livestock_chicken: { v: 1000 }, pig_registry: { v: 5000, n: "登記規模" } } });
    const ts = { "1": mk("甲"), "2": mk("乙") };
    const c = ctxOf(schema, ts);
    const a: PlaceSide = { code: "1", name: "甲", town: ts["1"] }, b: PlaceSide = { code: "2", name: "乙", town: ts["2"] };
    const own = (buildTable("livestock", a.town, c)?.rows ?? []).map((r) => r.id).filter((id) => id !== "livestock_none");
    expect(own).toContain("pig_registry");
    const cmp = compareSections(a, b, c).find((s) => s.id === "agri")!.tables.find((t) => t.id === "livestock")!;
    for (const id of own) expect(cmp.rows.map((r) => r.id), id).toContain(id);
    expect(cmp.rows.find((r) => r.id === "pig_registry")!.notes.join("")).toContain("登記規模");
  });
});

const REAL = join(root, "public/geo/h3_territory/town_profiles_20261222.json");
describe.skipIf(!existsSync(REAL))("兩地並排：真實資料", () => {
  const data: TownProfilesFile = existsSync(REAL) ? JSON.parse(readFileSync(REAL, "utf8")) : ({} as never);
  const ctx = existsSync(REAL) ? ctxOf(data._schema, data.towns) : (null as never);
  const side = (code: string): PlaceSide => ({ code, town: data.towns[code]!, name: data.towns[code]!.tw });

  it("恆春對礁溪：最多 5 項、每類一項，並列 181 個的養殖用地不在內", () => {
    const [a, b] = [side("10013040"), side("10002050")];
    const diffs = topDiffs(compareSections(a, b, ctx), a, b, ctx);
    expect(diffs).toHaveLength(5);
    expect(new Set(diffs.map((d) => d.section.id)).size).toBe(5);
    expect(diffs.map((d) => d.row.id)).not.toContain("aqua_land");
  });

  it("全部 368 個鄉鎮：數字與鄉鎮檔案相同、左右對調只是互換、沒有 undefined／NaN", () => {
    const codes = Object.keys(data.towns);
    codes.forEach((code, i) => {
      const a = side(code), b = side(codes[(i * 7 + 13) % codes.length] === code ? codes[(i + 1) % codes.length]! : codes[(i * 7 + 13) % codes.length]!);
      const ab = compareSections(a, b, ctx), ba = compareSections(b, a, ctx);
      const flat = (s: typeof ab) => s.flatMap((x) => [...x.rows, ...x.more, ...x.tables.flatMap((tb) => tb.rows)]);
      const fa = flat(ab), fb = flat(ba);
      expect(fa.map((r) => [r.id, r.a.text, r.b.text])).toEqual(fb.map((r) => [r.id, r.b.text, r.a.text]));
      expect(JSON.stringify(fa)).not.toMatch(/undefined|NaN|\{\w+\}/);
      for (const r of ab[0]!.rows) expect(r.a.text?.replace(/^\+/, "") ?? null).toBe(rowValueText(buildRow(r.id, a.town, ctx)));
      expect(topDiffs(ab, a, b, ctx).map((d) => d.row.id)).toEqual(topDiffs(ba, b, a, ctx).map((d) => d.row.id));
    });
  }, 30_000);

  it("萬榮境內床數不明：鄰近床數那列帶少算的說明，並標明是哪個鄉鎮", () => {
    const a = side("10015120"), b = side("10013040");
    const row = compareSections(a, b, ctx).find((s) => s.id === "care")!.rows.find((r) => r.id === "bed_nb")!;
    expect(row.notes.find((n) => n.includes("低估"))).toMatch(/^萬榮鄉：.*數字可能低估/);
  });

  it("搜尋：台／臺同字、英文名、縣市名都找得到", () => {
    const options = placeOptions(ctx);
    expect(options).toHaveLength(368);
    expect(filterPlaces(options, "台東市").map((o) => o.name)).toContain("臺東市");
    expect(filterPlaces(options, "hengchun").map((o) => o.code)).toContain("10013040");
    expect(filterPlaces(options, "宜蘭縣")).toHaveLength(12);
    expect(filterPlaces(options, "不存在")).toHaveLength(0);
  });
});
