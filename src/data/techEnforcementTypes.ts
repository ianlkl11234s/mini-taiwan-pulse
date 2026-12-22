/**
 * 科技執法設備（techEnforcement，C23）分類、色票、來源與 Mapbox filter SSOT。
 * manifest／overlay／legend／popup／params 共用。資料：public/police_justice/tw_tech_enforcement/。
 *
 * 色票是資料語意色（design-system spec §3.16），刻意不進 designTokens。
 * 圖例不放件數：件數由檔案決定，寫死會和資料脫節（handoff 圖例件數合計 1,110，檔內實為 1,157）。
 */
import { MAP_CATEGORICAL } from "../map/categoricalPalette";
import { allMultiSelectBitmask, selectedMultiSelectValues } from "./multiSelectMapbox";

const OGDL_TW = "政府資料開放授權條款第1版";
/** 區間測速：與 twSectionSpeedSegmentsDescriptor.license 同一保留語（SourceFooter 只顯示 license 字串，不可少講）。 */
const OGDL_TW_SPEED_ZONE = `${OGDL_TW}；雲林與宜蘭縣平台授權未逐檔確認`;

/** 圖例＝設備類型 equip_primary（取締項目可多選，不適合當圖例分類）。 */
// 色取 MAP_CATEGORICAL（C-5 類別色盤，暗底版；色相分明、色弱模擬已驗證），不自挑 hex；未載設備類型用中性色。
const EQUIP_COLOR = (index: number) => MAP_CATEGORICAL.dark[index]!;
export const TECH_ENFORCEMENT_EQUIP_OPTIONS = [
  { value: "intersection_multi", label: "路口多功能", color: EQUIP_COLOR(0) },
  { value: "light_rail", label: "輕軌沿線", color: EQUIP_COLOR(2) },
  { value: "parking", label: "違規停車", color: EQUIP_COLOR(3) },
  { value: "pedestrian", label: "不停讓行人", color: EQUIP_COLOR(6) },
  { value: "vehicle_ban", label: "禁行車種", color: EQUIP_COLOR(4) },
  { value: "section_speed", label: "區間測速", color: EQUIP_COLOR(1) },
  { value: "tunnel", label: "雪山隧道", color: EQUIP_COLOR(5) },
  { value: "unspecified", label: "來源未載設備類型", color: MAP_CATEGORICAL.neutral.dark },
] as const;

/** 取締項目篩選：value 即 GeoJSON 的平面布林欄名（tag_*）。選項順序＝bitmask 位元，不可任意調動。 */
export const TECH_ENFORCEMENT_TAG_OPTIONS = [
  { value: "tag_red_light", label: "闖紅燈" },
  { value: "tag_speeding", label: "超速" },
  { value: "tag_section_speed", label: "區間測速" },
  { value: "tag_parking", label: "違停" },
  { value: "tag_yield_pedestrian", label: "不停讓行人" },
  { value: "tag_turn_marking", label: "違規轉彎／標誌標線" },
  { value: "tag_vehicle_ban", label: "禁行車種" },
  { value: "tag_other", label: "其他" },
  { value: "tag_unspecified", label: "來源未載" },
] as const;

export const TECH_ENFORCEMENT_TAG_VALUES: readonly string[] = TECH_ENFORCEMENT_TAG_OPTIONS.map((option) => option.value);
/** 點數量級（只供預設透明度分階用；不顯示給使用者）。 */
export const TECH_ENFORCEMENT_TOTAL = 1_157;
export const TECH_ENFORCEMENT_SOURCE = {
  source_org: "各縣市政府警察局科技執法設備清單（政府資料開放平臺）",
  license: OGDL_TW,
  fetched_at: "2026-12-18",
} as const;
/** 區間測速推算路段（speedZoneSegment）來源：每筆帶 src_url（各縣市平台頁）；機關與授權是圖層層級常數。 */
export const SPEED_ZONE_SEGMENT_SOURCE = {
  source_org: "各縣市政府警察局區間測速設置地點清單（路線為本站依里程牌、道路推算）",
  license: OGDL_TW_SPEED_ZONE,
  fetched_at: "2026-12-18",
} as const;
export const TECH_ENFORCEMENT_URL = "./police_justice/tw_tech_enforcement/tw_tech_enforcement_20261218.geojson";

/**
 * 取締項目多選 → Mapbox filter。全選＝不限制（含各項目欄都為 false 的點），部分選＝任一被選的 tag_* 為 true，全關＝不顯示。
 */
export function techEnforcementFilter(mask = allMultiSelectBitmask(TECH_ENFORCEMENT_TAG_VALUES)): unknown[] {
  const selected = selectedMultiSelectValues(mask, TECH_ENFORCEMENT_TAG_VALUES);
  if (selected.length === 0) return ["==", ["get", "equip_primary"], "__multi_select_none__"];
  if (selected.length === TECH_ENFORCEMENT_TAG_VALUES.length) return ["has", "equip_primary"];
  return ["any", ...selected.map((tag) => ["==", ["get", tag], true])];
}
