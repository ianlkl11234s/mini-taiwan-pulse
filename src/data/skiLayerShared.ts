/**
 * 日本、南韓滑雪圖層規格（2026-12-01）：滑雪場範圍、滑雪道、纜車與索道。
 * 兩國同一套規格、只差 key／檔名與難度配色慣例，所以放在中性檔由國家包各自呼叫（國家包不可互相 import）。
 * 全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`、`PhSpecLegend`、`makePhPanel`）。本檔不得 import 任何國家模組。
 *
 * 資料：OpenStreetMap，經 OpenSkiMap 整理（ODbL）。只收 OSM 來源；只有 Skimap.org 來源的雪場沒有開放授權，不公開。處理與筆數見 taipei-gis-analytics `pipelines/recreation/ski_openskimap/` 與各 `_manifest.json`。
 *
 * 難度配色照 OpenSkiMap 的地區慣例（openskidata-format `RunDifficultyConvention`）：
 * 日本 綠＝初級、紅＝中級、黑＝上級；北美（南韓沿用） 綠＝初級、藍＝中級、黑＝上級；橘＝自由滑行。
 * 黑色在深色底圖看不見，地圖改畫淺灰，圖例寫明。
 */
import { PH_CAT_OTHER_ID } from "./intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "./intlLayerShared";
import type { LayerSourceInfo } from "./layerSourceInfo";

export type SkiCountry = "JP" | "KR";
export interface SkiKeys<K extends string> { areas: K; runs: K; lifts: K }
export interface SkiCounts { areas: number; runs: number; lifts: number }

export const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
export const str = (v: unknown) => (v == null ? "" : String(v));
export const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
export const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });

export const SKI_FETCHED_AT = "2026-12-01";
export const OSM_ORG = "© OpenStreetMap contributors（經 OpenSkiMap 整理，建置 2026-12-01）";
export const OSM_URL = "https://openskimap.org";
export const ODBL = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");

const COUNTRY = { JP: l3("日本", "Japan", "日本"), KR: l3("南韓", "South Korea", "韓国") } as const;
const loading = (cc: SkiCountry, zh: string, en: string, ja: string) =>
  l3(`${COUNTRY[cc].zh}${zh}載入中`, `Loading ${COUNTRY[cc].en} ${en}`, `${COUNTRY[cc].ja}の${ja}を読み込み中`);

// 色：雪場狀態與纜車類型取共用類別色盤 C-5（暗底版）；雪道照現場慣例色
export const [BLUE, , CYAN, AMBER, MAGENTA, TEAL, , VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
export const GREY = "#94a3b8";
export const RUN_GREEN = "#22c55e";
export const RUN_RED = "#ef4444";
export const RUN_BLUE = "#3b82f6";
/** 現場的「黑色」雪道：深色底圖看不見，改畫淺灰 */
export const RUN_BLACK = "#e5e7eb";
export const RUN_ORANGE = "#f97316";

export const AREA_STATUS_MAP: Readonly<Record<string, L3>> = {
  operating: l3("營運中", "Operating", "営業中"), disused: l3("停業", "Disused", "休業"), abandoned: l3("廢棄", "Abandoned", "廃止"),
  unknown: l3("未標示", "Not tagged", "未記載"),
};
export const LIFT_TYPE_MAP: Readonly<Record<string, L3>> = {
  gondola: l3("箱型纜車", "Gondola", "ゴンドラ"), cable_car: l3("空中纜車（往復式）", "Aerial tramway", "ロープウェイ"),
  mixed_lift: l3("吊椅箱型混合", "Mixed chair/gondola", "チェアゴンドラ併用"), chair_lift: l3("吊椅", "Chairlift", "チェアリフト"),
  "t-bar": l3("T 型拖牽", "T-bar", "Tバーリフト"), "j-bar": l3("J 型拖牽", "J-bar", "Jバーリフト"), platter: l3("圓盤拖牽", "Platter lift", "プラッターリフト"),
  drag_lift: l3("拖牽索道", "Drag lift", "ドラッグリフト"), rope_tow: l3("繩索拖牽", "Rope tow", "ロープトウ"),
  magic_carpet: l3("魔毯", "Magic carpet", "スノーエスカレーター"), funicular: l3("鋼索鐵道", "Funicular", "ケーブルカー"),
};
export const DIFFICULTY_MAP: Readonly<Record<string, L3>> = {
  novice: l3("入門（novice）", "Novice", "入門"), easy: l3("初級（easy）", "Easy", "初級"), intermediate: l3("中級（intermediate）", "Intermediate", "中級"),
  advanced: l3("上級（advanced）", "Advanced", "上級"), expert: l3("極上級（expert）", "Expert", "エキスパート"),
  freeride: l3("自由滑行（freeride）", "Freeride", "フリーライド"), extreme: l3("極限（extreme）", "Extreme", "エクストリーム"),
};
export const USES_MAP: Readonly<Record<string, L3>> = {
  downhill: l3("高山滑雪", "Downhill", "アルペン"), nordic: l3("越野滑雪", "Nordic", "クロスカントリー"), connection: l3("連絡道", "Connection", "連絡コース"),
  snow_park: l3("地形公園", "Snow park", "スノーパーク"), sled: l3("雪橇", "Sled", "そり"), sleigh: l3("馬拉雪橇", "Sleigh", "馬そり"),
  hike: l3("雪地健行", "Hike", "スノーハイク"), skitour: l3("登山滑雪", "Ski touring", "山スキー"), playground: l3("雪地遊戲區", "Playground", "雪遊び"),
  ice_skate: l3("溜冰", "Ice skating", "スケート"),
};
export const OSM_ID: PhField = { prop: "osm_id", label: l3("OSM 編號", "OSM ID", "OSM ID"), kind: "code" };
export const SKI_AREA_FIELD: PhField = { prop: "ski_area", label: l3("所屬雪場", "Ski area", "所属スキー場") };
export const LENGTH: PhField = { prop: "length_m", label: l3("長度", "Length", "長さ"), kind: "num", unit: "m", digits: 0 };

/** 一國的三個滑雪規格（雪場、雪道、纜車）。 */
export function skiSpecs<K extends string>(cc: SkiCountry, keys: SkiKeys<K>, counts: SkiCounts): PhLayerSpec<K>[] {
  const low = cc.toLowerCase();
  const id = (s: string) => `${low}-ski-${s}`;
  const isJp = cc === "JP";
  // ── 雪場範圍：面（z4 起，低透明填色＋外框）＋代表點（只切到 z9，拉近改看面）；停業、廢棄畫空心點 ──
  const statusGetter = propGetter("status");
  const notOperating: unknown[] = ["!=", ["get", "status"], "operating"];
  const areas: PhLayerSpec<K> = {
    key: keys.areas, file: `${low}_ski_areas_osm.pmtiles`, sourceId: id("areas"), srcMinzoom: 0, srcMaxzoom: 14, color: CYAN, count: counts.areas,
    parts: [
      { id: id("areas-circle"), sourceLayer: "ski_area_points", geom: "point", minzoom: 0, cat: statusGetter,
        hollow: { when: notOperating, js: (p) => str(p.status) !== "operating", label: l3("空心：停業或廢棄", "Hollow: disused or abandoned", "中抜き：休業・廃止") } },
      { id: id("areas-line"), sourceLayer: "ski_areas", geom: "line", minzoom: 4, cat: statusGetter },
      { id: id("areas-fill"), sourceLayer: "ski_areas", geom: "fill", minzoom: 4, cat: statusGetter, fillOpacity: 0.35 },
    ],
    cats: [
      cat("operating", ["operating"], CYAN, "營運中", "Operating", "営業中"),
      cat("disused", ["disused"], AMBER, "停業（disused）", "Disused", "休業（disused）"),
      cat("abandoned", ["abandoned"], GREY, "廢棄（abandoned）", "Abandoned", "廃止（abandoned）"),
    ],
    otherColor: GREY, otherLabel: l3("狀態未標示", "Status not tagged", "状態未記載"),
    title: { props: ["name", "name_en"], fallback: l3("未命名雪場", "Unnamed ski area", "名称なしスキー場") },
    fields: [
      { prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" },
      { prop: "name_local", label: l3(isJp ? "日文名" : "韓文名", isJp ? "Japanese name" : "Korean name", isJp ? "日本語名" : "韓国語名"), unlessSameAs: "name" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: AREA_STATUS_MAP },
      { prop: "activities", label: l3("項目", "Activities", "種目"), map: USES_MAP },
      { prop: "run_count", label: l3("雪道數", "Runs", "コース数"), kind: "num", digits: 0 },
      { prop: "run_km", label: l3("雪道總長", "Run length", "コース総延長"), kind: "num", unit: "km", digits: 1 },
      { prop: "lift_count", label: l3("纜車數", "Lifts", "リフト数"), kind: "num", digits: 0 },
      { prop: "vertical_m", label: l3("落差", "Vertical drop", "標高差"), kind: "num", unit: "m", digits: 0 },
      { prop: "max_elev_m", label: l3("最高海拔", "Top elevation", "最高標高"), kind: "num", unit: "m", digits: 0 },
      { prop: "area_ha", label: l3("範圍面積", "Area", "面積"), kind: "num", unit: "ha", digits: 1 },
      OSM_ID,
    ],
    legendNotes: [
      l3(`${COUNTRY[cc].zh} OSM 有畫範圍的雪場 ${counts.areas.toLocaleString()} 處；拉遠為代表點，放大後看範圍面`,
        `${counts.areas.toLocaleString()} ski areas with an OSM boundary; points when zoomed out, polygons when zoomed in`,
        `OSM に範囲があるスキー場 ${counts.areas.toLocaleString()} か所。縮小時は代表点、拡大すると範囲`),
      l3("只有 Skimap.org 收錄、OSM 沒畫範圍的雪場（含大多數已廢棄雪場）授權不允許公開，不在本層；OSM 沒畫不等於沒有雪場",
        "Ski areas listed only by Skimap.org (incl. most abandoned ones) are not openly licensed and are excluded; absence here does not mean no ski area",
        "Skimap.org にしかないスキー場（廃止スキー場の大半を含む）はライセンス上公開できず未収録。表示がなくてもスキー場がないとは限らない"),
      l3("雪道數、總長、落差由 OpenSkiMap 依 OSM 雪道與纜車計算", "Run counts, length and vertical drop are computed by OpenSkiMap from OSM runs and lifts", "コース数・総延長・標高差は OpenSkiMap が OSM のコースとリフトから算出"),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.85,
    loading: loading(cc, "滑雪場", "ski areas", "スキー場"),
  };

  // ── 雪道：只收線（OSM 以面畫的雪道範圍不收）；未標難度畫虛線 ──
  const runClass = propGetter("run_class");
  const runWidth: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(
    ["easy", "intermediate", "advanced", "freeride", "unknown", "nordic", "other_use"].map((k) => [k, [1.2, 3] as const]));
  const runParts: PhPart[] = [
    { id: id("runs-line"), sourceLayer: "ski_runs", geom: "line", minzoom: 4, cat: runClass, lineWidth: runWidth, filter: ["!=", ["get", "run_class"], "unknown"] },
    { id: id("runs-unknown-line"), sourceLayer: "ski_runs", geom: "line", minzoom: 4, cat: runClass, lineWidth: runWidth, dashed: true, filter: ["==", ["get", "run_class"], "unknown"] },
  ];
  const runs: PhLayerSpec<K> = {
    key: keys.runs, file: `${low}_ski_runs_osm.pmtiles`, sourceId: id("runs"), srcMinzoom: 4, srcMaxzoom: 14, color: isJp ? RUN_RED : RUN_BLUE, count: counts.runs,
    parts: runParts,
    cats: [
      cat("easy", ["easy"], RUN_GREEN, "初級（綠）", "Easy (green)", "初級（緑）"),
      isJp ? cat("intermediate", ["intermediate"], RUN_RED, "中級（紅）", "Intermediate (red)", "中級（赤）")
        : cat("intermediate", ["intermediate"], RUN_BLUE, "中級（藍方塊）", "Intermediate (blue square)", "中級（青い四角）"),
      isJp ? cat("advanced", ["advanced"], RUN_BLACK, "上級（現場標黑色，地圖畫淺灰）", "Advanced (black on site; light grey on map)", "上級（現地は黒、地図は薄い灰色）")
        : cat("advanced", ["advanced"], RUN_BLACK, "上級（黑鑽／雙黑鑽，地圖畫淺灰）", "Advanced/expert (black diamonds; light grey on map)", "上級（黒ダイヤ・ダブルブラック、地図は薄い灰色）"),
      cat("freeride", ["freeride"], RUN_ORANGE, "自由滑行（非整備，橘）", "Freeride / ungroomed (orange)", "フリーライド（非圧雪、橙）"),
      cat("unknown", ["unknown"], GREY, "未標難度（虛線）", "Difficulty not tagged (dashed)", "難易度未記載（破線）"),
      cat("nordic", ["nordic"], CYAN, "越野滑雪道", "Nordic trail", "クロスカントリーコース"),
      cat("other_use", ["other_use"], VIOLET, "雪橇、雪地健行等", "Sled, snow hike, etc.", "そり・スノーハイクなど"),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("雪道", "Ski run", "コース") },
    fields: [
      { prop: "difficulty", label: l3("難度（OSM）", "Difficulty (OSM)", "難易度（OSM）"), map: DIFFICULTY_MAP },
      { prop: "uses", label: l3("用途", "Use", "用途"), map: USES_MAP },
      SKI_AREA_FIELD, LENGTH,
      { prop: "grooming", label: l3("整備", "Grooming", "圧雪"), kind: "code" },
      { prop: "lit", label: l3("夜間照明", "Lit", "照明"), map: { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") } },
      OSM_ID,
    ],
    legendNotes: [
      l3(`OSM 雪道線 ${counts.runs.toLocaleString()} 條（piste:difficulty，依${isJp ? "日本" : "北美"}慣例上色）；未標難度另列，不併入初級`,
        `${counts.runs.toLocaleString()} OSM run lines (piste:difficulty, coloured by the ${isJp ? "Japanese" : "North American"} convention); untagged runs are kept separate`,
        `OSM のコース線 ${counts.runs.toLocaleString()} 本（piste:difficulty、${isJp ? "日本" : "北米"}式の色分け）。難易度未記載は別扱い`),
      l3("OSM 以面畫的雪道範圍未收；難度是 OSM 編輯者標註，不一定等於雪場官方分級", "Runs mapped as areas are not included; difficulty is as tagged by OSM editors and may differ from the resort's rating", "面で描かれたコースは未収録。難易度は OSM 編集者の記載で、スキー場の公式区分と異なる場合がある"),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.9,
    loading: loading(cc, "滑雪道", "ski runs", "スキーコース"),
  };

  // ── 纜車與索道：依類型分色；停用、廢棄畫虛線 ──
  const liftClass = propGetter("lift_class");
  const liftWidth: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(
    ["aerial", "chair", "surface", "carpet", "funicular"].map((k) => [k, [1.2, 2.5] as const]));
  const operating: unknown[] = ["==", ["get", "status"], "operating"];
  const lifts: PhLayerSpec<K> = {
    key: keys.lifts, file: `${low}_ski_lifts_osm.pmtiles`, sourceId: id("lifts"), srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: counts.lifts,
    parts: [
      { id: id("lifts-line"), sourceLayer: "ski_lifts", geom: "line", minzoom: 4, cat: liftClass, lineWidth: liftWidth, filter: operating },
      { id: id("lifts-closed-line"), sourceLayer: "ski_lifts", geom: "line", minzoom: 4, cat: liftClass, lineWidth: liftWidth, dashed: true, filter: ["!", operating] },
    ],
    cats: [
      cat("aerial", ["aerial"], MAGENTA, "箱型纜車、空中纜車", "Gondola / aerial tramway", "ゴンドラ・ロープウェイ"),
      cat("chair", ["chair"], AMBER, "吊椅", "Chairlift", "チェアリフト"),
      cat("surface", ["surface"], TEAL, "拖牽式（T 型、繩索等）", "Surface lift (T-bar, rope tow…)", "牽引式（Tバー・ロープトウ等）"),
      cat("carpet", ["carpet"], BLUE, "魔毯", "Magic carpet", "スノーエスカレーター"),
      cat("funicular", ["funicular"], VIOLET, "鋼索鐵道", "Funicular", "ケーブルカー（鋼索鉄道）"),
    ],
    otherColor: GREY, otherLabel: l3("其他類型", "Other types", "その他"),
    dashLabel: l3("虛線：停用或廢棄", "Dashed: disused or abandoned", "破線：休止・廃止"),
    title: { props: ["name"], fallback: l3("纜車", "Lift", "索道") },
    fields: [
      { prop: "lift_type", label: l3("類型", "Type", "種類"), map: LIFT_TYPE_MAP },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: AREA_STATUS_MAP },
      SKI_AREA_FIELD, LENGTH,
      { prop: "capacity", label: l3("每小時運量", "Capacity", "輸送力"), kind: "num", unit: l3("人/時", "people/h", "人/時"), digits: 0 },
      { prop: "occupancy", label: l3("每台人數", "Occupancy", "定員"), kind: "num", digits: 0 },
      { prop: "duration_s", label: l3("乘坐時間", "Ride time", "所要時間"), kind: "num", unit: l3("秒", "s", "秒"), digits: 0 },
      OSM_ID,
    ],
    legendNotes: [
      l3(`OSM 纜車與索道 ${counts.lifts.toLocaleString()} 條，含觀光纜車與登山鋼索鐵道，不限雪場（沒有所屬雪場者多為觀光線）`,
        `${counts.lifts.toLocaleString()} OSM aerialways and funiculars, including sightseeing lines (those without a ski area are mostly sightseeing lines)`,
        `OSM の索道・ケーブルカー ${counts.lifts.toLocaleString()} 本。観光用を含み、スキー場に限らない（所属スキー場なしは主に観光用）`),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.9,
    loading: loading(cc, "纜車", "lifts", "索道"),
  };

  return [areas, runs, lifts];
}

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const skiCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 「說明・來源」來源表。 */
export function skiSourceInfo(specs: readonly PhLayerSpec<string>[]): Record<string, LayerSourceInfo> {
  return Object.fromEntries(specs.map((sp) => [sp.key, {
    org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: SKI_FETCHED_AT, from: "popup",
  } satisfies LayerSourceInfo]));
}
