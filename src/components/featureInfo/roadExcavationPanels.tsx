// 道路挖掘施工 popup（許可型）。欄位明列，不迭代 properties：白名單以外的欄位一律不顯示（尤其不組任何人名、電話）。
import { Row, SourceFooter, Title } from "./shared";
import { useLocale } from "../../state/localeStore";
import { useFeatureTheme } from "./featureTheme";
import { FONT_SIZE } from "../../styles/designTokens";
import type { MessageKey } from "../../i18n/keys";
import {
  PIPE_GROUP_KEY,
  SRC_ORG_KEY,
  STATUS_KEY,
  approvedRange,
  excavationTitle,
  formatTaipeiMinute,
  isExcavationSrc,
  isExcavationStatus,
  isPipeGroupId,
  pipeGroupColor,
  sizeParts,
} from "../../data/roadExcavationTypes";
import { placeName } from "../../i18n/placeText";

const str = (v: unknown): string => (v == null || v === "null" || v === "undefined" ? "" : String(v).trim());

export function RoadExcavationPanel({ props }: { props: Record<string, unknown> }) {
  const i18n = useLocale();
  const { t } = i18n;
  const theme = useFeatureTheme();
  // 資料色兩主題共用（featureTheme 只管中性 chrome）：取暗色版類別色，與地圖暗底版同色
  const isDark = true;

  const group = isPipeGroupId(props.pipe_group) ? props.pipe_group : "unknown";
  const color = pipeGroupColor(group, isDark);
  const title = excavationTitle(props) || t("popup.roadExcavation.title");
  const status = isExcavationStatus(props.status) ? t(STATUS_KEY[props.status] as MessageKey) : "";
  // 管線類別：有來源原文（pipe_raw）就顯示原文，沒有才顯示歸併後的類別名
  const pipe = str(props.pipe_raw) || t(PIPE_GROUP_KEY[group] as MessageKey);
  const approved = approvedRange(props);
  const pastEnd = str(props.past_end) === "Y";
  const size = sizeParts(props);
  const src = isExcavationSrc(props.src) ? props.src : null;
  const org = src ? t(SRC_ORG_KEY[src] as MessageKey) : "";
  const dataTime = formatTaipeiMinute(props.t0);
  const county = str(props.county);
  const district = str(props.district);
  const place = county || district ? placeName(`${county}${district}`, i18n) : "";

  const sizeText = size
    ? [
        size.length !== undefined ? t("popup.roadExcavation.length", { value: size.length }) : "",
        size.width !== undefined ? t("popup.roadExcavation.width", { value: size.width }) : "",
        size.area !== undefined ? t("popup.roadExcavation.area", { value: size.area }) : size.areaText ?? "",
      ].filter(Boolean).join(" · ")
    : "";

  return (
    <>
      <Title color={color}>{title}</Title>
      <Row label={t("popup.roadExcavation.status")} value={status} />
      <Row label={t("popup.roadExcavation.pipe")} value={pipe} color={color} />
      <Row label={t("popup.roadExcavation.purpose")} value={str(props.purpose) || str(props.work_item)} />
      <Row label={t("popup.roadExcavation.applicant")} value={str(props.applicant)} />
      <Row label={t("popup.roadExcavation.contractor")} value={str(props.contractor)} />
      {approved && <Row label={t("popup.roadExcavation.approved")} value={approved} mono />}
      {approved && pastEnd && (
        <div style={{ margin: "2px 0 2px 0", fontSize: FONT_SIZE.xs, color: theme.warn }}>{t("popup.roadExcavation.pastEnd")}</div>
      )}
      <Row label={t("popup.roadExcavation.hours")} value={str(props.hours)} />
      <Row label={t("popup.roadExcavation.size")} value={sizeText} mono />
      <Row label={t("popup.roadExcavation.permitNo")} value={str(props.permit_no)} mono />
      <Row field="location" value={place} />
      <Row label={t("popup.roadExcavation.dataTime")} value={dataTime ?? ""} mono />
      <SourceFooter props={{ source_org: org }} />
    </>
  );
}
