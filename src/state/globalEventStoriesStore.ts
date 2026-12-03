import type { GlobalEventStory } from "../data/globalEventStories";

/** 「同一故事」的共用狀態：hook 寫入、popup 與圖例讀（展開／收回由 hook 提供 handler）。 */
export interface GlobalEventStoriesSnapshot {
  /** idle＝沒載入（圖層關閉或不含 AI 初判）；unavailable＝連結 RPC 不存在或讀取失敗。 */
  status: "idle" | "loading" | "ready" | "unavailable";
  stories: ReadonlyMap<string, GlobalEventStory>;
  expanded: ReadonlySet<string>;
}
const EMPTY: GlobalEventStoriesSnapshot = { status: "idle", stories: new Map(), expanded: new Set() };
let snapshot = EMPTY;
const listeners = new Set<() => void>();
let toggleHandler: ((storyId: string, expand: boolean) => void) | null = null;

export const globalEventStoriesStore = {
  getSnapshot: () => snapshot,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  set: (next: Partial<GlobalEventStoriesSnapshot>) => {
    snapshot = { ...snapshot, ...next };
    for (const listener of listeners) listener();
  },
  reset: () => { snapshot = EMPTY; for (const listener of listeners) listener(); },
  setToggleHandler: (handler: typeof toggleHandler) => { toggleHandler = handler; },
  /** popup「展開／收回」：成員點畫回原位或收回圈裡。 */
  toggle: (storyId: string, expand: boolean) => toggleHandler?.(storyId, expand),
};
