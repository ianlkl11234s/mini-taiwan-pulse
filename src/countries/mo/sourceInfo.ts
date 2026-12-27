// 澳門國家包：sourceInfo.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MoLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { MO_SOURCE_INFO } from "./moDataLayers";

export const MO_PACK_SOURCE_INFO = {
  ...MO_SOURCE_INFO,
  moTerrain: { org: "Copernicus DEM GLO-30（© DLR／Airbus，ESA／EU，AWS Open Data）", license: "Copernicus DEM（免費開放，要署名）", url: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM", asOf: "2026-12-27", from: "popup" },
  // <codemod:append MO_PACK_SOURCE_INFO>
} satisfies Partial<Record<MoLayerKey, LayerSourceInfo>>;
