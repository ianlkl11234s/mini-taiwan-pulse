// 2026 路跑與單車活動（草稿）圖例。色票與文案 SSOT：data/sportsEventTypes.ts（地圖、popup、圖例共用）。
import { categoricalColor } from "../../map/mapStyleScale";
import {
  SPORTS_EVENT_TYPES, SPORTS_EVENTS_LOW_PRECISION, SPORTS_EVENTS_TOTAL, SPORTS_EVENTS_UNLOCATED,
  SPORTS_ROUTE_GRADES, SPORTS_ROUTES_DISCLAIMER,
} from "../../data/sportsEventTypes";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchLine, useLegendTheme } from "./legendKit";

export function SportsEventsLegend() {
  const t = useLegendTheme();
  return (
    <div>
      <LegendTitle zh="活動類型" en="Event Type" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 8, rowGap: 2 }}>
        {SPORTS_EVENT_TYPES.map((x) => (
          <LegendRow key={x.value} swatch={<SwatchDot color={categoricalColor(x.colorIndex, t.isDark)} opacity={1} />}>{x.label}</LegendRow>
        ))}
      </div>
      <div style={{ marginTop: 4 }}>
        <LegendRow swatch={<SwatchDot color={categoricalColor(0, t.isDark)} opacity={0.15} stroke={categoricalColor(0, t.isDark)} strokeWidth={2} />}>
          空心點：低精度定位（可能只到鄉鎮或路段）{SPORTS_EVENTS_LOW_PRECISION} 場
        </LegendRow>
      </div>
      <LegendNote>
        名冊 {SPORTS_EVENTS_TOTAL} 場，{SPORTS_EVENTS_UNLOCATED} 場無法定位，未上圖。起點座標由場地或地址地理編碼而得，非主辦單位提供。
      </LegendNote>
    </div>
  );
}

export function SportsEventRoutesLegend() {
  const t = useLegendTheme();
  const color = categoricalColor(3, t.isDark);
  return (
    <div>
      <LegendTitle zh="路線等級" en="Route Grade" />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {SPORTS_ROUTE_GRADES.map((g) => (
          <LegendRow key={g.id} swatch={<SwatchLine color={color} width={2.5} dash={g.dash ?? undefined} opacity={g.opacity} />}>{g.label}</LegendRow>
        ))}
      </div>
      <LegendNote>{SPORTS_ROUTES_DISCLAIMER}。點選活動點時，對應路線會高亮。</LegendNote>
    </div>
  );
}
