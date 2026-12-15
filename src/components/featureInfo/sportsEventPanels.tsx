import { FONT_SIZE } from "../../styles/designTokens";
import { Row, Title, PopupDetails } from "./shared";
import { categoricalColor } from "../../map/mapStyleScale";
import { SPORTS_EVENT_TYPES, SPORTS_ROUTES_DISCLAIMER } from "../../data/sportsEventTypes";
import { useFeatureTheme, LIGHT_FEATURE } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { placeName } from "../../i18n/placeText";

// ── 2026 路跑與單車活動（草稿）──
// 只描述事實：先放日期、距離、縣市，再放主辦與認證；官方網址與資料來源收在可收合區塊。
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function eventDateText(date: string, startTime: string): string {
  if (!date) return "";
  const d = new Date(`${date}T00:00:00`);
  const weekday = Number.isNaN(d.getTime()) ? "" : `（${WEEKDAYS[d.getDay()]}）`;
  return `${date}${weekday}${startTime ? ` ${startTime} 起跑` : ""}`;
}

function eventDistanceText(distances: string): string {
  const list = distances.split("|").map((x) => x.trim()).filter(Boolean);
  return list.length ? `${list.join("、")} km` : "";
}

function hostLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export function SportsEventPanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const i18n = useLocale();
  const isDark = t !== LIGHT_FEATURE;
  const type = String(props.type ?? "");
  const accent = categoricalColor(SPORTS_EVENT_TYPES.find((x) => x.value === type)?.colorIndex ?? 0, isDark);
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
      <Row label="日期" value={eventDateText(String(props.date ?? ""), String(props.start_time ?? ""))} mono />
      <Row label="距離" value={eventDistanceText(String(props.distances_km ?? ""))} mono />
      <Row field="county" value={placeName(String(props.county ?? ""), i18n)} />
      <Row label="類型" value={type} color={accent} />
      <Row label="起點" value={String(props.start_place ?? "")} />
      <Row label="主辦" value={String(props.organizer ?? "")} />
      <Row label="國際認證" value={String(props.certification ?? "")} />
      {lowPrecision && <Row label="座標精度" value="低精度（可能只到鄉鎮或路段），點位僅供參考" />}
      {(officialUrl || sourceUrls.length > 0) && (
        <PopupDetails summary="官方網址與資料來源">
          <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: FONT_SIZE.sm, paddingBottom: 2 }}>
            {officialUrl && <a href={officialUrl} target="_blank" rel="noreferrer" style={linkStyle}>官方網址（{hostLabel(officialUrl)}）</a>}
            {sourceUrls.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noreferrer" style={linkStyle}>
                資料來源：{paired ? sourceNames[i] : hostLabel(url)}
              </a>
            ))}
          </div>
        </PopupDetails>
      )}
    </>
  );
}

const CONFIDENCE_LABEL: Record<string, string> = { high: "高", medium: "中", low: "低" };

export function SportsEventRoutePanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const isDark = t !== LIGHT_FEATURE;
  const km = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? "" : `${Number(v)} km`);
  const diff = Number(props.diff_pct);
  const diffText = props.diff_pct === null || props.diff_pct === undefined || props.diff_pct === "" || !Number.isFinite(diff) ? "" : `${diff > 0 ? "+" : ""}${diff}%`;
  const confidence = String(props.confidence ?? "");
  const notes = String(props.notes ?? "");
  return (
    <>
      <Title color={categoricalColor(3, isDark)}>{String(props.name ?? "賽事路線")}</Title>
      <Row label="組別" value={String(props.race_category ?? "")} />
      <Row label="官方里程" value={km(props.official_km)} mono />
      <Row label="描線里程" value={km(props.traced_km)} mono />
      <Row label="與官方距離差" value={diffText} mono />
      <Row label="信心" value={CONFIDENCE_LABEL[confidence] ?? confidence} />
      <Row label="資料類型" value={String(props.route_grade ?? "")} />
      {confidence === "low" && <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, fontWeight: 600, color: t.warn }}>位置不確定，僅示意</div>}
      <div style={{ marginTop: 4, fontSize: FONT_SIZE.sm, color: t.textMuted }}>{SPORTS_ROUTES_DISCLAIMER}</div>
      {notes && <PopupDetails summary="描線說明"><div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, paddingBottom: 2 }}>{notes}</div></PopupDetails>}
    </>
  );
}
