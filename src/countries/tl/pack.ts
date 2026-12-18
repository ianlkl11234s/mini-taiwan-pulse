// ⚠️ 自動產生（move-country-pack.ts）：東帝汶國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { TL_PACK_MANIFEST } from "./manifest";
import { TL_PACK_PARAMS } from "./params";
import { TL_PACK_SOURCE_INFO } from "./sourceInfo";
import { TL_PACK_PANELS } from "./panels";
import { TL_PACK_HEADER_LABELS } from "./headerLabels";
import { TL_PACK_LEGEND_SLOTS } from "./legends";
import { TL_PACK_CLICK_SLOTS } from "./clicks";
import { TL_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "TL",
  records: {
    layerManifest: TL_PACK_MANIFEST,
    layerParamsSpec: TL_PACK_PARAMS,
    layerSourceInfo: TL_PACK_SOURCE_INFO,
    featurePanels: TL_PACK_PANELS,
    featureHeaderLabels: TL_PACK_HEADER_LABELS,
  },
  slots: {
    legends: TL_PACK_LEGEND_SLOTS,
    gisClickLayers: TL_PACK_CLICK_SLOTS,
    layerHosts: TL_PACK_HOST_SLOTS,
  },
};

export default pack;
