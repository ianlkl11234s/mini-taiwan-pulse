// 本地 ESLint 規則的 RuleTester 測試（樣本沿用原本 regex 守門測試）。
import { RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import { describe, it } from "vitest";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});
const rule = (id) => plugin.rules[id];
const errs = (n) => Array.from({ length: n }, () => ({ messageId: "banned" }));
const ok = (...codes) => codes.map((code) => ({ code, filename: "x.tsx" }));
const bad = (pairs) => pairs.map(([code, n]) => ({ code, filename: "x.tsx", errors: errs(n) }));

tester.run("design-web-font", rule("design-web-font"), {
  valid: ok(
    "const s = { fontFamily: FONT_CJK };",
    "const interval = 3; // Interval, not Inter",
    "/* 不再用 Inter, 改 --font-cjk */ const a = 1;",
    'const internal = "Interval";',
  ),
  invalid: bad([
    ['const css = `@import url("https://fonts.googleapis.com/css2?family=Inter");`;', 1],
    ['const css = "@font-face { font-family: X; }";', 1],
    [`const s = { fontFamily: '"JetBrains Mono", monospace' };`, 1],
    ['const s = { fontFamily: "Inter, system-ui, sans-serif" };', 1],
    ['const s = { fontFamily: "Inter" };', 1],
    ["const s = { fontFamily: `Inter` };", 1],
    ['const s = "font-family: Georgia, serif;";', 1],
    ['const s = "font-family: \\"Songti TC\\", serif;";', 1],
  ]),
});

tester.run("design-popup-text-color", rule("design-popup-text-color"), {
  valid: ok(
    'const a = <div style={{ fontSize: 11, color: t.textStrong }} />;',
    'const a = <div style={{ color: dataTextColor("#94a3b8", t) }} />;',
    'const a = <div style={{ background: color, color: "#fff" }} />;',
    'const a = <span style={{ background: on ? color : t.bgStrong, color: on ? "#fff" : t.textDim }} />;',
    'const a = <div style={{ color: isDark ? "#fde68a" : "#92400e" }} />;',
    'const c = dataTextColor(level.color, t); const a = <b style={{ color: c }} />;',
    'const KIND = { lake: { color: "#1e88e5", label: "湖泊" } };',
    'const a = <Row color={level.color} />;',
  ),
  invalid: bad([
    ['const a = <div style={{ fontWeight: 700, color: "#fff" }} />;', 1],
    ['const a = <div style={{ color: "rgba(150,200,255,0.6)" }} />;', 1],
    ['const a = <div style={{ background: "rgba(239,68,68,0.12)", color: "#fca5a5" }} />;', 1],
    ['const a = <b style={{ background: on ? `${accent}22` : "transparent", color: on ? accent : t.textMuted }} />;', 1],
    ['const c = delta > 0 ? "#ef4444" : t.textMuted; const a = <b style={{ color: c }} />;', 1],
    ['const P = ({ color }) => <b style={{ fontSize: 24, color }} />;', 1],
    ['const a = <b style={{ color: level.color }} />;', 1],
    ['const a = <b style={{ color: TOXIC_COLORS.air }} />;', 1],
    ['const note = { fontSize: 11, color: "#94a3b8" };', 1],
  ]),
});

tester.run("design-native-range", rule("design-native-range"), {
  valid: ok('<input type="checkbox" />', 'const t = { type: "rangeStart" };'),
  invalid: bad([
    ['<input type="range" min={0} />', 1],
    ['<input type={"range"} />', 1],
    ['el.setAttribute("x", 1); const cfg = { type: "range" };', 1],
  ]),
});

tester.run("design-triangle-chevron", rule("design-triangle-chevron"), {
  valid: ok("<ChevronRight size={12} />", 'const a = "↗";', '<b>{up ? "▲" : "▼"} {delta}</b>', "// 歷史模式按 ▶ 只前進一格\nconst a = 1;"),
  invalid: bad([
    ["<span>▶</span>", 1],
    ['const a = open ? "▼" : "▶";', 2],
    ['<i>&#x25B6;</i>', 1],
    ['const t = "\\u25B6";', 1],
  ]),
});

tester.run("design-english-control-label", rule("design-english-control-label"), {
  valid: ok('const c = { labelPrefix: "透明度" };', 'const c = { labelPrefix: "3D 高度 ×" };'),
  invalid: bad([
    ['const c = { labelPrefix: "Opacity" };', 1],
    ['const c = { labelPrefix: "Bloom 高樓門檻 ≥" };', 1],
  ]),
});

tester.run("design-uppercase-eyebrow", rule("design-uppercase-eyebrow"), {
  valid: ok('<b style={{ textTransform: "none" }} />'),
  invalid: bad([
    ['<b style={{ textTransform: "uppercase" }} />', 1],
    ["const css = `.x { text-transform: uppercase; }`;", 1],
  ]),
});

tester.run("design-font-data-on-cjk", rule("design-font-data-on-cjk"), {
  valid: ok(
    "<p>更新 <span style={{ fontFamily: FONT_DATA }}>{clockTime(ts)}</span> 筆</p>",
    "<span style={{ fontFamily: FONT_DATA }}>{count}</span>",
    "// 註解：FONT_DATA 只給數字>中文\nconst a = 1;",
    "<b style={{ fontFamily: FONT_DATA }}><i>中文在子元素</i></b>",
  ),
  invalid: bad([
    ["<b style={{ fontFamily: FONT_DATA }}>RIPE 歷史量測</b>", 1],
    ["<div style={{ fontFamily: FONT_DATA, fontSize: 9 }}>資料不足</div>", 1],
    // 原 regex 只看同一行；跨行也要抓
    ['<button\n  style={{\n    fontFamily: FONT_DATA,\n  }}\n>\n  地名：{visible ? "開" : "關"}\n</button>', 1],
  ]),
});

tester.run("design-raw-z-index", rule("design-raw-z-index"), {
  valid: ok(
    "<b style={{ zIndex: 2 }} />",
    "const s = { zIndex: Z_INDEX.modal };",
    "const css = `.x { z-index: var(--z-modal); }`;",
    "const s = { zIndex: -1 };",
    "// 以前是 zIndex: 200\nconst a = 1;",
  ),
  invalid: bad([
    ["<b style={{ zIndex: 30 }} />", 1],
    ["const css = `.x { z-index: 45; } .y{z-index:70}`;", 2],
    ["const s = { zIndex: 3000, padding: 4 };", 1],
    ['const s = { zIndex: "20" };', 1],
  ]),
});

tester.run("design-internal-id-display", rule("design-internal-id-display"), {
  valid: ok(
    "const label = describeDataset(datasetId).label;",
    "const r = { datasetId: recipe.dataset_id, label: recipe.label };",
    "const r = { label: labelFor(datasetId) };",
  ),
  invalid: bad([
    ["<dd>{props.datasetId}</dd>", 1],
    ["const r = ({ title: e.title ?? e.datasetId, desc });", 1],
  ]),
});

const MISSING = [{ messageId: "missing" }];
tester.run("map-ready-tick-deps", rule("map-ready-tick-deps"), {
  valid: [
    "useEffect(() => { build(); }, [visible, mapRef, mapTick]);",
    "useEffect(() => { build(); }, [visible, mapRef.current, mapRetry]);",
    "useEffect(() => { build(); }, [visible, mapRef, tick]);",
    "useEffect(() => { restyle(); }, [mapRef, mountRevision]);",
    "useEffect(() => { build(); }, [visible]);",
    "const cb = useCallback(() => { mapRef.current?.getLayer(id); }, [ensureLayers, mapRef]);",
  ],
  invalid: [
    { code: "useEffect(() => { build(); }, [visible, mapRef]);", errors: MISSING },
    { code: "useMemo(() => build(), [\n  visible,\n  mapRef,\n]);", errors: MISSING },
    { code: "useLayoutEffect(function () { build(); }, [mapRef.current]);", errors: MISSING },
  ],
});

tester.run("no-zoom-circle-radius", rule("no-zoom-circle-radius"), {
  valid: [
    'const p = { "circle-radius": pointRadius("M") };',
    'map.setPaintProperty(id, "circle-radius", pointRadius("S"));',
    'const p = { "circle-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0, 8, 1] };',
  ],
  invalid: [
    { code: 'const p = { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2, 12, 6] };', errors: errs(1) },
    { code: 'map.setPaintProperty(id, "circle-radius", ["interpolate", ["linear"], ["zoom"], 5, 2, 12, 6]);', errors: errs(1) },
  ],
});

tester.run("no-hand-rolled-stroke-opacity", rule("no-hand-rolled-stroke-opacity"), {
  valid: ["const o = pointStrokePaint(isDark, f);", "const o = Math.min(1, opacity * 2);"],
  invalid: [
    { code: "const o = Math.min(1, POINT_STROKE.opacity * f);", errors: errs(1) },
    { code: "const o = Math.min(1,POINT_STROKE.opacity);", errors: errs(1) },
  ],
});

tester.run("no-legacy-radius-helper", rule("no-legacy-radius-helper"), {
  valid: ['const r = pointRadius("M");', "const scaledRadiusX = 1;"],
  invalid: [
    { code: 'import { scaledRadius } from "./x";', errors: errs(2) }, // imported + local
    { code: "const p = { r: CIRCLE_RADIUS };", errors: errs(1) },
  ],
});

tester.run("no-fill-outline-color", rule("no-fill-outline-color"), {
  valid: ['const p = { "fill-color": "#fff" };', "// 不用 fill-outline-color\nconst a = 1;"],
  invalid: [{ code: 'const p = { "fill-outline-color": "#fff" };', errors: errs(1) }],
});

tester.run("monitor-no-manual-polling", rule("monitor-no-manual-polling"), {
  valid: ok("const r = useMonitorResource({ queryKey: 'x' });", "// 原本 setInterval(70ms)\nconst a = 1;", "const cancelled = false;"),
  invalid: bad([
    ["setInterval(tick, 1000);", 1],
    ["const id = window.setInterval(tick, 1000);", 1],
    ["useEffect(() => { let cancelled = false; return () => { cancelled = true; }; }, []);", 1],
  ]),
});

tester.run("legend-no-letter-spacing", rule("legend-no-letter-spacing"), {
  valid: ok("<b style={{ letterSpacing: 0.5 }} />", "<b style={{ letterSpacing: 10 }} />"),
  invalid: bad([
    ["<b style={{ letterSpacing: 1 }} />", 1],
    ["<b style={{ letterSpacing: 1.5 }} />", 1],
  ]),
});

tester.run("legend-no-hand-sized-swatch", rule("legend-no-hand-sized-swatch"), {
  valid: ok("<SwatchDot color={c} />", "<b style={{ width: 10, background: c, height: 10 }} />", "<b style={{ width: w, height: 10 }} />"),
  invalid: bad([
    ["<b style={{ width: 10, height: 10, background: c }} />", 1],
    ["<b style={{\n  width: 24, height: 8,\n}} />", 1],
  ]),
});

tester.run("no-current-time-deps", rule("no-current-time-deps"), {
  valid: [
    "useEffect(() => { timeStore.subscribeDate(f); }, [f]);",
    "const t = state.currentTime;",
    // map filter 表達式（useTyphoonTracksLayer 類）不是 deps
    'map.setFilter(id, ["<=", ["get", "seg_end_ts"], currentTime]);',
    'const filter = ["all", [">=", ["get", "ts"], currentTime - win], ["<=", ["get", "ts"], currentTime]];',
    // 函式參數名 currentTime
    "function build(currentTime) { return [currentTime, 1]; }",
    "const f = useCallback((currentTime) => draw(currentTime), [draw]);",
    // subscribe callback
    "useEffect(() => timeStore.subscribeThrottled((currentTime) => { update([currentTime]); }), [update]);",
    // 不是 deps 位置／不是指定 hook
    "useState([currentTime]);",
    "useEffect(() => {}, deps);",
    // 巢狀函式參數名／物件 key 不算
    "useEffect(() => {}, [list.map((currentTime) => currentTime)]);",
    "useEffect(() => {}, [{ currentTime: 1 }]);",
  ],
  invalid: [
    { code: "useEffect(() => { load(currentTime); }, [currentTime]);", errors: errs(1) },
    { code: "useEffect(() => {}, [visible, props.currentTime]);", errors: errs(1) },
    { code: "useLayoutEffect(() => {}, [state?.currentTime]);", errors: errs(1) },
    { code: "const v = useMemo(() => f(currentTime), [currentTime, x]);", errors: errs(1) },
    { code: "const cb = React.useCallback(() => f(), [currentTime]);", errors: errs(1) },
    { code: "React.useEffect(() => {}, [a.b.currentTime, currentTime]);", errors: errs(2) },
    { code: "useEffect(() => {}, [currentTime + offset]);", errors: errs(1) },
    { code: "useMemo(() => 1, [f(currentTime)]);", errors: errs(1) },
    { code: "useEffect(() => {}, [obj[currentTime]]);", errors: errs(1) },
    { code: "useEffect(() => {}, [Math.floor(state.currentTime / 1000)]);", errors: errs(1) },
  ],
});

const URL_ERR = [{ messageId: "url" }];
const META_ERR = [{ messageId: "importMeta" }];
tester.run("owner-only-no-external-source", rule("owner-only-no-external-source"), {
  valid: [
    'const ENDPOINT = "/api/private-research/bss-bridge/tiles";',
    'const u = new URL("/api/private-research/x", window.location.origin);',
    { code: 'const OFFICIAL = "https://liquefaction.gsmma.gov.tw/cgs/Web/Map.aspx";', options: [{ allowUrls: ["https://liquefaction.gsmma.gov.tw/cgs/Web/Map.aspx"] }] },
    { code: 'const B = `${import.meta.env.BASE_URL ?? "/"}world/`;', options: [{ allowImportMeta: ["env.BASE_URL"] }] },
    { code: "const B = import . meta . env . BASE_URL;", options: [{ allowImportMeta: ["env.BASE_URL"] }] },
    { code: 'const h = \'<a href="https://ok.test/p" rel="x">\';\n// https://ok.test/p', options: [{ allowUrls: ["https://ok.test/p"] }] },
    { code: 'const t = "https://tiles.example.test/{z}/{x}/{y}.png";', options: [{ allowUrls: ["https://tiles.example.test/{z}/{x}/{y}.png"] }] },
  ],
  invalid: [
    { code: 'const u = "https://tiles.example.test/a.pmtiles";', errors: URL_ERR },
    { code: "const u = `http://${host}/x`;", errors: URL_ERR },
    { code: "// 舊來源 https://gis.example.test\nconst a = 1;", errors: URL_ERR }, // 註解也算（同原 toMatch 整檔）
    { code: 'const ns = "http://www.w3.org/2000/svg";', errors: URL_ERR }, // 原 bridge 測試放行 www.w3，現在更嚴
    { code: 'const u = "https://evil.test/";', options: [{ allowUrls: ["https://liquefaction.gsmma.gov.tw/cgs/Web/Map.aspx"] }], errors: URL_ERR },
    { code: "const base = import.meta.env.VITE_PRIVATE_BASE;", errors: META_ERR },
    { code: 'const base = import.meta["env"].X;', errors: META_ERR },
    { code: "const m = import . meta;", errors: META_ERR },
    { code: "const e = import.meta.env.VITE_X;", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: "const e = import.meta.env.BASE_URL_X;", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: "const e = import.meta.env.BASE_URL.length;", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: "const e = import.meta.env;", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: 'const e = import.meta.env.BASE_URL["replace"]("a", "b");', options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: "const e = import.meta.env.BASE_URL?.replace('a', 'b');", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: "const e = import.meta.env.BASE_URL /* x */ .replace('a', 'b');", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: 'const u = "https://ok.test/p" + "?x=1";', options: [{ allowUrls: ["https://ok.test/p"] }], errors: URL_ERR },
    { code: 'const u = "https://ok.test/p".concat("?x=1");', options: [{ allowUrls: ["https://ok.test/p"] }], errors: URL_ERR },
    { code: "const e = import.meta;", options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: 'const e = import.meta["env"].BASE_URL;', options: [{ allowImportMeta: ["env.BASE_URL"] }], errors: META_ERR },
    { code: 'const t = "http://localhost/foo";', options: [{ allowUrls: ["http://localhost/"] }], errors: URL_ERR },
    { code: 'const t = "https://tiles.example.test/{z}/{x}/{y}.png?x";', options: [{ allowUrls: ["https://tiles.example.test/{z}/{x}/{y}.png"] }], errors: URL_ERR },
    { code: "const t = `https://ok.test/a${x}`;", options: [{ allowUrls: ["https://ok.test/a"] }], errors: URL_ERR }, // 插值接在網址後：整段 token 不等於清單 → 紅
    { code: 'const t = "https://liquefaction.gsmma.gov.tw/cgs/Web/Map.aspx?x=1";', options: [{ allowUrls: ["https://liquefaction.gsmma.gov.tw/cgs/Web/Map.aspx"] }], errors: URL_ERR },
    { code: 'const t = "https://tiles.example.test/other.png";', options: [{ allowUrls: ["https://tiles.example.test/{z}/{x}/{y}.png"] }], errors: URL_ERR },
  ],
});

const SOIL = [{ patterns: [{ regex: 'gis\\.liquid\\.net\\.tw|WMSServer|WMTS|"raster"', reason: "r" }, { regex: "TPSite|臺北市中山站", reason: "r" }] }];
tester.run("owner-only-banned-text", rule("owner-only-banned-text"), {
  valid: [{ code: 'const s = { type: "vector", url: "pmtiles://x" };', options: SOIL }],
  invalid: [
    { code: 'const s = { type: "raster" };', options: SOIL, errors: [{ messageId: "banned" }] },
    { code: 'const u = "https://gis.liquid.net.tw/arcgis/rest/services/x/MapServer/WMTS";', options: SOIL, errors: [{ messageId: "banned" }, { messageId: "banned" }] },
    { code: "// TPSite 臺北市中山站\nconst a = 1;", options: SOIL, errors: [{ messageId: "banned" }, { messageId: "banned" }] },
  ],
});

// 原 src/data/__tests__/loadingRegistryContract.test.ts（CLAUDE.md §3）
const LOADER = "src/data/xLoader.ts";
const loaderCase = (code, options) => ({ code, filename: LOADER, ...(options ? { options: [options] } : {}) });
tester.run("loader-rpc-with-loading", rule("loader-rpc-with-loading"), {
  valid: [
    loaderCase('async function f() { const { data } = await withLoading("k", "標籤", supabase.rpc("get_x", { a: 1 })); return data; }'),
    loaderCase('function f() { return withLoading("k", "標籤", staticRpc("get_x")); }'),
    // 先存進變數、之後才傳進 withLoading（含 Promise.all 包一層）
    loaderCase('async function f() { const q = supabase.rpc("get_x").eq("a", 1); return withLoading("k", "標籤", q); }'),
    loaderCase('async function f() { const a = supabase.rpc("a"); const b = staticRpc("b"); return withLoading("k", "標籤", Promise.all([a, b])); }'),
    loaderCase('const f = cachedOnce(() => withLoading("k", "標籤", supabase.rpc("get_x")));'),
    // 不是 supabase.rpc／staticRpc
    loaderCase('async function f() { return other.rpc("get_x"); }'),
    loaderCase('async function fetchTs() { return supabase.rpc("get_ts"); }', { exempt: { "xLoader.ts:fetchTs": "popup sparkline" } }),
  ],
  invalid: [
    // 原測試擋的寫法：靜默 .rpc().then()
    { ...loaderCase('function f() { supabase.rpc("get_x").then(draw); }'), errors: [{ messageId: "missing" }] },
    { ...loaderCase('async function f() { const { data } = await staticRpc("get_x"); return data; }'), errors: [{ messageId: "missing" }] },
    // 原測試漏掉的兩種：換行的 supabase\n.rpc(、±10 行內剛好有別的 withLoading
    { ...loaderCase('async function f() { return supabase\n  .rpc("get_x"); }'), errors: [{ messageId: "missing" }] },
    {
      ...loaderCase('async function f() { return Promise.all([withLoading("k", "標籤", supabase.rpc("a")), supabase.rpc("b")]); }'),
      errors: [{ messageId: "missing" }],
    },
    // 變數有被用到，但沒進 withLoading
    { ...loaderCase('async function f() { const q = supabase.rpc("a"); withLoading("k", "標籤", other); return q; }'), errors: [{ messageId: "missing" }] },
    // 豁免鍵是函式名：同檔其他函式不受影響
    {
      ...loaderCase('async function fetchTs() { return supabase.rpc("a"); } async function g() { return supabase.rpc("b"); }', { exempt: { "xLoader.ts:fetchTs": "popup" } }),
      errors: [{ messageId: "missing" }],
    },
    // 豁免只減不增：已補 withLoading（或函式被刪／改名）就要移除
    {
      ...loaderCase('async function fetchTs() { return withLoading("k", "標籤", supabase.rpc("a")); }', { exempt: { "xLoader.ts:fetchTs": "popup" } }),
      errors: [{ messageId: "stale" }],
    },
  ],
});

// 原 layerConsistency.test.ts「鐵則 4」：sidebar 不自己渲染控制項
tester.run("sidebar-shared-param-controls", rule("sidebar-shared-param-controls"), {
  valid: ok("<LayersPanel visibility={v} />", "<ExpandedControls layerKey={k} />", "const n = layers.length;", "const n = ctrl.values.length;"),
  invalid: bad([
    ["<ParamControlList controls={controls} />", 1],
    ['{ctrl.options.length > 3 ? <select /> : <ControlSegmented />}', 1],
    ["const many = props.ctrl.options.length >= 4;", 1],
  ]),
});

// LINT-1：前端只讀 public RPC 與 reference／spatial（development-rules §1）
tester.run("no-nonpublic-schema", rule("no-nonpublic-schema"), {
  valid: ok(
    'supabase.rpc("get_ships_day", { p_day: d });',
    'supabase.from("boundaries_town").select("*");',
    'supabase.schema("reference").from("daily_schedules").select("*");',
    "supabase.schema(`spatial`).from(\"h3_demographics\");",
    'supabase.schema("public").rpc("get_x");',
    'createClient(url, key, { db: { schema: "public" } });',
    'createClient(url, key, { auth: { persistSession: false } });',
    'const doc = "資料源：live.vessel_watch_positions（經 RPC）";',
    'Array.from("live");',
    'Array.from(items);',
  ),
  invalid: [
    ...[
      'supabase.schema("live").from("ships").select("*");',
      'supabase.schema("realtime").from("earthquake_events");',
      "supabase.schema(`metadata`).rpc(\"expected_probe_count\");",
      'createClient(url, key, { db: { schema: "live" } });',
      'supabase.from("live.ships").select("*");',
      'supabase.rpc("metadata.check_retention_coverage");',
    ].map((code) => ({ code, filename: "x.ts", errors: [{ messageId: "banned" }] })),
    ...['supabase.schema(name).from("x");', 'createClient(url, key, { db: { schema: cfg.schema } });'].map((code) => ({
      code,
      filename: "x.ts",
      errors: [{ messageId: "dynamic" }],
    })),
  ],
});
