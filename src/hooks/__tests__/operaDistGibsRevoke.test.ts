import { afterEach, describe, expect, it, vi } from "vitest";

// Codex review #1427（comment 4851898659）：OPERA DIST GIBS 站主圖層撤權時，host 常駐不卸載，必須移除 layer＋source
vi.mock("react", async () => (await import("./hookHarness")).reactMock);
vi.mock("../useMapReadyTick", () => ({ useMapReadyTick: () => 0 }));
vi.mock("../../state/sideClock", () => ({
  useSideClock: () => ({ getDateKey: () => "2026-06-01", subscribeDate: () => () => {} }),
}));
vi.mock("../../lib/loadingRegistry", () => ({ keepLoadingUntilMapIdle: vi.fn() }));

const { harness, createFakeMap } = await import("./hookHarness");
const { useOperaDistGibsLayer } = await import("../useOperaDistGibsLayer");
const { runOwnerGateResets } = await import("../../lib/ownerGateRevoke");

describe.each([["annual", "operaDistAnnual", "opera-dist-annual"], ["alert", "operaDistAlert", "opera-dist-alert"]] as const)(
  "OPERA DIST %s 撤權", (kind, key, prefix) => {
    afterEach(() => harness.cleanup());

    it("撤權時移除 layer＋source，重新授權後會重建", () => {
      const fake = createFakeMap();
      const ref = { current: fake.map };
      const run = (visible: boolean) => {
        harness.begin();
        useOperaDistGibsLayer({ mapRef: ref, kind, visible, opacity: 0.8, yearIdx: 0 });
      };
      run(true);
      expect(fake.sources.has(`${prefix}-src`)).toBe(true);
      expect(fake.layers.has(`${prefix}-layer`)).toBe(true);

      run(false);
      runOwnerGateResets(new Set([key]));
      expect(fake.sources.has(`${prefix}-src`)).toBe(false);
      expect(fake.layers.has(`${prefix}-layer`)).toBe(false);

      run(true); // 重新授權後再開
      expect(fake.sources.has(`${prefix}-src`)).toBe(true);
      expect(fake.layers.has(`${prefix}-layer`)).toBe(true);
    });
  });
