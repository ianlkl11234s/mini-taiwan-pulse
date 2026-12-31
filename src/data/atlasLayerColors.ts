/**
 * atlas 批次 2026-10 圖層代表色（零 import 純色票常數，供 layerManifest 引用）。
 * 分類色、filter 與圖例說明在 atlasLayerTypes.ts。
 */
export const ATLAS_LAYER_COLORS = {
  indigenousTribes: "#b45309",
  indigenousIsolationRisk: "#be123c",
  agriRuralCommunityVillages: "#65a30d",
  // 文化、觀光、原民補強 G35（2026-10-31）：原民與農村三層
  indigenousRegions: "#b45309",
  indigenousLanguageDialects: "#7c3aed",
  hakkaCulturalZones: "#0f766e",
  provincialRoadSigns: "#2563eb",
  provincialRoadMileposts: "#0f766e",
  freewayTrafficSigns: "#16a34a",
  freewayInterchanges: "#047857",
  freewayEcoSensitive: "#0d9488",
  provincialRoadMonitored: "#dc2626",
  provincialRoadEmergencyBays: "#7c3aed",
  floodDisasterPointsNcdr: "#0284c7",
  taipeiWaterloggingHistory: "#2563eb",
  swcbDisasterPhotoPoints: "#a16207",
  cetaceanStrandings: "#0369a1",
  seaTurtleStrandings: "#059669",
  beachWaterQuality: "#0891b2",
  marineMicroplastics: "#9333ea",
  marinePollutionIncidents: "#1f2937",
  namrEdnaSurveySites: "#0e7490",
  placeNames: "#57534e",
  triangulationPoints: "#78350f",
  wraFloodgatesCentral: "#1d4ed8",
  wraCentralDrainage: "#0ea5e9",
  iowStructureMonitoring: "#4338ca",
  wraDredgingPoints: "#a16207",
  wraEcologySurveySites: "#15803d",
  // 海域保護與漁業 G08（2026-10-17）
  natureReserves: "#166534",
  wildlifeProtectedAreas: "#65a30d",
  openFishingLocations: "#0891b2",
  coastalAreaExtents: "#64748b",
  artificialReefCenters: "#ea580c",
  protectedReefCenters: "#b45309",
  setNetFishingAreas: "#7c3aed",
  // 海洋保育補接 G33（2026-10-29）
  marineWildlifeAreas: "#0d9488",
  marineEcologicalMonitoringSites: "#4f46e5",
  // 環境、能源、海洋與職安 G37（2026-10-31）
  exclusiveFisheryRightAreas: "#0e7490",
  toxicChemicalFacilities: "#c026d3",
  majorOccupationalAccidents: "#dc2626",
  renewablePermitsNational: "#eab308",
  solarDetected: "#f59e0b",
  importantWetlands: "#059669",
  importantWetlandZones: "#15803d",
  // 1944 水域（臺北盆地，站主限定，2026-11-06）：識別色＝今日仍是河道的水域藍
  water1944Taipei: "#38bdf8",
  waterRecreationRestrictedAreas: "#be123c",
  batterySwapStations: "#0d9488",
  // 地層下陷＋海堤 G19（2026-10-17）
  landSubsidenceStations: "#0ea5e9",
  landSubsidenceCumulative: "#dc2626",
  landSubsidenceRate: "#f97316",
  seawallZones: "#0f766e",
  // 文化幣藝文消費點 G23（2026-10-24）
  cultureCoinVenues: "#e11d48",
  // 文化、觀光、原民補強 G35（2026-10-31）：觀光兩層
  tourServiceSites: "#4f46e5",
  tourVisitorStats: "#ea580c",
  // 原民會文化健康站 G20（2026-10-24）
  culturalHealthStations: "#c2410c",
  // 國營事業與國有資產 G16（2026-10-24）
  twcServiceOffices: "#1d4ed8",
  twcWaterFacilities: "#0891b2",
  taisugarSugarMills: "#a16207",
  statePropertyTenderListings: "#9333ea",
  // 金融服務據點 G10（2026-10-24）
  atmSitesFisc: "#2563eb",
  financialBranchesFisc: "#0f766e",
  // 金融服務據點延伸 G10 延伸（2026-10-24）
  securitiesFuturesInstitutions: "#4f46e5",
  insuranceInstitutions: "#16a34a",
  // 郵局外幣現鈔經辦局 G10 外幣（2026-10-25）
  postOfficeFxCounters: "#c2410c",
  // 台灣圖層待辦池第一批 G53 批 1（2026-11-09）
  motorcycleInspectionStations: "#a16207",
  postMailboxes: "#16a34a",
  antivenomHospitals: "#db2777",
  freewayHundredMeterStakes: "#059669",
  swcSpecialZones: "#dc2626",
  slopelandSwcAct: "#a3734c", // 暗底另見 ATLAS_SLOPELAND_DARK
  landslideSensitiveZones: "#c2487a",
  debrisFlowPotential: "#ea580c",
  landUseChangeMonitoring: "#ca8a04",
  // G53 批 2／3（2026-11-10）
  broadcastTransmitters: "#7c3aed",
  tedsGridEmissions: "#d95f0e",
  pollutionControlZones: "#b91c1c",
  landslideEventCatalog: "#7c3aed",
  wraDisasterCctv: "#0284c7",
  traLevelCrossings: "#f59e0b",
  vegetationForestTypes: "#166534",
  iOceanSightings: "#2563eb",
  iOceanFishing: "#0ea5e9",
  fireworksSites: "#dc2626",
  vehicleInspectionOffices: "#22d3ee",
  // 台灣圖層延伸 B2（2026-11-20）
  forestAlishanRail: "#92400E",
  mountainMobileImprovement: "#0ea5e9",
  ecoLabelHotels: "#16a34a",
  // 台灣圖層延伸 B3（2026-11-20）
  namrBuoys: "#06b6d4",
  towingYards: "#f97316",
  swcOutdoorClassrooms: "#65a30d",
  swcEcoCheckZones: "#4d7c0f",
  airportHeightSurfaces: "#38bdf8",
  landOfficeJurisdiction: "#e2e8f0",
  npSpeciesSites: "#14b8a6",
  itaiwanHotspots: "#2563eb", // 通訊缺口補資料（2026-12-01）
  // 菸害空間、空杯回收、便民據點（2026-12-01）：色取 C-5 類別色盤（map-layers §3.9）
  smokeFreePlaces: "#0c9743", designatedSmokingAreas: "#ffa41b", cupRecyclePoints: "#00b6a6",
  laborInsuranceOffices: "#2d82ff", employmentServiceSites: "#0c9743", taxOffices: "#ffa41b",
  // 台灣圖層延伸 B7（2026-11-21）
  hakkaLivingSchools: "#f59e0b",
  // 台灣圖層補洞第二批（2026-12-23）
  volcanoHazardPotential: "#fb923c",
  nationalParkZoning: "#4ade80",
  feederHostingCapacity: "#facc15",
  trafficSignalsMultiCity: "#84cc16",
  coastOilSensitivity: "#fb923c",
  irrigationWaterQuality: "#22d3ee",
  droughtWells: "#60a5fa",
  legislativeDistricts11: "#a78bfa",
  eastScreenlineTraffic: "#f472b6",
  disusedRailways: "#fbbf24",
  tunnelSystem: "#f59e0b",
  tunnelVents: "#22d3ee",
  airfieldSurfaces: "#f472b6",
  helipads: "#fb923c",
  airportPoints: "#fbbf24",
  portStructures: "#38bdf8",
  fishingPortAreas: "#4ade80",
  wharfPoints: "#fbbf24",
  navAids: "#facc15",
  ferryRoutes: "#22d3ee",
  railStructures: "#38bdf8",
  stationExits: "#4ade80",
  railYards: "#f59e0b",
  railTrackPoints: "#4ade80",
  hsrLimitZone: "#f472b6",
  // 台灣圖層補洞第一批（2026-12-23）
  pollutionPetitionHotspots: "#ea580c",
  airQualityZones: "#0ea5e9",
  airPollutionControlZones: "#b45309",
  nationalParkHazardSpots: "#dc2626",
  publicArtworks: "#db2777",
  indigenousReservedLand: "#fb923c",
  indigenousTraditionalTerritory: "#34d399",
  coolingSpots: "#0891b2",
  hakkaSites: "#ca8a04",
  lifeJacketStations: "#f97316",
  groundwaterRechargeZones: "#38bdf8",
  geologicalHeritageZones: "#7c2d12",
  sandGravelPlants: "#a8a29e",
  countyWelfarePoints: "#ec4899",
  evMotorcycleCharging: "#22d3ee",
  countyStreetlights: "#fde047",
  // 國道靜態批（2026-11-24）
  freewaySpecialSections: "#f59e0b",
  freewayRoadsideDevices: "#38bdf8",
  freewayRoadkill: "#f87171",
  freewayEcoFacilities: "#34d399",
  freewayEcoSurveyFlora: "#a3e635",
  freewayEcoSurveyFauna: "#f59e0b",
} as const;

/** 山坡地暗底版（2026-11-10）：土褐 0.3 疊暗灰陸地只剩泥色，改沙褐、透明度 ×1.5。地圖與圖例共用。 */
export const ATLAS_SLOPELAND_DARK = { color: "#e8b27a", opacityFactor: 1.5 } as const;
/** 山崩與地滑地質敏感區暗底版：原色 0.45 疊暗灰陸地對比只有 1.6，改亮粉、透明度 ×1.6。地圖與圖例共用。 */
export const ATLAS_LANDSLIDE_SENSITIVE_DARK = { color: "#f472b0", opacityFactor: 1.6 } as const;
