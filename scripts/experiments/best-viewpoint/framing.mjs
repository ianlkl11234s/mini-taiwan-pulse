// A2 最佳視角實驗：純函式的「自動找重點區」框法（A3 可直接搬進 MCP showResult.ts）。
// 輸入：結果項目（點或面的代表點＋可選 bbox＋可選權重）；輸出：全部框、重點框、群數、放大級數與建議框法。

const KM_PER_DEG_LAT = 110.57;

function mercX(lng) { return (lng + 180) / 360; }
function mercY(lat) { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(Math.PI / 4 + r / 2)) / Math.PI) / 2; }

function bboxOf(items) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const it of items) {
    const b = it.bbox ?? [it.lng, it.lat, it.lng, it.lat];
    w = Math.min(w, b[0]); s = Math.min(s, b[1]); e = Math.max(e, b[2]); n = Math.max(n, b[3]);
  }
  return w === Infinity ? null : [w, s, e, n];
}

function pad(b, frac = 0.08, minSpanDeg = 0.01) {
  let [w, s, e, n] = b;
  const dx = Math.max(e - w, minSpanDeg), dy = Math.max(n - s, minSpanDeg);
  const cx = (w + e) / 2, cy = (s + n) / 2;
  return [cx - dx * (0.5 + frac), Math.max(-85, cy - dy * (0.5 + frac)), cx + dx * (0.5 + frac), Math.min(85, cy + dy * (0.5 + frac))];
}

/** 以名目安全區（預設 1200×860 px）估算框住 bounds 的 zoom。 */
export function fitZoom(b, safeW = 1200, safeH = 860) {
  const sx = Math.max(1e-9, mercX(b[2]) - mercX(b[0]));
  const sy = Math.max(1e-9, mercY(b[1]) - mercY(b[3]));
  return Math.log2(Math.min(safeW / (sx * 512), safeH / (sy * 512)));
}

function inside(b, it) { return it.lng >= b[0] && it.lng <= b[2] && it.lat >= b[1] && it.lat <= b[3]; }

/**
 * @param {{lng:number,lat:number,w?:number|null,bbox?:number[]}[]} items
 * @param {{topN?:number, minZoomGain?:number, maxExcluded?:number}} opts
 */
export function focusFraming(items, opts = {}) {
  const topN = opts.topN ?? 15;
  const minZoomGain = opts.minZoomGain ?? 1;
  const maxExcluded = opts.maxExcluded ?? 0.3;
  const valid = items.filter(it => Number.isFinite(it.lng) && Number.isFinite(it.lat) && Math.abs(it.lng) <= 180 && Math.abs(it.lat) <= 85);
  // allBounds：實際 ① 會框的範圍（MCP 端＝全部 features 的 bbox，含面資料的所有碎塊），沒給就用代表點估
  const allBounds = opts.allBounds ?? bboxOf(valid);
  if (!allBounds) return null;
  const weighted = valid.some(it => Number.isFinite(it.w)) && new Set(valid.map(it => it.w)).size > 1;
  // 1) 候選：有數值→前 N 名（名次權重 N..1）；沒有數值→全部（權重 1）
  const cands = weighted
    ? [...valid].filter(it => Number.isFinite(it.w)).sort((a, b) => b.w - a.w).slice(0, topN).map((it, i, arr) => ({ ...it, rw: arr.length - i }))
    : valid.map(it => ({ ...it, rw: 1 }));
  // 沒有排名：不分群，只用 1%–99% 分位數裁掉離群座標（例：座標寫錯落在海上的點、遠方離島單點）
  if (!weighted) {
    const q = (arr, p) => { const a = [...arr].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))]; };
    const lo = valid.length >= 50 ? 0.01 : 0, hi = 1 - lo;
    const xs = valid.map(it => it.lng), ys = valid.map(it => it.lat);
    const focusBounds = pad([q(xs, lo), q(ys, lo), q(xs, hi), q(ys, hi)], 0.04, 0.005);
    const zoomGain = fitZoom(focusBounds) - fitZoom(pad(allBounds, 0.02));
    const excludedShare = valid.filter(it => !inside(focusBounds, it)).length / valid.length;
    const recommend = zoomGain < minZoomGain ? "all" : excludedShare > maxExcluded ? "overview-then-focus" : "focus";
    return { allBounds, focusBounds, weighted, candidates: valid.length, clusterCount: 1, significantClusters: 1, mainShare: 1, epsKm: null,
      zoomGain: Math.round(zoomGain * 100) / 100, multi: false, focusInside: 1, tour: [focusBounds], excludedShare: Math.round(excludedShare * 100) / 100, recommend };
  }
  // 2) 局部等距投影（km）
  const lat0 = cands.reduce((a, it) => a + it.lat, 0) / cands.length;
  const kx = KM_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180);
  const P = cands.map(it => [it.lng * kx, it.lat * KM_PER_DEG_LAT]);
  const d = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  // 3) 單一連結分群；eps＝max(2 km, 2.5×最近鄰距離中位數)，隨結果尺度自動調整
  const nn = P.map((_, i) => { let m = Infinity; for (let j = 0; j < P.length; j++) if (j !== i) m = Math.min(m, d(i, j)); return m; }).filter(Number.isFinite).sort((a, b) => a - b);
  const medNN = nn.length ? nn[Math.floor(nn.length / 2)] : 0;
  const eps = Math.max(2, 2.5 * medNN);
  const label = new Array(P.length).fill(-1);
  let k = 0;
  for (let i = 0; i < P.length; i++) {
    if (label[i] !== -1) continue;
    label[i] = k; const stack = [i];
    while (stack.length) { const a = stack.pop(); for (let j = 0; j < P.length; j++) if (label[j] === -1 && d(a, j) <= eps) { label[j] = k; stack.push(j); } }
    k++;
  }
  const clusters = Array.from({ length: k }, (_, c) => ({ members: cands.filter((_, i) => label[i] === c) }))
    .map(cl => ({ ...cl, weight: cl.members.reduce((a, it) => a + it.rw, 0) }))
    .sort((a, b) => b.weight - a.weight);
  const total = clusters.reduce((a, cl) => a + cl.weight, 0);
  // 有份量的群（權重 ≥ 10%）；其餘是離群孤點，不讓它們把框撐大
  const significant = clusters.filter(cl => cl.weight / total >= 0.1);
  const main = clusters[0];
  const mainShare = main.weight / total;
  // 前 N 名每一個都算重點：重點框包含全部前 N 名（不丟低名次孤點）
  const sigMembers = cands;
  const sigBounds = pad(bboxOf(sigMembers), 0.08, 0.03);
  const mainBounds = pad(bboxOf(main.members), 0.08, 0.03);
  // 4) 有份量的群彼此相距很遠（主群單獨框比全部有份量的群一起框還能再放大 ≥ 2 級）＝多群
  const multi = significant.length >= 2 && fitZoom(mainBounds) - fitZoom(sigBounds) >= 2;
  // 重點框：多群→主群（③ 再巡其他群）；否則→所有有份量的群一起框
  const focusBounds = multi ? mainBounds : sigBounds;
  const zoomGain = fitZoom(focusBounds) - fitZoom(pad(allBounds, 0.02));
  const excludedShare = valid.filter(it => !inside(focusBounds, it)).length / valid.length;
  const focusInside = cands.filter(it => inside(focusBounds, it)).length / cands.length;
  let recommend;
  if (zoomGain < minZoomGain) recommend = "all";
  else if (multi || excludedShare > maxExcluded) recommend = "overview-then-focus";
  else recommend = "focus";
  const tour = multi ? significant.map(cl => pad(bboxOf(cl.members), 0.08, 0.03)) : [focusBounds];
  return {
    allBounds, focusBounds, weighted, candidates: cands.length,
    clusterCount: clusters.length, significantClusters: significant.length,
    mainShare: Math.round(mainShare * 100) / 100, epsKm: Math.round(eps * 10) / 10,
    zoomGain: Math.round(zoomGain * 100) / 100, multi, focusInside: Math.round(focusInside * 100) / 100, tour, excludedShare: Math.round(excludedShare * 100) / 100, recommend,
  };
}
