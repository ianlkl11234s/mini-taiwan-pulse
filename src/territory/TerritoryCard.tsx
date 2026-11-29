/**
 * 「領土卡」（版型 D 的雷達卡）：點一格／鄉鎮／村里後停靠在右下（同 FeatureInfoPanel 位置與 B 版外殼，spec §5.2），
 * 高度吃滿右下停靠區（扣掉圖例與比例尺）。
 *   頂端：地名（鄉鎮／村里加類型徽章）→ 四軸雷達（跟著排名範圍）→ 四個等級徽章 → 選中大類的細項與組成比例條 → 來源行。
 * 值是點擊當下的磚內屬性快照（territoryStore.selected）。三種狀態分開畫：S–D、沒有（原始值 0，灰）、未涵蓋（斜線，不當 D 或 0）。
 */
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import { Row, Title } from "../components/featureInfo/shared";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, useFeatureTheme } from "../components/featureInfo/featureTheme";
import { COLORS, FONT_CJK, FONT_DATA, FONT_SIZE, FONT_WEIGHT, LIGHT, RADIUS, SURFACE } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { SCORE_TAGS, beatCaption, eyebrowText, useTerritoryText, type TerritoryText } from "./territoryText";
import {
  availableAtRes, borrowedFromRes, buildColorScale, industryGroupOf, dominantResource, formatAttrValue, gradeColor, gradeStateOf, gradeThresholds, groupItems,
  groupsWithData, INDUSTRY_SPEC_KEY, isScoreKey, levelFormula, levelNote, levelOf, natureOf, noneFill, RESOURCE_COMPOSITION_KEY, scoreFieldFor, SPEC_DETAIL_KEYS,
  unavailableReason,
  type GradeState, type RankScope, type ScoreKey, type TerritoryAttribute, type TerritoryLevel, type TerritoryMode, type TerritoryRes,
} from "./territoryAttributes";
import { territoryStore, useTerritory } from "./territoryStore";
import { compositionLabel, useTerritoryModel } from "./useTerritoryAttributes";
import "./territory.css";

const present = (v: unknown) => v !== undefined && v !== null && v !== "";
/** 等寬字只給純數字（spec §4.1）：值含中文單位時不用 mono */
const CJK = /[㐀-鿿]/;
const monoOk = (s: string | null) => s !== null && !CJK.test(s);

export function TerritoryCard({ isDark }: { isDark: boolean }) {
  const { open, selected } = useTerritory();
  const T = useTerritoryText();
  if (!open || !selected) return null;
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

function CardBody({ props, isDark }: { props: Record<string, unknown>; isDark: boolean }) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const { formatNumber } = useLocale();
  const { rankScope, mode, group } = useTerritory();
  const { list, groups: fileGroups } = useTerritoryModel(true);
  const res = Number(props.res);
  const level = levelOf(mode, res as TerritoryRes);
  const place = [props.county, props.town, props.village].filter(present).map(String).join(" ") || T.uncovered;
  const accent = isDark ? COLORS.accent : LIGHT.accent;
  const unitType = mode !== "grid" ? T.unitType(props.unit_type) : null;
  const byKey = useMemo(() => new Map(list.map((a) => [a.key, a] as const)), [list]);
  const groups = useMemo(() => groupsWithData(list, fileGroups), [list, fileGroups]);
  const current = groups.includes(group) ? group : groups[0] ?? group;

  const axes: RadarAxis[] = SCORE_TAGS.map(({ key }) => {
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
      {/* 雷達與等級徽章固定在卡片上半（不隨細項捲走）；矮視窗時雷達由 CSS 縮小（territory.css） */}
      <div style={{ flexShrink: 0 }}>
        <Radar axes={axes} isDark={isDark} T={T} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 2 }}>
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
interface RadarAxis { key: ScoreKey; label: string; state: GradeState }

// 寬度留給左右兩軸的標籤（英文「Not covered」約 62px，252 寬時右軸被裁）
const RADAR_W = 272;
const RADAR_H = 200;
const RADAR_R = 56;

/**
 * 4 軸雷達：半徑＝分數／100；環線畫在等級分界（15／40／70／90）與 100。
 * 未涵蓋的軸畫虛線、不畫點，也不把形狀縮到中心（只連相鄰兩軸都有值的那幾塊扇形）；沒有（原始值 0）畫在中心的灰點。
 */
function Radar({ axes, isDark, T }: { axes: RadarAxis[]; isDark: boolean; T: TerritoryText }) {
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
        const dy = y < cy - 1 ? -8 : y > cy + 1 ? 8 : 0;
        return (
          <g key={ax.key}>
            <text x={x} y={y + dy - 1} textAnchor={anchor} fontSize={FONT_SIZE.sm} fill={t.textMuted} fontFamily={FONT_CJK}>{ax.label}</text>
            <text x={x} y={y + dy + 11} textAnchor={anchor} fontSize={FONT_SIZE.sm} fontWeight={FONT_WEIGHT.bold}
              fill={ax.state.state === "grade" ? t.textStrong : t.textDim} fontFamily={ax.state.state === "grade" ? FONT_DATA : FONT_CJK}>
              {stateText(ax.state, T)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 分數顯示到 0.1（attributes.json 輸出就是四捨五入到 0.1），不再四捨五入成整數 */
const fmtScore = (v: number) => String(Math.round(v * 10) / 10);

function stateText(s: GradeState, T: TerritoryText): string {
  return s.state === "grade" ? `${s.grade} ${fmtScore(s.score)}` : s.state === "none" ? T.gradeNone : T.uncovered;
}

/** 等級徽章：等級大字（等級色底）＋小字分數；沒有＝實心灰；未涵蓋＝斜線底「—」 */
function GradeBadge({ axis, isDark, T, borrowed }: { axis: RadarAxis; isDark: boolean; T: TerritoryText; borrowed: number | null }) {
  const t = useFeatureTheme();
  const s = axis.state;
  const box: CSSProperties = {
    height: 26, borderRadius: RADIUS.md, display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT_DATA, fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, borderWidth: 1, borderStyle: "solid", borderColor: t.border,
  };
  let face: ReactNode;
  if (s.state === "grade") {
    const bg = gradeColor(axis.key, s.grade, isDark);
    face = <div style={{ ...box, background: bg, borderColor: "transparent", color: readableOn(bg) }}>{s.grade}</div>;
  } else if (s.state === "none") {
    face = <div style={{ ...box, background: noneFill(isDark), borderColor: "transparent", color: isDark ? COLORS.textStrong : LIGHT.textStrong, fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm }}>{T.gradeNone}</div>;
  } else {
    face = <div style={{ ...box, color: t.textDim, backgroundImage: `repeating-linear-gradient(135deg, transparent 0 4px, ${t.border} 4px 5px)` }}>—</div>;
  }
  return (
    <div aria-label={T.gradeAria(axis.label, stateText(s, T))} title={borrowed !== null ? T.fromNeighbourAt(T.resLabel(borrowed) ?? "") : undefined} style={{ textAlign: "center", minWidth: 0 }}>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textMuted, marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{axis.label}</div>
      {face}
      <div style={{ fontSize: FONT_SIZE.xs, marginTop: 2, color: t.textDim, fontFamily: s.state === "grade" ? FONT_DATA : FONT_CJK, fontVariantNumeric: "tabular-nums" }}>
        {s.state === "grade" ? fmtScore(s.score) : s.state === "none" ? "0" : T.uncovered}{borrowed !== null ? "*" : ""}
      </div>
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

// ── 選中大類的細項 ────────────────────────────────────────────────

function GroupDetail({ group, list, props, level, mode, rankScope, isDark, formatNumber }: {
  group: string; list: TerritoryAttribute[]; props: Record<string, unknown>; level: TerritoryLevel; mode: TerritoryMode; rankScope: RankScope; isDark: boolean;
  formatNumber: (n: number, o?: Intl.NumberFormatOptions) => string;
}) {
  const t = useFeatureTheme();
  const T = useTerritoryText();
  const { main, parts } = useMemo(() => groupItems(list, group), [list, group]);
  const sources = groupSources([...main, ...[...parts.values()].flat()]);
  const county = present(props.county) ? String(props.county) : null;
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
          const caption = s.state === "grade" && !(rankScope !== "nation" && !area) ? beatCaption(T, mode, Math.floor(s.score), area) : stateText(s, T);
          const borrowed = borrowedFromRes(props, field);
          return (
            <div key={a.key}>
              <Row label={T.scoreLabel(a.key as ScoreKey)} value={caption} color={s.state === "grade" ? undefined : t.textDim} title={[levelNote(a, level), levelFormula(a, level)].filter(Boolean).join("\n") || undefined} />
              {borrowed !== null && <SmallNote text={T.fromNeighbourAt(T.resLabel(borrowed) ?? "")} />}
            </div>
          );
        }
        if (nature === "composition") {
          return <CompositionBlock key={a.key} attr={a} parts={parts.get(a.key) ?? []} props={props} level={level} isDark={isDark} formatNumber={formatNumber}
            specAttr={a.key === "biz_top_div" ? list.find((x) => x.key === INDUSTRY_SPEC_KEY) ?? null : null} />;
        }
        return <ValueRow key={a.key} attr={a} props={props} level={level} mode={mode} formatNumber={formatNumber} />;
      })}
      {sources.length > 0 && (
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
  const here = availableAtRes(a, level);
  const reason = unavailableReason(a, level);
  const hint = [levelNote(a, level), levelFormula(a, level)].filter(Boolean).join("\n") || undefined;
  const shown = here ? formatAttrValue(a, props[a.key], formatNumber) : null;
  const borrowed = borrowedFromRes(props, a.key);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Row label={a.kind === "village_value" ? a.label.replace(/（村里值）$/, "") : a.label}
            value={shown ?? (here ? T.uncovered : reason === "zoomIn" ? T.zoomIn : reason === "zoomOut" ? T.zoomOut : T.notAtLevel)}
            color={shown ? undefined : t.textDim} mono={monoOk(shown)} title={hint} />
        </div>
        {a.kind === "village_value" && mode === "grid" && <SmallTag text={T.villageValue} />}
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
  const catLabel = (code: string, fallback: string) => {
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
        <LegendLikeRow key={x.code} color={colorOf(x.code)} name={catLabel(x.code, x.p.label.replace(/家數$/, ""))} value={T.bizShare(formatNumber(x.v), pct(x.v))} />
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
function groupSources(items: TerritoryAttribute[]): string[] {
  const out = new Set<string>();
  for (const a of items) {
    if (a.source_label) { out.add(a.source_label); continue; }
    if (!a.source || /^同/.test(a.source.trim())) continue;
    const src = humanSource(a.source);
    if (src) out.add(a.source_date ? `${src} · ${a.source_date}` : src);
  }
  return [...out];
}

/** 數值旁的小標（村里值） */
function SmallTag({ text }: { text: string }) {
  const t = useFeatureTheme();
  return <span style={{ fontSize: FONT_SIZE.xs, color: t.textDim, border: "1px solid currentColor", borderRadius: RADIUS.sm, padding: "0 3px", marginTop: 4, marginLeft: 4, flexShrink: 0, whiteSpace: "nowrap" }}>{text}</span>;
}

/** 列下方的小字（取自周邊、重疊說明） */
function SmallNote({ text }: { text: string }) {
  const t = useFeatureTheme();
  return <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, padding: "0 0 3px 64px", lineHeight: 1.35 }}>{text}</div>;
}
