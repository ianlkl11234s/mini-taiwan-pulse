import { useSyncExternalStore } from "react";
import { FONT_DATA, FONT_SIZE } from "../../styles/designTokens";
import { Row, Title, PopupScroll } from "./shared";
import { useFeatureTheme, LIGHT_FEATURE } from "./featureTheme";
import { MAP_CATEGORICAL } from "../../map/categoricalPalette";
import { useLocale } from "../../state/localeStore";
import { placeName } from "../../i18n/placeText";
import {
  GATHERING_CATEGORIES, GATHERING_STATUS_KEYS,
  gatheringCategoryBucket, isGatheringStopped, safeHttpUrl, type GatheringEvent,
} from "../../data/publicGatheringTypes";
import { getGatheringsSummary, subscribeGatheringsSummary } from "../../data/publicGatheringsLoader";

function parseEvents(v: unknown): GatheringEvent[] {
  if (typeof v !== "string") return Array.isArray(v) ? (v as GatheringEvent[]) : [];
  try {
    const arr = JSON.parse(v) as unknown;
    return Array.isArray(arr) ? (arr as GatheringEvent[]) : [];
  } catch {
    return [];
  }
}

function dateText(e: GatheringEvent): string {
  const s = e.start ?? "";
  const end = e.end ?? "";
  if (!s) return end;
  if (!end || end === s) return s;
  return `${s}–${end.slice(0, 4) === s.slice(0, 4) ? end.slice(5) : end}`;
}

export function PublicGatheringPanel({ props }: { props: Record<string, unknown> }) {
  const t = useFeatureTheme();
  const i18n = useLocale();
  const { t: tr } = i18n;
  // 清單跟著目前篩選走；圖層還沒回報時退回點擊當下的清單
  const summary = useSyncExternalStore(subscribeGatheringsSummary, getGatheringsSummary, getGatheringsSummary);
  const events: readonly GatheringEvent[] = summary?.state === "ok"
    ? (summary.eventsByPlace.get(String(props.id ?? "")) ?? [])
    : parseEvents(props.events);
  // 標題色點＝地圖上那個點的顏色
  const dark = t !== LIGHT_FEATURE;
  const main = GATHERING_CATEGORIES.find((c) => c.value === props.main);
  const dot = main ? main.color[dark ? "dark" : "light"] : MAP_CATEGORICAL.neutral[dark ? "dark" : "light"];
  const county = typeof props.county === "string" ? placeName(props.county, i18n) : "";
  const town = typeof props.town === "string" ? placeName(props.town, i18n) : "";
  return (
    <>
      <Title color={dot}>{(typeof props.place === "string" && props.place) || tr("popup.publicGathering.untitledPlace")}</Title>
      <Row label={tr("popup.publicGathering.area")} value={[county, town].filter(Boolean).join(" ")} />
      <Row label={tr("popup.publicGathering.count")} value={String(events.filter((e) => !isGatheringStopped(e)).length)} mono />
      {events.length === 0 && (
        <div style={{ padding: "3px 0", fontSize: FONT_SIZE.sm, color: t.textMuted }}>{tr("popup.publicGathering.emptyFiltered")}</div>
      )}
      <PopupScroll>
        <div role="list" aria-label={tr("popup.publicGathering.listLabel")} style={{ display: "flex", flexDirection: "column", marginTop: 4 }}>
          {events.map((e, i) => {
            const category = GATHERING_CATEGORIES.find((c) => c.value === gatheringCategoryBucket(e.category))!;
            const statusKey = GATHERING_STATUS_KEYS[e.status ?? "unknown"] ?? GATHERING_STATUS_KEYS.unknown!;
            const stopped = isGatheringStopped(e);
            return (
              <div role="listitem" key={`${e.id}:${i}`} style={{ padding: "4px 0", borderTop: i > 0 ? `1px solid ${t.borderSoft}` : "none" }}>
                <div style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums", color: t.textDim, fontSize: FONT_SIZE.sm }}>{dateText(e)}</div>
                <div style={{ fontSize: FONT_SIZE.base, color: t.textStrong, lineHeight: 1.3 }}>{e.name || tr("popup.publicGathering.untitled")}</div>
                <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted }}>
                  {tr(category.labelKey)}
                  {" · "}
                  <span style={stopped ? { color: t.warn } : undefined}>{tr(statusKey)}</span>
                </div>
                {e.crowd && <div style={{ fontSize: FONT_SIZE.sm, color: t.warn }}>{tr("popup.publicGathering.crowd")}</div>}
                {e.organizer && <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted }}>{tr("popup.publicGathering.organizer", { name: e.organizer })}</div>}
                <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, overflowWrap: "anywhere" }}>
                  {e.sources.map((src, j) => {
                    const url = safeHttpUrl(src.url);
                    return (
                      <span key={j}>
                        {j > 0 && " · "}
                        {url ? <a className="fi-link" href={url} target="_blank" rel="noreferrer nofollow" style={{ color: t.link, textDecoration: "none" }}>{src.name}</a> : src.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </PopupScroll>
    </>
  );
}
