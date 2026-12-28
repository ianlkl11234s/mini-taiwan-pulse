import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST, MANIFEST_KEYS } from "../layerManifest";
import { LAYER_PARAMS_SPEC, type LayerParamSpec } from "../layerParamsSpec";
import { OVERLAY_REGISTRY } from "../../map/overlayRegistry";
import { loadAllPacks } from "../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5a）一起驗
await loadAllPacks();

const OPACITY_BACKLOG: string[] = [];

const CONFIRMED_POINT_SIZE_BACKLOG: string[] = [];

const MAPBOX_POINT_SIZE_BACKLOG: string[] = [];

/** 海事邊界的寬度同時縮放線與 basepoint，故不再新增重複的「大小」控制。 */
// councilDistricts2026：symbol 只是面的選區名標籤（loader 算的面內代表點），沒有點位符號可調大小。
// mapchallengeDay06Taipei1932（2026-11-06）：symbol 只是面的町名標籤（無點位），同 councilDistricts2026 不需大小控件。
const POINT_SIZE_POLICY_EXCEPTIONS = ["maritimeBoundary", "councilDistricts2026", "mapchallengeDay06Taipei1932"] as const;

const NO_PARAMS_BACKLOG = [
  "activeFaults", "aqiStations", "powerRegionDemand",
  "powerStatusHud", "submarineCables", "wasteCleaningSquads", "wasteScheduleNote",
  "windPlan",
  "jmaKosa", // 黃砂予測是圖片面板（非地圖疊加），沒有可調的地圖外觀；時刻選單在面板內
].sort();

function hasOpacityControl(specs: readonly LayerParamSpec[]): boolean {
  return specs.some((spec) =>
    spec.kind === "slider" && (spec.name.toLowerCase().includes("opacity") || spec.labelPrefix.includes("透明度")),
  );
}

function hasPointSizeControl(specs: readonly LayerParamSpec[]): boolean {
  return specs.some((spec) =>
    spec.kind === "slider" && (
      spec.name.toLowerCase().includes("scale")
      || spec.name.toLowerCase().includes("radius")
      || spec.name.toLowerCase().includes("size")
    ),
  );
}

describe("Layer UX policy baseline", () => {
  it("opacity 缺口維持顯式基線，不能新增靜默遺漏", () => {
    const missing = Object.entries(LAYER_PARAMS_SPEC)
      .filter(([, specs]) => !hasOpacityControl(specs))
      .map(([key]) => key)
      .sort();

    expect(missing).toEqual(OPACITY_BACKLOG);
  });

  it("最後五個 layer 的 Mapbox 子層都登記同一個 opacity multiplier", () => {
    const expected = {
      newsEvents: "newsEventsOpacity",
      ports: "portOpacity",
      stationsMetro: "metroOpacity",
      stationsTHSR: "thsrOpacity",
      stationsTRA: "traOpacity",
    } as const;

    for (const [id, opacityParam] of Object.entries(expected)) {
      const configs = OVERLAY_REGISTRY.filter((overlay) => overlay.id === id);
      expect(configs, `${id} 必須有 OverlayConfig`).not.toHaveLength(0);
      expect(configs.every((overlay) => overlay.opacityParam === opacityParam),
        `${id} 的每個 Mapbox config 都必須乘同一個 opacity`,
      ).toBe(true);
    }

    const news = OVERLAY_REGISTRY.find((overlay) => overlay.id === "newsEvents")!;
    const countPaint = news.layers.find((layer) => layer.suffix === "count")!.paint(true, {});
    expect(countPaint["text-opacity"]).toBe(1);
  });

  it("params: null 的 opacity 缺口維持顯式基線", () => {
    const missing = MANIFEST_KEYS
      .filter((key) => LAYER_MANIFEST[key].params === null)
      .map(String)
      .sort();

    expect(missing).toEqual(NO_PARAMS_BACKLOG);
  });

  it("popup 缺口由既有完整性 ledger 顯式凍結，不能以 null 靜默擴張", () => {
    const missing = MANIFEST_KEYS.filter((key) => LAYER_MANIFEST[key].popup === null);
    // jpWaterFloodHazard 是外部 XYZ raster 背景，沒有 feature attributes 可供 popup。
    // jmaSnowDepth 是 JMA 發布幀 image source（PNG 只存等級值），同 cwaRadarImagery 無 feature 可點。
    // 2026-10-15：+8 JMA 發布幀影像（雨雲雷達、解析雨量、土砂／浸水キキクル、紫外線、海面水溫、海冰、向日葵雲圖），同 jmaSnowDepth。
    // 2026-10-15：+5 JMA 分析圖（count_la_v1 每日一張），同 jmaSnowDepth。
    // 2026-10-15：+3 上游直連（GIBS 雪覆蓋 raster、洪水キキクル line、黃砂圖片面板）。
    // 2026-10-27：+2 地理院タイル陰影起伏図／色別標高図（外部 XYZ raster，同 jpWaterFloodHazard 無 feature 可點）。
    // 2026-10-29：-1 waterFloodExtreme 隨 10 降雨情境改版補上 popup（G29 方向 A）。
    // 2026-10-29：+2 英國 OS Terrain 50 山體陰影／色別標高（已上色 raster PMTiles，無 feature，同地理院地形）。
    // 2026-11-04：+1 加拿大 MRDEM-30 山體陰影 caHillshade（raster PMTiles，無 feature 屬性）。
    // 2026-11-05：+1 古地圖 historicalMapSinica（中研院臺灣百年歷史地圖外部 XYZ 掃描 raster，無 feature 屬性）。
    // 2026-11-07：+5 臺灣百年歷史地圖拆六層（戰後地形圖、航照衛星、界線路網、土地利用、主題圖，同古地圖：外部掃描 raster，無 feature 屬性）。
    // 2026-11-07：+1 愛爾蘭 INFOMAR 海床地形 ieBathymetry（已著色 raster PMTiles，無 feature 屬性）。
    // 2026-11-08：+1 30 天地圖挑戰 Day 8 1955 中和鄉都市計畫圖 mapchallengeDay08Plan1955（單張 image source 掃描圖，無 feature 屬性）。
    // 2026-11-16：+4 菲律賓 raster（山體陰影、色別標高、建成面積、樹冠流失；PNG PMTiles，無 feature 屬性）。
    // 2026-11-17：+4 越南 raster（山體陰影、色別標高、崩塌潛勢、WDPCA；無 feature 屬性）。
    // 2026-11-17：+1 NASA GIBS 衛星夜光 raster（上游已上色年度合成，無 feature 屬性）。
    // 2026-11-17：+1 30 天地圖挑戰 Day 17 入夜變亮 mapchallengeDay17NightFall（canvas source 合成的地面亮度 raster，無 feature 屬性）。
    // 2026-11-13：+1 中國人口網格 cnPopulationGrid（GHS-POP 已上色 raster PMTiles，無 feature 屬性；站主限定）。
    // 2026-11-16：+3 中國第 2–5 波 raster（cnTerrain、cnAquaculture、cnSoil；已上色 PNG，無 feature 屬性；站主限定）。
    // 2026-11-22：+2 泰國 raster（山體陰影、色別標高；PNG PMTiles，無 feature 屬性）。
    // 2026-11-23：+2 泰國土壤 pH、有機碳 raster（PNG PMTiles，無 feature 屬性）。
    // 2026-11-24：+5 印尼 raster（山體陰影、色別標高、InaRISK 三張；PNG PMTiles，無 feature 屬性）。
    // 2026-12-09：+2 衛星植被擾動（實驗）NASA OPERA DIST 年度／逐日 GIBS raster（調色盤 PNG，無 feature 屬性；可點的事件面另成一層）。
    // 2026-12-14：+2 日本津波、高潮浸水想定（外部 XYZ raster，同 jpWaterFloodHazard 無 feature 可點）。
    expect(missing).toHaveLength(101); // 2026-12-28：+1 香港地形 raster（PNG PMTiles，無 feature 屬性）；2026-12-27：+1 澳門地形 raster（PNG PMTiles，無 feature 屬性）；2026-12-26：+1 寮國地形 raster（PNG PMTiles，無 feature 屬性）；2026-12-26：+1 印度土壤 raster（PNG PMTiles，無 feature 屬性）；2026-12-26：+1 印度海溫熱壓 raster（PNG PMTiles，無 feature 屬性）；2026-12-26：+2 印度地形、崩塌敏感度 raster（PNG PMTiles，無 feature 屬性）；2026-12-24：+6 東帝汶、新加坡、汶萊地形 raster；2026-12-18：+2 柬埔寨 raster（山體陰影、色別標高，無 feature 屬性）；2026-10-17：-2 移除無 consumer 的 wasteRoute / wasteStop（原 50）
  });

  it("已確認的點位缺口確實沒有大小控件，補齊時必須同步縮小基線", () => {
    for (const key of CONFIRMED_POINT_SIZE_BACKLOG) {
      const specs = LAYER_PARAMS_SPEC[key as keyof typeof LAYER_PARAMS_SPEC];
      expect(specs, `${key} 必須仍有參數規格`).toBeDefined();
      expect(hasPointSizeControl(specs!)).toBe(false);
    }
  });

  it("Overlay registry 的 point layer 都有大小控件，或列在顯式基線", () => {
    const missing = [...new Set(
      OVERLAY_REGISTRY
        .filter((overlay) => overlay.layers.some((layer) => layer.type === "circle" || layer.type === "symbol"))
        .filter((overlay) => {
          if (POINT_SIZE_POLICY_EXCEPTIONS.includes(overlay.id as typeof POINT_SIZE_POLICY_EXCEPTIONS[number])) return false;
          const specs = LAYER_PARAMS_SPEC[overlay.id as keyof typeof LAYER_PARAMS_SPEC] ?? [];
          return !hasPointSizeControl(specs);
        })
        .map((overlay) => overlay.id),
    )].sort();

    expect(missing).toEqual(MAPBOX_POINT_SIZE_BACKLOG);
  });

  it("本批點位大小控件會實際改變 Mapbox 的 circle radius", () => {
    const pointSizeParams = {
      landingStations: "landingScale",
      anfrWirelessSites: "anfrWirelessSitesScale",
      osmCommunicationSites: "osmCommunicationSitesScale",
      ripeAtlasProbes: "ripeAtlasProbesScale",
      canopyGiants: "canopyGiantsScale",
      forestTreatmentWorks: "forestTreatmentWorksScale",
      forestFlatParks: "forestFlatParksScale",
      forestDamLakes: "forestDamLakesScale",
      forestAlishanRail: "forestAlishanRailScale",
      internetExchangePoints: "internetExchangePointsScale",
      evChargingStations: "evChargingScale",
      erHospital: "erHospitalScale",
      librarySeats: "librarySeatsScale",
      lightning: "lightningScale",
      lightningCwa: "lightningCwaScale",
      parkingOffstreet: "parkingOffstreetScale",
      parkingOnstreet: "parkingOnstreetScale",
      waterReservoirs: "waterReservoirsScale",
      powerGenerationUnit: "powerGenerationScale",
      industrialRefinery: "industrialRefineryScale",
      industrialStorageTank: "industrialStorageTankScale",
      industrialPowerPlant: "industrialPowerPlantScale",
      drinkingWaterPoints: "drinkingWaterPointsScale",
      publicWasteBaskets: "publicWasteBasketsScale",
      materialRecyclingPoints: "materialRecyclingPointsScale",
      disasterShelters: "disasterSheltersScale",
      playgrounds: "playgroundsScale",
      accessibleParkFacilities: "accessibleParkFacilitiesScale",
      bicycleSupport: "bicycleSupportScale",
      visitorCentres: "visitorCentresScale",
      officialNoiseMonitoring: "officialNoiseMonitoringScale",
      soundCameraLocations: "soundCameraLocationsScale",
      noiseEnforcementEvents: "noiseEnforcementEventsScale",
    } as const;

    for (const [id, param] of Object.entries(pointSizeParams)) {
      const circles = OVERLAY_REGISTRY
        .filter((entry) => entry.id === id)
        .flatMap((overlay) => overlay.layers.filter((entry) => entry.type === "circle"));
      expect(circles, `${id} 必須有 circle renderer`).not.toHaveLength(0);
      for (const layer of circles) {
        const radiusAtOne = layer.paint(false, { [param]: 1 })["circle-radius"];
        const radiusAtTwo = layer.paint(false, { [param]: 2 })["circle-radius"];
        expect(radiusAtTwo, `${id}/${layer.suffix} 大小控件必須影響半徑`).not.toEqual(radiusAtOne);
      }
    }
  });

  it("國家公園只畫官方計畫範圍，不產生邊界點位", () => {
    const overlay = OVERLAY_REGISTRY.find((entry) => entry.id === "nationalParks");
    expect(overlay).toBeDefined();
    expect(overlay!.layers.map((layer) => [layer.suffix, layer.type])).toEqual([
      ["fill", "fill"],
      ["outline", "line"],
    ]);
    // §3.8 V-5（2026-10-31，使用者指名國家公園）：大小滑桿只管「點位」樣式的代表點（每園一點，落在計畫範圍內），
    // 不是邊界點位；面樣式仍只畫官方計畫範圍。
    expect(hasPointSizeControl(LAYER_PARAMS_SPEC.nationalParks)).toBe(true);
  });

  it("海事邊界以單一寬度控制同步縮放線與 basepoint", () => {
    const overlay = OVERLAY_REGISTRY.find((entry) => entry.id === "maritimeBoundary");
    expect(overlay).toBeDefined();
    const line = overlay!.layers.find((entry) => entry.suffix === "line")!;
    const point = overlay!.layers.find((entry) => entry.suffix === "point")!;
    expect(line.paint(false, { maritimeBoundaryWidth: 2 })["line-width"])
      .not.toEqual(line.paint(false, { maritimeBoundaryWidth: 1 })["line-width"]);
    expect(point.paint(false, { maritimeBoundaryWidth: 2 })["circle-radius"])
      .not.toEqual(point.paint(false, { maritimeBoundaryWidth: 1 })["circle-radius"]);
  });
});
