// 香港國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { HK_PACK_MANIFEST } from "./manifest";
import { HK_PACK_PARAMS } from "./params";
import { HK_PACK_SOURCE_INFO } from "./sourceInfo";
import { HK_PACK_PANELS } from "./panels";
import { HK_PACK_HEADER_LABELS } from "./headerLabels";
import { HK_PACK_LEGEND_SLOTS } from "./legends";
import { HK_PACK_CLICK_SLOTS } from "./clicks";
import { HK_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "HK",
  records: {
    layerManifest: HK_PACK_MANIFEST,
    layerParamsSpec: HK_PACK_PARAMS,
    layerSourceInfo: HK_PACK_SOURCE_INFO,
    featurePanels: HK_PACK_PANELS,
    featureHeaderLabels: HK_PACK_HEADER_LABELS,
  },
  slots: {
    legends: HK_PACK_LEGEND_SLOTS,
    gisClickLayers: HK_PACK_CLICK_SLOTS,
    layerHosts: HK_PACK_HOST_SLOTS,
  },
};

export default pack;
