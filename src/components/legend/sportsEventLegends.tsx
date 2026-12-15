// 2026 路跑與單車活動（草稿）圖例。色票與文案 SSOT：data/sportsEventTypes.ts（地圖、popup、圖例共用）。
import { categoricalColor } from "../../map/mapStyleScale";
import {
  SPORTS_EVENT_TYPES, SPORTS_EVENTS_LOW_PRECISION, SPORTS_EVENTS_TOTAL, SPORTS_EVENTS_UNLOCATED,
  SPORTS_ROUTE_GRADES, SPORTS_ROUTE_MAX_DIFF_PCT, SPORTS_ROUTES_SHOWN, sportsRouteColor,
} from "../../data/sportsEventTypes";
import { useLocale } from "../../state/localeStore";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchLine, useLegendTheme } from "./legendKit";

export function SportsEventsLegend() {
  const t = useLegendTheme();
  const { t: tr } = useLocale();
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.title")} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 8, rowGap: 2 }}>
        {SPORTS_EVENT_TYPES.map((x) => (
          <LegendRow key={x.value} swatch={<SwatchDot color={categoricalColor(x.colorIndex, t.isDark)} opacity={1} />}>{tr(x.labelKey)}</LegendRow>
        ))}
      </div>
      <div style={{ marginTop: 4 }}>
        <LegendRow swatch={<SwatchDot color={categoricalColor(0, t.isDark)} opacity={0.15} stroke={categoricalColor(0, t.isDark)} strokeWidth={2} />}>
          {tr("legend.sportsEvent.lowPrecision", { count: SPORTS_EVENTS_LOW_PRECISION })}
        </LegendRow>
      </div>
      <LegendNote>{tr("legend.sportsEvent.note", { total: SPORTS_EVENTS_TOTAL, unlocated: SPORTS_EVENTS_UNLOCATED })}</LegendNote>
    </div>
  );
}

export function SportsEventRoutesLegend() {
  const t = useLegendTheme();
  const { t: tr } = useLocale();
  const color = sportsRouteColor(t.isDark);
  return (
    <div>
      <LegendTitle zh={tr("legend.sportsEvent.routesTitle")} />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {SPORTS_ROUTE_GRADES.map((g) => (
          <LegendRow key={g.id} swatch={<SwatchLine color={color} width={2.5} dash={g.dash ?? undefined} opacity={g.opacity} />}>{tr(g.labelKey)}</LegendRow>
        ))}
      </div>
      <LegendNote>
        {tr("legend.sportsEvent.routesNote", { count: SPORTS_ROUTES_SHOWN })}
        {" "}
        {tr("legend.sportsEvent.routesCriteria", { pct: SPORTS_ROUTE_MAX_DIFF_PCT })}
      </LegendNote>
    </div>
  );
}
