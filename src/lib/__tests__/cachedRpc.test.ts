import { afterEach, beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../supabase", () => ({ supabase: { rpc } }));

const reply = (body: string, status = 200, tagged = true) =>
  new Response(body, { status, headers: tagged ? { "X-Pulse-Src": "live-rpc" } : {} });
const load = async () => (await import("../cachedRpc")).cachedRpc;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  rpc.mockReset().mockResolvedValue({ data: "direct", error: null });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("走快取，陣列參數轉成資料庫格式，null 不送", async () => {
  const fetchMock = vi.fn().mockResolvedValue(reply("[1]"));
  vi.stubGlobal("fetch", fetchMock);
  const call = await load();
  expect(await call("get_bus_trails", { target_date: "2026-12-30", cities: ["Taipei"] }, true)).toEqual({ data: [1], error: null });
  expect(new URL(fetchMock.mock.calls[0]![0], "https://x").searchParams.get("cities")).toBe("{Taipei}");
  await call("get_bus_intercity_trails", { target_date: "2026-12-30", sub_authorities: null }, true);
  expect(fetchMock.mock.calls[1]![0]).toBe("/api/live-rpc/get_bus_intercity_trails?target_date=2026-12-30");
  expect(rpc).not.toHaveBeenCalled();
});

it("沒有快取層（回 HTML、連不到、參數被拒）才直接查資料庫", async () => {
  const call = await load();
  for (const fetchMock of [
    vi.fn().mockResolvedValue(reply("<html>", 200, false)),
    vi.fn().mockRejectedValue(new TypeError("offline")),
    vi.fn().mockResolvedValue(reply("{}", 400)),
  ]) {
    vi.stubGlobal("fetch", fetchMock);
    expect((await call("get_ship_dates", {}, true)).data).toBe("direct");
  }
  expect(rpc).toHaveBeenCalledTimes(3);
});

it("快取層回報資料庫失敗：回錯誤，不再直接打資料庫", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply("{}", 503)));
  const call = await load();
  expect((await call("get_ship_dates", {}, true)).error?.message).toContain("503");
  expect(rpc).not.toHaveBeenCalled();
});
