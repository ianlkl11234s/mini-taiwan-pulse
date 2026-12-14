/**
 * 鄉鎮檔案：地圖內展開的大面板（桌機停靠在右側欄、手機放進底部面板）＋六角格切換與圖例。
 * 本檔整支由 App 以 React.lazy 載入（第一次開檔案才下載程式與 town_profiles），不增加首屏。
 * 內容照站主核可的示意：標題、一句定位句、六軸雷達與前三／後三、六段（每項數字＋位置橫條＋名次）、相似鄉鎮、收合的資料來源。
 * 文字全是三語 i18n 模板加數字（townProfileModel.ts），這裡只排版。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { X } from "lucide-react";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, useFeatureTheme } from "../components/featureInfo/featureTheme";
import { DARK_LEGEND, LIGHT_LEGEND, LegendNote, LegendRow, LegendThemeCtx, SwatchHatch, SwatchSquare } from "../components/legend/legendKit";
import { COLORS, FONT_CJK, FONT_DATA, FONT_SIZE, FONT_WEIGHT, LIGHT, RADIUS, SPACING, SURFACE } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { placeName } from "../i18n/placeText";
import { CardDisclosure, Radar, type RadarAxis } from "./TerritoryCard";
import { SCORE_KEYS, TRANSIT_LEVEL_KEY, territoryLang } from "./territoryAttributes";
import { PROFILE_LAYERS, territoryStore, useTerritory, type ProfileLayer } from "./territoryStore";
import { useTerritoryText, type TerritoryText } from "./territoryText";
import { useTerritoryModel } from "./useTerritoryAttributes";
import {
  buildSections, hiLoRows, leadSentence, loadTownProfiles, profileOf, rowValueText, scoreState, shortName, similarRow, similarTowns, townTitle,
  type ProfileCtx, type ProfileRow, type TownProfile, type TownProfilesFile,
} from "./townProfileModel";
import { MAPBAR_H, MAPBAR_TOP, POP_BREAKS, hexColors, fallbackTransitAttr, useTownProfileHexLayer, type CameraPadding } from "./townProfileHexLayer";
import "./territory.css";

/** 桌機面板寬度（示意 452） */
export const PROFILE_WIDTH = 452;
/** 雷達：版面 232 px 寬、標籤 10 px（與核可示意同大小以上） */
const RADAR_SIZE = { w: 232, h: 176, r: 54 };
/** 左側「地方輪廓」面板佔的寬度（地圖上方的切換列與鏡頭留白要讓開） */
const TERRITORY_PANEL_W = 300;

// ── 資料 ──────────────────────────────────────────────────────────
type ProfilesState = { status: "loading" } | { status: "ready"; data: TownProfilesFile } | { status: "error" };

/** 第一次用到才抓 town_profiles（模組層快取，失敗可重試） */
function useTownProfiles(): { state: ProfilesState; retry: () => void } {
  const T = useTerritoryText();
  const [state, setState] = useState<ProfilesState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    loadTownProfiles(T.profileLoadingLabel).then(
      (data) => { if (!cancelled) setState({ status: "ready", data }); },
      () => { if (!cancelled) setState({ status: "error" }); },
    );
    return () => { cancelled = true; };
    // 標籤只用在 loading 提示：換語系不必重抓
  }, [attempt]);
  return { state, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}

/** 句子與列用的語境：語系函式、行業名（英日文取 attributes 的 biz_div_*）、縣市名 */
function useProfileCtx(data: TownProfilesFile | null): ProfileCtx | null {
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
function Row({ row, t }: { row: ProfileRow; t: ReturnType<typeof useFeatureTheme> }) {
  const T = useTerritoryText();
  const na = row.value === null;
  const text = rowValueText(row);
  return (
    <div className="tp-row" role="group" aria-label={`${row.name}：${na ? T.uncovered : `${text}${row.rank ? `，${row.rank}` : ""}`}`}>
      <span style={{ color: t.textMuted }}>{row.name}</span>
      <span style={{ textAlign: "right", fontWeight: na ? FONT_WEIGHT.regular : FONT_WEIGHT.semibold, color: na ? t.textDim : t.textStrong, fontFamily: na ? FONT_CJK : FONT_DATA, fontVariantNumeric: "tabular-nums" }}>
        {na ? T.uncovered : <>{row.value}{row.unit && <small style={{ fontFamily: FONT_CJK, fontWeight: FONT_WEIGHT.regular, color: t.textMuted, fontSize: FONT_SIZE.sm, marginLeft: row.tight ? 0 : 2 }}>{row.unit}</small>}</>}
      </span>
      {/* 位置橫條：固定欄寬（每列同起點同長度）；左低右高、中線是全台中位數；未涵蓋不畫位置 */}
      <span aria-hidden className="tp-track" title={na ? undefined : T.profilePosTitle} style={{ background: t.bgStrong }}>
        {!na && <><i className="tp-tick" style={{ background: t.border }} /><i className="tp-dot" style={{ left: `${(row.position ?? 0) * 100}%` }} /></>}
      </span>
      <span title={row.rankTitle ?? undefined} style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, textAlign: "right", whiteSpace: "nowrap" }}>{na ? "" : row.rank}</span>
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
function LayerSwitch({ T, layer, t }: { T: TerritoryText; layer: ProfileLayer; t: { muted: string } }) {
  const names: Record<ProfileLayer, string> = { pop: T.profileLayerPop, transit: T.profileLayerTransit, hazard: T.profileLayerHazard };
  return (
    <div role="group" aria-label={T.profileLayersAria} style={{ display: "flex", alignItems: "center", gap: SPACING.sm, flexWrap: "nowrap" }}>
      <span style={{ fontSize: FONT_SIZE.sm, color: t.muted, whiteSpace: "nowrap" }}>{T.profileLayersLabel}</span>
      {PROFILE_LAYERS.map((k) => (
        <button key={k} type="button" className="territory-btn tp-layer" aria-pressed={k === layer} onClick={() => territoryStore.setProfileLayer(k)}>{names[k]}</button>
      ))}
    </div>
  );
}

function HexLegend({ layer, isDark, T, fmt, transitAttr, note }: { note: boolean; layer: ProfileLayer; isDark: boolean; T: TerritoryText; fmt: (n: number) => string; transitAttr: ReturnType<typeof fallbackTransitAttr> }) {
  const c = useMemo(() => hexColors(isDark, transitAttr), [isDark, transitAttr]);
  const scale = c.transit;
  const popLabels = [`${fmt(POP_BREAKS[0])}–${fmt(POP_BREAKS[1] - 1)}`, `${fmt(POP_BREAKS[1])}–${fmt(POP_BREAKS[2] - 1)}`, `${fmt(POP_BREAKS[2])}–${fmt(POP_BREAKS[3] - 1)}`, `${fmt(POP_BREAKS[3])}–${fmt(POP_BREAKS[4] - 1)}`, `${fmt(POP_BREAKS[4])}+`];
  const title = layer === "pop" ? T.profileLegendPopTitle : layer === "transit" ? T.profileLegendTransitTitle : T.profileLegendHazardTitle;
  return (
    <LegendThemeCtx.Provider value={isDark ? DARK_LEGEND : LIGHT_LEGEND}>
      <div className="tp-legend" role="group" aria-label={title} title={layer === "pop" ? T.profileLegendPopNote : layer === "transit" ? T.legendTransitNote : T.profileLegendHazardNone}>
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
        {note && <LegendNote>{layer === "pop" ? T.profileLegendPopNote : layer === "transit" ? T.legendTransitNote : T.profileLegendHazardNone}</LegendNote>}
      </div>
    </LegendThemeCtx.Provider>
  );
}

// ── 地圖側：圖層效果（不畫東西）＋桌機頂部切換列 ───────────────────
/**
 * 鄉鎮檔案開著時掛在 App 的地圖元件：掛六角格圖層、移動鏡頭（元件卸載＝關閉＝全部拆掉）。
 * 桌機另在地圖上方畫「六角格」切換列與圖例（手機的切換與圖例放在底部面板的檔案頂端）。
 */
export default function TownProfileMap({ mapRef, styleId, isDark, isMobile, leftInset }: { mapRef: React.RefObject<MapboxMap | null>; styleId: string; isDark: boolean; isMobile: boolean; leftInset: number }) {
  const { profileCode, profileLayer } = useTerritory();
  const { state } = useTownProfiles();
  const T = useTerritoryText();
  const i18n = useLocale();
  const { list } = useTerritoryModel(true);
  const data = state.status === "ready" ? state.data : null;
  const town = data ? profileOf(data, profileCode) : null;
  const transitAttr = useMemo(() => list.find((a) => a.key === TRANSIT_LEVEL_KEY) ?? null, [list]);
  const padding: CameraPadding = useMemo(() => (isMobile
    ? { top: 130, bottom: Math.round(window.innerHeight * 0.55), left: 24, right: 24 }
    // 上緣讓出頂部切換列（單行＋橫排圖例），左讓出輪廓面板，右讓出檔案面板與右側工具欄
    : { top: MAPBAR_TOP + MAPBAR_H + 16, bottom: 110, left: leftInset + TERRITORY_PANEL_W + 24, right: Math.min(PROFILE_WIDTH, window.innerWidth * 0.92) + 100 }), [isMobile, leftInset]);
  // 沒有這個鄉鎮的檔案時不動地圖
  const bbox = town?.bbox ?? null;
  return (
    <>
      {bbox && profileCode && <HexEffects mapRef={mapRef} styleId={styleId} code={profileCode} bbox={bbox} layer={profileLayer} isDark={isDark} transitAttr={transitAttr} padding={padding} />}
      {!isMobile && town && (
        <div className="tp-mapbar" style={{ left: leftInset + TERRITORY_PANEL_W + 12, maxWidth: Math.max(240, Math.min(420, window.innerWidth - (leftInset + TERRITORY_PANEL_W + 12) - Math.min(PROFILE_WIDTH, window.innerWidth * 0.92) - 100)), background: isDark ? SURFACE.strong : LIGHT.surfacePanel, borderColor: isDark ? COLORS.borderMid ?? "rgba(255,255,255,0.18)" : LIGHT.border, color: isDark ? COLORS.textStrong : LIGHT.textStrong }}>
          <LayerSwitch T={T} layer={profileLayer} t={{ muted: isDark ? COLORS.textMuted : LIGHT.textMuted }} />
          <HexLegend note={false} layer={profileLayer} isDark={isDark} T={T} fmt={(n) => i18n.formatNumber(n, { maximumFractionDigits: 0 })} transitAttr={transitAttr ?? fallbackTransitAttr()} />
        </div>
      )}
    </>
  );
}

function HexEffects(props: { mapRef: React.RefObject<MapboxMap | null>; styleId: string; code: string; bbox: [number, number, number, number]; layer: ProfileLayer; isDark: boolean; transitAttr: ReturnType<typeof fallbackTransitAttr> | null; padding: CameraPadding }) {
  useTownProfileHexLayer(props.mapRef, props.styleId, props);
  return null;
}

// ── 面板 ──────────────────────────────────────────────────────────
export function TownProfilePanel({ isDark, variant }: { isDark: boolean; variant: "dock" | "sheet" }) {
  const { profileCode, profileLayer } = useTerritory();
  const { state, retry } = useTownProfiles();
  const data = state.status === "ready" ? state.data : null;
  const ctx = useProfileCtx(data);
  const T = useTerritoryText();
  const i18n = useLocale();
  const { list } = useTerritoryModel(true);
  const palette = isDark ? DARK_FEATURE : LIGHT_FEATURE;
  const bodyRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const close = useCallback(() => territoryStore.closeProfile(), []);
  const transitAttr = useMemo(() => list.find((a) => a.key === TRANSIT_LEVEL_KEY) ?? fallbackTransitAttr(), [list]);

  // Esc 關閉（回到原本的卡片）；開啟時把焦點移到標題，鍵盤與讀屏使用者直接進到檔案
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, []);
  // 換鄉鎮（點相似鄉鎮）：捲回頂端
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [profileCode]);

  const town: TownProfile | null = data ? profileOf(data, profileCode) : null;
  const model = useMemo(() => {
    if (!town || !ctx || !profileCode) return null;
    return {
      title: townTitle(town, profileCode, ctx),
      lead: leadSentence(town, ctx, profileCode),
      sections: buildSections(town, ctx),
      hi: hiLoRows(town.hi, town, ctx),
      lo: hiLoRows(town.lo, town, ctx),
      sim: similarTowns(town, ctx),
      self: similarRow(town, profileCode, ctx),
      cols: (["reg_pop", "old", "bed", "bus", "st_pir_std"] as const).map((id) => shortName(ctx.t, id) ?? id),
    };
  }, [town, ctx, profileCode]);

  const axes: RadarAxis[] | null = useMemo(() => (town ? SCORE_KEYS.map((key, i) => ({ key, label: T.scoreLabel(key), state: scoreState(town.sc[i] ?? [null, null]) })) : null), [town, T]);

  const box: CSSProperties = variant === "dock"
    ? { position: "relative", width: PROFILE_WIDTH, maxWidth: "92vw", minHeight: 0 }
    : { position: "relative", width: "100%", minHeight: 0 };
  return (
    <FeatureThemeProvider palette={palette}>
      <section
        className={`territory-profile tp-${variant}`} aria-label={T.profileAria}
        style={{
          ...box, display: "flex", flexDirection: "column", fontFamily: FONT_CJK, color: palette.textDefault,
          background: isDark ? SURFACE.solid : LIGHT.surfacePanel, border: `1px solid ${isDark ? "rgba(100, 170, 255, 0.25)" : LIGHT.border}`, borderRadius: RADIUS.xl,
          backdropFilter: variant === "dock" ? "blur(14px)" : undefined,
        }}
      >
        <header style={{ padding: "12px 44px 10px 16px", borderBottom: `1px solid ${palette.border}`, flexShrink: 0 }}>
          <button type="button" className="territory-btn tp-close" aria-label={T.profileClose} title={`${T.profileClose}（Esc）`} onClick={close} style={{ color: palette.textMuted }}>
            <X size={16} aria-hidden />
          </button>
          <div style={{ fontSize: FONT_SIZE.sm, letterSpacing: 1, color: palette.textDim }}>{T.profileEyebrow}</div>
          <h2 ref={headRef} tabIndex={-1} className="tp-title" style={{ margin: "2px 0 0", fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: isDark ? COLORS.accent : LIGHT.accent }}>
            {model?.title ?? (state.status === "loading" ? T.profileLoading : T.profileAria)}
            {town?.ty && <span style={{ marginLeft: 8, verticalAlign: 3, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.regular, color: palette.textMuted, border: `1px solid ${palette.border}`, borderRadius: RADIUS.md, padding: "1px 6px" }}>{T.unitType(town.ty)}</span>}
          </h2>
          {model && <p style={{ margin: "8px 0 0", fontSize: FONT_SIZE.lg, lineHeight: 1.65, color: palette.textStrong }}>{model.lead}</p>}
        </header>

        <div ref={bodyRef} className="layer-sidebar-scroll tp-body">
          {variant === "sheet" && town && (
            <div style={{ marginBottom: SPACING.lg, display: "flex", flexDirection: "column", gap: SPACING.sm }}>
              <LayerSwitch T={T} layer={profileLayer} t={{ muted: palette.textMuted }} />
              <HexLegend note layer={profileLayer} isDark={isDark} T={T} fmt={(n) => i18n.formatNumber(n, { maximumFractionDigits: 0 })} transitAttr={transitAttr} />
            </div>
          )}
          {state.status === "loading" && <div role="status" style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileLoading}</div>}
          {state.status === "error" && (
            <div role="alert" style={{ fontSize: FONT_SIZE.md, color: isDark ? COLORS.statusErr : LIGHT.statusErr, display: "flex", gap: SPACING.md, alignItems: "center" }}>
              {T.profileLoadFailed}
              <button type="button" className="territory-btn tp-layer" onClick={retry}>{T.profileRetry}</button>
            </div>
          )}
          {data && !town && <div role="status" style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileNotFound}</div>}
          {model && axes && town && (
            <>
              <div className="tp-top">
                <Radar axes={axes} isDark={isDark} T={T} size={RADAR_SIZE} />
                <div className="tp-hilo">
                  <HiLo heading={T.profileHiHeading} rows={model.hi} t={palette} />
                  <HiLo heading={T.profileLoHeading} rows={model.lo} t={palette} />
                </div>
              </div>
              {model.sections.map((s) => (
                <section key={s.id} className="tp-sec" aria-labelledby={`tp-h-${s.id}`} style={{ borderTop: `1px solid ${palette.border}` }}>
                  <h3 id={`tp-h-${s.id}`} style={{ margin: "0 0 4px", fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: palette.textStrong }}>{s.heading}</h3>
                  {s.intro && <p style={{ margin: "0 0 6px", fontSize: FONT_SIZE.md, lineHeight: 1.6, color: palette.textDefault }}>{s.intro}</p>}
                  {s.rows.map((r) => <Row key={r.id} row={r} t={palette} />)}
                  {s.notes.map((n) => <div key={n} style={{ fontSize: FONT_SIZE.sm, color: palette.textDim, lineHeight: 1.5, marginTop: 3 }}>{n}</div>)}
                </section>
              ))}
              <section className="tp-sec" aria-labelledby="tp-h-sim" style={{ borderTop: `1px solid ${palette.border}` }}>
                <h3 id="tp-h-sim" style={{ margin: "0 0 6px", fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: palette.textStrong }}>{T.profileSimHeading}</h3>
                {model.sim.length === 0 ? <div style={{ fontSize: FONT_SIZE.md, color: palette.textDim }}>{T.profileSimNone}</div> : (
                  <div className="tp-simtable" role="table" aria-label={T.profileTableAria} style={{ borderColor: palette.border }}>
                    <div className="tp-simrow tp-simhead" role="row" style={{ color: palette.textMuted, borderColor: palette.border }}>
                      <span role="columnheader" />
                      {model.cols.map((c) => <span key={c} role="columnheader">{c}</span>)}
                    </div>
                    {[model.self, ...model.sim].map((s, idx) => (
                      <div key={s.code} className="tp-simrow" role="row" data-self={idx === 0} style={{ borderColor: palette.border, background: idx === 0 ? palette.bgSubtle : undefined }}>
                        {idx === 0 ? (
                          <span role="rowheader" className="tp-simname"><b style={{ color: palette.textStrong }}>{s.name}</b><em style={{ color: palette.textDim }}>{T.profileTableSelf}</em></span>
                        ) : (
                          <button type="button" role="rowheader" className="territory-btn tp-simname tp-simlink" aria-label={T.profileSimGo(s.name)} title={T.profileSimGo(s.name)} onClick={() => territoryStore.openProfile(s.code)} style={{ color: isDark ? COLORS.accent : LIGHT.accent }}>{s.name}</button>
                        )}
                        {[s.pop, s.old, s.bed, s.bus, s.pir].map((v, k) => (
                          <span key={k} role="cell" style={{ fontFamily: v === null ? FONT_CJK : FONT_DATA, color: v === null ? palette.textDim : palette.textStrong }}>{v ?? T.uncovered}</span>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ fontSize: FONT_SIZE.sm, color: palette.textDim, lineHeight: 1.5, marginTop: 4 }}>{model.sim.length < 3 && model.sim.length > 0 ? T.profileSimFew : T.profileSimNote}</div>
              </section>
              <div className="tp-sec" style={{ borderTop: `1px solid ${palette.border}` }}>
                <CardDisclosure label={T.profileSrcSummary}>
                  <SourceBlock total={data?._schema.n_towns ?? 0} T={T} color={palette.textDim} />
                </CardDisclosure>
              </div>
            </>
          )}
        </div>
      </section>
    </FeatureThemeProvider>
  );
}

function SourceBlock({ total, T, color }: { total: number; T: TerritoryText; color: string }): ReactNode {
  return (
    <div style={{ fontSize: FONT_SIZE.sm, color, lineHeight: 1.5 }}>
      <p style={{ margin: "0 0 4px" }}>{T.profileSrcRank(total)}</p>
      <p style={{ margin: "0 0 4px" }}>{T.profileSrcPopulation}</p>
      <p style={{ margin: 0 }}>{T.profileSrcList}</p>
    </div>
  );
}
