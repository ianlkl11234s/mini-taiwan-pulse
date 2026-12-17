import { useSyncExternalStore } from "react";
import { FONT_DATA, FONT_SIZE } from "../../styles/designTokens";
import { Row, SourceFooter, Title, PopupDetails } from "./shared";
import { useFeatureTheme, LIGHT_FEATURE } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { placeName } from "../../i18n/placeText";
import {
  SPORTS_EVENTS_LAYER_COLOR, SPORTS_EVENT_CATEGORIES, SPORTS_EVENT_STATUSES, SPORTS_ROUTE_GRADE_KEYS,
  sportsCategoryBucket, sportsRouteColor, sportsStatusBucket, type SportsActivity,
} from "../../data/sportsEventTypes";
import { getSportsEventsSummary, subscribeSportsEventsSummary } from "../../data/sportsEventsLoader";
import type { MessageKey } from "../../i18n/keys";

// ── 運動賽事場館 popup：先放數字（目前篩選下的場數），再列活動；說明與來源收合 ──

function parseActs(v: unknown): SportsActivity[] {
  if (typeof v !== "string") return Array.isArray(v) ? (v as SportsActivity[]) : [];
  try {
    const arr = JSON.parse(v) as unknown;
    return Array.isArray(arr) ? (arr as SportsActivity[]) : [];
  } catch {
    return [];
  }
}

/** 「2026-03-15」或「2026-03-15–03-16」 */
function dateText(a: SportsActivity): string {
  const s = a.start_date ?? "";
  const e = a.end_date ?? "";
  if (!s) return "";
  if (!e || e === s) return s;
  return `${s}–${e.slice(0, 4) === s.slice(0, 4) ? e.slice(5) : e}`;
}

function distanceText(km: number[] | null): string {
  return (km ?? []).map((x) => `${x}K`).join("／");
}

export function SportsEventVenuePanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const i18n = useLocale();
  const { t: tr } = i18n;
  // 活動清單跟著目前篩選走：點開後改篩選，popup 即時更新；該館被篩光就顯示空狀態。
  // 圖層尚未回報篩選結果（summary 為 null）才退回點擊當下的清單。
  const summary = useSyncExternalStore(subscribeSportsEventsSummary, getSportsEventsSummary, getSportsEventsSummary);
  const live = summary?.actsByVenue.get(String(props.venue_id ?? ""));
  const acts: readonly SportsActivity[] = summary ? (live ?? []) : parseActs(props.acts);
  const approx = props.kind === "approximate";
  const suspect = props.coord_suspect === 1 || props.coord_suspect === "1" || props.coord_suspect === true;
  const snapshot = summary?.meta.snapshotDate;
  const linkStyle = { color: t.link, textDecoration: "none" } as const;
  const catLabel = (c: string | null) => {
    const def = SPORTS_EVENT_CATEGORIES.find((x) => x.value === sportsCategoryBucket(c));
    return def ? tr(def.labelKey) : (c ?? "");
  };
  const statusLabel = (st: string | null) => {
    const def = SPORTS_EVENT_STATUSES.find((x) => x.value === sportsStatusBucket(st));
    return def ? tr(def.labelKey) : (st ?? "");
  };
  return (
    <>
      <Title color={SPORTS_EVENTS_LAYER_COLOR}>{String(props.name ?? "")}</Title>
      <Row label={tr("popup.sportsEvent.count")} value={tr("popup.sportsEvent.countValue", { count: acts.length })} mono />
      <Row field="county" value={placeName(String(props.county ?? ""), i18n)} />
      {approx && <Row label={tr("popup.sportsEvent.position")} value={tr("popup.sportsEvent.approximate")} color={t.warn} />}
      {suspect && <Row label={tr("popup.sportsEvent.position")} value={tr("popup.sportsEvent.coordSuspect")} color={t.warn} />}
      {acts.length === 0 && (
        <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, color: t.textMuted }}>{tr("popup.sportsEvent.emptyFiltered")}</div>
      )}
      <div role="list" aria-label={tr("popup.sportsEvent.listLabel")} style={{ display: "flex", flexDirection: "column", marginTop: 4, maxHeight: 280, overflowY: "auto" }}>
        {acts.map((a, i) => {
          const title = a.title || tr("popup.sportsEvent.untitled");
          const meta = [catLabel(a.category), statusLabel(a.status), distanceText(a.distances_km)].filter(Boolean).join(" · ");
          return (
            <div role="listitem" key={`${a.activity_id}:${i}`} style={{ padding: "4px 0", borderTop: i > 0 ? `1px solid ${t.border}` : "none" }}>
              <div style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums", color: t.textDim, fontSize: FONT_SIZE.sm }}>{dateText(a)}</div>
              <div style={{ fontSize: FONT_SIZE.base, color: t.textStrong, lineHeight: 1.3 }}>
                {a.url ? <a href={a.url} target="_blank" rel="noreferrer" style={linkStyle}>{title}</a> : title}
              </div>
              {meta && <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted }}>{meta}</div>}
            </div>
          );
        })}
      </div>
      <PopupDetails summary={tr("popup.sportsEvent.aboutSummary")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: FONT_SIZE.sm, color: t.textMuted, paddingBottom: 2 }}>
          <span>{tr("popup.sportsEvent.aboutFilter")}</span>
          {snapshot && <span>{tr("popup.sportsEvent.aboutSnapshot", { date: snapshot })}</span>}
          {approx && <span>{tr("popup.sportsEvent.aboutApproximate")}</span>}
        </div>
      </PopupDetails>
      <SourceFooter props={{ source: tr("popup.sportsEvent.layerSource") }} />
    </>
  );
}

/** 路線依據網址：Mapbox 會把陣列轉成 JSON 字串；只收 http(s)，檔案尚未含此欄位時回空陣列 */
export function parseSourceUrls(v: unknown): string[] {
  let arr: unknown = v;
  if (typeof v === "string") {
    try { arr = JSON.parse(v); } catch { return []; }
  }
  if (!Array.isArray(arr)) return [];
  return arr.filter((u): u is string => typeof u === "string" && /^https?:\/\//.test(u));
}

function hostOf(u: string): string {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

const CONFIDENCE_KEYS: Readonly<Record<string, MessageKey>> = {
  high: "popup.sportsEvent.confidence.high",
  medium: "popup.sportsEvent.confidence.medium",
  low: "popup.sportsEvent.confidence.low",
};

// ── 賽事路線 popup：等級與信心放這裡（線色中性，不分級上色）──
export function SportsEventRoutePanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const { t: tr } = useLocale();
  const isDark = t !== LIGHT_FEATURE;
  const num = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  const km = (v: unknown) => { const n = num(v); return n === null ? "" : `${n} km`; };
  const diff = num(props.diff_pct);
  const diffText = diff === null ? "" : `${diff > 0 ? "+" : ""}${diff}%`;
  const confidence = String(props.confidence ?? "");
  const confidenceKey = CONFIDENCE_KEYS[confidence];
  const confidenceText = confidenceKey ? tr(confidenceKey) : confidence;
  const grade = String(props.grade ?? "");
  const gradeText = grade
    .split("+")
    .map((g) => (SPORTS_ROUTE_GRADE_KEYS[g.trim()] ? tr(SPORTS_ROUTE_GRADE_KEYS[g.trim()]!) : g.trim()))
    .filter(Boolean)
    .join("＋");
  const sourceUrls = parseSourceUrls(props.source_urls);
  return (
    <>
      <Title color={sportsRouteColor(isDark)}>{String(props.title ?? tr("popup.sportsEvent.routeFallback"))}</Title>
      <Row field="date" value={String(props.start_date ?? "")} mono />
      <Row label={tr("popup.sportsEvent.raceCategory")} value={String(props.race_category ?? "")} />
      <Row label={tr("popup.sportsEvent.officialKm")} value={km(props.official_km)} mono />
      <Row label={tr("popup.sportsEvent.tracedKm")} value={km(props.traced_km)} mono />
      <Row label={tr("popup.sportsEvent.diffPct")} value={diffText} mono />
      <Row label={tr("popup.sportsEvent.grade")} value={gradeText} />
      <Row label={tr("popup.sportsEvent.confidence")} value={confidenceText} />
      <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, color: t.textMuted }}>{tr("popup.sportsEvent.routeDisclaimer")}</div>
      {sourceUrls.length > 0 && (
        <div style={{ marginTop: 4, display: "flex", flexDirection: "column", gap: 2, fontSize: FONT_SIZE.sm }}>
          <span style={{ color: t.textMuted }}>{tr("popup.sportsEvent.routeEvidence")}</span>
          {sourceUrls.map((u, i) => (
            <a key={u} href={u} target="_blank" rel="noreferrer" style={{ color: t.link, textDecoration: "none", overflowWrap: "anywhere" }}>
              {tr("popup.sportsEvent.routeEvidenceItem", { n: i + 1, host: hostOf(u) })}
            </a>
          ))}
        </div>
      )}
      <SourceFooter props={{ source: tr("popup.sportsEvent.routeSource") }} />
    </>
  );
}
