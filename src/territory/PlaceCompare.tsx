/**
 * 兩地並排（比較模式 `places`，站主 2026-12-22 核可版面）：左邊面板先列差最多的項目、再逐類並排；右邊兩張地圖各畫一個鄉鎮的六角格。
 * 整支由 App lazy 載入。入口：工具列「比較」選單、鄉鎮檔案的「和另一個地方比」。
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Map as MapboxMap } from "mapbox-gl";
import { ArrowLeft, ArrowLeftRight, ChevronDown, Ruler } from "lucide-react";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, useFeatureTheme } from "../components/featureInfo/featureTheme";
import { BORDER, COLORS, ELEVATION, FONT_CJK, LIGHT, SURFACE } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { compareStore, useCompareSelector } from "../state/compareStore";
import { usePopoverDismiss } from "../components/toolbar/CompareMenu";
import { PlaceCompareMapView } from "../map/PlaceCompareMapView";
import { alignScale, scaleMatchedZoom, type ScaleSyncableMap } from "../map/compareSync";
import { CardDisclosure } from "./TerritoryCard";
import { HexLegend, NameList, SourceBlock, profilePaintAttr, joinStatus, useProfileCtx, useTownProfiles, useTownRecord, useViewport } from "./TownProfile";
import { NoteBody, NoteButton, useNoteToggle } from "./TownProfileNotes";
import { LEFT_DOCK_X, barTop, dockTop, leftHeight } from "./townProfileLayout";
import { cameraZoom, cellMetersOf, fitZoom, useTownProfileHexLayer, type CameraPadding } from "./townProfileHexLayer";
import { profileOf } from "./townProfileModel";
import { compareSections, filterPlaces, placeOptions, topDiffs, type CompareCell, type CompareRow, type CompareTable, type Place, type PlaceOption, type PlaceSide } from "./placeCompareModel";
import { useTerritory } from "./territoryStore";
import { useTerritoryText } from "./territoryText";
import { useTerritoryModel } from "./useTerritoryAttributes";
import type { TerritoryAttribute } from "./territoryAttributes";
import "../components/compare/compareDivider.css";
import "./territory.css";

type Side = "left" | "right";
type CompareLayer = "pop" | "transit" | "hazard";
const LAYERS: readonly CompareLayer[] = ["pop", "transit", "hazard"];
type Bbox = [number, number, number, number];

/** 左右兩個地方的代表色（面板名次、地圖外框、地名牌共用） */
export const sideColors = (isDark: boolean): Record<Side, string> => (isDark ? { left: COLORS.accent, right: COLORS.statusWarn } : { left: LIGHT.accent, right: LIGHT.statusWarn });
/** 面板寬：畫面的 44%，420–630 px */
export const panelWidth = (vw: number) => Math.round(Math.max(420, Math.min(630, vw * 0.44)));
/** 分隔線：面板右緣到視窗右緣的正中間 */
export const dividerX = (vw: number) => { const l = LEFT_DOCK_X + panelWidth(vw); return Math.round(l + (vw - l) / 2); };

/** 兩張圖的縮放：各自放得下整個鄉鎮；比例尺同步時取較小的那個，兩邊一公里一樣長 */
export function pairZooms(a: { bbox: Bbox; w: number; pad: CameraPadding }, b: { bbox: Bbox; w: number; pad: CameraPadding }, vh: number, locked: boolean): [number, number] {
  const za = cameraZoom(fitZoom(a.bbox, a.w, vh, a.pad)), zb = cameraZoom(fitZoom(b.bbox, b.w, vh, b.pad));
  if (!locked) return [za, zb];
  const lat = (x: Bbox) => (x[1] + x[3]) / 2;
  const left = Math.min(za, scaleMatchedZoom(zb, lat(b.bbox), lat(a.bbox)));
  return [left, scaleMatchedZoom(left, lat(a.bbox), lat(b.bbox))];
}

interface Props { mainMap: MapboxMap; mapRef: RefObject<MapboxMap | null>; styleId: string; styleUrl: string; pureBlack: boolean; isDark: boolean; showBasemapLabels: boolean; captureMode: boolean }

export default function PlaceCompare({ mainMap, mapRef, styleId, styleUrl, pureBlack, isDark, showBasemapLabels, captureMode }: Props) {
  const leftCode = useCompareSelector((s) => s.leftPlace);
  const rightCode = useCompareSelector((s) => s.rightPlace);
  const { state, retry: retryIndex } = useTownProfiles();
  const left = useTownRecord(leftCode), right = useTownRecord(rightCode);
  const retry = () => { retryIndex(); left.retry(); right.retry(); };
  const data = state.status === "ready" ? state.data : null;
  const ctx = useProfileCtx(data);
  const { list } = useTerritoryModel(true);
  const vp = useViewport();
  const [layer, setLayer] = useState<CompareLayer>("pop");
  const paintAttr = useMemo(() => profilePaintAttr(list, layer), [list, layer]);
  const colors = sideColors(isDark);
  const side = useCallback((code: string | null): Place | null => {
    const town = data && profileOf(data, code);
    return town && code && ctx ? { code, town, name: ctx.lang === "en" ? town.en : town.tw } : null;
  }, [data, ctx]);
  const a = useMemo(() => side(leftCode), [side, leftCode]);
  const b = useMemo(() => side(rightCode), [side, rightCode]);
  const fullA = useMemo(() => a && left.town && { ...a, town: left.town }, [a, left.town]);
  const fullB = useMemo(() => b && right.town && { ...b, town: right.town }, [b, right.town]);
  const status = joinStatus(state.status, a ? left.status : "ready", b ? right.status : "ready");
  const mid = dividerX(vp.w);
  const fittingRef = useRef(false);

  return (
    <>
      {a && paintAttr && <HexMap mapRef={mapRef} styleId={styleId} place={a} layer={layer} isDark={isDark} paintAttr={paintAttr} outline={colors.left} />}
      {b && (
        <PlaceCompareMapView mainMap={mainMap} left={mid} styleUrl={styleUrl} pureBlack={pureBlack} isDarkTheme={isDark} showBasemapLabels={showBasemapLabels} fittingRef={fittingRef}>
          {(rightRef) => (
            <>
              {paintAttr && <HexMap mapRef={rightRef} styleId={styleId} place={b} layer={layer} isDark={isDark} paintAttr={paintAttr} outline={colors.right} />}
              {!a && <RightCamera rightRef={rightRef} bbox={b.town.bbox} vw={vp.w} vh={vp.h} fittingRef={fittingRef} />}
              {a && <PairCamera mainMap={mainMap} rightRef={rightRef} a={a.town.bbox} b={b.town.bbox} vw={vp.w} vh={vp.h} fittingRef={fittingRef} />}
            </>
          )}
        </PlaceCompareMapView>
      )}
      {a && !b && <SingleCamera map={mainMap} bbox={a.town.bbox} vw={vp.w} vh={vp.h} />}
      {b && (
        <div className={`compare-divider ${isDark ? "" : "compare-divider--light"}`} style={{ left: mid }}><div className="compare-divider__line" /></div>
      )}
      {!captureMode && createPortal(
        <FeatureThemeProvider palette={isDark ? DARK_FEATURE : LIGHT_FEATURE}>
          <Panel a={a} b={b} fullA={fullA} fullB={fullB} state={status} retry={retry} ctx={ctx} isDark={isDark} vw={vp.w} total={data?._schema.n_towns ?? 0} />
          {(a || b) && <MapBar layer={layer} onLayer={setLayer} paintAttr={paintAttr} isDark={isDark} vw={vp.w} />}
          {([["left", a, LEFT_DOCK_X + panelWidth(vp.w) + 12], ["right", b, mid + 12]] as const).map(([s, place, x]) => place && (
            <div key={s} className={`pc-tag${isDark ? "" : " tp-light"}`} style={{ left: x, bottom: 112, color: colors[s], borderColor: colors[s], background: isDark ? SURFACE.strong : LIGHT.surfacePanel }}>{place.name}</div>
          ))}
        </FeatureThemeProvider>, document.body)}
    </>
  );
}

function HexMap({ mapRef, styleId, place, layer, isDark, paintAttr, outline }: { mapRef: RefObject<MapboxMap | null>; styleId: string; place: Place; layer: CompareLayer; isDark: boolean; paintAttr: TerritoryAttribute; outline: string }) {
  useTownProfileHexLayer(mapRef, styleId, { code: place.code, bbox: place.town.bbox, layer, isDark, paintAttr, padding: null, outline });
  return null;
}

const padsOf = (vw: number) => {
  const dock = LEFT_DOCK_X + panelWidth(vw), mid = dividerX(vw);
  const v = { top: barTop(vw) + 120, bottom: 150 };
  return { left: { ...v, left: dock + 20, right: vw - mid + 20 }, right: { ...v, left: 20, right: 64 }, rightW: vw - mid };
};
const centerOf = (x: Bbox): [number, number] => [(x[0] + x[2]) / 2, (x[1] + x[3]) / 2];

/**
 * easeTo 完成時叫一次 done，回傳取消函式。先 stop 讓前一段動畫送完它的 moveend，再掛監聽，最後起飛：
 * 「減少動態效果」時 easeTo 會當場完成並同步送出 moveend，監聽掛在後面就永遠等不到。
 */
export function easeWithDone(map: Pick<MapboxMap, "stop" | "once" | "off" | "easeTo">, options: Parameters<MapboxMap["easeTo"]>[0], done: () => void): () => void {
  map.stop();
  map.once("moveend", done);
  map.easeTo(options);
  return () => { map.off("moveend", done); };
}

/** 主地圖讓出面板與右圖的位置（結束時還原），之後使用者縮放才會以左邊那塊的中心為準 */
function useMainPadding(map: MapboxMap) {
  useEffect(() => {
    const before = map.getPadding();
    return () => { try { map.setPadding(before); } catch { /* 地圖已銷毀 */ } };
  }, [map]);
}

function SingleCamera({ map, bbox, vw, vh }: { map: MapboxMap; bbox: Bbox; vw: number; vh: number }) {
  useMainPadding(map);
  useEffect(() => {
    const padding = { ...padsOf(vw).left, right: 76 };
    map.easeTo({ center: centerOf(bbox), zoom: cameraZoom(fitZoom(bbox, vw, vh, padding)), padding, bearing: 0, pitch: 0, duration: 900 });
  }, [map, bbox, vw, vh]);
  return null;
}

/** 先選了右邊：只移右圖，期間不帶動還沒選鄉鎮的主地圖 */
function RightCamera({ rightRef, bbox, vw, vh, fittingRef }: { rightRef: RefObject<MapboxMap | null>; bbox: Bbox; vw: number; vh: number; fittingRef: RefObject<boolean> }) {
  useEffect(() => {
    const right = rightRef.current;
    if (!right) return;
    const { right: padding, rightW } = padsOf(vw);
    right.resize();
    fittingRef.current = true;
    const off = easeWithDone(right, { center: centerOf(bbox), zoom: cameraZoom(fitZoom(bbox, rightW, vh, padding)), padding, bearing: 0, pitch: 0, duration: 900 }, () => { fittingRef.current = false; });
    return () => { off(); fittingRef.current = false; };
  }, [rightRef, bbox, vw, vh, fittingRef]);
  return null;
}

/** 兩張圖各自飛到鄉鎮；飛行中暫停比例尺同步（否則互相打斷），到了再對齊一次 */
function PairCamera({ mainMap, rightRef, a, b, vw, vh, fittingRef }: { mainMap: MapboxMap; rightRef: RefObject<MapboxMap | null>; a: Bbox; b: Bbox; vw: number; vh: number; fittingRef: RefObject<boolean> }) {
  const locked = useCompareSelector((s) => s.scaleLocked);
  useMainPadding(mainMap);
  useEffect(() => {
    const right = rightRef.current;
    if (!right) return;
    const pads = padsOf(vw);
    const [za, zb] = pairZooms({ bbox: a, w: vw, pad: pads.left }, { bbox: b, w: pads.rightW, pad: pads.right }, vh, locked);
    right.resize();
    fittingRef.current = true;
    let pending = 2, cancelled = false;
    const done = () => {
      if (cancelled || --pending > 0) return;
      fittingRef.current = false;
      if (compareStore.getSnapshot().scaleLocked) alignScale(mainMap as unknown as ScaleSyncableMap, right as unknown as ScaleSyncableMap);
    };
    const view = { bearing: 0, pitch: 0, duration: 900 };
    const offA = easeWithDone(mainMap, { ...view, center: centerOf(a), zoom: za, padding: pads.left }, done);
    const offB = easeWithDone(right, { ...view, center: centerOf(b), zoom: zb, padding: pads.right }, done);
    return () => { cancelled = true; fittingRef.current = false; offA(); offB(); };
  }, [mainMap, rightRef, a, b, vw, vh, locked, fittingRef]);
  return null;
}

// ── 地圖上的小工具列 ────────────────────────────────────────────────
function MapBar({ layer, onLayer, paintAttr, isDark, vw }: { layer: CompareLayer; onLayer: (l: CompareLayer) => void; paintAttr: TerritoryAttribute | undefined; isDark: boolean; vw: number }) {
  const T = useTerritoryText();
  const { t, formatNumber } = useLocale();
  const locked = useCompareSelector((s) => s.scaleLocked);
  const names: Record<CompareLayer, string> = { pop: T.profileLayerPop, transit: T.profileLayerTransit, hazard: T.profileLayerHazard };
  return (
    <div className={`tp-mapbar pc-mapbar${isDark ? "" : " tp-light"}`} style={{ left: LEFT_DOCK_X + panelWidth(vw) + 12, top: barTop(vw), maxWidth: dividerX(vw) - LEFT_DOCK_X - panelWidth(vw) - 24, background: isDark ? SURFACE.strong : LIGHT.surfacePanel, borderColor: isDark ? BORDER.panel : LIGHT.border, color: isDark ? COLORS.textStrong : LIGHT.textStrong }}>
      <div role="group" aria-label={T.profileLayersAria} className="tp-map-choices">
        {LAYERS.map((l) => <button key={l} type="button" className="territory-btn tp-layer" data-pc={`layer-${l}`} aria-pressed={layer === l} onClick={() => onLayer(l)}>{names[l]}</button>)}
        <button type="button" className="territory-btn tp-layer pc-scale" data-pc="scale" aria-pressed={locked} title={t(locked ? "compare.scaleLockOnHint" : "compare.scaleLockOffHint")} onClick={() => compareStore.setScaleLocked(!locked)}>
          <Ruler size={12} aria-hidden />{t("compare.scaleLock")}
        </button>
      </div>
      {paintAttr && <HexLegend cellMeters={cellMetersOf(layer)} layer={layer} isDark={isDark} T={T} fmt={(n) => formatNumber(n, { maximumFractionDigits: 0 })} paintAttr={paintAttr} />}
      <div className="tp-legend-sub">{t("compare.placesLayersHidden")}</div>
    </div>
  );
}

// ── 選鄉鎮 ─────────────────────────────────────────────────────────
function PlacePicker({ side, place, other, options, color, isDark }: { side: Side; place: Place | null; other: Place | null; options: readonly PlaceOption[]; color: string; isDark: boolean }) {
  const { t } = useLocale();
  const T = useTerritoryText();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  usePopoverDismiss(ref, open, () => setOpen(false));
  const palette = useFeatureTheme();
  // 沒打字時，先列另一邊的相似鄉鎮（最常想比的對象），再列全部
  const similar = useMemo(() => (query || !other ? [] : other.town.sim.flatMap((code) => options.find((o) => o.code === code) ?? [])), [query, other, options]);
  const hits = useMemo(() => filterPlaces(options, query), [options, query]);
  const all = useMemo(() => [...similar, ...hits], [similar, hits]);
  const label = t(side === "left" ? "compare.placesPickLeft" : "compare.placesPickRight");
  const pick = (code: string) => { compareStore.setPlace(side, code); setOpen(false); setQuery(""); triggerRef.current?.focus(); };
  useEffect(() => { listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" }); }, [cursor, open]);
  const option = (o: PlaceOption, i: number) => (
    <button key={`${i}-${o.code}`} id={`pc-${side}-${i}`} type="button" role="option" tabIndex={-1} aria-selected={o.code === place?.code} data-active={i === cursor} className="pc-option" onClick={() => pick(o.code)}>
      <span>{o.name}</span><small style={{ color: palette.textMuted }}>{o.county}</small>
    </button>
  );
  return (
    <div ref={ref} className="pc-picker">
      <button ref={triggerRef} type="button" data-pc={`pick-${side}`} className="territory-btn pc-name" aria-haspopup="listbox" aria-expanded={open} aria-label={place ? `${label}：${place.name}` : label} title={label} style={{ color }}
        onClick={() => { setOpen((v) => !v); setQuery(""); setCursor(0); }}>
        <span>{place?.name ?? label}</span><ChevronDown size={13} aria-hidden />
      </button>
      {place && <small style={{ color: palette.textMuted }}>{options.find((o) => o.code === place.code)?.county}{place.town.ty && `・${T.unitType(place.town.ty)}`}</small>}
      {open && (
        <div className="pc-popover" style={{ background: isDark ? SURFACE.strong : LIGHT.surfacePanel, borderColor: palette.border, boxShadow: isDark ? ELEVATION.lg : LIGHT.elevationLg }}>
          <input autoFocus type="search" role="combobox" aria-expanded aria-controls={`pc-list-${side}`} aria-activedescendant={all.length ? `pc-${side}-${cursor}` : undefined} aria-label={label} placeholder={t("compare.placesSearch")} value={query}
            style={{ color: palette.textStrong, borderColor: palette.border, background: palette.bgSubtle }}
            onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, Math.min(all.length - 1, c + (e.key === "ArrowDown" ? 1 : -1)))); }
              else if (e.key === "Enter" && !e.nativeEvent.isComposing && all[cursor]) { e.preventDefault(); pick(all[cursor]!.code); }
              else if (e.key === "Escape") { e.preventDefault(); setOpen(false); triggerRef.current?.focus(); }
            }} />
          <div ref={listRef} id={`pc-list-${side}`} role="listbox" aria-label={label} className="pc-list">
            {similar.length > 0 && <div className="pc-group" style={{ color: palette.textMuted }}>{t("compare.placesSimilar", { name: other!.name })}</div>}
            {similar.map(option)}
            {similar.length > 0 && <div className="pc-group" style={{ color: palette.textMuted }}>{t("compare.placesAll")}</div>}
            {hits.map((o, i) => option(o, i + similar.length))}
            {hits.length === 0 && <div role="status" className="pc-group" style={{ color: palette.textMuted }}>{t("compare.placesNoMatch")}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── 面板 ───────────────────────────────────────────────────────────
function Cell({ cell, color }: { cell: CompareCell; color: string }) {
  const p = useFeatureTheme();
  const T = useTerritoryText();
  return (
    <div className="pc-cell" title={cell.rankTitle ?? undefined}>
      {cell.list ? <NameList items={cell.list} palette={p} />
        : cell.text !== null ? <b style={{ color: p.textStrong }}>{cell.text}</b> : <span style={{ color: p.textMuted }}>{cell.missing ?? T.uncovered}</span>}
      {cell.sub && <small style={{ color: p.textDefault }}>{cell.sub}</small>}
      {cell.text !== null && cell.rank && <small style={{ color }}>{cell.rank}</small>}
    </div>
  );
}

function RowView({ row, colors, sub }: { row: CompareRow; colors: Record<Side, string>; sub?: string }) {
  const p = useFeatureTheme();
  const note = useNoteToggle();
  return (
    <div className="pc-row" data-indicator={row.id} role="group" aria-label={row.name} style={{ borderColor: p.border }}>
      <div className="pc-label" style={{ color: p.textStrong }} title={row.hint ?? undefined}>
        {row.name}{row.notes.length > 0 && <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={row.name} color={p.textMuted} />}
        {(sub || row.year) && <small style={{ color: p.textMuted }}>{[sub, row.year].filter(Boolean).join("・")}</small>}
      </div>
      <Cell cell={row.a} color={colors.left} />
      <Cell cell={row.b} color={colors.right} />
      {row.notes.length > 0 && <div className="pc-notes"><NoteBody open={note.open} id={note.id}>{row.notes.map((n) => <div key={n} className="tp-rownote" style={{ color: p.textDefault }}>{n}</div>)}</NoteBody></div>}
    </div>
  );
}

function TableView({ table, colors }: { table: CompareTable; colors: Record<Side, string> }) {
  const p = useFeatureTheme();
  const note = useNoteToggle();
  return (
    <div data-pc={`table-${table.id}`}>
      <h4 className="tp-group">{table.title}{table.year && <small style={{ color: p.textMuted }}>{table.year}</small>}{table.notes.length > 0 && <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={table.title} color={p.textMuted} />}</h4>
      <NoteBody open={note.open} id={note.id}>{table.notes.map((n) => <div key={n} className="tp-rownote" style={{ color: p.textDefault }}>{n}</div>)}</NoteBody>
      {table.rows.map((r) => <RowView key={r.id} row={r} colors={colors} />)}
    </div>
  );
}

function Panel({ a, b, fullA, fullB, state, retry, ctx, isDark, vw, total }: { a: Place | null; b: Place | null; fullA: PlaceSide | null; fullB: PlaceSide | null; state: "loading" | "ready" | "error"; retry: () => void; ctx: ReturnType<typeof useProfileCtx>; isDark: boolean; vw: number; total: number }) {
  const { t } = useLocale();
  const T = useTerritoryText();
  const p = useFeatureTheme();
  const colors = sideColors(isDark);
  const { profileCode, open: territoryOpen } = useTerritory();
  const bodyRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const options = useMemo(() => (ctx ? placeOptions(ctx) : []), [ctx]);
  const model = useMemo(() => {
    if (!fullA || !fullB || !ctx) return null;
    const sections = compareSections(fullA, fullB, ctx);
    return { sections, diffs: topDiffs(sections, fullA, fullB, ctx) };
  }, [fullA, fullB, ctx]);
  const close = useCallback(() => compareStore.setEnabled(false), []);
  useEffect(() => {
    // 選單自己處理 Esc（preventDefault）；其餘 Esc＝結束比較
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [a?.code, b?.code]);
  const backTown = territoryOpen && profileCode && ctx ? ctx.towns[profileCode] : null;
  const back = backTown ? t("compare.placesBack", { name: ctx!.lang === "en" ? backTown.en : backTown.tw }) : t("compare.close");
  const jump = (id: string) => document.getElementById(`pc-s-${id}`)?.scrollIntoView({ block: "start", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const top = dockTop(vw);
  const box: CSSProperties = {
    left: LEFT_DOCK_X, top, width: panelWidth(vw), height: leftHeight(top), fontFamily: FONT_CJK, color: p.textDefault,
    background: isDark ? SURFACE.strong : LIGHT.surfacePanel, borderColor: isDark ? BORDER.panel : LIGHT.border, boxShadow: isDark ? ELEVATION.lg : LIGHT.elevationLg,
  };
  return (
    <section className={`territory-profile tp-desktop pc-panel${isDark ? "" : " tp-light"}`} aria-label={t("compare.modePlaces")} style={box}>
      <header className="pc-head" style={{ borderColor: p.border }}>
        <div className="tp-headrow">
          <button type="button" data-pc="back" className="territory-btn tp-back" onClick={close} title={`${back}（Esc）`} style={{ color: colors.left }}><ArrowLeft size={14} aria-hidden />{back}</button>
          {a && b && <button type="button" data-pc="swap" className="territory-btn tp-layer pc-scale" onClick={() => compareStore.swapPlaces()}><ArrowLeftRight size={12} aria-hidden />{t("compare.placesSwap")}</button>}
        </div>
        <div className="pc-grid">
          <h2 ref={headRef} tabIndex={-1} className="pc-title" style={{ color: p.textStrong }}>{t("compare.placesTitle")}</h2>
          {ctx && <PlacePicker side="left" place={a} other={b} options={options} color={colors.left} isDark={isDark} />}
          {ctx && <PlacePicker side="right" place={b} other={a} options={options} color={colors.right} isDark={isDark} />}
        </div>
      </header>
      {model && (
        <nav className="tp-nav" aria-label={T.profileNavAria} style={{ borderBottom: `1px solid ${p.border}` }}>
          {model.sections.map((s) => <button key={s.id} type="button" className="territory-btn tp-layer tp-navbtn" onClick={() => jump(s.id)}>{s.heading}</button>)}
        </nav>
      )}
      <div ref={bodyRef} className="layer-sidebar-scroll tp-body">
        {state === "loading" && <div role="status" style={{ color: p.textMuted }}>{T.profileLoading}</div>}
        {state === "error" && <div role="alert" className="pc-error" style={{ color: isDark ? COLORS.statusErr : LIGHT.statusErr }}>{T.profileLoadFailed}<button type="button" className="territory-btn tp-layer" onClick={retry}>{T.profileRetry}</button></div>}
        {state === "ready" && !model && <p style={{ color: p.textMuted }}>{t("compare.placesEmpty")}</p>}
        {model && (
          <>
            <section aria-labelledby="pc-h-diff">
              <h3 id="pc-h-diff" className="pc-h" style={{ color: p.textStrong }}>{t("compare.placesDiffHeading")}</h3>
              <p className="pc-sub" style={{ color: p.textMuted }}>{t(model.diffs.length ? "compare.placesDiffNote" : "compare.placesDiffNone")}</p>
              {model.diffs.map(({ section, row }) => <RowView key={row.id} row={row} colors={colors} sub={section.heading} />)}
            </section>
            {model.sections.map((s) => (
              <section key={s.id} id={`pc-s-${s.id}`} className="tp-sec" aria-labelledby={`pc-h-${s.id}`} style={{ borderTop: `1px solid ${p.border}` }}>
                <h3 id={`pc-h-${s.id}`} className="pc-h" style={{ color: p.textStrong }}>{s.heading}</h3>
                {s.rows.map((r) => <RowView key={r.id} row={r} colors={colors} />)}
                {s.tables.map((tb) => <TableView key={tb.id} table={tb} colors={colors} />)}
                {s.more.length > 0 && <CardDisclosure label={T.profileMore(s.more.length)}>{s.moreLead && <h4 className="tp-group">{t(s.moreLead)}</h4>}{s.more.map((r) => (
                  <Fragment key={r.id}>
                    {s.moreGroup && s.more.find((x) => s.moreGroup!.ids.includes(x.id))?.id === r.id && <h4 className="tp-group">{t(s.moreGroup.titleKey)}</h4>}
                    <RowView row={r} colors={colors} />
                  </Fragment>
                ))}</CardDisclosure>}
              </section>
            ))}
            <div className="tp-sec" style={{ borderTop: `1px solid ${p.border}` }}>
              <CardDisclosure label={T.profileSrcSummary}><SourceBlock total={total} T={T} color={p.textMuted} /></CardDisclosure>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
