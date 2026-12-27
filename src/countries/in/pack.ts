// ⚠️ 自動產生（move-country-pack.ts）：印度國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { IN_PACK_MANIFEST } from "./manifest";
import { IN_PACK_PARAMS } from "./params";
import { IN_PACK_SOURCE_INFO } from "./sourceInfo";
import { IN_PACK_PANELS } from "./panels";
import { IN_PACK_HEADER_LABELS } from "./headerLabels";
import { IN_PACK_LEGEND_SLOTS } from "./legends";
import { IN_PACK_CLICK_SLOTS } from "./clicks";
import { IN_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "IN",
  records: {
    layerManifest: IN_PACK_MANIFEST,
    layerParamsSpec: IN_PACK_PARAMS,
    layerSourceInfo: IN_PACK_SOURCE_INFO,
    featurePanels: IN_PACK_PANELS,
    featureHeaderLabels: IN_PACK_HEADER_LABELS,
  },
  slots: {
    legends: IN_PACK_LEGEND_SLOTS,
    gisClickLayers: IN_PACK_CLICK_SLOTS,
    layerHosts: IN_PACK_HOST_SLOTS,
  },
};

export default pack;
