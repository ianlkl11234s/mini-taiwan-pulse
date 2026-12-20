import { useCallback, useMemo } from "react";
import {
  fetchInternetHealthTimeline,
  type InternetHealthTimelinePoint,
  type InternetHealthTimelineSummary,
} from "../../../data/internetHealthLoader";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import type { EvidenceRow } from "./topicEvidence";

const DAY_MS = 24 * 60 * 60_000;
const MIN_BASELINE_BUCKETS = 4;

function median(values: number[]): number | null {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length < MIN_BASELINE_BUCKETS) return null;
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid]! + sorted[sorted.length - 1 - mid]!) / 2;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function signedPoints(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)} 個百分點`;
}

function formatTaipeiTime(at: number): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at * 1000));
}

function latestReady(points: InternetHealthTimelinePoint[]): InternetHealthTimelinePoint | null {
  return (
    [...points]
      .reverse()
      .find((point) => point.state === "ready" && point.value != null && Number.isFinite(point.value)) ?? null
  );
}

/**
 * 僅把 RIPE Atlas 的可用桶和其前序歷史作描述性比較。
 * 單一量測來源與缺桶都不能用來判定攻擊、斷網或全臺連線狀態。
 */
export function networkEvidenceFromTimeline(
  summary: InternetHealthTimelineSummary | null,
  now: number,
): EvidenceRow[] {
  if (!summary || summary.empty || summary.source !== "ripe_atlas" || summary.metric !== "ping_success_ratio")
    return [];

  return ([summary.ipv4, summary.ipv6] as const).flatMap((series) => {
    const current = latestReady(series.points);
    if (!current || current.value == null) return [];
    const currentAtMs = current.at * 1000;
    const prior = series.points
      .filter(
        (point) =>
          point.at * 1000 < currentAtMs &&
          (currentAtMs - point.at * 1000) % DAY_MS === 0 &&
          point.state === "ready" &&
          point.value != null,
      )
      .map((point) => point.value!);
    const baseline = median(prior);
    const coverage = `${series.readyBuckets}/${series.totalBuckets} 筆、${(series.coverage * 100).toFixed(0)}%`;
    const freshness = currentAtMs <= now && now - currentAtMs <= 3 * 60 * 60_000;
    const sample =
      current.sampleCount == null ? "樣本數未提供" : `${current.sampleCount.toLocaleString("zh-TW")} 筆樣本`;
    const limitation = "RIPE Atlas 單一量測，不能判定攻擊或斷網";

    if (!freshness) {
      return [
        {
          label: `IPv${series.addressFamily} 連通率`,
          value: "—",
          detail: `最新有效觀測 ${formatTaipeiTime(current.at)}，非近 3 小時讀值；覆蓋 ${coverage} · ${limitation}`,
        },
      ];
    }
    if (baseline == null) {
      return [
        {
          label: `IPv${series.addressFamily} 連通率`,
          value: formatPercent(current.value),
          detail: `${formatTaipeiTime(current.at)} 起 · 近 7 日 · ${sample} · 可比歷史不足 4 筆；覆蓋 ${coverage} · ${limitation}`,
        },
      ];
    }

    const delta = (current.value - baseline) * 100;
    return [
      {
        label: `IPv${series.addressFamily} 連通率`,
        value: formatPercent(current.value),
        detail: `較同時段中位 ${signedPoints(delta)}（中位 ${formatPercent(baseline)}）· ${formatTaipeiTime(current.at)} 起 · 近 7 日 · ${sample} · 覆蓋 ${coverage} · ${limitation}`,
      },
    ];
  });
}

export function useNetworkEvidence(open: boolean, now: number): EvidenceRow[] {
  const load = useCallback(
    () => fetchInternetHealthTimeline({ range: "7d", source: "ripe_atlas", metric: "ping_success_ratio" }),
    [],
  );
  const query = useMonitorResource({
    open,
    queryKey: "network-evidence:ripe-atlas:ping-success:7d",
    intervalMs: 5 * 60_000,
    emptyData: null as InternetHealthTimelineSummary | null,
    load,
  });
  // polling hook 會為 refresh error 保留最後成功資料；本 evidence 不將它當成現況。
  return useMemo(() => {
    if (!open) return [];
    const result = query.status === "ready" ? networkEvidenceFromTimeline(query.data, now) : [];
    return result.length
      ? result
      : [
          {
            label: "網路連通率",
            value: "—",
            detail: query.status === "unknown" ? "正在讀取 RIPE Atlas" : "沒有完整量測，暫不比較",
          },
        ];
  }, [open, now, query.data, query.status]);
}
