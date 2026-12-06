// ⚠️ 自動產生（move-country-pack.ts）：丹麥國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { DK_PACK_MANIFEST } from "./manifest";
import { DK_PACK_PARAMS } from "./params";
import { DK_PACK_SOURCE_INFO } from "./sourceInfo";
import { DK_PACK_PANELS } from "./panels";
import { DK_PACK_HEADER_LABELS } from "./headerLabels";
import { DK_PACK_LEGEND_SLOTS } from "./legends";
import { DK_PACK_CLICK_SLOTS } from "./clicks";
import { DK_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "DK",
  records: {
    layerManifest: DK_PACK_MANIFEST,
    layerParamsSpec: DK_PACK_PARAMS,
    layerSourceInfo: DK_PACK_SOURCE_INFO,
    featurePanels: DK_PACK_PANELS,
    featureHeaderLabels: DK_PACK_HEADER_LABELS,
  },
  slots: {
    legends: DK_PACK_LEGEND_SLOTS,
    gisClickLayers: DK_PACK_CLICK_SLOTS,
    layerHosts: DK_PACK_HOST_SLOTS,
  },
};

export default pack;
