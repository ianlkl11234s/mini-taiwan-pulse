import { FONT_SIZE } from "../../styles/designTokens";
import { Row, Title, PopupDetails } from "./shared";
import { categoricalColor } from "../../map/mapStyleScale";
import { SPORTS_EVENT_TYPES, sportsRouteColor } from "../../data/sportsEventTypes";
import { useFeatureTheme, LIGHT_FEATURE } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { placeName } from "../../i18n/placeText";

// ── 2026 路跑與單車活動（草稿）──
// 只描述事實：先放日期、距離、縣市，再放主辦與認證；官方網址與資料來源收在可收合區塊。
const WEEKDAY_KEYS = [
  "popup.sportsEvent.weekday0", "popup.sportsEvent.weekday1", "popup.sportsEvent.weekday2", "popup.sportsEvent.weekday3",
  "popup.sportsEvent.weekday4", "popup.sportsEvent.weekday5", "popup.sportsEvent.weekday6",
] as const;

/** 每個距離都帶單位：「42.195 km／21.0975 km」 */
function eventDistanceText(distances: string): string {
  return distances.split("|").map((x) => x.trim()).filter(Boolean).map((x) => `${x} km`).join("／");
}

function hostLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export function SportsEventPanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const i18n = useLocale();
  const { t: tr } = i18n;
  const isDark = t !== LIGHT_FEATURE;
  const type = String(props.type ?? "");
  const typeDef = SPORTS_EVENT_TYPES.find((x) => x.value === type);
  const accent = categoricalColor(typeDef?.colorIndex ?? 0, isDark);
  const date = String(props.date ?? "");
  const startTime = String(props.start_time ?? "");
  const d = new Date(`${date}T00:00:00`);
  const dateText = !date ? "" : [
    `${date}${Number.isNaN(d.getTime()) ? "" : `（${tr(WEEKDAY_KEYS[d.getDay()]!)}）`}`,
    startTime ? tr("popup.sportsEvent.startSuffix", { time: startTime }) : "",
  ].filter(Boolean).join(" ");
  const officialUrl = String(props.official_url ?? "");
  const sourceNames = String(props.sources ?? "").split("|").map((x) => x.trim()).filter(Boolean);
  const sourceUrls = String(props.source_urls ?? "").split("|").map((x) => x.trim()).filter(Boolean);
  // 名稱與連結逐一對應只在數量相同時成立；對不上就用網域當標籤
  const paired = sourceNames.length === sourceUrls.length;
  const lowPrecision = Number(props.low_precision) === 1;
  const linkStyle = { color: t.link, textDecoration: "none" } as const;
  return (
    <>
      <Title color={accent}>{String(props.name ?? "")}</Title>
      <Row field="date" value={dateText} mono />
      <Row label={tr("popup.sportsEvent.distance")} value={eventDistanceText(String(props.distances_km ?? ""))} mono />
      <Row field="county" value={placeName(String(props.county ?? ""), i18n)} />
      <Row field="type" value={typeDef ? tr(typeDef.labelKey) : type} color={accent} />
      <Row label={tr("popup.sportsEvent.startPlace")} value={String(props.start_place ?? "")} />
      <Row label={tr("popup.sportsEvent.organizer")} value={String(props.organizer ?? "")} />
      <Row label={tr("popup.sportsEvent.certification")} value={String(props.certification ?? "")} />
      {lowPrecision && <Row label={tr("popup.sportsEvent.precision")} value={tr("popup.sportsEvent.precisionLow")} />}
      {(officialUrl || sourceUrls.length > 0) && (
        <PopupDetails summary={tr("popup.sportsEvent.linksSummary")}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: FONT_SIZE.sm, paddingBottom: 2 }}>
            {officialUrl && <a href={officialUrl} target="_blank" rel="noreferrer" style={linkStyle}>{tr("popup.sportsEvent.officialLink", { host: hostLabel(officialUrl) })}</a>}
            {sourceUrls.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noreferrer" style={linkStyle}>
                {tr("popup.sportsEvent.sourceLink", { name: paired ? sourceNames[i]! : hostLabel(url) })}
              </a>
            ))}
          </div>
        </PopupDetails>
      )}
    </>
  );
}

export function SportsEventRoutePanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const { t: tr } = useLocale();
  const isDark = t !== LIGHT_FEATURE;
  const km = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? "" : `${Number(v)} km`);
  const diff = Number(props.diff_pct);
  const diffText = props.diff_pct === null || props.diff_pct === undefined || props.diff_pct === "" || !Number.isFinite(diff) ? "" : `${diff > 0 ? "+" : ""}${diff}%`;
  const confidence = String(props.confidence ?? "");
  const confidenceText = confidence === "high" ? tr("popup.sportsEvent.confidenceHigh")
    : confidence === "medium" ? tr("popup.sportsEvent.confidenceMedium")
    : confidence === "low" ? tr("popup.sportsEvent.confidenceLow") : confidence;
  const notes = String(props.notes ?? "");
  return (
    <>
      <Title color={sportsRouteColor(isDark)}>{String(props.name ?? tr("popup.sportsEvent.routeFallback"))}</Title>
      <Row label={tr("popup.sportsEvent.raceCategory")} value={String(props.race_category ?? "")} />
      <Row label={tr("popup.sportsEvent.officialKm")} value={km(props.official_km)} mono />
      <Row label={tr("popup.sportsEvent.tracedKm")} value={km(props.traced_km)} mono />
      <Row label={tr("popup.sportsEvent.diffPct")} value={diffText} mono />
      <Row label={tr("popup.sportsEvent.confidence")} value={confidenceText} />
      <Row label={tr("popup.sportsEvent.routeGrade")} value={String(props.route_grade ?? "")} />
      {confidence === "low" && <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, fontWeight: 600, color: t.warn }}>{tr("popup.sportsEvent.uncertain")}</div>}
      <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, color: t.textMuted }}>{tr("popup.sportsEvent.disclaimer")}</div>
      {notes && <PopupDetails summary={tr("popup.sportsEvent.notesSummary")}><div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, paddingBottom: 2 }}>{notes}</div></PopupDetails>}
    </>
  );
}
