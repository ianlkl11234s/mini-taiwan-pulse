// ⚠️ 自動產生（move-country-pack.ts）：柬埔寨國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { KH_PACK_MANIFEST } from "./manifest";
import { KH_PACK_PARAMS } from "./params";
import { KH_PACK_SOURCE_INFO } from "./sourceInfo";
import { KH_PACK_PANELS } from "./panels";
import { KH_PACK_HEADER_LABELS } from "./headerLabels";
import { KH_PACK_LEGEND_SLOTS } from "./legends";
import { KH_PACK_CLICK_SLOTS } from "./clicks";
import { KH_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "KH",
  records: {
    layerManifest: KH_PACK_MANIFEST,
    layerParamsSpec: KH_PACK_PARAMS,
    layerSourceInfo: KH_PACK_SOURCE_INFO,
    featurePanels: KH_PACK_PANELS,
    featureHeaderLabels: KH_PACK_HEADER_LABELS,
  },
  slots: {
    legends: KH_PACK_LEGEND_SLOTS,
    gisClickLayers: KH_PACK_CLICK_SLOTS,
    layerHosts: KH_PACK_HOST_SLOTS,
  },
};

export default pack;
