// 柬埔寨國家包：headerLabels.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { KhPopupType } from "./popupTypes";
import { type KhDataKey } from "./keys";
import { KH_DATA_SPECS } from "./khDataLayers";

const KH_HEADER_LABELS = Object.fromEntries(KH_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<KhDataKey, string>;


export const KH_PACK_HEADER_LABELS = {
  ...KH_HEADER_LABELS,
  // <codemod:append KH_PACK_HEADER_LABELS>
} satisfies Record<KhPopupType, string>;
