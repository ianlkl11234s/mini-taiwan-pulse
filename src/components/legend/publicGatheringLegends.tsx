// 集會與活動圖例。色票 SSOT：data/publicGatheringTypes.ts；數字一律從載入的資料與目前篩選算。先數字後說明。
import { useSyncExternalStore } from "react";
import { GATHERING_CATEGORIES, GATHERING_STOPPED_ONLY, gatheringRadius } from "../../data/publicGatheringTypes";
import { getGatheringsSummary, subscribeGatheringsSummary } from "../../data/publicGatheringsLoader";
import { MAP_CATEGORICAL } from "../../map/categoricalPalette";
import { formatNumber } from "../../i18n/format";
import { useLocale } from "../../state/localeStore";
import { FONT_SIZE } from "../../styles/designTokens";
import { formatTaiwanMinute } from "../featureInfo/shared";
import { LegendNote, LegendRow, LegendSizeRow, LegendTitle, SwatchDot, useLegendTheme } from "./legendKit";

/** 摘要列（精簡模式也顯示，讀不到／過期不能被收掉） */
function Status({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  const t = useLegendTheme();
  return <div role="status" style={{ marginTop: 4, fontSize: FONT_SIZE.xs, color: strong ? t.textDefault : t.textMuted, lineHeight: 1.4 }}>{children}</div>;
}

export function PublicGatheringsLegend({ isDark, scale = 1 }: { isDark: boolean; scale?: number }) {
  const { t: tr, locale } = useLocale();
  const s = useSyncExternalStore(subscribeGatheringsSummary, getGatheringsSummary, getGatheringsSummary);
  const k = isDark ? "dark" : "light";
  const neutral = MAP_CATEGORICAL.neutral[k];
  const title = <LegendTitle zh={tr("legend.publicGathering.title")} />;
  if (s?.state === "error") return <div>{title}<Status strong>{tr("legend.publicGathering.loadFailed")}</Status></div>;
  if (!s) return <div>{title}</div>;
  const n = (v: number) => formatNumber(locale, v);
  const steps = [...new Set([1, Math.round(s.maxN / 4), s.maxN].filter((v) => v >= 1))].sort((a, b) => a - b);
  return (
    <div>
      {title}
      <Status strong>{tr("legend.publicGathering.filtered", { places: n(s.places), events: n(s.events) })}</Status>
      {s.stopped > 0 && <Status>{tr("legend.publicGathering.stopped", { count: n(s.stopped) })}</Status>}
      <Status>{s.meta.generatedAt ? tr("legend.publicGathering.updated", { time: formatTaiwanMinute(s.meta.generatedAt) }) : tr("legend.publicGathering.updatedUnknown")}</Status>
      {s.stale && <Status strong>{tr("legend.publicGathering.stale")}</Status>}
      {s.refreshFailed && <Status strong>{tr("legend.publicGathering.refreshFailed")}</Status>}
      {s.meta.incomplete && <Status strong>{tr("legend.publicGathering.incomplete")}</Status>}
      {!!s.meta.unlocated && <Status>{tr("legend.publicGathering.unlocated", { count: n(s.meta.unlocated) })}</Status>}
      {GATHERING_CATEGORIES.filter((c) => s.mainCategories.has(c.value)).map((c) => (
        <LegendRow key={c.value} swatch={<SwatchDot color={c.color[k]} opacity={0.85} />}>{tr(c.labelKey)}</LegendRow>
      ))}
      {s.mainCategories.has(GATHERING_STOPPED_ONLY) && (
        <LegendRow swatch={<SwatchDot color="transparent" opacity={1} stroke={neutral} strokeWidth={2} />}>{tr("legend.publicGathering.stoppedOnly")}</LegendRow>
      )}
      {s.maxN > 0 && (
        <LegendSizeRow
          title={tr("legend.publicGathering.sizeTitle")}
          items={steps.map((v) => ({ r: gatheringRadius(v) * scale, label: n(v) }))}
          fill={neutral}
        />
      )}
      <LegendNote>{tr("legend.publicGathering.colorNote")}</LegendNote>
      <LegendNote>{tr("legend.publicGathering.coverage")}</LegendNote>
    </div>
  );
}
