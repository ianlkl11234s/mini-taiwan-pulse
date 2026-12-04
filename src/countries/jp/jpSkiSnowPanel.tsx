// 日本雪場「現在雪況」popup 區塊與圖例（資料與判斷見 jpSkiSnowData.ts）。
// 卡片先放數字：網格級距、最近測站、現在／平年、平年比、觀測時間；算法與限制預設收合。缺值一律「—」，不當 0。
import { useSyncExternalStore, type FC } from "react";
import { PopupDetails, Row } from "../../components/featureInfo/shared";
import { useFeatureTheme } from "../../components/featureInfo/featureTheme";
import { LegendNote, LegendRow, LegendTitle, SwatchDot } from "../../components/legend/legendKit";
import { useLocale } from "../../state/localeStore";
import { FONT_SIZE, FONT_WEIGHT } from "../../styles/designTokens";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import { l3 } from "../../data/skiLayerShared";
import {
  getJpSkiSnowState, snowLevel, snowLevelLabel, snowRatio, subscribeJpSkiSnow, SNOW_LEVEL_COLORS, SNOW_NO_DATA_COLOR,
  type JpSkiSnowState, type SnowRatioKind,
} from "./jpSkiSnowData";

export const useJpSkiSnow = (): JpSkiSnowState => useSyncExternalStore(subscribeJpSkiSnow, getJpSkiSnowState, getJpSkiSnowState);

const T = {
  title: l3("現在雪況", "Current snow", "現在の雪況"),
  gridNote: l3("約 5 km 網格推估", "≈5 km grid estimate", "約 5 km 格子の推定"),
  grid: l3("網格積雪", "Grid snow", "格子の積雪"),
  station: l3("最近測站", "Nearest station", "最寄り観測所"),
  now: l3("積雪", "Snow depth", "積雪"),
  ratio: l3("平年比", "vs normal", "平年比"),
  obs: l3("觀測", "Observed", "観測"),
  unavailable: l3("雪況資料尚未提供", "Snow data not available yet", "雪況データはまだありません"),
  loading: l3("雪況載入中", "Loading snow data", "雪況を読み込み中"),
  offSeason: l3("季外（雪況只在 10–5 月提供）", "Off season (snow data runs Oct–May)", "シーズン外（雪況は 10〜5 月のみ）"),
  noResort: l3("這處雪場沒有雪況資料", "No snow data for this ski area", "このスキー場の雪況データはありません"),
  noStation: l3("30 km 內無積雪觀測站", "No snow station within 30 km", "30 km 以内に積雪観測所なし"),
  early: l3("季初，平年積雪還很少", "Early season: the normal snow depth is still small", "シーズン初め、平年の積雪はまだ少ない"),
  higher: l3("雪場較高", "ski area higher", "スキー場が高い"),
  lower: l3("雪場較低", "ski area lower", "スキー場が低い"),
  same: l3("與雪場同高", "same elevation", "スキー場と同じ高さ"),
  detail: l3("算法與限制", "How it works", "算出方法と注意"),
  detail1: l3("網格積雪是氣象廳解析積雪深（約 5 km 網格）的級距，不是雪場實測。", "Grid snow is the JMA analysed snow-depth class (≈5 km cells), not a measurement at the resort.", "格子の積雪は気象庁の解析積雪深（約 5 km）の階級で、スキー場での実測ではありません。"),
  detail2: l3("測站多在谷地，與雪場海拔不同，積雪可能差很多；距離與海拔差僅供參考。沒有積雪計的站不當 0。", "Stations are often in valleys; depth can differ a lot from the resort. Distance and elevation difference are for reference. Stations without a snow gauge are not treated as 0.", "観測所は谷沿いが多く、スキー場とは積雪が大きく異なることがあります。距離と標高差は参考値。積雪計のない観測所は 0 として扱いません。"),
  detail3: l3("平年值 ≥10 cm 才標偏多／接近／偏少（<70% 偏少、70–130% 接近、>130% 偏多）；平年值較小時比值不穩，只列數字。", "The ratio label needs a normal ≥10 cm (<70% low, 70–130% near normal, >130% high); with a smaller normal the ratio is unstable, so only numbers are shown.", "平年値が 10 cm 以上のときだけ多い／平年並み／少ないを表示（<70% 少ない、70〜130% 平年並み、>130% 多い）。"),
  source: l3("資料：気象庁（解析積雪深、最新の気象データ）；資料時間", "Source: JMA (snow-depth analysis, latest observations); data time", "出典：気象庁（解析積雪深・最新の気象データ）。データ時刻"),
  grid2: l3("網格", "grid", "格子"),
  obs2: l3("測站", "station", "観測所"),
} as const;
const RATIO_LABEL: Record<Exclude<SnowRatioKind, "early" | "none">, L3> = {
  low: l3("偏少", "below normal", "平年より少ない"),
  normal: l3("接近平年", "near normal", "平年並み"),
  high: l3("偏多", "above normal", "平年より多い"),
};

const jst = (iso: unknown): string => (typeof iso === "string" && iso.length >= 16 ? `${iso.slice(0, 10)} ${iso.slice(11, 16)} JST` : "—");
const cmText = (v: number | null | undefined) => (v == null ? "—" : `${v} cm`);

export const JpSkiSnowSection: FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const { locale } = useLocale();
  const t = useFeatureTheme();
  const state = useJpSkiSnow();
  const L = (x: L3) => pickL3(x, locale);
  const id = String(props.osm_id ?? "");
  const head = (
    <div style={{ marginTop: 8, paddingTop: 6, borderTop: `1px solid ${t.borderSoft}`, display: "flex", alignItems: "baseline", gap: 6 }}>
      <span style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: t.textStrong }}>{L(T.title)}</span>
      <span style={{ fontSize: FONT_SIZE.xs, color: t.textDim }}>{L(T.gridNote)}</span>
    </div>
  );
  const gray = (text: L3) => <div style={{ padding: "3px 0", fontSize: FONT_SIZE.sm, color: t.textDim }}>{L(text)}</div>;
  if (state.kind !== "ok") return <>{head}{gray(state.kind === "loading" || state.kind === "idle" ? T.loading : T.unavailable)}</>;
  const { data } = state;
  const r = data.resorts[id];
  if (data.status === "off_season") return <>{head}{gray(T.offSeason)}</>;
  if (!r) return <>{head}{gray(T.noResort)}</>;
  const lv = snowLevel(r);
  const st = r.st != null ? data.stations?.[r.st] : undefined;
  const cm = st?.cm ?? null;
  const norm = st?.norm_cm ?? null;
  const ratio = snowRatio(cm, norm, st?.ratio_pct);
  const dz = r.dz_m;
  const dzText = dz == null ? "" : dz > 0 ? `${L(T.higher)} ${dz} m` : dz < 0 ? `${L(T.lower)} ${-dz} m` : L(T.same);
  return <>
    {head}
    <Row label={L(T.grid)} value={lv == null ? "—" : snowLevelLabel(data, lv)} color={lv == null ? undefined : lv === 0 ? t.textMuted : SNOW_LEVEL_COLORS[lv]} />
    {st ? <>
      <Row label={L(T.station)} value={[st.name ?? "—", r.d_km != null ? `${r.d_km} km` : "", dzText].filter(Boolean).join(" · ")} />
      <Row label={L(T.now)} value={locale === "ja" ? `現在 ${cmText(cm)}／平年 ${cmText(norm)}` : locale === "en" ? `Now ${cmText(cm)} / normal ${cmText(norm)}` : `現在 ${cmText(cm)}／平年 ${cmText(norm)}`} />
      {ratio.kind === "early" ? <Row label={L(T.ratio)} value={L(T.early)} />
        : ratio.kind !== "none" ? <Row label={L(T.ratio)} value={`${ratio.pct}%（${L(RATIO_LABEL[ratio.kind])}）`} /> : null}
      <Row label={L(T.obs)} value={jst(data.station_obs_time_jst)} />
    </> : <Row label={L(T.station)} value={L(T.noStation)} />}
    <PopupDetails summary={L(T.detail)}>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, lineHeight: 1.45 }}>
        <div>{L(T.detail1)}</div>
        <div>{L(T.detail2)}</div>
        <div>{L(T.detail3)}</div>
        <div>{L(T.source)}：{L(T.grid2)} {jst(data.grid_valid_time_jst)}／{L(T.obs2)} {jst(data.station_obs_time_jst)}</div>
      </div>
    </PopupDetails>
  </>;
};

/** 「依現在雪況上色」開啟時的圖例（取代類別圖例）。 */
export function JpSkiSnowLegend({ title }: { title: string }) {
  const { locale } = useLocale();
  const state = useJpSkiSnow();
  const L = (x: L3) => pickL3(x, locale);
  const data = state.kind === "ok" ? state.data : null;
  const levels = [7, 6, 5, 4, 3, 2, 1, 0];
  return <div>
    <LegendTitle zh={`${title}（${L(l3("依現在雪況", "by current snow", "現在の雪況"))}）`} />
    {data && data.status === "ok" ? levels.map((lv) => (
      <LegendRow key={lv} swatch={<SwatchDot color={SNOW_LEVEL_COLORS[lv]!} />}>{snowLevelLabel(data, lv)}</LegendRow>
    )) : null}
    <LegendRow swatch={<SwatchDot color="transparent" opacity={1} stroke={SNOW_NO_DATA_COLOR} strokeWidth={1.5} />}>
      {L(l3("無資料／季外（不是 0）", "No data / off season (not zero)", "データなし／シーズン外（0 ではない）"))}
    </LegendRow>
    <LegendNote>{L(T.gridNote)}：{L(l3("氣象廳解析積雪深的級距，不是雪場實測", "JMA snow-depth analysis class, not a measurement at the resort", "気象庁の解析積雪深の階級で、スキー場での実測ではない"))}</LegendNote>
    {data?.status === "ok" ? <LegendNote>{L(T.grid2)} {jst(data.grid_valid_time_jst)}</LegendNote> : null}
    {state.kind === "unavailable" ? <LegendNote>{L(T.unavailable)}</LegendNote> : null}
    {data?.status === "off_season" ? <LegendNote>{L(T.offSeason)}</LegendNote> : null}
  </div>;
}
