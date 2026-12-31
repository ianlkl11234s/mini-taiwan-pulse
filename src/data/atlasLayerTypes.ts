/**
 * atlas 批次 2026-10 的 26 個點／線／面圖層（原民與農村、道路設施、淹水與災害照片、海洋、地名、水利設施）
 * 分類、色票與 Mapbox filter SSOT —— manifest／overlay／legend／popup 四邊共用。
 * 資料由 scripts/preprocess/build-atlas-public.py 從 taipei-gis-analytics 成品產出；類別文字讀上游中文
 * `<欄>_label` 欄，本檔的 `label` 只給圖例與篩選選單用（與上游 label 同字）。
 * 色票是資料語意色（design-system spec §3.16），刻意不進 designTokens。
 *
 * ⚠️ 表達式不得含 ["zoom"]：zoom 只能在最外層 interpolate/step。
 */
import { allMultiSelectBitmask, multiSelectFilter, selectedMultiSelectValues } from "./multiSelectMapbox";
import { ATLAS_LANDSLIDE_SENSITIVE_DARK, ATLAS_LAYER_COLORS, ATLAS_SLOPELAND_DARK } from "./atlasLayerColors";

export { ATLAS_LANDSLIDE_SENSITIVE_DARK, ATLAS_LAYER_COLORS, ATLAS_SLOPELAND_DARK };

export type AtlasLayerKey = keyof typeof ATLAS_LAYER_COLORS;

/** 缺值／其他類別的中性灰 */
export const ATLAS_OTHER_COLOR = "#94a3b8";
/** 座標旗標（疑似縣市不符等）的警示色：點改用此色，popup 顯示旗標說明 */
export const ATLAS_FLAG_COLOR = "#f59e0b";

export interface AtlasOption {
  value: string;
  label: string;
  color: string;
}

export function matchColorExpr(property: string, options: readonly AtlasOption[], fallback = ATLAS_OTHER_COLOR): unknown[] {
  return ["match", ["get", property], ...options.flatMap((option) => [option.value, option.color]), fallback];
}

export function optionColor(options: readonly AtlasOption[], value: unknown, fallback = ATLAS_OTHER_COLOR): string {
  return options.find((option) => option.value === String(value ?? ""))?.color ?? fallback;
}

export function optionValues(options: readonly AtlasOption[]): string[] {
  return options.map((option) => option.value);
}

/** 多選 filter（全選時只要求欄位存在；全關顯示不可能值）。 */
export function atlasMultiSelectFilter(property: string, options: readonly AtlasOption[], mask?: number): unknown[] {
  const values = optionValues(options);
  return multiSelectFilter(property, mask ?? allMultiSelectBitmask(values), values);
}

/** 數值年份多選：year 在檔內是數字，以 to-string 比對選項字串。 */
export function atlasYearFilter(property: string, years: readonly string[], mask?: number): unknown[] {
  const m = mask ?? allMultiSelectBitmask(years);
  const selected = years.filter((_, index) => (Math.trunc(m) & (1 << index)) !== 0);
  return ["in", ["to-string", ["get", property]], ["literal", selected]];
}

/** 座標旗標覆蓋色：coord_status 在 flagged 清單中的點改用警示色。 */
export function flaggedColorExpr(base: unknown, flagged: readonly string[] = ["suspect_county_mismatch"]): unknown[] {
  return ["case", ["in", ["get", "coord_status"], ["literal", [...flagged]]], ATLAS_FLAG_COLOR, base];
}

// ── 原民與農村 ──────────────────────────────────────────────────────────

/**
 * 部落點位與族語方言共用的原民會 16 族色（2026-11-01 起部落點位也用全部 16 族；多族並列「、」的 8 點與其他落灰）。
 * 2026-10-31：賽德克族原 #9333ea 與排灣族紫（CIE76 ΔE 7.1）、雅美族原 #1d4ed8 與布農族藍（ΔE 9.2）難分 →
 * 改用網站已在用的 #e879f9（亮洋紅）、#14b8a6（淺青綠）→ 各升到 41.3、104.9；挑亮色（L≥42）避免在深色底圖上看不見。
 * 族語方言 16 族＋兩族以上灰兩兩 CIE76 ΔE 最小 20.3（魯凱／拉阿魯哇，兩者都未改）；部落點位改用同一份 16 族後，另加兩種灰最小 18.2（其他／非核定兩灰）。
 */
export const TRIBE_ETHNIC_OPTIONS: readonly AtlasOption[] = [
  { value: "泰雅族", label: "泰雅族", color: "#b45309" },
  { value: "阿美族", label: "阿美族", color: "#dc2626" },
  { value: "排灣族", label: "排灣族", color: "#7c3aed" },
  { value: "布農族", label: "布農族", color: "#2563eb" },
  { value: "太魯閣族", label: "太魯閣族", color: "#0f766e" },
  { value: "賽夏族", label: "賽夏族", color: "#db2777" },
  { value: "魯凱族", label: "魯凱族", color: "#65a30d" },
  { value: "賽德克族", label: "賽德克族", color: "#e879f9" },
  { value: "卑南族", label: "卑南族", color: "#ea580c" },
  { value: "鄒族", label: "鄒族", color: "#0891b2" },
  { value: "雅美族(達悟族)", label: "雅美族（達悟族）", color: "#14b8a6" },
  { value: "邵族", label: "邵族", color: "#16a34a" },
  { value: "噶瑪蘭族", label: "噶瑪蘭族", color: "#7f1d1d" },
  { value: "撒奇萊雅族", label: "撒奇萊雅族", color: "#ca8a04" },
  { value: "拉阿魯哇族", label: "拉阿魯哇族", color: "#4d7c0f" },
  { value: "卡那卡那富族", label: "卡那卡那富族", color: "#0369a1" },
];
/**
 * 部落點位圖例只列有點的族（2026-11-01：卡那卡那富族沒有單族部落點，1 點與布農族並列歸「其他／多族」）；
 * 依 public/indigenous_rural/indigenous_tribes.geojson 寫死，資料改版時由 dialectLegend 測試擋下不一致。
 */
export const TRIBE_MAPPED_GROUPS: readonly string[] = [
  "泰雅族", "阿美族", "排灣族", "布農族", "太魯閣族", "賽夏族", "魯凱族", "賽德克族", "卑南族", "鄒族", "雅美族(達悟族)",
  "邵族", "噶瑪蘭族", "撒奇萊雅族", "拉阿魯哇族",
];
export const TRIBE_LEGEND_OPTIONS: readonly AtlasOption[] = TRIBE_ETHNIC_OPTIONS.filter((o) => TRIBE_MAPPED_GROUPS.includes(o.value));
/** 不在現行核定名單的點位（13 點）以灰色區分。 */
export const TRIBE_NOT_APPROVED_COLOR = "#64748b";

export function tribeColorExpr(): unknown[] {
  return ["case", ["==", ["get", "in_current_approved_list"], false], TRIBE_NOT_APPROVED_COLOR, matchColorExpr("ethnic_group", TRIBE_ETHNIC_OPTIONS)];
}

/** 孤島地區成因組合（土石流＋淹水＋道路橋梁中斷，cause_combo 由前處理組出）。 */
export const ISOLATION_CAUSE_OPTIONS: readonly AtlasOption[] = [
  { value: "debris+flood+road", label: "土石流＋淹水＋道路中斷", color: "#7f1d1d" },
  { value: "debris+road", label: "土石流＋道路中斷", color: "#be123c" },
  { value: "flood+road", label: "淹水＋道路中斷", color: "#1d4ed8" },
  { value: "debris+flood", label: "土石流＋淹水", color: "#7c3aed" },
  { value: "road", label: "只有道路中斷", color: "#ea580c" },
  { value: "debris", label: "只有土石流", color: "#a16207" },
  { value: "flood", label: "只有淹水", color: "#0284c7" },
  { value: "none", label: "未勾選成因", color: ATLAS_OTHER_COLOR },
];

export const RURAL_COMMUNITY_OPTIONS: readonly AtlasOption[] = [
  { value: "平地社區", label: "平地社區", color: "#84cc16" },
  { value: "丘陵社區", label: "丘陵社區", color: "#ca8a04" },
  { value: "高山社區", label: "高山社區", color: "#15803d" },
];
/** 切片 z7–12 逐 zoom 4,271 面完整；低於 z7 不顯示。 */
export const RURAL_MIN_ZOOM = 7;

// ── 道路設施 ────────────────────────────────────────────────────────────

export const ROAD_SIGN_SERIES_OPTIONS: readonly AtlasOption[] = [
  { value: "speed_limit", label: "速限標誌", color: "#2563eb" },
  { value: "speed_enforcement", label: "測速取締警告標誌", color: "#dc2626" },
  { value: "height_limit", label: "車輛高度限制標誌", color: "#7c3aed" },
  { value: "weight_limit", label: "車輛重量限制標誌", color: "#9333ea" },
  { value: "curve_warning", label: "彎路警告標誌", color: "#ea580c" },
  { value: "steep_slope", label: "險坡警告標誌", color: "#a16207" },
  { value: "pedestrian_warning", label: "當心行人標誌", color: "#db2777" },
  { value: "children_warning", label: "當心兒童標誌", color: "#e11d48" },
  { value: "expressway_interchange_name", label: "快速公路交流道名稱標誌", color: "#16a34a" },
];
/** §3.8 V-1：v2 重切檔 z7 起；點層 z11 起（低於 z11 以熱區顯示密度）。 */
export const ROAD_SIGNS_TILE_MIN_ZOOM = 7;
export const ROAD_SIGNS_POINT_MIN_ZOOM = 11;
export const MILEPOSTS_MIN_ZOOM = 7;
export const FREEWAY_SIGNS_MIN_ZOOM = 7;

export const FREEWAY_SIGN_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "milepost", label: "里程牌／匝道里程", color: "#16a34a" },
  { value: "other", label: "其他標誌（速限、出口、告示…）", color: "#2563eb" },
  { value: "unlabeled", label: "來源未給標誌代碼名稱", color: ATLAS_OTHER_COLOR },
];

export const INTERCHANGE_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "system_interchange", label: "系統交流道", color: "#b91c1c" },
  { value: "interchange", label: "交流道", color: "#047857" },
  { value: "connector", label: "轉接道", color: "#7c3aed" },
  { value: "terminus", label: "路線端點", color: "#475569" },
  { value: "other", label: "其他", color: ATLAS_OTHER_COLOR },
];

/** 國道生態敏感路段：sensi_level 1／2／3 只用同色深淺（分級方向來源未說明，不用紅綠語意）。 */
export const ECO_SENSITIVE_LEVEL_OPTIONS: readonly AtlasOption[] = [
  { value: "1", label: "敏感等級 1", color: "#99f6e4" },
  { value: "2", label: "敏感等級 2", color: "#2dd4bf" },
  { value: "3", label: "敏感等級 3", color: "#0f766e" },
];
export function ecoLevelColorExpr(): unknown[] {
  return ["match", ["to-string", ["get", "sensi_level"]], ...ECO_SENSITIVE_LEVEL_OPTIONS.flatMap((o) => [o.value, o.color]), ATLAS_OTHER_COLOR];
}

export const MONITOR_SERIES_OPTIONS: readonly AtlasOption[] = [
  { value: "level1_section", label: "一級監控路段", color: "#dc2626" },
  { value: "level2_section", label: "二級監控路段", color: "#f59e0b" },
  { value: "level1_bridge", label: "一級監控橋梁", color: "#7c3aed" },
  { value: "flood_debris_prone", label: "易淹水／土石流路段", color: "#0284c7" },
];
/** 線段 z5–7 會退化（極短路段）→ 切片與圖層都從 z8 起。 */
export const MONITORED_MIN_ZOOM = 7;

export const EMERGENCY_BAY_OPTIONS: readonly AtlasOption[] = [
  { value: "true", label: "在最新年度清單", color: "#7c3aed" },
  { value: "false", label: "只出現在舊年度清單", color: "#a78bfa" },
];
export function emergencyBayColorExpr(): unknown[] {
  return ["case", ["==", ["get", "in_latest_list"], true], EMERGENCY_BAY_OPTIONS[0]!.color, EMERGENCY_BAY_OPTIONS[1]!.color];
}

// ── 淹水與災害照片 ──────────────────────────────────────────────────────

export const FLOOD_INFO_SOURCE_OPTIONS: readonly AtlasOption[] = [
  { value: "emic_report", label: "EMIC 災情通報", color: "#0284c7" },
  { value: "flood_sensor", label: "淹水感測器", color: "#7c3aed" },
  { value: "social_media", label: "社群媒體", color: "#db2777" },
  { value: "news_media", label: "新聞媒體", color: "#ea580c" },
];
export const FLOOD_YEARS = ["2021", "2022", "2023", "2024", "2025"] as const;
export const FLOOD_YEAR_OPTIONS = FLOOD_YEARS.map((year) => ({ value: year, label: year }));

export const SWCB_PHOTO_CATEGORY_OPTIONS: readonly AtlasOption[] = [
  { value: "event_photo", label: "土砂災害事件影像", color: "#a16207" },
  { value: "media_report", label: "媒體報導", color: "#7c3aed" },
];

// ── 海洋 ────────────────────────────────────────────────────────────────

export const ANIMAL_STATUS_OPTIONS: readonly AtlasOption[] = [
  { value: "死亡", label: "死亡", color: "#475569" },
  { value: "活體", label: "活體", color: "#0284c7" },
];
export const TURTLE_SPECIES_OPTIONS: readonly AtlasOption[] = [
  { value: "綠蠵龜", label: "綠蠵龜", color: "#059669" },
  { value: "欖蠵龜", label: "欖蠵龜", color: "#65a30d" },
  { value: "玳瑁", label: "玳瑁", color: "#b45309" },
  { value: "赤蠵龜", label: "赤蠵龜", color: "#dc2626" },
  { value: "革龜", label: "革龜", color: "#1f2937" },
];
export const STRANDING_YEARS = ["2020", "2021", "2022", "2023", "2024", "2025", "2026"] as const;
export const STRANDING_YEAR_OPTIONS = STRANDING_YEARS.map((year) => ({ value: year, label: year === "2026" ? "2026（不完整年度）" : year }));

export const BEACH_LEVEL_OPTIONS: readonly AtlasOption[] = [
  { value: "excellent", label: "優良", color: "#0891b2" },
  { value: "fair", label: "普通", color: "#f59e0b" },
  { value: "unsuitable", label: "不宜親水", color: "#dc2626" },
];

/** 微塑膠：表層平均總濃度（個／m³）分級；step 斷點依 25 站分布手調。 */
export const MICROPLASTIC_STEPS = [
  { min: 0, label: "< 100", color: "#e9d5ff" },
  { min: 100, label: "100–300", color: "#c084fc" },
  { min: 300, label: "300–1,000", color: "#9333ea" },
  { min: 1000, label: "≥ 1,000", color: "#581c87" },
] as const;
export function microplasticColorExpr(): unknown[] {
  return ["case", ["!=", ["typeof", ["get", "surface_mean_total_per_m3"]], "number"], ATLAS_OTHER_COLOR,
    ["step", ["to-number", ["get", "surface_mean_total_per_m3"], 0], MICROPLASTIC_STEPS[0].color,
      ...MICROPLASTIC_STEPS.slice(1).flatMap((step) => [step.min, step.color])]];
}

export const POLLUTION_LEVEL_OPTIONS: readonly AtlasOption[] = [
  { value: "1", label: "第 1 級", color: "#64748b" },
  { value: "2", label: "第 2 級", color: "#ea580c" },
  { value: "3", label: "第 3 級", color: "#b91c1c" },
];

// ── 地名 ────────────────────────────────────────────────────────────────

export const PLACE_CATEGORY_OPTIONS: readonly AtlasOption[] = [
  { value: "natural", label: "自然地理實體（放大後顯示）", color: "#15803d" },
  { value: "admin", label: "行政區域（村里，放大後顯示）", color: "#7c3aed" },
  { value: "settlement", label: "聚落（放大後顯示）", color: "#b45309" },
  { value: "landmark", label: "具有地標意義公共設施（放大後顯示）", color: "#0369a1" },
];
export const PLACE_NAMES_MIN_ZOOM = 7;

export const TRIANGULATION_GRADE_OPTIONS: readonly AtlasOption[] = [
  { value: "1", label: "一等三角點", color: "#7f1d1d" },
  { value: "2", label: "二等三角點", color: "#b45309" },
  { value: "3", label: "三等三角點", color: "#a8a29e" },
];
export function triangulationColorExpr(): unknown[] {
  return ["match", ["to-string", ["get", "grade"]], ...TRIANGULATION_GRADE_OPTIONS.flatMap((o) => [o.value, o.color]), ATLAS_OTHER_COLOR];
}

// ── 水利 ────────────────────────────────────────────────────────────────

export const GATE_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "floodgate", label: "水門", color: "#1d4ed8" },
  { value: "sluice_gate", label: "閘門", color: "#7c3aed" },
  { value: "evacuation_gate", label: "疏散門", color: "#ea580c" },
  { value: "other", label: "其他", color: ATLAS_OTHER_COLOR },
];
export const STRUCTURE_CATEGORY_OPTIONS: readonly AtlasOption[] = [
  { value: "levee_safety", label: "堤防結構安全", color: "#4338ca" },
  { value: "gate", label: "閘門", color: "#0891b2" },
];
export const DREDGING_STATUS_OPTIONS: readonly AtlasOption[] = [
  { value: "in_progress", label: "執行中", color: "#a16207" },
  { value: "completed", label: "已完工", color: "#15803d" },
  { value: "preparing", label: "準備中", color: "#64748b" },
];
/** 生態調查站：物種數分級 */
export const ECOLOGY_SPECIES_STEPS = [
  { min: 0, label: "< 10 種", color: "#bbf7d0" },
  { min: 10, label: "10–29 種", color: "#4ade80" },
  { min: 30, label: "30–79 種", color: "#16a34a" },
  { min: 80, label: "≥ 80 種", color: "#14532d" },
] as const;
export function ecologyColorExpr(): unknown[] {
  return ["step", ["to-number", ["get", "species_count"], 0], ECOLOGY_SPECIES_STEPS[0].color,
    ...ECOLOGY_SPECIES_STEPS.slice(1).flatMap((step) => [step.min, step.color])];
}

// ── 海域保護與漁業 G08（2026-10-17）─────────────────────────────────────

/** 海岸地區範圍（111 年版）：來源 area_type 為中文字串，直接當 value。 */
export const COASTAL_AREA_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "濱海陸地", label: "濱海陸地", color: "#a8a29e" },
  { value: "近岸海域", label: "近岸海域", color: "#64748b" },
];
/** 海洋保育補接 G33：6 面的法定類別（野保法重要棲息環境 vs 野生動物保護區），分色、不合併。 */
export const MARINE_WILDLIFE_AREA_OPTIONS: readonly AtlasOption[] = [
  { value: "habitat", label: "野生動物重要棲息環境", color: "#2563eb" },
  { value: "protected", label: "野生動物保護區", color: "#0d9488" },
];
/** G37 專用漁業權範圍：「現存／屆期」是來源 SHP 的標記（標記日期不明），不是今天的權利狀態。 */
export const EXCLUSIVE_FISHERY_STATUS_OPTIONS: readonly AtlasOption[] = [
  { value: "active", label: "來源標「現存」", color: "#0e7490" },
  { value: "expired", label: "來源標「屆期」", color: "#a8a29e" },
];
/** G37 全國再生能源施工許可：analytics 依電廠名稱關鍵字與容量密度推估的類型（非官方分類）。 */
export const RENEWABLE_PERMIT_CLASS_OPTIONS: readonly AtlasOption[] = [
  { value: "漁電共生", label: "漁電共生（名稱關鍵字）", color: "#0284c7" },
  { value: "水域光電", label: "水域光電（名稱關鍵字）", color: "#06b6d4" },
  { value: "畜電共生", label: "畜電共生（名稱關鍵字）", color: "#a16207" },
  { value: "屋頂型", label: "屋頂型（名稱關鍵字）", color: "#9333ea" },
  { value: "pure_ground", label: "地面型（容量密度推估）", color: "#f59e0b" },
  { value: "mixed", label: "混合（容量密度推估）", color: "#84cc16" },
  { value: "suspect_symbiotic", label: "疑似共生（容量密度推估）", color: "#14b8a6" },
  { value: "unknown", label: "無法分類", color: "#94a3b8" },
];
/** 大面積光電（衛星判讀）：類型是逐處看航照標的，時期是同一個模型比 2021、2025 兩年特徵。 */
export const SOLAR_DETECTED_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "land", label: "陸地", color: "#f59e0b" },
  { value: "pond", label: "水面（魚塭、埤塘、沿海）", color: "#0284c7" },
  { value: "roof", label: "屋頂、棚架", color: "#9333ea" },
];
export const SOLAR_DETECTED_PERIOD_OPTIONS = [
  { value: "existing", label: "2021 年初已有" },
  { value: "expanded", label: "2021 年初已有，之後擴建" },
  { value: "added", label: "2021–2024 年新增" },
] as const;
/** G37 重大職災：依災害類型分色（上游 severity 是粗推估、會低估死亡，不用來分色）。 */
export const OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "墜落、滾落", label: "墜落、滾落", color: "#dc2626" },
  { value: "物體倒塌、崩塌", label: "物體倒塌、崩塌", color: "#ea580c" },
  { value: "物體飛落", label: "物體飛落", color: "#a16207" },
  { value: "感電", label: "感電", color: "#ca8a04" },
  { value: "被夾、被捲", label: "被夾、被捲", color: "#7c3aed" },
  { value: "被撞", label: "被撞", color: "#2563eb" },
  { value: "公路交通事故", label: "公路交通事故", color: "#0891b2" },
];
/** G37 國家重要濕地等級（國家公園署範圍圖 LEVEL_1）。 */
export const WETLAND_LEVEL_OPTIONS: readonly AtlasOption[] = [
  { value: "國際級", label: "國際級", color: "#34d399" },
  { value: "國家級", label: "國家級", color: "#059669" },
  { value: "地方級", label: "地方級", color: "#65a30d" },
  { value: "暫定地方級", label: "暫定地方級", color: "#a3a3a3" },
];
/** TWL-16 重要濕地保育利用計畫功能分區：依計畫書 zone 欄 5 類上色（細分名稱如「其他分區(水資源涵養區)」在 popup）。 */
export const WETLAND_ZONE_OPTIONS: readonly AtlasOption[] = [
  { value: "核心保育區", label: "核心保育區", color: "#15803d" },
  { value: "生態復育區", label: "生態復育區", color: "#65a30d" },
  { value: "環境教育區", label: "環境教育區", color: "#0891b2" },
  { value: "管理服務區", label: "管理服務區", color: "#ca8a04" },
  { value: "其他分區", label: "其他分區", color: ATLAS_OTHER_COLOR },
];
/**
 * 1944 水域（臺北盆地）：每個 1944 面依今日河川面（外擴 50 m）切開，交集片 still、差集片 gone。
 * still 用站上河川面的水域藍（waterRivers 暗色 fill `#38bdf8`）；gone 用洋紅 `#e879f9`（原民 16 族色表已用色），
 * 與藍色、1944 古地圖的米黃／褐色底、暗淡兩種底圖都拉得開，且不是 STATUS／災害語意色（spec §3.5、§3.15）。
 */
/** 1944 水域的原圖來源機關（英日文 enum.atlasOrg.*） */
export const HISTORY_ORGS = { sinicaGis: "中研院人社中心 GIS 專題中心" } as const;
/** 面從 z10 起畫（盆地全景約 z10–11）；更低縮放畫代表點 */
export const WATER_1944_POLYGON_MIN_ZOOM = 10;
export const WATER_1944_STATUS_OPTIONS: readonly AtlasOption[] = [
  { value: "still", label: "今日仍是河道", color: "#38bdf8" },
  { value: "gone", label: "今日已非河道", color: "#e879f9" },
];
/** G37 水域遊憩禁止／限制區：依公告名稱分「禁止」「限制」「禁止＋限制」。 */
export const WATER_RECREATION_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "prohibited", label: "禁止水域遊憩活動", color: "#be123c" },
  { value: "mixed", label: "禁止＋限制（同一公告）", color: "#c2410c" },
  { value: "restricted", label: "限制或活動分區", color: "#d97706" },
];
/** G37 電動機車換電站：中油是營運中的換電加油站；台電是出租作換電站／充電站使用的土地。 */
export const BATTERY_SWAP_OPERATOR_OPTIONS: readonly AtlasOption[] = [
  { value: "cpc", label: "中油加油站（提供換電）", color: "#0d9488" },
  { value: "taipower", label: "台電出租土地（換電站或充電站用）", color: "#7c3aed" },
];
/** G08 圖例來源機關（中文正本；英日文在 enums.atlas.json 的 enum.atlasOrg.*），併入 atlasLegends 的 ORGS。 */
export const MARINE_PROTECTION_ORGS = {
  forestry: "農業部林業及自然保育署", fa: "農業部漁業署", nps: "內政部國家公園署",
} as const;

// ── 文化幣藝文消費點 G23（2026-10-24）───────────────────────────────────

/** 文化幣店家 7 大類：value＝上游 category 英文代碼（analytics labels.py SSOT），label＝來源中文類名（去數字前綴）。 */
export const CULTURE_COIN_CATEGORY_OPTIONS: readonly AtlasOption[] = [
  { value: "books_publishing", label: "書店及出版業", color: "#2563eb" },
  { value: "cinema", label: "電影院", color: "#dc2626" },
  { value: "performing_arts", label: "表演藝術及文化體驗", color: "#7c3aed" },
  { value: "museum", label: "博物館", color: "#a16207" },
  { value: "heritage_community", label: "文資保存與社區營造場域", color: "#15803d" },
  { value: "pop_music", label: "流行音樂", color: "#db2777" },
  { value: "craft_creative", label: "文創工藝", color: "#0d9488" },
];
/** 地址回補精度（上游 precision 代碼 → 中文；英日文在 enums.atlas.json 的 enum.atlasCoinPrecision.*）。 */
export const CULTURE_COIN_PRECISION_LABELS: Readonly<Record<string, string>> = {
  cached: "地址快取命中（TGOS）", exact: "門牌點", interpolated: "同路段內插", approximate: "概略位置",
};
/** G23 圖例來源機關（中文正本；英日文在 enums.atlas.json 的 enum.atlasOrg.*）。 */
export const CULTURE_COIN_ORGS = { moc: "文化部" } as const;

// ── 文化、觀光、原民補強 G35（2026-10-31）──────────────────────────────

/**
 * 族語方言分布（鄉鎮彙整）依族別分色：沿用部落點位的 16 族色；一鄉鎮有兩族以上＝multiple。
 * 2026-10-31 TWL-16：邵族原 #be185d 與賽夏族粉紅、噶瑪蘭族原 #0d9488 與太魯閣族青綠在圖例難分 →
 * 改用 atlas 已在用的 #16a34a（綠）；噶瑪蘭族原 #0d9488 先改 #78350f，又因與泰雅族褐色 CIEDE2000 只差 15.2，再改 #7f1d1d（深紅褐，差 22.5）。
 * 邵族（魚池、水里）是地圖上實際塗色的鄉鎮，給綠色避開鄰近泰雅族褐色；噶瑪蘭族目前沒有單族鄉鎮（都併在「兩族以上」）。
 */
export const DIALECT_GROUP_OPTIONS: readonly AtlasOption[] = [
  ...TRIBE_ETHNIC_OPTIONS,
  { value: "multiple", label: "兩族以上", color: "#475569" },
];
/**
 * 族語方言圖例只列地圖上實際有塗色的值（單族鄉鎮＋兩族以上）；依 public/indigenous_rural/indigenous_language_dialects.geojson
 * 的 ethnic_group 寫死（2026-10-31：賽德克、卑南、噶瑪蘭、撒奇萊雅、拉阿魯哇、卡那卡那富族沒有單族鄉鎮），資料改版時由
 * dialectLegend 測試擋下不一致。popup 仍用完整的 DIALECT_GROUP_OPTIONS。
 */
export const DIALECT_MAPPED_GROUPS: readonly string[] = [
  "泰雅族", "阿美族", "排灣族", "布農族", "太魯閣族", "賽夏族", "魯凱族", "鄒族", "雅美族(達悟族)", "邵族", "multiple",
];
export const DIALECT_LEGEND_OPTIONS: readonly AtlasOption[] = DIALECT_GROUP_OPTIONS.filter((o) => DIALECT_MAPPED_GROUPS.includes(o.value));
/** 客家文化重點發展區依客語腔調分色（來源字串，複合腔調照原值）。 */
export const HAKKA_ACCENT_OPTIONS: readonly AtlasOption[] = [
  { value: "四縣腔", label: "四縣腔", color: "#0f766e" },
  { value: "海陸腔", label: "海陸腔", color: "#2563eb" },
  { value: "四縣腔海陸腔", label: "四縣腔＋海陸腔", color: "#7c3aed" },
  { value: "大埔腔", label: "大埔腔", color: "#ca8a04" },
  { value: "四縣腔大埔腔", label: "四縣腔＋大埔腔", color: "#c2410c" },
  { value: "詔安腔", label: "詔安腔", color: "#be185d" },
];
/** 旅遊服務站點類別（TourismServiceSiteClasses 1–5；官方代碼表未取得，名稱依站名歸納）。 */
export const TOUR_SERVICE_SITE_OPTIONS: readonly AtlasOption[] = [
  { value: "1", label: "機場旅客服務中心", color: "#be123c" },
  { value: "2", label: "交通場站旅遊服務中心", color: "#4f46e5" },
  { value: "3", label: "國家風景區遊客中心", color: "#0f766e" },
  { value: "4", label: "地方遊客中心", color: "#0891b2" },
  { value: "5", label: "借問站", color: "#ca8a04" },
];
/** 遊客人數據點：最新年（2024）全年人次分 5 級（固定門檻）；全年不足 12 個月＝灰。 */
export const VISITOR_STEPS: readonly { min: number; label: string; color: string }[] = [
  { min: 0, label: "未滿 10 萬", color: "#fed7aa" },
  { min: 100_000, label: "10 萬–50 萬", color: "#fdba74" },
  { min: 500_000, label: "50 萬–100 萬", color: "#fb923c" },
  { min: 1_000_000, label: "100 萬–500 萬", color: "#ea580c" },
  { min: 5_000_000, label: "500 萬以上", color: "#9a3412" },
];
export function visitorColorExpr(): unknown[] {
  return ["case", ["==", ["typeof", ["get", "latest_annual"]], "number"],
    ["step", ["get", "latest_annual"], ...VISITOR_STEPS.flatMap((s, i) => (i === 0 ? [s.color] : [s.min, s.color]))], ATLAS_OTHER_COLOR];
}
export function visitorColor(value: unknown): string {
  if (typeof value !== "number") return ATLAS_OTHER_COLOR;
  return [...VISITOR_STEPS].reverse().find((s) => value >= s.min)?.color ?? VISITOR_STEPS[0]!.color;
}
export const G35_ORGS = { tourism: "交通部觀光署", hakka: "客家委員會" } as const;

// ── 原民會文化健康站 G20（2026-10-24）───────────────────────────────────

/** 點的兩種精度：site＝離線 geocode 落在來源鄉鎮內（一站一點）；township_group＝只到鄉鎮，同鄉鎮各站併成鄉鎮中心一點（空心圈）。 */
export const CULTURAL_HEALTH_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "site", label: "站址（依地址定位）", color: "#c2410c" },
  { value: "township_group", label: "僅到鄉鎮（鄉鎮中心，非實際位置）", color: "#c2410c" },
];
// ── 國營事業與國有資產 G16（2026-10-24）─────────────────────────────────

/** 台水廠所類型（上游 unit_type 代碼 → 中文 label；英日文在 enums.atlas.json 的 enum.atlasTwcOfficeType.*）。 */
export const TWC_OFFICE_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "headquarters", label: "總管理處", color: "#1e3a8a" },
  { value: "region_office", label: "區管理處", color: "#2563eb" },
  { value: "operation_office", label: "營運所", color: "#0ea5e9" },
  { value: "service_office", label: "服務所", color: "#14b8a6" },
  { value: "water_plant", label: "給水廠／淨水場", color: "#7c3aed" },
  { value: "reservoir_office", label: "水庫管理所", color: "#0f766e" },
];
/** 台水淨水設施類型（上游 facility_type；英日文 enum.atlasTwcFacilityType.*）。 */
export const TWC_FACILITY_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "water_treatment_plant", label: "淨水場", color: "#0891b2" },
  { value: "well", label: "水井", color: "#65a30d" },
  { value: "desalination_plant", label: "海水淡化廠", color: "#7c3aed" },
  { value: "intake_station", label: "取水站", color: "#ea580c" },
  { value: "other", label: "其他", color: "#78716c" },
];
/** 國產署待標售標的（上游 property_kind；英日文 enum.atlasTenderKind.*）。 */
export const STATE_TENDER_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "land", label: "土地", color: "#9333ea" },
  { value: "building", label: "房地（建物）", color: "#db2777" },
];
/** G16 圖例來源機關（中文正本；英日文在 enums.atlas.json 的 enum.atlasOrg.*）。 */
/** G37 圖例來源機關（英日文 enum.atlasOrg.*）。 */
export const G37_ORGS = {
  osha: "勞動部職業安全衛生署", moeaea: "經濟部能源署", tourismAdmin: "交通部觀光署", cpcTaipower: "台灣中油、台灣電力公司",
} as const;
export const STATE_ASSET_ORGS = { twc: "台灣自來水公司", taisugar: "台灣糖業股份有限公司", fnp: "財政部國有財產署" } as const;
/** G10 ATM 裝設點的機構類別（上游 institution_category；英日文 enum.atlasAtmInstitution.*）。 */
export const ATM_INSTITUTION_OPTIONS: readonly AtlasOption[] = [
  { value: "domestic_bank", label: "本國銀行", color: "#2563eb" },
  { value: "post_office", label: "中華郵政（郵局）", color: "#16a34a" },
  { value: "farmers_credit", label: "農會信用部", color: "#ca8a04" },
  { value: "fishermen_credit", label: "漁會信用部", color: "#0891b2" },
  { value: "credit_cooperative", label: "信用合作社", color: "#9333ea" },
];
/** G10 總分支機構類別（上游 institution_category；英日文 enum.atlasBranchCategory.*）。 */
export const BRANCH_CATEGORY_OPTIONS: readonly AtlasOption[] = [
  { value: "domestic_bank", label: "本國銀行", color: "#2563eb" },
  { value: "foreign_bank", label: "外國銀行", color: "#db2777" },
  { value: "mainland_bank", label: "陸商銀行", color: "#dc2626" },
  { value: "credit_cooperative", label: "信用合作社", color: "#9333ea" },
  { value: "farmers_credit", label: "農會信用部", color: "#ca8a04" },
  { value: "fishermen_credit", label: "漁會信用部", color: "#0891b2" },
  { value: "post_savings", label: "中華郵政儲匯單位", color: "#16a34a" },
  { value: "bills_finance", label: "票券金融公司", color: "#ea580c" },
  { value: "central_bank", label: "中央銀行", color: "#84cc16" },
  { value: "other", label: "其他（財政部國庫署、關貿網路）", color: "#78716c" },
];
/** G10 圖例來源機關。 */
export const FINANCE_ACCESS_ORGS = {
  fisc: "財金資訊股份有限公司",
  // G10 延伸：一層合併多個名冊，圖例來源寫主要機關＋「等」，逐列出典在 popup footer
  securitiesBodies: "臺灣證券交易所、臺灣期貨交易所、中華民國證券投資信託暨顧問商業同業公會",
  insuranceBodies: "財團法人保險事業發展中心、中華民國保險代理人商業同業公會",
  chunghwaPost: "中華郵政股份有限公司",
} as const;

/** G10 延伸 證券期貨據點類型（上游 institution_type；英日文 enum.atlasSecuritiesType.*）。 */
export const SECURITIES_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "securities_branch", label: "證券商分公司", color: "#4f46e5" },
  { value: "futures_head_office", label: "期貨商總公司", color: "#dc2626" },
  { value: "futures_branch", label: "期貨商分公司", color: "#f97316" },
  { value: "investment_trust", label: "證券投資信託公司（投信）", color: "#9333ea" },
  { value: "investment_advisory", label: "證券投資顧問公司（投顧）", color: "#0891b2" },
];
/** G10 延伸 保險機構類型（上游 institution_type；英日文 enum.atlasInsuranceType.*）。 */
export const INSURANCE_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "life_insurer", label: "人壽保險公司", color: "#16a34a" },
  { value: "non_life_insurer", label: "產物保險公司", color: "#2563eb" },
  { value: "reinsurer", label: "再保險公司", color: "#7c3aed" },
  { value: "insurance_agency", label: "保險代理人公司", color: "#ea580c" },
  { value: "bank_insurance_agency", label: "銀行兼營保險代理人", color: "#db2777" },
];

/** G10 延伸名冊的來源資料日類型（build-atlas-public.py finance_source_date；英日文 enum.atlasFinanceSourceDate.*）；download＝只有下載日，popup 不另列。 */
export const FINANCE_SOURCE_DATE_LABELS: Readonly<Record<string, string>> = {
  file_date: "名冊檔內資料日期", announced: "名冊檔內公告日期", metadata: "data.gov.tw 更新日（檔內無日期）", association_update: "公會更新日",
};

/** 證券期貨據點：類型多選＋「隱藏證券自營部門」（proprietary_desk＝1 的點不畫；缺值照畫）。 */
export function securitiesFuturesFilter(mask?: number, hideProprietary = 0): unknown[] {
  return ["all", atlasMultiSelectFilter("institution_type", SECURITIES_TYPE_OPTIONS, mask),
    ...(hideProprietary === 1 ? [["!=", ["get", "proprietary_desk"], 1]] : [])];
}

/** ATM 裝設點：機構類別多選＋「只看輪椅可用／只看語音服務」；旗標缺值（null）不算符合。 */
export function atmSiteFilter(mask?: number, onlyWheelchair = 0, onlyVoice = 0): unknown[] {
  return ["all", atlasMultiSelectFilter("institution_category", ATM_INSTITUTION_OPTIONS, mask),
    ...(onlyWheelchair === 1 ? [["==", ["get", "wheelchair_accessible"], 1]] : []),
    ...(onlyVoice === 1 ? [["==", ["get", "voice_guidance"], 1]] : [])];
}

/** 站址定位精度（上游 precision 代碼 → 中文；英日文在 enums.atlas.json 的 enum.atlasChsPrecision.*）。 */
export const CULTURAL_HEALTH_PRECISION_LABELS: Readonly<Record<string, string>> = {
  exact: "門牌點", interpolated: "同路段內插", cached: "地址快取命中（TGOS）", township_centroid: "鄉鎮中心（非實際位置）",
};

// ── 圖例／popup 共用說明 ────────────────────────────────────────────────

// ── 台灣圖層待辦池第一批 G53 批 1（2026-11-09）──────────────────────────
/** 郵筒收件類別（上游 service；英日文 enum.atlasMailboxService.*）：沿用郵筒實物色，普通綠、限時紅。 */
export const MAILBOX_SERVICE_OPTIONS: readonly AtlasOption[] = [
  { value: "regular", label: "普通郵筒", color: "#16a34a" },
  { value: "express", label: "限時郵筒", color: "#dc2626" },
  { value: "dual", label: "限時普通雙用", color: "#7c3aed" },
  { value: "pair", label: "同址兩筒（普通＋限時）", color: "#ca8a04" },
];

/** 抗蛇毒血清種類：value＝PMTiles 布林欄 `has_<value>`；label＝疾管署品項名（popup 逐項翻譯用 enum.atlasSerum.<品項名>）。 */
export const ANTIVENOM_SERUM_OPTIONS = [
  { value: "habu_greenpit", label: "抗龜殼花及赤尾鮐蛇毒血清" },
  { value: "krait_cobra", label: "抗雨傘節及飯匙倩蛇毒血清" },
  { value: "hundred_pacer", label: "抗百步蛇毒血清" },
  { value: "russells_viper", label: "抗鎖鏈蛇毒血清" },
] as const;
const ANTIVENOM_SERUM_VALUES = ANTIVENOM_SERUM_OPTIONS.map((option) => option.value);
/** 血清多選：一院可儲備多種，勾選的種類「有任一種」就顯示。全選回 `has name`（不排除任何院所）。 */
export function antivenomSerumFilter(mask?: number): unknown[] {
  const selected = selectedMultiSelectValues(mask ?? allMultiSelectBitmask(ANTIVENOM_SERUM_VALUES), ANTIVENOM_SERUM_VALUES);
  if (selected.length === ANTIVENOM_SERUM_VALUES.length) return ["has", "name"];
  if (selected.length === 0) return ["==", ["get", "name"], "__multi_select_none__"];
  return ["any", ...selected.map((value) => ["==", ["get", `has_${value}`], true])];
}
/** 特定水土保持區分類（上游 zone_type；英日文 enum.atlasSwcZoneType.*）：崩塌系暖色、水系藍。 */
export const SWC_ZONE_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "large_landslide", label: "大規模崩塌", color: "#b45309" },
  { value: "debris_flow", label: "土石流", color: "#dc2626" },
  { value: "landslide", label: "崩塌地", color: "#f59e0b" },
  { value: "reservoir_catchment", label: "水庫集水區", color: "#2563eb" },
  { value: "riverbank", label: "河岸", color: "#06b6d4" },
];
/** 土石流潛勢溪流風險等級（三檔共用 risk；色沿用大規模崩塌 DOD 高紅／中橙／低黃，持續觀察石板灰）。 */
export const DEBRIS_RISK_OPTIONS: readonly AtlasOption[] = [
  { value: "高", label: "高", color: "#b91c1c" },
  { value: "中", label: "中", color: "#ea580c" },
  { value: "低", label: "低", color: "#facc15" },
  { value: "持續觀察", label: "持續觀察", color: "#64748b" },
];
/** 土石流潛勢溪流的三種顯示（同一層 select 切換；encode 順序＝`debrisFlowPotentialViewIdx`）。 */
export const DEBRIS_FLOW_VIEW_OPTIONS = [
  { value: "streams", label: "溪流線" },
  { value: "impact", label: "影響範圍" },
  { value: "catchments", label: "集水區" },
] as const;
/** 國土利用監測變異類別（上游 change_class；英日文 enum.atlasLandChange.*）。前 4 類語意色，
 *  unknown／farmland／orchard（合計約 215 筆）併入「其他」；`fields`＝網格檔對應的分類計數欄。 */
export const LAND_CHANGE_CLASS_OPTIONS: readonly (AtlasOption & { fields: readonly string[] })[] = [
  { value: "bare", label: "裸露地", color: "#ca8a04", fields: ["c_bare"] },
  { value: "building", label: "建物", color: "#dc2626", fields: ["c_building"] },
  { value: "road", label: "道路", color: "#64748b", fields: ["c_road"] },
  { value: "water", label: "水體", color: "#2563eb", fields: ["c_water"] },
  { value: "other", label: "其他", color: "#a8a29e", fields: ["c_unknown", "c_farmland", "c_orchard", "c_forest"] },
];
/** 國土利用監測年度（民國；網格檔分年計數欄 `y<年>`） */
export const LAND_CHANGE_YEARS = [107, 108, 109, 110, 111, 112] as const;
/** G53 批 1：analytics PMTiles 不帶 source_org／license 欄，popup 由 atlasPanels 依常數自掛 SourceFooter
 *  （FeatureInfoPanel 的中央 SourceFooter 跳過這些 layerType，否則會誤顯示「來源資訊待補」）。 */
export const G53_SELF_FOOTER_KEYS = [
  "postMailboxes", "debrisFlowPotential", "swcSpecialZones", "slopelandSwcAct", "landslideSensitiveZones", "landUseChangeMonitoring",
  "motorcycleInspectionStations", "antivenomHospitals", "freewayHundredMeterStakes",
  // G53 批 2／3（2026-11-10）
  "broadcastTransmitters", "tedsGridEmissions", "pollutionControlZones", "landslideEventCatalog", "wraDisasterCctv", "traLevelCrossings", "vegetationForestTypes", "iOceanSightings", "iOceanFishing", "fireworksSites", "vehicleInspectionOffices",
  // 台灣圖層延伸 B2（2026-11-20）
  "forestAlishanRail", "mountainMobileImprovement", "ecoLabelHotels",
  // 台灣圖層延伸 B3（2026-11-20）
  "namrBuoys", "towingYards", "swcOutdoorClassrooms", "swcEcoCheckZones", "airportHeightSurfaces", "landOfficeJurisdiction", "npSpeciesSites",
  // 通訊缺口補資料（2026-12-01）
  "itaiwanHotspots",
  // 菸害空間、空杯回收、便民據點（2026-12-01）
  "smokeFreePlaces", "designatedSmokingAreas", "cupRecyclePoints", "laborInsuranceOffices", "employmentServiceSites", "taxOffices",
  // 台灣圖層延伸 B7（2026-11-21）
  "hakkaLivingSchools", "sandGravelPlants", "countyWelfarePoints", "evMotorcycleCharging", "countyStreetlights",
  // 台灣圖層補洞第二批（2026-12-23）
  "volcanoHazardPotential", "nationalParkZoning", "feederHostingCapacity", "trafficSignalsMultiCity", "coastOilSensitivity", "irrigationWaterQuality", "droughtWells", "legislativeDistricts11", "eastScreenlineTraffic", "disusedRailways",
  "tunnelSystem", "tunnelVents",
  "curbRampDensity", "crosswalkJunctionsTnn",
  "highwayBridges", "cityTrafficDevices", "busTerminals", "busLanes", "ropeways",
  "sidewalks", "pedestrianCrossings", "crosswalksTpe", "paintedSidewalksTpe", "footbridges", "curbRamps",
  "airfieldSurfaces", "helipads", "airportPoints",
  "portStructures", "fishingPortAreas", "wharfPoints", "navAids", "ferryRoutes",
  "solarDetected", // 大面積光電（衛星判讀，2026-12-31）
  "railStructures", "stationExits", "railYards", "railTrackPoints", "hsrLimitZone",
  "indigenousTraditionalTerritory",
  // 台灣圖層補洞第一批（2026-12-23）
  "pollutionPetitionHotspots", "airQualityZones", "airPollutionControlZones", "nationalParkHazardSpots", "publicArtworks", "indigenousReservedLand", "coolingSpots", "hakkaSites", "lifeJacketStations", "groundwaterRechargeZones", "geologicalHeritageZones",
  // 國道靜態批（2026-11-24）
  "freewaySpecialSections", "freewayRoadsideDevices", "freewayRoadkill", "freewayEcoFacilities", "freewayEcoSurveyFlora", "freewayEcoSurveyFauna",
] as const;
// ── 台灣圖層待辦池第二＋三批 G53 批 2／3（2026-11-10）──────────────────────
/** 廣播發射站與電波監測站（上游 kind；英日文 enum.atlasBroadcastKind.*）。 */
export const BROADCAST_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "fm", label: "FM 廣播", color: "#7c3aed" },
  { value: "am", label: "AM 廣播", color: "#f59e0b" },
  { value: "monitoring", label: "電波監測站", color: "#0891b2" },
];
/** TEDS 13.0 空污排放網格的顯示模式（select；encode 順序＝`tedsGridEmissionsViewIdx`）：前四種是網格 source 值，最後一種換點源工廠檔。 */
export const TEDS_VIEW_OPTIONS = [
  { value: "point", label: "點源（網格）" },
  { value: "line", label: "線源（公路車輛）" },
  { value: "area", label: "面源" },
  { value: "bio", label: "生物源" },
  { value: "facilities", label: "點源工廠" },
] as const;
/** TEDS 污染物（select；encode 順序＝`tedsGridEmissionsPollutantIdx`；生物源只有 NMHC，前端強制換成 nmhc）。 */
export const TEDS_POLLUTANT_OPTIONS = [
  { value: "pm25", label: "PM2.5" },
  { value: "pm10", label: "PM10" },
  { value: "sox", label: "SOx" },
  { value: "nox", label: "NOx" },
  { value: "nmhc", label: "NMHC" },
  { value: "co", label: "CO" },
] as const;
/** TEDS 網格排放密度色階（公噸／平方公里‧年，log10 內插；分布極度右偏，依 layer-plan 建議用對數）。 */
export const TEDS_DENSITY_STEPS = [
  { min: 0.01, label: "0.01", color: "#fff7bc" },
  { min: 0.1, label: "0.1", color: "#fee391" },
  { min: 1, label: "1", color: "#fec44f" },
  { min: 10, label: "10", color: "#fe9929" },
  { min: 100, label: "100", color: "#d95f0e" },
  { min: 1000, label: "1,000", color: "#993404" },
] as const;
/** 土壤／地下水污染管制區列管類型（上游 status_group；英日文 enum.atlasPollutionZoneGroup.*）；已解除一律灰。 */
export const POLLUTION_ZONE_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "remediation", label: "整治場址", color: "#b91c1c" },
  { value: "control", label: "控制場址", color: "#ea580c" },
  { value: "gw_restriction", label: "地下水受污染使用限制地區", color: "#7c3aed" },
];
export const POLLUTION_ZONE_RELEASED_COLOR = "#94a3b8";
/** 污染管制區介質（上游 medium；英日文 enum.atlasPollutionMedium.*；popup 中文標籤用） */
export const POLLUTION_MEDIUM_OPTIONS: readonly AtlasOption[] = [
  { value: "soil", label: "土壤", color: "#a16207" },
  { value: "groundwater", label: "地下水", color: "#2563eb" },
];
/** 列管狀態多選（上游布林 is_active，以 to-string 比對；預設只開列管中）。 */
export const POLLUTION_ZONE_STATUS_OPTIONS = [
  { value: "true", label: "列管中" },
  { value: "false", label: "已解除" },
] as const;
export function pollutionZoneStatusFilter(mask?: number): unknown[] {
  const m = mask === undefined || !Number.isFinite(mask) ? 1 : Math.trunc(mask);
  const selected = POLLUTION_ZONE_STATUS_OPTIONS.filter((_, i) => (m & (1 << i)) !== 0).map((o) => o.value);
  return ["in", ["to-string", ["get", "is_active"]], ["literal", selected]];
}
export function pollutionZoneColorExpr(): unknown[] {
  return ["case", ["==", ["to-string", ["get", "is_active"]], "false"], POLLUTION_ZONE_RELEASED_COLOR, matchColorExpr("status_group", POLLUTION_ZONE_GROUP_OPTIONS)];
}
/** 事件型崩塌目錄的事件類型（上游布林 has_<value>；色序＝颱風 > 豪雨 > 地震 > 其他，取第一個成立的）。 */
export const LANDSLIDE_EVENT_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "typhoon", label: "颱風", color: "#7c3aed" },
  { value: "rain", label: "豪雨", color: "#0284c7" },
  { value: "quake", label: "地震", color: "#ea580c" },
  { value: "other", label: "其他", color: "#64748b" },
];
/** 事件型崩塌目錄年度（民國；PMTiles year 為數字，以 to-string 比對）。 */
export const LANDSLIDE_EVENT_YEARS = ["93", "94", "95", "96", "97", "98", "99", "100", "101", "102", "103", "104", "105", "106", "107", "108", "109", "110", "111", "112", "113", "114"] as const;
export function landslideEventColorExpr(): unknown[] {
  return ["case", ...LANDSLIDE_EVENT_TYPE_OPTIONS.slice(0, 3).flatMap((o) => [["==", ["get", `has_${o.value}`], true], o.color]), LANDSLIDE_EVENT_TYPE_OPTIONS[3]!.color];
}
/** 年度（預設 114）× 事件類型（任一成立）篩選；兩組 mask 都缺省時：年度只開最新、類型全開。 */
export function landslideEventFilter(yearMask?: number, typeMask?: number): unknown[] {
  const latest = 1 << (LANDSLIDE_EVENT_YEARS.length - 1);
  const ym = yearMask === undefined || !Number.isFinite(yearMask) ? latest : Math.trunc(yearMask);
  const years = LANDSLIDE_EVENT_YEARS.filter((_, i) => (ym & (1 << i)) !== 0);
  const allTypes = (1 << LANDSLIDE_EVENT_TYPE_OPTIONS.length) - 1;
  const tm = typeMask === undefined || !Number.isFinite(typeMask) ? allTypes : Math.trunc(typeMask) & allTypes;
  const yearExpr = ["in", ["to-string", ["get", "year"]], ["literal", years]];
  if (tm === allTypes) return yearExpr;
  const types = LANDSLIDE_EVENT_TYPE_OPTIONS.filter((_, i) => (tm & (1 << i)) !== 0);
  return ["all", yearExpr, ["any", false, ...types.map((o) => ["==", ["get", `has_${o.value}`], true])]];
}
/** 水利署防災影像（上游 kind；英日文 enum.atlasWraCctvKind.*）。 */
export const WRA_CCTV_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "disaster", label: "水情影像監視站", color: "#0284c7" },
  { value: "dredging", label: "疏濬工區管制站", color: "#b45309" },
];
/** 臺鐵平交道分類（上游 type_key；英日文 enum.atlasTraCrossingType.*）。第三種甲占 9 成用主色，其餘依防護方式區分。 */
export const TRA_CROSSING_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "type3a", label: "第三種甲平交道", color: "#f59e0b" },
  { value: "type1", label: "第一種平交道", color: "#2563eb" },
  { value: "type2", label: "第二種平交道", color: "#0891b2" },
  { value: "half_closed", label: "半封閉式平交道", color: "#7c3aed" },
  { value: "manual", label: "人工控制平交道", color: "#db2777" },
  { value: "private", label: "專用平交道", color: "#64748b" },
];
/** 植群／森林林型：資料集切換（select `vegetationForestTypesDataset`）。 */
export const VEG_DATASET_OPTIONS = [
  { value: "vegetation", label: "天然植群圖（2014）" },
  { value: "forestType", label: "森林林型（第四次調查）" },
] as const;
/** 天然植群圖 6 大類（上游 veg_class_key；來源 veg_class 被截斷，顯示用全名；英日文 enum.atlasVegClass.*）。 */
export const VEG_CLASS_OPTIONS: readonly AtlasOption[] = [
  { value: "forest", label: "森林", color: "#166534" },
  { value: "shrub", label: "灌叢", color: "#65a30d" },
  { value: "herbaceous", label: "草本植群", color: "#86efac" },
  { value: "special_habitat", label: "特殊棲地", color: "#0e7490" },
  { value: "planted", label: "人工植生", color: "#ca8a04" },
  { value: "other", label: "其他（裸露地、耕地、水域、建地等）", color: "#94a3b8" },
];
/** 森林林型（上游 forest_type_key；英日文 enum.atlasForestType.*）。闊葉與植群「森林」同色，待成林地與「人工植生」同色。 */
export const FOREST_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "broadleaf", label: "闊葉樹林型", color: "#166534" },
  { value: "conifer", label: "針葉樹林型", color: "#0f766e" },
  { value: "mixed_conifer_broadleaf", label: "針闊葉樹混淆林", color: "#4d7c0f" },
  { value: "bamboo", label: "竹林", color: "#a3e635" },
  { value: "bamboo_broadleaf", label: "竹闊混淆林", color: "#84cc16" },
  { value: "bamboo_conifer", label: "竹針混淆林", color: "#22c55e" },
  { value: "bamboo_conifer_broadleaf", label: "竹針闊混淆林", color: "#3f6212" },
  { value: "regenerating", label: "待成林地", color: "#ca8a04" },
  { value: "bare", label: "裸露地", color: "#94a3b8" },
  { value: "shadow", label: "陰影（判釋不到）", color: "#475569" },
];
/** 植群／林型類別篩選：全選回 null（不加篩選）；值缺（另一個資料集的圖徵）不在此判斷，因兩資料集分屬不同 config。 */
export function vegClassFilter(property: "veg_class_key" | "forest_type_key", options: readonly AtlasOption[], mask?: number): unknown[] | null {
  const all = (1 << options.length) - 1;
  const m = mask === undefined || !Number.isFinite(mask) ? all : Math.trunc(mask) & all;
  if (m === all) return null;
  return ["in", ["to-string", ["get", property]], ["literal", options.filter((_, i) => (m & (1 << i)) !== 0).map((o) => o.value)]];
}
/** iOcean 目擊推定類群（上游 group_key，依物種名推定、非官方分類；英日文 enum.atlasIOceanGroup.*）。 */
export const IOCEAN_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "cetacean", label: "鯨豚", color: "#2563eb" },
  { value: "turtle_snake", label: "海龜與海蛇", color: "#16a34a" },
  { value: "mollusc", label: "貝類與軟體動物", color: "#f59e0b" },
  { value: "reef_fish", label: "珊瑚礁魚類", color: "#ec4899" },
  { value: "other_fish", label: "其他魚類", color: "#94a3b8" },
  { value: "echinoderm", label: "棘皮動物", color: "#a855f7" },
  { value: "crustacean", label: "甲殼類與鱟", color: "#ef4444" },
  { value: "coral", label: "珊瑚", color: "#f97316" },
  { value: "shark_ray", label: "鯊魚與魟", color: "#06b6d4" },
  { value: "seabird", label: "海鳥", color: "#eab308" },
];
/** iOcean 垂釣類型（上游 fishing_type 原文；野溪、埤塘、水庫與空值併入「其他」；英日文 enum.atlasFishingType.*）。 */
export const FISHING_TYPE_OPTIONS: readonly AtlasOption[] = [
  { value: "堤岸釣", label: "堤岸釣", color: "#0ea5e9" },
  { value: "港區垂釣", label: "港區垂釣", color: "#6366f1" },
  { value: "岩磯岸釣", label: "岩磯岸釣", color: "#a16207" },
  { value: "船釣", label: "船釣", color: "#14b8a6" },
  { value: "島礁垂釣", label: "島礁垂釣", color: "#f97316" },
  { value: "沙灘釣", label: "沙灘釣", color: "#eab308" },
  { value: "礫灘釣", label: "礫灘釣", color: "#78716c" },
  { value: "筏釣", label: "筏釣", color: "#ec4899" },
];
/** 監理所站種類（上游 office_kind；英日文 enum.atlasVioKind.*）。 */
export const VIO_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "office", label: "監理所", color: "#facc15" },
  { value: "station", label: "監理站", color: "#22d3ee" },
  { value: "substation", label: "監理分站", color: "#e879f9" },
];
/** 監理轄區業務（select；面 service 欄）。 */
export const VIO_SERVICE_OPTIONS = [
  { value: "car", label: "汽車監理" },
  { value: "motorcycle", label: "機車監理" },
] as const;
/** 轄區面 8 色，只為區分相鄰所站；來源未載明（無 office_id）用灰色。 */
export const VIO_ZONE_PALETTE = ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#a78bfa", "#34d399", "#fb923c", "#f87171"] as const;
/** vio_01..vio_37 的色號：依 1150421 版轄區面（汽車、機車各自）的相鄰關係做貪婪著色，相鄰所站不同色；轄區資料改版時要重算。 */
const VIO_ZONE_COLOR_INDEX: readonly number[] = [
  2, 0, 1, 3, 6, 7, 0, 3, 2, 3, 2, 1, 3, 6, 7, 3, 6, 4, 5, 4, 1, 7, 4, 0, 2, 1, 4, 6, 5, 5, 0, 0, 7, 5, 2, 1, 4,
];
export const VIO_ZONE_OPTIONS: readonly AtlasOption[] = Array.from({ length: 37 }, (_, index) => ({
  value: `vio_${String(index + 1).padStart(2, "0")}`, label: "", color: VIO_ZONE_PALETTE[VIO_ZONE_COLOR_INDEX[index]!]!,
}));
/** 爆竹煙火場所種類（上游 site_kind；英日文 enum.atlasFireworksKind.*）。 */
export const FIREWORKS_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "manufacturing", label: "製造場所", color: "#dc2626" },
  { value: "storage", label: "儲存場所", color: "#f97316" },
];
// ── 台灣圖層延伸 B2（2026-11-20）──────────────────────────────────────────
/** 阿里山林業鐵路點位：車站與其他點位（監工區、車庫園區、水山）；上游 category 為中文原值。 */
export const ALISHAN_RAIL_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "車站", label: "車站", color: "#92400E" },
  { value: "其他點位", label: "其他點位（監工區、車庫園區、水山）", color: "#e0a458" },
];
/** 圖磚 category 值為這三個者歸「其他點位」 */
export const ALISHAN_RAIL_OTHER_CATEGORIES = ["監工區", "車庫園區", "水山"] as const;
export function alishanRailColorExpr(): unknown[] {
  return ["match", ["get", "category"], "車站", ALISHAN_RAIL_KIND_OPTIONS[0]!.color, ALISHAN_RAIL_KIND_OPTIONS[1]!.color];
}
export function alishanRailKind(category: unknown): "車站" | "其他點位" {
  return category === "車站" ? "車站" : "其他點位";
}
/** 改善山區行動通訊站點的站點類別（上游 site_group 中文原值；「山峰」併入「山及三角點」） */
export const MOUNTAIN_MOBILE_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "山徑步道及林道", label: "山徑步道及林道", color: "#0ea5e9" },
  { value: "道路及鐵路", label: "道路及鐵路", color: "#f59e0b" },
  { value: "國家森林園區", label: "國家森林園區", color: "#22c55e" },
  { value: "山莊及山屋", label: "山莊及山屋", color: "#a855f7" },
  { value: "山及三角點", label: "山及三角點（含山峰）", color: "#ef4444" },
  { value: "國家森林遊樂園", label: "國家森林遊樂園", color: "#14b8a6" },
];
export function mountainMobileColorExpr(): unknown[] {
  const g = MOUNTAIN_MOBILE_GROUP_OPTIONS;
  return ["match", ["get", "site_group"], ...g.slice(0, 4).flatMap((o) => [o.value, o.color]), ["山及三角點", "山峰"], g[4]!.color, g[5]!.value, g[5]!.color, ATLAS_OTHER_COLOR];
}
/** 「山峰」併入「山及三角點」 */
export function mountainMobileGroupKey(group: unknown): string {
  return group === "山峰" ? "山及三角點" : String(group ?? "");
}
export function mountainMobileColor(group: unknown): string {
  return optionColor(MOUNTAIN_MOBILE_GROUP_OPTIONS, mountainMobileGroupKey(group));
}
/** 支線站（里程自支線起點起算） */
export const ALISHAN_BRANCH_STATIONS: ReadonlySet<string> = new Set(["沼平", "對高岳", "祝山"]);
// ── 台灣圖層延伸 B3（2026-11-20）──────────────────────────────────────────
/** 戶政事務所轄下辦公據點（govServiceOffices 的第 4 類；紫，與主所靛藍 #7986cb 分開，且暗底提亮後在淺色底仍達對比） */
export const GOV_HR_BRANCH_COLOR = "#7e57c2";
/** govServiceOffices 類別篩選中「戶政辦公據點」的選項位置（0 起算；改順序會錯位，與 categoryFilters/groupB 同序） */
export const GOV_HR_BRANCH_FILTER_INDEX = 3;
/** 國海院浮標種類（上游 buoy_kind；英日文 enum.atlasNamrBuoyKind.*） */
export const NAMR_BUOY_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "data_buoy", label: "資料浮標", color: "#06b6d4" },
  { value: "gamma_mooring", label: "加馬輻射錨碇", color: "#f59e0b" },
];
/** 浮標狀態（上游 status）：ended＝來源最後資料日期已停；英日文 enum.atlasNamrBuoyStatus.* */
export const NAMR_BUOY_STATUS_LABELS: Readonly<Record<string, string>> = { recent: "近期仍有資料", ended: "已停止" };
/** 機場限高面（上游 surface_name）。水平面、圓錐面大範圍淡色，進場面深色；雷達與助航燈光是設施面（非限高）併成一列。 */
export const AIRPORT_SURFACE_OPTIONS: readonly (AtlasOption & { values: readonly string[] })[] = [
  { value: "進場面", label: "進場面", color: "#f87171", values: ["進場面"] },
  { value: "轉接面", label: "轉接面", color: "#fb923c", values: ["轉接面"] },
  { value: "水平面", label: "水平面", color: "#38bdf8", values: ["水平面"] },
  { value: "圓錐面", label: "圓錐面", color: "#a5b4fc", values: ["圓錐面"] },
  { value: "起落地帶", label: "起落地帶", color: "#4ade80", values: ["起落地帶"] },
  { value: "傾斜面", label: "傾斜面", color: "#d8b4fe", values: ["傾斜面"] },
  { value: "水平銜接面", label: "水平銜接面", color: "#2dd4bf", values: ["水平銜接面"] },
  { value: "設施", label: "設施面（機場搜索雷達、助航燈光，非限高）", color: "#cbd5e1", values: ["機場搜索雷達", "助航燈光"] },
];
export function airportSurfaceColorExpr(): unknown[] {
  return ["match", ["get", "surface_name"], ...AIRPORT_SURFACE_OPTIONS.flatMap((o) => [[...o.values], o.color]), ATLAS_OTHER_COLOR];
}
/** 圖磚有面的 7 個機場（高雄國際機場來源只有折線，未涵蓋；其他民航機場來源未提供） */
export const AIRPORT_NAME_OPTIONS: readonly AtlasOption[] = [
  { value: "臺灣桃園國際機場", label: "臺灣桃園國際機場", color: "#0ea5e9" },
  { value: "臺北松山機場", label: "臺北松山機場", color: "#0ea5e9" },
  { value: "臺東機場", label: "臺東機場", color: "#0ea5e9" },
  { value: "恆春機場", label: "恆春機場", color: "#0ea5e9" },
  { value: "金門機場", label: "金門機場", color: "#0ea5e9" },
  { value: "綠島機場", label: "綠島機場", color: "#0ea5e9" },
  { value: "蘭嶼機場", label: "蘭嶼機場", color: "#0ea5e9" },
];
/** 國家公園園區（上游 park；點位數：陽明山 88,470 最多）。12 色循序序列不適合名目類別，用色相分開的名目色。 */
export const NP_PARK_OPTIONS: readonly AtlasOption[] = [
  { value: "陽明山國家公園", label: "陽明山國家公園", color: "#f97316" },
  { value: "臺中都會公園", label: "臺中都會公園", color: "#22c55e" },
  { value: "臺江國家公園", label: "臺江國家公園", color: "#0ea5e9" },
  { value: "壽山國家自然公園", label: "壽山國家自然公園", color: "#eab308" },
  { value: "澎湖南方四島國家公園", label: "澎湖南方四島國家公園", color: "#06b6d4" },
  { value: "玉山國家公園", label: "玉山國家公園", color: "#a855f7" },
  { value: "墾丁國家公園", label: "墾丁國家公園", color: "#ef4444" },
  { value: "金門國家公園", label: "金門國家公園", color: "#84cc16" },
  { value: "東沙環礁國家公園", label: "東沙環礁國家公園", color: "#3b82f6" },
  { value: "雪霸國家公園", label: "雪霸國家公園", color: "#ec4899" },
  { value: "太魯閣國家公園", label: "太魯閣國家公園", color: "#14b8a6" },
  { value: "高雄都會公園", label: "高雄都會公園", color: "#d946ef" },
];
/** iTaiwan 公共 Wi-Fi 熱點場所別（上游 venue_type；來源欄名 Administration 實為場所別）。「其他」最多（約 46%），用中性灰藍。 */
export const ITAIWAN_VENUE_OPTIONS: readonly AtlasOption[] = [
  { value: "洽公場所", label: "洽公場所", color: "#2563eb" },
  { value: "文教館所", label: "文教館所", color: "#8b5cf6" },
  { value: "大眾運輸節點", label: "大眾運輸節點", color: "#f59e0b" },
  { value: "旅遊景點", label: "旅遊景點", color: "#16a34a" },
  { value: "公立醫院", label: "公立醫院", color: "#ef4444" },
  { value: "其他", label: "其他", color: "#94a3b8" },
];
/** 禁菸場所統一類別（上游 venue_category；英日文 enum.atlasSmokeVenue.*）。色取 C-5 類別色盤，「其他」用中性灰。 */
export const SMOKE_FREE_VENUE_OPTIONS: readonly AtlasOption[] = [
  { value: "park", label: "公園綠地與步道", color: "#0c9743" },
  { value: "retail", label: "超商與咖啡廳", color: "#ffa41b" },
  { value: "transit", label: "交通場站", color: "#2d82ff" },
  { value: "school", label: "學校周邊", color: "#d749c7" },
  { value: "venue", label: "文化運動場館", color: "#00daff" },
  { value: "religious", label: "宗教場所", color: "#978fff" },
  { value: "medical_social", label: "醫療與社福", color: "#ef4614" },
  { value: "other", label: "其他", color: "#94a3b8" },
];
/** 禁菸場所來源縣市（上游 source_county，22 縣市；第二個篩選，北→南、本島→離島）。 */
export const SMOKE_FREE_COUNTY_VALUES = [
  "臺北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市", "彰化縣", "南投縣", "雲林縣",
  "嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣",
] as const;
/** 指定吸菸區型式（上游 kind；英日文 enum.atlasSmokingAreaKind.*）。 */
export const SMOKING_AREA_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "outdoor_open", label: "戶外開放式", color: "#ffa41b" },
  { value: "outdoor_negative_pressure", label: "戶外負壓式", color: "#00b6a6" },
  { value: "indoor_room", label: "室內吸菸室", color: "#978fff" },
];
/** 就業服務據點類型（上游 site_kind，值即中文；英日文 enum.atlasEmploymentSiteKind.*）。 */
export const EMPLOYMENT_SITE_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "分署", label: "分署", color: "#2d82ff" },
  { value: "就業中心", label: "就業中心", color: "#0c9743" },
  { value: "就業服務站", label: "就業服務站", color: "#00b6a6" },
  { value: "就業服務台", label: "就業服務台", color: "#ffa41b" },
  { value: "其他據點", label: "其他據點", color: "#94a3b8" },
];
/** 稅務機關體系（上游 authority_group，值即中文；英日文 enum.atlasTaxGroup.*）。 */
export const TAX_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "國稅局", label: "國稅局", color: "#2d82ff" },
  { value: "地方稅務機關", label: "地方稅務機關", color: "#ffa41b" },
];
/** 稅務機關層級（上游 office_level；只做第二個篩選，不上色）。 */
export const TAX_LEVEL_VALUES = ["總局", "分局／分處", "稽徵所", "服務處", "其他"] as const;
/** 座標模糊（上游 coord_obscured）：all／some 要在 popup 註明 */
export const NP_OBSCURED_LABELS: Readonly<Record<string, string>> = { none: "未模糊處理", some: "部分紀錄經模糊處理", all: "全部紀錄經模糊處理" };
/** 環保標章旅館等級：金／銀／銅用同色相序列（綠，越深等級越高），不用金屬色 */
export const ECO_HOTEL_LEVEL_OPTIONS: readonly AtlasOption[] = [
  { value: "gold", label: "金級", color: "#15803d" },
  { value: "silver", label: "銀級", color: "#22c55e" },
  { value: "bronze", label: "銅級", color: "#86efac" },
];
// ── 台灣圖層補洞第一批（2026-12-23） ──
/** 空氣品質區（英日文 enum.atlasAirZone.*） */
export const AIR_QUALITY_ZONES_OPTIONS: readonly AtlasOption[] = [
  { value: "北部空品區", label: "北部", color: "#93c5fd" },
  { value: "竹苗空品區", label: "竹苗", color: "#5eead4" },
  { value: "中部空品區", label: "中部", color: "#fcd34d" },
  { value: "雲嘉南空品區", label: "雲嘉南", color: "#fca5a5" },
  { value: "高屏空品區", label: "高屏", color: "#d8b4fe" },
  { value: "宜蘭空品區", label: "宜蘭", color: "#86efac" },
  { value: "花東空品區", label: "花東", color: "#f9a8d4" },
];
/** 國家公園危險地點（英日文 enum.atlasNpHazard.*） */
export const NATIONAL_PARK_HAZARD_SPOTS_OPTIONS: readonly AtlasOption[] = [
  { value: "山徑崩塌", label: "山徑崩塌", color: "#dc2626" },
  { value: "水域", label: "水域", color: "#2563eb" },
  { value: "噴氣區", label: "噴氣區", color: "#f59e0b" },
  { value: "步道與設施", label: "步道與設施", color: "#7c3aed" },
];
/** 公共藝術作品（英日文 enum.atlasArtVenue.*） */
export const PUBLIC_ARTWORKS_OPTIONS: readonly AtlasOption[] = [
  { value: "學校", label: "學校", color: "#f59e0b" },
  { value: "政府機構", label: "政府機構", color: "#3b82f6" },
  { value: "園區", label: "園區", color: "#22c55e" },
  { value: "交通建設", label: "交通建設", color: "#a855f7" },
  { value: "廣場", label: "廣場", color: "#ec4899" },
  { value: "醫療院所", label: "醫療院所", color: "#ef4444" },
  { value: "社區", label: "社區", color: "#14b8a6" },
  { value: "街道設施", label: "街道設施", color: "#eab308" },
  { value: "其他", label: "其他", color: ATLAS_OTHER_COLOR },
];
/** 涼適點（英日文 enum.atlasCoolKind.*） */
export const COOLING_SPOTS_OPTIONS: readonly AtlasOption[] = [
  { value: "公有涼適點", label: "公有涼適點", color: "#2563eb" },
  { value: "合作涼適點", label: "合作涼適點（多為超商）", color: ATLAS_OTHER_COLOR },
  { value: "遮蔭空間", label: "遮蔭空間", color: "#16a34a" },
];
/** 公害陳情熱區期別（上游 period；2026-07 與 2026-11 內容相同，不收） */
export const PETITION_PERIOD_OPTIONS = [
  { value: "2026-11", label: "2026 年 11 月" },
  { value: "2026-10", label: "2026 年 10 月" },
  { value: "2026-09", label: "2026 年 9 月" },
  { value: "2026-08", label: "2026 年 8 月" },
  { value: "2026-06", label: "2026 年 6 月" },
  { value: "2026-05", label: "2026 年 5 月" },
  { value: "2026-04", label: "2026 年 4 月" },
  { value: "2026-03", label: "2026 年 3 月" },
  { value: "2026-02", label: "2026 年 2 月" },
  { value: "2026-01", label: "2026 年 1 月" },
  { value: "2025-H2", label: "2025 年下半年" },
  { value: "2025-H1", label: "2025 年上半年" },
  { value: "2024-H2", label: "2024 年下半年" },
  { value: "2024-H1", label: "2024 年上半年" },
] as const;
export const petitionPeriodFilter = (idx?: number): unknown[] => ["==", ["get", "period"], (PETITION_PERIOD_OPTIONS[idx ?? 0] ?? PETITION_PERIOD_OPTIONS[0]).value];
/** 公害陳情件數分級（下限；月檔中位數 8、九成在 20 以下） */
export const PETITION_COUNT_STEPS = [
  { min: 0, label: "少於 5 件", color: "#fde68a" }, { min: 5, label: "5–9 件", color: "#fbbf24" }, { min: 10, label: "10–19 件", color: "#f97316" },
  { min: 20, label: "20–49 件", color: "#dc2626" }, { min: 50, label: "50 件以上", color: "#7f1d1d" },
] as const;
export const petitionCountColorExpr: unknown[] = ["step", ["get", "case_count"], PETITION_COUNT_STEPS[0].color, ...PETITION_COUNT_STEPS.slice(1).flatMap((s) => [s.min, s.color])];
/** 空氣污染防制區可切換的污染物（SO₂、NO₂、CO 全國都是二級，不列） */
export const AIR_CONTROL_POLLUTANT_OPTIONS = [
  { value: "pm25", label: "細懸浮微粒 PM2.5" }, { value: "pm10", label: "懸浮微粒 PM10" }, { value: "o3", label: "臭氧 O₃" },
] as const;
export const AIR_CONTROL_CLASS_OPTIONS: readonly AtlasOption[] = [
  { value: "2", label: "二級（符合標準）", color: "#38bdf8" },
  { value: "3", label: "三級（未符合標準）", color: "#fb923c" },
];
export const airControlColorExpr = (idx?: number): unknown[] =>
  ["match", ["to-string", ["get", (AIR_CONTROL_POLLUTANT_OPTIONS[idx ?? 0] ?? AIR_CONTROL_POLLUTANT_OPTIONS[0]).value]], ...AIR_CONTROL_CLASS_OPTIONS.flatMap((o) => [o.value, o.color]), ATLAS_OTHER_COLOR];
// ── 台灣圖層補洞第二批（2026-12-23） ──
/** 火山災害潛勢（英日文 enum.atlasVolcano.*） */
export const VOLCANO_HAZARD_POTENTIAL_OPTIONS: readonly AtlasOption[] = [
  { value: "七星山", label: "七星山", color: "#fca5a5" },
  { value: "大屯山", label: "大屯山", color: "#fdba74" },
  { value: "小油坑", label: "小油坑", color: "#fcd34d" },
  { value: "大油坑", label: "大油坑", color: "#bef264" },
  { value: "竹子山", label: "竹子山", color: "#5eead4" },
  { value: "大尖後山", label: "大尖後山", color: "#93c5fd" },
  { value: "磺嘴山", label: "磺嘴山", color: "#d8b4fe" },
  { value: "龜山島", label: "龜山島", color: "#f9a8d4" },
];
/** 國家公園使用分區（英日文 enum.atlasNpZone.*） */
export const NATIONAL_PARK_ZONING_OPTIONS: readonly AtlasOption[] = [
  { value: "生態保護區", label: "生態保護區", color: "#4ade80" },
  { value: "特別景觀區", label: "特別景觀區", color: "#2dd4bf" },
  { value: "史蹟保存區", label: "史蹟保存區", color: "#d6a77a" },
  { value: "遊憩區", label: "遊憩區", color: "#fb7185" },
  { value: "一般管制區", label: "一般管制區", color: "#fde047" },
  { value: "其他", label: "其他（核三廠用地）", color: ATLAS_OTHER_COLOR },
];
/** 饋線可併網容量（英日文 enum.atlasFeederCap.*） */
export const FEEDER_HOSTING_CAPACITY_OPTIONS: readonly AtlasOption[] = [
  { value: "0", label: "0（沒有餘裕）", color: "#fb7185" },
  { value: "1–1,999", label: "1–1,999 kW", color: "#fdba74" },
  { value: "2,000–4,999", label: "2,000–4,999 kW", color: "#fde047" },
  { value: "5,000 以上", label: "5,000 kW 以上", color: "#4ade80" },
  { value: "未列", label: "來源未列容量", color: ATLAS_OTHER_COLOR },
];
/** 交通號誌（臺南、臺北、澎湖）（英日文 enum.atlasSignalCity.*） */
export const TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS: readonly AtlasOption[] = [
  { value: "臺南市", label: "臺南市（號誌桿）", color: "#f59e0b" },
  { value: "臺北市", label: "臺北市（路口）", color: "#38bdf8" },
  { value: "澎湖縣", label: "澎湖縣（路口）", color: "#a3e635" },
];
/** 海岸油污敏感指標（英日文 enum.atlasEsi.*） */
export const COAST_OIL_SENSITIVITY_OPTIONS: readonly AtlasOption[] = [
  { value: "1–2", label: "1–2 級（最不敏感）", color: "#38bdf8" },
  { value: "3–4", label: "3–4 級", color: "#4ade80" },
  { value: "5–6", label: "5–6 級", color: "#fde047" },
  { value: "7–8", label: "7–8 級", color: "#fb923c" },
  { value: "9–10", label: "9–10 級（最敏感）", color: "#f87171" },
];
/** 灌溉水質監測點（英日文 enum.atlasIrrigationEc.*） */
export const IRRIGATION_WATER_QUALITY_OPTIONS: readonly AtlasOption[] = [
  { value: "未滿 250", label: "未滿 250", color: "#38bdf8" },
  { value: "250–499", label: "250–499", color: "#4ade80" },
  { value: "500–750", label: "500–750", color: "#facc15" },
  { value: "超過 750", label: "超過 750（高於灌溉水質基準）", color: "#f87171" },
  { value: "沒有讀值", label: "沒有讀值", color: ATLAS_OTHER_COLOR },
];
/** 公有抗旱井（英日文 enum.atlasWellDepth.*） */
export const DROUGHT_WELLS_OPTIONS: readonly AtlasOption[] = [
  { value: "未滿 50", label: "未滿 50 公尺", color: "#a5f3fc" },
  { value: "50–99", label: "50–99 公尺", color: "#38bdf8" },
  { value: "100–149", label: "100–149 公尺", color: "#818cf8" },
  { value: "150 以上", label: "150 公尺以上", color: "#e879f9" },
];
/** 東部公路車流量調查點（英日文 enum.atlasScreenline.*） */
export const EAST_SCREENLINE_TRAFFIC_OPTIONS: readonly AtlasOption[] = [
  { value: "未滿 3,000", label: "未滿 3,000 輛", color: "#38bdf8" },
  { value: "3,000–9,999", label: "3,000–9,999 輛", color: "#4ade80" },
  { value: "10,000–19,999", label: "10,000–19,999 輛", color: "#fb923c" },
  { value: "20,000 以上", label: "20,000 輛以上", color: "#f87171" },
];
/** 廢棄與停用鐵道（英日文 enum.atlasRailDisused.*） */
export const DISUSED_RAILWAYS_OPTIONS: readonly AtlasOption[] = [
  { value: "已拆除或廢棄", label: "已拆除或廢棄", color: "#fbbf24" },
  { value: "停用（軌道仍在）", label: "停用（軌道仍在）", color: "#22d3ee" },
];
/** 隧道與地下路段分類（上游 category；英日文 enum.atlasTunnelKind.*） */
export const TUNNEL_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "road", label: "公路隧道", color: "#f59e0b" },
  { value: "rail", label: "臺鐵與林鐵隧道", color: "#38bdf8" },
  { value: "hsr", label: "高鐵隧道", color: "#f472b6" },
  { value: "metro", label: "捷運與輕軌地下段", color: "#4ade80" },
  { value: "gallery", label: "明隧道（防落石棚）", color: "#f87171" },
  { value: "slow", label: "步道與自行車隧道", color: "#c084fc" },
  { value: "rail_disused", label: "停用鐵道隧道", color: "#94a3b8" },
];
/** 通風口所屬設施（上游 facility；英日文 enum.atlasVentFacility.*） */
export const TUNNEL_VENT_OPTIONS: readonly AtlasOption[] = [
  { value: "road_tunnel", label: "公路隧道豎井", color: "#f59e0b" },
  { value: "rail_tunnel", label: "地下軌道附近的通風口", color: "#22d3ee" },
  { value: "power_tunnel", label: "電力電纜隧道通風口", color: "#facc15" },
  { value: "unknown", label: "用途不明的通風口", color: "#94a3b8" },
];
/** 軌道高架、平面與地下段分類（英日文 enum.atlasRailStructure.*） */
export const RAIL_STRUCTURE_OPTIONS: readonly AtlasOption[] = [
  { value: "elevated", label: "高架或橋梁", color: "#38bdf8" },
  { value: "surface", label: "平面", color: "#a3e635" },
  { value: "underground", label: "地下化", color: "#f472b6" },
  { value: "tunnel", label: "隧道", color: "#f59e0b" },
];
/** 車站出入口與電梯分類（英日文 enum.atlasStationExit.*） */
export const STATION_EXIT_OPTIONS: readonly AtlasOption[] = [
  { value: "exit_yes", label: "無障礙出入口", color: "#4ade80" },
  { value: "exit_no", label: "一般出入口（非無障礙）", color: "#fbbf24" },
  { value: "exit_unknown", label: "出入口（無障礙資訊不明）", color: "#94a3b8" },
  { value: "elevator", label: "出入口電梯", color: "#38bdf8" },
  { value: "ramp", label: "無障礙坡道", color: "#c084fc" },
];
/** 鐵道機廠與站場股道分類（英日文 enum.atlasRailYard.*） */
export const RAIL_YARD_OPTIONS: readonly AtlasOption[] = [
  { value: "depot", label: "機廠與車輛基地", color: "#f59e0b" },
  { value: "freight_yard", label: "調車場與貨場", color: "#f87171" },
  { value: "rail_land", label: "車站與其他鐵路用地", color: "#94a3b8" },
  { value: "track_yard", label: "站場股道", color: "#22d3ee" },
  { value: "track_siding", label: "側線", color: "#a3e635" },
  { value: "track_spur", label: "支線與專用線", color: "#c084fc" },
];
/** 道岔、止衝擋與里程標分類（英日文 enum.atlasRailPoint.*） */
export const RAIL_POINT_OPTIONS: readonly AtlasOption[] = [
  { value: "switch", label: "道岔", color: "#4ade80" },
  { value: "buffer_stop", label: "止衝擋", color: "#f87171" },
  { value: "hsr_km", label: "高鐵里程（每公里）", color: "#f472b6" },
  { value: "milestone", label: "臺鐵里程標", color: "#facc15" },
];
/** 防波堤、突堤與碼頭分類（英日文 enum.atlasPortStructure.*） */
export const PORT_STRUCTURE_OPTIONS: readonly AtlasOption[] = [
  { value: "breakwater", label: "防波堤", color: "#38bdf8" },
  { value: "pier", label: "突堤與棧橋", color: "#fbbf24" },
  { value: "quay", label: "碼頭岸壁", color: "#f472b6" },
  { value: "groyne", label: "海岸突堤", color: "#a3e635" },
];
/** 漁港範圍與開放垂釣區分類（英日文 enum.atlasFishingPortArea.*） */
export const FISHING_PORT_AREA_OPTIONS: readonly AtlasOption[] = [
  { value: "class1", label: "第一類漁港", color: "#f59e0b" },
  { value: "class2", label: "第二類漁港", color: "#4ade80" },
  { value: "angling", label: "開放垂釣區", color: "#f472b6" },
];
/** 碼頭、遊艇港與渡輪站分類（英日文 enum.atlasWharf.*） */
export const WHARF_OPTIONS: readonly AtlasOption[] = [
  { value: "commercial", label: "商港", color: "#38bdf8" },
  { value: "industrial", label: "工業專用港", color: "#f87171" },
  { value: "yacht", label: "遊艇碼頭", color: "#f472b6" },
  { value: "ferry", label: "渡輪與客運碼頭", color: "#fbbf24" },
  { value: "river", label: "藍色公路碼頭", color: "#4ade80" },
  { value: "mooring", label: "繫船浮球", color: "#c084fc" },
  { value: "other", label: "其他碼頭", color: "#94a3b8" },
];
/** 助航燈標與浮標分類（英日文 enum.atlasNavAid.*） */
export const NAV_AID_OPTIONS: readonly AtlasOption[] = [
  { value: "lighthouse", label: "燈塔", color: "#facc15" },
  { value: "harbour_light", label: "港口燈桿", color: "#fb923c" },
  { value: "minor_light", label: "其他燈號", color: "#38bdf8" },
  { value: "beacon", label: "立標", color: "#4ade80" },
  { value: "buoy", label: "浮標", color: "#f472b6" },
  { value: "virtual", label: "虛擬航標", color: "#c084fc" },
];
/** 渡輪航線分類（英日文 enum.atlasFerryRoute.*） */
export const FERRY_ROUTE_OPTIONS: readonly AtlasOption[] = [
  { value: "sea", label: "離島與跨海航線（5 公里以上）", color: "#22d3ee" },
  { value: "river", label: "短程渡輪（未滿 5 公里）", color: "#4ade80" },
];
/** 機場跑道、滑行道與航廈分類（英日文 enum.atlasAirfield.*） */
export const AIRFIELD_OPTIONS: readonly AtlasOption[] = [
  { value: "runway", label: "跑道", color: "#f472b6" },
  { value: "taxiway", label: "滑行道", color: "#38bdf8" },
  { value: "apron", label: "停機坪", color: "#a3e635" },
  { value: "terminal", label: "航廈", color: "#fbbf24" },
  { value: "jet_bridge", label: "空橋", color: "#c084fc" },
];
/** 直升機起降場分類（英日文 enum.atlasHelipad.*） */
export const HELIPAD_OPTIONS: readonly AtlasOption[] = [
  { value: "emergency", label: "臺北市緊急起降點", color: "#f87171" },
  { value: "mountain", label: "玉山停機坪與吊掛點", color: "#4ade80" },
  { value: "rescue", label: "空勤臨時起降場地", color: "#fb923c" },
  { value: "private", label: "民營飛行場", color: "#c084fc" },
  { value: "mapped", label: "OpenStreetMap 標示", color: "#38bdf8" },
];
/** 登機門與進場燈分類（英日文 enum.atlasAirportPoint.*） */
export const AIRPORT_POINT_OPTIONS: readonly AtlasOption[] = [
  { value: "gate", label: "登機門", color: "#fbbf24" },
  { value: "approach_light", label: "進場燈", color: "#38bdf8" },
  { value: "papi", label: "下滑角指示燈", color: "#f87171" },
  { value: "windsock", label: "風向袋", color: "#4ade80" },
];
/** 人行道淨寬分類（英日文 enum.atlasSidewalk.*） */
export const SIDEWALK_OPTIONS: readonly AtlasOption[] = [
  { value: "w1", label: "未滿 0.9 公尺", color: "#f87171" },
  { value: "w2", label: "0.9 到未滿 1.5 公尺", color: "#fbbf24" },
  { value: "w3", label: "1.5 到未滿 2.5 公尺", color: "#a3e635" },
  { value: "w4", label: "2.5 公尺以上", color: "#38bdf8" },
  { value: "unknown", label: "未填寫", color: "#94a3b8" },
];
/** 行人穿越道分類（英日文 enum.atlasCrossing.*） */
export const CROSSING_OPTIONS: readonly AtlasOption[] = [
  { value: "signals", label: "有號誌", color: "#4ade80" },
  { value: "marked", label: "有標線", color: "#38bdf8" },
  { value: "unmarked", label: "沒有標線", color: "#f87171" },
  { value: "unknown", label: "未註明", color: "#94a3b8" },
];
/** 臺北市行穿線分類（英日文 enum.atlasCrosswalkTpe.*） */
export const CROSSWALK_TPE_OPTIONS: readonly AtlasOption[] = [
  { value: "ladder40", label: "枕木紋，間隔 40 公分", color: "#fbbf24" },
  { value: "ladder80", label: "枕木紋，間隔 80 公分", color: "#4ade80" },
  { value: "zebra", label: "斑馬紋", color: "#38bdf8" },
];
/** 人行天橋、步橋與地下道分類（英日文 enum.atlasFootbridge.*） */
export const FOOTBRIDGE_OPTIONS: readonly AtlasOption[] = [
  { value: "overpass", label: "天橋與橋梯", color: "#f472b6" },
  { value: "footbridge", label: "步橋", color: "#c084fc" },
  { value: "trail", label: "步道橋", color: "#4ade80" },
  { value: "cycle", label: "自行車橋與涵洞", color: "#38bdf8" },
  { value: "underpass", label: "人行地下道", color: "#fbbf24" },
];
/** 路緣斜坡（臺北、臺中）分類（英日文 enum.atlasCurbRamp.*） */
export const CURB_RAMP_OPTIONS: readonly AtlasOption[] = [
  { value: "tpe", label: "臺北無障礙斜坡道", color: "#38bdf8" },
  { value: "ok", label: "臺中，通行無礙", color: "#4ade80" },
  { value: "steep", label: "臺中，坡度過大", color: "#f87171" },
  { value: "txg", label: "臺中，未註明", color: "#94a3b8" },
];
/** 國道與省道橋梁路段分類（英日文 enum.atlasHighwayBridge.*） */
export const HIGHWAY_BRIDGE_OPTIONS: readonly AtlasOption[] = [
  { value: "freeway", label: "國道", color: "#38bdf8" },
  { value: "expressway", label: "快速公路", color: "#c084fc" },
  { value: "provincial", label: "省道", color: "#fbbf24" },
];
/** 市區車輛偵測器與看板分類（英日文 enum.atlasCityDevice.*） */
export const CITY_DEVICE_OPTIONS: readonly AtlasOption[] = [
  { value: "vd", label: "車輛偵測器", color: "#38bdf8" },
  { value: "cms", label: "資訊可變看板", color: "#fbbf24" },
];
/** 公車轉運站與候車亭分類（英日文 enum.atlasBusTerminal.*） */
export const BUS_TERMINAL_OPTIONS: readonly AtlasOption[] = [
  { value: "terminal", label: "轉運站（市府資料）", color: "#fb923c" },
  { value: "osm_terminal", label: "客運站（OpenStreetMap）", color: "#38bdf8" },
  { value: "shelter", label: "彰化縣候車亭", color: "#4ade80" },
];
/** 公車專用道分類（英日文 enum.atlasBusLane.*） */
export const BUS_LANE_OPTIONS: readonly AtlasOption[] = [
  { value: "tpe", label: "臺北市公布", color: "#f472b6" },
  { value: "osm", label: "OpenStreetMap 標示", color: "#38bdf8" },
];
/** 纜車與索道分類（英日文 enum.atlasRopeway.*） */
export const ROPEWAY_OPTIONS: readonly AtlasOption[] = [
  { value: "passenger", label: "載客纜車", color: "#4ade80" },
  { value: "goods", label: "貨運索道與流籠", color: "#fbbf24" },
  { value: "station", label: "車站", color: "#f472b6" },
  { value: "pylon", label: "塔柱", color: "#94a3b8" },
];
/** 人行道斜坡密度分類（英日文 enum.atlasRampDensity.*） */
export const RAMP_DENSITY_OPTIONS: readonly AtlasOption[] = [
  { value: "r1", label: "未滿 10 個", color: "#f87171" },
  { value: "r2", label: "10 到未滿 20 個", color: "#fbbf24" },
  { value: "r3", label: "20 到未滿 30 個", color: "#4ade80" },
  { value: "r4", label: "30 個以上", color: "#38bdf8" },
  { value: "unknown", label: "人行道不到 1 公里", color: "#94a3b8" },
];
/** 隧道系統資訊卡：代碼 → 中文正本（英日文在 enums.atlas.json 的同名 domain） */
export const TUNNEL_CODE_LABELS: Record<string, Record<string, string>> = {
  atlasTunnelStructure: { tunnel: "隧道", underground: "地下化路段", gallery: "明隧道（防落石棚）", underpass: "地下道" },
  atlasTunnelStatus: { open: "使用中", construction: "興建中", disused: "停用" },
  atlasTunnelNameSource: { official: "官方圖資", osm: "OpenStreetMap", generated: "來源沒有名稱，以路線代稱" },
  atlasVentRole: { intake: "進氣", exhaust: "排氣", unknown: "不明" },
  atlasVentConfidence: { verified: "已用影像核對", inferred: "推定，尚無文件證實", construction: "興建中，位置為工地", osm: "OpenStreetMap 標記，未逐一核對" },
  atlasPadLoc: { ok: "與同名學校位置吻合", twd67: "由舊座標系換算", maybe: "未核對，可能差約 800 公尺", unchecked: "未核對" },
  atlasRailSystem: { rail: "臺鐵與林鐵", hsr: "高鐵", metro: "捷運", light_rail: "輕軌" },
  atlasExitSystem: { trtc: "臺北捷運", krtc: "高雄捷運", klrt: "高雄輕軌", tymc: "桃園機場捷運", tmrt: "臺中捷運", dlrt: "淡海輕軌", aklrt: "安坑輕軌", tra: "臺鐵", thsr: "高鐵", shared: "臺鐵、高鐵與捷運共用" },
  atlasExitPosition: { official: "官方座標", osm: "OpenStreetMap 標記", approx: "約略，誤差可達 100 公尺" },
};
/** 傳統領域圖磚的 status 值 */
export const TERRITORY_STATUS = { announced: "已公告", revoked: "公告後撤銷", survey: "早年調查（未公告）" } as const;
/** 原住民族傳統領域的三種狀態（英日文 enum.atlasTerrStatus.*）；法律意義不同，不可合併計算 */
export const INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS: readonly AtlasOption[] = [
  { value: TERRITORY_STATUS.announced, label: "原民會已公告", color: "#34d399" },
  { value: TERRITORY_STATUS.revoked, label: "公告後被撤銷（邵族）", color: "#fb7185" },
  { value: TERRITORY_STATUS.survey, label: "早年調查，沒有公告", color: "#fde047" },
];
/** 兩組範圍大量重疊，疊著畫會混出圖例沒有的顏色，所以一次只看一組 */
export const TERRITORY_SHOW_OPTIONS = [
  { value: "announced", label: "只看公告與撤銷" },
  { value: "survey", label: "只看早年調查" },
] as const;
export const territoryShowFilter = (idx?: number): unknown[] =>
  [idx === 1 ? "==" : "!=", ["get", "status"], TERRITORY_STATUS.survey];
/** 交通號誌各縣市的資料集編號（預設臺南） */
export const trafficSignalDataset = (city: unknown): string => (city === "臺北市" ? "121890" : city === "澎湖縣" ? "113153" : "137239");
/** 火山災害種類（上游 scenario；範圍互相重疊，一次只顯示一種） */
export const VOLCANO_SCENARIO_OPTIONS = [
  { value: "火山碎屑流", label: "火山碎屑流" },
  { value: "熔岩流", label: "熔岩流" },
  { value: "火山泥流", label: "火山泥流" },
  { value: "火山灰（夏季）", label: "火山灰（夏季風向）" },
  { value: "火山灰（冬季）", label: "火山灰（冬季風向）" },
  { value: "海嘯", label: "海嘯（只有龜山島）" },
] as const;
export const volcanoScenarioFilter = (idx?: number): unknown[] => ["==", ["get", "scenario"], (VOLCANO_SCENARIO_OPTIONS[idx ?? 0] ?? VOLCANO_SCENARIO_OPTIONS[0]).value];

// ── 台灣圖層延伸 B7（2026-11-21）──────────────────────────────────────────
/** 客語生活學校學制（上游 school_kind；英日文 enum.atlasHakkaSchoolKind.*） */
export const HAKKA_SCHOOL_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "國小", label: "國小", color: "#f59e0b" },
  { value: "國中", label: "國中", color: "#22c55e" },
  { value: "高中", label: "高中", color: "#3b82f6" },
  { value: "幼兒園", label: "幼兒園", color: "#ec4899" },
  { value: "其他", label: "其他", color: ATLAS_OTHER_COLOR },
];
/** 砂石碎解洗選場登記類別（上游 registration；英日文 enum.atlasSandGravelReg.*） */
export const SAND_GRAVEL_REG_OPTIONS: readonly AtlasOption[] = [
  { value: "工廠登記", label: "工廠登記", color: "#a8a29e" },
  { value: "工廠登記＋用地變更同意", label: "工廠登記＋用地變更同意", color: "#d97706" },
  { value: "特定工廠登記", label: "特定工廠登記", color: "#0ea5e9" },
  { value: "臨時登記補辦申請中", label: "臨時登記補辦申請中", color: "#ef4444" },
];
/** 縣市社福據點類別（上游 category；英日文 enum.atlasWelfarePointKind.*） */
export const WELFARE_POINT_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "社區照顧關懷據點", label: "社區照顧關懷據點", color: "#ec4899" },
  { value: "實物銀行", label: "實物銀行", color: "#a3e635" },
];
/** 電動機車充電／換電設施（上游 facility_kind；英日文 enum.atlasEvMotoKind.*） */
export const EV_MOTO_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "充電站", label: "充電站", color: "#22d3ee" },
  { value: "換電站", label: "換電站", color: "#f59e0b" },
];
/**
 * 縣市路燈逐點 LED 判讀（上游 led；圖磚裡是字串 "True"／"False"，缺欄＝來源沒有燈具類型）。
 * 這是「點位的燈具類型欄寫 LED」，不是台電契約戶的 LED 用電占比。英日文 enum.atlasStreetlightLed.*
 */
export const STREETLIGHT_LED_OPTIONS: readonly (AtlasOption & { values: readonly string[] })[] = [
  { value: "led", label: "LED 燈具", color: "#38bdf8", values: ["True", "true"] },
  { value: "nonled", label: "非 LED 燈具", color: "#f59e0b", values: ["False", "false"] },
];
export const STREETLIGHT_LED_UNKNOWN_COLOR = "#94a3b8";
export function streetlightLedColorExpr(): unknown[] {
  const lower = ["downcase", ["to-string", ["get", "led"]]];
  return ["match", lower, "true", STREETLIGHT_LED_OPTIONS[0]!.color, "false", STREETLIGHT_LED_OPTIONS[1]!.color, STREETLIGHT_LED_UNKNOWN_COLOR];
}
/** 縣市路燈 0.01° 網格點位數級距（下界；7 階，中位數約 99、p90 約 600、最大 2,555）。 */
export const STREETLIGHT_GRID_STEPS: readonly number[] = [1, 10, 30, 100, 300, 600, 1000];
/**
 * 縣市涵蓋表（B7）：未涵蓋縣市在地圖上畫斜線；部分涵蓋縣市不畫斜線，範圍寫在圖例。
 * 名稱與 base_map/county_boundary.pmtiles 的「名稱」欄一致。
 * 來源：analytics docs/topic-research/tw_layer_ext_20261120/b7/*_coverage.json（status 非 covered／partial_* 一律當未涵蓋）。
 */
export const B7_COUNTY_COVERAGE = {
  // 社區照顧關懷據點與實物銀行任一有名冊即算涵蓋；實物銀行只有桃園、高雄、臺北
  countyWelfarePoints: ["嘉義縣", "雲林縣", "基隆市", "新竹市", "苗栗縣", "澎湖縣", "金門縣", "連江縣"],
  evMotorcycleCharging: ["臺中市", "澎湖縣", "基隆市", "苗栗縣", "南投縣", "嘉義縣", "花蓮縣", "金門縣", "連江縣"],
  // 部分涵蓋（不畫斜線）：桃園（中壢區公所）、高雄（公園處管養 35 區）、彰化（省道）
  countyStreetlights: ["臺南市", "基隆市", "新竹縣", "苗栗縣", "南投縣", "雲林縣", "嘉義縣", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"],
} as const satisfies Record<string, readonly string[]>;
export type B7CoverageKey = keyof typeof B7_COUNTY_COVERAGE;
/**
 * 縣市社福據點的斜線跟類別篩選走（涵蓋表 key＝縣市|類別，status 非 covered 者）：
 * 只勾據點＝沒有據點名冊的縣市；只勾實物銀行＝沒有實物銀行名冊的縣市（只有桃園、高雄、臺北有）；兩類都勾＝兩類都沒有的縣市。
 */
export const B7_WELFARE_UNCOVERED_BY_KIND = {
  care: ["嘉義縣", "雲林縣", "基隆市", "新竹市", "苗栗縣", "澎湖縣", "金門縣", "連江縣"],
  foodBank: ["宜蘭縣", "新北市", "基隆市", "新竹市", "新竹縣", "苗栗縣", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "臺中市", "臺南市", "屏東縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"],
} as const;
/** 依選取的類別（bit0＝據點、bit1＝實物銀行；未設＝全選）回斜線縣市；全關回空。 */
export function welfareUncoveredCounties(mask?: number): readonly string[] {
  const m = mask === undefined || !Number.isFinite(mask) ? 3 : Math.trunc(mask) & 3;
  if (m === 0) return [];
  if (m === 1) return B7_WELFARE_UNCOVERED_BY_KIND.care;
  if (m === 2) return B7_WELFARE_UNCOVERED_BY_KIND.foodBank;
  return B7_WELFARE_UNCOVERED_BY_KIND.care.filter((c) => (B7_WELFARE_UNCOVERED_BY_KIND.foodBank as readonly string[]).includes(c));
}
// ── 國道靜態批（2026-11-24）──────────────────────────────────────────────
/** 國道特殊路段種類（上游 kind；英日文 enum.atlasFreewaySpecialKind.*）。 */
export const FREEWAY_SPECIAL_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "tunnel", label: "隧道", color: "#c084fc" },
  { value: "open_shoulder", label: "開放路肩", color: "#f59e0b" },
  { value: "climbing_lane", label: "爬坡道", color: "#22d3ee" },
];
/** 國道路邊設備種類（上游 kind；英日文 enum.atlasFreewayRoadsideKind.*）。預設只開資訊可變標誌，車輛偵測器約 1 公里一處、由使用者勾選。 */
export const FREEWAY_ROADSIDE_KIND_OPTIONS: readonly AtlasOption[] = [
  { value: "cms", label: "資訊可變標誌（CMS）", color: "#38bdf8" },
  { value: "vd", label: "車輛偵測器（VD）", color: "#a3e635" },
];
/** 國道路殺動物類群（上游 species_group；低縮放圖磚也帶這欄；英日文 enum.atlasFreewayRoadkillGroup.*）。 */
export const FREEWAY_ROADKILL_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "bird", label: "鳥類", color: "#38bdf8" },
  { value: "cat_dog", label: "貓狗", color: "#f59e0b" },
  { value: "wild_mammal", label: "野生哺乳類", color: "#ef4444" },
  { value: "small_mammal", label: "小型哺乳類（含鼠兔蝠）", color: "#a78bfa" },
  { value: "reptile_amphibian", label: "爬蟲兩棲", color: "#22c55e" },
  { value: "unidentified", label: "無法辨識", color: ATLAS_OTHER_COLOR },
  { value: "other", label: "其他", color: "#f472b6" },
];
/**
 * 國道路殺紀錄「期間」（上游 year；低縮放圖磚也帶 year）。value 順序＝spec encode＝熱區權重表。
 * 筆數（2026-11-24 資料）：近 1 年 6,341／近 5 年 19,402／2016–2021 34,933／2009–2015 52,783／全部 107,156（year 缺值 38 筆只在「全部」）。
 */
export const FREEWAY_ROADKILL_PERIOD_OPTIONS = [
  { value: "recent1", label: "近 1 年（2025–2026）", from: 2025, to: 2026, weight: 2 },
  { value: "recent5", label: "近 5 年（2022–2026）", from: 2022, to: 2026, weight: 1 },
  { value: "y2016", label: "2016–2021", from: 2016, to: 2021, weight: 0.6 },
  { value: "y2009", label: "2009–2015", from: 2009, to: 2015, weight: 0.45 },
  { value: "all", label: "全部（2009–2026）", from: null, to: null, weight: 0.3 },
] as const;
export const FREEWAY_ROADKILL_PERIOD_DEFAULT = "recent5";
const roadkillPeriodOf = (idx: number | undefined) => FREEWAY_ROADKILL_PERIOD_OPTIONS[idx ?? 1] ?? FREEWAY_ROADKILL_PERIOD_OPTIONS[1];
/** 期間篩選：year 缺值的紀錄只在「全部」顯示。 */
export function freewayRoadkillPeriodFilter(idx?: number): unknown[] {
  const o = roadkillPeriodOf(idx);
  if (o.from == null) return ["all"];
  return ["all", ["has", "year"], [">=", ["to-number", ["get", "year"], -1], o.from], ["<=", ["to-number", ["get", "year"], -1], o.to]];
}
/** 熱區權重：點數隨期間差 5 倍以上，用權重把各期間的濃淡拉回同一量級（近 5 年＝1）。 */
export const freewayRoadkillPeriodWeight = (idx?: number): number => roadkillPeriodOf(idx).weight;
/** 國道生態友善設施類型（上游 facility_type；英日文 enum.atlasFreewayEcoFacilityType.*）。 */
export const FREEWAY_ECO_FACILITY_OPTIONS: readonly AtlasOption[] = [
  { value: "動物通道", label: "動物通道", color: "#34d399" },
  { value: "防護網", label: "防護網", color: "#fbbf24" },
];
/** 國道動物生態調查類群（上游 taxon_group；英日文 enum.atlasFreewayFaunaGroup.*）。 */
export const FREEWAY_FAUNA_GROUP_OPTIONS: readonly AtlasOption[] = [
  { value: "哺乳類", label: "哺乳類", color: "#f59e0b" },
  { value: "鳥類", label: "鳥類", color: "#38bdf8" },
  { value: "貓狗", label: "貓狗", color: "#fb7185" },
  { value: "昆蟲", label: "昆蟲", color: "#facc15" },
  { value: "爬蟲類", label: "爬蟲類", color: "#22c55e" },
  { value: "兩棲類", label: "兩棲類", color: "#2dd4bf" },
  { value: "魚類", label: "魚類", color: "#818cf8" },
  { value: "蝦蟹類", label: "蝦蟹類", color: "#f97316" },
  { value: "螺貝類", label: "螺貝類", color: "#e879f9" },
  { value: "環節動物", label: "環節動物", color: "#d6d3d1" },
];
/** 保育類等級（上游 protected_status；依《陸域保育類野生動物名錄》，2019-01-09 修正版）。 */
export const FREEWAY_FAUNA_PROTECTED_LEVELS = ["I", "II", "III"] as const;
/** 路殺紀錄、植物調查低縮放熱區的出點縮放（圖磚 z11 起帶全欄位）。 */
export const FREEWAY_STATIC_POINTS_FROM_ZOOM = 11;
/** 路邊設備預設只開 CMS（序列化多選值；spec 與測試共用）。 */
export const FREEWAY_ROADSIDE_DEFAULT_KINDS = ["cms"] as const;
export const G53_ORGS = { tessera: "衛星影像模型判讀（TESSERA 特徵）", cdc: "衛生福利部疾病管制署", nlma: "內政部國土管理署", ncc: "國家通訊傳播委員會", tra: "國營臺灣鐵路股份有限公司", nfa: "內政部消防署", moda: "數位發展部", caa: "交通部民用航空局", npa: "內政部警政署", gsmb: "經濟部地質調查及礦業管理中心", countyGov: "各縣市政府", countyEpa: "各縣市環保局", ndc: "國家發展委員會", taipeiHealth: "臺北市政府衛生局", hpa: "衛生福利部國民健康署", taipeiEpa: "臺北市政府環境保護局", bli: "勞動部勞工保險局", wda: "勞動部勞動力發展署", nta: "財政部各區國稅局", cga: "海洋委員會海巡署", taipower: "台灣電力公司", signalCities: "臺南市、臺北市、澎湖縣政府", moa: "農業部", cec: "中央選舉委員會", iotMotc: "交通部運輸研究所", osm: "OpenStreetMap 貢獻者" } as const;

export const ATLAS_NOTES = {
  // 國道靜態批（2026-11-24）
  freewayEcoSurveyFauna: "交通部高速公路局國道沿線動物生態調查 84,678 筆（2008–2021；data.gov.tw 31285），紅外線自動相機約占 88%；調查座標約 334 處，同一座標可有上千筆（單站最多 1.6 萬筆）。對到農業部《陸域保育類野生動物名錄》（2019-01-09 修正版）的 7,677 筆，位置已模糊至約 1 公里方格中心，不是實際位置，也不可用於點對點距離計算。紀錄量反映調查努力，不是族群量。拉遠為密度熱區，放大後畫逐筆。",
  freewaySpecialSections: "交通部高速公路局國道特殊路段 127 條：隧道 64、開放路肩 35、爬坡道 28（data.gov.tw 31038、31035、95069）。位置由國道里程換算（主線中心線近似，精度約 0.1 km），來源只有起迄里程；南北向共用同一條線，同處雙向隧道會重疊。開放路肩來源 59 筆，不含 24 筆無法定位的路段（迄點在匝道或國 1 高架，沒有里程樁）。",
  freewayRoadsideDevices: "交通部高速公路局國道路邊設備位置 4,295 處：資訊可變標誌（CMS）999、車輛偵測器（VD）3,296（data.gov.tw 37667、37661；資料日 2026-11-24）。只有設備位置，不含即時訊息或車流值；3 筆來源座標為 0,0，已排除。預設只顯示資訊可變標誌，車輛偵測器約每公里一處，可在類別篩選勾選。國道 3,983、其他道路 312。",
  freewayRoadkill: "交通部高速公路局國道路殺動物紀錄 107,156 筆（2009–2026；data.gov.tw 31291）。位置由國道里程換算（主線中心線近似，精度約 0.1 km），不是實際路殺位置；同日同里程的多筆會疊在同一點。種類為目視登記。里程為 0 的 249 筆可能是缺值佔位，仍照原值畫出。拉遠為密度熱區，放大後畫逐筆。",
  freewayEcoFacilities: "交通部高速公路局國道生態友善設施 22 處：動物通道 14、防護網 8（data.gov.tw 31292）。目前只涵蓋國 1 苗栗段與國 3 大甲、關西、白河段。位置由國道里程換算（主線中心線近似，精度約 0.1 km）；區間類設施的點為區間中點。",
  freewayEcoSurveyFlora: "交通部高速公路局國道沿線植物生態調查 30,746 筆（2009–2018；data.gov.tw 31289），位於約 2,925 個調查座標，同一樣區可有數百筆。只有植物，動物調查未收錄。拉遠為密度熱區，放大後畫逐筆。",
  // 台灣圖層延伸 B7（2026-11-21）
  pollutionPetitionHotspots: "環境部環境管理署列出的陳情熱區，每格約 500 公尺，位置是被陳情對象的地址。來源只列陳情比率較高的網格，沒畫出來的地方不代表沒有陳情。月檔約是單月件數、半年檔約是六個月合計（由件數推得），兩種不可直接比較。2026 年 7 月的檔案與 11 月內容完全相同，視為重複不收。",
  airQualityZones: "環境部依空氣污染特性劃分的 7 個空氣品質區。這是管理分區，顏色只用來區分，不代表空氣好壞。不含澎湖、金門、連江。",
  airPollutionControlZones: "各縣市的防制區等級：二級＝符合空氣品質標準，三級＝未符合。二氧化硫、二氧化氮、一氧化碳在這份檔案裡 22 縣市都是二級，所以不列選項。檔案不含一級防制區（國家公園等）。平台上傳日 2024-05-30，之後若有新公告不在內。",
  nationalParkHazardSpots: "玉山 169 處（2014–2016 年調查）與陽明山 58 處危險地點。只有這兩座國家公園公開座標，其他山區沒有點不代表安全。玉山的資料已多年未更新，現況可能不同，行前請看國家公園公告。",
  publicArtworks: "文化部公共藝術網收錄的 6,348 件作品，6,179 件有座標。約四分之一的作品與另外 4 件以上共用同一座標，那可能只是園區或機關的代表點，不是作品的實際位置。資料停在 2023 年 7 月，之後設置的作品不在內。",
  indigenousReservedLand: "原住民保留地範圍，依地段彙整成 1,117 個範圍，圖形面積合計約 26.6 萬公頃。不是逐筆地籍，個別土地是不是保留地以地政機關登記為準。",
  indigenousTraditionalTerritory: "原民會公告的傳統領域有 6 處：烏來、馬遠、魯巴卡茲、尖石、復興、阿里山。邵族的公告在 2019 年被行政院撤銷，目前沒有效力。切換「顯示範圍」可以看民國 91–98 年的 397 個調查範圍，這些沒有公告，彼此會重疊，不能相加。早期公告寫明諮商同意只適用其中的公有土地，畫出的邊界也包含私有地。沒有畫出來不代表不是傳統領域。部分界線由公告圖描出，誤差約數十公尺，以原民會公告為準。",
  coolingSpots: "環境部 Cool map 的涼適點 11,939 處：合作店家 9,002、公有場館 2,201、遮蔭空間 736。合作店家以超商為主，想只看公有場館可以用類型篩選。冷氣、廁所、座位等設施是各單位自行填報。",
  hakkaSites: "客家委員會整理的客庄景點與店家 171 處，128 處有座標。來源標示為歷史資料，店家可能已搬遷或歇業。",
  lifeJacketStations: "海巡安檢所等 60 處可借用救生衣的據點。資料停在 2023 年 4 月，件數與據點可能已變，借用前請先洽詢。",
  groundwaterRechargeZones: "地質法公告的地下水補注地質敏感區 6 處：濁水溪沖積扇、屏東平原、宜蘭平原、臺北盆地、臺中盆地、嘉南平原（2014–2016 年公告）。在範圍內開發前要先做地質調查，不是禁止開發，也不代表地下水量多少。",
  geologicalHeritageZones: "地質法公告的地質遺跡 19 處，例如大華壺穴、桶盤嶼玄武岩、小野柳濁流岩。在範圍內開發前要先做地質調查；這不等於自然紀念物，也不表示開放參觀。",
  volcanoHazardPotential: "地質調查及礦業管理中心以電腦模擬畫出的假設情境：如果某座火山噴發，各種災害可能到達的範圍。不是噴發預測，也不表示近期會噴發。一次看一種災害，顏色代表是哪一座火山；火山灰分 1 公分以上與 5 公分以上兩圈，龜山島來源沒有標公分數。竹子山火山泥流的來源圖形是空的，沒有收。",
  nationalParkZoning: "各園最近一次通盤檢討公告的使用分區，公告年份從 2009 到 2025 年不等。金門的生活發展用地、歷史風貌用地、外圍緩衝用地歸在一般管制區，原名在點選卡片裡。能做什麼、要不要申請，以各管理處公告的管制原則為準。",
  feederHostingCapacity: "由台電 50 萬 6 千多具戶外變壓器的位置與所屬饋線的可併網容量，彙整成 500 公尺網格，每格取中位數。同一條饋線的容量由沿線案場共用，不可把各格相加。來源沒有列容量的饋線標為未列，不是 0。平台更新於 2024 年 7 月，實際能不能併網以台電審查為準。不含澎湖、金門、連江。",
  trafficSignalsMultiCity: "三個縣市的計數單位不同：臺南一點是一支號誌桿或一組燈，臺北與澎湖一點是一個路口，所以不能拿點數比較哪裡號誌多。臺南是 2021 年檔、臺北 2026 年 10 月更新、澎湖是 2018 年檔。其他縣市沒有點不代表沒有號誌；彰化縣另有圖層。",
  coastOilSensitivity: "海岸環境敏感指標（ESI）把海岸分成 1 到 10 級，數字越大，油污越難清除、生態越敏感。不是目前有沒有油污。來源沒有附各級說明與調查年份，也沒有標示授權。只有本島與近岸離島，不含澎湖、金門、馬祖。",
  irrigationWaterQuality: "顏色是最近一次有採樣的電導度，代表水裡溶解鹽類的多寡；灌溉用水水質基準值是 750 μS/cm。期間為 2025 年 7 月到 2026 年 6 月、每兩個月一次，停水或歲修沒有採樣的期別不補值。只有電導度、酸鹼值與水溫，沒有重金屬，不能用來判斷農地是否受污染。來源沒有標示授權。",
  droughtWells: "枯水期可以抽地下水支援供水的公有水井。位置與井深來自水利署地理資訊倉儲中心；設計與實際出水量的單位來源沒有寫明，卡片照原數字顯示。來源沒有更新日期，也沒有標示授權，不代表現在正在抽水。",
  legislativeDistricts11: "2024 年第 11 屆區域立法委員的 73 個選舉區。中選會只公布文字範圍，這裡用內政部村里界拼成圖形；選舉後改編的里（桃園市 6 里）以接壤最長的選舉區補上，邊界僅供參考。原住民與不分區立委沒有地理範圍，不在圖層裡。",
  eastScreenlineTraffic: "交通部運輸需求模式的屏柵線調查，2021 到 2022 年平日與假日各調查一天，雙向合計，每種車都算一輛。這是單日數字，不是年平均；各點的調查日與方法（人工、國道電子收費感應、公路局）不同，比較時要留意。只有東部與通往東部的公路。",
  tunnelSystem: "全臺 640 座隧道與地下路段。國道、省道、臺鐵、高鐵、捷運的位置來自內政部國土測繪中心 2026 年 11 月前後的通用電子地圖；縣市道路、步道與停用鐵道多半只有 OpenStreetMap 有，所以可能不齊。長度是圖上單孔長度，雙孔不相加；國道與台2己線另列高速公路局公布的長度，兩者可能不同。",
  portStructures: "共 1,642 段，全部來自 OpenStreetMap，不完整。防波堤擋浪，突堤與碼頭供船停靠；海岸突堤是保護沙灘用的，不一定在港口。各地繪製程度不同，不適合比較縣市多寡。",
  fishingPortAreas: "漁港範圍 224 處，加上第一類漁港公告開放垂釣的 6 個區域，來自漁業署。第一類漁港由中央主管，第二類由縣市主管。垂釣區只有四個角點，畫成的外框是概略位置，現場以公告與標示為準。",
  wharfPoints: "共 180 處。商港與工業港來自國土測繪中心，遊艇泊位來自航港局，藍色公路碼頭來自臺北市與新北市。渡輪站 104 處來自 OpenStreetMap，不完整，也可能含已停駛的站。漁港請看「漁港範圍」。",
  navAids: "共 393 處，不可用於航行。燈塔 35 座與港口燈桿 44 支來自航港局燈質表，附燈光節奏、燈高與光程；浮標、立標與其他燈號來自 OpenStreetMap，不完整，位置可能已變動。",
  ferryRoutes: "共 90 段，來自 OpenStreetMap。畫的是概略路徑，不是實際航跡，也不代表目前有開航，搭船前請查船公司公告。",
  airfieldSurfaces: "17 座有民航班機或軍民合用的機場，共 1,043 筆，全部來自 OpenStreetMap，不收純軍用機場。同一條跑道可能分成幾段，點到的長度不一定是整條跑道。不可用於飛航。",
  helipads: "共 1,029 處，不可用於飛航。861 處來自空勤總隊 2016 年的臨時起降場地表，多是學校操場、河濱和公園，不是專用停機坪，現況可能已經不同；位置誤差可能到 800 公尺的，點開會註明。民營飛行場 14 處依民航局 2021 年名單，高雄市應變中心找不到位置，沒有列入。其餘來自臺北市消防局、玉山國家公園與 OpenStreetMap。",
  airportPoints: "共 187 處，來自 OpenStreetMap，只有 8 座機場有人標示，桃園最多，不完整。登機門編號可能已調整，搭機請看機場公告。",
  sidewalks: "22 縣市共 92,321 段，2026 年 6 月版，放大到街區才會出現。淨寬是扣掉路樹、燈桿等障礙後能走的寬度，由各縣市調查填報，調查範圍不一，沒有畫出來不代表沒有人行道。",
  pedestrianCrossings: "共 56,628 處，來自 OpenStreetMap，不完整。城市畫得比鄉村細，不適合比較縣市多寡；「沒有號誌」不一定是真的沒有，可能只是沒人標註。",
  crosswalksTpe: "臺北市交通標線檔的行人穿越道 19,643 塊，放大到路口才會出現。同一條行穿線可能因分隔島分成好幾塊，塊數不等於路口數。",
  paintedSidewalksTpe: "臺北市 4,513 塊漆在路面上的綠色人行道，沒有高低差。檔案含已停用或施工中的紀錄，現場可能不同。",
  footbridges: "共 9,238 筆。臺北、臺南、新竹市有官方清冊，共 172 座；其餘來自 OpenStreetMap，不完整。官方清冊沒有起訖座標的只畫圓點。OpenStreetMap 的天橋常分成橋面和幾段樓梯，筆數不等於座數。步橋包含公園和水溝上的小橋。",
  curbRamps: "人行道路緣做成斜坡、方便輪椅和推車上下的位置，共 38,986 處。只有臺北市 28,350 處與臺中市 10,636 處有開放資料；臺中市多數沒有填坡度狀況。其他縣市沒有資料，不代表沒有斜坡。",
  highwayBridges: "國土測繪中心道路圖上有名字的橋，共 2,093 座。國道只有 14 座有標名稱，所以這裡看起來很少，不是完整清冊。長度是圖上量的，可能和公告長度不同。",
  cityTrafficDevices: "5 個縣市共 1,480 處：臺北 904、桃園 348、臺中 174、臺南 42、基隆 12。這裡只畫位置，不是即時車流。臺南的偵測器資料只列 2 處，其他縣市沒有納入，不能拿來比較。",
  busTerminals: "共 362 處。轉運站 22 處來自臺北市與臺南市，客運站 234 處來自 OpenStreetMap，不完整。候車亭只有彰化縣 106 處有開放資料，其他縣市不是沒有候車亭。",
  busLanes: "臺北市公布的 15 條，加上 OpenStreetMap 標示的 102 段。其他縣市只靠 OpenStreetMap，不完整；同一條路可能分成很多段。",
  ropeways: "載客纜車 6 段、貨運索道 17 段，加上沿線車站 15 處與塔柱 70 支，來自 OpenStreetMap。貨運索道多半是水泥廠和礦場用的，有些可能已經停用。",
  curbRampDensity: "342 個鄉鎮市區，2026 年 6 月版。每公里人行道有幾個供輪椅和推車上下的斜坡，只計有填斜坡數的路段。有些縣市把沒調查的路段也填 0，例如苗栗縣約六成路段是 0，所以數字低不一定代表斜坡少。",
  crosswalkJunctionsTnn: "臺南市公布 600 處行穿線路口，但只給路口名稱。這裡依兩條路的交點推算位置，只放得上 387 處；校門口、省道里程等 213 處無法定位。沒有標出來不代表沒有行穿線。",
  tunnelVents: "84 處通風設施。公路隧道 7 處對過空拍影像，其中草埔隧道 1 處是推定。高雄鐵路地下化 20 處是從空拍找出來的：7 處街景看得到百葉，13 處只有空拍、標為推定，可能是逃生口或機房。其餘 57 處來自 OpenStreetMap，集中在臺北。捷運與臺南鐵路地下化還沒找齊，沒有點不代表沒有通風口。附近的地下軌道多為距離推算，不是實際歸屬。",
  railStructures: "臺鐵、林鐵、高鐵、捷運與輕軌約 2,060 公里，依高架、平面、地下、隧道分色。線形與型式來自內政部國土測繪中心 2024 年 4 月到 2026 年 11 月的圖資，高架包含一般橋梁。桃園機場捷運另有軌道高程，來自交通部鐵道局。",
  stationExits: "共 817 處。臺北捷運與新北環狀線的出入口、電梯和坡道來自臺北捷運公司，最完整。高雄、臺中、輕軌與臺鐵的出入口來自 OpenStreetMap，不齊全，沒畫出來不代表沒有。桃園機場捷運有 15 處官方座標較粗，畫成空心圓。",
  railYards: "機廠與車輛基地 34 處、調車場與貨場 5 處，加上站場股道、側線與專用線約 937 公里，全部來自 OpenStreetMap。各地繪製的詳細程度不同，不適合拿來比較縣市多寡；部分廠區可能已停用。",
  railTrackPoints: "道岔 5,112 處、止衝擋 1,690 處與臺鐵里程標 102 處來自 OpenStreetMap，不齊全。高鐵每公里里程點來自交通部鐵道局。道岔是讓列車換到另一股軌道的裝置，止衝擋是軌道盡頭的擋車設備。",
  hsrLimitZone: "高鐵臺北到左營沿線限制建築的範圍，約 58 平方公里。檔案是 2016 年 8 月的版本，只供參考，實際管制以主管機關公告為準。",
  disusedRailways: "OpenStreetMap 志工標註的鐵道舊線，包含糖鐵、林鐵與改線後的路段：已拆除或廢棄約 1,191 公里、停用但軌道還在約 184 公里。有些已改成自行車道。不完整，沒畫出來不代表沒有，現場也可能已經沒有遺跡。",
  hakkaLivingSchools: "客家委員會客語生活學校（來源 4,766 列為「學校×年度」，105–114 年度逐年名單），校名正規化並依同縣市、同學制、同座標合併後 822 校，715 校依地址定位上圖，另有 107 筆（校）地址無法定位、未上圖（多為只有校名或鄉間門牌），不補座標。位置依地址推定，不是官方座標。附設幼兒園與本校視為不同單位；同校不同寫法已合併，少數可能殘留重複。「名單年度」是該校出現在名單的年度，不等於目前仍參與。與「客家文化重點發展區」（鄉鎮面）是不同資料，可疊合對照。",
  sandGravelPlants: "經濟部地質調查及礦業管理中心砂石碎解洗選場名冊來源 328 列，243 處依地址定位上圖，另有 85 筆地址無法定位、未上圖（鄉間「村＋號」門牌多半只能到村），不補座標。位置依地址推定，不是官方座標。來源涵蓋 16 縣市，沒有臺北、基隆、嘉義市、澎湖、金門、連江的場址。登記類別依來源欄位；事業單位名稱為公司或行號，不含個人資料。",
  countyWelfarePoints: "各縣市政府公開的社會福利場所名冊：社區照顧關懷據點 14 縣市（宜蘭、臺東、花蓮為 109 年度版）、實物銀行只有桃園、高雄、臺北 3 縣市，共 3,691 處上圖（部分來源附座標，其餘依地址定位），另有 373 筆地址無法定位、未上圖，不補座標。斜線縣市＝未涵蓋（嘉義縣、雲林縣的據點名冊下載失敗；基隆、新竹市、苗栗、澎湖、金門、連江沒有公開名冊）；實物銀行在其他縣市同樣沒有資料，不代表沒有實物銀行。各縣市「類型」寫法不一，不做圖例。與「社會福利服務中心」（157 處）是不同機構；不含喘息服務單位與長照機構，不含電話與負責人。",
  evMotorcycleCharging: "各縣市環保局公開的電動機車充電站與換電站名冊（13 縣市有完整名冊），4,464 處上圖（部分來源附座標，其餘依地址定位），另有 205 筆地址無法定位、未上圖，不補座標。斜線縣市＝未涵蓋：臺中的名冊汽機車混合、沒有車種欄所以不收；澎湖只有地號；基隆、苗栗、南投、嘉義縣、花蓮、金門、連江沒有名冊。新北含社區大樓（非對外開放者在彈窗註明）。與「電動車充電站」（交通部 TDX，汽車為主）、「電動機車換電站」（中油、台電）是不同資料。",
  countyStreetlights: "各縣市政府公開的路燈點位清冊共 951,143 個點位（臺北一個點可含多盞燈）。完整涵蓋：臺北、新北、臺中、新竹市、嘉義市。部分涵蓋（不畫斜線）：高雄只有工務局公園處管養的路燈（35 區，缺桃源、那瑪夏、茂林）、彰化只有省道路段、桃園只有中壢區公所清冊。斜線縣市＝未涵蓋（臺南只有電桿圖資不是路燈、嘉義縣下載逾時、其餘縣市目錄查無），不代表沒有路燈。拉遠為 0.01°（約 1 公里）方格的路燈點位數，放大後顯示逐點。「LED」依來源的燈具類型欄判讀，新北、嘉義市、彰化沒有這欄（不明），僅供參考；它不是台電路燈契約戶的 LED 用電占比（見「縣市路燈 LED 化」），兩者不可互比。",
  // 台灣圖層延伸 B3（2026-11-20）
  namrBuoys: "國家海洋研究院資料浮標 8 座與加馬輻射錨碇 1 座的站位，只有站位，沒有觀測值。其中 5 座與氣象署資料浮標同址（東吉嶼、潮境、南灣、鼻頭角、蜜月灣；同一座浮標經氣象署轉發），另 4 座（員貝嶼、大武崙、澎南、萬里桐）不在氣象署站位清單。",
  towingYards: "警政署公布的警察機關車輛違規拖吊保管場來源 88 列，依地址以離線門牌定位（63 處）與門牌級 Google 補解（9 處）共 72 處上圖，另有 16 筆無法定位、未上圖（多為門牌小號、巷內、橋下或「某路口旁」），不補座標。位置依地址推定，不是官方座標；部分場址由民間業者承辦。無法定位的縣市（桃園、新北等）圖例上的數量少於實際場址。",
  swcOutdoorClassrooms: "農業部農村發展及水土保持署水土保持戶外教室及教學園區 18 處。開放時間請以管理單位公告為準。",
  swcEcoCheckZones: "109 年度水土保持工程第一級生態檢核區域 2,173 面。面積合計約 221 萬公頃（約台灣陸域六成），不是法定分區公告，也沒有年度或等級欄；拉遠時以代表點呈現，放大後畫範圍。88 面落在鄉鎮界外（海域、東沙），縣市鄉鎮留空。",
  airportHeightSurfaces: "民航局機場周邊禁限建（限高）管制面 95 面，涵蓋桃園、松山、臺東、恆春、金門、綠島、蘭嶼 7 個機場。高雄國際機場來源只有 CAD 折線、沒有面，未涵蓋；其他民航機場來源未提供，也未涵蓋。面是「查詢範圍」，不是公告原圖；來源未標座標系統。各面互相重疊，透明度預設偏低。機場禁止施放有礙飛航安全物體範圍（45701）只有線與點，未上圖；與「無人機紅區／黃區」的飛行規則不同。",
  landOfficeJurisdiction: "內政部國土測繪中心地政事務所轄區 110 面，機關名稱與代碼補自地政司名冊。顏色只用來區分，沒有其他意義。8 面在「機關便民據點」的地政事務所點位找不到對應（高雄仁武、路竹、美濃、楠梓、新興、金門縣地政局、連江縣地政局、基隆市地政事務所）。轄區文字有 7 處與現行鄉鎮名不同。",
  smokeFreePlaces: "臺北市衛生局禁菸場所 KML（179014，2026-11-20）5,353 筆：原生點 3,507、面 1,692（點圖用面內代表點）、線 154（取中點），只有臺北市有面，可切換點／面。縣市端名單涵蓋不齊，筆數也會再更新：只有臺南、花蓮、嘉義市、彰化、新北的自有名單與國健署全國公園綠地；高雄、桃園、屏東、苗栗、宜蘭、南投、臺東、澎湖沒有自有名單，雲林網站無法下載。路口類地址只收 Google 查得到路口中心點的，其餘不上圖，所以縣市地圖上看不到不等於沒有禁菸規定。位置由地址推估的點（非來源座標）在 popup 標示。",
  designatedSmokingAreas: "臺北市衛生局公告的指定吸菸區 267 處（177504，2026-11-24）：戶外開放式 247、戶外負壓式 15、室內吸菸室 5。只有臺北市，其他縣市沒有開放資料。位置僅供參考，實際以現場公告及標示為準。與「禁菸場所」意思相反，所以另列一層。",
  cupRecyclePoints: "臺北市環保局公告的飲料杯空杯回收點 1,392 處（178764，2026-11-26，每 3 個月更新），品牌 191 個。只有臺北市（2 筆來源地址縣市誤寫，座標在基隆）。這是飲料空杯回收，不是一般資源回收點。只顯示市話，手機號碼不收。",
  laborInsuranceOffices: "勞動部勞工保險局辦事處 24 處（6061，2026-06-25），含金門、馬祖。櫃台與電話服務時間照來源，不代表當日是否營業。",
  employmentServiceSites: "勞動部勞動力發展署就業服務據點 387 處（24562，115 年 10 月版）：來源 397 列，10 列無座標未上圖。341 處以門牌定位、44 處以同路段內插、2 處以 Google 地址查詢推估（popup 標示）。同一地址常有多個據點（分署、縣市勞工處等），共用同一座標不拆開，點開可看同址其他據點。",
  taxOffices: "國稅局五局 94 處與有開放名冊的 7 縣市地方稅務機關 66 處（臺北、新北、桃園、臺中、臺南、高雄、新竹縣），共 160 處。宜蘭、苗栗、彰化、南投、雲林、嘉義縣市、屏東、臺東、花蓮、澎湖、金門、連江、基隆、新竹市沒有地方稅務機關名冊（部分縣市地方稅由國稅局稽徵所代辦），地圖上沒有點不代表沒有稅務櫃臺。臺南設在地政事務所、區公所、監理站的 9 個稅務櫃臺不收。總處與分處同址者共用座標，不拆開；行動電話、電子信箱不收。",
  itaiwanHotspots: "國家發展委員會 iTaiwan 公共區域免費無線上網熱點 14,719 筆登記（來源 14,727 列，刪 8 列整列重複；座標全部有效）。一個點是一筆登記，不是一支 AP：同一場所常有多筆（相異座標 13,168 個），也不代表目前仍可連線——來源是 2025-11 版現況名單，沒有開設或停用日期。「場所別」是來源的 Administration 欄（其實不是行政機關）：其他約 46%、洽公場所 36%。拉遠畫密度熱區，放大後畫熱點。",
  npSpeciesSites: "內政部國家公園署國家公園及都會公園物種調查（111、112 年釋出）：1,451,504 筆紀錄合併為 144,228 個調查點位（同園區同座標一點），點開看紀錄數與物種數；「已調查到的位置」不等於物種分布範圍。座標不確定度與模糊處理依來源：2,304 點全部紀錄、17 點部分紀錄的座標經模糊處理，不可當精確位置。台灣範圍外 4,776 列（含台江黑面琵鷺遷徙軌跡與疑似誤值）未上圖。調查者與鑑定者姓名不收。",
  forestAlishanRail: "農業部林業及自然保育署林業及文資處的阿里山林業鐵路車站（22 站）加上阿里山林業鐵路車站 SHP（38128）中沒有車站代號的 5 個點位（奮起湖、阿里山、竹崎監工區，車庫園區，水山），共 27 點。里程與海拔補自 38128：沼平、對高岳、祝山為支線，里程自支線起點起算，不可與本線里程比較；第一分道與第二分道座標相同（來源如此）；水山的性質未查證。",
  mountainMobileImprovement: "數位發展部改善山區行動通訊站點：以前瞻計畫 109–112 年名單（148 點上圖）為主，併入 173234 清單中離 160533 任一點 1 公里以上的 9 點（該 9 點無業者與年度資訊）；2 點座標疑似有誤（落在臺灣海峽）未上圖。名稱含「N 站」者是沿線多個座標之一。光暈只是示意，來源沒有基地台位置與涵蓋半徑，不代表實測訊號範圍；覆蓋旗標空白是未知，不是無訊號。",
  ecoLabelHotels: "環境部環保標章旅館283 家上圖（來源 286 列：去除重複 1、座標疑誤 2 不上圖）。縣市鄉鎮依地址解析；核發與到期日補自另一份名冊（161312），8 家對不到而留空；到期日已過但來源仍列出者在彈窗註明。等級用同色相深淺表示，不是金屬色。",
  vehicleInspectionOffices: "交通部公路局監理所站名冊37 所站，來源只有地址：本機離線門牌定位 31 處（門牌 28、路段內插 3），另 3 處依 OpenStreetMap 同名地物補位（連江、澎湖、臺中市監理站）；金門監理站、彰化監理站、東勢監理分站找不到位置，未上圖。轄區面是依名冊的轄區文字把鄉鎮界組起來，汽車與機車監理各自全國 368 鄉鎮各歸一所站；汽車監理有 24 個鄉鎮（南投埔里等 4、雲林沿海 9 加北港、屏東恆春等 6、高雄新興前金苓雅鹽埕）來源沒寫，畫成灰色「來源未載明」，不推定。轄區顏色只用來區分相鄰所站，沒有其他意義。電話與傳真是機關總機。",
  fireworksSites: "內政部消防署公告的爆竹煙火製造及儲存場所名冊共 19 處，來源只有地址，以本機離線門牌定位：地圖上 10 處（門牌 7、路段內插 1、鄉鎮 2），另 9 處是沒有路名的鄉間地址，定位不到未上圖（新竹湖口、峨眉，苗栗造橋、苑裡，桃園新屋，雲林斗南，嘉義東石）。位置由地址推估，不是場所邊界。以個人姓名為名的 3 處不顯示名稱，地址與位置都只到鄉鎮（上圖 2 處）。",
  iOceanFishing: "海洋委員會海洋保育署 iOcean 海洋保育網的民眾垂釣回報，56,420 筆（2015–2026，2021 年以後占 98%）。公民回報，未經查核。拉遠時以 0.01° 格網彙總的回報筆數畫熱區，熱區不隨垂釣類型篩選；放大後畫每筆回報，依垂釣類型著色。座標落在 118–124°E、20–27°N 以外的 124 筆未上圖。回報沒有姓名或帳號等個資；同行人數欄品質不佳，不顯示。",
  iOceanSightings: "海洋委員會海洋保育署 iOcean 海洋保育網的民眾海洋生物目擊回報，2,135 筆（2017–2026）。公民回報，未經查核。類群是依物種名推定，不是官方分類。保育物種（對上海洋保育類野生動物名錄者、鯨豚、貝類與珊瑚）1,963 筆位置已粗化到小數 2 位（約 1 km），同一格多筆會重疊，放大後逐一點選。座標落在 118–124°E、20–27°N 以外的 19 筆未上圖。「臺灣白海豚」與「中華白海豚」照來源兩種寫法，不合併。",
  vegetationForestTypes: "農業部林業及自然保育署的兩份植被圖，用「資料集」切換：天然植群圖（2014 年調查，49,943 面，只涵蓋本島山區與丘陵約 162 萬公頃）依 6 大類著色；森林林型（57873，第四次森林資源調查，575,206 面，約 218 萬公頃）依 10 種林型著色，兩份資料同類別用同色。拉遠時是 100 m 格網化、去除小碎塊後依類別融合的概覽圖，邊界較粗略；放大後換成原始圖斑並可點選看植群型、林型、經營功能與面積（面積依幾何計算，不用來源欄位）。這是全覆蓋的土地覆蓋圖，不提供點位模式。林型「陰影」是航照判釋時被陰影遮住的 1 面。",
  traLevelCrossings: "國營臺灣鐵路公司在 data.gov.tw 公開的平交道清單。來源 801 處中 361 處沒有座標、也對不到 OpenStreetMap 同名平交道，沒有上圖（縱貫線 82、高雄港線 50、林口線 44 最多）；地圖上 440 處，其中 415 處用來源座標，25 處依同縣市 OpenStreetMap 同名平交道推定位置。清單可能仍列已廢除的平交道（臺中、高雄、屏東鐵路高架化或地下化路段），有 46 處離最近的 OpenStreetMap 平交道超過 200 m，疑為已廢除，未逐一查證。顏色依臺鐵的平交道分類。來源縣市欄的改制前名稱已改為今日縣市。",
  wraDisasterCctv: "經濟部水利署的防災影像攝影機 266 支：水情影像監視站 132 支與河川疏濬工區管制站 134 支。點開才載入即時影像，不預載。疏濬工區座標只到小數 2 位（121 支，約 1 km）或 1 位（13 支，約 10 km），位置為概略；同一工區多支攝影機共用一個位置（22 處），點開後可切換同工區的攝影機。疏濬攝影機是防盜採砂石的工區監控，畫面可能拍到車輛。",
  landslideEventCatalog: "農業部農村發展及水土保持署的事件型崩塌目錄：民國 93–114 年（2004–2025）各次颱風、豪雨、地震後以衛星影像判釋的崩塌地 43,779 處（22 個資料集；104 年 1 筆空幾何未上圖）。預設只顯示最新的 114 年，「年度」可多選；98 年（莫拉克颱風）11,707 處，一起開會主導全國畫面。依事件類型上色（同一處可同時屬颱風與豪雨，顏色依颱風、豪雨、地震、其他的順序取第一個），「事件類型」篩選是有任一勾選類型就顯示。小面多，預設畫點（拉遠熱區），可切成面（10 級起）；事件名稱與影像日期要放大切成面才看得到。和「年度全島崩塌地」不同：本層是事件後判釋，早期年度部分取自林務局全島判釋，兩層可能重疊。",
  pollutionControlZones: "環境部土壤及地下水污染管制區範圍：土壤 7,402 場址、地下水 401 場址，共 7,803 場址，含已解除列管的。預設只顯示列管中的 384 場址，「列管狀態」可勾已解除（灰色）。依列管類型上色：整治場址（較嚴重）深紅、控制場址橙、地下水受污染使用限制地區紫。多為單筆農地地號的小面，預設畫點，可切成面（8 級起）。彰化、桃園多為農地重金屬污染。102 個場址名稱含「?」是來源造字遺失，照原樣顯示。場址代碼與「污染場址」圖層相同，可互相對照；範圍以環境部公告為準。",
  tedsGridEmissions: "環境部臺灣排放量清冊 TEDS 13.0（排放年 2023）的推估排放量，不是監測值。網格模式顯示每平方公里每年排放公噸數（1 km 方格；拉遠到 9 級以下合成 5 km 方格），四種來源分開看：點源（工廠煙囪等）、線源（公路車輛）、面源（其他人為來源）、生物源（植物排放，只有 NMHC）。只收有排放的格。「點源工廠」模式是 15,996 家事業的年排放量（由 255,912 個排放口依管制編號合併，位置取排放口的中位位置），拉遠畫熱區、放大後畫點，點大小依所選污染物。非公路運輸與氨排放網格未收。",
  broadcastTransmitters: "國家通訊傳播委員會公告的 FM 廣播電臺 290 座、AM 廣播電臺 136 座與電波監測站 21 站。點是發射機位置；同一站址常有多座電臺共用（FM 245 址、AM 92 址），點會重疊，放大後逐一點選。1 座經度筆誤（102→120）已依地址修正。電臺類別（甲、乙、丙等）照來源原文；「海外電臺」是對海外播音的 AM 發射站。",
  landUseChangeMonitoring: "內政部國土管理署國土利用監測的衛星影像變異點 107–112 年共 143,891 處，是「疑似變異」，不是查報確認的違規。依變異類別上色（裸露地占 88%）；同一地點可能在不同年度各出現一次。拉遠時畫六角格（每格約 5 km²），顏色深淺是格內變異處數；六角格跟著類別篩選，只篩年度時改用分年數，兩者都篩時只照類別。放大後畫逐點與範圍面。107 年原為 TWD67，已轉換。",
  debrisFlowPotential: "水保署 115 年度土石流潛勢溪流 1,753 條，可切換溪流線、影響範圍（1,894 區，一溪可有多個溢流點）、集水區；三者都依風險等級上色。拉遠到 11 級以下另畫溪流中點，標示位置。涵蓋 17 縣市，新竹市、嘉義市、澎湖、金門、連江沒有潛勢溪流。影響範圍的保全住戶門牌清單不收。溪流編號年度會改編，對照舊警戒紀錄用舊編號（popup）。",
  landslideSensitiveZones: "地調所依地質法公告的山崩與地滑地質敏感區，本島 19 縣市、168,736 個範圍（2014–2016 年公告；臺南、嘉義、高雄為 2021–2022 年變更後版本）。澎湖、金門、連江沒有公告。範圍依過去的崩塌與地形劃設，代表開發前要先做地質調查，不是崩塌預測；個別土地以主管機關查詢為準。",
  slopelandSwcAct: "水保署公告的水土保持法山坡地範圍（115 年版），15 縣市合計約 192.7 萬公頃。不含六都（臺北、新北、桃園、臺中、臺南、高雄由市府自行公告）與澎湖縣（來源沒有）。來源檔沒有附座標系統，依 TWD97 處理並以金門、連江位置驗證。範圍以公告為準，僅供參考，不構成個別土地的法規判斷。",
  swcSpecialZones: "農業部農村發展及水土保持署公告的特定水土保持區 66 區（115 年度，合計約 13,454 公頃），分布 14 縣市。分類依計畫名稱；劃定依據是依水土保持法第 16 條各款推定（來源沒有代碼表）。公告面積與圖形面積約差 1.5%。範圍與管制以公告為準，僅供參考。",
  freewayHundredMeterStakes: "交通部高速公路局國道百公尺里程樁 10,082 支（KML 2019-11 版＋國 4 豐潭延伸段、國 2 甲 CSV），每 100 m 一支、不分方向，含國道 1–10 號、國 2 甲、國 3 甲、台 2 己、南港聯絡道。與「國道交通標誌」的里程牌（指 45，公里牌）是不同設施。拉遠時畫密度熱區，放大後畫樁位。高程有 122 支空白。",
  antivenomHospitals: "衛生福利部疾病管制署公告的抗蛇毒血清儲備醫療院所 191 家。四種血清：龜殼花及赤尾鮐 175 家、雨傘節及飯匙倩 162 家、百步蛇 66 家、鎖鏈蛇 25 家。儲備品項與數量會調整，以疾管署公告為準；被蛇咬傷請撥 119 或就近就醫。",
  postMailboxes: "中華郵政郵筒 6,024 筒（來源 6,033 筒，9 筒座標無效未上圖）。特色郵筒說明取自 52781（59 筒中 57 筒對到）。收信時間空白表示來源未載明，不代表不收信。",
  motorcycleInspectionStations: "環境部機車排氣定期檢驗站名冊 3,934 站，地圖上 3,893 站（99.0%）：3,305 站用來源經緯度；來源沒有座標的 629 站以本機離線地址比對補到 588 站（464 站門牌、124 站路段內插，點開可看），41 站無法定位未上圖。當日營業狀態不收；手機號碼不顯示。縣市到檢率見「機車定檢到檢率」統計。",
  indigenousTribes: "原民會部落位置點表（2022-07）× 現行核定部落（2026-09）；灰點＝不在現行核定名單。另有 13 個現行核定部落沒有點位，未上圖。",
  indigenousIsolationRisk: "點是地區代表中心點，不是範圍；3 筆來源無座標，以村里代表點代替。",
  agriRuralCommunityVillages: "農村社區分類以村里為單位（農業部農村發展及水土保持署）；放大後顯示。",
  indigenousRegions: "原民會公告的 55 個原住民族地區（鄉鎮市區）。範圍套內政部鄉鎮界（簡化約 40 公尺），不是地籍或法定邊界判定；來源沒有山地／平地別。",
  indigenousLanguageDialects: "原民會族語方言分布參考表（2023-07）：16 族 42 方言、59 個鄉鎮。來源到村里，這裡併成鄉鎮面，村里名單在彈窗；同一鄉鎮有兩族以上方言時塗灰色。是語言推廣用的參考表，不是使用人口調查。",
  hakkaCulturalZones: "客委會公告的 70 個客家文化重點發展區（客家人口比率達三分之一以上的鄉鎮市區），依客語腔調分色；客家人口比率在彈窗。範圍套內政部鄉鎮界。",
  provincialRoadSigns: "交通部公路局省道標誌清查；放大後顯示點位，較低縮放以熱區顯示。調查日期逐筆不同，非即時現況。",
  provincialRoadMileposts: "放大後顯示。調查日期逐筆不同。",
  freewayTrafficSigns: "交通部高速公路局交通標誌；放大後顯示。約 1／4 標誌來源未給代碼名稱（灰點）。",
  freewayInterchanges: "交通部高速公路局國道交流道（207 處）。",
  freewayEcoSensitive: "敏感等級為來源分級，來源未說明數字大小的方向，只用同色深淺區分。",
  provincialRoadMonitored: "省道防救災監控路段；只顯示一般門檻文字，即時封路狀態不在本層。放大後顯示。",
  provincialRoadEmergencyBays: "省道緊急避車彎（112–113 年清單）；淡紫＝只出現在舊年度清單。",
  floodDisasterPointsNcdr: "國家災害防救科技中心淹水災點，只到「年」；2023 年覆蓋不足，筆數是通報列數，不等於淹水次數。",
  taipeiWaterloggingHistory: "臺北市歷年積水範圍；深度單位來源未標，依值域推定為公分。",
  swcbDisasterPhotoPoints: "水保署土砂災害照片拍攝點（34,419 張）；只放照片連結，不嵌入影像。低縮放以熱區顯示。",
  cetaceanStrandings: "鯨豚擱淺事件；83 筆無座標未上圖。橘點＝座標與通報縣市不一致（疑誤，未修正）。",
  seaTurtleStrandings: "海龜擱淺事件；543 筆（約 24%）無座標未上圖。橘點＝座標與通報縣市不一致（疑誤，未修正）。",
  beachWaterQuality: "海水浴場水質，只在游泳季採樣；顏色是最近一次採樣等級。",
  marineMicroplastics: "海洋微塑膠調查站（2021–2023）；顏色是表層平均總濃度。站位是各航次座標平均。",
  marinePollutionIncidents: "海洋污染事件（2003 起）；62 筆無座標（含 2 筆來源為 (0,0)）未上圖；60 筆座標在臺灣周邊範圍外，照來源畫出。",
  namrEdnaSurveySites: "國家海洋研究院環境 DNA 調查站位（度分秒換算）。",
  placeNames: "內政部臺灣地區地名資料：同一實體只畫一點，精度 >1.2 km 的 105 點不上圖；依類別分級顯示（自然地物先出現，村里與聚落、地標要再放大）。",
  triangulationPoints: "內政部三角點（TWD67 度分秒換算 WGS84，約 ±10 m）。",
  wraFloodgatesCentral: "1999–2000 年測量成果，非現況，沒有啟閉狀態。",
  wraCentralDrainage: "中央管區域排水設施範圍（33 條）。",
  iowStructureMonitoring: "水利署 IoT 堤防與閘門結構安全監測站（站點基底，非即時數值）。",
  wraDredgingPoints: "河川疏濬工程點位；多數座標只到小數 2 位（約 ±1 km），點開看精度。數量單位來源未註明。",
  wraEcologySurveySites: "水利署河川生態調查站（1995–2019）；顏色是物種數。",
  natureReserves: "全國自然保留區（含陸域，不限海域）；日期為法定公告日，不是資料新鮮度。僅供參考，不構成法規適用判斷。",
  wildlifeProtectedAreas: "全國野生動物保護區（含陸域，不限海域）；同名多面為不同分區。僅供參考，不構成法規適用判斷。",
  openFishingLocations: "海洋保育署公布的開放捕魚點位；點位不是範圍，不代表可進入或安全。僅供參考，不構成法規適用判斷。",
  coastalAreaExtents: "海岸地區範圍；7 筆來源面積不到 1 m² 的退化面（金門）未上圖，小島礁放大後才出現。僅供參考，不構成法規適用判斷。",
  marineWildlifeAreas: "海保署公布的 6 個海域野生動物範圍：中華白海豚重要棲息環境與貓嶼、望安、棉花嶼花瓶嶼、觀新藻礁、馬祖燕鷗 5 個野生動物保護區；兩者是不同法定類別，分色顯示。這 5 個保護區不在「野生動物保護區」圖層（只含林保署 16 區）。僅供參考，不構成法規適用判斷。",
  exclusiveFisheryRightAreas: "各區漁會的專用漁業權水域 19 面（來源標現存 11、屆期 8）；與「定置漁業權區」（定置網許可，65 面）是不同的漁業權類別，分開成層。「現存／屆期」是來源圖資的標記，標記日期不明，不代表今天的權利狀態。僅供參考，不構成法規適用判斷。",
  toxicChemicalFacilities: "環境部毒性及關注化學物質運作場所 7,045 個地址點（6,744 個管制編號；同一編號有多個地址時各畫一點；資料整理 2026-07-12）。97% 由地址定位，點開看精度；179 個地址無法定位未上圖。點開可查運作的化學物質與許可（依管制編號查環境部毒化物運作資料）。列管只代表有運作許可，不代表外洩、污染或風險等級。",
  majorOccupationalAccidents: "勞動部職安署重大職業災害公開網 2018-01～2026-04：事件 2,480 起，只有 1,238 起（49.9%）能由地址定位上圖，地圖上的點約只有一半，不可當成全部事件或拿來比各地多寡。自然人雇主的姓名與地址不顯示。",
  renewablePermitsNational: "經濟部能源署太陽光電電業施工許可（申請年度民國 108–113）：一點是案場的一筆土地地號（8,038／8,195 筆有地號代表點，共 419 座案場）。點位是地號查詢的代表點，不是案場範圍；容量是整座案場的值，同案場每個點重複，不可逐點加總。類型是依電廠名稱關鍵字與容量密度推估，非官方分類。臺北市的屋頂型設置見「北市再生能源許可」。",
  solarDetected: "目前有彰化縣、雲林縣、嘉義縣、嘉義市、臺南市、高雄市、屏東縣。用衛星特徵訓練的模型找出 0.3 公頃以上、2025 年初已存在的光電，共 2,239 處約 4,224 公頃，不是官方統計，會有漏抓與誤認。主要收地面、水面和農業設施，大型工廠、倉庫的屋頂大多沒收，工業多的縣市（例如高雄）數字會偏低，不適合拿來比較縣市。邊界是 10 公尺格子描出來的約略範圍。類型是看航照逐處標的，屋頂、棚架含廠房、畜舍、溫室與停車棚。",
  water1944Taipei: "由 1944 美軍兩萬五千分之一地形圖依顏色抽取的水域面，只涵蓋臺北盆地；細水路未收錄，位置可能偏移 5–15 m。每個面依今日河川面（外擴 50 m）切開：落在範圍內的部分算「今日仍是河道」，範圍外的部分算「今日已非河道」（含舊河道、埤塘、水田積水等，未逐一判讀）；切後小於 500 m² 的碎片不畫。",
  importantWetlandZones: "內政部國家公園署重要濕地保育利用計畫功能分區 578 面（功能分區圖）。只有已公告保育利用計畫的 48 處重要濕地有功能分區，其餘重要濕地範圍沒有分區圖；計畫公告日 2017–2026，各濕地不同。分區細項名稱（例：其他分區(水資源涵養區)）在彈窗。面積由圖形計算。開發限制以公告計畫為準，僅供參考，不構成法規適用判斷。",
  importantWetlands: "內政部國家公園署公告的重要濕地範圍 89 處（範圍圖，含國際級 2、國家級 68、地方級 17、暫定地方級 2）。範圍不等於保育利用計畫的功能分區；開發限制以公告計畫為準。僅供參考，不構成法規適用判斷。",
  waterRecreationRestrictedAreas: "交通部觀光署各國家風景區管理處公告的禁止或限制水域遊憩活動區域（21 則公告、33 區）。範圍是依公告頂點座標連線的示意：部分頂點順序無法成面時改畫外框，兩點的公告畫成界線；以公告附圖為準。1 則（澎湖嵵裡沙灘）座標無法對到地名，未上圖。只含國家風景區，縣市政府公告的區域不在內。",
  batterySwapStations: "台灣中油提供電動機車換電服務的加油站 400 站＋台電出租作電動機車電池交換站使用的土地 12 筆（用途寫「換電站或充電站」，不保證是營運中的換電站）。業者自建的換電站（多數換電站）不是政府開放資料，不在本層。",
  marineEcologicalMonitoringSites: "國家海洋研究院「全海域生態系調查點位」54 個站位清單；是站位清單，不是監測結果，也不是即時監測或目前生態狀況；沒有點不代表沒有資料。",
  artificialReefCenters: "中心位置，非範圍：依公告座標文字解析的人工魚礁禁漁區中心點，範圍規則見彈窗文字；部分點是所列頂點平均（非官方中心）。僅供參考，不構成法規適用判斷。",
  protectedReefCenters: "中心位置，非範圍：依公告座標文字解析的保護礁禁漁區中心點（多為 A、B 兩點連線中點）；1 筆來源僅有地名描述，未上圖。僅供參考，不構成法規適用判斷。",
  setNetFishingAreas: "定置漁業權區，來源座標系統已轉為經緯度；不代表現行許可、可否進入或航行安全。僅供參考，不構成法規適用判斷。",
  landSubsidenceStations: "涵蓋期：GNSS 2011-01～2025-12、磁環 1995-07～2026-03、深層樁 2016-05～2025-04。單站量測不代表整個地區；三類量測方式不同，數值不可互比。點開看趨勢。",
  landSubsidenceCumulative: "累積下陷量等值線（mm），負值＝下陷；預設各縣市最新期，可切期別。低縮放（< 9 級）少數短線不顯示。",
  landSubsidenceRate: "平均下陷速率等值線（cm/年），負值＝下陷；預設各縣市最新期，可切期別。缺期：2015–2017 全台圖（只有 SHP 未取得）、2018–2019 全台圖上游無值。",
  seawallZones: "一般性海堤區域；管理單位已統一為「第N河川分署」。放大後顯示。",
  cultureCoinVenues: "可使用文化幣的藝文店家與場館 4,264 處；342 處來源座標為 (0,0)，依地址回補位置。不含街頭藝人（登記人數見「統計」分頁「文化與藝文」的街頭藝人登記人數）。",
  twcServiceOffices: "台灣自來水公司總管理處、區管理處、營運所、服務所、給水廠等 137 個單位的地址點。16 個單位與其他單位同址，點會疊在一起。「給水廠／淨水場」是辦公處所，淨水設施本身見「台水淨水設施」。",
  twcWaterFacilities: "台水淨水場、水井、海水淡化廠等 486 處（1 筆來源缺座標未上圖）。其中 19 列就是台水「大型淨水場」名單的 17 座（設計出水 >20 萬 CMD；鳳山淨水場一期、二期分兩列同一點），已依名稱連結並附設計出水量，不是另外的設施；「水利設施」（OSM）圖層也可能畫到同一座淨水場。12 列名稱有上游編碼缺字（?）。",
  taisugarSugarMills: "台糖各糖廠據點 14 處；南靖糖廠來源座標與地址縣市不符，改用地址定位。只是據點，不是台糖土地範圍（台糖可供出租與標租土地統計見「統計」分頁「住宅與不動產」）。",
  statePropertyTenderListings: "國有財產署公告待標售（未標脫）的國有土地 759 筆、房地 188 筆（8 筆無法定位未上圖）。土地點是地號宗地中心、房地點是門牌定位，點開看定位精度；7 筆落點鄉鎮與標示不一致。公告現值是每平方公尺單價，不是標售底價。",
  atmSitesFisc: "財金公司名冊的 ATM 裝設點 27,412 處（22 處無法定位未上圖）。一點是一個裝設地點，不是一台機器：同一地點可能有多台；財金公司 115 年 9 月跨行 ATM 共 33,712 台。座標來源混合（數位發展部、中華郵政、地址定位、Google），點開看定位精度；222 處只到約略位置；865 處名冊標「不對外開放」。輪椅、語音旗標是名冊自報。低縮放（< 10 級）以熱區顯示。",
  financialBranchesFisc: "財金公司名冊的金融總分支機構 4,989 處（1 處無法定位未上圖），含本國／外國／陸商銀行、信用合作社、農漁會信用部、郵局儲匯單位與票券公司。座標來源混合，點開看定位精度；160 處只到約略位置。名冊只含 2 個中華郵政儲匯單位，各地郵局不在內（郵局見「郵局」圖層）。",
  securitiesFuturesInstitutions: "證券商分公司 817、期貨商總公司 39 與分公司 90、投信 36、投顧 89，共 1,071 處（33 處名冊未列營業地址〔自營部門、免設營業廳等〕未上圖）。是名冊上的營業據點，不是營業員或開戶數；證券商兼營期貨的據點在證券與期貨名冊各列一次，同址點會重疊；不含證券商總公司。座標部分沿用同址 ATM／金融機構分支（G10），部分為地址定位，點開看定位精度；8 處只到約略位置。",
  insuranceInstitutions: "保險公司總分公司 392 處（人壽 233、產物 156、再保 3）與保險代理人公司 263 家（含銀行兼營 31），共 655 處。不含保險通訊處（約 3,358 個，無地址開放資料）與業務員；保代地址為公司登記或聯絡地址，銀行兼營保代為銀行總行地址。座標部分沿用同址 ATM／金融機構分支（G10），部分為地址定位，點開看定位精度；5 處只到約略位置。",
  postOfficeFxCounters: "中華郵政可買賣外幣現鈔及旅行支票的郵局 290 局。這不是外幣收兌處：央行委託臺灣銀行核准的外幣收兌處（飯店、商店等）名單未公開，本層只有郵局；銀行、信合社、農漁會的外幣現鈔據點也沒有公開逐點名冊，不在本層。央行統計（115/09/30）郵局 288 家，與本層差 2，兩邊日期不同，原因未查證。座標取自中華郵政全國營業據點（同電腦局號）。",
  tourServiceSites: "觀光署旅遊服務站點 797 處（借問站、旅遊服務中心、遊客中心），2026-10-31 下載。類別名稱依站名歸納（官方代碼表未取得），「國家風景區遊客中心」類另含 5 間店家借問站。與 OSM「遊客中心」層並列、不取代。",
  tourVisitorStats: "觀光署主要觀光遊憩據點遊客人數（2012–2024 月別）：2024 年 368 個據點中，名稱配得到景點點位的 270 個上圖，98 個配不到未上圖。顏色是 2024 全年人次；名稱比對方式非完全相同者可能配錯，彈窗會標示。人次是各據點自行統計，計算方式不一，不宜跨據點直接比較。",
  culturalHealthStations: "原住民族文化健康站 525 站（通訊錄 2025-07-22）。實心點 191 站依地址定位；空心圈是只定位到鄉鎮的 334 站，同鄉鎮併成鄉鎮中心一圈、圈內數字＝站數，不是實際站址，不可用來量距離。不含電話。",
} as const satisfies Record<AtlasLayerKey, string>;
