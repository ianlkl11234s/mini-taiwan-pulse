/**
 * 每國「這位使用者看得到」的圖層數：國家選單（spec §5.41）與地球總覽（§5.47）共用同一支，兩邊數字永遠一致。
 * 口徑見 `countryMenuModel.countVisibleLayers`（圖層入口主題樹的 key 去重，非站主扣站主限定）；只讀靜態主題樹，不載入國家包。
 */
import type { CountryCode } from "../../constants/countries";
import { GATED_LAYERS } from "./layerCatalog";
import { countryLayerKeys } from "./layerPanels";
import { countVisibleLayers } from "./countryMenuModel";

export function countryLayerCounts(codes: readonly CountryCode[], isOwner: boolean): Partial<Record<CountryCode, number>> {
  return Object.fromEntries(codes.map((code) => [code, countVisibleLayers(countryLayerKeys(code), GATED_LAYERS, isOwner)]));
}
