// 國道車速回放（FWY-1）Layer Host。

import { useFreewayGantryReplayLayer } from "../../hooks/useFreewayGantryReplayLayer";
import { FREEWAY_GANTRY_MODES, FREEWAY_GANTRY_REPLAY_KEY, FREEWAY_GANTRY_VEHICLES } from "../../data/freewayGantryReplayTypes";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { oneOfParam, paramBool, paramNum, paramStr, useLayerParams } from "../layerParamsAccess";

export const FreewayGantryReplayHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFreewayGantryReplayLayer");
  const K = FREEWAY_GANTRY_REPLAY_KEY;
  const values = useLayerParams(K);
  useFreewayGantryReplayLayer(deps.mapRef, deps.layerVisibility.freewayGantryReplay, {
    opacity: paramNum(values, K, "freewayGantryReplayOpacity"),
    width: paramNum(values, K, "freewayGantryReplayWidth"),
    mode: oneOfParam(paramStr(values, K, "freewayGantryReplayMode"), FREEWAY_GANTRY_MODES, "speed"),
    vehicle: oneOfParam(paramStr(values, K, "freewayGantryReplayVehicle"), FREEWAY_GANTRY_VEHICLES, "all"),
    showCross: paramBool(values, K, "freewayGantryReplayCross"),
  });
  return null;
};
