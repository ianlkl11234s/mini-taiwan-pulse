// 運動賽事場館＋賽事路線圖例。色票 SSOT：data/sportsEventTypes.ts；數字一律從載入的資料與目前篩選算（不寫死）。
import { useSyncExternalStore } from "react";
import { SPORTS_EVENTS_LAYER_COLOR, sportsRouteColor, sportsRouteFocusColor } from "../../data/sportsEventTypes";
import { getSportsEventsSummary, subscribeSportsEventsSummary } from "../../data/sportsEventsLoader";
import { useLocale } from "../../state/localeStore";
import { LegendNote, LegendRow, LegendSizeRow, LegendTitle, SwatchDot, SwatchLine } from "./legendKit";

/** 圖例圓的半徑：地圖 z6–z12 之間的中間值（地圖半徑隨縮放 0.8–1.25 倍） */
const legendRadius = (n: number) => 2.5 + 2.2 * Math.sqrt(Math.max(1, n));

/** 大小參考值：1、中間、目前篩選下最多（去重） */
export function sportsSizeSteps(maxN: number): number[] {
  const steps = [1, Math.round(maxN / 2), maxN];
  return [...new Set(steps.filter((n) => n >= 1))].sort((a, b) => a - b);
}

export function SportsEventsLegend() {
  const { t: tr } = useLocale();
  const s = useSyncExternalStore(subscribeSportsEventsSummary, getSportsEventsSummary);
  const steps = sportsSizeSteps(s?.maxN ?? 1);
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.title")} />
      <LegendRow swatch={<SwatchDot color={SPORTS_EVENTS_LAYER_COLOR} opacity={0.85} />}>{tr("legend.sportsEvent.venue")}</LegendRow>
      <LegendRow swatch={<SwatchDot color="transparent" opacity={1} stroke={SPORTS_EVENTS_LAYER_COLOR} strokeWidth={2} />}>{tr("legend.sportsEvent.approximate")}</LegendRow>
      {s && s.maxN > 0 && (
        <LegendSizeRow
          title={tr("legend.sportsEvent.sizeTitle")}
          items={steps.map((n) => ({ r: legendRadius(n), label: String(n) }))}
          fill={SPORTS_EVENTS_LAYER_COLOR}
        />
      )}
      {s && (
        <LegendNote>
          {tr("legend.sportsEvent.filtered", { venues: s.venues.toLocaleString(), activities: s.activities.toLocaleString() })}
          {s.meta.snapshotDate ? ` ${tr("legend.sportsEvent.snapshot", { date: s.meta.snapshotDate })}` : ""}
          {s.meta.unlocated ? ` ${tr("legend.sportsEvent.unlocated", { count: s.meta.unlocated.toLocaleString() })}` : ""}
        </LegendNote>
      )}
      <LegendNote>{tr("legend.sportsEvent.source")}</LegendNote>
    </div>
  );
}

export function SportsEventRoutesLegend({ isDark }: { isDark: boolean }) {
  const { t: tr } = useLocale();
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.routesTitle")} />
      <LegendRow swatch={<SwatchLine color={sportsRouteColor(isDark)} width={2.5} opacity={0.85} />}>{tr("legend.sportsEvent.route")}</LegendRow>
      <LegendRow swatch={<SwatchLine color={sportsRouteFocusColor(isDark)} width={3} />}>{tr("legend.sportsEvent.routeFocus")}</LegendRow>
      <LegendNote>{tr("legend.sportsEvent.routesNote")}</LegendNote>
    </div>
  );
}
