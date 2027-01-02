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
  availableAtRes, buildColorScale, isTownValue, colorsForBreaks, coverageText, displayUnit, gradeThresholds, GRADES, INDUSTRY_SPEC_KEY, INDUSTRY_TOP_KEY, isFraction, isMeters, levelOf, linearFraction, natureOf,
  territoryLang,
  noneFill, RESOURCE_COMPOSITION_KEY, TRANSIT_LEVEL_KEY, TERRITORY_RESOLUTIONS, zoomHint, ZERO_SPLIT_EPS,
  type TerritoryAttribute, type TerritoryLevel,
} from "./territoryAttributes";
import { useTerritory } from "./territoryStore";
import { useTerritoryModel } from "./useTerritoryAttributes";

/** LegendPanel 用：面板開著且有上色的屬性才有圖例 */
export function useHasTerritoryLegend(): boolean {
  const { open, activeKey, profileCode } = useTerritory();
  // 鄉鎮檔案開著時主題上色已隱藏，圖例一併收起（檔案自己有六角格圖例）
  return open && activeKey !== null && profileCode === null;
}

export function TerritoryLegendSection({ isDark }: { isDark: boolean }) {
  const { open, opacity, mode, res, gridSize, selected } = useTerritory();
  const { active } = useTerritoryModel(open);
  if (!open || !active) return null;
  return (
    <LegendFillOpacityCtx.Provider value={opacity}>
      <div>
        <TerritoryLegend attr={active} isDark={isDark} level={levelOf(mode, res)} fixed={mode === "grid" && gridSize !== "auto"} cardOpen={selected !== null} />
      </div>
    </LegendFillOpacityCtx.Provider>
  );
}

/** cardOpen：領土卡開著時圖例高度有上限（App 40%），註記縮短（不列涵蓋範圍長句，卡片的未涵蓋狀態已標示），全文才放得下（TERR-4） */
export function TerritoryLegend({ attr, isDark, level, fixed, cardOpen }: { attr: TerritoryAttribute; isDark: boolean; level: TerritoryLevel; fixed: boolean; cardOpen: boolean }) {
  const { formatNumber, active: locale } = useLocale();
  const lang = territoryLang(locale);
  const T = useTerritoryText();
  const isGridLevel = typeof level === "number";
  const scale = useMemo(() => buildColorScale(attr, isDark, isGridLevel ? "grid" : level), [attr, isDark, isGridLevel, level]);
  const cov0 = coverageText(attr, T.allExcept, lang);
  // 涵蓋說明是資料裡的中文字串：非中文介面若整句只有中文（英文：含漢字；日文：沒有假名）就不顯示
  const cov = cov0 && (lang === "zh-TW" || (lang === "en" ? !/[\u3400-\u9fff]/.test(cov0) : /[\u3040-\u30ff]/.test(cov0))) ? cov0 : null;
  const fraction = isFraction(attr);
  const unit = displayUnit(attr, lang);
  const meters = isMeters(attr);
  const nature = natureOf(attr);
  const fmt = (v: number): string => {
    if (v === ZERO_SPLIT_EPS) return ">0";
    // 原始量的面積比用分位數分界，常小於 1%：小數位跟著數量級走
    if (fraction) {
      const pct = Math.abs(v * 100);
      const text = `${formatNumber(v * 100, { maximumFractionDigits: pct === 0 || pct >= 10 ? 0 : pct >= 1 ? 1 : 2 })}%`;
      // 雙向（人口增減）：正值帶 +，和卡片一致
      return attr.scale === "diverging" && v > 0 ? `+${text}` : text;
    }
    if (meters && Math.abs(v) >= 1000) return `${formatNumber(v / 1000, { maximumFractionDigits: 1 })}k`;
    const abs = Math.abs(v);
    return `${formatNumber(v, { maximumFractionDigits: abs >= 10 ? 0 : abs >= 1 ? 1 : 2 })}${attr.unit?.trim() === "%" ? "%" : ""}`;
  };
  const hereAtAll = isGridLevel ? TERRITORY_RESOLUTIONS.some((r) => availableAtRes(attr, r)) : availableAtRes(attr, level);
  // 固定格子大小（WebGL）也在片段著色器畫同一種斜線，圖例沿用
  const hatchRow = <LegendRow swatch={<SwatchHatch />}>{T.uncovered}</LegendRow>;

  let body: ReactNode;
  if (!hereAtAll || !availableAtRes(attr, level)) {
    const hint = zoomHint(attr, level, !!fixed);
    body = <LegendNote>{({
      zoomIn: T.legendNoStatsZoomIn, zoomInOrTown: T.legendNoStatsZoomInOrTown, zoomOut: T.legendNoStatsAtRes,
      fixed: T.gridSizeNotProvided, fixedOrTown: T.gridSizeNotProvidedOrTown, notAtLevel: T.legendNotAtLevel,
    })[hint]}</LegendNote>;
  } else if (scale.type === "grades") {
    const th = gradeThresholds(attr);
    // 「沒有」（原始值 0）只有資料宣告了 none 等級才列（應變、財力、土地安穩度沒有 none）
    const hasNone = !attr.grades?.text || "none" in attr.grades.text;
    body = (
      <>
        <SwatchSteps colors={scale.colors} breaks={[...GRADES].reverse()} />
        <LegendNote style={{ marginTop: 3 }}>{T.legendGradeRule(th)}</LegendNote>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4 }}>
          {hasNone && <LegendRow swatch={<SwatchSquare color={noneFill(isDark)} />}>{T.legendNone}</LegendRow>}
          {hatchRow}
        </div>
        {attr.key.startsWith("score_stability") && <LegendNote style={{ marginTop: 3 }}>{T.stabilityScope}</LegendNote>}
      </>
    );
  } else if (scale.type === "categories") {
    const label = (value: string, fallback: string) => (attr.kind === "flag" ? (value === "1" ? T.flagYes : T.flagNo)
      : attr.key === "unit_type" ? T.unitType(value) ?? fallback : attr.key === TRANSIT_LEVEL_KEY ? T.transitLevel(value) ?? fallback : fallback);
    const noneLabel = attr.key === INDUSTRY_TOP_KEY ? T.legendNoneIndustry : attr.key === INDUSTRY_SPEC_KEY ? T.legendNoneSpec : attr.key === RESOURCE_COMPOSITION_KEY ? T.legendNoneResource : null;
    const total = Array.isArray(attr.categories) ? attr.categories.length : 0;
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {scale.groups
          ? scale.groups.map((g) => <LegendRow key={g.id} swatch={<SwatchSquare color={g.color} />}>{T.industryGroup(g.id)}</LegendRow>)
          : scale.entries.map((e) => <LegendRow key={e.value} swatch={<SwatchSquare color={e.color} />}>{label(e.value, e.label)}</LegendRow>)}
        {!scale.groups && attr.key !== TRANSIT_LEVEL_KEY && total > scale.entries.length && <LegendRow swatch={<SwatchSquare color={scale.otherColor} />}>{T.legendOther}</LegendRow>}
        {attr.key === TRANSIT_LEVEL_KEY && <LegendRow swatch={<SwatchHatch />}>{T.transitLevel("unk")}</LegendRow>}
        {noneLabel && <LegendRow swatch={<SwatchSquare color={noneFill(isDark)} />}>{noneLabel}</LegendRow>}
        {attr.key !== TRANSIT_LEVEL_KEY && hatchRow}
        {attr.key === TRANSIT_LEVEL_KEY && <LegendNote>{T.legendTransitNote}</LegendNote>}
        {attr.kind !== "flag" && attr.key !== TRANSIT_LEVEL_KEY && <LegendNote>{attr.key === INDUSTRY_SPEC_KEY ? T.legendSpecClass : T.legendTopClass}{scale.groups ? `；${T.legendIndustryGroups}` : ""}{attr.key === RESOURCE_COMPOSITION_KEY ? `；${T.resourceOverlap}` : attr.key === "unit_type" ? `；${T.unitTypeNote}` : ""}</LegendNote>}
      </div>
    );
  } else {
    const breaks = scale.breaksByRes[level];
    const stats = attr.stats?.[String(level)];
    const linear = linearFraction(attr);
    if (!linear && !stats) {
      body = <LegendNote>{T.legendNoStatsAtRes}</LegendNote>;
    } else if (!breaks || breaks.length === 0) {
      body = <LegendNote>{T.legendNoBreaks}</LegendNote>;
    } else if (scale.fixed) {
      // 固定級距：刻度＝實際門檻，兩端是這一級的最小／最大值（落在門檻外側才列）
      const lo = stats?.min !== undefined && stats.min < breaks[0]! ? stats.min : undefined;
      const hi = stats?.max !== undefined && stats.max > breaks[breaks.length - 1]! ? stats.max : undefined;
      const fixedVals = lo !== undefined && hi !== undefined ? [lo, ...breaks, hi] : [...breaks];
      // 固定級距裡緊接在 0 後面的極小門檻（例：老人照顧床位 0、0.01）：0 自成一階，下一階的刻度寫「>0」
      const labels = fixedVals.map((v, i) => (i > 0 && fixedVals[i - 1] === 0 && v > 0 && v <= 0.01 ? ">0" : fmt(v)));
      const dir = scale.fixed.diverging
        ? (scale.fixed.center === 0 ? T.legendDivergingZero : T.legendDivergingCenter(fmt(scale.fixed.center ?? 0)))
        : attr.kind === "distance" ? T.legendLowHighDistance : T.legendLowHigh;
      body = (
        <>
          <SwatchSteps colors={scale.colors} breaks={labels} />
          <LegendNote style={{ marginTop: 3 }}>
            {dir}
            {attr.higher_is === "neutral" ? `；${T.legendNeutral}` : ""}
            {attr.higher_is === "worse" && attr.graded === true ? `；${T.legendFewerBetter}` : ""}
            {`；${T.legendFixedBreaks}`}
          </LegendNote>
          <div style={{ marginTop: 4 }}>{hatchRow}</div>
        </>
      );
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
      <LegendTitle zh={<>{attr.label}{unit && nature === "raw" ? <span style={{ fontWeight: FONT_WEIGHT.regular }}>（{meters ? T.legendMeters : unit}）</span> : null}</>} />
      {body}
      <LegendNote>
        {T.resNote(T.levelLabel(level))}
        {fixed ? `；${T.gridSizeFixedLegend}` : ""}
        {cov && !cardOpen ? `；${T.coverageOnly(cov)}` : ""}
        {attr.kind === "village_value" && isGridLevel ? `；${T.villageValueNote}` : ""}
        {isTownValue(attr) && level !== "town" ? `；${T.townValueNote}` : ""}
      </LegendNote>
    </>
  );
}
