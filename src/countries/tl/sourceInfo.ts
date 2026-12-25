// 東帝汶國家包：sourceInfo.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { TlLayerKey } from "./keys";
import { SEA_TERRAIN_SOURCE_INFO } from "../../data/seaGridSpecs";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { TL_SOURCE_INFO } from "./tlDataLayers";

export const TL_PACK_SOURCE_INFO = {
  ...TL_SOURCE_INFO,
  tlTerrainHillshade: SEA_TERRAIN_SOURCE_INFO,
  tlTerrainRelief: SEA_TERRAIN_SOURCE_INFO,
  // <codemod:append TL_PACK_SOURCE_INFO>
} satisfies Partial<Record<TlLayerKey, LayerSourceInfo>>;
