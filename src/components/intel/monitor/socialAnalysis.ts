import type { ActiveAlert } from "../../../data/alertsLoader";
import type { SourceHealthSummary, TrendingRow } from "../../../data/intelLoaders";
import { getNewsCategoryDef } from "../../../data/newsEventTypes";
import type { IntelCardEvent } from "../IntelCard";

export interface SocialAnalysisInput {
  /** 所選日期的全天新聞；仍在此處收斂日期與未來時間，避免把錯日資料當成觀測。 */
  news: IntelCardEvent[] | null;
  previous?: IntelCardEvent[] | null;
  /** get_news_trending 的前一整點至今縣市 × 類別比較。 */
  trending: TrendingRow[] | null;
  alerts: ActiveAlert[] | null;
  health: SourceHealthSummary | null;
  now: number;
  day: string;
}

export interface SocialAnalysisResult {
  title: string;
  summary: string;
  rows: { label: string; value: string; detail: string; flag?: boolean }[];
  note: string;
}

const SURGE_THRESHOLD = 2;
const MAX_ROWS = 3;

function taipeiDay(ms: number): string {
  return new Date(ms + 28800000).toISOString().slice(0, 10);
}

function finite(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function clean(v: string | null | undefined): string | null {
  const text = v?.trim();
  return text ? text : null;
}

function eventKey(event: IntelCardEvent): string {
  const url = clean(event.url);
  if (url) return `url:${url}`;
  return [
    event.title.trim(),
    event.source?.trim() ?? "",
    event.county?.trim() ?? "",
    event.category?.trim() ?? "",
  ].join("|");
}

function relevantEvents(news: readonly IntelCardEvent[], day: string, now: number): IntelCardEvent[] {
  const seen = new Set<string>();
  const nowSec = now / 1000;
  return news.filter((event) => {
    if (
      !Number.isFinite(event.published_ts) ||
      event.published_ts > nowSec ||
      event.published_ts < nowSec - 3600 ||
      taipeiDay(event.published_ts * 1000) !== day
    )
      return false;
    const key = eventKey(event);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

interface Candidate {
  county: string;
  category: string;
  cnt: number;
  baseline: number | null;
  ratio: number | null;
}

/** 合併重複 RPC 列；基準為零／缺值保留給比較列，但不能作異常比較。 */
function comparisonCandidates(rows: readonly TrendingRow[]): Candidate[] {
  const grouped = new Map<
    string,
    { county: string; category: string; cnt: number; baseline: number; baselineKnown: boolean }
  >();
  for (const row of rows) {
    const county = clean(row.county)?.replace(/台/g, "臺");
    const category = clean(row.category);
    const cnt = finite(row.cnt);
    const baseline = finite(row.baseline_avg);
    if (!county || !category || cnt == null || cnt <= 0) continue;
    const key = `${county}|${category}`;
    if (grouped.has(key)) continue;
    const current = { county, category, cnt: 0, baseline: 0, baselineKnown: true };
    current.cnt += cnt;
    if (baseline == null || baseline <= 0) current.baselineKnown = false;
    else current.baseline += baseline;
    grouped.set(key, current);
  }
  return [...grouped.values()]
    .map((row) => {
      const baseline = row.baselineKnown && row.baseline > 0 ? row.baseline : null;
      const ratio = baseline === null ? null : row.cnt / (2 * baseline);
      return { county: row.county, category: row.category, cnt: row.cnt, baseline, ratio };
    })
    .sort((a, b) => b.cnt - a.cnt || (b.ratio ?? 0) - (a.ratio ?? 0));
}

function activeCountyAlerts(alerts: readonly ActiveAlert[], county: string, now: number): ActiveAlert[] {
  return alerts.filter((alert) => {
    const sentMs = alert.sent_ts * 1000;
    const expiresMs = alert.expires_ts * 1000;
    if (
      sentMs <= 0 ||
      !Number.isFinite(sentMs) ||
      !Number.isFinite(expiresMs) ||
      sentMs > now ||
      expiresMs <= now
    )
      return false;
    return (
      alert.county?.replace(/台/g, "臺") === county || alert.area_desc?.replace(/台/g, "臺").includes(county)
    );
  });
}

const CATEGORY_ALERT_GROUPS: Partial<Record<string, ActiveAlert["group"][]>> = {
  accident: ["transit", "safety"],
  crime: ["safety"],
  disaster: ["earthquake", "weather", "flood"],
  traffic: ["transit"],
};

/** 同縣市還不夠：警報類組與具體新聞標題都要對得上，才可標為交叉警報。 */
function relatedAlerts(
  alerts: readonly ActiveAlert[],
  candidate: Candidate,
  events: readonly IntelCardEvent[],
): ActiveAlert[] {
  const allowedGroups = CATEGORY_ALERT_GROUPS[candidate.category] ?? [];

  return alerts.filter((alert) => {
    if (!allowedGroups.includes(alert.group)) return false;
    const phrases = [alert.term, alert.headline]
      .map((text) => text.replace(/\s/g, ""))
      .filter((text) => text.length >= 2);
    return phrases.some((phrase) =>
      events.some(
        (e) =>
          e.source !== "合成案例" &&
          e.published_ts >= alert.sent_ts &&
          e.title.replace(/\s/g, "").includes(phrase),
      ),
    );
  });
}

function healthNote(health: SourceHealthSummary | null): string | null {
  if (health === null) return "來源健康未提供。";
  if (health.total === 0) return "來源健康無可用列，無法確認收集狀態。";
  const impaired = health.lagging + health.degraded + health.unknown;
  return impaired > 0 ? `來源健康有 ${impaired}/${health.total} 個來源延遲、異常或未知。` : null;
}

/**
 * 窄版社會觀測：只陳述同一時段的新聞量與既有基準比較；警報是交叉佐證，非因果判定。
 */
export function socialAnalysis(input: SocialAnalysisInput): SocialAnalysisResult {
  const currentDay = taipeiDay(input.now);
  const health = healthNote(input.health);
  if (input.day !== currentDay) {
    return {
      title: "社會升溫觀測",
      summary: "所選為歷史日期；近 1 小時升溫基準不適用。",
      rows: [],
      note: ["未以現在的升溫排行回推歷史異常。", health].filter(Boolean).join(" "),
    };
  }
  if (input.news === null || input.trending === null) {
    return {
      title: "社會升溫觀測",
      summary: "新聞或升溫資料未提供，無法判斷今日是否異常。",
      rows: [],
      note: [health, "缺少資料不代表沒有事件。"].filter(Boolean).join(" "),
    };
  }

  const news = relevantEvents(input.news, input.day, input.now);
  const compared = comparisonCandidates(input.trending);
  // Migration 312 includes the preceding clock hour AND the incomplete current one.
  // Use two complete hours as the conservative denominator, never a one-hour surge.
  const candidates = compared.filter((c) => c.ratio !== null && c.ratio >= SURGE_THRESHOLD);
  const rows = (candidates.length ? candidates.slice(0, MAX_ROWS) : compared.slice(0, 2)).map((candidate) => {
    const matched = news.filter(
      (e) => e.county?.replace(/台/g, "臺") === candidate.county && e.category === candidate.category,
    );
    const sources = new Set(matched.map((e) => clean(e.source)).filter(Boolean));
    const alerts = relatedAlerts(
      activeCountyAlerts(input.alerts ?? [], candidate.county, input.now),
      candidate,
      matched,
    );
    const baseline =
      candidate.baseline === null
        ? "無基準，不判作異常"
        : "兩小時參考 " + (2 * candidate.baseline).toFixed(1) + " 則";
    const sample = matched[0];
    return {
      label: candidate.county + "・" + getNewsCategoryDef(candidate.category).label,
      value: candidate.ratio === null ? "—" : "×" + candidate.ratio.toFixed(1),
      detail: [
        candidate.cnt + " 則，" + baseline,
        sample ? "交叉 " + matched.length + " 則／" + sources.size + " 個來源" : "最近一小時篩選內無對應報導",
        alerts.length ? "同區警報詞相符 " + alerts.length + " 則" : "",
        sample ? "「" + sample.title + "」" : "",
      ]
        .filter(Boolean)
        .join(" · "),
      flag: alerts.length > 0 || undefined,
    };
  });
  const weekly = input.previous && compareNewsWeek(input.news, input.previous, input.now);
  const comparable = compared.some((c) => c.ratio !== null);
  const top = rows[0];
  return {
    title:
      candidates.length && top
        ? top.label + "升溫 " + top.value
        : weekly
          ? weekly.title
          : comparable
            ? "未見明確新聞升溫"
            : "尚無可用的新聞基準",
    summary:
      (comparable
        ? "全站自前一整點起，" + candidates.length + " 組縣市與類別達兩倍門檻。"
        : "缺少新聞量基準，無法判定升溫。") +
      (input.previous !== undefined && !weekly ? "篩選內缺少可比週資料。" : "") +
      (health ?? ""),
    rows: weekly ? [weekly, ...rows] : rows,
    note: [
      health,
      "週比較取目前篩選內兩日截至同時刻、按網址去重的報導，只有一週對照。全站排行取上一整點至今（含尚未結束的本小時），保守對照前 7 日排除本窗、有紀錄小時均量的兩倍。達參考量兩倍才標升溫。交叉僅看目前篩選內最近一小時報導，按網址去重。同縣市、類別與警報詞重合不能推論因果。",
      input.alerts === null ? "警報暫無法比對。" : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
}

/** Compare only stories already published by the same Taiwan time. A day with no
 * matching coverage has no denominator, not a count of zero. */
export function compareNewsWeek(today: IntelCardEvent[], previous: IntelCardEvent[], now: number) {
  const count = (events: IntelCardEvent[], end: number) => {
    const keys = new Set<string>(),
      cats = new Map<string, number>();
    for (const e of events) {
      const t = e.published_ts * 1000;
      if (!Number.isFinite(t) || t > end || taipeiDay(t) !== taipeiDay(end)) continue;
      const key = eventKey(e);
      if (keys.has(key)) continue;
      keys.add(key);
      const cat = e.category ?? "other";
      cats.set(cat, (cats.get(cat) ?? 0) + 1);
    }
    return { total: keys.size, cats };
  };
  const a = count(today, now),
    b = count(previous, now - 7 * 86400000);
  if (!a.total || !b.total) return null;
  const changes = [...new Set([...a.cats.keys(), ...b.cats.keys()])]
    .map((k) => ({ label: getNewsCategoryDef(k).label, delta: (a.cats.get(k) ?? 0) - (b.cats.get(k) ?? 0) }))
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
  const delta = a.total - b.total;
  const change = changes[0];
  const n = (x: number) => (x === 0 ? "持平" : (x > 0 ? "多 " : "少 ") + Math.abs(x) + " 則");
  return {
    label: "篩選內報導",
    value: n(delta),
    detail:
      `截至 ${new Date(now + 28800000).toISOString().slice(11, 16)}，今天 ${a.total} 則、上週同日 ${b.total} 則` +
      (change?.delta ? " · " + change.label + n(change.delta) : ""),
    title: "報導量比上週同時" + n(delta),
  };
}
