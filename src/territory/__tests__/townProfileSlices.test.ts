/**
 * 全台索引＋縣市切片（TERR-15 方案 B）的載入狀態與還原。
 * 上半用小型假資料（CI 也跑）；下半讀 gitignored 的切檔成品，檔案不在就略過。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadingRegistry, type LoadingEvent } from "../../lib/loadingRegistry";
import { getTownProfilesState, getTownSlice, loadTownProfiles, loadTownSlice, resetTownProfilesForTest, subscribeTownProfiles, townSliceUrl, TOWN_PROFILES_URL, unpackIndex, type TownIndexFile, type TownProfilesFile } from "../townProfileModel";

const A = "10002010", A2 = "10002020", B = "63000010";
const flush = () => new Promise((r) => setTimeout(r, 0));
const slice = (...codes: string[]) => ({ towns: Object.fromEntries(codes.map((c) => [c, { tw: c }])) });
/** 每個網址的回應由測試決定何時到、成不成功 */
function net() {
  const calls: string[] = [], waiting = new Map<string, (v: unknown) => void>();
  vi.stubGlobal("fetch", vi.fn((url: string) => { calls.push(url); return new Promise((r) => waiting.set(url, r)); }));
  return { calls, reply: async (url: string, body: unknown) => { waiting.get(url)!(body ? { ok: true, json: async () => body } : { ok: false, status: 500 }); await flush(); } };
}

describe("縣市切片的載入狀態", () => {
  afterEach(() => { resetTownProfilesForTest(); vi.unstubAllGlobals(); });

  it("網址依代碼前 5 碼；同縣市的鄉鎮共用一片，只抓一次", async () => {
    const n = net();
    expect(townSliceUrl(A)).toBe(townSliceUrl(A2));
    loadTownSlice(A, "x"); loadTownSlice(A2, "x");
    expect(getTownSlice(A2).status).toBe("loading");
    await n.reply(townSliceUrl(A), slice(A, A2));
    loadTownSlice(A2, "x");
    expect(n.calls).toEqual([townSliceUrl(A)]);
    const s = getTownSlice(A2);
    expect(s.status === "ready" && s.towns[A2]!.tw).toBe(A2);
  });

  it("索引與切片都命中 worker.js 的一年快取規則", () => {
    const src = readFileSync(join(__dirname, "../../../deploy/cloudflare/src/worker.js"), "utf8");
    const rules = [...src.slice(src.indexOf("const CC_RULES"), src.indexOf("const ccMap")).matchAll(/\[\/(.+)\/i, '([^']+)'\]/g)].map((m) => [new RegExp(m[1]!, "i"), m[2]!] as const);
    expect(rules.length).toBeGreaterThan(0);
    for (const url of [TOWN_PROFILES_URL, townSliceUrl(A)]) expect(rules.find(([re]) => re.test(url.slice(1)))?.[1], url).toContain("immutable");
  });

  it("不存在的代碼只算自己失敗，不連累同縣市的鄉鎮", async () => {
    const n = net(), bad = "10002999";
    loadTownSlice(bad, "x"); loadTownSlice(A, "x");
    await n.reply(townSliceUrl(A), slice(A));
    expect([getTownSlice(bad).status, getTownSlice(A).status]).toEqual(["error", "ready"]);
  });

  it("還沒要的縣市是 loading，不是找不到（畫面不會寫成未涵蓋）", () => {
    expect(getTownSlice(B).status).toBe("loading");
  });

  it("快速切 A→B→A：B 晚到、A 更晚到，各自進各自的位置，不互蓋、不重抓", async () => {
    const n = net();
    loadTownSlice(A, "x"); loadTownSlice(B, "x"); loadTownSlice(A, "x");
    await n.reply(townSliceUrl(B), slice(B));
    expect(getTownSlice(A).status).toBe("loading");
    await n.reply(townSliceUrl(A), slice(A));
    const a = getTownSlice(A), b = getTownSlice(B);
    expect(a.status === "ready" && Object.keys(a.towns)).toEqual([A]);
    expect(b.status === "ready" && Object.keys(b.towns)).toEqual([B]);
    expect(n.calls).toHaveLength(2);
  });

  it("一片失敗不影響另一片；重試只重抓失敗的，並登記為失敗的載入", async () => {
    const events: LoadingEvent[] = [];
    const off = loadingRegistry.subscribeEvents((e) => events.push(e));
    const n = net(), seen = vi.fn();
    subscribeTownProfiles(seen);
    loadTownSlice(A, "x"); loadTownSlice(B, "x");
    await n.reply(townSliceUrl(A), null);
    await n.reply(townSliceUrl(B), slice(B));
    expect([getTownSlice(A).status, getTownSlice(B).status]).toEqual(["error", "ready"]);
    expect(events.filter((e) => e.type === "fail")).toHaveLength(1);
    loadTownSlice(A, "x"); loadTownSlice(B, "x");
    expect(getTownSlice(A).status).toBe("loading");
    await n.reply(townSliceUrl(A), slice(A));
    expect(getTownSlice(A).status).toBe("ready");
    expect(n.calls).toEqual([townSliceUrl(A), townSliceUrl(B), townSliceUrl(A)]);
    expect(seen).toHaveBeenCalled();
    off();
  });

  it("切片裡沒有要的鄉鎮（檔案版本混用）：算失敗，不當成沒有資料", async () => {
    const n = net();
    loadTownSlice(A, "x");
    await n.reply(townSliceUrl(A), slice(A2));
    expect(getTownSlice(A).status).toBe("error");
  });

  it("索引和切片各自獨立：索引失敗不清掉已到的切片", async () => {
    const n = net();
    loadTownProfiles("x").catch(() => {}); loadTownSlice(A, "x");
    await n.reply(townSliceUrl(A), slice(A));
    await n.reply(n.calls[0]!, null);
    expect(getTownProfilesState().status).toBe("error");
    expect(getTownSlice(A).status).toBe("ready");
  });

  it("快照參考穩定（useSyncExternalStore 不會無限重繪）", () => {
    expect(getTownSlice(A)).toBe(getTownSlice(B));
  });
});

describe("索引還原", () => {
  it("數值、不排名、未涵蓋三種分得開；0 還是 0", () => {
    const f = unpackIndex({ _schema: { indicators: { a: {}, b: {}, c: {}, d: {} } }, towns: { [A]: { tw: "甲", val: [0, [0], null, 3] } } } as unknown as TownIndexFile);
    expect(f.towns[A]!.ind).toEqual({ a: [0, true], b: [0, null], c: null, d: [3, true] });
  });
});

const DIR = join(__dirname, "../../../public/geo/h3_territory"), RAW = join(DIR, "town_profiles_20261224.json"), INDEX = join(DIR, "town_profiles_20261224_index.json");
const SLICES = existsSync(DIR) ? readdirSync(DIR).filter((f) => /^town_profiles_\d{5}_20261222\.json$/.test(f)) : [];
const HAS = existsSync(RAW) && existsSync(INDEX) && SLICES.length > 0;
describe.skipIf(!HAS)("切檔成品（368 鄉鎮）", () => {
  it("切片合起來就是原檔；索引的值與有沒有名次和原檔一致", () => {
    const rd = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    const raw = rd(RAW) as TownProfilesFile, index = unpackIndex(rd(INDEX));
    const joined = Object.assign({}, ...SLICES.map((f) => rd(join(DIR, f)).towns));
    expect(joined).toEqual(raw.towns);
    expect(Object.keys(index.towns).sort()).toEqual(Object.keys(raw.towns).sort());
    for (const [code, t] of Object.entries(raw.towns)) {
      const b = index.towns[code]!;
      expect([b.co, b.tw, b.en, b.ty, b.sim, b.bbox], code).toEqual([t.co, t.tw, t.en, t.ty, t.sim, t.bbox]);
      for (const [k, i] of Object.entries(t.ind)) expect(b.ind[k], `${code} ${k}`).toEqual(i && [i[0], (i[1] as number | null) === null ? null : true]);
    }
  });
});
