/**
 * 地球總覽國家卡（spec §5.47 第二階段）的內容組裝：純函式，元件只負責畫。
 * 圖層數口徑與國家選單、總覽標籤相同（`countVisibleLayers`：主題樹 key 去重、非站主扣站主限定）；
 * 主題數＝這位使用者至少看得到 1 層的主題。代表圖層另外排除暫緩上線（RELEASE_HOLD）。
 */
import type { CountryCode } from "../constants/countries";
import { COUNTRY_HIGHLIGHTS, type HighlightCamera } from "../constants/countryHighlights";
import type { LayerVisibility } from "../types";
import { GATED_LAYERS, RELEASE_HOLD_LAYERS, type LayerDef, type ThemeDef } from "../components/sidebar/layerCatalog";
import { countryLayerKeys, countryLayerThemes } from "../components/sidebar/layerPanels";
import { countVisibleLayers } from "../components/sidebar/countryMenuModel";

/** 卡片列出的主題數上限、代表圖層數上限 */
export const GLOBE_CARD_MAX_THEMES = 6;
export const GLOBE_CARD_MAX_HIGHLIGHTS = 3;

type LayerKey = keyof LayerVisibility;

export interface GlobeCardTheme {
  theme: ThemeDef;
  /** 這位使用者看得到的層數（主題內去重） */
  count: number;
}

export interface GlobeCardHighlight {
  layer: LayerDef;
  /** 按「打開」飛到這裡；沒有就飛國家預設鏡頭 */
  camera?: HighlightCamera;
}

export interface GlobeCardModel {
  code: CountryCode;
  layerCount: number;
  themeCount: number;
  /** 依層數多到少（同數維持主題樹順序），最多 6 個 */
  topThemes: GlobeCardTheme[];
  /** 代表圖層，最多 3 層 */
  highlights: GlobeCardHighlight[];
}

const canSee = (key: LayerKey, isOwner: boolean) => isOwner || !GATED_LAYERS.has(key);
const canFeature = (key: LayerKey, isOwner: boolean) => canSee(key, isOwner) && !RELEASE_HOLD_LAYERS.has(key);

function themeLayers(theme: ThemeDef, isOwner: boolean): LayerDef[] {
  const seen = new Set<LayerKey>();
  const out: LayerDef[] = [];
  for (const group of theme.groups) {
    for (const layer of group.layers) {
      if (seen.has(layer.key) || !canSee(layer.key, isOwner)) continue;
      seen.add(layer.key);
      out.push(layer);
    }
  }
  return out;
}

/** 代表圖層：先用站主指定清單（略過這位使用者看不到的），沒指定時取最大主題的前 3 層。 */
export function globeCardHighlights(code: CountryCode, isOwner: boolean, themes: readonly ThemeDef[] = countryLayerThemes(code)): GlobeCardHighlight[] {
  const defs = new Map<LayerKey, LayerDef>();
  for (const theme of themes) for (const group of theme.groups) for (const layer of group.layers) if (!defs.has(layer.key)) defs.set(layer.key, layer);
  const listed = COUNTRY_HIGHLIGHTS[code];
  if (listed) {
    return listed
      .filter(({ key }) => defs.has(key) && canFeature(key, isOwner))
      .map(({ key, camera }) => (camera ? { layer: defs.get(key)!, camera } : { layer: defs.get(key)! }))
      .slice(0, GLOBE_CARD_MAX_HIGHLIGHTS);
  }
  let best: LayerDef[] = [];
  for (const theme of themes) {
    const layers = themeLayers(theme, isOwner).filter((layer) => canFeature(layer.key, isOwner));
    if (layers.length > best.length) best = layers;
  }
  return best.slice(0, GLOBE_CARD_MAX_HIGHLIGHTS).map((layer) => ({ layer }));
}

export function globeCardModel(code: CountryCode, isOwner: boolean): GlobeCardModel {
  const themes = countryLayerThemes(code);
  const counted = themes
    .map((theme, index) => ({ theme, count: themeLayers(theme, isOwner).length, index }))
    .filter((t) => t.count > 0);
  const topThemes = [...counted]
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .slice(0, GLOBE_CARD_MAX_THEMES)
    .map(({ theme, count }) => ({ theme, count }));
  return {
    code,
    layerCount: countVisibleLayers(countryLayerKeys(code), GATED_LAYERS, isOwner),
    themeCount: counted.length,
    topThemes,
    highlights: globeCardHighlights(code, isOwner, themes),
  };
}
