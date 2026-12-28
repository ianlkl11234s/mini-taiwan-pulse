/**
 * 已搬進國家包（延後載入）的圖層 key 與 popup 類型聯集，只有型別（B1 P5a）。
 * 登記簿（manifest、params、popup 標題…）的靜態物件不含這些 key；型別仍要涵蓋，讓既有的型別護欄（Record<…> 完整）不弱化。
 * ⚠️ 型別有 key 不代表執行期有值：國家包沒載入前讀不到，一律經 `getLayerEntry`／`ensureCountryPack`。
 * codemod（scripts/layers/move-country-pack.ts）搬新國家時會在這裡加一行。
 */

import type { CnLayerKey } from "./cn/keys";
import type { GbLayerKey } from "./gb/keys";
import type { IeLayerKey } from "./ie/keys";
import type { KrLayerKey } from "./kr/keys";
import type { CaLayerKey } from "./ca/keys";
import type { ThLayerKey } from "./th/keys";
import type { PhLayerKey } from "./ph/keys";
import type { VnLayerKey } from "./vn/keys";
import type { IdLayerKey } from "./id/keys";
import type { JpLayerKey } from "./jp/keys";
import type { NoDataKey } from "./no/keys";
import type { EeDataKey } from "./ee/keys";
import type { NlDataKey } from "./nl/keys";
import type { ChDataKey } from "./ch/keys";
import type { LuDataKey } from "./lu/keys";
import type { AtDataKey } from "./at/keys";
import type { FiDataKey } from "./fi/keys";
import type { DkDataKey } from "./dk/keys";
import type { MtDataKey } from "./mt/keys";
import type { SgLayerKey } from "./sg/keys";
import type { KhLayerKey } from "./kh/keys";
import type { TlLayerKey } from "./tl/keys";
import type { BnLayerKey } from "./bn/keys";
import type { MyDataKey } from "./my/keys";
import type { FrLayerKey } from "./fr/keys";
import type { LaLayerKey } from "./la/keys";
import type { MoLayerKey } from "./mo/keys";
import type { HkLayerKey } from "./hk/keys";
import type { UsLayerKey } from "./us/keys";
import type { UstAreaKey, UstDataKey, UstMetricKey } from "./ust/keys";
export type PackLayerKey =
  | never
  | CnLayerKey
  | GbLayerKey
  | IeLayerKey
  | KrLayerKey
  | CaLayerKey
  | ThLayerKey
  | PhLayerKey
  | VnLayerKey
  | IdLayerKey
  | JpLayerKey
  | NoDataKey
  | EeDataKey
  | NlDataKey
  | ChDataKey
  | LuDataKey
  | FrLayerKey
  | AtDataKey
  | FiDataKey
  | DkDataKey
  | MtDataKey
  | SgLayerKey
  | KhLayerKey
  | TlLayerKey
  | BnLayerKey
  | MyDataKey
  | InLayerKey
  | LaLayerKey
  | MoLayerKey
  | HkLayerKey
  | UsLayerKey
  | UstAreaKey
  | UstDataKey
  | UstMetricKey;

import type { CnPopupType } from "./cn/popupTypes";
import type { GbPopupType } from "./gb/popupTypes";
import type { IePopupType } from "./ie/popupTypes";
import type { KrPopupType } from "./kr/popupTypes";
import type { CaPopupType } from "./ca/popupTypes";
import type { ThPopupType } from "./th/popupTypes";
import type { PhPopupType } from "./ph/popupTypes";
import type { VnPopupType } from "./vn/popupTypes";
import type { IdPopupType } from "./id/popupTypes";
import type { JpPopupType } from "./jp/popupTypes";
import type { NoPopupType } from "./no/popupTypes";
import type { EePopupType } from "./ee/popupTypes";
import type { NlPopupType } from "./nl/popupTypes";
import type { ChPopupType } from "./ch/popupTypes";
import type { LuPopupType } from "./lu/popupTypes";
import type { AtPopupType } from "./at/popupTypes";
import type { FiPopupType } from "./fi/popupTypes";
import type { DkPopupType } from "./dk/popupTypes";
import type { MtPopupType } from "./mt/popupTypes";
import type { SgPopupType } from "./sg/popupTypes";
import type { KhPopupType } from "./kh/popupTypes";
import type { TlPopupType } from "./tl/popupTypes";
import type { BnPopupType } from "./bn/popupTypes";
import type { MyPopupType } from "./my/popupTypes";
import type { InLayerKey } from "./in/keys";
import type { InPopupType } from "./in/popupTypes";
import type { LaPopupType } from "./la/popupTypes";
import type { MoPopupType } from "./mo/popupTypes";
import type { HkPopupType } from "./hk/popupTypes";
import type { FrPopupType } from "./fr/popupTypes";
import type { UsPopupType } from "./us/popupTypes";
export type PackPopupType =
  | never
  | CnPopupType
  | GbPopupType
  | IePopupType
  | KrPopupType
  | CaPopupType
  | ThPopupType
  | PhPopupType
  | VnPopupType
  | IdPopupType
  | JpPopupType
  | NoPopupType
  | EePopupType
  | NlPopupType
  | ChPopupType
  | LuPopupType
  | FrPopupType
  | AtPopupType
  | FiPopupType
  | DkPopupType
  | MtPopupType
  | SgPopupType
  | KhPopupType
  | TlPopupType
  | BnPopupType
  | MyPopupType
  | InPopupType
  | LaPopupType
  | MoPopupType
  | HkPopupType
  | UsPopupType
  | UstAreaKey
  | UstDataKey
  | UstMetricKey;
