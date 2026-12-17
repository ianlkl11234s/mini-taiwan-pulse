// ⚠️ 自動產生（move-country-pack.ts）：新加坡國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { SG_PACK_MANIFEST } from "./manifest";
import { SG_PACK_PARAMS } from "./params";
import { SG_PACK_SOURCE_INFO } from "./sourceInfo";
import { SG_PACK_PANELS } from "./panels";
import { SG_PACK_HEADER_LABELS } from "./headerLabels";
import { SG_PACK_LEGEND_SLOTS } from "./legends";
import { SG_PACK_CLICK_SLOTS } from "./clicks";
import { SG_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "SG",
  records: {
    layerManifest: SG_PACK_MANIFEST,
    layerParamsSpec: SG_PACK_PARAMS,
    layerSourceInfo: SG_PACK_SOURCE_INFO,
    featurePanels: SG_PACK_PANELS,
    featureHeaderLabels: SG_PACK_HEADER_LABELS,
  },
  slots: {
    legends: SG_PACK_LEGEND_SLOTS,
    gisClickLayers: SG_PACK_CLICK_SLOTS,
    layerHosts: SG_PACK_HOST_SLOTS,
  },
};

export default pack;
