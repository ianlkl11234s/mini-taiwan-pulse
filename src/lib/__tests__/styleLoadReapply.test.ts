import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reapplyOnStyleLoad } from "../styleLoadReapply";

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
