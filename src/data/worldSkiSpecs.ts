/**
 * 全球滑雪圖層（2026-12-02）：滑雪場、滑雪道、纜車與索道（OSM，經 OpenSkiMap 整理，ODbL）。
 * 世界圖層（country: WORLD），不放國家包；規格重用日韓版同一套引擎與對照表（skiLayerShared.ts），不改日韓規格。
 * 本檔不含 React（layerParamsSpec／layerManifest 會 import）。處理與筆數：analytics `pipelines/recreation/ski_openskimap/04_build_world.py`。
 *
 * 與日韓層（jpSki*／krSki*）範圍重疊，倉庫標 DISPLAY_ONLY，避免重複計數；切到日本、南韓時兩者會同時可開。
 * 難度分類是 OpenSkiMap 正規化後的 easy／intermediate／advanced／freeride／nordic，不分國家慣例（顏色慣例各國不同）。
 */
import type { PhLayerSpec, PhPart } from "./intlLayerShared";
import type { GisLayerEntry } from "../map/gisClickRegistry";
import {
  AREA_STATUS_MAP, AMBER, BLUE, CYAN, DIFFICULTY_MAP, GREY, LENGTH, LIFT_TYPE_MAP, MAGENTA, ODBL, OSM_ID, OSM_ORG, OSM_URL,
  RUN_BLACK, RUN_BLUE, RUN_GREEN, RUN_ORANGE, SKI_AREA_FIELD, SKI_FETCHED_AT, TEAL, USES_MAP, VIOLET, cat, l3, propGetter, skiSourceInfo,
} from "./skiLayerShared";

export const WORLD_SKI_KEYS = ["worldSkiAreas", "worldSkiRuns", "worldSkiLifts"] as const;
export type WorldSkiKey = (typeof WORLD_SKI_KEYS)[number];

/** 筆數（analytics data/processed/recreation/world/ski_*\/_manifest.json 的 feature_count）。areas＝面＋沒有面的 OSM 點＋generated 點。 */
export const WORLD_SKI_COUNTS = { areasPolygon: 3338, areasPointOnly: 1456, areasGenerated: 5189, runs: 217862, lifts: 33414 };

const GENERATED = "#8aa4c8";
/** 越野雪道不用 CYAN：與營運中雪場點同色，z7 起兩者疊在一起分不開（2026-12-03 截圖檢查） */
const NORDIC = "#bef264";
const fmt = (n: number) => n.toLocaleString();
const loading = (zh: string, en: string, ja: string) => l3(`全球${zh}載入中`, `Loading world ${en}`, `世界の${ja}を読み込み中`);

function build(): PhLayerSpec<WorldSkiKey>[] {
  const c = WORLD_SKI_COUNTS;
  const id = (s: string) => `world-ski-${s}`;
  // ── 雪場：面（z4 起）＋代表點（z0–9）＋沒有面的 OSM 雪場點與 generated 點（z0–14）；停業、廢棄畫空心點 ──
  const klass = propGetter("area_class");
  const notOperating: unknown[] = ["in", ["get", "area_class"], ["literal", ["disused", "abandoned"]]];
  const hollow = { when: notOperating, js: (p: Record<string, unknown>) => ["disused", "abandoned"].includes(String(p.area_class)), label: l3("空心：停業或廢棄", "Hollow: disused or abandoned", "中抜き：休業・廃止") };
  const isGen: unknown[] = ["==", ["get", "area_class"], "generated"];
  const areas: PhLayerSpec<WorldSkiKey> = {
    key: "worldSkiAreas", file: "world_ski_areas.pmtiles", sourceId: id("areas"), srcMinzoom: 0, srcMaxzoom: 14, color: CYAN,
    count: c.areasPolygon + c.areasPointOnly + c.areasGenerated,
    parts: [
      { id: id("areas-circle"), sourceLayer: "ski_area_points", geom: "point", minzoom: 0, cat: klass, hollow },
      { id: id("areas-pts-circle"), sourceLayer: "ski_area_pts", geom: "point", minzoom: 0, cat: klass, filter: ["!", isGen], hollow },
      { id: id("areas-gen-circle"), sourceLayer: "ski_area_pts", geom: "point", minzoom: 0, cat: klass, filter: isGen, small: true },
      { id: id("areas-line"), sourceLayer: "ski_areas", geom: "line", minzoom: 4, cat: klass },
      { id: id("areas-fill"), sourceLayer: "ski_areas", geom: "fill", minzoom: 4, cat: klass, fillOpacity: 0.35 },
    ],
    cats: [
      cat("operating", ["operating"], CYAN, "營運中", "Operating", "営業中"),
      cat("disused", ["disused"], AMBER, "停業（disused）", "Disused", "休業（disused）"),
      cat("abandoned", ["abandoned"], GREY, "廢棄（abandoned）", "Abandoned", "廃止（abandoned）"),
      cat("generated", ["generated"], GENERATED, "OpenSkiMap 由雪道推得的點（無名稱，未確認為雪場）", "Inferred by OpenSkiMap from OSM runs (unnamed, not a confirmed resort)",
        "OpenSkiMap が OSM のコースから推定した点（名称なし・スキー場とは未確認）"),
    ],
    otherColor: GREY, otherLabel: l3("狀態未標示", "Status not tagged", "状態未記載"),
    title: { props: ["name", "name_en"], fallback: l3("未命名雪場", "Unnamed ski area", "名称なしスキー場"),
      fallbackBy: { prop: "area_class", map: { generated: l3("OpenSkiMap 推得的雪場點", "Ski area point inferred by OpenSkiMap", "OpenSkiMap 推定のスキー場点") } } },
    fields: [
      { prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" },
      { prop: "status", label: l3("狀態", "Status", "状態"), map: AREA_STATUS_MAP },
      { prop: "country", label: l3("國碼", "Country", "国コード"), kind: "code" },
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
      l3(`OSM 收錄的雪場 ${fmt(c.areasPolygon + c.areasPointOnly)} 處（有範圍面 ${fmt(c.areasPolygon)}、只有點 ${fmt(c.areasPointOnly)}）；另有 ${fmt(c.areasGenerated)} 個 OpenSkiMap 由 OSM 雪道推得的淡色小點（無名稱），不等於確認的雪場`,
        `${fmt(c.areasPolygon + c.areasPointOnly)} OSM ski areas (${fmt(c.areasPolygon)} with a boundary, ${fmt(c.areasPointOnly)} point only), plus ${fmt(c.areasGenerated)} pale unnamed points inferred by OpenSkiMap from OSM runs, which are not confirmed resorts`,
        `OSM のスキー場 ${fmt(c.areasPolygon + c.areasPointOnly)} か所（範囲あり ${fmt(c.areasPolygon)}、点のみ ${fmt(c.areasPointOnly)}）。ほかに OpenSkiMap が OSM のコースから推定した淡い点 ${fmt(c.areasGenerated)} 個（名称なし、スキー場とは限らない）`),
      l3("拉遠為點，放大後看範圍面", "Points when zoomed out; boundaries when zoomed in", "縮小時は点、拡大すると範囲"),
      l3("只有 Skimap.org 收錄的雪場授權不允許公開，不在本層；OSM 沒畫不等於沒有雪場",
        "Ski areas listed only by Skimap.org are not openly licensed and are excluded; absence here does not mean no ski area",
        "Skimap.org にしかないスキー場はライセンス上公開できず未収録。表示がなくてもスキー場がないとは限らない"),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.85,
    loading: loading("滑雪場", "ski areas", "スキー場"),
  };

  // ── 雪道：只收線；未標難度畫虛線。難度為正規化分類，顏色慣例各國不同 ──
  const runClass = propGetter("run_class");
  const runWidth: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(
    ["easy", "intermediate", "advanced", "freeride", "unknown", "nordic", "other_use"].map((k) => [k, [1, 2.6] as const]));
  const runParts: PhPart[] = [
    { id: id("runs-line"), sourceLayer: "ski_runs", geom: "line", minzoom: 7, cat: runClass, lineWidth: runWidth, filter: ["!=", ["get", "run_class"], "unknown"] },
    { id: id("runs-unknown-line"), sourceLayer: "ski_runs", geom: "line", minzoom: 7, cat: runClass, lineWidth: runWidth, dashed: true, filter: ["==", ["get", "run_class"], "unknown"] },
  ];
  const runs: PhLayerSpec<WorldSkiKey> = {
    key: "worldSkiRuns", file: "world_ski_runs.pmtiles", sourceId: id("runs"), srcMinzoom: 7, srcMaxzoom: 14, color: RUN_BLUE, count: c.runs,
    parts: runParts,
    cats: [
      cat("easy", ["easy"], RUN_GREEN, "初級（綠）", "Easy (green)", "初級（緑）"),
      cat("intermediate", ["intermediate"], RUN_BLUE, "中級（藍）", "Intermediate (blue)", "中級（青）"),
      cat("advanced", ["advanced"], RUN_BLACK, "上級（現場多標黑色，地圖畫淺灰）", "Advanced (usually black on site; light grey on map)", "上級（現地は黒が多い、地図は薄い灰色）"),
      cat("freeride", ["freeride"], RUN_ORANGE, "自由滑行（非整備，橘）", "Freeride / ungroomed (orange)", "フリーライド（非圧雪、橙）"),
      cat("unknown", ["unknown"], GREY, "未標難度（虛線）", "Difficulty not tagged (dashed)", "難易度未記載（破線）"),
      cat("nordic", ["nordic"], NORDIC, "越野滑雪道", "Nordic trail", "クロスカントリーコース"),
      cat("other_use", ["other_use"], VIOLET, "雪橇、雪地健行等", "Sled, snow hike, etc.", "そり・スノーハイクなど"),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("雪道", "Ski run", "コース") },
    fields: [
      { prop: "difficulty", label: l3("難度（OSM）", "Difficulty (OSM)", "難易度（OSM）"), map: DIFFICULTY_MAP },
      { prop: "uses", label: l3("用途", "Use", "用途"), map: USES_MAP },
      SKI_AREA_FIELD, LENGTH,
      { prop: "country", label: l3("國碼", "Country", "国コード"), kind: "code" },
      { prop: "grooming", label: l3("整備", "Grooming", "圧雪"), kind: "code" },
      { prop: "lit", label: l3("夜間照明", "Lit", "照明"), map: { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") } },
      OSM_ID,
    ],
    legendNotes: [
      l3("各國雪道顏色慣例不同（日本以紅為中級、北美以藍為中級），這裡統一依難度分類上色，不照當地慣例",
        "Run colours differ by country (Japan: red = intermediate; North America: blue = intermediate). Here runs are coloured by one normalised difficulty class, not the local convention",
        "コースの色は国ごとに異なる（日本は赤＝中級、北米は青＝中級）。ここでは現地の慣例ではなく、統一した難易度分類で色分け"),
      l3(`OSM 雪道線 ${fmt(c.runs)} 條，放大後顯示；未標難度另列，不併入初級`, `${fmt(c.runs)} OSM run lines, shown when zoomed in; untagged runs are kept separate`, `OSM のコース線 ${fmt(c.runs)} 本、拡大すると表示。難易度未記載は別扱い`),
      l3("OSM 以面畫的雪道範圍未收；難度是 OSM 編輯者標註，不一定等於雪場官方分級", "Runs mapped as areas are not included; difficulty is as tagged by OSM editors and may differ from the resort's rating", "面で描かれたコースは未収録。難易度は OSM 編集者の記載で、スキー場の公式区分と異なる場合がある"),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.9,
    loading: loading("滑雪道", "ski runs", "スキーコース"),
  };

  // ── 纜車與索道：依類型分色；停用、廢棄畫虛線 ──
  const liftClass = propGetter("lift_class");
  const liftWidth: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(
    ["aerial", "chair", "surface", "carpet", "funicular"].map((k) => [k, [1.2, 2.5] as const]));
  const operating: unknown[] = ["==", ["get", "status"], "operating"];
  const lifts: PhLayerSpec<WorldSkiKey> = {
    key: "worldSkiLifts", file: "world_ski_lifts.pmtiles", sourceId: id("lifts"), srcMinzoom: 6, srcMaxzoom: 14, color: AMBER, count: c.lifts,
    parts: [
      { id: id("lifts-line"), sourceLayer: "ski_lifts", geom: "line", minzoom: 6, cat: liftClass, lineWidth: liftWidth, filter: operating },
      { id: id("lifts-closed-line"), sourceLayer: "ski_lifts", geom: "line", minzoom: 6, cat: liftClass, lineWidth: liftWidth, dashed: true, filter: ["!", operating] },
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
      { prop: "country", label: l3("國碼", "Country", "国コード"), kind: "code" },
      { prop: "capacity", label: l3("每小時運量", "Capacity", "輸送力"), kind: "num", unit: l3("人/時", "people/h", "人/時"), digits: 0 },
      { prop: "occupancy", label: l3("每台人數", "Occupancy", "定員"), kind: "num", digits: 0 },
      { prop: "duration_s", label: l3("乘坐時間", "Ride time", "所要時間"), kind: "num", unit: l3("秒", "s", "秒"), digits: 0 },
      OSM_ID,
    ],
    legendNotes: [
      l3(`OSM 纜車與索道 ${fmt(c.lifts)} 條，放大後顯示；含觀光纜車與登山鋼索鐵道，不限雪場（沒有所屬雪場者多為觀光線）`,
        `${fmt(c.lifts)} OSM aerialways and funiculars, shown when zoomed in, including sightseeing lines (those without a ski area are mostly sightseeing lines)`,
        `OSM の索道・ケーブルカー ${fmt(c.lifts)} 本、拡大すると表示。観光用を含み、スキー場に限らない（所属スキー場なしは主に観光用）`),
    ],
    popupNotes: [], sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL, fetchedAt: SKI_FETCHED_AT, opacity: 0.9,
    loading: loading("纜車", "lifts", "索道"),
  };
  return [areas, runs, lifts];
}

export const WORLD_SKI_SPECS = build();
/** 雪場點預設縮小：z7 起拉近時點會蓋住底下的雪道線 */
export const WORLD_SKI_SCALE_DEFAULT = 0.7;

export const WORLD_SKI_SOURCE_INFO = skiSourceInfo(WORLD_SKI_SPECS);

/** 點擊：點、線在前；雪場範圍面排在大範圍面層之前。 */
export const WORLD_SKI_LINE_CLICKS: GisLayerEntry[] = [
  { layers: ["world-ski-areas-circle", "world-ski-areas-pts-circle", "world-ski-areas-gen-circle"], type: "worldSkiAreas" },
  { layers: ["world-ski-lifts-line", "world-ski-lifts-closed-line"], type: "worldSkiLifts" },
  { layers: ["world-ski-runs-line", "world-ski-runs-unknown-line"], type: "worldSkiRuns" },
];
export const WORLD_SKI_FILL_CLICKS: GisLayerEntry[] = [{ layers: ["world-ski-areas-line", "world-ski-areas-fill"], type: "worldSkiAreas" }];
