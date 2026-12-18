// ⚠️ 自動產生（move-country-pack.ts）：汶萊國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { BN_PACK_MANIFEST } from "./manifest";
import { BN_PACK_PARAMS } from "./params";
import { BN_PACK_SOURCE_INFO } from "./sourceInfo";
import { BN_PACK_PANELS } from "./panels";
import { BN_PACK_HEADER_LABELS } from "./headerLabels";
import { BN_PACK_LEGEND_SLOTS } from "./legends";
import { BN_PACK_CLICK_SLOTS } from "./clicks";
import { BN_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "BN",
  records: {
    layerManifest: BN_PACK_MANIFEST,
    layerParamsSpec: BN_PACK_PARAMS,
    layerSourceInfo: BN_PACK_SOURCE_INFO,
    featurePanels: BN_PACK_PANELS,
    featureHeaderLabels: BN_PACK_HEADER_LABELS,
  },
  slots: {
    legends: BN_PACK_LEGEND_SLOTS,
    gisClickLayers: BN_PACK_CLICK_SLOTS,
    layerHosts: BN_PACK_HOST_SLOTS,
  },
};

export default pack;
