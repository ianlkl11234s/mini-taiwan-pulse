// 運動賽事場館＋賽事路線圖例。色票 SSOT：data/sportsEventTypes.ts；數字一律從載入的資料與目前篩選算（不寫死）。
// 資料日期、來源機關在圖層「說明・來源」；圖例只留符號、大小、篩選後數量與涵蓋限制（§5.32）。
import { useSyncExternalStore } from "react";
import { SPORTS_EVENT_COLOR_MODE_CATEGORY, SPORTS_EVENT_MAIN_CATEGORIES, SPORTS_EVENTS_LAYER_COLOR, sportsRouteColor, sportsRouteFocusColor } from "../../data/sportsEventTypes";
import { getSportsEventsSummary, subscribeSportsEventsSummary } from "../../data/sportsEventsLoader";
import { formatNumber } from "../../i18n/format";
import { LINE_WIDTH } from "../../map/mapStyleScale";
import { useLocale } from "../../state/localeStore";
import { LegendNote, LegendRow, LegendSizeRow, LegendTitle, SwatchDot, SwatchLine } from "./legendKit";

/** 圖例圓的半徑：地圖 z6–z12 之間的中間值（地圖半徑隨縮放 0.8–1.25 倍），乘「大小」滑桿 */
const legendRadius = (n: number, scale: number) => (2.5 + 2.2 * Math.sqrt(Math.max(1, n))) * scale;

/** 大小參考值：1、中間、目前篩選下最多（去重） */
export function sportsSizeSteps(maxN: number): number[] {
  const steps = [1, Math.round(maxN / 2), maxN];
  return [...new Set(steps.filter((n) => n >= 1))].sort((a, b) => a - b);
}

export function SportsEventsLegend({ isDark, scale = 1, colorModeIdx }: { isDark: boolean; scale?: number; colorModeIdx?: number }) {
  const { t: tr, locale } = useLocale();
  const s = useSyncExternalStore(subscribeSportsEventsSummary, getSportsEventsSummary);
  const byCategory = colorModeIdx === SPORTS_EVENT_COLOR_MODE_CATEGORY;
  // 依類別上色時，位置與大小的示意用中性色，避免被讀成某一類
  const base = byCategory ? sportsRouteColor(isDark) : SPORTS_EVENTS_LAYER_COLOR;
  const steps = sportsSizeSteps(s?.maxN ?? 1);
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.title")} />
      <LegendRow swatch={<SwatchDot color={base} opacity={0.85} />}>{tr("legend.sportsEvent.venue")}</LegendRow>
      <LegendRow swatch={<SwatchDot color="transparent" opacity={1} stroke={base} strokeWidth={2} />}>{tr("legend.sportsEvent.approximate")}</LegendRow>
      {byCategory && (
        <>
          <LegendNote>{tr("legend.sportsEvent.categoryTitle")}</LegendNote>
          {SPORTS_EVENT_MAIN_CATEGORIES.filter((c) => s?.mainCategories.has(c.value)).map((c) => (
            <LegendRow key={c.value} swatch={<SwatchDot color={isDark ? c.color.dark : c.color.light} opacity={0.85} />}>{tr(c.labelKey)}</LegendRow>
          ))}
        </>
      )}
      {s && s.maxN > 0 && (
        <LegendSizeRow
          title={tr("legend.sportsEvent.sizeTitle")}
          items={steps.map((n) => ({ r: legendRadius(n, scale), label: formatNumber(locale, n) }))}
          fill={base}
        />
      )}
      {s && (
        <LegendNote>
          {tr("legend.sportsEvent.filtered", { venues: formatNumber(locale, s.venues), activities: formatNumber(locale, s.activities) })}
          {s.meta.unlocated ? ` ${tr("legend.sportsEvent.unlocated", { count: formatNumber(locale, s.meta.unlocated) })}` : ""}
        </LegendNote>
      )}
      <LegendNote>{tr("legend.sportsEvent.source")}</LegendNote>
    </div>
  );
}

/** LG-4：色票線寬＝地圖 z14 線寬（L-1）乘「線寬」滑桿；高亮線用 emphasis 階 */
export function SportsEventRoutesLegend({ isDark, width = 1 }: { isDark: boolean; width?: number }) {
  const { t: tr } = useLocale();
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.routesTitle")} />
      <LegendRow swatch={<SwatchLine color={sportsRouteColor(isDark)} width={LINE_WIDTH.standard[1] * width} opacity={0.85} />}>{tr("legend.sportsEvent.route")}</LegendRow>
      <LegendRow swatch={<SwatchLine color={sportsRouteFocusColor(isDark)} width={LINE_WIDTH.emphasis[1] * width} />}>{tr("legend.sportsEvent.routeFocus")}</LegendRow>
      <LegendNote>{tr("legend.sportsEvent.routesNote")}</LegendNote>
    </div>
  );
}
