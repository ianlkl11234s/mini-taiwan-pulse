/**
 * 鄉鎮檔案：地圖內展開的大面板（桌機停靠在左側欄、手機放進底部面板）＋六角格切換與圖例。
 * 本檔整支由 App 以 React.lazy 載入（第一次開檔案才下載程式與 town_profiles），不增加首屏。
 * 內容照站主核可的示意：標題、一句定位句、六軸雷達與前三／後三、各段（每項數字＋位置橫條＋名次）、相似鄉鎮、收合的資料來源。
 * 文字全是三語 i18n 模板加數字（townProfileModel.ts），這裡只排版。
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Map as MapboxMap } from "mapbox-gl";
import { ArrowLeft, ChevronRight, Hexagon, Star } from "lucide-react";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, useFeatureTheme } from "../components/featureInfo/featureTheme";
import { DARK_LEGEND, LIGHT_LEGEND, LegendFillOpacityCtx, LegendRow, LegendThemeCtx, SwatchHatch, SwatchSquare } from "../components/legend/legendKit";
import { BORDER, COLORS, ELEVATION, FONT_CJK, FONT_DATA, FONT_SIZE, FONT_WEIGHT, LIGHT, RADIUS, SPACING, SURFACE } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { placeName } from "../i18n/placeText";
import { CardDisclosure, Radar, type RadarAxis } from "./TerritoryCard";
import { attrName, attrHint, type TerritoryAttribute, SCORE_KEYS, TRANSIT_LEVEL_KEY, territoryLang } from "./territoryAttributes";
import { compareStore } from "../state/compareStore";
import { territoryStore, useTerritory, type ProfileLayer } from "./territoryStore";
import { useTerritoryText, type TerritoryText } from "./territoryText";
import { useTerritoryModel } from "./useTerritoryAttributes";
import {
  detailSections, enMoney, getTownProfilesState, getTownSlice, hiLoRows, loadTownSlice, profileParagraph, profileOf, retryTownProfiles, rowValueText, scoreState, shortName, similarRow, similarTowns, subscribeTownProfiles, townTitle,
  type BlockModel, type ListItem, type TableModel, type ProfileCtx, type ProfileRow, type TownIndex, type TownProfile, type TownProfilesState,
} from "./townProfileModel";
import { POP_BREAKS, cellMetersOf, hexColors, fallbackTransitAttr, useTownProfileHexLayer, type CameraPadding } from "./townProfileHexLayer";
import { LAYOUT } from "../styles/designTokens";
import { LONG_TERM_BAR_RESERVE_VAR } from "../components/longTermBar/longTermBarLayout";
import { LEFT_DOCK_X, PROFILE_WIDTH, barTop, dockTop, bestPadding, mobilePadding, paddingCandidates, type BarSize } from "./townProfileLayout";
import { BlockView, ChildPosition, ClosureSpark, VitalSpark } from "./TownProfileCharts";
import { NoteBody, NoteButton, useNoteToggle } from "./TownProfileNotes";
import { CHILD_IDS, CHILD_JUMP, GROUP_SPLIT, PROFILE_GROUPS, SECTION_DEFS } from "./townProfileSections";
import { sectionHighlight, townHighlights } from "./townProfileHighlights";
import { gridAttribute, profilePins, rowLayer, SECTION_MAPS } from "./townProfileThemes";
import { TerritoryLegend } from "./TerritoryLegend";
import { SOURCE_LABEL_I18N } from "./sourceLabelTranslations";
import "./territory.css";

/** 雷達：256 px 寬（兩側各留 70 px 放標籤，英日文最長軸名也放得下）、標籤 11 px */
const RADAR = { w: 256, h: 176, r: 46 };
/** 左側浮動檔案（B／C）高度：貼滿到時間軸上方（與地方輪廓面板同一個算式） */
export const leftHeight = (top: number) => `calc(100vh - ${top}px - max(${LAYOUT.mapBottomInset + 56}px, var(${LONG_TERM_BAR_RESERVE_VAR}, 0px)))`;

/** 視窗大小（resize 即更新；鏡頭留白與版面寬度都依它重算） */
export function useViewport(): { w: number; h: number } {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp((p) => (p.w === window.innerWidth && p.h === window.innerHeight ? p : { w: window.innerWidth, h: window.innerHeight }));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
}

// ── 資料 ──────────────────────────────────────────────────────────
type ProfilesState = TownProfilesState;

/** 第一次用到才抓全台索引（模組層快取與狀態；面板與地圖共用，重試兩邊同步） */
export function useTownProfiles(): { state: ProfilesState; retry: () => void } {
  const T = useTerritoryText();
  const state = useSyncExternalStore(subscribeTownProfiles, getTownProfilesState, getTownProfilesState);
  const label = T.profileLoadingLabel;
  const labelRef = useRef(label);
  labelRef.current = label;
  // 標籤只用在 loading 提示：換語系不必重抓
  useEffect(() => { if (getTownProfilesState().status !== "ready") retryTownProfiles(labelRef.current); }, []);
  return { state, retry: useCallback(() => retryTownProfiles(labelRef.current), []) };
}

/** 某鄉鎮的完整紀錄：抓它所屬縣市的切片（和索引同時抓）；索引已確定沒有這個代碼就不抓 */
export function useTownRecord(code: string | null): { status: ProfilesState["status"]; town: TownProfile | null; retry: () => void } {
  const label = useTerritoryText().profileLoadingLabel;
  const labelRef = useRef(label);
  labelRef.current = label;
  const read = () => (code ? getTownSlice(code) : null);
  const slice = useSyncExternalStore(subscribeTownProfiles, read, read);
  const load = useCallback(() => {
    const index = getTownProfilesState();
    if (code && (index.status !== "ready" || index.data.towns[code])) loadTownSlice(code, labelRef.current);
  }, [code]);
  useEffect(load, [load]);
  return { status: slice?.status ?? "ready", town: code && slice?.status === "ready" ? slice.towns[code] ?? null : null, retry: load };
}
/** 幾份資料合起來的狀態：任一失敗＝失敗、任一還沒到＝載入中 */
export const joinStatus = (...s: ProfilesState["status"][]): ProfilesState["status"] => (s.includes("error") ? "error" : s.includes("loading") ? "loading" : "ready");

/** 句子與列用的語境：語系函式、行業名（英日文取 attributes 的 biz_div_*）、縣市名 */
export function useProfileCtx(data: TownIndex | null): ProfileCtx | null {
  const i18n = useLocale();
  const lang = territoryLang(i18n.active);
  const { list } = useTerritoryModel(true);
  return useMemo(() => {
    if (!data) return null;
    const nameByCode = new Map<string, string>();
    for (const a of list) if (/^biz_div_/.test(a.key)) nameByCode.set(a.key.slice(-1), (lang === "en" ? a.name_en : lang === "ja" ? a.name_ja : a.label) ?? a.label);
    const trim = (s: string) => s.replace(/\s*(?:家數|firms|の会社数)$/i, "");
    return {
      t: i18n.t, fmt: i18n.formatNumber, lang, schema: data._schema, towns: data.towns,
      bizName: (code: string) => trim(nameByCode.get(code) ?? data._schema.industry_div[code] ?? code),
      countyName: (zh: string, code: string) => (lang === "en" ? placeName(zh, i18n, code) : zh),
    };
  }, [data, list, i18n, lang]);
}

// ── 版面小件 ──────────────────────────────────────────────────────
/** 清單型題目：列名稱（可帶一行說明），超過 5 個收合成「還有 N 個」 */
export const LIST_MAX = 5;
export function NameList({ items, palette }: { items: ListItem[]; palette: ReturnType<typeof useFeatureTheme> }) {
  const T = useTerritoryText();
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, LIST_MAX);
  return (
    <div className="tp-list">
      <ul>
        {shown.map((i) => <li key={i.name} style={{ color: palette.textStrong }}>{i.name}{i.sub && <small style={{ color: palette.textMuted }}>{i.sub}</small>}</li>)}
      </ul>
      {items.length > LIST_MAX && (
        <button type="button" className="territory-btn tp-layer" data-tp="list-more" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? T.profileListLess : T.profileListMore(items.length - LIST_MAX)}
        </button>
      )}
    </div>
  );
}

export function Row({ row, t, defaultOpen, plain, focus, mapButton }: {
  row: ProfileRow; t: ReturnType<typeof useFeatureTheme>; defaultOpen?: boolean; plain?: boolean; focus?: boolean; mapButton?: ReactNode;
}) {
  const T = useTerritoryText();
  const note = useNoteToggle(defaultOpen);
  const rank = plain && row.comparison ? row.comparison : row.rank;
  const notes = row.rankTitle && row.position !== null ? [row.rankTitle, ...row.notes] : row.notes;
  const meter = row.value !== null && row.bar && row.position !== null && rank;
  return (
    <div className="tp-row" data-indicator={row.id} role="group" aria-label={row.name}>
      <div className="tp-reading">
        <div className="tp-label" style={{ color: t.textStrong }} title={row.hint ?? undefined}>
          {focus && <span className="tp-focus-mark" title={T.profileKey}><Star size={12} fill="currentColor" role="img" aria-label={T.profileKey} /></span>}
          {row.name}
          {notes.length > 0 && <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={row.name} color={t.textMuted} />}
          {row.year && <small className="tp-period" style={{ color: t.textMuted }}>{row.year}</small>}
        </div>
        {row.value !== null && !row.list && (
          <div className="tp-value" style={{ color: t.textStrong, fontFamily: !row.unit && /[^\d.,\-−±<%]/.test(row.value) ? FONT_CJK : FONT_DATA }}>
            {row.value}{row.unit && <small style={{ color: t.textDefault }}>{row.tight ? "" : " "}{row.unit}</small>}
          </div>
        )}
      </div>
      {row.value === null ? <div className="tp-reason" style={{ color: t.textMuted }}>{row.missing ?? T.uncovered}</div>
        : rank && <div className="tp-ranking">{rank}</div>}
      {row.list && <NameList items={row.list} palette={t} />}
      {row.sub && <div className="tp-rownote tp-sub" style={{ color: t.textDefault }}>{row.sub}</div>}
      {row.caption && <div className="tp-rownote tp-sub" style={{ color: t.textDefault }}>{row.caption}</div>}
      {meter && (
        <div className="tp-meter" title={T.profilePosTitle}>
          <span className="tp-track" aria-hidden style={{ background: t.bgStrong }}>
            <i className="tp-tick" style={{ background: t.textMuted }} />
            <i className="tp-dot" style={{ left: `${row.position! * 100}%` }} />
          </span>
          <div className="tp-axis" style={{ color: t.textMuted }}>
            <span>{T.profileLow}</span><span>{T.profileMiddle}{row.median && ` ${row.median}`}</span><span>{T.profileHigh}</span>
          </div>
        </div>
      )}
      {mapButton}
      {notes.length > 0 && <NoteBody open={note.open} id={note.id}>{notes.map((n) => <div key={n} className="tp-rownote" style={{ color: t.textDefault }}>{n}</div>)}</NoteBody>}
    </div>
  );
}

/** 小表：每列預設一行（名稱、值、名次）；補充數字與註記收進該列的說明，表的總註記收進表頭的說明 */
export function TableBlock({ tb, palette, defaultOpen }: { tb: TableModel; palette: ReturnType<typeof useFeatureTheme>; defaultOpen?: boolean }) {
  const head = useNoteToggle(defaultOpen);
  return (
    <div className="tp-tbl" data-tp={`table-${tb.id}`} style={{ borderTop: `1px dashed ${palette.border}` }}>
      <div className="tp-tbl-head" style={{ color: palette.textMuted }}>
        {tb.title}{tb.year && <small className="tp-year" style={{ color: palette.textDim }}> {tb.year}</small>}
        {tb.notes.length > 0 && <NoteButton open={head.open} id={head.id} onToggle={head.toggle} name={tb.title} color={palette.textDim} label />}
      </div>
      {tb.notes.length > 0 && <NoteBody open={head.open} id={head.id}>{tb.notes.map((n) => <div key={n} style={{ fontSize: FONT_SIZE.sm, color: palette.textDim, lineHeight: 1.5, marginTop: 2 }}>{n}</div>)}</NoteBody>}
      {tb.rows.map((r) => <TableRowView key={r.id} r={r} palette={palette} defaultOpen={defaultOpen} />)}
    </div>
  );
}
function TableRowView({ r, palette, defaultOpen }: { r: TableModel["rows"][number]; palette: ReturnType<typeof useFeatureTheme>; defaultOpen?: boolean }) {
  const note = useNoteToggle(defaultOpen);
  const hasNote = !!r.aux || r.notes.length > 0;
  return (
    <div className="tp-tbl-row" data-tp={`trow-${r.id}`} style={{ borderColor: palette.border }}>
      <span style={{ color: palette.textMuted, fontSize: FONT_SIZE.md }}>
        {r.name}{r.year && <small className="tp-year" style={{ color: palette.textDim }}> {r.year}</small>}
        {hasNote && <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={r.name} color={palette.textDim} />}
      </span>
      <span className="tp-tbl-val" style={{ color: r.value === null ? palette.textDim : palette.textStrong, fontFamily: r.value === null ? FONT_CJK : FONT_DATA, fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold }}>{r.value ?? "—"}</span>
      {r.rank && <span className="tp-tbl-rank" title={r.rankTitle ?? undefined} style={{ color: palette.textMuted }}>{r.rank}</span>}
      {r.value === null && r.missing && <span className="tp-tbl-why" style={{ color: palette.textDim }}>{r.missing}</span>}
      {hasNote && note.open && (
        <span id={note.id} className="tp-tbl-notes">
          {r.aux && <span className="tp-tbl-aux" style={{ color: palette.textDim }}>{r.aux}</span>}
          {r.notes.map((n) => <span key={n} className="tp-tbl-why" style={{ color: palette.textDim }}>{n}</span>)}
        </span>
      )}
    </div>
  );
}

/** 段落底部的總註記：收進一個「說明」 */
export function SectionNotes({ notes, name, palette, defaultOpen }: { notes: string[]; name: string; palette: ReturnType<typeof useFeatureTheme>; defaultOpen?: boolean }) {
  const note = useNoteToggle(defaultOpen);
  if (notes.length === 0) return null;
  return (
    <div style={{ marginTop: 3 }}>
      <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={name} color={palette.textDim} label />
      <NoteBody open={note.open} id={note.id}>{notes.map((n) => <div key={n} style={{ fontSize: FONT_SIZE.sm, color: palette.textDim, lineHeight: 1.5, marginTop: 3 }}>{n}</div>)}</NoteBody>
    </div>
  );
}

function HiLo({ heading, rows, t }: { heading: string; rows: ProfileRow[]; t: ReturnType<typeof useFeatureTheme> }) {
  const T = useTerritoryText();
  return (
    <div style={{ minWidth: 0 }}>
      <h4 style={{ margin: "0 0 3px", fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: t.textMuted }}>{heading}</h4>
      {rows.length === 0 ? <div style={{ fontSize: FONT_SIZE.sm, color: t.textDim }}>{T.profileHiLoNone}</div> : (
        <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {rows.map((r) => (
            <li key={r.id} title={r.rankTitle ?? undefined} style={{ fontSize: FONT_SIZE.base, lineHeight: 1.45, marginBottom: 3 }}>
              <b style={{ display: "block", fontWeight: FONT_WEIGHT.semibold, color: t.textStrong }}>{r.name}</b>
              <span style={{ color: t.textMuted, fontSize: FONT_SIZE.sm }}>{rowValueText(r)}・{r.rank}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ── 六角格切換與圖例 ──────────────────────────────────────────────
export function profilePaintAttr(list: readonly TerritoryAttribute[], layer: ProfileLayer) {
  if (layer === "pop" || layer === "transit" || layer === "hazard") {
    return list.find((a) => a.key === TRANSIT_LEVEL_KEY) ?? fallbackTransitAttr();
  }
  return gridAttribute(list, layer);
}

function MapButton({ layer, list, pinned = false }: { layer: ProfileLayer; list: readonly TerritoryAttribute[]; pinned?: boolean }) {
  const T = useTerritoryText();
  const { profileLayer } = useTerritory();
  const lang = territoryLang(useLocale().active);
  const attr = gridAttribute(list, layer);
  const name = layer === "pop" ? T.profileLayerPop : layer === "transit" ? T.profileLayerTransit
    : layer === "hazard" ? T.profileLayerHazard : attr && attrName(attr, lang);
  if (!name) return null;
  return (
    <button type="button" className={`territory-btn tp-layer${pinned ? "" : " tp-map-choice"}`}
      data-tp={`${pinned ? "layer" : "detail-map"}-${layer}`} aria-label={T.profileMapAction(name)}
      aria-pressed={profileLayer === layer} onClick={(event) => {
        territoryStore.setProfileLayer(layer);
        if (!pinned) event.currentTarget.closest(".tp-sheet")?.scrollIntoView({ block: "start" });
      }}>
      {!pinned && <Hexagon size={12} aria-hidden />}{name}
    </button>
  );
}

function LayerSwitch({ list }: { list: readonly TerritoryAttribute[] }) {
  const T = useTerritoryText();
  const { profilePins: pins } = useTerritory();
  if (!pins.length) return null;
  return (
    <div role="group" aria-label={T.profileLayersAria} className="tp-map-choices">
      <span>{T.profileFocus} · {T.profileLayersLabel}</span>
      {pins.map((layer) => <MapButton key={layer} layer={layer} list={list} pinned />)}
    </div>
  );
}

function GridLegend({ attr, isDark }: { attr: TerritoryAttribute; isDark: boolean }) {
  const lang = territoryLang(useLocale().active);
  const T = useTerritoryText();
  const source = attr.source_label;
  const label = source && (lang === "zh-TW" ? source : SOURCE_LABEL_I18N[source]?.[lang]);
  const hint = attrHint(attr, 8, lang);
  return (
    <LegendThemeCtx.Provider value={isDark ? DARK_LEGEND : LIGHT_LEGEND}>
      <LegendFillOpacityCtx.Provider value={0.85}>
        <div className="tp-grid-legend" data-grid={attr.key}>
          <TerritoryLegend attr={{ ...attr, label: attrName(attr, lang) }} isDark={isDark} level={8} fixed cardOpen />
          {(label || hint) && <details key={attr.key}><summary>{T.stateExplain}</summary>{label && <div>{label}</div>}{hint}</details>}
        </div>
      </LegendFillOpacityCtx.Provider>
    </LegendThemeCtx.Provider>
  );
}

export function HexLegend({ layer, isDark, T, fmt, paintAttr, cellMeters }: { cellMeters: number; layer: ProfileLayer; isDark: boolean; T: TerritoryText; fmt: (n: number) => string; paintAttr: ReturnType<typeof fallbackTransitAttr> }) {
  const c = useMemo(() => hexColors(isDark, paintAttr), [isDark, paintAttr]);
  const scale = c.scale;
  const popLabels = [`${fmt(POP_BREAKS[0])}–${fmt(POP_BREAKS[1] - 1)}`, `${fmt(POP_BREAKS[1])}–${fmt(POP_BREAKS[2] - 1)}`, `${fmt(POP_BREAKS[2])}–${fmt(POP_BREAKS[3] - 1)}`, `${fmt(POP_BREAKS[3])}–${fmt(POP_BREAKS[4] - 1)}`, `${fmt(POP_BREAKS[4])}+`];
  if (layer !== "pop" && layer !== "transit" && layer !== "hazard") return <GridLegend attr={paintAttr} isDark={isDark} />;
  const title = layer === "pop" ? T.profileLegendPopTitle : layer === "transit" ? T.profileLegendTransitTitle : T.profileLegendHazardTitle;
  return (
    <LegendThemeCtx.Provider value={isDark ? DARK_LEGEND : LIGHT_LEGEND}>
      <div className="tp-legend" role="group" aria-label={title} >
        <b className="tp-legend-title">{title}</b>
        <div className="tp-legend-rows">
          {layer === "pop" && c.pop.map((col, i) => <LegendRow key={col} swatch={<SwatchSquare color={col} />}>{popLabels[i]}</LegendRow>)}
          {layer === "transit" && scale.type === "categories" && <>
            {scale.entries.map((e) => <LegendRow key={e.value} swatch={<SwatchSquare color={e.color} />}>{T.transitLevel(e.value)}</LegendRow>)}
            <LegendRow swatch={<SwatchHatch />}>{T.transitLevel("unk")}</LegendRow>
          </>}
          {layer === "hazard" && <>
            <LegendRow swatch={<SwatchSquare color={c.slide} />}>{T.profileLegendHazardSlide}</LegendRow>
            <LegendRow swatch={<SwatchSquare color={c.flood} />}>{T.profileLegendHazardFlood}</LegendRow>
          </>}
        </div>
        <div className="tp-legend-sub">{T.profileLegendSub(layer, cellMeters)}</div>
      </div>
    </LegendThemeCtx.Provider>
  );
}

// ── 地圖側：圖層效果（不畫東西）＋切換列與圖例（桌機） ─────────────
/**
 * 鄉鎮檔案開著時掛在 App 的地圖元件：掛六角格圖層、依版面移動鏡頭（元件卸載＝關閉＝全部拆掉）。
 * 桌機另畫「六角格」切換列與圖例（portal 到 body：不受 App 浮層 pointer-events:none 影響；位置依版面）。
 */
export default function TownProfileMap({ mapRef, styleId, isDark, isMobile }: { mapRef: React.RefObject<MapboxMap | null>; styleId: string; isDark: boolean; isMobile: boolean }) {
  const { profileCode, profileLayer } = useTerritory();
  const { state } = useTownProfiles();
  const { status: sliceStatus } = useTownRecord(profileCode);
  const T = useTerritoryText();
  const i18n = useLocale();
  const { list } = useTerritoryModel(true);
  const vp = useViewport();
  const data = state.status === "ready" ? state.data : null;
  // 切片決定要看哪一種地圖（第一個重點）：還在載就先不畫，免得先上人口色、再換色並飛第二次；失敗照畫人口
  const town = data && sliceStatus !== "loading" ? profileOf(data, profileCode) : null;
  const paintAttr = useMemo(() => profilePaintAttr(list, profileLayer), [list, profileLayer]);
  const bbox = town?.bbox ?? null;

  // 切換列實際大小（鏡頭留白用）
  const barRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<BarSize>({ w: 260, h: 110 });
  const hasBar = !isMobile && !!town;
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const read = () => setBar((p) => { const r = el.getBoundingClientRect(); const w = Math.ceil(r.width), h = Math.ceil(r.height); return Math.abs(p.w - w) < 2 && Math.abs(p.h - h) < 2 ? p : { w, h }; });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasBar]);

  const padding: CameraPadding = useMemo(() => {
    if (isMobile) return mobilePadding(vp.h);
    const cands = paddingCandidates(vp.w, bar);
    return bbox ? bestPadding(bbox, vp.w, vp.h, cands) : cands[0]!;
  }, [isMobile, vp.w, vp.h, bar, bbox]);

  const barStyle: CSSProperties = { left: LEFT_DOCK_X + PROFILE_WIDTH + 12, top: barTop(vp.w) };
  return (
    <>
      {bbox && profileCode && paintAttr && <HexEffects mapRef={mapRef} styleId={styleId} code={profileCode} bbox={bbox} layer={profileLayer} isDark={isDark} paintAttr={paintAttr} padding={padding} />}
      {hasBar && createPortal(
        <div ref={barRef} className={`tp-mapbar${isDark ? "" : " tp-light"}`} style={{ ...barStyle, background: isDark ? SURFACE.strong : LIGHT.surfacePanel, borderColor: isDark ? BORDER.panel : LIGHT.border, color: isDark ? COLORS.textStrong : LIGHT.textStrong }}>
          <LayerSwitch list={list} />
          {paintAttr && <HexLegend cellMeters={cellMetersOf(profileLayer)} layer={profileLayer} isDark={isDark} T={T} fmt={(n) => i18n.formatNumber(n, { maximumFractionDigits: 0 })} paintAttr={paintAttr} />}
        </div>, document.body)}
    </>
  );
}

function HexEffects(props: { mapRef: React.RefObject<MapboxMap | null>; styleId: string; code: string; bbox: [number, number, number, number]; layer: ProfileLayer; isDark: boolean; paintAttr: TerritoryAttribute; padding: CameraPadding }) {
  useTownProfileHexLayer(props.mapRef, props.styleId, props);
  return null;
}

// ── 面板 ──────────────────────────────────────────────────────────
export function TownProfilePanel({ isDark, variant }: { isDark: boolean; variant: "desktop" | "sheet" }) {
  const { profileCode, profileLayer } = useTerritory();
  const { state, retry: retryIndex } = useTownProfiles();
  const data = state.status === "ready" ? state.data : null;
  /** 索引先到就有標題與類型；內文等完整紀錄（一次整段出現，不分批插入） */
  const brief = data ? profileOf(data, profileCode) : null;
  const { status: sliceStatus, town, retry: retrySlice } = useTownRecord(profileCode);
  const status = data && !brief ? "ready" : joinStatus(state.status, sliceStatus);
  const retry = () => { retryIndex(); retrySlice(); };
  const ctx = useProfileCtx(data);
  const T = useTerritoryText();
  const i18n = useLocale();
  const { list } = useTerritoryModel(true);
  const vp = useViewport();
  const palette = isDark ? DARK_FEATURE : LIGHT_FEATURE;
  const bodyRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const close = useCallback(() => territoryStore.closeProfile(), []);
  const paintAttr = useMemo(() => profilePaintAttr(list, profileLayer), [list, profileLayer]);
  // Esc 回到地方輪廓；開啟時把焦點移到標題，鍵盤與讀屏使用者直接進到檔案
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, []);
  // 換鄉鎮：捲回頂端
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); if (variant === "sheet") headRef.current?.scrollIntoView({ block: "start" }); }, [profileCode, variant]);

  const [plain, setPlain] = useState(false);
  const model = useMemo(() => {
    if (!town || !ctx || !profileCode) return null;
    const sections = detailSections(town, ctx);
    const highlights = townHighlights(sections, town);
    return {
      lead: profileParagraph(town, ctx, profileCode, highlights.map(({ row }) => row)),
      sections,
      highlights,
      hi: hiLoRows(town.hi, town, ctx),
      lo: hiLoRows(town.lo, town, ctx),
      sim: similarTowns(town, ctx),
      self: similarRow(town, profileCode, ctx),
      cols: (["reg_pop", "old", "bed", "bus", "st_pir_std"] as const).map((id) => shortName(ctx.t, id) ?? id),
    };
  }, [town, ctx, profileCode]);

  useLayoutEffect(() => {
    if (!profileCode || !model || !list.length) return;
    const pins = profilePins(model.highlights.map(({ row }) => row.id));
    territoryStore.setProfilePins(profileCode, pins.filter((key) => key === "pop" || key === "transit" || gridAttribute(list, key)));
  }, [profileCode, model, list]);

  const axes: RadarAxis[] | null = useMemo(() => (town ? SCORE_KEYS.map((key, i) => ({ key, label: T.scoreLabel(key), state: scoreState(town.sc[i] ?? [null, null]) })) : null), [town, T]);

  const desktop = variant === "desktop";
  const box: CSSProperties = desktop
    ? { position: "fixed", left: LEFT_DOCK_X, top: dockTop(vp.w), width: PROFILE_WIDTH, height: leftHeight(dockTop(vp.w)), zIndex: "var(--z-floating-panel)" as unknown as number, pointerEvents: "auto" }
    : { position: "relative", width: "100%", minHeight: 0 };

  const simSection = (m: NonNullable<typeof model>) => (
    <section className="tp-sec" aria-labelledby="tp-h-sim" style={{ borderTop: `1px solid ${palette.border}` }}>
      <h3 id="tp-h-sim" style={{ margin: "0 0 6px", fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: palette.textStrong }}>{T.profileSimHeading}</h3>
      {m.sim.length === 0 ? <div style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileSimNone}</div> : (
        <div className="tp-simtable" role="table" aria-label={T.profileTableAria} style={{ borderColor: palette.border }}>
          <div className="tp-simrow tp-simhead" role="row" style={{ color: palette.textMuted, borderColor: palette.border }}>
            <span role="columnheader" />
            {m.cols.map((c) => <span key={c} role="columnheader">{c}</span>)}
          </div>
          {[m.self, ...m.sim].map((s, idx) => {
            const name = idx === 0
              ? <span role="rowheader" className="tp-simname"><b style={{ color: palette.textStrong }}>{s.name}</b><em style={{ color: palette.textDim }}>{T.profileTableSelf}</em></span>
              : <button type="button" role="rowheader" data-tp="simlink" className="territory-btn tp-simname tp-simlink" aria-label={T.profileSimGo(s.name)} title={T.profileSimGo(s.name)} onClick={() => territoryStore.openProfile(s.code)} style={{ color: isDark ? COLORS.accent : LIGHT.accent }}>{s.name}</button>;
            return (
              <div key={s.code} className="tp-simrow" role="row" data-self={idx === 0} style={{ borderColor: palette.border, background: idx === 0 ? palette.bgSubtle : undefined }}>
                {name}
                {[s.pop, s.old, s.bed, s.bus, s.pir].map((v, k) => <span key={k} role="cell" style={{ fontFamily: v === null ? FONT_CJK : FONT_DATA, color: v === null ? palette.textDim : palette.textStrong }}>{v ?? T.uncovered}</span>)}
              </div>
            );
          })}
        </div>
      )}
      <div style={{ fontSize: FONT_SIZE.sm, color: palette.textDim, lineHeight: 1.5, marginTop: 4 }}>{m.sim.length < 3 && m.sim.length > 0 ? T.profileSimFew : T.profileSimNote}</div>
    </section>
  );
  const topBlock = (m: NonNullable<typeof model>, ax: RadarAxis[]) => (
    <div className="tp-top">
      <Radar axes={ax} isDark={isDark} T={T} size={RADAR} />
      <div className="tp-hilo">
        <HiLo heading={T.profileHiHeading} rows={m.hi} t={palette} />
        <HiLo heading={T.profileLoHeading} rows={m.lo} t={palette} />
      </div>
    </div>
  );
  const fmt1 = (n: number) => i18n.formatNumber(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const lang = territoryLang(i18n.active);
  const fmtPing = (v: number) => (lang === "en" ? enMoney(i18n.t, i18n.formatNumber, v, true) : `${fmt1(v)} ${i18n.t("territory.profile.unit.wanPing")}`);
  const fmtMoney = (v: number) => (lang === "en" ? enMoney(i18n.t, i18n.formatNumber, v, false) : `${fmt1(v)} ${i18n.t("territory.profile.unit.wan")}`);
  const mapButton = (layer?: ProfileLayer) => layer && <MapButton key={layer} list={list} layer={layer} />;
  /** 育兒條件列：不排名的題補全台位置；原題在別段的可跳過去 */
  const childExtra = (r: ProfileRow) => {
    if (!CHILD_IDS.includes(r.id)) return null;
    const to = CHILD_JUMP[r.id], target = to && model?.sections.find((s) => s.id === to);
    return (
      <>
        {!r.bar && r.value !== null && !/^0([.,]0+)?$/.test(r.value) && r.id !== "daycare_n" && profileCode && <ChildPosition code={profileCode} id={r.id} theme={palette} isDark={isDark} />}
        {r.id === "daycare_n" && !r.bar && r.value !== "0" && profileCode && <ChildPosition code={profileCode} id={r.id} theme={palette} isDark={isDark} />}
        {target && <button type="button" className="territory-btn tp-layer" data-tp={`child-jump-${r.id}`} onClick={() => jumpTo(target.id)}>{T.profileChildJump(target.heading)}</button>}
      </>
    );
  };
  const rowWithSpark = (r: ProfileRow, focus = false, child = false) => (
    <Fragment key={r.id}>
      <Row row={r} t={palette} plain={plain} focus={focus} mapButton={child ? <>{childExtra(r)}{mapButton(rowLayer(r.id))}</> : mapButton(rowLayer(r.id))} />
      {r.spark === "closure_days" && profileCode && <ClosureSpark code={profileCode} theme={palette} isDark={isDark} />}
      {r.spark && r.spark !== "closure_days" && profileCode && <VitalSpark kind={r.spark} last={r.sparkLast} name={r.name} code={profileCode} theme={palette} isDark={isDark} lang={lang} fmtValue={(v) => `${fmt1(v)}‰`} />}
    </Fragment>
  );
  const tableView = (tb: TableModel) => <TableBlock key={tb.id} tb={tb} palette={palette} />;
  const blockView = (b: BlockModel) => profileCode ? <BlockView key={b.id} block={b} code={profileCode} theme={palette} isDark={isDark} lang={lang} fmt={fmt1} fmtCount={(n) => i18n.formatNumber(n, { maximumFractionDigits: 0 })} fmtMoney={fmtMoney} fmtPing={fmtPing} /> : null;
  const sectionBlock = (s: NonNullable<typeof model>["sections"][number]) => {
    const groups = PROFILE_GROUPS[s.id];
    const pick = town && sectionHighlight(s, town);
    const kids = s.id === "kids";
    const main = (r: ProfileRow) => rowWithSpark(r, r.id === pick?.id, kids);
    const split = GROUP_SPLIT[s.id] ?? 2;
    const def = SECTION_DEFS.find((d) => d.id === s.id);
    return (
      <section key={`${profileCode}-${s.id}`} id={`tp-s-${s.id}`} className="tp-sec" aria-labelledby={`tp-h-${s.id}`} style={{ borderTop: `1px solid ${palette.border}` }}>
        <h3 id={`tp-h-${s.id}`} style={{ margin: "0 0 4px", fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: palette.textStrong }}>{s.heading}</h3>
        {s.intro && <p style={{ margin: "0 0 6px", fontSize: FONT_SIZE.md, lineHeight: 1.6, color: palette.textDefault }}>{s.intro}</p>}
        {groups && s.rows.length >= 2 ? (
          <>
            <h4 className="tp-group">{i18n.t(groups[0])}</h4>
            <div className="tp-duo">{s.rows.slice(0, 2).map(main)}</div>
            {s.rows.slice(2, split).map(main)}
            {s.rows.length > split && <h4 className="tp-group">{i18n.t(groups[1])}</h4>}
            {s.rows.slice(split).map(main)}
          </>
        ) : s.rows.map(main)}
        {SECTION_MAPS[s.id] && <div className="tp-map-choices"><span>{T.profileRelated}</span>{SECTION_MAPS[s.id]?.map(mapButton)}</div>}
        {s.tables.map(tableView)}
        {s.blocks.map(blockView)}
        {s.more.length + s.moreBlocks.length + s.moreTables.length > 0 && <CardDisclosure label={T.profileMore(s.more.length + s.moreBlocks.length + s.moreTables.length)}>{def?.moreLead && <h4 className="tp-group">{i18n.t(def.moreLead)}</h4>}{s.more.filter((r) => !(r.id === "co_net_13y" && s.blocks.some((b) => b.id === "company"))).map((r) => {
          const g = def?.moreGroup, row = rowWithSpark(r, false, kids);
          return g && s.more.find((x) => g.ids.includes(x.id))?.id === r.id
            ? <Fragment key={r.id}><h4 className="tp-group">{i18n.t(g.titleKey)}</h4>{row}</Fragment> : row;
        })}{s.moreTables.map(tableView)}{s.moreBlocks.map(blockView)}</CardDisclosure>}
        <SectionNotes notes={s.notes} name={s.heading} palette={palette} />
      </section>
    );
  };
  /** 章節跳轉：只列有顯示的段；點了把該段捲到上緣（減少動態時不平滑） */
  const jumpTo = (id: string) => {
    const el = document.getElementById(`tp-s-${id}`);
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  };
  const navBlock = (m: NonNullable<typeof model>) => (
    <nav className="tp-nav" aria-label={T.profileNavAria} style={{ borderBottom: `1px solid ${palette.border}` }}>
      {m.sections.map((s) => (
        <button key={s.id} type="button" data-tp={`nav-${s.id}`} className="territory-btn tp-layer tp-navbtn" onClick={() => jumpTo(s.id)}>{s.heading}</button>
      ))}
    </nav>
  );
  const sourceBlock = (
    <div className="tp-sec" style={{ borderTop: `1px solid ${palette.border}` }}>
      <CardDisclosure label={T.profileSrcSummary}>
        <SourceBlock total={data?._schema.n_towns ?? 0} T={T} color={palette.textDim} />
      </CardDisclosure>
    </div>
  );

  const content = (
    <FeatureThemeProvider palette={palette}>
      <section
        className={`territory-profile tp-${variant}${isDark ? "" : " tp-light"}`} aria-label={T.profileAria}
        style={{
          ...box, display: "flex", flexDirection: "column", fontFamily: FONT_CJK, color: palette.textDefault,
          background: isDark ? SURFACE.strong : LIGHT.surfacePanel, border: `1px solid ${isDark ? BORDER.panel : LIGHT.border}`, borderRadius: RADIUS.xl,
          boxShadow: desktop ? (isDark ? ELEVATION.lg : LIGHT.elevationLg) : undefined,
          backdropFilter: desktop ? "blur(12px)" : undefined,
        }}
      >
        <header style={{ padding: "10px 16px 10px", borderBottom: `1px solid ${palette.border}`, flexShrink: 0 }}>
          <div className="tp-headrow">
            <button type="button" data-tp="back" className="territory-btn tp-back" aria-label={T.profileClose} title={`${T.profileClose}（Esc）`} onClick={close} style={{ color: isDark ? COLORS.accent : LIGHT.accent }}>
              <ArrowLeft size={14} aria-hidden />{T.profileClose}
            </button>
            {desktop && profileCode && brief
              ? <button type="button" data-tp="compare" className="territory-btn tp-layer" onClick={() => compareStore.openPlaces(profileCode, null)}>{i18n.t("compare.placesEntry")}</button>
              : <span style={{ fontSize: FONT_SIZE.sm, letterSpacing: 1, color: palette.textDim }}>{T.profileEyebrow}</span>}
          </div>
          <h2 ref={headRef} tabIndex={-1} className="tp-title" style={{ margin: "4px 0 0", fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: isDark ? COLORS.accent : LIGHT.accent }}>
            {brief && ctx && profileCode ? townTitle(brief, profileCode, ctx) : status === "loading" ? T.profileLoading : T.profileAria}
            {brief?.ty && <span style={{ marginLeft: 8, verticalAlign: 3, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.regular, color: palette.textMuted, border: `1px solid ${palette.border}`, borderRadius: RADIUS.md, padding: "1px 6px" }}>{T.unitType(brief.ty)}</span>}
          </h2>

        </header>

        {model && model.sections.length > 0 && navBlock(model)}
        <div ref={bodyRef} className="layer-sidebar-scroll tp-body">
          {!desktop && brief && status !== "loading" && (
            <div style={{ marginBottom: SPACING.lg, display: "flex", flexDirection: "column", gap: SPACING.sm }}>
              <LayerSwitch list={list} />
              {paintAttr && <HexLegend cellMeters={cellMetersOf(profileLayer)} layer={profileLayer} isDark={isDark} T={T} fmt={(n) => i18n.formatNumber(n, { maximumFractionDigits: 0 })} paintAttr={paintAttr} />}
            </div>
          )}
          {status === "loading" && <div role="status" style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileLoading}</div>}
          {status === "error" && (
            <div role="alert" style={{ fontSize: FONT_SIZE.md, color: isDark ? COLORS.statusErr : LIGHT.statusErr, display: "flex", gap: SPACING.md, alignItems: "center" }}>
              {T.profileLoadFailed}
              <button type="button" className="territory-btn tp-layer" onClick={retry}>{T.profileRetry}</button>
            </div>
          )}
          {data && !brief && <div role="status" style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileNotFound}</div>}
          {model && axes && town && (
            <>
              <p className="tp-intro" style={{ color: palette.textStrong }}>{model.lead}</p>
              <div className="tp-summary" key={profileCode}>
                <div className="tp-headrow">
                  <h3>{T.profileFocus}</h3>
                  <div className="tp-switch">
                    <button type="button" className="territory-btn tp-layer" aria-pressed={!plain} onClick={() => setPlain(false)}>{T.profileRank}</button>
                    <button type="button" className="territory-btn tp-layer" aria-pressed={plain} onClick={() => setPlain(true)}>{T.profilePlain}</button>
                  </div>
                </div>
                <div className="tp-map-guide" style={{ color: palette.textMuted }}>{T.profileMapGuide}</div>
                {model.highlights.map(({ section, row }) => (
                  <button type="button" className="territory-btn tp-highlight" key={section.id} data-tp={`highlight-${section.id}`} onClick={() => jumpTo(section.id)}>
                    <span><small>{section.heading}</small>{row.name}</span>
                    <span><b>{rowValueText(row)}</b><small>{plain ? row.comparison ?? row.rank : row.rank}</small></span>
                    <ChevronRight size={14} aria-hidden />
                  </button>
                ))}
                <SectionNotes notes={[T.profileMethod]} name={T.profileFocus} palette={palette} />
              </div>
              {topBlock(model, axes)}
              {model.sections.map(sectionBlock)}
              {simSection(model)}
              {sourceBlock}
            </>
          )}
        </div>
      </section>
    </FeatureThemeProvider>
  );
  return desktop ? createPortal(content, document.body) : content;
}

export function SourceBlock({ total, T, color }: { total: number; T: TerritoryText; color: string }): ReactNode {
  return (
    <div style={{ fontSize: FONT_SIZE.sm, color, lineHeight: 1.5 }}>
      <p style={{ margin: "0 0 4px" }}>{T.profileSrcRank(total)}</p>
      <p style={{ margin: "0 0 4px" }}>{T.profileSrcPopulation}</p>
      <p style={{ margin: 0 }}>{T.profileSrcList}</p>
    </div>
  );
}

