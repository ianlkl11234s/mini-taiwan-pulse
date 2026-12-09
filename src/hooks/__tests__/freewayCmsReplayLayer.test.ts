import { afterEach, describe, expect, it, vi } from "vitest";
import { FREEWAY_CMS_DAY_SCHEMA, decodeFreewayCmsDay, type FreewayCmsDay, type FreewayCmsIndex } from "../../data/freewayCmsReplayTypes";

// Codex review #1372／#1375（comment 4783128719）：換日／失敗清掉上一天；換底圖後重建圖層與資料
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../state/sideClock", () => ({ useSideClock: () => ({ side: "left" }) }));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn(), withLoading: (_i: string, _l: string, p: Promise<unknown>) => p }));
const loader = vi.hoisted(() => ({ index: vi.fn(), day: vi.fn() }));
vi.mock("../../data/freewayCmsReplayLoader", () => ({ fetchFreewayCmsIndex: loader.index, fetchFreewayCmsDay: loader.day }));

const { harness, createFakeMap } = await import("./hookHarness");
const { useFreewayCmsReplayLayer } = await import("../useFreewayCmsReplayLayer");
const { longTermBarStore, periodsOf } = await import("../../state/longTermBarStore");
const { freewayCmsSnapshot } = await import("../../data/freewayCmsReplayStore");

const K = "freewayCmsReplay";
const SRC = "freeway-cms-boards";
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

const dayOf = (date: string): FreewayCmsDay => decodeFreewayCmsDay({
  schema: FREEWAY_CMS_DAY_SCHEMA, date, slot_minutes: 10, slots: 144, slot_src: Array.from({ length: 144 }, () => "0000"),
  boards: [{ id: "A", lon: 121, lat: 25, road: "國道1號", dir: "S", mile: "1K", mile_km: 1 }],
  texts: [["國2 西向大竹出口壅塞", "7", "35"]], grid: [Array.from({ length: 144 }, () => 0)], status: {},
  slot_counts: { "7": [], "1": [], "6": [], other: [], blank: [], abnormal: [], absent: [] },
} as never);

describe("國道看板文字回放圖層：換日、載入失敗與換底圖", () => {
  afterEach(() => { harness.cleanup(); longTermBarStore.reset(); loader.index.mockReset(); loader.day.mockReset(); });

  function setup() {
    const [dA, dB] = [periodsOf(K)[0]!.start, periodsOf(K)[1]!.start];
    const index = { days: [{ date: dA, file: "a" }, { date: dB, file: "b" }] } as unknown as FreewayCmsIndex;
    loader.index.mockResolvedValue(index);
    const fake = createFakeMap();
    Object.assign(fake.raw, { setFeatureState: vi.fn() });
    const ref = { current: fake.map };
    const render = () => { harness.begin(); useFreewayCmsReplayLayer(ref, true, { opacity: 1, size: 1 }); };
    return { dA, dB, fake, render };
  }
  const lastCount = (fake: ReturnType<typeof createFakeMap>) => {
    const c = fake.sources.get(SRC)!.setData.mock.calls;
    return (c[c.length - 1]![0] as GeoJSON.FeatureCollection).features.length;
  };

  it("A 日載入後選 B 日但下載失敗：A 日的看板點與資料立刻清掉，不拿 B 的時刻染 A", async () => {
    const { dA, dB, fake, render } = setup();
    loader.day.mockImplementation((_i: unknown, date: string) => (date === dA ? Promise.resolve(dayOf(dA)) : Promise.reject(new Error("timeout"))));
    longTermBarStore.select(K, [0, 0]);
    render(); await flush(); render(); await flush();
    expect(lastCount(fake)).toBe(1);

    longTermBarStore.select(K, [1, 1]);
    expect(loader.day).toHaveBeenLastCalledWith(expect.anything(), dB);
    expect(lastCount(fake)).toBe(0); // 下載中就已清空
    await flush();
    expect(lastCount(fake)).toBe(0);
    expect(freewayCmsSnapshot().status.state).toBe("error");
    expect(freewayCmsSnapshot().day).toBeNull();
  });

  it("換底圖（style.load）後 source／layer 重建並重新套上當天幾何", async () => {
    const { dA, fake, render } = setup();
    loader.day.mockImplementation(() => Promise.resolve(dayOf(dA)));
    longTermBarStore.select(K, [0, 0]);
    render(); await flush(); render(); await flush();
    expect(fake.layers.has("freeway-cms-dot")).toBe(true);

    fake.restyle();
    expect(fake.layers.has("freeway-cms-dot")).toBe(true);
    expect(lastCount(fake)).toBe(1);
  });
});
