/**
 * 鄉鎮檔案的程式檔（TownProfile chunk）載入狀態。
 * 不用 React.lazy：lazy 等待中分不出「正常」和「卡住」，失敗會直接往上丟。
 * 地方輪廓一打開就先下載（preload），按「看完整介紹」時通常已經好了；面板與地圖共用同一份狀態。
 */
import { withLoading } from "../lib/loadingRegistry";

export type ChunkState<M> = { status: "idle" } | { status: "loading"; slow: boolean } | { status: "ready"; mod: M } | { status: "error" };

/** 超過這麼久還沒下載完就說明「連線比較慢」 */
export const CHUNK_SLOW_MS = 8000;

export function createChunkLoader<M>(importer: () => Promise<M>, taskId: string, slowMs = CHUNK_SLOW_MS) {
  let state: ChunkState<M> = { status: "idle" };
  const listeners = new Set<() => void>();
  const set = (next: ChunkState<M>) => { state = next; for (const l of [...listeners]) l(); };
  return {
    getState: (): ChunkState<M> => state,
    subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** 可重複呼叫：下載中或已下載不再抓；失敗後再呼叫會再 import 一次（Chromium 會直接回同一個失敗，要重新整理才會重抓） */
    load(label: string): void {
      if (state.status === "loading" || state.status === "ready") return;
      set({ status: "loading", slow: false });
      const timer = setTimeout(() => set({ status: "loading", slow: true }), slowMs);
      withLoading(taskId, label, importer()).then(
        (mod) => { clearTimeout(timer); set({ status: "ready", mod }); },
        () => { clearTimeout(timer); set({ status: "error" }); },
      );
    },
  };
}

export const townProfileChunk = createChunkLoader(() => import("./TownProfile"), "ui:town-profile");
