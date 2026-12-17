import { afterEach, describe, expect, it, vi } from "vitest";
import { watchGlobeOverviewVisibility, type GlobeVisibilityMap } from "../globeOverviewVisibility";
import { GLOBE_OVERVIEW_SETTLE_MS } from "../../map/globeOverviewModel";

function fakeMap(zoom: number) {
  const listeners = new Map<string, Set<() => void>>();
  const state = { zoom, moving: false };
  const map: GlobeVisibilityMap & { emit: (type: string) => void; state: typeof state; listenerCount: () => number } = {
    state,
    on: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    off: (type, fn) => { listeners.get(type)?.delete(fn); },
    getCenter: () => ({ lng: 120, lat: 20 }),
    getZoom: () => state.zoom,
    isMoving: () => state.moving,
    emit: (type) => listeners.get(type)?.forEach((fn) => fn()),
    listenerCount: () => [...listeners.values()].reduce((n, set) => n + set.size, 0),
  };
  return map;
}

afterEach(() => { vi.useRealTimers(); });

describe("地球總覽出現時機（GLOBE-4）", () => {
  it("Agent 把鏡頭飛到縮放 < 3：移動中不出現，停穩 600ms 後出現（不用等使用者手動移動）", () => {
    vi.useFakeTimers();
    const map = fakeMap(5);
    let agent = false;
    const onChange = vi.fn();
    const dispose = watchGlobeOverviewVisibility({ map, isAgentMotion: () => agent, isSuppressed: () => false, onChange });
    expect(onChange).toHaveBeenLastCalledWith(false); // 開站 z5：不出現
    onChange.mockClear();

    agent = true;
    map.state.moving = true;
    map.emit("movestart");
    map.state.zoom = 1.6;
    map.emit("zoom");
    expect(onChange).not.toHaveBeenCalledWith(true); // 移動途中不出現
    map.state.moving = false;
    agent = false; // moveResearchCamera 在 moveend 就結束
    map.emit("moveend");
    vi.advanceTimersByTime(GLOBE_OVERVIEW_SETTLE_MS - 1);
    expect(onChange).not.toHaveBeenCalledWith(true); // 還沒停穩
    vi.advanceTimersByTime(1);
    expect(onChange).toHaveBeenLastCalledWith(true); // 停穩後出現
    dispose();
    expect(map.listenerCount()).toBe(0);
  });

  it("總覽顯示中 Agent 開始移動鏡頭：立刻收起", () => {
    vi.useFakeTimers();
    const map = fakeMap(1.6);
    let agent = false;
    const onChange = vi.fn();
    watchGlobeOverviewVisibility({ map, isAgentMotion: () => agent, isSuppressed: () => false, onChange });
    expect(onChange).toHaveBeenLastCalledWith(true);
    agent = true;
    map.emit("movestart");
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("Agent 飛到縮放 ≥ 3：停穩後仍不出現；私人畫面不出現", () => {
    vi.useFakeTimers();
    const map = fakeMap(1.6);
    let agent = true;
    let suppressed = false;
    const onChange = vi.fn();
    watchGlobeOverviewVisibility({ map, isAgentMotion: () => agent, isSuppressed: () => suppressed, onChange });
    map.emit("movestart");
    map.state.zoom = 6;
    map.emit("zoom");
    agent = false;
    map.emit("moveend");
    vi.advanceTimersByTime(GLOBE_OVERVIEW_SETTLE_MS);
    expect(onChange).toHaveBeenLastCalledWith(false);
    suppressed = true;
    map.state.zoom = 1.6;
    map.emit("movestart");
    map.emit("moveend");
    vi.advanceTimersByTime(GLOBE_OVERVIEW_SETTLE_MS);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });
});
