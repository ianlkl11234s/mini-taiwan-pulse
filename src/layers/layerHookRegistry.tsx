import { countrySlot, slottedList } from "../countries/slots";
import { WORLD_SKI_HOSTS } from "./hosts/worldSkiHosts";
import { CoralReefDistributionHost } from "./hosts/coralReefHost";
import { HistoricalFlightTrailsHost } from "./hosts/historicalFlightHosts";
import { AllenCoralAtlasHost } from "./hosts/allenCoralHost";
// ══════════════════════════════════════════════════════════════════
//  Layer Hook Registry — 「哪些 hook 把圖層掛起來」的單一真實來源（AR-22 P1）
// ══════════════════════════════════════════════════════════════════
//
// P1 之前這份清單是 App.tsx 裡 66 行手寫 `use*Layer(...)`。它是**隱性**的：
// 漏 call 一個沒有任何機械訊號（tsc 綠、測試綠、畫面只是少一層，
// 而且多半要等使用者回報「這層點不出來」才發現）。
//
// 搬成資料之後，`__tests__/layerHookRegistry.test.ts` 就守得住：
// 本表的 keys ∪ `HOOKS_IN_APP_LEDGER` ∪ `NO_HOOK_LEDGER` **雙向等於** `MANIFEST_KEYS`。
// 新層進 manifest 卻沒接掛載機制 → 紅；接好了還留在 ledger → 紅（ratchet 只進不退）。
//
// ⚠️ **順序 = 凍結的 App.tsx 呼叫順序，嚴禁重排。**
// mount / effect 觸發順序是潛在的行為向量（同一張地圖上誰先 addLayer 決定疊放次序，
// 誰先 addSource 決定另一支 hook 拿不拿得到 source）。本棒是等價重構，
// 順序一動就不再是「等價」了。每個 entry 的註解記著它在 App.tsx 的原始行號。
//
// ⚠️ **`keys` 是「這支 hook 服務哪些 manifest key」**，不是「它讀了哪些參數」。
// 判準：該 hook 負責這個 key 的 source / layer 建立與 visibility 切換。
// 一支 hook 服務多個 key（`useEnergyPoiLayer` 20 個）、多支 hook 服務同一個 key
// （`newsEvents` 由 `useNewsEventsLayer` 供資料、`useNewsTimeline` 做時間過濾）
// 都是正常的 —— 完整性測試比的是**聯集**。
//
// ⚠️ 純基礎設施的 hook（icon 註冊、跨圖層光暈）沒有自己的 key，寫 `keys: []`
// 並在註解說明理由 —— 不要為了「湊一個 key」硬掛給某個圖層。

import type { ManifestKey } from "../data/layerManifest";
import type { LayerHostComponent } from "./layerHostDeps";

import {
  RealEstateTimelineHost, RealEstatePointsHost, PropertyValueAdminHost, SelectedFeatureHaloHost, LandOfficeHighlightHost,
} from "./hosts/realEstateHosts";
import {
  ReservoirStatusHost, RainGaugeHost, BridgeRainHost, FloodSensorHost, FloodSensorIsochroneHost,
  TaipeiSewerHost, TaipeiEvacuateHost, TaipeiPumbHost, PrecipRasterHost,
  RiverLevelHost, MarineObservationHost, GroundwaterWellsHost, GroundwaterHost,
  TwMarineHeatwavesHost, TwCoralBleachingHeatStressHost,
  IotWraRiverHost, TaoyuanWaterHost, IotWraStructureHost,
} from "./hosts/waterHosts";
import { NewsEventsHost, NewsTimelineHost } from "./hosts/newsHosts";
import { CouncilDistrictsHost, ElectionEventsHost, PollingStationsHost } from "./hosts/politicsHosts";
import { SiteStudyMHost, SiteStudyMParcelsHost, SiteStudyMPastHost, SiteStudyMRangesHost } from "./hosts/siteStudyHosts";
import { Fire119LiveHost, PbsRoadEventsLiveHost } from "./hosts/liveIncidentsHosts";
import { DengueClustersHost, NavNoticesHost, TideSwellAlertsHost } from "./hosts/twLiveHosts";
import {
  EnergyPoiHost, FossilFuelHost, LivestockHost, A1AccidentRealtimeHost,
  SubstationDiamondIconHost, OsmPowerLinesGlowHost, PowerPolesHost,
  AviationAirspaceHost, DroneZonesHost, PollutionHost, PowerRegionBarsHost,
  PowerGenerationBeamHost, PowerPlantGlowHost, BuildingsNightBloomHost,
  SubstationEhvGlowHost, PowerLinesGlowTestHost, AviationRestrictedGlowHost,
} from "./hosts/energyHosts";
import {
  LightningHost, LightningCwaHost, NuclearHost, ErHospitalHost,
  LibrarySeatsHost, ParkingHost, EarthquakeHost, EarthquakeReplayHost, SoilLiquefactionHost,
} from "./hosts/hazardHosts";
import { BridgeResilienceHost, BssBridgeHost } from "./hosts/bridgeHosts";
import { BusCrowdingSimHost } from "./hosts/busCrowdingSimHost";
import { GuAdminHost, GuPopulationHost, PrAdminHost, PrPopulationHost, UST_DATA_HOSTS, UST_METRIC_HOSTS } from "./hosts/ustHosts";
import { UsCultureVenuesHost, UsAttractionsHost, UsBikeshareHost, UsUasFacilityMapHost, UsPrimarySecondaryRoadsHost, UsGradeCrossingsHost, UsFatalCrashesHost, UsBridgesHost, UsFaultsHost, UsTornadoTracksHost, UsWildfirePerimetersHost, UsWastewaterHost, UsMonitoringStationsHost, UsDamsHost, UsSportsFacilitiesHost, UsParksHost, UsCemeteriesHost, UsBeachStationsHost, UsLandfillsHost, UsWeatherStationsHost, UsAirQualityStationsHost, UsSuperfundSitesHost, UsNationalForestsHost, UsRoadlessAreasHost, UsForestRecreationSitesHost, UsForestRoadsHost, UsProtectedAreasHost, UsCriticalHabitatHost, UsSpeciesObservationsHost, UsOpportunityZonesHost, UsQualifiedTractsHost, UsHistoricPlacesHost, UsScenicBywaysHost, UsLodgingHost, UsEnergyStarHotelsHost, UsRestaurantsHost, UsCafesBarsHost, UsPublicServicesHost, UsFinancialPointsHost, UsAntennaStructuresHost, UsPlacesOfWorshipHost, UsFuneralServicesHost, UsMicroplasticsHost, UsPollutionIncidentsHost, UsCoastalSurveySitesHost, UsMarineProtectedHost, UsCoastalZoneHost, UsArtificialReefsHost, UsTriManufacturingHost, UsSlaughterhousesHost, UsAnimalServicesHost, UsCountyBusinessHost, UsCountyLivestockHost, UsCountyRiskHost, UsAdminHost, UsPopulationHost, UsNibrsCountyHost, UsPresident2024Host, UsSnapRetailersHost, UsStationsHost, UsRailLinesHost, UsHighwaysHost, UsTransportHubsHost, UsPowerPlantsHost, UsPowerGridHost, UsRenewablesHost, UsOilGasHost, UsStateWellsHost, UsFuelStationsHost, UsNavAidsHost, UsOceanStationsHost, UsFerryRoutesHost, UsAmtrakRoutesHost, UsAirspaceHost, UsSchoolsHost, UsCampusesHost, UsSchoolDistrictsHost, UsChildcareHost, UsLongTermCareHost, UsHospitalsHost, UsHealthCentersHost, UsHivCareHost, UsSheltersHost, UsPoliceHost, UsCourtsPrisonsHost, UsBorderCrossingsHost, UsPlaceNamesHost, UsUrbanAreasHost, UsTopoIndexHost, UsTribalAreasHost, UsFireStationsHost, UsCountySocioeconomicHost, UsCountyHousingHost, UsLegislativeDistrictsHost } from "./hosts/unitedStatesHosts";
import { TransitReachGridHost, TransitReachPlaybackHost } from "./hosts/transitReachHosts";
import { HistoricalMapSinicaHost } from "./hosts/historicalMapHosts";
import { CountyMigrationFlowsHost } from "./hosts/countyMigrationHosts";
import { MapchallengeDay08PlanHost, MapchallengeDay17DarkSkyHost, MapchallengeDay17NightFallHost, MapchallengeDay19PotentialHost } from "./hosts/mapchallengeHosts";
import { FreewayTdcsSimHost } from "./hosts/freewayTdcsSimHost";
import { FreewayGantryReplayHost } from "./hosts/freewayGantryReplayHost";
import { FreewayCmsReplayHost } from "./hosts/freewayCmsReplayHost";
import { TransitAccessGridHost, TransitAccessPlaybackHost } from "./hosts/transitAccessHosts";
import {
  NuscGammaRadiationHost, WaterEffluentLiveHost, CemsStackLiveHost, CwaUvDailyHost,
} from "./hosts/environmentHosts";
import { EarthquakesGlobalHost, TyphoonTracksHost, TyphoonAgencyForecastsHost, WorldTrashDebrisHost, GlobalEventsHost, WindFieldHost, OceanCurrentsHost, DustForecastHost, DisasterAlertHost, PlaActivityHost, VesselWatchHost, AisNetMarkersHost, AisUnknownSignalsHost } from "./hosts/climateHosts";
import { GlobalMaritimeHost, GfwDarkVesselsHost, GfwFishingEffortHost, GfwHourlyGridHost, GfwHourlyTracksHost, PelyrVesselsHost } from "./hosts/globalMaritimeHosts";
import {
  SatellitesHost, RoadEventsHost, RoadExcavationHost, FireEventsHost, FireLatestHost,
  WasteCleaningSquadHost, FreewayHost, RoadCongestionHost,
  FuneralDensityHost, TemperatureGridHost,
} from "./hosts/miscHosts";
import {
  HillshadeHost, GibsNightLightsHost, SlopeVectorHost, AspectVectorHost, CwaImageryHost,
  AqiImageryHost, AqiStationsHost, MicroSensorsHost,
} from "./hosts/imageryHosts";
import { OperaDistAlertHost, OperaDistAnnualHost } from "./hosts/operaDistHosts";
import {
  RailTracksHost, H3PopulationHost, PopCountHost, IndicatorsHost,
  SocioeconomicHost, SpatialEconomyHost, YoubikeHost,
} from "./hosts/gridHosts";
import { AnimalAdoptionHost, AnimalShelterPressureHost, AnimalWelfarePointsHost } from "./hosts/animalWelfareHosts";
import { SportsEventRouteHighlightHost, SportsEventsHost } from "./hosts/sportsEventsHosts";
import { PublicGatheringsHost } from "./hosts/publicGatheringsHosts";

export interface LayerHookEntry {
  /** hook 名（同名多次呼叫加 `:後綴` 區分）—— 也是 `window.__layerRenderCounts` 的 key */
  id: string;
  /** 這支 hook 服務的 manifest key */
  keys: readonly ManifestKey[];
  Host: LayerHostComponent;
}

/** ⚠️ 有序陣列。順序 = 凍結的 App.tsx 呼叫順序（見檔頭），嚴禁重排。 */
export const LAYER_HOOK_REGISTRY: readonly LayerHookEntry[] = slottedList<LayerHookEntry>("layerHosts", [
  { id: "useHistoricalFlightTrailsLayer", keys: ["historicalFlightTrails", "jpHistoricalFlightTrails"], Host: HistoricalFlightTrailsHost },
  countrySlot("JP", 1), // 日本國家包（src/countries/jp/）
  { id: "useCoralReefDistributionLayer", keys: ["coralReefDistribution"], Host: CoralReefDistributionHost },
  { id: "useAllenCoralAtlasLayer", keys: ["allenCoralAtlas"], Host: AllenCoralAtlasHost },
  // ── 房地產（App.tsx 原 L719 / L732）──
  {
    id: "useRealEstateTimeline",
    keys: [
      "realEstateRentalGrid", "realEstateRentalPoint",
      "realEstateSaleGrid", "realEstateSalePoint",
      "realEstatePresaleGrid", "realEstatePresalePoint",
    ],
    Host: RealEstateTimelineHost,
  },
  {
    id: "useRealEstatePointsLayer",
    keys: ["realEstateRentalPoint", "realEstateSalePoint", "realEstatePresalePoint"],
    Host: RealEstatePointsHost,
  },
  { id: "usePropertyValueAdminLayer", keys: ["propertyValueAdmin"], Host: PropertyValueAdminHost },

  // ── 互動裝飾（L781）：跨圖層的點選選取圈，不屬於任何單一 layer ──
  { id: "useSelectedFeatureHalo", keys: [], Host: SelectedFeatureHaloHost },
  // 台灣圖層延伸 B3：點地政事務所點 → 高亮轄區面（跨 govServiceOffices 與 landOfficeJurisdiction）
  { id: "useLandOfficeHighlight", keys: [], Host: LandOfficeHighlightHost },
  // 運動賽事：hover／點選場館 → 高亮該場館的賽事路線（跨 sportsEvents 與 sportsEventRoutes）
  { id: "useSportsEventRouteHighlight", keys: [], Host: SportsEventRouteHighlightHost },

  // ── 水資源 / 水利（L784-897）──
  { id: "useReservoirStatusLayer", keys: ["waterReservoirs"], Host: ReservoirStatusHost },
  { id: "useRainGaugeLayer", keys: ["rainGauge"], Host: RainGaugeHost },
  { id: "useBridgeRainLayer", keys: ["bridgeRainThresholds"], Host: BridgeRainHost },
  { id: "useFloodSensorLayer", keys: ["floodSensor"], Host: FloodSensorHost },
  { id: "useFloodSensorIsochroneLayer", keys: ["floodSensorIsochrone"], Host: FloodSensorIsochroneHost },
  { id: "useTaipeiSewerLayer", keys: ["taipeiSewer"], Host: TaipeiSewerHost },
  { id: "useTaipeiEvacuateLayer", keys: ["taipeiEvacuate"], Host: TaipeiEvacuateHost },
  { id: "useTaipeiPumbLayer", keys: ["taipeiPumb"], Host: TaipeiPumbHost },
  { id: "usePrecipRasterLayer", keys: ["precipRaster"], Host: PrecipRasterHost },
  { id: "useRiverLevelLayer", keys: ["riverLevel"], Host: RiverLevelHost },
  {
    id: "useMarineObservationLayers",
    keys: ["marineObservationCwa", "marineObservationIsohe"],
    Host: MarineObservationHost,
  },
  { id: "useTwMarineHeatLayer:twMarineHeatwaves", keys: ["twMarineHeatwaves"], Host: TwMarineHeatwavesHost },
  { id: "useTwMarineHeatLayer:twCoralBleachingHeatStress", keys: ["twCoralBleachingHeatStress"], Host: TwCoralBleachingHeatStressHost },
  { id: "useGroundwaterWellsLayer", keys: ["groundwaterWells"], Host: GroundwaterWellsHost },
  { id: "useGroundwaterLayer", keys: ["groundwater"], Host: GroundwaterHost },
  { id: "useIotWraRiverLayer", keys: ["iotWraRiver"], Host: IotWraRiverHost },
  { id: "useTaoyuanWaterLayer", keys: ["taoyuanWaterLevel"], Host: TaoyuanWaterHost },
  { id: "useIotWraStructureLayer", keys: ["iotWraStructure"], Host: IotWraStructureHost },

  // ── 新聞事件資料層（L908；時間過濾在下方 useNewsTimeline，原 L1062）──
  { id: "useNewsEventsLayer", keys: ["newsEvents"], Host: NewsEventsHost },

  // ── 能源 / 電力 / 航空管制 / 環境污染（L916-1033）──
  {
    id: "useEnergyPoiLayer",
    keys: [
      "powerPlants", "osmSubstations", "osmSubstationsEhv", "osmPowerLines",
      "osmPowerTowers", "osmWindTurbines", "osmSolarFarms", "osmPowerPlantsStatic",
      "offshoreWindZones", "islandPowerGrid", "fossilFuelInfra", "geothermalWells",
      "renewablePermitsTaipei", "evChargingStations",
      // Phase 8 SSOT 6-layer
      "facPrimary", "facOffshore", "facPlanned", "facHistorical",
      "facSecondary", "facOsmSupplement",
    ],
    Host: EnergyPoiHost,
  },
  {
    // 加油站 5 層（公開）+ 石化 9 層（owner-gated）—— key 清單即 loader 的
    // GAS_STATION_FE_KEYS / FOSSIL_LOCKED_FE_KEYS
    id: "useFossilFuelLayers",
    keys: [
      "gasStationCpc", "gasStationFpcc", "gasStationTaisugar",
      "gasStationOther", "gasStationCanonical",
      "lpgSubpackaging", "lpgRetailers", "lngTerminal", "pipelineGas", "pipelineOilGas",
      "industrialRefinery", "industrialStorageTank", "industrialPowerPlant", "coalTerminal",
    ],
    Host: FossilFuelHost,
  },
  {
    id: "useLivestockLayers",
    keys: [
      "livestockFarmPig", "livestockFarmChicken", "livestockFarmCattle",
      "livestockFarmDuck", "livestockFarmGoose", "livestockFarmSheep",
      "livestockFarmOther", "livestockSlaughter",
    ],
    Host: LivestockHost,
  },
  { id: "useA1AccidentRealtimeLayer", keys: ["a1AccidentRealtime"], Host: A1AccidentRealtimeHost },
  {
    // 菱形 SDF icon 註冊：osmSubstations 的 symbol layer 前置作業，
    // 但不吃 visibility（missing-image 事件驅動、冪等）→ 不宣稱服務任何 key
    id: "useSubstationDiamondIcon",
    keys: [],
    Host: SubstationDiamondIconHost,
  },
  { id: "useOsmPowerLinesGlowLayer", keys: ["osmPowerLines"], Host: OsmPowerLinesGlowHost },
  { id: "usePowerPolesLayer", keys: ["powerPoles"], Host: PowerPolesHost },
  {
    id: "useAviationAirspaceLayer",
    keys: ["aviationControl", "aviationRestricted"],
    Host: AviationAirspaceHost,
  },
  {
    id: "useDroneZonesLayer",
    keys: ["droneNoFlyZone", "droneRestrictedZone"],
    Host: DroneZonesHost,
  },
  {
    id: "usePollutionLayers",
    keys: [
      "pollutionFacility", "pollutionPenaltyCritical", "pollutionPenaltyGeneral",
      "pollutionPenaltyMobile", "pollutionSite",
    ],
    Host: PollutionHost,
  },
  { id: "usePowerRegionBarsLayer", keys: ["powerRegionDemand"], Host: PowerRegionBarsHost },
  { id: "usePowerGenerationBeamLayer", keys: ["powerGenerationUnit"], Host: PowerGenerationBeamHost },
  { id: "usePowerPlantGlowLayer", keys: ["powerPlantGlow"], Host: PowerPlantGlowHost },
  { id: "useBuildingsNightBloomLayer", keys: ["buildingsGba"], Host: BuildingsNightBloomHost },
  { id: "useSubstationEhvGlowLayer", keys: ["substationEhvGlow"], Host: SubstationEhvGlowHost },
  { id: "usePowerLinesGlowTestLayer", keys: ["powerLinesGlow"], Host: PowerLinesGlowTestHost },
  { id: "useAviationRestrictedGlowLayer", keys: ["aviationRestrictedGlow"], Host: AviationRestrictedGlowHost },

  // ── HAZARD（L1040-1059）──
  { id: "useLightningLayer:tpc", keys: ["lightning"], Host: LightningHost },
  { id: "useLightningLayer:cwa", keys: ["lightningCwa"], Host: LightningCwaHost },
  { id: "useNuclearLayer", keys: ["nuclearRadiation"], Host: NuclearHost },
  { id: "useErHospitalLayer", keys: ["erHospital"], Host: ErHospitalHost },
  // 環境即時 4 層（migration 419–422）：當下快照，共用 useEnvironmentLiveLayer
  { id: "useEnvironmentLiveLayer:nuscGammaRadiation", keys: ["nuscGammaRadiation"], Host: NuscGammaRadiationHost },
  { id: "useEnvironmentLiveLayer:waterEffluentLive", keys: ["waterEffluentLive"], Host: WaterEffluentLiveHost },
  { id: "useEnvironmentLiveLayer:cemsStackLive", keys: ["cemsStackLive"], Host: CemsStackLiveHost },
  { id: "useEnvironmentLiveLayer:cwaUvDaily", keys: ["cwaUvDaily"], Host: CwaUvDailyHost },
  { id: "useLibrarySeatsLayer", keys: ["librarySeats"], Host: LibrarySeatsHost },
  { id: "useParkingLayer", keys: ["parkingOnstreet", "parkingOffstreet"], Host: ParkingHost },

  // ── 新聞時間過濾 + 地震（L1062-1082）──
  { id: "useNewsTimeline", keys: ["newsEvents"], Host: NewsTimelineHost },
  { id: "useEarthquakeLayer", keys: ["earthquakes"], Host: EarthquakeHost },
  { id: "useEarthquakeReplayLayer", keys: ["earthquakeReplay"], Host: EarthquakeReplayHost },
  { id: "useSoilLiquefactionLayers", keys: ["soilLiquefactionPotential", "weakSoilClay0To5", "weakSoilSand0To5", "weakSoilClay5To10", "weakSoilSand5To10", "weakSoilClay10To20", "weakSoilSand10To20", "liquefactionMonitoringSites"], Host: SoilLiquefactionHost },
  { id: "useBssBridgeLayers", keys: ["bssNationalBridgePreview", "bssNationalBridgePointsPreview"], Host: BssBridgeHost },
  { id: "useBridgeResilienceLayers", keys: ["bridgeResilienceTwinCity"], Host: BridgeResilienceHost },
  { id: "useBusCrowdingSimLayer", keys: ["busCrowdingSim"], Host: BusCrowdingSimHost },
  { id: "useTransitReachGridLayer", keys: ["transitReachGrid"], Host: TransitReachGridHost },
  { id: "useTransitReachPlaybackLayer", keys: ["transitReachPlayback"], Host: TransitReachPlaybackHost },
  { id: "useFreewayTdcsSimLayer", keys: ["freewayTdcsSim"], Host: FreewayTdcsSimHost },
  { id: "useTransitAccessGridLayer", keys: ["transitAccessGrid"], Host: TransitAccessGridHost },
  { id: "useTransitAccessPlaybackLayer", keys: ["transitAccessPlayback"], Host: TransitAccessPlaybackHost },

  // ── 全球氣候 / 世界（L1088-1154）──
  { id: "useEarthquakesGlobalLayer", keys: ["earthquakesGlobal"], Host: EarthquakesGlobalHost },
  { id: "useTyphoonTracksLayer", keys: ["typhoonTracks"], Host: TyphoonTracksHost },
  { id: "useTyphoonAgencyForecastsLayer", keys: ["typhoonAgencyForecasts"], Host: TyphoonAgencyForecastsHost },
  { id: "useWorldTrashDebrisLayer", keys: ["worldTrashDebris"], Host: WorldTrashDebrisHost },
  { id: "useGlobalEventsLayer", keys: ["globalEvents"], Host: GlobalEventsHost },
  countrySlot("JP", 2), // 日本國家包（src/countries/jp/）
  { id: "useHistoricalMapSinicaLayer", keys: ["historicalMapSinica", "historicalMapPostwar", "historicalImagery", "historicalBoundaries", "historicalLandUse", "historicalThematic"], Host: HistoricalMapSinicaHost },
  countrySlot("JP", 3), // 日本國家包（src/countries/jp/）
  countrySlot("GB", 1), // 英國國家包（src/countries/gb/）
  countrySlot("KR", 1), // 南韓國家包（src/countries/kr/）
  countrySlot("CA", 1), // 加拿大國家包（src/countries/ca/）
  countrySlot("IE", 1), // 愛爾蘭國家包（src/countries/ie/）
  countrySlot("PH", 1), // 菲律賓國家包（src/countries/ph/）
  countrySlot("ID", 1), // 印尼國家包（src/countries/id/）
  // 美國（2026-11-25 第 0–1 波：行政邊界、人口、交通 4 層、能源 5 層）
  { id: "useUsAdminLayers", keys: ["usAdminBoundaries"], Host: UsAdminHost },
  { id: "useUsPopulationLayers", keys: ["usPopulation"], Host: UsPopulationHost },
  { id: "useUsStationsLayer", keys: ["usStations"], Host: UsStationsHost },
  { id: "useUsRailLinesLayer", keys: ["usRailLines"], Host: UsRailLinesHost },
  { id: "useUsHighwaysLayer", keys: ["usHighways"], Host: UsHighwaysHost },
  { id: "useUsTransportHubsLayer", keys: ["usTransportHubs"], Host: UsTransportHubsHost },
  { id: "useUsPowerPlantsLayer", keys: ["usPowerPlants"], Host: UsPowerPlantsHost },
  { id: "useUsPowerGridLayer", keys: ["usPowerGrid"], Host: UsPowerGridHost },
  { id: "useUsRenewablesLayer", keys: ["usRenewables"], Host: UsRenewablesHost },
  { id: "useUsOilGasLayer", keys: ["usOilGas"], Host: UsOilGasHost },
  { id: "useUsStateWellsLayer", keys: ["usStateWells"], Host: UsStateWellsHost },
  { id: "useUsFuelStationsLayer", keys: ["usFuelStations"], Host: UsFuelStationsHost },
  { id: "useUsNavAidsLayer", keys: ["usNavAids"], Host: UsNavAidsHost },
  { id: "useUsOceanStationsLayer", keys: ["usOceanStations"], Host: UsOceanStationsHost },
  { id: "useUsFerryRoutesLayer", keys: ["usFerryRoutes"], Host: UsFerryRoutesHost },
  { id: "useUsAmtrakRoutesLayer", keys: ["usAmtrakRoutes"], Host: UsAmtrakRoutesHost },
  { id: "useUsAirspaceLayer", keys: ["usAirspace"], Host: UsAirspaceHost },
  { id: "useUsSchoolsLayer", keys: ["usSchools"], Host: UsSchoolsHost },
  { id: "useUsCampusesLayer", keys: ["usCampuses"], Host: UsCampusesHost },
  { id: "useUsSchoolDistrictsLayer", keys: ["usSchoolDistricts"], Host: UsSchoolDistrictsHost },
  { id: "useUsChildcareLayer", keys: ["usChildcare"], Host: UsChildcareHost },
  { id: "useUsLongTermCareLayer", keys: ["usLongTermCare"], Host: UsLongTermCareHost },
  { id: "useUsHospitalsLayer", keys: ["usHospitals"], Host: UsHospitalsHost },
  { id: "useUsHealthCentersLayer", keys: ["usHealthCenters"], Host: UsHealthCentersHost },
  { id: "useUsHivCareLayer", keys: ["usHivCare"], Host: UsHivCareHost },
  { id: "useUsSheltersLayer", keys: ["usShelters"], Host: UsSheltersHost },
  { id: "useUsPoliceLayer", keys: ["usPolice"], Host: UsPoliceHost },
  { id: "useUsCourtsPrisonsLayer", keys: ["usCourtsPrisons"], Host: UsCourtsPrisonsHost },
  { id: "useUsBorderCrossingsLayer", keys: ["usBorderCrossings"], Host: UsBorderCrossingsHost },
  { id: "useUsPlaceNamesLayer", keys: ["usPlaceNames"], Host: UsPlaceNamesHost },
  { id: "useUsUrbanAreasLayer", keys: ["usUrbanAreas"], Host: UsUrbanAreasHost },
  { id: "useUsTopoIndexLayer", keys: ["usTopoIndex"], Host: UsTopoIndexHost },
  { id: "useUsTribalAreasLayer", keys: ["usTribalAreas"], Host: UsTribalAreasHost },
  { id: "useUsFireStationsLayer", keys: ["usFireStations"], Host: UsFireStationsHost },
  { id: "useUsCountySocioeconomicLayer", keys: ["usCountySocioeconomic"], Host: UsCountySocioeconomicHost },
  { id: "useUsCountyHousingLayer", keys: ["usCountyHousing"], Host: UsCountyHousingHost },
  { id: "useUsNibrsCountyLayer", keys: ["usNibrsCounty"], Host: UsNibrsCountyHost },
  { id: "useUsPresident2024Layer", keys: ["usPresident2024"], Host: UsPresident2024Host },
  { id: "useUsSnapRetailersLayer", keys: ["usSnapRetailers"], Host: UsSnapRetailersHost },
  { id: "useUsBikeshareLayer", keys: ["usBikeshare"], Host: UsBikeshareHost },
  { id: "useUsUasFacilityMapLayer", keys: ["usUasFacilityMap"], Host: UsUasFacilityMapHost },
  { id: "useUsPrimarySecondaryRoadsLayer", keys: ["usPrimarySecondaryRoads"], Host: UsPrimarySecondaryRoadsHost },
  { id: "useUsGradeCrossingsLayer", keys: ["usGradeCrossings"], Host: UsGradeCrossingsHost },
  { id: "useUsFatalCrashesLayer", keys: ["usFatalCrashes"], Host: UsFatalCrashesHost },
  { id: "useUsBridgesLayer", keys: ["usBridges"], Host: UsBridgesHost },
  { id: "useUsFaultsLayer", keys: ["usFaults"], Host: UsFaultsHost },
  { id: "useUsTornadoTracksLayer", keys: ["usTornadoTracks"], Host: UsTornadoTracksHost },
  { id: "useUsWildfirePerimetersLayer", keys: ["usWildfirePerimeters"], Host: UsWildfirePerimetersHost },
  { id: "useUsWastewaterLayer", keys: ["usWastewater"], Host: UsWastewaterHost },
  { id: "useUsMonitoringStationsLayer", keys: ["usMonitoringStations"], Host: UsMonitoringStationsHost },
  { id: "useUsDamsLayer", keys: ["usDams"], Host: UsDamsHost },
  { id: "useUsSportsFacilitiesLayer", keys: ["usSportsFacilities"], Host: UsSportsFacilitiesHost },
  { id: "useUsParksLayer", keys: ["usParks"], Host: UsParksHost },
  { id: "useUsCemeteriesLayer", keys: ["usCemeteries"], Host: UsCemeteriesHost },
  { id: "useUsBeachStationsLayer", keys: ["usBeachStations"], Host: UsBeachStationsHost },
  { id: "useUsOpportunityZonesLayer", keys: ["usOpportunityZones"], Host: UsOpportunityZonesHost },
  { id: "useUsQualifiedTractsLayer", keys: ["usQualifiedTracts"], Host: UsQualifiedTractsHost },
  { id: "useUsHistoricPlacesLayer", keys: ["usHistoricPlaces"], Host: UsHistoricPlacesHost },
  { id: "useUsScenicBywaysLayer", keys: ["usScenicByways"], Host: UsScenicBywaysHost },
  { id: "useUsCultureVenuesLayer", keys: ["usCultureVenues"], Host: UsCultureVenuesHost },
  { id: "useUsAttractionsLayer", keys: ["usAttractions"], Host: UsAttractionsHost },
  { id: "useUsLodgingLayer", keys: ["usLodging"], Host: UsLodgingHost },
  { id: "useUsEnergyStarHotelsLayer", keys: ["usEnergyStarHotels"], Host: UsEnergyStarHotelsHost },
  { id: "useUsRestaurantsLayer", keys: ["usRestaurants"], Host: UsRestaurantsHost },
  { id: "useUsCafesBarsLayer", keys: ["usCafesBars"], Host: UsCafesBarsHost },
  { id: "useUsPublicServicesLayer", keys: ["usPublicServices"], Host: UsPublicServicesHost },
  { id: "useUsFinancialPointsLayer", keys: ["usFinancialPoints"], Host: UsFinancialPointsHost },
  { id: "useUsAntennaStructuresLayer", keys: ["usAntennaStructures"], Host: UsAntennaStructuresHost },
  { id: "useUsPlacesOfWorshipLayer", keys: ["usPlacesOfWorship"], Host: UsPlacesOfWorshipHost },
  { id: "useUsFuneralServicesLayer", keys: ["usFuneralServices"], Host: UsFuneralServicesHost },
  { id: "useUsMicroplasticsLayer", keys: ["usMicroplastics"], Host: UsMicroplasticsHost },
  { id: "useUsPollutionIncidentsLayer", keys: ["usPollutionIncidents"], Host: UsPollutionIncidentsHost },
  { id: "useUsCoastalSurveySitesLayer", keys: ["usCoastalSurveySites"], Host: UsCoastalSurveySitesHost },
  { id: "useUsMarineProtectedLayer", keys: ["usMarineProtected"], Host: UsMarineProtectedHost },
  { id: "useUsCoastalZoneLayer", keys: ["usCoastalZone"], Host: UsCoastalZoneHost },
  { id: "useUsArtificialReefsLayer", keys: ["usArtificialReefs"], Host: UsArtificialReefsHost },
  { id: "useUsTriManufacturingLayer", keys: ["usTriManufacturing"], Host: UsTriManufacturingHost },
  { id: "useUsSlaughterhousesLayer", keys: ["usSlaughterhouses"], Host: UsSlaughterhousesHost },
  { id: "useUsAnimalServicesLayer", keys: ["usAnimalServices"], Host: UsAnimalServicesHost },
  { id: "useUsCountyBusinessLayer", keys: ["usCountyBusiness"], Host: UsCountyBusinessHost },
  { id: "useUsCountyLivestockLayer", keys: ["usCountyLivestock"], Host: UsCountyLivestockHost },
  { id: "useUsLandfillsLayer", keys: ["usLandfills"], Host: UsLandfillsHost },
  { id: "useUsWeatherStationsLayer", keys: ["usWeatherStations"], Host: UsWeatherStationsHost },
  { id: "useUsAirQualityStationsLayer", keys: ["usAirQualityStations"], Host: UsAirQualityStationsHost },
  { id: "useUsSuperfundSitesLayer", keys: ["usSuperfundSites"], Host: UsSuperfundSitesHost },
  { id: "useUsNationalForestsLayer", keys: ["usNationalForests"], Host: UsNationalForestsHost },
  { id: "useUsRoadlessAreasLayer", keys: ["usRoadlessAreas"], Host: UsRoadlessAreasHost },
  { id: "useUsForestRecreationSitesLayer", keys: ["usForestRecreationSites"], Host: UsForestRecreationSitesHost },
  { id: "useUsForestRoadsLayer", keys: ["usForestRoads"], Host: UsForestRoadsHost },
  { id: "useUsProtectedAreasLayer", keys: ["usProtectedAreas"], Host: UsProtectedAreasHost },
  { id: "useUsCriticalHabitatLayer", keys: ["usCriticalHabitat"], Host: UsCriticalHabitatHost },
  { id: "useUsSpeciesObservationsLayer", keys: ["usSpeciesObservations"], Host: UsSpeciesObservationsHost },
  { id: "useUsCountyRiskLayer", keys: ["usCountyRisk"], Host: UsCountyRiskHost },
  { id: "useUsLegislativeLayers", keys: ["usLegislativeDistricts"], Host: UsLegislativeDistrictsHost },
  countrySlot("NO", 1), // 挪威國家包（src/countries/no/）
  countrySlot("EE", 1), // 愛沙尼亞國家包（src/countries/ee/）
  countrySlot("NL", 1), // 荷蘭國家包（src/countries/nl/）
  countrySlot("CH", 1), // 瑞士國家包（src/countries/ch/）
  countrySlot("LU", 1), // 盧森堡國家包（src/countries/lu/）
  countrySlot("AT", 1), // 奧地利國家包（src/countries/at/）
  countrySlot("FI", 1), // 芬蘭國家包（src/countries/fi/）
  countrySlot("DK", 1), // 丹麥國家包（src/countries/dk/）
  countrySlot("MT", 1), // 馬爾他國家包（src/countries/mt/）
  countrySlot("SG", 1), // 新加坡國家包（src/countries/sg/）
  countrySlot("KH", 1), // 柬埔寨國家包（src/countries/kh/）
  countrySlot("TL", 1), // 東帝汶國家包（src/countries/tl/）
  countrySlot("BN", 1), // 汶萊國家包（src/countries/bn/）
  countrySlot("MY", 1), // 馬來西亞國家包（src/countries/my/）
  countrySlot("IN", 1), // 印度國家包（src/countries/in/）
  countrySlot("LA", 1), // 寮國國家包（src/countries/la/）
  countrySlot("MO", 1), // 澳門國家包（src/countries/mo/）
  countrySlot("HK", 1), // 香港國家包（src/countries/hk/）
  countrySlot("FR", 1), // 法國國家包（src/countries/fr/）
  // 美國屬地（2026-11-25 波多黎各、關島第 0–1 波）：行政邊界、人口、規格驅動 8×2 層
  { id: "usePrAdminLayers", keys: ["prAdminBoundaries"], Host: PrAdminHost },
  { id: "usePrPopulationLayers", keys: ["prPopulation"], Host: PrPopulationHost },
  { id: "useGuAdminLayers", keys: ["guAdminBoundaries"], Host: GuAdminHost },
  { id: "useGuPopulationLayers", keys: ["guPopulation"], Host: GuPopulationHost },
  ...Object.entries(UST_DATA_HOSTS).map(([key, Host]) => ({ id: `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`, keys: [key as keyof typeof UST_DATA_HOSTS], Host })),
  ...Object.entries(UST_METRIC_HOSTS).map(([key, Host]) => ({ id: `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`, keys: [key as keyof typeof UST_METRIC_HOSTS], Host })),
  countrySlot("TH", 1), // 泰國國家包（src/countries/th/）
  countrySlot("VN", 1), // 越南國家包（src/countries/vn/）
  countrySlot("PH", 2), // 菲律賓國家包（src/countries/ph/）
  countrySlot("CN", 1), // 中國國家包（src/countries/cn/）
  countrySlot("CA", 2), // 加拿大國家包（src/countries/ca/）
  countrySlot("GB", 2), // 英國國家包（src/countries/gb/）
  countrySlot("JP", 4), // 日本國家包（src/countries/jp/）
  { id: "useClimateParticleLineLayer:wind", keys: ["windField"], Host: WindFieldHost },
  { id: "useClimateParticleLineLayer:ocean", keys: ["oceanCurrents"], Host: OceanCurrentsHost },
  { id: "useDustForecastLayer", keys: ["dustForecast"], Host: DustForecastHost },

  // ── 災防告警 + 共機活動區（L1157 / L1193）──
  {
    id: "useDisasterAlertLayer",
    keys: ["lifelineAlerts", "floodAlerts", "weatherAlerts", "transitAlerts", "safetyAlerts"],
    Host: DisasterAlertHost,
  },
  { id: "usePlaActivityLayer", keys: ["plaActivity"], Host: PlaActivityHost },
  // 新層（2026-08-12）：插在 plaActivity 之後 —— 既有 entry 的相對順序不變，
  // 本層的 source/layer 因此加在共機活動區之上（船點要壓在活動區面之上才點得到）
  { id: "useAisNetMarkersLayer", keys: ["aisNetMarkers"], Host: AisNetMarkersHost },
  { id: "useAisUnknownSignalsLayer", keys: ["aisUnknownSignals"], Host: AisUnknownSignalsHost },
  { id: "useVesselWatchLayer", keys: ["vesselWatch"], Host: VesselWatchHost },
  {
    id: "useGlobalMaritimeLayers",
    keys: ["aisstreamVessels", "gfwVesselPresence"],
    Host: GlobalMaritimeHost,
  },
  { id: "usePelyrVesselsLayer", keys: ["pelyrVessels"], Host: PelyrVesselsHost },
  { id: "useGfwHourlyGridLayer", keys: ["gfwHourlyGrid"], Host: GfwHourlyGridHost },
  { id: "useGfwHourlyTracksLayer", keys: ["gfwHourlyTracks"], Host: GfwHourlyTracksHost },
  { id: "useGfwFishingEffortLayer", keys: ["gfwFishingEffort"], Host: GfwFishingEffortHost },
  { id: "useGfwDarkVesselsLayer", keys: ["gfwDarkVessels"], Host: GfwDarkVesselsHost },

  // ── 衛星（L1204）──
  {
    id: "useSatellitesLayer",
    keys: [
      "satellitesYaogan", "satellitesJilin", "satellitesGaofen", "satellitesTJS",
      "satellitesBeidou", "satellitesShiyan", "satellitesTaiwan", "satellitesUSA",
      "satellitesJapan", "satellitesRussia", "satellitesIndia", "satellitesKorea",
      "satellitesFrance", "satellitesGermany", "satellitesItaly", "satellitesIsrael",
    ],
    Host: SatellitesHost,
  },

  // ── 路況 / 火災 / 清潔隊（L1230-1261）──
  { id: "useRoadEventsLayer", keys: ["roadEvents"], Host: RoadEventsHost },
  { id: "useRoadExcavationLayer", keys: ["roadExcavation"], Host: RoadExcavationHost },
  { id: "useFireEventsLayer", keys: ["fireEvents"], Host: FireEventsHost },
  { id: "useFireLatestLayer", keys: ["fireLatest"], Host: FireLatestHost },
  { id: "useWasteCleaningSquadLayer", keys: ["wasteCleaningSquads"], Host: WasteCleaningSquadHost },

  // ── 地形 raster / 坡度坡向 / 氣象空品影像（L1264-1306）──
  { id: "useStaticRasterLayer:hillshade", keys: ["hillshade"], Host: HillshadeHost },
  { id: "useGibsNightLightsLayer", keys: ["gibsNightLights"], Host: GibsNightLightsHost },
  // 衛星植被擾動（實驗，站主限定）：NASA OPERA DIST 兩個 GIBS raster（2026-12-09）
  { id: "useOperaDistGibsLayer:annual", keys: ["operaDistAnnual"], Host: OperaDistAnnualHost },
  { id: "useOperaDistGibsLayer:alert", keys: ["operaDistAlert"], Host: OperaDistAlertHost },
  { id: "useSlopeVectorLayer", keys: ["slopeVector"], Host: SlopeVectorHost },
  { id: "useAspectVectorLayer", keys: ["aspectVector"], Host: AspectVectorHost },
  {
    id: "useCwaImageryLayer",
    keys: ["cwaCloudImagery", "cwaRadarImagery"],
    Host: CwaImageryHost,
  },
  { id: "useAqiImageryLayer", keys: ["aqiImagery"], Host: AqiImageryHost },
  { id: "useAqiStationsLayer", keys: ["aqiStations"], Host: AqiStationsHost },
  { id: "useMicroSensorsLayer", keys: ["aqiMicroSensors"], Host: MicroSensorsHost },

  // ── 道路壅塞 / 殯葬密度 / 溫度網格（L1309-1337）──
  { id: "useFreewayLayer", keys: ["freewayCongestion"], Host: FreewayHost },
  { id: "useRoadCongestionLayer", keys: ["roadCongestion"], Host: RoadCongestionHost },
  { id: "useFreewayGantryReplayLayer", keys: ["freewayGantryReplay"], Host: FreewayGantryReplayHost },
  { id: "useFreewayCmsReplayLayer", keys: ["freewayCmsReplay"], Host: FreewayCmsReplayHost },
  { id: "useFuneralDensityLayer", keys: ["funeralOperatorDensity"], Host: FuneralDensityHost },
  // R6 段 1：溫度波「立體效果」關時的平面網格也由這支 host 畫（同一個 Mapbox 層 id）
  { id: "useTemperatureGridLayer", keys: ["temperatureGrid", "temperatureWave"], Host: TemperatureGridHost },

  // ── AR-22 P4 新增：原本是 App.tsx 的 inline useEffect ──────────────
  // 它們吃 `transportParams.<xxx>Params`，留在 App 等於「拖任一 slider →
  // 整棵樹 reconcile」。資料源（loader ＋ zoom 驅動的 resolution）仍在 App，
  // 經 hostDeps 傳入；這裡只負責「把資料畫上去」那一段。
  // ⚠️ 順序沿用 App.tsx 原本的 effect 宣告順序（rail → h3 → popCount →
  //    indicators → socio → spatial → youbike）。
  { id: "railTracks", keys: ["rail"], Host: RailTracksHost },
  { id: "h3Population", keys: ["h3Population"], Host: H3PopulationHost },
  { id: "popCount", keys: ["popCount"], Host: PopCountHost },
  { id: "indicators", keys: ["indicators"], Host: IndicatorsHost },
  { id: "socioeconomic", keys: ["socioeconomic"], Host: SocioeconomicHost },
  { id: "spatialEconomy", keys: ["spatialEconomy"], Host: SpatialEconomyHost },
  { id: "youbikeFullness", keys: ["youbikeFullness"], Host: YoubikeHost },
  { id: "useAnimalAdoptionLayer", keys: ["animalAdoption"], Host: AnimalAdoptionHost },
  { id: "useAnimalShelterPressureLayer", keys: ["animalShelterPressure"], Host: AnimalShelterPressureHost },
  { id: "useAnimalWelfarePointsLayer", keys: ["animalWelfarePoints"], Host: AnimalWelfarePointsHost },
  // 運動賽事場館（公開靜態檔；依篩選逐館重算場數後 setData）
  { id: "useSportsEventsLayer", keys: ["sportsEvents"], Host: SportsEventsHost },
  // 集會與活動（R2 每日快照，每 60 分鐘重抓）
  { id: "usePublicGatheringsLayer", keys: ["publicGatherings"], Host: PublicGatheringsHost },
  // 政治：2026 選舉活動（owner-only RPC；時間軸只改資料的 _past，不改 paint）
  { id: "useElectionEventsLayer", keys: ["electionEvents2026"], Host: ElectionEventsHost },
  // 設施研究 M 四層（站主限定，owner-data 私人檔；同一支 hook，各讀自己的檔）
  { id: "useSiteStudyMLayer", keys: ["siteStudyM"], Host: SiteStudyMHost },
  { id: "useSiteStudyMRangesLayer", keys: ["siteStudyMRanges"], Host: SiteStudyMRangesHost },
  { id: "useSiteStudyMParcelsLayer", keys: ["siteStudyMParcels"], Host: SiteStudyMParcelsHost },
  { id: "useSiteStudyMPastLayer", keys: ["siteStudyMPast"], Host: SiteStudyMPastHost },
  // 政治：2024 投開票所（公開 bbox RPC；moveend debounce、zoom ≥ 12 才查）
  { id: "usePollingStationsLayer", keys: ["pollingStations2024"], Host: PollingStationsHost },
  // 政治：2026 議員選區（公開 RPC，一次抓全臺）
  { id: "useCouncilDistrictsLayer", keys: ["councilDistricts2026"], Host: CouncilDistrictsHost },
  // 即時 119 案件／警廣即時路況（owner-only RPC mig 555；當下快照，每分鐘重抓，不接時間軸）
  { id: "useFire119LiveLayer", keys: ["fire119Live"], Host: Fire119LiveHost },
  { id: "usePbsRoadEventsLiveLayer", keys: ["pbsRoadEventsLive"], Host: PbsRoadEventsLiveHost },
  // 台灣圖層延伸 B8（2026-11-22）：R2 即時快照
  { id: "useDengueClusterLayer", keys: ["dengueClusters"], Host: DengueClustersHost },
  { id: "useNavNoticesLayer", keys: ["navNotices"], Host: NavNoticesHost },
  { id: "useTideSwellAlertsLayer", keys: ["tideSwellAlerts"], Host: TideSwellAlertsHost },
  // 30 天地圖挑戰 Day 8：1955 中和鄉都市計畫圖（單張 image source）
  { id: "useMapchallengeDay08PlanLayer", keys: ["mapchallengeDay08Plan1955"], Host: MapchallengeDay08PlanHost },
  // 30 天地圖挑戰 Day 17 光與暗：真正的黑夜（image source＋保護區面）、入夜變亮（canvas source，timeStore 訂閱）
  { id: "useMapchallengeDay17DarkSkyLayer", keys: ["mapchallengeDay17DarkSky"], Host: MapchallengeDay17DarkSkyHost },
  { id: "useMapchallengeDay17NightFallLayer", keys: ["mapchallengeDay17NightFall"], Host: MapchallengeDay17NightFallHost },
  { id: "useMapchallengeDay19PotentialLayer", keys: ["mapchallengeDay19Potential"], Host: MapchallengeDay19PotentialHost },
  // 台灣圖層延伸 B5：縣市間遷徙流向（geojson 弧線＋端點，年份與統計底色連動）
  { id: "useCountyMigrationFlowsLayer", keys: ["twCountyMigrationFlows"], Host: CountyMigrationFlowsHost },
  ...WORLD_SKI_HOSTS,
]);
