import type { LayerVisibility } from "../../types";
import type { CountryCode } from "../../constants/countries";
import { layerDisplayName, type LayerDef } from "./layerCatalog";
import { countryLayerThemes, getThemeLayerKeys, PANEL_COUNTRIES, resolveLayerPanel, STATISTICS_ALL_OFF_KEYS } from "./layerPanels";

/** 「其他國家仍開著的圖層」摺疊區的一組：某個國家＋它目前開著的圖層。 */
export interface OtherCountryOpenGroup {
  country: CountryCode;
  layers: LayerDef[];
}

/**
 * 某國的全部圖層：「圖層」入口＋「統計」入口（WORLD／SIM 不屬於任何國家）。
 * 有些台灣統計只在群組選單裡切換、沒有自己的列（STATISTICS_ALL_OFF_KEYS 有、各國主題樹沒有），一併算台灣，否則開著時關不掉。
 */
const layersCache = new Map<CountryCode, LayerDef[]>();
function countryLayers(country: CountryCode): LayerDef[] {
  const cached = layersCache.get(country);
  if (cached) return cached;
  const byKey = new Map<string, LayerDef>();
  for (const theme of [...countryLayerThemes(country), ...resolveLayerPanel("statistics", country).themes]) {
    for (const group of theme.groups) for (const layer of group.layers) if (!byKey.has(layer.key)) byKey.set(layer.key, layer);
  }
  if (country === "TW") {
    const listed = new Set(PANEL_COUNTRIES.flatMap((code) => getThemeLayerKeys(resolveLayerPanel("statistics", code).themes)));
    for (const key of STATISTICS_ALL_OFF_KEYS) {
      if (listed.has(key) || byKey.has(key)) continue;
      const name = layerDisplayName(key);
      byKey.set(key, { key, name, label: name.zh });
    }
  }
  const layers = [...byKey.values()];
  layersCache.set(country, layers);
  return layers;
}

/**
 * 不是目前國家、而且仍開著的圖層，依國家分組：釘選的國家在前（依釘選順序），其餘依國家選單順序。
 * 切國家不會自動關圖層（跨國比較要用），所以不論有沒有釘選都要列，否則面板上找不到開關。
 * `visibleCountries` 過濾站主限定國家（非站主不列，釘過也不列）。沒有符合的圖層就不回該國，整區可以不畫。
 */
export function groupOtherCountryOpenLayers(
  pinned: readonly CountryCode[],
  current: CountryCode,
  visibleCountries: ReadonlySet<CountryCode>,
  visibility: LayerVisibility,
): OtherCountryOpenGroup[] {
  const groups: OtherCountryOpenGroup[] = [];
  for (const country of new Set([...pinned, ...PANEL_COUNTRIES])) {
    if (country === current || !visibleCountries.has(country)) continue;
    const layers = countryLayers(country).filter((layer) => visibility[layer.key]);
    if (layers.length > 0) groups.push({ country, layers });
  }
  return groups;
}
