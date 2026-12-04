import { afterEach, describe, expect, it, vi } from "vitest";
import type { FreewayGantryDay, FreewayGantryIndex } from "../../data/freewayGantryReplayTypes";

// Codex review #1354（comment 4765303969／4765363070）：換日清掉上一天；換底圖後重建圖層與資料
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../state/sideClock", () => ({ useSideClock: () => ({ side: "left" }) }));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn(), withLoading: (_i: string, _l: string, p: Promise<unknown>) => p }));
const loader = vi.hoisted(() => ({ index: vi.fn(), network: vi.fn(), day: vi.fn() }));
vi.mock("../../data/freewayGantryReplayLoader", () => ({
  fetchFreewayGantryIndex: loader.index, fetchFreewayGantryNetwork: loader.network, fetchFreewayGantryDay: loader.day,
}));

const { harness, createFakeMap } = await import("./hookHarness");
const { useFreewayGantryReplayLayer } = await import("../useFreewayGantryReplayLayer");
const { longTermBarStore, periodsOf } = await import("../../state/longTermBarStore");

const K = "freewayGantryReplay";
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

const pairFeature = { type: "Feature", properties: { pair: "P1", kind: "same" }, geometry: { type: "LineString", coordinates: [[121, 25], [121.1, 25.1]] } };
const gantryFeature = { type: "Feature", properties: { gantry: "G1" }, geometry: { type: "Point", coordinates: [121, 25] } };
const dayOf = (date: string): FreewayGantryDay => ({
  date, provisional: false, slots: 288, vehicles: ["31"], pairs: ["P1"], gantries: ["G1"],
  pairIndex: new Map([["P1", 0]]), gantryIndex: new Map([["G1", 0]]),
  speed: new Uint8Array(288).fill(80), pairVolume: new Uint16Array(288).fill(10), gantryVolume: new Uint16Array(288).fill(10),
  lastSlotWithData: 287, slotHasData: new Uint8Array(288).fill(1),
});

describe("國道車速回放圖層：換日與換底圖", () => {
  afterEach(() => { harness.cleanup(); longTermBarStore.reset(); loader.index.mockReset(); loader.network.mockReset(); loader.day.mockReset(); });

  async function setup() {
    const [dA, dB] = [periodsOf(K)[0]!.start, periodsOf(K)[1]!.start];
    const index = { schema: "x", attribution: "", network: { pairs: { path: "p" }, gantries: { path: "g" } },
      days: [{ date: dA, provisional: false, meta: "m", bin: "b" }, { date: dB, provisional: false, meta: "m", bin: "b" }], missing_dates: [] } as unknown as FreewayGantryIndex;
    loader.index.mockResolvedValue(index);
    loader.network.mockImplementation(async (path: string) => ({ type: "FeatureCollection", features: [path === "p" ? pairFeature : gantryFeature] }));
    const fake = createFakeMap();
    Object.assign(fake.raw, { setFeatureState: vi.fn() });
    const ref = { current: fake.map };
    const opts = { opacity: 1, width: 1, mode: "speed" as const, vehicle: "31" as never, showCross: false };
    const render = () => { harness.begin(); useFreewayGantryReplayLayer(ref, true, opts); };
    return { dA, dB, fake, render };
  }
  const lastData = (fake: ReturnType<typeof createFakeMap>, id: string) =>
    (() => { const c = fake.sources.get(id)!.setData.mock.calls; return (c[c.length - 1]![0] as GeoJSON.FeatureCollection).features.length; })();

  it("A 日載入後選 B 日（下載中）：A 日的線與門架立刻清空，不拿 B 的時刻畫 A", async () => {
    const { dA, dB, fake, render } = await setup();
    loader.day.mockImplementation((_i: unknown, date: string) => (date === dA ? Promise.resolve(dayOf(dA)) : new Promise(() => {})));
    longTermBarStore.select(K, [0, 0]);
    render(); await flush(); render(); await flush();
    expect(lastData(fake, "freeway-gantry-pairs")).toBe(1);

    longTermBarStore.select(K, [1, 1]);
    expect(loader.day).toHaveBeenLastCalledWith(expect.anything(), dB);
    expect(lastData(fake, "freeway-gantry-pairs")).toBe(0);
    expect(lastData(fake, "freeway-gantry-gantries")).toBe(0);
  });

  it("換底圖（style.load）後 source／layer 重建並重新套上當天幾何", async () => {
    const { dA, fake, render } = await setup();
    loader.day.mockImplementation(() => Promise.resolve(dayOf(dA)));
    longTermBarStore.select(K, [0, 0]);
    render(); await flush(); render(); await flush();
    expect(fake.layers.has("freeway-gantry-line")).toBe(true);

    fake.restyle(); // setStyle：清掉自建 source／layer，並觸發 style.load
    expect(fake.layers.has("freeway-gantry-line")).toBe(true);
    expect(lastData(fake, "freeway-gantry-pairs")).toBe(1);
  });
});
