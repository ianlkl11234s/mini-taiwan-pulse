// ⚠️ 自動產生（move-country-pack.ts）：愛沙尼亞國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { EE_PACK_MANIFEST } from "./manifest";
import { EE_PACK_PARAMS } from "./params";
import { EE_PACK_SOURCE_INFO } from "./sourceInfo";
import { EE_PACK_PANELS } from "./panels";
import { EE_PACK_HEADER_LABELS } from "./headerLabels";
import { EE_PACK_LEGEND_SLOTS } from "./legends";
import { EE_PACK_CLICK_SLOTS } from "./clicks";
import { EE_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "EE",
  records: {
    layerManifest: EE_PACK_MANIFEST,
    layerParamsSpec: EE_PACK_PARAMS,
    layerSourceInfo: EE_PACK_SOURCE_INFO,
    featurePanels: EE_PACK_PANELS,
    featureHeaderLabels: EE_PACK_HEADER_LABELS,
  },
  slots: {
    legends: EE_PACK_LEGEND_SLOTS,
    gisClickLayers: EE_PACK_CLICK_SLOTS,
    layerHosts: EE_PACK_HOST_SLOTS,
  },
};

export default pack;
