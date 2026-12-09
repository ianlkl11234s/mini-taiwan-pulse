/**
 * 30 天地圖挑戰 Day 15 Inside Out 圖例（模擬面板）。色、級距、象限、定案數字全部讀 `data/mapchallengeDay15Types.ts`。
 * - 兩個百分位層：5 級（高在上），第 4、5 級標「核心」；森林層的未涵蓋用 LG-7 缺值斜線，不是最低級（人類層每格都有值）。
 * - 四象限：三類固定色＋未涵蓋斜線＋接觸帶洋紅外框（關掉時圖例跟著標「未顯示」）。
 * 每張都附格網大小、核心與接觸帶定義、資料年份；森林與四象限附生態分數警語（站主 2026-12-07 指定原文）。
 */
import { LegendNote, LegendNum, LegendRow, LegendTitle, SwatchHatch, SwatchLine, SwatchSquare, useLegendTheme } from "./legendKit";
import { paramBool, useLayerParams } from "../../layers/layerParamsAccess";
import {
  MAPCHALLENGE_DAY15_CONTACT_COLOR, MAPCHALLENGE_DAY15_CORE_LEVEL, MAPCHALLENGE_DAY15_LEVEL_LABELS, MAPCHALLENGE_DAY15_LOW_SWATCH,
  MAPCHALLENGE_DAY15_LOW_SWATCH_OPACITY, MAPCHALLENGE_DAY15_QUADRANTS, MAPCHALLENGE_DAY15_STATS, mapchallengeDay15Ramp,
  type MapchallengeDay15Metric, type MapchallengeDay15Quadrant,
} from "../../data/mapchallengeDay15Types";
import { useLocale } from "../../state/localeStore";

/** i18n key 寫成字面值（localeParity 靠字面值判斷 key 有沒有人用） */
export const MAPCHALLENGE_DAY15_QUADRANT_KEYS: Record<MapchallengeDay15Quadrant, `legend.mapchallenge.day15.q.${MapchallengeDay15Quadrant}`> = {
  human: "legend.mapchallenge.day15.q.human",
  eco: "legend.mapchallenge.day15.q.eco",
  low: "legend.mapchallenge.day15.q.low",
};

function GridSwatch({ color, opacity = 0.9 }: { color: string; opacity?: number }) {
  const theme = useLegendTheme();
  return <SwatchSquare color={color} opacity={opacity} stroke={theme.seam} />;
}

/** 三張共用的尾段：格網與定義、資料年份、（森林／四象限）警語、來源 */
function CommonNotes({ warning }: { warning: boolean }) {
  const { t } = useLocale();
  return <>
    <LegendNote>{t("legend.mapchallenge.day15.grid", { km2: MAPCHALLENGE_DAY15_STATS.cellKm2.toFixed(2) })}</LegendNote>
    {warning && <LegendNote>{t("legend.mapchallenge.day15.warning")}</LegendNote>}
    <LegendNote>{t("legend.mapchallenge.day15.years")}</LegendNote>
  </>;
}

function MetricLegend({ metric, isDark }: { metric: MapchallengeDay15Metric; isDark: boolean }) {
  const { t, formatNumber } = useLocale();
  const ramp = mapchallengeDay15Ramp(metric, isDark);
  const rows = MAPCHALLENGE_DAY15_LEVEL_LABELS.map((label, i) => ({ label, color: ramp[i]!, core: i + 1 >= MAPCHALLENGE_DAY15_CORE_LEVEL })).reverse();
  return <div>
    <LegendTitle zh={t(metric === "human" ? "legend.mapchallenge.day15.humanTitle" : "legend.mapchallenge.day15.ecoTitle")} />
    <LegendNote>{t(metric === "human" ? "legend.mapchallenge.day15.humanPctNote" : "legend.mapchallenge.day15.pctNote")}</LegendNote>
    {rows.map((r) => <LegendRow key={r.label} swatch={<GridSwatch color={r.color} />}>
      <LegendNum>{r.label}</LegendNum>{r.core ? ` ${t("legend.mapchallenge.day15.core")}` : ""}
    </LegendRow>)}
    {/* 人類活動強度每格都有值（全部範圍格排名），只有森林層有未涵蓋格 */}
    {metric === "eco" && <LegendRow swatch={<SwatchHatch />}>{t("legend.mapchallenge.day15.unknown", { km2: formatNumber(MAPCHALLENGE_DAY15_STATS.unknownKm2) })}</LegendRow>}
    <LegendNote>{t(metric === "human" ? "legend.mapchallenge.day15.humanDef" : "legend.mapchallenge.day15.ecoDef")}</LegendNote>
    <CommonNotes warning={metric === "eco"} />
  </div>;
}

export function MapchallengeDay15HumanLegend({ isDark }: { isDark: boolean }) {
  return <MetricLegend metric="human" isDark={isDark} />;
}

export function MapchallengeDay15EcoLegend({ isDark }: { isDark: boolean }) {
  return <MetricLegend metric="eco" isDark={isDark} />;
}

/** `contact`：嵌入頁由網址參數傳入；省略時讀圖層參數 store */
export function MapchallengeDay15QuadrantLegend({ contact: contactProp }: { contact?: boolean }) {
  const { t, formatNumber } = useLocale();
  const values = useLayerParams("mapchallengeDay15Quadrant");
  const contact = contactProp ?? paramBool(values, "mapchallengeDay15Quadrant", "mapchallengeDay15QuadrantContact");
  const s = MAPCHALLENGE_DAY15_STATS;
  return <div>
    <LegendTitle zh={t("legend.mapchallenge.day15.quadrantTitle")} />
    <LegendNote>{t("legend.mapchallenge.day15.quadrantNote")}</LegendNote>
    {MAPCHALLENGE_DAY15_QUADRANTS.map((q) => <LegendRow key={q.value}
      swatch={q.value === "low" ? <GridSwatch color={MAPCHALLENGE_DAY15_LOW_SWATCH} opacity={MAPCHALLENGE_DAY15_LOW_SWATCH_OPACITY} /> : <GridSwatch color={q.color} />}>
      {t(MAPCHALLENGE_DAY15_QUADRANT_KEYS[q.value])} <LegendNum>{t("legend.mapchallenge.day15.km2", { km2: formatNumber(q.km2) })}</LegendNum>
    </LegendRow>)}
    <LegendRow swatch={<SwatchHatch />}>{t("legend.mapchallenge.day15.unknown", { km2: formatNumber(s.unknownKm2) })}</LegendRow>
    <LegendNote>{t("legend.mapchallenge.day15.bothHigh")}</LegendNote>
    <LegendRow swatch={<SwatchLine color={MAPCHALLENGE_DAY15_CONTACT_COLOR} width={2} opacity={contact ? 1 : 0.3} />}>
      {t(contact ? "legend.mapchallenge.day15.contact" : "legend.mapchallenge.day15.contactHidden", { km: s.contactKm })}
    </LegendRow>
    <LegendNote>{t("legend.mapchallenge.day15.contactStats", { km2: formatNumber(s.contactKm2), pct: s.contactSharePct.toFixed(1) })}</LegendNote>
    <LegendNote>{t("legend.mapchallenge.day15.spearman", { rho: s.spearman.toFixed(2).replace("-", "−") })}</LegendNote>
    <CommonNotes warning />
  </div>;
}
