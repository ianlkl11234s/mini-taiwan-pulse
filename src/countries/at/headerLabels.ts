// 奧地利國家包：headerLabels.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { AtPopupType } from "./popupTypes";
import { type AtDataKey } from "./keys";
import { AT_DATA_SPECS } from "./atDataLayers";

const AT_HEADER_LABELS = Object.fromEntries(AT_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<AtDataKey, string>;


export const AT_PACK_HEADER_LABELS = {
  ...AT_HEADER_LABELS,
  // <codemod:append AT_PACK_HEADER_LABELS>
} satisfies Record<AtPopupType, string>;
