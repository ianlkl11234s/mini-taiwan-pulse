/**
 * 「領土卡」（版型 D 的雷達卡）：點一格／鄉鎮／村里後停靠在右下（同 FeatureInfoPanel 位置與 B 版外殼，spec §5.2），
 * 高度吃滿右下停靠區（扣掉圖例與比例尺）。
 *   頂端：地名（鄉鎮／村里加類型徽章）→ 六軸雷達（跟著排名範圍）→ 六個等級徽章（3×2）→ 選中大類的細項與組成比例條 → 來源行。
 * 值是點擊當下的磚內屬性快照（territoryStore.selected）。三種狀態分開畫：S–D、沒有（原始值 0，灰）、未涵蓋（斜線，不當 D 或 0）。
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";
import { Row, Title } from "../components/featureInfo/shared";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, useFeatureTheme } from "../components/featureInfo/featureTheme";
import { COLORS, FONT_CJK, FONT_DATA, FONT_SIZE, FONT_WEIGHT, LIGHT, RADIUS, SPACING, SURFACE } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { placeName } from "../i18n/placeText";
import { SOURCE_LABEL_I18N } from "./sourceLabelTranslations";
import { SCORE_TEXT_I18N } from "./cardTextTranslations";
import { loadTownProfiles } from "./townProfileModel";
import { beatCaption, eyebrowText, useTerritoryText, type TerritoryText } from "./territoryText";
import {
  attrFormula, attrHint, attrShortName, availableAtRes, borrowedFromRes, buildColorScale, isStateMain, stateFamilyOf, stateScoreField, townValueTag, industryGroupOf, dominantResource, formatAttrValue, gradeColor, gradeStateOf, gradeThresholds, groupItems,
  groupsWithData, INDUSTRY_SPEC_KEY, SCORE_KEYS, isScoreKey, levelFormula, levelNote, levelOf, natureOf, noneFill, RESOURCE_COMPOSITION_KEY, scoreFieldFor, SPEC_DETAIL_KEYS,
  territoryLang, TRANSIT_LEVEL_KEY, unavailableReason,
  type GradeState, type TerritoryLang, type RankScope, type ScoreKey, type TerritoryAttribute, type TerritoryLevel, type TerritoryMode, type TerritoryRes,
} from "./territoryAttributes";
import { territoryStore, useTerritory } from "./territoryStore";
import { compositionLabel, useTerritoryModel } from "./useTerritoryAttributes";
import "./territory.css";

const present = (v: unknown) => v !== undefined && v !== null && v !== "";
/** 等寬字只給純數字（spec §4.1）：值含中文單位時不用 mono */
const CJK = /[㐀-鿿]/;
const monoOk = (s: string | null) => s !== null && !CJK.test(s);

export function TerritoryCard({ isDark }: { isDark: boolean }) {
  const { open, selected, profileCode } = useTerritory();
  const T = useTerritoryText();
  if (!open || !selected || profileCode) return null;
  const palette = isDark ? DARK_FEATURE : LIGHT_FEATURE;
  return (
    <FeatureThemeProvider palette={palette}>
      <div
        className="territory-card"
        style={{
          position: "relative", width: 280, maxWidth: "92vw", maxHeight: "100%", minHeight: 0,
          display: "flex", flexDirection: "column",
          background: isDark ? SURFACE.strong : LIGHT.surfacePanel,
          backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
          border: `1px solid ${isDark ? "rgba(100, 170, 255, 0.25)" : LIGHT.border}`,
          borderRadius: RADIUS.xl, padding: "12px 14px", fontFamily: FONT_CJK,
          "--fi-border-soft": palette.borderSoft,
        } as CSSProperties}
      >
        <button type="button" aria-label={T.cardClose} title={T.cardClose} onClick={() => territoryStore.select(null)}
          style={{ position: "absolute", top: 8, right: 8, background: "none", border: "none", color: palette.textDim, cursor: "pointer", padding: 2, display: "flex" }}>
          <X size={14} />
        </button>
        <CardBody props={selected} isDark={isDark} />
      </div>
    </FeatureThemeProvider>
  );
}

/**
 * 卡片標題的地名。英文：鄉鎮用 town_profiles 的官方英譯（與鄉鎮檔案同源，載入前先用地名表），縣市用地名表；
 * 日文保留漢字。村里名沒有官方英譯，原樣顯示。
 */
function useCardPlace(props: Record<string, unknown>): string {
  const i18n = useLocale();
  const T = useTerritoryText();
  const lang = territoryLang(i18n.active);
  const code = typeof props.town_code === "string" ? props.town_code : "";
  const [en, setEn] = useState<{ code: string; name: string } | null>(null);
  useEffect(() => {
    if (lang !== "en" || !code) return;
    let cancelled = false;
    loadTownProfiles(T.profileLoadingLabel).then((d) => { const n = d.towns[code]?.en; if (!cancelled && n) setEn({ code, name: n }); }, () => {});
    return () => { cancelled = true; };
  }, [lang, code, T.profileLoadingLabel]);
  const county = present(props.county) ? String(props.county) : "";
  const town = present(props.town) ? String(props.town) : "";
  const village = present(props.village) ? String(props.village) : "";
  if (lang !== "en") return [county, town, village].filter(Boolean).join(" ");
  const countyEn = county ? placeName(county, i18n, code ? code.slice(0, 5) : null) : "";
  const townEn = town ? (en && en.code === code ? en.name : placeName(town, i18n, code || null)) : "";
  const head = [townEn, countyEn].filter(Boolean).join(", ");
  return village ? `${village}, ${head}` : head;
}

function CardBody({ props, isDark }: { props: Record<string, unknown>; isDark: boolean }) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const { formatNumber } = useLocale();
  const { rankScope, mode, group, profileReturnFocus } = useTerritory();
  const openRef = useRef<HTMLButtonElement>(null);
  // 關閉鄉鎮檔案（按鈕或 Esc）後，焦點回到這顆入口按鈕
  useEffect(() => {
    if (profileReturnFocus && openRef.current) { openRef.current.focus(); territoryStore.ackReturnFocus(); }
  }, [profileReturnFocus]);
  const { list, groups: fileGroups } = useTerritoryModel(true);
  const res = Number(props.res);
  const level = levelOf(mode, res as TerritoryRes);
  const place = useCardPlace(props) || T.uncovered;
  const accent = isDark ? COLORS.accent : LIGHT.accent;
  const unitType = mode !== "grid" ? T.unitType(props.unit_type) : null;
  const byKey = useMemo(() => new Map(list.map((a) => [a.key, a] as const)), [list]);
  const groups = useMemo(() => groupsWithData(list, fileGroups), [list, fileGroups]);
  const current = groups.includes(group) ? group : groups[0] ?? group;

  // 六個標籤（站主拍板名稱；不叫治安），順序＝雷達軸順序
  const axes: RadarAxis[] = SCORE_KEYS.map((key) => {
    const field = scoreFieldFor(key, rankScope);
    return { key, label: T.scoreLabel(key), state: gradeStateOf(props, field, gradeThresholds(byKey.get(field) ?? byKey.get(key))) };
  });

  return (
    <>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, letterSpacing: 1.2, marginBottom: 6, flexShrink: 0 }}>
        {eyebrowText(T, mode, res)}{rankScope !== "nation" ? ` · ${T.scopeName(rankScope)}` : ""}
      </div>
      <div style={{ paddingRight: 16, flexShrink: 0, display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}><Title color={accent}>{place}</Title></div>
        {unitType && (
          <span title={props.unit_type_src === "area" ? `${T.unitTypeNote}；${T.unitTypeArea}` : T.unitTypeNote} style={{ flexShrink: 0, fontSize: FONT_SIZE.xs, color: t.textMuted, border: `1px solid ${t.border}`, borderRadius: RADIUS.sm, padding: "1px 5px", marginBottom: 4 }}>{unitType}</span>
        )}
      </div>
      {typeof props.town_code === "string" && props.town_code && (
        <button ref={openRef} type="button" data-tp="open" className="territory-btn territory-profile-open" aria-label={T.profileOpenAria(place)} onClick={() => territoryStore.openProfile(String(props.town_code))}>
          {T.profileOpen}
        </button>
      )}
      {/* 雷達與等級徽章固定在卡片上半（不隨細項捲走）；矮視窗時雷達由 CSS 縮小（territory.css） */}
      <div style={{ flexShrink: 0 }}>
        <Radar axes={axes} isDark={isDark} T={T} />
        {/* 六個徽章排 3×2（卡片內寬約 252px，一列三個標籤才不會被截） */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px 6px", marginTop: 2 }}>
          {axes.map((ax) => <GradeBadge key={ax.key} axis={ax} isDark={isDark} T={T} borrowed={ax.key === "score_wealth" ? borrowedFromRes(props, scoreFieldFor(ax.key, rankScope)) : null} />)}
        </div>
      </div>
      <div className="layer-sidebar-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
        <GroupDetail group={current} list={list} props={props} level={level} mode={mode} rankScope={rankScope} isDark={isDark} formatNumber={formatNumber} />
      </div>
    </>
  );
}

// ── 雷達圖（SVG 自畫，不加套件）────────────────────────────────────
export interface RadarAxis { key: ScoreKey; label: string; state: GradeState }

// 寬度留給左右兩軸的標籤（英文「Not covered」約 62px，252 寬時右軸被裁）
const DEFAULT_RADAR = { w: 272, h: 200, r: 56 };

/**
 * 6 軸雷達：半徑＝分數／100；環線畫在等級分界（15／40／70／90）與 100。
 * 軸標籤估寬超過該側可用寬度時在空白處折成兩行（英文），不讓 viewBox 邊緣裁掉。
 * 未涵蓋的軸畫虛線、不畫點，也不把形狀縮到中心（只連相鄰兩軸都有值的那幾塊扇形）；沒有（原始值 0）畫在中心的灰點。
 */
export function Radar({ axes, isDark, T, size }: { axes: RadarAxis[]; isDark: boolean; T: TerritoryText; size?: { w: number; h: number; r: number } }) {
  const RADAR_W = size?.w ?? DEFAULT_RADAR.w;
  const RADAR_H = size?.h ?? DEFAULT_RADAR.h;
  const RADAR_R = size?.r ?? DEFAULT_RADAR.r;
  const t = useFeatureTheme();
  const cx = RADAR_W / 2;
  const cy = RADAR_H / 2;
  const n = axes.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const at = (i: number, r: number): [number, number] => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];
  const th = gradeThresholds(null);
  const rings = [th.C, th.B, th.A, th.S, 100];
  const ringPts = (k: number) => axes.map((_, i) => at(i, (RADAR_R * k) / 100).join(",")).join(" ");
  const valueR = (s: GradeState) => (s.state === "grade" ? (RADAR_R * Math.max(0, Math.min(100, s.score))) / 100 : s.state === "none" ? 0 : null);
  const pts = axes.map((ax, i) => { const r = valueR(ax.state); return r === null ? null : at(i, r); });
  const color = isDark ? COLORS.accent : LIGHT.accent;
  const wedges: string[] = [];
  const edges: [[number, number], [number, number]][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    if (a && b) {
      wedges.push(`${cx},${cy} ${a.join(",")} ${b.join(",")}`);
      edges.push([a, b]);
    }
  }
  const summary = axes.map((ax) => `${ax.label} ${stateText(ax.state, T)}`).join("、");
  return (
    <svg className="territory-radar" role="img" aria-label={`${T.radarLabel}：${summary}`} width="100%" viewBox={`0 0 ${RADAR_W} ${RADAR_H}`} style={{ maxWidth: RADAR_W, margin: "0 auto" }}>
      {rings.map((k) => <polygon key={k} points={ringPts(k)} fill="none" stroke={k === 100 ? t.border : t.borderSoft} strokeWidth={1} />)}
      {axes.map((ax, i) => {
        const [x, y] = at(i, RADAR_R);
        return <line key={ax.key} x1={cx} y1={cy} x2={x} y2={y} stroke={t.border} strokeDasharray={ax.state.state === "uncovered" ? "2 3" : undefined} />;
      })}
      {wedges.map((w) => <polygon key={w} points={w} fill={color} fillOpacity={0.22} stroke="none" />)}
      {edges.map(([a, b]) => <line key={`${a.join()}-${b.join()}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={1.6} />)}
      {axes.map((ax, i) => {
        const p = pts[i];
        if (!p) return null;
        const fill = ax.state.state === "grade" ? gradeColor(ax.key, ax.state.grade, isDark) : noneFill(isDark);
        return <circle key={ax.key} cx={p[0]} cy={p[1]} r={3} fill={fill} stroke={color} strokeWidth={1} />;
      })}
      {axes.map((ax, i) => {
        const [x, y] = at(i, RADAR_R + 12);
        const anchor = Math.abs(x - cx) < 1 ? "middle" : x > cx ? "start" : "end";
        const room = anchor === "middle" ? RADAR_W : anchor === "start" ? RADAR_W - x : x;
        const lines = labelLines(ax.label, room - 2, FONT_SIZE.sm);
        // 上半的軸往上長（多一行就整組上移 11），下半的往下長
        const up = y < cy - 1;
        const dy = (up ? -8 - (lines.length - 1) * 11 : y > cy + 1 ? 8 : 0);
        return (
          <g key={ax.key}>
            <text x={x} y={y + dy - 1} textAnchor={anchor} fontSize={FONT_SIZE.sm} fill={t.textMuted} fontFamily={FONT_CJK}>
              {lines.map((ln, k) => <tspan key={k} x={x} dy={k === 0 ? 0 : 11}>{ln}</tspan>)}
            </text>
            <text x={x} y={y + dy + 11 + (lines.length - 1) * 11} textAnchor={anchor} fontSize={FONT_SIZE.sm} fontWeight={FONT_WEIGHT.bold}
              fill={ax.state.state === "grade" ? t.textStrong : t.textDim} fontFamily={ax.state.state === "grade" ? FONT_DATA : FONT_CJK}>
              {stateText(ax.state, T)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 估字寬（中日文一字＝字級、其他約 0.58 字級）；超過可用寬度就在最接近中間的空白折兩行 */
function labelLines(label: string, room: number, size: number): string[] {
  const width = (s: string) => [...s].reduce((w, ch) => w + (/[^\x00-\x7f]/.test(ch) ? size : size * 0.58), 0);
  if (width(label) <= room || !label.includes(" ")) return [label];
  const mid = label.length / 2;
  const cut = [...label.matchAll(/ /g)].map((m) => m.index!).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]!;
  return [label.slice(0, cut), label.slice(cut + 1)];
}

/** 分數顯示到 0.1（attributes.json 輸出就是四捨五入到 0.1），不再四捨五入成整數 */
const fmtScore = (v: number) => String(Math.round(v * 10) / 10);

function stateText(s: GradeState, T: TerritoryText): string {
  return s.state === "grade" ? `${s.grade} ${fmtScore(s.score)}` : s.state === "none" ? T.gradeNone : T.uncovered;
}

/**
 * 等級徽章（六個排 3×2）：等級大字＋分數小字同一格（等級色底）；沒有＝實心灰；未涵蓋＝斜線底「—」。
 * 分數寫在格內、不另起一行，兩列徽章少佔約 30px，留給下方細項（1440×900 卡片與圖例同時開著時）。
 */
function GradeBadge({ axis, isDark, T, borrowed }: { axis: RadarAxis; isDark: boolean; T: TerritoryText; borrowed: number | null }) {
  const t = useFeatureTheme();
  const s = axis.state;
  const box: CSSProperties = {
    height: 24, borderRadius: RADIUS.md, display: "flex", alignItems: "baseline", justifyContent: "center", gap: 4, paddingTop: 3,
    fontFamily: FONT_DATA, fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, borderWidth: 1, borderStyle: "solid", borderColor: t.border,
  };
  const scoreText: CSSProperties = { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.regular, fontVariantNumeric: "tabular-nums" };
  const star = borrowed !== null ? "*" : "";
  let face: ReactNode;
  if (s.state === "grade") {
    const bg = gradeColor(axis.key, s.grade, isDark);
    face = <div style={{ ...box, background: bg, borderColor: "transparent", color: readableOn(bg) }}>{s.grade}<span style={scoreText}>{fmtScore(s.score)}{star}</span></div>;
  } else if (s.state === "none") {
    face = <div style={{ ...box, background: noneFill(isDark), borderColor: "transparent", color: isDark ? COLORS.textStrong : LIGHT.textStrong, fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm }}>{T.gradeNone}</div>;
  } else {
    face = <div title={T.uncovered} style={{ ...box, color: t.textDim, backgroundImage: `repeating-linear-gradient(135deg, transparent 0 4px, ${t.border} 4px 5px)` }}>—</div>;
  }
  return (
    <div aria-label={T.gradeAria(axis.label, stateText(s, T))} title={borrowed !== null ? T.fromNeighbourAt(T.resLabel(borrowed) ?? "") : undefined} style={{ textAlign: "center", minWidth: 0 }}>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textMuted, marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{axis.label}</div>
      {face}
    </div>
  );
}

/** 等級色上的字：淺色底用深字、深色底用白字（相對亮度門檻 0.5） */
function readableOn(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return COLORS.textStrong;
  const [r, g, b] = [0, 2, 4].map((k) => parseInt(m[1]!.slice(k, k + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? LIGHT.textStrong : COLORS.textStrong;
}

// ── 狀態大類：主值＋等級＋輔助數字＋說明 ─────────────────────────────

/**
 * 一個狀態主屬性（人口增減、30 坪房子、在地工作量、室內避難收容量、發電÷用電）：
 *   主值（鄉鎮值／全市的值小標）→ 等級（只有 graded 者；排名在鄉鎮層算，所以「贏過 N% 的鄉鎮」）→ 輔助數字 → 來源層級／位置未確認提示 → 「說明」收合鈕。
 * 卡片先給數字：說明文字（formula）預設收合，點了才展開；一行短提示（年數越少等級越高、借縣市值、位置未確認）常駐。
 * 主值 null＝未涵蓋，不畫等級；沒有等級的屬性（在地工作量、發電÷用電）不出等級列。
 */
function StateBlock({ attr: a, parts, props, level, mode, rankScope, area, isDark, formatNumber }: {
  attr: TerritoryAttribute; isDark: boolean; parts: TerritoryAttribute[]; props: Record<string, unknown>; level: TerritoryLevel; mode: TerritoryMode; rankScope: RankScope;
  /** 縣市內／同類型排名時的範圍名（沒有就寫全台） */
  area: string | null;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const here = availableAtRes(a, level);
  const hasValue = here && present(props[a.key]);
  const field = hasValue ? stateScoreField(a, rankScope) : null;
  const grade = field ? gradeStateOf(props, field) : null;
  const formula = attrFormula(a, lang);
  const notes: string[] = [];
  if (hasValue && a.key === "st_pir_std") {
    if (props.st_pir_price_src === "county") notes.push(T.statePriceFromCounty);
    if (props.st_rent_src === "county") notes.push(T.stateRentFromCounty);
  }
  return (
    <div style={{ padding: "3px 0 5px", borderBottom: `1px solid ${t.borderSoft}` }}>
      <ValueRow attr={a} props={props} level={level} mode={mode} formatNumber={formatNumber} />
      {grade && grade.state === "grade" && (rankScope === "nation" || area) && (
        <Row label={T.stateGradeLabel} value={T.stateGradeLine(grade.grade, fmtScore(grade.score), beatCaption(T, "town", Math.floor(grade.score), rankScope === "nation" ? null : area))} />
      )}
      {hasValue && a.key === "st_pir_std" && a.higher_is === "worse" && <SmallNote text={T.legendFewerBetter} />}
      {/* 輔助數字不跟主值走：主值未涵蓋時（金門的發電÷用電）用電量仍有值，各列自己寫值或未涵蓋 */}
      {hasValue && a.key === "st_care_beds_per100" && Number(props[a.key]) === 0 && <SmallNote text={T.stateCareNone} />}
      {here && parts.map((p) => (p.kind === "flag"
        ? (Number(props[p.key]) === 1 && present(props[p.key]) ? <SmallNote key={p.key} text={p.key === "st_transit_low_registry" ? T.stateTransitLowRegistry : T.statePowerLocUncertain} warnColor={isDark ? COLORS.statusWarn : LIGHT.statusWarn} /> : null)
        : <AuxRow key={p.key} attr={p} props={props} level={level} formatNumber={formatNumber} lang={lang} />))}
      {notes.map((n) => <SmallNote key={n} text={n} />)}
      {formula && (
        <CardDisclosure label={T.stateExplain} ariaLabel={T.stateExplainAria(attrShortName(a, lang))}>
          <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, lineHeight: 1.4 }}>{formula}</div>
        </CardDisclosure>
      )}
    </div>
  );
}

/** 輔助數字一列：比主值小一級的字，縮排；null＝未涵蓋 */
function AuxRow({ attr: a, props, level, formatNumber, lang }: {
  attr: TerritoryAttribute; props: Record<string, unknown>; level: TerritoryLevel; lang: TerritoryLang;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const shown = availableAtRes(a, level) ? formatAttrValue(a, props[a.key], formatNumber, { lang, yes: T.flagYes, no: T.flagNo }) : null;
  return (
    <div title={attrHint(a, level, lang)} style={{ display: "flex", gap: SPACING.sm, fontSize: FONT_SIZE.xs, lineHeight: 1.35, padding: `0 0 0 ${SPACING.md}px` }}>
      <span style={{ flex: 1, minWidth: 0, color: t.textMuted }}>{attrShortName(a, lang)}</span>
      <span style={{ color: shown ? t.textStrong : t.textDim, fontFamily: monoOk(shown) ? FONT_DATA : FONT_CJK, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{shown ?? T.uncovered}</span>
    </div>
  );
}

// ── 選中大類的細項 ────────────────────────────────────────────────

function GroupDetail({ group, list, props, level, mode, rankScope, isDark, formatNumber }: {
  group: string; list: TerritoryAttribute[]; props: Record<string, unknown>; level: TerritoryLevel; mode: TerritoryMode; rankScope: RankScope; isDark: boolean;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const i18n = useLocale();
  const lang = territoryLang(i18n.active);
  const { main, parts } = useMemo(() => groupItems(list, group), [list, group]);
  const sources = groupSources([...main, ...[...parts.values()].flat()], lang, T);
  const county = present(props.county) ? (lang === "zh-TW" ? String(props.county) : placeName(String(props.county), i18n)) : null;
  const unitTypeName = T.unitType(props.unit_type);
  const area = rankScope === "county" ? county : rankScope === "type" ? (unitTypeName ? `${T.rankType}（${unitTypeName}）` : null) : null;

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: t.textStrong, borderBottom: `1px solid ${t.border}`, paddingBottom: 3, marginBottom: 2 }}>
        {T.groupName(group)}<span style={{ fontWeight: FONT_WEIGHT.regular, color: t.textDim, marginLeft: 6, fontSize: FONT_SIZE.xs }}>{T.groupDesc(group)}</span>
      </div>
      {main.filter((a) => !SPEC_DETAIL_KEYS.includes(a.key)).map((a) => {
        const nature = natureOf(a);
        if (nature === "strength" && isScoreKey(a.key)) {
          const field = scoreFieldFor(a.key, rankScope);
          const s = gradeStateOf(props, field);
          // 土地安穩度：風險相同者同分在最高（大量 100 分），而且算法可能改成只在有風險的格子間排名，
          // 「贏過 N%」不成立 → 只寫等級與分數，不假設分數＝百分位
          const beat = a.key !== "score_stability";
          const caption = beat && s.state === "grade" && !(rankScope !== "nation" && !area) ? beatCaption(T, mode, Math.floor(s.score), area) : stateText(s, T);
          const borrowed = borrowedFromRes(props, field);
          return (
            <div key={a.key}>
              <Row label={T.scoreLabel(a.key as ScoreKey)} value={caption} color={s.state === "grade" ? undefined : t.textDim} title={[levelNote(a, level), levelFormula(a, level)].filter((x): x is string => !!x).map((x) => (lang === "zh-TW" ? x : SCORE_TEXT_I18N[x]?.[lang] ?? x)).join("\n") || undefined} />
              {borrowed !== null && <SmallNote text={T.fromNeighbourAt(T.resLabel(borrowed) ?? "")} />}
              {a.key === "score_stability" && <SmallNote text={T.stabilityScope} />}
            </div>
          );
        }
        if (isStateMain(a.key)) {
          return <StateBlock key={a.key} attr={a} parts={parts.get(a.key) ?? []} props={props} level={level} mode={mode} rankScope={rankScope} area={area} isDark={isDark} formatNumber={formatNumber} />;
        }
        if (nature === "composition") {
          return <CompositionBlock key={a.key} attr={a} parts={parts.get(a.key) ?? []} props={props} level={level} isDark={isDark} formatNumber={formatNumber}
            specAttr={a.key === "biz_top_div" ? list.find((x) => x.key === INDUSTRY_SPEC_KEY) ?? null : null} />;
        }
        if (nature === "flag" && availableAtRes(a, level) && Number(props[a.key]) === 1 && present(props[a.key])) {
          // 旗標成立：直接寫成一句（例「近十年崩塌面積擴大」），不寫「…：是」
          return <FlagLine key={a.key} text={attrShortName(a, lang)} isDark={isDark} />;
        }
        return <ValueRow key={a.key} attr={a} props={props} level={level} mode={mode} formatNumber={formatNumber} />;
      })}
      {sources.length > 0 && group === STATE_GROUP && <StateSources sources={sources} />}
      {sources.length > 0 && group !== STATE_GROUP && (
        <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, marginTop: 6, lineHeight: 1.4, borderTop: `1px solid ${t.borderSoft}`, paddingTop: 5 }}>
          {sources.join("；")}
        </div>
      )}
    </div>
  );
}

function ValueRow({ attr: a, props, level, mode, formatNumber }: {
  attr: TerritoryAttribute; props: Record<string, unknown>; level: TerritoryLevel; mode: TerritoryMode;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const here = availableAtRes(a, level);
  const reason = unavailableReason(a, level);
  const hint = attrHint(a, level, lang);
  const shown = here ? (a.key === TRANSIT_LEVEL_KEY && present(props[a.key]) ? T.transitLevel(props[a.key]) : formatAttrValue(a, props[a.key], formatNumber, { lang, yes: T.flagYes, no: T.flagNo })) : null;
  const borrowed = borrowedFromRes(props, a.key);
  const tag = shown ? townValueTag(a, mode, props) : null;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Row label={attrShortName(a, lang)}
            value={shown ?? (here ? T.uncovered : reason === "zoomIn" ? T.zoomIn : reason === "zoomOut" ? T.zoomOut : T.notAtLevel)}
            color={shown ? undefined : t.textDim} mono={monoOk(shown)} title={hint} />
        </div>
        {a.kind === "village_value" && mode === "grid" && <SmallTag text={T.villageValue} />}
        {tag && <SmallTag text={tag === "city" ? T.cityValue : T.townValue} title={tag === "city" ? T.cityValueNote : T.townValueNote} />}
      </div>
      {borrowed !== null && <SmallNote text={T.fromNeighbourAt(T.resLabel(borrowed) ?? "")} />}
    </div>
  );
}

/**
 * 組成型：
 *   產業組成＝19 大類家數的堆疊比例條，列前 5 名＋「其他 N 類」（顏色同地圖類別色）；
 *   土地組成＝森林、農地、水域各一條比例條（三者可能重疊，合計可超過 100%，不能堆疊）；
 *   單位類型＝一列文字。
 */
function CompositionBlock({ attr, parts, props, level, isDark, formatNumber, specAttr }: {
  attr: TerritoryAttribute; parts: TerritoryAttribute[]; props: Record<string, unknown>; level: TerritoryLevel; isDark: boolean;
  /** 有特產欄（spec_div）時：產業組成底下加一句特產 */
  specAttr: TerritoryAttribute | null;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const label = compositionLabel(T, attr.key) ?? attr.label;
  const scale = useMemo(() => buildColorScale(attr, isDark, typeof level === "number" ? "grid" : level), [attr, isDark, level]);
  const colorOf = (value: string) => (scale.type === "categories" ? scale.entries.find((e) => e.value === value)?.color ?? scale.otherColor : t.textDim);
  const here = availableAtRes(attr, level);
  const head = (value: string, dim = false) => <Row label={label} value={value} color={dim ? t.textDim : undefined} />;

  if (!here) return head(unavailableReason(attr, level) === "notAtLevel" ? T.notAtLevel : unavailableReason(attr, level) === "zoomIn" ? T.zoomIn : T.zoomOut, true);

  if (attr.key === "unit_type") {
    const name = T.unitType(props.unit_type);
    return (
      <>
        {head(name ?? T.uncovered, !name)}
        {name && props.unit_type_src === "area" && <SmallNote text={T.unitTypeArea} />}
      </>
    );
  }

  if (attr.key === RESOURCE_COMPOSITION_KEY) {
    const dom = dominantResource(props);
    if (dom === null) return head(T.uncovered, true);
    const names: Record<string, string> = { forest_ratio: T.compForest, farm_ratio: T.compFarm, lake_ratio: T.compLake };
    return (
      <div style={{ padding: "3px 0" }}>
        {head(dom === "none" ? T.legendNoneResource : names[dom] ?? dom, dom === "none")}
        {parts.map((p) => {
          const v = Number(props[p.key]);
          const ok = present(props[p.key]) && Number.isFinite(v);
          return (
            <ShareBar key={p.key} name={names[p.key] ?? p.label} color={colorOf(p.key)} share={ok ? v : null}
              valueText={ok ? `${formatNumber(v * 100, { maximumFractionDigits: 1 })}%` : T.uncovered} />
          );
        })}
        <SmallNote text={T.resourceOverlap} />
      </div>
    );
  }

  // 產業組成：biz_div_X → 類別 X
  const values = parts.map((p) => ({ p, code: p.key.replace(/^biz_div_/, ""), v: Number(props[p.key]) })).filter((x) => present(props[x.p.key]) && Number.isFinite(x.v));
  if (values.length === 0) return head(T.uncovered, true);
  const total = values.reduce((n, x) => n + x.v, 0);
  if (total <= 0) return head(T.legendNoneIndustry, true);
  const sorted = values.filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5);
  const restSum = rest.reduce((n, x) => n + x.v, 0);
  const pct = (v: number) => `${formatNumber((v / total) * 100, { maximumFractionDigits: 1 })}%`;
  const specLevelOk = specAttr !== null && availableAtRes(specAttr, level);
  // 大類名：英日文取該類家數欄的 name_en／name_ja 去掉「firms／の会社数」（categories 只有中文 label）
  const catLabel = (code: string, fallback: string) => {
    const part = parts.find((p) => p.key === `biz_div_${code}`);
    if (lang !== "zh-TW" && part) return attrShortName(part, lang);
    const cats = Array.isArray(attr.categories) ? (attr.categories as { value?: unknown; label?: unknown }[]) : [];
    return String(cats.find((c) => String(c.value) === code)?.label ?? fallback);
  };
  /** 精確大類＋組名：「出版影音及資通訊業（知識服務）」 */
  const catWithGroup = (code: string, fallback: string) => {
    const g = industryGroupOf(code);
    return g ? T.industryWithGroup(catLabel(code, fallback), T.industryGroup(g)) : catLabel(code, fallback);
  };
  return (
    <div style={{ padding: "3px 0" }}>
      {head(catWithGroup(top[0]!.code, top[0]!.p.label))}
      <div role="img" aria-label={top.map((x) => `${catLabel(x.code, x.p.label)} ${pct(x.v)}`).join("、")}
        style={{ display: "flex", height: 8, borderRadius: RADIUS.pill, overflow: "hidden", background: t.bgStrong, margin: "3px 0 4px" }}>
        {top.map((x) => <span key={x.code} style={{ width: `${(x.v / total) * 100}%`, background: colorOf(x.code) }} />)}
        {rest.map((x) => <span key={x.code} style={{ width: `${(x.v / total) * 100}%`, background: colorOf(x.code) }} />)}
      </div>
      {top.map((x) => (
        <LegendLikeRow key={x.code} color={colorOf(x.code)} name={catLabel(x.code, attrShortName(x.p, lang))} value={T.bizShare(formatNumber(x.v), pct(x.v))} />
      ))}
      {/* 其他 N 類：比例條已各畫各的組色，這一列不放色塊（灰色只給「沒有」與「未涵蓋」） */}
      {rest.length > 0 && <LegendLikeRow color="transparent" name={T.bizOther(rest.length)} value={T.bizShare(formatNumber(restSum), pct(restSum))} />}
      {specLevelOk && <SpecialtyLine props={props} catLabel={catWithGroup} formatNumber={formatNumber} />}
    </div>
  );
}

/** 特產一句：「特產：○○業，是全台平均的 X.XX 倍（N 家）」＋門檻小字；沒有特產照實寫，不畫成某一類 */
function SpecialtyLine({ props, catLabel, formatNumber }: {
  props: Record<string, unknown>; catLabel: (code: string, fallback: string) => string;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const code = present(props[INDUSTRY_SPEC_KEY]) ? String(props[INDUSTRY_SPEC_KEY]) : null;
  const lq = Number(props.spec_lq);
  const n = Number(props.spec_n);
  const value = code && Number.isFinite(lq) && Number.isFinite(n)
    ? T.specLine(catLabel(code, code), formatNumber(lq, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), formatNumber(n))
    : T.specNone;
  return (
    <div style={{ marginTop: 6 }}>
      <Row label={T.specLabel} value={value} color={code ? undefined : t.textDim} />
      <SmallNote text={T.specNote} />
    </div>
  );
}

/** 旗標成立的一句（警示色小點＋文字） */
function FlagLine({ text, isDark }: { text: string; isDark: boolean }) {
  const t = useFeatureTheme();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FONT_SIZE.sm, padding: "4px 0", color: t.textStrong }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: RADIUS.full, background: isDark ? COLORS.statusWarn : LIGHT.statusWarn, flexShrink: 0 }} />
      <span>{text}</span>
    </div>
  );
}

function LegendLikeRow({ color, name, value }: { color: string; name: string; value: string }) {
  const t = useFeatureTheme();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FONT_SIZE.sm, padding: "1px 0" }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: RADIUS.sm, background: color, flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, color: t.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
      <span style={{ color: t.textStrong, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}

function ShareBar({ name, color, share, valueText }: { name: string; color: string; share: number | null; valueText: string }) {
  const t = useFeatureTheme();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FONT_SIZE.sm, padding: "2px 0" }}>
      <span style={{ width: 30, color: t.textMuted, flexShrink: 0 }}>{name}</span>
      <span style={{ flex: 1, height: 6, borderRadius: RADIUS.pill, background: t.bgStrong, overflow: "hidden" }}>
        {share !== null && <span style={{ display: "block", width: `${Math.max(0, Math.min(1, share)) * 100}%`, height: "100%", background: color }} />}
      </span>
      <span style={{ width: 44, textAlign: "right", color: share === null ? t.textDim : t.textStrong, fontVariantNumeric: "tabular-nums" }}>{valueText}</span>
    </div>
  );
}

/**
 * 每組一行來源（spec §5.3 領土卡例外）：優先用 attributes.json 的 source_label（給人看的機關＋資料名＋時間）；
 * 沒有才退回 source，顯示前拿掉含底線的內部代號（spec §6.3）。同文只列一次。
 */
const INTERNAL_ID = /[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+/g;
function humanSource(raw: string): string {
  let s = raw.trim();
  const m = s.match(/^[A-Za-z][A-Za-z0-9_]*_[A-Za-z0-9_]+\s*（(.+)）$/);
  if (m) s = m[1]!;
  return s.replace(/（[^）]*_[^）]*）/g, "").replace(INTERNAL_ID, "").replace(/\s{2,}/g, " ").replace(/^[，、；\s]+|[，、；\s]+$/g, "").trim();
}
function groupSources(items: TerritoryAttribute[], lang: TerritoryLang, T: TerritoryText): string[] {
  const out = new Set<string>();
  for (const a of items) {
    // 狀態大類：英日文介面用介面字的來源行（source_label 只有中文）
    const fam = lang !== "zh-TW" ? stateFamilyOf(a.key) : null;
    if (fam) { out.add(T.stateSource(fam.id)); continue; }
    if (a.source_label) { out.add(lang === "zh-TW" ? a.source_label : SOURCE_LABEL_I18N[a.source_label]?.[lang] ?? a.source_label); continue; }
    if (!a.source || /^同/.test(a.source.trim())) continue;
    const src = humanSource(a.source);
    if (src) out.add(a.source_date ? `${src} · ${a.source_date}` : src);
  }
  return [...out];
}

const STATE_GROUP = "狀態";

/** 狀態組的來源行：五個家族的來源串起來太長 → 一行摘要（單位名）＋展開才列年度細節；其他組維持原本整段 */
export function StateSources({ sources, defaultOpen }: { sources: string[]; defaultOpen?: boolean }) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  return (
    <div style={{ marginTop: SPACING.sm, borderTop: `1px solid ${t.borderSoft}`, paddingTop: SPACING.xxs }}>
      <CardDisclosure label={T.stateSourceSummary} defaultOpen={defaultOpen}>
        <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, lineHeight: 1.4 }}>{sources.join("；")}</div>
      </CardDisclosure>
    </div>
  );
}

/**
 * 卡片內的收合鈕：沿用面板「輔助數字（n）」的箭頭文字鈕（territory-btn、ChevronRight 轉 90°）；
 * 預設收合、不記憶；aria-expanded／aria-controls 讓鍵盤與讀屏可用。defaultOpen 供測試與特例。
 */
export function CardDisclosure({ label, ariaLabel, defaultOpen = false, children }: {
  label: string; ariaLabel?: string; defaultOpen?: boolean; children: ReactNode;
}) {
  const t = useFeatureTheme();
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div>
      <button type="button" className="territory-btn" aria-expanded={open} aria-controls={id} aria-label={ariaLabel} onClick={() => setOpen((v) => !v)}
        style={{ display: "inline-flex", alignItems: "baseline", gap: SPACING.xs, padding: `${SPACING.xxs}px 0`, border: "none", background: "transparent", color: t.textDim, cursor: "pointer", fontFamily: FONT_CJK, fontSize: FONT_SIZE.xs, lineHeight: 1.4, textAlign: "left" }}>
        <ChevronRight size={10} style={{ transform: open ? "rotate(90deg)" : undefined, transition: "transform 0.15s", flexShrink: 0 }} aria-hidden />
        <span>{label}</span>
      </button>
      <div id={id} hidden={!open}>{open && children}</div>
    </div>
  );
}

/** 數值旁的小標（村里值、鄉鎮值、全市的值） */
function SmallTag({ text, title }: { text: string; title?: string }) {
  const t = useFeatureTheme();
  return <span title={title} style={{ fontSize: FONT_SIZE.xs, color: t.textDim, border: "1px solid currentColor", borderRadius: RADIUS.sm, padding: "0 3px", marginTop: 4, marginLeft: 4, flexShrink: 0, whiteSpace: "nowrap" }}>{text}</span>;
}

/** 列下方的小字（取自周邊、重疊說明）；warn＝提示（位置未確認的電廠），前面加警示色小點 */
function SmallNote({ text, warnColor }: { text: string; warnColor?: string }) {
  const t = useFeatureTheme();
  if (warnColor === undefined) return <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, padding: "0 0 3px 64px", lineHeight: 1.35 }}>{text}</div>;
  return (
    <div style={{ fontSize: FONT_SIZE.xs, color: t.textMuted, padding: "0 0 3px 64px", lineHeight: 1.35, display: "flex", alignItems: "baseline", gap: 5 }}>
      <span aria-hidden style={{ width: 6, height: 6, borderRadius: RADIUS.full, background: warnColor, flexShrink: 0 }} />
      <span>{text}</span>
    </div>
  );
}
