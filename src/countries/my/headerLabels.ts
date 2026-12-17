// 馬來西亞國家包：headerLabels.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MyPopupType } from "./popupTypes";
import { type MyDataKey } from "./keys";
import { MY_DATA_SPECS } from "./myDataLayers";

const MY_HEADER_LABELS = Object.fromEntries(MY_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<MyDataKey, string>;


export const MY_PACK_HEADER_LABELS = {
  ...MY_HEADER_LABELS,
  // <codemod:append MY_PACK_HEADER_LABELS>
} satisfies Record<MyPopupType, string>;
