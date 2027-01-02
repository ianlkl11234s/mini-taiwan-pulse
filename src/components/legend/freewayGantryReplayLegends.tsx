/**
 * 國道車速回放（FWY-1）圖例。
 * - 車速五級色（與地圖 paint 同一組常數）＋無車速；車流量模式另加門架圓說明。
 * - 日期與時刻由長期時間條選（STANDARD.md §5「可展開成當天」）；這裡只顯示目前畫的是哪天幾點、是否初步數字。
 * - 方法說明預設收合（先放數字與色階）。
 */
import { useState, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchLine, useLegendTheme } from "./legendKit";
import { oneOfParam, paramStr, useLayerParams } from "../../layers/layerParamsAccess";
import { useLocale } from "../../state/localeStore";
import { useIsMobile } from "../../hooks/useIsMobile";
import { COLORS, FONT_DATA, FONT_SIZE, LIGHT, RADIUS } from "../../styles/designTokens";
import { freewayGantrySnapshot, subscribeFreewayGantry } from "../../data/freewayGantryReplayStore";
import { useFreewayGantryMoment } from "../../data/freewayGantryLongTerm";
import {
  FREEWAY_GANTRY_MODES, FREEWAY_GANTRY_NODATA_COLOR, FREEWAY_GANTRY_REPLAY_KEY, FREEWAY_GANTRY_SPEED_BREAKS,
  FREEWAY_GANTRY_SPEED_COLORS, FREEWAY_GANTRY_VOLUME_COLOR, SLOT_SECONDS,
} from "../../data/freewayGantryReplayTypes";

const hm = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

function speedLabel(i: number): string {
  const b = FREEWAY_GANTRY_SPEED_BREAKS;
  if (i === 0) return `< ${b[0]}`;
  if (i === b.length) return `≥ ${b[b.length - 1]}`;
  return `${b[i - 1]}–${b[i]}`;
}

export function FreewayGantryReplayLegend() {
  const theme = useLegendTheme();
  const { t } = useLocale();
  const { isMobile } = useIsMobile(); // 長期時間條只有桌機版
  const K = FREEWAY_GANTRY_REPLAY_KEY;
  const values = useLayerParams(K);
  const mode = oneOfParam(paramStr(values, K, "freewayGantryReplayMode"), FREEWAY_GANTRY_MODES, "speed");
  const snap = useSyncExternalStore(subscribeFreewayGantry, freewayGantrySnapshot, freewayGantrySnapshot);
  const [moreOpen, setMoreOpen] = useState(false);
  const { index, status } = snap;
  const day = snap.day && status.state === "ready" && status.date === snap.day.date ? snap.day : null;
  const { date, slot } = useFreewayGantryMoment(day);
  const entry = date ? index?.days.find((d) => d.date === date) : undefined;
  const accent = theme.isDark ? COLORS.accent : LIGHT.accent;

  return <div>
    <LegendTitle zh={t("legend.freewayGantry.title")} en="Freeway Speed Replay" />
    {status.state === "error" && <LegendNote title={status.message}>{t("legend.freewayGantry.loadError")}</LegendNote>}
    {status.state === "loading" && <LegendNote>{t("legend.freewayGantry.loading", { date: status.date })}</LegendNote>}

    {index && date && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 2 }}>
      <span style={{ fontFamily: FONT_DATA, fontSize: FONT_SIZE.sm, color: theme.textStrong, fontVariantNumeric: "tabular-nums" }}>
        {day ? `${date} ${hm(slot * (SLOT_SECONDS / 60))}` : date}
      </span>
      {entry?.provisional && <span title={t("legend.freewayGantry.provisionalNote")} style={{
        fontSize: FONT_SIZE.xs, padding: "0 6px", borderRadius: RADIUS.pill, border: `1px dashed ${accent}`, color: theme.textStrong,
      }}>{t("legend.freewayGantry.provisional")}</span>}
    </div>}
    {index && <LegendNote>{t(isMobile ? "longTerm.phoneLatestOnly" : "legend.freewayGantry.useTimebar")}</LegendNote>}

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
