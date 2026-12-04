import { afterEach, describe, expect, it, vi } from "vitest";

// Codex review #1347（comment 4764688215）：Skimap 站主圖層撤權時，必須把自建 Mapbox source 清成空集合
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
const fc = { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [1, 2] } }] };
vi.mock("../../lib/ownerData", () => ({
  fetchOwnerJson: vi.fn(async () => fc),
  ownerDataStatus: { reset: vi.fn() },
}));

const { harness, createFakeMap } = await import("./hookHarness");
const { useSkimapOwnerLayer } = await import("../useSkimapOwnerLayer");
const { runOwnerGateResets } = await import("../../lib/ownerGateRevoke");
const { KR_SKIMAP_SPEC, KR_SKIMAP_KEY } = await import("../../countries/kr/krSkimapOwnerSpecs");

describe("Skimap 站主圖層撤權", () => {
  afterEach(() => harness.cleanup());

  it("撤權時 Mapbox source 被清成空 FeatureCollection", async () => {
    const fake = createFakeMap();
    const ref = { current: fake.map };
    const run = (visible: boolean) => {
      harness.begin();
      useSkimapOwnerLayer(ref, KR_SKIMAP_SPEC, "kr-ski-areas-skimap", visible, 0.9, 1, false);
    };
    run(true);
    await Promise.resolve(); await Promise.resolve();
    run(true); // 模擬 dataTick 重繪：把資料餵進 source
    const src = fake.sources.get(KR_SKIMAP_SPEC.sourceId)!;
    expect(src.setData).toHaveBeenLastCalledWith(expect.objectContaining({ features: [expect.anything()] }));

    // App 撤權：visible=false 且觸發集中清除
    run(false);
    runOwnerGateResets(new Set([KR_SKIMAP_KEY]));
    expect(src.setData).toHaveBeenLastCalledWith({ type: "FeatureCollection", features: [] });
  });
});
