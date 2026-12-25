import type { TrailPoint } from "../types";
import { withLoading } from "../lib/loadingRegistry";
import type { SeaRouteReply, SeaRouteRequest } from "./pelyrSeaRouteWorker";

/** 可航行海面格網（analytics pipelines/world/jp_sea_routing）：国土数値情報 N03＋World Bank 船舶密度 */
export const SEA_GRID_URL = "/world/jp_sea_routing/sea_grid.v1.bin.gz";

let worker: Worker | null = null;
let seq = 0;
const waiting = new Map<number, (r: SeaRouteReply) => void>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./pelyrSeaRouteWorker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<SeaRouteReply>) => { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id); };
  worker.onerror = () => stopSeaRoute("worker failed");
  return worker;
}

/** 關掉 Worker：它的路線快取含船位，站主撤權時要一起清掉 */
export function stopSeaRoute(reason = "stopped"): void {
  worker?.terminate();
  worker = null;
  for (const [id, done] of waiting) done({ id, error: reason });
  waiting.clear();
}

/** 算出需要改走海面的船；失敗回 null，呼叫端維持直線 */
export async function routeOverSea(paths: [string, TrailPoint[]][]): Promise<Map<string, TrailPoint[][]> | null> {
  if (!paths.length) return new Map();
  try {
    const id = ++seq;
    const reply = await withLoading("pelyr:sea-route", "日本周邊船舶海上路線", new Promise<SeaRouteReply>((resolve) => {
      waiting.set(id, resolve);
      getWorker().postMessage({ id, url: new URL(SEA_GRID_URL, location.href).href, paths } satisfies SeaRouteRequest);
    }));
    if (!reply.routed) throw new Error(reply.error);
    return new Map(reply.routed);
  } catch (err) {
    console.warn("[PelyrVessels] 海上路線計算失敗，先以直線顯示:", err);
    return null;
  }
}
