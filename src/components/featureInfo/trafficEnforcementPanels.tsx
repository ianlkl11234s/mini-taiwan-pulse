import { FONT_SIZE } from "../../styles/designTokens";
import { Row, SourceFooter, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import {
  HOTSPOT_COLOR, HOTSPOT_PERIOD, HOTSPOT_SAME_COORD_NOTE_AT, HOTSPOT_SOURCE,
  TAOYUAN_REPORT_CLASSES, TAOYUAN_REPORT_SOURCE, TAOYUAN_REPORT_YEARS,
} from "../../data/trafficEnforcementTypes";

type Props = { props: Record<string, unknown> };
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (v == null || v === "" ? "" : String(v));

/** 桃園檢舉格：數字先、遮蔽說明在後。遮蔽（<5 件或地點過度集中）顯示「未公布」，不是 0。 */
export function TwTaoyuanReportGridPanel({ props }: Props) {
  const { t: tr, formatNumber } = useLocale();
  const t = useFeatureTheme();
  const small = { fontSize: FONT_SIZE.xs, color: t.textDim, marginTop: 4, lineHeight: 1.4 } as const;
  const latest = [...TAOYUAN_REPORT_YEARS].reverse().find((y) => num(props[`reports_${y}`]) != null);
  const latestValue = latest == null ? null : num(props[`reports_${latest}`]);
  const color = latestValue == null ? "#94a3b8" : [...TAOYUAN_REPORT_CLASSES].reverse().find((c) => latestValue >= c.min)?.color ?? TAOYUAN_REPORT_CLASSES[0].color;
  return <>
    <Title color={color}>{tr("popup.policeJustice.twReportTitle")}</Title>
    {TAOYUAN_REPORT_YEARS.map((year) => {
      const total = num(props[`reports_${year}`]);
      const parking = num(props[`parking_${year}`]);
      const non = num(props[`non_parking_${year}`]);
      const value = total == null ? tr("popup.policeJustice.twReportMasked")
        : parking != null && non != null ? tr("popup.policeJustice.twReportSplit", { total: formatNumber(total), parking: formatNumber(parking), other: formatNumber(non) })
        : tr("popup.policeJustice.twReportTotalOnly", { total: formatNumber(total) });
      return <Row key={year} label={String(year)} value={value} mono />;
    })}
    <div style={small}>{tr("popup.policeJustice.twReportNote")}</div>
    <SourceFooter props={TAOYUAN_REPORT_SOURCE} />
  </>;
}

/** 事故路口群聚：只寫「事故件數多」。同座標占比 ≥ 0.5 加註位置可能是預設點。 */
export function TwAccidentHotspotsPanel({ props }: Props) {
  const { t: tr, formatNumber } = useLocale();
  const t = useFeatureTheme();
  const small = { fontSize: FONT_SIZE.xs, color: t.textDim, marginTop: 4, lineHeight: 1.4 } as const;
  const year = num(props.year) === 2026 ? 2026 : 2025;
  const cases = num(props.cases);
  const deaths = num(props.deaths);
  const injuries = num(props.injuries);
  const pedestrian = num(props.pedestrian_cases);
  const share = num(props.same_coord_share);
  return <>
    <Title color={HOTSPOT_COLOR}>{str(props.location) || tr("popup.policeJustice.twHotspotTitle")}</Title>
    <Row label={tr("popup.policeJustice.twHotspotCases")} value={cases == null ? "" : formatNumber(cases)} mono />
    <Row label={tr("popup.policeJustice.twHotspotDeaths")} value={deaths == null ? "" : formatNumber(deaths)} mono />
    <Row label={tr("popup.policeJustice.twHotspotInjuries")} value={injuries == null ? "" : formatNumber(injuries)} mono />
    <Row label={tr("popup.policeJustice.twHotspotPedestrian")} value={pedestrian == null ? "" : formatNumber(pedestrian)} mono />
    <Row label={tr("popup.policeJustice.twHotspotPeriod")} value={HOTSPOT_PERIOD[year]} />
    <Row label={tr("popup.policeJustice.twHotspotUnit")} value={str(props.police_unit)} />
    {share != null && share >= HOTSPOT_SAME_COORD_NOTE_AT && <div style={small}>{tr("popup.policeJustice.twHotspotSameCoord")}</div>}
    <div style={small}>{tr("popup.policeJustice.twHotspotNote")}</div>
    <SourceFooter props={HOTSPOT_SOURCE} />
  </>;
}
