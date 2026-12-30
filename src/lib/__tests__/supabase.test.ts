import { afterEach, describe, expect, it, vi } from "vitest";
import { __test__ } from "../supabase";

afterEach(() => { __test__.resetOverload(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("resilientFetch retry safety", () => {
  it.each([
    ["REST scene POST", "https://example.test/rest/v1/user_scenes", "POST"],
    ["REST scene PATCH", "https://example.test/rest/v1/user_scenes?id=eq.x", "PATCH"],
    ["Auth POST", "https://example.test/auth/v1/token", "POST"],
    ["denylisted write RPC", "https://example.test/rest/v1/rpc/log_session_events", "POST"],
    ["account deletion RPC", "https://example.test/rest/v1/rpc/delete_my_account", "POST"],
  ])("does not retry %s after a 500", async (_label, url, method) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("failed", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await __test__.resilientFetch(url, { method });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry a new scene POST after a network TypeError", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network down"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(__test__.resilientFetch("https://example.test/rest/v1/user_scenes", { method: "POST" })).rejects.toThrow("network down");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps retries for read-only RPC POST", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue(new Response("failed", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = __test__.resilientFetch("https://example.test/rest/v1/rpc/get_map_data", { method: "POST" });
    await vi.advanceTimersByTimeAsync(5_000);
    await result;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("classifies GET and HEAD as retryable reads", () => {
    expect(__test__.isRetryableRequest("https://example.test/rest/v1/user_scenes", { method: "GET" })).toBe(true);
    expect(__test__.isRetryableRequest("https://example.test/rest/v1/user_scenes", { method: "HEAD" })).toBe(true);
  });
});

describe("資料庫連續失敗時暫停重試", () => {
  const read = () => __test__.resilientFetch("https://example.test/rest/v1/rpc/get_map_data", { method: "POST" });

  it("連續 4 次失敗後每次只送一個請求，成功一次就恢復", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation(async () => new Response("failed", { status: 522 }));
    vi.stubGlobal("fetch", fetchMock);
    const sent = async () => {
      const before = fetchMock.mock.calls.length;
      const pending = read();
      await vi.advanceTimersByTimeAsync(5_000);
      await pending;
      return fetchMock.mock.calls.length - before;
    };
    expect(await sent()).toBe(3);
    expect(await sent()).toBe(1);
    expect(await sent()).toBe(1);

    fetchMock.mockImplementationOnce(async () => new Response("[]"));
    expect(await sent()).toBe(1);
    expect(await sent()).toBe(3);
  });
});
