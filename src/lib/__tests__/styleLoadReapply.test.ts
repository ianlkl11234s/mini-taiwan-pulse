import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mountOnStyle, reapplyOnStyleLoad } from "../styleLoadReapply";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function fakeMap() {
  const handlers = new Set<() => void>();
  return {
    handlers,
    on: (_t: "style.load", cb: () => void) => { handlers.add(cb); },
    off: (_t: "style.load", cb: () => void) => { handlers.delete(cb); },
    fire: () => handlers.forEach((h) => h()),
  };
}

it("style.load 後排程重套", () => {
  const map = fakeMap(), apply = vi.fn();
  reapplyOnStyleLoad(map, apply);
  map.fire();
  expect(apply).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(apply).toHaveBeenCalledTimes(1);
});

it("清理會取消已排的計時器：撤權或隱藏後不會把資料加回地圖", () => {
  const map = fakeMap(), apply = vi.fn();
  const cleanup = reapplyOnStyleLoad(map, apply);
  map.fire();
  cleanup();
  vi.runAllTimers();
  expect(apply).not.toHaveBeenCalled();
  expect(map.handlers.size).toBe(0);
});

it("mountOnStyle：寫入失敗就等 idle 再試，成功後不再重跑；清理後兩種事件都不留", () => {
  const handlers = new Map<string, Set<() => void>>();
  const map = {
    on: (t: string, cb: () => void) => { handlers.set(t, (handlers.get(t) ?? new Set()).add(cb)); },
    off: (t: string, cb: () => void) => { handlers.get(t)?.delete(cb); },
  };
  const fire = (t: string) => [...(handlers.get(t) ?? [])].forEach((h) => h());
  const mount = vi.fn().mockImplementationOnce(() => { throw new Error("Style is not done loading"); });
  const cleanup = mountOnStyle(map, mount);
  fire("idle"); fire("idle");
  expect(mount).toHaveBeenCalledTimes(2);

  fire("style.load"); vi.runAllTimers();
  expect(mount).toHaveBeenCalledTimes(3);

  cleanup();
  fire("idle"); fire("style.load"); vi.runAllTimers();
  expect(mount).toHaveBeenCalledTimes(3);
});
