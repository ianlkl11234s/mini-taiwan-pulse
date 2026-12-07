/**
 * 30 天地圖挑戰 Day 15 Inside Out 說明框（三層共用一份內容，標題色依圖層）。
 * 標題「{縣市}{鄉鎮}一帶」；列兩種百分位、象限白話名、是否核心、是否接觸帶、到最近另一種核心的距離。
 * 未涵蓋格（森林側缺資料）：森林百分位顯示未涵蓋、森林核心不顯示，改列白話原因（不出現英文代碼）；
 * 人類活動強度在全部範圍格排名、每格都有值，照常顯示；接觸帶與距離仍照實顯示。
 */
import { useLocale } from "../../state/localeStore";
import { placeName, placeTown } from "../../i18n/placeText";
import {
  MAPCHALLENGE_DAY15_LOW_SWATCH, MAPCHALLENGE_DAY15_QUADRANT_COLOR, MAPCHALLENGE_DAY15_UNKNOWN_REASONS, mapchallengeDay15Quadrant, mapchallengeDay15Ramp,
  type MapchallengeDay15Metric, type MapchallengeDay15UnknownReason,
} from "../../data/mapchallengeDay15Types";
import { MAPCHALLENGE_DAY15_QUADRANT_KEYS } from "../legend/mapchallengeDay15Legends";
import { Row, SourceFooter, Title } from "./shared";
import { LIGHT_FEATURE, useFeatureTheme } from "./featureTheme";

type Props = { props: Record<string, unknown> };
type Layer = MapchallengeDay15Metric | "quadrant";

const str = (v: unknown) => (typeof v === "string" && v && v !== "null" ? v : "");
/** 缺屬性回 null（未涵蓋），不可變成 0 */
const numOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

const REASON_KEYS: Record<MapchallengeDay15UnknownReason, `popup.mapchallenge.day15.reason.${MapchallengeDay15UnknownReason}`> = {
  water: "popup.mapchallenge.day15.reason.water",
  neutral: "popup.mapchallenge.day15.reason.neutral",
  ambiguous: "popup.mapchallenge.day15.reason.ambiguous",
};

function MapchallengeDay15Panel({ props, layer }: Props & { layer: Layer }) {
  const i18n = useLocale();
  const { t } = i18n;
  const isDark = useFeatureTheme() !== LIGHT_FEATURE;
  const county = str(props.county);
  const town = str(props.town);
  const place = [placeName(county, i18n), town ? placeTown(county, town, i18n) : ""].filter(Boolean).join(i18n.active === "zh-TW" ? "" : " ");
  const q = str(props.q);
  const unknown = q === "unknown";
  const hp = numOrNull(props.hp);
  const ep = numOrNull(props.ep);
  const hk = numOrNull(props.hk);
  const ek = numOrNull(props.ek);
  const humanCore = numOrNull(props.hc) === 1;
  const ecoCore = !unknown && numOrNull(props.ec) === 1;
  const contact = numOrNull(props.ct) === 1;
  const dh = numOrNull(props.dh);
  const de = numOrNull(props.de);
  const quadrant = mapchallengeDay15Quadrant(q);

  const levelColor = (metric: MapchallengeDay15Metric, k: number | null) => (k === null ? MAPCHALLENGE_DAY15_LOW_SWATCH : mapchallengeDay15Ramp(metric, isDark)[k - 1] ?? MAPCHALLENGE_DAY15_LOW_SWATCH);
  const titleColor = layer === "human" ? levelColor("human", hk)
    : layer === "eco" ? levelColor("eco", ek)
      : quadrant?.value === "low" ? MAPCHALLENGE_DAY15_LOW_SWATCH : quadrant?.color ?? MAPCHALLENGE_DAY15_QUADRANT_COLOR;
  const pct = (v: number | null) => (v === null ? t("popup.mapchallenge.day15.uncovered") : t("popup.mapchallenge.day15.pctValue", { pct: (v * 100).toFixed(1) }));
  const km = (v: number | null) => (v === null ? "" : t("popup.mapchallenge.day15.kmValue", { km: v.toFixed(1) }));
  const reason = str(props.ur) as MapchallengeDay15UnknownReason;
  const yesNo = (b: boolean) => t(b ? "popup.mapchallenge.day15.yes" : "popup.mapchallenge.day15.no");

  return <div>
    <Title color={titleColor}>{t("popup.mapchallenge.title", { place })}</Title>
    <Row label={t("popup.mapchallenge.day15.human")} value={pct(hp)} mono />
    <Row label={t("popup.mapchallenge.day15.eco")} value={pct(ep)} mono />
    {unknown
      ? <Row label={t("popup.mapchallenge.day15.quadrant")} value={t("popup.mapchallenge.day15.uncovered")} />
      : quadrant && <Row label={t("popup.mapchallenge.day15.quadrant")} value={t(MAPCHALLENGE_DAY15_QUADRANT_KEYS[quadrant.value])} color={quadrant.value === "low" ? MAPCHALLENGE_DAY15_LOW_SWATCH : quadrant.color} />}
    {unknown && MAPCHALLENGE_DAY15_UNKNOWN_REASONS.includes(reason) && <Row label={t("popup.mapchallenge.day15.reason")} value={t(REASON_KEYS[reason])} />}
    <Row label={t("popup.mapchallenge.day15.humanCore")} value={yesNo(humanCore)} />
    {!unknown && <Row label={t("popup.mapchallenge.day15.ecoCore")} value={yesNo(ecoCore)} />}
    <Row label={t("popup.mapchallenge.day15.contact")} value={yesNo(contact)} />
    {!humanCore && <Row label={t("popup.mapchallenge.day15.distHuman")} value={km(dh)} mono />}
    {!ecoCore && <Row label={t("popup.mapchallenge.day15.distEco")} value={km(de)} mono />}
    <SourceFooter props={{ source: t("legend.mapchallenge.day15.source") }} />
  </div>;
}

export function MapchallengeDay15HumanPanel({ props }: Props) {
  return <MapchallengeDay15Panel props={props} layer="human" />;
}

export function MapchallengeDay15EcoPanel({ props }: Props) {
  return <MapchallengeDay15Panel props={props} layer="eco" />;
}

export function MapchallengeDay15QuadrantPanel({ props }: Props) {
  return <MapchallengeDay15Panel props={props} layer="quadrant" />;
}
