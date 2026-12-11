// ⚠️ 自動產生（move-country-pack.ts）：馬爾他國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { MT_PACK_MANIFEST } from "./manifest";
import { MT_PACK_PARAMS } from "./params";
import { MT_PACK_SOURCE_INFO } from "./sourceInfo";
import { MT_PACK_PANELS } from "./panels";
import { MT_PACK_HEADER_LABELS } from "./headerLabels";
import { MT_PACK_LEGEND_SLOTS } from "./legends";
import { MT_PACK_CLICK_SLOTS } from "./clicks";
import { MT_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "MT",
  records: {
    layerManifest: MT_PACK_MANIFEST,
    layerParamsSpec: MT_PACK_PARAMS,
    layerSourceInfo: MT_PACK_SOURCE_INFO,
    featurePanels: MT_PACK_PANELS,
    featureHeaderLabels: MT_PACK_HEADER_LABELS,
  },
  slots: {
    legends: MT_PACK_LEGEND_SLOTS,
    gisClickLayers: MT_PACK_CLICK_SLOTS,
    layerHosts: MT_PACK_HOST_SLOTS,
  },
};

export default pack;
