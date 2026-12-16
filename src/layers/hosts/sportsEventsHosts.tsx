// 運動休閒・賽事活動的 Layer Host：運動賽事場館（公開靜態檔，前端依篩選重算場數）＋場館↔路線高亮。

import { useSportsEventsLayer } from "../../hooks/useSportsEventsLayer";
import { useSportsEventRouteHighlight } from "../../hooks/useSportsEventRouteHighlight";
import { asSportsEventPeriod } from "../../data/sportsEventTypes";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { paramStr, useKeyOverlayParams, useLayerParams } from "../layerParamsAccess";

/** 類別、狀態、期間、月份四組篩選交給 hook，逐館重算場數（樣式在 overlayRegistry） */
export const SportsEventsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useSportsEventsLayer");
  const values = useLayerParams("sportsEvents");
  const p = useKeyOverlayParams("sportsEvents");
  useSportsEventsLayer(deps.mapRef, deps.layerVisibility.sportsEvents, {
    categoryMask: p.sportsEventsCategoryMask,
    statusMask: p.sportsEventsStatusMask,
    monthMask: p.sportsEventsMonthMask,
    period: asSportsEventPeriod(paramStr(values, "sportsEvents", "sportsEventsPeriod")),
  });
  return null;
};

/** hover／點選場館 → 高亮該場館的賽事路線（跨 sportsEvents 與 sportsEventRoutes，沒有自己的 layer key） */
export const SportsEventRouteHighlightHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useSportsEventRouteHighlight");
  useSportsEventRouteHighlight(deps.mapRef, deps.featureInfo);
  return null;
};
