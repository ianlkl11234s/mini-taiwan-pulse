/**
 * 國道車速回放（FWY-1）圖例＋日期選單。
 * - 車速五級色（與地圖 paint 同一組常數）＋無車速；車流量模式另加門架圓說明。
 * - 日期選單：月曆格，資料範圍內每天一格；有檔可點、初步數字加虛框與「初」標、缺資料反灰不可點。
 *   點一天＝經 timelineJumpBridge 把全站時間軸跳到那天的同一時刻（timeStore 只有 useTimeline 能寫）。
 * - 時間軸那天沒有檔：提示並給「跳到最新一天」。
 * - 方法說明預設收合（先放數字與色階）。
 */
import { useState, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchHatch, SwatchLine, SwatchSquare, useLegendTheme } from "./legendKit";
import { oneOfParam, paramStr, useLayerParams } from "../../layers/layerParamsAccess";
import { timeStore } from "../../state/timeStore";
import { useLocale } from "../../state/localeStore";
import { requestTimelineJump } from "../../state/timelineJumpBridge";
import { COLORS, FONT_DATA, FONT_SIZE, LIGHT, RADIUS } from "../../styles/designTokens";
import { zonedMidnightMs, zonedSecondsOfDay } from "../../lib/zonedTime";
import { freewayGantrySnapshot, subscribeFreewayGantry } from "../../data/freewayGantryReplayStore";
import {
  FREEWAY_GANTRY_MODES, FREEWAY_GANTRY_NODATA_COLOR, FREEWAY_GANTRY_REPLAY_KEY, FREEWAY_GANTRY_SPEED_BREAKS,
  FREEWAY_GANTRY_SPEED_COLORS, FREEWAY_GANTRY_VOLUME_COLOR, SLOT_SECONDS, SLOTS_PER_DAY,
  freewayGantryDateStates, type FreewayGantryDateState, type FreewayGantryIndex,
} from "../../data/freewayGantryReplayTypes";

const subscribeDate = (cb: () => void) => timeStore.subscribeDate(cb);
const getDate = () => timeStore.getDateKey();

/** 跳到某天：保留目前的時刻；那天的包只到某時段時，夾到最後一個時段 */
function jumpToDate(index: FreewayGantryIndex, date: string): void {
  const entry = index.days.find((d) => d.date === date);
  let sec = zonedSecondsOfDay(timeStore.getTime() * 1000);
  const missing = entry?.slots_missing ?? 0;
  if (entry && missing > 0) sec = Math.min(sec, Math.max(0, (SLOTS_PER_DAY - missing - 1) * SLOT_SECONDS));
  requestTimelineJump(zonedMidnightMs(date) / 1000 + sec);
}

function speedLabel(i: number): string {
  const b = FREEWAY_GANTRY_SPEED_BREAKS;
  if (i === 0) return `< ${b[0]}`;
  if (i === b.length) return `≥ ${b[b.length - 1]}`;
  return `${b[i - 1]}–${b[i]}`;
}

function DatePicker({ index, selected }: { index: FreewayGantryIndex; selected: string }) {
  const theme = useLegendTheme();
  const { t, locale } = useLocale();
  const accent = theme.isDark ? COLORS.accent : LIGHT.accent;
  const states = freewayGantryDateStates(index);
  const byDate = new Map(states.map((s) => [s.date, s.state] as const));
  const months = [...new Set(states.map((s) => s.date.slice(0, 7)))];
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const monthFmt = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", timeZone: "UTC" });
  // 2023-01-01 是星期日
  const heads = Array.from({ length: 7 }, (_, i) => weekday.format(new Date(Date.UTC(2023, 0, 1 + i))));
  const cellStyle = (state: FreewayGantryDateState | undefined, isSel: boolean) => ({
    height: 20, minWidth: 0, padding: 0, borderRadius: RADIUS.sm, fontFamily: FONT_DATA, fontSize: FONT_SIZE.xs,
    fontVariantNumeric: "tabular-nums" as const, position: "relative" as const,
    cursor: state && state !== "missing" ? "pointer" : "default",
    color: isSel ? theme.textStrong : !state ? theme.textDim : state === "missing" ? theme.textMuted : theme.textDefault,
    background: isSel ? (theme.isDark ? COLORS.accentFaint : LIGHT.accentFaint) : state === "missing" ? theme.hatch : state ? theme.bgSubtle : "transparent",
    border: `1px ${state === "provisional" ? "dashed" : "solid"} ${isSel ? accent : state === "provisional" ? accent : "transparent"}`,
    textDecoration: state === "missing" ? "line-through" : undefined,
    opacity: state ? 1 : 0.35,
  });
  return <div style={{ marginTop: 6 }}>
    {months.map((ym) => {
      const [y, m] = ym.split("-").map(Number) as [number, number];
      const first = new Date(Date.UTC(y, m - 1, 1));
      const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
      // 只畫有涵蓋日的週（範圍外的整週不佔高度）
      const cells: (string | null)[] = [
        ...Array.from({ length: first.getUTCDay() }, () => null),
        ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`),
      ];
      const weeks: (string | null)[][] = [];
      for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
      const shown = weeks.filter((w) => w.some((d) => d && byDate.has(d))).flat();
      return <div key={ym} style={{ marginBottom: 6 }}>
        <div style={{ fontSize: FONT_SIZE.xs, color: theme.textMuted, marginBottom: 2 }}>{monthFmt.format(first)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {heads.map((h, i) => <div key={`h${i}`} style={{ textAlign: "center", fontSize: FONT_SIZE.xs, color: theme.textDim }}>{h}</div>)}
          {shown.map((date, i) => {
            if (!date) return <div key={`e${i}`} />;
            const state = byDate.get(date);
            const isSel = date === selected;
            const clickable = state === "data" || state === "provisional";
            const title = state === "missing" ? t("legend.freewayGantry.dateMissing", { date })
              : state === "provisional" ? t("legend.freewayGantry.dateProvisional", { date }) : state ? date : undefined;
            return <button
              key={date} type="button" disabled={!clickable} title={title} aria-label={title ?? date} aria-pressed={isSel}
              onClick={() => clickable && jumpToDate(index, date)} style={cellStyle(state, isSel)}
            >{Number(date.slice(8))}</button>;
          })}
        </div>
      </div>;
    })}
    <div style={{ display: "flex", gap: 10, fontSize: FONT_SIZE.xs, color: theme.textMuted, flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><SwatchSquare color={theme.bgSubtle} stroke={theme.border} opacity={1} />{t("legend.freewayGantry.legendData")}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><SwatchSquare color={accent} outline />{t("legend.freewayGantry.provisional")}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><SwatchHatch />{t("legend.freewayGantry.legendMissing")}</span>
    </div>
  </div>;
}

export function FreewayGantryReplayLegend() {
  const theme = useLegendTheme();
  const { t } = useLocale();
  const K = FREEWAY_GANTRY_REPLAY_KEY;
  const values = useLayerParams(K);
  const mode = oneOfParam(paramStr(values, K, "freewayGantryReplayMode"), FREEWAY_GANTRY_MODES, "speed");
  const snap = useSyncExternalStore(subscribeFreewayGantry, freewayGantrySnapshot, freewayGantrySnapshot);
  const date = useSyncExternalStore(subscribeDate, getDate, getDate);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { index, status } = snap;
  const entry = index?.days.find((d) => d.date === date);
  const latest = index?.days[index.days.length - 1]?.date;
  const accent = theme.isDark ? COLORS.accent : LIGHT.accent;
  const btn = {
    height: 22, padding: "0 8px", borderRadius: RADIUS.md, cursor: "pointer", flexShrink: 0,
    border: `1px solid ${theme.border}`, background: theme.bgSubtle, color: theme.textDefault, fontSize: FONT_SIZE.xs,
    display: "inline-flex", alignItems: "center", gap: 4,
  } as const;

  return <div>
    <LegendTitle zh={t("legend.freewayGantry.title")} en="Freeway Speed Replay" />
    {status.state === "error" && <LegendNote>{t("legend.freewayGantry.loadError", { message: status.message })}</LegendNote>}
    {status.state === "loading" && <LegendNote>{t("legend.freewayGantry.loading", { date: status.date })}</LegendNote>}

    {index && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 2 }}>
      <span style={{ fontFamily: FONT_DATA, fontSize: FONT_SIZE.sm, color: theme.textStrong, fontVariantNumeric: "tabular-nums" }}>{date}</span>
      {entry?.provisional && <span title={t("legend.freewayGantry.provisionalNote")} style={{
        fontSize: FONT_SIZE.xs, padding: "0 6px", borderRadius: RADIUS.pill, border: `1px dashed ${accent}`, color: theme.textStrong,
      }}>{t("legend.freewayGantry.provisional")}</span>}
      <button type="button" aria-expanded={pickerOpen} onClick={() => setPickerOpen((v) => !v)} style={{ ...btn, marginLeft: "auto" }}>
        {t(pickerOpen ? "legend.freewayGantry.hideDates" : "legend.freewayGantry.pickDate")}
      </button>
    </div>}
    {index && !entry && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 }}>
      <span style={{ flex: "1 1 160px", fontSize: FONT_SIZE.sm, color: theme.textMuted }}>
        {t("legend.freewayGantry.noData", { date, first: index.days[0]?.date ?? "—", last: latest ?? "—" })}
      </span>
      {latest && <button type="button" onClick={() => jumpToDate(index, latest)} style={btn}>{t("legend.freewayGantry.jumpLatest")}</button>}
    </div>}
    {index && pickerOpen && <DatePicker index={index} selected={date} />}

    <div style={{ marginTop: 6, fontSize: FONT_SIZE.sm, color: theme.textDefault }}>{t("legend.freewayGantry.speedTitle")}</div>
    {[...FREEWAY_GANTRY_SPEED_COLORS].map((c, i) => ({ c, i })).reverse().map(({ c, i }) => (
      <LegendRow key={c} swatch={<SwatchLine color={c} width={4} />}>
        <span style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums" }}>{speedLabel(i)}</span>
      </LegendRow>
    ))}
    <LegendRow swatch={<SwatchLine color={FREEWAY_GANTRY_NODATA_COLOR} width={2} opacity={0.5} />}>{t("legend.freewayGantry.noSpeed")}</LegendRow>
    {mode === "volume" && <>
      <div style={{ marginTop: 6, fontSize: FONT_SIZE.sm, color: theme.textDefault }}>{t("legend.freewayGantry.volumeTitle")}</div>
      <LegendRow swatch={<SwatchDot color={FREEWAY_GANTRY_VOLUME_COLOR} opacity={0.45} stroke={FREEWAY_GANTRY_VOLUME_COLOR} />}>{t("legend.freewayGantry.volumeNote")}</LegendRow>
    </>}

    <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)} style={{
      marginTop: 6, padding: 0, border: "none", background: "transparent", cursor: "pointer",
      fontSize: FONT_SIZE.sm, color: theme.textMuted, display: "inline-flex", alignItems: "center", gap: 2,
    }}>
      {t("legend.freewayGantry.more")}
      <ChevronRight size={10} style={{ transform: moreOpen ? "rotate(90deg)" : undefined, transition: "transform 120ms" }} />
    </button>
    {moreOpen && <>
      <LegendNote>{t("legend.freewayGantry.provisionalNote")}</LegendNote>
      <LegendNote>{t("legend.freewayGantry.jamNote")}</LegendNote>
      <LegendNote>{t("legend.freewayGantry.allNote")}</LegendNote>
      <LegendNote>{t("legend.freewayGantry.crossNote")}</LegendNote>
      <LegendNote>{t("legend.freewayGantry.source")}</LegendNote>
    </>}
  </div>;
}
