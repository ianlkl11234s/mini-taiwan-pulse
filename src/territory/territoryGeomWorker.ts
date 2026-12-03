/// <reference lib="webworker" />
/**
 * 領土格固定格子大小：在 Worker 裡把排序好的 H3 ids 算成六角形頂點（res9 39 萬格，不卡主執行緒）。
 * 每格＝中心 1 點＋邊界 k 點（台灣範圍都是六角形，k＝6；保留可變長度），扇形 k 個三角形。
 * 頂點存「相對台灣中心的 mercator 偏移」（Float32）：放大到街區也不抖，絕對位置由矩陣在 JS 雙精度補回。
 */
import { cellToBoundary } from "h3-js";
import { buildCellGeometry, type GeomRequest, type GeomResult } from "./territoryGeom";

self.onmessage = (e: MessageEvent<GeomRequest>) => {
  const t0 = performance.now();
  const geo = buildCellGeometry(e.data.ids, e.data.ref, (id) => cellToBoundary([Number(id & 0xffffffffn), Number(id >> 32n)]));
  const msg: GeomResult = { token: e.data.token, ...geo, ms: performance.now() - t0 };
  (self as unknown as Worker).postMessage(msg, [geo.pos.buffer, geo.edge.buffer, geo.idx.buffer, geo.vertStart.buffer]);
};
