// 運動休閒・賽事活動：集會與活動（R2 每日快照，前端依篩選重算場數）。

import { usePublicGatheringsLayer } from "../../hooks/usePublicGatheringsLayer";
import { asGatheringPeriod } from "../../data/publicGatheringTypes";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { paramStr, useKeyOverlayParams, useLayerParams } from "../layerParamsAccess";

export const PublicGatheringsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("usePublicGatheringsLayer");
  const values = useLayerParams("publicGatherings");
  const p = useKeyOverlayParams("publicGatherings");
  usePublicGatheringsLayer(deps.mapRef, deps.layerVisibility.publicGatherings, {
    categoryMask: p.publicGatheringsCategoryMask,
    period: asGatheringPeriod(paramStr(values, "publicGatherings", "publicGatheringsPeriod")),
    trafficOnly: p.publicGatheringsTrafficOnly === 1,
  });
  return null;
};
