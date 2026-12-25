/// <reference lib="webworker" />
/** 日本周邊船舶的海面繞行：格網只載一次，路線在 Worker 裡算，不卡地圖。 */
import type { TrailPoint } from "../types";
import { parseSeaGrid, type SeaGrid } from "../lib/seaRoute";
import { routePath, type RouteCache } from "./pelyrSeaRoute";

export interface SeaRouteRequest { id: number; url: string; paths: [mmsi: string, path: TrailPoint[]][] }
export interface SeaRouteReply { id: number; routed?: [mmsi: string, pieces: TrailPoint[][]][]; error?: string }

let grid: Promise<SeaGrid> | null = null;
const cache: RouteCache = new Map();

async function loadGrid(url: string): Promise<SeaGrid> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`sea grid ${res.status}`);
  // 伺服器可能已經依副檔名解壓，看開頭兩個 byte 判斷
  const raw = await res.arrayBuffer();
  const head = new Uint8Array(raw, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return parseSeaGrid(raw);
  return parseSeaGrid(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}

self.onmessage = async (e: MessageEvent<SeaRouteRequest>) => {
  const { id, url, paths } = e.data;
  let reply: SeaRouteReply;
  try {
    grid ??= loadGrid(url);
    const g = await grid;
    reply = { id, routed: paths.flatMap(([mmsi, path]) => {
      const pieces = routePath(g, path, cache);
      return pieces ? [[mmsi, pieces] as [string, TrailPoint[][]]] : [];
    }) };
  } catch (err) {
    grid = null; // 下次再試
    reply = { id, error: String(err) };
  }
  (self as unknown as Worker).postMessage(reply);
};
