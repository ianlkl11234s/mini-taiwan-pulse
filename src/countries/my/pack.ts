// ⚠️ 自動產生（move-country-pack.ts）：馬來西亞國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { MY_PACK_MANIFEST } from "./manifest";
import { MY_PACK_PARAMS } from "./params";
import { MY_PACK_SOURCE_INFO } from "./sourceInfo";
import { MY_PACK_PANELS } from "./panels";
import { MY_PACK_HEADER_LABELS } from "./headerLabels";
import { MY_PACK_LEGEND_SLOTS } from "./legends";
import { MY_PACK_CLICK_SLOTS } from "./clicks";
import { MY_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "MY",
  records: {
    layerManifest: MY_PACK_MANIFEST,
    layerParamsSpec: MY_PACK_PARAMS,
    layerSourceInfo: MY_PACK_SOURCE_INFO,
    featurePanels: MY_PACK_PANELS,
    featureHeaderLabels: MY_PACK_HEADER_LABELS,
  },
  slots: {
    legends: MY_PACK_LEGEND_SLOTS,
    gisClickLayers: MY_PACK_CLICK_SLOTS,
    layerHosts: MY_PACK_HOST_SLOTS,
  },
};

export default pack;
