// 各長期圖層的時間條資料接線（STANDARD.md §1）。類別的畫法在 LongTermBar 依 kind 分派；
// 這裡只放「這層的件數從哪來、讀取失敗怎麼重試」。新增一層：在這裡加一筆，
// 並把 key 加進 data/longTermLayers.ts 的 LONG_TERM_BAR_ADAPTERS。
import { retryFireEventSeries, useFireEventSeries, type EventSeries } from "../../data/fireEventSeries";
import {
  retryFreewayGantry, selectFreewayGantryLatest, useFreewayGantryDays, useFreewayGantryDetail,
} from "../../data/freewayGantryLongTerm";
import {
  retryFreewayCms, selectFreewayCmsLatest, useFreewayCmsDays, useFreewayCmsDetail,
} from "../../data/freewayCmsLongTerm";
import type { IntradayDays, IntradayDetail } from "../../data/longTermIntraday";
import type { LocaleSnapshot } from "../../state/localeStore";

export interface EventSeriesAdapter {
  kind: "event";
  useSeries: (enabled: boolean) => EventSeries;
  retry: () => void;
}

/**
 * 每日數值＋可展開成當天（STANDARD.md §5）：每天的狀態與數值、目前載入那天的缺時段。
 * 文字（標題、數值單位）由圖層提供；時間條只管畫法與操作。
 */
export interface DailyIntradayAdapter {
  kind: "dailyIntraday";
  useDays: () => IntradayDays;
  /** 目前載入的那一天（展開成當天時畫缺時段）；還沒載入回 null */
  useDetail: () => IntradayDetail | null;
  /** 長條圖標題，例「國道車速回放・每日塞車量」 */
  title: (t: LocaleSnapshot["t"]) => string;
  /** 每日數值文字，例「1,234 公里·小時」 */
  valueText: (v: number, i18n: LocaleSnapshot) => string;
  /** 展開成當天：單一時段的數值文字（曲線 tooltip、標題列） */
  slotValueText: (v: number, i18n: LocaleSnapshot) => string;
  /** 「最新一天」：選 index 最新一天（不是期別軸的今天） */
  selectLatest: () => void;
  retry: () => void;
}

export type LongTermAdapter = EventSeriesAdapter | DailyIntradayAdapter;

export const LONG_TERM_ADAPTERS: Readonly<Record<string, LongTermAdapter>> = {
  fireEvents: { kind: "event", useSeries: useFireEventSeries, retry: retryFireEventSeries },
  freewayGantryReplay: {
    kind: "dailyIntraday",
    useDays: useFreewayGantryDays,
    useDetail: useFreewayGantryDetail,
    title: (t) => t("legend.freewayGantry.barTitle"),
    valueText: (v, i18n) => i18n.t("legend.freewayGantry.barValue", { n: i18n.formatNumber(Math.round(v)) }),
    slotValueText: (v, i18n) => i18n.t("legend.freewayGantry.slotValue", { n: i18n.formatNumber(Math.round(v)) }),
    selectLatest: selectFreewayGantryLatest,
    retry: retryFreewayGantry,
  },
  freewayCmsReplay: {
    kind: "dailyIntraday",
    useDays: useFreewayCmsDays,
    useDetail: useFreewayCmsDetail,
    title: (t) => t("legend.freewayCms.barTitle"),
    valueText: (v, i18n) => i18n.t("legend.freewayCms.barValue", { n: i18n.formatNumber(Math.round(v)) }),
    slotValueText: (v, i18n) => i18n.t("legend.freewayCms.slotValue", { n: i18n.formatNumber(Math.round(v)) }),
    selectLatest: selectFreewayCmsLatest,
    retry: retryFreewayCms,
  },
};
