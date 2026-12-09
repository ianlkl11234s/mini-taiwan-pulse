// 衛星植被擾動（實驗，模擬面板，站主限定）：NASA OPERA DIST 兩個 GIBS 外部 raster 的 Layer Host。
// #3 事件面、#4 地震崩塌面＋影像走 OVERLAY_REGISTRY，不在這裡。

import { useOperaDistGibsLayer } from "../../hooks/useOperaDistGibsLayer";
import { RASTER } from "../../map/mapStyleScale";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { useKeyOverlayParams } from "../layerParamsAccess";

/** 年度植被擾動（DIST-ANN；年份選單，不接時間軸） */
export const OperaDistAnnualHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useOperaDistGibsLayer:annual");
  const p = useKeyOverlayParams("operaDistAnnual");
  useOperaDistGibsLayer({
    mapRef: deps.mapRef,
    kind: "annual",
    visible: deps.layerVisibility.operaDistAnnual,
    opacity: p.operaDistAnnualOpacity ?? RASTER.opacity,
    yearIdx: p.operaDistAnnualYearIdx,
  });
  return null;
};

/** 每日植被擾動警報（DIST-ALERT；日期＝時間軸台北日期，hook 內訂閱 clock） */
export const OperaDistAlertHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useOperaDistGibsLayer:alert");
  const p = useKeyOverlayParams("operaDistAlert");
  useOperaDistGibsLayer({
    mapRef: deps.mapRef,
    kind: "alert",
    visible: deps.layerVisibility.operaDistAlert,
    opacity: p.operaDistAlertOpacity ?? RASTER.opacity,
  });
  return null;
};
