/**
 * 國道看板文字回放（FWY-5）圖例：類別色（與地圖 paint 同一組常數）＋四種缺值各自的灰色或空心。
 * 日期與時刻由長期時間條選；這裡只顯示目前畫的是哪天幾點。方法說明預設收合。
 */
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, useLegendTheme } from "./legendKit";
import { useLocale } from "../../state/localeStore";
import { useIsMobile } from "../../hooks/useIsMobile";
import { FONT_DATA, FONT_SIZE } from "../../styles/designTokens";
import { readyFreewayCmsDay, useFreewayCmsSnapshot } from "../../data/freewayCmsReplayStore";
import { useFreewayCmsSlot } from "../../data/freewayCmsLongTerm";
import { CMS_HOLLOW_KINDS, CMS_KIND_COLORS, CMS_KIND_ORDER } from "../../data/freewayCmsReplayTypes";
import { CMS_KIND_KEYS, cmsHm } from "../featureInfo/freewayCmsReplayPanels";

export function FreewayCmsReplayLegend() {
  const theme = useLegendTheme();
  const { t } = useLocale();
  const { isMobile } = useIsMobile(); // 長期時間條只有桌機版
  const snap = useFreewayCmsSnapshot();
  const [moreOpen, setMoreOpen] = useState(false);
  const day = readyFreewayCmsDay(snap);
  const slot = useFreewayCmsSlot(day);
  const { status } = snap;
  // 「其他類別碼」當天沒出現就不列（空列只會讓人以為有資料）
  const otherCount = day?.file.slot_counts.other?.reduce((a, b) => a + b, 0) ?? 0;
  const kinds = CMS_KIND_ORDER.filter((k) => k !== "other" || otherCount > 0);

  return <div>
    <LegendTitle zh={t("legend.freewayCms.title")} en="Freeway Message Signs" />
    {status.state === "error" && <LegendNote title={status.message}>{t("legend.freewayCms.loadError")}</LegendNote>}
    {status.state === "loading" && <LegendNote>{t("legend.freewayCms.loading", { date: status.date })}</LegendNote>}
    {status.state === "noData" && <LegendNote>{t("legend.freewayCms.noData", { date: status.date })}</LegendNote>}
    {day && <div style={{ fontFamily: FONT_DATA, fontSize: FONT_SIZE.sm, color: theme.textStrong, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>
      {`${day.date} ${cmsHm(slot)}`}
    </div>}
    <div style={{ marginTop: 6, fontSize: FONT_SIZE.sm, color: theme.textDefault }}>{t("legend.freewayCms.kindTitle")}</div>
    {kinds.map((k) => (
      <LegendRow key={k} swatch={CMS_HOLLOW_KINDS.has(k)
        ? <SwatchDot color="transparent" opacity={1} stroke={CMS_KIND_COLORS[k]} strokeWidth={1.5} />
        : <SwatchDot color={CMS_KIND_COLORS[k]} opacity={k === "notice" ? 0.75 : 0.95} />}>
        {t(CMS_KIND_KEYS[k])}
      </LegendRow>
    ))}
    <LegendNote>{t(isMobile ? "longTerm.phoneLatestOnly" : "legend.freewayCms.useTimebar")}</LegendNote>
    <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)} style={{
      marginTop: 6, padding: 0, border: "none", background: "transparent", cursor: "pointer",
      fontSize: FONT_SIZE.sm, color: theme.textMuted, display: "inline-flex", alignItems: "center", gap: 2,
    }}>
      {t("legend.freewayCms.more")}
      <ChevronRight size={10} style={{ transform: moreOpen ? "rotate(90deg)" : undefined, transition: "transform 120ms" }} />
    </button>
    {moreOpen && <>
      <LegendNote>{t("legend.freewayCms.sampleNote")}</LegendNote>
      <LegendNote>{t("legend.freewayCms.typeNote")}</LegendNote>
      <LegendNote>{t("legend.freewayCms.missingNote")}</LegendNote>
      <LegendNote>{t("legend.freewayCms.source")}</LegendNote>
    </>}
  </div>;
}
