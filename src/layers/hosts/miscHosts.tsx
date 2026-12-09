// 衛星 / 路況 / 火災 / 清潔隊 / 殯葬密度 / 溫度網格的 Layer Host（AR-22 P2）
// —— App.tsx 原 L1204-1332（分佈在多個主題段，本檔只是收納，順序以 registry 為準）

import { useSatellitesLayer } from "../../hooks/useSatellitesLayer";
import { useMemo } from "react";
import { useRoadEventsLayer } from "../../hooks/useRoadEventsLayer";
import { useRoadExcavationLayer } from "../../hooks/useRoadExcavationLayer";
import { selectedMultiSelectValues } from "../../data/multiSelectMapbox";
import { COUNTY_IDS, PIPE_GROUP_IDS, STATUS_DEFAULT_IDS, STATUS_IDS, selectionOrNull } from "../../data/roadExcavationTypes";
import { useFireEventsLayer } from "../../hooks/useFireEventsLayer";
import { useFireEventsLongTermLayer } from "../../hooks/useFireEventsLongTermLayer";
import { useFireLatestLayer } from "../../hooks/useFireLatestLayer";
import { useWasteCleaningSquadLayer } from "../../hooks/useWasteCleaningSquadLayer";
import { useFreewayLayer } from "../../hooks/useFreewayLayer";
import { useRoadCongestionLayer } from "../../hooks/useRoadCongestionLayer";
import { useFuneralDensityLayer } from "../../hooks/useFuneralDensityLayer";
import { useTemperatureGridLayer } from "../../hooks/useTemperatureGridLayer";
import { resolveTemperatureGridDisplay } from "../../map/temperatureGridLayerFactory";
import { bumpHostRender, type LayerHostComponent, type LayerHostDeps } from "../layerHostDeps";
import { paramBool, paramNum, useKeyOverlayParams, useLayerParams } from "../layerParamsAccess";

/**
 * 衛星圖層（Supabase satellite_classified + SGP4 即時計算）。
 * ⚠️ `satOpacity` 掛在 **`satellitesYaogan`** 這個 key 下（16 個國家/星系共用一份）——
 * 逐字照抄 `useLayerParamsRuntime` 的第二通道來源。
 */
export const SatellitesHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useSatellitesLayer");
  const values = useLayerParams("satellitesYaogan");
  const v = deps.layerVisibility;
  useSatellitesLayer(deps.mapRef, {
    visibility: {
      china_yaogan: v.satellitesYaogan,
      china_jilin: v.satellitesJilin,
      china_gaofen: v.satellitesGaofen,
      china_tjs: v.satellitesTJS,
      china_beidou: v.satellitesBeidou,
      china_shiyan: v.satellitesShiyan,
      taiwan: v.satellitesTaiwan,
      usa: v.satellitesUSA,
      japan: v.satellitesJapan,
      russia: v.satellitesRussia,
      india: v.satellitesIndia,
      korea: v.satellitesKorea,
      france: v.satellitesFrance,
      germany: v.satellitesGermany,
      italy: v.satellitesItaly,
      israel: v.satellitesIsrael,
    },
    opacity: paramNum(values, "satellitesYaogan", "satOpacity"),
    consoleFilter: deps.satConsoleOpen
      ? { featuredNorads: deps.maneuverNorads, showAllOrbits: deps.satShowAllOrbits }
      : null,
    isDarkTheme: deps.isDarkTheme,
  });
  return null;
};

/** TDX 即時路況事件 timeline */
export const RoadEventsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useRoadEventsLayer");
  const values = useLayerParams("roadEvents");
  const p = useKeyOverlayParams("roadEvents");
  useRoadEventsLayer(
    deps.mapRef,
    deps.layerVisibility.roadEvents,
    paramNum(values, "roadEvents", "reOpacity"),
    deps.isDarkTheme,
    p.roadEventsCatMask,
  );
  return null;
};

/** 道路挖掘施工 timeline：日期變才打 RPC；時間點過濾與三個多選篩選都走 Mapbox filter */
export const RoadExcavationHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useRoadExcavationLayer");
  const values = useLayerParams("roadExcavation");
  const p = useKeyOverlayParams("roadExcavation");
  const countyMask = p.roadExcavationCountyMask;
  const pipeMask = p.roadExcavationPipeMask;
  const statusMask = p.roadExcavationStatusMask;
  const filter = useMemo(() => {
    const pick = (mask: number | undefined, ids: readonly string[], fallback: readonly string[]) =>
      mask === undefined || !Number.isFinite(mask) ? [...fallback] : selectedMultiSelectValues(mask, ids);
    return {
      statuses: selectionOrNull(pick(statusMask, STATUS_IDS, STATUS_DEFAULT_IDS), STATUS_IDS),
      pipes: selectionOrNull(pick(pipeMask, PIPE_GROUP_IDS, PIPE_GROUP_IDS), PIPE_GROUP_IDS),
      counties: selectionOrNull(pick(countyMask, COUNTY_IDS, COUNTY_IDS), COUNTY_IDS),
    };
  }, [countyMask, pipeMask, statusMask]);
  useRoadExcavationLayer(deps.mapRef, deps.layerVisibility.roadExcavation, {
    opacity: paramNum(values, "roadExcavation", "roadExcavationOpacity"),
    scale: paramNum(values, "roadExcavation", "roadExcavationScale"),
    isDark: deps.isDarkTheme,
    filter,
  });
  return null;
};

/**
 * 火災歷史事件：一次只掛一個驅動（長期時間條 1b，2026-11-20）。
 * - 歷史模式：沿用 useFireEventsLayer，由歷史時間軸的年／月／日驅動（第 3 階段拿掉開關前維持原行為）。
 * - 即時模式：useFireEventsLongTermLayer，由長期時間條（longTermBarStore）驅動。
 * 兩者寫同一個 source；依模式換元件，舊驅動先卸載、新驅動再掛上，不會兩套同時寫。
 */
export const FireEventsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFireEventsLayer");
  // ⚠️ 不可把 deps 整包當子元件 prop：layerVisibility 是追蹤式視圖，成為 prop 會被 React dev 列舉成「訂閱全部 key」
  //（見 LayerHost.tsx HostSlot）。開關在 Host 本身讀，子元件只拿需要的欄位。
  const visible = deps.layerVisibility.fireEvents;
  return deps.appMode === "historical"
    ? (
      <FireEventsHistoricalDriver
        mapRef={deps.mapRef} visible={visible} isDarkTheme={deps.isDarkTheme}
        year={deps.historicalYear} month={deps.historicalMonth} day={deps.historicalDay} granularity={deps.historicalGranularity}
      />
    )
    : <FireEventsLongTermDriver mapRef={deps.mapRef} visible={visible} isDarkTheme={deps.isDarkTheme} />;
};

interface FireDriverProps {
  mapRef: LayerHostDeps["mapRef"];
  visible: boolean;
  isDarkTheme: boolean;
}

function FireEventsHistoricalDriver({ mapRef, visible, isDarkTheme, year, month, day, granularity }: FireDriverProps & {
  year: number; month: number; day: number; granularity: LayerHostDeps["historicalGranularity"];
}) {
  const p = useKeyOverlayParams("fireEvents");
  useFireEventsLayer(mapRef, visible, year, month, day, granularity, isDarkTheme, p.fireEventsOpacity ?? 1, p.fireEventsCatMask);
  return null;
}

function FireEventsLongTermDriver({ mapRef, visible, isDarkTheme }: FireDriverProps) {
  const p = useKeyOverlayParams("fireEvents");
  useFireEventsLongTermLayer(mapRef, visible, isDarkTheme, p.fireEventsOpacity ?? 1, p.fireEventsCatMask);
  return null;
}

/** 火災最新年度（任何模式可見，不需歷史時間軸） */
export const FireLatestHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFireLatestLayer");
  const p = useKeyOverlayParams("fireLatest");
  useFireLatestLayer(
    deps.mapRef,
    deps.layerVisibility.fireLatest,
    deps.isDarkTheme,
    p.fireLatestOpacity ?? 1,
    p.fireLatestScale ?? 1,
    p.fireLatestCatMask,
  );
  return null;
};

/** 全國清潔隊辦公點 359 / 23 縣市（spatial.waste_cleaning_squads） */
export const WasteCleaningSquadHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useWasteCleaningSquadLayer");
  useWasteCleaningSquadLayer(
    deps.mapRef,
    deps.layerVisibility.wasteCleaningSquads,
    deps.isDarkTheme,
  );
  return null;
};

/** Freeway congestion（動態 timeline 回放） */
export const FreewayHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFreewayLayer");
  const p = useKeyOverlayParams("freewayCongestion");
  useFreewayLayer(
    deps.mapRef,
    deps.layerVisibility.freewayCongestion,
    p.freewayWidth ?? 1,
    deps.isDarkTheme,
    p.freewayCongestionOpacity ?? 1,
  );
  return null;
};

/** 省道路況 v1（PMTiles + feature-state 染色） */
export const RoadCongestionHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useRoadCongestionLayer");
  const p = useKeyOverlayParams("roadCongestion");
  useRoadCongestionLayer(
    deps.mapRef,
    deps.layerVisibility.roadCongestion,
    p.roadCongestionWidth ?? 1,
    p.roadCongestionOpacity ?? 0.85,
  );
  return null;
};

/** 殯葬業者區級密度（無幾何 → join 鄉鎮界 PMTiles + feature-state 染色） */
export const FuneralDensityHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useFuneralDensityLayer");
  const p = useKeyOverlayParams("funeralOperatorDensity");
  useFuneralDensityLayer(
    deps.mapRef,
    deps.layerVisibility.funeralOperatorDensity,
    p.funeralOperatorDensityOpacity ?? 0.6,
  );
  return null;
};

/**
 * 溫度網格 2D（Mapbox fill + feature-state 染色，與 3D 溫度波共用資料）。
 * R6 段 1：溫度波「立體效果」關閉時也由這裡畫平面網格（見 resolveTemperatureGridDisplay）。
 */
export const TemperatureGridHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useTemperatureGridLayer");
  const values = useLayerParams("temperatureGrid");
  const waveValues = useLayerParams("temperatureWave");
  const display = resolveTemperatureGridDisplay({
    gridOn: deps.layerVisibility.temperatureGrid,
    waveOn: deps.layerVisibility.temperatureWave,
    tempExtruded: paramBool(waveValues, "temperatureWave", "tempExtruded"),
    gridOpacity: paramNum(values, "temperatureGrid", "tempGridOpacity"),
    waveOpacity: paramNum(waveValues, "temperatureWave", "tempOpacity"),
  });
  useTemperatureGridLayer(
    deps.mapRef,
    deps.temperatureData,
    display.visible,
    display.opacity,
  );
  return null;
};
