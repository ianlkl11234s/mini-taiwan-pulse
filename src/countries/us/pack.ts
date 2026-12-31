// ⚠️ 自動產生（move-country-pack.ts）：美國國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { US_PACK_MANIFEST } from "./manifest";
import { US_PACK_PARAMS } from "./params";
import { US_PACK_SOURCE_INFO } from "./sourceInfo";
import { US_PACK_PANELS } from "./panels";
import { US_PACK_HEADER_LABELS } from "./headerLabels";
import { US_PACK_LEGEND_SLOTS } from "./legends";
import { US_PACK_CLICK_SLOTS } from "./clicks";
import { US_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "US",
  records: {
    layerManifest: US_PACK_MANIFEST,
    layerParamsSpec: US_PACK_PARAMS,
    layerSourceInfo: US_PACK_SOURCE_INFO,
    featurePanels: US_PACK_PANELS,
    featureHeaderLabels: US_PACK_HEADER_LABELS,
  },
  slots: {
    legends: US_PACK_LEGEND_SLOTS,
    gisClickLayers: US_PACK_CLICK_SLOTS,
    layerHosts: US_PACK_HOST_SLOTS,
  },
};

export default pack;
