// ⚠️ 自動產生（move-country-pack.ts）：瑞士國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { CH_PACK_MANIFEST } from "./manifest";
import { CH_PACK_PARAMS } from "./params";
import { CH_PACK_SOURCE_INFO } from "./sourceInfo";
import { CH_PACK_PANELS } from "./panels";
import { CH_PACK_HEADER_LABELS } from "./headerLabels";
import { CH_PACK_LEGEND_SLOTS } from "./legends";
import { CH_PACK_CLICK_SLOTS } from "./clicks";
import { CH_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "CH",
  records: {
    layerManifest: CH_PACK_MANIFEST,
    layerParamsSpec: CH_PACK_PARAMS,
    layerSourceInfo: CH_PACK_SOURCE_INFO,
    featurePanels: CH_PACK_PANELS,
    featureHeaderLabels: CH_PACK_HEADER_LABELS,
  },
  slots: {
    legends: CH_PACK_LEGEND_SLOTS,
    gisClickLayers: CH_PACK_CLICK_SLOTS,
    layerHosts: CH_PACK_HOST_SLOTS,
  },
};

export default pack;
