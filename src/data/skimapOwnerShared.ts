/**
 * 站主限定：只有 Skimap.org 來源的日本、南韓雪場點（2026-12-01，站主同意）。
 * Skimap.org 條款不允許複製或散布，所以不放公開 CDN、不入分析倉庫：檔案走私有 S3 owner-data，由
 * `hooks/useSkimapOwnerLayer.ts` 讀取；manifest topics 帶 OWNER_ONLY，非站主看不到。
 * 規格沿用菲律賓規格引擎（圖例、popup），狀態欄位與公開滑雪場層同一套。本檔不得 import 任何國家模組。
 */
import type { L3, PhCat, PhLayerSpec } from "./intlLayerShared";
import { AREA_STATUS_MAP, SKI_FETCHED_AT, USES_MAP } from "./skiLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const cat = (id: string, color: string, zh: string, en: string, ja: string): PhCat => ({ id, values: [id], color, label: l3(zh, en, ja) });
const VIOLET = "#978fff";
const GREY = "#94a3b8";
const AMBER = "#ffa41b";
const ORANGE = "#ef4614";
const COUNTRY = { JP: l3("日本", "Japan", "日本"), KR: l3("南韓", "South Korea", "韓国") } as const;

export function skimapOwnerSpec<K extends string>(cc: "JP" | "KR", key: K, count: number): PhLayerSpec<K> {
  const low = cc.toLowerCase();
  const n = count.toLocaleString();
  return {
    key, file: "", sourceId: `${low}-ski-skimap`, srcMinzoom: 0, srcMaxzoom: 14, color: VIOLET, count,
    parts: [{ id: `${low}-ski-skimap-circle`, sourceLayer: "", geom: "point", minzoom: 0,
      cat: { expr: ["to-string", ["coalesce", ["get", "status"], ""]], js: (p) => String(p.status ?? "") },
      hollow: { when: ["!=", ["get", "status"], "operating"], js: (p) => String(p.status ?? "") !== "operating",
        label: l3("空心：停業、廢棄或未標示", "Hollow: disused, abandoned or not tagged", "中抜き：休業・廃止・未記載") } }],
    cats: [
      cat("operating", VIOLET, "營運中", "Operating", "営業中"),
      cat("abandoned", GREY, "廢棄", "Abandoned", "廃止"),
      cat("disused", AMBER, "停業", "Disused", "休業"),
    ],
    otherColor: ORANGE, otherLabel: l3("狀態未標示", "Status not tagged", "状態未記載"),
    title: { props: ["name"], fallback: l3("雪場（Skimap.org）", "Ski area (Skimap.org)", "スキー場（Skimap.org）") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: AREA_STATUS_MAP },
      { prop: "activities", label: l3("項目", "Activities", "種目"), map: USES_MAP },
      { prop: "skimap_id", label: l3("Skimap.org 編號", "Skimap.org ID", "Skimap.org ID"), kind: "code" },
    ],
    legendNotes: [
      l3(`${COUNTRY[cc].zh}只有 Skimap.org 收錄、OSM 沒畫範圍的雪場 ${n} 處（點位，多為廢棄）；條款未授權散布，僅站主檢視`,
        `${n} ski areas in ${COUNTRY[cc].en} listed only by Skimap.org (points, mostly abandoned); terms do not permit redistribution, owner only`,
        `${COUNTRY[cc].ja}で Skimap.org にしかないスキー場 ${n} か所（点、大半が廃止）。規約上再配布不可、管理者のみ`),
    ],
    popupNotes: [], sourceOrg: "Skimap.org（經 OpenSkiMap 匯出）", sourceUrl: "https://skimap.org",
    license: l3("Skimap.org 條款未授權散布，僅站主私人研究使用", "Skimap.org terms do not permit redistribution; owner's private research only", "Skimap.org の規約は再配布を認めていない。サイト管理者の私的研究のみ"),
    fetchedAt: SKI_FETCHED_AT, opacity: 0.9,
    loading: l3(`${COUNTRY[cc].zh} Skimap.org 雪場載入中`, `Loading ${COUNTRY[cc].en} Skimap.org ski areas`, `${COUNTRY[cc].ja}の Skimap.org スキー場を読み込み中`),
  };
}
