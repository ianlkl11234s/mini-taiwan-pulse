// 日本雪況歷史兩層（2026-12-04，30 天挑戰 Day 1）：氣象廳測站逐冬最深積雪（C2）、1 km 平年值網格最深積雪（C1，僅展示）。
// 規格與表達式在 jpSnowHistorySpecs.ts（不含 React）；本檔放 manifest、host、圖例、popup、點擊與來源。
import type { FC } from "react";
import type { AnyLayer } from "mapbox-gl";
import { CalendarRange, Grid3x3 } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { pickL3, type L3 } from "../../data/intlLayerShared";
import { l3 } from "../../data/skiLayerShared";
import { PopupDetails, Row, SourceFooter, Title } from "../../components/featureInfo/shared";
import { useFeatureTheme } from "../../components/featureInfo/featureTheme";
import { LegendNote, LegendRestrictions, LegendRow, LegendTitle, SwatchDot, SwatchSquare } from "../../components/legend/legendKit";
import { useLocale } from "../../state/localeStore";
import { FONT_SIZE } from "../../styles/designTokens";
import { gbAllOf, useGbPmtilesLayers, type LayerBuild, type SourceSpec } from "../../hooks/intlPmtilesLayers";
import { setPaint } from "../../hooks/intlPhSpecLayers";
import { pointStrokePaint } from "../../map/mapStyleScale";
import { hookFillOpacity, hookFillPaint } from "../../map/lineFillSpec";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import {
  JP_SNOW_BANDS, JP_SNOW_MISSING_COLOR, JP_SNOW_NORMALS_FIELDS, JP_SNOW_NORMALS_FILE, JP_SNOW_NORMALS_MAXZOOM, JP_SNOW_NORMALS_OPACITY,
  JP_SNOW_NORMALS_SOURCE_LAYER, JP_SNOW_NO_SNOW_COLOR, JP_SNOW_SEASON_MAX, JP_SNOW_STATION_FILE, JP_SNOW_STATION_MODES, JP_SNOW_STATION_OPACITY,
  JP_SNOW_STATION_SOURCE_LAYER, jpSeasonLabel, jpSnowNormalsColor, jpSnowNormalsFilter, jpSnowStationExprs,
} from "./jpSnowHistorySpecs";

export const JP_SNOW_HISTORY_KEYS = ["jpSnowStationSeasonal", "jpSnowNormals1km"] as const;
export type JpSnowHistoryKey = (typeof JP_SNOW_HISTORY_KEYS)[number];

const STATION_COLOR = "#3b82f6";
const NORMALS_COLOR = "#7c3aed";
const STATION_LAYER_ID = "jp-snow-station-circle";
const NORMALS_LAYER_ID = "jp-snow-normals-fill";
const STATION_SOURCE: SourceSpec = {
  id: "jp-snow-station", file: JP_SNOW_STATION_FILE, minzoom: 0, maxzoom: 12,
  attribution: "出典：気象庁ホームページ（過去の気象データ）を加工して作成", loading: "日本測站逐冬最深積雪載入中",
};
// 配方 tippecanoe -Z3 -z10：source 寫 10、圖層不設 maxzoom，z11+ overzoom 而不是整層消失（同人口網格）
const NORMALS_SOURCE: SourceSpec = {
  id: "jp-snow-normals", file: JP_SNOW_NORMALS_FILE, minzoom: 3, maxzoom: JP_SNOW_NORMALS_MAXZOOM,
  attribution: "出典：国土数値情報（平年値メッシュ G02-22、非商用）を加工して作成", loading: "日本 1 km 平年值積雪載入中",
};

export const JP_SNOW_HISTORY_MANIFEST = {
  jpSnowStationSeasonal: {
    key: "jpSnowStationSeasonal",
    country: "JP", section: { theme: "環境氣候", group: "積雪" },
    ...layerName({ zh: "測站逐冬最深積雪", alt: "観測所別 冬の最深積雪" }),
    expandable: true,
    color: STATION_COLOR,
    icon: CalendarRange,
    upstream: {
      status: "catalog_missing", datasets: [],
      processing: "氣象廳 etrn「年ごとの値」（AMeDAS 237 站＋有人員站 99 站，寒候年 1879/80–2025/26）＋2025/26 月表補算 → PMTiles z0–12，每站一點、每冬一個 s<結束年> 欄位；analytics pipelines/climate/jp_snow_history/",
      note: "出典：気象庁ホームページ（過去の気象データ）を加工して作成（公共データ利用規約 1.0）；`]` 資料不足與缺測不畫成 0，`--` 現象なし＝無積雪另列",
    },
    dataClass: "D",
    source: { kind: "custom", note: `useGbPmtilesLayers 自建 mapbox-pmtiles source；source-layer=${JP_SNOW_STATION_SOURCE_LAYER}`, staticAssets: [`./world/${JP_SNOW_STATION_FILE}`] },
    legend: "jpSnowStationSeasonal",
    popup: "jpSnowStationSeasonal",
    params: { count: 4, kinds: ["select", "slider", "slider", "slider"] },
    description: "日本氣象廳 336 個積雪觀測站每個冬季的最深積雪（1879/80–2025/26），可選冬季、歷年紀錄最大或最近 30 季平均",
    topics: ["日本", "積雪", "最深積雪", "氣象", "AMeDAS", "歷史", "滑雪"],
  } satisfies LayerManifestEntry,
  jpSnowNormals1km: {
    key: "jpSnowNormals1km",
    country: "JP", section: { theme: "環境氣候", group: "積雪" },
    ...layerName({ zh: "最深積雪平年值（1 km）", alt: "最深積雪 平年値メッシュ" }),
    expandable: true,
    color: NORMALS_COLOR,
    icon: Grid3x3,
    upstream: {
      status: "catalog_missing", datasets: [],
      processing: "国土数値情報 G02-22（氣象廳メッシュ平年値 2020，1991–2020）最深積雪 12／1／2／3 月與年 → 面 PMTiles z3–10，271,238 格（>0）；缺值 999999 不畫；analytics pipelines/climate/jp_snow_history/",
      note: "国土数値情報（平年値メッシュ）：非商用。DISPLAY_ONLY（不入分析倉庫）。約北緯 34.7 度以南（四國全域、紀伊半島、九州等）原始資料未提供，未涵蓋，不是沒有雪",
    },
    dataClass: "D",
    source: { kind: "custom", note: `useGbPmtilesLayers 自建 mapbox-pmtiles source；source-layer=${JP_SNOW_NORMALS_SOURCE_LAYER}，minzoom=3 maxzoom=10`, staticAssets: [`./world/${JP_SNOW_NORMALS_FILE}`] },
    legend: "jpSnowNormals1km",
    popup: "jpSnowNormals1km",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "日本 1 km 網格最深積雪平年值（1991–2020；年、12–3 月）；非商用、僅展示",
    topics: ["日本", "積雪", "最深積雪", "平年值", "網格", "滑雪", "DISPLAY_ONLY"],
  } satisfies LayerManifestEntry,
} as const;

const JMA_ORG = l3("気象庁（過去の気象データ）", "Japan Meteorological Agency (past weather data)", "気象庁（過去の気象データ）");
const KSJ_ORG = l3("国土交通省 国土数値情報（平年値メッシュ G02-22；原典＝気象庁メッシュ平年値 2020）", "MLIT National Land Numerical Information (normals mesh G02-22; original: JMA mesh normals 2020)", "国土交通省 国土数値情報（平年値メッシュ G02-22、原典＝気象庁メッシュ平年値2020）");
const st = (t: L3) => ({ "zh-TW": t.zh, en: t.en, ja: t.ja });
export const JP_SNOW_HISTORY_SOURCE_INFO: Record<JpSnowHistoryKey, LayerSourceInfo> = {
  jpSnowStationSeasonal: {
    org: st(JMA_ORG), license: st(l3("公共データ利用規約（第1.0版）", "Public Data License 1.0", "公共データ利用規約（第1.0版）")),
    url: "https://www.data.jma.go.jp/stats/etrn/index.php", asOf: "2026-12-04",
    attribution: [st(l3("出典：気象庁ホームページ（過去の気象データ 年ごとの値）を加工して作成。寒候年（8/1–7/31）、2025/26 は月表から算出", "Source: JMA website (past weather data, annual values), processed. Cold season = Aug 1–Jul 31; 2025/26 is derived from monthly tables", "出典：気象庁ホームページ（過去の気象データ 年ごとの値）を加工して作成。寒候年（8/1〜7/31）、2025/26 は月表から算出"))],
    from: "legend",
  },
  jpSnowNormals1km: {
    org: st(KSJ_ORG), license: st(l3("国土数値情報（平年値メッシュ）：非商用", "National Land Numerical Information (normals mesh): non-commercial", "国土数値情報（平年値メッシュ）：非商用")),
    url: "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-G02-2022.html", asOf: "1991–2020 平年值",
    attribution: [st(l3("出典：国土交通省 国土数値情報（平年値メッシュデータ G02-22）を加工して作成。非商用・僅展示（不進分析倉庫）。約北緯 34.7 度以南（四國全域、紀伊半島、九州、近畿南部等）原始資料未提供；未涵蓋，不是沒有雪", "Source: MLIT National Land Numerical Information (normals mesh G02-22), processed. Non-commercial; display only (not in the analysis warehouse). The source has no data south of about 34.7°N (all of Shikoku, Kii Peninsula, Kyushu, southern Kinki); not covered, not “no snow”", "出典：国土交通省 国土数値情報（平年値メッシュデータ G02-22）を加工して作成。非商用・表示のみ。北緯34.7度付近以南（四国全域・紀伊半島・九州・近畿南部など）は原典に未収録。未涵蓋であり雪がないわけではない"))],
    restrictions: [{ kind: "nonCommercial", text: st(l3("国土数値情報（平年値メッシュ）：非商用（ダウンロードサービス利用規約）", "National Land Numerical Information (normals mesh): non-commercial use only", "国土数値情報（平年値メッシュ）：非商用（ダウンロードサービス利用規約）")) }],
    from: "legend",
  },
};
export const JP_SNOW_HISTORY_HEADER_LABELS: Record<JpSnowHistoryKey, string> = {
  jpSnowStationSeasonal: "測站逐冬最深積雪",
  jpSnowNormals1km: "最深積雪平年值（1 km）",
};

// ───────── 圖層（host） ─────────
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function useStationLayer(deps: Parameters<LayerHostComponent>[0]["deps"], opacity: number, scale: number, modeIdx: number, season: number) {
  const visible = deps.layerVisibility.jpSnowStationSeasonal;
  const isDark = deps.isDarkTheme;
  const x = jpSnowStationExprs(modeIdx, season, scale);
  const paint = () => {
    const op = clamp01(opacity);
    const ring = pointStrokePaint(isDark, op / JP_SNOW_STATION_OPACITY);
    // 無積雪＝空心淺色環；資料不足＝灰色小實心點；有值＝依級距上色、半徑依 √cm
    return {
      "circle-radius": x.radius, "circle-color": x.color,
      "circle-opacity": ["case", x.noSnow, 0, op],
      "circle-stroke-color": ["case", x.noSnow, JP_SNOW_NO_SNOW_COLOR, ring["circle-stroke-color"]],
      "circle-stroke-width": ["case", x.noSnow, 1.5, ring["circle-stroke-width"]],
      "circle-stroke-opacity": ["case", x.noSnow, op, ring["circle-stroke-opacity"]],
    };
  };
  useGbPmtilesLayers(deps.mapRef, STATION_SOURCE, visible, (): LayerBuild[] => [{
    id: STATION_LAYER_ID,
    layer: () => ({ id: STATION_LAYER_ID, type: "circle", source: STATION_SOURCE.id, "source-layer": JP_SNOW_STATION_SOURCE_LAYER,
      layout: { visibility: "none", "circle-sort-key": x.sortKey }, paint: paint() } as unknown as AnyLayer),
    update: (map) => { map.setLayoutProperty(STATION_LAYER_ID, "circle-sort-key", x.sortKey as never); setPaint(map, STATION_LAYER_ID, paint()); },
  }], [opacity, scale, modeIdx, season, isDark]);
}

function useNormalsLayer(deps: Parameters<LayerHostComponent>[0]["deps"], opacity: number, modeIdx: number) {
  const visible = deps.layerVisibility.jpSnowNormals1km;
  const isDark = deps.isDarkTheme;
  const filter = gbAllOf(jpSnowNormalsFilter(modeIdx));
  const fillPaint = () => hookFillPaint("jpSnowNormals1km", NORMALS_LAYER_ID,
    { "fill-color": jpSnowNormalsColor(modeIdx), "fill-opacity": clamp01(opacity), "fill-antialias": false },
    { "fill-color": jpSnowNormalsColor(modeIdx), "fill-opacity": JP_SNOW_NORMALS_OPACITY, "fill-antialias": false }, isDark);
  useGbPmtilesLayers(deps.mapRef, NORMALS_SOURCE, visible, (): LayerBuild[] => [{
    id: NORMALS_LAYER_ID,
    // 1 km 格約 27 萬格，不畫外框（會糊成灰）；缺值與 0 用 filter 排除
    layer: () => ({ id: NORMALS_LAYER_ID, type: "fill", source: NORMALS_SOURCE.id, "source-layer": JP_SNOW_NORMALS_SOURCE_LAYER, filter,
      layout: { visibility: "none" }, paint: fillPaint() } as unknown as AnyLayer),
    update: (map) => {
      map.setFilter(NORMALS_LAYER_ID, filter as never);
      setPaint(map, NORMALS_LAYER_ID, fillPaint());
      map.setPaintProperty(NORMALS_LAYER_ID, "fill-opacity", hookFillOpacity("jpSnowNormals1km", NORMALS_LAYER_ID, clamp01(opacity), JP_SNOW_NORMALS_OPACITY) as never);
    },
  }], [opacity, modeIdx, isDark]);
}

const StationHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useJpSnowStationSeasonalLayer");
  const p = useKeyOverlayParams("jpSnowStationSeasonal");
  useStationLayer(deps, p.jpSnowStationSeasonalOpacity ?? JP_SNOW_STATION_OPACITY, p.jpSnowStationSeasonalScale ?? 1, p.jpSnowStationSeasonalModeIdx ?? 0, p.jpSnowStationSeasonalSeason ?? JP_SNOW_SEASON_MAX);
  return null;
};
const NormalsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useJpSnowNormals1kmLayer");
  const p = useKeyOverlayParams("jpSnowNormals1km");
  useNormalsLayer(deps, p.jpSnowNormalsOpacity ?? JP_SNOW_NORMALS_OPACITY, p.jpSnowNormalsMonthIdx ?? 0);
  return null;
};
export const JP_SNOW_HISTORY_HOSTS: LayerHookEntry[] = [
  { id: "useJpSnowStationSeasonalLayer", keys: ["jpSnowStationSeasonal"], Host: StationHost },
  { id: "useJpSnowNormals1kmLayer", keys: ["jpSnowNormals1km"], Host: NormalsHost },
];
/** 點：排在其他點層一起；面：排在人口網格旁（小面→大面，縣界之前）。 */
export const JP_SNOW_STATION_CLICKS: GisLayerEntry[] = [{ layers: [STATION_LAYER_ID], type: "jpSnowStationSeasonal" }];
export const JP_SNOW_NORMALS_CLICKS: GisLayerEntry[] = [{ layers: [NORMALS_LAYER_ID], type: "jpSnowNormals1km" }];

// ───────── 圖例 ─────────
const LEGEND_T = {
  stationTitle: l3("測站逐冬最深積雪", "Deepest snow per winter at stations", "観測所別 冬の最深積雪"),
  normalsTitle: l3("最深積雪平年值 1 km", "Normal deepest snow, 1 km", "最深積雪平年値 1 km"),
  record: l3("歷年紀錄最大", "record maximum", "観測史上最大"),
  recent30: l3("最近 30 季平均", "average of the last 30 winters", "直近 30 冬の平均"),
  noSnow: l3("無積雪（現象なし）", "No snow (none observed)", "積雪なし（現象なし）"),
  missing: l3("資料不足或未觀測（不是 0）", "Insufficient data or not observed (not zero)", "資料不足・未観測（0 ではない）"),
  stationNote: l3("圓越大最深積雪越深；單位 cm。寒候年（8/1–7/31），標籤如 2025/26。", "Larger circle = deeper maximum snow; cm. Cold season (Aug 1–Jul 31), labelled like 2025/26.", "円が大きいほど最深積雪が深い（cm）。寒候年（8/1〜7/31）、表記は 2025/26 のように。"),
  stationSrc: l3("出典：気象庁ホームページ（過去の気象データ）を加工して作成", "Source: JMA website (past weather data), processed", "出典：気象庁ホームページ（過去の気象データ）を加工して作成"),
  normalsNote: l3("1991–2020 平年值，不是某年實況。", "1991–2020 normals, not a particular year.", "1991〜2020 年の平年値で、特定の年の実況ではない。"),
  normalsGap: l3("無色＝平年無積雪，或原始資料未涵蓋（約北緯 34.7 度以南，含四國全域、紀伊半島、九州、近畿南部等，原始資料未提供；未涵蓋，不是沒有雪）", "No colour = no snow in the normal, or not covered by the source (not covered south of about 34.7°N: Shikoku, Kii Peninsula, Kyushu…; not “no snow”)", "無色＝平年は積雪なし、または原典未収録（北緯34.7度付近以南は原典未収録。未涵蓋であり雪がないわけではない）"),
  normalsLicense: l3("国土数値情報（平年値メッシュ）：非商用　僅展示", "National Land Numerical Information (normals mesh): non-commercial — display only", "国土数値情報（平年値メッシュ）：非商用　表示のみ"),
  normalsSrc: l3("出典：国土交通省 国土数値情報（平年値メッシュデータ G02-22）を加工して作成", "Source: MLIT National Land Numerical Information (normals mesh G02-22), processed", "出典：国土交通省 国土数値情報（平年値メッシュデータ G02-22）を加工して作成"),
};
const NORMALS_SHORT: Record<(typeof JP_SNOW_NORMALS_FIELDS)[number]["value"], L3> = {
  snow_annual: l3("年", "year", "年"), snow_dec: l3("12 月", "Dec", "12 月"), snow_jan: l3("1 月", "Jan", "1 月"),
  snow_feb: l3("2 月", "Feb", "2 月"), snow_mar: l3("3 月", "Mar", "3 月"),
};
const bands = JP_SNOW_BANDS.map((b) => ({ ...b })).reverse();

function StationLegend({ modeIdx, season }: { modeIdx: number; season: number }) {
  const { locale } = useLocale();
  const L = (x: L3) => pickL3(x, locale);
  const mode = JP_SNOW_STATION_MODES[modeIdx]?.value ?? "season";
  const heading = mode === "season" ? jpSeasonLabel(season) : mode === "record" ? L(LEGEND_T.record) : L(LEGEND_T.recent30);
  return <div>
    <LegendTitle zh={`${L(LEGEND_T.stationTitle)}（${heading}）`} />
    {bands.map((b) => <LegendRow key={b.min} swatch={<SwatchDot color={b.color} />}>{b.label} cm</LegendRow>)}
    {mode === "season" ? <LegendRow swatch={<SwatchDot color="transparent" opacity={1} stroke={JP_SNOW_NO_SNOW_COLOR} strokeWidth={1.5} />}>{L(LEGEND_T.noSnow)}</LegendRow> : null}
    <LegendRow swatch={<SwatchDot color={JP_SNOW_MISSING_COLOR} />}>{L(LEGEND_T.missing)}</LegendRow>
    <LegendNote>{L(LEGEND_T.stationNote)}</LegendNote>
    <LegendNote>{L(LEGEND_T.stationSrc)}</LegendNote>
  </div>;
}
function NormalsLegend({ modeIdx }: { modeIdx: number }) {
  const { locale } = useLocale();
  const L = (x: L3) => pickL3(x, locale);
  const field = JP_SNOW_NORMALS_FIELDS[modeIdx] ?? JP_SNOW_NORMALS_FIELDS[0];
  return <div>
    <LegendTitle zh={`${L(LEGEND_T.normalsTitle)}（${L(NORMALS_SHORT[field.value])}）`} />
    {bands.map((b) => <LegendRow key={b.min} swatch={<SwatchSquare color={b.color} />}>{b.label} cm</LegendRow>)}
    <LegendNote>{L(LEGEND_T.normalsNote)}</LegendNote>
    <LegendNote>{L(LEGEND_T.normalsGap)}</LegendNote>
    <LegendNote>{L(LEGEND_T.normalsSrc)}</LegendNote>
    <LegendNote>{L(LEGEND_T.normalsLicense)}</LegendNote>
    <LegendRestrictions layers={["jpSnowNormals1km"]} />
  </div>;
}
export const JP_SNOW_HISTORY_LEGENDS = [
  { id: "jpSnowStationSeasonal", render: ({ overlayParams }: { overlayParams: Record<string, number> }) => <StationLegend modeIdx={overlayParams.jpSnowStationSeasonalModeIdx ?? 0} season={overlayParams.jpSnowStationSeasonalSeason ?? JP_SNOW_SEASON_MAX} /> },
  { id: "jpSnowNormals1km", render: ({ overlayParams }: { overlayParams: Record<string, number> }) => <NormalsLegend modeIdx={overlayParams.jpSnowNormalsMonthIdx ?? 0} /> },
];

// ───────── popup ─────────
// MVT：null 可能變字串 "null"；缺值屬性不存在。數字一律先擋空再 Number（Number(null) === 0）。
const num = (v: unknown): number | null => {
  if (v == null || v === "" || v === "null" || v === "undefined") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const cm = (v: number | null) => (v == null ? "—" : `${v} cm`);
function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw && typeof raw === "object") return raw as T;
  if (typeof raw !== "string" || !raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}
type Series = { y0: number; v: (number | null)[] };

/** 逐冬迷你長條（最近 30 個寒候年）；缺值留空，不畫成 0；選定的冬高亮。 */
function SeasonBars({ series, flags, selected, max, color, muted }: { series: Series; flags: Record<string, string>; selected: number; max: number; color: string; muted: string }) {
  const last = JP_SNOW_SEASON_MAX;
  const from = last - 29;
  const W = 150, H = 34, bw = W / 30;
  const bars = [];
  for (let y = from; y <= last; y++) {
    const v = series.v?.[y - series.y0] ?? null;
    const x = (y - from) * bw;
    if (v == null) {
      const flag = flags[String(y)];
      bars.push(<rect key={y} x={x + 0.5} y={H - 2} width={bw - 1} height={2} fill={muted} opacity={0.5}><title>{`${jpSeasonLabel(y)} ${flag === "--" ? "無積雪" : "資料不足"}`}</title></rect>);
      continue;
    }
    const h = Math.max(1, (v / max) * (H - 2));
    bars.push(<rect key={y} x={x + 0.5} y={H - h} width={bw - 1} height={h} fill={color} opacity={y === selected ? 1 : 0.55}><title>{`${jpSeasonLabel(y)} ${v} cm`}</title></rect>);
  }
  return <svg width={W} height={H} role="img" aria-label="recent 30 winters" style={{ display: "block", marginTop: 2 }}>{bars}</svg>;
}

const POPUP_T = {
  thisWinter: l3("該冬", "Winter", "該当冬"),
  noSnow: l3("無積雪（現象なし）", "No snow (none observed)", "積雪なし（現象なし）"),
  insufficient: l3("資料不足", "Insufficient data", "資料不足"),
  notObserved: l3("未觀測", "Not observed", "未観測"),
  record: l3("歷年紀錄", "Record", "歴代最大"),
  mean30: l3("近 30 季平均", "30-winter mean", "直近30冬の平均"),
  recent: l3("近 30 個冬季", "Last 30 winters", "直近30冬"),
  detail: l3("說明與來源", "Notes & source", "説明と出典"),
  note: l3("寒候年（8/1–7/31）；`]` 資料不足與缺測不顯示數值、不當 0；平均只計有效季。", "Cold season Aug 1–Jul 31; insufficient-data and missing seasons show no value and are not zero; the mean counts valid seasons only.", "寒候年（8/1〜7/31）。資料不足・欠測は数値を表示せず 0 とみなさない。平均は有効なシーズンのみ。"),
};

export const JpSnowStationSeasonalPanel: FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const { locale } = useLocale();
  const t = useFeatureTheme();
  const p = useKeyOverlayParams("jpSnowStationSeasonal");
  const L = (x: L3) => pickL3(x, locale);
  const season = p.jpSnowStationSeasonalSeason ?? JP_SNOW_SEASON_MAX;
  const series = parseJson<Series>(props.series, { y0: 1880, v: [] });
  const flags = parseJson<Record<string, string>>(props.q_flags, {});
  const val = num(props[`s${season}`]);
  const flag = flags[String(season)];
  const winter = val != null ? cm(val) : flag === "--" ? L(POPUP_T.noSnow) : flag ? L(POPUP_T.insufficient) : L(POPUP_T.notObserved);
  const record = num(props.record_max_cm);
  const max = Math.max(record ?? 0, ...series.v.filter((x): x is number => x != null), 1);
  const alt = num(props.alt_m);
  return <>
    <Title color={STATION_COLOR}>{String(props.name ?? "—")}</Title>
    <Row label={L(l3("地方", "Region", "地方"))} value={[String(props.pref ?? ""), alt != null ? `${alt} m` : ""].filter(Boolean).join(" · ")} />
    <Row label={`${jpSeasonLabel(season)} ${L(POPUP_T.thisWinter)}`} value={winter} />
    <Row label={L(POPUP_T.record)} value={record == null ? "—" : `${record} cm（${String(props.record_season ?? "—")}）`} />
    <Row label={L(POPUP_T.mean30)} value={num(props.mean_last30_cm) == null ? "—" : `${num(props.mean_last30_cm)} cm`} />
    <div style={{ marginTop: 4, fontSize: FONT_SIZE.xs, color: t.textDim }}>{L(POPUP_T.recent)}</div>
    <SeasonBars series={series} flags={flags} selected={season} max={max} color={STATION_COLOR} muted={t.textDim} />
    <PopupDetails summary={L(POPUP_T.detail)}>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, lineHeight: 1.45 }}>{L(POPUP_T.note)}</div>
    </PopupDetails>
    <SourceFooter props={{ source_org: L(JMA_ORG), source_url: "https://www.data.jma.go.jp/stats/etrn/index.php", license: L(l3("公共データ利用規約（第1.0版）", "Public Data License 1.0", "公共データ利用規約（第1.0版）")) }} />
  </>;
};

export const JpSnowNormals1kmPanel: FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const { locale } = useLocale();
  const t = useFeatureTheme();
  const L = (x: L3) => pickL3(x, locale);
  const rows = [...JP_SNOW_NORMALS_FIELDS.slice(1), JP_SNOW_NORMALS_FIELDS[0]];
  const annual = num(props.snow_annual);
  const top = Math.max(annual ?? 0, ...rows.map((f) => num(props[f.value]) ?? 0), 1);
  return <>
    <Title color={NORMALS_COLOR}>{`1 km ${L(l3("網格", "cell", "メッシュ"))} ${String(props.mesh_code ?? "—")}`}</Title>
    <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, marginBottom: 2 }}>{L(l3("1991–2020 平年值・最深積雪", "1991–2020 normals · maximum snow depth", "1991〜2020 平年値・最深積雪"))}</div>
    {rows.map((f) => {
      const v = num(props[f.value]);
      return <div key={f.value} style={{ display: "flex", alignItems: "center", gap: 6, padding: "2px 0", fontSize: FONT_SIZE.base }}>
        <span style={{ minWidth: 40, color: t.textMuted, fontSize: FONT_SIZE.sm }}>{f.short}</span>
        <span style={{ width: 70, height: 6, background: t.borderSoft, borderRadius: 3, flexShrink: 0 }}>
          {v != null ? <span style={{ display: "block", height: 6, width: `${Math.max(2, (v / top) * 100)}%`, background: NORMALS_COLOR, borderRadius: 3 }} /> : null}
        </span>
        <span style={{ color: t.textStrong }}>{cm(v)}</span>
      </div>;
    })}
    <PopupDetails summary={L(POPUP_T.detail)}>
      <div style={{ fontSize: FONT_SIZE.xs, color: t.textDim, lineHeight: 1.45 }}>
        {L(l3("「—」＝這格該月沒有平年值（不是 0）。約北緯 34.7 度以南（四國全域、紀伊半島、九州、近畿南部等）原始資料未提供；未涵蓋，不是沒有雪。", "“—” = no normal for this month in this cell (not zero). The source has no data south of about 34.7°N (Shikoku, Kii Peninsula, Kyushu…); not covered, not “no snow”.", "「—」＝この格子のこの月は平年値なし（0 ではない）。北緯34.7度付近以南は原典未収録。未涵蓋であり雪がないわけではない。"))}
      </div>
    </PopupDetails>
    <SourceFooter props={{ source_org: L(KSJ_ORG), source_url: "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-G02-2022.html", license: L(LEGEND_T.normalsLicense) }} />
  </>;
};
export const JP_SNOW_HISTORY_PANELS = { jpSnowStationSeasonal: JpSnowStationSeasonalPanel, jpSnowNormals1km: JpSnowNormals1kmPanel } as const;
