import { IntelIcon, ICON } from "../IntelIcon";
import { FONT_CJK, FONT_DATA, withAlpha } from "../intelTokens";
import { neutralFill, useIntelTheme } from "../intelTheme";
import { RADIUS, FONT_SIZE } from "../../../styles/designTokens";
import { IntelCard, type IntelCardEvent } from "../IntelCard";
import { IntelFilters, type TimeRange } from "../IntelFilters";
import type { NewsFilter } from "../../../data/newsEventsLoader";
import type { NewsCategory } from "../../../data/newsEventTypes";
import type { IntelQueryStatus } from "../../../hooks/useIntelPollingQuery";
import { useMonitorV2 } from "./monitorStyle";
import { fs, MF } from "./monitorFont";
import { useLocale } from "../../../state/localeStore";

interface Props {
  /** 已套完 timeRange / 分類 / 縣市 篩選的事件（原 MonitorPanel flatEvents） */
  events: IntelCardEvent[];
  cats: NewsCategory[];
  onToggleCat: (k: NewsCategory) => void;
  onResetCats: () => void;
  timeRange: TimeRange;
  onTimeRange: (r: TimeRange) => void;
  county: string;
  onCounty: (c: string) => void;
  filter: NewsFilter;
  onFilterChange: (next: NewsFilter) => void;
  selectedId: number | null;
  expandedId: number | null;
  onSelectCard: (id: number) => void;
  onToggleExpand: (id: number) => void;
  isTrendingFor: (e: IntelCardEvent) => boolean;
  nowTs: number;
  status: IntelQueryStatus;
  lastSuccessAt: number | null;
  message?: string | null;
}

/**
 * 主題由 MonitorPanel 的 `IntelThemeProvider` 決定（P5：新版跟底圖主題、舊版一律暗），
 * 重用的 `IntelCard`／`IntelFilters` 直接吃外層 context。
 */
export function NewsFeedPanel(props: Props) {
  return <NewsFeedPanelInner {...props} />;
}

function NewsFeedPanelInner({
  events, cats, onToggleCat, onResetCats,
  timeRange, onTimeRange, county, onCounty,
  filter, onFilterChange,
  selectedId, expandedId, onSelectCard, onToggleExpand,
  isTrendingFor, nowTs, status, lastSuccessAt, message,
}: Props) {
  const palette = useIntelTheme();
  const v2 = useMonitorV2();
  const i18n = useLocale();
  const statusLabel = status === "ready" ? (v2 ? i18n.t("monitor.live") : "LIVE") : status === "denied" ? i18n.t("monitor.newsFeed.restricted") : status === "error" ? i18n.t("monitor.status.error") : i18n.t("monitor.status.loading");
  const statusVisual = status === "ready"
    ? { color: palette.statusLive, background: palette.statusLiveSoft, border: palette.statusLiveBorder, animation: "intelRing 1.6s ease-in-out infinite" }
    : status === "denied"
      ? { color: palette.statusWarn, background: palette.statusWarnSoft, border: palette.statusWarnBorder, animation: "none" }
      : status === "error"
        ? { color: palette.statusErr, background: withAlpha(palette.statusErr, 0.16), border: withAlpha(palette.statusErr, 0.45), animation: "none" }
        : { color: palette.textMuted, background: neutralFill(0.05, palette.isDark), border: palette.borderMid, animation: "none" };
  return (
    <div className="monitor-feed"
      style={{
        height: "100%", minHeight: 0,
        display: "flex", flexDirection: "column", overflow: "hidden",
        ...(v2 ? {} : {
          borderRadius: RADIUS.xl, border: `1px solid ${palette.panelBorder}`,
          background: neutralFill(0.022, palette.isDark),
        }),
      }}
    >
      <div
        style={{
          flexShrink: 0,
          display: "flex", alignItems: "center", gap: 8,
          padding: v2 ? "6px 14px 6px" : "11px 14px 9px",
        }}
      >
        {!v2 && <IntelIcon d={ICON.radio} size={15} color={palette.accent} />}
        {!v2 && (
          <span
            style={{
              fontFamily: FONT_CJK, fontSize: fs(v2, 12.5), fontWeight: 700,
              color: palette.textStrong, whiteSpace: "nowrap",
            }}
          >
            {i18n.t("monitor.newsFeed.title")}
          </span>
        )}
        <span
          style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            padding: "1px 7px", borderRadius: RADIUS.md,
            background: statusVisual.background,
            border: `1px solid ${statusVisual.border}`,
          }}
        >
          <span
            style={{
              width: 5, height: 5, borderRadius: RADIUS.full,
              background: statusVisual.color,
              boxShadow: `0 0 5px ${statusVisual.color}`,
              animation: statusVisual.animation,
            }}
          />
          <span
            style={{
              fontFamily: FONT_DATA, fontSize: fs(v2, FONT_SIZE.xs), fontWeight: 700,
              color: statusVisual.color,
            }}
          >
            {statusLabel}
          </span>
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontFamily: FONT_DATA, fontSize: v2 ? MF.body : 10.5, color: palette.textMuted }}>
          {i18n.t("monitor.count.items", { count: events.length })}
        </span>
      </div>

      {status !== "ready" && (
        <div style={{ padding: "0 14px 8px", fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.xs), color: palette.textMuted }}>
          {status === "denied" ? i18n.t("monitor.newsFeed.denied") : status === "error" ? (message ?? (lastSuccessAt ? i18n.t("monitor.newsFeed.interruptedAt", { time: i18n.formatDateTime(lastSuccessAt, { hour: "2-digit", minute: "2-digit" }) }) : i18n.t("monitor.newsFeed.interrupted"))) : i18n.t("monitor.newsFeed.reading")}
        </div>
      )}

      <IntelFilters
        cats={cats}
        onToggleCat={onToggleCat}
        onResetCats={onResetCats}
        timeRange={timeRange}
        onTimeRange={onTimeRange}
        county={county}
        onCounty={onCounty}
        minRelevance={filter.minRelevance}
        onMinRelevance={(v) => onFilterChange({ ...filter, minRelevance: v })}
        eventsOnly={filter.eventsOnly}
        onEventsOnly={(v) => onFilterChange({ ...filter, eventsOnly: v })}
        minSeverity={filter.minSeverity}
        onMinSeverity={(v) => onFilterChange({ ...filter, minSeverity: v })}
      />

      <div
        className="mtp-scroll monitor-stories"
        style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 14px 16px" }}
      >
        {events.length === 0 ? (
          <div
            style={{
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              height: "100%", gap: 8, textAlign: "center", padding: 24,
            }}
          >
            <IntelIcon d={ICON.radio} size={26} color={palette.textGhost} />
            <div style={{ fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.md), color: palette.textMuted }}>
              {status === "error" ? i18n.t("monitor.newsFeed.emptyError") : i18n.t("monitor.newsFeed.empty")}
            </div>
            <div style={{ fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.sm), color: palette.textFaint }}>
              {status === "error" ? (message ?? i18n.t("monitor.newsFeed.errorHint")) : i18n.t("monitor.newsFeed.emptyHint")}
            </div>
          </div>
        ) : (
          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 10 }}>
            <span
              style={{
                position: "absolute", left: 12, top: 6, bottom: 6,
                width: 1.5,
                background: `linear-gradient(${palette.borderMid}, ${palette.borderSoft} 90%, transparent)`,
              }}
            />
            {events.map((e) => (
              <IntelCard
                key={e.id}
                e={e}
                selected={e.id === selectedId}
                expanded={e.id === expandedId}
                trending={isTrendingFor(e)}
                // 監看模式只有國內新聞（數字 id）；IntelCard 的 id 型別為了國際事件放寬成 number | string
                onSelect={(id) => { if (typeof id === "number") onSelectCard(id); }}
                onToggle={(id) => { if (typeof id === "number") onToggleExpand(id); }}
                nowTs={nowTs}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
