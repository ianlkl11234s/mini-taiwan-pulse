// 學校學生數、終身學習據點圖例（spec §5.32：標題、期別、單位、色階、缺值短標籤、涵蓋短句常駐；口徑與限制收在「說明 ›」）。
import { useLocale } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { enumLabel } from "../../i18n/dataText";
import { localizeLayerName } from "../../i18n/layerText";
import { LegendNote, LegendNotesDisclosure, LegendRow, LegendSizeRow, LegendTitle, SwatchDot, useLegendTheme } from "./legendKit";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import {
  SCHOOL_CHANGE_CLASSES, SCHOOL_ENROLLMENT_POINTS, SCHOOL_ENROLLMENT_UNLOCATED, SCHOOL_INDIGENOUS_CLASSES, SCHOOL_LEVEL_OPTIONS, SCHOOL_SIZE_CLASSES,
  SCHOOL_YEARS, schoolChangeColors, schoolIndigenousColors, schoolLegendRadius, schoolModeAt, schoolNeutral, schoolYearAt,
} from "../../data/schoolEnrollmentTypes";
import { LEARNING_KIND_OPTIONS, LEARNING_SITES_LOCATED, LEARNING_SITES_TOTAL, LEARNING_SITES_UNLOCATED } from "../../data/learningSitesTypes";
import { selectedMultiSelectValues } from "../../data/multiSelectMapbox";

const IB_LEGEND_KEYS = ["legend.civic.schoolEnrIb1", "legend.civic.schoolEnrIb2", "legend.civic.schoolEnrIb3", "legend.civic.schoolEnrIb4"] as const;

export function SchoolEnrollmentLegend() {
  const i18n = useLocale();
  const t = useLegendTheme();
  const params = useKeyOverlayParams("eduSchoolEnrollment");
  const mode = schoolModeAt(params.schoolEnrollmentModeIdx) ?? "enrolment";
  const year = schoolYearAt(params.schoolEnrollmentYearIdx) ?? SCHOOL_YEARS[0];
  const scale = params.schoolEnrollmentScale ?? 1;
  const levels = params.schoolEnrollmentLevelMask === undefined ? ["elementary"] : selectedMultiSelectValues(params.schoolEnrollmentLevelMask, SCHOOL_LEVEL_OPTIONS.map((o) => o.value));
  const neutral = schoolNeutral(t.isDark);
  const theme = t.isDark ? "dark" : "light";
  const period = mode === "change" ? i18n.t("legend.civic.schoolEnrPeriodChange") : i18n.t(mode === "indigenous" ? "legend.civic.schoolEnrPeriodIndigenous" : "legend.civic.schoolEnrPeriodYear", { year: year + 1911, roc: year });
  return <div>
    <LegendTitle zh={localizeLayerName("eduSchoolEnrollment", LAYER_MANIFEST.eduSchoolEnrollment.name, i18n).primary} en="School Enrolment" />
    <LegendNote>{period}</LegendNote>
    {mode === "enrolment" && (
      <>
        {SCHOOL_LEVEL_OPTIONS.filter((o) => levels.includes(o.value)).map((option) => (
          <LegendRow key={option.value} swatch={<SwatchDot color={option.color[theme]} />}>{enumLabel("schoolLevel", option.value, option.label, i18n)}</LegendRow>
        ))}
        <LegendSizeRow title={i18n.t("legend.civic.schoolEnrUnit")} items={SCHOOL_SIZE_CLASSES.map((n) => ({ r: schoolLegendRadius(n, scale), label: i18n.formatNumber(n) }))} fill={neutral} />
      </>
    )}
    {mode === "change" && (
      <>
        {SCHOOL_CHANGE_CLASSES.map((c, i) => <LegendRow key={c.label} swatch={<SwatchDot color={schoolChangeColors(t.isDark)[i]!} />}>{c.label}</LegendRow>)}
        <LegendRow swatch={<SwatchDot color="rgba(0,0,0,0)" stroke={neutral} strokeWidth={1.5} opacity={1} />}>{i18n.t("legend.civic.schoolEnrNotComparable")}</LegendRow>
      </>
    )}
    {mode === "indigenous" && (
      <>
        {SCHOOL_INDIGENOUS_CLASSES.map((c, i) => <LegendRow key={c.code} swatch={<SwatchDot color={schoolIndigenousColors(t.isDark)[i]!} />}>{i18n.t(IB_LEGEND_KEYS[c.code - 1]!)}</LegendRow>)}
        <LegendRow swatch={<SwatchDot color="rgba(0,0,0,0)" stroke={neutral} strokeWidth={1.5} opacity={1} />}>{i18n.t("legend.civic.schoolEnrIb0")}</LegendRow>
      </>
    )}
    <LegendNote>{i18n.t("legend.civic.schoolEnrCoverage", { points: i18n.formatNumber(SCHOOL_ENROLLMENT_POINTS), unlocated: SCHOOL_ENROLLMENT_UNLOCATED })}</LegendNote>
    <LegendNotesDisclosure resetKey="eduSchoolEnrollment">
      <LegendNote>{i18n.t("legend.civic.schoolEnrNoteYear")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.schoolEnrNoteMissing")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.schoolEnrNoteUnlocated", { n: SCHOOL_ENROLLMENT_UNLOCATED })}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.schoolEnrNoteLevels")}</LegendNote>
      {mode === "change" && <LegendNote>{i18n.t("legend.civic.schoolEnrNoteChange")}</LegendNote>}
      {mode === "indigenous" && <LegendNote>{i18n.t("legend.civic.schoolEnrNoteIndigenous")}</LegendNote>}
    </LegendNotesDisclosure>
  </div>;
}

export function LearningSitesLegend() {
  const i18n = useLocale();
  const t = useLegendTheme();
  const theme = t.isDark ? "dark" : "light";
  return <div>
    <LegendTitle zh={localizeLayerName("learningSites", LAYER_MANIFEST.learningSites.name, i18n).primary} en="Lifelong Learning Sites" />
    <LegendNote>{i18n.t("legend.civic.learningPeriod")}</LegendNote>
    {LEARNING_KIND_OPTIONS.map((option) => (
      <LegendRow key={option.value} swatch={<SwatchDot color={option.color[theme]} />}>{enumLabel("learningKind", option.value, option.label, i18n)}</LegendRow>
    ))}
    <LegendNote>{i18n.t("legend.civic.learningCoverage", { located: i18n.formatNumber(LEARNING_SITES_LOCATED), total: i18n.formatNumber(LEARNING_SITES_TOTAL) })}</LegendNote>
    <LegendNotesDisclosure resetKey="learningSites">
      <LegendNote>{i18n.t("legend.civic.learningNoteScope")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.learningNoteCollege")}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.learningNoteUnlocated", { n: LEARNING_SITES_UNLOCATED })}</LegendNote>
      <LegendNote>{i18n.t("legend.civic.learningNotePrecision")}</LegendNote>
    </LegendNotesDisclosure>
  </div>;
}
