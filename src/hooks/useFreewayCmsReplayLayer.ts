import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { CircleLayer, ExpressionSpecification, GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { fetchFreewayCmsDay, fetchFreewayCmsIndex } from "../data/freewayCmsReplayLoader";
import { freewayCmsReloadToken, setFreewayCmsState, subscribeFreewayCmsReload } from "../data/freewayCmsReplayStore";
import { freewayCmsCurrentSlot, freewayCmsEffectiveDate } from "../data/freewayCmsLongTerm";
import {
  CMS_DOT_STROKE, CMS_KIND, CMS_KIND_COLORS, cmsCell,
  type FreewayCmsDay, type FreewayCmsIndex,
} from "../data/freewayCmsReplayTypes";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { useSideClock } from "../state/sideClock";
import { longTermBarStore, subscribeLongTermSlot } from "../state/longTermBarStore";
import { useMapReadyTick } from "./useMapReadyTick";

/**
 * 國道看板文字回放（FWY-5）：每塊看板一個點，依「當下顯示的訊息類別」上色（站主 2026-12-03 甲案）；點了才看文字。
 *
 * - 幾何：當天日檔的 boards（當天靜態檔座標，排除的看板不畫、不補座標），`promoteId` 為 `id`。
 * - 染色：feature-state `k`（類別代碼，見 CMS_KIND），時段換了才寫差異；時間不進 React deps。
 * - 日期＝時間條選的那天（或帶頭層的那天）；時刻＝當天時刻。兩者都用 store 訂閱。
 * - 全國視角：「路況與施工」另畫一層、畫在最上面且較大，才不會被六成的宣導點蓋掉（比照國道車速回放的塞車層）。
 * - 缺值四種（空白、故障、快照沒有這塊、沒有快照）各自的灰色或空心，不畫成任何一類。
 */

const SRC = "freeway-cms-boards";
/** 國道車速回放的線（useFreewayGantryReplayLayer），只用來判斷要不要把看板層移到上面 */
const GANTRY_LINE_LAYER = "freeway-gantry-line";
const LAYER_DOT = "freeway-cms-dot";
const LAYER_EVENT = "freeway-cms-event";
export const FREEWAY_CMS_HIT_LAYERS = [LAYER_EVENT, LAYER_DOT] as const;
const ALL_LAYERS = [LAYER_DOT, LAYER_EVENT];

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const K: ExpressionSpecification = ["coalesce", ["feature-state", "k"], CMS_KIND.noSnapshot] as unknown as ExpressionSpecification;
const HOLLOW = ["match", K, [CMS_KIND.abnormal, CMS_KIND.absent, CMS_KIND.noSnapshot], true, false] as unknown as ExpressionSpecification;

const COLOR_EXPR = [
  "match", K,
  CMS_KIND.event, CMS_KIND_COLORS.event,
  CMS_KIND.travelTime, CMS_KIND_COLORS.travelTime,
  CMS_KIND.notice, CMS_KIND_COLORS.notice,
  CMS_KIND.other, CMS_KIND_COLORS.other,
  CMS_KIND.blank, CMS_KIND_COLORS.blank,
  CMS_KIND.abnormal, CMS_KIND_COLORS.abnormal,
  CMS_KIND.absent, CMS_KIND_COLORS.absent,
  CMS_KIND_COLORS.noSnapshot,
] as unknown as ExpressionSpecification;

/** 半徑：宣導與空白較小（占多數，看得見但不搶） */
function radius(size: number): ExpressionSpecification {
  const f = ["match", K, [CMS_KIND.notice, CMS_KIND.blank], 0.75, 1] as unknown as ExpressionSpecification;
  return ["interpolate", ["linear"], ["zoom"],
    6, ["*", 2.2 * size, f], 9, ["*", 3.2 * size, f], 12, ["*", 5 * size, f], 15, ["*", 7.5 * size, f],
  ] as unknown as ExpressionSpecification;
}
/** 只有路況與施工畫出來；其他類別半徑 0，透明的大圈才不會搶走點擊 */
function eventRadius(size: number): ExpressionSpecification {
  const r = (v: number) => ["case", ["==", K, CMS_KIND.event], v * size, 0];
  return ["interpolate", ["linear"], ["zoom"], 6, r(2.4), 9, r(3.6), 12, r(6), 15, r(8.5)] as unknown as ExpressionSpecification;
}
function dotOpacity(opacity: number): ExpressionSpecification {
  return ["case", HOLLOW, 0, ["==", K, CMS_KIND.notice], 0.7 * opacity, opacity] as unknown as ExpressionSpecification;
}
function strokeColor(): ExpressionSpecification {
  return ["case", HOLLOW, COLOR_EXPR, CMS_DOT_STROKE] as unknown as ExpressionSpecification;
}
function strokeWidth(): ExpressionSpecification {
  return ["case", HOLLOW, 1.4, 0.6] as unknown as ExpressionSpecification;
}

export interface FreewayCmsReplayOptions {
  opacity: number;
  size: number;
}

export function useFreewayCmsReplayLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opts: FreewayCmsReplayOptions,
) {
  const mapTick = useMapReadyTick(mapRef, visible);
  const isMain = useSideClock().side === "left";
  const reloadToken = useSyncExternalStore(subscribeFreewayCmsReload, freewayCmsReloadToken, freewayCmsReloadToken);

  const indexRef = useRef<FreewayCmsIndex | null>(null);
  const dayRef = useRef<FreewayCmsDay | null>(null);
  const wantDateRef = useRef("");
  const appliedRef = useRef<Map<string, number>>(new Map());
  const lastKeyRef = useRef("");
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const ensureLayers = useCallback((map: MapboxMap) => {
    if (!map.getSource(SRC)) map.addSource(SRC, { type: "geojson", data: EMPTY, promoteId: "id" });
    const o = optsRef.current;
    if (!map.getLayer(LAYER_DOT)) {
      map.addLayer({
        id: LAYER_DOT, type: "circle", source: SRC,
        paint: {
          "circle-color": COLOR_EXPR, "circle-radius": radius(o.size), "circle-opacity": dotOpacity(o.opacity),
          "circle-stroke-color": strokeColor(), "circle-stroke-width": strokeWidth(), "circle-stroke-opacity": o.opacity,
        },
      } as unknown as CircleLayer);
    }
    if (!map.getLayer(LAYER_EVENT)) {
      map.addLayer({
        id: LAYER_EVENT, type: "circle", source: SRC,
        paint: {
          "circle-color": CMS_KIND_COLORS.event, "circle-radius": eventRadius(o.size),
          "circle-opacity": ["case", ["==", K, CMS_KIND.event], o.opacity, 0],
          "circle-stroke-color": CMS_DOT_STROKE, "circle-stroke-width": ["case", ["==", K, CMS_KIND.event], 0.8, 0],
          "circle-stroke-opacity": o.opacity,
        },
      } as unknown as CircleLayer);
    }
    return !!map.getLayer(LAYER_DOT);
  }, []);

  /** 把當下時段每塊看板的類別寫進 feature-state（只寫差異） */
  const flush = useCallback((map: MapboxMap, force: boolean) => {
    const day = dayRef.current;
    if (!day || !map.getSource(SRC)) return;
    const slot = freewayCmsCurrentSlot(day);
    const key = `${day.date}|${slot}`;
    if (!force && key === lastKeyRef.current) return;
    lastKeyRef.current = key;
    const ap = appliedRef.current;
    const boards = day.file.boards;
    for (let b = 0; b < boards.length; b++) {
      const id = boards[b]!.id;
      const k = cmsCell(day, b, slot).code;
      if (ap.get(id) === k) continue;
      map.setFeatureState({ source: SRC, id }, { k });
      ap.set(id, k);
    }
  }, []);

  const applyGeometry = useCallback((map: MapboxMap) => {
    const src = map.getSource(SRC) as GeoJSONSource | undefined;
    if (!src) return;
    const day = dayRef.current;
    appliedRef.current = new Map();
    lastKeyRef.current = "";
    if (!day) { src.setData(EMPTY); return; }
    src.setData({
      type: "FeatureCollection",
      features: day.file.boards.map((b) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [b.lon, b.lat] },
        properties: { id: b.id, road: b.road, dir: b.dir, mile: b.mile, sec_start: b.sec_start ?? "", sec_end: b.sec_end ?? "" },
      })),
    });
    keepLoadingUntilMapIdle(map, `freewayCms-render:${day.date}`, "國道看板繪製中", SRC);
  }, []);

  const loadDate = useCallback((date: string) => {
    wantDateRef.current = date;
    const index = indexRef.current;
    if (!index || !date) return;
    // 換日：先丟掉上一天的資料與幾何（否則載入期間／失敗後會拿 B 日時刻去染 A 日的看板）
    if (dayRef.current && dayRef.current.date !== date) {
      dayRef.current = null;
      const map = mapRef.current;
      if (map) applyGeometry(map);
    }
    const p = fetchFreewayCmsDay(index, date);
    if (!p) {
      dayRef.current = null;
      if (isMain) setFreewayCmsState({ status: { state: "noData", date }, day: null });
      const map = mapRef.current;
      if (map) applyGeometry(map);
      return;
    }
    if (isMain) setFreewayCmsState({ status: { state: "loading", date } });
    p.then((day) => {
      if (wantDateRef.current !== date) return;
      dayRef.current = day;
      if (isMain) setFreewayCmsState({ status: { state: "ready", date }, day });
      const map = mapRef.current;
      if (map && visibleRef.current && ensureLayers(map)) {
        applyGeometry(map);
        flush(map, true);
      }
    }).catch((err: unknown) => {
      if (wantDateRef.current !== date) return;
      console.warn("[FreewayCmsReplay] day load failed", err);
      dayRef.current = null;
      if (isMain) setFreewayCmsState({ status: { state: "error", message: err instanceof Error ? err.message : String(err) }, day: null });
      const map = mapRef.current;
      if (map) applyGeometry(map);
    });
  }, [applyGeometry, ensureLayers, flush, isMain, mapRef]);

  // ── 開圖層：index → 訂閱時間條選的日期 ──
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;
    fetchFreewayCmsIndex()
      .then((index) => {
        if (cancelled) return;
        indexRef.current = index;
        if (isMain) setFreewayCmsState({ index });
        const map = mapRef.current;
        if (map) ensureLayers(map);
        const sync = () => {
          const d = freewayCmsEffectiveDate(longTermBarStore.getSnapshot(), index);
          if (d && d !== wantDateRef.current) loadDate(d);
        };
        wantDateRef.current = "";
        sync();
        unsub = longTermBarStore.subscribe(sync);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn("[FreewayCmsReplay] index load failed", err);
        if (isMain) setFreewayCmsState({ status: { state: "error", message: err instanceof Error ? err.message : String(err) } });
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
    for (const id of ALL_LAYERS) map.setLayoutProperty(id, "visibility", "visible");
    if (dayRef.current) {
      applyGeometry(map);
      flush(map, true);
    }
    // 國道車速回放的線比看板層晚加時會蓋住看板點：車速線一出現就把看板層移到它上面（每次加入只移一次）
    let raised = false;
    const onStyle = () => {
      const has = !!map.getLayer(GANTRY_LINE_LAYER);
      if (has && !raised) { raised = true; for (const id of ALL_LAYERS) if (map.getLayer(id)) map.moveLayer(id); }
      else if (!has) raised = false;
    };
    onStyle();
    map.on("styledata", onStyle);
    const unsubSlot = subscribeLongTermSlot(() => { const m = mapRef.current; if (m) flush(m, false); });
    return () => { map.off("styledata", onStyle); unsubSlot(); };
  }, [visible, applyGeometry, ensureLayers, flush, mapRef, mapTick]);

  // ── 換底圖（map.setStyle）會清掉自建 source／layer：style.load 後重建，並重套幾何、feature-state、可見性 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible) return;
    const rebuild = () => {
      if (!ensureLayers(map)) return;
      for (const id of ALL_LAYERS) map.setLayoutProperty(id, "visibility", "visible");
      lastKeyRef.current = "";
      appliedRef.current = new Map();
      if (dayRef.current) {
        applyGeometry(map);
        flush(map, true);
      }
    };
    map.on("style.load", rebuild);
    return () => { map.off("style.load", rebuild); };
  }, [visible, applyGeometry, ensureLayers, flush, mapRef, mapTick]);

  // ── 透明度、大小 ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !map.getLayer(LAYER_DOT)) return;
    map.setPaintProperty(LAYER_DOT, "circle-radius", radius(opts.size));
    map.setPaintProperty(LAYER_DOT, "circle-opacity", dotOpacity(opts.opacity));
    map.setPaintProperty(LAYER_DOT, "circle-stroke-opacity", opts.opacity);
    map.setPaintProperty(LAYER_EVENT, "circle-radius", eventRadius(opts.size));
    map.setPaintProperty(LAYER_EVENT, "circle-opacity", ["case", ["==", K, CMS_KIND.event], opts.opacity, 0] as unknown as ExpressionSpecification);
    map.setPaintProperty(LAYER_EVENT, "circle-stroke-opacity", opts.opacity);
  }, [visible, opts.opacity, opts.size, mapRef, mapTick]);
}
