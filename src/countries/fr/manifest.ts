// 法國國家包：manifest.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrLayerKey } from "./keys";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { Radio } from "lucide-react";

export const FR_PACK_MANIFEST = {
  anfrWirelessSites: {
    key: "anfrWirelessSites",
    country: "FR", section: { theme: "通訊", group: "官方無線站點 Official Wireless Sites" },
    ...layerName({ zh: "法國 ANFR 5G 3500 無線站點概覽", alt: "France ANFR 5G 3500 Overview" }),
    expandable: true,
    color: "#F97316",
    icon: Radio,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "anfr_wireless_sites", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "anfr-wireless-sites", url: "./geo/anfr_wireless_sites.geojson" },
    legend: "anfrWirelessSites",
    popup: "anfrWirelessSite",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "ANFR 5G NR 3500 技術上可運作站點 8,000／33,761 筆概覽抽樣（法國）",
    topics: ["通訊", "行動網路", "5G", "全球"],
  },
  // <codemod:append FR_PACK_MANIFEST>
} satisfies Record<FrLayerKey, LayerManifestEntry>;
