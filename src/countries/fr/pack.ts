// ⚠️ 自動產生（move-country-pack.ts）：法國國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { FR_PACK_MANIFEST } from "./manifest";
import { FR_PACK_PARAMS } from "./params";
import { FR_PACK_SOURCE_INFO } from "./sourceInfo";
import { FR_PACK_PANELS } from "./panels";
import { FR_PACK_HEADER_LABELS } from "./headerLabels";
import { FR_PACK_LEGEND_SLOTS } from "./legends";
import { FR_PACK_CLICK_SLOTS } from "./clicks";
import { FR_PACK_OVERLAY_SLOTS } from "./overlays";
import { FR_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "FR",
  records: {
    layerManifest: FR_PACK_MANIFEST,
    layerParamsSpec: FR_PACK_PARAMS,
    layerSourceInfo: FR_PACK_SOURCE_INFO,
    featurePanels: FR_PACK_PANELS,
    featureHeaderLabels: FR_PACK_HEADER_LABELS,
  },
  slots: {
    legends: FR_PACK_LEGEND_SLOTS,
    gisClickLayers: FR_PACK_CLICK_SLOTS,
    overlays: FR_PACK_OVERLAY_SLOTS,
    layerHosts: FR_PACK_HOST_SLOTS,
  },
};

export default pack;
