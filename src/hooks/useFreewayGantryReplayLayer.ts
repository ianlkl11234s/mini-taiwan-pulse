import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { CircleLayer, ExpressionSpecification, GeoJSONSource, LineLayer, Map as MapboxMap } from "mapbox-gl";
import { fetchFreewayGantryDay, fetchFreewayGantryIndex, fetchFreewayGantryNetwork } from "../data/freewayGantryReplayLoader";
import { freewayGantryReloadToken, setFreewayGantryState, subscribeFreewayGantryReload } from "../data/freewayGantryReplayStore";
import { freewayGantryCurrentSlot, freewayGantryEffectiveDate } from "../data/freewayGantryLongTerm";
import {
  FREEWAY_GANTRY_DEFAULT_KINDS, FREEWAY_GANTRY_JAM_KMH, FREEWAY_GANTRY_LOW_VOLUME, FREEWAY_GANTRY_NODATA_COLOR,
  FREEWAY_GANTRY_SPEED_BREAKS, FREEWAY_GANTRY_SPEED_COLORS, FREEWAY_GANTRY_VOLUME_COLOR,
  freewayGantryPairInfo, readGantryVolume, readPairVolume, readSpeed,
  type FreewayGantryDay, type FreewayGantryIndex, type FreewayGantryMode, type FreewayGantryVehicle,
} from "../data/freewayGantryReplayTypes";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { useSideClock } from "../state/sideClock";
import { longTermBarStore, subscribeLongTermSlot } from "../state/longTermBarStore";
import { useMapReadyTick } from "./useMapReadyTick";

/**
 * 國道車速回放（FWY-1）：ETC 門架間 5 分鐘車速，跟長期時間條（STANDARD.md §5「可展開成當天」），不讀 timeStore。
 *
 * - 幾何：路網 GeoJSON 一次載入（門架對線形、門架點），`promoteId` 分別是 `pair`／`gantry`；
 *   每天只把當日 meta `pairs[]` 有的線放進 source（契約 §5：不可把路網檔整包畫出來）。
 * - 染色：Mapbox feature-state（比照 useRoadCongestionLayer），時段換了才寫差異；時間不進 React deps。
 * - 日期＝時間條選的那天（沒選過＝index 最新一天）；時刻＝當天時刻（沒指定＝那天最後一個有資料的格子）。
 *   只載入那天的檔；兩者都用 store 訂閱，不經 React 重繪。
 * - 全國視角：車速 < 60 的段另畫一層加寬、畫在最上面，塞車段才不會被順暢段蓋掉；N／S 兩向用 line-offset 分開。
 */

const SRC_PAIRS = "freeway-gantry-pairs";
const SRC_GANTRIES = "freeway-gantry-gantries";
const LAYER_LINE = "freeway-gantry-line";
const LAYER_JAM = "freeway-gantry-jam";
const LAYER_HIT = "freeway-gantry-hit";
const LAYER_GANTRY = "freeway-gantry-volume";
export const FREEWAY_GANTRY_HIT_LAYERS = [LAYER_HIT, LAYER_GANTRY] as const;
const ALL_LAYERS = [LAYER_LINE, LAYER_JAM, LAYER_HIT, LAYER_GANTRY];

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

/** feature-state `s`：車速（缺值 -1）；`lv`：車數（缺值 -1） */
const S: ExpressionSpecification = ["coalesce", ["feature-state", "s"], -1] as unknown as ExpressionSpecification;
const LV: ExpressionSpecification = ["coalesce", ["feature-state", "lv"], -1] as unknown as ExpressionSpecification;

const COLOR_EXPR = [
  "step", S,
  FREEWAY_GANTRY_NODATA_COLOR,
  0, FREEWAY_GANTRY_SPEED_COLORS[0],
  ...FREEWAY_GANTRY_SPEED_BREAKS.flatMap((b, i) => [b, FREEWAY_GANTRY_SPEED_COLORS[i + 1]]),
] as unknown as ExpressionSpecification;

function lineWidth(width: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], 6, 1.2 * width, 9, 2 * width, 12, 3 * width, 15, 5 * width] as unknown as ExpressionSpecification;
}
function jamWidth(width: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], 6, 3 * width, 9, 3.6 * width, 12, 4 * width, 15, 6 * width] as unknown as ExpressionSpecification;
}
/** 沿行車方向往右偏（台灣靠右行駛），N／S 兩線分開 */
const OFFSET: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 6, 0.6, 10, 2, 14, 4] as unknown as ExpressionSpecification;

/** 主線透明度：缺車速淡、車數 < 3 半透明（深夜少車的格車速可信度低） */
function lineOpacity(opacity: number): ExpressionSpecification {
  return ["case",
    ["<", S, 0], 0.35 * opacity,
    ["all", [">=", LV, 0], ["<", LV, FREEWAY_GANTRY_LOW_VOLUME]], 0.5 * opacity,
    opacity,
  ] as unknown as ExpressionSpecification;
}
function jamOpacity(opacity: number): ExpressionSpecification {
  return ["case",
    ["all", [">=", S, 0], ["<", S, FREEWAY_GANTRY_JAM_KMH], [">=", LV, FREEWAY_GANTRY_LOW_VOLUME]], opacity,
    0,
  ] as unknown as ExpressionSpecification;
}
/** 門架車流量圓：面積 ∝ 5 分鐘車數（全部車種尖峰約 300～600 輛；大型車只有幾十輛，另給最小半徑） */
function gantryRadius(scale: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"],
    6, ["max", 1.5, ["*", 0.3 * scale, ["sqrt", ["max", LV, 0]]]],
    12, ["max", 2.5, ["*", 0.9 * scale, ["sqrt", ["max", LV, 0]]]],
  ] as unknown as ExpressionSpecification;
}

export interface FreewayGantryReplayOptions {
  opacity: number;
  width: number;
  mode: FreewayGantryMode;
  vehicle: FreewayGantryVehicle;
  showCross: boolean;
}

export function useFreewayGantryReplayLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opts: FreewayGantryReplayOptions,
) {
  const mapTick = useMapReadyTick(mapRef, visible);
  // 左右比較時只有左側（主地圖）寫 store；時間兩側共用長期時間條
  const isMain = useSideClock().side === "left";
  const reloadToken = useSyncExternalStore(subscribeFreewayGantryReload, freewayGantryReloadToken, freewayGantryReloadToken);

  const indexRef = useRef<FreewayGantryIndex | null>(null);
  const networkRef = useRef<{ pairs: GeoJSON.FeatureCollection; gantries: GeoJSON.FeatureCollection } | null>(null);
  const dayRef = useRef<FreewayGantryDay | null>(null);
  const wantDateRef = useRef("");
  const appliedRef = useRef<{ pairs: Map<string, string>; gantries: Map<string, number> }>({ pairs: new Map(), gantries: new Map() });
  const lastKeyRef = useRef("");
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const ensureLayers = useCallback((map: MapboxMap) => {
    if (!map.getSource(SRC_PAIRS)) map.addSource(SRC_PAIRS, { type: "geojson", data: EMPTY, promoteId: "pair" });
    if (!map.getSource(SRC_GANTRIES)) map.addSource(SRC_GANTRIES, { type: "geojson", data: EMPTY, promoteId: "gantry" });
    const o = optsRef.current;
    if (!map.getLayer(LAYER_LINE)) {
      map.addLayer({
        id: LAYER_LINE, type: "line", source: SRC_PAIRS,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": COLOR_EXPR, "line-width": lineWidth(o.width), "line-opacity": lineOpacity(o.opacity), "line-offset": OFFSET },
      } as unknown as LineLayer);
    }
    if (!map.getLayer(LAYER_JAM)) {
      map.addLayer({
        id: LAYER_JAM, type: "line", source: SRC_PAIRS,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": COLOR_EXPR, "line-width": jamWidth(o.width), "line-opacity": jamOpacity(o.opacity), "line-offset": OFFSET },
      } as unknown as LineLayer);
    }
    if (!map.getLayer(LAYER_HIT)) {
      map.addLayer({
        id: LAYER_HIT, type: "line", source: SRC_PAIRS,
        paint: { "line-color": "#000000", "line-width": 12, "line-opacity": 0, "line-offset": OFFSET },
      } as unknown as LineLayer);
    }
    if (!map.getLayer(LAYER_GANTRY)) {
      map.addLayer({
        id: LAYER_GANTRY, type: "circle", source: SRC_GANTRIES,
        paint: {
          "circle-color": FREEWAY_GANTRY_VOLUME_COLOR,
          "circle-radius": gantryRadius(o.width),
          "circle-opacity": ["case", [">", LV, 0], 0.45 * o.opacity, 0],
          "circle-stroke-color": FREEWAY_GANTRY_VOLUME_COLOR,
          "circle-stroke-width": ["case", [">", LV, 0], 1, 0],
          "circle-stroke-opacity": o.opacity,
        },
      } as unknown as CircleLayer);
    }
    return !!map.getLayer(LAYER_LINE);
  }, []);

  /** 把當日、當下時段、所選車種的值寫進 feature-state（只寫差異） */
  const flush = useCallback((map: MapboxMap, force: boolean) => {
    const day = dayRef.current;
    if (!day || !map.getSource(SRC_PAIRS)) return;
    const o = optsRef.current;
    const v = Math.max(0, day.vehicles.indexOf(o.vehicle));
    const slot = freewayGantryCurrentSlot(day);
    const key = `${day.date}|${slot}|${v}`;
    if (!force && key === lastKeyRef.current) return;
    lastKeyRef.current = key;
    const ap = appliedRef.current;
    for (let p = 0; p < day.pairs.length; p++) {
      const id = day.pairs[p]!;
      const s = readSpeed(day, p, v, slot) ?? -1;
      const lv = readPairVolume(day, p, v, slot) ?? -1;
      const sig = `${s}|${lv}`;
      if (ap.pairs.get(id) === sig) continue;
      map.setFeatureState({ source: SRC_PAIRS, id }, { s, lv });
      ap.pairs.set(id, sig);
    }
    for (let g = 0; g < day.gantries.length; g++) {
      const id = day.gantries[g]!;
      const lv = readGantryVolume(day, g, v, slot) ?? -1;
      if (ap.gantries.get(id) === lv) continue;
      map.setFeatureState({ source: SRC_GANTRIES, id }, { lv });
      ap.gantries.set(id, lv);
    }
  }, []);

  /** 當日的線：只放 meta.pairs 有的門架對，且依 kind 篩（cross 另由開關） */
  const applyGeometry = useCallback((map: MapboxMap) => {
    const net = networkRef.current;
    const day = dayRef.current;
    const pairsSrc = map.getSource(SRC_PAIRS) as GeoJSONSource | undefined;
    const gantriesSrc = map.getSource(SRC_GANTRIES) as GeoJSONSource | undefined;
    if (!net || !pairsSrc || !gantriesSrc) return;
    if (!day) {
      pairsSrc.setData(EMPTY);
      gantriesSrc.setData(EMPTY);
      appliedRef.current = { pairs: new Map(), gantries: new Map() };
      return;
    }
    const kinds = new Set<string>([...FREEWAY_GANTRY_DEFAULT_KINDS, ...(optsRef.current.showCross ? ["cross"] : [])]);
    pairsSrc.setData({
      type: "FeatureCollection",
      features: net.pairs.features.filter((f) => day.pairIndex.has(String(f.properties?.pair)) && kinds.has(String(f.properties?.kind))),
    });
    gantriesSrc.setData({ type: "FeatureCollection", features: net.gantries.features.filter((f) => day.gantryIndex.has(String(f.properties?.gantry))) });
    appliedRef.current = { pairs: new Map(), gantries: new Map() };
    keepLoadingUntilMapIdle(map, `freewayGantry-render:${day.date}`, "國道車速繪製中", SRC_PAIRS);
  }, []);

  const loadDate = useCallback((date: string) => {
    wantDateRef.current = date;
    const index = indexRef.current;
    if (!index || !date) return;
    const p = fetchFreewayGantryDay(index, date);
    // 換日：先丟掉上一天的資料與幾何（否則載入期間／失敗後會用 B 日時刻畫 A 日的車流）
    if (dayRef.current && dayRef.current.date !== date) {
      dayRef.current = null;
      lastKeyRef.current = "";
      const map = mapRef.current;
      if (map) applyGeometry(map);
    }
    if (!p) {
      dayRef.current = null;
      if (isMain) setFreewayGantryState({ status: { state: "noData", date }, day: null });
      const map = mapRef.current;
      if (map) applyGeometry(map);
      return;
    }
    if (isMain) setFreewayGantryState({ status: { state: "loading", date } });
    p.then((day) => {
      if (wantDateRef.current !== date) return;
      dayRef.current = day;
      if (isMain) setFreewayGantryState({ status: { state: "ready", date }, day });
      const map = mapRef.current;
      if (map && visibleRef.current && ensureLayers(map)) {
        applyGeometry(map);
        flush(map, true);
      }
    }).catch((err: unknown) => {
      if (wantDateRef.current !== date) return;
      console.warn("[FreewayGantryReplay] day load failed", err);
      if (isMain) setFreewayGantryState({ status: { state: "error", message: err instanceof Error ? err.message : String(err), date }, day: null });
    });
  }, [applyGeometry, ensureLayers, flush, isMain, mapRef]);

  // ── 開圖層：index → 路網 → 訂閱時間條選的日期 ──
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;
    fetchFreewayGantryIndex()
      .then(async (index) => {
        const [pairs, gantries] = await Promise.all([
          fetchFreewayGantryNetwork(index.network.pairs.path),
          fetchFreewayGantryNetwork(index.network.gantries.path),
        ]);
        if (cancelled) return;
        indexRef.current = index;
        networkRef.current = { pairs, gantries };
        if (isMain) setFreewayGantryState({ index, pairs: freewayGantryPairInfo(pairs) });
        const map = mapRef.current;
        if (map) ensureLayers(map);
        const sync = () => {
          const d = freewayGantryEffectiveDate(longTermBarStore.getSnapshot(), index);
          if (d && d !== wantDateRef.current) loadDate(d);
        };
        wantDateRef.current = "";
        sync();
        unsub = longTermBarStore.subscribe(sync);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn("[FreewayGantryReplay] index load failed", err);
        if (isMain) setFreewayGantryState({ status: { state: "error", message: err instanceof Error ? err.message : String(err) } });
      });
    return () => { cancelled = true; unsub?.(); };
  }, [visible, ensureLayers, isMain, loadDate, mapRef, mapTick, reloadToken]);

  // ── 可見性＋時段訂閱 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!visible) {
      for (const id of ALL_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      return;
    }
    if (!ensureLayers(map)) return;
    if (dayRef.current) {
      applyGeometry(map);
      flush(map, true);
    }
    // 當天時刻變了（拖動、播放）才寫差異
    return subscribeLongTermSlot(() => { const m = mapRef.current; if (m) flush(m, false); });
  }, [visible, applyGeometry, ensureLayers, flush, mapRef, mapTick]);

  // ── 換底圖（map.setStyle）會清掉自建 source／layer：style.load 後重建，並重套幾何、feature-state、可見性 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible) return;
    const rebuild = () => {
      if (!ensureLayers(map)) return;
      map.setLayoutProperty(LAYER_GANTRY, "visibility", optsRef.current.mode === "volume" ? "visible" : "none");
      lastKeyRef.current = "";
      appliedRef.current = { pairs: new Map(), gantries: new Map() };
      if (dayRef.current) {
        applyGeometry(map);
        flush(map, true);
      }
    };
    map.on("style.load", rebuild);
    return () => { map.off("style.load", rebuild); };
  }, [visible, applyGeometry, ensureLayers, flush, mapRef, mapTick]);

  // ── 顯示方式、車種、透明度、線寬、轉接路段 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer(LAYER_LINE)) return;
    for (const id of ALL_LAYERS) {
      const on = visible && (id !== LAYER_GANTRY || opts.mode === "volume");
      map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    }
    map.setPaintProperty(LAYER_LINE, "line-width", lineWidth(opts.width));
    map.setPaintProperty(LAYER_LINE, "line-opacity", lineOpacity(opts.opacity));
    map.setPaintProperty(LAYER_JAM, "line-width", jamWidth(opts.width));
    map.setPaintProperty(LAYER_JAM, "line-opacity", jamOpacity(opts.opacity));
    map.setPaintProperty(LAYER_GANTRY, "circle-radius", gantryRadius(opts.width));
    map.setPaintProperty(LAYER_GANTRY, "circle-opacity", ["case", [">", LV, 0], 0.45 * opts.opacity, 0] as unknown as ExpressionSpecification);
    map.setPaintProperty(LAYER_GANTRY, "circle-stroke-opacity", opts.opacity);
    if (dayRef.current) flush(map, true);
  }, [visible, opts.mode, opts.vehicle, opts.opacity, opts.width, flush, mapRef, mapTick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !dayRef.current || !map.getSource(SRC_PAIRS)) return;
    applyGeometry(map);
    flush(map, true);
  }, [opts.showCross, visible, applyGeometry, flush, mapRef, mapTick]);
}
