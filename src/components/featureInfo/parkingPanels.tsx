import { RADIUS, FONT_SIZE } from "../../styles/designTokens";
import {
  parkingAvailabilityColor, SOURCE_CATEGORY_META,
} from "../../data/parkingLoader";
import { Row } from "./shared";
import { dataTextColor, useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";

const num = (v: unknown): number | null => (v == null || v === "" ? null : Number(v));

interface SpaceRow { code: number; total: number | null; available: number | null; }

/**
 * space_types 兩種 schema 正規化：
 *   路邊 segments：[{type, total, available, occupancy}]
 *   場外 lots：    [{SpaceType, NumberOfSpaces, AvailableSpaces}]
 */
function parseSpaceTypes(raw: unknown): SpaceRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((s) => {
    const o = s as Record<string, unknown>;
    const code = Number(o.type ?? o.SpaceType ?? 0);
    const total = o.total ?? o.NumberOfSpaces;
    const available = o.available ?? o.AvailableSpaces;
    return {
      code,
      total: total == null ? null : Number(total),
      available: available == null ? null : Number(available),
    };
  });
}

type FormatNumber = (n: number) => string;
function fmt(v: number | null | undefined, formatNumber: FormatNumber): string {
  return v == null || v < 0 ? "—" : formatNumber(v);
}
function ratePct(rate: number | null): string {
  return rate == null ? "" : `${Math.round(rate * 100)}%`;
}

function SpaceTypeRows({ rows }: { rows: SpaceRow[] }) {
  const { t, formatNumber } = useLocale();
  if (rows.length === 0) return null;
  const spaceLabel = (code: number): string =>
    code === 1 ? t("popup.parking.spaceCar")
    : code === 2 ? t("popup.parking.spaceMotorcycle")
    : code === 3 ? t("popup.parking.spaceDisabled")
    : t("popup.parking.spaceOther", { code });
  return (
    <>
      {rows.map((r, i) => (
        <Row key={i} label={spaceLabel(r.code)} value={t("popup.parking.spaceRow", { available: fmt(r.available, formatNumber), total: fmt(r.total, formatNumber) })} />
      ))}
    </>
  );
}

function Note({ children }: { children: string }) {
  const theme = useFeatureTheme();
  return (
    <div style={{ fontSize: FONT_SIZE.xs, color: dataTextColor("rgba(255,180,80,0.75)", theme), marginTop: 6, lineHeight: 1.4 }}>
      {children}
    </div>
  );
}

/** 總數、剩餘、空位率與說明（路邊、場外共用）；數字先經 normalizeParkingCounts，來源的錯誤值不當正常值顯示 */
function CountRows({ props, totalLabel, noRealtime, color }: { props: Record<string, unknown>; totalLabel: string; noRealtime: string; color: string }) {
  const { t, formatNumber } = useLocale();
  const total = num(props.total_spaces);
  const available = num(props.available_spaces);
  const rate = num(props.availability_rate);
  const issue = props.count_issue;
  return (
    <>
      <Row label={totalLabel} value={total == null ? t("popup.parking.notProvided") : formatNumber(total)} />
      {issue === "negative" ? <Row label={t("popup.parking.available")} value={t("popup.parking.invalidValue")} />
        : available != null && <Row label={t("popup.parking.available")} value={formatNumber(available)} color={rate == null ? undefined : color} />}
      {rate != null && <Row label={t("popup.parking.availabilityRate")} value={ratePct(rate)} color={color} />}
      {issue === "overCapacity" ? <Note>{t("popup.parking.overCapacity")}</Note>
        : issue == null && rate == null && <Note>{total == null ? t("popup.parking.totalUnknown") : noRealtime}</Note>}
    </>
  );
}

/** 路邊停車 popup — 三市都可能有空位率；來源有些時段整批不給（台北尤其在假日），缺值只說這個時間沒有 */
export function ParkingOnstreetPanel({ props }: { props: Record<string, unknown> }) {
  const theme = useFeatureTheme();
  const { t } = useLocale();
  const title = String(props.segment_name || props.segment_id || t("popup.parking.onstreetFallback"));
  const color = parkingAvailabilityColor(num(props.availability_rate));
  const spaceRows = parseSpaceTypes(props.space_types);

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <div style={{ width: 10, height: 10, borderRadius: RADIUS.full, background: color, flexShrink: 0 }} />
        <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: theme.textStrong, letterSpacing: 0.5 }}>{title}</div>
      </div>
      <Row field="type" value={t("popup.parking.onstreetType")} />
      <CountRows props={props} totalLabel={t("popup.parking.totalSpaces")} noRealtime={t("popup.parking.onstreetNoRealtime")} color={color} />
      <SpaceTypeRows rows={spaceRows} />
    </>
  );
}

/** 場外停車場 popup — 空位率 + 容量 + 類型 / 地址 / 充電 */
export function ParkingOffstreetPanel({ props }: { props: Record<string, unknown> }) {
  const theme = useFeatureTheme();
  const i18n = useLocale();
  const { t } = i18n;
  const title = String(props.car_park_name || props.car_park_uid || t("popup.parking.lotFallback"));
  const color = parkingAvailabilityColor(num(props.availability_rate));
  const cat = String(props.source_category ?? "");
  const catLabel = enumLabel("parkingSourceCategory", cat, SOURCE_CATEGORY_META[cat]?.label ?? cat, i18n);
  const subCat = String(props.sub_category ?? "");
  const address = String(props.address ?? "");
  const carParkType = String(props.car_park_type ?? "");
  const ev = props.ev_charging === true;
  const spaceRows = parseSpaceTypes(props.space_types);

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <div style={{ width: 10, height: 10, borderRadius: RADIUS.full, background: color, flexShrink: 0 }} />
        <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: theme.textStrong, letterSpacing: 0.5 }}>{title}</div>
      </div>
      <Row field="classification" value={subCat && subCat !== catLabel ? t("popup.parking.categoryWithSub", { category: catLabel, sub: subCat }) : catLabel} />
      <CountRows props={props} totalLabel={t("popup.parking.totalLotSpaces")} noRealtime={t("popup.parking.noRealtime")} color={color} />
      <SpaceTypeRows rows={spaceRows} />
      {carParkType && <Row label={t("popup.parking.lotType")} value={carParkType} />}
      {ev && <Row label={t("popup.parking.charging")} value={t("popup.parking.evCharging")} color="#22c55e" />}
      {address && <Row field="address" value={address} />}
    </>
  );
}
