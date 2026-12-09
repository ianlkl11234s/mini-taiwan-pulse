// ⚠️ 自動產生（move-country-pack.ts）：芬蘭國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { FI_PACK_MANIFEST } from "./manifest";
import { FI_PACK_PARAMS } from "./params";
import { FI_PACK_SOURCE_INFO } from "./sourceInfo";
import { FI_PACK_PANELS } from "./panels";
import { FI_PACK_HEADER_LABELS } from "./headerLabels";
import { FI_PACK_LEGEND_SLOTS } from "./legends";
import { FI_PACK_CLICK_SLOTS } from "./clicks";
import { FI_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "FI",
  records: {
    layerManifest: FI_PACK_MANIFEST,
    layerParamsSpec: FI_PACK_PARAMS,
    layerSourceInfo: FI_PACK_SOURCE_INFO,
    featurePanels: FI_PACK_PANELS,
    featureHeaderLabels: FI_PACK_HEADER_LABELS,
  },
  slots: {
    legends: FI_PACK_LEGEND_SLOTS,
    gisClickLayers: FI_PACK_CLICK_SLOTS,
    layerHosts: FI_PACK_HOST_SLOTS,
  },
};

export default pack;
