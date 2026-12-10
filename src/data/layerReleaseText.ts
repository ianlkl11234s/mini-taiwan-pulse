/**
 * 圖層資訊卡「資料版本」區塊的文字（SPEC §4.3）：數字放前面，來源預設收合。
 * 純函式，方便測試；UI 在 components/sidebar/LayerReleaseBlock.tsx。
 *
 * 規則：
 * - 筆數以正本表為準；有沒座標的列時註明幾筆上圖、幾筆沒有座標
 * - 只顯示實質修改筆數（change.modified 已由發布端排除無意義的欄位抖動）
 * - 退版後顯示「第 N 版 · 已從第 M 版退回」
 * - 沒有 release 區塊 → null（不顯示這一區）
 */
import type { LayerAssetChange, LayerAssetEntry } from "./layerAssetIndex";

export interface LayerReleaseText {
  headline: string;
  /** 例：`1,871 筆　新增 52　刪除 2　修改 7`；沒有筆數資訊時為 null */
  counts: string | null;
  source: { label: string; url: string | null } | null;
  rolledBack: boolean;
}

const nf = new Intl.NumberFormat("en-US");

/** 以台北時區取日期（YYYY-MM-DD）；無法解析時原樣回傳前 10 碼。 */
export function taipeiDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function countsOf(rows: number | null | undefined, change: LayerAssetChange | null | undefined): string | null {
  const parts: string[] = [];
  // 筆數以正本表為準（含沒有座標的列）；成品 rows 只在發布端沒給摘要時當備援
  const total = change?.rows_after ?? rows ?? null;
  const noGeom = change?.rows_no_geometry;
  if (typeof total === "number") {
    parts.push(typeof noGeom === "number" && noGeom > 0 && noGeom <= total
      ? `${nf.format(total)} 筆（${nf.format(total - noGeom)} 筆有座標上圖，${nf.format(noGeom)} 筆上游沒有座標）`
      : `${nf.format(total)} 筆`);
  }
  if (change) {
    if (typeof change.added === "number") parts.push(`新增 ${nf.format(change.added)}`);
    if (typeof change.removed === "number") parts.push(`刪除 ${nf.format(change.removed)}`);
    if (typeof change.modified === "number") parts.push(`修改 ${nf.format(change.modified)}`);
  }
  return parts.length ? parts.join("　") : null;
}

export function describeLayerRelease(entry: LayerAssetEntry | null | undefined): LayerReleaseText | null {
  const rel = entry?.release;
  if (!entry || !rel || !Number.isInteger(rel.seq)) return null;
  const rolledBack = rel.rolled_back_from != null;
  const headline = rolledBack
    ? `第 ${rel.seq} 版 · 已從第 ${rel.rolled_back_from} 版退回`
    : `第 ${rel.seq} 版${rel.released_at ? ` · ${taipeiDate(rel.released_at)} 更新` : ""}${rel.data_as_of ? `（資料至 ${rel.data_as_of}）` : ""}`;
  const src = entry.source;
  return {
    headline,
    counts: countsOf(entry.rows, rel.change),
    source: src?.label ? { label: src.label, url: src.url ?? null } : null,
    rolledBack,
  };
}
