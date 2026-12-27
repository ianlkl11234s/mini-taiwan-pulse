import { describe, expect, it } from "vitest";
import { GATED_LAYERS } from "../../components/sidebar/layerCatalog";
import { LAYER_MANIFEST } from "../layerManifest";
import { loadAllPacks } from "../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5a）一起驗
await loadAllPacks();

// 站主限定名單的唯一來源＝manifest topics "OWNER_ONLY"；GATED_LAYERS 由它派生（layerCatalog.ts）。
// 這是安全清單：下面釘死完整 key，少一個標記（＝私人圖層對外開放）或多一個都要紅，
// 改名單時同步更新本表與 gis-platform public.gated_layers。
const PINNED = [
  // 畜牧
  "livestockFarmPig", "livestockFarmChicken", "livestockFarmCattle", "livestockFarmDuck",
  "livestockFarmGoose", "livestockFarmSheep", "livestockFarmOther", "livestockSlaughter",
  // 石化 · 油氣
  "lpgSubpackaging", "lpgRetailers", "lngTerminal", "pipelineGas", "pipelineOilGas",
  "industrialRefinery", "industrialStorageTank", "industrialPowerPlant", "coalTerminal", "fossilFuelInfra",
  // 電力 · 電網
  "osmSubstationsEhv", "osmSubstations", "osmPowerLines", "osmPowerTowers", "substationEhvGlow", "powerLinesGlow",
  // 電力 · 廠
  "facPrimary", "facPlanned", "facHistorical", "facSecondary", "facOsmSupplement", "powerGenerationUnit", "powerPlantGlow",
  "aviationRestrictedGlow",
  "busCrowdingSim",
  // 衛星植被擾動（實驗，2026-12-09）：只是 UI 鎖（NASA 公開圖磚）；gis-platform gated_layers 待補
  "operaDistAnnual", "operaDistAlert",
  // 已從 sidebar 下架但 API 敏感（無 LayerDef、無介面）
  "facOffshore", "osmPowerPlantsStatic", "powerPlants",
  // 日本水資源
  "jpWaterDams", "jpWaterRivers", "jpWaterSupplyFacilities", "jpWaterSupplyAreas",
  "jpWaterSewerFacilities", "jpWaterGroundwaterSites", "jpWaterNilimDams", "jpWaterAgriculturalPonds",
  // 橋梁（BSS 授權 HOLD）
  "bssNationalBridgePreview", "bssNationalBridgePointsPreview", "bridgeResilienceTwinCity",
  // 土壤液化／軟弱土層
  "soilLiquefactionPotential", "weakSoilClay0To5", "weakSoilSand0To5", "weakSoilClay5To10",
  "weakSoilSand5To10", "weakSoilClay10To20", "weakSoilSand10To20", "liquefactionMonitoringSites",
  "water1944Taipei", "gbPollutionInventoryEngland", "allenCoralAtlas",
  // 愛爾蘭 Coillte 國有林（第 5c 波，條款限私人研究、不得轉供；gis-platform mig 512）
  "ieCoillteRecreation", "ieCoillteForestRoads",
  // 南韓首爾用途地域（data.go.kr 註含第三方權利；站主 2026-11-14 決定站主限定；gis-platform mig 554）
  "krSeoulZoning",
  // 越南 WDPCA 保護區 raster（WDPCA 條款禁再散布；站主 2026-11-17 W6-1 選 A＋B；gated_layers migration 待補）
  "vnWdpca",
  // 即時 119 案件／警廣即時路況（站主 2026-11-16 決策 4 全部站主限定；gis-platform mig 555）
  "fire119Live", "pbsRoadEventsLive",
  // 日本周邊即時船舶（Pelyr 授權不得對外提供船位；gis-platform mig 597）
  "pelyrVessels",
  // 英國列車重播測試圖層（站主 2026-11-23「先做成一個測試 layer」；只有 2026-11-21 一天，owner-data 私人檔；gis-platform gated_layers migration 待套用）
  "gbRailReplay",
  // 日韓 Skimap.org 雪場點（Skimap.org 條款不允許散布；站主 2026-12-01 同意站主限定；owner-data 私人檔；gis-platform gated_layers migration 待補）
  "jpSkiAreasSkimap", "krSkiAreasSkimap",
  // 設施研究 M（站主 2026-11-24 決定站主限定；owner-data 私人檔）
  "siteStudyM", "siteStudyMRanges", "siteStudyMParcels", "siteStudyMPast",
  // 中國第 0–1 波 9 層（使用者 2026-11-10 決定站主限定；私人 owner-data 圖磚）
  "cnAdminBoundaries", "cnPopulation", "cnPopulationGrid", "cnBusStops", "cnTransportHubs", "cnMajorRoads",
  "cnPowerPlants", "cnPowerGrid", "cnPipelines",
  // 中國第 2–5 波 15 層（2026-11-16，同上站主限定；gis-platform gated_layers 待補）
  "cnEez", "cnTerrain", "cnPlaceNames", "cnEthnicAutonomy", "cnDams", "cnRivers", "cnActiveFaults", "cnNatureReserves",
  "cnWdpa", "cnAquaculture", "cnSoil", "cnBridgesTunnels", "cnSchools", "cnMedical", "cnNuclearPlants",
  // 澳門 63 層（2026-12-27，整國站主限定，私人 owner-data 圖磚；gis-platform gated_layers 待補）
  "moAdminBoundaries", "moBuildings", "moGazetteer", "moPopulation", "moParishExpense", "moRoads",
  "moLrt", "moTransportHubs", "moCarparks", "moTaxiStands", "moVehicleOverpass", "moPedestrianOverpass",
  "moPowerPlants", "moSubstations", "moFuelStations", "moLandUse", "moPlanningConditions", "moReclamation",
  "moIndustrial", "moPostalServices", "moToilets", "moFinance", "moWaterSewage", "moWaterLevelStations",
  "moStormSurgeZones", "moShelters", "moSlopes", "moEarthquakes", "moFloodWorks", "moPolice",
  "moFireStations", "moJustice", "moCustomsImmigration", "moHealth", "moElderlyServices", "moChildcare",
  "moSocialServices", "moSchools", "moPublicHousing", "moMarkets", "moWeatherStations", "moNoiseStations",
  "moRecycling", "moWasteFacilities", "moEcoHotels", "moSpeciesGrid", "moTreeCover", "moWetlands",
  "moSoil", "moSports", "moParks", "moTrails", "moTrailPavilions", "moCultureFacilities",
  "moHeritage", "moWorldHeritage", "moCemeteries", "moStayEat", "moShops", "moWalkingTour",
  "moCasinos", "moReligion", "moTerrain",
  // 香港 99 層（2026-12-28，整國站主限定，私人 owner-data 圖磚；gis-platform gated_layers 待補）
  "hkAdminBoundaries", "hkBuildings", "hkLots", "hkGazetteer", "hkVillages", "hkOzpPlanningAreas",
  "hkDcConstituencies", "hkHarbourLimit", "hkContours", "hkPublicOpenSpace", "hkPopulation", "hkEstablishments",
  "hkBuildingAge", "hkHosTransactions2024", "hkHousingProgramme", "hkLandSales", "hkPresaleConsents", "hkPublicHousing",
  "hkRvdValuation", "hkIndustrialLand", "hkRoads", "hkTransitStops", "hkTramFerry", "hkPedestrianFacilities",
  "hkRoadStructures", "hkBorderControl", "hkAirports", "hkCargoWorkingAreas", "hkMeteredParking", "hkTrafficFacilities",
  "hkJunctionBlacksites", "hkPowerPlants", "hkPowerGridOsm", "hkFuelStations", "hkOilStorage", "hkBankBranches",
  "hkPostOffices", "hkFehdFacilities", "hkMarkets", "hkBurialGrounds", "hkFuneralFacilities", "hkTemples",
  "hkDrainage", "hkWaterSupply", "hkSeawallsOsm", "hkFloodProneAreas", "hkTyphoonTracks", "hkLandslides",
  "hkSlopes", "hkFireCalls", "hkFireStations", "hkGeology", "hkHillsideWorks", "hkTemporaryShelters",
  "hkPolice", "hkCorrectional", "hkAed", "hkDrugTreatment", "hkHealthFacilities", "hkCareServices",
  "hkElderlyResidential", "hkSocialServiceCentres", "hkSchools", "hkKindergartens", "hkSchoolPremises", "hkSchoolNets",
  "hkAircraftNoise", "hkRaingauges", "hkRecyclingPoints", "hkSewageFacilities", "hkShorelineCleanliness", "hkWasteFacilities",
  "hkBeachWater", "hkArtificialReefs", "hkFishCultureZones", "hkNavigation", "hkTideStations", "hkRedTide",
  "hkCountryParks", "hkPriorityConservation", "hkSpeciesGrid", "hkWetlands", "hkWoodland", "hkTrees",
  "hkFarmland", "hkFarms", "hkLivestockFarms", "hkAnimalServices", "hkParks", "hkSportsVenues",
  "hkHikingTrails", "hkTrailFacilities", "hkCultureFacilities", "hkHeritage", "hkCampsites", "hkCountryParkAttractions",
  "hkHotels", "hkDttCoverage", "hkTerrain",
].sort();

describe("站主限定名單（manifest OWNER_ONLY ⇔ GATED_LAYERS）", () => {
  it("manifest 標 OWNER_ONLY 的 key 與釘死清單完全一致", () => {
    const tagged = Object.values(LAYER_MANIFEST).filter((e) => e.topics.includes("OWNER_ONLY")).map((e) => e.key as string).sort();
    expect(tagged).toEqual(PINNED);
  });

  it("GATED_LAYERS 與 manifest OWNER_ONLY 完全一致", () => {
    expect([...GATED_LAYERS].map(String).sort()).toEqual(PINNED);
  });
});
