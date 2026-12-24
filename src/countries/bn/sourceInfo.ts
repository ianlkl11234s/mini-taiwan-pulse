// 汶萊國家包：sourceInfo.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { BnLayerKey } from "./keys";
import { SEA_TERRAIN_SOURCE_INFO } from "../../data/seaGridSpecs";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { BN_SOURCE_INFO } from "./bnDataLayers";

export const BN_PACK_SOURCE_INFO = {
  ...BN_SOURCE_INFO,
  bnTerrainHillshade: SEA_TERRAIN_SOURCE_INFO,
  bnTerrainRelief: SEA_TERRAIN_SOURCE_INFO,
  // <codemod:append BN_PACK_SOURCE_INFO>
} satisfies Partial<Record<BnLayerKey, LayerSourceInfo>>;
