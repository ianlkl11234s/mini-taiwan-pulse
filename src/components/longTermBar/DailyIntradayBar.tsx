// 每日數值＋可展開成當天（STANDARD.md §5，站主 2026-12-02 拍板）。
// 每日檢視：每天一根長條，點一根＝展開成那天；當天檢視：同一條時間條換成 0–24 時刻度，可拖、▶ 播放，「回每日」收回。
// 事件點的 EventBar／EventCountChart 不動；這裡是另一條分支，只給宣告 `intraday` 的圖層用。
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { BORDER, COLORS, CONTROL, FONT_CJK, FONT_DATA, FONT_SIZE, LIGHT, RADIUS, SPACING, WHITE_ALPHA } from "../../styles/designTokens";
import { useLocale } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import type { LongTermIntraday, LongTermSpec } from "../../data/layerLongTerm";
import { intradayBarDraw, intradayDayClickable, intradayIsToday, intradayPlayLastSlot, type IntradayDays, type IntradayDetail } from "../../data/longTermIntraday";
import { zonedDateKey } from "../../lib/zonedTime";
import { LONG_TERM_INTRADAY_MINUTES_PER_SECOND_AT_1X, LONG_TERM_PLAY_SPEEDS, type LongTermPeriod } from "../../lib/longTermTime";
import {
  hasLongTermSelection, longTermBarStore, periodsOf, selectionOf, useLongTermBarState, useLongTermSlot,
} from "../../state/longTermBarStore";
import type { DailyIntradayAdapter } from "./adapters";
import { layerDisplayName, periodLabel } from "./longTermText";
import { useChartTooltip } from "../ChartHoverTooltip";
import "./longTermBar.css";

const BARS_H = 80;
const PAD = { l: 40, r: 6, t: 6, b: 16 } as const;

const hm = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** 沒選過日期＝最新一天（不是期別軸最後一格的今天） */
function shownDayIndex(periods: readonly LongTermPeriod[], selected: number, explicit: boolean, latest: string | null): number {
  if (explicit || !latest) return selected;
  const i = periods.findIndex((p) => p.start === latest);
  return i >= 0 ? i : selected;
}

function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(560);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(Math.max(200, Math.round(el.clientWidth)));
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function DailyIntradayBar({ layerKey, spec, intraday, adapter, isDark }: {
  layerKey: string; spec: LongTermSpec; intraday: LongTermIntraday; adapter: DailyIntradayAdapter; isDark: boolean;
}) {
  const i18n = useLocale();
  const { t } = i18n;
  const st = useLongTermBarState();
  const days = adapter.useDays();
  const detail = adapter.useDetail();
  const slotRaw = useLongTermSlot(layerKey);
  const periods = periodsOf(layerKey);
  const [sel] = selectionOf(st, layerKey);
  const dayIdx = shownDayIndex(periods, sel, hasLongTermSelection(st, layerKey), days.latestDate);
  const day = periods[dayIdx];
  const date = day?.start ?? null;
  const info = date ? days.byDate.get(date) : undefined;
  const expanded = !!st.expanded[layerKey];
  const dayDetail = detail && detail.date === date ? detail : null;
  const N = intraday.slotsPerDay;
  const playLast = intradayPlayLastSlot(dayDetail, N);
  const lastSlot = playLast ?? N - 1;
  const slot = Math.max(0, Math.min(N - 1, slotRaw ?? lastSlot));
  const color = (LAYER_MANIFEST as unknown as Record<string, { color: string }>)[layerKey]?.color ?? (isDark ? COLORS.accent : LIGHT.accent);
  const name = layerDisplayName(layerKey, i18n);

  const text = isDark ? COLORS.textDefault : LIGHT.textDefault;
  const strong = isDark ? COLORS.textStrong : LIGHT.textStrong;
  const muted = isDark ? COLORS.textMuted : LIGHT.textMuted;
  const accent = isDark ? COLORS.accent : LIGHT.accent;
  const danger = isDark ? COLORS.statusErr : LIGHT.statusErr;
  const ctrlBorder = isDark ? CONTROL.border : LIGHT.controlBorder;
  const btn = {
    font: "inherit", fontSize: FONT_SIZE.base, color: text, cursor: "pointer",
    background: isDark ? CONTROL.bg : LIGHT.controlBg,
    border: `1px solid ${ctrlBorder}`, borderRadius: RADIUS.md, padding: "1px 8px",
  } as const;
  const num = { fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums" } as const;

  const dateText = periodLabel(layerKey, day, "day", t, i18n.active);
  const provisional = info?.state === "provisional";
  // 選定那天的明細還沒下載好不能播：終點未知，播下去會跑進缺資料／未來的格子
  const canPlay = expanded && playLast != null && playLast >= 1;
  const playTitle = !expanded ? t("longTerm.intraday.playNeedsDay") : st.playing ? t("longTerm.bar.pause") : t("longTerm.intraday.play", { minutes: intraday.slotMinutes });
  const help = t("longTerm.intraday.help");
  const rawSlotValue = dayDetail?.series?.[slot];
  const slotValue = rawSlotValue != null && Number.isFinite(rawSlotValue) ? rawSlotValue : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: SPACING.xxs, fontFamily: FONT_CJK, ["--ltb-accent" as string]: accent }}>
      <div style={{ display: "flex", alignItems: "center", gap: SPACING.sm, minHeight: 22 }}>
        <button type="button" className="ltb-focus" aria-label={playTitle} title={playTitle} disabled={!canPlay && !st.playing}
          onClick={() => (st.playing ? longTermBarStore.pause() : longTermBarStore.playIntraday(layerKey, intraday.slotMinutes, lastSlot))}
          style={{ ...btn, width: 24, height: 22, padding: 0, display: "inline-grid", placeItems: "center", opacity: canPlay || st.playing ? 1 : 0.4, cursor: canPlay || st.playing ? "pointer" : "not-allowed" }}>
          {st.playing ? <Pause size={12} fill="currentColor" strokeWidth={0} /> : <Play size={12} fill="currentColor" strokeWidth={0} />}
        </button>
        <span role="radiogroup" aria-label={t("longTerm.bar.speedGroup")} style={{ display: "inline-flex", border: `1px solid ${ctrlBorder}`, borderRadius: RADIUS.md, padding: 1, gap: 1, flexShrink: 0 }}>
          {LONG_TERM_PLAY_SPEEDS.map((s) => {
            const on = st.speed === s;
            return (
              <button key={s} type="button" className="ltb-focus" role="radio" aria-checked={on}
                title={t("longTerm.intraday.speedTitle", { minutes: LONG_TERM_INTRADAY_MINUTES_PER_SECOND_AT_1X * s })}
                onClick={() => longTermBarStore.setSpeed(s)}
                style={{ font: "inherit", ...num, fontSize: FONT_SIZE.sm, border: "none", borderRadius: RADIUS.sm, padding: "1px 5px", cursor: "pointer",
                  background: on ? (isDark ? COLORS.accentFaint : LIGHT.accentFaint) : "transparent", color: on ? accent : muted }}>
                {`${s}×`}
              </button>
            );
          })}
        </span>
        <span style={{ fontSize: FONT_SIZE.md, fontWeight: 600, color: strong, whiteSpace: "nowrap" }}>{adapter.title(t)}</span>
        <span role="status" style={{ fontSize: FONT_SIZE.base, color: muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>
          {days.status === "loading" ? t("longTerm.bar.loading") : days.status === "error" || days.dayError ? <span style={{ color: danger }}>{t("longTerm.bar.loadFailed")}</span> : (
            <>
              <span style={{ ...num, color: strong }}>{expanded ? `${dateText} ${hm(slot * intraday.slotMinutes)}` : dateText}</span>
              {"　"}
              {expanded && slotValue != null && <span style={{ ...num, color: strong }}>{adapter.slotValueText(slotValue, i18n)}</span>}
              {!expanded && (info?.value != null
                ? <span style={{ ...num, color: strong }}>{adapter.valueText(info.value, i18n)}</span>
                : <span>{t("longTerm.intraday.noValue")}</span>)}
              {provisional && <span style={{ marginLeft: 6, color: accent, border: `1px dashed ${accent}`, borderRadius: RADIUS.pill, padding: "0 6px" }}>{t("longTerm.intraday.provisional")}</span>}
            </>
          )}
        </span>
        <span style={{ flex: 1 }} />
        {(days.status === "error" || days.dayError) && <button type="button" className="ltb-focus" style={{ ...btn, color: danger, whiteSpace: "nowrap" }} onClick={adapter.retry}>{t("longTerm.bar.retry")}</button>}
        {expanded
          ? <button type="button" className="ltb-focus" style={{ ...btn, whiteSpace: "nowrap" }} onClick={() => longTermBarStore.collapseDay(layerKey)}>{t("longTerm.intraday.backToDaily")}</button>
          : <button type="button" className="ltb-focus" style={{ ...btn, whiteSpace: "nowrap" }} onClick={adapter.selectLatest}>{t("longTerm.intraday.latest")}</button>}
        <span title={help} aria-label={help} role="note" tabIndex={0} className="ltb-focus"
          style={{ ...btn, cursor: "help", width: 20, height: 20, padding: 0, display: "inline-grid", placeItems: "center", borderRadius: RADIUS.full, color: muted }}>?</span>
      </div>
      {expanded
        ? <IntradayTrack layerKey={layerKey} intraday={intraday} detail={dayDetail} isToday={intradayIsToday(date, zonedDateKey(Date.now()), dayDetail, N)}
            slot={slot} color={color} isDark={isDark} dateText={dateText} adapter={adapter} />
        : <DailyChart layerKey={layerKey} spec={spec} periods={periods} days={days} selected={dayIdx} slotsPerDay={N}
            color={color} isDark={isDark} adapter={adapter} ariaLabel={t("longTerm.intraday.chartLabel", { layer: name })} />}
    </div>
  );
}

function niceMax(v: number): number {
  if (v <= 0) return 10;
  const mag = 10 ** Math.floor(Math.log10(v));
  const step = mag / 2;
  return Math.ceil(v / step) * step;
}

function DailyChart({ layerKey, periods, days, selected, slotsPerDay, color, isDark, adapter, ariaLabel }: {
  layerKey: string; spec: LongTermSpec; periods: readonly LongTermPeriod[]; days: IntradayDays; selected: number; slotsPerDay: number;
  color: string; isDark: boolean; adapter: DailyIntradayAdapter; ariaLabel: string;
}) {
  const i18n = useLocale();
  const { t, formatNumber } = i18n;
  const [wrapRef, w] = useWidth();
  const hatchId = `lti-hatch-${useId().replace(/:/g, "")}`;
  const text = isDark ? COLORS.textDefault : LIGHT.textDefault;
  const dim = isDark ? COLORS.textDim : LIGHT.textDim;
  const grid = isDark ? BORDER.soft : LIGHT.borderSoft;
  const axis = isDark ? BORDER.strong : LIGHT.borderStrong;
  const hatch = isDark ? WHITE_ALPHA[40] : LIGHT.borderStrong;
  const accent = isDark ? COLORS.accent : LIGHT.accent;

  const n = periods.length;
  const ih = BARS_H;
  const chartH = PAD.t + ih + PAD.b;
  const iw = w - PAD.l - PAD.r;
  const bw = n > 0 ? iw / n : iw;
  const values = periods.map((p) => days.byDate.get(p.start)?.value ?? 0);
  const maxV = niceMax(Math.max(0, ...values));
  const xAt = (i: number) => PAD.l + i * bw;
  const idxAt = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.floor(((clientX - r.left - PAD.l) / iw) * n)));
  };
  const open = (i: number) => {
    const info = days.byDate.get(periods[i]?.start ?? "");
    if (intradayDayClickable(info)) longTermBarStore.expandDay(layerKey, i);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      longTermBarStore.select(layerKey, [Math.max(0, Math.min(n - 1, selected + (e.key === "ArrowLeft" ? -1 : 1))), Math.max(0, Math.min(n - 1, selected + (e.key === "ArrowLeft" ? -1 : 1)))]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open(selected);
    }
  };
  // 月份標籤：右下角留給「每根＝1 天」，太靠右的月份只畫分隔線
  const monthStarts = periods.map((p, i) => ({ p, i })).filter(({ p, i }) => i === 0 || p.month !== periods[i - 1]?.month);
  const labelRoom = (i: number) => xAt(i) < w - PAD.r - 90;

  return (
    <div ref={wrapRef} style={{ width: "100%" }}>
      <svg width={w} height={chartH} role="img" aria-label={ariaLabel} tabIndex={0} className="ltb-focus" onKeyDown={onKey}
        style={{ display: "block", userSelect: "none", cursor: "pointer" }}
        onPointerDown={(e) => open(idxAt(e.clientX, e.currentTarget))}>
        <defs>
          <pattern id={hatchId} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={5} stroke={hatch} strokeWidth={1.4} />
          </pattern>
        </defs>
        {[0, maxV / 2, maxV].map((v) => {
          const y = PAD.t + ih - (v / maxV) * ih;
          return (
            <g key={v}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} stroke={v ? grid : axis} />
              <text x={PAD.l - 5} y={y + 3.5} fill={dim} fontSize={FONT_SIZE.xs} textAnchor="end" fontFamily={FONT_DATA}>{formatNumber(v)}</text>
            </g>
          );
        })}
        <rect x={xAt(selected)} y={PAD.t - 3} width={bw} height={ih + 3}
          fill={isDark ? COLORS.accentFaint : LIGHT.accentFaint} stroke={isDark ? BORDER.accent : LIGHT.accent} />
        {periods.map((p, i) => {
          const info = days.byDate.get(p.start);
          const draw = intradayBarDraw(info, p.start, days.latestDate, slotsPerDay);
          const x = xAt(i) + 1;
          const bwi = Math.max(1, bw - 2);
          const label = periodLabel(layerKey, p, "day", t, i18n.active);
          const provisional = info?.state === "provisional";
          const outline = provisional ? { stroke: accent, strokeDasharray: "2 2", strokeWidth: 1 } : {};
          if (draw === "future") return null;
          if (draw === "hatch" || draw === "noValue") {
            const title = info?.state === "missing" || !info ? t("longTerm.intraday.dayMissing", { date: label })
              : draw === "hatch" ? t("longTerm.intraday.dayMostlyMissing", { date: label })
                : t("longTerm.intraday.dayNoValue", { date: label });
            const h = draw === "noValue" ? ih * 0.35 : ih;
            return (
              <rect key={i} x={x} y={PAD.t + ih - h} width={bwi} height={h} fill={`url(#${hatchId})`} fillOpacity={draw === "noValue" ? 0.6 : 1} {...outline}>
                <title>{provisional ? `${title}（${t("longTerm.intraday.provisional")}）` : title}</title>
              </rect>
            );
          }
          const v = info?.value ?? 0;
          const h = Math.max(1, (v / maxV) * ih);
          const op = i === selected ? 1 : 0.55;
          const tip = `${label}：${adapter.valueText(v, i18n)}${provisional ? `（${t("longTerm.intraday.provisional")}）` : ""}${draw === "barPartial" ? `；${t("longTerm.intraday.partialNote", { pct: Math.round(((info?.slotsMissing ?? 0) / slotsPerDay) * 100) })}` : ""}`;
          return (
            <g key={i}>
              <rect x={x} y={PAD.t + ih - h} width={bwi} height={h} rx={1} fill={color} fillOpacity={op} {...outline}><title>{tip}</title></rect>
              {draw === "barPartial" && <rect x={x} y={PAD.t + ih - h} width={bwi} height={h} fill={`url(#${hatchId})`} fillOpacity={0.5} pointerEvents="none" />}
            </g>
          );
        })}
        {monthStarts.map(({ p, i }) => {
          const x = xAt(i);
          return (
            <g key={p.start}>
              <line x1={x} x2={x} y1={PAD.t} y2={PAD.t + ih + 5} stroke={axis} />
              {labelRoom(i) && <text x={x + 4} y={chartH - 3} fill={text} fontSize={FONT_SIZE.sm}>{t("longTerm.intraday.monthTick", { year: p.year, month: p.month ?? 1 })}</text>}
            </g>
          );
        })}
        <text x={w - PAD.r} y={chartH - 3} fill={dim} fontSize={FONT_SIZE.xs} textAnchor="end">{t("longTerm.intraday.perBar")}</text>
      </svg>
    </div>
  );
}

function IntradayTrack({ layerKey, intraday, detail, isToday, slot, color, isDark, dateText, adapter }: {
  layerKey: string; intraday: LongTermIntraday; detail: IntradayDetail | null; isToday: boolean; slot: number;
  color: string; isDark: boolean; dateText: string; adapter: DailyIntradayAdapter;
}) {
  const i18n = useLocale();
  const { t, formatNumber } = i18n;
  const [wrapRef, w] = useWidth();
  const hatchId = `lti-thatch-${useId().replace(/:/g, "")}`;
  const dragging = useRef(false);
  const [hover, setHover] = useState<number | null>(null);
  const tip = useChartTooltip();
  const text = isDark ? COLORS.textDefault : LIGHT.textDefault;
  const strong = isDark ? COLORS.textStrong : LIGHT.textStrong;
  const dim = isDark ? COLORS.textDim : LIGHT.textDim;
  const grid = isDark ? BORDER.soft : LIGHT.borderSoft;
  const axis = isDark ? BORDER.strong : LIGHT.borderStrong;
  const hatch = isDark ? WHITE_ALPHA[40] : LIGHT.borderStrong;
  const base = isDark ? CONTROL.bg : LIGHT.controlBg;

  const N = intraday.slotsPerDay;
  const m = intraday.slotMinutes;
  const ih = BARS_H - 10;
  const chartH = PAD.t + ih + PAD.b;
  const iw = w - PAD.l - PAD.r;
  const sw = iw / N;
  const xAt = (s: number) => PAD.l + s * sw;
  const slotAt = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((clientX - r.left - PAD.l) / iw) * N)));
  };
  // 缺時段：連續的缺格合成一段；今天最後一格之後是「還沒發生」，留白不畫斜線
  const last = detail ? detail.lastSlot : -1;
  const end = detail ? (isToday ? last : N - 1) : -1;
  const runs: { from: number; to: number }[] = [];
  if (detail) {
    let s0 = -1;
    for (let s = 0; s <= end; s++) {
      const miss = !detail.slotHasData[s];
      if (miss && s0 < 0) s0 = s;
      if ((!miss || s === end) && s0 >= 0) { runs.push({ from: s0, to: miss ? s : s - 1 }); s0 = -1; }
    }
  }
  // 當天曲線：缺格（NaN）斷開，不畫成 0；未來時段不畫
  const series = detail?.series ?? null;
  const valueAt = (s: number) => {
    const v = series?.[s];
    return v != null && Number.isFinite(v) ? v : null;
  };
  let maxS = 0;
  for (let s = 0; s <= end; s++) maxS = Math.max(maxS, valueAt(s) ?? 0);
  const maxY = niceMax(maxS);
  const yAt = (v: number) => PAD.t + ih - (v / maxY) * ih;
  const segments: { from: number; to: number }[] = [];
  if (series) {
    let s0 = -1;
    for (let s = 0; s <= end + 1; s++) {
      const ok = s <= end && valueAt(s) != null;
      if (ok && s0 < 0) s0 = s;
      if (!ok && s0 >= 0) { segments.push({ from: s0, to: s - 1 }); s0 = -1; }
    }
  }
  const areaPath = (seg: { from: number; to: number }) => {
    const pts: string[] = [];
    for (let s = seg.from; s <= seg.to; s++) pts.push(`${(xAt(s) + sw / 2).toFixed(1)},${yAt(valueAt(s) ?? 0).toFixed(1)}`);
    const x0 = (xAt(seg.from) + sw / 2).toFixed(1), x1 = (xAt(seg.to) + sw / 2).toFixed(1), y0 = (PAD.t + ih).toFixed(1);
    return { area: `M${x0},${y0}L${pts.join("L")}L${x1},${y0}Z`, line: `M${pts.join("L")}` };
  };
  const showTip = (s: number, clientX: number, clientY: number) => {
    const v = s <= end ? valueAt(s) : null;
    tip.show(clientX, clientY, {
      title: hm(s * m),
      rows: [v == null ? { value: s <= end ? t("longTerm.intraday.slotNoData", { time: "" }).trim() : "—" } : { dot: color, value: adapter.slotValueText(v, i18n) }],
    });
  };
  const slotText = (s: number) => {
    const v = valueAt(s);
    if (s > end) return hm(s * m);
    return v == null ? t("longTerm.intraday.slotNoData", { time: hm(s * m) }) : `${hm(s * m)} ${adapter.slotValueText(v, i18n)}`;
  };

  const onPointer = (e: PointerEvent<SVGSVGElement>) => longTermBarStore.setSlot(layerKey, slotAt(e.clientX, e.currentTarget));
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? Math.round(60 / m) : 1;
    const next = e.key === "ArrowLeft" || e.key === "ArrowDown" ? slot - step
      : e.key === "ArrowRight" || e.key === "ArrowUp" ? slot + step
        : e.key === "Home" ? 0 : e.key === "End" ? (last >= 0 ? last : N - 1) : null;
    if (next == null) return;
    e.preventDefault();
    longTermBarStore.setSlot(layerKey, Math.max(0, Math.min(N - 1, next)));
  };
  const hours = Array.from({ length: 9 }, (_, i) => i * 3);
  const cx = xAt(slot) + sw / 2;
  const hv = hover == null ? null : valueAt(hover);
  const hx = hover == null ? 0 : xAt(hover) + sw / 2;

  return (
    <div ref={wrapRef} style={{ width: "100%" }}>
      <svg width={w} height={chartH} role="slider" tabIndex={0} className="ltb-focus"
        aria-label={t("longTerm.intraday.trackLabel", { date: dateText })} aria-valuemin={0} aria-valuemax={N - 1} aria-valuenow={slot}
        aria-valuetext={slotText(slot)} onKeyDown={onKey}
        style={{ display: "block", userSelect: "none", touchAction: "none", cursor: "ew-resize" }}
        onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); onPointer(e); }}
        onPointerMove={(e) => {
          const s = slotAt(e.clientX, e.currentTarget);
          setHover(s);
          showTip(s, e.clientX, e.clientY);
          if (dragging.current) onPointer(e);
        }}
        onPointerLeave={() => { setHover(null); tip.hide(); }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}>
        <defs>
          <pattern id={hatchId} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={5} stroke={hatch} strokeWidth={1.4} />
          </pattern>
        </defs>
        <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill={base} rx={RADIUS.sm} />
        {series && [maxY / 2, maxY].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={w - PAD.r} y1={yAt(v)} y2={yAt(v)} stroke={grid} />
            <text x={PAD.l - 5} y={yAt(v) + 3.5} fill={dim} fontSize={FONT_SIZE.xs} textAnchor="end" fontFamily={FONT_DATA}>{formatNumber(v)}</text>
          </g>
        ))}
        {series && <text x={PAD.l - 5} y={PAD.t + ih + 3.5} fill={dim} fontSize={FONT_SIZE.xs} textAnchor="end" fontFamily={FONT_DATA}>0</text>}
        {segments.map((seg) => {
          const d = areaPath(seg);
          return (
            <g key={seg.from} pointerEvents="none">
              <path d={d.area} fill={color} fillOpacity={0.35} />
              <path d={d.line} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
            </g>
          );
        })}
        {runs.map((r) => (
          <rect key={r.from} x={xAt(r.from)} y={PAD.t} width={(r.to - r.from + 1) * sw} height={ih} fill={`url(#${hatchId})`}>
            <title>{t("longTerm.intraday.slotsMissing", { from: hm(r.from * m), to: hm((r.to + 1) * m) })}</title>
          </rect>
        ))}
        {hours.map((h) => {
          const x = PAD.l + (h / 24) * iw;
          return (
            <g key={h}>
              <line x1={x} x2={x} y1={PAD.t + ih} y2={PAD.t + ih + 4} stroke={axis} />
              <text x={x} y={chartH - 3} fill={h % 6 === 0 ? text : dim} fontSize={FONT_SIZE.xs} textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"} fontFamily={FONT_DATA}>{h}</text>
            </g>
          );
        })}
        <text x={PAD.l - 5} y={chartH - 3} fill={dim} fontSize={FONT_SIZE.xs} textAnchor="end">{t("longTerm.intraday.hourAxis")}</text>
        {hover != null && hv != null && <circle cx={hx} cy={yAt(hv)} r={3} fill={strong} pointerEvents="none" />}
        <line x1={cx} x2={cx} y1={PAD.t - 3} y2={PAD.t + ih + 3} stroke={color} strokeWidth={2} />
        <circle cx={cx} cy={valueAt(slot) != null ? yAt(valueAt(slot)!) : PAD.t + ih / 2} r={5} fill={color} stroke={strong} strokeWidth={1} />
      </svg>
      {tip.node}
    </div>
  );
}
