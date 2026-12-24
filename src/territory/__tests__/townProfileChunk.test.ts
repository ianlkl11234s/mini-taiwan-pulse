import { afterEach, describe, expect, it, vi } from "vitest";
import { createChunkLoader } from "../townProfileChunk";

// 2026-12-24 站主在正式站等了幾十秒：程式檔下載完之前整塊空白
describe("鄉鎮檔案程式檔的載入狀態", () => {
  afterEach(() => vi.useRealTimers());

  it("下載中重複呼叫只抓一次，完成後不再抓", async () => {
    const importer = vi.fn(() => Promise.resolve({ ok: 1 }));
    const c = createChunkLoader(importer, "t1");
    c.load("x"); c.load("x");
    expect(c.getState()).toEqual({ status: "loading", slow: false });
    await vi.waitFor(() => expect(c.getState()).toEqual({ status: "ready", mod: { ok: 1 } }));
    c.load("x");
    expect(importer).toHaveBeenCalledTimes(1);
  });

  it("失敗會進 error，再呼叫會重新 import", async () => {
    const importer = vi.fn<() => Promise<{ ok: number }>>().mockRejectedValueOnce(new Error("net")).mockResolvedValueOnce({ ok: 1 });
    const c = createChunkLoader(importer, "t2");
    c.load("x");
    await vi.waitFor(() => expect(c.getState().status).toBe("error"));
    c.load("x");
    await vi.waitFor(() => expect(c.getState().status).toBe("ready"));
  });

  it("太久沒好標成慢，之後仍會完成", async () => {
    vi.useFakeTimers();
    let done!: (m: { ok: number }) => void;
    const c = createChunkLoader(() => new Promise<{ ok: number }>((r) => { done = r; }), "t3", 1000);
    c.load("x");
    vi.advanceTimersByTime(1001);
    expect(c.getState()).toEqual({ status: "loading", slow: true });
    done({ ok: 1 });
    await vi.advanceTimersByTimeAsync(0);
    expect(c.getState().status).toBe("ready");
  });
});
