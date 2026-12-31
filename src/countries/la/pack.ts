// 寮國國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { LA_PACK_MANIFEST } from "./manifest";
import { LA_PACK_PARAMS } from "./params";
import { LA_PACK_SOURCE_INFO } from "./sourceInfo";
import { LA_PACK_PANELS } from "./panels";
import { LA_PACK_HEADER_LABELS } from "./headerLabels";
import { LA_PACK_LEGEND_SLOTS } from "./legends";
import { LA_PACK_CLICK_SLOTS } from "./clicks";
import { LA_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "LA",
  records: {
    layerManifest: LA_PACK_MANIFEST,
    layerParamsSpec: LA_PACK_PARAMS,
    layerSourceInfo: LA_PACK_SOURCE_INFO,
    featurePanels: LA_PACK_PANELS,
    featureHeaderLabels: LA_PACK_HEADER_LABELS,
  },
  slots: {
    legends: LA_PACK_LEGEND_SLOTS,
    gisClickLayers: LA_PACK_CLICK_SLOTS,
    layerHosts: LA_PACK_HOST_SLOTS,
  },
};

export default pack;
