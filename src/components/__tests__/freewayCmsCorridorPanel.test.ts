import { afterEach, describe, expect, it, vi } from "vitest";
import { FREEWAY_CMS_DAY_SCHEMA, cmsCorridorGroups, decodeFreewayCmsDay } from "../../data/freewayCmsReplayTypes";

// Codex review #1372／#1375（comment 4782643105／4783128686）：從看板 popup 開走廊後，下拉選別條路不能被彈回原看板那條
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), ...(await import("../../hooks/__tests__/hookHarness")).reactMock }));
vi.mock("../../state/localeStore", () => ({ useLocale: () => ({ t: (k: string) => k }) }));
(globalThis as { CSS?: unknown }).CSS ??= { escape: (s: string) => s };

const { harness } = await import("../../hooks/__tests__/hookHarness");
const { FreewayCmsCorridorPanel } = await import("../FreewayCmsCorridorPanel");
const { freewayCmsCorridorStore, setFreewayCmsState } = await import("../../data/freewayCmsReplayStore");

const board = (id: string, dir: string) => ({ id, lon: 121, lat: 25, road: "國道1號", dir, mile: "1K", mile_km: 1 });
const day = decodeFreewayCmsDay({
  schema: FREEWAY_CMS_DAY_SCHEMA, date: "2026-12-02", slot_minutes: 10, slots: 144, slot_src: Array.from({ length: 144 }, () => "0000"),
  boards: [board("A", "S"), board("C", "N")], texts: [["x", "7", "35"]],
  grid: [Array.from({ length: 144 }, () => 0), Array.from({ length: 144 }, () => 0)], status: {},
  slot_counts: { "7": [], "1": [], "6": [], other: [], blank: [], abnormal: [], absent: [] },
} as never);
const [gS, gN] = (() => {
  const g = cmsCorridorGroups(day.file.boards);
  return [g.find((x) => x.boards.includes(0))!.id, g.find((x) => x.boards.includes(1))!.id];
})();

describe("國道看板沿線走廊：選著看板時手動換路線", () => {
  afterEach(() => { harness.cleanup(); freewayCmsCorridorStore.close(); setFreewayCmsState({ status: { state: "idle" }, day: null }); });

  it("選取看板 A 開走廊 → 跟到 A 的路線；使用者改選另一條後，重繪不會把它彈回 A 的路線", () => {
    setFreewayCmsState({ status: { state: "ready", date: day.date }, day });
    freewayCmsCorridorStore.open(null);
    const render = () => { harness.begin(); FreewayCmsCorridorPanel({ visible: true, selectedId: "A", isDarkTheme: true }); };
    render();
    expect(freewayCmsCorridorStore.get().group).toBe(gS);
    render(); // 收到 store 更新後的重繪

    freewayCmsCorridorStore.setGroup(gN); // 使用者從下拉選另一條
    render(); render();
    expect(freewayCmsCorridorStore.get().group).toBe(gN);
  });

  it("選到另一塊看板時仍會切到那塊的路線", () => {
    setFreewayCmsState({ status: { state: "ready", date: day.date }, day });
    freewayCmsCorridorStore.open(null);
    let sel = "A";
    const render = () => { harness.begin(); FreewayCmsCorridorPanel({ visible: true, selectedId: sel, isDarkTheme: true }); };
    render();
    sel = "C"; render(); render();
    expect(freewayCmsCorridorStore.get().group).toBe(gN);
  });
});
