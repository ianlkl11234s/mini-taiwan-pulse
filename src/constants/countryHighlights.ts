/**
 * 地球總覽國家卡（spec §5.47 第二階段）「代表圖層」：每國最多 3 層，挑「這國特有、打開就看得到」的圖層。
 * 站主 2026-12-01 指定；沒列的國家（波多黎各、關島、法國、瑞士、中國…）由 `globeCardModel` 自動取該國最大主題的前 3 層。
 * 測試（`globeCountryCardModel.test.ts`）擋：key 存在且屬於該國、不是站主限定、不是暫緩上線。
 */
import type { LayerVisibility } from "../types";
import type { CountryCode } from "./countries";

export const COUNTRY_HIGHLIGHTS: Readonly<Partial<Record<CountryCode, readonly (keyof LayerVisibility)[]>>> = {
  TW: ["busLive", "tourHotSprings", "indigenousTribes"],
  JP: ["jmaVolcanoes", "jmaSnowDepth", "jmaWarnings"],
  KR: ["krSeoulSubwayCongestion", "krEmergencyBells", "krSafeDeliveryBoxes"],
  IE: ["ieGaeltacht", "ieWildAtlanticWay", "iePeatExtractionBogs"],
  GB: ["gbLondonJamCams", "gbLondonChargingZones", "gbRadon"],
  CA: ["caPermafrost", "caGlaciers", "caGrainElevators"],
  PH: ["phCoastalResources", "phReclamation", "phNatureSpots"],
  VN: ["vnRiverbankErosion", "vnCoalMines", "vnFieldBoundaries"],
  TH: ["thHighlandVillages", "thFloodHistory", "thCrops"],
  ID: ["idIkn", "idSubsidence", "idFaults"],
  NO: ["noQuickClay", "noGlaciers", "noMountainHuts"],
  EE: ["eeRailBaltica", "eeMires", "eeSpringsKarst"],
  NL: ["nlPrimaryDikes", "nlPumpingStations", "nlCyclingNetwork"],
  US: ["usStateWells", "usOilGas", "usRenewables"],
};
