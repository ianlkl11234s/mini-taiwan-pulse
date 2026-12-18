// 衛星植被擾動（實驗，模擬面板；年度／逐日站主限定，事件與地震層公開）圖例。色票與地圖同源：官方 DIST 狀態色表（data/operaDistTypes.ts），
// 「無擾動」在地圖上已去背，所以圖例不列。中文寫在這裡，英日文查 enum.operaDistLegend.*／operaDistClass.*／operaDistRecovery.*（查不到顯示中文）。
import { useSyncExternalStore } from "react";
import { LegendNote, LegendNum, LegendRow, LegendTitle, SwatchSquare, useLegendTheme } from "./legendKit";
import {
  OPERA_DIST_ALERT_STATUS_KEY, OPERA_DIST_CLASSES, OPERA_DIST_EVENT_DEFAULT_YEAR, OPERA_DIST_EVENT_MIN_DURATION_DEFAULT, OPERA_DIST_EVENT_YEARS,
  OPERA_DIST_QUAKE_IMAGERY, OPERA_DIST_QUAKE_IMAGERY_DEFAULT, OPERA_DIST_RECOVERY_CLASSES, OPERA_DIST_S2_ATTRIBUTION, OPERA_DIST_SEVERITY_COLORS,
  operaDistAnnualYear, operaDistRgb, type OperaDistAlertAvailability,
} from "../../data/operaDistTypes";
import { getJmaImageryStatus, subscribeJmaImageryStatus } from "../../data/jmaImageryLoader";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { FONT_SIZE } from "../../styles/designTokens";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";

/** 英日文查 enum.operaDistLegend.<code>（查不到顯示中文） */
function useTx() {
  const i18n = useLocale();
  return { i18n, tx: (code: string, zh: string) => enumLabel("operaDistLegend", code, zh, i18n) };
}

const ANN_ROWS = OPERA_DIST_CLASSES.filter((c) => c.ann && c.code !== 0);
const ALERT_ROWS = OPERA_DIST_CLASSES.filter((c) => c.alert && c.code !== 0);

/** 共同警語：不分原因、雲、小崩塌、來源 */
function CommonNotes() {
  const { tx } = useTx();
  return <>
    <LegendNote>{tx("anyCause", "不分原因：崩塌、砍伐、火災、乾旱、農地收割都會出現。")}</LegendNote>
    <LegendNote>{tx("cloudDelay", "雲多的地方偵測會延遲；0.1 公頃以下的小崩塌常抓不到。")}</LegendNote>
    <LegendNote>{tx("source", "來源：NASA OPERA DIST-ALERT／DIST-ANN v1（Harmonized Landsat Sentinel-2，30 m），圖磚經 NASA GIBS。")}</LegendNote>
  </>;
}

/** 年度植被擾動（DIST-ANN） */
export function OperaDistAnnualLegend() {
  const p = useKeyOverlayParams("operaDistAnnual");
  const year = operaDistAnnualYear(p.operaDistAnnualYearIdx);
  const { i18n, tx } = useTx();
  return <div>
    <LegendTitle zh={tx("annualTitle", "年度植被擾動")} en="OPERA DIST-ANN" />
    <LegendNote>{tx("year", "年份")} <LegendNum>{year}</LegendNum>{tx("annualNote", "：這一年衛星判讀到植被減少的地方（損失＝植被覆蓋下降的比例）")}</LegendNote>
    {ANN_ROWS.map((c) => <LegendRow key={c.code} swatch={<SwatchSquare color={operaDistRgb(c)} />}>{enumLabel("operaDistClass", c.code, c.label, i18n)}</LegendRow>)}
    <CommonNotes />
  </div>;
}

const UNCOVERED_TEXT: Record<Exclude<OperaDistAlertAvailability, "ok">, string> = {
  before_start: "早於 2023-01-01，產品還沒開始",
  gap: "NASA 這天缺資料",
  not_published: "NASA 通常在拍攝後約 3 天才發布，這天還沒有",
};

/** 每日植被擾動警報（DIST-ALERT）：日期跟時間軸，超出範圍時寫「這天沒有資料」 */
export function OperaDistAlertLegend() {
  const t = useLegendTheme();
  const status = useSyncExternalStore(subscribeJmaImageryStatus, () => getJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY));
  const style = { marginTop: 4, fontSize: FONT_SIZE.xs, color: t.textMuted };
  const reason = status.reason as Exclude<OperaDistAlertAvailability, "ok"> | undefined;
  const { i18n, tx } = useTx();
  return <div>
    <LegendTitle zh={tx("alertTitle", "每日植被擾動警報")} en="OPERA DIST-ALERT" />
    {status.state === "uncovered"
      ? <div role="status" style={style}>{tx("noDataDay", "這天沒有資料")} <LegendNum>{status.validTimeIso}</LegendNum>：{reason ? tx(`uncovered_${reason}`, UNCOVERED_TEXT[reason]) : tx("outOfRange", "超出範圍")}</div>
      : status.state === "shown"
        ? <div style={style}>{tx("date", "日期")} <LegendNum>{status.validTimeIso}</LegendNum>{tx("followsTimeline", "（跟著時間軸）")}</div>
        : <div style={style}>{tx("loading", "載入中")}</div>}
    {ALERT_ROWS.map((c) => <LegendRow key={c.code} swatch={<SwatchSquare color={operaDistRgb(c)} />}>{enumLabel("operaDistClass", c.code, c.label, i18n)}</LegendRow>)}
    <LegendNote>{tx("alertNote", "只顯示當天衛星拍到的地方；透明＝當天沒拍到或被雲遮，不代表沒有擾動。")}</LegendNote>
    <CommonNotes />
  </div>;
}

/** 全台植被擾動事件（DIST-ANN 整理成事件面，2023–2025） */
export function OperaDistEventsLegend() {
  const p = useKeyOverlayParams("operaDistEvents");
  const year = OPERA_DIST_EVENT_YEARS[p.operaDistEventsYearIdx ?? OPERA_DIST_EVENT_YEARS.indexOf(OPERA_DIST_EVENT_DEFAULT_YEAR)] ?? OPERA_DIST_EVENT_DEFAULT_YEAR;
  const minDays = p.operaDistEventsMinDays ?? OPERA_DIST_EVENT_MIN_DURATION_DEFAULT;
  const { tx } = useTx();
  return <div>
    <LegendTitle zh={tx("eventsTitle", "全台植被擾動事件")} en="OPERA DIST events" />
    <LegendNote>{tx("year", "年份")} <LegendNum>{year}</LegendNum>{tx("eventsMin", "，持續至少")} <LegendNum>{minDays}</LegendNum> {tx("eventsDays", "天的事件")}</LegendNote>
    <LegendRow swatch={<SwatchSquare color={OPERA_DIST_SEVERITY_COLORS.high} />}>{tx("eventsHigh", "最大損失 ≥50%（強）")}</LegendRow>
    <LegendRow swatch={<SwatchSquare color={OPERA_DIST_SEVERITY_COLORS.low} />}>{tx("eventsLow", "最大損失 <50%（弱）")}</LegendRow>
    <LegendNote>{tx("eventsFarm", "平地事件大多是農作收割、翻耕與魚塭（臺南、屏東、嘉義、雲林、高雄最多）；拉高「最短持續天數」或只看 ≥50% 可減少農作變化。")}</LegendNote>
    <LegendNote>{tx("eventsZoom", "縮小時是代表點，放大後看面。東沙、南沙、釣魚臺未涵蓋。")}</LegendNote>
    <CommonNotes />
  </div>;
}

/** 花蓮 0403 地震崩塌與恢復（恢復級距＋Sentinel-2 前後影像） */
export function OperaDistQuakeLegend() {
  const p = useKeyOverlayParams("operaDistQuake");
  const { i18n, tx } = useTx();
  const img = OPERA_DIST_QUAKE_IMAGERY[p.operaDistQuakeImageryIdx ?? OPERA_DIST_QUAKE_IMAGERY.findIndex((i) => i.value === OPERA_DIST_QUAKE_IMAGERY_DEFAULT)] ?? OPERA_DIST_QUAKE_IMAGERY[1];
  return <div>
    <LegendTitle zh={tx("quakeTitle", "花蓮 0403 地震崩塌與恢復")} en="Hualien 0403 quake landslides" />
    <LegendNote>{tx("quakeLoss", "現在（2026-11-05）比地震前（2024-02-14）少了多少植被")}</LegendNote>
    {OPERA_DIST_RECOVERY_CLASSES.map((c) => <LegendRow key={c.value} swatch={<SwatchSquare color={c.color} />}>{enumLabel("operaDistRecovery", c.value, c.label, i18n)}</LegendRow>)}
    <LegendNote>{tx("quakeImagery", "底圖影像：")}<LegendNum>{enumLabel("operaDistQuakeImagery", img.value, img.label, i18n)}</LegendNum>{tx("quakeImageryNote", "（Sentinel-2 真彩，太魯閣一帶，放大後顯示）")}</LegendNote>
    <LegendNote>{tx("quakeStats", "3,096 塊、2,012.8 公頃；排除雲遮未知後，已恢復約 56%、仍裸露約 3%。")}</LegendNote>
    <LegendNote>{OPERA_DIST_S2_ATTRIBUTION}</LegendNote>
    <CommonNotes />
  </div>;
}
