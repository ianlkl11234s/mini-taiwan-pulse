// ⚠️ 自動產生（move-country-pack.ts）：盧森堡國家包的進入點，只由 src/countries/packs.ts 動態 import。
import type { CountryPack } from "../types";
import { LU_PACK_MANIFEST } from "./manifest";
import { LU_PACK_PARAMS } from "./params";
import { LU_PACK_SOURCE_INFO } from "./sourceInfo";
import { LU_PACK_PANELS } from "./panels";
import { LU_PACK_HEADER_LABELS } from "./headerLabels";
import { LU_PACK_LEGEND_SLOTS } from "./legends";
import { LU_PACK_CLICK_SLOTS } from "./clicks";
import { LU_PACK_HOST_SLOTS } from "./hosts";

const pack: CountryPack = {
  country: "LU",
  records: {
    layerManifest: LU_PACK_MANIFEST,
    layerParamsSpec: LU_PACK_PARAMS,
    layerSourceInfo: LU_PACK_SOURCE_INFO,
    featurePanels: LU_PACK_PANELS,
    featureHeaderLabels: LU_PACK_HEADER_LABELS,
  },
  slots: {
    legends: LU_PACK_LEGEND_SLOTS,
    gisClickLayers: LU_PACK_CLICK_SLOTS,
    layerHosts: LU_PACK_HOST_SLOTS,
  },
};

export default pack;
