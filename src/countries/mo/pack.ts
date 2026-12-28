// 澳門國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { MO_PACK_MANIFEST } from "./manifest";
import { MO_PACK_PARAMS } from "./params";
import { MO_PACK_SOURCE_INFO } from "./sourceInfo";
import { MO_PACK_PANELS } from "./panels";
import { MO_PACK_HEADER_LABELS } from "./headerLabels";
import { MO_PACK_LEGEND_SLOTS } from "./legends";
import { MO_PACK_CLICK_SLOTS } from "./clicks";
import { MO_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "MO",
  records: {
    layerManifest: MO_PACK_MANIFEST,
    layerParamsSpec: MO_PACK_PARAMS,
    layerSourceInfo: MO_PACK_SOURCE_INFO,
    featurePanels: MO_PACK_PANELS,
    featureHeaderLabels: MO_PACK_HEADER_LABELS,
  },
  slots: {
    legends: MO_PACK_LEGEND_SLOTS,
    gisClickLayers: MO_PACK_CLICK_SLOTS,
    layerHosts: MO_PACK_HOST_SLOTS,
  },
};

export default pack;
