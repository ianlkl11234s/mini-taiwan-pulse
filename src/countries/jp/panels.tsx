// 日本國家包：panels.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { JpPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { HistoricalFlightTrailPanel } from "../../components/featureInfo/historicalFlightPanels";
import { JpReligionGsiPanel, JpReligionOsmPanel, JpReligionWikidataPanel } from "../../components/featureInfo/religionPanels";
import { JpBuildingHeightPanel } from "../../components/featureInfo/urbanPanels";
import { JpAdminBoundariesPanel, JpAdminPrefecturePanel, JpAirportsPanel, JpBusStopsPanel, JpEvacuationSitesPanel, JpExpresswaysPanel, JpInlandFloodAreasPanel, JpLandslideWarningAreasPanel, JpMajorRoadsPanel, JpMunicipalRoadsPanel, JpNationalForestsPanel, JpPoliceFacilitiesPanel, JpPopulationMeshPanel, JpPublicOfficesPanel, JpRailwaysPanel, JpSchoolsPanel, JpStationsPanel, JpTourismPanel, JpWaterPanel, JpWelfareChildPanel, JpWelfareDisabilityPanel, JpZoningUseDistrictsPanel } from "./japanPanels";
import { JmaAmedasPanel, JmaQuakesPanel, JmaVolcanoesPanel, JmaWarningsPanel } from "./jmaPanels";
import { JmaAutumnLeavesPanel, JmaRainySeasonPanel, JmaSakuraPanel, JmaSnowcapPanel, JmaWbgtPanel } from "./jmaPointPanels";
import { JpMedicalAreasPanel, JpMedicalCarePanel, JpMedicalFacilitiesPanel } from "./jpMedicalPanels";
import { JpDidPanel, JpNationalParksMoePanel, JpNaturalParkAreas2015Panel, JpWildlifeProtectionMoePanel } from "./jpNatureR2Panels";
import { JP_SKI_PANELS } from "./jpSkiLayers";
import { JP_SNOW_HISTORY_PANELS } from "./jpSnowHistoryLayers";
import { JP_SKIMAP_PANELS } from "./jpSkimapOwner";
import { JP_FOREST_PANELS } from "./jpForestOsm";
import { JP_FILL_PANELS } from "./jpFillLayers";

export const JP_PACK_PANELS = {
  jpHistoricalFlightTrails: HistoricalFlightTrailPanel,
  jpMedicalHospitals: JpMedicalFacilitiesPanel,
  jpMedicalClinics: JpMedicalFacilitiesPanel,
  jpMedicalDental: JpMedicalFacilitiesPanel,
  jpMedicalMaternity: JpMedicalFacilitiesPanel,
  jpMedicalPharmacies: JpMedicalFacilitiesPanel,
  jpCarePlanning: JpMedicalCarePanel,
  jpCareHomeVisit: JpMedicalCarePanel,
  jpCareDayServices: JpMedicalCarePanel,
  jpCareResidential: JpMedicalCarePanel,
  jpCareCombined: JpMedicalCarePanel,
  jpCareEquipment: JpMedicalCarePanel,
  jpMedicalAreasPrimary: JpMedicalAreasPanel,
  jpMedicalAreasSecondary: JpMedicalAreasPanel,
  jpMedicalAreasTertiary: JpMedicalAreasPanel,
  jpReligionGsi: JpReligionGsiPanel,
  jpReligionOsm: JpReligionOsmPanel,
  jpReligionWikidata: JpReligionWikidataPanel,
  jpAdminPrefecture: JpAdminPrefecturePanel,
  jpAdminBoundaries: JpAdminBoundariesPanel,
  jpStations: JpStationsPanel,
  jpAirports: JpAirportsPanel,
  jpRailways: JpRailwaysPanel,
  jpPoliceFacilities: JpPoliceFacilitiesPanel,
  jpEvacuationSites: JpEvacuationSitesPanel,
  jpPublicOffices: JpPublicOfficesPanel,
  jpBusStops: JpBusStopsPanel,
  jpLandslideWarningAreas: JpLandslideWarningAreasPanel,
  jpInlandFloodAreas: JpInlandFloodAreasPanel,
  jpZoningUseDistricts: JpZoningUseDistrictsPanel,
  jpNationalForests: JpNationalForestsPanel,
  jpNaturalParkAreas2015: JpNaturalParkAreas2015Panel,
  jpNationalParksMoe: JpNationalParksMoePanel,
  jpWildlifeProtectionMoe: JpWildlifeProtectionMoePanel,
  jpDid: JpDidPanel,
  jpWelfareDisability: JpWelfareDisabilityPanel,
  jpWelfareChild: JpWelfareChildPanel,
  jpMajorRoads: JpMajorRoadsPanel,
  jpMunicipalRoads: JpMunicipalRoadsPanel,
  jpExpressways: JpExpresswaysPanel,
  jmaAmedas: JmaAmedasPanel,
  jmaWarnings: JmaWarningsPanel,
  jmaQuakes: JmaQuakesPanel,
  jmaVolcanoes: JmaVolcanoesPanel,
  jmaWbgt: JmaWbgtPanel,
  jmaSnowcap: JmaSnowcapPanel,
  jmaAutumnLeaves: JmaAutumnLeavesPanel,
  jmaSakura: JmaSakuraPanel,
  jmaRainySeason: JmaRainySeasonPanel,
  jpSchools: JpSchoolsPanel,
  jpPopulationMesh1km: JpPopulationMeshPanel,
  jpWaterLakes: JpWaterPanel,
  jpWaterDams: JpWaterPanel,
  jpWaterRivers: JpWaterPanel,
  jpWaterSupplyFacilities: JpWaterPanel,
  jpWaterSupplyAreas: JpWaterPanel,
  jpWaterSewerFacilities: JpWaterPanel,
  jpWaterGroundwaterSites: JpWaterPanel,
  jpWaterNilimDams: JpWaterPanel,
  jpWaterAgriculturalPonds: JpWaterPanel,
  jpWaterLocalFacilities: JpWaterPanel,
  jpWaterQualityStations: JpWaterPanel,
  jpWaterLevelStations: JpWaterPanel,
  jpAccommodationCanonical: JpTourismPanel,
  jpAccommodationJta: JpTourismPanel,
  jpAccommodationLocal: JpTourismPanel,
  jpAccommodationOsm: JpTourismPanel,
  jpNaturalParksNational: JpTourismPanel,
  jpNaturalParksQuasiNational: JpTourismPanel,
  jpNaturalParksPrefectural: JpTourismPanel,
  jpNatureConservationArea: JpTourismPanel,
  jpPrimitiveNatureEnvironmentArea: JpTourismPanel,
  jpNatureConservationSpecialDistrict: JpTourismPanel,
  jpWildlifeProtectionNational: JpTourismPanel,
  jpWildlifeSpecialProtectionDistrict: JpTourismPanel,
  jpWildlifeSpecialProtectionDesignatedArea: JpTourismPanel,
  jpWorldHeritageCultural: JpTourismPanel,
  jpWorldHeritageNatural: JpTourismPanel,
  jpWorldNaturalHeritageHistorical: JpTourismPanel,
  jpRamsarSites: JpTourismPanel,
  jpMarineEbsaCoastal: JpTourismPanel,
  jpBuildingHeight: JpBuildingHeightPanel,
  ...JP_SKI_PANELS,
  ...JP_SNOW_HISTORY_PANELS,
  ...JP_SKIMAP_PANELS,
  ...JP_FOREST_PANELS,
  ...JP_FILL_PANELS,
  // <codemod:append JP_PACK_PANELS>
} satisfies Partial<Record<JpPopupType, FC<PanelProps>>>;
