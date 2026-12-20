import { useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { TimeMode } from "../types";
import { getGfwHourlyGridDataWindowSnapshot, subscribeGfwHourlyGridDataWindow } from "../state/gfwHourlyGridDataWindowStore";
import { useGfwV4TrackDataWindow } from "../state/gfwV4TrackDataWindowStore";
import { formatGfwUtcWindow, nearestGfwWindowHour, utcDateWindowSeconds } from "../state/gfwTimelineDataWindow";
import { useUiTime } from "../hooks/useTimeline";
import { useLocale } from "../state/localeStore";
import { countryDef } from "../constants/countries";
import { alignLocalInstant, countryClockTimeZone, localClockForCountry, type LocalClock, type LocalClockSource } from "../lib/localClock";
import { DEFAULT_TIME_ZONE, zonedDateKey } from "../lib/zonedTime";
import { trackMapEvent } from "../lib/googleAnalytics";
import { SLOTS, slotParts } from "./intel/intelTokens";
import { TimeAxis } from "./timeline/TimeAxis";
import { TimelineShell } from "./timeline/TimelineShell";
import {
  buildLiveTicks,
  describeDataWindow,
  formatClock,
  formatMonthDay,
  gapsOutsideDataWindow,
  keyboardSeekTarget,
  weekdayLabel,
  type AxisGap,
} from "./timeline/timelineAxis";

interface Props {
  playing: boolean;
  speed: number;
  progress: number;
  currentTime: number;
  timeMode: TimeMode;
  selectedDate: Date;
  rangeDays: number;
  windowStart: number;
  windowEnd: number;
  isDarkTheme?: boolean;
  isMobile?: boolean;
  leftOffset?: number;
  /**
   * 時間旁附當地時間小字的國家（位移與台北相同的不顯示）。單地圖＝地圖中心所在國家（moveend 才更新）；
   * 兩國並排＝左右兩國（G2-1）。帶 `alignedFrom` 的一側是「當地同時刻」（G2-4）：鐘點與該國相同，括號附台北時間。
   */
  localClocks?: readonly LocalClockSource[];
  onToggle: () => void;
  onSpeedChange: (speed: number) => void;
  onSeekByProgress: (p: number) => void;
  onJumpToTime: (time: number) => void;
  onTimeModeChange: (mode: TimeMode) => void;
  onDateChange: (d: Date) => void;
  onShiftDate: (days: number) => void;
  onRangeDaysChange: (n: number) => void;
}

// 1×／3×／5×：慢速回放（國道逐車模擬需要；2026-11 使用者拍板全站加入）
const SPEEDS = [1, 3, 5, 30, 60, 120, 300, 600, 1800, 3600];
const RANGE_DAYS = [1, 2, 3, 4, 5, 6, 7];

export function formatTaiwanDateInputValue(d: Date): string {
  return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
}

export function parseTaiwanDateInputValue(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00+08:00`);
  return Number.isFinite(date.getTime()) ? date : null;
}

interface DataWindowNotice {
  key: string;
  subject: string;
  gaps: AxisGap[];
  text: string | null;
  title: string;
  /** 目前時間落在資料窗外時，才提供「跳至可用時段」 */
  jumpTarget: number | null;
}

const GFW_SUBJECT: Record<string, "timeline.subject.grid" | "timeline.subject.tracks"> = { Grid: "timeline.subject.grid", Tracks: "timeline.subject.tracks" };

/**
 * App 用的時間軸：自己以 `useUiTime()` 4Hz 訂閱目前時間並算 progress，
 * 讓 App 本體播放中不必因時間 tick 重渲（PF-6）。參考頁 / 測試仍直接用
 * `TimelineControls` 餵固定值。
 */
export function LiveTimelineControls(props: Omit<Props, "currentTime" | "progress">) {
  const currentTime = useUiTime();
  const duration = props.windowEnd - props.windowStart;
  const progress = duration > 0 ? (currentTime - props.windowStart) / duration : 0;
  return <TimelineControls {...props} currentTime={currentTime} progress={progress} />;
}

export function TimelineControls({
  playing,
  speed,
  progress,
  currentTime,
  timeMode,
  selectedDate,
  rangeDays,
  windowStart,
  windowEnd,
  isDarkTheme = true,
  isMobile = false,
  leftOffset = 16,
  localClocks,
  onToggle,
  onSpeedChange,
  onSeekByProgress,
  onJumpToTime,
  onTimeModeChange,
  onDateChange,
  onShiftDate,
  onRangeDaysChange,
}: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const isLive = timeMode === "live";
  const isFuture = currentTime > Date.now() / 1000;
  // currentTime 是 LiveTimelineControls 以 useUiTime（timeStore 訂閱）傳入的 prop，不進任何 hook deps
  const clocks = (localClocks ?? []).flatMap(({ country, alignedFrom }): { country: typeof country; clock: LocalClock; taipei: { short: string; full: string } | null }[] => {
    const at = alignedFrom ? alignLocalInstant(currentTime, countryClockTimeZone(alignedFrom), countryClockTimeZone(country)) : currentTime;
    // 當地同時刻、而且和時間軸差了時間＝一律顯示（和台北同位移的國家也標：那一側已經不是時間軸上的時刻）
    const aligned = at !== currentTime;
    const clock = localClockForCountry(at, country, aligned);
    if (!clock) return [];
    if (!aligned) return [{ country, clock, taipei: null }];
    const dayDiff = zonedDateKey(at * 1000, DEFAULT_TIME_ZONE).localeCompare(zonedDateKey(currentTime * 1000, DEFAULT_TIME_ZONE));
    // 小字用短寫（00:04+1），完整句（台北 00:04 隔天）放 hover 提示，免得把刻度列擠扁
    const short = `${formatClock(at)}${dayDiff === 0 ? "" : dayDiff < 0 ? "-1" : "+1"}`;
    const full = `${formatClock(at)}${dayDiff === 0 ? "" : ` ${t(dayDiff < 0 ? "timeline.localPrevDay" : "timeline.localNextDay")}`}`;
    return [{ country, clock, taipei: { short, full } }];
  });
  const gridWindow = useSyncExternalStore(
    subscribeGfwHourlyGridDataWindow,
    getGfwHourlyGridDataWindowSnapshot,
    () => null,
  );
  const trackWindow = useGfwV4TrackDataWindow();

  // 漁船資料窗：軸上以斜線標出視窗內「不在資料窗」的時段；目前時間落在窗外時另給跳轉。
  const candidates: { layer: string; start: number; end: number; first: string; last: string; outOfWindow: boolean }[] = [];
  if (gridWindow) {
    const start = Date.parse(gridWindow.startIso) / 1000;
    const end = Date.parse(gridWindow.endIsoExclusive) / 1000;
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      candidates.push({
        layer: "Grid",
        start,
        end,
        first: gridWindow.startIso.slice(0, 10),
        last: gridWindow.latestCompleteDate || new Date((end - 1) * 1000).toISOString().slice(0, 10),
        outOfWindow: gridWindow.status === "out-of-window",
      });
    }
  }
  if (trackWindow.status !== "unknown" && trackWindow.startUtcDate && trackWindow.endUtcDate) {
    const seconds = utcDateWindowSeconds(trackWindow.startUtcDate, trackWindow.endUtcDate);
    if (seconds) {
      candidates.push({
        layer: "Tracks",
        start: seconds.startUtcSeconds,
        end: seconds.endUtcSecondsExclusive,
        first: trackWindow.startUtcDate,
        last: trackWindow.endUtcDate,
        outOfWindow: trackWindow.status === "out-of-window",
      });
    }
  }
  const noticeMap = new Map<string, DataWindowNotice>();
  for (const c of candidates) {
    const key = `${c.start}|${c.end}`;
    const prev = noticeMap.get(key);
    const subject = t(prev ? "timeline.subject.data" : GFW_SUBJECT[c.layer] ?? "timeline.subject.data");
    const gaps = gapsOutsideDataWindow(windowStart, windowEnd, c.start, c.end);
    const jumpTarget = c.outOfWindow || prev?.jumpTarget != null
      ? nearestGfwWindowHour(currentTime, c.start, c.end)
      : null;
    noticeMap.set(key, {
      key,
      subject,
      gaps,
      text: describeDataWindow(subject, windowStart, windowEnd, c.start, c.end, c.first, c.last, i18n),
      title: t("timeline.available", { window: formatGfwUtcWindow(c.start, c.end) }),
      jumpTarget,
    });
  }
  const notices = [...noticeMap.values()].filter((n) => n.gaps.length > 0 || n.jumpTarget !== null);
  const gaps = notices.flatMap((n) => n.gaps);

  const duration = windowEnd - windowStart;
  const ticks = buildLiveTicks(windowStart, windowEnd, rangeDays);

  // 即時模式下 seek 是 no-op：改用 jumpToTime（會切到回放並停在該時刻，與既有「跳至」語意相同）
  const seekTo = (time: number) => {
    if (isLive) onJumpToTime(time);
    else if (duration > 0) onSeekByProgress((time - windowStart) / duration);
  };

  const clock = formatClock(currentTime);
  const multiDay = rangeDays > 1;
  // 多天時左側時間帶日期（原本指針上的標籤）；單天只顯示時分
  const timeLabel = multiDay && currentTime > 0 ? `${formatMonthDay(currentTime)} ${clock}` : clock;
  const lastDay = windowEnd - 1;
  const dateRange = multiDay ? `${formatMonthDay(windowStart)}–${formatMonthDay(lastDay)}` : formatMonthDay(windowStart);
  const dateChipLabel = t("timeline.rangeChip", { range: dateRange, days: rangeDays });
  const chipParts = slotParts(t("timeline.rangeChip", { range: SLOTS[0], days: SLOTS[1] }));

  return (
    <TimelineShell
      isDarkTheme={isDarkTheme}
      isMobile={isMobile}
      leftOffset={leftOffset}
      rootAttrs={{ "data-viewport-occluder": "timeline" }}
    >
      {({ expanded, popupOpen, setPopupOpen, onDragChange }) => (
        <>
          <div className="tl3-row">
            {isLive ? (
              <button
                type="button"
                className="tl3-btn tl3-btn--primary tl3-btn--play"
                onClick={() => onTimeModeChange("replay")}
                title={t("timeline.pauseLive")}
                aria-label={t("timeline.pauseLiveAria")}
              >
                <Pause size={12} fill="currentColor" strokeWidth={0} />
              </button>
            ) : (
              <button
                type="button"
                className="tl3-btn tl3-btn--primary tl3-btn--play"
                onClick={() => {
                  if (!playing) trackMapEvent("timeline_play");
                  onToggle();
                }}
                title={playing ? t("timeline.pause") : t("timeline.play")}
                aria-label={playing ? t("timeline.pause") : t("timeline.play")}
              >
                {playing ? <Pause size={12} fill="currentColor" strokeWidth={0} /> : <Play size={12} fill="currentColor" strokeWidth={0} />}
              </button>
            )}
            <span className={isFuture && !isLive ? "tl3-clock tl3-clock--future" : "tl3-clock"}>
              {/* 「尚無資料」掛在時間的冒號上：標籤中線（無／資之間）對齊冒號，且不佔列寬 */}
              {timeLabel.slice(0, timeLabel.lastIndexOf(":"))}
              <span className="tl3-colon">
                :
                {expanded && isFuture && !isLive && (
                  <span className="tl3-warnchip" role="status" title={t("timeline.futureNoDataTitle")}>{t("timeline.futureNoData")}</span>
                )}
              </span>
              {timeLabel.slice(timeLabel.lastIndexOf(":") + 1)}
            </span>
            {expanded && clocks.map(({ country, clock, taipei }) => taipei !== null ? (
              <span
                key={country}
                className="tl3-local"
                title={`${t(clock.utc ? "timeline.localClockAlignedUtcFull" : "timeline.localClockAlignedFull", { country: t(countryDef(country).labelKey), time: clock.time, taipei: taipei.full })}\n${t("timeline.localClockAlignedTitle")}`}
              >
                {t(clock.utc ? "timeline.localClockAlignedUtc" : "timeline.localClockAligned", { country: t(countryDef(country).labelKey), time: clock.time, taipei: taipei.short })}
              </span>
            ) : (
              <span key={country} className="tl3-local" title={t(clock.utc ? "timeline.localClockUtcTitle" : "timeline.localClockTitle")}>
                {clock.utc
                  ? t("timeline.localClockUtc", { country: t(countryDef(country).labelKey), time: clock.time })
                  : t("timeline.localClock", { country: t(countryDef(country).labelKey), time: clock.time, offset: clock.offset })}
                {clock.dayShift !== 0 && ` ${t(clock.dayShift < 0 ? "timeline.localPrevDay" : "timeline.localNextDay")}`}
              </span>
            ))}
            {expanded && isLive && (
              <span className="tl3-live"><i />{t("timeline.live")}</span>
            )}
            <TimeAxis
              compact={!expanded}
              ratio={progress}
              ticks={ticks}
              gaps={gaps}
              gapTitle={t("timeline.gapHint")}
              ariaLabel={t("timeline.axis")}
              ariaValueMin={windowStart}
              ariaValueMax={windowEnd}
              ariaValueNow={Math.round(currentTime)}
              ariaValueText={timeLabel}
              // 指標拖曳對齊到整分鐘（避免 15:59:59 這種顯示）
              onSeekRatio={(r) => seekTo(Math.min(windowEnd, Math.round((windowStart + r * duration) / 60) * 60))}
              onKey={(key, shiftKey) => {
                const next = keyboardSeekTarget(key, shiftKey, currentTime, windowStart, windowEnd);
                if (next === null) return false;
                seekTo(next);
                return true;
              }}
              onDragChange={onDragChange}
            />
            {expanded && (
              <select
                className="tl3-select tl3-select--mono"
                value={speed}
                onChange={(e) => onSpeedChange(Number(e.target.value))}
                title={t("timeline.speed")}
                aria-label={t("timeline.speed")}
              >
                {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            )}
            {expanded && (
              <button
                type="button"
                className="tl3-chip"
                onClick={() => setPopupOpen(!popupOpen)}
                title={t("timeline.dateRangeTitle")}
                aria-label={t("timeline.dateRangeAria", { label: dateChipLabel })}
                aria-expanded={popupOpen}
                aria-haspopup="dialog"
              >
                {chipParts[0]}<span className="mono">{dateRange}</span>{chipParts[1]}<span className="mono">{rangeDays}</span>{chipParts[2]}
              </button>
            )}
          </div>

          {expanded && popupOpen && (
            <div className="tl3-pop" role="dialog" aria-label={t("timeline.dateRangeDialog")}>
              <div className="tl3-pop-row">
                <button type="button" className="tl3-btn tl3-btn--icon tl3-btn--ghost" onClick={() => onShiftDate(-1)} title={t("timeline.prevDay")} aria-label={t("timeline.prevDay")}>
                  <ChevronLeft size={13} />
                </button>
                <input
                  type="date"
                  className="tl3-date-input"
                  aria-label={t("timeline.date")}
                  value={formatTaiwanDateInputValue(selectedDate)}
                  onChange={(e) => {
                    const date = parseTaiwanDateInputValue(e.target.value);
                    if (date) onDateChange(date);
                  }}
                />
                <span className="tl3-date-dim">{t("timeline.weekdayFormat", { day: weekdayLabel(windowStart, i18n) })}</span>
                <button type="button" className="tl3-btn tl3-btn--icon tl3-btn--ghost" onClick={() => onShiftDate(1)} title={t("timeline.nextDay")} aria-label={t("timeline.nextDay")}>
                  <ChevronRight size={13} />
                </button>
              </div>
              <div className="tl3-pop-row">
                <button
                  type="button"
                  className="tl3-btn"
                  aria-pressed={isLive}
                  onClick={() => { if (!isLive) onTimeModeChange("live"); }}
                  title={isLive ? t("timeline.nowIsLive") : t("timeline.backToLive")}
                >
                  {t("timeline.now")}
                </button>
                <label className="tl3-field">
                  {t("timeline.range")}
                  <select
                    className="tl3-select"
                    value={rangeDays}
                    onChange={(e) => onRangeDaysChange(Number(e.target.value))}
                    title={t("timeline.daysShown")}
                    aria-label={t("timeline.daysShown")}
                  >
                    {RANGE_DAYS.map((n) => <option key={n} value={n}>{t("timeline.days", { count: n })}</option>)}
                  </select>
                </label>
              </div>
            </div>
          )}

          {expanded && notices.length > 0 && (
            <div className="tl3-notes" role="status">
              {notices.map((n) => (
                <span key={n.key} className="tl3-group">
                  {n.text && <span className="tl3-warnchip" title={n.title}>{n.text}</span>}
                  {n.jumpTarget !== null && (
                    <button
                      type="button"
                      className="tl3-btn tl3-btn--small"
                      onClick={() => { if (n.jumpTarget !== null) onJumpToTime(n.jumpTarget); }}
                      title={n.title}
                    >
                      {t("timeline.jumpAvailable")}
                    </button>
                  )}
                </span>
              ))}
              {gaps.length > 0 && <span className="tl3-hint">{t("timeline.gapHint")}</span>}
            </div>
          )}
        </>
      )}
    </TimelineShell>
  );
}
