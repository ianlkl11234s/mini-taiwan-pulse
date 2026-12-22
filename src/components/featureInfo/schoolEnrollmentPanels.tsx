import { FONT_SIZE } from "../../styles/designTokens";
import { PopupDetails, Row, SourceFooter, Title } from "./shared";
import { LIGHT_FEATURE, useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";
import { placeName, placeTown } from "../../i18n/placeText";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import { SCHOOL_ENROLLMENT_SOURCE, SCHOOL_ENROLLMENT_UNLOCATED, SCHOOL_LEVEL_OPTIONS, SCHOOL_YEARS, schoolYearAt } from "../../data/schoolEnrollmentTypes";
import { LEARNING_SITES_SOURCE, learningKindColor } from "../../data/learningSitesTypes";

import type { MessageKey } from "../../i18n/keys";
const ZERO_KEYS: Record<string, MessageKey> = {
  became_branch: "popup.education.enrZero_became_branch", restructured_or_recoded: "popup.education.enrZero_restructured_or_recoded",
  stopped_enrolling: "popup.education.enrZero_stopped_enrolling", zero_with_classes: "popup.education.enrZero_zero_with_classes",
};
const CHG_KEYS: Record<string, MessageKey> = {
  not_comparable: "popup.education.enrChg_not_comparable", no_base: "popup.education.enrChg_no_base", base_zero: "popup.education.enrChg_baseNil",
};
const REMOTE_KEYS: Record<string, MessageKey> = { 偏遠: "popup.education.enrRemote_remote", 特偏: "popup.education.enrRemote_special", 極偏: "popup.education.enrRemote_extreme" };
const IB_KEYS: readonly MessageKey[] = ["legend.civic.schoolEnrIb0", "legend.civic.schoolEnrIb1", "legend.civic.schoolEnrIb2", "legend.civic.schoolEnrIb3", "legend.civic.schoolEnrIb4"];
const COORD_KEYS: Record<string, MessageKey> = {
  mingle_113_same_code_other_level: "popup.education.enrCoord_mingle_113_same_code_other_level", mingle_113_other_code: "popup.education.enrCoord_mingle_113_other_code",
  mingle_113_host_school_point: "popup.education.enrCoord_mingle_113_host_school_point", campus_polygon_point_on_surface: "popup.education.enrCoord_campus_polygon_point_on_surface",
  manual_fill: "popup.education.enrCoord_manual_fill",
};
const PRECISION_KEYS: Record<string, MessageKey> = {
  address_door: "popup.education.lsPrecision_address_door", address_door_town_inferred: "popup.education.lsPrecision_address_door_town_inferred",
  address_interpolated: "popup.education.lsPrecision_address_interpolated", fill_door: "popup.education.lsPrecision_fill_door",
  fill_interpolated: "popup.education.lsPrecision_fill_interpolated", fill_venue: "popup.education.lsPrecision_fill_venue",
  school_name_match: "popup.education.lsPrecision_school_name_match", source_coordinates: "popup.education.lsPrecision_source_coordinates",
};

type Props = { props: Record<string, unknown> };
const str = (v: unknown): string => (v == null || v === "" || v === "null" ? "" : String(v));
/** 數字欄：缺鍵或非數字回 null（不當 0）。 */
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const isTrue = (v: unknown) => v === true || v === "true";

/** 學校學生數資訊卡：先放學生數與十年增減，其餘收合；缺值不當 0。 */
export function SchoolEnrollmentPanel({ props }: Props) {
  const i18n = useLocale();
  const { t: tr, formatNumber } = i18n;
  const theme = useFeatureTheme();
  const isDark = theme !== LIGHT_FEATURE;
  const overlay = useKeyOverlayParams("eduSchoolEnrollment");
  const selectedYear = schoolYearAt(overlay.schoolEnrollmentYearIdx) ?? SCHOOL_YEARS[0];
  const levelCode = str(props.level);
  const level = SCHOOL_LEVEL_OPTIONS.find((option) => option.value === levelCode);
  const color = level?.color[isDark ? "dark" : "light"] ?? "#94a3b8";
  const n114 = num(props.n114);
  const nSelected = num(props[`n${selectedYear}`]);
  const zeroKind = str(props.zero_kind);
  const status = str(props.chg_status);
  const abs = num(props.chg_abs);
  const pct = num(props.chg_pct);
  const county = str(props.county);
  const townRaw = str(props.town);
  const town = townRaw.startsWith(county) ? townRaw.slice(county.length) : townRaw;
  // 原住民占比級距跟學年選單（地圖顏色與圖例讀 ib{學年}），不固定 114
  const ibCode = num(props[`ib${selectedYear}`]);
  const remote = str(props.remote_class);
  const coord = str(props.coord_source);
  const small = { fontSize: FONT_SIZE.xs, color: theme.textDim, marginTop: 4, lineHeight: 1.4 } as const;
  const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
  const enrolText = n114 === null ? "" : n114 === 0 && ZERO_KEYS[zeroKind]
    ? tr("popup.education.enrZero", { reason: tr(ZERO_KEYS[zeroKind]!) }) : tr("popup.education.enrPeople", { n: formatNumber(n114) });
  const changeText = status === "ok" && abs !== null && pct !== null ? tr("popup.education.enrChange", { abs: `${sign(abs)}${formatNumber(Math.abs(abs))}`, pct: `${sign(pct)}${formatNumber(Math.abs(pct))}` })
    : CHG_KEYS[status] ? tr(CHG_KEYS[status]!) : "";
  return <>
    <Title color={color}>{str(props.name)}</Title>
    <Row label={tr("popup.education.enrNow")} value={enrolText} mono />
    <Row label={tr("popup.education.enrChangeLabel")} value={changeText} mono />
    {isTrue(props.low_base) && status === "ok" && <div style={small}>{tr("popup.education.enrLowBase")}</div>}
    {levelCode === "senior" && <div style={small}>{tr("popup.education.enrSeniorNoChange")}</div>}
    {selectedYear !== 114 && <Row label={tr("popup.education.enrYear", { year: selectedYear + 1911, roc: selectedYear })} value={nSelected === null ? tr("popup.education.enrNoRow") : tr("popup.education.enrPeople", { n: formatNumber(nSelected) })} mono />}
    <Row label={tr("popup.education.enrPlace")} value={`${placeName(county, i18n)} ${placeTown(county, town, i18n)}`.trim()} />
    <PopupDetails summary={tr("popup.education.enrMore")}>
      <Row label={tr("popup.education.schoolSystem")} value={level ? enumLabel("schoolLevel", level.value, level.label, i18n) : str(props.level_zh)} />
      <Row label={tr("popup.education.enrCode")} value={str(props.code)} mono />
      {REMOTE_KEYS[remote] && <Row label={tr("popup.education.remoteArea")} value={tr(REMOTE_KEYS[remote]!)} />}
      {levelCode !== "senior" && <Row label={selectedYear === 114 ? tr("popup.education.enrIndigenous") : tr("popup.education.enrIndigenousYear", { year: selectedYear + 1911, roc: selectedYear })} value={ibCode !== null && IB_KEYS[ibCode] ? tr(IB_KEYS[ibCode]!) : tr("legend.civic.schoolEnrIb0")} />}
      {COORD_KEYS[coord] && <div style={small}>{tr(COORD_KEYS[coord]!)}</div>}
      <div style={small}>{tr("popup.education.enrUnlocated", { n: SCHOOL_ENROLLMENT_UNLOCATED })}</div>
      <div style={small}>{tr("popup.education.enrNote")}</div>
    </PopupDetails>
    <SourceFooter props={SCHOOL_ENROLLMENT_SOURCE} />
  </>;
}

/** 終身學習據點資訊卡：社大先放所數與據點列數；樂齡、新住民沒有數字欄。 */
export function LearningSitePanel({ props }: Props) {
  const i18n = useLocale();
  const { t: tr } = i18n;
  const theme = useFeatureTheme();
  const isDark = theme !== LIGHT_FEATURE;
  const kind = str(props.kind);
  const color = learningKindColor(kind, isDark);
  const isCollege = kind === "community_college_site";
  const colleges = num(props.n_colleges);
  const rows = num(props.site_rows);
  const county = str(props.county);
  const precision = str(props.precision);
  const venueSchool = str(props.venue_is_school);
  const small = { fontSize: FONT_SIZE.xs, color: theme.textDim, marginTop: 4, lineHeight: 1.4 } as const;
  return <>
    <Title color={color}>{str(props.name)}</Title>
    {isCollege && <Row label={tr("popup.education.lsColleges")} value={colleges === null ? "" : tr("popup.education.lsCount", { n: colleges })} mono />}
    {isCollege && rows !== null && rows > 1 && <Row label={tr("popup.education.lsRows")} value={tr("popup.education.lsUnits", { n: rows })} mono />}
    <Row label={tr("popup.education.lsKind")} value={enumLabel("learningKind", kind, str(props.kind_label), i18n)} />
    <Row label={tr("popup.education.enrPlace")} value={`${placeName(county, i18n)} ${placeTown(county, str(props.town), i18n)}`.trim()} />
    <Row label={tr("popup.education.lsAddress")} value={str(props.address)} />
    {isCollege && str(props.colleges) !== str(props.name) && <Row label={tr("popup.education.lsCollegeNames")} value={str(props.colleges)} />}
    {isCollege && <Row label={tr("popup.education.lsVenue")} value={str(props.venue_names)} />}
    {isCollege && <Row label={tr("popup.education.lsVenueSchool")} value={venueSchool.startsWith("是") ? tr("popup.education.lsYes") : venueSchool ? tr("popup.education.lsNotStated") : ""} />}
    {kind === "elder_center" && <Row label={tr("popup.education.lsOperator")} value={str(props.operator)} />}
    <Row label={tr("popup.education.lsPhone")} value={str(props.phone)} mono />
    <div style={small}>{tr(isCollege ? "popup.education.lsScopeCollege" : "popup.education.lsScopeCenter")}</div>
    {PRECISION_KEYS[precision] && <div style={small}>{tr("popup.education.lsPrecision", { precision: tr(PRECISION_KEYS[precision]!) })}</div>}
    <SourceFooter props={LEARNING_SITES_SOURCE} />
  </>;
}
