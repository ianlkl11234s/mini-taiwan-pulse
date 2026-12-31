import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap, MapLayerMouseEvent, MapMouseEvent } from "mapbox-gl";
import type { Flight, RailTrain, BusVehicle, FeatureInfo, LayerVisibility, RealEstateTooltipInfo } from "../types";
import { gisHitCandidates, gisHitProperties } from "../map/gisClickQuery";
import { requireH3 } from "../map/h3Runtime";
import { pickTransitReachCell } from "../data/transitReachStore";
import { pickFreewayTdcsCar } from "../data/freewayTdcsSimStore";
import { pickTransitAccessCell } from "../data/transitAccessStore";
// C1b：3D 模組按需載入 —— 未載入代表該圖層從沒開過，點擊時直接跳過
import { historicalFlightTrailsModule, realEstatePointsModule } from "../map/lazyThreeLayers";
import type { FlightScene } from "../three/FlightScene";
import type { ShipScene } from "../three/ShipScene";
import { pelyrTrails } from "../state/pelyrTrails";
import type { RailScene } from "../three/RailScene";
import type { BusScene } from "../three/BusScene";
import type { ReservoirScene } from "../three/ReservoirScene";
import type { WasteScheduleScene, ScheduleDebugFrame } from "../three/WasteScheduleScene";
import type { WasteTruckScene } from "../three/WasteTruckScene";
import { pickFlatTrain, pickFlatWasteTruck, railTrainKey, setFlatMovingSelection, wasteTruckKey } from "../map/flatMovingController";
import { layerParamRefs } from "../state/layerParamRefs";
import { reservoirFeatureProps } from "../data/reservoirStatusLoader";
import { sampleClimateFields } from "../data/climateFieldSampler";
import { sampleRasterProbes } from "../data/rasterProbeSampler";
import { pickTwMarineHeatCells } from "./useTwMarineHeatLayer";
import { trackMapEvent } from "../lib/googleAnalytics";
import { sessionTracker } from "../lib/sessionTracker";
import { hydrateGfwGridDetail, hydrateGfwTrackDetail, needsGfwGridDetailHydration } from "../data/gfwHourlyDetailLoader";
import { beginGfwV4TrackPick } from "../data/gfwV4TrackPicking";
import { bridgeResilienceOrigin } from "../data/bridgeResilienceStore";
import { selectBridgeResilienceOrigin } from "../state/bridgeResilienceDestinationRetry";
import { BRIDGE_RESILIENCE_LAYER_IDS } from "../data/bridgeResilienceTypes";
import { fieldSampleLayerOn, globeClaimsFieldClick } from "../map/globeOverviewModel";

interface TooltipInfo {
  flight: Flight;
  x: number;
  y: number;
  altitude: number | null;
}

interface TrainTooltipInfo {
  train: RailTrain;
  x: number;
  y: number;
}

interface BusTooltipInfo {
  bus: BusVehicle;
  x: number;
  y: number;
}

export interface WasteScheduleTooltipInfo {
  frame: ScheduleDebugFrame;
  x: number;
  y: number;
}

/**
 * 地圖上的點選狀態可能來自 FeatureInfoPanel、Three.js picker 或 hover tooltip。
 * 它們都屬於同一個「目前選取」範圍；Esc 應一次結束，而非只取消飛機跟隨。
 */
export interface MapSelectionDismissActions {
  setFeatureInfo: (value: FeatureInfo | null) => void;
  setTooltipInfo: (value: TooltipInfo | null) => void;
  setTrainTooltipInfo: (value: TrainTooltipInfo | null) => void;
  setBusTooltipInfo: (value: BusTooltipInfo | null) => void;
  setWasteScheduleTooltipInfo: (value: WasteScheduleTooltipInfo | null) => void;
  setRealEstateTooltipInfo: (value: RealEstateTooltipInfo | null) => void;
  setSelectedFlightId: (value: string | null) => void;
}

/** 供 Esc 與測試共用，避免日後新增一種 tooltip 卻只清掉一半狀態。 */
export function clearMapSelection({
  setFeatureInfo,
  setTooltipInfo,
  setTrainTooltipInfo,
  setBusTooltipInfo,
  setWasteScheduleTooltipInfo,
  setRealEstateTooltipInfo,
  setSelectedFlightId,
}: MapSelectionDismissActions): void {
  setFeatureInfo(null);
  setTooltipInfo(null);
  setTrainTooltipInfo(null);
  setBusTooltipInfo(null);
  setWasteScheduleTooltipInfo(null);
  setRealEstateTooltipInfo(null);
  setSelectedFlightId(null);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable
    || target.tagName === "INPUT"
    || target.tagName === "TEXTAREA"
    || target.tagName === "SELECT";
}

export function useMapInteraction(
  mapRef: React.RefObject<MapboxMap | null>,
  flightSceneRef: React.RefObject<FlightScene | null>,
  flightsRef: React.RefObject<Flight[]>,
  timeRef: React.RefObject<number>,
  railSceneRef?: React.RefObject<RailScene | null>,
  busSceneRef?: React.RefObject<BusScene | null>,
  shipSceneRef?: React.RefObject<ShipScene | null>,
  layerVisibilityRef?: React.RefObject<LayerVisibility>,
  reservoirSceneRef?: React.RefObject<ReservoirScene | null>,
  wasteScheduleSceneRef?: React.RefObject<WasteScheduleScene | null>,
  touristShuttleSceneRef?: React.RefObject<BusScene | null>,
  busIntercitySceneRef?: React.RefObject<BusScene | null>,
  wasteTruckSceneRef?: React.RefObject<WasteTruckScene | null>,
) {
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [tooltipInfo, setTooltipInfo] = useState<TooltipInfo | null>(null);
  const [trainTooltipInfo, setTrainTooltipInfo] = useState<TrainTooltipInfo | null>(null);
  const [busTooltipInfo, setBusTooltipInfo] = useState<BusTooltipInfo | null>(null);
  const [wasteScheduleTooltipInfo, setWasteScheduleTooltipInfo] = useState<WasteScheduleTooltipInfo | null>(null);
  const [realEstateTooltipInfo, setRealEstateTooltipInfo] = useState<RealEstateTooltipInfo | null>(null);
  const [featureInfo, setFeatureInfo] = useState<FeatureInfo | null>(null);
  const clickBoundRef = useRef(false);
  const featureRequestRef = useRef(0);
  /** 另一個點擊擁有者（例如分析結果面板）接手了這次點擊：作廢 raster／GFW 等仍在路上的非同步 probe，
   *  免得它們晚回來把面板蓋掉。以 ref 保存，呼叫端拿到的是穩定 identity。 */
  const invalidateFeatureRequestRef = useRef(() => { ++featureRequestRef.current; });
  /** 比較右圖等其他選取來源共用同一個代號：右圖點擊取號後，主地圖再點一次就會讓右圖仍在路上的 probe 失效 */
  const featureRequestTokenRef = useRef({
    begin: () => ++featureRequestRef.current,
    isCurrent: (token: number) => token === featureRequestRef.current,
  });
  /** 沒有任何圖層接手的點擊（地球總覽 §5.47 用來點國家）：資料圖層、立體物件、raster／氣候讀值都沒命中才呼叫。 */
  const unclaimedClickRef = useRef<((e: MapMouseEvent) => void) | null>(null);
  /** 地球總覽顯示中才有值：這次點擊落在哪個「有資料的國家」（不消耗標籤按下記錄）；用來在全畫面讀值圖層之前先開國家卡（§5.47 點擊優先順序）。 */
  const globeCountryPeekRef = useRef<((e: MapMouseEvent) => string | null) | null>(null);

  const bindEvents = (map: MapboxMap) => {
    if (clickBoundRef.current) return;
    clickBoundRef.current = true;

    map.on("click", (e) => {
      const featureRequest = ++featureRequestRef.current;
      const container = map.getContainer();
      const w = container.clientWidth;
      const h = container.clientHeight;

      const vis = layerVisibilityRef?.current;

      // Pick the elevated 3D geometry, not an invisible ground projection.
      for (const country of ["TW", "JP"] as const) {
        const layerType = country === "TW" ? "historicalFlightTrails" : "jpHistoricalFlightTrails";
        if (!vis?.[layerType]) continue;
        const hit = historicalFlightTrailsModule.get()?.pickHistoricalFlightTrail(map, country, e.point.x, e.point.y, w, h) ?? null;
        if (hit) {
          trackMapEvent("feature_click", layerType);
          setFeatureInfo(country === "TW"
            ? { layerType: "historicalFlightTrails", properties: hit.properties ?? {} }
            : { layerType: "jpHistoricalFlightTrails", properties: hit.properties ?? {} });
          setTooltipInfo(null);
          setTrainTooltipInfo(null);
          setBusTooltipInfo(null);
          return;
        }
      }

      // 先嘗試拾取列車（僅在 rail 圖層開啟時）
      // R6 段 3：立體效果關時 RailScene 不再更新（位置是舊的），改從 Mapbox 平面層拾取；tooltip 相同
      // 列車隱藏（railTrainVisible=false）時 RailScene 不再清空舊位置，不可拾取殘留列車
      if (vis?.rail && layerParamRefs.railTrainVisible.current) {
        const railScene = railSceneRef?.current;
        const flat = !layerParamRefs.railTrain3D.current;
        if (flat || railScene) {
          const train = flat
            ? pickFlatTrain(map, e.point.x, e.point.y)
            : railScene!.pickTrain(e.point.x, e.point.y, w, h);
          if (train) {
            trackMapEvent("feature_click", "rail");
            setFlatMovingSelection("rail", railTrainKey(train));
            setTrainTooltipInfo({ train, x: e.point.x, y: e.point.y });
            setTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取垃圾車表定（debug 點選看哪條路線 / 班次）
      if (vis?.wasteSchedule) {
        const ws = wasteScheduleSceneRef?.current;
        if (ws) {
          const frame = ws.pickRoute(e.point.x, e.point.y, w, h);
          if (frame) {
            trackMapEvent("feature_click", "wasteSchedule");
            setWasteScheduleTooltipInfo({ frame, x: e.point.x, y: e.point.y });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            setBusTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取垃圾車實跡（W2）——「表定模擬車可點、GPS 真車不可點」的族群不一致收尾。
      // `WasteTruckScene.pickTruck` 早就寫好了（逐行同 pickRoute），從來沒有人呼叫它；
      // audit 只 grep 了 wasteTruckCustomLayer.ts 才判定「無 pick」。
      // 走 setFeatureInfo 而非 tooltip：欄位是車號／縣市／路線這種查詢型資訊，
      // 且 repo 內同為「會移動的 Three.js 物件開 FeatureInfoPanel」的前例就是上方的
      // `ship` 分支。座標用點擊位置（pickTruck 只回 row，不回插值後的經緯）。
      if (vis?.wasteTruck) {
        const truckScene = wasteTruckSceneRef?.current;
        // R6 段 3：立體效果關時改從 Mapbox 平面層拾取（Scene 不再更新）；featureInfo 相同
        const flat = !layerParamRefs.wasteTruck3D.current;
        if (flat || truckScene) {
          const row = flat
            ? pickFlatWasteTruck(map, e.point.x, e.point.y)
            : truckScene!.pickTruck(e.point.x, e.point.y, w, h);
          if (row) {
            trackMapEvent("feature_click", "wasteTruck");
            setFlatMovingSelection("wasteTruck", wasteTruckKey(row));
            setFeatureInfo({
              layerType: "wasteTruck",
              properties: {
                vehicle_no: row.vehicle_no,
                city: row.city,
                route_id: row.route_id,
              },
              coords: [e.lngLat.lng, e.lngLat.lat],
            });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            setBusTooltipInfo(null);
            setWasteScheduleTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取公車（僅在 busLive 圖層開啟時）
      if (vis?.busLive) {
        const busScene = busSceneRef?.current;
        if (busScene) {
          const bus = busScene.pickBus(e.point.x, e.point.y, w, h);
          if (bus) {
            trackMapEvent("feature_click", "busLive");
            setBusTooltipInfo({ bus, x: e.point.x, y: e.point.y });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取公路客運（僅在 busIntercityLive 圖層開啟時，共用 bus tooltip）
      // W2：三個 BusScene 族群（市區 / 客運 / 台灣好行）本來只有兩個接了 pick，
      // 客運是全站唯一「會動但完全點不到」的運具 —— 逐行比照上下兩個分支補齊。
      if (vis?.busIntercityLive) {
        const intercityScene = busIntercitySceneRef?.current;
        if (intercityScene) {
          const bus = intercityScene.pickBus(e.point.x, e.point.y, w, h);
          if (bus) {
            trackMapEvent("feature_click", "busIntercityLive");
            setBusTooltipInfo({ bus, x: e.point.x, y: e.point.y });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取台灣好行（僅在 touristShuttleLive 圖層開啟時，共用 bus tooltip）
      if (vis?.touristShuttleLive) {
        const shuttleScene = touristShuttleSceneRef?.current;
        if (shuttleScene) {
          const bus = shuttleScene.pickBus(e.point.x, e.point.y, w, h);
          if (bus) {
            trackMapEvent("feature_click", "touristShuttleLive");
            setBusTooltipInfo({ bus, x: e.point.x, y: e.point.y });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            return;
          }
        }
      }


      // 嘗試拾取船舶（以目前船頭圓點為準）
      if (vis?.ships) {
        const shipScene = shipSceneRef?.current;
        if (shipScene) {
          const hit = shipScene.pickShip(e.point.x, e.point.y, w, h);
          if (hit) {
            trackMapEvent("feature_click", "ships");
            setFeatureInfo({
              layerType: "ship",
              properties: {
                mmsi: hit.ship.mmsi,
                ship_name: hit.ship.name,
                vessel_type: hit.ship.vessel_type,
                lat: hit.lat,
                lon: hit.lng,
                timestamp: hit.timestamp,
              },
              coords: [hit.lng, hit.lat],
            });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            setBusTooltipInfo(null);
            setWasteScheduleTooltipInfo(null);
            return;
          }
        }
      }

      // 日本周邊船舶（航跡版）；航跡未部署時 active=false，改由 gisClickRegistry 的點圖層接手
      if (vis?.pelyrVessels && pelyrTrails.active) {
        const hit = pelyrTrails.scene?.pickShip(e.point.x, e.point.y, w, h);
        const info = hit && pelyrTrails.getInfo?.(hit.ship.mmsi, hit.timestamp);
        if (hit && info) {
          trackMapEvent("feature_click", "pelyrVessels");
          setFeatureInfo({ layerType: "pelyrVessel", properties: info, coords: [hit.lng, hit.lat] });
          setTooltipInfo(null);
          setTrainTooltipInfo(null);
          setBusTooltipInfo(null);
          setWasteScheduleTooltipInfo(null);
          return;
        }
      }

      // 再嘗試拾取飛機（僅在 flights 圖層開啟時）
      if (vis?.flights) {
        const scene = flightSceneRef.current;
        if (scene) {
          const flightId = scene.pickFlight(e.point.x, e.point.y, w, h);
          if (flightId) {
            const flight = flightsRef.current.find((f) => f.fr24_id === flightId);
            if (flight) {
              let altitude: number | null = null;
              const t = timeRef.current;
              for (let i = flight.path.length - 1; i >= 0; i--) {
                if (flight.path[i]![3] <= t) { altitude = Math.round(flight.path[i]![2]); break; }
              }
              trackMapEvent("feature_click", "flights");
              setTooltipInfo({ flight, x: e.point.x, y: e.point.y, altitude });
              setTrainTooltipInfo(null);
              return;
            }
          }
        }
      }

      // 嘗試拾取水庫 3D 水位計（waterReservoirs 開且立體效果開；R6 段 2：關掉立體後 scene 仍在，
      // 隱形水位計不可攔截點擊 —— 平面圓點由下方 GIS_LAYERS 的 water-reservoir-status-circle 接手）
      if (vis?.waterReservoirs && layerParamRefs.waterReservoirs3D.current) {
        const reservoirScene = reservoirSceneRef?.current;
        if (reservoirScene) {
          const hit = reservoirScene.pickReservoir(e.point.x, e.point.y, w, h);
          if (hit) {
            // 與平面圓點同一組欄位（容量用萬 m³ 原值，舊版 ×10000 後被面板標成萬 m³）
            trackMapEvent("feature_click", "waterDam");
            setFeatureInfo({ layerType: "waterDam", properties: reservoirFeatureProps(hit) });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            setBusTooltipInfo(null);
            return;
          }
        }
      }

      // 嘗試拾取房地產交易點（三型別共用同一個 WebGL CustomLayer 與同一份 buffer）
      // W2：`App.tsx` 的 kind==="point" tooltip 分支一直都在，但 picking 在改成
      // CustomLayer 時被拿掉（舊註解「待補 GPU/空間索引 picking」）→ 死 UI。
      // 這裡用 CPU 端逐點投影補回（見 RealEstatePointsScene.pickPoint）。
      // ⚠️ 只帶 buffer 內真實存在的欄位；地址／行政區／總價／坪數不在二進位格式裡。
      if (vis?.realEstateRentalPoint || vis?.realEstateSalePoint || vis?.realEstatePresalePoint) {
        const reScene = realEstatePointsModule.get()?.getRealEstatePointsScene(map) ?? null;
        if (reScene) {
          const hit = reScene.pickPoint(e.point.x, e.point.y, w, h);
          if (hit) {
            setRealEstateTooltipInfo({
              x: e.point.x,
              y: e.point.y,
              kind: "point",
              properties: {
                type: hit.type,
                price_per_sqm: hit.pricePerSqm,
                trade_ts: hit.tradeTs,
              },
            });
            setTooltipInfo(null);
            setTrainTooltipInfo(null);
            setBusTooltipInfo(null);
            setWasteScheduleTooltipInfo(null);
            return;
          }
        }
      }

      // Formal GFW v4 是 WebGL CustomLayer，不能走 queryRenderedFeatures。
      // 以目前 applied typed frame 做 5px nearest，再向 Worker 只取該點 popup metadata。
      const gfwV4Pick = vis?.gfwHourlyTracks ? beginGfwV4TrackPick(map, e.point, 5) : null;
      if (gfwV4Pick) {
        setTooltipInfo(null);
        setTrainTooltipInfo(null);
        setBusTooltipInfo(null);
        setWasteScheduleTooltipInfo(null);
        setRealEstateTooltipInfo(null);
        setFeatureInfo(null);
        void gfwV4Pick.result.then((picked) => {
          if (featureRequest !== featureRequestRef.current || !picked?.isCurrent()) return;
          const properties = picked.feature.properties ?? {};
          const coords = picked.feature.geometry.coordinates as [number, number];
          const needsDetail = typeof properties.track_id === "string" && typeof properties.vessels_json !== "string";
          setFeatureInfo({ layerType: "gfwHourlyTrack", properties: needsDetail ? { ...properties, detail_status: "loading" } : properties, coords });
          if (needsDetail) {
            void hydrateGfwTrackDetail(properties).then((hydrated) => {
              if (featureRequest !== featureRequestRef.current) return;
              setFeatureInfo({ layerType: "gfwHourlyTrack", properties: hydrated, coords });
            }).catch(() => {
              if (featureRequest !== featureRequestRef.current) return;
              setFeatureInfo({ layerType: "gfwHourlyTrack", properties: { ...properties, detail_status: "error", detail_error: "完整詳情載入失敗" }, coords });
            });
          }
          sessionTracker.log("feature_click", { layerType: "gfwHourlyTrack" });
        });
        return;
      }

      // 未命中 Three.js 物件 → 清空 tooltip，查詢 GIS 圖層
      setTooltipInfo(null);
      setTrainTooltipInfo(null);
      setBusTooltipInfo(null);
      setWasteScheduleTooltipInfo(null);
      setRealEstateTooltipInfo(null);

      {
        // 查詢 Mapbox GIS 層（接線表 = GIS_LAYERS，見 map/gisClickRegistry.ts。
        // 順序 load-bearing：下方迴圈 first-hit-wins）
        let found = false;
        for (const { type, features } of gisHitCandidates(map, e.point)) {
          // 橋梁韌性：橋線優先於村里面；命中村里面＝進入目的地視角，不換 popup、不取消選橋。
          const f = type === "bridgeResilienceTwinCity"
            ? (features.find((item) => item.layer?.id !== BRIDGE_RESILIENCE_LAYER_IDS.villageFill) ?? features[0]!)
            : features[0]!;
          if (type === "bridgeResilienceTwinCity" && f.layer?.id === BRIDGE_RESILIENCE_LAYER_IDS.villageFill) {
            const code = String(f.properties?.VILLCODE ?? "");
            if (!code) continue;
            selectBridgeResilienceOrigin(code);
            sessionTracker.log("feature_click", { layerType: "bridgeResilienceVillage" });
            found = true;
            break;
          }
          const { properties, coords, cellId } = gisHitProperties(type, f, features, e.lngLat);
          const needsGridDetail = type === "gfwHourlyGrid" && cellId !== null && needsGfwGridDetailHydration(properties);
          const needsTrackDetail = type === "gfwHourlyTrack" && typeof properties.track_id === "string" && typeof properties.vessels_json !== "string";
          const initialProperties = needsGridDetail || needsTrackDetail
            ? { ...properties, detail_status: "loading" }
            : properties;
          setFeatureInfo({ layerType: type, properties: initialProperties, coords });
          if (needsGridDetail || needsTrackDetail) {
            const hydrate = needsGridDetail ? hydrateGfwGridDetail : hydrateGfwTrackDetail;
            void hydrate(properties).then((hydrated) => {
              if (featureRequest !== featureRequestRef.current) return;
              setFeatureInfo({ layerType: type, properties: hydrated, coords });
            }).catch(() => {
              if (featureRequest !== featureRequestRef.current) return;
              setFeatureInfo({ layerType: type, properties: { ...properties, detail_status: "error", detail_error: "完整詳情載入失敗" }, coords });
            });
          }
          sessionTracker.log("feature_click", { layerType: type });
          found = true;
          break;
        }
        // 目的地視角中點到空白處：只清起點（回到起點視角），橋與 popup 維持；再點一次空白才照舊關閉。
        if (!found && bridgeResilienceOrigin.get()) {
          bridgeResilienceOrigin.clear();
          found = true;
        }
        // 國道逐車模擬是自訂 WebGL 圖層（不能 queryRenderedFeatures）：沒命中向量 feature 時找畫面上最近的車（10 px 內）。
        if (!found && vis?.freewayTdcsSim) {
          const picked = pickFreewayTdcsCar(map, e.point.x, e.point.y);
          if (picked) {
            setFeatureInfo({ layerType: "freewayTdcsSim", properties: picked, coords: [e.lngLat.lng, e.lngLat.lat] });
            sessionTracker.log("feature_click", { layerType: "freewayTdcsSim" });
            found = true;
          }
        }
        // 地球總覽（§5.47 點擊優先順序）：具體圖徵都沒命中、又開著「全畫面讀值」圖層（風場、海流…，FIELD_SAMPLE_LAYERS）時，
        // 點在有資料的國家上先開國家卡（讀值圖層點哪裡都有值，會把點擊整碗端走）；海上或沒資料的國家照舊讀值。
        if (!found) {
          const fieldOn = fieldSampleLayerOn(vis);
          const peek = globeCountryPeekRef.current;
          const code = fieldOn && peek ? peek(e) : null;
          if (globeClaimsFieldClick(fieldOn, peek !== null, code !== null)) {
            setFeatureInfo(null);
            unclaimedClickRef.current?.(e);
            found = true;
          }
        }
        // 交通可及性播放層是自訂 WebGL 圖層（不能 queryRenderedFeatures）：沒命中向量 feature 時以 h3 查格讀到達時間。
        if (!found && vis?.transitReachPlayback) {
          let picked: Record<string, unknown> | null = null;
          try { picked = pickTransitReachCell(e.lngLat.lng, e.lngLat.lat, requireH3().latLngToCell); } catch { picked = null; }
          if (picked) {
            setFeatureInfo({ layerType: "transitReachPlayback", properties: picked, coords: [e.lngLat.lng, e.lngLat.lat] });
            sessionTracker.log("feature_click", { layerType: "transitReachPlayback" });
            found = true;
          }
        }
        // 雙北大眾運輸可及性播放層（同上，自訂 WebGL 圖層）：h3 res9 查格
        if (!found && vis?.transitAccessPlayback) {
          let picked: Record<string, unknown> | null = null;
          try { picked = pickTransitAccessCell(e.lngLat.lng, e.lngLat.lat, requireH3().latLngToCell); } catch { picked = null; }
          if (picked) {
            setFeatureInfo({ layerType: "transitAccessPlayback", properties: picked, coords: [e.lngLat.lng, e.lngLat.lat] });
            sessionTracker.log("feature_click", { layerType: "transitAccessPlayback" });
            found = true;
          }
        }
        // 海洋熱浪／珊瑚白化熱壓力（月幀 raster，不能 queryRenderedFeatures）：查目前顯示月份的年度數值檔
        if (!found && (vis?.twMarineHeatwaves || vis?.twCoralBleachingHeatStress)) {
          const picked = pickTwMarineHeatCells(e.lngLat.lng, e.lngLat.lat);
          if (picked) {
            setFeatureInfo({ layerType: "twMarineHeat", properties: picked, coords: [e.lngLat.lng, e.lngLat.lat] });
            sessionTracker.log("feature_click", { layerType: "twMarineHeat" });
            found = true;
          }
        }
        const sampleClimateFallback = (lng: number, lat: number) => {
          if (!vis?.windField && !vis?.oceanCurrents) { setFeatureInfo(null); unclaimedClickRef.current?.(e); return; }
          void sampleClimateFields(
            { wind: !!vis.windField, currents: !!vis.oceanCurrents },
            lng, lat,
          ).then((sample) => {
            if (featureRequest !== featureRequestRef.current) return;
            if (sample) {
              setFeatureInfo({
                layerType: "climateField",
                properties: { wind: sample.wind, currents: sample.currents },
                coords: [lng, lat],
              });
              sessionTracker.log("feature_click", { layerType: "climateField" });
            } else {
              setFeatureInfo(null);
              unclaimedClickRef.current?.(e);
            }
          });
        };
        // 沒命中任何向量 feature → 值編碼 raster 開啟時改讀像素物理值（W2）。
        // 排在氣候 UV 場之前：熱島／樹冠是台灣本島的層，風場／海流是全球場，
        // 同時開啟時使用者點台灣要的是前者（後者在台灣任一點都讀得到值，會整碗端走）。
        if (!found && (vis?.urbanHeat || vis?.canopyHeight || vis?.jpCanopyHeight)) {
          found = true; // 已接手本次點擊，下方 climateField 分支不再處理
          const lng = e.lngLat.lng;
          const lat = e.lngLat.lat;
          void sampleRasterProbes(
            { urbanHeat: !!vis?.urbanHeat, canopyHeight: !!vis?.canopyHeight, jpCanopyHeight: !!vis?.jpCanopyHeight },
            lng, lat, map.getZoom(),
            new Set(Object.keys(map.getStyle?.()?.sources ?? {}).filter((id) => id.startsWith("jp-canopy-height--"))),
          ).then((probe) => {
            if (featureRequest !== featureRequestRef.current) return;
            if (probe) {
              setFeatureInfo({
                layerType: "rasterProbe",
                properties: { urbanHeat: probe.urbanHeat, canopyHeight: probe.canopyHeight, jpCanopyHeight: probe.jpCanopyHeight },
                coords: [lng, lat],
              });
              sessionTracker.log("feature_click", { layerType: "rasterProbe" });
            } else {
              sampleClimateFallback(lng, lat);
            }
          });
        }
        // 沒命中任何向量 feature → 風場/海流開啟時改讀氣候 UV 場（nullschool 式點擊讀值）
        if (!found) {
          sampleClimateFallback(e.lngLat.lng, e.lngLat.lat);
        }
      }
    });

    map.on("dblclick", (e) => {
      if (!layerVisibilityRef?.current?.flights) return;
      const scene = flightSceneRef.current;
      if (!scene) return;
      const container = map.getContainer();
      const flightId = scene.pickFlight(
        e.point.x, e.point.y,
        container.clientWidth, container.clientHeight,
      );
      if (flightId) {
        e.preventDefault();
        // 再次雙擊同一架 → 取消跟隨
        setSelectedFlightId((prev) => (prev === flightId ? null : flightId));
        setTooltipInfo(null);
        setTrainTooltipInfo(null);
        setBusTooltipInfo(null);
      }
    });

    // 使用者主動拖曳 / 滾輪縮放 / 旋轉 → 解除跟隨
    map.on("dragstart", () => setSelectedFlightId(null));
    map.on("wheel", () => setSelectedFlightId(null));
    map.on("rotatestart", () => setSelectedFlightId(null));
    map.on("pitchstart", () => setSelectedFlightId(null));
    map.on("move", () => { setTooltipInfo(null); setTrainTooltipInfo(null); setBusTooltipInfo(null); setRealEstateTooltipInfo(null); });

    // 房地產 hover tooltip（滑鼠移上即顯示，非 click）。layer 尚未建立先綁無害（mapbox 容忍）。
    const reMove = (kind: "grid" | "point") => (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return;
      map.getCanvas().style.cursor = "pointer";
      setRealEstateTooltipInfo({ x: e.point.x, y: e.point.y, kind, properties: f.properties ?? {} });
    };
    const reLeave = () => {
      map.getCanvas().style.cursor = "";
      setRealEstateTooltipInfo(null);
    };
    for (const id of ["re-grid-rental-fill", "re-grid-sale-fill", "re-grid-presale-fill"]) {
      map.on("mousemove", id, reMove("grid"));
      map.on("mouseleave", id, reLeave);
    }
    // 點 hover 暫時移除：point 已改 WebGL CustomLayer，不支援 queryRenderedFeatures（待補 GPU/空間索引 picking）
  };

  // R6 段 3：平面模式只替「點選中」的列車／垃圾車畫近段軌跡；tooltip／資訊卡關掉就清掉
  useEffect(() => {
    if (!trainTooltipInfo) setFlatMovingSelection("rail", null);
  }, [trainTooltipInfo]);
  useEffect(() => {
    if (featureInfo?.layerType !== "wasteTruck") setFlatMovingSelection("wasteTruck", null);
  }, [featureInfo]);

  // Esc 結束目前地圖選取。用 microtask 讓已開啟的 modal／FeatureInfoPanel 先攔截：
  // modal 優先於地圖狀態，避免關 modal 時意外連同底下的地圖選取清掉。
  useEffect(() => {
    const hasSelection = featureInfo || tooltipInfo || trainTooltipInfo || busTooltipInfo
      || wasteScheduleTooltipInfo || realEstateTooltipInfo || selectedFlightId;
    if (!hasSelection) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || isEditableTarget(event.target)) return;
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        clearMapSelection({
          setFeatureInfo,
          setTooltipInfo,
          setTrainTooltipInfo,
          setBusTooltipInfo,
          setWasteScheduleTooltipInfo,
          setRealEstateTooltipInfo,
          setSelectedFlightId,
        });
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    featureInfo, tooltipInfo, trainTooltipInfo, busTooltipInfo,
    wasteScheduleTooltipInfo, realEstateTooltipInfo, selectedFlightId,
  ]);

  // 雙擊追蹤：相機鎖定飛機
  useEffect(() => {
    if (!selectedFlightId) return;
    const map = mapRef.current;
    if (!map) return;

    let animId: number;
    const tick = () => {
      const flight = flightsRef.current.find((f) => f.fr24_id === selectedFlightId);
      if (flight && flight.path.length > 0) {
        const t = timeRef.current;
        const path = flight.path;
        let lat: number, lng: number;
        if (t <= path[0]![3]) {
          lat = path[0]![0]; lng = path[0]![1];
        } else if (t >= path[path.length - 1]![3]) {
          lat = path[path.length - 1]![0]; lng = path[path.length - 1]![1];
        } else {
          lat = path[0]![0]; lng = path[0]![1];
          for (let i = 1; i < path.length; i++) {
            if (path[i]![3] >= t) {
              const a = path[i - 1]!;
              const b = path[i]!;
              const r = (t - a[3]) / (b[3] - a[3]);
              lat = a[0] + (b[0] - a[0]) * r;
              lng = a[1] + (b[1] - a[1]) * r;
              break;
            }
          }
        }
        map.setCenter([lng, lat]);
      }
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [selectedFlightId, mapRef, flightsRef, timeRef]);

  return {
    tooltipInfo, setTooltipInfo,
    trainTooltipInfo, setTrainTooltipInfo,
    busTooltipInfo, setBusTooltipInfo,
    wasteScheduleTooltipInfo, setWasteScheduleTooltipInfo,
    realEstateTooltipInfo, setRealEstateTooltipInfo,
    featureInfo, setFeatureInfo,
    selectedFlightId, setSelectedFlightId,
    bindEvents,
    invalidateFeatureRequest: invalidateFeatureRequestRef.current,
    featureRequest: featureRequestTokenRef.current,
    unclaimedClickRef,
    globeCountryPeekRef,
  };
}
