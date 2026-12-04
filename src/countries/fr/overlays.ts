// 法國國家包：overlays.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { OverlayConfig } from "../../types";
import { ANFR_OPERATOR_COLOR_EXPR } from "../../data/telecomTypes";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FR", n)。 */
export const FR_PACK_OVERLAY_SLOTS: Readonly<Record<number, readonly OverlayConfig[]>> = {
  1: [

  // ── ANFR Wireless Sites（5G NR 3500 概覽抽樣）──
  {
    id: "anfrWirelessSites",
    sourceUrl: "./geo/anfr_wireless_sites.geojson",
    sourceId: "anfr-wireless-sites",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      { suffix: "glow", type: "circle", paint: (_isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3 * (params?.anfrWirelessSitesScale ?? 1), 7, 8 * (params?.anfrWirelessSitesScale ?? 1), 12, 14 * (params?.anfrWirelessSitesScale ?? 1)],
        "circle-color": ANFR_OPERATOR_COLOR_EXPR,
        "circle-blur": 1,
        "circle-opacity": (params?.anfrWirelessSitesOpacity ?? 0.8) * 0.2,
      }) },
      { suffix: "circle", type: "circle", paint: (isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 1.5 * (params?.anfrWirelessSitesScale ?? 1), 7, 3.5 * (params?.anfrWirelessSitesScale ?? 1), 12, 6 * (params?.anfrWirelessSitesScale ?? 1)],
        "circle-color": ANFR_OPERATOR_COLOR_EXPR,
        "circle-stroke-color": isDark ? "rgba(255,255,255,0.6)" : "rgba(15,23,42,0.55)",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 1],
        "circle-opacity": params?.anfrWirelessSitesOpacity ?? 0.8,
      }) },
    ],
  },
  ],
  // <codemod:append FR_PACK_OVERLAY_SLOTS>
};
