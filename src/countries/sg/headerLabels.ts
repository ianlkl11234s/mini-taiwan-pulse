// 新加坡國家包：headerLabels.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { SgPopupType } from "./popupTypes";
import { type SgDataKey } from "./keys";
import { SG_DATA_SPECS } from "./sgDataLayers";

const SG_HEADER_LABELS = Object.fromEntries(SG_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<SgDataKey, string>;


export const SG_PACK_HEADER_LABELS = {
  ...SG_HEADER_LABELS,
  // <codemod:append SG_PACK_HEADER_LABELS>
} satisfies Record<SgPopupType, string>;
