// ⚠️ 自動產生（move-country-pack.ts）：荷蘭國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { NL_PACK_MANIFEST } from "./manifest";
import { NL_PACK_PARAMS } from "./params";
import { NL_PACK_SOURCE_INFO } from "./sourceInfo";
import { NL_PACK_PANELS } from "./panels";
import { NL_PACK_HEADER_LABELS } from "./headerLabels";
import { NL_PACK_LEGEND_SLOTS } from "./legends";
import { NL_PACK_CLICK_SLOTS } from "./clicks";
import { NL_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "NL",
  records: {
    layerManifest: NL_PACK_MANIFEST,
    layerParamsSpec: NL_PACK_PARAMS,
    layerSourceInfo: NL_PACK_SOURCE_INFO,
    featurePanels: NL_PACK_PANELS,
    featureHeaderLabels: NL_PACK_HEADER_LABELS,
  },
  slots: {
    legends: NL_PACK_LEGEND_SLOTS,
    gisClickLayers: NL_PACK_CLICK_SLOTS,
    layerHosts: NL_PACK_HOST_SLOTS,
  },
};

export default pack;
