// ⚠️ 自動產生（move-country-pack.ts）：挪威國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { NO_PACK_MANIFEST } from "./manifest";
import { NO_PACK_PARAMS } from "./params";
import { NO_PACK_SOURCE_INFO } from "./sourceInfo";
import { NO_PACK_PANELS } from "./panels";
import { NO_PACK_HEADER_LABELS } from "./headerLabels";
import { NO_PACK_LEGEND_SLOTS } from "./legends";
import { NO_PACK_CLICK_SLOTS } from "./clicks";
import { NO_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "NO",
  records: {
    layerManifest: NO_PACK_MANIFEST,
    layerParamsSpec: NO_PACK_PARAMS,
    layerSourceInfo: NO_PACK_SOURCE_INFO,
    featurePanels: NO_PACK_PANELS,
    featureHeaderLabels: NO_PACK_HEADER_LABELS,
  },
  slots: {
    legends: NO_PACK_LEGEND_SLOTS,
    gisClickLayers: NO_PACK_CLICK_SLOTS,
    layerHosts: NO_PACK_HOST_SLOTS,
  },
};

export default pack;
