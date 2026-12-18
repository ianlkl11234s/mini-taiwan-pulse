// 柬埔寨國家包：sourceInfo.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { KhLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { KH_SOURCE_INFO } from "./khDataLayers";

const COPERNICUS = { org: "DLR／Airbus（Copernicus DEM GLO-90，ESA／EU）", attribution: ["© DLR／Airbus，Copernicus DEM GLO-90（ESA／EU，AWS Open Data）"], from: "legend" } satisfies LayerSourceInfo;

export const KH_PACK_SOURCE_INFO = {
  ...KH_SOURCE_INFO,
  khTerrainHillshade: COPERNICUS,
  khTerrainRelief: COPERNICUS,
  // <codemod:append KH_PACK_SOURCE_INFO>
} satisfies Partial<Record<KhLayerKey, LayerSourceInfo>>;
