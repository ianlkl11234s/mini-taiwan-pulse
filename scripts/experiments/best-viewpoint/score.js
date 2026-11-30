// 在網頁裡執行：用 __map.project 把結果投到螢幕，對照實際 DOM 上蓋在地圖上的元件計分。
// 由 run.mjs 包成 ((DATA) => {...})(json) 後經 agent-browser eval 執行。
(DATA) => {
  const map = window.__map;
  const box = map.getContainer().getBoundingClientRect();
  const W = box.width, H = box.height;
  // ---- 遮擋物：地圖上方實際畫出來的面板／卡片／按鈕／工具列（不靠 viewportFit 的 selector 清單） ----
  const occ = [];
  const transparent = c => !c || c === "transparent" || /rgba\([^)]*,\s*0(\.0+)?\)$/.test(c);
  const clipOf = (el) => {
    // 祖先有 overflow 裁切時，只算裁切後看得到的部分（捲動清單超出面板的列不算）
    let r = el.getBoundingClientRect(); let l = r.left, t = r.top, rr = r.right, b = r.bottom;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflow !== "visible" || cs.overflowX !== "visible" || cs.overflowY !== "visible") {
        const q = a.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); rr = Math.min(rr, q.right); b = Math.min(b, q.bottom);
      }
    }
    return { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t };
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest(".mapboxgl-canvas-container") || el.classList.contains("mapboxgl-canvas") || el.classList.contains("a2dbg")) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
    const solid = !transparent(cs.backgroundColor) || (cs.backdropFilter && cs.backdropFilter !== "none") || el.tagName === "BUTTON" || el.tagName === "CANVAS" || el.tagName === "svg";
    const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!solid && !ownText) continue;
    const r = clipOf(el);
    if (r.width < 6 || r.height < 6) continue;
    if (r.width * r.height > 0.7 * W * H) continue;
    if (r.right <= box.left || r.left >= box.right || r.bottom <= box.top || r.top >= box.bottom) continue;
    // 地圖本身也是 canvas：只排除覆蓋整張圖的那張
    if (el.tagName === "CANVAS" && r.width * r.height > 0.5 * W * H) continue;
    occ.push({ l: Math.max(0, r.left - box.left), t: Math.max(0, r.top - box.top), r: Math.min(W, r.right - box.left), b: Math.min(H, r.bottom - box.top), cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || el.tagName).slice(0, 48) });
  }
  // 去掉被其他遮擋物完全包住的（只留外框，數量好讀）
  const contains = (a, b) => a !== b && a.l <= b.l + 0.5 && a.t <= b.t + 0.5 && a.r >= b.r - 0.5 && a.b >= b.b - 0.5;
  const rects = occ.filter(b => !occ.some(a => contains(a, b) && !(contains(b, a) && occ.indexOf(b) < occ.indexOf(a))));
  const hidden = (x, y) => rects.some(o => x >= o.l && x <= o.r && y >= o.t && y <= o.b);
  const onScreen = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= W && y >= 0 && y <= H;
  const proj = p => { try { const q = map.project(p); return [q.x, q.y]; } catch { return [NaN, NaN]; } };
  const state = (p) => { const [x, y] = proj(p); if (!onScreen(x, y)) return { x, y, s: "off" }; if (hidden(x, y)) return { x, y, s: "occ" }; return { x, y, s: "ok" }; };

  // ---- 重點（題目定義的前 N 名，與框法無關） ----
  const F = DATA.focus.map(it => ({ ...it, st: state([it.lng, it.lat]) }));
  const visF = F.filter(it => it.st.s === "ok");
  const focusVisible = F.length ? visF.length / F.length : null;
  const focusOff = F.length ? F.filter(it => it.st.s === "off").length / F.length : null;
  const focusOcc = F.length ? F.filter(it => it.st.s === "occ").length / F.length : null;
  // 可讀：點與其他重點至少 18 px（不會疊成一團）；面的螢幕 bbox 短邊至少 16 px
  const legibleOne = (it) => {
    if (it.st.s !== "ok") return false;
    if (it.bbox) { const a = proj([it.bbox[0], it.bbox[1]]), b = proj([it.bbox[2], it.bbox[3]]); return Math.min(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) >= 16; }
    const others = visF.filter(o => o !== it);
    const nn = others.length ? Math.min(...others.map(o => Math.hypot(o.st.x - it.st.x, o.st.y - it.st.y))) : Infinity;
    return nn >= 18;
  };
  const focusLegible = F.length ? F.filter(legibleOne).length / F.length : null;
  // 實際畫出的前 N 名標籤（Mapbox 碰撞後真的有字的），且不在遮擋物下
  const labelLayers = (map.getStyle().layers || []).map(l => l.id).filter(id => /research-analysis-result-.*label/.test(id));
  let labels = null;
  if (labelLayers.length && DATA.labelTopN) {
    const feats = map.queryRenderedFeatures({ layers: labelLayers });
    const seen = new Set();
    for (const f of feats) {
      const rank = f.properties && f.properties._label_rank;
      if (rank == null || rank > DATA.labelTopN) continue;
      const g = f.geometry && f.geometry.type === "Point" ? f.geometry.coordinates : null;
      if (!g) continue;
      const [x, y] = proj(g);
      if (onScreen(x, y) && !hidden(x, y)) seen.add(rank);
    }
    labels = seen.size / DATA.labelTopN;
  }
  // 占畫面比：看得見的重點螢幕外框 ∩ 地圖 ÷ 地圖面積
  let coverage = null;
  if (visF.length) {
    const pts = visF.flatMap(it => it.bbox ? [proj([it.bbox[0], it.bbox[1]]), proj([it.bbox[2], it.bbox[3]])] : [[it.st.x, it.st.y]]);
    const xs = pts.map(p => Math.max(0, Math.min(W, p[0]))), ys = pts.map(p => Math.max(0, Math.min(H, p[1])));
    coverage = ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))) / (W * H);
  }
  // 遺漏：全部結果裡在畫面外或被遮住的比例
  let off = 0, oc = 0;
  for (const p of DATA.all) { const s = state(p).s; if (s === "off") off++; else if (s === "occ") oc++; }
  const n = DATA.all.length || 1;
  return JSON.stringify({
    zoom: Math.round(map.getZoom() * 100) / 100,
    visIdx: F.map((it, i) => it.st.s === "ok" ? i : -1).filter(i => i >= 0), legIdx: F.map((it, i) => legibleOne(it) ? i : -1).filter(i => i >= 0),
    focusN: F.length, focusVisible, focusOff, focusOcc, focusLegible, labels, coverage,
    missed: (off + oc) / n, missedOff: off / n, missedOcc: oc / n,
    occluders: rects.map(o => ({ ...o, l: Math.round(o.l), t: Math.round(o.t), r: Math.round(o.r), b: Math.round(o.b) })),
  });
}
