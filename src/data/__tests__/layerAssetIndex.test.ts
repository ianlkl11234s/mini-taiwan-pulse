import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import {
  ASSET_MESSAGE,
  DEFAULT_LAYER_ASSET_BASE,
  LAYER_ASSET_FETCH_TIMEOUT_MS,
  LAYER_ASSET_INDEX_TASK_ID,
  LAYER_ASSET_SCHEMA,
  MIGRATED_ASSET_KEYS,
  getLayerAssetEntry,
  getLayerAssetStatus,
  loadLayerAssetShard,
  onLayerAssetIndexFailed,
  mergeShards,
  resolveAsset,
  fetchLayerAssetIndex,
  loadLayerAssetIndex,
  onLayerAssetIndexReady,
  resetLayerAssetIndex,
  resolveAssetUrl,
  resolveAssetUrlString,
} from "../layerAssetIndex";
import { describeLayerRelease } from "../layerReleaseText";
import { loadingRegistry, type LoadingEvent } from "../../lib/loadingRegistry";
import { addOverlay, hydrateOverlayIfNeeded, settleDeferredIndexOnlyOverlays, resetOverlayHydration, swapPmtilesSourceIfMigrated, type OverlayStyleMap } from "../../map/overlayManager";
import type { OverlayConfig } from "../../types";

const GEOJSON_KEY = "./police_justice/immigration_offices/immigration_offices_20260626.geojson";
const PMTILES_KEY = "./harm_reduction/dui_crash_points_lt2.pmtiles";
const BASE = DEFAULT_LAYER_ASSET_BASE;

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const bytesOf = (text: string) => new TextEncoder().encode(text).byteLength;

const FC = JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121.5, 25] }, properties: { name: "x" } }] });
const GEO_SHA = sha(FC);

function entry(kind: "geojson" | "pmtiles", path: string, legacyUrl: string, content = FC, extra: Record<string, unknown> = {}) {
  const id = kind === "geojson" ? "immigration_offices" : "dui_crash_points";
  return {
    dataset_id: id,
    kind, path, sha256: sha(content), bytes: bytesOf(content), rows: 1,
    content_type: kind === "geojson" ? "application/geo+json" : "application/vnd.pmtiles",
    pmtiles: kind === "pmtiles" ? { source_layer: "dui_crash_points", minzoom: 5, maxzoom: 12 } : null,
    layers: [kind === "geojson" ? "immigrationOffice" : "harmReductionDuiCrashes"],
    legacy_url: legacyUrl,
    release: { seq: 1, released_at: "2026-12-12T03:00:00Z", data_as_of: "2026-12-06", change: { rows_before: 1, rows_after: 1, added: 0, removed: 0, modified: 0 }, approval: "owner", rolled_back_from: null },
    previous: null,
    source: { label: "測試來源", url: "https://data.gov.tw/dataset/1" },
    ...extra,
  };
}

/** 分片文字（entries 的 key 是成品 id）。 */
function indexText(entries: Record<string, unknown>, schema = LAYER_ASSET_SCHEMA, shard = "tw") {
  return JSON.stringify({ schema_version: schema, shard, generated_at: "2026-12-12T00:00:00Z", entries });
}

const GEO_PATH = `assets/immigration_offices/${GEO_SHA}.geojson`;
const PM_PATH = `assets/dui_crash_points/${"a".repeat(64)}.pmtiles`;
const DEFAULT_INDEX = indexText({
  immigration_offices: entry("geojson", GEO_PATH, GEOJSON_KEY),
  dui_crash_points: entry("pmtiles", PM_PATH, PMTILES_KEY, "pm"),
});

function rootText(shardText: string, opts: { schema?: string; sha?: string; shards?: Record<string, unknown> } = {}) {
  return JSON.stringify({
    schema_version: opts.schema ?? LAYER_ASSET_SCHEMA,
    generated_at: "2026-12-12T00:00:00Z",
    shards: opts.shards ?? { tw: { path: "shards/tw/s.json", sha256: opts.sha ?? sha(shardText), bytes: bytesOf(shardText), entries: 2 } },
    external: {},
    previous_root: null,
    event: { kind: "publish", dataset_id: "immigration_offices", seq: 1 },
  });
}

/** 根指標＋tw 分片的路由。 */
function tw(shardText: string, opts: Parameters<typeof rootText>[1] = {}): Record<string, string> {
  return { [`${BASE}current.json`]: rootText(shardText, opts), [`${BASE}shards/tw/s.json`]: shardText };
}

function respond(body: string, status = 200): Response {
  return new Response(body, { status });
}

/** URL → body／status 的假 CDN；未登記的 URL 回 404。 */
function stubCdn(routes: Record<string, string | number>) {
  const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const hit = routes[url];
    if (hit === undefined) return respond("not found", 404);
    return typeof hit === "number" ? respond("", hit) : respond(hit);
  });
  vi.stubGlobal("fetch", fetchSpy);
  return fetchSpy;
}

function captureEvents() {
  const events: LoadingEvent[] = [];
  const off = loadingRegistry.subscribeEvents((e) => events.push(e));
  return { events, off };
}

beforeEach(() => {
  resetLayerAssetIndex();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  resetLayerAssetIndex();
  resetOverlayHydration();
});

describe("layerAssetIndex resolver", () => {
  it("遷移清單＝舊 layers/v1 兩筆＋發布線試點兩筆（海洋污染、公路災害）", () => {
    expect([...MIGRATED_ASSET_KEYS].sort()).toEqual(
      [PMTILES_KEY, GEOJSON_KEY, "./marine/marine_pollution_incidents.geojson", "./hazards/highway_disaster_history.pmtiles"].sort(),
    );
  });

  it("索引尚未載入：遷移清單內 → fallback（帶理由）；清單外 → legacy 原樣", () => {
    expect(resolveAssetUrl(GEOJSON_KEY)).toEqual({ url: GEOJSON_KEY, source: "fallback", reason: "索引尚未載入" });
    expect(resolveAssetUrl("./geo/other.geojson")).toEqual({ url: "./geo/other.geojson", source: "legacy" });
    expect(resolveAssetUrlString(PMTILES_KEY)).toBe(PMTILES_KEY);
  });

  it("索引有這筆 → CDN 絕對 URL；索引沒有但在遷移清單 → fallback；不在清單 → legacy", async () => {
    const otherIndex = indexText({ immigration_offices: entry("geojson", GEO_PATH, GEOJSON_KEY) });
    stubCdn({ ...tw(otherIndex) });
    const { events, off } = captureEvents();
    await loadLayerAssetIndex();
    off();

    const geo = resolveAssetUrl(GEOJSON_KEY);
    expect(geo.source).toBe("cdn");
    expect(geo.url).toBe(`${BASE}${GEO_PATH}`);
    expect(resolveAssetUrl(PMTILES_KEY)).toEqual({ url: PMTILES_KEY, source: "fallback", reason: "索引缺少此條目" });
    expect(resolveAssetUrl("./geo/x.geojson").source).toBe("legacy");
    expect(events.filter((e) => e.id === LAYER_ASSET_INDEX_TASK_ID).map((e) => e.type)).toEqual(["start", "end"]);
  });

  it("PMTiles 走 CDN 時回傳 base + entry.path", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX) });
    await loadLayerAssetIndex();
    expect(resolveAssetUrlString(PMTILES_KEY)).toBe(`${BASE}${PM_PATH}`);
  });

  const failureCases: Array<[string, () => void, RegExp]> = [
    ["根指標 404", () => stubCdn({}), /404/],
    ["分片 404（分片缺漏）", () => stubCdn({ [`${BASE}current.json`]: rootText(DEFAULT_INDEX) }), /404/],
    ["根指標沒有 tw 分片", () => stubCdn({ ...tw(DEFAULT_INDEX, { shards: {} }) }), /缺少分片/],
    ["分片 sha 不符", () => stubCdn({ ...tw(DEFAULT_INDEX, { sha: "0".repeat(64) }) }), /SHA-256/],
    ["根指標 schema_version 錯", () => stubCdn({ ...tw(DEFAULT_INDEX, { schema: "pulse-layer-assets-v1" }) }), /schema_version/],
    ["分片 schema_version 錯", () => stubCdn({ ...tw(indexText({ immigration_offices: entry("geojson", GEO_PATH, GEOJSON_KEY) }, "pulse-layer-assets-v1")) }), /schema_version/],
    ["分片名稱與國家不符", () => stubCdn({ ...tw(indexText({}, LAYER_ASSET_SCHEMA, "jp")) }), /分片名稱/],
    ["條目 path 越界", () => stubCdn({ ...tw(indexText({ immigration_offices: entry("geojson", "../../evil.geojson", GEOJSON_KEY) })) }), /離開版本根目錄/],
  ];

  it.each(failureCases)("%s → 以 fail 結束，遷移清單內走 fallback", async (_name, arrange, reason) => {
    arrange();
    const { events, off } = captureEvents();
    await loadLayerAssetIndex();
    off();
    expect(events.filter((e) => e.id === LAYER_ASSET_INDEX_TASK_ID).map((e) => e.type)).toEqual(["start", "fail"]);
    const r = resolveAssetUrl(GEOJSON_KEY);
    expect(r.source).toBe("fallback");
    expect(r.url).toBe(GEOJSON_KEY);
    expect(r.source === "fallback" && r.reason).toMatch(reason);
    expect(resolveAssetUrl("./geo/x.geojson").source).toBe("legacy");
  });

  it("兩次都逾時（各 8 秒）→ 以 fail 結束並 fallback", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    })));
    const { events, off } = captureEvents();
    const done = loadLayerAssetIndex();
    await vi.advanceTimersByTimeAsync(LAYER_ASSET_FETCH_TIMEOUT_MS * 2 + 2);
    await done;
    off();
    expect(events.filter((e) => e.id === LAYER_ASSET_INDEX_TASK_ID).map((e) => e.type)).toEqual(["start", "fail"]);
    const r = resolveAssetUrl(PMTILES_KEY);
    expect(r.source === "fallback" && r.reason).toMatch(/逾時/);
  });

  it("第一次斷線會再抓一次；404 不重試", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(async () => { calls += 1; throw new TypeError("network"); }));
    await expect(fetchLayerAssetIndex(BASE, ["tw"])).rejects.toThrow(/network/);
    expect(calls).toBe(2);
    calls = 0;
    vi.stubGlobal("fetch", vi.fn(async () => { calls += 1; return new Response("", { status: 404 }); }));
    await expect(fetchLayerAssetIndex(BASE, ["tw"])).rejects.toThrow(/404/);
    expect(calls).toBe(1);
  });
});

describe("hydrateOverlayIfNeeded × layerAssetIndex", () => {
  const config = {
    id: "immigrationOffice",
    sourceId: "immigration-office-test",
    sourceUrl: GEOJSON_KEY,
    layers: [],
  } as unknown as OverlayConfig;

  function mockMap() {
    const setData = vi.fn();
    return { setData, map: { getSource: () => ({ setData }) } as never };
  }

  it("下載失敗（404）→ loadingRegistry 以 fail 結束，且可重試", async () => {
    const fetchSpy = stubCdn({});
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, config);
    off();
    const mine = events.filter((e) => e.id === `overlay-hydrate:${config.sourceId}`);
    expect(mine.map((e) => e.type)).toEqual(["start", "fail"]);
    expect(setData).not.toHaveBeenCalled();
    await hydrateOverlayIfNeeded(map, config);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("索引未載入（fallback）→ 抓舊相對路徑，標籤提示顯示部署時版本", async () => {
    const fetchSpy = stubCdn({ [GEOJSON_KEY]: FC });
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, config);
    off();
    expect(fetchSpy).toHaveBeenCalledWith(GEOJSON_KEY);
    expect(setData).toHaveBeenCalledTimes(1);
    const mine = events.filter((e) => e.id === `overlay-hydrate:${config.sourceId}`);
    expect(mine.map((e) => e.type)).toEqual(["start", "end"]);
    expect(mine.map((e) => e.label.includes("顯示部署時版本"))).toEqual([true, true]);
  });

  it("索引未載入且部署時版本也抓不到 → 失敗訊息不可寫「顯示部署時版本」", async () => {
    stubCdn({});
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, config);
    off();
    expect(setData).not.toHaveBeenCalled();
    const fail = events.find((e) => e.id === `overlay-hydrate:${config.sourceId}` && e.type === "fail");
    expect(fail?.label).toBeTruthy();
    expect(fail?.label).not.toContain("顯示部署時版本");
  });

  it("走 CDN：bytes／sha256 相符 → setData；不符 → fail", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX), [`${BASE}${GEO_PATH}`]: FC });
    await loadLayerAssetIndex();
    const ok = mockMap();
    await hydrateOverlayIfNeeded(ok.map, config);
    expect(ok.setData).toHaveBeenCalledTimes(1);

    resetOverlayHydration();
    const tampered = FC.replace('"x"', '"y"');
    stubCdn({ [`${BASE}${GEO_PATH}`]: tampered });
    const bad = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(bad.map, config);
    off();
    expect(bad.setData).not.toHaveBeenCalled();
    expect(events.filter((e) => e.id === `overlay-hydrate:${config.sourceId}`).map((e) => e.type)).toEqual(["start", "fail"]);
  });
});

describe("onLayerAssetIndexReady", () => {
  it("ready 時通知；已 ready 則下一個 microtask 呼叫；取消後不呼叫", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX) });
    const before = vi.fn();
    const cancelled = vi.fn();
    onLayerAssetIndexReady(before);
    onLayerAssetIndexReady(cancelled)();
    await loadLayerAssetIndex();
    expect(before).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
    const after = vi.fn();
    onLayerAssetIndexReady(after);
    expect(after).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(after).toHaveBeenCalledTimes(1);
  });

  it("載入失敗不會通知", async () => {
    stubCdn({});
    const cb = vi.fn();
    onLayerAssetIndexReady(cb);
    await loadLayerAssetIndex();
    await Promise.resolve();
    expect(cb).not.toHaveBeenCalled();
  });
});

describe("swapPmtilesSourceIfMigrated", () => {
  const duiConfig = {
    id: "harmReductionDuiCrashes",
    sourceId: "harm-reduction-dui-crashes",
    sourceUrl: PMTILES_KEY,
    attribution: "警政署",
    pmtiles: { sourceLayer: "dui_crash_points", minzoom: 5, maxzoom: 12 },
    layers: [
      { suffix: "circle", type: "circle", paint: () => ({ "circle-radius": 3 }), filter: ["==", ["get", "accident_class"], "A1"] },
      { suffix: "label", type: "symbol", paint: () => ({}), layout: { visibility: "none" } },
    ],
  } as unknown as OverlayConfig;

  /** 有 style 順序的假 map：getStyle().layers 依加入順序（beforeId 插入）回傳 spec。 */
  function styleMap() {
    const sources = new Map<string, Record<string, unknown>>();
    let layers: Array<Record<string, unknown>> = [
      { id: "basemap-water", type: "fill", source: "composite" },
      { id: "basemap-label", type: "symbol", source: "composite" },
    ];
    const calls: string[] = [];
    const map = {
      getSource: (id: string) => sources.get(id),
      addSource: (id: string, spec: Record<string, unknown>) => { calls.push(`addSource:${id}`); sources.set(id, { ...spec }); },
      removeSource: (id: string) => { calls.push(`removeSource:${id}`); sources.delete(id); },
      getLayer: (id: string) => layers.find((l) => l.id === id),
      addLayer: (spec: Record<string, unknown>, before?: string) => {
        calls.push(`addLayer:${String(spec.id)}${before ? `<${before}` : ""}`);
        const idx = before ? layers.findIndex((l) => l.id === before) : -1;
        if (idx >= 0) layers.splice(idx, 0, spec); else layers.push(spec);
      },
      removeLayer: (id: string) => { calls.push(`removeLayer:${id}`); layers = layers.filter((l) => l.id !== id); },
      getLayoutProperty: () => undefined,
      setLayoutProperty: (id: string, name: string, value: unknown) => {
        const l = layers.find((x) => x.id === id);
        if (l) l.layout = { ...(l.layout as object), [name]: value };
      },
      setPaintProperty: () => {},
      getStyle: () => ({ layers: layers.map((l) => ({ ...l })) }),
    };
    return { map: map as unknown as OverlayStyleMap, sources, calls, layerIds: () => layers.map((l) => l.id) };
  }

  it("fallback 建立的 source 在索引 ready 後換成 CDN，保留 layer 順序、spec 與 beforeId", async () => {
    const m = styleMap();
    addOverlay(m.map, duiConfig, true, {}, undefined);
    const ids = m.layerIds();
    expect(m.sources.get(duiConfig.sourceId)?.url).toBe(PMTILES_KEY);
    const specsBefore = (m.map.getStyle()?.layers ?? []).filter((l) => l.source === duiConfig.sourceId);

    stubCdn({ ...tw(DEFAULT_INDEX) });
    await loadLayerAssetIndex();
    m.calls.length = 0;
    expect(swapPmtilesSourceIfMigrated(m.map, duiConfig)).toBe(true);

    expect(m.sources.get(duiConfig.sourceId)?.url).toBe(`${BASE}${PM_PATH}`);
    expect(m.sources.get(duiConfig.sourceId)?.attribution).toBe("警政署");
    expect(m.layerIds()).toEqual(ids);
    const specsAfter = (m.map.getStyle()?.layers ?? []).filter((l) => l.source === duiConfig.sourceId);
    expect(specsAfter).toEqual(specsBefore);
    expect(m.calls[0]).toMatch(/^removeLayer:/);
    expect(m.calls).toContain(`removeSource:${duiConfig.sourceId}`);

    // 再呼叫一次：已是 CDN → no-op
    m.calls.length = 0;
    expect(swapPmtilesSourceIfMigrated(m.map, duiConfig)).toBe(false);
    expect(m.calls).toEqual([]);
  });

  it("overlay 夾在 style 中間時，以其後第一個非同 source 的 layer 為 beforeId", async () => {
    const m = styleMap();
    // addOverlay 建 source 與 layers 後，把 layers 搬到 basemap-label 之前，模擬 overlay 夾在 style 中間
    addOverlay(m.map, duiConfig, true, {}, undefined);
    for (const id of ["harm-reduction-dui-crashes-circle", "harm-reduction-dui-crashes-label"]) {
      const spec = (m.map.getStyle()?.layers ?? []).find((l) => l.id === id)!;
      m.map.removeLayer(id);
      m.map.addLayer(spec, "basemap-label");
    }
    const ids = m.layerIds();
    expect(ids).toEqual(["basemap-water", "harm-reduction-dui-crashes-circle", "harm-reduction-dui-crashes-label", "basemap-label"]);

    stubCdn({ ...tw(DEFAULT_INDEX) });
    await loadLayerAssetIndex();
    m.calls.length = 0;
    expect(swapPmtilesSourceIfMigrated(m.map, duiConfig)).toBe(true);
    expect(m.calls.filter((c) => c.startsWith("addLayer:"))).toEqual([
      "addLayer:harm-reduction-dui-crashes-circle<basemap-label",
      "addLayer:harm-reduction-dui-crashes-label<basemap-label",
    ]);
    expect(m.layerIds()).toEqual(ids);
  });

  it("索引未 ready、非遷移圖層、非 PMTiles、embed 注入的 source → no-op", async () => {
    const m = styleMap();
    addOverlay(m.map, duiConfig, true, {}, undefined);
    expect(swapPmtilesSourceIfMigrated(m.map, duiConfig)).toBe(false); // 索引未載入

    stubCdn({ ...tw(DEFAULT_INDEX) });
    await loadLayerAssetIndex();

    const legacy = { ...duiConfig, sourceId: "legacy-pm", sourceUrl: "./geo/other.pmtiles" } as OverlayConfig;
    addOverlay(m.map, legacy, true, {}, undefined);
    m.calls.length = 0;
    expect(swapPmtilesSourceIfMigrated(m.map, legacy)).toBe(false);

    const geo = { id: "immigrationOffice", sourceId: "imm", sourceUrl: GEOJSON_KEY, layers: [] } as unknown as OverlayConfig;
    expect(swapPmtilesSourceIfMigrated(m.map, geo)).toBe(false);

    const embedMap = styleMap();
    addOverlay(embedMap.map, duiConfig, true, {}, { pmtilesSource: (c) => ({ type: "vector", url: `pmtiles://${c.sourceUrl}` }) });
    expect(swapPmtilesSourceIfMigrated(embedMap.map, duiConfig)).toBe(false);
    expect(m.calls).toEqual([]);
  });
});

// ─── 統一發布線 v2（SPEC §3、§4、§8）──────────────────────────────────────

const MARINE_PATH_V1 = `assets/marine_pollution_incidents/${"1".repeat(64)}.geojson`;
const MARINE_SHA_V2 = sha(FC);
const MARINE_PATH_V2 = `assets/marine_pollution_incidents/${MARINE_SHA_V2}.geojson`;
const MARINE_V2_RELEASE = {
  seq: 2, released_at: "2026-12-12T03:00:00Z", data_as_of: "2026-12-06",
  change: { rows_before: 1821, rows_after: 1871, added: 52, removed: 2, modified: 7 },
  approval: "owner", rolled_back_from: null,
};
const MARINE_V1_RELEASE = {
  seq: 1, released_at: "2026-12-01T03:00:00Z", data_as_of: "2026-10-11",
  change: { rows_before: 0, rows_after: 1821, added: 1821, removed: 0, modified: 0 },
  approval: "owner", rolled_back_from: null,
};
const MARINE_LEGACY = "./marine/marine_pollution_incidents.geojson";

function marineEntry(over: Record<string, unknown>) {
  return {
    dataset_id: "marine_pollution_incidents", kind: "geojson", path: MARINE_PATH_V2,
    sha256: MARINE_SHA_V2, bytes: bytesOf(FC), rows: 1871, content_type: "application/geo+json",
    pmtiles: null, layers: ["marinePollutionIncidents"], legacy_url: MARINE_LEGACY,
    release: MARINE_V2_RELEASE, previous: null,
    source: { label: "海洋委員會海洋保育署 海洋污染事件", url: "https://data.gov.tw/dataset/157580" },
    ...over,
  };
}

describe("v2 索引：正常、換版、退版", () => {
  it("正常：key 是成品 id；legacy_url 反查；資訊卡文字依 SPEC §4.3", async () => {
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: marineEntry({}) })) });
    await loadLayerAssetIndex();

    // 兩種查法指到同一個條目
    const byId = resolveAsset("marine_pollution_incidents");
    const byLegacy = resolveAssetUrl(MARINE_LEGACY);
    expect(byId.source).toBe("cdn");
    expect(byLegacy.source).toBe("cdn");
    expect(byId.url).toBe(`${BASE}${MARINE_PATH_V2}`);
    expect(byLegacy.url).toBe(byId.url);
    // 換源只看索引的 legacy_url（上面 byLegacy 已驗）；遷移清單只決定索引失敗時是否退回部署版並提示

    const entryOfLayer = getLayerAssetEntry("marinePollutionIncidents");
    expect(entryOfLayer?.asset_id).toBe("marine_pollution_incidents");
    const text = describeLayerRelease(entryOfLayer);
    expect(text).toEqual({
      headline: "第 2 版 · 2026-12-12 更新（資料至 2026-12-06）",
      counts: "1,871 筆　新增 52　刪除 2　修改 7",
      source: { label: "海洋委員會海洋保育署 海洋污染事件", url: "https://data.gov.tw/dataset/157580" },
      rolledBack: false,
    });
  });

  it("有沒座標的列：筆數以正本表為準，註明幾筆上圖、幾筆沒有座標", () => {
    const release = { seq: 1, released_at: null, change: { rows_before: null, rows_after: 1821, added: null, removed: null, modified: null, rows_no_geometry: 62 } };
    expect(describeLayerRelease(marineEntry({ rows: 1759, release }) as never)?.counts)
      .toBe("1,821 筆（1,759 筆有座標上圖，62 筆上游沒有座標）");
    const allMapped = { ...release, change: { ...release.change, rows_no_geometry: 0 } };
    expect(describeLayerRelease(marineEntry({ rows: 1821, release: allMapped }) as never)?.counts).toBe("1,821 筆");
  });

  it("沒有索引資料的圖層：不顯示資料版本區", async () => {
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: marineEntry({}) })) });
    await loadLayerAssetIndex();
    expect(getLayerAssetEntry("someOtherLayer")).toBeNull();
    expect(describeLayerRelease(getLayerAssetEntry("someOtherLayer"))).toBeNull();
    // 條目沒有 release 區塊 → 也不顯示
    expect(describeLayerRelease(marineEntry({ release: null }) as never)).toBeNull();
  });

  it("換版：重新載入後同一個 legacy_url 指到新路徑，舊版 URL 不再被使用", async () => {
    const v1 = marineEntry({ path: MARINE_PATH_V1, sha256: "1".repeat(64), rows: 1821, release: MARINE_V1_RELEASE });
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: v1 })) });
    await loadLayerAssetIndex();
    expect(resolveAssetUrl(MARINE_LEGACY).url).toBe(`${BASE}${MARINE_PATH_V1}`);
    expect(describeLayerRelease(getLayerAssetEntry("marinePollutionIncidents"))?.headline).toContain("第 1 版");

    resetLayerAssetIndex(); // 重新整理頁面
    const v2 = marineEntry({ previous: { seq: 1, path: MARINE_PATH_V1, sha256: "1".repeat(64), bytes: 10, rows: 1821 } });
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: v2 })) });
    await loadLayerAssetIndex();
    expect(resolveAssetUrl(MARINE_LEGACY).url).toBe(`${BASE}${MARINE_PATH_V2}`);
    expect(describeLayerRelease(getLayerAssetEntry("marinePollutionIncidents"))?.headline).toContain("第 2 版");
  });

  it("退版：條目對調為上一版並帶 rolled_back_from → 顯示「已從第 2 版退回」，URL 是上一版", async () => {
    const rolled = marineEntry({
      path: MARINE_PATH_V1, sha256: "1".repeat(64), rows: 1821,
      release: { ...MARINE_V1_RELEASE, rolled_back_from: 2 },
      previous: { seq: 2, path: MARINE_PATH_V2, sha256: MARINE_SHA_V2, bytes: bytesOf(FC), rows: 1871 },
    });
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: rolled })) });
    await loadLayerAssetIndex();
    expect(resolveAssetUrl(MARINE_LEGACY).url).toBe(`${BASE}${MARINE_PATH_V1}`);
    const text = describeLayerRelease(getLayerAssetEntry("marinePollutionIncidents"));
    expect(text?.headline).toBe("第 1 版 · 已從第 2 版退回");
    expect(text?.rolledBack).toBe(true);
  });

  it("多個成品：主要成品（id 無 __ 後綴）優先給資訊卡", async () => {
    stubCdn({ ...tw(indexText({
      marine_pollution_incidents__points: marineEntry({ legacy_url: null, release: { ...MARINE_V2_RELEASE, seq: 9 } }),
      marine_pollution_incidents: marineEntry({}),
    })) });
    await loadLayerAssetIndex();
    expect(getLayerAssetEntry("marinePollutionIncidents")?.asset_id).toBe("marine_pollution_incidents");
  });
});

describe("v2 索引：分片", () => {
  it("成品 id 或 legacy_url 在分片之間重複 → 整份拒收", () => {
    const shard = (name: string, entries: Record<string, unknown>) => ({ schema_version: LAYER_ASSET_SCHEMA, shard: name, generated_at: "x", entries }) as never;
    const e = marineEntry({}) as never;
    expect(() => mergeShards({ tw: shard("tw", { a: e }), jp: shard("jp", { a: e }) }, "x")).toThrow(/成品 id 重複/);
    expect(() => mergeShards({ tw: shard("tw", { a: e }), jp: shard("jp", { b: e }) }, "x")).toThrow(/legacy_url 重複/);
  });

  it("依國家讀分片：預設只讀 tw；需要時再讀其他國家，已讀的不重抓", async () => {
    const jpShard = indexText({ jp_entry: marineEntry({ dataset_id: "jp_entry", layers: ["jpLayer"], legacy_url: null }) }, LAYER_ASSET_SCHEMA, "jp");
    const twShard = indexText({ marine_pollution_incidents: marineEntry({}) });
    const root = JSON.stringify({
      schema_version: LAYER_ASSET_SCHEMA, generated_at: "x",
      shards: {
        tw: { path: "shards/tw/s.json", sha256: sha(twShard), bytes: bytesOf(twShard), entries: 1 },
        jp: { path: "shards/jp/s.json", sha256: sha(jpShard), bytes: bytesOf(jpShard), entries: 1 },
      },
    });
    const fetchSpy = stubCdn({ [`${BASE}current.json`]: root, [`${BASE}shards/tw/s.json`]: twShard, [`${BASE}shards/jp/s.json`]: jpShard });
    await loadLayerAssetIndex();
    expect(resolveAsset("jp_entry").source).toBe("error");
    expect(fetchSpy.mock.calls.map(([u]) => String(u))).toEqual([`${BASE}current.json`, `${BASE}shards/tw/s.json`]);

    await loadLayerAssetShard("jp");
    expect(resolveAsset("jp_entry").source).toBe("cdn");
    expect(getLayerAssetEntry("jpLayer")?.asset_id).toBe("jp_entry");
    await loadLayerAssetShard("jp");
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("fetchLayerAssetIndex 帶國家清單：缺的分片 → 拋錯", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX) });
    await expect(fetchLayerAssetIndex(BASE, ["tw", "kr"])).rejects.toThrow(/缺少分片：kr/);
  });
});

describe("v2 讀取失敗行為（SPEC §4.2）", () => {
  const indexOnlyConfig = {
    id: "marinePollutionIncidents",
    sourceId: "marine-pollution-test",
    sourceUrl: "asset:marine_pollution_incidents",
    layers: [],
  } as unknown as OverlayConfig;

  function mockMap() {
    const setData = vi.fn();
    return { setData, map: { getSource: () => ({ setData }) } as never };
  }

  it("已遷移圖層、索引讀不到 → 退回部署時版本並回報警告狀態；資料照樣畫", async () => {
    stubCdn({ [GEOJSON_KEY]: FC }); // 根指標 404
    await loadLayerAssetIndex();
    const cfg = { id: "immigrationOffice", sourceId: "imm-fb", sourceUrl: GEOJSON_KEY, layers: [] } as unknown as OverlayConfig;
    const { map, setData } = mockMap();
    await hydrateOverlayIfNeeded(map, cfg);
    expect(setData).toHaveBeenCalledTimes(1);
    expect(getLayerAssetStatus("immigrationOffice")).toEqual({ kind: "fallback", message: ASSET_MESSAGE.deployFallback });
  });

  it("只靠索引的圖層、索引讀不到 → 不畫空圖：失敗結束、不 setData、狀態是錯誤訊息", async () => {
    stubCdn({});
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, indexOnlyConfig);
    off();
    expect(setData).not.toHaveBeenCalled();
    const mine = events.filter((e) => e.id === "overlay-asset:marine-pollution-test");
    expect(mine.map((e) => e.type)).toEqual(["start", "fail"]);
    expect(mine[0]?.label).toContain(ASSET_MESSAGE.indexFailed);
    expect(getLayerAssetStatus("marinePollutionIncidents")).toEqual({ kind: "error", code: "index", message: ASSET_MESSAGE.indexFailed });
    // hydrated 已清，可重試
    const again = mockMap();
    await hydrateOverlayIfNeeded(again.map, indexOnlyConfig);
    expect(again.setData).not.toHaveBeenCalled();
  });

  it("只靠索引的圖層、索引讀到了但沒有這一筆 → 「索引缺少此圖層」", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX) });
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, indexOnlyConfig);
    off();
    expect(setData).not.toHaveBeenCalled();
    expect(events.filter((e) => e.id === "overlay-asset:marine-pollution-test").map((e) => e.type)).toEqual(["start", "fail"]);
    expect(resolveAsset("marine_pollution_incidents")).toMatchObject({ source: "error", code: "missing", message: ASSET_MESSAGE.entryMissing });
    expect(getLayerAssetStatus("marinePollutionIncidents")).toMatchObject({ kind: "error", message: ASSET_MESSAGE.entryMissing });
  });

  it("只靠索引的圖層、成品 sha 不符 → 「資料檔驗證失敗」，不 setData", async () => {
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: marineEntry({}) })), [`${BASE}${MARINE_PATH_V2}`]: FC.replace('"x"', '"y"') });
    const { map, setData } = mockMap();
    const { events, off } = captureEvents();
    await hydrateOverlayIfNeeded(map, indexOnlyConfig);
    off();
    expect(setData).not.toHaveBeenCalled();
    expect(events.filter((e) => e.id === `overlay-hydrate:${indexOnlyConfig.sourceId}`).map((e) => e.type)).toEqual(["start", "fail"]);
    expect(getLayerAssetStatus("marinePollutionIncidents")).toMatchObject({ kind: "error", code: "verify" });
    expect((getLayerAssetStatus("marinePollutionIncidents") as { message: string }).message).toContain(ASSET_MESSAGE.verifyFailed);
  });

  it("只靠索引的圖層、索引正常 → 等索引載完後畫出資料，狀態清空", async () => {
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: marineEntry({}) })), [`${BASE}${MARINE_PATH_V2}`]: FC });
    const { map, setData } = mockMap();
    await hydrateOverlayIfNeeded(map, indexOnlyConfig);
    expect(setData).toHaveBeenCalledTimes(1);
    expect(getLayerAssetStatus("marinePollutionIncidents")).toBeNull();
  });

  it("索引失敗後 resolveAsset 是 error（不是空 URL 的 legacy）", async () => {
    stubCdn({});
    await loadLayerAssetIndex();
    expect(resolveAsset("marine_pollution_incidents")).toMatchObject({ url: "", source: "error", code: "index", message: ASSET_MESSAGE.indexFailed });
  });

  it("只靠索引的 PMTiles：索引失敗 → 不建 source，標失敗；索引未載完 → 不建也不標失敗", async () => {
    const cfg = {
      id: "someIndexOnlyPm", sourceId: "idx-only-pm", sourceUrl: "asset:some_pm",
      pmtiles: { sourceLayer: "x", minzoom: 0, maxzoom: 10 },
      layers: [{ suffix: "circle", type: "circle", paint: () => ({}) }],
    } as unknown as OverlayConfig;
    const sources = new Map<string, unknown>();
    const map = {
      getSource: (id: string) => sources.get(id), addSource: (id: string, spec: unknown) => { sources.set(id, spec); },
      getLayer: () => undefined, addLayer: vi.fn(),
    } as never;
    const { events, off } = captureEvents();
    addOverlay(map, cfg, true, {}, undefined); // 索引尚未載入
    expect(sources.size).toBe(0);
    expect(events).toEqual([]);

    stubCdn({});
    events.length = 0;
    await loadLayerAssetIndex();
    addOverlay(map, cfg, true, {}, undefined);
    off();
    expect(sources.size).toBe(0);
    expect(events.filter((e) => e.id !== LAYER_ASSET_INDEX_TASK_ID).map((e) => e.type)).toEqual(["start", "fail"]);
    expect(getLayerAssetStatus("someIndexOnlyPm")).toMatchObject({ kind: "error" });
  });
});

describe("v2：只靠索引的 PMTiles 在索引載入期間先被跳過（先到的 style.load）", () => {
  const cfg = {
    id: "someIndexOnlyPm", sourceId: "idx-only-pm", sourceUrl: "asset:some_pm",
    pmtiles: { sourceLayer: "x", minzoom: 0, maxzoom: 10 },
    layers: [{ suffix: "circle", type: "circle", paint: () => ({}) }],
  } as unknown as OverlayConfig;

  function fakeMap() {
    const sources = new Map<string, Record<string, unknown>>();
    const layers: string[] = [];
    const visibility: Record<string, string> = {};
    const map = {
      getSource: (id: string) => sources.get(id),
      addSource: (id: string, spec: Record<string, unknown>) => { sources.set(id, spec); },
      getLayer: (id: string) => (layers.includes(id) ? {} : undefined),
      addLayer: (spec: { id: string }) => { layers.push(spec.id); },
      setLayoutProperty: (id: string, _n: string, v: string) => { visibility[id] = v; },
    } as never;
    return { map, sources, layers, visibility };
  }

  it("先 addOverlay（索引未載入）→ 索引就緒 → 補建 source 與 layer，並套可見性", async () => {
    const m = fakeMap();
    addOverlay(m.map, cfg, true, {}, undefined);
    expect(m.sources.size).toBe(0);
    expect(settleDeferredIndexOnlyOverlays(m.map, () => true)).toBe(0); // 還在等

    stubCdn({ ...tw(indexText({ some_pm: entry("pmtiles", PM_PATH, null as never, "pm") })) });
    await loadLayerAssetIndex();
    expect(settleDeferredIndexOnlyOverlays(m.map, () => true)).toBe(1);
    expect(m.sources.get("idx-only-pm")?.url).toBe(`${BASE}${PM_PATH}`);
    expect(m.layers).toEqual(["idx-only-pm-circle"]);
    expect(m.visibility["idx-only-pm-circle"]).toBe("visible");
    expect(settleDeferredIndexOnlyOverlays(m.map, () => true)).toBe(0); // 已處理，不重複
  });

  it("先 addOverlay → 索引之後才失敗 → onLayerAssetIndexFailed 通知，settle 標失敗，不留空圖", async () => {
    const m = fakeMap();
    addOverlay(m.map, cfg, true, {}, undefined);
    const failed = vi.fn();
    onLayerAssetIndexFailed(failed);
    stubCdn({});
    const { events, off } = captureEvents();
    await loadLayerAssetIndex();
    expect(failed).toHaveBeenCalledTimes(1);
    expect(settleDeferredIndexOnlyOverlays(m.map, () => true)).toBe(1);
    off();
    expect(m.sources.size).toBe(0);
    expect(events.filter((e) => e.id !== LAYER_ASSET_INDEX_TASK_ID).map((e) => e.type)).toEqual(["start", "fail"]);
    expect(getLayerAssetStatus("someIndexOnlyPm")).toMatchObject({ kind: "error", code: "index", message: ASSET_MESSAGE.indexFailed });
  });

  it("索引就緒但沒有這一筆 → settle 標失敗，code 是 missing", async () => {
    const m = fakeMap();
    addOverlay(m.map, cfg, true, {}, undefined);
    stubCdn({ ...tw(DEFAULT_INDEX) });
    await loadLayerAssetIndex();
    expect(settleDeferredIndexOnlyOverlays(m.map, () => true)).toBe(1);
    expect(m.sources.size).toBe(0);
    expect(getLayerAssetStatus("someIndexOnlyPm")).toMatchObject({ kind: "error", code: "missing", message: ASSET_MESSAGE.entryMissing });
  });

  it("onLayerAssetIndexFailed：已失敗則下一個 microtask 呼叫；取消後不呼叫；成功時不呼叫", async () => {
    stubCdn({ ...tw(DEFAULT_INDEX) });
    const never = vi.fn();
    onLayerAssetIndexFailed(never);
    await loadLayerAssetIndex();
    expect(never).not.toHaveBeenCalled();

    resetLayerAssetIndex();
    stubCdn({});
    await loadLayerAssetIndex();
    const late = vi.fn();
    const cancelled = vi.fn();
    onLayerAssetIndexFailed(late);
    onLayerAssetIndexFailed(cancelled)();
    await Promise.resolve();
    expect(late).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
  });
});

describe("v2：條目寬容度與首版顯示", () => {
  it("不認得的成品種類 → 略過該條目，其他條目照常可用（不整份拒收）", async () => {
    stubCdn({ ...tw(indexText({
      marine_pollution_incidents: marineEntry({}),
      cpc_gas_stations: marineEntry({ dataset_id: "cpc_gas_stations", kind: "parquet", layers: [], legacy_url: null }),
    })) });
    await loadLayerAssetIndex();
    expect(resolveAsset("marine_pollution_incidents").source).toBe("cdn");
    expect(resolveAsset("cpc_gas_stations")).toMatchObject({ source: "error", code: "missing" });
  });

  it("缺必要欄位（sha256 不合法）仍整份拒收", async () => {
    stubCdn({ ...tw(indexText({ marine_pollution_incidents: marineEntry({ sha256: "zz" }) })) });
    await loadLayerAssetIndex();
    expect(resolveAsset("marine_pollution_incidents")).toMatchObject({ source: "error", code: "index" });
  });

  it("首版：新增／刪除／修改為 null 時只顯示筆數；released_at 為 null 不當掉", () => {
    const e = marineEntry({ rows: 1971, release: { seq: 1, released_at: "2026-12-10T00:00:00Z", data_as_of: "2026-06-20", change: { rows_before: null, rows_after: 1971, added: null, removed: null, modified: null }, approval: "owner", rolled_back_from: null } });
    expect(describeLayerRelease({ ...e, asset_id: "x" } as never)).toMatchObject({ headline: "第 1 版 · 2026-12-10 更新（資料至 2026-06-20）", counts: "1,971 筆" });
    const noDate = marineEntry({ release: { ...MARINE_V2_RELEASE, released_at: null, data_as_of: null } });
    expect(describeLayerRelease({ ...noDate, asset_id: "x" } as never)?.headline).toBe("第 2 版");
  });
});
