/**
 * 國道車速回放（FWY-1）說明框：點一段門架對（或車流量模式的門架圓）。
 * 數字跟著時間軸走（節流訂閱 timeStore＋當日資料 store），先放數字；推算說明與線形限制收合在「說明」。
 * 缺值（255／65535）不當 0：車速缺就寫「沒有車速」，推算時間不顯示。
 */
import { useSyncExternalStore } from "react";
import { useLocale } from "../../state/localeStore";
import { timeStore } from "../../state/timeStore";
import { zonedSecondsOfDay } from "../../lib/zonedTime";
import { oneOfParam, paramStr, useLayerParams } from "../../layers/layerParamsAccess";
import { freewayGantrySnapshot, subscribeFreewayGantry } from "../../data/freewayGantryReplayStore";
import {
  FREEWAY_GANTRY_REPLAY_KEY, FREEWAY_GANTRY_VEHICLES, FREEWAY_GANTRY_VOLUME_COLOR, SLOT_SECONDS,
  type FreewayGantryVehicle,
  estimatedMinutes, readGantryVolume, readPairVolume, readSpeed, speedColor,
} from "../../data/freewayGantryReplayTypes";
import { PopupDetails, Row, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { FONT_SIZE } from "../../styles/designTokens";

/** i18n key 寫成字面值（localeParity 靠字面值判斷 key 有沒有人用） */
const VT_KEYS = {
  all: "popup.freewayGantry.vt.all", "31": "popup.freewayGantry.vt.31", "32": "popup.freewayGantry.vt.32",
  "41": "popup.freewayGantry.vt.41", "42": "popup.freewayGantry.vt.42", "5": "popup.freewayGantry.vt.5",
} as const satisfies Record<FreewayGantryVehicle, string>;

const subscribeSlot = (cb: () => void) => timeStore.subscribeThrottled(500, cb);
const getSlot = () => Math.floor(zonedSecondsOfDay(timeStore.getTime() * 1000) / SLOT_SECONDS);

function slotLabel(date: string, slot: number): string {
  const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return `${date.slice(5).replace("-", "/")} ${hm(slot * 5)}–${hm(slot * 5 + 5)}`;
}

export function FreewayGantryReplayPanel({ props }: { props: Record<string, unknown> }) {
  const theme = useFeatureTheme();
  const { t, locale } = useLocale();
  const snap = useSyncExternalStore(subscribeFreewayGantry, freewayGantrySnapshot, freewayGantrySnapshot);
  const slot = useSyncExternalStore(subscribeSlot, getSlot, getSlot);
  const K = FREEWAY_GANTRY_REPLAY_KEY;
  const vehicle = oneOfParam(paramStr(useLayerParams(K), K, "freewayGantryReplayVehicle"), FREEWAY_GANTRY_VEHICLES, "all");
  const day = snap.day && snap.status.state === "ready" && snap.status.date === snap.day.date ? snap.day : null;
  const v = day ? Math.max(0, day.vehicles.indexOf(vehicle)) : 0;
  const s = day ? Math.max(0, Math.min(day.slots - 1, slot)) : 0;
  const dir = props.dir === "N" || props.dir === "S" ? t(props.dir === "N" ? "popup.freewayGantry.direction.N" : "popup.freewayGantry.direction.S") : "";
  const road = typeof props.road === "string" ? props.road : "";
  const fmt = (n: number, digits = 0) => n.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits });

  const time = day && <>
    <Row label={t("popup.freewayGantry.slot")} value={`${slotLabel(day.date, s)}${day.provisional ? `（${t("popup.freewayGantry.provisional")}）` : ""}`} mono />
    <Row label={t("popup.freewayGantry.vehicle")} value={t(VT_KEYS[vehicle])} />
  </>;

  // ── 門架（車流量模式的圓）──
  if (typeof props.gantry === "string") {
    const g = day?.gantryIndex.get(props.gantry);
    const vol = day && g !== undefined ? readGantryVolume(day, g, v, s) : null;
    // from_ic＝上游交流道、to_ic＝行車方向的下一個（北上 0.5K：基隆→基隆端）
    const ic = [props.from_ic, props.to_ic].every((x) => typeof x === "string") ? `${String(props.from_ic)}→${String(props.to_ic)}` : "";
    return <div>
      <Title color={FREEWAY_GANTRY_VOLUME_COLOR}>{`${road} ${dir} ${t("popup.freewayGantry.gantry")}`.trim()}</Title>
      {!day && <Row label={t("popup.freewayGantry.gantryVolume")} value={t("popup.freewayGantry.noDay")} />}
      {day && <Row label={t("popup.freewayGantry.gantryVolume")} value={vol == null ? "—" : t("popup.freewayGantry.volumeValue", { n: fmt(vol) })} mono />}
      {time}
      {ic && <Row label={t("popup.freewayGantry.section")} value={ic} />}
      {typeof props.km === "number" && <Row label={t("popup.freewayGantry.km")} value={`${fmt(props.km, 1)} km`} mono />}
    </div>;
  }

  // ── 門架對（一段國道）──
  const pairId = typeof props.pair === "string" ? props.pair : "";
  const p = day?.pairIndex.get(pairId);
  const speed = day && p !== undefined ? readSpeed(day, p, v, s) : null;
  const vol = day && p !== undefined ? readPairVolume(day, p, v, s) : null;
  const lengthM = typeof props.length_m === "number" ? props.length_m : null;
  const minutes = estimatedMinutes(lengthM, speed);
  const section = [props.from_section, props.to_section].filter((x): x is string => typeof x === "string" && x !== "");
  const sectionText = section.length === 2 && section[0] !== section[1] ? `${section[0]} ～ ${section[1]}` : section[0] ?? "";
  return <div>
    <Title color={speedColor(speed)}>{`${road} ${dir}`.trim() || t("popup.freewayGantry.section")}</Title>
    {!day && <Row label={t("popup.freewayGantry.speed")} value={t("popup.freewayGantry.noDay")} />}
    {day && p === undefined && <Row label={t("popup.freewayGantry.speed")} value={t("popup.freewayGantry.notInDay")} />}
    {day && p !== undefined && <>
      <Row label={t("popup.freewayGantry.speed")} value={speed == null ? t("popup.freewayGantry.noSpeed") : `${fmt(speed)} km/h`} color={speed == null ? undefined : speedColor(speed)} mono={speed != null} />
      <Row label={t("popup.freewayGantry.volume")} value={vol == null ? "—" : t("popup.freewayGantry.volumeValue", { n: fmt(vol) })} mono />
      {minutes != null && <Row label={t("popup.freewayGantry.travel")} value={t("popup.freewayGantry.travelValue", { m: fmt(minutes, 1) })} mono />}
    </>}
    {time}
    {sectionText && <Row label={t("popup.freewayGantry.section")} value={sectionText} />}
    {lengthM != null && <Row label={t("popup.freewayGantry.length")} value={`${fmt(lengthM / 1000, 1)} km`} mono />}
    <PopupDetails summary={t("popup.freewayGantry.more")}>
      <div style={{ fontSize: FONT_SIZE.sm, color: theme.textDim, lineHeight: 1.4 }}>
        <div>{t("popup.freewayGantry.travelNote")}</div>
        {props.quality === "check" && <div style={{ marginTop: 4 }}>{t("popup.freewayGantry.checkNote")}</div>}
        {props.kind === "cross" && <div style={{ marginTop: 4 }}>{t("popup.freewayGantry.crossNote")}</div>}
      </div>
    </PopupDetails>
  </div>;
}
