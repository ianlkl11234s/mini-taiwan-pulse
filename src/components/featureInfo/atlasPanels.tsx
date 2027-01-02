import { useEffect, useState, type FC } from "react";
import { CctvStreamView } from "../CctvStreamView";
import { dredgingSiblingImages, fetchWraCctvList, resolveDisasterImage, safeWraImageUrl, WRA_CCTV_OFFICIAL_URL } from "../../data/wraDisasterCctv";
import { Row, SourceFooter, Title } from "./shared";
import { dataTextColor, useFeatureTheme } from "./featureTheme";
import { useLocale, type LocaleSnapshot } from "../../state/localeStore";
import { displayRocYear, enumLabel } from "../../i18n/dataText";
import { placeName, placeNameList, placeTown } from "../../i18n/placeText";
import { FONT_SIZE, RADIUS, SPACING } from "../../styles/designTokens";
import {
  ANIMAL_STATUS_OPTIONS, ATLAS_FLAG_COLOR, ATLAS_LAYER_COLORS, BEACH_LEVEL_OPTIONS, DREDGING_STATUS_OPTIONS, FLOOD_INFO_SOURCE_OPTIONS,
  FREEWAY_SIGN_GROUP_OPTIONS, GATE_KIND_OPTIONS, INTERCHANGE_TYPE_OPTIONS, ISOLATION_CAUSE_OPTIONS, MONITOR_SERIES_OPTIONS,
  PLACE_CATEGORY_OPTIONS, POLLUTION_LEVEL_OPTIONS, ROAD_SIGN_SERIES_OPTIONS, RURAL_COMMUNITY_OPTIONS, STRUCTURE_CATEGORY_OPTIONS,
  SWCB_PHOTO_CATEGORY_OPTIONS, TRIANGULATION_GRADE_OPTIONS, COASTAL_AREA_TYPE_OPTIONS, MARINE_WILDLIFE_AREA_OPTIONS, TRIBE_ETHNIC_OPTIONS, TRIBE_NOT_APPROVED_COLOR, TURTLE_SPECIES_OPTIONS,
  CULTURE_COIN_CATEGORY_OPTIONS, CULTURE_COIN_PRECISION_LABELS, CULTURAL_HEALTH_PRECISION_LABELS,
  TWC_OFFICE_TYPE_OPTIONS, TWC_FACILITY_TYPE_OPTIONS, STATE_TENDER_KIND_OPTIONS,
  ATM_INSTITUTION_OPTIONS, BRANCH_CATEGORY_OPTIONS, SECURITIES_TYPE_OPTIONS, INSURANCE_TYPE_OPTIONS, FINANCE_SOURCE_DATE_LABELS,
  DIALECT_GROUP_OPTIONS, HAKKA_ACCENT_OPTIONS, TOUR_SERVICE_SITE_OPTIONS, visitorColor,
  EXCLUSIVE_FISHERY_STATUS_OPTIONS, SOLAR_DETECTED_TYPE_OPTIONS, SOLAR_DETECTED_PERIOD_OPTIONS, RENEWABLE_PERMIT_CLASS_OPTIONS, OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS, WETLAND_LEVEL_OPTIONS, WETLAND_ZONE_OPTIONS, WATER_1944_STATUS_OPTIONS,
  WATER_RECREATION_KIND_OPTIONS, BATTERY_SWAP_OPERATOR_OPTIONS,
  MAILBOX_SERVICE_OPTIONS, BROADCAST_KIND_OPTIONS, TEDS_VIEW_OPTIONS, POLLUTION_ZONE_GROUP_OPTIONS, POLLUTION_ZONE_RELEASED_COLOR, POLLUTION_MEDIUM_OPTIONS, LANDSLIDE_EVENT_TYPE_OPTIONS, WRA_CCTV_KIND_OPTIONS, TRA_CROSSING_TYPE_OPTIONS, IOCEAN_GROUP_OPTIONS, FISHING_TYPE_OPTIONS, FIREWORKS_KIND_OPTIONS, VIO_KIND_OPTIONS, VIO_ZONE_OPTIONS, ATLAS_OTHER_COLOR, VEG_CLASS_OPTIONS, FOREST_TYPE_OPTIONS,
  DEBRIS_RISK_OPTIONS, G53_SELF_FOOTER_KEYS,
  LAND_CHANGE_CLASS_OPTIONS, LAND_CHANGE_YEARS,
  SWC_ZONE_TYPE_OPTIONS,
  ALISHAN_RAIL_KIND_OPTIONS, ALISHAN_BRANCH_STATIONS, alishanRailKind, mountainMobileColor, mountainMobileGroupKey, ECO_HOTEL_LEVEL_OPTIONS,
  NAMR_BUOY_KIND_OPTIONS, NAMR_BUOY_STATUS_LABELS, AIRPORT_SURFACE_OPTIONS, NP_PARK_OPTIONS, ITAIWAN_VENUE_OPTIONS,
  SMOKE_FREE_VENUE_OPTIONS, SMOKING_AREA_KIND_OPTIONS, EMPLOYMENT_SITE_KIND_OPTIONS, TAX_GROUP_OPTIONS,
  PUBLIC_ARTWORKS_OPTIONS, NATIONAL_PARK_HAZARD_SPOTS_OPTIONS, COOLING_SPOTS_OPTIONS, AIR_CONTROL_CLASS_OPTIONS,
  trafficSignalDataset, NATIONAL_PARK_ZONING_OPTIONS, FEEDER_HOSTING_CAPACITY_OPTIONS, TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS, COAST_OIL_SENSITIVITY_OPTIONS, DISUSED_RAILWAYS_OPTIONS, RAIL_STRUCTURE_OPTIONS, STATION_EXIT_OPTIONS, RAIL_YARD_OPTIONS, RAIL_POINT_OPTIONS, PORT_STRUCTURE_OPTIONS, FISHING_PORT_AREA_OPTIONS, WHARF_OPTIONS, NAV_AID_OPTIONS, FERRY_ROUTE_OPTIONS, AIRFIELD_OPTIONS, HELIPAD_OPTIONS, AIRPORT_POINT_OPTIONS, SIDEWALK_OPTIONS, CROSSING_OPTIONS, CROSSWALK_TPE_OPTIONS, FOOTBRIDGE_OPTIONS, CURB_RAMP_OPTIONS, HIGHWAY_BRIDGE_OPTIONS, CITY_DEVICE_OPTIONS, BUS_TERMINAL_OPTIONS, BUS_LANE_OPTIONS, ROPEWAY_OPTIONS, RAMP_DENSITY_OPTIONS, TUNNEL_KIND_OPTIONS, TUNNEL_VENT_OPTIONS, TUNNEL_CODE_LABELS, INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS, TERRITORY_STATUS,
  HAKKA_SCHOOL_KIND_OPTIONS, SAND_GRAVEL_REG_OPTIONS, WELFARE_POINT_KIND_OPTIONS, EV_MOTO_KIND_OPTIONS, STREETLIGHT_LED_OPTIONS, STREETLIGHT_LED_UNKNOWN_COLOR,
  FREEWAY_SPECIAL_KIND_OPTIONS, FREEWAY_ROADSIDE_KIND_OPTIONS, FREEWAY_ROADKILL_GROUP_OPTIONS, FREEWAY_ECO_FACILITY_OPTIONS, FREEWAY_FAUNA_GROUP_OPTIONS,
  optionColor, type AtlasLayerKey,
} from "../../data/atlasLayerTypes";
import { ToxicPermitsBlock } from "./pollutionPanels";
import { LAYER_MANIFEST, type LayerName } from "../../data/layerManifest";
import { LAND_SUBSIDENCE_PANELS, TrendChart } from "./landSubsidencePanels";
import { ATLAS_ORGS } from "../legend/atlasLegends";
import type { StaticMessageKey } from "../../i18n/keys";

/**
 * atlas 批次 2026-10 的 26 層 popup。來源 footer 由 FeatureInfoPanel 統一掛（每筆都帶
 * source_org／source_url／license／fetched_at）；這裡顯示上游中文 `<欄>_label`、座標精度
 * （`precision_note`，旗標原值另列）與資料日期（vintage）。
 * 上游烘進資料的中文（類別 label、precision_note、vintage）依類別代碼／原句查 enums.atlas.json 翻譯，
 * 查不到就顯示中文原值；自由文字（處置、通報者、河名…）是資料值，不翻。
 */
type Props = { props: Record<string, unknown> };

const str = (v: unknown): string => (v == null || v === "" ? "" : String(v));
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const fmt = (v: unknown, digits: number, unit: string, { formatNumber }: LocaleSnapshot): string => {
  const n = num(v);
  return n == null ? "" : `${formatNumber(n, { maximumFractionDigits: digits })}${unit ? ` ${unit}` : ""}`;
};
const yesNo = (v: unknown, yes: string, no: string): string => (v === true ? yes : v === false ? no : "");
const admin = (p: Record<string, unknown>, i18n: LocaleSnapshot) =>
  [placeName(`${str(p.county)}${str(p.town)}`, i18n), str(p.village)].filter(Boolean).join(i18n.active === "zh-TW" ? "" : " ");
const time = (v: unknown) => str(v).replace("T", " ").slice(0, 16);

/** 類別代碼 → 目前語系的標籤；`zh` 是上游給的中文 label（中文介面原樣顯示）。 */
const enumOf = (domain: string, code: unknown, zh: unknown, i18n: LocaleSnapshot): string => enumLabel(domain, str(code), str(zh), i18n);
/** 「、」串起來的多個代碼（多族並列）逐一翻譯 */
const enumList = (domain: string, value: unknown, i18n: LocaleSnapshot): string =>
  str(value).split("、").filter(Boolean).map((code) => enumOf(domain, code, code, i18n)).join(i18n.t("popup.common.listSeparator"));

/** 上游烘進資料的座標精度說明（中文句子）→ 目前語系；含數字的句型用 regex 拆開再套模板。 */
function precisionPart(part: string, i18n: LocaleSnapshot): string {
  const decimals = part.match(/^約 ±([\d,]+) m（來源座標小數 (\d+) 位）$/);
  if (decimals) return i18n.t("popup.atlas.precDecimals", { n: decimals[1]!, decimals: decimals[2]! });
  const twd67 = part.match(/^約 ±([\d,]+) m（TWD67 度分秒 → WGS84 七參數）$/);
  if (twd67) return i18n.t("popup.atlas.precTwd67", { n: twd67[1]! });
  const dms = part.match(/^(.+)（度分秒換算）$/);
  if (dms) return i18n.t("popup.atlas.precDms", { base: precisionPart(dms[1]!, i18n) });
  return enumLabel("atlasPrecision", part, part, i18n);
}
function precisionText(note: string, i18n: LocaleSnapshot): string {
  if (i18n.active === "zh-TW" || !note) return note;
  const whole = i18n.lookup(`enum.atlasPrecision.${note}`);
  if (whole) return whole;
  return note.split("；").map((part) => precisionPart(part, i18n)).join(i18n.t("popup.common.semicolon"));
}

/** 資料日期（vintage）：只翻上游固定句型，其餘（來源自己給的字串）原樣顯示。 */
function vintageText(vintage: string, i18n: LocaleSnapshot): string {
  if (i18n.active === "zh-TW" || !vintage) return vintage;
  const points = vintage.match(/^點位 (.+)；核定名單 (.+)$/);
  if (points) return i18n.t("popup.atlas.vintagePoints", { points: points[1]!, approved: points[2]! });
  const register = vintage.match(/^(\d+) 年度清冊（(.+)）$/);
  if (register) return i18n.t("popup.atlas.vintageRegister", { year: displayRocYear(register[1]!, i18n), vintage: register[2]! });
  const survey = vintage.match(/^現場調查 (.+)$/);
  if (survey) return i18n.t("popup.atlas.vintageSurvey", { date: survey[1]! });
  const statistics = vintage.match(/^統計日期 (.+)$/);
  if (statistics) return i18n.t("popup.atlas.vintageStatistics", { date: statistics[1]! });
  return vintage;
}

/** 座標精度列：疑誤旗標用警示色 */
function isHttpUrl(value: string): boolean {
  try { const u = new URL(value); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; }
}

/** 外部連結列：只有 http(s) 才渲染成 <a>；其他（空值、非網址）退回純文字／不顯示。 */
export function LinkRow({ label, url }: { label: string; url: string }) {
  const theme = useFeatureTheme();
  if (!url) return null;
  if (!isHttpUrl(url)) return <Row label={label} value={url} mono />;
  return (
    <div className="fi-row" style={{ display: "flex", gap: 8, padding: "3px 0", fontSize: FONT_SIZE.base, lineHeight: 1.3 }}>
      <span style={{ color: theme.textMuted, flexShrink: 0, minWidth: 56, fontSize: FONT_SIZE.sm }}>{label}</span>
      <a href={url} target="_blank" rel="noreferrer" style={{ color: theme.link, wordBreak: "break-all" }}>{url}</a>
    </div>
  );
}

function Precision({ props, flagged = false }: Props & { flagged?: boolean }) {
  const theme = useFeatureTheme();
  const i18n = useLocale();
  return <Row field="coordPrecision" value={precisionText(str(props.precision_note), i18n)} color={flagged ? theme.warn : undefined} />;
}
const DataDate = ({ props }: Props) => {
  const i18n = useLocale();
  return <Row field="dataDate" value={vintageText(str(props.vintage), i18n)} mono />;
};

function IndigenousTribePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const approved = props.in_current_approved_list;
  const color = approved === false ? TRIBE_NOT_APPROVED_COLOR : optionColor(TRIBE_ETHNIC_OPTIONS, props.ethnic_group);
  const approvedYear = num(props.approved_roc_year) != null ? t("popup.atlas.approvedYear", { year: displayRocYear(String(props.approved_roc_year), i18n) }) : "";
  return <>
    <Title color={color}>{str(props.name) || t("popup.atlas.tribeTitle")}</Title>
    <Row label={t("popup.atlas.tribeNameRoman")} value={str(props.tribe_name_roman)} />
    <Row label={t("popup.atlas.ethnicGroup")} value={enumList("atlasEthnic", props.ethnic_group, i18n)} color={color} />
    <Row field="district" value={admin(props, i18n)} />
    <Row label={t("popup.atlas.neighborhood")} value={str(props.neighborhoods)} />
    <Row label={t("popup.atlas.approvalStatus")} value={approved === false ? t("popup.atlas.notApproved") : [str(props.approved_name), approvedYear].filter(Boolean).join(t("popup.atlas.comma"))} />
    <Precision props={props} flagged={Boolean(str(props.quality_flags))} />
    <DataDate props={props} />
  </>;
}

function IndigenousIsolationPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(ISOLATION_CAUSE_OPTIONS, props.cause_combo);
  const causes = [props.cause_debris_flow === true && t("popup.atlas.causeDebrisFlow"), props.cause_flood === true && t("popup.atlas.causeFlood"), props.cause_road_bridge_break === true && t("popup.atlas.causeRoadBridge")].filter(Boolean).join(t("popup.common.listSeparator"));
  const slash = t("popup.atlas.slash");
  return <>
    <Title color={color}>{`${placeTown(str(props.county), str(props.town), i18n)}${str(props.name)}`}</Title>
    <Row label={t("popup.atlas.cause")} value={causes || t("popup.atlas.causeNone")} color={color} />
    <Row label={t("popup.atlas.pastIsolation")} value={yesNo(props.has_past_incident, t("popup.common.yes"), t("popup.common.no"))} />
    <Row label={t("popup.atlas.walkToOffice")} value={fmt(props.walk_hours_to_office, 1, t("popup.atlas.unitHours"), i18n)} />
    <Row label={t("popup.atlas.householdsPopulation")} value={[fmt(props.households, 0, t("popup.atlas.unitHouseholds"), i18n), fmt(props.population, 0, t("popup.atlas.unitPeople"), i18n)].filter(Boolean).join(slash)} />
    <Row label={t("popup.atlas.vulnerableGroups")} value={[props.elderly_65plus, props.infants, props.critical_patients].map((v) => (num(v) == null ? "—" : String(v))).join(slash)} />
    <Row label={t("popup.atlas.protectedHouseholdsPersons")} value={[fmt(props.protected_households, 0, t("popup.atlas.unitHouseholds"), i18n), fmt(props.protected_persons, 0, t("popup.atlas.unitPeople"), i18n)].filter(Boolean).join(slash)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} flagged={Boolean(str(props.quality_flags))} />
    <DataDate props={props} />
  </>;
}

function RuralCommunityPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(RURAL_COMMUNITY_OPTIONS, props.community_type);
  return <>
    <Title color={color}>{admin(props, i18n) || t("popup.atlas.villageTitle")}</Title>
    <Row field="type" value={enumOf("atlasRural", props.community_type, props.community_type, i18n)} color={color} />
    <Row field="area" value={fmt(props.area_ha, 1, t("popup.atlas.unitHectares"), i18n)} />
    <DataDate props={props} />
  </>;
}

function RoadSignPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const dot = t("popup.atlas.dot");
  const color = props.sign_series ? optionColor(ROAD_SIGN_SERIES_OPTIONS, props.sign_series) : ATLAS_LAYER_COLORS.provincialRoadMileposts;
  const face = [str(props.face_value), str(props.face_value_unit) === "km" ? "" : str(props.face_value_unit)].filter(Boolean).join(" ");
  return <>
    <Title color={color}>{`${str(props.route_no)} ${str(props.stake)}`.trim() || t("popup.atlas.signTitle")}</Title>
    <Row field="category" value={[enumOf("atlasSignSeries", props.sign_series, props.sign_series_label, i18n), str(props.sign_code_label)].filter(Boolean).join(dot)} color={color} />
    <Row label={t("popup.atlas.signFace")} value={face} />
    <Row field="direction" value={[str(props.facing), str(props.mount_position)].filter(Boolean).join(dot)} />
    <Row label={t("popup.atlas.condition")} value={str(props.condition)} />
    <Row field="district" value={admin(props, i18n)} />
    <Row field="managingAgency" value={str(props.maint_section)} />
    <Row field="surveyDate" value={str(props.survey_date)} mono />
    <Precision props={props} flagged={props.coord_flag === "tm2_conflict"} />
  </>;
}

function FreewaySignPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_SIGN_GROUP_OPTIONS, props.sign_group);
  return <>
    <Title color={color}>{`${str(props.route_name)} ${fmt(props.stake_km, 3, "K", i18n)}`.trim()}</Title>
    <Row field="category" value={str(props.sign_code_label) || t("popup.atlas.codeNameMissing")} color={color} />
    <Row label={t("popup.atlas.signFace")} value={str(props.face_value)} />
    <Row field="direction" value={str(props.direction_note)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} flagged={props.coord_flag === "tm2_conflict"} />
  </>;
}

function InterchangePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(INTERCHANGE_TYPE_OPTIONS, props.facility_type);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="route" value={str(props.route_name)} />
    <Row field="type" value={enumOf("atlasInterchange", props.facility_type, props.facility_type_label, i18n)} color={color} />
    <Row label={t("popup.atlas.mileage")} value={fmt(props.mileage_km, 1, t("popup.atlas.unitKm"), i18n)} />
    <Precision props={props} />
  </>;
}

function EcoSensitivePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.freewayEcoSensitive}>{t("popup.atlas.ecoSensitiveTitle")}</Title>
    <Row field="level" value={num(props.sensi_level) != null ? t("popup.atlas.ecoLevel", { level: String(props.sensi_level) }) : ""} />
    <Row field="area" value={fmt(props.area_m2, 0, "m²", i18n)} />
  </>;
}

function MonitoredPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(MONITOR_SERIES_OPTIONS, props.monitor_series);
  return <>
    <Title color={color}>{str(props.route_text) || t("popup.atlas.monitoredTitle")}</Title>
    <Row field="category" value={enumOf("atlasMonitor", props.monitor_series, props.monitor_series_label, i18n)} color={color} />
    <Row field="district" value={admin(props, i18n)} />
    <Row field="managingAgency" value={str(props.maint_unit)} />
    <Row label={t("popup.atlas.rainGauge")} value={str(props.rainfall_station_id)} mono />
    <Row label={t("popup.atlas.earlyWarningThreshold")} value={str(props.rule_earlywarning)} />
    <Row label={t("popup.atlas.warningThreshold")} value={str(props.rule_warning)} />
    <Row label={t("popup.atlas.actionThreshold")} value={str(props.rule_action)} />
    <Precision props={props} flagged={props.geometry_source === "start_coordinate"} />
    <Row field="updated" value={time(props.source_updated_at)} mono />
  </>;
}

function EmergencyBayPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const years = str(props.roc_years).split("、").filter(Boolean).map((year) => displayRocYear(year, i18n)).join(t("popup.common.listSeparator"));
  return <>
    <Title color={ATLAS_LAYER_COLORS.provincialRoadEmergencyBays}>{str(props.route_text) || t("popup.atlas.bayTitle")}</Title>
    <Row field="district" value={admin(props, i18n)} />
    <Row field="managingAgency" value={str(props.maint_unit)} />
    <Row label={t("popup.atlas.listYears")} value={years ? t("popup.atlas.rocYears", { years }) : ""} />
    <Row label={t("popup.atlas.latestList")} value={yesNo(props.in_latest_list, t("popup.atlas.listed"), t("popup.atlas.notListed"))} />
    <Precision props={props} />
  </>;
}

function FloodPointPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FLOOD_INFO_SOURCE_OPTIONS, props.info_source);
  return <>
    <Title color={color}>{t("popup.atlas.floodTitle", { year: str(props.event_year) })}</Title>
    <Row label={t("popup.atlas.infoSource")} value={enumOf("atlasFloodSource", props.info_source, props.info_source_label, i18n)} color={color} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.samePointRows")} value={num(props.same_point_rows) != null && num(props.same_point_rows)! > 1 ? t("popup.atlas.samePointValue", { rows: String(props.same_point_rows) }) : ""} />
    <Precision props={props} />
    <DataDate props={props} />
  </>;
}

function WaterloggingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.taipeiWaterloggingHistory}>{str(props.location_text) || t("popup.atlas.waterloggingTitle")}</Title>
    <Row field="date" value={str(props.event_date) || (num(props.event_year) != null ? t("popup.atlas.yearOnly", { year: String(props.event_year) }) : t("popup.atlas.noDate"))} mono />
    <Row field="district" value={placeTown(str(props.county), str(props.town), i18n)} />
    <Row label={t("popup.atlas.waterloggingDepth")} value={fmt(props.depth_cm, 0, t("popup.atlas.unitCmEstimated"), i18n)} />
    <Row field="area" value={fmt(props.area_m2, 0, "m²", i18n)} />
    <Row label={t("popup.atlas.attributeCompleteness")} value={str(props.attribute_status_label)} />
    <Precision props={props} />
  </>;
}

function SwcbPhotoPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(SWCB_PHOTO_CATEGORY_OPTIONS, props.photo_category);
  const category = enumOf("atlasPhotoCategory", props.photo_category, props.photo_category_label, i18n);
  return <>
    <Title color={color}>{str(props.disaster_name) || category}</Title>
    <Row field="category" value={category} color={color} />
    <Row field="description" value={str(props.description)} />
    <Row label={t("popup.atlas.photoDate")} value={str(props.photo_date)} mono />
    <Row label={t("popup.atlas.disasterYear")} value={`${str(props.disaster_year)}${props.photo_year_mismatch === true ? t("popup.atlas.differsFromPhotoYear") : ""}`} />
    <Row field="district" value={admin(props, i18n)} />
    <Row field="place" value={str(props.landmark)} />
    <Row label={t("popup.atlas.photoCredit")} value={str(props.photo_credit)} />
    <LinkRow label={t("popup.atlas.photoLink")} url={str(props.photo_url)} />
    <LinkRow label={t("popup.atlas.newsLink")} url={str(props.news_url)} />
    <Precision props={props} />
  </>;
}

function strandingTitle(p: Record<string, unknown>, species: string) {
  return `${str(p.event_date)} ${species}`.trim();
}

function CetaceanPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const flagged = props.coord_status === "suspect_county_mismatch";
  const color = flagged ? ATLAS_FLAG_COLOR : optionColor(ANIMAL_STATUS_OPTIONS, props.animal_status);
  return <>
    <Title color={color}>{strandingTitle(props, str(props.species_zh))}</Title>
    <Row label={t("popup.atlas.scientificName")} value={str(props.scientific_name)} />
    <Row field="status" value={enumOf("atlasAnimalStatus", props.animal_status, props.animal_status, i18n)} color={optionColor(ANIMAL_STATUS_OPTIONS, props.animal_status)} />
    <Row label={t("popup.atlas.groupStranding")} value={str(props.group_flag)} />
    <Row label={t("popup.atlas.bodyLength")} value={fmt(props.body_length_m, 2, t("popup.atlas.unitMeters"), i18n)} />
    <Row label={t("popup.atlas.handling")} value={str(props.handling)} />
    <Row label={t("popup.atlas.reporter")} value={str(props.reporter_category)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} flagged={flagged || props.coord_status === "out_of_bbox"} />
    <DataDate props={props} />
  </>;
}

function TurtlePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const flagged = props.coord_status === "suspect_county_mismatch";
  const color = flagged ? ATLAS_FLAG_COLOR : optionColor(TURTLE_SPECIES_OPTIONS, props.species_zh);
  return <>
    <Title color={color}>{strandingTitle(props, enumOf("atlasTurtle", props.species_zh, props.species_zh, i18n))}</Title>
    <Row label={t("popup.atlas.scientificName")} value={str(props.scientific_name)} />
    <Row field="status" value={enumOf("atlasAnimalStatus", props.animal_status, props.animal_status, i18n)} color={optionColor(ANIMAL_STATUS_OPTIONS, props.animal_status)} />
    <Row label={t("popup.atlas.strandingCause")} value={str(props.stranding_cause)} />
    <Row label={t("popup.atlas.carapaceLength")} value={fmt(props.carapace_length_cm, 1, t("popup.atlas.unitCm"), i18n)} />
    <Row label={t("popup.atlas.handling")} value={str(props.handling)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} flagged={flagged || props.coord_status === "out_of_bbox"} />
    <DataDate props={props} />
  </>;
}

function BeachPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(BEACH_LEVEL_OPTIONS, props.latest_water_level_code);
  const level = enumOf("atlasBeach", props.latest_water_level_code, props.latest_water_level, i18n);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.latestQuality")} value={t("popup.atlas.valueWithNote", { value: level, note: str(props.last_sample_date) })} color={color} />
    <Row label={t("popup.atlas.eColi")} value={str(props.latest_e_coli) ? `${str(props.latest_e_coli)} CFU/100mL` : ""} />
    <Row label={t("popup.atlas.enterococcus")} value={str(props.latest_enterococcus) ? `${str(props.latest_enterococcus)} CFU/100mL` : ""} />
    <Row field="sampleCount" value={str(props.sample_count) ? t("popup.atlas.samplesValue", { count: Number(props.sample_count), bad: str(props.unsuitable_count) || "0" }) : ""} />
    <Row label={t("popup.atlas.yearsSampled")} value={str(props.years_sampled).split(",").filter(Boolean).join(t("popup.common.listSeparator"))} />
    <Precision props={props} />
  </>;
}

function MicroplasticsPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.marineMicroplastics}>{t("popup.atlas.microplasticsTitle", { name: str(props.name) })}</Title>
    <Row field="region" value={str(props.sea_area_label)} />
    <Row label={t("popup.atlas.surfaceMean")} value={fmt(props.surface_mean_total_per_m3, 1, t("popup.atlas.unitPerM3"), i18n)} />
    <Row label={t("popup.atlas.surfaceMax")} value={fmt(props.surface_max_total_per_m3, 1, t("popup.atlas.unitPerM3"), i18n)} />
    <Row label={t("popup.atlas.cruisesSamples")} value={t("popup.atlas.cruisesSamplesValue", { cruises: str(props.cruise_count), samples: str(props.sample_count) })} />
    <Row label={t("popup.atlas.surveyPeriod")} value={t("popup.atlas.range", { from: str(props.first_survey_month), to: str(props.last_survey_month) })} mono />
    <Precision props={props} flagged={props.coord_quality === "inconsistent_positions_review"} />
  </>;
}

function PollutionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(POLLUTION_LEVEL_OPTIONS, props.case_level);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="level" value={enumOf("atlasPollution", props.case_level, props.case_level_label, i18n)} color={color} />
    <Row field="occurredAt" value={time(props.occurred_at)} mono />
    <Row label={t("popup.atlas.closedAt")} value={time(props.ended_at)} mono />
    <Row field="location" value={str(props.site_description)} />
    <Row label={t("popup.atlas.reportingAgency")} value={str(props.reporting_agency)} />
    <Row label={t("popup.atlas.responsibleSea")} value={props.outside_tw_responsibility === true ? t("popup.atlas.outsideResponsibleSea") : ""} />
    <Precision props={props} flagged={props.coord_status === "out_of_bbox"} />
  </>;
}

function EdnaPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.namrEdnaSurveySites}>{str(props.name)}</Title>
    <Row field="region" value={[str(props.region_major), str(props.region_minor)].filter(Boolean).join(t("popup.atlas.dot"))} />
    <Precision props={props} />
  </>;
}

function PlaceNamePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(PLACE_CATEGORY_OPTIONS, props.category);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="category" value={enumOf("atlasPlaceKind", props.category, props.category_label, i18n)} color={color} />
    <Row field="englishName" value={str(props.name_hanyu_pinyin)} />
    <Row label={t("popup.atlas.aliases")} value={str(props.aliases)} />
    <Row field="district" value={admin(props, i18n)} />
    <Row label={t("popup.atlas.placeMeaning")} value={str(props.place_meaning)} />
    <Row label={t("popup.atlas.pointMeaning")} value={str(props.extent_type_label)} />
    <Row field="dataSource" value={str(props.data_source_labels)} />
    <Precision props={props} flagged={(num(props.coord_precision_m) ?? 0) >= 1000} />
  </>;
}

function TriangulationPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(TRIANGULATION_GRADE_OPTIONS, String(props.grade ?? ""));
  return <>
    <Title color={color}>{str(props.name) || t("popup.atlas.triangulationTitle")}</Title>
    <Row field="level" value={enumOf("atlasTriangulation", props.grade, props.grade_label, i18n)} color={color} />
    <Row field="elevation" value={fmt(props.elevation_m, 2, t("popup.atlas.unitMeters"), i18n)} />
    <Row label={t("popup.atlas.mapSheet")} value={str(props.map_sheet)} />
    <Row label={t("popup.atlas.markMaterial")} value={str(props.mark_material)} />
    <Precision props={props} />
  </>;
}

function FloodgatePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(GATE_KIND_OPTIONS, props.gate_kind);
  const kind = enumOf("atlasGate", props.gate_kind, props.gate_kind_label, i18n);
  return <>
    <Title color={color}>{str(props.name) || kind}</Title>
    <Row field="type" value={kind} color={color} />
    <Row field="river" value={[str(props.river_name), str(props.bank)].filter(Boolean).join(t("popup.atlas.dot"))} />
    <Row label={t("popup.atlas.operationType")} value={str(props.operation_type_label)} />
    <Row label={t("popup.atlas.gateSpec")} value={str(props.gate_spec_raw)} />
    <Row label={t("popup.atlas.material")} value={str(props.material_raw)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="managingAgency" value={str(props.river_branch_label)} />
    <Row field="surveyDate" value={str(props.survey_date)} mono />
    <Precision props={props} />
  </>;
}

function DrainagePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.wraCentralDrainage}>{str(props.name)}</Title>
    <Row field="basin" value={str(props.basin_name)} />
    <Row label={t("popup.atlas.outlet")} value={str(props.outlet)} />
    <Row field="length" value={fmt(props.main_length_km, 1, t("popup.atlas.unitKm"), i18n)} />
    <Row label={t("popup.atlas.passingCounties")} value={placeNameList(str(props.passing_county_names), i18n)} />
    <Row label={t("popup.atlas.startPoint")} value={str(props.start_desc)} />
    <Row label={t("popup.atlas.endPoint")} value={str(props.end_desc)} />
    <Row field="authority" value={str(props.responsible_authority)} />
    <Row field="area" value={fmt(props.area_km2, 3, "km²", i18n)} />
  </>;
}

function IowPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(STRUCTURE_CATEGORY_OPTIONS, props.structure_category);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="category" value={enumOf("atlasStructure", props.structure_category, props.structure_category_label, i18n)} color={color} />
    <Row label={t("popup.atlas.sensorKinds")} value={num(props.sensor_count) != null ? t("popup.atlas.sensorsValue", { kinds: str(props.sensor_kinds), count: Number(props.sensor_count) }) : str(props.sensor_kinds)} />
    <Row field="managingAgency" value={str(props.org_name)} />
    <Row field="district" value={admin(props, i18n)} />
    <Row label={t("popup.atlas.nearestFloodgate")} value={str(props.nearest_floodgate_name) ? t("popup.atlas.valueWithNote", { value: str(props.nearest_floodgate_name), note: fmt(props.nearest_floodgate_m, 0, "m", i18n) }) : ""} />
    <Precision props={props} />
  </>;
}

function DredgingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(DREDGING_STATUS_OPTIONS, props.status);
  const unit = str(props.quantity_unit) === "unspecified" ? t("popup.atlas.unitNotStated") : str(props.quantity_unit);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="status" value={enumOf("atlasDredging", props.status, props.status_label, i18n)} color={color} />
    <Row field="river" value={str(props.river_name)} />
    <Row label={t("popup.atlas.executingUnit")} value={str(props.executing_unit)} />
    <Row label={t("popup.atlas.constructionPeriod")} value={t("popup.atlas.range", { from: str(props.start_date), to: str(props.end_date) })} mono />
    <Row label={t("popup.atlas.planExecuteQuantity")} value={`${fmt(props.plan_quantity, 1, "", i18n)}${t("popup.atlas.slash")}${fmt(props.execute_quantity, 1, "", i18n)} ${unit}`} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} flagged={props.coord_precision !== "deg_0.01"} />
    <DataDate props={props} />
  </>;
}

function EcologyPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.wraEcologySurveySites}>{str(props.name) || t("popup.atlas.ecologyTitle")}</Title>
    <Row field="river" value={[str(props.river_name), str(props.basin_name)].filter(Boolean).join(t("popup.atlas.dot"))} />
    <Row label={t("popup.atlas.speciesCount")} value={str(props.species_count)} />
    <Row label={t("popup.atlas.recordCount")} value={str(props.record_count)} />
    <Row label={t("popup.atlas.taxonGroups")} value={str(props.taxon_groups_label)} />
    <Row label={t("popup.atlas.surveyPeriod")} value={t("popup.atlas.range", { from: str(props.first_survey_date), to: str(props.last_survey_date) })} mono />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Precision props={props} />
  </>;
}

// ── 海域保護與漁業 G08（2026-10-17）──────────────────────────────────────
// 每層尾端固定兩列：該層專屬警語＋「僅供參考，不構成法規適用判斷」。出典與授權由 SourceFooter 掛。

/** 全群組免責（逐字）：放在每個 popup 最後。 */
const MarineDisclaimer = ({ note }: { note?: string }) => {
  const { t } = useLocale();
  return <>
    {note ? <Row field="caution" value={note} /> : null}
    <Row field="dataLimits" value={t("popup.atlas.marineDisclaimer")} />
  </>;
};

function ProtectedAreaPanel({ props, layer }: Props & { layer: "natureReserves" | "wildlifeProtectedAreas" }) {
  const i18n = useLocale();
  const { t } = i18n;
  const area = fmt(props.source_area_ha, 2, t("popup.atlas.unitHectares"), i18n);
  return <>
    <Title color={ATLAS_LAYER_COLORS[layer]}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.subarea")} value={str(props.subarea_name)} />
    <Row field="managingAgency" value={str(props.manager)} />
    <Row label={t("popup.atlas.legalEstablished")} value={str(props.legal_established_date)} mono />
    <Row label={t("popup.atlas.legalAnnounced")} value={str(props.legal_announced_date)} mono />
    <Row label={t("popup.atlas.sourceAreaHa")} value={area ? t("popup.atlas.sourceValue", { value: area }) : ""} />
    <Row field="sourceVersion" value={str(props.source_edition)} />
    <DataDate props={props} />
    <MarineDisclaimer note={t("popup.atlas.includesLand")} />
  </>;
}
const NatureReservePanel = ({ props }: Props) => <ProtectedAreaPanel props={props} layer="natureReserves" />;
const WildlifeProtectedPanel = ({ props }: Props) => <ProtectedAreaPanel props={props} layer="wildlifeProtectedAreas" />;

function OpenFishingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.openFishingLocations}>{t("popup.atlas.openFishingTitle", { county: placeName(str(props.county), i18n) })}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="longitude" value={str(props.source_xpos)} mono />
    <Row field="latitude" value={str(props.source_ypos)} mono />
    <DataDate props={props} />
    <MarineDisclaimer note={t("popup.atlas.fishingPointCaution")} />
  </>;
}

function MarineWildlifeAreaPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(MARINE_WILDLIFE_AREA_OPTIONS, props.category);
  const kind = enumOf("atlasMarineWildlife", props.category, MARINE_WILDLIFE_AREA_OPTIONS.find((o) => o.value === props.category)?.label, i18n);
  const counties = str(props.counties).split("、").filter(Boolean)
    .map((county) => enumOf("atlasWildlifeCounty", county, placeName(county, i18n), i18n)).join(t("popup.common.listSeparator"));
  return <>
    <Title color={color}>{enumOf("atlasWildlifeArea", props.name, props.name, i18n)}</Title>
    <Row field="type" value={kind} color={color} />
    <Row field="county" value={counties} />
    <Row label={t("popup.atlas.legalBasis")} value={enumOf("atlasWildlifeLaw", props.law, props.law, i18n)} />
    <Row label={t("popup.atlas.dataProvider")} value={enumOf("atlasWildlifeProvider", props.data_provider, props.data_provider, i18n)} />
    <Row label={t("popup.atlas.sourceUpdated")} value={str(props.vintage)} mono />
    <MarineDisclaimer note={t("popup.atlas.marineWildlifeCaution")} />
  </>;
}

function MarineEcologySitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.marineEcologicalMonitoringSites}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.englishName")} value={str(props.name_en)} />
    <Row field="region" value={enumOf("atlasMarineRegion", props.region, props.region, i18n)} />
    <Row label={t("popup.atlas.ecosystemType")} value={enumList("atlasEcosystem", props.ecosystem_type, i18n)} />
    <Row label={t("popup.atlas.siteDescription")} value={str(props.description)} />
    <Precision props={props} />
    <DataDate props={props} />
  </>;
}

function CoastalAreaPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(COASTAL_AREA_TYPE_OPTIONS, props.area_type);
  const type = enumOf("atlasCoastal", props.area_type, props.area_type, i18n);
  return <>
    <Title color={color}>{`${placeName(str(props.county), i18n)} ${type}`}</Title>
    <Row field="type" value={type} color={color} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="version" value={t("popup.atlas.coastalEdition")} />
    <MarineDisclaimer note={t("popup.atlas.coastalCaution")} />
  </>;
}

function ReefCenterPanel({ props, layer }: Props & { layer: "artificialReefCenters" | "protectedReefCenters" }) {
  const i18n = useLocale();
  const { t } = i18n;
  const basis = enumOf("atlasReefBasis", props.point_basis, props.point_basis_label, i18n);
  return <>
    <Title color={ATLAS_LAYER_COLORS[layer]}>{str(props.name)}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.reefDepth")} value={str(props.depth_text)} />
    <Row label={t("popup.atlas.announceDate")} value={str(props.announce_date)} mono />
    <Row label={t("popup.atlas.rangeRule")} value={str(props.range_text)} />
    <Row label={t("popup.atlas.coordinateText")} value={str(props.coordinate_text)} mono />
    <Row label={t("popup.atlas.pointMeaning")} value={basis} />
    <DataDate props={props} />
    <MarineDisclaimer note={t("popup.atlas.reefCenterCaution")} />
  </>;
}
const ArtificialReefPanel = ({ props }: Props) => <ReefCenterPanel props={props} layer="artificialReefCenters" />;
const ProtectedReefPanel = ({ props }: Props) => <ReefCenterPanel props={props} layer="protectedReefCenters" />;

function SetNetPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.setNetFishingAreas}>{[str(props.fishery_name), str(props.area_name)].filter(Boolean).join(t("popup.atlas.dot")) || t("popup.atlas.setNetTitle")}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.fisheryName")} value={str(props.fishery_name)} />
    <Row field="place" value={str(props.area_name)} />
    <Row label={t("popup.atlas.licenseNo")} value={str(props.license_no)} mono />
    <DataDate props={props} />
    <MarineDisclaimer note={t("popup.atlas.setNetCaution")} />
  </>;
}

// ── 文化幣藝文消費點 G23（2026-10-24）────────────────────────────────────
// 資料日期＝下載日（來源檔無日期欄）；座標來源分「來源座標」與「依地址回補（精度）」；
// county_check 不一致時加注意列（只標旗標，座標未改）。出典與授權由 SourceFooter 掛。

function CultureCoinPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(CULTURE_COIN_CATEGORY_OPTIONS, props.category);
  const zhCategory = CULTURE_COIN_CATEGORY_OPTIONS.find((o) => o.value === str(props.category))?.label ?? "";
  const category = enumOf("atlasCultureCoin", props.category, zhCategory, i18n);
  const sub = enumOf("atlasCultureCoinSub", props.sub_category, props.sub_category_label, i18n);
  const precision = enumOf("atlasCoinPrecision", props.precision, CULTURE_COIN_PRECISION_LABELS[str(props.precision)] ?? "", i18n);
  const coord = props.coord_status === "geocoded"
    ? t("popup.atlas.coinCoordGeocoded", { precision })
    : t("popup.atlas.coinCoordSource");
  const check = props.county_check === "mismatch" ? t("popup.atlas.coinCountyMismatch")
    : props.county_check === "unresolved" ? t("popup.atlas.coinCountyUnresolved") : "";
  return <>
    <Title color={color}>{str(props.name) || category}</Title>
    <Row field="category" value={category} color={color} />
    <Row field="type" value={sub} />
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={placeName(`${str(props.city)}${str(props.area)}`, i18n)} />
    <Row field="coordSource" value={coord} />
    {check ? <Row field="caution" value={check} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.downloadDate")} value={str(props.vintage)} mono />
  </>;
}

// ── 文化、觀光、原民補強 G35（2026-10-31）──────────────────────────────────
// 三個鄉鎮面套內政部鄉鎮界（簡化），範圍只示意；旅遊服務站點類別名稱是依站名歸納；
// 遊客人數：配對方式非 exact 要警示，風景區代表點不是據點位置。出典與授權由 SourceFooter 掛。

const parseJson = <T,>(v: unknown, fallback: T): T => {
  if (typeof v !== "string" || !v) return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
};

function IndigenousRegionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = ATLAS_LAYER_COLORS.indigenousRegions;
  return <>
    <Title color={color}>{placeTown(str(props.county), str(props.town), i18n)}</Title>
    <Row field="category" value={t("popup.atlas.indigenousRegionKind")} color={color} />
    <LinkRow label={t("popup.field.website")} url={str(props.office_website)} />
    <Row label={t("popup.atlas.announcedDate")} value={str(props.source_vintage)} mono />
  </>;
}

function IndigenousDialectPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(DIALECT_GROUP_OPTIONS, props.ethnic_group);
  const dialects = parseJson<{ dialect: string; group: string; villages: string }[]>(props.dialects, []);
  return <>
    <Title color={color}>{placeTown(str(props.county), str(props.town), i18n)}</Title>
    <Row label={t("popup.atlas.ethnicGroup")} value={enumList("atlasEthnic", props.ethnic_groups, i18n)} color={color} />
    <Row label={t("popup.atlas.dialectCount")} value={str(props.dialect_count)} mono />
    {dialects.map((d) => <Row key={`${d.group}-${d.dialect}`} label={d.dialect} value={d.villages || t("popup.atlas.dialectWholeTown")} />)}
    <Row label={t("popup.atlas.announcedDate")} value={str(props.source_vintage)} mono />
  </>;
}

function HakkaZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(HAKKA_ACCENT_OPTIONS, props.hakka_accent);
  const ratio = num(props.hakka_ratio);
  const accent = HAKKA_ACCENT_OPTIONS.find((o) => o.value === str(props.hakka_accent))?.label ?? str(props.hakka_accent);
  return <>
    <Title color={color}>{placeTown(str(props.county), str(props.town), i18n)}</Title>
    <Row label={t("popup.atlas.hakkaAccent")} value={enumOf("atlasHakkaAccent", props.hakka_accent, accent, i18n)} color={color} />
    <Row label={t("popup.atlas.hakkaRatio")} value={ratio == null ? "" : i18n.formatNumber(ratio, { style: "percent", maximumFractionDigits: 1 })} mono />
    <Row label={t("popup.atlas.majorFestivals")} value={str(props.major_festivals)} />
    <LinkRow label={t("popup.field.website")} url={str(props.office_website)} />
  </>;
}

function TourServiceSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(TOUR_SERVICE_SITE_OPTIONS, props.site_class);
  const zh = TOUR_SERVICE_SITE_OPTIONS.find((o) => o.value === str(props.site_class))?.label ?? "";
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="category" value={enumOf("atlasServiceSiteClass", props.site_class, zh, i18n)} color={color} />
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={placeTown(str(props.county), str(props.town), i18n)} />
    <Row field="authority" value={str(props.authority)} />
    <Row label={t("popup.atlas.sourceUpdated")} value={str(props.source_updated)} mono />
  </>;
}

function TourVisitorStatsPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = visitorColor(props.latest_annual);
  const unit = t("popup.atlas.unitVisits");
  const year = str(props.latest_year);
  const first = num(props.first_year) ?? 0;
  const annual = parseJson<(number | null)[]>(props.annual_visitors, []);
  const points = annual.flatMap((v, i) => (v == null ? [] : [{ t: Date.UTC(first + i, 6, 1), v }]));
  const yoy = num(props.yoy_pct);
  const method = str(props.match_method);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.spotType")} value={enumOf("atlasSpotType", props.spot_type, props.spot_type, i18n)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    {num(props.latest_annual) == null
      ? <Row label={t("popup.atlas.visitorLatestAnnual", { year })} value={t("popup.atlas.visitorIncomplete", { year })} color={theme.warn} />
      : <Row label={t("popup.atlas.visitorLatestAnnual", { year })} value={fmt(props.latest_annual, 0, unit, i18n)} color={color} mono />}
    <Row label={t("popup.atlas.visitorYoy")} value={yoy == null ? "" : `${yoy > 0 ? "+" : ""}${i18n.formatNumber(yoy, { maximumFractionDigits: 1 })}%`} mono />
    {points.length >= 2 && <>
      <Row label={t("popup.atlas.visitorTrend")} value={t("popup.atlas.visitorYearsWithData", { n: String(points.length) })} />
      <TrendChart points={points} color={ATLAS_LAYER_COLORS.tourVisitorStats} unit={unit} />
    </>}
    <Row label={t("popup.atlas.visitorMatched")} value={str(props.matched_name)} />
    {method !== "exact" && <Row field="caution" value={t("popup.atlas.visitorMatchFuzzy", { method: t(method === "suffix" ? "popup.atlas.matchSuffix" : "popup.atlas.matchSubstring") })} color={theme.warn} />}
    {props.coord_basis === "scenic_area_representative_point" && <Row field="caution" value={t("popup.atlas.visitorScenicPoint")} color={theme.warn} />}
  </>;
}

// ── 原民會文化健康站 G20（2026-10-24）────────────────────────────────────
// kind=site：依地址定位的站址；kind=township_group：同鄉鎮只到鄉鎮的各站併成鄉鎮中心一點，列站名並警示非實際位置。
// 不顯示電話（成品不帶）。資料日期＝通訊錄 DateListed；出典與授權由 SourceFooter 掛。

function CulturalHealthPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = ATLAS_LAYER_COLORS.culturalHealthStations;
  const precision = enumOf("atlasChsPrecision", props.precision, CULTURAL_HEALTH_PRECISION_LABELS[str(props.precision)] ?? str(props.precision_label), i18n);
  const district = placeName(`${str(props.county)}${str(props.town)}`, i18n);
  if (props.kind === "township_group") {
    return <>
      <Title color={color}>{t("popup.atlas.chsGroupTitle", { district, count: str(props.station_count) })}</Title>
      <Row field="caution" value={t("popup.atlas.chsTownshipOnly")} color={theme.warn} />
      <Row label={t("popup.atlas.chsStationCount")} value={str(props.station_count)} />
      <Row label={t("popup.atlas.chsStationNames")} value={str(props.station_names)} />
      <Row label={t("popup.atlas.chsListDate")} value={str(props.vintage)} mono />
    </>;
  }
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={district} />
    <Row field="coordSource" value={precision} />
    <Row label={t("popup.atlas.chsListDate")} value={str(props.vintage)} mono />
  </>;
}

// ── 國營事業與國有資產 G16（2026-10-24）────────────────────────────────────
// 台水、台糖的資料日期＝data.gov.tw 更新日；待標售＝下載日快照。定位精度、旗標一律顯示；出典與授權由 SourceFooter 掛。

function TwcOfficePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(TWC_OFFICE_TYPE_OPTIONS, props.unit_type);
  const type = enumOf("atlasTwcOfficeType", props.unit_type, props.unit_type_label, i18n);
  const shared = num(props.shared_site_count) ?? 1;
  return <>
    <Title color={color}>{str(props.name) || type}</Title>
    <Row field="type" value={type} color={color} />
    <Row label={t("popup.atlas.twcRegionOffice")} value={str(props.region_office)} />
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={admin(props, i18n)} />
    {shared > 1 ? <Row field="caution" value={t("popup.atlas.twcSharedSite", { n: String(shared - 1) })} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.metadataDate")} value={str(props.vintage)} mono />
  </>;
}

function TwcFacilityPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(TWC_FACILITY_TYPE_OPTIONS, props.facility_type);
  const type = enumOf("atlasTwcFacilityType", props.facility_type, props.facility_type_label, i18n);
  const large = str(props.existing_large_plant_name);
  return <>
    <Title color={color}>{str(props.name) || type}</Title>
    <Row field="type" value={type} color={color} />
    {large ? <Row label={t("popup.atlas.twcLargePlant")} value={t("popup.atlas.twcLargePlantValue", { name: large, capacity: fmt(props.design_capacity_cmd, 0, "", i18n) })} color={color} /> : null}
    {large ? <Row field="remarks" value={t("popup.atlas.twcLargePlantSame")} /> : null}
    <Row label={t("popup.atlas.twcSupplyArea")} value={str(props.supply_area_text)} />
    <Row label={t("popup.atlas.twcRawWater")} value={str(props.raw_water_source)} />
    <Row field="district" value={admin(props, i18n)} />
    {props.name_encoding_issue === true ? <Row field="caution" value={t("popup.atlas.twcNameEncoding")} color={theme.warn} /> : null}
    {props.coord_status && props.coord_status !== "ok" ? <Row field="caution" value={enumOf("atlasTwcCoord", props.coord_status, props.coord_status_label, i18n)} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.metadataDate")} value={str(props.vintage)} mono />
  </>;
}

function TaisugarMillPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = ATLAS_LAYER_COLORS.taisugarSugarMills;
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={admin(props, i18n)} />
    <Row label={t("popup.atlas.taisugarHighlights")} value={str(props.highlights)} />
    <Row field="coordSource" value={enumOf("atlasStatePrecision", props.geocode_precision, props.geocode_precision_label, i18n)} />
    {props.coord_status && props.coord_status !== "ok" ? <Row field="caution" value={enumOf("atlasTaisugarCoord", props.coord_status, props.coord_status_label, i18n)} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.metadataDate")} value={str(props.vintage)} mono />
  </>;
}

function StateTenderPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(STATE_TENDER_KIND_OPTIONS, props.property_kind);
  const kind = enumOf("atlasTenderKind", props.property_kind, props.property_kind_label, i18n);
  const district = admin(props, i18n);
  const value = fmt(props.announced_land_value_per_sqm, 0, "", i18n);
  return <>
    <Title color={color}>{t("popup.atlas.tenderTitle", { kind, district })}</Title>
    <Row field="type" value={kind} color={color} />
    <Row label={t("popup.atlas.tenderBidDate")} value={str(props.bid_date)} mono />
    <Row label={t("popup.atlas.tenderBranch")} value={str(props.branch_office)} />
    <Row label={t("popup.atlas.tenderParcel")} value={str(props.parcel_text)} />
    <Row field="address" value={str(props.street_address)} />
    <Row field="area" value={fmt(props.land_area_sqm, 2, "m²", i18n)} />
    <Row label={t("popup.atlas.tenderShareArea")} value={fmt(props.share_area_sqm, 2, "m²", i18n)} />
    <Row label={t("popup.atlas.tenderZoning")} value={str(props.zoning)} />
    <Row label={t("popup.atlas.tenderLandUse")} value={str(props.land_use_class)} />
    {value ? <Row label={t("popup.atlas.tenderAnnouncedValue")} value={t("popup.atlas.tenderAnnouncedValueText", { value, date: str(props.announced_land_value_date) })} /> : null}
    <Row field="positionAccuracy" value={enumOf("atlasStatePrecision", props.geocode_precision, props.geocode_precision_label, i18n)} />
    {props.town_name_basis === "point_location" ? <Row field="remarks" value={enumOf("atlasTenderTownBasis", props.town_name_basis, props.town_name_basis_label, i18n)} /> : null}
    {props.spatial_check === "town_mismatch" ? <Row field="caution" value={enumOf("atlasTenderSpatial", props.spatial_check, props.spatial_check_label, i18n)} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.downloadDate")} value={str(props.vintage)} mono />
  </>;
}

// ── 金融服務據點 G10（2026-10-24）──────────────────────────────────────────
// 財金公司名冊快照；座標來源混合，定位精度一律顯示，Google 約略位置加警示。旗標是 1／0／null（null＝名冊未標示，不顯示）。

function FinanceLocationRows({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const approximate = props.geocode_precision === "google_approximate";
  return <>
    <Row field="address" value={str(props.address)} />
    <Row field="district" value={admin(props, i18n)} />
    <Row field="coordSource" value={enumOf("atlasFinanceCoord", props.coord_source, props.coord_source_label, i18n)} />
    <Row field="positionAccuracy" value={enumOf("atlasFinancePrecision", props.geocode_precision, props.geocode_precision_label, i18n)} color={approximate ? theme.warn : undefined} />
    {approximate ? <Row field="caution" value={t("popup.atlas.financeApproximate")} color={theme.warn} /> : null}
    {props.town_basis === "point_location" || props.town_basis === "unallocated" ? <Row field="remarks" value={enumOf("atlasFinanceTownBasis", props.town_basis, props.town_basis_label, i18n)} /> : null}
    {props.spatial_check === "town_mismatch" ? <Row field="caution" value={enumOf("atlasFinanceSpatial", props.spatial_check, props.spatial_check_label, i18n)} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.financeRosterDate")} value={str(props.vintage)} mono />
    {props.source_date_kind && props.source_date_kind !== "download"
      ? <Row label={enumOf("atlasFinanceSourceDate", props.source_date_kind, FINANCE_SOURCE_DATE_LABELS[str(props.source_date_kind)], i18n)} value={str(props.source_date)} mono />
      : null}
  </>;
}

function AtmSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(ATM_INSTITUTION_OPTIONS, props.institution_category);
  const category = enumOf("atlasAtmInstitution", props.institution_category, props.institution_category_label, i18n);
  const flag = (v: unknown) => (v === 1 ? t("popup.common.yes") : v === 0 ? t("popup.common.no") : "");
  return <>
    <Title color={color}>{[str(props.institution_name), str(props.name)].filter(Boolean).join(" ")}</Title>
    <Row field="category" value={category} color={color} />
    <Row label={t("popup.atlas.atmWheelchair")} value={flag(props.wheelchair_accessible)} />
    <Row label={t("popup.atlas.atmVoice")} value={flag(props.voice_guidance)} />
    <Row label={t("popup.atlas.atmIntlCard")} value={flag(props.intl_card_withdrawal)} />
    {props.open_to_public === 0 ? <Row field="caution" value={t("popup.atlas.atmNotPublic")} color={theme.warn} /> : null}
    <Row label={t("popup.atlas.atmAccessNote")} value={str(props.access_note)} />
    <FinanceLocationRows props={props} />
  </>;
}

function FinancialBranchPanel({ props }: Props) {
  const i18n = useLocale();
  const color = optionColor(BRANCH_CATEGORY_OPTIONS, props.institution_category);
  const category = enumOf("atlasBranchCategory", props.institution_category, props.institution_category_label, i18n);
  return <>
    <Title color={color}>{str(props.name) || category}</Title>
    <Row field="category" value={category} color={color} />
    <FinanceLocationRows props={props} />
  </>;
}

// G10 延伸：證券期貨投信投顧、保險公司與保險代理人（共用 FinanceLocationRows；名冊各自的資料日另列）。
function SecuritiesFuturesPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(SECURITIES_TYPE_OPTIONS, props.institution_type);
  const kind = enumOf("atlasSecuritiesType", props.institution_type, props.institution_type_label, i18n);
  return <>
    <Title color={color}>{str(props.name) || kind}</Title>
    <Row field="category" value={kind} color={color} />
    {props.futures_operator_kind ? <Row label={t("popup.atlas.futuresOperatorKind")} value={enumOf("atlasFuturesKind", props.futures_operator_kind, props.futures_operator_kind_label, i18n)} /> : null}
    {props.proprietary_desk === 1 ? <Row field="remarks" value={t("popup.atlas.securitiesProprietary")} /> : null}
    <Row label={t("popup.atlas.openedDate")} value={str(props.opened_date)} mono />
    <FinanceLocationRows props={props} />
  </>;
}

/** 土石流潛勢溪流：三種圖徵（溪流線／中點、影響範圍、集水區）共用一個 popup，依欄位判斷是哪一種。 */
/** 國土利用監測變異點：網格（h3）顯示格內處數；逐點／面顯示單處（逐點檔只帶類別、年度、面積）。 */
function LandUseChangePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  if (props.h3 != null) {
    const years = LAND_CHANGE_YEARS.map((y) => `${y}：${fmt(props[`y${y}`], 0, "", i18n)}`).join(t("popup.atlas.dot"));
    return <>
      <Title color={ATLAS_LAYER_COLORS.landUseChangeMonitoring}>{t("popup.atlas.lucGridTitle", { n: fmt(props.total, 0, "", i18n) })}</Title>
      {LAND_CHANGE_CLASS_OPTIONS.map((o) => <Row key={o.value} label={enumOf("atlasLandChange", o.value, o.label, i18n)} value={fmt(o.fields.reduce((sum, f) => sum + (Number(props[f]) || 0), 0), 0, "", i18n)} color={o.color} mono />)}
      <Row label={t("popup.atlas.lucByYear")} value={years} mono />
      <Row field="caution" value={t("popup.atlas.lucCaution")} />
    </>;
  }
  const cls = LAND_CHANGE_CLASS_OPTIONS.some((o) => o.value === props.change_class) ? str(props.change_class) : "other";
  const option = LAND_CHANGE_CLASS_OPTIONS.find((o) => o.value === cls)!;
  const before = str(props.before_type), after = str(props.after_type);
  return <>
    <Title color={option.color}>{t("popup.atlas.lucTitle", { cls: enumOf("atlasLandChange", cls, option.label, i18n) })}</Title>
    <Row label={t("popup.atlas.lucYear")} value={str(props.year)} mono />
    <Row label={t("popup.atlas.lucChange")} value={before || after ? `${before || "—"} → ${after || "—"}` : ""} />
    <Row label={t("popup.atlas.lucDates")} value={str(props.before_date) || str(props.after_date) ? `${str(props.before_date) || "—"} → ${str(props.after_date) || "—"}` : ""} mono />
    <Row field="countyDistrict" value={[str(props.county), str(props.town)].filter(Boolean).join(" ")} />
    <Row field="area" value={fmt(props.area_m2, 0, "m²", i18n)} mono />
    <Row field="caution" value={t("popup.atlas.lucCaution")} />
  </>;
}

function DebrisFlowPotentialPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(DEBRIS_RISK_OPTIONS, props.risk);
  const kind = props.zone_id != null || props.total_res != null ? "impact" : props.area_ha != null ? "catchment" : "stream";
  const kindLabel = t(kind === "impact" ? "popup.atlas.dfImpact" : kind === "catchment" ? "popup.atlas.dfCatchment" : "popup.atlas.dfStream");
  return <>
    <Title color={color}>{[str(props.debris_no), str(props.name)].filter(Boolean).join(t("popup.atlas.dot"))}</Title>
    <Row field="type" value={kindLabel} />
    <Row field="level" value={enumOf("atlasDebrisRisk", props.risk, props.risk, i18n)} color={color} />
    <Row label={t("popup.atlas.dfResClass")} value={str(props.res_class)} />
    <Row label={t("popup.atlas.dfTotalRes")} value={fmt(props.total_res, 0, "", i18n)} mono />
    <Row field="countyDistrict" value={str(props.full_admin) || admin(props, i18n)} />
    <Row label={t("popup.atlas.dfLandmark")} value={str(props.landmark)} />
    <Row field="roadSection" value={str(props.road)} />
    <Row field="length" value={fmt(props.length_km, 2, "km", i18n)} mono />
    <Row label={t("popup.atlas.dfCatchmentArea")} value={fmt(props.catchment_ha ?? props.area_ha, 2, t("popup.atlas.unitHectares"), i18n)} mono />
    <Row label={t("popup.atlas.dfStreamType")} value={str(props.stream_type)} />
  </>;
}

function SlopelandSwcActPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.slopelandSwcAct}>{t("popup.atlas.slTitle", { county: placeName(str(props.county), i18n) })}</Title>
    <Row label={t("popup.atlas.slArea")} value={fmt(props.p_area_ha, 0, t("popup.atlas.unitHectares"), i18n)} mono />
    <Row label={t("popup.atlas.slDate")} value={str(props.p_date)} mono />
    <Row field="authority" value={str(props.authority)} />
  </>;
}

function LandslideSensitiveZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const county = str(props.county).split("、").map((name) => placeName(name, i18n)).join(t("popup.atlas.slash"));
  return <>
    <Title color={ATLAS_LAYER_COLORS.landslideSensitiveZones}>{t("popup.atlas.lszTitle", { county })}</Title>
    <Row label={t("popup.atlas.lszArea")} value={fmt(props.area_ha, 2, t("popup.atlas.unitHectares"), i18n)} mono />
    <Row label={t("popup.atlas.lszDate")} value={str(props.announced)} mono />
    <Row label={t("popup.atlas.lszCode")} value={str(props.zone_id)} mono />
  </>;
}

function SwcSpecialZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(SWC_ZONE_TYPE_OPTIONS, props.zone_type);
  const basis = str(props.desig_label).split("；").filter(Boolean).map((part) => enumOf("atlasSwcDesig", part, part, i18n)).join(t("popup.common.semicolon"));
  return <>
    <Title color={color}>{str(props.zone_name)}</Title>
    <Row field="category" value={enumOf("atlasSwcZoneType", props.zone_type, optionLabel(SWC_ZONE_TYPE_OPTIONS, props.zone_type), i18n)} color={color} />
    <Row label={t("popup.atlas.swcBasis")} value={basis} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.swcAnnoArea")} value={fmt(props.anno_area_ha, 2, t("popup.atlas.unitHectares"), i18n)} mono />
    <Row label={t("popup.atlas.swcAnnoDate")} value={str(props.anno_date)} mono />
    <Row field="managingAgency" value={str(props.admin_name)} />
  </>;
}

function FreewayStakePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.freewayHundredMeterStakes}>{`${str(props.road_name)} ${str(props.stake)}`.trim()}</Title>
    <Row field="route" value={str(props.road_name)} />
    <Row label={t("popup.atlas.fsStake")} value={str(props.stake)} mono />
    <Row label={t("popup.atlas.fsKm")} value={fmt(props.km, 1, "km", i18n)} mono />
    <Row field="elevation" value={fmt(props.elev_m, 1, "m", i18n) || "—"} mono />
  </>;
}

function AntivenomHospitalPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const serums = str(props.serum_types).split("；").filter(Boolean).map((name) => enumOf("atlasSerum", name, name, i18n)).join(t("popup.common.listSeparator"));
  return <>
    <Title color={ATLAS_LAYER_COLORS.antivenomHospitals}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.avSerums")} value={serums} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
  </>;
}

function PostMailboxPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(MAILBOX_SERVICE_OPTIONS, props.service);
  return <>
    <Title color={color}>{str(props.category) || enumOf("atlasMailboxService", props.service, optionLabel(MAILBOX_SERVICE_OPTIONS, props.service), i18n)}</Title>
    <Row field="type" value={enumOf("atlasMailboxService", props.service, optionLabel(MAILBOX_SERVICE_OPTIONS, props.service), i18n)} color={color} />
    <Row label={t("popup.atlas.mbStyle")} value={str(props.style)} />
    <Row field="address" value={str(props.road)} />
    <Row field="location" value={str(props.location_desc)} />
    <Row label={t("popup.atlas.mbPickup")} value={str(props.pickup_times) || t("popup.atlas.mbPickupUnknown")} />
    <Row label={t("popup.atlas.mbFeatured")} value={str(props.featured_note)} />
    <Row label={t("popup.atlas.mbServiceUnit")} value={str(props.service_unit)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row field="countyDistrict" value={admin(props, i18n)} />
  </>;
}

function MotorcycleInspectionPanel({ props }: Props) {
  const { t } = useLocale();
  const theme = useFeatureTheme();
  const precision = str(props.precision);
  const estimated = precision === "geocoded_door" ? t("popup.atlas.miPrecisionDoor") : precision === "geocoded_road" ? t("popup.atlas.miPrecisionRoad") : "";
  return <>
    <Title color={ATLAS_LAYER_COLORS.motorcycleInspectionStations}>{str(props.name)}</Title>
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone) || "—"} mono />
    <Row field="coordPrecision" value={estimated} color={theme.warn} />
  </>;
}

// G10 外幣：郵局外幣現鈔經辦局（免責句固定顯示：是郵局經辦，不是外幣收兌處）。
function PostOfficeFxPanel({ props }: Props) {
  const { t } = useLocale();
  return <>
    <Title color={ATLAS_LAYER_COLORS.postOfficeFxCounters}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.postFxZip")} value={str(props.zip6)} mono />
    <FinanceLocationRows props={props} />
  </>;
}

function InsuranceInstitutionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(INSURANCE_TYPE_OPTIONS, props.institution_type);
  const kind = enumOf("atlasInsuranceType", props.institution_type, props.institution_type_label, i18n);
  return <>
    <Title color={color}>{str(props.name) || kind}</Title>
    <Row field="category" value={kind} color={color} />
    <Row label={t("popup.atlas.insuranceOfficeLevel")} value={enumOf("atlasInsuranceOffice", props.office_level, props.office_level_label, i18n)} />
    {props.agency_lines ? <Row label={t("popup.atlas.insuranceAgencyLines")} value={enumOf("atlasAgencyLines", props.agency_lines, props.agency_lines_label, i18n)} /> : null}
    <FinanceLocationRows props={props} />
  </>;
}

// ── 環境、能源、海洋與職安 G37（2026-10-31）──────────────────────────────
const optionLabel = (options: readonly { value: string; label: string }[], value: unknown) => options.find((o) => o.value === str(value))?.label ?? str(value);

function ExclusiveFisheryPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(EXCLUSIVE_FISHERY_STATUS_OPTIONS, props.status);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.efrStatus")} value={enumOf("atlasEfrStatus", props.status, optionLabel(EXCLUSIVE_FISHERY_STATUS_OPTIONS, props.status), i18n)} color={color} />
    <Row label={t("popup.atlas.licenseNo")} value={str(props.code)} mono />
    <Row field="area" value={fmt(props.area_km2, 2, "km²", i18n)} />
    <DataDate props={props} />
    <MarineDisclaimer note={t("popup.atlas.efrCaution")} />
  </>;
}

function ToxicChemicalPanel({ props }: Props) {
  const i18n = useLocale();
  return <>
    <Title color={ATLAS_LAYER_COLORS.toxicChemicalFacilities}>{str(props.name)}</Title>
    <Row field="address" value={str(props.address)} />
    <Row field="county" value={placeName(str(props.city), i18n)} />
    <Precision props={props} flagged={props.qa_flag === "large_shift"} />
    <DataDate props={props} />
    <ToxicPermitsBlock emsno={props.ems_no} />
  </>;
}

function OccupationalAccidentPanel({ props }: Props) {
  const i18n = useLocale();
  const { t, formatNumber } = i18n;
  const known = OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS.some((o) => o.value === str(props.accident_type));
  const color = known ? optionColor(OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS, props.accident_type) : ATLAS_LAYER_COLORS.majorOccupationalAccidents;
  const casualties = num(props.casualties);
  const employer = props.employer_natural === 1
    ? [str(props.employer), t("popup.atlas.occNaturalPerson")].filter(Boolean).join(t("popup.atlas.comma"))
    : str(props.employer);
  return <>
    <Title color={color}>{enumOf("atlasOccAccident", props.accident_type, props.accident_type, i18n) || t("popup.atlas.occTitle")}</Title>
    <Row field="date" value={str(props.date)} mono />
    <Row label={t("popup.atlas.occCasualties")} value={casualties == null ? "" : t("popup.atlas.occCasualtiesValue", { n: formatNumber(casualties) })} />
    <Row field="industry" value={str(props.industry)} />
    <Row label={t("popup.atlas.occEmployer")} value={employer} />
    <Row field="county" value={placeName(str(props.city), i18n)} />
    <Row field="place" value={str(props.place)} />
    <Row field="address" value={str(props.address)} />
    <Precision props={props} flagged={props.precision === "parcel_centroid" || props.precision === "interpolated"} />
    <DataDate props={props} />
  </>;
}

function RenewablePermitNationalPanel({ props }: Props) {
  const i18n = useLocale();
  const { t, formatNumber } = i18n;
  const color = optionColor(RENEWABLE_PERMIT_CLASS_OPTIONS, props.symbiotic_class);
  const kw = num(props.capacity_kw);
  const sites = num(props.site_count);
  const year = num(props.apply_year);
  return <>
    <Title color={color}>{str(props.plant_name)}</Title>
    <Row field="operator" value={str(props.operator_name)} />
    <Row field="district" value={placeTown(str(props.county), str(props.township), i18n)} />
    <Row label={t("popup.atlas.rpParcel")} value={[str(props.land_section), str(props.land_number)].filter(Boolean).join(" ")} />
    <Row label={t("popup.atlas.rpCapacity")} value={kw == null ? "" : t("popup.atlas.rpCapacityValue", { kw: formatNumber(kw, { maximumFractionDigits: 1 }), n: formatNumber(sites ?? 1) })} />
    <Row label={t("popup.atlas.rpType")} value={enumOf("atlasRenewableClass", props.symbiotic_class, optionLabel(RENEWABLE_PERMIT_CLASS_OPTIONS, props.symbiotic_class), i18n)} color={color} />
    <Row label={t("popup.atlas.rpApplyYear")} value={year == null ? "" : t("popup.atlas.rocYears", { years: displayRocYear(String(year), i18n) })} />
    <Row label={t("popup.atlas.rpConstruction")} value={str(props.construction_date)} mono />
  </>;
}

function ImportantWetlandPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(WETLAND_LEVEL_OPTIONS, props.level);
  return <>
    <Title color={color}>{[str(props.name), str(props.sub_title)].filter(Boolean).join(t("popup.atlas.dot"))}</Title>
    <Row field="level" value={enumOf("atlasWetlandLevel", props.level, props.level, i18n)} color={color} />
    <Row field="county" value={placeNameList(str(props.counties), i18n)} />
    <Row field="area" value={fmt(props.area_ha, 1, t("popup.atlas.unitHectares"), i18n)} />
    <DataDate props={props} />
  </>;
}

function ImportantWetlandZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(WETLAND_ZONE_OPTIONS, props.zone);
  const detail = str(props.zone_name);
  return <>
    <Title color={color}>{[str(props.name), str(props.sub_name)].filter(Boolean).join(t("popup.atlas.dot"))}</Title>
    <Row label={t("popup.atlas.wzZone")} value={enumOf("atlasWetlandZone", props.zone, props.zone, i18n)} color={color} />
    {detail && detail !== str(props.zone) && <Row label={t("popup.atlas.wzZoneDetail")} value={detail} />}
    <Row field="area" value={fmt(props.area_ha, 2, t("popup.atlas.unitHectares"), i18n)} />
    <Row label={t("popup.atlas.wzPlan")} value={str(props.plan)} />
    <Row label={t("popup.atlas.wzPlanDate")} value={str(props.plan_date)} mono />
    <DataDate props={props} />
  </>;
}

// 1944 水域：一片＝某個 1944 面與今日河道（+50 m）的交集或差集；標題＝狀態，src_id 追溯原始面。
// 鄉鎮缺值寫「—」不寫 0（spec §6.5）；面積由 area_m2（該片）換公頃
function Water1944Panel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(WATER_1944_STATUS_OPTIONS, props.status);
  const statusText = enumOf("atlasWater1944Status", props.status, optionLabel(WATER_1944_STATUS_OPTIONS, props.status), i18n);
  const area = num(props.area_m2);
  return <>
    <Title color={color}>{statusText}</Title>
    <Row label={t("popup.atlas.w1944Town")} value={str(props.town) || "—"} />
    <Row field="area" value={area == null ? "—" : fmt(area / 10_000, 2, t("popup.atlas.unitHectares"), i18n)} />
  </>;
}

function WaterRecreationPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(WATER_RECREATION_KIND_OPTIONS, props.kind);
  const shape = str(props.shape_basis);
  const shapeText = shape === "convex_hull" ? t("popup.atlas.wrShapeHull") : shape === "line" ? t("popup.atlas.wrShapeLine") : t("popup.atlas.wrShapeVertex");
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.wrKind")} value={enumOf("atlasWaterRec", props.kind, optionLabel(WATER_RECREATION_KIND_OPTIONS, props.kind), i18n)} color={color} />
    {str(props.zone) ? <Row label={t("popup.atlas.subarea")} value={str(props.zone)} mono /> : null}
    <Row field="managingAgency" value={str(props.org)} />
    <Row label={t("popup.atlas.wrActivity")} value={str(props.activity)} />
    <Row label={t("popup.atlas.wrPenalty")} value={str(props.penalty)} />
    <Row field="legalBasis" value={str(props.legal_basis)} />
    <Row label={t("popup.atlas.wrShape")} value={shapeText} />
    <LinkRow label={t("popup.atlas.wrNotice")} url={str(props.notice_url)} />
    <DataDate props={props} />
  </>;
}

function BatterySwapPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(BATTERY_SWAP_OPERATOR_OPTIONS, props.operator);
  const taipower = props.operator === "taipower";
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasSwapOperator", props.operator, optionLabel(BATTERY_SWAP_OPERATOR_OPTIONS, props.operator), i18n)} color={color} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} />
    <Row field="serviceHours" value={str(props.hours)} />
    <Row field="managingAgency" value={str(props.branch)} />
    <Row label={t("popup.atlas.swLessee")} value={str(props.lessee)} />
    <Row label={t("popup.atlas.swContract")} value={str(props.contract_period)} />
    <Row label={t("popup.atlas.swUse")} value={str(props.use)} />
    <Row field="remarks" value={str(props.note)} />
    <DataDate props={props} />
    {taipower ? <Row field="caution" value={t("popup.atlas.swTaipowerCaution")} /> : null}
  </>;
}

/** G53 批 2／3 廣播發射站與電波監測站：同站址常有多座電臺（點重疊），頻率依 FM／AM 帶單位。 */
function BroadcastTransmitterPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(BROADCAST_KIND_OPTIONS, props.kind);
  const freq = str(props.frequency);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasBroadcastKind", props.kind, optionLabel(BROADCAST_KIND_OPTIONS, props.kind), i18n)} color={color} />
    <Row label={t("popup.atlas.bcFrequency")} value={freq ? `${freq} ${str(props.frequency_unit)}`.trim() : ""} mono />
    <Row label={t("popup.atlas.bcClass")} value={str(props.station_class)} />
    <Row field="address" value={str(props.address)} />
    {props.coord_fixed === true ? <Row field="caution" value={t("popup.atlas.bcCoordFixed")} /> : null}
  </>;
}

/** G53 批 2／3 TEDS：網格（1 km／5 km 合成）與點源工廠共用；列出主要污染物，單位公噸／年。 */
function TedsGridEmissionsPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const facility = props.control_no != null || props.n_sources != null;
  const source = facility ? "facilities" : str(props.source);
  const color = ATLAS_LAYER_COLORS.tedsGridEmissions;
  const label = TEDS_VIEW_OPTIONS.find((o) => o.value === source)?.label ?? source;
  const tons = (v: unknown) => fmt(v, 3, t("popup.atlas.tedsUnit"), i18n);
  const cell = props.cell5_id != null ? t("popup.atlas.tedsCell5") : t("popup.atlas.tedsCell1");
  return <>
    <Title color={color}>{facility ? str(props.name) : `${enumOf("atlasTedsView", source, label, i18n)}${t("popup.atlas.dot")}${cell}`}</Title>
    {facility ? <Row field="type" value={enumOf("atlasTedsView", source, label, i18n)} color={color} /> : null}
    <Row field="county" value={placeName(str(props.county), i18n)} />
    {facility ? <Row label={t("popup.atlas.tedsSources")} value={fmt(props.n_sources, 0, "", i18n)} mono /> : null}
    {source === "bio" ? <>
      <Row label="NMHC" value={tons(props.nmhc)} mono />
      <Row label={t("popup.atlas.tedsIsoprene")} value={tons(props.isoprene)} mono />
      <Row label={t("popup.atlas.tedsMonoterpenes")} value={tons(props.monoterpenes)} mono />
    </> : <>
      <Row label="PM2.5" value={tons(props.pm25)} mono />
      <Row label="PM10" value={tons(props.pm10)} mono />
      <Row label="SOx" value={tons(props.sox)} mono />
      <Row label="NOx" value={tons(props.nox)} mono />
      <Row label="NMHC" value={tons(props.nmhc)} mono />
      <Row label="CO" value={tons(props.co)} mono />
    </>}
    <Row field="caution" value={facility ? t("popup.atlas.tedsFacilityCaution") : t("popup.atlas.tedsCaution")} />
  </>;
}

/** G53 批 2／3 土壤／地下水污染管制區：已解除的顯示解除日（灰）；列管中顯示公告日。 */
function PollutionControlZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const active = String(props.is_active) !== "false";
  const color = active ? optionColor(POLLUTION_ZONE_GROUP_OPTIONS, props.status_group) : POLLUTION_ZONE_RELEASED_COLOR;
  return <>
    <Title color={color}>{str(props.site_name)}</Title>
    <Row field="status" value={enumOf("atlasPollutionControlType", props.control_type, props.control_type, i18n)} color={color} />
    <Row label={t("popup.atlas.pczMedium")} value={enumOf("atlasPollutionMedium", props.medium, optionLabel(POLLUTION_MEDIUM_OPTIONS, props.medium), i18n)} />
    <Row field="category" value={enumOf("atlasPollutionSiteKind", props.site_kind, props.site_kind, i18n)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.pczAnnoDate")} value={str(props.anno_date)} mono />
    <Row label={t(active ? "popup.atlas.pczStatusDate" : "popup.atlas.pczReleaseDate")} value={str(props.status_date)} mono />
    <Row field="area" value={fmt(props.area_m2, 0, "m²", i18n)} mono />
  </>;
}

/** G53 批 2／3 事件型崩塌目錄：面（z10 起）帶事件名稱與影像日期；代表點只有年度、面積與類型旗標。 */
function LandslideEventPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const types = LANDSLIDE_EVENT_TYPE_OPTIONS.filter((o) => props[`has_${o.value}`] === true);
  const color = types[0]?.color ?? LANDSLIDE_EVENT_TYPE_OPTIONS[3]!.color;
  const typeText = types.map((o) => enumOf("atlasLandslideEventType", o.value, o.label, i18n)).join(t("popup.common.listSeparator"));
  const year = props.year == null ? "" : t("popup.atlas.lseYear", { year: displayRocYear(String(props.year), i18n) });
  return <>
    <Title color={color}>{str(props.events) || typeText}</Title>
    <Row field="type" value={typeText} color={color} />
    <Row label={t("popup.atlas.lseYearLabel")} value={year} />
    <Row label={t("popup.atlas.lseDates")} value={[str(props.before_date), str(props.after_date)].filter(Boolean).join(" → ")} mono />
    <Row field="area" value={fmt(props.area_ha, 2, t("popup.atlas.unitHectares"), i18n)} mono />
    <Row field="dataSource" value={str(props.data_source)} />
    {props.events == null ? <Row field="remarks" value={t("popup.atlas.lsePointHint")} /> : null}
  </>;
}

/** G53 批 2／3 監理所站＋轄區：點＝所站資料，面＝轄區（有 service 欄）。 */
function VehicleInspectionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  if (props.service != null) {
    const stated = props.stated !== false && props.office_id != null;
    const color = stated ? optionColor(VIO_ZONE_OPTIONS, props.office_id) : ATLAS_OTHER_COLOR;
    return <>
      <Title color={color}>{stated ? str(props.office_label) : t("popup.atlas.vioUnstated")}</Title>
      <Row label={t("popup.atlas.vioService")} value={t(props.service === "motorcycle" ? "popup.atlas.vioMotorcycle" : "popup.atlas.vioCar")} />
      <Row label={t("popup.atlas.vioTownCount")} value={fmt(props.n_towns, 0, "", i18n)} mono />
      <Row label={t("popup.atlas.vioTowns")} value={str(props.towns)} />
      <Row field="caution" value={t(stated ? "popup.atlas.vioZoneNote" : "popup.atlas.vioUnstatedNote")} />
    </>;
  }
  const color = optionColor(VIO_KIND_OPTIONS, props.office_kind);
  return <>
    <Title color={color}>{str(props.office_name)}</Title>
    <Row field="type" value={enumOf("atlasVioKind", props.office_kind, optionLabel(VIO_KIND_OPTIONS, props.office_kind), i18n)} color={color} />
    <Row label={t("popup.atlas.vioParent")} value={str(props.parent_office)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row label={t("popup.atlas.vioFax")} value={str(props.fax)} mono />
    <Row label={t("popup.atlas.vioJurisdiction")} value={str(props.jurisdiction_text)} />
    <Row field="caution" value={t(props.precision === "osm_name" ? "popup.atlas.vioOsm" : "popup.atlas.fwGeocoded")} />
  </>;
}

/** 台灣圖層延伸 B2 阿里山林鐵：車站與其他點位；支線里程不可與本線比較。 */
function AlishanRailPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(ALISHAN_RAIL_KIND_OPTIONS, alishanRailKind(props.category));
  const url = str(props.url);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasAlishanCategory", props.category, str(props.category), i18n)} color={color} />
    <Row label={t("popup.atlas.arEnglishName")} value={str(props.name_en)} />
    <Row field="address" value={str(props.address) || admin(props, i18n)} />
    <Row label={t("popup.atlas.arMileage")} value={str(props.mileage_text)} mono />
    {ALISHAN_BRANCH_STATIONS.has(str(props.name)) ? <Row field="caution" value={t("popup.atlas.arBranch")} /> : null}
    <Row label={t("popup.atlas.arElevation")} value={fmt(props.elevation_m, 0, "m", i18n)} mono />
    {url.startsWith("https://") ? <div style={{ padding: "3px 0", fontSize: FONT_SIZE.sm }}>
      <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: theme.link }}>{t("popup.atlas.arLink")}</a>
    </div> : null}
  </>;
}

/** 台灣圖層延伸 B2 改善山區行動通訊站點：覆蓋旗標空白＝未知；光暈只是示意。 */
const isTrue = (v: unknown) => v === true || v === "True" || v === "true";
const isFalse = (v: unknown) => v === false || v === "False" || v === "false";
const MOUNTAIN_MOBILE_OPERATORS = [
  ["cov_cht", "popup.atlas.mmOpCht"], ["cov_fet", "popup.atlas.mmOpFet"], ["cov_twm", "popup.atlas.mmOpTwm"],
  ["cov_tstar", "popup.atlas.mmOpTstar"], ["cov_apt", "popup.atlas.mmOpApt"],
] as const;
function MountainMobilePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = mountainMobileColor(props.site_group);
  const flags = MOUNTAIN_MOBILE_OPERATORS.map(([key, label]) => ({ v: props[key], label }));
  const known = flags.some((f) => isTrue(f.v) || isFalse(f.v));
  const covered = flags.filter((f) => isTrue(f.v)).map((f) => t(f.label)).join(t("popup.common.listSeparator"));
  const noOperatorInfo = num(props.source_nid) === 173234 || (!str(props.operator) && !str(props.tech) && !known);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.mmGroup")} value={enumOf("atlasMountainMobileGroup", mountainMobileGroupKey(props.site_group), str(props.site_group), i18n)} color={color} />
    <Row field="address" value={admin(props, i18n)} />
    <Row label={t("popup.atlas.mmTrail")} value={str(props.trail_name)} />
    <Row label={t("popup.atlas.mmSign")} value={str(props.sign_location)} />
    <Row label={t("popup.atlas.mmYear")} value={num(props.year_roc) != null ? displayRocYear(num(props.year_roc)!, i18n) : ""} mono />
    <Row label={t("popup.atlas.mmOperator")} value={str(props.operator)} />
    <Row label={t("popup.atlas.mmTech")} value={str(props.tech)} mono />
    {known ? <Row label={t("popup.atlas.mmCoverage")} value={covered || t("popup.atlas.mmCoverageNone")} /> : null}
    {noOperatorInfo ? <Row field="caution" value={t("popup.atlas.mmNoOperator")} /> : null}
  </>;
}

/** 台灣圖層延伸 B2 環保標章旅館：等級、核發與到期日；到期日已過者註明。 */
function EcoLabelHotelPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(ECO_HOTEL_LEVEL_OPTIONS, props.level);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.ehLevel")} value={enumOf("atlasEcoLevel", props.level, str(props.grade_zh), i18n)} color={color} />
    <Row field="type" value={enumOf("atlasEcoKind", props.kind, str(props.kind), i18n)} />
    <Row field="address" value={str(props.address) || admin(props, i18n)} />
    <Row label={t("popup.atlas.ehSign")} value={str(props.sign_date)} mono />
    <Row label={t("popup.atlas.ehExpire")} value={str(props.expire_date)} mono />
    {props.expired_at_fetch === true || props.expired_at_fetch === "True" ? <Row field="caution" value={t("popup.atlas.ehExpired")} /> : null}
  </>;
}

/** 台灣圖層延伸 B3 國海院浮標：僅站位；5 座與氣象署資料浮標同址。 */
function NamrBuoyPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(NAMR_BUOY_KIND_OPTIONS, props.buoy_kind);
  const ended = props.status === "ended";
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasNamrBuoyKind", props.buoy_kind, optionLabel(NAMR_BUOY_KIND_OPTIONS, props.buoy_kind), i18n)} color={color} />
    <Row field="status" value={enumOf("atlasNamrBuoyStatus", props.status, NAMR_BUOY_STATUS_LABELS[str(props.status)] ?? str(props.status), i18n)} />
    <Row label={t("popup.atlas.nbFirst")} value={str(props.first_data_date)} mono />
    <Row label={t("popup.atlas.nbLast")} value={str(props.last_data_date)} mono />
    {props.overlaps_cwa_station === true ? <Row field="caution" value={t("popup.atlas.nbOverlap")} /> : null}
    {ended ? <Row field="caution" value={t("popup.atlas.nbEnded")} /> : null}
  </>;
}

/** 台灣圖層延伸 B3 違規拖吊保管場：位置依地址推定；另有 25 筆未定位。 */
function TowingYardPanel({ props }: Props) {
  const i18n = useLocale();
  return <>
    <Title color={ATLAS_LAYER_COLORS.towingYards}>{str(props.name)}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.tel)} mono />
  </>;
}

/** 台灣圖層延伸 B3 水保戶外教室：2020 年版管理單位與電話可能過時。 */
function SwcOutdoorClassroomPanel({ props }: Props) {
  const i18n = useLocale();
  return <>
    <Title color={ATLAS_LAYER_COLORS.swcOutdoorClassrooms}>{str(props.name)}</Title>
    <Row field="description" value={str(props.intro)} />
    <Row field="openingHours" value={str(props.open_hours)} />
    <Row field="phone" value={str(props.tel)} mono />
    <Row field="managingAgency" value={str(props.managing_unit)} />
    <Row field="address" value={str(props.address_text)} />
    <Row field="countyDistrict" value={admin(props, i18n)} />
  </>;
}

/** 台灣圖層延伸 B3 第一級生態檢核區：不是法定分區公告。 */
function SwcEcoCheckZonePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.swcEcoCheckZones}>{enumOf("atlasEcoZoneName", props.zone_name, str(props.zone_name), i18n)}</Title>
    <Row field="area" value={fmt(props.area_ha, 1, t("popup.atlas.unitHa"), i18n)} mono />
    <Row field="countyDistrict" value={admin(props, i18n)} />
  </>;
}

/** 台灣圖層延伸 B3 機場限高面：面是查詢範圍；高雄與其他機場未涵蓋。 */
function AirportHeightSurfacePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const name = str(props.surface_name);
  const option = AIRPORT_SURFACE_OPTIONS.find((o) => o.values.includes(name));
  const color = option?.color ?? ATLAS_LAYER_COLORS.airportHeightSurfaces;
  const slope = num(props.slope_ratio);
  return <>
    <Title color={color}>{enumOf("atlasAirportName", props.airport, str(props.airport), i18n)}</Title>
    <Row field="type" value={enumOf("atlasAirportSurface", name, name, i18n)} color={color} />
    <Row label={t("popup.atlas.ahDetail")} value={str(props.surface_detail)} />
    <Row label={t("popup.atlas.ahSlope")} value={slope != null ? `1:${slope}` : ""} mono />
    <Row label={t("popup.atlas.ahStart")} value={fmt(props.start_height_m, 1, "m", i18n)} mono />
    <Row field="area" value={fmt(props.area_km2, 2, "km²", i18n)} mono />
    {props.surface_kind === "facility" ? <Row field="caution" value={t("popup.atlas.ahFacility")} /> : null}
  </>;
}

/** 台灣圖層延伸 B3 地政事務所轄區：8 面在便民據點找不到對應點。 */
function LandOfficeJurisdictionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.landOfficeJurisdiction}>{str(props.office_title_7620) || str(props.agency_short)}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row label={t("popup.atlas.ljTowns")} value={str(props.jurisdiction_text_7620) || str(props.town_list)} />
    <Row field="area" value={fmt(props.area_km2, 1, "km²", i18n)} mono />
    {props.matches_gov_service_offices === false ? <Row field="caution" value={t("popup.atlas.ljNoPoint")} /> : null}
  </>;
}

/** 台灣圖層延伸 B3 國家公園物種調查點位：單位是調查點位；座標模糊處理要註明。 */
function NpSpeciesSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(NP_PARK_OPTIONS, props.park);
  const taxon = str(props.top_taxa_class).split(">").pop() ?? "";
  const obscured = str(props.coord_obscured);
  const first = str(props.first_survey);
  const last = str(props.last_survey);
  return <>
    <Title color={color}>{enumOf("atlasNpPark", props.park, str(props.park), i18n)}</Title>
    <Row label={t("popup.atlas.npRecords")} value={fmt(props.n_records, 0, t("popup.atlas.unitRecords"), i18n)} mono />
    <Row label={t("popup.atlas.npSpecies")} value={fmt(props.n_species, 0, t("popup.atlas.unitSpecies"), i18n)} mono />
    <Row label={t("popup.atlas.npClasses")} value={fmt(props.n_taxa_class, 0, "", i18n)} mono />
    <Row label={t("popup.atlas.npTopTaxon")} value={taxon} />
    <Row field="surveyDate" value={first && last ? (first === last ? first : `${first} – ${last}`) : first || last} mono />
    <Row label={t("popup.atlas.npRelease")} value={str(props.releases)} mono />
    <Row label={t("popup.atlas.npUncertainty")} value={str(props.uncertainty_bucket) || t("popup.atlas.npUncertaintyNone")} mono />
    {obscured === "all" || obscured === "some" ? <Row field="caution" value={t(obscured === "all" ? "popup.atlas.npObscuredAll" : "popup.atlas.npObscuredSome")} /> : null}
  </>;
}

/** 通訊缺口補資料：iTaiwan 公共 Wi-Fi 熱點；一點是一筆登記，來源無開設／停用日期。 */
function ItaiwanHotspotPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(ITAIWAN_VENUE_OPTIONS, props.venue_type);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.itVenue")} value={enumOf("atlasItaiwanVenue", props.venue_type, str(props.venue_type), i18n)} color={color} />
    <Row field="address" value={str(props.address)} />
    <Row label={t("popup.atlas.itAgency")} value={str(props.agency)} />
    <Row label={t("popup.atlas.itMinistry")} value={str(props.ministry)} />
    <Row field="caution" value={t("popup.atlas.itCaution")} />
  </>;
}

/** 菸害空間、空杯回收、便民據點：座標由地址推估者（非來源座標）一律標示。 */
const estimatedPosition = (precision: unknown, t: LocaleSnapshot["t"]): string =>
  precision === "geocoded_door" ? t("popup.atlas.tbEstDoor") : precision === "geocoded_road_interp" ? t("popup.atlas.tbEstRoad")
    : precision === "geocoded_google_rooftop" ? t("popup.atlas.tbEstGoogleDoor") : precision === "geocoded_google_interpolated" ? t("popup.atlas.tbEstGoogleInterp")
    : precision === "geocoded_google_intersection" ? t("popup.atlas.tbEstGoogleIntersection") : "";

/** 同址多據點共用座標（不做 jitter）：gisHitProperties 併入 `_colocated`，這裡列出同址的其他據點。 */
function ColocatedRows({ props, idKey, kindOf }: { props: Record<string, unknown>; idKey: string; kindOf: (row: Record<string, unknown>) => string }) {
  const { t } = useLocale();
  const rows = Array.isArray(props._colocated) ? (props._colocated as Record<string, unknown>[]).filter((row) => String(row[idKey] ?? row.name) !== String(props[idKey] ?? props.name)) : [];
  if (rows.length === 0) return null;
  return <>
    <Row label={t("popup.atlas.tbSameSite")} value={t("popup.atlas.tbSameSiteCount", { n: String(rows.length) })} />
    {rows.map((row) => <Row key={String(row[idKey] ?? row.name)} label="" value={[str(row.name), kindOf(row)].filter(Boolean).join(" · ")} />)}
  </>;
}

/** 禁菸場所：北市 KML 完整、縣市端涵蓋不齊（見圖例說明）；座標非來源者標「位置由地址推估」。 */
function SmokeFreePlacePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(SMOKE_FREE_VENUE_OPTIONS, props.venue_category);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={t("popup.atlas.tbVenueCategory")} value={enumOf("atlasSmokeVenue", props.venue_category, SMOKE_FREE_VENUE_OPTIONS.find((o) => o.value === props.venue_category)?.label ?? props.venue_category, i18n)} color={color} />
    <Row label={t("popup.atlas.tbVenueRaw")} value={str(props.venue_raw)} />
    <Row label={t("popup.atlas.tbSourceCounty")} value={placeName(str(props.source_county), i18n)} />
    <Row field="district" value={placeName(str(props.district), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="description" value={str(props.description)} />
    <Row field="dataSource" value={str(props.data_source)} />
    <Row field="updated" value={str(props.updated_at)} />
    <Row field="coordPrecision" value={estimatedPosition(props.coord_precision, t)} color={theme.warn} />
  </>;
}

/** 指定吸菸區：與禁菸場所相反；位置僅供參考。 */
function DesignatedSmokingAreaPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(SMOKING_AREA_KIND_OPTIONS, props.kind);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasSmokingAreaKind", props.kind, SMOKING_AREA_KIND_OPTIONS.find((o) => o.value === props.kind)?.label ?? props.kind, i18n)} color={color} />
    <Row field="district" value={placeName(str(props.district), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="openingHours" value={str(props.hours)} />
    <Row label={t("popup.atlas.tbRelativePosition")} value={str(props.relative_position)} />
    <Row field="managingAgency" value={str(props.manager)} />
    <Row field="caution" value={t("popup.atlas.tbSmokingAreaCaution")} />
  </>;
}

/** 空杯回收點：品牌當標題；只收市話（手機號碼上游已剔除）。 */
function CupRecyclePointPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.cupRecyclePoints}>{str(props.brand) || str(props.store_name)}</Title>
    <Row label={t("popup.atlas.tbStore")} value={str(props.store_name)} />
    <Row field="district" value={placeName(str(props.district), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row field="caution" value={t("popup.atlas.tbCupCaution")} />
  </>;
}

function LaborInsuranceOfficePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  return <>
    <Title color={ATLAS_LAYER_COLORS.laborInsuranceOffices}>{str(props.name)}</Title>
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row label={t("popup.atlas.tbCounterHours")} value={str(props.counter_hours)} />
    <Row label={t("popup.atlas.tbPhoneHours")} value={str(props.phone_hours)} />
  </>;
}

function EmploymentServiceSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(EMPLOYMENT_SITE_KIND_OPTIONS, props.site_kind);
  const kindOf = (row: Record<string, unknown>) => enumOf("atlasEmploymentSiteKind", row.site_kind, row.site_kind, i18n);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={kindOf(props)} color={color} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row label={t("popup.atlas.tbFax")} value={str(props.fax)} mono />
    <Row field="openingHours" value={str(props.hours)} />
    <Row field="coordPrecision" value={estimatedPosition(props.coord_precision, t)} color={theme.warn} />
    <ColocatedRows props={props} idKey="site_id" kindOf={kindOf} />
  </>;
}

function TaxOfficePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(TAX_GROUP_OPTIONS, props.authority_group);
  const kindOf = (row: Record<string, unknown>) => enumOf("atlasTaxLevel", row.office_level, row.office_level, i18n);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasTaxGroup", props.authority_group, props.authority_group, i18n)} color={color} />
    <Row label={t("popup.atlas.tbAgency")} value={str(props.agency)} />
    <Row field="level" value={kindOf(props)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.phone)} mono />
    <Row label={t("popup.atlas.tbFax")} value={str(props.fax)} mono />
    <Row field="openingHours" value={str(props.hours)} />
    <Row label={t("popup.atlas.tbScope")} value={str(props.scope)} />
    <Row field="remarks" value={str(props.note)} />
    <Row field="coordPrecision" value={estimatedPosition(props.coord_precision, t)} color={theme.warn} />
    <ColocatedRows props={props} idKey="office_id" kindOf={kindOf} />
  </>;
}

/** 縣市＋鄉鎮（上游 county／township 兩欄；英日文依 placeName 轉寫）。 */
const countyTownship = (p: Record<string, unknown>, i18n: LocaleSnapshot) => {
  const county = str(p.county);
  const town = str(p.township);
  if (!town) return placeName(county, i18n);
  if (i18n.active === "zh-TW") return `${county}${town}`;
  // 縣市與鄉鎮分欄：鄉鎮用縣市消除同名（例：桃園市桃園區），不可把兩段連寫後整串查
  const countyText = placeName(county, i18n);
  const townText = placeTown(county, town, i18n);
  return i18n.active === "en" ? `${townText}, ${countyText}` : `${countyText}${townText}`;
};

/** 台灣圖層延伸 B7 客語生活學校：位置依地址推定；名單年度是出現在名單的年度。 */
function HakkaLivingSchoolPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(HAKKA_SCHOOL_KIND_OPTIONS, props.school_kind);
  const years = str(props.years).split(",").filter(Boolean).join("、");
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasHakkaSchoolKind", props.school_kind, str(props.school_kind), i18n)} color={color} />
    <Row field="countyDistrict" value={countyTownship(props, i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row label={t("popup.atlas.hsYears")} value={years} mono />
  </>;
}

// ── 台灣圖層補洞第一批（2026-12-23） ──
type FillRow = { label: StaticMessageKey; value: (p: Record<string, unknown>, i18n: LocaleSnapshot) => string };
const raw = (label: StaticMessageKey, field: string): FillRow => ({ label, value: (p) => str(p[field]) });
const place: FillRow = { label: "popup.field.countyDistrict", value: (p, i18n) => (p.town ? countyTownship({ ...p, township: p.town }, i18n) : placeName(str(p.county), i18n)) };
const area = (field: string, unit: StaticMessageKey): FillRow => ({ label: "popup.atlas.twfArea", value: (p, i18n) => fmt(p[field], 1, i18n.t(unit), i18n) });
const airClass = (label: StaticMessageKey, field: string): FillRow => ({ label, value: (p, i18n) => enumOf("atlasAirControlClass", p[field], optionLabel(AIR_CONTROL_CLASS_OPTIONS, p[field]), i18n) });
/** 欄位單純的圖層共用：標題＋（有分類時）類型列＋逐欄列；空值的列由 Row 自動省略 */
function fillPanel(key: AtlasLayerKey, title: (p: Record<string, unknown>, i18n: LocaleSnapshot) => string, rows: readonly FillRow[], kind?: { field: string; domain: string; options: Parameters<typeof optionColor>[0] }): FC<Props> {
  return function TwFillPanel({ props }: Props) {
    const i18n = useLocale();
    const color = kind ? optionColor(kind.options, props[kind.field]) : ATLAS_LAYER_COLORS[key];
    return <>
      <Title color={color}>{title(props, i18n)}</Title>
      {kind && <Row field="type" value={enumOf(kind.domain, props[kind.field], optionLabel(kind.options, props[kind.field]), i18n)} color={color} />}
      {rows.map((row) => <Row key={row.label} label={i18n.t(row.label)} value={row.value(props, i18n)} />)}
    </>;
  };
}
const COOL_AMENITIES: Record<string, StaticMessageKey> = { air_con: "popup.atlas.twfAm_air_con", restroom: "popup.atlas.twfAm_restroom", seats: "popup.atlas.twfAm_seats", water: "popup.atlas.twfAm_water", accessible: "popup.atlas.twfAm_accessible" };
const amenities: FillRow = { label: "popup.atlas.twfAmenities", value: (p, i18n) => Object.entries(COOL_AMENITIES).filter(([a]) => p[a] === true).map(([, key]) => i18n.t(key)).join(i18n.t("popup.common.listSeparator")) };
const PublicArtworkBase = fillPanel("publicArtworks", (p) => str(p.title), [raw("popup.atlas.twfArtist", "artist"), raw("popup.atlas.twfYear", "year"), raw("popup.atlas.twfPlace", "place"), raw("popup.atlas.twfMaterial", "material"),
  { label: "popup.atlas.twfSameCoord", value: (p, i18n) => ((num(p.same_coord_count) ?? 0) >= 5 ? i18n.t("popup.atlas.twfSameCoordValue", { n: str(p.same_coord_count) }) : "") }], { field: "venue", domain: "atlasArtVenue", options: PUBLIC_ARTWORKS_OPTIONS });
function PublicArtworkPanel({ props }: Props) {
  const { t } = useLocale();
  return <><PublicArtworkBase props={props} /><LinkRow label={t("popup.field.website")} url={str(props.url)} /></>;
}

/** 傳統領域三種狀態的法律意義（公告／撤銷／調查）逐張卡片寫明 */
const territoryStatusNote: FillRow = { label: "popup.atlas.ttMeaning", value: (p, i18n) => i18n.t(p.status === TERRITORY_STATUS.announced ? "popup.atlas.ttMeaningAnnounced" : p.status === TERRITORY_STATUS.revoked ? "popup.atlas.ttMeaningRevoked" : "popup.atlas.ttMeaningSurvey") };
const hectares = (label: StaticMessageKey, field: string): FillRow => ({ label, value: (p, i18n) => fmt(p[field], 1, i18n.t("popup.atlas.unitHectares"), i18n) });

const FILL_PANELS = {
  solarDetected: fillPanel("solarDetected", (p, i18n) => i18n.t("popup.atlas.sdTitle", { ha: fmt(p.area_ha, 1, "", i18n) }), [
    { label: "popup.atlas.sdPeriod", value: (p, i18n) => enumOf("atlasSolarPeriod", p.period, SOLAR_DETECTED_PERIOD_OPTIONS.find((o) => o.value === p.period)?.label, i18n) },
    { label: "popup.atlas.sdPermit", value: (p, i18n) => str(p.permit_name) || i18n.t("popup.atlas.sdNoPermit") },
    { label: "popup.atlas.sdTypeNote", value: (p, i18n) => (num(p.type_unsure) ? i18n.t("popup.atlas.sdTypeUnsure") : "") },
  ], { field: "type", domain: "atlasSolarType", options: SOLAR_DETECTED_TYPE_OPTIONS }),
  pollutionPetitionHotspots: fillPanel("pollutionPetitionHotspots", (p, i18n) => (p.town ? countyTownship({ ...p, township: p.town }, i18n) : placeName(str(p.county), i18n)), [{ label: "popup.atlas.twfCases", value: (p, i18n) => fmt(p.case_count, 0, "", i18n) }, raw("popup.atlas.twfPeriod", "period")]),
  airQualityZones: fillPanel("airQualityZones", (p, i18n) => enumOf("atlasAirZone", p.zone, p.zone, i18n), [area("area_km2", "popup.atlas.twfKm2")]),
  airPollutionControlZones: fillPanel("airPollutionControlZones", (p, i18n) => placeName(str(p.county), i18n), [airClass("popup.atlas.twfPm25", "pm25"), airClass("popup.atlas.twfPm10", "pm10"), airClass("popup.atlas.twfO3", "o3"), airClass("popup.atlas.twfSo2", "so2"), airClass("popup.atlas.twfNo2", "no2"), airClass("popup.atlas.twfCo", "co")]),
  nationalParkHazardSpots: fillPanel("nationalParkHazardSpots", (p) => str(p.name), [raw("popup.atlas.twfHazard", "hazard"), raw("popup.atlas.twfDetail", "detail"), raw("popup.atlas.twfSlope", "slope_deg"), raw("popup.atlas.twfSurvey", "survey_year")], { field: "kind", domain: "atlasNpHazard", options: NATIONAL_PARK_HAZARD_SPOTS_OPTIONS }),
  publicArtworks: PublicArtworkPanel,
  indigenousReservedLand: fillPanel("indigenousReservedLand", (p) => str(p.section), [place, area("area_ha", "popup.atlas.unitHectares")]),
  indigenousTraditionalTerritory: fillPanel("indigenousTraditionalTerritory", (p, i18n) => str(p.name) || enumOf("atlasEthnic", p.people, p.people, i18n) || enumOf("atlasTerrKind", p.kind, p.kind, i18n), [
    place, { label: "popup.atlas.ttPeople", value: (p, i18n) => enumOf("atlasEthnic", p.people, p.people, i18n) }, { label: "popup.atlas.ttKind", value: (p, i18n) => enumOf("atlasTerrKind", p.kind, p.kind, i18n) },
    hectares("popup.atlas.ttStatedTotal", "stated_total_ha"), hectares("popup.atlas.ttStatedPublic", "stated_public_ha"), hectares("popup.atlas.ttMapArea", "map_area_ha"),
    raw("popup.atlas.ttAnnounced", "announced_on"), raw("popup.atlas.ttRevoked", "revoked_on"), raw("popup.atlas.ttDocNo", "doc_no"), territoryStatusNote,
  ], { field: "status", domain: "atlasTerrStatus", options: INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS }),
  coolingSpots: fillPanel("coolingSpots", (p) => str(p.name), [raw("popup.atlas.twfOperator", "operator"), place, raw("popup.field.address", "address"), raw("popup.field.openingHours", "hours"), amenities], { field: "kind", domain: "atlasCoolKind", options: COOLING_SPOTS_OPTIONS }),
  hakkaSites: fillPanel("hakkaSites", (p) => str(p.name), [raw("popup.field.address", "address"), raw("popup.atlas.twfDescription", "description")]),
  lifeJacketStations: fillPanel("lifeJacketStations", (p) => str(p.name), [{ label: "popup.atlas.twfQuantity", value: (p, i18n) => fmt(p.quantity, 0, "", i18n) }, raw("popup.field.address", "address")]),
  groundwaterRechargeZones: fillPanel("groundwaterRechargeZones", (p) => str(p.name), [area("area_ha", "popup.atlas.unitHectares"), raw("popup.atlas.lszDate", "announced"), raw("popup.atlas.lszCode", "zone_id")]),
  geologicalHeritageZones: fillPanel("geologicalHeritageZones", (p) => str(p.name), [area("area_ha", "popup.atlas.unitHectares"), raw("popup.atlas.lszDate", "announced"), raw("popup.atlas.lszCode", "zone_id")]),
};

// ── 台灣圖層補洞第二批（2026-12-23） ──
const amount = (label: StaticMessageKey, field: string, unit = "", digits = 0): FillRow => ({ label, value: (p, i18n) => fmt(p[field], digits, unit, i18n) });
const FILL2_PANELS = {
  volcanoHazardPotential: fillPanel("volcanoHazardPotential", (p, i18n) => enumOf("atlasVolcano", p.volcano, p.volcano, i18n), [{ label: "popup.atlas.twgScenario", value: (p, i18n) => enumOf("atlasVolcanoScenario", p.scenario, p.scenario, i18n) }, raw("popup.atlas.twgLevel", "level"), area("area_km2", "popup.atlas.twfKm2")]),
  nationalParkZoning: fillPanel("nationalParkZoning", (p) => `${str(p.park)} ${str(p.zone_label)}`, [raw("popup.atlas.twgDetail", "detail"), area("area_ha", "popup.atlas.unitHectares"), raw("popup.atlas.twgPlanYear", "plan_year")], { field: "zone", domain: "atlasNpZone", options: NATIONAL_PARK_ZONING_OPTIONS }),
  feederHostingCapacity: fillPanel("feederHostingCapacity", (_p, i18n) => i18n.t("popup.atlas.twgCell"), [amount("popup.atlas.twgCapMedian", "capacity_kw", "kW"), amount("popup.atlas.twgCapMax", "capacity_max_kw", "kW"), amount("popup.atlas.twgFeeders", "feeders"), amount("popup.atlas.twgTransformers", "transformers"), amount("popup.atlas.twgUnlisted", "unlisted")], { field: "capacity_class", domain: "atlasFeederCap", options: FEEDER_HOSTING_CAPACITY_OPTIONS }),
  trafficSignalsMultiCity: fillPanel("trafficSignalsMultiCity", (p, i18n) => (p.place ? str(p.place) : placeName(str(p.city), i18n)), [raw("popup.atlas.twgSignal", "kind")], { field: "city", domain: "atlasSignalCity", options: TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS }),
  coastOilSensitivity: fillPanel("coastOilSensitivity", (p) => `ESI ${str(p.esi)}`, [amount("popup.atlas.twgLength", "length_m", "m")], { field: "esi_group", domain: "atlasEsi", options: COAST_OIL_SENSITIVITY_OPTIONS }),
  irrigationWaterQuality: fillPanel("irrigationWaterQuality", (p) => str(p.name), [place, amount("popup.atlas.twgEc", "ec", "μS/cm"), amount("popup.atlas.twgPh", "ph", "", 2), amount("popup.atlas.twgTemp", "temp_c", "°C", 1), raw("popup.atlas.twgSampled", "period"), amount("popup.atlas.twgEcMax", "ec_max", "μS/cm")]),
  droughtWells: fillPanel("droughtWells", (p) => str(p.name), [amount("popup.atlas.twgDepth", "depth_m", "m"), raw("popup.atlas.twgZone", "zone"), raw("popup.atlas.twgBuilt", "built"), amount("popup.atlas.twgDesign", "design_cmd"), amount("popup.atlas.twgActual", "actual_cmd"), raw("popup.atlas.twgManager", "manager")]),
  legislativeDistricts11: fillPanel("legislativeDistricts11", (p) => str(p.district), [raw("popup.atlas.twgRange", "range"), area("area_km2", "popup.atlas.twfKm2")]),
  eastScreenlineTraffic: fillPanel("eastScreenlineTraffic", (p) => str(p.road), [raw("popup.atlas.twgArea", "area"), amount("popup.atlas.twgWeekday", "weekday_total"), amount("popup.atlas.twgHoliday", "holiday_total"), amount("popup.atlas.twgMotorcycle", "wd_motorcycle"), amount("popup.atlas.twgCar", "wd_car"), amount("popup.atlas.twgTruck", "wd_truck"), amount("popup.atlas.twgTrailer", "wd_trailer"), raw("popup.atlas.twgWeekdayDate", "weekday_date"), raw("popup.atlas.twgHolidayDate", "holiday_date"), raw("popup.atlas.twgMethod", "data_source")]),
  disusedRailways: fillPanel("disusedRailways", (p, i18n) => str(p.name) || i18n.t("popup.atlas.twgUnnamedRail"), [raw("popup.atlas.twgOperator", "operator"), { label: "popup.atlas.twgGauge", value: (p) => (p.gauge_mm ? `${str(p.gauge_mm)} mm` : "") }, amount("popup.atlas.twgLength", "length_m", "m")], { field: "status", domain: "atlasRailDisused", options: DISUSED_RAILWAYS_OPTIONS }),
};

/** 台灣圖層延伸 B7 砂石碎解洗選場：位置依地址推定；名稱為事業單位。 */
function SandGravelPlantPanel({ props }: Props) {
  const i18n = useLocale();
  const color = optionColor(SAND_GRAVEL_REG_OPTIONS, props.registration);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasSandGravelReg", props.registration, str(props.registration), i18n)} color={color} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="phone" value={str(props.tel)} mono />
  </>;
}

/** 位置是否依地址推定：來源附座標（geocode_provider＝source）的不加註。 */
const addressDerived = (p: Record<string, unknown>): boolean => str(p.geocode_provider) !== "source";

/** 台灣圖層延伸 B7 縣市社福據點：與社福服務中心不同；各縣市「類型」寫法不一，只顯示來源原文。 */
function CountyWelfarePointPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(WELFARE_POINT_KIND_OPTIONS, props.category);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasWelfarePointKind", props.category, str(props.category), i18n)} color={color} />
    <Row label={t("popup.atlas.wpSubType")} value={str(props.sub_type)} />
    <Row field="countyDistrict" value={countyTownship(props, i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row field="openingHours" value={str(props.hours)} />
    <Row label={t("popup.atlas.wpService")} value={str(props.service)} />
    {addressDerived(props) ? <Row field="caution" value={t("popup.atlas.wpEstimated")} /> : null}
  </>;
}

/** 台灣圖層延伸 B7 電動機車充換電站：縣市環保局名冊，欄位各縣市不一、缺值不顯示。 */
function EvMotorcycleChargingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(EV_MOTO_KIND_OPTIONS, props.facility_kind);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasEvMotoKind", props.facility_kind, str(props.facility_kind), i18n)} color={color} />
    <Row label={t("popup.atlas.evRawType")} value={str(props.type_raw)} />
    <Row field="countyDistrict" value={countyTownship(props, i18n)} />
    <Row field="address" value={str(props.address)} />
    <Row label={t("popup.atlas.evUnits")} value={fmt(props.n_units, 0, "", i18n)} mono />
    <Row field="openingHours" value={str(props.hours)} />
    <Row label={t("popup.atlas.evFee")} value={str(props.fee)} />
    {str(props.open_public) === "N" ? <Row field="caution" value={t("popup.atlas.evNotPublic")} /> : null}
    {addressDerived(props) ? <Row field="caution" value={t("popup.atlas.evEstimated")} /> : null}
  </>;
}

/** 台灣圖層延伸 B7 縣市路燈：逐點（z12 起）；LED 判讀僅供參考，不是台電契約戶 LED 用電占比。 */
function CountyStreetlightPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const led = str(props.led).toLowerCase();
  const ledKey = led === "true" ? "led" : led === "false" ? "nonled" : "";
  const ledColor = ledKey ? STREETLIGHT_LED_OPTIONS.find((o) => o.value === ledKey)!.color : STREETLIGHT_LED_UNKNOWN_COLOR;
  const lamps = num(props.n_lamps);
  return <>
    <Title color={ledColor}>{countyTownship(props, i18n) || t("popup.atlas.slPointTitle")}</Title>
    <Row label={t("popup.atlas.slLed")} value={ledKey ? enumOf("atlasStreetlightLed", ledKey, ledKey, i18n) : t("popup.atlas.slLedUnknown")} color={ledColor} />
    <Row label={t("popup.atlas.slLampType")} value={str(props.lamp_type).replace(/\s*[\r\n]+\s*/g, " / ")} />
    <Row label={t("popup.atlas.slPower")} value={str(props.power_w) ? `${str(props.power_w)} W` : ""} mono />
    <Row label={t("popup.atlas.slHeight")} value={str(props.height_m) ? `${str(props.height_m)} m` : ""} mono />
    {lamps != null && lamps > 1 ? <Row label={t("popup.atlas.slLamps")} value={fmt(lamps, 0, "", i18n)} mono /> : null}
    <Row field="status" value={str(props.status)} />
  </>;
}

/** 國道里程樁位置（里程 + 方向）；缺值不顯示。 */
const fwyMile = (p: Record<string, unknown>, i18n: LocaleSnapshot): string => {
  const text = str(p.mile_text);
  if (text) return text;
  const start = fmt(p.start_km, 1, "", i18n);
  const end = fmt(p.end_km, 1, "", i18n);
  return start && end ? `${start}–${end} km` : start ? `${start} km` : "";
};

/** 國道靜態批（2026-11-24）特殊路段：位置由里程換算；開放路肩另有時段、速限、路肩型式、車種限制。 */
function FreewaySpecialSectionPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_SPECIAL_KIND_OPTIONS, props.kind);
  const kindText = enumOf("atlasFreewaySpecialKind", props.kind, props.kind_label, i18n);
  return <>
    <Title color={color}>{[str(props.road), str(props.name) || kindText].filter(Boolean).join(" ")}</Title>
    <Row field="type" value={kindText} color={color} />
    <Row field="route" value={str(props.road)} />
    <Row field="direction" value={str(props.direction_raw) || str(props.direction)} />
    <Row label={t("popup.atlas.fwyMileage")} value={fwyMile(props, i18n)} mono />
    <Row field="length" value={fmt(props.length_m_geom, 0, "m", i18n)} mono />
    <Row label={t("popup.atlas.fwyTunnelLength")} value={fmt(props.tunnel_length_m, 0, "m", i18n)} mono />
    <Row label={t("popup.atlas.fwyOpenWindow")} value={str(props.time_window)} />
    <Row field="speedLimit" value={str(props.speed_limit_text) || fmt(props.speed_limit_kmh, 0, "km/h", i18n)} />
    <Row label={t("popup.atlas.fwyShoulderType")} value={str(props.shoulder_type)} />
    <Row label={t("popup.atlas.fwyVehicleLimit")} value={str(props.vehicle_limit)} />
    <Row field="caution" value={t("popup.atlas.fwyMileNote")} />
  </>;
}

/** 國道靜態批（2026-11-24）路邊設備：只有位置，不含即時訊息；資料日固定。 */
function FreewayRoadsideDevicePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_ROADSIDE_KIND_OPTIONS, props.kind);
  const kindText = enumOf("atlasFreewayRoadsideKind", props.kind, optionLabel(FREEWAY_ROADSIDE_KIND_OPTIONS, props.kind), i18n);
  const section = [str(props.section_start), str(props.section_end)].filter(Boolean).join(" → ");
  return <>
    <Title color={color}>{str(props.device_id) || kindText}</Title>
    <Row field="type" value={kindText} color={color} />
    <Row field="route" value={str(props.road_name)} />
    <Row field="direction" value={str(props.direction)} />
    <Row field="roadSection" value={section} />
    <Row label={t("popup.atlas.fwyMileage")} value={str(props.mile_text)} mono />
    <Row label={t("popup.atlas.fwyLaneCount")} value={fmt(props.lane_count, 0, "", i18n)} mono />
    <Row label={t("popup.atlas.fwyLinkCount")} value={fmt(props.link_count, 0, "", i18n)} mono />
    <Row field="caution" value={t("popup.atlas.fwyDeviceNote")} />
  </>;
}

/** 國道靜態批（2026-11-24）路殺紀錄：位置為里程樁內插，不是實際路殺位置；里程 0 可能是缺值佔位。 */
function FreewayRoadkillPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_ROADKILL_GROUP_OPTIONS, props.species_group);
  const group = enumOf("atlasFreewayRoadkillGroup", props.species_group, optionLabel(FREEWAY_ROADKILL_GROUP_OPTIONS, props.species_group), i18n);
  const guess = str(props.species_guess);
  const raw = str(props.species_raw);
  const km = fmt(props.km, 1, "km", i18n);
  const where = [str(props.road), km, str(props.direction_raw) ? `（${str(props.direction_raw)}）` : ""].filter(Boolean).join(" ");
  return <>
    <Title color={color}>{raw || group}</Title>
    <Row field="type" value={group} color={color} />
    <Row label={t("popup.atlas.fwySpeciesGuess")} value={guess && guess !== raw ? guess : ""} />
    <Row field="date" value={str(props.obs_date)} mono />
    <Row label={t("popup.atlas.fwyMileage")} value={where} mono />
    <Row label={t("popup.atlas.fwyWorkType")} value={str(props.work_type)} />
    <Row label={t("popup.atlas.fwySectionOffice")} value={str(props.section_office)} />
    {props.km_zero_flag === true ? <Row field="caution" value={t("popup.atlas.fwyKmZero")} /> : null}
    <Row field="caution" value={t("popup.atlas.fwyMileNote")} />
  </>;
}

/** 國道靜態批（2026-11-24）生態友善設施：區間類設施的點為區間中點。 */
function FreewayEcoFacilityPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_ECO_FACILITY_OPTIONS, props.facility_type);
  const typeText = enumOf("atlasFreewayEcoFacilityType", props.facility_type, str(props.facility_type), i18n);
  const length = fmt(props.length_m, 0, "m", i18n);
  return <>
    <Title color={color}>{str(props.structure) || typeText}</Title>
    <Row field="type" value={typeText} color={color} />
    <Row field="route" value={str(props.road)} />
    <Row label={t("popup.atlas.fwyMileage")} value={fwyMile(props, i18n)} mono />
    <Row field="length" value={length} mono />
    <Row label={t("popup.atlas.fwySectionOffice")} value={str(props.section_office)} />
    {props.geom_basis === "range_midpoint" ? <Row field="caution" value={t("popup.atlas.fwyMidpointNote", { length: length || "—" })} /> : null}
    <Row field="caution" value={t("popup.atlas.fwyMileNote")} />
  </>;
}

/** 國道靜態批（2026-11-24）植物生態調查：樣區座標；只收植物。 */
function FreewayFloraPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const latin = str(props.species_latin);
  return <>
    <Title color={ATLAS_LAYER_COLORS.freewayEcoSurveyFlora}>{str(props.species_zh) || latin || t("popup.atlas.fwyFloraTitle")}</Title>
    <Row label={t("popup.atlas.fwyLatinName")} value={str(props.species_zh) ? latin : ""} />
    <Row field="surveyDate" value={str(props.survey_date)} mono />
    <Row field="method" value={str(props.method)} />
    <Row field="countyTownship" value={placeName(`${str(props.county)}${str(props.town)}`, i18n)} />
    <Row field="route" value={str(props.road_key)} />
    <Row label={t("popup.atlas.fwySurveyOrg")} value={str(props.survey_org)} />
    <Row field="remarks" value={str(props.note)} />
    <Row field="caution" value={t("popup.atlas.fwyFloraNote")} />
  </>;
}

/** 國道靜態批（2026-11-24）動物生態調查：保育類位置已模糊至 1 km 方格；同一座標多筆時提示筆數（目前載入圖磚內）。 */
function FreewayFaunaPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FREEWAY_FAUNA_GROUP_OPTIONS, props.taxon_group);
  const latin = str(props.species_latin);
  const blurred = str(props.location_precision) === "grid_1km";
  const level = str(props.protected_status);
  const levelText = level === "I" ? t("popup.atlas.fwyProtI") : level === "II" ? t("popup.atlas.fwyProtII") : level === "III" ? t("popup.atlas.fwyProtIII") : level;
  const colocated = num(props._colocated_n);
  return <>
    <Title color={color}>{str(props.species_zh) || latin || t("popup.atlas.fwyFaunaTitle")}</Title>
    <Row label={t("popup.atlas.fwyLatinName")} value={str(props.species_zh) ? latin : ""} />
    <Row field="type" value={enumOf("atlasFreewayFaunaGroup", props.taxon_group, str(props.taxon_group), i18n)} color={color} />
    {blurred ? <Row label={t("popup.atlas.fwyProtected")} value={levelText} color={ATLAS_FLAG_COLOR} /> : null}
    <Row field="surveyDate" value={str(props.survey_date)} mono />
    <Row label={t("popup.atlas.fwyCount")} value={fmt(props.count, 0, "", i18n) || str(props.count_raw) || "—"} mono />
    <Row field="method" value={str(props.method)} />
    <Row field="countyTownship" value={placeName(`${str(props.county)}${str(props.town)}`, i18n)} />
    <Row label={t("popup.atlas.fwySurveyOrg")} value={str(props.survey_org)} />
    {colocated != null && colocated > 1 ? <Row field="caution" value={t("popup.atlas.fwyColocated", { n: String(colocated) })} /> : null}
    <Row field="caution" value={blurred ? t("popup.atlas.fwyFaunaBlurred") : t("popup.atlas.fwyFaunaExact")} />
  </>;
}

/** G53 批 2／3 爆竹煙火場所：位置由地址推估；個人經營不顯示名稱、只到鄉鎮。 */
function FireworksSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FIREWORKS_KIND_OPTIONS, props.site_kind);
  const personal = props.is_personal === true || props.precision === "township";
  return <>
    <Title color={color}>{personal ? t("popup.atlas.fwPersonal") : str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasFireworksKind", props.site_kind, optionLabel(FIREWORKS_KIND_OPTIONS, props.site_kind), i18n)} color={color} />
    <Row field="address" value={str(props.address)} />
    <Row field="caution" value={t(personal ? "popup.atlas.fwTownship" : "popup.atlas.fwGeocoded")} />
  </>;
}

/** G53 批 2／3 iOcean 垂釣回報：公民回報；同行人數品質差不顯示。 */
function IOceanFishingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(FISHING_TYPE_OPTIONS, props.fishing_type);
  const type = str(props.fishing_type);
  const catchCount = num(props.catch_count);
  const speciesN = num(props.species_n);
  return <>
    <Title color={color}>{type ? enumOf("atlasFishingType", type, type, i18n) : t("popup.atlas.iofNoType")}</Title>
    <Row field="date" value={str(props.fished_on)} mono />
    <Row label={t("popup.atlas.iofSpecies")} value={str(props.top_species) || t("popup.atlas.iofNoSpecies")} />
    {catchCount != null ? <Row label={t("popup.atlas.iofCatch")} value={t("popup.atlas.iofCatchValue", { n: i18n.formatNumber(catchCount) })} mono /> : null}
    {speciesN != null ? <Row label={t("popup.atlas.iofSpeciesN")} value={i18n.formatNumber(speciesN)} mono /> : null}
    {/* 0 cm＝回報未填體長（約 5%），視為缺值不顯示 */}
    <Row label={t("popup.atlas.iofMaxLength")} value={Number(props.max_length_cm) > 0 ? fmt(props.max_length_cm, 1, "cm", i18n) : ""} mono />
  </>;
}

/** G53 批 2／3 iOcean 目擊：公民回報；類群為推定；保育物種位置粗化 0.01°。 */
function IOceanSightingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(IOCEAN_GROUP_OPTIONS, props.group_key);
  const count = num(props.count_est);
  return <>
    <Title color={color}>{str(props.species) || t("popup.atlas.iosNoSpecies")}</Title>
    <Row label={t("popup.atlas.iosGroup")} value={enumOf("atlasIOceanGroup", props.group_key, optionLabel(IOCEAN_GROUP_OPTIONS, props.group_key) || str(props.group_name), i18n)} color={color} />
    <Row field="date" value={str(props.sighted_on)} mono />
    {count != null && count > 0 ? <Row label={t("popup.atlas.iosCount")} value={i18n.formatNumber(count)} mono /> : null}
    <Row label={t("popup.atlas.iosAliases")} value={str(props.species_aliases)} />
    {props.location_generalized === true ? <Row field="caution" value={t("popup.atlas.iosGeneralized")} /> : null}
  </>;
}

/** G53 批 2／3 植群／森林林型：只有 z11 起的全量圖斑可點；依欄位判斷是植群還是林型。 */
function VegetationForestTypePanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const area = fmt(props.area_ha, 1, t("popup.atlas.unitHectares"), i18n);
  if (props.forest_type_key != null) {
    const color = optionColor(FOREST_TYPE_OPTIONS, props.forest_type_key);
    const type = enumOf("atlasForestType", props.forest_type_key, optionLabel(FOREST_TYPE_OPTIONS, props.forest_type_key) || str(props.forest_type), i18n);
    return <>
      <Title color={color}>{type}</Title>
      <Row label={t("popup.atlas.vftDataset")} value={t("popup.atlas.vftForestType")} />
      <Row label={t("popup.atlas.vftFunction")} value={str(props.function)} />
      <Row field="area" value={area} mono />
    </>;
  }
  const color = optionColor(VEG_CLASS_OPTIONS, props.veg_class_key);
  return <>
    <Title color={color}>{str(props.formation) || optionLabel(VEG_CLASS_OPTIONS, props.veg_class_key)}</Title>
    <Row label={t("popup.atlas.vftDataset")} value={t("popup.atlas.vftVegetation")} />
    <Row field="type" value={enumOf("atlasVegClass", props.veg_class_key, optionLabel(VEG_CLASS_OPTIONS, props.veg_class_key), i18n)} color={color} />
    <Row label={t("popup.atlas.vftSubclass")} value={str(props.subclass)} />
    <Row field="area" value={area} mono />
  </>;
}

/** G53 批 2／3 臺鐵平交道：25 處位置依 OSM 同名平交道推定，另註明。 */
function TraLevelCrossingPanel({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const color = optionColor(TRA_CROSSING_TYPE_OPTIONS, props.type_key);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasTraCrossingType", props.type_key, optionLabel(TRA_CROSSING_TYPE_OPTIONS, props.type_key) || str(props.crossing_type), i18n)} color={color} />
    <Row label={t("popup.atlas.tlcLine")} value={str(props.line)} />
    <Row field="county" value={placeName(str(props.county), i18n)} />
    {props.precision === "osm_name_match" ? <Row field="caution" value={t("popup.atlas.tlcOsmMatch")} /> : null}
  </>;
}

type WraCctvImages = { urls: string[]; index: number; loading: boolean; fromSnapshot: boolean };

/**
 * 點開才取影像網址：水情影像依 cameraid 從當天清單取（CCTV_SN 每天換），抓不到退回快照網址並註明；
 * 疏濬工區網址固定，但同工區多支共用座標，取清單列出同工區所有攝影機。詳見 data/wraDisasterCctv.ts。
 */
function useWraCctvImages(props: Record<string, unknown>): [WraCctvImages, (index: number) => void] {
  const dredging = props.kind === "dredging";
  const snapshot = safeWraImageUrl(props.image_url);
  const [state, setState] = useState<WraCctvImages>(() => ({
    urls: dredging && snapshot ? [snapshot] : [], index: 0, loading: true, fromSnapshot: false,
  }));
  useEffect(() => {
    let cancelled = false;
    const fallback = (): WraCctvImages => ({ urls: snapshot ? [snapshot] : [], index: 0, loading: false, fromSnapshot: !dredging && !!snapshot });
    fetchWraCctvList(dredging ? "dredging" : "disaster").then((list) => {
      if (cancelled) return;
      if (dredging) {
        const urls = dredgingSiblingImages(list, props.name);
        if (snapshot && !urls.includes(snapshot)) urls.unshift(snapshot);
        setState(urls.length ? { urls, index: Math.max(0, snapshot ? urls.indexOf(snapshot) : 0), loading: false, fromSnapshot: false } : fallback());
      } else {
        const live = resolveDisasterImage(list, props.cctv_id);
        setState(live ? { urls: [live], index: 0, loading: false, fromSnapshot: false } : fallback());
      }
    }).catch(() => { if (!cancelled) setState(fallback()); });
    return () => { cancelled = true; };
  }, [dredging, snapshot, props.name, props.cctv_id]);
  return [state, (index) => setState((s) => ({ ...s, index }))];
}

/** G53 批 2／3 水利署防災影像：即時影像只在 popup 開啟時載入；疏濬工區位置概略且多支共用座標。 */
function WraDisasterCctvBody({ props }: Props) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  const color = optionColor(WRA_CCTV_KIND_OPTIONS, props.kind);
  const [images, setIndex] = useWraCctvImages(props);
  const url = images.urls[images.index] ?? "";
  const station = str(props.station_name);
  const precision = str(props.coord_precision);
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row field="type" value={enumOf("atlasWraCctvKind", props.kind, optionLabel(WRA_CCTV_KIND_OPTIONS, props.kind), i18n)} color={color} />
    {station && station !== str(props.name) ? <Row label={t("popup.atlas.wcStation")} value={station} /> : null}
    <Row label={t("popup.atlas.wcRiver")} value={[str(props.basin), str(props.river)].filter(Boolean).join(" › ")} />
    <Row field="address" value={[str(props.county), str(props.town)].filter(Boolean).join(" ")} />
    <Row label={t("popup.atlas.wcAuthority")} value={str(props.authority)} />
    {precision === "approx_1km" || precision === "approx_10km"
      ? <Row field="caution" value={t(precision === "approx_1km" ? "popup.atlas.wcApprox1km" : "popup.atlas.wcApprox10km")} /> : null}
    {images.urls.length > 1 ? (
      <div className="fi-row" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs, padding: `${SPACING.xxs}px 0`, fontSize: FONT_SIZE.sm }}>
        <span style={{ color: theme.textMuted, marginRight: SPACING.xs }}>{t("popup.atlas.wcSameSite", { n: images.urls.length })}</span>
        {images.urls.map((_, i) => (
          <button key={i} type="button" aria-pressed={i === images.index} onClick={() => setIndex(i)} style={{
            padding: `${SPACING.xxs}px ${SPACING.sm}px`, border: `1px solid ${i === images.index ? color : theme.border}`, borderRadius: RADIUS.sm,
            background: i === images.index ? `${color}22` : "transparent", color: i === images.index ? dataTextColor(color, theme, `${color}22`) : theme.textMuted, cursor: "pointer", fontSize: FONT_SIZE.xs,
          }}>{i + 1}</button>
        ))}
      </div>
    ) : null}
    {images.loading && !url ? <Row label={t("popup.atlas.wcImage")} value={t("popup.atlas.wcLoadingList")} /> : null}
    {url ? <CctvStreamView key={url} streamUrl={url} imageUrl={url} source="wra" accentColor={color} /> : null}
    {!images.loading && !url ? <Row label={t("popup.atlas.wcImage")} value={t("popup.atlas.wcNoImage")} /> : null}
    {images.fromSnapshot ? <Row field="remarks" value={t("popup.atlas.wcSnapshotNote")} /> : null}
    <LinkRow label={t("popup.atlas.wcOfficial")} url={WRA_CCTV_OFFICIAL_URL} />
  </>;
}

/** 換點時以 key 重置（狀態只在非同步回呼裡更新）。 */
function WraDisasterCctvPanel({ props }: Props) {
  return <WraDisasterCctvBody key={`${str(props.cctv_id)}|${str(props.image_url)}`} props={props} />;
}

/** 隧道系統（2026-12-30）：同一層混官方與 OSM，來源與授權逐筆指向 */
const tunCounties: FillRow = { label: "popup.atlas.tunCounty", value: (p, i18n) => str(p.county).split("、").filter(Boolean).map((c) => placeName(c, i18n)).join(i18n.t("popup.common.listSeparator")) };
const tunEnum = (label: StaticMessageKey, domain: string, field: string): FillRow => ({ label, value: (p, i18n) => enumOf(domain, p[field], TUNNEL_CODE_LABELS[domain]?.[str(p[field])] ?? "", i18n) });
const TunnelBase = fillPanel("tunnelSystem", (p) => str(p.name), [raw("popup.atlas.tunLine", "line_name"), tunEnum("popup.atlas.tunStructure", "atlasTunnelStructure", "structure"), amount("popup.atlas.tunLength", "length_m", "m"), amount("popup.atlas.tunPublished", "published_length_m", "m"), amount("popup.atlas.tunTubes", "tubes"), tunCounties, tunEnum("popup.atlas.tunStatus", "atlasTunnelStatus", "status"), tunEnum("popup.atlas.tunNameSource", "atlasTunnelNameSource", "name_source")], { field: "category", domain: "atlasTunnelKind", options: TUNNEL_KIND_OPTIONS });
const VentBase = fillPanel("tunnelVents", (p) => str(p.name), [raw("popup.atlas.tunNear", "tunnel"), tunEnum("popup.atlas.tunRole", "atlasVentRole", "role"), amount("popup.atlas.tunDepth", "depth_m", "m", 1), amount("popup.atlas.tunDiameter", "inner_diameter_m", "m", 1), raw("popup.atlas.tunMileage", "mileage"), tunCounties, tunEnum("popup.atlas.tunConfidence", "atlasVentConfidence", "confidence")], { field: "facility", domain: "atlasVentFacility", options: TUNNEL_VENT_OPTIONS });
const TUNNEL_DATASET: Record<string, string> = { nlsc_road: "73232", nlsc_rail: "73220", nlsc_hsr: "73221", nlsc_metro: "73222", nlsc_light_rail: "73229", freeway_mileage: "95069" };
function TunnelFooter({ props }: Props) {
  const i18n = useLocale();
  const dataset = TUNNEL_DATASET[str(props.source_id)];
  const org = !dataset ? "osm" : dataset === "95069" ? "freeway" : "nlsc";
  return <SourceFooter props={{ source_org: enumLabel("atlasOrg", org, ATLAS_ORGS[org], i18n), source_url: dataset ? `https://data.gov.tw/dataset/${dataset}` : "https://www.openstreetmap.org/copyright", license: i18n.t(dataset ? "popup.environmentLayer.licenseGov" : "popup.environmentLayer.licenseOsm") }} />;
}
function TunnelSystemPanel({ props }: Props) { return <><TunnelBase props={props} /><TunnelFooter props={props} /></>; }
function TunnelVentPanel({ props }: Props) { return <><VentBase props={props} /><TunnelFooter props={props} /></>; }

/** 軌道設施（2026-12-31）：逐筆來源不同；沒有名稱的物件以分類名稱當標題 */
const optTitle = (domain: string, field: string, options: Parameters<typeof optionLabel>[0]) => (p: Record<string, unknown>, i18n: LocaleSnapshot) => str(p.name) || enumOf(domain, p[field], optionLabel(options, p[field]), i18n);
const elevRow: FillRow = { label: "popup.atlas.rfElev", value: (p, i18n) => (p.elev_min_m == null ? "" : `${fmt(p.elev_min_m, 1, "", i18n)}～${fmt(p.elev_max_m, 1, "m", i18n)}`) };
const RAIL_PANELS = {
  railStructures: fillPanel("railStructures", (p) => str(p.name) || str(p.line_name), [raw("popup.atlas.tunLine", "line_name"), tunEnum("popup.atlas.rfSystem", "atlasRailSystem", "system"), amount("popup.atlas.rfLength", "length_m", "m"), elevRow, tunEnum("popup.atlas.tunStatus", "atlasTunnelStatus", "status")], { field: "structure", domain: "atlasRailStructure", options: RAIL_STRUCTURE_OPTIONS }),
  stationExits: fillPanel("stationExits", (p) => str(p.name), [tunEnum("popup.atlas.rfSystem", "atlasExitSystem", "system"), tunEnum("popup.atlas.rfPosition", "atlasExitPosition", "position")], { field: "category", domain: "atlasStationExit", options: STATION_EXIT_OPTIONS }),
  railYards: fillPanel("railYards", optTitle("atlasRailYard", "kind", RAIL_YARD_OPTIONS), [raw("popup.atlas.rfSite", "site"), area("area_ha", "popup.atlas.unitHectares"), amount("popup.atlas.rfTrack", "track_m", "m"), amount("popup.atlas.rfLength", "length_m", "m")], { field: "kind", domain: "atlasRailYard", options: RAIL_YARD_OPTIONS }),
  railTrackPoints: fillPanel("railTrackPoints", (p, i18n) => str(p.ref) || enumOf("atlasRailPoint", p.kind, optionLabel(RAIL_POINT_OPTIONS, p.kind), i18n), [], { field: "kind", domain: "atlasRailPoint", options: RAIL_POINT_OPTIONS }),
  hsrLimitZone: fillPanel("hsrLimitZone", (_p, i18n) => i18n.t("legend.atlas.hsrLimit"), [amount("popup.atlas.rfArea", "area_km2", "km²", 1), raw("popup.atlas.rfFileDate", "file_date")]),
} as const;
type RailKey = keyof typeof RAIL_PANELS;
const RAIL_SOURCES: Record<string, { org: keyof typeof ATLAS_ORGS; dataset: string }> = { nlsc: { org: "nlsc", dataset: "73220" }, trtc: { org: "trtc", dataset: "128428" }, tymc: { org: "tymc", dataset: "128437" }, rb: { org: "railwayBureau", dataset: "96939" } };
function railPanel(key: RailKey): FC<Props> {
  const Base = RAIL_PANELS[key];
  return function RailFacilityPanel({ props }: Props) {
    const i18n = useLocale();
    const source = RAIL_SOURCES[str(props.source_id)];
    const org = source?.org ?? "osm";
    const dataset = key === "hsrLimitZone" ? "113916" : source?.dataset;
    return <><Base props={props} /><SourceFooter props={{ source_org: enumLabel("atlasOrg", org, ATLAS_ORGS[org], i18n), source_url: dataset ? `https://data.gov.tw/dataset/${dataset}` : "https://www.openstreetmap.org/copyright", license: i18n.t(dataset ? "popup.environmentLayer.licenseGov" : "popup.environmentLayer.licenseOsm") }} /></>;
  };
}

/** 逐筆來源不同的圖層：依 source_id 指到各自的資料集；表內沒有的一律是 OpenStreetMap */
type RowSource = { org: keyof typeof ATLAS_ORGS } & ({ dataset: string; url?: never } | { url: string; dataset?: never });
function sourcedPanel(Base: FC<Props>, sources: Record<string, RowSource>): FC<Props> {
  return function SourcedFeaturePanel({ props }: Props) {
    const i18n = useLocale();
    const source = sources[str(props.source_id)];
    const org = source?.org ?? "osm";
    return <><Base props={props} /><SourceFooter props={{ source_org: enumLabel("atlasOrg", org, ATLAS_ORGS[org], i18n), source_url: source ? source.url ?? `https://data.gov.tw/dataset/${source.dataset}` : "https://www.openstreetmap.org/copyright", license: i18n.t(!source ? "popup.environmentLayer.licenseOsm" : source.url ? "popup.environmentLayer.licenseUnstated" : "popup.environmentLayer.licenseGov") }} /></>;
  };
}
/** 港口設施（2026-12-31） */
const PORT_PANELS = {
  portStructures: fillPanel("portStructures", optTitle("atlasPortStructure", "kind", PORT_STRUCTURE_OPTIONS), [amount("popup.atlas.pfLength", "length_m", "m"), amount("popup.atlas.twfArea", "area_m2", "m²")], { field: "kind", domain: "atlasPortStructure", options: PORT_STRUCTURE_OPTIONS }),
  fishingPortAreas: fillPanel("fishingPortAreas", (p) => str(p.name), [place, area("area_ha", "popup.atlas.unitHectares"), raw("popup.atlas.pfPhone", "phone")], { field: "kind", domain: "atlasFishingPortArea", options: FISHING_PORT_AREA_OPTIONS }),
  wharfPoints: fillPanel("wharfPoints", optTitle("atlasWharf", "kind", WHARF_OPTIONS), [raw("popup.atlas.pfNote", "note"), amount("popup.atlas.pfBerthWater", "berths_water"), amount("popup.atlas.pfBerthLand", "berths_land")], { field: "kind", domain: "atlasWharf", options: WHARF_OPTIONS }),
  navAids: fillPanel("navAids", optTitle("atlasNavAid", "kind", NAV_AID_OPTIONS), [raw("popup.atlas.pfLight", "light"), amount("popup.atlas.pfHeight", "height_m", "m", 1), amount("popup.atlas.pfRange", "range_nm", "nmi", 1)], { field: "kind", domain: "atlasNavAid", options: NAV_AID_OPTIONS }),
  ferryRoutes: fillPanel("ferryRoutes", optTitle("atlasFerryRoute", "kind", FERRY_ROUTE_OPTIONS), [raw("popup.atlas.pfOperator", "operator"), amount("popup.atlas.pfLength", "length_km", "km", 1)], { field: "kind", domain: "atlasFerryRoute", options: FERRY_ROUTE_OPTIONS }),
} as const;
const PORT_SOURCES: Record<string, RowSource> = { fa: { org: "fa", dataset: "174140" }, nlsc: { org: "nlsc", dataset: "73228" }, mpb: { org: "mpb", dataset: "28142" }, tad: { org: "tourism", dataset: "102465" }, ntpc: { org: "countyGov", dataset: "125214" }, tpe: { org: "countyGov", dataset: "143888" } };

/** 航空設施（2026-12-31） */
const AIRF_PANELS = {
  airfieldSurfaces: fillPanel("airfieldSurfaces", optTitle("atlasAirfield", "kind", AIRFIELD_OPTIONS), [raw("popup.atlas.afAirport", "airport"), raw("popup.atlas.afRef", "ref"), amount("popup.atlas.pfLength", "length_m", "m"), area("area_ha", "popup.atlas.unitHectares")], { field: "kind", domain: "atlasAirfield", options: AIRFIELD_OPTIONS }),
  helipads: fillPanel("helipads", optTitle("atlasHelipad", "kind", HELIPAD_OPTIONS), [raw("popup.atlas.afSize", "size"), raw("popup.atlas.afGround", "ground"), raw("popup.atlas.afTypes", "types"), tunEnum("popup.atlas.afLoc", "atlasPadLoc", "loc")], { field: "kind", domain: "atlasHelipad", options: HELIPAD_OPTIONS }),
  airportPoints: fillPanel("airportPoints", optTitle("atlasAirportPoint", "kind", AIRPORT_POINT_OPTIONS), [raw("popup.atlas.afAirport", "airport"), raw("popup.atlas.afRef", "ref")], { field: "kind", domain: "atlasAirportPoint", options: AIRPORT_POINT_OPTIONS }),
} as const;
const AIRF_SOURCES: Record<string, RowSource> = { tfd: { org: "countyGov", dataset: "135118" }, ysnp: { org: "nps", dataset: "163703" }, nasc: { org: "nasc", url: "https://www.nasc.gov.tw/" }, caa: { org: "caa", url: "https://www.caa.gov.tw/" } };

/** 行人設施（2026-12-31） */
const PEDF_PANELS = {
  sidewalks: fillPanel("sidewalks", (p) => str(p.name), [place, amount("popup.atlas.pdClear", "clear_width_m", "m", 2), amount("popup.atlas.pdWidth", "width_m", "m", 2), amount("popup.atlas.pdLength", "length_m", "m"), amount("popup.atlas.pdRamps", "ramps"), raw("popup.atlas.pdSide", "side"), raw("popup.atlas.pdFrom", "from_road"), raw("popup.atlas.pdTo", "to_road")], { field: "kind", domain: "atlasSidewalk", options: SIDEWALK_OPTIONS }),
  pedestrianCrossings: fillPanel("pedestrianCrossings", optTitle("atlasCrossing", "kind", CROSSING_OPTIONS), [], { field: "kind", domain: "atlasCrossing", options: CROSSING_OPTIONS }),
  crosswalksTpe: fillPanel("crosswalksTpe", optTitle("atlasCrosswalkTpe", "kind", CROSSWALK_TPE_OPTIONS), [raw("popup.atlas.pdDate", "set_date"), amount("popup.atlas.twfArea", "area_m2", "m²")], { field: "kind", domain: "atlasCrosswalkTpe", options: CROSSWALK_TPE_OPTIONS }),
  paintedSidewalksTpe: fillPanel("paintedSidewalksTpe", (_p, i18n) => i18n.t("legend.atlas.pdPainted"), [raw("popup.atlas.pdDate", "set_date"), amount("popup.atlas.twfArea", "area_m2", "m²")]),
  footbridges: fillPanel("footbridges", optTitle("atlasFootbridge", "kind", FOOTBRIDGE_OPTIONS), [place, amount("popup.atlas.pfLength", "length_m", "m"), amount("popup.atlas.pdClear", "width_m", "m", 2), amount("popup.atlas.pdHeight", "height_m", "m", 2)], { field: "kind", domain: "atlasFootbridge", options: FOOTBRIDGE_OPTIONS }),
  curbRamps: fillPanel("curbRamps", optTitle("atlasCurbRamp", "kind", CURB_RAMP_OPTIONS), [place], { field: "kind", domain: "atlasCurbRamp", options: CURB_RAMP_OPTIONS }),
} as const;
const PEDF_SOURCES: Record<string, RowSource> = { dg58791: { org: "nlma", dataset: "58791" }, dg151593: { org: "countyGov", dataset: "151593" }, dg145867: { org: "countyGov", dataset: "145867" }, dg134909: { org: "countyGov", dataset: "134909" }, dg84493: { org: "countyGov", dataset: "84493" }, dg128907: { org: "countyGov", dataset: "128907" }, dg128939: { org: "countyGov", dataset: "128939" }, dg130226: { org: "countyGov", dataset: "130226" }, dg139103: { org: "countyGov", dataset: "139103" }, dg86541: { org: "countyGov", dataset: "86541" } };

/** 道路與其他交通設施（2026-12-31） */
const ROADF_PANELS = {
  highwayBridges: fillPanel("highwayBridges", optTitle("atlasHighwayBridge", "kind", HIGHWAY_BRIDGE_OPTIONS), [raw("popup.atlas.tunLine", "line_name"), place, amount("popup.atlas.pfLength", "length_m", "m"), raw("popup.atlas.rdUpdated", "source_ym")], { field: "kind", domain: "atlasHighwayBridge", options: HIGHWAY_BRIDGE_OPTIONS }),
  cityTrafficDevices: fillPanel("cityTrafficDevices", optTitle("atlasCityDevice", "kind", CITY_DEVICE_OPTIONS), [place, raw("popup.atlas.rdDevice", "device_id")], { field: "kind", domain: "atlasCityDevice", options: CITY_DEVICE_OPTIONS }),
  busTerminals: fillPanel("busTerminals", optTitle("atlasBusTerminal", "kind", BUS_TERMINAL_OPTIONS), [place, raw("popup.atlas.rdAddress", "address")], { field: "kind", domain: "atlasBusTerminal", options: BUS_TERMINAL_OPTIONS }),
  busLanes: fillPanel("busLanes", optTitle("atlasBusLane", "kind", BUS_LANE_OPTIONS), [amount("popup.atlas.pfLength", "length_m", "m"), raw("popup.atlas.rdLayout", "layout"), raw("popup.atlas.rdDirection", "direction"), raw("popup.atlas.rdOpened", "opened")], { field: "kind", domain: "atlasBusLane", options: BUS_LANE_OPTIONS }),
  ropeways: fillPanel("ropeways", optTitle("atlasRopeway", "kind", ROPEWAY_OPTIONS), [amount("popup.atlas.pfLength", "length_m", "m")], { field: "kind", domain: "atlasRopeway", options: ROPEWAY_OPTIONS }),
} as const;
const ROADF_SOURCES: Record<string, RowSource> = { dg73232: { org: "nlsc", dataset: "73232" }, dg135704: { org: "countyGov", dataset: "135704" }, dg135705: { org: "countyGov", dataset: "135705" }, dg135522: { org: "countyGov", dataset: "135522" }, dg121180: { org: "countyGov", dataset: "121180" }, dg139407: { org: "countyGov", dataset: "139407" }, dg139410: { org: "countyGov", dataset: "139410" }, dg84657: { org: "countyGov", dataset: "84657" }, dg84656: { org: "countyGov", dataset: "84656" }, dg166138: { org: "countyGov", dataset: "166138" }, dg166141: { org: "countyGov", dataset: "166141" }, dg53570: { org: "countyGov", dataset: "53570" }, dg59456: { org: "countyGov", dataset: "59456" }, dg173691: { org: "countyGov", dataset: "173691" } };

/** 行人設施補充（2026-12-31） */
const PEDX_PANELS = {
  curbRampDensity: fillPanel("curbRampDensity", (p, i18n) => placeName(str(p.county), i18n) + str(p.name), [amount("popup.atlas.pdPerKm", "per_km", "", 1), amount("popup.atlas.pdRamps", "ramps"), amount("popup.atlas.pdKm", "km", "km", 1)], { field: "kind", domain: "atlasRampDensity", options: RAMP_DENSITY_OPTIONS }),
  crosswalkJunctionsTnn: fillPanel("crosswalkJunctionsTnn", (p) => str(p.name), [raw("popup.field.countyDistrict", "town")]),
} as const;
const PEDX_SOURCES: Record<string, RowSource> = { dg58791: { org: "nlma", dataset: "58791" }, dg176787: { org: "countyGov", dataset: "176787" } };

type G53Key = Exclude<(typeof G53_SELF_FOOTER_KEYS)[number], "tunnelSystem" | "tunnelVents" | RailKey | keyof typeof PORT_PANELS | keyof typeof AIRF_PANELS | keyof typeof PEDF_PANELS | keyof typeof ROADF_PANELS | keyof typeof PEDX_PANELS>; // 隧道系統逐筆來源不同，用自己的 TunnelFooter
/** G53 批 1 出處（與圖例同一份機關＋data.gov.tw 資料集；土石流依圖徵種類指向溪流／集水區／影響範圍資料集）。 */
type G53Org = keyof typeof ATLAS_ORGS;
const G53_SOURCES: Record<G53Key, { org: G53Org | ((props: Record<string, unknown>) => G53Org); dataset: (props: Record<string, unknown>) => string; /** 不在 data.gov.tw 的來源頁與授權 */ url?: string; license?: StaticMessageKey }> = {
  landslideEventCatalog: { org: "swcb", dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "177455") },
  pollutionControlZones: { org: "moenv", dataset: (p) => (p.medium === "groundwater" ? "35092" : "6384") },
  // TEDS 來源是 48201、170705、152688、47244 四筆（圖例全列）；footer 只有一個連結，指 152688——其說明頁寫明全量 zip 由 air.moenv.gov.tw 提供（registry-spec）
  tedsGridEmissions: { org: "moenv", dataset: () => "152688" },
  fireworksSites: { org: "nfa", dataset: () => "7070" },
  forestAlishanRail: { org: "forestry", dataset: (p) => (Number(p.source_nid) === 38128 ? "38128" : "136446") },
  mountainMobileImprovement: { org: "moda", dataset: (p) => (Number(p.source_nid) === 173234 ? "173234" : "160533") },
  ecoLabelHotels: { org: "moenv", dataset: () => "145035" },
  namrBuoys: { org: "namr", dataset: (p) => (Number(p.source_nid) === 171315 ? "171315" : "171309") },
  towingYards: { org: "npa", dataset: () => "7319" },
  swcOutdoorClassrooms: { org: "swcb", dataset: () => "108030" },
  swcEcoCheckZones: { org: "swcb", dataset: () => "159097" },
  airportHeightSurfaces: { org: "caa", dataset: () => "35876" },
  landOfficeJurisdiction: { org: "nlsc", dataset: () => "13045" },
  npSpeciesSites: { org: "nps", dataset: () => "73252" },
  itaiwanHotspots: { org: "ndc", dataset: () => "5962" },
  // 菸害空間、空杯回收、便民據點（2026-12-01）：source_nid 即 data.gov.tw 資料集編號
  smokeFreePlaces: { org: (p) => (Number(p.source_nid) === 179014 ? "taipeiHealth" : Number(p.source_nid) === 31163 ? "hpa" : "countyGov"), dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "179014") },
  designatedSmokingAreas: { org: "taipeiHealth", dataset: () => "177504" },
  cupRecyclePoints: { org: "taipeiEpa", dataset: () => "178764" },
  laborInsuranceOffices: { org: "bli", dataset: () => "6061" },
  employmentServiceSites: { org: "wda", dataset: () => "24562" },
  taxOffices: { org: (p) => ([38110, 29219, 30106, 29248, 29006].includes(Number(p.source_nid)) ? "nta" : "countyGov"), dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "38110") },
  hakkaLivingSchools: { org: "hakka", dataset: () => "162475" },
  volcanoHazardPotential: { org: "gsmb", dataset: () => "162529" },
  nationalParkZoning: { org: "nps", dataset: () => "174421" },
  feederHostingCapacity: { org: "taipower", dataset: () => "161874" },
  trafficSignalsMultiCity: { org: "signalCities", dataset: (p) => trafficSignalDataset(p.city) },
  coastOilSensitivity: { org: "oca", dataset: () => "", url: "https://iocean.oca.gov.tw/", license: "popup.environmentLayer.licenseUnstated" },
  irrigationWaterQuality: { org: "moa", dataset: () => "", url: "https://map.moa.gov.tw/server/rest/services/FarmlandSurvey/%E7%81%8C%E6%BA%89%E6%B0%B4%E8%B3%AA/MapServer", license: "popup.environmentLayer.licenseUnstated" },
  droughtWells: { org: "wra", dataset: () => "", url: "https://gic.wra.gov.tw/", license: "popup.environmentLayer.licenseUnstated" },
  legislativeDistricts11: { org: "cec", dataset: () => "170247" },
  eastScreenlineTraffic: { org: "iotMotc", dataset: () => "167694" },
  disusedRailways: { org: "osm", dataset: () => "", url: "https://www.openstreetmap.org/copyright", license: "popup.environmentLayer.licenseOsm" },
  solarDetected: { org: "tessera", dataset: () => "", url: "https://github.com/ucam-eo/tessera", license: "popup.atlas.sdLicense" },
  pollutionPetitionHotspots: { org: "moenv", dataset: () => "6392" },
  airQualityZones: { org: "moenv", dataset: () => "6380" },
  airPollutionControlZones: { org: "moenv", dataset: () => "6379" },
  nationalParkHazardSpots: { org: "nps", dataset: (p) => (str(p.spot_id).startsWith("ym_") ? "168070" : "169663") },
  publicArtworks: { org: "moc", dataset: () => "6219" },
  indigenousReservedLand: { org: "cip", dataset: () => "33685" },
  indigenousTraditionalTerritory: { org: "cip", dataset: () => "45350" },
  coolingSpots: { org: "moenv", dataset: () => "177893" },
  hakkaSites: { org: "hakka", dataset: () => "162963" },
  lifeJacketStations: { org: "cga", dataset: () => "157575" },
  groundwaterRechargeZones: { org: "gsmb", dataset: () => "27744" },
  geologicalHeritageZones: { org: "gsmb", dataset: () => "27744" },
  sandGravelPlants: { org: "gsmb", dataset: () => "32708" },
  countyWelfarePoints: { org: "countyGov", dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "") },
  evMotorcycleCharging: { org: "countyEpa", dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "") },
  countyStreetlights: { org: "countyGov", dataset: (p) => (p.source_nid != null ? String(p.source_nid) : "") },
  vehicleInspectionOffices: { org: "thb", dataset: () => "14203" },
  iOceanFishing: { org: "oca", dataset: () => "157622" },
  iOceanSightings: { org: "oca", dataset: () => "157621" },
  vegetationForestTypes: { org: "forestry", dataset: (p) => (p.forest_type_key != null ? "57873" : "9930") },
  traLevelCrossings: { org: "tra", dataset: () => "11970" },
  wraDisasterCctv: { org: "wra", dataset: (p) => (p.kind === "dredging" ? "41567" : "36687") },
  broadcastTransmitters: { org: "ncc", dataset: (p) => (p.kind === "am" ? "6446" : p.kind === "monitoring" ? "6825" : "6445") },
  postMailboxes: { org: "chunghwaPost", dataset: () => "178399" },
  debrisFlowPotential: { org: "swcb", dataset: (p) => (p.zone_id != null || p.total_res != null ? "176526" : p.area_ha != null ? "176525" : "176524") },
  swcSpecialZones: { org: "swcb", dataset: () => "176847" },
  slopelandSwcAct: { org: "swcb", dataset: () => "178645" },
  landslideSensitiveZones: { org: "gsmb", dataset: () => "27744" },
  landUseChangeMonitoring: { org: "nlma", dataset: () => "168030" },
  motorcycleInspectionStations: { org: "moenv", dataset: () => "6352" },
  antivenomHospitals: { org: "cdc", dataset: () => "24468" },
  freewayHundredMeterStakes: { org: "freeway", dataset: () => "95016" },
  // 國道靜態批（2026-11-24）：特殊路段、路邊設備依種類指向各自資料集
  freewaySpecialSections: { org: "freeway", dataset: (p) => (p.kind === "tunnel" ? "95069" : p.kind === "climbing_lane" ? "31035" : "31038") },
  freewayRoadsideDevices: { org: "freeway", dataset: (p) => (p.kind === "vd" ? "37661" : "37667") },
  freewayRoadkill: { org: "freeway", dataset: () => "31291" },
  freewayEcoFacilities: { org: "freeway", dataset: () => "31292" },
  freewayEcoSurveyFlora: { org: "freeway", dataset: () => "31289" },
  freewayEcoSurveyFauna: { org: "freeway", dataset: () => "31285" },
};

function withG53Footer(key: G53Key, Panel: FC<Props>): FC<Props> {
  return function G53SourcedPanel({ props }: Props) {
    const i18n = useLocale();
    const { org: orgOf, dataset, url, license } = G53_SOURCES[key];
    const org = typeof orgOf === "function" ? orgOf(props) : orgOf;
    return <>
      <Panel props={props} />
      <SourceFooter props={{ source_org: enumLabel("atlasOrg", org, ATLAS_ORGS[org], i18n), source_url: url ?? `https://data.gov.tw/dataset/${dataset(props)}`, license: i18n.t(license ?? "popup.environmentLayer.licenseGov") }} />
    </>;
  };
}

export const ATLAS_PANELS: Record<AtlasLayerKey, FC<Props>> = {
  landslideEventCatalog: withG53Footer("landslideEventCatalog", LandslideEventPanel),
  wraDisasterCctv: withG53Footer("wraDisasterCctv", WraDisasterCctvPanel),
  traLevelCrossings: withG53Footer("traLevelCrossings", TraLevelCrossingPanel),
  vegetationForestTypes: withG53Footer("vegetationForestTypes", VegetationForestTypePanel),
  iOceanSightings: withG53Footer("iOceanSightings", IOceanSightingPanel),
  iOceanFishing: withG53Footer("iOceanFishing", IOceanFishingPanel),
  fireworksSites: withG53Footer("fireworksSites", FireworksSitePanel),
  forestAlishanRail: withG53Footer("forestAlishanRail", AlishanRailPanel),
  mountainMobileImprovement: withG53Footer("mountainMobileImprovement", MountainMobilePanel),
  ecoLabelHotels: withG53Footer("ecoLabelHotels", EcoLabelHotelPanel),
  namrBuoys: withG53Footer("namrBuoys", NamrBuoyPanel),
  towingYards: withG53Footer("towingYards", TowingYardPanel),
  swcOutdoorClassrooms: withG53Footer("swcOutdoorClassrooms", SwcOutdoorClassroomPanel),
  swcEcoCheckZones: withG53Footer("swcEcoCheckZones", SwcEcoCheckZonePanel),
  airportHeightSurfaces: withG53Footer("airportHeightSurfaces", AirportHeightSurfacePanel),
  landOfficeJurisdiction: withG53Footer("landOfficeJurisdiction", LandOfficeJurisdictionPanel),
  npSpeciesSites: withG53Footer("npSpeciesSites", NpSpeciesSitePanel),
  itaiwanHotspots: withG53Footer("itaiwanHotspots", ItaiwanHotspotPanel),
  smokeFreePlaces: withG53Footer("smokeFreePlaces", SmokeFreePlacePanel),
  designatedSmokingAreas: withG53Footer("designatedSmokingAreas", DesignatedSmokingAreaPanel),
  cupRecyclePoints: withG53Footer("cupRecyclePoints", CupRecyclePointPanel),
  laborInsuranceOffices: withG53Footer("laborInsuranceOffices", LaborInsuranceOfficePanel),
  employmentServiceSites: withG53Footer("employmentServiceSites", EmploymentServiceSitePanel),
  taxOffices: withG53Footer("taxOffices", TaxOfficePanel),
  hakkaLivingSchools: withG53Footer("hakkaLivingSchools", HakkaLivingSchoolPanel),
  volcanoHazardPotential: withG53Footer("volcanoHazardPotential", FILL2_PANELS.volcanoHazardPotential),
  nationalParkZoning: withG53Footer("nationalParkZoning", FILL2_PANELS.nationalParkZoning),
  feederHostingCapacity: withG53Footer("feederHostingCapacity", FILL2_PANELS.feederHostingCapacity),
  trafficSignalsMultiCity: withG53Footer("trafficSignalsMultiCity", FILL2_PANELS.trafficSignalsMultiCity),
  coastOilSensitivity: withG53Footer("coastOilSensitivity", FILL2_PANELS.coastOilSensitivity),
  irrigationWaterQuality: withG53Footer("irrigationWaterQuality", FILL2_PANELS.irrigationWaterQuality),
  droughtWells: withG53Footer("droughtWells", FILL2_PANELS.droughtWells),
  legislativeDistricts11: withG53Footer("legislativeDistricts11", FILL2_PANELS.legislativeDistricts11),
  eastScreenlineTraffic: withG53Footer("eastScreenlineTraffic", FILL2_PANELS.eastScreenlineTraffic),
  portStructures: sourcedPanel(PORT_PANELS.portStructures, PORT_SOURCES),
  fishingPortAreas: sourcedPanel(PORT_PANELS.fishingPortAreas, PORT_SOURCES),
  wharfPoints: sourcedPanel(PORT_PANELS.wharfPoints, { ...PORT_SOURCES, mpb: { org: "mpb", dataset: "126692" } }),
  navAids: sourcedPanel(PORT_PANELS.navAids, PORT_SOURCES),
  ferryRoutes: sourcedPanel(PORT_PANELS.ferryRoutes, PORT_SOURCES),
  airfieldSurfaces: sourcedPanel(AIRF_PANELS.airfieldSurfaces, AIRF_SOURCES),
  helipads: sourcedPanel(AIRF_PANELS.helipads, AIRF_SOURCES),
  airportPoints: sourcedPanel(AIRF_PANELS.airportPoints, AIRF_SOURCES),
  sidewalks: sourcedPanel(PEDF_PANELS.sidewalks, PEDF_SOURCES),
  pedestrianCrossings: sourcedPanel(PEDF_PANELS.pedestrianCrossings, PEDF_SOURCES),
  crosswalksTpe: sourcedPanel(PEDF_PANELS.crosswalksTpe, PEDF_SOURCES),
  paintedSidewalksTpe: sourcedPanel(PEDF_PANELS.paintedSidewalksTpe, PEDF_SOURCES),
  footbridges: sourcedPanel(PEDF_PANELS.footbridges, PEDF_SOURCES),
  curbRamps: sourcedPanel(PEDF_PANELS.curbRamps, PEDF_SOURCES),
  highwayBridges: sourcedPanel(ROADF_PANELS.highwayBridges, ROADF_SOURCES),
  cityTrafficDevices: sourcedPanel(ROADF_PANELS.cityTrafficDevices, ROADF_SOURCES),
  busTerminals: sourcedPanel(ROADF_PANELS.busTerminals, ROADF_SOURCES),
  busLanes: sourcedPanel(ROADF_PANELS.busLanes, ROADF_SOURCES),
  ropeways: sourcedPanel(ROADF_PANELS.ropeways, ROADF_SOURCES),
  curbRampDensity: sourcedPanel(PEDX_PANELS.curbRampDensity, PEDX_SOURCES),
  crosswalkJunctionsTnn: sourcedPanel(PEDX_PANELS.crosswalkJunctionsTnn, PEDX_SOURCES),
  railStructures: railPanel("railStructures"),
  stationExits: railPanel("stationExits"),
  railYards: railPanel("railYards"),
  railTrackPoints: railPanel("railTrackPoints"),
  hsrLimitZone: railPanel("hsrLimitZone"),
  tunnelSystem: TunnelSystemPanel,
  tunnelVents: TunnelVentPanel,
  disusedRailways: withG53Footer("disusedRailways", FILL2_PANELS.disusedRailways),
  solarDetected: withG53Footer("solarDetected", FILL_PANELS.solarDetected),
  pollutionPetitionHotspots: withG53Footer("pollutionPetitionHotspots", FILL_PANELS.pollutionPetitionHotspots),
  airQualityZones: withG53Footer("airQualityZones", FILL_PANELS.airQualityZones),
  airPollutionControlZones: withG53Footer("airPollutionControlZones", FILL_PANELS.airPollutionControlZones),
  nationalParkHazardSpots: withG53Footer("nationalParkHazardSpots", FILL_PANELS.nationalParkHazardSpots),
  publicArtworks: withG53Footer("publicArtworks", FILL_PANELS.publicArtworks),
  indigenousReservedLand: withG53Footer("indigenousReservedLand", FILL_PANELS.indigenousReservedLand),
  indigenousTraditionalTerritory: withG53Footer("indigenousTraditionalTerritory", FILL_PANELS.indigenousTraditionalTerritory),
  coolingSpots: withG53Footer("coolingSpots", FILL_PANELS.coolingSpots),
  hakkaSites: withG53Footer("hakkaSites", FILL_PANELS.hakkaSites),
  lifeJacketStations: withG53Footer("lifeJacketStations", FILL_PANELS.lifeJacketStations),
  groundwaterRechargeZones: withG53Footer("groundwaterRechargeZones", FILL_PANELS.groundwaterRechargeZones),
  geologicalHeritageZones: withG53Footer("geologicalHeritageZones", FILL_PANELS.geologicalHeritageZones),
  sandGravelPlants: withG53Footer("sandGravelPlants", SandGravelPlantPanel),
  countyWelfarePoints: withG53Footer("countyWelfarePoints", CountyWelfarePointPanel),
  evMotorcycleCharging: withG53Footer("evMotorcycleCharging", EvMotorcycleChargingPanel),
  countyStreetlights: withG53Footer("countyStreetlights", CountyStreetlightPanel),
  vehicleInspectionOffices: withG53Footer("vehicleInspectionOffices", VehicleInspectionPanel),
  pollutionControlZones: withG53Footer("pollutionControlZones", PollutionControlZonePanel),
  tedsGridEmissions: withG53Footer("tedsGridEmissions", TedsGridEmissionsPanel),
  broadcastTransmitters: withG53Footer("broadcastTransmitters", BroadcastTransmitterPanel),
  landUseChangeMonitoring: withG53Footer("landUseChangeMonitoring", LandUseChangePanel),
  debrisFlowPotential: withG53Footer("debrisFlowPotential", DebrisFlowPotentialPanel),
  slopelandSwcAct: withG53Footer("slopelandSwcAct", SlopelandSwcActPanel),
  landslideSensitiveZones: withG53Footer("landslideSensitiveZones", LandslideSensitiveZonePanel),
  swcSpecialZones: withG53Footer("swcSpecialZones", SwcSpecialZonePanel),
  freewayHundredMeterStakes: withG53Footer("freewayHundredMeterStakes", FreewayStakePanel),
  freewaySpecialSections: withG53Footer("freewaySpecialSections", FreewaySpecialSectionPanel),
  freewayRoadsideDevices: withG53Footer("freewayRoadsideDevices", FreewayRoadsideDevicePanel),
  freewayRoadkill: withG53Footer("freewayRoadkill", FreewayRoadkillPanel),
  freewayEcoFacilities: withG53Footer("freewayEcoFacilities", FreewayEcoFacilityPanel),
  freewayEcoSurveyFlora: withG53Footer("freewayEcoSurveyFlora", FreewayFloraPanel),
  freewayEcoSurveyFauna: withG53Footer("freewayEcoSurveyFauna", FreewayFaunaPanel),
  antivenomHospitals: withG53Footer("antivenomHospitals", AntivenomHospitalPanel),
  postMailboxes: withG53Footer("postMailboxes", PostMailboxPanel),
  motorcycleInspectionStations: withG53Footer("motorcycleInspectionStations", MotorcycleInspectionPanel),
  indigenousTribes: IndigenousTribePanel,
  indigenousIsolationRisk: IndigenousIsolationPanel,
  agriRuralCommunityVillages: RuralCommunityPanel,
  provincialRoadSigns: RoadSignPanel,
  provincialRoadMileposts: RoadSignPanel,
  freewayTrafficSigns: FreewaySignPanel,
  freewayInterchanges: InterchangePanel,
  freewayEcoSensitive: EcoSensitivePanel,
  provincialRoadMonitored: MonitoredPanel,
  provincialRoadEmergencyBays: EmergencyBayPanel,
  floodDisasterPointsNcdr: FloodPointPanel,
  taipeiWaterloggingHistory: WaterloggingPanel,
  swcbDisasterPhotoPoints: SwcbPhotoPanel,
  cetaceanStrandings: CetaceanPanel,
  seaTurtleStrandings: TurtlePanel,
  beachWaterQuality: BeachPanel,
  marineMicroplastics: MicroplasticsPanel,
  marinePollutionIncidents: PollutionPanel,
  namrEdnaSurveySites: EdnaPanel,
  placeNames: PlaceNamePanel,
  triangulationPoints: TriangulationPanel,
  wraFloodgatesCentral: FloodgatePanel,
  wraCentralDrainage: DrainagePanel,
  iowStructureMonitoring: IowPanel,
  wraDredgingPoints: DredgingPanel,
  wraEcologySurveySites: EcologyPanel,
  natureReserves: NatureReservePanel,
  wildlifeProtectedAreas: WildlifeProtectedPanel,
  openFishingLocations: OpenFishingPanel,
  coastalAreaExtents: CoastalAreaPanel,
  marineWildlifeAreas: MarineWildlifeAreaPanel,
  marineEcologicalMonitoringSites: MarineEcologySitePanel,
  exclusiveFisheryRightAreas: ExclusiveFisheryPanel,
  toxicChemicalFacilities: ToxicChemicalPanel,
  majorOccupationalAccidents: OccupationalAccidentPanel,
  renewablePermitsNational: RenewablePermitNationalPanel,
  importantWetlands: ImportantWetlandPanel,
  importantWetlandZones: ImportantWetlandZonePanel,
  water1944Taipei: Water1944Panel,
  waterRecreationRestrictedAreas: WaterRecreationPanel,
  batterySwapStations: BatterySwapPanel,
  artificialReefCenters: ArtificialReefPanel,
  protectedReefCenters: ProtectedReefPanel,
  setNetFishingAreas: SetNetPanel,
  ...LAND_SUBSIDENCE_PANELS,
  cultureCoinVenues: CultureCoinPanel,
  indigenousRegions: IndigenousRegionPanel,
  indigenousLanguageDialects: IndigenousDialectPanel,
  hakkaCulturalZones: HakkaZonePanel,
  tourServiceSites: TourServiceSitePanel,
  tourVisitorStats: TourVisitorStatsPanel,
  culturalHealthStations: CulturalHealthPanel,
  twcServiceOffices: TwcOfficePanel,
  twcWaterFacilities: TwcFacilityPanel,
  taisugarSugarMills: TaisugarMillPanel,
  statePropertyTenderListings: StateTenderPanel,
  atmSitesFisc: AtmSitePanel,
  financialBranchesFisc: FinancialBranchPanel,
  securitiesFuturesInstitutions: SecuritiesFuturesPanel,
  insuranceInstitutions: InsuranceInstitutionPanel,
  postOfficeFxCounters: PostOfficeFxPanel,
};

function manifestZh(key: AtlasLayerKey): string {
  return (LAYER_MANIFEST as Record<string, { name?: LayerName }>)[key]?.name?.zh ?? key;
}

/** 說明框標題列 */
export const ATLAS_HEADER_LABELS: Record<AtlasLayerKey, string> = {
  landUseChangeMonitoring: manifestZh("landUseChangeMonitoring"),
  debrisFlowPotential: manifestZh("debrisFlowPotential"),
  slopelandSwcAct: manifestZh("slopelandSwcAct"),
  landslideSensitiveZones: manifestZh("landslideSensitiveZones"),
  swcSpecialZones: manifestZh("swcSpecialZones"),
  freewayHundredMeterStakes: manifestZh("freewayHundredMeterStakes"),
  freewaySpecialSections: manifestZh("freewaySpecialSections"),
  freewayRoadsideDevices: manifestZh("freewayRoadsideDevices"),
  freewayRoadkill: manifestZh("freewayRoadkill"),
  freewayEcoFacilities: manifestZh("freewayEcoFacilities"),
  freewayEcoSurveyFlora: manifestZh("freewayEcoSurveyFlora"),
  freewayEcoSurveyFauna: manifestZh("freewayEcoSurveyFauna"),
  antivenomHospitals: manifestZh("antivenomHospitals"),
  landslideEventCatalog: manifestZh("landslideEventCatalog"),
  wraDisasterCctv: manifestZh("wraDisasterCctv"),
  traLevelCrossings: manifestZh("traLevelCrossings"),
  vegetationForestTypes: manifestZh("vegetationForestTypes"),
  iOceanSightings: manifestZh("iOceanSightings"),
  iOceanFishing: manifestZh("iOceanFishing"),
  fireworksSites: manifestZh("fireworksSites"),
  forestAlishanRail: manifestZh("forestAlishanRail"),
  mountainMobileImprovement: manifestZh("mountainMobileImprovement"),
  ecoLabelHotels: manifestZh("ecoLabelHotels"),
  namrBuoys: manifestZh("namrBuoys"),
  towingYards: manifestZh("towingYards"),
  swcOutdoorClassrooms: manifestZh("swcOutdoorClassrooms"),
  swcEcoCheckZones: manifestZh("swcEcoCheckZones"),
  airportHeightSurfaces: manifestZh("airportHeightSurfaces"),
  landOfficeJurisdiction: manifestZh("landOfficeJurisdiction"),
  npSpeciesSites: manifestZh("npSpeciesSites"),
  itaiwanHotspots: manifestZh("itaiwanHotspots"),
  smokeFreePlaces: manifestZh("smokeFreePlaces"),
  designatedSmokingAreas: manifestZh("designatedSmokingAreas"),
  cupRecyclePoints: manifestZh("cupRecyclePoints"),
  laborInsuranceOffices: manifestZh("laborInsuranceOffices"),
  employmentServiceSites: manifestZh("employmentServiceSites"),
  taxOffices: manifestZh("taxOffices"),
  hakkaLivingSchools: manifestZh("hakkaLivingSchools"),
  volcanoHazardPotential: manifestZh("volcanoHazardPotential"),
  nationalParkZoning: manifestZh("nationalParkZoning"),
  feederHostingCapacity: manifestZh("feederHostingCapacity"),
  trafficSignalsMultiCity: manifestZh("trafficSignalsMultiCity"),
  coastOilSensitivity: manifestZh("coastOilSensitivity"),
  irrigationWaterQuality: manifestZh("irrigationWaterQuality"),
  droughtWells: manifestZh("droughtWells"),
  legislativeDistricts11: manifestZh("legislativeDistricts11"),
  eastScreenlineTraffic: manifestZh("eastScreenlineTraffic"),
  disusedRailways: manifestZh("disusedRailways"),
  portStructures: manifestZh("portStructures"),
  fishingPortAreas: manifestZh("fishingPortAreas"),
  wharfPoints: manifestZh("wharfPoints"),
  navAids: manifestZh("navAids"),
  ferryRoutes: manifestZh("ferryRoutes"),
  airfieldSurfaces: manifestZh("airfieldSurfaces"),
  helipads: manifestZh("helipads"),
  airportPoints: manifestZh("airportPoints"),
  sidewalks: manifestZh("sidewalks"),
  pedestrianCrossings: manifestZh("pedestrianCrossings"),
  crosswalksTpe: manifestZh("crosswalksTpe"),
  paintedSidewalksTpe: manifestZh("paintedSidewalksTpe"),
  footbridges: manifestZh("footbridges"),
  curbRamps: manifestZh("curbRamps"),
  highwayBridges: manifestZh("highwayBridges"),
  cityTrafficDevices: manifestZh("cityTrafficDevices"),
  busTerminals: manifestZh("busTerminals"),
  busLanes: manifestZh("busLanes"),
  ropeways: manifestZh("ropeways"),
  curbRampDensity: manifestZh("curbRampDensity"),
  crosswalkJunctionsTnn: manifestZh("crosswalkJunctionsTnn"),
  railStructures: manifestZh("railStructures"),
  stationExits: manifestZh("stationExits"),
  railYards: manifestZh("railYards"),
  railTrackPoints: manifestZh("railTrackPoints"),
  hsrLimitZone: manifestZh("hsrLimitZone"),
  tunnelSystem: manifestZh("tunnelSystem"),
  tunnelVents: manifestZh("tunnelVents"),
  solarDetected: manifestZh("solarDetected"),
  pollutionPetitionHotspots: manifestZh("pollutionPetitionHotspots"),
  airQualityZones: manifestZh("airQualityZones"),
  airPollutionControlZones: manifestZh("airPollutionControlZones"),
  nationalParkHazardSpots: manifestZh("nationalParkHazardSpots"),
  publicArtworks: manifestZh("publicArtworks"),
  indigenousReservedLand: manifestZh("indigenousReservedLand"),
  indigenousTraditionalTerritory: manifestZh("indigenousTraditionalTerritory"),
  coolingSpots: manifestZh("coolingSpots"),
  hakkaSites: manifestZh("hakkaSites"),
  lifeJacketStations: manifestZh("lifeJacketStations"),
  groundwaterRechargeZones: manifestZh("groundwaterRechargeZones"),
  geologicalHeritageZones: manifestZh("geologicalHeritageZones"),
  sandGravelPlants: manifestZh("sandGravelPlants"),
  countyWelfarePoints: manifestZh("countyWelfarePoints"),
  evMotorcycleCharging: manifestZh("evMotorcycleCharging"),
  countyStreetlights: manifestZh("countyStreetlights"),
  vehicleInspectionOffices: manifestZh("vehicleInspectionOffices"),
  pollutionControlZones: manifestZh("pollutionControlZones"),
  tedsGridEmissions: manifestZh("tedsGridEmissions"),
  broadcastTransmitters: manifestZh("broadcastTransmitters"),
  postMailboxes: manifestZh("postMailboxes"),
  motorcycleInspectionStations: manifestZh("motorcycleInspectionStations"),
  indigenousTribes: "原住民族部落",
  indigenousIsolationRisk: "原鄉易成孤島地區",
  agriRuralCommunityVillages: "農村社區分類",
  provincialRoadSigns: "省道交通標誌",
  provincialRoadMileposts: "省道里程牌",
  freewayTrafficSigns: "國道交通標誌",
  freewayInterchanges: "國道交流道",
  freewayEcoSensitive: "國道生態敏感路段",
  provincialRoadMonitored: "省道防救災監控路段",
  provincialRoadEmergencyBays: "省道緊急避車彎",
  floodDisasterPointsNcdr: "淹水災點",
  taipeiWaterloggingHistory: "臺北市歷年積水",
  swcbDisasterPhotoPoints: "土砂災害照片",
  cetaceanStrandings: "鯨豚擱淺",
  seaTurtleStrandings: "海龜擱淺",
  beachWaterQuality: "海水浴場水質",
  marineMicroplastics: "海洋微塑膠調查",
  marinePollutionIncidents: "海洋污染事件",
  namrEdnaSurveySites: "環境 DNA 調查站位",
  placeNames: "臺灣地名",
  triangulationPoints: "三角點",
  wraFloodgatesCentral: "中央管水門",
  wraCentralDrainage: "中央管區域排水",
  iowStructureMonitoring: "水利結構監測站",
  wraDredgingPoints: "河川疏濬工程",
  wraEcologySurveySites: "河川生態調查站",
  // 海域保護與漁業 G08：標題借 manifest 圖層名（中文正本只寫一處；英日文走 layers.json）
  natureReserves: manifestZh("natureReserves"),
  wildlifeProtectedAreas: manifestZh("wildlifeProtectedAreas"),
  openFishingLocations: manifestZh("openFishingLocations"),
  coastalAreaExtents: manifestZh("coastalAreaExtents"),
  marineWildlifeAreas: manifestZh("marineWildlifeAreas"),
  marineEcologicalMonitoringSites: manifestZh("marineEcologicalMonitoringSites"),
  exclusiveFisheryRightAreas: manifestZh("exclusiveFisheryRightAreas"),
  toxicChemicalFacilities: manifestZh("toxicChemicalFacilities"),
  majorOccupationalAccidents: manifestZh("majorOccupationalAccidents"),
  renewablePermitsNational: manifestZh("renewablePermitsNational"),
  importantWetlands: manifestZh("importantWetlands"),
  importantWetlandZones: manifestZh("importantWetlandZones"),
  water1944Taipei: manifestZh("water1944Taipei"),
  waterRecreationRestrictedAreas: manifestZh("waterRecreationRestrictedAreas"),
  batterySwapStations: manifestZh("batterySwapStations"),
  artificialReefCenters: manifestZh("artificialReefCenters"),
  protectedReefCenters: manifestZh("protectedReefCenters"),
  setNetFishingAreas: manifestZh("setNetFishingAreas"),
  landSubsidenceStations: manifestZh("landSubsidenceStations"),
  landSubsidenceCumulative: manifestZh("landSubsidenceCumulative"),
  landSubsidenceRate: manifestZh("landSubsidenceRate"),
  seawallZones: manifestZh("seawallZones"),
  cultureCoinVenues: manifestZh("cultureCoinVenues"),
  indigenousRegions: manifestZh("indigenousRegions"),
  indigenousLanguageDialects: manifestZh("indigenousLanguageDialects"),
  hakkaCulturalZones: manifestZh("hakkaCulturalZones"),
  tourServiceSites: manifestZh("tourServiceSites"),
  tourVisitorStats: manifestZh("tourVisitorStats"),
  culturalHealthStations: manifestZh("culturalHealthStations"),
  twcServiceOffices: manifestZh("twcServiceOffices"),
  twcWaterFacilities: manifestZh("twcWaterFacilities"),
  taisugarSugarMills: manifestZh("taisugarSugarMills"),
  statePropertyTenderListings: manifestZh("statePropertyTenderListings"),
  atmSitesFisc: manifestZh("atmSitesFisc"),
  financialBranchesFisc: manifestZh("financialBranchesFisc"),
  securitiesFuturesInstitutions: manifestZh("securitiesFuturesInstitutions"),
  insuranceInstitutions: manifestZh("insuranceInstitutions"),
  postOfficeFxCounters: manifestZh("postOfficeFxCounters"),
};
