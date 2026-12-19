import { FONT_SIZE } from "../../styles/designTokens";
import { Row, SourceFooter, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";
import { placeName } from "../../i18n/placeText";
import { TECH_ENFORCEMENT_EQUIP_OPTIONS, TECH_ENFORCEMENT_SOURCE, TECH_ENFORCEMENT_TAG_OPTIONS } from "../../data/techEnforcementTypes";
import { g36ColorOf, g36LabelOf } from "../../data/safetyG36Types";

type Props = { props: Record<string, unknown> };
const str = (v: unknown): string => (v == null || v === "" || v === "null" ? "" : String(v));
/** Mapbox 查詢出來的陣列欄是 JSON 字串；GeoJSON 原樣是陣列。解不開就當空。 */
function list(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v !== "string" || !v.startsWith("[")) return [];
  try { const parsed: unknown = JSON.parse(v); return Array.isArray(parsed) ? parsed.map(String) : []; } catch { return []; }
}
const isTrue = (v: unknown) => v === true || v === "true";

/** 科技執法設備資訊卡：先放設備類型與地點，限制說明放後面（來源未載不等於沒有執法）。 */
export function TechEnforcementPanel({ props }: Props) {
  const i18n = useLocale();
  const { t: tr } = i18n;
  const t = useFeatureTheme();
  const equip = str(props.equip_primary);
  const color = g36ColorOf(TECH_ENFORCEMENT_EQUIP_OPTIONS, equip);
  const equipLabel = enumLabel("techEnforcementEquip", equip, g36LabelOf(TECH_ENFORCEMENT_EQUIP_OPTIONS, equip), i18n);
  const county = str(props.county);
  const district = str(props.district);
  const tags = TECH_ENFORCEMENT_TAG_OPTIONS.filter((option) => isTrue(props[option.value]) && option.value !== "tag_unspecified");
  const unspecified = isTrue(props.tag_unspecified) || tags.length === 0;
  const locations = list(props.location_raw_all);
  const mergedN = Number(props.merged_n);
  const coord = str(props.coord_source);
  const precision = str(props.coord_precision);
  const effective = str(props.date_effective);
  const announced = str(props.date_announced);
  const vintage = str(props.vintage);
  const limit = Number(props.limit_kph);
  const urls = list(props.src_urls);
  const locationNote = coord === "located_milepost" ? tr("popup.policeJustice.techEnfLocMilepost")
    : coord === "located_geocoded" && precision.includes("地標") ? tr("popup.policeJustice.techEnfLocLandmark")
    : coord === "located_osm" || coord === "located_geocoded" ? tr("popup.policeJustice.techEnfLocInferred") : "";
  const small = { fontSize: FONT_SIZE.xs, color: t.textDim, marginTop: 4, lineHeight: 1.4 } as const;
  return <>
    <Title color={color}>{equipLabel}</Title>
    <Row field="county" value={`${placeName(county, i18n)} ${district}`.trim()} />
    <Row field="location" value={locations.length > 1 ? locations.join("；") : str(props.location_raw)} />
    <Row label={tr("popup.policeJustice.techEnfItems")} value={tags.map((option) => enumLabel("techEnforcementTag", option.value, option.label, i18n)).join("、") || (unspecified ? tr("popup.policeJustice.techEnfItemsUnspecified") : "")} />
    <Row label={tr("popup.policeJustice.speedLimit")} value={Number.isFinite(limit) && str(props.limit_kph) ? `${limit} km/h` : ""} />
    <Row field="direction" value={str(props.direction)} />
    <Row label={tr("popup.policeJustice.techEnfEffective")} value={effective} mono />
    <Row label={tr("popup.policeJustice.techEnfAnnounced")} value={announced} mono />
    <Row label={tr("popup.policeJustice.techEnfVintage")} value={vintage} />
    {locationNote && <div style={small}>{locationNote}</div>}
    {isTrue(props.near_fixed_speed) && <div style={small}>{tr("popup.policeJustice.techEnfNearFixed")}</div>}
    {Number.isFinite(mergedN) && mergedN > 1 && <div style={small}>{tr("popup.policeJustice.techEnfMerged", { n: mergedN })}</div>}
    <div style={small}>{tr("popup.policeJustice.techEnfNote")}</div>
    <SourceFooter props={{ ...TECH_ENFORCEMENT_SOURCE, source_url: urls[0] ?? "", fetched_at: str(props.source_updated) || TECH_ENFORCEMENT_SOURCE.fetched_at }} />
  </>;
}
