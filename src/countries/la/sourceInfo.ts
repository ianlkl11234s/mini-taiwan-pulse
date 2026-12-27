// 寮國國家包：sourceInfo.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LaLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { LA_SOURCE_INFO } from "./laDataLayers";

export const LA_PACK_SOURCE_INFO = {
  ...LA_SOURCE_INFO,
  laTerrain: { org: "Copernicus DEM GLO-90（© DLR／Airbus，ESA／EU，AWS Open Data）", license: "Copernicus DEM（免費開放，要署名）", url: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM", asOf: "2026-12-26", from: "popup" },
  // <codemod:append LA_PACK_SOURCE_INFO>
} satisfies Partial<Record<LaLayerKey, LayerSourceInfo>>;
