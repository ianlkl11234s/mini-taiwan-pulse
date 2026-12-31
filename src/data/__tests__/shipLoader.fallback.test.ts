import { beforeEach, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("../../lib/cachedRpc", () => ({ cachedRpc: (...a: unknown[]) => rpc(...a) }));
vi.mock("../../lib/supabase", () => ({ todayTaiwan: () => "2026-12-31", supabase: {} }));

import { fetchShipDayArrow } from "../shipLoader";
import { fetchAisSignals } from "../aisSignalsLoader";

const row = { mmsi: "416000001", ship_type: "漁船", trail: "24,120,1000;24.001,120.001,1600" };
beforeEach(() => rpc.mockReset());

it("分類函式已部署：只取判斷為船的，帶船名", async () => {
  rpc.mockResolvedValue({ data: [{ ...row, ship_name: "JIN FA", reason: "typed" }], error: null });
  const d = await fetchShipDayArrow("2026-12-30");
  expect(d.ships[0]!.name).toBe("JIN FA");
  expect(rpc.mock.calls).toEqual([["get_ais_signals_day", { target_date: "2026-12-30", p_kind: "ship" }]]);
});

it("分類函式還沒部署：船舶退回舊函式，漁網標是空的而不是報錯", async () => {
  rpc.mockImplementation(async (name: string) => name === "get_ship_trails"
    ? { data: [row], error: null }
    : { data: null, error: { code: "PGRST202", message: "Could not find the function public.get_ais_signals_day" } });
  expect((await fetchShipDayArrow("2026-12-30")).ships).toHaveLength(1);
  expect(await fetchAisSignals("2026-12-30", "gear", false)).toEqual([]);
});

it("資料庫真的失敗時不可退回舊函式再加壓", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "live-rpc 504" } });
  await expect(fetchShipDayArrow("2026-12-30")).rejects.toThrow("504");
  expect(rpc).toHaveBeenCalledTimes(1);
});
