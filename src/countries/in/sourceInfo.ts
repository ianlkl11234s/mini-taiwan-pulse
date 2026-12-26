// 印度國家包：sourceInfo.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { IN_SOURCE_INFO } from "./inDataLayers";

export const IN_PACK_SOURCE_INFO = {
  ...IN_SOURCE_INFO,
  inMarineHeat: { org: "NOAA Coral Reef Watch v3.1（年度最大 DHW 2025）", license: "NOAA 公開資料（要引用）", url: "https://coralreefwatch.noaa.gov/satellite/docs/recommendations_crw_citation.php", asOf: "2026-12-26", from: "popup" },
  inSoil: { org: "SoilGrids 2.0（ISRIC — World Soil Information）", license: "CC BY 4.0", url: "https://files.isric.org/soilgrids/latest/data_aggregated/1000m/", asOf: "2026-12-26", from: "popup" },
  inTerrain: { org: "Copernicus DEM GLO-90（© DLR／Airbus，ESA／EU，AWS Open Data）", license: "Copernicus DEM（免費開放，要署名）", url: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM", asOf: "2026-12-26", from: "popup" },
  inLandslide: { org: "India Landslide Susceptibility Map ILSM（IIT Delhi，Zenodo 10.5281/zenodo.10085272）", license: "CC BY 4.0", url: "https://zenodo.org/records/10085272", asOf: "2026-12-26", from: "popup" },
  // <codemod:append IN_PACK_SOURCE_INFO>
} satisfies Partial<Record<InLayerKey, LayerSourceInfo>>;
