// ⚠️ 自動產生（move-country-pack.ts）：奧地利國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { AT_PACK_MANIFEST } from "./manifest";
import { AT_PACK_PARAMS } from "./params";
import { AT_PACK_SOURCE_INFO } from "./sourceInfo";
import { AT_PACK_PANELS } from "./panels";
import { AT_PACK_HEADER_LABELS } from "./headerLabels";
import { AT_PACK_LEGEND_SLOTS } from "./legends";
import { AT_PACK_CLICK_SLOTS } from "./clicks";
import { AT_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "AT",
  records: {
    layerManifest: AT_PACK_MANIFEST,
    layerParamsSpec: AT_PACK_PARAMS,
    layerSourceInfo: AT_PACK_SOURCE_INFO,
    featurePanels: AT_PACK_PANELS,
    featureHeaderLabels: AT_PACK_HEADER_LABELS,
  },
  slots: {
    legends: AT_PACK_LEGEND_SLOTS,
    gisClickLayers: AT_PACK_CLICK_SLOTS,
    layerHosts: AT_PACK_HOST_SLOTS,
  },
};

export default pack;
