/**
 * 領土格圖例：放在右下圖例 dock（LegendPanel 最上面一段，同 Agent 分析結果的做法；spec §5.23、§5.32），
 * 不在左側面板裡畫。面板開著且有上色的屬性時才出現。
 *   強度型：S–D 等級色階＋「沒有」＋「未涵蓋」；組成型：類別色（最多的那一類）；原始量：好讀的分界。
 */
import { useMemo, type ReactNode } from "react";
import {
  LegendFillOpacityCtx, LegendNote, LegendRow, LegendTitle, SwatchHatch, SwatchSquare, SwatchSteps,
} from "../components/legend/legendKit";
import { FONT_WEIGHT } from "../styles/designTokens";
import { useLocale } from "../state/localeStore";
import { useTerritoryText } from "./territoryText";
import {
  availableAtRes, buildColorScale, colorsForBreaks, coverageText, displayUnit, gradeThresholds, GRADES, INDUSTRY_SPEC_KEY, INDUSTRY_TOP_KEY, isFraction, levelOf, natureOf,
  gridBase, noneFill, RESOURCE_COMPOSITION_KEY, TERRITORY_RESOLUTIONS, unavailableReason, ZERO_SPLIT_EPS,
  type TerritoryAttribute, type TerritoryLevel,
} from "./territoryAttributes";
import { useTerritory } from "./territoryStore";
import { useTerritoryModel } from "./useTerritoryAttributes";

/** LegendPanel 用：面板開著且有上色的屬性才有圖例 */
export function useHasTerritoryLegend(): boolean {
  const { open, activeKey } = useTerritory();
  return open && activeKey !== null;
}

export function TerritoryLegendSection({ isDark }: { isDark: boolean }) {
  const { open, opacity, mode, res, gridSize } = useTerritory();
  const { active } = useTerritoryModel(open);
  if (!open || !active) return null;
  return (
    <LegendFillOpacityCtx.Provider value={opacity}>
      <div>
        <TerritoryLegend attr={active} isDark={isDark} level={levelOf(mode, res)} fixed={mode === "grid" && gridSize !== "auto"} />
      </div>
    </LegendFillOpacityCtx.Provider>
  );
}

function TerritoryLegend({ attr, isDark, level, fixed }: { attr: TerritoryAttribute; isDark: boolean; level: TerritoryLevel; fixed: boolean }) {
  const { formatNumber } = useLocale();
  const T = useTerritoryText();
  const isGridLevel = typeof level === "number";
  const scale = useMemo(() => buildColorScale(attr, isDark, isGridLevel ? "grid" : level), [attr, isDark, isGridLevel, level]);
  const cov = coverageText(attr, T.allExcept);
  const fraction = isFraction(attr);
  const unit = displayUnit(attr);
  const nature = natureOf(attr);
  const fmt = (v: number): string => {
    if (v === ZERO_SPLIT_EPS) return ">0";
    if (fraction) return `${formatNumber(v * 100, { maximumFractionDigits: 0 })}%`;
    if (unit === "公尺" && Math.abs(v) >= 1000) return `${formatNumber(v / 1000, { maximumFractionDigits: 1 })}k`;
    const abs = Math.abs(v);
    return formatNumber(v, { maximumFractionDigits: abs >= 10 ? 0 : abs >= 1 ? 1 : 2 });
  };
  const hereAtAll = isGridLevel ? TERRITORY_RESOLUTIONS.some((r) => availableAtRes(attr, r)) : availableAtRes(attr, level);
  // 固定格子大小（WebGL）畫不出斜線：未涵蓋＝極淡灰底＋灰細框，圖例照實畫
  const base = gridBase(isDark);
  const hatchRow = fixed
    ? <LegendRow swatch={<SwatchSquare color={hexAlpha(base.fill, base.fillOpacity * 2)} opacity={1} stroke={hexAlpha(base.line, base.lineOpacity * 2)} />}>{T.uncovered}</LegendRow>
    : <LegendRow swatch={<SwatchHatch />}>{T.uncovered}</LegendRow>;

  let body: ReactNode;
  if (!hereAtAll || !availableAtRes(attr, level)) {
    const reason = unavailableReason(attr, level);
    body = <LegendNote>{fixed ? T.gridSizeNotProvided : reason === "zoomIn" ? T.legendNoStatsZoomIn : reason === "zoomOut" ? T.legendNoStatsAtRes : T.legendNotAtLevel}</LegendNote>;
  } else if (scale.type === "grades") {
    const th = gradeThresholds(attr);
    body = (
      <>
        <SwatchSteps colors={scale.colors} breaks={[...GRADES].reverse()} />
        <LegendNote style={{ marginTop: 3 }}>{T.legendGradeRule(th)}</LegendNote>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4 }}>
          <LegendRow swatch={<SwatchSquare color={noneFill(isDark)} />}>{T.legendNone}</LegendRow>
          {hatchRow}
        </div>
      </>
    );
  } else if (scale.type === "categories") {
    const label = (value: string, fallback: string) => (attr.key === "unit_type" ? T.unitType(value) ?? fallback : fallback);
    const noneLabel = attr.key === INDUSTRY_TOP_KEY ? T.legendNoneIndustry : attr.key === INDUSTRY_SPEC_KEY ? T.legendNoneSpec : attr.key === RESOURCE_COMPOSITION_KEY ? T.legendNoneResource : null;
    const total = Array.isArray(attr.categories) ? attr.categories.length : 0;
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {scale.groups
          ? scale.groups.map((g) => <LegendRow key={g.id} swatch={<SwatchSquare color={g.color} />}>{T.industryGroup(g.id)}</LegendRow>)
          : scale.entries.map((e) => <LegendRow key={e.value} swatch={<SwatchSquare color={e.color} />}>{label(e.value, e.label)}</LegendRow>)}
        {!scale.groups && total > scale.entries.length && <LegendRow swatch={<SwatchSquare color={scale.otherColor} />}>{T.legendOther}</LegendRow>}
        {noneLabel && <LegendRow swatch={<SwatchSquare color={noneFill(isDark)} />}>{noneLabel}</LegendRow>}
        {hatchRow}
        <LegendNote>{attr.key === INDUSTRY_SPEC_KEY ? T.legendSpecClass : T.legendTopClass}{scale.groups ? `；${T.legendIndustryGroups}` : ""}{attr.key === RESOURCE_COMPOSITION_KEY ? `；${T.resourceOverlap}` : attr.key === "unit_type" ? `；${T.unitTypeNote}` : ""}</LegendNote>
      </div>
    );
  } else {
    const breaks = scale.breaksByRes[level];
    const stats = attr.stats?.[String(level)];
    const linear = attr.kind === "ratio" && fraction;
    if (!linear && !stats) {
      body = <LegendNote>{T.legendNoStatsAtRes}</LegendNote>;
    } else if (!breaks || breaks.length === 0) {
      body = <LegendNote>{T.legendNoBreaks}</LegendNote>;
    } else {
      const lo = linear ? 0 : stats?.min;
      const hi = linear ? 1 : stats?.max;
      const labels = lo !== undefined && hi !== undefined ? [lo, ...breaks, hi].map(fmt) : breaks.map(fmt);
      body = (
        <>
          <SwatchSteps colors={colorsForBreaks(scale.colors, breaks.length)} breaks={labels} />
          <LegendNote style={{ marginTop: 3 }}>
            {scale.zeroSplitRes.includes(level) ? T.legendZeroSplit : attr.kind === "distance" ? T.legendLowHighDistance : T.legendLowHigh}
          </LegendNote>
          <div style={{ marginTop: 4 }}>{hatchRow}</div>
        </>
      );
    }
  }
  return (
    <>
      <LegendTitle zh={<>{attr.label}{unit && nature === "raw" ? <span style={{ fontWeight: FONT_WEIGHT.regular }}>（{unit === "公尺" ? T.legendMeters : unit}）</span> : null}</>} />
      {body}
      <LegendNote>
        {T.resNote(T.levelLabel(level))}
        {fixed ? `；${T.gridSizeFixedLegend}` : ""}
        {cov ? `；${T.coverageOnly(cov)}` : ""}
        {attr.kind === "village_value" && isGridLevel ? `；${T.villageValueNote}` : ""}
      </LegendNote>
    </>
  );
}

/** #rrggbb＋透明度 → rgba()（圖例色塊照地圖實際的淡灰底畫；×2 是讓 10px 色塊看得出來，地圖上是整片同色） */
function hexAlpha(hex: string, a: number): string {
  const h = hex.replace("#", "");
  return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${Math.min(1, a)})`;
}
