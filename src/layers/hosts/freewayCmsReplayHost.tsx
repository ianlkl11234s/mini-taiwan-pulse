// 國道看板文字回放（FWY-5）Layer Host。

import { useFreewayCmsReplayLayer } from "../../hooks/useFreewayCmsReplayLayer";
import { FREEWAY_CMS_REPLAY_KEY } from "../../data/freewayCmsReplayTypes";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { paramNum, useLayerParams } from "../layerParamsAccess";

export const FreewayCmsReplayHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFreewayCmsReplayLayer");
  const K = FREEWAY_CMS_REPLAY_KEY;
  const values = useLayerParams(K);
  useFreewayCmsReplayLayer(deps.mapRef, deps.layerVisibility.freewayCmsReplay, {
    opacity: paramNum(values, K, "freewayCmsReplayOpacity"),
    size: paramNum(values, K, "freewayCmsReplaySize"),
  });
  return null;
};
