// 香港國家包：sourceInfo.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { HkLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { HK_SOURCE_INFO } from "./hkDataLayers";

export const HK_PACK_SOURCE_INFO = {
  ...HK_SOURCE_INFO,
  hkTerrain: { org: "香港特別行政區政府地政總署 Digital Terrain Model 5 m（CSDI／DATA.GOV.HK）", license: { "zh-TW": "DATA.GOV.HK 使用條款（須註明來源與政府知識產權）", en: "DATA.GOV.HK Terms of Use (credit the source and Government ownership)", ja: "DATA.GOV.HK 利用規約（出典と政府の知的財産権を明記）" }, url: "https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip", asOf: "2026-12-28", from: "popup" },
  // <codemod:append HK_PACK_SOURCE_INFO>
} satisfies Partial<Record<HkLayerKey, LayerSourceInfo>>;
