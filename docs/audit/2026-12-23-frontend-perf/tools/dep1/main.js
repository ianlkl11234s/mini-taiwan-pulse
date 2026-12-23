// ?v=<mapbox-gl 版本>&mode=<a|a2|b|c>；結果寫到 window.__result（done=true 才算完成）
const q = new URLSearchParams(location.search), v = q.get("v") ?? "3.18.1", mode = q.get("mode") ?? "a";
const limit = Number(q.get("wait") ?? 6000), origin = location.origin;
const R = (window.__result = { version: v, mode, done: false, stage: "boot", renderer: null, layers: {}, errors: [], firstDrawMs: null, idle: false, pixels: {}, probes: {} });
const err = (where, e) => { if (R.errors.length < 20) R.errors.push(`${where}: ${String(e?.message ?? e).slice(0, 240)}`); };
addEventListener("error", (e) => err("window", e.error ?? e.message));
addEventListener("unhandledrejection", (e) => err("unhandledrejection", e.reason));
const FILES = { fill: { file: "water_reservoirs", layer: "reservoirs" }, line: { file: "provincial_road_monitored_sections_v2", layer: "provincial_road_monitored_sections" } };
const CENTER = [121.60767, 24.91758], ZOOM = 11; // 翡翠水庫面內一點
const script = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(`載入失敗 ${src}`)); document.head.append(s); });
const css = (href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.append(l); };

async function sourceSpec(gl, name) {
  const pm = `${origin}/assets/${name}.pmtiles`;
  if (mode === "a" || mode === "a2") {
    const lib = await import("./vendor/mapbox-pmtiles.js"); // 3.28 起在這裡就丟錯
    const Impl = mode === "a" ? lib.PmTilesSource : (await import("./adapter-fixed.js")).FixedPmTilesSource;
    gl.Style.setSourceType(lib.PmTilesSource.SOURCE_TYPE, Impl);
    return { type: lib.PmTilesSource.SOURCE_TYPE, url: pm };
  }
  if (mode === "b") return { type: "vector", url: `${origin}/tiles/${name}.json` };
  if (mode === "c") { gl.addTileProvider("pulse-pmtiles", `${origin}/pmtiles-provider.js`); return { type: "vector", provider: "pulse-pmtiles", url: pm }; }
  throw new Error(`未知 mode ${mode}`);
}

try {
  css(`./vendor/mapbox-gl-${v}/mapbox-gl.css`);
  await script(`./vendor/mapbox-gl-${v}/mapbox-gl.js`);
  const gl = window.mapboxgl; R.reportedVersion = gl.version;
  gl.accessToken = window.__mapboxToken ?? ""; // 由執行者提供；沒給就讓 mapbox-gl 自己報錯
  R.stage = "source";
  const specs = { fill: await sourceSpec(gl, FILES.fill.file), line: await sourceSpec(gl, FILES.line.file) };
  R.stage = "map";
  const map = (window.__map = new gl.Map({ container: "map", center: CENTER, zoom: ZOOM, projection: "mercator", preserveDrawingBuffer: true, antialias: false, fadeDuration: 0, attributionControl: false,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#000000" } }] } }));
  map.on("error", (e) => err("map", e.error ?? e));
  await new Promise((ok, no) => { map.once("load", ok); setTimeout(() => no(new Error("map load 逾時")), 9000); });
  const ctx = map.getCanvas().getContext("webgl2"), dbg = ctx.getExtension("WEBGL_debug_renderer_info");
  R.renderer = dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER);

  // 紅＝面（不透明度 0.45，理論值 115）、綠＝線；底色全黑，畫素就能直接換算透明度
  const ids = ["fill", "line"], count = (id) => map.queryRenderedFeatures({ layers: [id] }).length;
  const t0 = performance.now(); R.stage = "draw";
  const onRender = () => { if (R.firstDrawMs === null && ids.every((id) => map.getLayer(id) && count(id) > 0)) R.firstDrawMs = Math.round(performance.now() - t0); };
  map.on("render", onRender);
  for (const id of ids) map.addSource(id, specs[id]);
  map.addLayer({ id: "fill", type: "fill", source: "fill", "source-layer": FILES.fill.layer, paint: { "fill-color": "#ff0000", "fill-opacity": 0.45, "fill-opacity-transition": { duration: 0, delay: 0 } } });
  map.addLayer({ id: "line", type: "line", source: "line", "source-layer": FILES.line.layer, paint: { "line-color": "#00ff00", "line-width": 3, "line-opacity": 0.6, "line-width-transition": { duration: 0, delay: 0 }, "line-opacity-transition": { duration: 0, delay: 0 } } });
  const idle = (ms) => new Promise((ok) => { const t = setTimeout(() => ok(false), ms); map.once("idle", () => { clearTimeout(t); ok(true); }); map.triggerRepaint(); });
  const read = () => { // 中心畫素＋全畫面紅／綠總量與覆蓋畫素數
    const w = ctx.drawingBufferWidth, h = ctx.drawingBufferHeight, b = new Uint8Array(w * h * 4), prev = ctx.getParameter(ctx.FRAMEBUFFER_BINDING);
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, null); ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, b); ctx.bindFramebuffer(ctx.FRAMEBUFFER, prev); // 還原，免得和 mapbox 的狀態快取不一致
    let rs = 0, rn = 0, gs = 0, gn = 0; for (let i = 0; i < b.length; i += 4) { if (b[i] > 4) { rs += b[i]; rn++; } if (b[i + 1] > 4) { gs += b[i + 1]; gn++; } }
    const c = ((h >> 1) * w + (w >> 1)) * 4; return { center: [...b.slice(c, c + 4)], redPx: rn, redMean: rn ? +(rs / rn).toFixed(1) : 0, greenPx: gn, greenMean: gn ? +(gs / gn).toFixed(1) : 0 };
  };
  R.idle = await idle(limit); map.off("render", onRender);
  for (const id of ids) R.layers[id] = { rendered: count(id), source: map.querySourceFeatures(id, { sourceLayer: FILES[id].layer }).length, sourceLoaded: map.isSourceLoaded(id) };
  R.pixels = read();

  // 樣式探針：找 3.25 透明度差異。面沒畫出來就略過
  if (R.layers.fill.rendered && R.layers.line.rendered) {
    R.stage = "probes";
    const probe = async (name, set) => { set(); const ok = await idle(2000); R.probes[name] = { idle: ok, fill: count("fill"), line: count("line"), ...read() }; };
    await probe("opacityZoomExpr", () => map.setPaintProperty("fill", "fill-opacity", ["interpolate", ["linear"], ["zoom"], 10, 0.45, 12, 0.45]));
    await probe("opacityDataDriven", () => map.setPaintProperty("fill", "fill-opacity", ["case", ["has", "storage_area"], 0.45, 0.45]));
    await probe("thinLineFlat", () => { map.setPaintProperty("line", "line-width", 1); map.setPaintProperty("line", "line-opacity", 1); });
    await probe("thinLinePitch60", () => map.jumpTo({ pitch: 60 }));
    await probe("resetView", () => { map.jumpTo({ pitch: 0 }); map.setPaintProperty("line", "line-width", 3); map.setPaintProperty("line", "line-opacity", 0.6); });
  }
  R.stage = "done";
} catch (e) { err(`stage:${R.stage}`, e); }
R.done = true;
