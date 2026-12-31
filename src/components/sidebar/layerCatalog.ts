// ══════════════════════════════════════════════════════════════════
//  Layer Catalog — Sidebar 圖層目錄「單一真實來源」
// ══════════════════════════════════════════════════════════════════
//
// LayerSidebar（手機版）與 IconRailSidebar（桌機版）共用此檔。
//
// 結構（2026-07 現況，PR #72 後）：
// - 32 主題（Theme） → 多子群（SubGroup） → 多 Layer
// - SECTIONS 為 derived flat list，每筆 SectionDef = 一個 SubGroup，
//   title 格式：`主題中文 English · 子群中文`，視覺上連續行構成主題分組。
//   下一階段 sidebar 升級後可直接消費 THEMES。
//
// 規則：
// - LAYER_COLORS：型別強制 Record<keyof LayerVisibility, string>，
//   缺 key 會 tsc 報錯 → 新增 layer 必補色。
// - THEMES：新 SSOT；新增 layer 把 key 放進對應 theme.groups[].layers。
// - 命名格式：一般圖層用 `中文 English`；日本 tab 內圖層用 `中文 日本語`。
// - 預設開關由 useLayerVisibility 控制；動態 RPC 原則上預設關閉。
//
// 排序原則：
// 1. BASE 頂置（不算主題、純底圖）
// 2. 主題順序沿七段敘事帶推進：
//    基準/脈動 → 人與城市 → 公共服務 → 安全緊急 → 環境資源 → 產業 → 情報
// 3. 每主題內子群順序：點位 → 線/面 → 即時 → 分析

import type { LayerVisibility, TransportType } from "../../types";
import { getMedicalStatisticsGroup } from "../../data/medicalStatisticsGroups";
import { MARINE_STATISTICS_THEME_TITLE, TW_STATISTICS_THEME_TITLES, twStatisticsCatalogThemeSpecs, twStatisticsTabThemeSpecs, type StatisticsThemeSpec } from "../../data/statisticsTabThemes";
import { ADDICTION_STATISTICS_TAB_THEME_TITLE } from "../../data/addictionStatisticsRecipes";
import { LANDSLIDE_STATISTICS_TAB_THEME_TITLE } from "../../data/landslideStatisticsRecipes";
import { GB_STATISTICS_DATA_THEME_TITLES, GB_STATISTICS_TAB_THEME_TITLES, KR_STATISTICS_DATA_THEME_TITLES, KR_STATISTICS_TAB_THEME_TITLES, CA_STATISTICS_DATA_THEME_TITLES, CA_STATISTICS_TAB_THEME_TITLES, IE_STATISTICS_DATA_THEME_TITLES, IE_STATISTICS_TAB_THEME_TITLES, atlasDataThemeGroups, atlasTabThemeGroups } from "../../data/atlasStatisticsRecipes";

// ── Color Config ──

import {
  LAYER_MANIFEST, composeLayerLabel,
  type ManifestKey, type LayerManifestEntry, type LayerName, type LayerCountry,
} from "../../data/layerManifest";
import { layerColorTable, layerGatedKeys } from "../../data/layerLookup";
import { layerIndexRow } from "../../data/layerIndex";

/**
 * 手寫色票殘量 —— **AR-22 Phase 2 完成後為空**（348/348 全部由 layerManifest 派生）。
 *
 * 型別 `Omit<Record<全集>, ManifestKey>` 的 tsc 雙向護欄維持不變：
 *   - 漏掉任一「還沒搬」的 key → TS2739 缺屬性
 *   - 已搬進 manifest 的 key 還留在這裡 → excess property 報錯
 * `ManifestKey` 現在涵蓋全部 348 key，`Omit<…>` 因此退化成 `{}` ——
 * 空物件字面**仍然合法**（實測 tsc 0 error），護欄語意也還在：
 * 從 manifest 刪掉任何 key 會立刻讓下方 LAYER_COLORS 的 Record 缺屬性而報錯。
 *
 * ⚠️ 保留本表而非直接刪掉，是為了 Phase 3-4：新 key 若一時無法進 manifest
 * （例如 section 尚未決定），這裡是唯一的合法暫放處。
 *
 * ⚠️ **唯一沒有機械護欄的漏法**（批 1 起記在案，Phase 3 仍適用）：
 * 若這裡放的是 `...SOME_LAYER_COLORS` 這種 spread，**不觸發 excess property check**
 * —— 搬走 key 後忘了刪 spread 會 tsc 綠、黃金快照綠、契約測試綠，
 * 但登記沒真搬走，留下「改 manifest 畫面沒反應」的暗雷。
 * 驗證只能靠 `grep -nE '^\s*\.\.\.'` 限行首（說明註解裡也會出現該字串）。
 * 目前本表無 spread。
 *
 * 各主題的色票判準（哪個常數該引用、哪些只是撞色）逐批記在
 * docs/features/layer-manifest/changelog.md，不在此重複。
 */
const HANDWRITTEN_LAYER_COLORS: Omit<Record<keyof LayerVisibility, string>, ManifestKey> = {
  // （空 —— Phase 2 全數搬完）
};

/**
 * 色票全集 —— 手寫殘量 + manifest 派生。
 * 型別維持 `Record<keyof LayerVisibility, string>`（tsc 護欄不因引入 manifest 而弱化）。
 */
export const LAYER_COLORS: Record<keyof LayerVisibility, string> = {
  ...HANDWRITTEN_LAYER_COLORS,
  ...layerColorTable(),
};

// ── Transport Labels ──

/**
 * 運具 6 層的顯示文字 —— **值自 P3-3 起直讀 manifest，字串字面已消滅**。
 *
 * 收編前這 6 個值與 manifest 的 `label` 逐字重複（`rail` 自 Phase 1 試點起、
 * 其餘 5 個自批 8 起），改一邊忘另一邊 sidebar 文字就靜默分岔。
 * 動手前機械比對過 6/6 一位元相同（見 P3-3 changelog）。
 *
 * ⚠️ **只收編值、不改 key 空間**：兩個 sidebar 用 `key in TRANSPORT_LABELS`
 * 當**集合測試**（`isTransport`），key 空間是 `TransportType` 而非
 * `keyof LayerVisibility` —— 硬套 `Omit<…, ManifestKey>` 會把型別意義弄壞，
 * 也會讓那個集合測試多出 340 個成員。這張表因此不是「第五張待派生的手寫表」，
 * 而是 `TransportType → manifest` 的**最小 keyed 對照**。
 *
 * 兩道 tsc 護欄（不需要額外測試）：
 * - 漏掉任一 `TransportType` → `Record<TransportType, string>` 缺屬性（TS2739）
 * - 某 key 從 THEMES 掉出去、退化成沒有 `label` 的 orphan entry → 該行立刻紅
 */
export const TRANSPORT_LABELS: Record<TransportType, string> = {
  flights: LAYER_MANIFEST.flights.label,
  ships: LAYER_MANIFEST.ships.label,
  rail: LAYER_MANIFEST.rail.label,
  busLive: LAYER_MANIFEST.busLive.label,
  busIntercityLive: LAYER_MANIFEST.busIntercityLive.label,
  touristShuttleLive: LAYER_MANIFEST.touristShuttleLive.label,
};

// ── Type Defs ──

export interface LayerDef {
  key: keyof LayerVisibility;
  /** 結構化名稱（P2）：面板列讀這個，同一行顯示中文＋外文小字＋來源標籤 */
  name: LayerName;
  /** 由 `name` 組出的整串名稱：搜尋、無障礙名稱、Agent 等只要一個字串的地方用 */
  label: string;
  expandable?: boolean;
  /**
   * owner-only 私人圖層：非 owner 帳號顯示鎖頭、禁 toggle。
   * runtime SSOT 為下方 GATED_LAYERS（兩個 sidebar + App toggle gate 共用）。
   */
  gated?: boolean;
  /**
   * 群組變體（圖層面板統一 C 段）：一列對應多個 key 的統計群組（醫療、住宅、土地…）。
   * 面板只在 `lead` 成員的位置畫一列群組列；切換成員走展開區的共用「指標／口徑」連動選單
   * （`${key}Variant`，`state/statisticsLinkedSelect.ts`），不再是列外的手寫 select。
   */
  variant?: { group: string; lead: boolean };
}

export interface SubGroupDef {
  /** 子群顯示名（中文） */
  title: string;
  layers: LayerDef[];
}

export interface ThemeDef {
  /**
   * 主題識別字串（台灣 `中文 English`、日本／法國為台灣主題中文短名）。只在同一 `country` 內唯一：
   * 主題的身分是 (country, title)，不同國家可以同名（例：日本「交通」與之後英國「交通」）。
   * 畫面不直接顯示這串，顯示名稱查 `themeName(theme)`。
   */
  title: string;
  /** 主題屬於哪個國家主體（或世界、模擬）。與 `THEME_SCOPE[country]` 一致（layerConsistency 測試擋漏）。 */
  country: ThemeScope;
  /** 預設是否摺疊 */
  defaultCollapsed?: boolean;
  groups: SubGroupDef[];
}

/** 只帶身分的主題參照（查顯示名稱、大分類用；`ThemeDef` 本身也符合）。 */
export type ThemeRef = Pick<ThemeDef, "country" | "title">;

/** 主題身分的單一字串（React key、摺疊狀態等需要一個字串鍵的地方）。 */
export function themeKey(theme: ThemeRef): string {
  return `${theme.country}:${theme.title}`;
}

/** 尚未標國家的主題（台灣統計兩套目錄先組好，再由 `taiwanThemes` 一次補上 country）。 */
type CatalogTheme = Omit<ThemeDef, "country">;

/** 台灣統計目錄（`TW_STATISTICS_CATALOG_THEMES`／`STATISTICS_TAB_THEMES`）都屬台灣。 */
function taiwanThemes(themes: readonly CatalogTheme[]): ThemeDef[] {
  return themes.map((theme) => ({ ...theme, country: "TW" }));
}

// 舊型別保留 — 用於 SECTIONS derived flat 結構（兩個 sidebar 元件目前消費此型）
export interface SectionDef {
  title: string;
  layers: LayerDef[];
}

/**
 * 從 layerManifest 取出一筆 LayerDef（AR-22 雙軌過渡）。
 *
 * ⚠️ 用法是**就地替換**：把原本 `{ key: "cctv", label: "…", expandable: true }`
 * 這一行換成 `fromManifest("cctv")`，**位置不動**。THEMES 是有序巢狀結構，
 * 順序就是 UI 顯示順序 —— 若改成「派生的 append 在最後」，圖層會整批換位置，
 * 黃金快照的 themes/sidebarSections section 立刻紅。
 *
 * 選填欄位用條件展開而非 `gated: m.gated`：後者會產生一個值為
 * undefined 的**存在的 key**，跟「這個 key 不存在」在序列化/比對上是兩回事。
 */
function fromManifest(key: ManifestKey): LayerDef {
  // 顯式標成 LayerManifestEntry：LAYER_MANIFEST 走 `satisfies`，逐筆型別只含
  // 該筆真的寫了的欄位 —— 直接讀 m.gated 會被 TS 判成不存在。這裡要的是
  // 「介面上宣告過的選填欄位」語意，widen 到介面才對。
  // B1 P5a：國家包的圖層（manifest 還沒有、索引有）讀索引 —— 國家包延後載入，模組載入時 manifest 沒有這筆。
  // 欄位口徑與 manifest 相同（name／label／expandable；manifest 沒有任何 entry 寫 gated 欄位，索引的 gated 來自 OWNER_ONLY，不在這裡用）。
  const row = (LAYER_MANIFEST as Partial<Record<string, LayerManifestEntry>>)[key] ? undefined : layerIndexRow(key);
  if (row) {
    const def: LayerDef = { key, name: row.name, label: composeLayerLabel(row.name) };
    if (row.expandable !== undefined) def.expandable = row.expandable;
    return def;
  }
  const m: LayerManifestEntry = LAYER_MANIFEST[key];
  // orphan（section: null）沒有 LayerDef 可派生 —— 連 label 都不存在（型別是 never）。
  // 走到這裡代表有人把 orphan key 寫進了 THEMES，那是接線錯誤不是資料錯誤，
  // 早炸勝過渲染出一顆沒有文字的 toggle。同時也把 union 收斂成 themed 變體。
  if (m.section === null) {
    throw new Error(`[layerManifest] ${key} 是 orphan（不在 THEMES），不該被 fromManifest 引用`);
  }
  const def: LayerDef = { key: m.key, name: m.name, label: m.label };
  if (m.expandable !== undefined) def.expandable = m.expandable;
  if (m.gated !== undefined) def.gated = m.gated;
  return def;
}

/** Japan research / unreleased pilot layers exist in local DEV only. */
const IS_PRODUCTION = import.meta.env?.PROD ?? true;
function localResearchGroup(title: string, keys: ManifestKey[]): SubGroupDef[] {
  return IS_PRODUCTION
    ? []
    : [{ title, layers: keys.map((key) => fromManifest(key)) }];
}

// ── THEMES（新 SSOT）──

/**
 * 世界 rail tab 只放語意明確的全球主題；不再用泛稱「世界 World」包住事件與環境。
 * 桌機主 Layers panel 用 WORLD_TAB_THEME_TITLES 把這些主題濾掉，世界 tab 依大分類排序顯示。
 */
export const GLOBAL_SITUATION_THEME_TITLE = "全球情勢 Global Situation";
export const GLOBAL_ENVIRONMENT_THEME_TITLE = "全球環境 Global Environment";
export const COMMUNICATIONS_THEME_TITLE = "全球通訊 Global Communications";
/** 台灣「通訊」主題（Ookla 台灣細格）。title 只需在國家內唯一；台灣沿用 `中文 English` 格式。 */
export const TAIWAN_TELECOM_THEME_TITLE = "通訊 Telecom";
/** 法國「通訊」主題（ANFR）。照日本主題做法用中文短名。 */
export const FRANCE_TELECOM_THEME_TITLE = "通訊";

/** 主題屬於哪個國家主體（或世界、模擬）。見 `THEME_SCOPE`。 */
export type ThemeScope = LayerCountry;

/**
 * 國家主體 → 主題 title 登記（議題 1「國家主體化」，2026-10-28；2026-10-29 改成以國家分組）。
 * 每個主題都要登記，且與 `ThemeDef.country` 一致（layerConsistency 測試擋漏）。
 * 用主題而非 layer key 前綴判斷，因為日本主題有大量 `jma*` 等非 `jp` 前綴的圖層。
 * 主題身分是 (country, title)：title 只需在同一國家內唯一，不同國家可同名。
 * 陣列順序有意義：同一 scope 內的先後＝世界、日本、法國面板在同一大分類內的順序（`scopeThemes`）。
 * 新增國家：`CountryCode` 加碼後這裡、`THEME_NAMES`、`THEME_MACRO_GROUPS` 都會因缺鍵報 tsc 錯。
 */
export const THEME_SCOPE: Readonly<Record<ThemeScope, readonly string[]>> = {
  TW: [
    // 台灣：一般主題
    "底圖 Base Map",
    "歷史底圖 Historical Basemaps",
    "交通 Move",
    "原民與農村 Indigenous & Rural",
    "人口社經 People",
    "都市分析 Urban Analysis",
    "房地產 Real Estate",
    "工商登記 Business Registry",
    "基礎建設 Infrastructure",
    "教育 Education",
    "社福長照 Welfare",
    "運動休閒 Sports & Leisure",
    "文化 Culture",
    "宗教 Religion",
    "殯葬 Funeral",
    "觀光 Tourism",
    "醫療 Medical",
    "消防 Fire & Rescue",
    "災害 Hazard",
    "民防避難 Civil Defense",
    "執法治安 Law & Order",
    "能源 Energy",
    "廢棄物 Waste",
    "環境氣候 Environment",
    "海洋 Marine",
    "水資源 Water",
    "農業 Agriculture",
    "動物福利 Animal Welfare",
    "林業 Forestry",
    "自然保育 Conservation",
    "太空 Space",
    "情勢 Situation",
    "政治 Politics",
    TAIWAN_TELECOM_THEME_TITLE,
    // 台灣：統計主題（統計面在統計入口，其餘設施仍在台灣入口；與統計入口同一套分類，正本在 data/statisticsTabThemes.ts）
    ...TW_STATISTICS_THEME_TITLES,
  ],
  JP: [
    // 日本（2026-10-26 改用台灣主題系統：title＝台灣主題中文短名，與台灣主題是不同字串）
    "底圖",
    "交通",
    "人口社經",
    "基礎建設",
    "教育",
    "社福長照",
    "宗教",
    "觀光",
    "運動休閒",
    "醫療",
    "災害",
    "執法治安",
    "環境氣候",
    "海洋",
    "水資源",
    "林業",
  ],
  FR: [
    // 法國（2026-10-28 通訊；2026-12-05 第 0–6 波，title 沿用台灣主題中文短名，比照盧森堡）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "災害",
    "水資源",
    "自然保育",
    "教育",
    "醫療",
    "執法治安",
    "文化",
    "殯葬",
    "社福長照",
    FRANCE_TELECOM_THEME_TITLE,
  ],
  KR: [
    // 南韓（2026-10-31 南韓第 0 波；title 沿用台灣主題中文短名，比照英國、日本）
    "底圖",
    // 第 3–5 波：災害（海岸型態）、海洋、水資源、交通、環境氣候（行道樹）、林業
    "災害",
    "海洋",
    "水資源",
    "環境氣候",
    "林業",
    // 第 1 波（國土基礎）：交通、能源
    "交通",
    "能源",
    // 第 6 波：人口網格（GHSL）、都市公園＋綜合體育設施、墓地（OSM）
    "人口社經",
    "運動休閒",
    "殯葬",
    // 第 7 波：教育（學校、小學通學區）、醫療、消防、執法治安（派出所）；民防避難設施比照日本併入「災害 › 避難設施」
    "教育",
    "醫療",
    "消防",
    "執法治安",
    // 第 8 波：文化（圖書館、博物館美術館、公演）、觀光（國家遺產、文化祭、住宿）、基礎建設（安心宅配櫃）、社福長照（敬老堂），比照台灣與英國、愛爾蘭第 8 波
    "文化",
    "觀光",
    "基礎建設",
    "社福長照",
    // 第 9 波：工商登記（產業園區）、廢棄物（舊衣回收箱），比照台灣與愛爾蘭；噪音測點併入既有「環境氣候」
    "工商登記",
    "廢棄物",
    // 第 10 波：動物福利（動物醫院）、宗教（傳統寺剎）、農業（屠宰場），比照台灣同名主題
    "動物福利",
    "宗教",
    "農業",
    // 南韓統計（完整目錄；統計分頁另有「人口／社經／公共安全」，見 KR_STATISTICS_TAB_THEMES）
    ...KR_STATISTICS_DATA_THEME_TITLES,
  ],
  CA: [
    // 加拿大（2026-11-04 第 0＋1 波；第 2 波加「原民與農村」；title 沿用台灣主題中文短名，比照南韓、英國）
    "底圖",
    "交通",
    "原民與農村",
    "能源",
    "人口社經",
    // 第 3 波：環境氣候、災害
    "環境氣候",
    "災害",
    // 第 3–8 波（2026-11-17，analytics #402）
    "水資源",
    "自然保育",
    "林業",
    "海洋",
    "教育",
    "醫療",
    "運動休閒",
    "文化",
    "觀光",
    "執法治安",
    "基礎建設",
    "工商登記",
    "農業",
    // 加拿大統計（完整目錄；統計分頁另有「人口／社經」，見 CA_STATISTICS_TAB_THEMES）
    ...CA_STATISTICS_DATA_THEME_TITLES,
  ],
  IE: [
    // 愛爾蘭（2026-11-07 第 0 波：底圖／行政邊界；第 1 波：地名、海床、Gaeltacht、運動綠地、墓地；title 沿用台灣主題中文短名，比照加拿大、南韓）
    "底圖",
    "原民與農村",
    "運動休閒",
    "殯葬",
    // 第 2 波：商業房產估值、國有登記土地（比照台灣「房地產 Real Estate」）
    "房地產",
    // 第 3a 波：水資源（測站、水體、排水）、災害（河川淹水、海岸侵蝕），比照英國第 3 波
    "水資源",
    "災害",
    // 第 3b 波：海洋（浴場、調查站網、受保護海域、離岸能源），比照英國「海洋」
    "海洋",
    // 第 4 波：交通（場站、路網、樞紐節點；比照南韓、加拿大）
    "交通",
    // 第 5 波：觀光（國家公園、Wild Atlantic Way）、環境氣候（保護區、樹木、輻射站）、林業（步道），比照台灣與英國第 5 波
    "觀光",
    "環境氣候",
    "林業",
    // 第 6 波：能源（電廠、電網、再生能源、加油站；比照台灣、南韓、英國）
    "能源",
    // 第 7a 波：教育（學校、學校規劃區、早期教保服務），比照台灣、英國、南韓「教育」
    "教育",
    // 第 8 波：文化（博物館、文化場館）、宗教（禮拜建築、聖井）、基礎建設（圖書館、社區中心、公廁），比照台灣與英國第 8 波
    "文化",
    "宗教",
    "基礎建設",
    // 第 7b 波：社福長照、醫療、消防、執法治安（比照英國、南韓）
    "社福長照",
    "醫療",
    "消防",
    "執法治安",
    // 第 10 波：工商登記（EPA 持照工業設施）、農業（土壤、泥炭土壤、養殖），比照英國
    "工商登記",
    "農業",
    // 第 9 波：廢棄物（回收點、許可設施；比照台灣、英國）
    "廢棄物",
    // 愛爾蘭統計（完整目錄；統計分頁另有「人口／社經」，見 IE_STATISTICS_TAB_THEMES）
    ...IE_STATISTICS_DATA_THEME_TITLES,
  ],
  CN: [
    // 中國（2026-11-13 第 0–1 波，9 層全部站主限定：行政界、人口、交通、能源；title 沿用台灣主題中文短名，比照菲律賓）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    // 第 2–5 波（2026-11-16，15 層站主限定）：水資源、災害、環境氣候、農業、教育、醫療
    "水資源",
    "災害",
    "環境氣候",
    "農業",
    "教育",
    "醫療",
  ],
  PH: [
    // 菲律賓（2026-11-13 第 0–1 波：行政界、人口、交通、能源；title 沿用台灣主題中文短名，比照加拿大、愛爾蘭）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    // 觀光波與第 2–9 波（2026-11-16）
    "都市分析",
    "觀光",
    "災害",
    "水資源",
    "工商登記",
    "教育",
    "醫療",
    "消防",
    "民防避難",
    "執法治安",
    "環境氣候",
    "自然保育",
    "林業",
    "海洋",
    "廢棄物",
    "文化",
    "基礎建設",
    "宗教",
    "運動休閒",
    "殯葬",
    "農業",
  ],
  VN: [
    // 越南（2026-11-13 第 0–1 波：行政界、人口、交通、能源、環境監測站、安江示範；title 沿用台灣主題中文短名，比照菲律賓）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "環境氣候",
    "工商登記",
    // 觀光波與第 2–7 波（2026-11-17）
    "觀光",
    "災害",
    "水資源",
    "教育",
    "醫療",
    "執法治安",
    "基礎建設",
    "宗教",
    "運動休閒",
    "自然保育",
    "農業",
  ],
  TH: [
    // 泰國（2026-11-22 第 0–1 波：行政界、人口、交通、能源；title 沿用台灣主題中文短名，比照菲律賓、越南）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    // 第 2–4 波（2026-11-22）
    "工商登記",
    "災害",
    "水資源",
    "廢棄物",
    // 第 5–7 波（2026-11-22）
    "教育",
    "社福長照",
    "醫療",
    "執法治安",
    "觀光",
    "自然保育",
    "文化",
    "基礎建設",
    "宗教",
    // 第 8–9 波（2026-11-23）
    "環境氣候",
    "海洋",
    "運動休閒",
    "農業",
  ],
  ID: [
    // 印尼（2026-11-23 第 0–4 波；title 沿用台灣主題中文短名，比照泰國）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "災害",
    "水資源",
    "自然保育",
    "觀光",
    // 第 5–9 波（2026-11-24）
    "教育",
    "醫療",
    "執法治安",
    "工商登記",
    "基礎建設",
    "文化",
    "宗教",
    "環境氣候",
    "運動休閒",
    "農業",
  ],
  PR: [
    // 波多黎各（2026-11-25 第 0–1 波；title 沿用台灣主題中文短名，比照印尼）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "海洋",
    "災害",
    "教育",
    "醫療",
    "社福長照",
    "消防",
    "民防避難",
    "執法治安",
    "水資源",
    "運動休閒",
    "殯葬",
    "環境氣候",
    "林業",
    "廢棄物",
    "觀光",
    "宗教",
    "工商登記",
    "農業",
    "動物福利",
    "基礎建設",
  ],
  GU: [
    // 關島（2026-11-25 第 0–1 波；title 沿用台灣主題中文短名，比照印尼）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "災害",
    "教育",
    "醫療",
    "社福長照",
    "消防",
    "執法治安",
    "水資源",
    "運動休閒",
    "殯葬",
    "環境氣候",
    "林業",
    "廢棄物",
    "觀光",
    "宗教",
    "工商登記",
    "農業",
    "動物福利",
    "基礎建設",
    "海洋",
  ],
  NO: [
    // 挪威（2026-12-01 第 0、1、3–7 波；title 沿用台灣主題中文短名，比照泰國、印尼）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "教育",
    "醫療",
    "災害",
    "水資源",
    "自然保育",
    "環境氣候",
    "海洋",
    "運動休閒",
  ],
  EE: [
    // 愛沙尼亞（2026-12-01 第 0、1、3–9 波；title 沿用台灣主題中文短名，比照挪威）
    "底圖",
    "人口社經",
    "交通",
    "教育",
    "醫療",
    "社福長照",
    "能源",
    "水資源",
    "災害",
    "環境氣候",
    "執法治安",
    "運動休閒",
    "觀光",
    "文化",
    "宗教",
    "基礎建設",
    "自然保育",
  ],
  NL: [
    // 荷蘭（2026-12-01 第 0–13 波；title 沿用台灣主題中文短名，比照愛沙尼亞）
    "底圖",
    "人口社經",
    "交通",
    "醫療",
    "能源",
    "水資源",
    "災害",
    "環境氣候",
    "執法治安",
    "觀光",
    "海洋",
    "文化",
    "宗教",
    "基礎建設",
    "自然保育",
  ],
  CH: [
    // 瑞士（2026-12-01 第 0–5、11 波；title 沿用台灣主題中文短名，比照荷蘭）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "災害",
    "環境氣候",
    "廢棄物",
    "觀光",
    "自然保育",
  ],
  LU: [
    // 盧森堡（2026-12-01 第 0–13 波；title 沿用台灣主題中文短名，比照瑞士）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "災害",
    "環境氣候",
    "廢棄物",
    "農業",
    "自然保育",
    "觀光",
    "執法治安",
    "基礎建設",
    "工商登記",
    "殯葬",
  ],
  AT: [
    // 奧地利（2026-12-05 第 1–5 波；title 沿用台灣主題中文短名，比照法國、盧森堡）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "災害",
    "環境氣候",
    "自然保育",
    "觀光",
    "教育",
    "醫療",
    "執法治安",
    "文化",
    "運動休閒",
    "殯葬",
    "廢棄物",
    "基礎建設",
  ],
  FI: [
    // 芬蘭（2026-12-05 第 0–8 波；title 沿用台灣主題中文短名，比照奧地利）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "環境氣候",
    "災害",
    "自然保育",
    "觀光",
    "教育",
    "醫療",
    "社福長照",
    "執法治安",
    "文化",
    "運動休閒",
    "廢棄物",
    "基礎建設",
    "動物福利",
  ],
  MT: [
    // 馬爾他（2026-12-12 第 0–8 波；title 沿用台灣主題中文短名，比照丹麥）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "災害",
    "環境氣候",
    "自然保育",
    "教育",
    "醫療",
    "社福長照",
    "執法治安",
    "文化",
    "運動休閒",
    "廢棄物",
    "基礎建設",
  ],
  SG: [
    // 新加坡（2026-12-18 第 0–10 波；title 沿用台灣主題中文短名，比照馬爾他）
    "底圖",
    "人口社經",
    "房地產",
    "工商登記",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "災害",
    "環境氣候",
    "自然保育",
    "農業",
    "教育",
    "醫療",
    "社福長照",
    "消防",
    "執法治安",
    "文化",
    "觀光",
    "殯葬",
    "運動休閒",
    "廢棄物",
  ],
  KH: [
    // 柬埔寨（2026-12-18 第 0–7 波；title 沿用台灣主題中文短名，比照馬爾他）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "災害",
    "環境氣候",
    "自然保育",
    "農業",
    "林業",
    "房地產",
    "工商登記",
    "觀光",
    "教育",
    "醫療",
    "宗教",
    "文化",
    "政治",
    "原民與農村",
    "基礎建設",
    "都市分析",
  ],
  TL: [
    // 東帝汶（2026-12-18 第 0–8 波；title 沿用台灣主題中文短名，比照印尼）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "災害",
    "環境氣候",
    "自然保育",
    "農業",
    "觀光",
    "教育",
    "醫療",
    "基礎建設",
    "文化",
    "宗教",
    "運動休閒",
  ],
  BN: [
    // 汶萊（2026-12-18 第 0–10 波；title 沿用台灣主題中文短名，比照馬爾他）
    "底圖",
    "人口社經",
    "交通",
    "教育",
    "醫療",
    "宗教",
    "文化",
    "觀光",
    "運動休閒",
    "殯葬",
    "能源",
    "環境氣候",
    "災害",
    "消防",
    "執法治安",
    "基礎建設",
    "農業",
    "海洋",
    "自然保育",
    "廢棄物",
    "水資源",
  ],
  MO: [
    // 澳門（站主限定；title 沿用台灣主題中文短名）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "土地利用",
    "基礎建設",
    "水資源",
    "災害",
    "執法治安",
    "醫療",
    "社福長照",
    "教育",
    "環境氣候",
    "自然保育",
    "農業",
    "運動休閒",
    "文化",
    "觀光",
    "宗教",
  ],
  HK: [
    // 香港（站主限定；title 沿用台灣主題中文短名）
    "底圖",
    "人口社經",
    "房地產",
    "工商登記",
    "土地利用",
    "交通",
    "能源",
    "基礎建設",
    "通訊",
    "水資源",
    "廢棄物",
    "災害",
    "消防",
    "民防避難",
    "執法治安",
    "醫療",
    "社福長照",
    "教育",
    "環境氣候",
    "海洋",
    "自然保育",
    "林業",
    "農業",
    "動物福利",
    "運動休閒",
    "文化",
    "觀光",
    "宗教",
    "殯葬",
  ],
  LA: [
    // 寮國（title 沿用台灣主題中文短名）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "基礎建設",
    "水資源",
    "災害",
    "環境氣候",
    "自然保育",
    "農業",
    "教育",
    "醫療",
    "文化",
    "觀光",
    "宗教",
  ],
  IN: [
    // 印度（title 沿用台灣主題中文短名）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "基礎建設",
    "海洋",
    "水資源",
    "廢棄物",
    "農業",
    "災害",
    "環境氣候",
    "自然保育",
    "執法治安",
    "教育",
    "醫療",
    "文化",
    "觀光",
    "宗教",
    "殯葬",
    "運動休閒",
  ],
  MY: [
    // 馬來西亞（2026-12-18 第 0–12 波；title 沿用台灣主題中文短名，比照泰國、馬爾他）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "廢棄物",
    "災害",
    "環境氣候",
    "自然保育",
    "農業",
    "動物福利",
    "教育",
    "醫療",
    "社福長照",
    "執法治安",
    "文化",
    "觀光",
    "宗教",
    "運動休閒",
    "基礎建設",
    "殯葬",
  ],
  DK: [
    // 丹麥（2026-12-05 第 0–11 波；title 沿用台灣主題中文短名，比照芬蘭）
    "底圖",
    "人口社經",
    "交通",
    "能源",
    "水資源",
    "海洋",
    "災害",
    "自然保育",
    "觀光",
    "教育",
    "醫療",
    "社福長照",
    "執法治安",
    "文化",
    "運動休閒",
    "廢棄物",
    "基礎建設",
    "動物福利",
  ],
  US: [
    // 美國（2026-11-25 第 0–1 波；title 沿用台灣主題中文短名，比照印尼）
    "底圖",
    "人口社經",
    "交通",
    // 2026-12-15 補洞：海象觀測站
    "海洋",
    "能源",
    // 第 2 波（2026-12-22）
    "教育",
    "醫療",
    "社福長照",
    "消防",
    "民防避難",
    "執法治安",
    "基礎建設",
    // 第 3、4 波（2026-12-24）
    "災害",
    "水資源",
    "運動休閒",
    "殯葬",
    // 第 5 波（2026-12-24）
    "環境氣候",
    "林業",
    "廢棄物",
    // 第 6～8 波
    "觀光",
    "宗教",
    "工商登記",
    "農業",
    "動物福利",
  ],
   GB: [
    // 英國（2026-10-29 英國第 0b 波；title 沿用台灣主題中文短名，與日本同名不衝突）
    "底圖",
    // 第 3 波：災害（海岸侵蝕）、水資源（河川、測站、防洪設施）
    "災害",
    "海洋",
    "水資源",
    // 第 4 波：交通（樞紐、站客流、倫敦軌道、單車、攝影機、收費區）
    "交通",
    // 第 5 波：環境氣候（保護區、樹木保護）、林業（林地、森林遊憩、步道、開放進入地）
    "環境氣候",
    "林業",
    // 第 6 波：能源（電廠、電網、再生能源、加油站、離岸油氣田；比照台灣「能源 Energy」）
    "能源",
    // 第 7 波：公共服務（學校、醫療、照護、消防站、法院；比照台灣主題位置）
    "教育",
    "社福長照",
    "醫療",
    "消防",
    "執法治安",
    // 第 8 波：文化（文化設施、文化場館）、觀光（觀光體驗；比照台灣主題位置）
    "文化",
    "觀光",
    // 第 11 波：廢棄物（回收點、廢棄物許可；比照台灣「廢棄物 Waste」）
    "廢棄物",
    // C028 公有地標售（比照台灣「房地產 Real Estate」）
    "房地產",
    // 第 12 波：工商登記（公司、製造業）、殯葬（火葬場、葬儀社）、農業（養殖、土壤；比照台灣同名主題）
    "工商登記",
    // 第 13 波 OSM：基礎建設（公共設施）、宗教（宗教場所；比照台灣同名主題）
    "基礎建設",
    "宗教",
    "殯葬",
    "農業",
    // 英國補洞（2026-12-14）：城鄉分類（蘇格蘭、北愛）；比照台灣「人口社經 People」
    "人口社經",
    // 英國統計（完整目錄；統計分頁另有「人口／社經／住宅」，見 GB_STATISTICS_TAB_THEMES）
    ...GB_STATISTICS_DATA_THEME_TITLES,
  ],
  WORLD: [
    // 世界（只放語意明確的全球主題；面板順序由 `THEME_MACRO_GROUPS` 的大分類決定）
    GLOBAL_SITUATION_THEME_TITLE,
    "全球海事 Global Maritime",
    "全球氣候 Global Climate",
    GLOBAL_ENVIRONMENT_THEME_TITLE,
    COMMUNICATIONS_THEME_TITLE,
  ],
  SIM: [
    // 模擬（站主限定入口）
    "雙北跨河橋梁中斷",
    "臺北 307 走廊公車擁擠",
    "全台交通可及性",
    "雙北大眾運輸可及性",
    "雙北國道逐車模擬",
    "30 天地圖挑戰",
    "衛星植被擾動（實驗）",
  ],
};

/** 某 scope 的主題 title（依 `THEME_SCOPE` 登記順序）。`table` 只給測試換 fixture 用。 */
export function themeTitlesForScope(scope: ThemeScope, table: Readonly<Partial<Record<ThemeScope, readonly string[]>>> = THEME_SCOPE): string[] {
  return [...(table[scope] ?? [])];
}

/** 劃入「世界」入口的主題清單（`THEME_SCOPE` 派生；只決定 membership 與同一大分類內的先後）。 */
export const WORLD_TAB_THEME_TITLES: string[] = themeTitlesForScope("WORLD");

/** 劃入「日本」的主題清單（`THEME_SCOPE` 派生；順序依全站大分類排，同類內照登記順序）。 */
export const JAPAN_TAB_THEME_TITLES: string[] = themeTitlesForScope("JP");

/**
 * 「模擬 Simulation」入口的主題清單（`THEME_SCOPE` 派生）。只有站主看得到入口（D-1，layerPanels.ts `visibleLayerPanels`）。
 * 主題 title 是識別字串，顯示名稱查 `THEME_NAMES`。
 */
export const SIMULATION_TAB_THEME_TITLES: string[] = themeTitlesForScope("SIM");

/** atlas 群組（家族檔宣告的 key 順序，群組列只在第一個成員渲染，原始數在前）換成 LayerDef。 */
function atlasGroups(groups: ReadonlyArray<{ title: string; keys: readonly string[] }>): SubGroupDef[] {
  return groups.map(({ title, keys }) => ({ title, layers: keys.map((key) => fromManifest(key as ManifestKey)) }));
}

/** 把 atlas 群組併入既有群組清單：同標題併入該群組末尾，沒有同標題才新增小群組（政治 Politics 的選舉群組用）。 */
function mergeAtlasGroups(base: SubGroupDef[], extra: SubGroupDef[]): SubGroupDef[] {
  const merged = base.map((group) => ({ ...group, layers: [...group.layers] }));
  for (const group of extra) {
    const host = merged.find((candidate) => candidate.title === group.title);
    if (host) host.layers.push(...group.layers);
    else merged.push({ ...group, layers: [...group.layers] });
  }
  return merged;
}

/**
 * GIS 主題裡的 atlas 統計群組：data_theme 是 GIS 主題（不是統計主題）的 atlas 家族，例如選舉統計併進
 * GIS「政治 Politics → 選舉」群組（與投開票所、議員選區同列）。成員照統計入口標上群組變體（一屆選舉一列，列內下拉切指標×層級）。
 */
function atlasGisThemeGroups(title: string): SubGroupDef[] {
  const groups = atlasGroups(atlasDataThemeGroups(title));
  for (const layer of groups.flatMap((group) => group.layers)) {
    const variant = getMedicalStatisticsGroup(layer.key);
    if (variant) layer.variant = { group: variant.key, lead: variant.options[0]?.key === layer.key };
  }
  return groups;
}

/** 統計分類正本（`data/statisticsTabThemes.ts`）的 key 清單換成 LayerDef。 */
function statisticsThemes(specs: readonly StatisticsThemeSpec[], defaultCollapsed?: boolean): CatalogTheme[] {
  return specs.map((spec) => ({
    title: spec.title,
    ...(defaultCollapsed === undefined ? {} : { defaultCollapsed }),
    groups: spec.groups.map((group) => ({ title: group.title, layers: group.keys.map((key) => fromManifest(key as ManifestKey)) })),
  }));
}

/**
 * 台灣統計的完整目錄（進 `THEMES`：資料來源總覽、圖層搜尋、Agent、manifest `section` 都以它為準）。
 * 2026-11-08 起與統計入口用同一套分類（TWL-12 甲案），比入口多列教育 view 背後的指標。
 */
export const TW_STATISTICS_CATALOG_THEMES: ThemeDef[] = taiwanThemes(statisticsThemes(twStatisticsCatalogThemeSpecs()));

/**
 * 統計入口：與完整目錄同一份分類（`data/statisticsTabThemes.ts`），不列教育 view 背後的指標，另加「地圖參考」。
 * 2026-10-03 依統計面板大分類（layerPanels.ts `STATISTICS_MACRO_GROUPS`）排序；主題預設收合。
 */
export const STATISTICS_TAB_THEMES: ThemeDef[] = taiwanThemes([
  ...statisticsThemes(twStatisticsTabThemeSpecs(), true),
  {
    title: "地圖參考 Map Reference",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("countyBoundary"), fromManifest("townshipBoundary")] },
    ],
  },
]);

/** Statistics tab 的行政邊界僅供 choropleth 對照，仍屬一般 Layers 的地圖參考資料。 */
const STATISTICS_TAB_REFERENCE_LAYER_KEYS = new Set<keyof LayerVisibility>([
  "countyBoundary",
  "townshipBoundary",
]);

/**
 * 英國統計分頁（2026-10-29 統計面板多國化）：人口／社經／住宅，主題與群組由 gb 家族 recipe 派生
 * （社經下四地剝奪指數各一個小群組，各自圖例、不可跨國比較）。
 */
export const GB_STATISTICS_TAB_THEMES: ThemeDef[] = GB_STATISTICS_TAB_THEME_TITLES.map((title) => ({
  title, country: "GB", groups: atlasGroups(atlasTabThemeGroups(title, "GB")),
}));

/**
 * 南韓統計分頁（2026-10-31 統計面板多國化）：人口／社經，主題與群組由 kr 家族 recipe 派生
 * （一列一個指標，列內切換道級／市郡區）。
 */
export const KR_STATISTICS_TAB_THEMES: ThemeDef[] = KR_STATISTICS_TAB_THEME_TITLES.map((title) => ({
  title, country: "KR", groups: atlasGroups(atlasTabThemeGroups(title, "KR")),
}));

/** 南韓完整目錄（THEMES，country KR）的統計主題；圖層頁不顯示（統計面在統計入口）。 */
const KR_STATISTICS_DATA_THEMES: ThemeDef[] = KR_STATISTICS_DATA_THEME_TITLES.map((title) => ({
  title, country: "KR", groups: atlasGroups(atlasDataThemeGroups(title, "KR")),
}));

/**
 * 加拿大統計分頁（2026-11-04）：人口／社經，主題與群組由 ca 家族 recipe 派生
 * （一列一個指標，列內切換省／地區、普查區）。
 */
export const CA_STATISTICS_TAB_THEMES: ThemeDef[] = CA_STATISTICS_TAB_THEME_TITLES.map((title) => ({
  title, country: "CA", groups: atlasGroups(atlasTabThemeGroups(title, "CA")),
}));

/** 加拿大完整目錄（THEMES，country CA）的統計主題；圖層頁不顯示（統計面在統計入口）。 */
const CA_STATISTICS_DATA_THEMES: ThemeDef[] = CA_STATISTICS_DATA_THEME_TITLES.map((title) => ({
  title, country: "CA", groups: atlasGroups(atlasDataThemeGroups(title, "CA")),
}));

/**
 * 愛爾蘭統計分頁（2026-11-07）：人口／社經，主題與群組由 ie 家族 recipe 派生
 * （一列一個指標，列內切換地方政府、選舉分區；RTB 租金只有地方政府）。
 */
export const IE_STATISTICS_TAB_THEMES: ThemeDef[] = IE_STATISTICS_TAB_THEME_TITLES.map((title) => ({
  title, country: "IE", groups: atlasGroups(atlasTabThemeGroups(title, "IE")),
}));

/** 愛爾蘭完整目錄（THEMES，country IE）的統計主題；圖層頁不顯示（統計面在統計入口）。 */
const IE_STATISTICS_DATA_THEMES: ThemeDef[] = IE_STATISTICS_DATA_THEME_TITLES.map((title) => ({
  title, country: "IE", groups: atlasGroups(atlasDataThemeGroups(title, "IE")),
}));

/** 英國完整目錄（THEMES，country GB）的統計主題；圖層頁不顯示（統計面在統計入口）。 */
const GB_STATISTICS_DATA_THEMES: ThemeDef[] = GB_STATISTICS_DATA_THEME_TITLES.map((title) => ({
  title, country: "GB", groups: atlasGroups(atlasDataThemeGroups(title, "GB")),
}));

/**
 * 實際統計面在 Statistics tab 與一般 Layers 的共同 membership。
 * 設施、等時圈和行政邊界不在此集合，避免它們因為同畫面出現而被誤分類為統計。
 */
export const STATISTICS_TAB_CHOROPLETH_LAYER_KEYS = new Set<string>(
  [...STATISTICS_TAB_THEMES, ...GB_STATISTICS_TAB_THEMES, ...KR_STATISTICS_TAB_THEMES, ...CA_STATISTICS_TAB_THEMES, ...IE_STATISTICS_TAB_THEMES]
    .flatMap((theme) => theme.groups.flatMap((group) => group.layers.map((layer) => layer.key)))
    .filter((key) => !STATISTICS_TAB_REFERENCE_LAYER_KEYS.has(key)),
);

/** 從一般 Layers 移除統計面，同時保留同主題下的設施與其他非統計圖層。 */
export function withoutStatisticsLayers(themes: readonly ThemeDef[]): ThemeDef[] {
  return themes.flatMap((theme) => {
    const groups = theme.groups
      .map((group) => ({ ...group, layers: group.layers.filter((layer) => !STATISTICS_TAB_CHOROPLETH_LAYER_KEYS.has(layer.key)) }))
      .filter((group) => group.layers.length > 0);
    return groups.length > 0 ? [{ ...theme, groups }] : [];
  });
}

// 群組變體：統計入口裡屬於同一群組的成員標上 group／lead（LayersPanel 依此畫群組列）。
for (const layer of [...STATISTICS_TAB_THEMES, ...GB_STATISTICS_TAB_THEMES, ...KR_STATISTICS_TAB_THEMES, ...CA_STATISTICS_TAB_THEMES, ...IE_STATISTICS_TAB_THEMES].flatMap(theme => theme.groups.flatMap(group => group.layers))) {
  const group = getMedicalStatisticsGroup(layer.key);
  if (group) layer.variant = { group: group.key, lead: group.options[0]?.key === layer.key };
}

/**
 * 完整目錄保留在此，避免為了 UI 敘事分段而搬動大量 layer 定義。
 * `THEMES` 依大分類排序後才是 sidebar 的顯示順序。
 */
const THEME_CATALOG: ThemeDef[] = [
  ...TW_STATISTICS_CATALOG_THEMES,
  ...GB_STATISTICS_DATA_THEMES,
  ...KR_STATISTICS_DATA_THEMES,
  ...CA_STATISTICS_DATA_THEMES,
  ...IE_STATISTICS_DATA_THEMES,
  // ───────────────────────────────────────────────────────────────
  // 📍 BASE 底圖（頂置・預設摺疊）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖 Base Map",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "行政邊界",
        layers: [
          fromManifest("countyBoundary"),
          fromManifest("townshipBoundary"),
          fromManifest("villageBoundary"),
        ],
      },
      {
        // 陸域行政界之外的**海域法定界線**（內政部 98 年公告），故不併進「行政邊界」
        title: "海域界線",
        layers: [
          fromManifest("maritimeBoundary"),
        ],
      },
      {
        title: "地形",
        layers: [
          fromManifest("contour25k"),
          fromManifest("contourDtm20"),
          fromManifest("hillshade"),
          fromManifest("slopeVector"),
          fromManifest("aspectVector"),
          // 海底等深線：陸域等高線／坡度／坡向的海域對照物，同屬「地形」子群
          fromManifest("isobath"),
        ],
      },
      {
        title: "建成環境",
        layers: [
          fromManifest("buildingsGba"),
        ],
      },
      {
        // 官方參考底圖（非分析產物）——上游 topic-research 原始目標即「pulse 底圖層」
        title: "土地使用分區 Zoning",
        layers: [
          fromManifest("urbanZoningTaipei"),
          fromManifest("urbanZoningNewTaipei"),
          // 與上面兩層互補：那兩層是「都市計畫區內」，本層是「非都市土地」，合起來是全國拼圖
          fromManifest("nonUrbanZoning"),
          fromManifest("landUseChangeMonitoring"),
        ],
      },
      {
        title: "道路底圖",
        layers: [
          fromManifest("osmRoadDrive"),
        ],
      },
      {
        // 內政部地名（PMTiles，不畫文字標籤）＋三角點
        title: "地名 Gazetteer",
        layers: [
          fromManifest("placeNames"),
          fromManifest("triangulationPoints"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🚦 MOVE 交通
  // ───────────────────────────────────────────────────────────────
  {
    // 歷史底圖：古地圖等「過去的底圖」，與「底圖 Base Map」同屬基準大分類（2026-11-05 自觀光移出）
    title: "歷史底圖 Historical Basemaps",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "歷史地圖",
        layers: [
          fromManifest("historicalMapSinica"),
          fromManifest("historicalMapPostwar"),
          fromManifest("historicalImagery"),
          fromManifest("historicalBoundaries"),
          fromManifest("historicalLandUse"),
          fromManifest("historicalThematic"),
          fromManifest("water1944Taipei"),
        ],
      },
    ],
  },
  {
    title: "交通 Move",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "即時運具",
        layers: [
          fromManifest("flights"),
          fromManifest("ships"),
          fromManifest("aisNetMarkers"),
          fromManifest("aisUnknownSignals"),
          fromManifest("rail"),
          fromManifest("busLive"),
          fromManifest("busIntercityLive"),
          fromManifest("touristShuttleLive"),
        ],
      },
      {
        title: "場站",
        layers: [
          fromManifest("stationsTHSR"),
          fromManifest("stationsTRA"),
          fromManifest("stationsMetro"),
          fromManifest("busStationsCity"),
          fromManifest("busStationsIntercity"),
          fromManifest("busTerminals"), // 道路與其他交通設施（2026-12-31）
          fromManifest("bikeStations"),
        ],
      },
      {
        title: "歷史軌跡",
        layers: [fromManifest("historicalFlightTrails")],
      },
      {
        title: "共享運具",
        layers: [
          fromManifest("youbikeFullness"),
          fromManifest("bicycleSupport"),
        ],
      },
      {
        title: "路網",
        layers: [
          fromManifest("railRoutes"),
          fromManifest("disusedRailways"), // 台灣圖層補洞第二批（2026-12-23）
          fromManifest("railStructures"), // 軌道設施（2026-12-31）
          fromManifest("stationExits"),
          fromManifest("railYards"),
          fromManifest("railTrackPoints"),
          fromManifest("hsrLimitZone"),
          fromManifest("ropeways"), // 道路與其他交通設施（2026-12-31）
          fromManifest("highways"),
          fromManifest("osmExpressway"),
          fromManifest("provincialRoads"),
          fromManifest("cyclingRoutes"),
          fromManifest("busLanes"), // 道路與其他交通設施（2026-12-31）
        ],
      },
      {
        title: "樞紐節點",
        layers: [
          fromManifest("ports"),
          fromManifest("portStructures"), // 港口設施（2026-12-31）
          fromManifest("fishingPortAreas"),
          fromManifest("wharfPoints"),
          fromManifest("ferryRoutes"),
          fromManifest("airports"),
          fromManifest("airfieldSurfaces"), // 航空設施（2026-12-31）
          fromManifest("helipads"),
          fromManifest("airportPoints"),
          fromManifest("lighthouses"),
          fromManifest("navAids"), // 港口設施（2026-12-31）
          fromManifest("aviationControl"),
          fromManifest("aviationRestricted"),
          // Bloom 視覺實驗層（站主限定，manifest topics OWNER_ONLY；TWL-12 2026-11-08 從本機 DEV 改回正式目錄）
          fromManifest("aviationRestrictedGlow"),
          fromManifest("droneNoFlyZone"),
          fromManifest("droneRestrictedZone"),
          fromManifest("airportHeightSurfaces"), // 台灣圖層延伸 B3（2026-11-20）：限高管制面（與無人機飛行規則不同）
        ],
      },
      {
        title: "路網結構 Network Structures",
        layers: [
          fromManifest("osmBridgeCarriers"),
          fromManifest("osmBridgeFootprints"),
          fromManifest("officialBridgesNewTaipei"),
          fromManifest("bridgeComparisonNewTaipei"),
          fromManifest("tainanBridgeInspections"),
          fromManifest("officialBridgesHsinchu"),
          fromManifest("highwayBridges"), // 道路與其他交通設施（2026-12-31）
          fromManifest("taipeiRoadTunnels"),
          fromManifest("tainanRoadTunnels"),
          fromManifest("changhuaTrafficSignals"),
          fromManifest("trafficSignalsMultiCity"), // 台灣圖層補洞第二批（2026-12-23）
          fromManifest("bridgeRainThresholds"),
        ],
      },
      {
        title: "橋梁研究（進行中）",
        layers: [
          fromManifest("bssNationalBridgePreview"),
          fromManifest("bssNationalBridgePointsPreview"),
        ],
      },
      {
        title: "即時監控",
        layers: [
          fromManifest("freewayCongestion"),
          fromManifest("freewayGantryReplay"),
          fromManifest("freewayCmsReplay"),
          fromManifest("roadCongestion"),
          fromManifest("roadEvents"),
          fromManifest("roadExcavation"),
          fromManifest("pbsRoadEventsLive"),
        ],
      },
      {
        title: "停車 Parking",
        layers: [
          fromManifest("parkingOnstreet"),
          fromManifest("parkingOffstreet"),
        ],
      },
      {
        // atlas 批次 2026-10：省道／國道標誌、里程牌、交流道、生態敏感路段、防救災監控路段、避車彎
        title: "道路設施 Road Facilities",
        layers: [
          fromManifest("provincialRoadSigns"),
          fromManifest("provincialRoadMileposts"),
          fromManifest("freewayTrafficSigns"),
          fromManifest("freewayHundredMeterStakes"),
          fromManifest("freewayInterchanges"),
          fromManifest("eastScreenlineTraffic"), // 台灣圖層補洞第二批（2026-12-23）
          fromManifest("tunnelSystem"), // 隧道系統（2026-12-30）
          fromManifest("tunnelVents"),
          fromManifest("freewaySpecialSections"), // 國道靜態批（2026-11-24）
          fromManifest("freewayRoadsideDevices"),
          fromManifest("cityTrafficDevices"), // 道路與其他交通設施（2026-12-31）
          fromManifest("provincialRoadMonitored"),
          fromManifest("provincialRoadEmergencyBays"),
          fromManifest("traLevelCrossings"),
          fromManifest("sidewalks"), // 行人設施（2026-12-31）
          fromManifest("pedestrianCrossings"),
          fromManifest("crosswalksTpe"),
          fromManifest("paintedSidewalksTpe"),
          fromManifest("footbridges"),
          fromManifest("curbRamps"),
          fromManifest("curbRampDensity"), // 行人設施補充（2026-12-31）
          fromManifest("crosswalkJunctionsTnn"),
          fromManifest("towingYards"), // 台灣圖層延伸 B3（2026-11-20）
          fromManifest("cctv"),
          fromManifest("etcGantry"),
          fromManifest("serviceArea"),
          fromManifest("serviceAreaPolygon"),
          fromManifest("taxiStand"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏔️ 原民與農村（atlas 批次 2026-10）
  // ───────────────────────────────────────────────────────────────
  {
    title: "原民與農村 Indigenous & Rural",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "原住民族 Indigenous Peoples",
        layers: [
          fromManifest("indigenousTribes"),
          fromManifest("indigenousIsolationRisk"),
          fromManifest("indigenousRegions"),
          fromManifest("indigenousReservedLand"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("indigenousTraditionalTerritory"), // 2026-12-23
          fromManifest("indigenousLanguageDialects"),
        ],
      },
      {
        title: "客家 Hakka",
        layers: [
          fromManifest("hakkaCulturalZones"),
          fromManifest("hakkaSites"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("hakkaLivingSchools"), // 台灣圖層延伸 B7（2026-11-21）：疊在客家文化重點發展區上
        ],
      },
      {
        title: "農村 Rural",
        layers: [
          fromManifest("agriRuralCommunityVillages"),
          fromManifest("agriRuralRegen"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 👥 PEOPLE 人口社經
  // ───────────────────────────────────────────────────────────────
  {
    title: "人口社經 People",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "人口分布",
        layers: [
          fromManifest("popCount"),
          fromManifest("h3Population"),
          fromManifest("indicators"),
        ],
      },
      {
        title: "社經",
        layers: [
          fromManifest("socioeconomic"),
          fromManifest("spatialEconomy"),
        ],
      },
      {
        title: "遷徙流向",
        layers: [fromManifest("twCountyMigrationFlows")],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏙️ URBAN ANALYSIS 都市分析（都市 × 環境交叉分析；未來熱島效應、風廊等進此區）
  // ───────────────────────────────────────────────────────────────
  {
    title: "都市分析 Urban Analysis",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "都市紋理",
        layers: [
          fromManifest("urbanFormGrid"),
        ],
      },
      {
        title: "都市熱島 Urban Heat",
        layers: [
          fromManifest("urbanHeat"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏠 ESTATE 房地產
  // ───────────────────────────────────────────────────────────────
  {
    title: "房地產 Real Estate",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "租賃",
        layers: [
          fromManifest("realEstateRentalGrid"),
          fromManifest("realEstateRentalPoint"),
        ],
      },
      {
        title: "買賣",
        layers: [
          fromManifest("realEstateSaleGrid"),
          fromManifest("realEstateSalePoint"),
        ],
      },
      {
        title: "預售",
        layers: [
          fromManifest("realEstatePresaleGrid"),
          fromManifest("realEstatePresalePoint"),
        ],
      },
      {
        // 上三組是「單價」（每 m² 多貴），本組是「總量」（這格壓了多少錢）——語意不同，見圖例
        title: "總市值",
        layers: [
          fromManifest("propertyValueGrid"),
        ],
      },
      {
        // G16（2026-10-24）：國有財產署待標售快照；國有地存量統計在「統計」分頁「住宅與不動產」
        title: "國有財產標售",
        layers: [
          fromManifest("statePropertyTenderListings"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏢 BUSINESS REGISTRY 工商登記
  // ───────────────────────────────────────────────────────────────
  {
    title: "工商登記 Business Registry",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "整體公司",
        layers: [
          fromManifest("companyPoints"),
          fromManifest("companyCapitalGrid"),
          fromManifest("companyIndustryDistribution"),
          fromManifest("companyAgeStructure"),
          fromManifest("commonRegistrationAddresses"),
        ],
      },
      {
        title: "製造業",
        layers: [
          fromManifest("factoryLocations"),
          fromManifest("factoryDensityGrid"),
          fromManifest("manufacturingCompanyPoints"),
          fromManifest("manufacturingCompanyDensityGrid"),
          fromManifest("regulatedFacilities"),
          fromManifest("regulatedFacilityDensityGrid"),
          fromManifest("sandGravelPlants"), // 台灣圖層延伸 B7（2026-11-21）：河川旁砂石場，疊河川對照
        ],
      },
      {
        title: "園區",
        layers: [
          fromManifest("industrialParkBoundaries"),
          fromManifest("industrialParkComparison"),
        ],
      },
      {
        title: "國營事業",
        layers: [
          fromManifest("taisugarSugarMills"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏗️ INFRA 基礎建設
  // ───────────────────────────────────────────────────────────────
  {
    title: "基礎建設 Infrastructure",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      // TWL-12（2026-11-08）：原「公共設施」拆成兩群；publicLibraries→文化、welfareCenters→社福長照、
      // disasterShelters→民防避難；schools 早在 2026-08-08 搬到「教育 Education」
      {
        title: "郵政與便民 Postal & Services",
        layers: [
          fromManifest("postOffices"),
          fromManifest("iPostBoxes"),
          fromManifest("postMailboxes"),
          fromManifest("govServiceOffices"),
          fromManifest("landOfficeJurisdiction"), // 台灣圖層延伸 B3（2026-11-20）
          fromManifest("laborInsuranceOffices"), // 菸害空間、空杯回收、便民據點（2026-12-01）
          fromManifest("employmentServiceSites"),
          fromManifest("taxOffices"),
          fromManifest("communityCenters"),
          fromManifest("convenienceStores"),
          fromManifest("retailMarkets"),
        ],
      },
      {
        title: "公共生活 Public Life",
        layers: [
          fromManifest("publicToilets"),
          fromManifest("coolingSpots"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("drinkingWaterPoints"),
          fromManifest("publicWasteBaskets"),
          fromManifest("materialRecyclingPoints"),
          fromManifest("publicLifeOsmCoverage"),
          fromManifest("accessibleParkFacilities"),
          fromManifest("vehicleInspectionOffices"),
          fromManifest("countyStreetlights"), // 台灣圖層延伸 B7（2026-11-21）
        ],
      },
      {
        // G10（2026-10-24）：財金公司名冊；ATM 台數、金融欠缺鄉鎮等統計在「統計」分頁「財稅與消費」
        title: "金融據點",
        layers: [
          fromManifest("atmSitesFisc"),
          fromManifest("financialBranchesFisc"),
          fromManifest("securitiesFuturesInstitutions"),
          fromManifest("insuranceInstitutions"),
          fromManifest("postOfficeFxCounters"),
        ],
      },
      {
        // 站主限定的研究資料（2026-11-24）
        title: "設施研究 Site Study",
        layers: [fromManifest("siteStudyM"), fromManifest("siteStudyMRanges"), fromManifest("siteStudyMParcels"), fromManifest("siteStudyMPast")],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // ⚡ ENERGY 能源
  // ───────────────────────────────────────────────────────────────
  {
    title: "能源 Energy",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "電力 · 廠",
        layers: [
          fromManifest("facPrimary"),
          fromManifest("facPlanned"),
          fromManifest("facHistorical"),
          fromManifest("facSecondary"),
          fromManifest("facOsmSupplement"),
          fromManifest("powerGenerationUnit"),
        ],
      },
      {
        title: "電力 · 電網",
        layers: [
          fromManifest("osmSubstationsEhv"),
          fromManifest("osmSubstations"),
          fromManifest("osmPowerLines"),
          fromManifest("osmPowerTowers"),
          fromManifest("powerPoles"),
          fromManifest("feederHostingCapacity"), // 台灣圖層補洞第二批（2026-12-23）
        ],
      },
      // Bloom／Rim Glow 視覺實驗層：站主限定（manifest topics OWNER_ONLY）。TWL-12（2026-11-08）從本機 DEV 改回正式目錄；
      // 第 4 層 aviationRestrictedGlow 放交通 › 樞紐節點（aviationRestricted 旁）
      {
        title: "視覺實驗 Visual Experiments",
        layers: [
          fromManifest("powerPlantGlow"),
          fromManifest("substationEhvGlow"),
          fromManifest("powerLinesGlow"),
        ],
      },
      {
        title: "再生能源",
        layers: [
          fromManifest("offshoreWindZones"),
          fromManifest("osmWindTurbines"),
          fromManifest("windPlan"),
          fromManifest("geothermalWells"),
          fromManifest("renewablePermitsTaipei"),
          fromManifest("renewablePermitsNational"),
          fromManifest("solarDetected"),
        ],
      },
      {
        title: "充電與換電站 EV Charging & Battery Swap",
        layers: [
          fromManifest("evChargingStations"),
          fromManifest("batterySwapStations"),
          fromManifest("evMotorcycleCharging"), // 台灣圖層延伸 B7（2026-11-21）：縣市環保局機車充換電名冊
        ],
      },
      {
        title: "石化 · 加油站",
        layers: [
          fromManifest("gasStationCpc"),
          fromManifest("gasStationFpcc"),
          fromManifest("gasStationTaisugar"),
          fromManifest("gasStationOther"),
          fromManifest("gasStationCanonical"),
        ],
      },
      {
        title: "石化 · 油氣",
        layers: [
          fromManifest("lpgSubpackaging"),
          fromManifest("lpgRetailers"),
          fromManifest("lngTerminal"),
          fromManifest("pipelineGas"),
          fromManifest("pipelineOilGas"),
          fromManifest("industrialRefinery"),
          fromManifest("industrialStorageTank"),
          fromManifest("industrialPowerPlant"),
          fromManifest("coalTerminal"),
          fromManifest("fossilFuelInfra"),
        ],
      },
      {
        title: "覆蓋分析",
        layers: [
          fromManifest("gasCoverageAll"),
          fromManifest("gasCoverageCpc"),
          fromManifest("gasCoverageFpcc"),
          fromManifest("gasCoverageTaisugar"),
          fromManifest("evIsland"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🎓 EDUCATION 教育（2026-08-08 第 38 主題；上游 education 批次）
  // 🔴 6 個學校點層共用同一份 schools.geojson（4,315 點）：
  //    schools 為總覽（依學制上色），5 個 eduSchool* 為分級篩選，
  //    eduRemoteSchools 走 region_type 標記（非偏遠是 JSON null，見 educationTypes.ts）。
  //    schools 於本日自「基礎建設 → 公共設施」搬入本主題。
  //    eduUniversityStudents 雖在「學校」群，但讀自己的 university_students.geojson（159 筆，英文欄位）。
  // ───────────────────────────────────────────────────────────────
  {
    title: "教育 Education",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "學校 Schools",
        layers: [
          fromManifest("schools"),
          fromManifest("eduSchoolElementary"),
          fromManifest("eduSchoolJunior"),
          fromManifest("eduSchoolSenior"),
          fromManifest("eduSchoolUniversity"),
          fromManifest("eduSchoolSpecial"),
          fromManifest("eduRemoteSchools"),
          fromManifest("eduSchoolEnrollment"),
          fromManifest("eduUniversityStudents"),
        ],
      },
      {
        title: "校地 Campus",
        layers: [
          fromManifest("eduCampusPolygon"),
          // 與上一層同一份切片、同一個 sourceId（只下載一次），差別只在讀法：
          // 上層按學制分色，本層按 area_ha 分 5 級 —— 兩者可獨立開關也可疊看。
          fromManifest("eduCampusArea"),
        ],
      },
      // 🔴 高中就學區是**縣市級**，與前兩者的里級完全不同粒度 —— 三者各自獨立 toggle，
      //    且標籤直接寫明「（縣市級）」，避免使用者誤以為三層是同一套邊界的三個學制。
      {
        title: "學區 District",
        layers: [
          fromManifest("eduDistrictElementary"),
          fromManifest("eduDistrictJunior"),
          fromManifest("eduDistrictSenior"),
        ],
      },
      // 🔴 補習班是**每日更新**的資料源（此為快照），且點數 17,137 為四層之最 → 切片走 PMTiles，
      //    透明度／大小 slider 與其餘三層分開（見 useLayerParamsRuntime 的 eduCramSchool* param）。
      {
        title: "終身學習 Lifelong Learning",
        layers: [fromManifest("learningSites")],
      },
      {
        title: "幼托補習 Childcare & Cram",
        layers: [
          fromManifest("eduKindergarten"),
          fromManifest("eduCramSchool"),
          fromManifest("eduAfterschoolCare"),
          fromManifest("eduMutualCare"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🤝 WELFARE 社福長照（2026-08-13 第 40 主題；上游 welfare 批次 9 檔 10,004 點）
  //
  // 全開 10,004 點會很擠 —— 群內順序刻意把上游建議的三層（都有可做泡泡／分色的
  // 數值欄位）放最前面：護理機構床數、老人機構床數、身障機構使用率。
  // ⚠️ **沒有**把它們加進 layerVisibilityStore 的 DEFAULT_ON —— 本站 2026-08-10
  //    起「預設全關：訪客一進站不打任何 RPC、不載任何圖層」，加了會讓社福變成
  //    全站唯一預設開啟的內容（一進站多載 ~1.9MB）。要改是一行的事，但要 owner 拍板。
  //
  // 🔴 長照有兩套登記體系：本群的 welfareLtcInstitutions 是**立案機構**（3,117），
  //    醫療主題的 medLTC 是長照 2.0 **特約單位**（23,894），名稱交集僅 2,365。
  //    刻意**不放同一群、不合併** —— 兩者量的是不同東西，併起來會重複計算又漏算。
  // 🔴 welfareCenters（社福中心 162，TWL-12 2026-11-08 從基礎建設搬來「公部門與民間」）與本批
  //    welfareGovOffices 同群但來源不同：welfareGovOffices 已排除 T0103 正是為了不跟它重複 → 兩層零重疊，可同時開。
  // ───────────────────────────────────────────────────────────────
  {
    title: "社福長照 Welfare",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "住宿照顧",
        layers: [
          fromManifest("welfareNursingHomes"),
          fromManifest("welfareElderlyHomes"),
          fromManifest("welfareDisability"),
        ],
      },
      {
        title: "長照與托育",
        layers: [
          fromManifest("medLTC"),
          fromManifest("welfareLtcInstitutions"),
          fromManifest("culturalHealthStations"),
          fromManifest("welfareChildcare"),
          fromManifest("welfareChildServices"),
        ],
      },
      {
        title: "公部門與民間",
        layers: [
          fromManifest("welfareGovOffices"),
          // 與 welfareGovOffices 零重疊（上游已排除 T0103 社福服務中心），可同時開
          fromManifest("welfareCenters"),
          fromManifest("countyWelfarePoints"), // 台灣圖層延伸 B7（2026-11-21）：縣市關懷據點／實物銀行，與社福中心不同
          fromManifest("welfareMentalHealth"),
          fromManifest("welfareSocialWorkOrgs"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏟️ SPORTS & LEISURE 運動休閒
  // ───────────────────────────────────────────────────────────────
  {
    title: "運動休閒 Sports & Leisure",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "運動場館",
        layers: [
          fromManifest("sportsSchool"),
          fromManifest("sportsPublicOther"),
          fromManifest("sportsPrivate"),
          fromManifest("sportsPark"),
          fromManifest("sportsCenter"),
        ],
      },
      {
        title: "公園 Parks",
        layers: [
          fromManifest("parksTaipei"),
          fromManifest("playgrounds"),
        ],
      },
      {
        title: "水域遊憩 Water Recreation",
        layers: [
          fromManifest("waterRecreationRestrictedAreas"),
          fromManifest("lifeJacketStations"), // 台灣圖層補洞第一批（2026-12-23）
        ],
      },
      {
        title: "賽事活動 Events",
        layers: [
          fromManifest("sportsEvents"),
          fromManifest("sportsEventRoutes"),
          fromManifest("publicGatherings"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🎭 CULTURE 文化
  // ───────────────────────────────────────────────────────────────
  {
    title: "文化 Culture",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "設施 Facilities",
        layers: [
          fromManifest("culturalFacilities"),
          fromManifest("culturalMuseums"),
          fromManifest("publicLibraries"),
          fromManifest("publicArtworks"), // 台灣圖層補洞第一批（2026-12-23）
        ],
      },
      {
        title: "藝文活動 Arts & Events",
        layers: [
          fromManifest("artsEvents"),
          fromManifest("performingVenues"),
        ],
      },
      {
        title: "藝文消費 Culture Coin",
        layers: [
          fromManifest("cultureCoinVenues"),
        ],
      },
      {
        title: "即時 Realtime",
        layers: [
          fromManifest("librarySeats"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🛕 RELIGION 宗教（2026-08-02 第 36 主題；上游 religion 批次 23,074 點）
  // ───────────────────────────────────────────────────────────────
  {
    title: "宗教 Religion",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "宗教場所 Places of Worship",
        layers: [
          fromManifest("religionTemples"),
          fromManifest("religionChurches"),
          fromManifest("religionAncestralHalls"),
          fromManifest("religionFoundations"),
          fromManifest("religionOtherWorship"),
        ],
      },
      {
        title: "精選",
        layers: [
          // 2026-08-02 自「觀光 → 玩・人文」搬來並更名（原 key tourReligion），
          // 對應上游 religion.top100（自 tourism.religion 搬移歸位）
          fromManifest("religionTop100"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // ⚰️ FUNERAL 殯葬（2026-08-05 第 37 主題；上游 funeral 批次）
  // 🔴 A／B／C 三源分開不整合 —— 點位（A 官方名冊）／墓區範圍（B OSM 實際使用
  //    + C 都計法定劃設）／密度分析（A 區級）三個子群，讓使用者自行疊圖比對。
  // ───────────────────────────────────────────────────────────────
  {
    title: "殯葬 Funeral",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "殯葬設施與業者 Funeral Facilities & Operators",
        layers: [
          fromManifest("funeralFacilities"),
          fromManifest("funeralOperators"),
        ],
      },
      {
        title: "墓區範圍",
        layers: [
          fromManifest("cemeteryOsm"),
          fromManifest("cemeteryZoning"),
        ],
      },
      {
        title: "分析",
        layers: [
          fromManifest("funeralOperatorDensity"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🧳 TOURISM 觀光
  // ───────────────────────────────────────────────────────────────
  {
    title: "觀光 Tourism",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "玩・自然 Nature",
        layers: [
          fromManifest("tourAttractions"),
          fromManifest("tourHotSprings"),
          fromManifest("tourHotSpringZones"),
          fromManifest("tourScenicAreas"),
          fromManifest("visitorCentres"),
          fromManifest("tourServiceSites"),
          fromManifest("tourVisitorStats"),
        ],
      },
      {
        title: "玩・人文 Heritage",
        layers: [
          fromManifest("tourHeritage"),
        ],
      },
      {
        title: "玩・體驗 Experience",
        layers: [
          fromManifest("tourEvents"),
          fromManifest("tourFactories"),
          fromManifest("tourAmusementParks"),
          fromManifest("tourCamping"),
        ],
      },
      {
        title: "住・食 Stay & Eat",
        layers: [
          fromManifest("tourHotels"),
          fromManifest("tourRestaurants"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // ♻️ WASTE 廢棄物
  // ───────────────────────────────────────────────────────────────
  {
    title: "廢棄物 Waste",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "即時",
        layers: [
          fromManifest("wasteTruck"),
          fromManifest("wasteSchedule"),
          fromManifest("wasteScheduleNote"),
          fromManifest("wasteCleaningSquads"),
        ],
      },
      {
        title: "投放點",
        layers: [
          fromManifest("wasteStopsStatic"),
          fromManifest("wdClothes"),
          fromManifest("wdMixed"),
          fromManifest("wdRecyclingContainer"),
          fromManifest("wdBattery"),
          fromManifest("cupRecyclePoints"), // 菸害空間、空杯回收、便民據點（2026-12-01）
        ],
      },
      {
        title: "處理設施",
        layers: [
          fromManifest("wfIncinerator"),
          fromManifest("wfLandfill"),
          fromManifest("wfLandfillCoastal"),
          fromManifest("wfTransfer"),
          fromManifest("wfMedical"),
          fromManifest("wfMonitoring"),
          fromManifest("wfRecycling"),
          fromManifest("wfScrapYard"),
          fromManifest("wfOther"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🏥 MEDICAL 醫療
  // ───────────────────────────────────────────────────────────────
  {
    title: "醫療 Medical",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "醫療院所與急救 Hospitals, Clinics & First Aid",
        layers: [
          fromManifest("medHospital"),
          fromManifest("emergencyHospitals"),
          fromManifest("antivenomHospitals"),
          fromManifest("medClinic"),
          fromManifest("medPharmacy"),
          fromManifest("medAED"),
        ],
      },
      {
        title: "減害服務 Harm Reduction",
        layers: [
          fromManifest("harmReductionNeedle"),
          fromManifest("harmReductionTreatment"),
          fromManifest("harmReductionHivSelftest"),
          fromManifest("harmReductionHivTesting"),
          fromManifest("harmReductionPreventionCenters"),
          // 第二批（依系統鏈：治療 → 預防／減害 → 社會復歸；酒駕事故放「執法治安 › 交通事故」）
          fromManifest("harmReductionAlcohol"),
          fromManifest("harmReductionSmokingCessation"),
          fromManifest("smokeFreePlaces"), // 菸害空間（2026-12-01）
          fromManifest("designatedSmokingAreas"),
          fromManifest("harmReductionInternetAddiction"),
          fromManifest("harmReductionPrep"),
          fromManifest("harmReductionCondomOutlets"),
          fromManifest("harmReductionAntiDrugPharmacies"),
          fromManifest("harmReductionTherapeuticCommunities"),
          fromManifest("harmReductionAftercare"),
        ],
      },
      {
        title: "即時 Emergency",
        layers: [
          fromManifest("erHospital"),
          fromManifest("dengueClusters"), // 台灣圖層延伸 B8（2026-11-22）：R2 每日快照
        ],
      },
      {
        title: "分析",
        layers: [
          fromManifest("medIsochrone"),
          fromManifest("medDesert"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🚒 FIRE 消防
  // ───────────────────────────────────────────────────────────────
  {
    title: "消防 Fire & Rescue",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "消防據點與設備 Fire Stations & Equipment",
        layers: [
          fromManifest("fireStations"),
          fromManifest("fireHydrants"),
          fromManifest("disasterResourceSites"),
          fromManifest("fireworksSites"),
        ],
      },
      {
        title: "事件",
        layers: [
          fromManifest("fireEvents"),
          fromManifest("fireLatest"),
          fromManifest("fire119Live"),
        ],
      },
      {
        title: "分析",
        layers: [
          fromManifest("fireIsochrone"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // ⚠️ HAZARD 災害
  // ───────────────────────────────────────────────────────────────
  {
    title: "災害 Hazard",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "即時警示",
        layers: [
          fromManifest("lifelineAlerts"),
          fromManifest("floodAlerts"),
          fromManifest("weatherAlerts"),
          fromManifest("transitAlerts"),
          fromManifest("safetyAlerts"),
        ],
      },
      {
        title: "地震 / 斷層",
        layers: [
          fromManifest("earthquakes"),
          fromManifest("earthquakeReplay"),
          fromManifest("activeFaults"),
          fromManifest("volcanoHazardPotential"), // 台灣圖層補洞第二批（2026-12-23）
        ],
      },
      {
        title: "土壤液化",
        layers: [
          fromManifest("soilLiquefactionPotential"),
          fromManifest("weakSoilClay0To5"), fromManifest("weakSoilSand0To5"),
          fromManifest("weakSoilClay5To10"), fromManifest("weakSoilSand5To10"),
          fromManifest("weakSoilClay10To20"), fromManifest("weakSoilSand10To20"),
          fromManifest("liquefactionMonitoringSites"),
        ],
      },
      {
        title: "雷暴",
        layers: [
          fromManifest("lightning"),
          fromManifest("lightningCwa"),
        ],
      },
      {
        // 崩塌：大規模崩塌潛勢區＋影響範圍（同一年度版本選單）、省道歷史災情、年度全島崩塌地
        title: "崩塌與山坡地 Landslide & Slopeland",
        layers: [
          fromManifest("landslideDodAreas"),
          fromManifest("landslideDodImpact"),
          fromManifest("debrisFlowPotential"),
          fromManifest("highwayDisasterHistory"),
          fromManifest("landslideAnnual"),
          fromManifest("landslideEventCatalog"),
          fromManifest("largeLandslideSites"),
          fromManifest("landslideSensitiveZones"),
          fromManifest("swcbDisasterPhotoPoints"),
          fromManifest("forestDamLakes"),
          fromManifest("slopelandSwcAct"),
          // G53 批 1（2026-11-09）：水保法管制範圍；2026-12-22 使用者同意從土地使用分區改放這裡
          fromManifest("swcSpecialZones"),
        ],
      },
      {
        title: "淹水 Flooding",
        layers: [
          fromManifest("floodSensor"),
          fromManifest("waterFloodExtreme"),
          fromManifest("floodSensorIsochrone"),
          fromManifest("floodDisasterPointsNcdr"),
          fromManifest("taipeiWaterloggingHistory"),
        ],
      },
      {
        // 山域事故：與「🌲 林業」的步道 / 通訊點 / 山屋 疊圖 = 登山安全敘事
        title: "山域事故 Mountain Rescue",
        layers: [
          fromManifest("mountainRescueIncidents"),
          fromManifest("nationalParkHazardSpots"), // 台灣圖層補洞第一批（2026-12-23）
        ],
      },
      {
        title: "核安",
        layers: [
          fromManifest("nuclearRadiation"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🛡️ CIVIL DEFENSE 民防避難
  // ───────────────────────────────────────────────────────────────
  {
    title: "民防避難 Civil Defense",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "避難設施",
        layers: [
          fromManifest("civilDefenseShelter"),
          fromManifest("disasterShelters"),
        ],
      },
      {
        title: "警報與疏散",
        layers: [
          fromManifest("tsunamiSirens"),
          fromManifest("nuclearEpzEvacuation"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🚓 LAW & ORDER 執法治安（4 子群、16 個 layer）
  // ───────────────────────────────────────────────────────────────
  {
    title: "執法治安 Law & Order",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "警政",
        layers: [
          fromManifest("policeStation"),
          fromManifest("womenChildWarning"),
          fromManifest("speedCamera"),
          fromManifest("speedZoneSegment"),
          fromManifest("techEnforcement"),
          fromManifest("twTaoyuanReportGrid"),
        ],
      },
      {
        title: "警察覆蓋分析",
        layers: [
          fromManifest("policeIsoSubstation"),
          fromManifest("policeIsoPrecinct"),
          fromManifest("policeIsoCityDept"),
        ],
      },
      {
        title: "司法矯正",
        layers: [
          fromManifest("court"),
          fromManifest("prosecutorsOffice"),
          fromManifest("correctionalFacility"),
          fromManifest("courtJurisdiction"),
        ],
      },
      {
        title: "治安態勢",
        layers: [
          fromManifest("theftTaoyuan"),
        ],
      },
      {
        title: "交通事故",
        layers: [
          fromManifest("trafficAccidents2026"),
          fromManifest("trafficAccidents2025"),
          fromManifest("trafficAccidentsTaichungA3"),
          fromManifest("twAccidentHotspots"),
          fromManifest("trafficAccidentYearly"),
          fromManifest("accidentTaipei"),
          fromManifest("a1AccidentRealtime"),
          fromManifest("harmReductionDuiCrashes"),
        ],
      },
      {
        title: "廉政移民海巡",
        layers: [
          fromManifest("investigationBureau"),
          fromManifest("antiCorruptionOffice"),
          fromManifest("immigrationOffice"),
          fromManifest("coastGuardStation"),
        ],
      },
      {
        title: "勞動檢查 Labor Inspection",
        layers: [
          fromManifest("majorOccupationalAccidents"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌤️ ENV 環境氣候
  // ───────────────────────────────────────────────────────────────
  {
    title: "環境氣候 Environment",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "氣象",
        layers: [
          fromManifest("weatherStations"),
          fromManifest("cwaCloudImagery"),
          fromManifest("cwaRadarImagery"),
          fromManifest("temperatureWave"),
          fromManifest("temperatureGrid"),
          fromManifest("cwaUvDaily"),
        ],
      },
      {
        title: "空品",
        layers: [
          fromManifest("aqiImagery"),
          fromManifest("aqiStations"),
          fromManifest("airPollutionControlZones"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("airQualityZones"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("aqiMicroSensors"),
          fromManifest("pm25ManualStations"),
          fromManifest("dioxinStations"),
          fromManifest("tedsGridEmissions"),
        ],
      },
      {
        title: "噪音／聲響 Noise",
        layers: [
          fromManifest("officialNoiseMonitoring"),
          fromManifest("noiseCaptureGrid"),
          fromManifest("noiseControlZones"),
          fromManifest("aviationNoiseZones"),
          fromManifest("noiseEnforcementEvents"),
          fromManifest("soundCameraLocations"),
        ],
      },
      {
        // 台灣圖層延伸 B2（2026-11-20）
        title: "環保標章旅館 Eco-label Hotels",
        layers: [
          fromManifest("ecoLabelHotels"),
        ],
      },
      {
        title: "水質與污水 Water Quality",
        layers: [
          fromManifest("riverRpiStations"),
          fromManifest("waterQualityStations"),
          fromManifest("sewageTreatmentPlants"),
          fromManifest("drinkingWaterProtectionZones"),
          fromManifest("seaWaterQualityStations"),
          fromManifest("riverRpiSegments"),
          fromManifest("waterEffluentLive"),
        ],
      },
      {
        title: "環境污染",
        layers: [
          fromManifest("pollutionFacility"),
          fromManifest("toxicChemicalFacilities"),
          fromManifest("motorcycleInspectionStations"),
          fromManifest("pollutionPenaltyCritical"),
          fromManifest("pollutionPenaltyGeneral"),
          fromManifest("pollutionPenaltyMobile"),
          fromManifest("pollutionSite"),
          fromManifest("pollutionControlZones"),
          fromManifest("pollutionPetitionHotspots"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("incineratorEmissions"),
          fromManifest("cemsStackLive"),
          fromManifest("nuscGammaRadiation"),
        ],
      },
      {
        title: "都市樹木 Urban Trees",
        layers: [
          fromManifest("streetTreesTaipeiDiff"),
          fromManifest("streetTreesTaipei3epoch"),
          fromManifest("streetTreesNational"),
          fromManifest("protectedTreesNational"),
          fromManifest("riversideTreesTaipei"),
          fromManifest("treePitsTaipei"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌊 海洋（atlas 批次 2026-10）
  // ───────────────────────────────────────────────────────────────
  {
    title: "海洋 Marine",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "擱淺 Strandings",
        layers: [
          fromManifest("cetaceanStrandings"),
          fromManifest("seaTurtleStrandings"),
        ],
      },
      {
        title: "海域環境 Marine Environment",
        layers: [
          fromManifest("beachWaterQuality"),
          fromManifest("marineMicroplastics"),
          fromManifest("marinePollutionIncidents"),
          fromManifest("coastOilSensitivity"), // 台灣圖層補洞第二批（2026-12-23）
          // 台灣圖層延伸 B6（2026-11-21）：月幀 raster（年份／月份下拉）
          fromManifest("twMarineHeatwaves"),
          fromManifest("twCoralBleachingHeatStress"),
        ],
      },
      {
        title: "調查站網 Survey Sites",
        layers: [
          fromManifest("namrEdnaSurveySites"),
          fromManifest("marineEcologicalMonitoringSites"),
          // 台灣圖層延伸 B3（2026-11-20）：浮標站位清單，5 座與氣象署資料浮標同址
          fromManifest("namrBuoys"),
        ],
      },
      {
        // 台灣圖層延伸 B8（2026-11-22）：R2 即時快照，可疊 AIS 船舶
        title: "航行安全 Navigation Safety",
        layers: [
          fromManifest("navNotices"),
        ],
      },
      {
        title: "海域保護與漁業 Protected Areas & Fisheries",
        layers: [
          fromManifest("coastalAreaExtents"),
          fromManifest("openFishingLocations"),
          fromManifest("iOceanSightings"),
          fromManifest("iOceanFishing"),
          fromManifest("artificialReefCenters"),
          fromManifest("protectedReefCenters"),
          fromManifest("setNetFishingAreas"),
          fromManifest("exclusiveFisheryRightAreas"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 💧 WATER 水資源
  // ───────────────────────────────────────────────────────────────
  {
    title: "水資源 Water",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "水位與雨量 Water Level & Rainfall",
        layers: [
          fromManifest("waterMonitorStations"),
          fromManifest("rainGauge"),
          fromManifest("riverLevel"),
          fromManifest("iotWraRiver"),
          fromManifest("taoyuanWaterLevel"),
          fromManifest("taipeiSewer"),
          fromManifest("precipRaster"),
        ],
      },
      {
        title: "海象觀測 Marine Observation",
        layers: [
          fromManifest("marineObservationCwa"),
          fromManifest("marineObservationIsohe"),
          fromManifest("tideSwellAlerts"), // 台灣圖層延伸 B8（2026-11-22）：與 CWA 測站同址，疊著看觀測值
        ],
      },
      {
        title: "河川與湖泊 Rivers & Lakes",
        layers: [
          fromManifest("waterBasins"),
          fromManifest("waterRivers"),
          fromManifest("lakesPondsOsm"),
        ],
      },
      {
        title: "水庫與地下水 Reservoirs & Groundwater",
        layers: [
          fromManifest("waterReservoirs"),
          fromManifest("groundwaterWells"),
          fromManifest("droughtWells"), // 台灣圖層補洞第二批（2026-12-23）
          fromManifest("groundwater"),
          fromManifest("groundwaterRechargeZones"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("waterProtectionZones"),
        ],
      },
      {
        // G16（2026-10-24）：台水官方名冊；「水利設施」群組的同名圖層是 OSM，可能畫到同一座淨水場
        title: "自來水（台水）",
        layers: [
          fromManifest("twcWaterFacilities"),
          fromManifest("twcServiceOffices"),
        ],
      },
      {
        title: "水利設施 Water Facilities",
        layers: [
          fromManifest("waterFacilities"),
          fromManifest("waterLevees"),
          fromManifest("waterCanals"),
          fromManifest("waterDetentionBasins"),
          fromManifest("stormDrainage"), // G29 方向 C／TWL-5（2026-12-02）：雨水下水道管網，管寬依真實管徑（Day 14 1:1 地圖）
          fromManifest("taipeiEvacuate"),
          fromManifest("taipeiPumb"),
          fromManifest("iotWraStructure"),
          fromManifest("wraFloodgatesCentral"),
          fromManifest("wraCentralDrainage"),
          fromManifest("irrigationWaterQuality"), // 台灣圖層補洞第二批（2026-12-23）
          fromManifest("iowStructureMonitoring"),
          fromManifest("wraDredgingPoints"),
          fromManifest("wraDisasterCctv"),
          fromManifest("wraEcologySurveySites"),
        ],
      },
      {
        title: "地層下陷與海堤 Land Subsidence & Seawalls",
        layers: [
          fromManifest("landSubsidenceStations"),
          fromManifest("landSubsidenceCumulative"),
          fromManifest("landSubsidenceRate"),
          fromManifest("seawallZones"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 📡 COMMUNICATIONS 通訊（獨立 rail tab「世界」專屬）
  // ───────────────────────────────────────────────────────────────
  {
    title: COMMUNICATIONS_THEME_TITLE,
    country: "WORLD",
    defaultCollapsed: true,
    groups: [
      {
        title: "全球骨幹 Global Backbone",
        layers: [
          fromManifest("submarineCables"),
          fromManifest("landingStations"),
        ],
      },
      {
        title: "網路互連 Internet Exchange",
        layers: [
          fromManifest("internetExchangePoints"),
        ],
      },
      {
        title: "群眾無線站點 Crowdsourced Wireless Sites",
        layers: [fromManifest("osmCommunicationSites")],
      },
      {
        title: "量測節點 Measurement Nodes",
        layers: [fromManifest("ripeAtlasProbes")],
      },
      {
        title: "網路效能格網 Network Performance Grid",
        layers: [
          fromManifest("ooklaMobilePerformance"),
          fromManifest("ooklaFixedPerformance"),
        ],
      },
    ],
  },

  // 📡 台灣「通訊」（2026-10-28 國家主體化 §8：Ookla 台灣細格自世界「全球通訊」移入）
  {
    title: TAIWAN_TELECOM_THEME_TITLE,
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "網路效能格網 Network Performance Grid",
        layers: [
          fromManifest("ooklaMobileTaiwan"),
          fromManifest("ooklaFixedTaiwan"),
        ],
      },
      {
        // G53 批 2／3（2026-11-10）：廣播發射站（FM／AM）與 NCC 電波監測站
        title: "廣播與電波 Broadcast",
        layers: [
          fromManifest("broadcastTransmitters"),
        ],
      },
      {
        // 台灣圖層延伸 B2（2026-11-20）
        title: "山區行動通訊 Mountain Mobile",
        layers: [
          fromManifest("mountainMobileImprovement"),
        ],
      },
      {
        // 通訊缺口補資料（2026-12-01）
        title: "公共 Wi-Fi Public Wi-Fi",
        layers: [
          fromManifest("itaiwanHotspots"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌍 GLOBAL CLIMATE 全球氣候
  // ───────────────────────────────────────────────────────────────
  {
    title: "全球氣候 Global Climate",
    country: "WORLD",
    defaultCollapsed: true,
    groups: [
      {
        title: "事件",
        layers: [
          fromManifest("earthquakesGlobal"),
          fromManifest("typhoonTracks"),
          fromManifest("typhoonAgencyForecasts"),
        ],
      },
      {
        title: "預報場（GFS 風場 / CMEMS 海流 / CAMS 沙塵）",
        layers: [
          fromManifest("windField"),
          fromManifest("oceanCurrents"),
          fromManifest("dustForecast"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌾 AGRICULTURE 農業
  // ───────────────────────────────────────────────────────────────
  {
    title: "農業 Agriculture",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "農產銷售與農旅 Produce Sales & Agritourism",
        layers: [
          fromManifest("agriPOI"),
          fromManifest("agriRetail"),
          fromManifest("agriProduceWholesale"),
          fromManifest("agriWholesaleMarket"),
        ],
      },
      {
        title: "畜牧 Livestock",
        layers: [
          fromManifest("livestockFarmPig"),
          fromManifest("livestockFarmChicken"),
          fromManifest("livestockFarmCattle"),
          fromManifest("livestockFarmDuck"),
          fromManifest("livestockFarmGoose"),
          fromManifest("livestockFarmSheep"),
          fromManifest("livestockFarmOther"),
          fromManifest("livestockSlaughter"),
          fromManifest("livestockFeed"),
          fromManifest("livestockMarket"),
        ],
      },
      {
        title: "養殖漁業 Aquaculture",
        layers: [
          fromManifest("aquaculturePonds"),
          fromManifest("aquacultureZone"),
          fromManifest("aquacultureCageNet"),
          fromManifest("aquacultureWaterSatellite"),
          fromManifest("aquacultureWaterSatelliteMoa"),
          fromManifest("aquacultureWaterUnion"),
          fromManifest("aquacultureIntegrated"),
        ],
      },
      {
        title: "農地與農路 Farmland & Farm Roads",
        layers: [
          fromManifest("agriculture"),
          fromManifest("agriLeisureFarmZones"),
          fromManifest("farmRoads"),
        ],
      },
      {
        title: "土壤",
        layers: [
          fromManifest("agriSoil"),
          fromManifest("agriSoilFertility"),
          fromManifest("agriCropSuitability"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🐾 ANIMAL WELFARE 動物福利
  // ───────────────────────────────────────────────────────────────
  {
    title: "動物福利 Animal Welfare",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "認領養與收容 Adoption & Shelter",
        layers: [fromManifest("animalAdoption")],
      },
      {
        title: "收容成果與壓力",
        layers: [fromManifest("animalShelterPressure")],
      },
      {
        title: "服務據點 Service Points",
        layers: [fromManifest("animalWelfarePoints")],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌲 FORESTRY 林業
  // ───────────────────────────────────────────────────────────────
  {
    title: "林業 Forestry",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "林班與林型 Compartments & Forest Types",
        layers: [
          fromManifest("forestCompartments"),
          fromManifest("forestFlatParks"),
          fromManifest("vegetationForestTypes"),
        ],
      },
      {
        title: "樹冠 Canopy",
        layers: [
          fromManifest("canopyHeight"),
          fromManifest("canopyGiants"),
        ],
      },
      {
        title: "步道與山屋 Trails & Mountain Huts",
        layers: [
          fromManifest("hikingTrails"),
          fromManifest("forestTrailSigns"),
          fromManifest("forestSignalPoints"),
          fromManifest("mountainHuts"),
          fromManifest("forestEducationCenters"),
        ],
      },
      {
        title: "林道、鐵路與工程 Forest Roads, Railway & Works",
        layers: [
          fromManifest("forestRoads"),
          fromManifest("forestAlishanRail"),
          fromManifest("forestTreatmentWorks"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🌿 CONSERVATION 自然保育（TWL-12，2026-11-08：從海洋、環境氣候、觀光、農業、林業、交通集中過來）
  // 水源保護區兩層刻意留在水資源；擱淺、魚礁、漁業、生態調查站留在海洋。
  // ───────────────────────────────────────────────────────────────
  {
    title: "自然保育 Conservation",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        // 自然保留區、野生動物保護區含陸域（說明寫「不限海域」）
        title: "保護區 Protected Areas",
        layers: [
          fromManifest("natureReserves"),
          fromManifest("geologicalHeritageZones"), // 台灣圖層補洞第一批（2026-12-23）
          fromManifest("wildlifeProtectedAreas"),
          fromManifest("marineWildlifeAreas"),
          fromManifest("nationalParks"),
          fromManifest("nationalParkZoning"), // 台灣圖層補洞第二批（2026-12-23）
        ],
      },
      {
        title: "濕地 Wetlands",
        layers: [
          fromManifest("importantWetlands"),
          fromManifest("importantWetlandZones"),
        ],
      },
      {
        title: "綠網與生態 Ecological Networks",
        layers: [
          fromManifest("ecoNetworkZones"),
          fromManifest("forestWildlife"),
          fromManifest("freewayEcoSensitive"),
          fromManifest("freewayRoadkill"), // 國道靜態批（2026-11-24）
          fromManifest("freewayEcoFacilities"),
          fromManifest("freewayEcoSurveyFlora"),
          fromManifest("freewayEcoSurveyFauna"),
        ],
      },
      {
        title: "森林保育 Forest Conservation",
        layers: [
          fromManifest("forestReserve"),
          fromManifest("forestRecreation"),
        ],
      },
      {
        // 台灣圖層延伸 B3（2026-11-20）
        title: "水土保持 Soil & Water Conservation",
        layers: [
          fromManifest("swcEcoCheckZones"),
          fromManifest("swcOutdoorClassrooms"),
        ],
      },
      {
        title: "物種調查 Species Surveys",
        layers: [
          fromManifest("npSpeciesSites"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🛰️ SPACE 太空
  // ───────────────────────────────────────────────────────────────
  {
    title: "太空 Space",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "台灣",
        layers: [
          fromManifest("satellitesTaiwan"),
        ],
      },
      {
        title: "中國",
        layers: [
          fromManifest("satellitesYaogan"),
          fromManifest("satellitesJilin"),
          fromManifest("satellitesGaofen"),
          fromManifest("satellitesTJS"),
          fromManifest("satellitesBeidou"),
          fromManifest("satellitesShiyan"),
        ],
      },
      {
        title: "國際偵察",
        layers: [
          fromManifest("satellitesUSA"),
          fromManifest("satellitesJapan"),
          fromManifest("satellitesRussia"),
          fromManifest("satellitesIndia"),
          fromManifest("satellitesKorea"),
          fromManifest("satellitesFrance"),
          fromManifest("satellitesGermany"),
          fromManifest("satellitesItaly"),
          fromManifest("satellitesIsrael"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🛰 SITUATION 情勢 — 每日回顧型的情勢內容（非秒級即時）
  // ───────────────────────────────────────────────────────────────
  {
    title: "情勢 Situation",
    country: "TW",
    defaultCollapsed: true,
    groups: [
      {
        title: "事件",
        layers: [
          fromManifest("newsEvents"),
        ],
      },
      {
        title: "軍事",
        layers: [
          fromManifest("plaActivity"),
          fromManifest("vesselWatch"),
          fromManifest("firingNoticeAreas"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🗳 POLITICS 政治 — 選舉活動等（站主限定的研究原型）
  // ───────────────────────────────────────────────────────────────
  {
    title: "政治 Politics",
    country: "TW",
    defaultCollapsed: true,
    // 選舉統計（electionStatisticsRecipes，subgroup「選舉」）併在點位圖層之後：一屆選舉一列，列內下拉切指標×層級
    groups: mergeAtlasGroups([
      {
        title: "選舉",
        layers: [
          fromManifest("electionEvents2026"),
          fromManifest("pollingStations2024"),
          fromManifest("councilDistricts2026"),
          fromManifest("legislativeDistricts11"), // 台灣圖層補洞第二批（2026-12-23）
        ],
      },
    ], atlasGisThemeGroups("政治 Politics")),
  },

  // ───────────────────────────────────────────────────────────────
  // 🌍 GLOBAL SITUATION / ENVIRONMENT（世界 rail 專屬；不再以泛稱「世界」包組）
  // ───────────────────────────────────────────────────────────────
  {
    title: GLOBAL_SITUATION_THEME_TITLE,
    country: "WORLD",
    defaultCollapsed: true,
    groups: [
      {
        title: "重大事件 Major Events",
        layers: [
          fromManifest("globalEvents"),
        ],
      },
    ],
  },
  {
    title: GLOBAL_ENVIRONMENT_THEME_TITLE,
    country: "WORLD",
    defaultCollapsed: true,
    groups: [
      {
        title: "廢棄物觀測 Waste Observations",
        layers: [
          fromManifest("worldTrashDebris"),
        ],
      },
      {
        title: "夜間燈光 Night Lights",
        layers: [
          fromManifest("gibsNightLights"),
        ],
      },
      {
        title: "海洋生態 Marine Ecosystems",
        layers: [
          fromManifest("coralReefDistribution"),
          fromManifest("allenCoralAtlas"),
        ],
      },
      {
        title: "雪地休閒 Winter Recreation",
        layers: [
          fromManifest("worldSkiAreas"),
          fromManifest("worldSkiRuns"),
          fromManifest("worldSkiLifts"),
        ],
      },
    ],
  },

  {
    title: "全球海事 Global Maritime",
    country: "WORLD",
    defaultCollapsed: true,
    groups: [
      {
        title: "船舶",
        layers: [
          fromManifest("aisstreamVessels"),
          fromManifest("pelyrVessels"),
          fromManifest("gfwVesselPresence"),
          fromManifest("gfwHourlyGrid"),
          fromManifest("gfwHourlyTracks"),
          fromManifest("gfwFishingEffort"),
          fromManifest("gfwDarkVessels"),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🧪 SIMULATION 模擬（獨立 rail tab「模擬」專屬，站主限定；桌機主 Layers panel 排除這批主題）
  //    D-6：只搬 bridgeResilienceTwinCity，全臺橋梁（BSS）兩層留在交通「橋梁研究（進行中）」。
  // ───────────────────────────────────────────────────────────────
  {
    title: "雙北跨河橋梁中斷",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "橋梁中斷", layers: [fromManifest("bridgeResilienceTwinCity")] }],
  },
  {
    // 公車擁擠模擬（simulation PLAN Phase 2 第一刀）：公開 TDX 衍生的本機靜態檔，站主限定只做 UI 鎖。
    title: "臺北 307 走廊公車擁擠",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "公車擁擠", layers: [fromManifest("busCrowdingSim")] }],
  },
  {
    // 交通可及性（G28 P5，2026-11-01）：公開模擬資料家族，匿名訪客也看得到（使用者改 D-1）。
    title: "全台交通可及性",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "交通可及性", layers: [fromManifest("transitReachGrid"), fromManifest("transitReachPlayback")] }],
  },
  {
    // 雙北大眾運輸可及性（transit_access P1＋P2，2026-11-03）：公開模擬資料家族，同全台交通可及性人人可見。
    title: "雙北大眾運輸可及性",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "大眾運輸可及性", layers: [fromManifest("transitAccessGrid"), fromManifest("transitAccessPlayback")] }],
  },
  {
    // 雙北國道逐車模擬（2026-11-04 使用者拍板正式可見）：公開模擬資料家族 sim/v1/freeway_tdcs，同交通可及性人人可見；跟全站時間軸。
    title: "雙北國道逐車模擬",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "國道逐車", layers: [fromManifest("freewayTdcsSim")] }],
  },
  {
    // 30 天地圖挑戰（2026-11-04）：每日一題的地圖作品，Day 4 群聚四層；公開靜態 GeoJSON，人人可見。
    title: "30 天地圖挑戰",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{
      title: "Day 4 群聚 Clusters",
      layers: [fromManifest("mapchallengeDay04Population"), fromManifest("mapchallengeDay04Facility"), fromManifest("mapchallengeDay04Overlap"), fromManifest("mapchallengeDay04ScaleTcCh")],
    }, {
      title: "Day 5 視野 Perspectives",
      layers: [fromManifest("mapchallengeDay05SeaView"), fromManifest("mapchallengeDay05SeaViewRuns")],
    }, {
      title: "Day 6 復古 Vintage",
      layers: [fromManifest("mapchallengeDay06Coast"), fromManifest("mapchallengeDay06Taipei1932"), fromManifest("mapchallengeDay06Temples1921"), fromManifest("mapchallengeDay06Lighthouses")],
    }, {
      title: "Day 8 烏托邦 Utopia",
      layers: [fromManifest("mapchallengeDay08Access"), fromManifest("mapchallengeDay08Parks"), fromManifest("mapchallengeDay08Sites"), fromManifest("mapchallengeDay08Plan1955")],
    }, {
      title: "Day 9 城鄉 Urban-rural",
      layers: [fromManifest("mapchallengeDay09UrbanRural")],
    }, {
      title: "Day 15 由內而外 Inside Out",
      layers: [fromManifest("mapchallengeDay15Human"), fromManifest("mapchallengeDay15Eco"), fromManifest("mapchallengeDay15Quadrant")],
    }, {
      title: "Day 17 光與暗 Light & dark",
      layers: [fromManifest("mapchallengeDay17DarkSky"), fromManifest("mapchallengeDay17DarkRoads"), fromManifest("mapchallengeDay17NightFall"), fromManifest("mapchallengeDay17LedShare")],
    }, {
      title: "Day 19 氣味 Smell",
      layers: [fromManifest("mapchallengeDay19Complaints"), fromManifest("mapchallengeDay19Potential"), fromManifest("mapchallengeDay19Penalties")],
    }, {
      title: "Day 21 開放街圖 OSM",
      layers: [fromManifest("mapchallengeDay21OsmRoads")],
    }, {
      title: "Day 23 味覺 Taste",
      layers: [fromManifest("mapchallengeDay23TasteTerms"), fromManifest("mapchallengeDay23TasteVariants"), fromManifest("mapchallengeDay23TastePlaces"), fromManifest("mapchallengeDay23TasteForeign"), fromManifest("mapchallengeDay23TasteKr"), fromManifest("mapchallengeDay23TasteGb"), fromManifest("mapchallengeDay23TasteJp")],
    }],
  },
  {
    // 衛星植被擾動（實驗，2026-12-09）：NASA OPERA DIST 植被擾動，站主限定（manifest topics OWNER_ONLY；只是 UI 鎖，圖磚是 NASA 公開網址）。
    title: "衛星植被擾動（實驗）",
    country: "SIM",
    defaultCollapsed: true,
    groups: [{ title: "植被擾動 Vegetation Disturbance", layers: [fromManifest("operaDistAnnual"), fromManifest("operaDistAlert"), fromManifest("operaDistEvents"), fromManifest("operaDistQuake")] }],
  },

  // ───────────────────────────────────────────────────────────────
  // 🗾 JAPAN 日本（獨立 rail tab「日本」專屬；桌機主 Layers panel 排除這批主題）
  //    tab 抬頭已是「日本 Japan」，故不再多包一層「日本」主題 ——
  //    行政區 / 交通 / 教育 / 人口 / 宗教 直接當頂層主題並列（比照世界 tab 多主題）。
  //    2026-10-03 使用者決定：日本主題一律預設收合，與台灣一致。
  // ───────────────────────────────────────────────────────────────
  // 2026-10-26 重整：日本主題改用台灣的主題系統（主題 title＝台灣主題的中文短名，群組名沿用台灣原字串）；
  // 日本特有群組：火山、積雪、季節觀測、自來水。避難場所依使用者決定併入「災害／避難設施」，不另設民防避難主題。
  {
    title: "底圖",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("jpAdminPrefecture"), fromManifest("jpAdminBoundaries")] },
      { title: "建成環境", layers: [fromManifest("jpBuildingHeight")] },
      { title: "土地使用分區 Zoning", layers: [fromManifest("jpZoningUseDistricts")] },
      { title: "地形", layers: [fromManifest("jpGsiHillshade"), fromManifest("jpGsiRelief")] },
    ],
  },
  {
    title: "交通",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("jpStations"), fromManifest("jpBusStops"), fromManifest("jpHighwayBusStops"), fromManifest("jpSharedBikes")] },
      { title: "歷史軌跡", layers: [fromManifest("jpHistoricalFlightTrails")] },
      { title: "路網", layers: [fromManifest("jpRailways"), fromManifest("jpExpressways"), fromManifest("jpMajorRoads"), fromManifest("jpMunicipalRoads"), fromManifest("jpBusRoutes"), fromManifest("jpFerryOsm")] },
      { title: "樞紐節點", layers: [fromManifest("jpAirports"), fromManifest("jpPortsGsi"), fromManifest("jpPortBerths"), fromManifest("jpNavMarks")] },
    ],
  },
  {
    title: "人口社經",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "人口分布", layers: [fromManifest("jpPopulationMesh1km"), fromManifest("jpDid")] }],
  },
  {
    title: "基礎建設",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "公共設施", layers: [fromManifest("jpPublicOffices")] }],
  },
  {
    title: "教育",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "學校 Schools", layers: [fromManifest("jpSchools")] }],
  },
  {
    title: "社福長照",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "住宿照顧", layers: [fromManifest("jpCareResidential"), fromManifest("jpWelfareDisability")] },
      { title: "長照與托育", layers: [
        fromManifest("jpCarePlanning"), fromManifest("jpCareHomeVisit"), fromManifest("jpCareDayServices"),
        fromManifest("jpCareCombined"), fromManifest("jpCareEquipment"), fromManifest("jpWelfareChild"),
      ] },
    ],
  },
  {
    title: "宗教",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("jpReligionGsi"), fromManifest("jpReligionOsm"), fromManifest("jpReligionWikidata")] }],
  },
  {
    title: "運動休閒",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "滑雪 Ski", layers: [fromManifest("jpSkiAreas"), fromManifest("jpSkiRuns"), fromManifest("jpSkiLifts"), fromManifest("jpSkiAreasSkimap")] }],
  },
  {
    title: "觀光",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "自然公園 Natural Parks", layers: [fromManifest("jpNationalParksMoe"), fromManifest("jpNaturalParkAreas2015")] },
      ...localResearchGroup("玩・自然 Nature", [
        "jpNaturalParksNational", "jpNaturalParksQuasiNational", "jpNaturalParksPrefectural",
      ]),
      { title: "玩・人文 Heritage", layers: [
        fromManifest("jpWorldHeritageCultural"), fromManifest("jpWorldHeritageNatural"),
        ...(IS_PRODUCTION ? [] : [fromManifest("jpWorldNaturalHeritageHistorical")]),
      ] },
      { title: "住・食 Stay & Eat", layers: [
        fromManifest("jpAccommodationCanonical"), fromManifest("jpAccommodationDensity"),
        fromManifest("jpAccommodationJta"), fromManifest("jpAccommodationLocal"), fromManifest("jpAccommodationOsm"),
      ] },
    ],
  },
  {
    title: "醫療",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [
        fromManifest("jpMedicalHospitals"), fromManifest("jpMedicalClinics"), fromManifest("jpMedicalDental"),
        fromManifest("jpMedicalMaternity"), fromManifest("jpMedicalPharmacies"),
      ] },
      { title: "分析", layers: [
        fromManifest("jpMedicalAreasPrimary"), fromManifest("jpMedicalAreasSecondary"), fromManifest("jpMedicalAreasTertiary"),
      ] },
    ],
  },
  {
    title: "災害",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "即時警示", layers: [fromManifest("jmaWarnings")] },
      { title: "地震 / 斷層", layers: [fromManifest("jmaQuakes")] },
      { title: "火山", layers: [fromManifest("jmaVolcanoes")] },
      { title: "雷暴", layers: [fromManifest("jmaLightning")] },
      { title: "崩塌 Landslide", layers: [fromManifest("jpLandslideWarningAreas"), fromManifest("jpLandslidePrevention"), fromManifest("jpSteepSlope"), fromManifest("jpDisasterRisk"), fromManifest("jmaRiskLand"), fromManifest("jmaAnaRiskLandHours")] },
      { title: "淹水 Flooding", layers: [
        fromManifest("jpWaterFloodHazard"), fromManifest("jpInlandFloodAreas"), fromManifest("jpTsunamiHazard"), fromManifest("jpStormSurgeHazard"), fromManifest("jmaRiskFlood"), fromManifest("jmaRiskInund"), fromManifest("jmaAnaRiskInundHours"),
      ] },
      { title: "避難設施", layers: [fromManifest("jpEvacuationSites")] },
    ],
  },
  {
    title: "執法治安",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("jpPoliceFacilities")] },
      { title: "交通事故", layers: [fromManifest("jpTrafficAccidents2025")] },
    ],
  },
  {
    title: "環境氣候",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "氣象", layers: [
        fromManifest("jmaAmedas"), fromManifest("jmaWbgt"), fromManifest("jmaRadar"), fromManifest("jmaRasrf"),
        fromManifest("jmaAnaRainDays"), fromManifest("jmaHimawari"), fromManifest("jmaUvIndex"),
      ] },
      { title: "積雪", layers: [
        fromManifest("jmaSnowDepth"), fromManifest("jpSnowStationSeasonal"), fromManifest("jpSnowNormals1km"), fromManifest("gibsSnowCover"), fromManifest("jmaAnaSnowFirst"), fromManifest("jmaAnaSnowDays"),
      ] },
      { title: "季節觀測", layers: [
        fromManifest("jmaSakura"), fromManifest("jmaAutumnLeaves"), fromManifest("jmaSnowcap"), fromManifest("jmaRainySeason"),
      ] },
      { title: "空品", layers: [fromManifest("jmaKosa")] },
      { title: "水質與污水 Water Quality", layers: [fromManifest("jpWaterQualityStations"), fromManifest("jpWaterSewerFacilities")] },
    ],
  },
  {
    title: "海洋",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "海域環境 Marine Environment", layers: [fromManifest("jmaSst"), fromManifest("jmaSeaIce")] },
      { title: "海域保護與漁業 Protected Areas & Fisheries", layers: [
        fromManifest("jpMarineEbsaCoastal"),
        fromManifest("jpWildlifeProtectionMoe"),
        ...(IS_PRODUCTION ? [] : [
          "jpNatureConservationArea", "jpPrimitiveNatureEnvironmentArea", "jpNatureConservationSpecialDistrict",
          "jpWildlifeProtectionNational", "jpWildlifeSpecialProtectionDistrict", "jpWildlifeSpecialProtectionDesignatedArea",
          "jpRamsarSites",
        ].map((key) => fromManifest(key as ManifestKey))),
      ] },
    ],
  },
  {
    title: "水資源",
    country: "JP",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [
        fromManifest("jpWaterDams"), fromManifest("jpWaterNilimDams"), fromManifest("jpWaterLevelStations"),
        fromManifest("jpWaterGroundwaterSites"), fromManifest("jpWaterAgriculturalPonds"),
      ] },
      { title: "面 / 線", layers: [fromManifest("jpWaterRivers"), fromManifest("jpWaterLakes")] },
      { title: "自來水", layers: [
        fromManifest("jpWaterSupplyFacilities"), fromManifest("jpWaterSupplyAreas"), fromManifest("jpWaterLocalFacilities"),
      ] },
    ],
  },
  {
    title: "林業",
    country: "JP",
    defaultCollapsed: true,
    groups: [{ title: "分區", layers: [fromManifest("jpNationalForests"), fromManifest("jpCanopyHeight"), fromManifest("jpForestOsm")] }],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇫🇷 法國（2026-10-28 國家主體化 §8：ANFR 自世界「全球通訊」移入；title 照日本做法用中文短名）
  // 2026-12-05 第 0–6 波 34 層（本土＋5 海外省，101 省；規格在 src/countries/fr/frDataLayers.ts）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("frAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("frPopulation")] },
    ],
  },
  {
    title: "交通",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "鐵路", layers: [fromManifest("frSncfStations"), fromManifest("frRailways")] },
      { title: "機場與港口", layers: [fromManifest("frAirports"), fromManifest("frPorts")] },
      { title: "道路", layers: [fromManifest("frMainRoads"), fromManifest("frTrafficCounts")] },
      { title: "交通事故", layers: [fromManifest("frRoadAccidents")] },
    ],
  },
  {
    title: "能源",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "發電", layers: [fromManifest("frPowerPlants"), fromManifest("frPowerCapacity")] },
      { title: "電網", layers: [fromManifest("frPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("frWindTurbines")] },
      { title: "油氣", layers: [fromManifest("frGasPipelines")] },
      { title: "加油站", layers: [fromManifest("frFuelStations")] },
      { title: "充電站", layers: [fromManifest("frEvCharging")] },
    ],
  },
  {
    title: "災害",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "核能", layers: [fromManifest("frNuclearSites")] },
      { title: "地震", layers: [fromManifest("frEarthquakes"), fromManifest("frSeismicZones")] },
      { title: "坡地災害", layers: [fromManifest("frLandslides")] },
      { title: "地層下陷", layers: [fromManifest("frClayShrinkSwell")] },
    ],
  },
  {
    title: "水資源",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "水文測站", layers: [fromManifest("frHydroStations")] },
      { title: "水質與污水", layers: [fromManifest("frWaterQualityStations")] },
      { title: "水利設施", layers: [fromManifest("frCoastalStructures")] },
      { title: "地下水", layers: [fromManifest("frGroundwaterStations")] },
      { title: "取水", layers: [fromManifest("frWaterIntakes")] },
    ],
  },
  {
    title: "自然保育",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("frParks"), fromManifest("frNatureReserves"), fromManifest("frNatura2000")] },
      { title: "濕地", layers: [fromManifest("frRamsar")] },
      { title: "關鍵棲地", layers: [fromManifest("frBiotopeProtection")] },
    ],
  },
  {
    title: "教育",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("frSchools")] },
      { title: "高等教育", layers: [fromManifest("frHigherEd")] },
    ],
  },
  {
    title: "醫療",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("frHealthFacilities")] },
      { title: "急救", layers: [fromManifest("frDefibrillators")] },
    ],
  },
  {
    title: "社福長照",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "社福機構", layers: [fromManifest("frSocialCare")] },
    ],
  },
  {
    title: "執法治安",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("frFireStations")] },
      { title: "警政", layers: [fromManifest("frPolice")] },
      { title: "司法", layers: [fromManifest("frJustice")] },
    ],
  },
  {
    title: "文化",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "博物館", layers: [fromManifest("frMuseums")] },
      { title: "圖書館", layers: [fromManifest("frLibraries")] },
      { title: "文化場所", layers: [fromManifest("frCultureVenues")] },
      { title: "文化資產", layers: [fromManifest("frHeritage")] },
    ],
  },
  {
    title: "殯葬",
    country: "FR",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("frCemeteries")] },
    ],
  },
  {
    title: FRANCE_TELECOM_THEME_TITLE,
    country: "FR",
    defaultCollapsed: true,
    groups: [
      {
        title: "官方無線站點 Official Wireless Sites",
        layers: [fromManifest("anfrWirelessSites")],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇰🇷 南韓（2026-10-31 南韓第 0 波：行政邊界；之後各波照台灣主題名登記）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("krAdminBoundaries")] },
      // 第 6 波：比照台灣「底圖 › 海域界線」（陸域行政界之外的海域法定界線）
      { title: "海域界線", layers: [fromManifest("krTerritorialSea"), fromManifest("krEezZones")] },
      { title: "海岸線 Coastline", layers: [fromManifest("krCoastline")] },
      // 第 10 波 C005：首爾用途地域比照台灣 urbanZoning*、日本 jpZoningUseDistricts 的「底圖 › 土地使用分區 Zoning」（DISPLAY_ONLY）
      { title: "土地使用分區 Zoning", layers: [fromManifest("krSeoulZoning")] },
    ],
  },
  // 第 6 波：人口網格（GHSL），比照台灣、日本「人口社經 › 人口分布」
  {
    title: "人口社經",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "人口分布", layers: [fromManifest("krPopulationH3")] }],
  },
  // 南韓第 3–5 波：主題與群組比照台灣同類（水資源 › 點位／面 / 線、海洋 › 海域環境、交通 › 場站／路網、林業 › 分區／點位／線；
  // 海岸型態台灣無同類，比照英國歸「災害 › 海岸侵蝕」）
  {
    title: "災害",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "海岸侵蝕", layers: [fromManifest("krCoastalErosionFacilities"), fromManifest("krErosionShoreline"), fromManifest("krErosionZones")] },
      // 第 7 波 C074：比照日本 jpEvacuationSites 的「災害 › 避難設施」
      { title: "避難設施", layers: [fromManifest("krCivilDefenseShelters"), fromManifest("krCivilDefenseWater")] },
    ],
  },
  {
    title: "海洋",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "海域環境", layers: [fromManifest("krMarinePollutionIncidents"), fromManifest("krMarineEnvSites"), fromManifest("krSurveySites")] },
      { title: "海域保護與漁業 Protected Areas & Fisheries", layers: [fromManifest("krMarineProtectedAreas"), fromManifest("krFishingGrounds"), fromManifest("krFishingPorts"), fromManifest("krArtificialReefs")] },
    ],
  },
  {
    title: "水資源",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("krWaterLevelStations"), fromManifest("krWaterQualityStations"), fromManifest("krSluiceGates")] },
      { title: "面 / 線", layers: [fromManifest("krRiversOsm"), fromManifest("krCatchments")] },
    ],
  },
  {
    // 第 1 波：群組比照台灣「交通 Move」——場站、路網、樞紐節點（機場、港口）；第 3–5 波加入自行車站、停車場、橋梁、取締攝影機等
    title: "交通",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("krBusStops"), fromManifest("krRailStations"), fromManifest("krPublicBicycleStations"), fromManifest("krSeoulSubwayCongestion"), fromManifest("krParkingLots"), fromManifest("krBicycleParking")] },
      { title: "路網", layers: [fromManifest("krNationalRoads"), fromManifest("krRailLines"), fromManifest("krBridges"), fromManifest("krSpeedCameras"), fromManifest("krChildProtectionZones")] },
      { title: "樞紐節點", layers: [fromManifest("krAirports"), fromManifest("krPorts"), fromManifest("krUlvAirspace")] },
    ],
  },
  {
    // 第 1 波：群組比照台灣「能源 Energy」——電力 · 廠、電力 · 電網、再生能源、石化 · 加油站、石化 · 油氣
    title: "能源",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("krPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("krPowerLines"), fromManifest("krSubstations"), fromManifest("krPowerTowers")] },
      { title: "再生能源", layers: [fromManifest("krRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("krFuelStations")] },
      { title: "石化 · 油氣", layers: [fromManifest("krOilGas")] },
    ],
  },
  {
    title: "環境氣候",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "都市樹木 Urban Trees", layers: [fromManifest("krStreetTrees"), fromManifest("krProtectedTrees")] },
      // 第 9 波 C091：比照台灣、英國、愛爾蘭「噪音／聲響 Noise」
      { title: "噪音／聲響 Noise", layers: [fromManifest("krNoiseSites")] },
    ],
  },
  // 第 6 波：比照台灣「運動休閒 › 運動場館／公園 Parks」與「殯葬 › 墓區範圍」
  {
    title: "運動休閒",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("krSportsFacilities")] },
      { title: "公園 Parks", layers: [fromManifest("krUrbanParks")] },
      { title: "滑雪 Ski", layers: [fromManifest("krSkiAreas"), fromManifest("krSkiRuns"), fromManifest("krSkiLifts"), fromManifest("krSkiAreasSkimap")] },
    ],
  },
  {
    title: "殯葬",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "墓區範圍", layers: [fromManifest("krCemeteriesOsm")] }],
  },
  // 第 7 波：比照台灣「教育 › 學校 Schools／學區 District」「醫療 › 點位」「消防 › 點位」（英國同）
  {
    title: "教育",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "學校 Schools", layers: [fromManifest("krSchools")] },
      { title: "學區 District", layers: [fromManifest("krSchoolDistricts"), fromManifest("krHsZones")] },
    ],
  },
  {
    title: "醫療",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("krHospitalsPharmacies")] }],
  },
  {
    title: "消防",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("krFireStations")] }],
  },
  {
    title: "執法治安",
    country: "KR",
    defaultCollapsed: true,
    // 第 7 波 C075：比照日本 jpPoliceFacilities 的「執法治安 › 警政」
    groups: [{ title: "警政", layers: [fromManifest("krPoliceBoxes"), fromManifest("krEmergencyBells")] }],
  },
  // 第 8 波：比照台灣 culturalMuseums／publicLibraries（文化 › 設施 Facilities）、artsEvents（文化 › 藝文活動 Arts & Events）、
  // tourHeritage（觀光 › 玩・人文 Heritage）、tourEvents（觀光 › 玩・體驗 Experience）、tourHotels（觀光 › 住・食 Stay & Eat）、
  // iPostBoxes（基礎建設 › 郵政與便民 Postal & Services）、culturalHealthStations（社福長照 › 長照與托育）
  {
    title: "文化",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "設施 Facilities", layers: [fromManifest("krMuseums"), fromManifest("krLibraries"), fromManifest("krLocalCultureCenters")] },
      { title: "藝文活動 Arts & Events", layers: [fromManifest("krPerformances")] },
    ],
  },
  {
    title: "觀光",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "玩・人文 Heritage", layers: [fromManifest("krHeritage"), fromManifest("krHeritageAreas")] },
      { title: "玩・體驗 Experience", layers: [fromManifest("krFestivals"), fromManifest("krRuralExperienceVillages")] },
      { title: "住・食 Stay & Eat", layers: [fromManifest("krLodging")] },
    ],
  },
  {
    title: "基礎建設",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "郵政與便民 Postal & Services", layers: [fromManifest("krSafeDeliveryBoxes")] }],
  },
  {
    title: "社福長照",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "長照與托育", layers: [fromManifest("krSeniorCenters")] }],
  },
  // 第 9 波：C031 產業園區比照台灣 industrialParkBoundaries（工商登記 › 園區）；C087 舊衣回收箱比照愛爾蘭 ieRecyclingPoints（廢棄物 › 投放點）
  {
    title: "工商登記",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "園區", layers: [fromManifest("krIndustrialComplexes")] }],
  },
  {
    title: "廢棄物",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      { title: "投放點", layers: [fromManifest("krClothingBins")] },
      // KRH-1 C086：依 시군구 的排出日與時段（join 行政界）
      { title: "清運規則", layers: [fromManifest("krWasteDisposalRules")] },
    ],
  },
  // 第 10 波：C113 動物醫院比照台灣 animalWelfarePoints（動物福利 › 服務據點）；C049 傳統寺剎比照台灣 religionTemples（宗教 › 點位）；
  // C106 屠宰場比照台灣 livestockSlaughter（農業 › 畜牧 Livestock）
  {
    title: "動物福利",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "服務據點 Service Points", layers: [fromManifest("krAnimalHospitals")] }],
  },
  {
    title: "宗教",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("krTraditionalTemples")] }],
  },
  {
    title: "農業",
    country: "KR",
    defaultCollapsed: true,
    groups: [{ title: "畜牧 Livestock", layers: [fromManifest("krSlaughterhouses")] }],
  },
  {
    title: "林業",
    country: "KR",
    defaultCollapsed: true,
    groups: [
      // KRH-1 C117：生態自然圖（全國等級面，z10 起）
      { title: "分區", layers: [fromManifest("krNationalParks"), fromManifest("krEcologyNaturalness"), fromManifest("krForestOsm")] },
      { title: "點位", layers: [fromManifest("krNpLocationSigns"), fromManifest("krNpShelters"), fromManifest("krPeaks100")] },
      { title: "線", layers: [fromManifest("krNpTrails")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇨🇦 加拿大（2026-11-04 第 0＋1 波：行政邊界、交通、能源、人口中心；群組比照台灣與南韓同主題）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      // 第 2 波：聯邦選區、郵遞分區（FSA）屬參考界線，與行政界同群
      { title: "行政邊界", layers: [fromManifest("caAdminBoundaries"), fromManifest("caFederalDistricts"), fromManifest("caPostalFsa")] },
      // 第 2 波 C003：比照台灣 hillshade、英國 gbTerrainHillshade 的「底圖 › 地形」
      { title: "地形", layers: [fromManifest("caHillshade")] },
      // 第 2 波：比照台灣 placeNames 的「底圖 › 地名 Gazetteer」
      { title: "地名 Gazetteer", layers: [fromManifest("caPlaceNames")] },
      // 第 2 波 C002（2026-11-17 補上）：比照台灣、愛爾蘭「底圖 › 海域界線」
      { title: "海域界線", layers: [fromManifest("caMaritimeZones")] },
      // 第 8 波 X012：比照愛爾蘭 iePlanningApplications 的「底圖 › 土地使用分區 Zoning」
      { title: "土地使用分區 Zoning", layers: [fromManifest("caTorontoDevApplications")] },
    ],
  },
  {
    title: "交通",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("caTransitStops")] },
      { title: "路網", layers: [fromManifest("caMajorRoads"), fromManifest("caRailways")] },
      { title: "樞紐節點", layers: [fromManifest("caAirportsPorts")] },
      { title: "助航設施", layers: [fromManifest("caNavAids")] },
      // 第 4 波：比照越南、菲律賓「交通 › 路網結構」；渡輪、交通事故比照台灣
      { title: "路網結構", layers: [fromManifest("caBridgesTunnels")] },
      { title: "渡輪", layers: [fromManifest("caFerryRoutes")] },
      { title: "交通事故", layers: [fromManifest("caTorontoKsi")] },
    ],
  },
  {
    title: "能源",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("caPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("caPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("caWindTurbines")] },
      { title: "石化 · 油氣", layers: [fromManifest("caOilGas")] },
      // 第 7 波 X005：比照越南「能源 › 礦業」
      { title: "礦業", layers: [fromManifest("caMines"), fromManifest("caCriticalMinerals")] },
      { title: "充電", layers: [fromManifest("caEvCharging")] },
    ],
  },
  {
    title: "人口社經",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      // 第 3 波：GHSL 人口網格比照日本、台灣人口網格的「人口社經 › 人口分布」
      { title: "人口分布", layers: [fromManifest("caPopulationCentres"), fromManifest("caPopulationGrid")] },
      // 第 2 波：CIMD 剝奪指數、CMHC 租金（台灣租賃在「房地產」，加拿大目前只有一層，先放人口社經）
      { title: "社經", layers: [fromManifest("caDeprivation")] },
      { title: "租賃", layers: [fromManifest("caRents")] },
    ],
  },
  {
    title: "原民與農村",
    country: "CA",
    defaultCollapsed: true,
    // 第 2 波 C019：比照台灣「原民與農村 › 原住民族」；法定土地非傳統領域
    groups: [{ title: "原住民保留地", layers: [fromManifest("caIndigenousLands")] }],
  },
  {
    // 第 3 波：群組名比照台灣與日本「環境氣候」（氣象、空品、環境污染、水質與污水）；
    // 輻射監測站比照台灣 nuscGammaRadiation、英國 gbRadiation 放「環境污染」，NPRI 比照台灣 pollutionFacility
    title: "環境氣候",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "氣象", layers: [fromManifest("caClimateStations"), fromManifest("caMarineWeatherStations")] },
      { title: "空品", layers: [fromManifest("caAqhiStations"), fromManifest("caNapsStations")] },
      { title: "環境污染", layers: [fromManifest("caNpriFacilities"), fromManifest("caRadiationStations"), fromManifest("caFederalContaminatedSites")] },
      { title: "水質與污水 Water Quality", layers: [fromManifest("caWastewaterSystems"), fromManifest("caCsoSystems"), fromManifest("caWaterQualitySites")] },
      // 第 3 波 C093
      { title: "廢棄物", layers: [fromManifest("caRecyclingDepots"), fromManifest("caWasteSites")] },
    ],
  },
  {
    // 第 3 波 C070：比照台灣 earthquakes、英國 gbEarthquakes 的「災害 › 地震 / 斷層」
    title: "災害",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "地震 / 斷層", layers: [fromManifest("caEarthquakesLive"), fromManifest("caEarthquakes")] },
      // 第 3、6 波（2026-11-17）
      { title: "淹水", layers: [fromManifest("caFloodMapInventory"), fromManifest("caAbFloodHazard")] },
      { title: "野火", layers: [fromManifest("caWildfirePoints")] },
      { title: "永凍土與冰川", layers: [fromManifest("caPermafrost"), fromManifest("caGlaciers")] },
    ],
  },
  // ── 加拿大第 3–8 波（2026-11-17，analytics #402）：主題與群組比照越南、菲律賓與台灣同主題
  {
    title: "水資源",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("caDams")] },
      { title: "面／線", layers: [fromManifest("caRiversLakes")] },
    ],
  },
  {
    title: "自然保育",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("caProtectedAreas"), fromManifest("caMarineConservation")] },
      { title: "關鍵棲地", layers: [fromManifest("caCriticalHabitat")] },
      { title: "生態分區", layers: [fromManifest("caEcozones")] },
    ],
  },
  {
    title: "林業",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "分區", layers: [fromManifest("caForestManagement")] }],
  },
  {
    title: "海洋",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "潮位站", layers: [fromManifest("caTideStations")] }],
  },
  {
    title: "教育",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "學校 Schools", layers: [fromManifest("caLodeSchools")] },
      { title: "托育", layers: [fromManifest("caBcChildcare")] },
    ],
  },
  {
    title: "醫療",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("caLodeHealth")] }],
  },
  {
    title: "運動休閒",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "運動場館", layers: [fromManifest("caLodeSports")] }],
  },
  {
    title: "文化",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "設施", layers: [fromManifest("caLodeCulture")] }],
  },
  {
    title: "觀光",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "住・食", layers: [fromManifest("caParksCanadaAccommodation")] }],
  },
  {
    title: "執法治安",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "司法矯正", layers: [fromManifest("caCourtsCorrections")] },
      { title: "竊盜", layers: [fromManifest("caTorontoTheftFromVehicle")] },
      { title: "邊境", layers: [fromManifest("caCbsaOffices")] },
    ],
  },
  {
    title: "基礎建設",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "通訊", layers: [fromManifest("caBroadbandHex")] }],
  },
  {
    title: "工商登記",
    country: "CA",
    defaultCollapsed: true,
    groups: [{ title: "營業登記", layers: [fromManifest("caOdbus")] }],
  },
  {
    title: "農業",
    country: "CA",
    defaultCollapsed: true,
    groups: [
      { title: "倉儲", layers: [fromManifest("caGrainElevators")] },
      { title: "乾旱", layers: [fromManifest("caDroughtMonitor")] },
      { title: "土壤", layers: [fromManifest("caSoilLandscapes")] },
      { title: "養殖漁業", layers: [fromManifest("caNsAquaculture")] },
      { title: "畜牧 Livestock", layers: [fromManifest("caAbattoirs")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇮🇪 愛爾蘭（2026-11-07 第 0 波：行政邊界；群組比照加拿大同主題）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("ieAdminBoundaries")] },
      // 第 1 波：比照台灣「底圖 › 海域界線／地形／地名 Gazetteer」
      { title: "海域界線", layers: [fromManifest("ieMaritimeBoundaries")] },
      { title: "地形", layers: [fromManifest("ieBathymetry")] },
      { title: "地名 Gazetteer", layers: [fromManifest("iePlaceNames")] },
      // 第 9 波 C005／X002：比照台灣 urbanZoning*、英國 gbPlanningConstraints 的「底圖 › 土地使用分區 Zoning」
      { title: "土地使用分區 Zoning", layers: [fromManifest("ieZoning"), fromManifest("iePlanningApplications")] },
    ],
  },
  {
    // 第 1 波：愛爾蘭語區比照台灣「原民與農村 › 客家 Hakka」（法定語言社群地區）
    title: "原民與農村",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "愛爾蘭語區 Gaeltacht", layers: [fromManifest("ieGaeltacht")] }],
  },
  {
    // 第 1 波：比照台灣「運動休閒 › 運動場館／公園 Parks」與「殯葬 › 點位」（南韓第 6 波同）
    title: "運動休閒",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("ieActivityLocations")] },
      { title: "公園 Parks", layers: [fromManifest("ieParks")] },
      { title: "運動社團", layers: [fromManifest("ieSportsClubs")] },
    ],
  },
  {
    title: "殯葬",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("ieGraveyards")] }],
  },
  {
    // 第 2 波：比照台灣「房地產」；國有登記土地不是標售清單（與英國「公有財產標售」不同），群組名不用「標售」
    title: "房地產",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "商業房產估值", layers: [fromManifest("ieCommercialValuations")] },
      { title: "國有登記土地", layers: [fromManifest("ieStateAssets")] },
    ],
  },
  {
    // 第 3a 波：比照台灣「水資源 Water」——riverLevel（點位）、waterRivers／waterLevees（面 / 線）；
    // 水質站＋污水廠比照台灣 waterQualityStations／sewageTreatmentPlants 的「水質與污水 Water Quality」
    title: "水資源",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("ieHydrometricStations")] },
      { title: "水質與污水 Water Quality", layers: [fromManifest("ieWaterMonitoring")] },
      { title: "面 / 線", layers: [fromManifest("ieRiverWaterBodies"), fromManifest("ieLakeWaterBodies"), fromManifest("ieArterialDrainage"), fromManifest("ieDrainageDistricts")] },
    ],
  },
  {
    // 第 3a 波：NIFM、ICPSS 皆 CC BY-NC-ND，各自單獨成層（比照英國「災害 › 海岸侵蝕」、台灣 waterFloodExtreme）
    title: "災害",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("ieRiverFloodExtents"), fromManifest("ieGroundwaterFlooding"), fromManifest("ieFloodZones"), fromManifest("ieFrsBenefitingAreas")] },
      { title: "海岸侵蝕", layers: [fromManifest("ieCoastalErosion")] },
      // 第 5 波 C070：比照台灣 landslideAnnual、英國 gbLandslide 的「災害 › 崩塌 Landslide」
      { title: "崩塌 Landslide", layers: [fromManifest("ieLandslideEvents"), fromManifest("ieLandslideExtents")] },
      // 第 5 波 C073：氡氣比照英國 gbRadon 的「災害 › 地質災害」
      { title: "地質災害", layers: [fromManifest("ieRadonRisk")] },
    ],
  },
  {
    // 第 3b 波：比照台灣「海洋 Marine」與英國「海洋」的子群組（海域環境、調查站網、海域保護與漁業）；離岸風場比照台灣「再生能源」
    title: "海洋",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "海域環境", layers: [fromManifest("ieBathingWaters")] },
      { title: "調查站網 Survey Sites", layers: [fromManifest("ieMarineSurveyStations"), fromManifest("ieSeabedSurveyCoverage"), fromManifest("ieMarineObsStations")] },
      { title: "海域保護與漁業 Protected Areas & Fisheries", layers: [fromManifest("ieProtectedMarineSites")] },
      { title: "再生能源", layers: [fromManifest("ieOffshoreRenewables")] },
    ],
  },
  {
    // 第 4 波：群組比照台灣「交通 Move」與南韓、加拿大——場站、路網、樞紐節點
    title: "交通",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("ieTransitStops"), fromManifest("ieDublinbikesStations")] },
      { title: "路網", layers: [fromManifest("ieRoadRailNetwork"), fromManifest("ieRoadMarkers"), fromManifest("ieTrafficCounters"), fromManifest("ieFerryOsm")] },
      { title: "樞紐節點", layers: [fromManifest("ieAirportsPorts"), fromManifest("ieNavMarks")] },
      { title: "空域限制", layers: [fromManifest("ieUasZones")] },
    ],
  },
  {
    // 第 5 波 C054：比照台灣 nationalParks（觀光 › 玩・自然 Nature）；Wild Atlantic Way 同群
    title: "觀光",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然 Nature", layers: [fromManifest("ieNationalParks"), fromManifest("ieWildAtlanticWay")] },
      // 第 8 波 C055：比照台灣 tourHeritage（觀光 › 玩・人文 Heritage）
      { title: "玩・人文 Heritage", layers: [fromManifest("ieHeritageSites")] },
    ],
  },
  {
    // 第 5 波：比照英國「環境氣候」——保護區、都市樹木 Urban Trees；輻射站比照台灣 nuscGammaRadiation、英國 gbRadiation 的「環境污染」
    title: "環境氣候",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("ieProtectedSites"), fromManifest("ieProposedNha")] },
      { title: "都市樹木 Urban Trees", layers: [fromManifest("ieStreetTrees")] },
      // 第 9 波 C093：PRTR 比照台灣 pollutionFacility、英國 gbPollutionInventory；C091 噪音比照台灣與英國 gbNoise「噪音／聲響 Noise」
      { title: "環境污染", layers: [fromManifest("ieRadiationStations"), fromManifest("iePrtrFacilities")] },
      { title: "噪音／聲響 Noise", layers: [fromManifest("ieNoiseMaps")] },
    ],
  },
  {
    // 第 5 波 C116：比照台灣 hikingTrails、英國 gbTrails 的「林業 › 線」
    title: "林業",
    country: "IE",
    defaultCollapsed: true,
    // 第 5c 波 C115／C116：Coillte 國有林（站主限定）比照英國 gbForestRecreation「林業 › 點位」、gbTrails「林業 › 線」
    groups: [
      { title: "點位", layers: [fromManifest("ieCoillteRecreation"), fromManifest("ieHeritageTrees")] },
      { title: "線", layers: [fromManifest("ieNationalTrails"), fromManifest("ieCoillteForestRoads")] },
    ],
  },
  {
    // 第 6 波：群組比照台灣「能源 Energy」與南韓、英國——電力 · 廠、電力 · 電網、再生能源（台灣把充電站放這組）、石化 · 加油站
    title: "能源",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("iePowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("iePowerLines"), fromManifest("ieSubstations")] },
      { title: "再生能源", layers: [fromManifest("ieWindFarms"), fromManifest("ieEvCharging")] },
      { title: "石化 · 加油站", layers: [fromManifest("ieFuelStations")] },
    ],
  },
  {
    // 第 7a 波：比照台灣「教育 › 學校 Schools」「幼托補習 Childcare & Cram」；學校規劃區不是學區（使用者 2026-11-07），另開群組、不放「學區 District」
    title: "教育",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "學校 Schools", layers: [fromManifest("ieSchools")] },
      { title: "學校規劃區", layers: [fromManifest("ieSchoolPlanningAreas")] },
      { title: "幼托補習 Childcare & Cram", layers: [fromManifest("ieChildcareServices")] },
    ],
  },
  // 第 8 波：比照台灣 culturalMuseums（文化 › 設施 Facilities）、performingVenues（文化 › 藝文活動 Arts & Events）、
  // religionChurches（宗教 › 點位）、publicLibraries／communityCenters／publicToilets（基礎建設 › 公共設施）
  {
    title: "文化",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "設施 Facilities", layers: [fromManifest("ieMuseums")] },
      { title: "藝文活動 Arts & Events", layers: [fromManifest("ieArtsVenues")] },
    ],
  },
  {
    title: "宗教",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("ieReligiousSites")] }],
  },
  {
    title: "基礎建設",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "公共設施", layers: [fromManifest("iePublicFacilities"), fromManifest("iePostOfficesOsm")] }],
  },
  // 第 7b 波：醫療照護、消防警政、司法（主題與群組比照英國 gbCareHomes／gbHealthFacilities／gbFireStations／gbCourts、南韓 krPoliceBoxes）
  {
    title: "社福長照",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "住宿照顧", layers: [fromManifest("ieCareHomes")] }],
  },
  {
    title: "醫療",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("ieHealthFacilities"), fromManifest("ieDefibrillators")] }],
  },
  {
    title: "消防",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("ieFireStations")] }],
  },
  {
    title: "執法治安",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("ieGardaStations")] },
      { title: "司法矯正", layers: [fromManifest("ieCourts"), fromManifest("iePrisons")] },
    ],
  },
  // 第 10 波：工商與農業（主題與群組比照英國 gbManufacturing、gbAquaculture、gbSoilParentMaterial）
  {
    title: "工商登記",
    country: "IE",
    defaultCollapsed: true,
    groups: [{ title: "製造業", layers: [fromManifest("ieIndustrialFacilities")] }],
  },
  {
    title: "農業",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "養殖漁業 Aquaculture", layers: [fromManifest("ieAquaculture")] },
      { title: "土壤", layers: [fromManifest("ieSoils"), fromManifest("iePeatSoils"), fromManifest("iePeatExtractionBogs")] },
    ],
  },
  {
    // 第 9 波 C087／C088：比照台灣、英國「廢棄物 Waste」——回收點（投放點）、EPA 許可設施（處理設施）
    title: "廢棄物",
    country: "IE",
    defaultCollapsed: true,
    groups: [
      { title: "投放點", layers: [fromManifest("ieRecyclingPoints")] },
      { title: "處理設施", layers: [fromManifest("ieWasteFacilities")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇵🇭 菲律賓（2026-11-13 第 0–1 波：行政邊界、人口、交通、能源；群組比照加拿大、愛爾蘭同主題）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("phAdminBoundaries")] },
      { title: "地形", layers: [fromManifest("phTerrainHillshade"), fromManifest("phTerrainRelief")] },
      { title: "地名 Gazetteer", layers: [fromManifest("phPlaceNames")] },
    ],
  },
  {
    title: "人口社經",
    country: "PH",
    defaultCollapsed: true,
    groups: [{ title: "人口分布", layers: [fromManifest("phPopulation")] }, { title: "社經", layers: [fromManifest("phPoverty")] }],
  },
  {
    title: "都市分析",
    country: "PH",
    defaultCollapsed: true,
    groups: [{ title: "都市紋理", layers: [fromManifest("phBuiltSurface")] }],
  },
  {
    // 觀光波（2026-11-16）：點層低縮放只顯示 UNESCO／國家公園與 Wikidata 熱門
    title: "觀光",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "玩・人文", layers: [fromManifest("phTouristAttractions")] },
      { title: "玩・自然", layers: [fromManifest("phCoastIslands"), fromManifest("phNatureSpots")] },
      { title: "玩・體驗", layers: [fromManifest("phTourismDevelopmentAreas")] },
      { title: "住・食", layers: [fromManifest("phTourismServices")] },
    ],
  },
  {
    title: "交通",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("phStations"), fromManifest("phBusStops")] },
      { title: "樞紐節點", layers: [fromManifest("phTransportHubs")] },
      { title: "路網", layers: [fromManifest("phMajorRoads"), fromManifest("phUrbanRail"), fromManifest("phExpressways")] },
      { title: "路網結構", layers: [fromManifest("phBridges")] },
      { title: "停車", layers: [fromManifest("phParking")] },
      { title: "道路設施", layers: [fromManifest("phKmPosts")] },
    ],
  },
  {
    // C092 名稱用「管線與儲槽」，不叫「油氣管線」（多數未標示內容物）
    title: "能源",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("phPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("phPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("phRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("phFuelStations")] },
      { title: "管線與儲槽", layers: [fromManifest("phPipelines")] },
    ],
  },
  // 菲律賓第 3–9 波（2026-11-16）
  {
    title: "災害",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("phEarthquakes")] },
      { title: "淹水", layers: [fromManifest("phNoahFlood100yr")] },
      { title: "崩塌", layers: [fromManifest("phNoahLandslide")] },
    ],
  },
  {
    title: "水資源",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("phWaterPermits")] },
      { title: "面／線", layers: [fromManifest("phLakes")] },
      { title: "水利設施", layers: [fromManifest("phDams")] },
    ],
  },
  {
    title: "工商登記",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "園區", layers: [fromManifest("phEcozones"), fromManifest("phReclamation")] },
    ],
  },
  {
    title: "教育",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "學校 Schools", layers: [fromManifest("phSchools")] },
      { title: "校地 Campus", layers: [fromManifest("phSchoolCampuses")] },
    ],
  },
  {
    title: "醫療",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("phHealthFacilities")] },
    ],
  },
  {
    title: "消防",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("phFireStations")] },
    ],
  },
  {
    title: "民防避難",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "避難設施", layers: [fromManifest("phNcrSafeOpenSpaces")] },
    ],
  },
  {
    title: "執法治安",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("phPoliceStations")] },
      { title: "司法矯正", layers: [fromManifest("phJails")] },
    ],
  },
  {
    title: "環境氣候",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "都市樹木", layers: [fromManifest("phTrees")] },
      { title: "空品", layers: [fromManifest("phOpenaqAir")] },
      { title: "環境污染", layers: [fromManifest("phPollutionSources")] },
    ],
  },
  {
    title: "自然保育",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("phWdpca")] },
      { title: "綠網與生態", layers: [fromManifest("phKba")] },
      { title: "森林保育", layers: [fromManifest("phForestLoss")] },
      { title: "濕地", layers: [fromManifest("phWetlands")] },
    ],
  },
  {
    title: "林業",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "分區", layers: [fromManifest("phForestryPrograms")] },
      { title: "線", layers: [fromManifest("phTrails")] },
    ],
  },
  {
    title: "海洋",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "海域環境", layers: [fromManifest("phCoastalResources")] },
      { title: "調查站網", layers: [fromManifest("phMarineStations")] },
    ],
  },
  {
    title: "廢棄物",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "處理設施", layers: [fromManifest("phWasteFacilities")] },
    ],
  },
  {
    title: "文化",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "藝文活動", layers: [fromManifest("phArtsVenues")] },
    ],
  },
  {
    title: "基礎建設",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "郵政與便民", layers: [fromManifest("phPostOffices")] },
      { title: "公共生活", layers: [fromManifest("phPublicFacilities")] },
      { title: "金融據點", layers: [fromManifest("phFinancialServices")] },
    ],
  },
  {
    title: "宗教",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("phPlacesOfWorship")] },
    ],
  },
  {
    title: "運動休閒",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("phSportsVenues")] },
      { title: "公園", layers: [fromManifest("phParks")] },
    ],
  },
  {
    title: "殯葬",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "墓區範圍", layers: [fromManifest("phCemeteries")] },
    ],
  },
  {
    title: "農業",
    country: "PH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("phFishPorts")] },
      { title: "養殖漁業", layers: [fromManifest("phAquaculture")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇹🇭 泰國（2026-11-22 第 0–1 波：行政邊界、人口、交通、能源；群組比照菲律賓同主題）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("thAdminBoundaries")] },
      { title: "地形", layers: [fromManifest("thTerrainHillshade"), fromManifest("thTerrainRelief")] },
      { title: "地名", layers: [fromManifest("thPlaceNames")] },
    ],
  },
  {
    title: "人口社經",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("thPopulation")] },
      { title: "府級社經", layers: [fromManifest("thProvinceSocioeconomic")] },
      { title: "高地村", layers: [fromManifest("thHighlandVillages")] },
      { title: "選區", layers: [fromManifest("thElectionConstituencies")] },
    ],
  },
  {
    title: "交通",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("thStations")] },
      { title: "樞紐節點", layers: [fromManifest("thTransportHubs")] },
      { title: "路網", layers: [fromManifest("thMajorRoads")] },
      { title: "道路設施", layers: [fromManifest("thFootbridges"), fromManifest("thRailCrossings"), fromManifest("thTrafficSensors")] },
      { title: "航道", layers: [fromManifest("thLighthouses"), fromManifest("thFerryRoutes")] },
      { title: "交通事故", layers: [fromManifest("thRoadAccidents")] },
    ],
  },
  {
    // 圖層名「儲槽與管線」，不叫「油氣管線」（來源不完整，多數未標示內容物）
    title: "能源",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("thPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("thPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("thRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("thFuelStations")] },
      { title: "管線與儲槽", layers: [fromManifest("thPipelines")] },
    ],
  },
  // 第 2–4 波（2026-11-22）
  {
    title: "工商登記",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "產業園區", layers: [fromManifest("thEec")] },
      { title: "工廠", layers: [fromManifest("thFactories")] },
    ],
  },
  {
    title: "災害",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("thFloodHistory")] },
      { title: "避難場所", layers: [fromManifest("thLandslideSafePoints")] },
    ],
  },
  {
    title: "水資源",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "流域", layers: [fromManifest("thBasins")] },
      { title: "灌溉", layers: [fromManifest("thIrrigationProjects")] },
      { title: "水庫", layers: [fromManifest("thLargeReservoirs")] },
    ],
  },
  {
    title: "廢棄物",
    country: "TH",
    defaultCollapsed: true,
    groups: [{ title: "垃圾場址", layers: [fromManifest("thLandfills")] }],
  },
  // 第 5–7 波（2026-11-22）
  {
    title: "教育",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("thSchools")] },
      { title: "幼兒教育", layers: [fromManifest("thKindergartens")] },
    ],
  },
  {
    title: "社福長照",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "長者住宿", layers: [fromManifest("thElderlyHousing")] },
    ],
  },
  {
    title: "醫療",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("thHealthFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("thPoliceStations")] },
      { title: "司法矯正", layers: [fromManifest("thJailsCourts")] },
    ],
  },
  {
    title: "觀光",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然", layers: [fromManifest("thNatureSpots")] },
      { title: "玩・體驗", layers: [fromManifest("thExperiences")] },
      { title: "住・食", layers: [fromManifest("thAccommodation")] },
    ],
  },
  {
    title: "自然保育",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("thNationalParks")] },
      { title: "林地", layers: [fromManifest("thNationalReservedForests"), fromManifest("thForestParks"), fromManifest("thFioPlantations")] },
      { title: "濕地", layers: [fromManifest("thRamsarSites"), fromManifest("thLocalWetlands")] },
    ],
  },
  {
    title: "文化",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("thMuseumsLibraries")] },
      { title: "藝文活動", layers: [fromManifest("thArtsEvents")] },
      { title: "文化資產", layers: [fromManifest("thHistoricSites")] },
    ],
  },
  {
    title: "基礎建設",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "金融據點", layers: [fromManifest("thBanks")] },
      { title: "郵政與便民", layers: [fromManifest("thPostOffices")] },
    ],
  },
  {
    title: "宗教",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("thPlacesOfWorship")] },
    ],
  },
  // 第 8–9 波（2026-11-23）
  {
    title: "環境氣候",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "空品", layers: [fromManifest("thAirQualityStations")] },
      { title: "氣象", layers: [fromManifest("thWeatherStations")] },
    ],
  },
  {
    title: "海洋",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "棲地", layers: [fromManifest("thMarineHabitats")] },
      { title: "保護區", layers: [fromManifest("thMarineProtectedAreas")] },
      { title: "潮位", layers: [fromManifest("thSeaLevelStations")] },
      { title: "海岸", layers: [fromManifest("thCoastalChange")] },
      { title: "水深", layers: [fromManifest("thBathymetry")] },
    ],
  },
  {
    title: "運動休閒",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("thSportsVenues")] },
      { title: "公園", layers: [fromManifest("thParks")] },
    ],
  },
  {
    title: "農業",
    country: "TH",
    defaultCollapsed: true,
    groups: [
      { title: "作物", layers: [fromManifest("thCrops")] },
      { title: "土壤", layers: [fromManifest("thSoilPh"), fromManifest("thSoilOrganicCarbon")] },
      { title: "市集", layers: [fromManifest("thFarmMarkets")] },
      { title: "獸醫", layers: [fromManifest("thVeterinary")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇮🇩 印尼（2026-11-23 第 0–4 波：行政邊界、地形、地名、人口、IDM、交通、能源、災害、水資源、保育林、景點；群組比照泰國）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("idAdminBoundaries")] },
      { title: "地形", layers: [fromManifest("idTerrainHillshade"), fromManifest("idTerrainRelief")] },
      { title: "地名", layers: [fromManifest("idPlaceNames")] },
      { title: "外圍小島", layers: [fromManifest("idOuterIslands")] },
      { title: "新首都 IKN", layers: [fromManifest("idIkn")] },
    ],
  },
  {
    title: "人口社經",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("idPopulation")] },
      { title: "農村發展", layers: [fromManifest("idRuralDevelopment")] },
    ],
  },
  {
    title: "交通",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "渡輪航線", layers: [fromManifest("idFerries")] },
      { title: "燈塔與航標", layers: [fromManifest("idLighthouses"), fromManifest("idNavMarks")] },
      { title: "場站", layers: [fromManifest("idStations")] },
      { title: "樞紐節點", layers: [fromManifest("idTransportHubs")] },
      { title: "路網", layers: [fromManifest("idRailLines")] },
      { title: "橋梁", layers: [fromManifest("idBridges")] },
      { title: "公車", layers: [fromManifest("idTransjakarta")] },
    ],
  },
  {
    title: "能源",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("idPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("idPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("idRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("idFuelStations")] },
    ],
  },
  {
    title: "災害",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "歷史地震", layers: [fromManifest("idHistQuakes")] },
      { title: "斷層", layers: [fromManifest("idFaults")] },
      { title: "InaRISK 危害指數", layers: [fromManifest("idInariskLandslide"), fromManifest("idInariskFlood"), fromManifest("idInariskMulti")] },
      { title: "水文氣象災害", layers: [fromManifest("idDibiHydromet")] },
      { title: "地層下陷", layers: [fromManifest("idSubsidence")] },
      { title: "山域搜救", layers: [fromManifest("idMountainRescue")] },
    ],
  },
  {
    title: "水資源",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "水壩與水庫", layers: [fromManifest("idDams")] },
      { title: "河川", layers: [fromManifest("idRivers")] },
      { title: "水利設施", layers: [fromManifest("idWaterFacilities")] },
      { title: "流域", layers: [fromManifest("idWatersheds")] },
    ],
  },
  {
    title: "自然保育",
    country: "ID",
    defaultCollapsed: true,
    groups: [{ title: "保護與保育林", layers: [fromManifest("idConservationForest")] }],
  },
  {
    title: "觀光",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "觀光村", layers: [fromManifest("idVillageTourism")] },
      { title: "玩・自然", layers: [fromManifest("idNatureSpots")] },
      { title: "營地與山屋", layers: [fromManifest("idCamps")] },
      { title: "體驗", layers: [fromManifest("idExperiences")] },
      { title: "住宿", layers: [fromManifest("idAccommodation")] },
    ],
  },

  {
    title: "教育",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("idSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("idHealthFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("idPoliceStations")] },
      { title: "消防", layers: [fromManifest("idFireStations")] },
      { title: "監所與法院", layers: [fromManifest("idPrisonsCourts")] },
      { title: "移民署", layers: [fromManifest("idImmigrationOffices")] },
    ],
  },
  {
    title: "工商登記",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "經濟特區", layers: [fromManifest("idSpecialEconomicZones")] },
      { title: "工廠", layers: [fromManifest("idFactories")] },
      { title: "市場", layers: [fromManifest("idMarkets")] },
    ],
  },
  {
    title: "基礎建設",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "郵局", layers: [fromManifest("idPostOffices")] },
      { title: "金融據點", layers: [fromManifest("idBanks")] },
      { title: "通訊塔", layers: [fromManifest("idCommTowers")] },
      { title: "墓區", layers: [fromManifest("idCemeteries")] },
    ],
  },
  {
    title: "文化",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("idCulturalFacilities")] },
      { title: "古蹟與紀念地", layers: [fromManifest("idHeritageSites")] },
    ],
  },
  {
    title: "宗教",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("idPlacesOfWorship")] },
    ],
  },
  {
    title: "環境氣候",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "氣象站", layers: [fromManifest("idWeatherStations")] },
    ],
  },
  {
    title: "運動休閒",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("idSportsVenues")] },
      { title: "公園", layers: [fromManifest("idParks")] },
    ],
  },
  {
    title: "農業",
    country: "ID",
    defaultCollapsed: true,
    groups: [
      { title: "農地", layers: [fromManifest("idFarmland")] },
      { title: "養殖", layers: [fromManifest("idAquaculture")] },
      { title: "獸醫", layers: [fromManifest("idVeterinary")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇺🇸 美國（2026-11-25 第 0–1 波：行政邊界、人口、交通、能源；50 州＋DC，屬地另列）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("usAdminBoundaries")] },
      { title: "地名 Gazetteer", layers: [fromManifest("usPlaceNames")] },
      { title: "歷史地圖", layers: [fromManifest("usTopoIndex")] },
    ],
  },
  {
    title: "人口社經",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("usPopulation")] },
      { title: "社經", layers: [fromManifest("usCountySocioeconomic")] },
      { title: "住宅", layers: [fromManifest("usCountyHousing")] },
      { title: "都市紋理", layers: [fromManifest("usUrbanAreas")] },
      { title: "原住民族", layers: [fromManifest("usTribalAreas")] },
      { title: "選區", layers: [fromManifest("usLegislativeDistricts"), fromManifest("usPresident2024")] },
      { title: "政策分區", layers: [fromManifest("usOpportunityZones"), fromManifest("usQualifiedTracts")] },
    ],
  },
  {
    title: "交通",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("usStations")] },
      { title: "機場與港口", layers: [fromManifest("usTransportHubs")] },
      { title: "鐵路", layers: [fromManifest("usRailLines"), fromManifest("usAmtrakRoutes"), fromManifest("usGradeCrossings")] },
      { title: "公路", layers: [fromManifest("usHighways"), fromManifest("usPrimarySecondaryRoads")] },
      { title: "橋梁", layers: [fromManifest("usBridges")] },
      { title: "事故", layers: [fromManifest("usFatalCrashes")] },
      { title: "共享運具", layers: [fromManifest("usBikeshare")] },
      // 2026-12-15 補洞：海事
      { title: "航標", layers: [fromManifest("usNavAids")] },
      { title: "渡輪", layers: [fromManifest("usFerryRoutes")] },
      { title: "空域", layers: [fromManifest("usAirspace"), fromManifest("usUasFacilityMap")] },
      { title: "口岸", layers: [fromManifest("usBorderCrossings")] },
    ],
  },
  {
    title: "海洋",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "海象觀測站", layers: [fromManifest("usOceanStations")] },
      { title: "海洋污染", layers: [fromManifest("usMicroplastics"), fromManifest("usPollutionIncidents")] },
      { title: "調查站位", layers: [fromManifest("usCoastalSurveySites")] },
      { title: "海域管理", layers: [fromManifest("usMarineProtected"), fromManifest("usCoastalZone"), fromManifest("usArtificialReefs")] },
    ],
  },
  {
    title: "能源",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("usPowerPlants")] },
      { title: "電網", layers: [fromManifest("usPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("usRenewables")] },
      { title: "石化 · 油氣", layers: [fromManifest("usOilGas"), fromManifest("usStateWells")] },
      { title: "加油站", layers: [fromManifest("usFuelStations")] },
    ],
  },
  {
    title: "災害",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "風險指數", layers: [fromManifest("usCountyRisk")] },
      { title: "地質", layers: [fromManifest("usFaults")] },
      { title: "氣象災害", layers: [fromManifest("usTornadoTracks")] },
      { title: "野火", layers: [fromManifest("usWildfirePerimeters")] },
    ],
  },
  {
    title: "水資源",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("usDams")] },
      { title: "污水", layers: [fromManifest("usWastewater")] },
      { title: "監測站", layers: [fromManifest("usMonitoringStations")] },
      { title: "海灘", layers: [fromManifest("usBeachStations")] },
    ],
  },
  {
    title: "運動休閒",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "公園", layers: [fromManifest("usParks")] },
      { title: "運動設施", layers: [fromManifest("usSportsFacilities")] },
    ],
  },
  {
    title: "殯葬",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("usCemeteries")] },
      { title: "殯葬服務", layers: [fromManifest("usFuneralServices")] },
    ],
  },
  {
    title: "環境氣候",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "氣象觀測", layers: [fromManifest("usWeatherStations")] },
      { title: "空氣品質", layers: [fromManifest("usAirQualityStations")] },
      { title: "污染場址", layers: [fromManifest("usSuperfundSites")] },
      { title: "生態保育", layers: [fromManifest("usProtectedAreas"), fromManifest("usCriticalHabitat"), fromManifest("usSpeciesObservations")] },
    ],
  },
  {
    title: "林業",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "國有林", layers: [fromManifest("usNationalForests"), fromManifest("usRoadlessAreas")] },
      { title: "森林遊憩", layers: [fromManifest("usForestRecreationSites")] },
      { title: "林道", layers: [fromManifest("usForestRoads")] },
    ],
  },
  {
    title: "廢棄物",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "掩埋場", layers: [fromManifest("usLandfills")] },
    ],
  },
  {
    title: "觀光",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "史蹟", layers: [fromManifest("usHistoricPlaces")] },
      { title: "風景道", layers: [fromManifest("usScenicByways")] },
      { title: "景點", layers: [fromManifest("usAttractions")] },
      { title: "文化", layers: [fromManifest("usCultureVenues")] },
      { title: "住宿", layers: [fromManifest("usLodging"), fromManifest("usEnergyStarHotels")] },
      { title: "餐飲", layers: [fromManifest("usRestaurants"), fromManifest("usCafesBars")] },
    ],
  },
  {
    title: "宗教",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "禮拜場所", layers: [fromManifest("usPlacesOfWorship")] },
    ],
  },
  {
    title: "工商登記",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "製造業", layers: [fromManifest("usTriManufacturing")] },
      { title: "事業單位", layers: [fromManifest("usCountyBusiness")] },
    ],
  },
  {
    title: "農業",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "畜牧", layers: [fromManifest("usSlaughterhouses"), fromManifest("usCountyLivestock")] },
    ],
  },
  {
    title: "動物福利",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "動物服務", layers: [fromManifest("usAnimalServices")] },
    ],
  },
  {
    title: "基礎建設",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "公共生活", layers: [fromManifest("usSnapRetailers"), fromManifest("usPublicServices")] },
      { title: "金融", layers: [fromManifest("usFinancialPoints")] },
      { title: "通訊", layers: [fromManifest("usAntennaStructures")] },
    ],
  },
  {
    title: "教育",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("usSchools")] },
      { title: "校地", layers: [fromManifest("usCampuses")] },
      { title: "學區", layers: [fromManifest("usSchoolDistricts")] },
    ],
  },
  {
    title: "醫療",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("usHospitals"), fromManifest("usHealthCenters"), fromManifest("usHivCare")] },
    ],
  },
  {
    title: "社福長照",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "托育", layers: [fromManifest("usChildcare")] },
      { title: "長照住宿", layers: [fromManifest("usLongTermCare")] },
    ],
  },
  {
    title: "消防",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("usFireStations")] },
    ],
  },
  {
    title: "民防避難",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "避難設施", layers: [fromManifest("usShelters")] },
    ],
  },
  {
    title: "執法治安",
    country: "US",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("usPolice")] },
      { title: "司法矯正", layers: [fromManifest("usCourtsPrisons")] },
      { title: "犯罪通報", layers: [fromManifest("usNibrsCounty")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇳🇴 挪威（2026-12-01 第 0、1、3–7 波，25 層；12-13 補同概念次要來源 14 層，共 39 層；本土 15 郡、357 市鎮，Svalbard、Jan Mayen 不含）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("noAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("noPopulation")] },
      { title: "所得", layers: [fromManifest("noIncomeMedian")] },
      { title: "住宅", layers: [fromManifest("noHousingPrice"), fromManifest("noHousingStarts")] },
      { title: "城鄉", layers: [fromManifest("noCentrality")] },
    ],
  },
  {
    title: "交通",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("noTransitStops")] },
      { title: "機場與港口", layers: [fromManifest("noAirports"), fromManifest("noPorts")] },
      { title: "航道", layers: [fromManifest("noFairways"), fromManifest("noNavLights")] },
      { title: "鐵路", layers: [fromManifest("noRailways")] },
      { title: "公路", layers: [fromManifest("noMajorRoads")] },
    ],
  },
  {
    title: "能源",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("noHydropower")] },
      { title: "電網", layers: [fromManifest("noPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("noWindPower"), fromManifest("noOffshoreWindAreas")] },
      { title: "石化 · 油氣", layers: [fromManifest("noPetroleum")] },
      { title: "加油站", layers: [fromManifest("noFuelCharging")] },
    ],
  },
  {
    title: "教育",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("noSchools")] },
      { title: "幼兒教育", layers: [fromManifest("noKindergartens")] },
    ],
  },
  {
    title: "醫療",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("noHealthFacilities")] },
    ],
  },
  {
    title: "災害",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "崩塌", layers: [fromManifest("noLandslideEvents")] },
      { title: "地質災害", layers: [fromManifest("noQuickClay")] },
      { title: "避難設施", layers: [fromManifest("noShelters")] },
    ],
  },
  {
    title: "水資源",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("noDams"), fromManifest("noFloodProtection")] },
      { title: "水文測站", layers: [fromManifest("noHydroStations")] },
      { title: "水質與污水", layers: [fromManifest("noWastewaterPlants"), fromManifest("noWaterQualityStations")] },
    ],
  },
  {
    title: "自然保育",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("noProtectedAreas")] },
    ],
  },
  {
    title: "環境氣候",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "永凍土與冰川", layers: [fromManifest("noGlaciers")] },
      { title: "土壤地下水", layers: [fromManifest("noContaminatedSites")] },
      { title: "工業污染源", layers: [fromManifest("noIndustrialSites")] },
    ],
  },
  {
    title: "海洋",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "水產養殖", layers: [fromManifest("noAquaculture"), fromManifest("noSalmonFjords")] },
      { title: "海域界線", layers: [fromManifest("noMaritimeBoundaries")] },
    ],
  },
  {
    title: "運動休閒",
    country: "NO",
    defaultCollapsed: true,
    groups: [
      { title: "營地與山屋", layers: [fromManifest("noMountainHuts")] },
      { title: "戶外遊憩地", layers: [fromManifest("noOutdoorAreas")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇪🇪 愛沙尼亞（2026-12-01 第 0、1、3–9 波，42 層；15 縣、78 地方政府）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("eeAdminBoundaries")] },
      { title: "建成環境", layers: [fromManifest("eeBuildings"), fromManifest("eeCadastre")] },
    ],
  },
  {
    title: "人口社經",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("eePopulation")] },
    ],
  },
  {
    title: "交通",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("eeMainRoads")] },
      { title: "鐵路", layers: [fromManifest("eeRailways"), fromManifest("eeRailBaltica")] },
      { title: "公車", layers: [fromManifest("eeBusStops")] },
      { title: "橋梁", layers: [fromManifest("eeBridges")] },
      { title: "停車", layers: [fromManifest("eeParking")] },
      { title: "機場與港口", layers: [fromManifest("eePortsAirports"), fromManifest("eeNavMarks"), fromManifest("eeFerriesTimetable"), fromManifest("eeFerriesOsm")] },
      { title: "交通事故", layers: [fromManifest("eeTrafficAccidents")] },
    ],
  },
  {
    title: "教育",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("eeSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("eeHospitals")] },
    ],
  },
  {
    title: "社福長照",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "長照與托育", layers: [fromManifest("eeSocialCare")] },
    ],
  },
  {
    title: "能源",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "電網", layers: [fromManifest("eePowerLines")] },
      { title: "加油站", layers: [fromManifest("eeFuelStations")] },
      { title: "再生能源", layers: [fromManifest("eeWindTurbines"), fromManifest("eeOffshoreWind")] },
    ],
  },
  {
    title: "水資源",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("eeDams")] },
      { title: "自來水", layers: [fromManifest("eeWaterIntakes")] },
      { title: "水質與污水", layers: [fromManifest("eeWastewaterPlants")] },
      { title: "水文測站", layers: [fromManifest("eeMonitoringStations")] },
    ],
  },
  {
    title: "災害",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("eeFloodZones")] },
      { title: "避難設施", layers: [fromManifest("eeShelters")] },
    ],
  },
  {
    title: "環境氣候",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "土壤地下水", layers: [fromManifest("eeSpringsKarst"), fromManifest("eeGroundwaterProtection"), fromManifest("eeContaminatedSites")] },
      { title: "廢棄物", layers: [fromManifest("eeWasteFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("eeRescueStations"), fromManifest("eeFireWaterPoints")] },
      { title: "警政", layers: [fromManifest("eePoliceBorder")] },
    ],
  },
  {
    title: "運動休閒",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("eeSports")] },
    ],
  },
  {
    title: "觀光",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然", layers: [fromManifest("eeBathingSites"), fromManifest("eeHikingTrails")] },
      { title: "營地與山屋", layers: [fromManifest("eeRmkVisitor")] },
      { title: "住宿", layers: [fromManifest("eeAccommodation")] },
    ],
  },
  {
    title: "文化",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("eeCulture")] },
      { title: "文化資產", layers: [fromManifest("eeMonuments")] },
    ],
  },
  {
    title: "宗教",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("eeChurchesCemeteries")] },
    ],
  },
  {
    title: "基礎建設",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "郵政與便民", layers: [fromManifest("eePostAtm")] },
    ],
  },
  {
    title: "自然保育",
    country: "EE",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("eeProtectedAreas"), fromManifest("eeNatura2000")] },
      { title: "關鍵棲地", layers: [fromManifest("eeKeyHabitats")] },
      { title: "濕地", layers: [fromManifest("eeMires")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇳🇱 荷蘭（2026-12-01 第 0–13 波，38 層；12 省、342 市鎮）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("nlAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("nlPopulation")] },
    ],
  },
  {
    title: "交通",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "公車", layers: [fromManifest("nlTransitStops")] },
      { title: "機場與港口", layers: [fromManifest("nlPortsAirports")] },
      { title: "公路", layers: [fromManifest("nlMainRoads")] },
      { title: "鐵路", layers: [fromManifest("nlRailways")] },
      { title: "交通事故", layers: [fromManifest("nlTrafficAccidents")] },
      { title: "橋梁", layers: [fromManifest("nlRoadStructures")] },
      { title: "自行車", layers: [fromManifest("nlCyclingNetwork")] },
      { title: "航道", layers: [fromManifest("nlWaterways"), fromManifest("nlNavMarks"), fromManifest("nlLighthouses"), fromManifest("nlFerryRoutes")] },
    ],
  },
  {
    title: "醫療",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("nlHospitals")] },
    ],
  },
  {
    title: "能源",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "發電", layers: [fromManifest("nlPowerPlants")] },
      { title: "電網", layers: [fromManifest("nlPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("nlWindTurbines"), fromManifest("nlOffshoreWind")] },
      { title: "充電站", layers: [fromManifest("nlEvCharging")] },
      { title: "加油站", layers: [fromManifest("nlFuelStations")] },
      { title: "油氣", layers: [fromManifest("nlOilGas")] },
    ],
  },
  {
    title: "水資源",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("nlWaterBoards"), fromManifest("nlPrimaryDikes"), fromManifest("nlRegionalDikes"), fromManifest("nlPumpingStations")] },
      { title: "水文測站", layers: [fromManifest("nlWaterStations")] },
      { title: "水質與污水", layers: [fromManifest("nlWastewaterPlants")] },
    ],
  },
  {
    title: "災害",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("nlEarthquakes")] },
      { title: "斷層", layers: [fromManifest("nlBrabantFaults")] },
    ],
  },
  {
    title: "環境氣候",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "土壤地下水", layers: [fromManifest("nlGroundwaterWells")] },
      { title: "工業污染源", layers: [fromManifest("nlIndustrialFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("nlFireStations")] },
      { title: "警政", layers: [fromManifest("nlPoliceStations")] },
      { title: "轄區", layers: [fromManifest("nlSafetyRegions")] },
    ],
  },
  {
    title: "觀光",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然", layers: [fromManifest("nlBathingSites")] },
    ],
  },
  {
    title: "海洋",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "漁業", layers: [fromManifest("nlFisheriesMeasures"), fromManifest("nlShellfishPlots"), fromManifest("nlShellfishHabitats")] },
      { title: "海岸", layers: [fromManifest("nlCoastline")] },
    ],
  },
  {
    title: "文化",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("nlMuseums")] },
      { title: "文化資產", layers: [fromManifest("nlMonuments")] },
    ],
  },
  {
    title: "宗教",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("nlCemeteries")] },
    ],
  },
  {
    title: "基礎建設",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "郵政與便民", layers: [fromManifest("nlPostAtm")] },
    ],
  },
  {
    title: "自然保育",
    country: "NL",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("nlNatura2000"), fromManifest("nlNationalParks")] },
      { title: "濕地", layers: [fromManifest("nlRamsarWetlands")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇨🇭 瑞士（2026-12-01 第 0–5、11 波，39 層；12-14 補同概念次要來源 25 層，共 64 層；26 州、2,110 市鎮）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("chAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("chPopulation")] },
    ],
  },
  {
    title: "交通",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "公車", layers: [fromManifest("chTransitStops")] },
      { title: "鐵路", layers: [fromManifest("chRailways")] },
      { title: "公路", layers: [fromManifest("chMainRoads")] },
      { title: "機場與港口", layers: [fromManifest("chAirports"), fromManifest("chHarboursOsm"), fromManifest("chDroneZones")] },
      { title: "航道", layers: [fromManifest("chRhineWaterway"), fromManifest("chShippingLines"), fromManifest("chNavMarksOsm")] },
      { title: "共享運具", layers: [fromManifest("chSharedMobility")] },
    ],
  },
  {
    title: "能源",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "發電", layers: [fromManifest("chPowerPlants"), fromManifest("chThermalNetworks")] },
      { title: "電網", layers: [fromManifest("chPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("chRenewables"), fromManifest("chDeepGeothermal"), fromManifest("chWindPotential")] },
      { title: "油氣", layers: [fromManifest("chGasPipelines")] },
      { title: "加油站", layers: [fromManifest("chFuelStations")] },
    ],
  },
  {
    title: "水資源",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "河川", layers: [fromManifest("chRivers")] },
      { title: "水文測站", layers: [fromManifest("chHydroStations"), fromManifest("chGaugingStations")] },
      { title: "水利設施", layers: [fromManifest("chDams")] },
      { title: "自來水", layers: [fromManifest("chWaterFacilities")] },
      { title: "水質與污水", layers: [fromManifest("chWastewaterPlants")] },
    ],
  },
  {
    title: "災害",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("chEarthquakes"), fromManifest("chSeismicZones"), fromManifest("chHistoricEarthquakes")] },
      { title: "崩塌", layers: [fromManifest("chHazardIndication"), fromManifest("chNaturalEvents")] },
      { title: "積雪", layers: [fromManifest("chAvalancheAccidents"), fromManifest("chImisStations")] },
      { title: "核安", layers: [fromManifest("chNuclear")] },
      { title: "管線與儲槽", layers: [fromManifest("chMajorAccident")] },
    ],
  },
  {
    title: "環境氣候",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "永凍土與冰川", layers: [fromManifest("chGlaciers")] },
      { title: "土壤地下水", layers: [fromManifest("chGroundwaterProtection"), fromManifest("chContaminatedSites"), fromManifest("chGroundwaterStations"), fromManifest("chGroundwaterBodies"), fromManifest("chContaminatedTransport"), fromManifest("chContaminatedMilitary")] },
      { title: "氣象站", layers: [fromManifest("chWeatherStations")] },
      { title: "空氣品質", layers: [fromManifest("chAirQualityStations")] },
    ],
  },
  {
    title: "廢棄物",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "處理設施", layers: [fromManifest("chIncinerators")] },
    ],
  },
  {
    title: "觀光",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然", layers: [fromManifest("chBathingWater"), fromManifest("chNaturalSights"), fromManifest("chUnescoNature"), fromManifest("chThermalWaters")] },
      { title: "戶外遊憩地", layers: [fromManifest("chCycleRoutes"), fromManifest("chHikingRoutes"), fromManifest("chLeisureFacilities")] },
    ],
  },
  {
    title: "自然保育",
    country: "CH",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("chParks"), fromManifest("chWildlifeReserves"), fromManifest("chAmphibianSites"), fromManifest("chDryMeadows"), fromManifest("chLandscapesBln"), fromManifest("chWildlifeRestZones"), fromManifest("chProNatura")] },
      { title: "濕地", layers: [fromManifest("chFloodplains"), fromManifest("chMoors"), fromManifest("chRamsar")] },
      { title: "綠網與生態", layers: [fromManifest("chWildlifeNetwork"), fromManifest("chAmphibianRoads")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇸🇬 新加坡（2026-12-18 第 0–10 波，96 層；本島與離島，5 Region、55 Planning Area、332 Subzone）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("sgAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("sgPlacesGeonames")] },
      { title: "地形", layers: [fromManifest("sgTerrainHillshade"), fromManifest("sgTerrainRelief")] },
    ],
  },
  {
    title: "人口社經",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("sgPopulation"), fromManifest("sgHouseholds")] },
      { title: "社區據點", layers: [fromManifest("sgCommunityClubsPa"), fromManifest("sgCommunityClubsPassion"), fromManifest("sgConstituencyOffices"), fromManifest("sgHdbBranches"), fromManifest("sgNeaOffices"), fromManifest("sgResidentsNetworksPa")] },
      { title: "選區", layers: [fromManifest("sgElectoral2025")] },
      { title: "土地利用", layers: [fromManifest("sgLandUseMp2025")] },
      { title: "建物", layers: [fromManifest("sgBuildingsMp2025"), fromManifest("sgHdbBuildings"), fromManifest("sgGreenRoofsOsm")] },
    ],
  },
  {
    title: "房地產",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "HDB 價格", layers: [fromManifest("sgHdbResaleTown"), fromManifest("sgHdbRentalTown")] },
      { title: "工業用地", layers: [fromManifest("sgIndustrialLandSalesJtc")] },
    ],
  },
  {
    title: "工商登記",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "金融", layers: [fromManifest("sgBanksAtmsOverture"), fromManifest("sgMoneyChangersMas"), fromManifest("sgRemittanceMas")] },
    ],
  },
  {
    title: "交通",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "機場", layers: [fromManifest("sgAirports")] },
      { title: "公車", layers: [fromManifest("sgBusStopsLta")] },
      { title: "捷運", layers: [fromManifest("sgMrtExits")] },
      { title: "軌道", layers: [fromManifest("sgRailLines")] },
      { title: "公路", layers: [fromManifest("sgRoads")] },
      { title: "橋梁", layers: [fromManifest("sgBridgesOsm"), fromManifest("sgBridgesLta")] },
      { title: "自行車", layers: [fromManifest("sgCyclingPathsLta"), fromManifest("sgParkConnectorsTracks"), fromManifest("sgBikeRental")] },
      { title: "停車", layers: [fromManifest("sgHdbCarparks")] },
      { title: "安全區", layers: [fromManifest("sgSafetyZones")] },
      { title: "計程車", layers: [fromManifest("sgTaxiStops")] },
    ],
  },
  {
    title: "能源",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "加油站", layers: [fromManifest("sgFuelStations")] },
      { title: "油氣設施", layers: [fromManifest("sgOilGas")] },
      { title: "電網", layers: [fromManifest("sgPowerGrid")] },
      { title: "電廠", layers: [fromManifest("sgPowerPlants")] },
      { title: "再生能源", layers: [fromManifest("sgSolarPvRegion")] },
    ],
  },
  {
    title: "水資源",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "水體", layers: [fromManifest("sgWaterbodiesMp2025")] },
      { title: "ABC 水域", layers: [fromManifest("sgAbcWatersSites"), fromManifest("sgAbcWatersCompleted")] },
    ],
  },
  {
    title: "海洋",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "海域範圍", layers: [fromManifest("sgEezSingapore")] },
    ],
  },
  {
    title: "災害",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "排水", layers: [fromManifest("sgWaterLevelSensors")] },
      { title: "地震", layers: [fromManifest("sgEarthquakesUsgs")] },
    ],
  },
  {
    title: "環境氣候",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "設施排放", layers: [fromManifest("sgEmissionsClimateTrace")] },
    ],
  },
  {
    title: "自然保育",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("sgNatureAreasMp2025"), fromManifest("sgNatureReservesGazette"), fromManifest("sgMarineProtectedWdpca")] },
      { title: "公園", layers: [fromManifest("sgParksNparks"), fromManifest("sgParkFacilitiesNparks")] },
      { title: "樹木", layers: [fromManifest("sgHeritageTrees"), fromManifest("sgHeritageRoadBuffers"), fromManifest("sgTreeConservationAreas")] },
      { title: "紅樹林", layers: [fromManifest("sgMangrovesGmw2010")] },
    ],
  },
  {
    title: "農業",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "農場", layers: [fromManifest("sgFarmsOverture")] },
    ],
  },
  {
    title: "教育",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("sgSchoolsMoe")] },
      { title: "學前", layers: [fromManifest("sgChildcareEcda"), fromManifest("sgStudentCareCentres")] },
    ],
  },
  {
    title: "醫療",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "診所", layers: [fromManifest("sgChasClinics")] },
      { title: "藥局", layers: [fromManifest("sgPharmaciesHsa")] },
    ],
  },
  {
    title: "社福長照",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "社福設施", layers: [fromManifest("sgSocialFacilitiesOsm")] },
      { title: "身心障礙", layers: [fromManifest("sgDisabilityServices")] },
      { title: "社會服務", layers: [fromManifest("sgSocialServiceOffices")] },
      { title: "長者照護", layers: [fromManifest("sgEldercareMoh"), fromManifest("sgDementiaGoToPoints")] },
    ],
  },
  {
    title: "消防",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("sgFireStations"), fromManifest("sgFirePosts")] },
      { title: "民防避難", layers: [fromManifest("sgCivilShelters")] },
      { title: "公共 AED", layers: [fromManifest("sgAedPublic")] },
    ],
  },
  {
    title: "執法治安",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("sgPoliceEstablishments")] },
    ],
  },
  {
    title: "文化",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "古蹟", layers: [fromManifest("sgMonumentsNhb"), fromManifest("sgHistoricSites"), fromManifest("sgConservationAreasMp2025"), fromManifest("sgConservedBuildingsMp2025")] },
      { title: "圖書館", layers: [fromManifest("sgLibrariesNlb")] },
      { title: "表演場館", layers: [fromManifest("sgTheatresNac"), fromManifest("sgArtsVenuesOsm")] },
    ],
  },
  {
    title: "觀光",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "景點", layers: [fromManifest("sgTouristAttractions")] },
      { title: "住宿", layers: [fromManifest("sgHotelsHlb")] },
      { title: "遊客資訊", layers: [fromManifest("sgInfoPointsOsm")] },
      { title: "美食", layers: [fromManifest("sgFoodCentresMarketsNea"), fromManifest("sgHawkerCentres")] },
    ],
  },
  {
    title: "殯葬",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "殯葬設施", layers: [fromManifest("sgAfterDeathFacilities"), fromManifest("sgAshScatteringGardens"), fromManifest("sgCemeteriesActive"), fromManifest("sgCrematoria")] },
    ],
  },
  {
    title: "運動休閒",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "健身", layers: [fromManifest("sgGymsHpb")] },
      { title: "運動設施", layers: [fromManifest("sgSportFacilities")] },
      { title: "運動中心", layers: [fromManifest("sgSportsgCentres")] },
      { title: "水上運動", layers: [fromManifest("sgWaterActivityCentres")] },
    ],
  },
  {
    title: "廢棄物",
    country: "SG",
    defaultCollapsed: true,
    groups: [
      { title: "回收", layers: [fromManifest("sgEwasteRecycling"), fromManifest("sgHazardousWasteCollectors"), fromManifest("sgLightbulbRecycling"), fromManifest("sgRecyclingBins")] },
      { title: "處置場", layers: [fromManifest("sgWasteDisposalSites")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇲🇹 馬爾他（2026-12-12 第 0–8 波，53 層；Malta、Gozo、Comino 三島，6 region、68 local council）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("mtAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("mtPlacenames")] },
    ],
  },
  {
    title: "人口社經",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("mtPopulation")] },
      { title: "土地利用", layers: [fromManifest("mtLandCover")] },
      { title: "建物", layers: [fromManifest("mtBuildingsOsm")] },
    ],
  },
  {
    title: "交通",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("mtRoadsOsm")] },
      { title: "公車", layers: [fromManifest("mtTransitStopsOsm")] },
      { title: "機場與港口", layers: [fromManifest("mtAirports"), fromManifest("mtFerryOsm"), fromManifest("mtHubsOsm"), fromManifest("mtPortsEmodnet")] },
    ],
  },
  {
    title: "能源",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "電網", layers: [fromManifest("mtEnemaltaGrid")] },
      { title: "電廠", layers: [fromManifest("mtPowerOsm")] },
      { title: "再生能源", layers: [fromManifest("mtSolarOsm")] },
      { title: "加油站", layers: [fromManifest("mtFuelOilOsm")] },
      { title: "管線與儲槽", layers: [fromManifest("mtOffshoreOil")] },
    ],
  },
  {
    title: "水資源",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "水質與污水", layers: [fromManifest("mtBathingSites"), fromManifest("mtWaterFacilities")] },
      { title: "河川", layers: [fromManifest("mtWaterOsm")] },
      { title: "地下水", layers: [fromManifest("mtGroundwaterMonitoring")] },
    ],
  },
  {
    title: "海洋",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "漁業", layers: [fromManifest("mtFisheries"), fromManifest("mtAquaculture")] },
      { title: "海域", layers: [fromManifest("mtBunkeringAreas"), fromManifest("mtHarbourApproach"), fromManifest("mtMsfdFacilities")] },
      { title: "航標", layers: [fromManifest("mtSeamarksOsm")] },
      { title: "海洋監測", layers: [fromManifest("mtMarineMonitoring"), fromManifest("mtMarinePlatforms")] },
      { title: "海底", layers: [fromManifest("mtMeditsMaerl")] },
    ],
  },
  {
    title: "災害",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "危險物品", layers: [fromManifest("mtComahSites")] },
      { title: "淹水", layers: [fromManifest("mtFloodHazard")] },
      { title: "野火", layers: [fromManifest("mtBurntAreas")] },
      { title: "地震", layers: [fromManifest("mtEarthquakes")] },
      { title: "地質", layers: [fromManifest("mtGeology")] },
    ],
  },
  {
    title: "環境氣候",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "空氣品質", layers: [fromManifest("mtEnvMonitoring")] },
      { title: "輻射", layers: [fromManifest("mtRadiationPoints")] },
    ],
  },
  {
    title: "自然保育",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "海洋保育", layers: [fromManifest("mtSeabedHabitats")] },
      { title: "保護區", layers: [fromManifest("mtProtectedAreas")] },
      { title: "林地", layers: [fromManifest("mtTreeProtected")] },
      { title: "棲地", layers: [fromManifest("mtHabitatsArt17"), fromManifest("mtNaturaBiotopes")] },
      { title: "景觀", layers: [fromManifest("mtLandscapeSped")] },
      { title: "入侵種", layers: [fromManifest("mtInvasiveSpecies")] },
    ],
  },
  {
    title: "教育",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("mtSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("mtHospitalsOsm")] },
      { title: "藥局", layers: [fromManifest("mtPharmacies")] },
    ],
  },
  {
    title: "社福長照",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "長者住宿", layers: [fromManifest("mtCareOsm")] },
    ],
  },
  {
    title: "執法治安",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("mtEmergencyOsm")] },
      { title: "消防", layers: [fromManifest("mtCpdSites")] },
    ],
  },
  {
    title: "文化",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "水下文化資產", layers: [fromManifest("mtWreckZones")] },
    ],
  },
  {
    title: "運動休閒",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "海域遊憩", layers: [fromManifest("mtSwimDiveZones")] },
    ],
  },
  {
    title: "廢棄物",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "回收點", layers: [fromManifest("mtWasteOsm")] },
    ],
  },
  {
    title: "基礎建設",
    country: "MT",
    defaultCollapsed: true,
    groups: [
      { title: "礦場", layers: [fromManifest("mtQuarries")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇰🇭 柬埔寨（2026-12-18 第 0–7 波，77 層；25 省、203 郡）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "行政區界", layers: [fromManifest("khAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("khPlaceNames"), fromManifest("khPlacesOsm")] },
      { title: "地形", layers: [fromManifest("khTerrainHillshade"), fromManifest("khTerrainRelief")] },
    ],
  },
  {
    title: "人口社經",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("khPopulation"), fromManifest("khPopulationKontur")] },
      { title: "貧困", layers: [fromManifest("khPovertyOdc")] },
    ],
  },
  {
    title: "交通",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "機場", layers: [fromManifest("khAirports")] },
      { title: "橋梁", layers: [fromManifest("khBridgesOsm")] },
      { title: "充電", layers: [fromManifest("khEvChargingOdc")] },
      { title: "港埠", layers: [fromManifest("khHubsOsm")] },
      { title: "鐵路", layers: [fromManifest("khRailwaysOdc"), fromManifest("khRailwaysOsm")] },
      { title: "公路", layers: [fromManifest("khRoadFacilitiesOsm"), fromManifest("khRoadsOsm")] },
      { title: "車站與碼頭", layers: [fromManifest("khStationsOsm")] },
    ],
  },
  {
    title: "能源",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "供電", layers: [fromManifest("khElectricityLicensesOdc")] },
      { title: "燃料", layers: [fromManifest("khFuelOsm")] },
      { title: "油氣", layers: [fromManifest("khOilGasBlocksOdc")] },
      { title: "電網", layers: [fromManifest("khPowerOsm"), fromManifest("khSubstationsOdc"), fromManifest("khTransmissionLinesOdc")] },
      { title: "電廠", layers: [fromManifest("khPowerPlantsOdc")] },
    ],
  },
  {
    title: "水資源",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "運河", layers: [fromManifest("khCanalsOdc")] },
      { title: "堤防與水壩", layers: [fromManifest("khDamsLeveesOdc")] },
      { title: "水系", layers: [fromManifest("khHydroOsm"), fromManifest("khRiversOdc")] },
      { title: "觀測站", layers: [fromManifest("khRainfallStationsOdc")] },
      { title: "水務設施", layers: [fromManifest("khWaterFacilitiesOsm")] },
    ],
  },
  {
    title: "海洋",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "漁業", layers: [fromManifest("khAquaculture2011"), fromManifest("khFisheriesAreasOdc"), fromManifest("khMarineFisheriesAreas")] },
    ],
  },
  {
    title: "災害",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "戰史紀錄", layers: [fromManifest("khBombing19651975")] },
      { title: "未爆彈", layers: [fromManifest("khErwBaseline"), fromManifest("khErwCasualtiesKhet")] },
      { title: "洪水", layers: [fromManifest("khFloodDisastersKhet"), fromManifest("khFloodExtentWfp"), fromManifest("khFloodProne2013")] },
    ],
  },
  {
    title: "環境氣候",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "空氣污染", layers: [fromManifest("khEmissionSourcesClimateTrace")] },
      { title: "氣象站", layers: [fromManifest("khWeatherStationsIsd")] },
    ],
  },
  {
    title: "自然保育",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("khBiodiversityCorridorsOdc"), fromManifest("khProtectedAreasOdc")] },
      { title: "物種紀錄", layers: [fromManifest("khIrrawaddyDolphinGbif")] },
      { title: "濕地與紅樹林", layers: [fromManifest("khMangrovesOdc"), fromManifest("khWetlandsOdc"), fromManifest("khWetlandsOsm"), fromManifest("khMangrovesGmw")] },
    ],
  },
  {
    title: "農業",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "農地", layers: [fromManifest("khCroplandOdc")] },
      { title: "畜牧", layers: [fromManifest("khLivestock2011")] },
      { title: "土壤", layers: [fromManifest("khSoilsOdc")] },
      { title: "農林道路", layers: [fromManifest("khTracksOsm")] },
      { title: "市場與設施", layers: [fromManifest("khMarketsOsm")] },
    ],
  },
  {
    title: "林業",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "社區林", layers: [fromManifest("khCommunityForestsOdc")] },
    ],
  },
  {
    title: "房地產",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "土地租讓", layers: [fromManifest("khEconomicLandConcessions"), fromManifest("khSocialLandConcessions")] },
      { title: "土地登記", layers: [fromManifest("khLandRegistrationProgress")] },
      { title: "地價", layers: [fromManifest("khLandPricesPp")] },
    ],
  },
  {
    title: "工商登記",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "金融與郵政", layers: [fromManifest("khPostBanksOsm")] },
      { title: "工業", layers: [fromManifest("khFactoriesOsm"), fromManifest("khIndustrialZonesOsm"), fromManifest("khSpecialEconomicZones")] },
      { title: "礦業", layers: [fromManifest("khMiningConcessions")] },
    ],
  },
  {
    title: "觀光",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "旅宿與餐飲", layers: [fromManifest("khStayEatOsm")] },
      { title: "景點", layers: [fromManifest("khTourismOsm")] },
    ],
  },
  {
    title: "教育",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "學前教育", layers: [fromManifest("khPreschoolsOdc")] },
      { title: "學校", layers: [fromManifest("khSchoolsOsm"), fromManifest("khSchoolsRoap")] },
    ],
  },
  {
    title: "醫療",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("khHealthOdc"), fromManifest("khHealthOsm")] },
    ],
  },
  {
    title: "宗教",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("khReligiousOsm")] },
    ],
  },
  {
    title: "文化",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("khCultureOsm")] },
      { title: "古蹟遺址", layers: [fromManifest("khHeritageOsm")] },
    ],
  },
  {
    title: "政治",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "選舉", layers: [fromManifest("khElection2023"), fromManifest("khPollingStationsPp")] },
    ],
  },
  {
    title: "原民與農村",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "原住民", layers: [fromManifest("khIndigenousKhet")] },
    ],
  },
  {
    title: "基礎建設",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "公共服務", layers: [fromManifest("khPostOffices")] },
      { title: "通訊", layers: [fromManifest("khTelecomTowersOsm")] },
    ],
  },
  {
    title: "都市分析",
    country: "KH",
    defaultCollapsed: true,
    groups: [
      { title: "土地使用", layers: [fromManifest("khLanduseOsm")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇹🇱 東帝汶（2026-12-18 第 0–8 波，48 層；14 municipality、65 administrative post、442 suco）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("tlAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("tlPlaces")] },
      { title: "地形", layers: [fromManifest("tlTerrainHillshade"), fromManifest("tlTerrainRelief")] },
    ],
  },
  {
    title: "人口社經",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("tlPopulation"), fromManifest("tlPopulationSuco")] },
      { title: "建物", layers: [fromManifest("tlBuildings")] },
      { title: "土地利用", layers: [fromManifest("tlLandCover")] },
      { title: "社經指標", layers: [fromManifest("tlCensusSocioeconomic")] },
      { title: "貧窮", layers: [fromManifest("tlMpiPoverty")] },
    ],
  },
  {
    title: "交通",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("tlRoads")] },
      { title: "步道", layers: [fromManifest("tlTrailsTracks")] },
      { title: "橋梁與隧道", layers: [fromManifest("tlBridgesTunnels")] },
      { title: "機場與港口", layers: [fromManifest("tlFerryRoutes"), fromManifest("tlPortsAirports"), fromManifest("tlAirportsOurairports")] },
      { title: "停車", layers: [fromManifest("tlParking")] },
    ],
  },
  {
    title: "能源",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "油氣", layers: [fromManifest("tlAnpOilGasFields")] },
      { title: "加油站", layers: [fromManifest("tlFuelStations")] },
      { title: "管線與儲槽", layers: [fromManifest("tlOilGasFacilities")] },
      { title: "電廠", layers: [fromManifest("tlPowerGeneration")] },
      { title: "電網", layers: [fromManifest("tlPowerGrid")] },
    ],
  },
  {
    title: "水資源",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "河川", layers: [fromManifest("tlWaterNetwork")] },
      { title: "水利設施", layers: [fromManifest("tlWaterFacilitiesOsm")] },
    ],
  },
  {
    title: "海洋",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "海域", layers: [fromManifest("tlMarineEez")] },
    ],
  },
  {
    title: "災害",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("tlEarthquakes")] },
      { title: "淹水", layers: [fromManifest("tlFloodExposure")] },
      { title: "暴露", layers: [fromManifest("tlGar15Exposure")] },
      { title: "災害事件", layers: [fromManifest("tlHazardEvents")] },
    ],
  },
  {
    title: "環境氣候",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "植被", layers: [fromManifest("tlNdviPost")] },
      { title: "樹木", layers: [fromManifest("tlUrbanTrees")] },
      { title: "地表溫度", layers: [fromManifest("tlLstModis2024")] },
    ],
  },
  {
    title: "自然保育",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "物種", layers: [fromManifest("tlSpeciesOccurrences")] },
      { title: "紅樹林", layers: [fromManifest("tlGmwMangroves")] },
      { title: "保護區", layers: [fromManifest("tlProtectedAreas")] },
    ],
  },
  {
    title: "農業",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "糧價市場", layers: [fromManifest("tlWfpMarkets")] },
    ],
  },
  {
    title: "觀光",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "自然景點", layers: [fromManifest("tlNatureAttractions")] },
      { title: "旅宿與餐飲", layers: [fromManifest("tlStayEat")] },
    ],
  },
  {
    title: "教育",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("tlSchools"), fromManifest("tlSchoolGrounds")] },
    ],
  },
  {
    title: "醫療",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("tlHealthFacilities")] },
      { title: "可及性", layers: [fromManifest("tlHeigitAccess")] },
    ],
  },
  {
    title: "基礎建設",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "援助專案", layers: [fromManifest("tlIatiAidLocations")] },
      { title: "公共工程", layers: [fromManifest("tlPublicWorksProjects")] },
      { title: "銀行與郵局", layers: [fromManifest("tlBanksAtm"), fromManifest("tlPostalServices")] },
    ],
  },
  {
    title: "文化",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("tlCemeteries")] },
      { title: "文化場館", layers: [fromManifest("tlCulturalVenues")] },
      { title: "歷史與紀念地", layers: [fromManifest("tlHeritageSites")] },
    ],
  },
  {
    title: "宗教",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("tlWorshipPlaces")] },
    ],
  },
  {
    title: "運動休閒",
    country: "TL",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("tlSportsVenues")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇧🇳 汶萊（2026-12-18 第 0–10 波，55 層；本土與 Temburong 飛地，4 daerah、39 mukim、491 kampung）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("bnAdminBoundaries")] },
      { title: "地籍", layers: [fromManifest("bnCadastre")] },
      { title: "等高線", layers: [fromManifest("bnContours")] },
      { title: "地形", layers: [fromManifest("bnTerrainHillshade"), fromManifest("bnTerrainRelief")] },
    ],
  },
  {
    title: "人口社經",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("bnPopulation")] },
      { title: "土地利用", layers: [fromManifest("bnDistplan"), fromManifest("bnLandCover")] },
      { title: "建物", layers: [fromManifest("bnBuildings")] },
      { title: "銀行", layers: [fromManifest("bnBanksOsm")] },
    ],
  },
  {
    title: "交通",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("bnRoads"), fromManifest("bnTracksOsm"), fromManifest("bnBridges"), fromManifest("bnRoadFacilities")] },
      { title: "公車", layers: [fromManifest("bnBusStops")] },
      { title: "機場與港口", layers: [fromManifest("bnAirports"), fromManifest("bnHubsOsm"), fromManifest("bnWaterwayTransportOsm")] },
      { title: "停車", layers: [fromManifest("bnParkingOsm")] },
      { title: "交通事故", layers: [fromManifest("bnRoadAccidents")] },
    ],
  },
  {
    title: "教育",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("bnSchools"), fromManifest("bnSchoolBuildings")] },
    ],
  },
  {
    title: "醫療",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("bnHealthFacilities")] },
    ],
  },
  {
    title: "宗教",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "清真寺與禮拜所", layers: [fromManifest("bnReligiousSites")] },
    ],
  },
  {
    title: "文化",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "歷史古蹟", layers: [fromManifest("bnHeritageOsm")] },
      { title: "博物館與圖書館", layers: [fromManifest("bnMuseumsOsm")] },
    ],
  },
  {
    title: "觀光",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "旅宿與餐飲", layers: [fromManifest("bnStayEatOsm")] },
      { title: "景點", layers: [fromManifest("bnTourismOsm")] },
    ],
  },
  {
    title: "運動休閒",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("bnSportsOsm")] },
    ],
  },
  {
    title: "殯葬",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("bnCemeteriesOsm")] },
    ],
  },
  {
    title: "能源",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "加油站", layers: [fromManifest("bnFuelOsm")] },
      { title: "油氣", layers: [fromManifest("bnOffshoreOil")] },
      { title: "電網", layers: [fromManifest("bnPowerGrid")] },
      { title: "電廠", layers: [fromManifest("bnPowerOsm"), fromManifest("bnPowerPlants")] },
      { title: "再生能源", layers: [fromManifest("bnSolarOsm")] },
    ],
  },
  {
    title: "環境氣候",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "溫室氣體", layers: [fromManifest("bnEmissionSources")] },
      { title: "地表溫度", layers: [fromManifest("bnLstModis2024")] },
    ],
  },
  {
    title: "災害",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("bnEarthquakes")] },
      { title: "地質", layers: [fromManifest("bnGeology"), fromManifest("bnSoilBorings")] },
    ],
  },
  {
    title: "消防",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "水上屋火災", layers: [fromManifest("bnWaterVillageFires")] },
      { title: "消防局", layers: [fromManifest("bnFireStations")] },
    ],
  },
  {
    title: "執法治安",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("bnPoliceStations")] },
    ],
  },
  {
    title: "基礎建設",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "政府與社區建物", layers: [fromManifest("bnCivicBuildings")] },
    ],
  },
  {
    title: "農業",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "養殖", layers: [fromManifest("bnAquaculture")] },
      { title: "土壤", layers: [fromManifest("bnSoilProperties")] },
    ],
  },
  {
    title: "海洋",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "海洋生態", layers: [fromManifest("bnCoralReefs")] },
    ],
  },
  {
    title: "自然保育",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("bnMarineProtected")] },
      { title: "物種紀錄", layers: [fromManifest("bnGbifOccurrences")] },
      { title: "樹木", layers: [fromManifest("bnTreesOsm")] },
    ],
  },
  {
    title: "廢棄物",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "回收點", layers: [fromManifest("bnRecyclingOsm")] },
      { title: "廢棄物設施", layers: [fromManifest("bnWasteOsm")] },
    ],
  },
  {
    title: "水資源",
    country: "BN",
    defaultCollapsed: true,
    groups: [
      { title: "排水", layers: [fromManifest("bnDrainageStructures")] },
      { title: "河川", layers: [fromManifest("bnHydro")] },
      { title: "污水", layers: [fromManifest("bnSewerFacilities")] },
      { title: "供水", layers: [fromManifest("bnWaterReservoirs")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇲🇴 澳門（站主限定，63 層；7 堂區）
  // ───────────────────────────────────────────────────────────────
  // ── 香港（站主限定）──
  {
    title: "底圖",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("hkAdminBoundaries"), fromManifest("hkDcConstituencies"), fromManifest("hkVillages"), fromManifest("hkHarbourLimit")] },
      { title: "規劃", layers: [fromManifest("hkOzpPlanningAreas")] },
      { title: "建物", layers: [fromManifest("hkBuildings")] },
      { title: "地籍", layers: [fromManifest("hkLots")] },
      { title: "地名", layers: [fromManifest("hkGazetteer")] },
      { title: "地形", layers: [fromManifest("hkTerrain"), fromManifest("hkContours")] },
    ],
  },
  {
    title: "人口社經",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("hkPopulation")] },
    ],
  },
  {
    title: "房地產",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "估價", layers: [fromManifest("hkRvdValuation")] },
      { title: "屋齡", layers: [fromManifest("hkBuildingAge")] },
      { title: "成交", layers: [fromManifest("hkHosTransactions2024")] },
      { title: "供給", layers: [fromManifest("hkPresaleConsents"), fromManifest("hkLandSales")] },
      { title: "公營住宅", layers: [fromManifest("hkHousingProgramme"), fromManifest("hkPublicHousing")] },
    ],
  },
  {
    title: "工商登記",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "機構單位", layers: [fromManifest("hkEstablishments")] },
    ],
  },
  {
    title: "土地利用",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "工業用地", layers: [fromManifest("hkIndustrialLand")] },
    ],
  },
  {
    title: "交通",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("hkRoads")] },
      { title: "橋梁與隧道", layers: [fromManifest("hkRoadStructures")] },
      { title: "道路設施", layers: [fromManifest("hkPedestrianFacilities"), fromManifest("hkTrafficFacilities")] },
      { title: "交通事故", layers: [fromManifest("hkJunctionBlacksites")] },
      { title: "公車", layers: [fromManifest("hkTransitStops")] },
      { title: "軌道與渡輪", layers: [fromManifest("hkTramFerry")] },
      { title: "停車", layers: [fromManifest("hkMeteredParking")] },
      { title: "口岸", layers: [fromManifest("hkBorderControl")] },
      { title: "航空", layers: [fromManifest("hkAirports")] },
      { title: "航運", layers: [fromManifest("hkCargoWorkingAreas")] },
    ],
  },
  {
    title: "能源",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("hkPowerPlants")] },
      { title: "電網", layers: [fromManifest("hkPowerGridOsm")] },
      { title: "加油站", layers: [fromManifest("hkFuelStations")] },
      { title: "油庫", layers: [fromManifest("hkOilStorage")] },
    ],
  },
  {
    title: "基礎建設",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "金融", layers: [fromManifest("hkBankBranches")] },
      { title: "郵政", layers: [fromManifest("hkPostOffices")] },
      { title: "公共設施", layers: [fromManifest("hkFehdFacilities"), fromManifest("hkMarkets")] },
    ],
  },
  {
    title: "通訊",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "廣播電視", layers: [fromManifest("hkDttCoverage")] },
    ],
  },
  {
    title: "水資源",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "排水", layers: [fromManifest("hkDrainage")] },
      { title: "供水", layers: [fromManifest("hkWaterSupply")] },
      { title: "雨量", layers: [fromManifest("hkRaingauges")] },
      { title: "污水", layers: [fromManifest("hkSewageFacilities")] },
    ],
  },
  {
    title: "廢棄物",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "資源回收", layers: [fromManifest("hkRecyclingPoints")] },
      { title: "處理設施", layers: [fromManifest("hkWasteFacilities")] },
    ],
  },
  {
    title: "災害",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("hkFloodProneAreas")] },
      { title: "颱風", layers: [fromManifest("hkTyphoonTracks")] },
      { title: "坡地", layers: [fromManifest("hkLandslides"), fromManifest("hkSlopes"), fromManifest("hkHillsideWorks")] },
      { title: "地質", layers: [fromManifest("hkGeology")] },
    ],
  },
  {
    title: "消防",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "消防召喚", layers: [fromManifest("hkFireCalls")] },
      { title: "消防據點", layers: [fromManifest("hkFireStations")] },
    ],
  },
  {
    title: "民防避難",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "避難設施", layers: [fromManifest("hkTemporaryShelters")] },
    ],
  },
  {
    title: "執法治安",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("hkPolice")] },
      { title: "矯正", layers: [fromManifest("hkCorrectional")] },
    ],
  },
  {
    title: "醫療",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "急救", layers: [fromManifest("hkAed")] },
      { title: "醫療院所", layers: [fromManifest("hkHealthFacilities")] },
      { title: "戒癮", layers: [fromManifest("hkDrugTreatment")] },
    ],
  },
  {
    title: "社福長照",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "日間照顧", layers: [fromManifest("hkCareServices")] },
      { title: "院舍", layers: [fromManifest("hkElderlyResidential")] },
      { title: "社福中心", layers: [fromManifest("hkSocialServiceCentres")] },
    ],
  },
  {
    title: "教育",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("hkSchools")] },
      { title: "幼兒園", layers: [fromManifest("hkKindergartens")] },
      { title: "校地", layers: [fromManifest("hkSchoolPremises")] },
      { title: "學區", layers: [fromManifest("hkSchoolNets")] },
    ],
  },
  {
    title: "環境氣候",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "噪音", layers: [fromManifest("hkAircraftNoise")] },
      { title: "水質", layers: [fromManifest("hkBeachWater")] },
      { title: "清潔", layers: [fromManifest("hkShorelineCleanliness")] },
    ],
  },
  {
    title: "海洋",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "漁業", layers: [fromManifest("hkArtificialReefs"), fromManifest("hkFishCultureZones")] },
      { title: "航行", layers: [fromManifest("hkNavigation")] },
      { title: "海岸工程", layers: [fromManifest("hkSeawallsOsm")] },
      { title: "觀測", layers: [fromManifest("hkTideStations")] },
      { title: "紅潮", layers: [fromManifest("hkRedTide")] },
    ],
  },
  {
    title: "自然保育",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("hkCountryParks")] },
      { title: "保育地點", layers: [fromManifest("hkPriorityConservation")] },
      { title: "濕地", layers: [fromManifest("hkWetlands")] },
    ],
  },
  {
    title: "林業",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "林地", layers: [fromManifest("hkWoodland")] },
      { title: "行道樹", layers: [fromManifest("hkTrees")] },
    ],
  },
  {
    title: "農業",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "農地", layers: [fromManifest("hkFarmland")] },
      { title: "農場", layers: [fromManifest("hkFarms")] },
      { title: "畜牧", layers: [fromManifest("hkLivestockFarms")] },
    ],
  },
  {
    title: "動物福利",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "動物設施", layers: [fromManifest("hkAnimalServices")] },
    ],
  },
  {
    title: "運動休閒",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "公園", layers: [fromManifest("hkParks"), fromManifest("hkPublicOpenSpace")] },
      { title: "運動場館", layers: [fromManifest("hkSportsVenues")] },
      { title: "步道", layers: [fromManifest("hkHikingTrails"), fromManifest("hkTrailFacilities")] },
      { title: "露營", layers: [fromManifest("hkCampsites")] },
    ],
  },
  {
    title: "文化",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("hkCultureFacilities")] },
      { title: "文化資產", layers: [fromManifest("hkHeritage")] },
    ],
  },
  {
    title: "觀光",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "景點", layers: [fromManifest("hkCountryParkAttractions")] },
      { title: "住宿", layers: [fromManifest("hkHotels")] },
    ],
  },
  {
    title: "宗教",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("hkTemples")] },
    ],
  },
  {
    title: "殯葬",
    country: "HK",
    defaultCollapsed: true,
    groups: [
      { title: "墓地", layers: [fromManifest("hkBurialGrounds")] },
      { title: "服務", layers: [fromManifest("hkFuneralFacilities")] },
    ],
  },
  {
    title: "底圖",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("moAdminBoundaries")] },
      { title: "建物", layers: [fromManifest("moBuildings")] },
      { title: "地名", layers: [fromManifest("moGazetteer")] },
      { title: "地形", layers: [fromManifest("moTerrain")] },
    ],
  },
  {
    title: "人口社經",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("moPopulation")] },
      { title: "社經指標", layers: [fromManifest("moParishExpense")] },
      { title: "住宅", layers: [fromManifest("moPublicHousing")] },
    ],
  },
  {
    title: "交通",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("moRoads")] },
      { title: "捷運", layers: [fromManifest("moLrt")] },
      { title: "樞紐節點", layers: [fromManifest("moTransportHubs")] },
      { title: "停車", layers: [fromManifest("moCarparks")] },
      { title: "計程車", layers: [fromManifest("moTaxiStands")] },
      { title: "橋梁與隧道", layers: [fromManifest("moVehicleOverpass")] },
      { title: "道路設施", layers: [fromManifest("moPedestrianOverpass")] },
    ],
  },
  {
    title: "能源",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("moPowerPlants")] },
      { title: "電網", layers: [fromManifest("moSubstations")] },
      { title: "加油站", layers: [fromManifest("moFuelStations")] },
    ],
  },
  {
    title: "土地利用",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "分區", layers: [fromManifest("moLandUse"), fromManifest("moPlanningConditions")] },
      { title: "土地使用", layers: [fromManifest("moReclamation")] },
    ],
  },
  {
    title: "基礎建設",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "工業", layers: [fromManifest("moIndustrial")] },
      { title: "郵政與便民", layers: [fromManifest("moPostalServices")] },
      { title: "公共設施", layers: [fromManifest("moToilets")] },
      { title: "金融據點", layers: [fromManifest("moFinance")] },
      { title: "市場與設施", layers: [fromManifest("moMarkets")] },
      { title: "墓區", layers: [fromManifest("moCemeteries")] },
    ],
  },
  {
    title: "水資源",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("moWaterSewage")] },
      { title: "水文測站", layers: [fromManifest("moWaterLevelStations")] },
    ],
  },
  {
    title: "災害",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("moStormSurgeZones")] },
      { title: "避難", layers: [fromManifest("moShelters")] },
      { title: "坡地災害", layers: [fromManifest("moSlopes")] },
      { title: "地震", layers: [fromManifest("moEarthquakes")] },
      { title: "水利設施", layers: [fromManifest("moFloodWorks")] },
    ],
  },
  {
    title: "執法治安",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("moPolice")] },
      { title: "消防", layers: [fromManifest("moFireStations")] },
      { title: "司法", layers: [fromManifest("moJustice")] },
      { title: "廉政移民海巡", layers: [fromManifest("moCustomsImmigration")] },
    ],
  },
  {
    title: "醫療",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("moHealth")] },
    ],
  },
  {
    title: "社福長照",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "長者照護", layers: [fromManifest("moElderlyServices")] },
      { title: "托育", layers: [fromManifest("moChildcare")] },
      { title: "社會服務", layers: [fromManifest("moSocialServices")] },
    ],
  },
  {
    title: "教育",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("moSchools")] },
    ],
  },
  {
    title: "環境氣候",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "氣象", layers: [fromManifest("moWeatherStations")] },
      { title: "監測站", layers: [fromManifest("moNoiseStations")] },
      { title: "回收與廢棄物", layers: [fromManifest("moRecycling")] },
      { title: "處理設施", layers: [fromManifest("moWasteFacilities")] },
    ],
  },
  {
    title: "自然保育",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "物種", layers: [fromManifest("moSpeciesGrid")] },
      { title: "植被", layers: [fromManifest("moTreeCover")] },
      { title: "濕地", layers: [fromManifest("moWetlands")] },
    ],
  },
  {
    title: "農業",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "土壤", layers: [fromManifest("moSoil")] },
    ],
  },
  {
    title: "運動休閒",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("moSports")] },
      { title: "公園", layers: [fromManifest("moParks")] },
      { title: "步道", layers: [fromManifest("moTrails"), fromManifest("moTrailPavilions")] },
    ],
  },
  {
    title: "文化",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "文化場館", layers: [fromManifest("moCultureFacilities")] },
      { title: "文化資產", layers: [fromManifest("moHeritage")] },
      { title: "古蹟與紀念地", layers: [fromManifest("moWorldHeritage")] },
    ],
  },
  {
    title: "觀光",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "住宿", layers: [fromManifest("moEcoHotels")] },
      { title: "住・食", layers: [fromManifest("moStayEat")] },
      { title: "玩・體驗", layers: [fromManifest("moShops"), fromManifest("moCasinos")] },
      { title: "玩・人文", layers: [fromManifest("moWalkingTour")] },
    ],
  },
  {
    title: "宗教",
    country: "MO",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("moReligion")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇱🇦 寮國（第 0–7 波，42 層；18 省、148 郡）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("laAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("laVillages")] },
      { title: "地形", layers: [fromManifest("laTerrain")] },
    ],
  },
  {
    title: "人口社經",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "建物", layers: [fromManifest("laBuildings")] },
      { title: "人口分布", layers: [fromManifest("laPopulation"), fromManifest("laVillageCensus")] },
      { title: "族群", layers: [fromManifest("laEthnicGreg"), fromManifest("laEthnolinguistic")] },
      { title: "貧窮", layers: [fromManifest("laPoverty")] },
    ],
  },
  {
    title: "交通",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "機場", layers: [fromManifest("laAirports")] },
      { title: "公路", layers: [fromManifest("laRoads")] },
      { title: "鐵路", layers: [fromManifest("laStations"), fromManifest("laRailways")] },
      { title: "橋梁與隧道", layers: [fromManifest("laBridgesTunnels")] },
    ],
  },
  {
    title: "能源",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "加油站", layers: [fromManifest("laFuel")] },
      { title: "電網", layers: [fromManifest("laPowerOsm"), fromManifest("laTransmission")] },
      { title: "電廠", layers: [fromManifest("laPowerPlants")] },
    ],
  },
  {
    title: "基礎建設",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "金融據點", layers: [fromManifest("laFinance")] },
      { title: "郵政與便民", layers: [fromManifest("laPostTelecom")] },
      { title: "礦業", layers: [fromManifest("laMining")] },
      { title: "工業", layers: [fromManifest("laSez")] },
    ],
  },
  {
    title: "水資源",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "水壩與水庫", layers: [fromManifest("laDams")] },
      { title: "河川", layers: [fromManifest("laWaterways")] },
    ],
  },
  {
    title: "災害",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("laEarthquakes")] },
      { title: "淹水", layers: [fromManifest("laFlood")] },
    ],
  },
  {
    title: "環境氣候",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "排放", layers: [fromManifest("laEmissions")] },
      { title: "氣象", layers: [fromManifest("laWeather")] },
    ],
  },
  {
    title: "自然保育",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("laProtectedAreas")] },
      { title: "物種", layers: [fromManifest("laSpeciesGrid")] },
      { title: "林地", layers: [fromManifest("laForest")] },
    ],
  },
  {
    title: "農業",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "農地與農路", layers: [fromManifest("laTracks")] },
      { title: "土壤", layers: [fromManifest("laSoil")] },
      { title: "養殖", layers: [fromManifest("laLivestock")] },
      { title: "市場與設施", layers: [fromManifest("laMarkets")] },
    ],
  },
  {
    title: "教育",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("laSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("laHealth")] },
      { title: "疫情", layers: [fromManifest("laCovid")] },
    ],
  },
  {
    title: "文化",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "文化場館", layers: [fromManifest("laCulture")] },
    ],
  },
  {
    title: "觀光",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "自然景點", layers: [fromManifest("laNatureSpots")] },
      { title: "住宿", layers: [fromManifest("laStayEat")] },
    ],
  },
  {
    title: "宗教",
    country: "LA",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("laReligion")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇮🇳 印度（第 0–12 波，78 層；36 邦與中央直轄區、734 縣，依實際管轄）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("inAdminBoundaries"), fromManifest("inSubdistricts")] },
      { title: "地名", layers: [fromManifest("inPlaces")] },
      { title: "地形", layers: [fromManifest("inTerrain")] },
    ],
  },
  {
    title: "人口社經",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("inPopulation"), fromManifest("inPopulationDistrict")] },
      { title: "建物", layers: [fromManifest("inBuiltSurface")] },
      { title: "貧窮", layers: [fromManifest("inPoverty")] },
      { title: "選區", layers: [fromManifest("inConstituencies")] },
    ],
  },
  {
    title: "交通",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "鐵路", layers: [fromManifest("inStations"), fromManifest("inRailways")] },
      { title: "捷運", layers: [fromManifest("inUrbanRail")] },
      { title: "公車", layers: [fromManifest("inBusStops")] },
      { title: "公路", layers: [fromManifest("inMajorRoads"), fromManifest("inRoadAccidents")] },
      { title: "橋梁與隧道", layers: [fromManifest("inBridges"), fromManifest("inTunnels")] },
      { title: "道路設施", layers: [fromManifest("inTrafficSignals"), fromManifest("inRoadFacilities"), fromManifest("inTollPlazas")] },
      { title: "停車", layers: [fromManifest("inParking")] },
      { title: "機場", layers: [fromManifest("inAirports")] },
    ],
  },
  {
    title: "能源",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("inPowerPlants"), fromManifest("inNuclear")] },
      { title: "電網", layers: [fromManifest("inPowerGrid")] },
      { title: "加油站", layers: [fromManifest("inFuelStations")] },
      { title: "油氣", layers: [fromManifest("inOilGas")] },
    ],
  },
  {
    title: "基礎建設",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "工業", layers: [fromManifest("inIndustrial")] },
      { title: "礦業", layers: [fromManifest("inCoalMines")] },
      { title: "郵政與便民", layers: [fromManifest("inPostal")] },
      { title: "公共生活", layers: [fromManifest("inPublicAmenities")] },
      { title: "金融據點", layers: [fromManifest("inFinancial")] },
    ],
  },
  {
    title: "海洋",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "海域", layers: [fromManifest("inMaritime"), fromManifest("inSeaLevel"), fromManifest("inMarineHeat")] },
    ],
  },
  {
    title: "水資源",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "河川", layers: [fromManifest("inRivers")] },
      { title: "流域", layers: [fromManifest("inWatersheds")] },
      { title: "水壩與水庫", layers: [fromManifest("inDams")] },
      { title: "水利設施", layers: [fromManifest("inWaterFacilities"), fromManifest("inSewage")] },
      { title: "觀測站", layers: [fromManifest("inGroundwater")] },
      { title: "灌溉", layers: [fromManifest("inIrrigationCanals")] },
    ],
  },
  {
    title: "廢棄物",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "回收與廢棄物", layers: [fromManifest("inWasteFacilities"), fromManifest("inWasteDropoff")] },
    ],
  },
  {
    title: "農業",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "市場與設施", layers: [fromManifest("inMandiMarkets")] },
      { title: "養殖", layers: [fromManifest("inAquaculture")] },
      { title: "土壤", layers: [fromManifest("inSoil")] },
      { title: "農地與農路", layers: [fromManifest("inFarmTracks")] },
      { title: "獸醫", layers: [fromManifest("inVetPet")] },
    ],
  },
  {
    title: "災害",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("inEarthquakes")] },
      { title: "崩塌", layers: [fromManifest("inLandslide")] },
    ],
  },
  {
    title: "環境氣候",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "氣象", layers: [fromManifest("inDrought"), fromManifest("inWeatherStations")] },
      { title: "排放", layers: [fromManifest("inPollution")] },
    ],
  },
  {
    title: "自然保育",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "林地", layers: [fromManifest("inForestPoints")] },
      { title: "保護區", layers: [fromManifest("inProtectedAreas")] },
      { title: "濕地", layers: [fromManifest("inWetlands")] },
      { title: "物種", layers: [fromManifest("inSpeciesRecords")] },
    ],
  },
  {
    title: "執法治安",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("inFireStations")] },
      { title: "警政", layers: [fromManifest("inPolice")] },
      { title: "司法矯正", layers: [fromManifest("inJustice")] },
      { title: "犯罪", layers: [fromManifest("inCrime")] },
      { title: "邊境", layers: [fromManifest("inBorderControl")] },
    ],
  },
  {
    title: "教育",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("inSchools")] },
      { title: "幼兒", layers: [fromManifest("inChildcare")] },
    ],
  },
  {
    title: "醫療",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("inHealth")] },
    ],
  },
  {
    title: "文化",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("inCultureFacilities")] },
      { title: "文化場館", layers: [fromManifest("inArtVenues")] },
      { title: "古蹟遺址", layers: [fromManifest("inHeritage")] },
    ],
  },
  {
    title: "觀光",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "自然景點", layers: [fromManifest("inNatureSpots")] },
      { title: "景點", layers: [fromManifest("inAttractions")] },
      { title: "住宿", layers: [fromManifest("inLodgingFood")] },
    ],
  },
  {
    title: "宗教",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("inWorship")] },
    ],
  },
  {
    title: "殯葬",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "殯葬設施", layers: [fromManifest("inFuneral")] },
    ],
  },
  {
    title: "運動休閒",
    country: "IN",
    defaultCollapsed: true,
    groups: [
      { title: "步道", layers: [fromManifest("inTrails")] },
      { title: "運動場館", layers: [fromManifest("inSports")] },
      { title: "公園", layers: [fromManifest("inParks")] },
      { title: "水域遊憩", layers: [fromManifest("inWaterRecreation")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇲🇾 馬來西亞（2026-12-18 第 0–12 波，85 層；16 州、160 district、1,858 mukim）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("myAdminBoundaries")] },
      { title: "地名", layers: [fromManifest("myPlacesGeonames"), fromManifest("myPlacesOsm")] },
    ],
  },
  {
    title: "人口社經",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("myPopulation"), fromManifest("myPopulationGhs")] },
      { title: "選區", layers: [fromManifest("myConstituenciesParlimen"), fromManifest("myConstituenciesDun")] },
      { title: "家戶設施", layers: [fromManifest("myDistrictAmenities")] },
      { title: "所得與貧窮", layers: [fromManifest("myDistrictSocioeconomics")] },
    ],
  },
  {
    title: "交通",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("myRoadsOsm"), fromManifest("myTracksOsm"), fromManifest("myBridgesOsm"), fromManifest("myCyclewaysOsm")] },
      { title: "鐵路", layers: [fromManifest("myRailOsm"), fromManifest("myRailShapesGtfs")] },
      { title: "大眾運輸", layers: [fromManifest("myTransitStopsGtfs"), fromManifest("myTransitStopsOsm")] },
      { title: "機場與港口", layers: [fromManifest("myAirports"), fromManifest("myHubsOsm"), fromManifest("myFerryOsm"), fromManifest("myPortsPortwatch")] },
      { title: "停車", layers: [fromManifest("myParkingOsm")] },
      { title: "道路設施", layers: [fromManifest("myTollOsm"), fromManifest("myRoadFacilitiesOsm")] },
    ],
  },
  {
    title: "能源",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("myPlantsWri"), fromManifest("myPowerOsm")] },
      { title: "再生能源", layers: [fromManifest("myRenewablesOsm")] },
      { title: "加油站", layers: [fromManifest("myFuelOsm")] },
      { title: "充電", layers: [fromManifest("myEvChargingOsm")] },
      { title: "管線與儲槽", layers: [fromManifest("myOilGasOsm")] },
    ],
  },
  {
    title: "水資源",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "水體", layers: [fromManifest("myWaterBodiesOsm")] },
      { title: "水庫", layers: [fromManifest("myReservoirsOsm")] },
      { title: "河川", layers: [fromManifest("myWaterwaysOsm")] },
      { title: "水設施", layers: [fromManifest("myWaterInfraOsm")] },
      { title: "海岸", layers: [fromManifest("myCoastalStructuresOsm")] },
    ],
  },
  {
    title: "廢棄物",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "回收與廢棄物", layers: [fromManifest("myWasteOsm")] },
    ],
  },
  {
    title: "災害",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "避難", layers: [fromManifest("mySheltersOsm")] },
      { title: "地震", layers: [fromManifest("myEarthquakesUsgs")] },
      { title: "淹水", layers: [fromManifest("myFloodsSelangor"), fromManifest("myFloods2021Eos")] },
      { title: "海平面", layers: [fromManifest("myTideGaugesPsmsl")] },
    ],
  },
  {
    title: "環境氣候",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "氣象", layers: [fromManifest("myWeatherStationsIsd")] },
      { title: "排放", layers: [fromManifest("myEmissionSourcesCt")] },
    ],
  },
  {
    title: "自然保育",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "紅樹林", layers: [fromManifest("myMangrovesGmw")] },
      { title: "保護區", layers: [fromManifest("myMarineProtectedWdpca"), fromManifest("myProtectedAreasOsm")] },
      { title: "濕地", layers: [fromManifest("myWetlandsOsm")] },
      { title: "林地", layers: [fromManifest("myForestLandOsm"), fromManifest("myForestPointsOsm")] },
      { title: "樹木", layers: [fromManifest("myTreesOsm")] },
    ],
  },
  {
    title: "農業",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "作物", layers: [fromManifest("myDistrictCrops"), fromManifest("myFarmlandOsm")] },
      { title: "畜牧", layers: [fromManifest("myLivestockOsm")] },
      { title: "漁業", layers: [fromManifest("myAquacultureOsm"), fromManifest("myStateAquaculture")] },
    ],
  },
  {
    title: "動物福利",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "動物設施", layers: [fromManifest("myAnimalOsm")] },
    ],
  },
  {
    title: "教育",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("myEducationOsm"), fromManifest("myCampusesOsm")] },
      { title: "幼兒", layers: [fromManifest("myChildcareOsm")] },
    ],
  },
  {
    title: "醫療",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("myHealthOsm")] },
    ],
  },
  {
    title: "社福長照",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "社福據點", layers: [fromManifest("mySocialOsm")] },
    ],
  },
  {
    title: "執法治安",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("myPoliceOsm")] },
      { title: "司法矯正", layers: [fromManifest("myJusticeOsm")] },
      { title: "邊境", layers: [fromManifest("myBorderOsm")] },
      { title: "消防", layers: [fromManifest("myFireOsm")] },
      { title: "犯罪", layers: [fromManifest("myDistrictCrime")] },
    ],
  },
  {
    title: "文化",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "文化設施", layers: [fromManifest("myCultureOsm")] },
      { title: "文化資產", layers: [fromManifest("myHeritageOsm")] },
    ],
  },
  {
    title: "觀光",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "景點", layers: [fromManifest("myTourismOsm")] },
      { title: "旅宿餐飲", layers: [fromManifest("myStayEatOsm"), fromManifest("myHalalOsm")] },
      { title: "海灘戲水", layers: [fromManifest("myWaterRecreationOsm")] },
    ],
  },
  {
    title: "宗教",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "宗教場所", layers: [fromManifest("myWorshipOsm")] },
    ],
  },
  {
    title: "運動休閒",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("mySportsOsm")] },
      { title: "公園", layers: [fromManifest("myParksOsm")] },
      { title: "步道", layers: [fromManifest("myTrailsOsm")] },
    ],
  },
  {
    title: "基礎建設",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "公共設施", layers: [fromManifest("myPublicFacilitiesOsm"), fromManifest("myServicesOsm")] },
      { title: "金融", layers: [fromManifest("myFinanceOsm")] },
      { title: "通訊", layers: [fromManifest("myCommTowersOsm")] },
      { title: "工業", layers: [fromManifest("myFactoriesOsm"), fromManifest("myIndustrialLandOsm")] },
      { title: "礦業", layers: [fromManifest("myMiningMaus"), fromManifest("myQuarriesOsm")] },
    ],
  },
  {
    title: "殯葬",
    country: "MY",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("myCemeteriesOsm")] },
      { title: "殯葬設施", layers: [fromManifest("myFuneralOsm")] },
    ],
  },


  // ───────────────────────────────────────────────────────────────
  // 🇩🇰 丹麥（2026-12-05 第 0–11 波，47 層；本土 5 region、98 kommune＋Christiansø，格陵蘭、法羅不含）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("dkAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("dkPopulation")] },
      { title: "城鄉", layers: [fromManifest("dkZoning")] },
    ],
  },
  {
    title: "交通",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("dkRoads")] },
      { title: "鐵路", layers: [fromManifest("dkRailways"), fromManifest("dkRailStationsOsm"), fromManifest("dkLevelCrossings")] },
      { title: "機場與港口", layers: [fromManifest("dkAirports"), fromManifest("dkPorts")] },
      { title: "橋梁隧道", layers: [fromManifest("dkRailStructures")] },
      { title: "自行車", layers: [fromManifest("dkCycleRoutesOsm")] },
      { title: "燈塔", layers: [fromManifest("dkLighthouses")] },
    ],
  },
  {
    title: "能源",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "電網", layers: [fromManifest("dkSubstations"), fromManifest("dkDsoSubstations")] },
      { title: "電廠", layers: [fromManifest("dkPowerPlantsJrc")] },
      { title: "管線與儲槽", layers: [fromManifest("dkOilGas")] },
      { title: "分區", layers: [fromManifest("dkHeatPlan")] },
      { title: "再生能源", layers: [fromManifest("dkWindChargingOsm"), fromManifest("dkWindFarms"), fromManifest("dkOsmPower")] },
      { title: "加油站", layers: [fromManifest("dkFuelStationsOsm")] },
    ],
  },
  {
    title: "水資源",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "水質與污水", layers: [fromManifest("dkWastewaterPlants"), fromManifest("dkBathingWaters")] },
      { title: "河川", layers: [fromManifest("dkRivers")] },
      { title: "水源保護", layers: [fromManifest("dkBnbo")] },
      { title: "自來水", layers: [fromManifest("dkWaterSupplyAreas"), fromManifest("dkOsmWaterWorks")] },
      { title: "取水井", layers: [fromManifest("dkWaterWells")] },
      { title: "流域", layers: [fromManifest("dkRiverBasins")] },
    ],
  },
  {
    title: "海洋",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "海域", layers: [fromManifest("dkMarinePlan")] },
      { title: "海域界線", layers: [fromManifest("dkMaritimeZones")] },
      { title: "海岸", layers: [fromManifest("dkCoastalZone")] },
    ],
  },
  {
    title: "災害",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "地震", layers: [fromManifest("dkEarthquakes")] },
    ],
  },
  {
    title: "自然保育",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("dkProtectedAreas"), fromManifest("dkNatura2000")] },
      { title: "林地", layers: [fromManifest("dkAfforestation"), fromManifest("dkAfforestationSubsidy")] },
    ],
  },
  {
    title: "觀光",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "住宿", layers: [fromManifest("dkAccommodationOsm")] },
    ],
  },
  {
    title: "教育",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("dkSchools")] },
      { title: "幼兒園", layers: [fromManifest("dkChildcareOsm")] },
    ],
  },
  {
    title: "醫療",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("dkHealthFacilities")] },
    ],
  },
  {
    title: "社福長照",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "長者住宿", layers: [fromManifest("dkCareHomesOsm")] },
    ],
  },
  {
    title: "執法治安",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("dkFireStationsOsm")] },
      { title: "警政", layers: [fromManifest("dkPoliceOsm")] },
      { title: "監所與法院", layers: [fromManifest("dkJusticeOsm")] },
    ],
  },
  {
    title: "文化",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "古蹟", layers: [fromManifest("dkHeritage")] },
      { title: "宗教", layers: [fromManifest("dkWorshipOsm")] },
      { title: "文化設施", layers: [fromManifest("dkCultureOsm")] },
    ],
  },
  {
    title: "運動休閒",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "公園", layers: [fromManifest("dkParksOsm")] },
      { title: "運動場館", layers: [fromManifest("dkSportsOsm")] },
    ],
  },
  {
    title: "廢棄物",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "回收點", layers: [fromManifest("dkRecyclingOsm")] },
      { title: "垃圾場址", layers: [fromManifest("dkWasteFacilitiesOsm")] },
    ],
  },
  {
    title: "基礎建設",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "工業用地", layers: [fromManifest("dkIndustrialZones")] },
      { title: "郵政與便民", layers: [fromManifest("dkFinancePostOsm")] },
    ],
  },
  {
    title: "動物福利",
    country: "DK",
    defaultCollapsed: true,
    groups: [
      { title: "獸醫", layers: [fromManifest("dkAnimalCareOsm")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇦🇹 奧地利（2026-12-05 第 1–5 波 50 層＋2026-12-16 補洞；9 Bundesländer、2,092 Gemeinden）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("atAdminBoundaries"), fromManifest("atFunctionalDistricts")] },
      { title: "地名", layers: [fromManifest("atPlaces")] },
      { title: "測量標點", layers: [fromManifest("atGeodeticPoints")] },
    ],
  },
  {
    title: "人口社經",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("atPopulation")] },
    ],
  },
  {
    title: "交通",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "公車", layers: [fromManifest("atWienTransitStops"), fromManifest("atTransitStopsOsm")] },
      { title: "鐵路", layers: [fromManifest("atRailways")] },
      { title: "機場與港口", layers: [fromManifest("atTransportHubs")] },
      { title: "道路", layers: [fromManifest("atMotorways")] },
      { title: "停車", layers: [fromManifest("atParking"), fromManifest("atWienParkingCharging")] },
    ],
  },
  {
    title: "能源",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "加油站", layers: [fromManifest("atFuelStations")] },
      { title: "發電", layers: [fromManifest("atPowerPlants"), fromManifest("atPowerPlantsJrc")] },
      { title: "再生能源", layers: [fromManifest("atWindTurbines"), fromManifest("atNoeWindPermits")] },
      { title: "電網", layers: [fromManifest("atPowerGridOsm")] },
      { title: "油氣", layers: [fromManifest("atPipelinesOsm")] },
    ],
  },
  {
    title: "水資源",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "水質與污水", layers: [fromManifest("atBathingWaters"), fromManifest("atWaterQualityStations"), fromManifest("atWastewaterPlants")] },
      { title: "水文測站", layers: [fromManifest("atHydroStations")] },
      { title: "水利設施", layers: [fromManifest("atRiverBarriers")] },
      { title: "水源保護", layers: [fromManifest("atWaterProtection")] },
      { title: "河川", layers: [fromManifest("atRiverNetwork")] },
      { title: "自來水", layers: [fromManifest("atWaterworksOsm")] },
    ],
  },
  {
    title: "災害",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "坡地災害", layers: [fromManifest("atMassMovements"), fromManifest("atWlvEvents"), fromManifest("atWlvCatchments")] },
      { title: "警報", layers: [fromManifest("atWienSirens")] },
    ],
  },
  {
    title: "環境氣候",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "氣象站", layers: [fromManifest("atWeatherStations")] },
    ],
  },
  {
    title: "自然保育",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("atProtectedAreas")] },
      { title: "濕地", layers: [fromManifest("atRamsar"), fromManifest("atMoorInventory")] },
      { title: "保安林", layers: [fromManifest("atBannwald"), fromManifest("atSchutzwaldHint")] },
      { title: "自然紀念物", layers: [fromManifest("atNaturalMonuments")] },
    ],
  },
  {
    title: "觀光",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "山屋", layers: [fromManifest("atMountainHuts")] },
      { title: "纜車", layers: [fromManifest("atAerialways")] },
    ],
  },
  {
    title: "教育",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("atSchools")] },
      { title: "幼兒園", layers: [fromManifest("atWienKindergartens")] },
    ],
  },
  {
    title: "醫療",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("atHealthFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("atFireStations")] },
      { title: "警政", layers: [fromManifest("atPolice")] },
    ],
  },
  {
    title: "文化",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "宗教", layers: [fromManifest("atReligiousSites")] },
      { title: "古蹟", layers: [fromManifest("atCastlesHeritage")] },
      { title: "博物館", layers: [fromManifest("atWienCulture"), fromManifest("atCultureState")] },
    ],
  },
  {
    title: "運動休閒",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "運動場館", layers: [fromManifest("atSportsLeisure")] },
    ],
  },
  {
    title: "殯葬",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("atCemeteries")] },
    ],
  },
  {
    title: "廢棄物",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "回收點", layers: [fromManifest("atWienWaste")] },
    ],
  },
  {
    title: "基礎建設",
    country: "AT",
    defaultCollapsed: true,
    groups: [
      { title: "工業用地", layers: [fromManifest("atIndustrialSites")] },
      { title: "通訊", layers: [fromManifest("atTransmitters")] },
      { title: "公共設施", layers: [fromManifest("atWienPublicAmenities")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇫🇮 芬蘭（2026-12-05 第 0–8 波，48 層；12-14 補同概念次要來源 20 層，共 68 層；本土 18 maakunta、292 kunta，奧蘭不含）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("fiAdminBoundaries")] },
    ],
  },
  {
    title: "人口社經",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("fiPopulation"), fromManifest("fiPopulationGrid")] },
      { title: "人口動態", layers: [fromManifest("fiNetMigration")] },
      { title: "所得", layers: [fromManifest("fiPostalAreas")] },
      { title: "勞動與就業", layers: [fromManifest("fiUnemployment")] },
      { title: "住宅", layers: [fromManifest("fiHousingPrice"), fromManifest("fiVacantDwellings")] },
      { title: "城鄉", layers: [fromManifest("fiUrbanAreas"), fromManifest("fiUrbanRuralClass")] },
    ],
  },
  {
    title: "交通",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "公路", layers: [fromManifest("fiRoads"), fromManifest("fiTrafficSignals")] },
      { title: "鐵路", layers: [fromManifest("fiRailways")] },
      { title: "橋梁隧道", layers: [fromManifest("fiBridgesTunnels")] },
      { title: "場站", layers: [fromManifest("fiBusStops")] },
      { title: "機場與港口", layers: [fromManifest("fiAirports"), fromManifest("fiPorts"), fromManifest("fiQuays"), fromManifest("fiFerriesOsm")] },
      { title: "航道", layers: [fromManifest("fiFairways"), fromManifest("fiNavLights"), fromManifest("fiNavMarks"), fromManifest("fiWaterRestrictions")] },
    ],
  },
  {
    title: "能源",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "電廠", layers: [fromManifest("fiPowerPlantsJrc"), fromManifest("fiPowerPlantsOsm")] },
      { title: "電網", layers: [fromManifest("fiPowerGridOsm")] },
      { title: "再生能源", layers: [fromManifest("fiWindChargingOsm"), fromManifest("fiOffshoreWind")] },
      { title: "加油站", layers: [fromManifest("fiFuelStationsOsm")] },
      { title: "管線與儲槽", layers: [fromManifest("fiPipelinesOsm")] },
    ],
  },
  {
    title: "水資源",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "自來水", layers: [fromManifest("fiWaterworksOsm")] },
      { title: "水質與污水", layers: [fromManifest("fiWastewaterPlants"), fromManifest("fiWaterMonitoring")] },
      { title: "水文測站", layers: [fromManifest("fiHydroStations")] },
      { title: "水利設施", layers: [fromManifest("fiDamsOsm")] },
      { title: "地下水", layers: [fromManifest("fiGroundwaterAreas")] },
      { title: "河川", layers: [fromManifest("fiRiverNetwork")] },
      { title: "水域遊憩", layers: [fromManifest("fiBathingWaters")] },
    ],
  },
  {
    title: "海洋",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "海域界線", layers: [fromManifest("fiMaritimeZones"), fromManifest("fiMaritimeTraffic")] },
      { title: "潮位站", layers: [fromManifest("fiMarineStations")] },
    ],
  },
  {
    title: "環境氣候",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "氣象站", layers: [fromManifest("fiWeatherStations")] },
    ],
  },
  {
    title: "災害",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "坡地災害", layers: [fromManifest("fiPostglacialLandslides")] },
      { title: "地震", layers: [fromManifest("fiEarthquakes"), fromManifest("fiPostglacialFaults")] },
    ],
  },
  {
    title: "自然保育",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("fiProtectedAreas"), fromManifest("fiProtectedAreasOsm")] },
    ],
  },
  {
    title: "觀光",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "住宿", layers: [fromManifest("fiAccommodationOsm")] },
    ],
  },
  {
    title: "教育",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("fiSchools")] },
      { title: "幼兒園", layers: [fromManifest("fiChildcareOsm")] },
    ],
  },
  {
    title: "醫療",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "醫療院所", layers: [fromManifest("fiHealthFacilities"), fromManifest("fiMedicalOsm")] },
    ],
  },
  {
    title: "社福長照",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "長者住宿", layers: [fromManifest("fiCareHomesOsm")] },
    ],
  },
  {
    title: "執法治安",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("fiFireStationsOsm")] },
      { title: "警政", layers: [fromManifest("fiPoliceOsm")] },
      { title: "監所與法院", layers: [fromManifest("fiJusticeOsm")] },
    ],
  },
  {
    title: "文化",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "宗教", layers: [fromManifest("fiWorshipOsm")] },
      { title: "古蹟", layers: [fromManifest("fiHeritage")] },
      { title: "文化設施", layers: [fromManifest("fiLibraries")] },
    ],
  },
  {
    title: "運動休閒",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "公園", layers: [fromManifest("fiParksOsm")] },
      { title: "運動場館", layers: [fromManifest("fiSportsSites")] },
      { title: "戶外遊憩地", layers: [fromManifest("fiOutdoorRoutes")] },
    ],
  },
  {
    title: "廢棄物",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "回收點", layers: [fromManifest("fiRecyclingOsm")] },
    ],
  },
  {
    title: "基礎建設",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "工業用地", layers: [fromManifest("fiIndustrialOsm")] },
      { title: "郵政與便民", layers: [fromManifest("fiFinancePostOsm")] },
      { title: "通訊塔", layers: [fromManifest("fiTelecomTowersOsm")] },
      { title: "礦業", layers: [fromManifest("fiAggregateDeposits")] },
    ],
  },
  {
    title: "動物福利",
    country: "FI",
    defaultCollapsed: true,
    groups: [
      { title: "獸醫", layers: [fromManifest("fiAnimalCareOsm")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇱🇺 盧森堡（2026-12-01 第 0–13 波 46 層＋2026-12-15 補洞 24 層；12 Cantons、100 Communes）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("luAdminBoundaries")] },
      { title: "建成環境", layers: [fromManifest("luBuildings")] },
      { title: "土地使用分區 Zoning", layers: [fromManifest("luZoning"), fromManifest("luPlanningAreas")] },
    ],
  },
  {
    title: "人口社經",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("luPopulation"), fromManifest("luSettlementCores")] },
    ],
  },
  {
    title: "交通",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "公車", layers: [fromManifest("luTransitStops")] },
      { title: "鐵路", layers: [fromManifest("luRailways")] },
      { title: "機場與港口", layers: [fromManifest("luAirports"), fromManifest("luUasZones")] },
      { title: "停車", layers: [fromManifest("luParkRide")] },
      { title: "交通事故", layers: [fromManifest("luRoadAccidents")] },
      { title: "道路設施", layers: [fromManifest("luSpeedCameras")] },
      { title: "公共運輸路線", layers: [fromManifest("luTransitRoutes")] },
      { title: "自行車", layers: [fromManifest("luCycleNetwork")] },
      { title: "道路", layers: [fromManifest("luRoadClasses")] },
    ],
  },
  {
    title: "能源",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "發電", layers: [fromManifest("luPowerPlants")] },
      { title: "電網", layers: [fromManifest("luPowerGrid"), fromManifest("luPowerMasts")] },
      { title: "再生能源", layers: [fromManifest("luRenewables"), fromManifest("luWindRestrictions"), fromManifest("luOsmPower")] },
      { title: "油氣", layers: [fromManifest("luGasPipelines"), fromManifest("luGasZones")] },
      { title: "加油站", layers: [fromManifest("luFuelStations")] },
      { title: "充電站", layers: [fromManifest("luEvCharging")] },
    ],
  },
  {
    title: "水資源",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "水質與污水", layers: [fromManifest("luWastewaterPlants"), fromManifest("luWaterQuality")] },
      { title: "水文測站", layers: [fromManifest("luWaterLevelStations")] },
      { title: "流域", layers: [fromManifest("luWatersheds"), fromManifest("luRivers")] },
      { title: "自來水", layers: [fromManifest("luDrinkingWater")] },
      { title: "水利設施", layers: [fromManifest("luRiverBarriers")] },
      { title: "地下水", layers: [fromManifest("luGroundwaterPoints")] },
    ],
  },
  {
    title: "災害",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "淹水", layers: [fromManifest("luFloodZones"), fromManifest("luFloodHazard")] },
      { title: "地震", layers: [fromManifest("luEarthquakes")] },
      { title: "地層下陷", layers: [fromManifest("luMines")] },
    ],
  },
  {
    title: "環境氣候",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "土壤地下水", layers: [fromManifest("luWaterProtection")] },
      { title: "環境污染", layers: [fromManifest("luRadon")] },
      { title: "氣象站", layers: [fromManifest("luWeatherStations")] },
      { title: "工業污染源", layers: [fromManifest("luIndustrialIed"), fromManifest("luHazardSites"), fromManifest("luMediumCombustion")] },
    ],
  },
  {
    title: "廢棄物",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "處理設施", layers: [fromManifest("luWasteFacilities"), fromManifest("luBiowaste")] },
    ],
  },
  {
    title: "農業",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "作物", layers: [fromManifest("luVineyards")] },
    ],
  },
  {
    title: "自然保育",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "林地", layers: [fromManifest("luPublicForests"), fromManifest("luForestDistricts")] },
      { title: "保護區", layers: [fromManifest("luNatura2000"), fromManifest("luRemarkableTrees"), fromManifest("luBiosphere")] },
      { title: "濕地", layers: [fromManifest("luRamsar")] },
      { title: "關鍵棲地", layers: [fromManifest("luEcoConnectivity")] },
    ],
  },
  {
    title: "觀光",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "玩・自然", layers: [fromManifest("luBathingWater"), fromManifest("luHikingTrails"), fromManifest("luSportsLeisure")] },
      { title: "住宿", layers: [fromManifest("luTourism")] },
      { title: "餐飲", layers: [fromManifest("luRestaurants")] },
    ],
  },
  {
    title: "執法治安",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "消防", layers: [fromManifest("luFireStations"), fromManifest("luRescuePoints")] },
    ],
  },
  {
    title: "基礎建設",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "郵政與便民", layers: [fromManifest("luPostalPoints"), fromManifest("luParcelLockers")] },
      { title: "通訊塔", layers: [fromManifest("luMobileBaseStations"), fromManifest("luRadioMeasure")] },
      { title: "公共設施", layers: [fromManifest("luDrinkingFountains"), fromManifest("luCityFacilities"), fromManifest("luOsmAmenities")] },
    ],
  },
  {
    title: "工商登記",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "產業園區", layers: [fromManifest("luBusinessZones")] },
    ],
  },
  {
    title: "殯葬",
    country: "LU",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("luCemeteries")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇵🇷 波多黎各、🇬🇺 關島（第 0–3 波；主題分組比照美國）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("prAdminBoundaries")] },
      { title: "地名 Gazetteer", layers: [fromManifest("prPlaceNames")] },
      { title: "地形", layers: [fromManifest("prContours")] },
      { title: "歷史地圖", layers: [fromManifest("prTopoIndex")] },
    ],
  },
  {
    title: "人口社經",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("prPopulation")] },
      { title: "社經", layers: [fromManifest("prSocioeconomic")] },
      { title: "都市紋理", layers: [fromManifest("prBuildings"), fromManifest("prUrbanAreas")] },
      { title: "選區", layers: [fromManifest("prLegislativeDistricts"), fromManifest("prGovernor2024")] },
      { title: "政策分區", layers: [fromManifest("prPolicyZones")] },
    ],
  },
  {
    title: "交通",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("prTransitStops")] },
      { title: "樞紐節點", layers: [fromManifest("prTransportHubs")] },
      { title: "路網", layers: [fromManifest("prMajorRoads"), fromManifest("prAllRoads"), fromManifest("prRoadFacilities"), fromManifest("prTrafficVolume")] },
      { title: "橋梁", layers: [fromManifest("prBridges")] },
      { title: "事故", layers: [fromManifest("prFatalCrashes")] },
      { title: "空域", layers: [fromManifest("prUasFacilityMap")] },
    ],
  },
  {
    title: "能源",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("prPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("prPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("prRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("prFuelStations")] },
      { title: "石化 · 油氣", layers: [fromManifest("prPetroleum")] },
    ],
  },
  {
    title: "海洋",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "海域管理", layers: [fromManifest("prMarineProtected")] },
      { title: "海域事件", layers: [fromManifest("prPollutionIncidents"), fromManifest("prMicroplastics")] },
      { title: "海象與調查", layers: [fromManifest("prCoastalSurveySites"), fromManifest("prMarineStations")] },
    ],
  },
  {
    title: "災害",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "風險指數", layers: [fromManifest("prRiskIndex"), fromManifest("prFemaHistory")] },
      { title: "地質", layers: [fromManifest("prEarthquakes"), fromManifest("prLandslideSusceptibility")] },
      { title: "氣象災害", layers: [fromManifest("prStormEvents"), fromManifest("prHurricaneTracks")] },
      { title: "海嘯", layers: [fromManifest("prTsunamiWarning")] },
      { title: "野火", layers: [fromManifest("prWildfirePerimeters")] },
    ],
  },
  {
    title: "教育",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("prSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("prMedical")] },
    ],
  },
  {
    title: "社福長照",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "長照住宿", layers: [fromManifest("prCareFacilities")] },
    ],
  },
  {
    title: "消防",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("prFireEms")] },
    ],
  },
  {
    title: "民防避難",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "避難", layers: [fromManifest("prShelters")] },
    ],
  },
  {
    title: "執法治安",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "警政司法", layers: [fromManifest("prPoliceJustice"), fromManifest("prCrimeStats")] },
    ],
  },
  {
    title: "水資源",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "污水", layers: [fromManifest("prWastewater")] },
      { title: "監測站", layers: [fromManifest("prMonitoringStations")] },
      { title: "水系", layers: [fromManifest("prWatersheds")] },
      { title: "水利設施", layers: [fromManifest("prWaterServiceAreas"), fromManifest("prDams")] },
      { title: "海灘", layers: [fromManifest("prBeachStations")] },
    ],
  },
  {
    title: "環境氣候",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "氣象觀測", layers: [fromManifest("prDroughtMonitor"), fromManifest("prWeatherStations")] },
      { title: "空氣品質", layers: [fromManifest("prAirQualityStations")] },
      { title: "污染場址", layers: [fromManifest("prSuperfundSites")] },
      { title: "生態保育", layers: [fromManifest("prProtectedAreas"), fromManifest("prCriticalHabitat"), fromManifest("prWetlands"), fromManifest("prSpeciesObservations")] },
    ],
  },
  {
    title: "廢棄物",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "掩埋場", layers: [fromManifest("prLandfills")] },
      { title: "回收", layers: [fromManifest("prRecyclingPoints")] },
    ],
  },
  {
    title: "運動休閒",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "運動設施", layers: [fromManifest("prSportsFacilities")] },
      { title: "公園", layers: [fromManifest("prParks")] },
    ],
  },
  {
    title: "殯葬",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("prCemeteries")] },
      { title: "服務", layers: [fromManifest("prFuneralServices")] },
    ],
  },
  {
    title: "林業",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "國有林", layers: [fromManifest("prNationalForests"), fromManifest("prRoadlessAreas")] },
      { title: "森林遊憩", layers: [fromManifest("prForestRecreationSites")] },
    ],
  },
  {
    title: "觀光",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "文化", layers: [fromManifest("prCultureVenues")] },
      { title: "史蹟", layers: [fromManifest("prHistoricPlaces")] },
      { title: "景點", layers: [fromManifest("prAttractions")] },
      { title: "住宿", layers: [fromManifest("prLodging")] },
      { title: "餐飲", layers: [fromManifest("prFoodPlaces")] },
    ],
  },
  {
    title: "宗教",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "禮拜場所", layers: [fromManifest("prPlacesOfWorship")] },
    ],
  },
  {
    title: "基礎建設",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "金融", layers: [fromManifest("prFinancialPoints")] },
      { title: "公共生活", layers: [fromManifest("prPublicServices")] },
      { title: "通訊", layers: [fromManifest("prBroadcastAntennas")] },
    ],
  },
  {
    title: "工商登記",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "製造業", layers: [fromManifest("prTriManufacturing")] },
      { title: "企業統計", layers: [fromManifest("prCountyBusiness")] },
    ],
  },
  {
    title: "農業",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "農業據點", layers: [fromManifest("prAgriPoints")] },
    ],
  },
  {
    title: "動物福利",
    country: "PR",
    defaultCollapsed: true,
    groups: [
      { title: "動物醫療", layers: [fromManifest("prAnimalServices")] },
    ],
  },

  {
    title: "底圖",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("guAdminBoundaries")] },
      { title: "地名 Gazetteer", layers: [fromManifest("guPlaceNames")] },
      { title: "地形", layers: [fromManifest("guContours")] },
      { title: "歷史地圖", layers: [fromManifest("guTopoIndex")] },
    ],
  },
  {
    title: "人口社經",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("guPopulation")] },
      { title: "社經", layers: [fromManifest("guSocioeconomic")] },
      { title: "住宅", layers: [fromManifest("guAssessedValue")] },
      { title: "都市紋理", layers: [fromManifest("guBuildings"), fromManifest("guUrbanAreas")] },
      { title: "選區", layers: [fromManifest("guLegislativeDistricts")] },
      { title: "政策分區", layers: [fromManifest("guChamorroLandTrust"), fromManifest("guLandUseApplications"), fromManifest("guPolicyZones"), fromManifest("guZoning"), fromManifest("guMilitaryAreas")] },
    ],
  },
  {
    title: "交通",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("guTransitStops")] },
      { title: "樞紐節點", layers: [fromManifest("guTransportHubs")] },
      { title: "路網", layers: [fromManifest("guMajorRoads"), fromManifest("guAllRoads"), fromManifest("guRoadFacilities")] },
      { title: "橋梁", layers: [fromManifest("guBridges")] },
      { title: "空域", layers: [fromManifest("guUasFacilityMap")] },
    ],
  },
  {
    title: "能源",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("guPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("guPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("guRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("guFuelStations")] },
      { title: "石化 · 油氣", layers: [fromManifest("guPetroleum")] },
    ],
  },
  {
    title: "災害",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "風險指數", layers: [fromManifest("guRiskIndex")] },
      { title: "地質", layers: [fromManifest("guEarthquakes"), fromManifest("guLiquefaction"), fromManifest("guLandslide")] },
      { title: "海嘯", layers: [fromManifest("guTsunamiWarning")] },
      { title: "野火", layers: [fromManifest("guWildfirePerimeters")] },
    ],
  },
  {
    title: "教育",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "學校", layers: [fromManifest("guSchools")] },
    ],
  },
  {
    title: "醫療",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("guMedical")] },
    ],
  },
  {
    title: "社福長照",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "長照住宿", layers: [fromManifest("guCareFacilities")] },
    ],
  },
  {
    title: "消防",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("guFireEms")] },
    ],
  },
  {
    title: "執法治安",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "警政司法", layers: [fromManifest("guPoliceJustice")] },
      { title: "聯邦機關", layers: [fromManifest("guFederalAgencies")] },
    ],
  },
  {
    title: "水資源",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "污水", layers: [fromManifest("guWastewater")] },
      { title: "監測站", layers: [fromManifest("guMonitoringStations"), fromManifest("guWaterQualityStations")] },
      { title: "水系", layers: [fromManifest("guWatersheds")] },
      { title: "水利設施", layers: [fromManifest("guWaterServiceAreas"), fromManifest("guDams")] },
      { title: "海灘", layers: [fromManifest("guBeachStations")] },
    ],
  },
  {
    title: "海洋",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "海岸", layers: [fromManifest("guShoreProtection")] },
      { title: "海域事件", layers: [fromManifest("guPollutionIncidents")] },
      { title: "海象與調查", layers: [fromManifest("guCoastalSurveySites"), fromManifest("guMarineStations")] },
      { title: "海域管理", layers: [fromManifest("guMarineProtected")] },
    ],
  },
  {
    title: "環境氣候",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "氣象觀測", layers: [fromManifest("guWeatherStations")] },
      { title: "噪音", layers: [fromManifest("guAirportNoise")] },
      { title: "污染場址", layers: [fromManifest("guSuperfundSites")] },
      { title: "生態保育", layers: [fromManifest("guProtectedAreas"), fromManifest("guCriticalHabitat"), fromManifest("guWetlands"), fromManifest("guSpeciesObservations")] },
    ],
  },
  {
    title: "廢棄物",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "掩埋場", layers: [fromManifest("guLandfills")] },
    ],
  },
  {
    title: "運動休閒",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "運動設施", layers: [fromManifest("guSportsFacilities")] },
      { title: "公園", layers: [fromManifest("guParks")] },
    ],
  },
  {
    title: "殯葬",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "墓區", layers: [fromManifest("guCemeteries")] },
      { title: "服務", layers: [fromManifest("guFuneralServices")] },
    ],
  },
  {
    title: "林業",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "森林盤點", layers: [fromManifest("guForestInventoryAreas")] },
    ],
  },
  {
    title: "觀光",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "文化", layers: [fromManifest("guCultureVenues")] },
      { title: "史蹟", layers: [fromManifest("guHistoricPlaces")] },
      { title: "景點", layers: [fromManifest("guAttractions")] },
      { title: "住宿", layers: [fromManifest("guLodging")] },
      { title: "餐飲", layers: [fromManifest("guFoodPlaces")] },
    ],
  },
  {
    title: "宗教",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "禮拜場所", layers: [fromManifest("guPlacesOfWorship")] },
    ],
  },
  {
    title: "基礎建設",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "金融", layers: [fromManifest("guFinancialPoints")] },
      { title: "公共生活", layers: [fromManifest("guPublicServices")] },
      { title: "通訊", layers: [fromManifest("guBroadcastAntennas")] },
    ],
  },
  {
    title: "工商登記",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "製造業", layers: [fromManifest("guTriManufacturing")] },
    ],
  },
  {
    title: "農業",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "土壤", layers: [fromManifest("guSoilTypes")] },
    ],
  },
  {
    title: "動物福利",
    country: "GU",
    defaultCollapsed: true,
    groups: [
      { title: "動物醫療", layers: [fromManifest("guAnimalServices")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇻🇳 越南（2026-11-13 第 0–1 波：行政邊界、人口、交通、能源、環境監測站、安江示範；群組比照菲律賓）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("vnAdminBoundaries")] },
      { title: "地形", layers: [fromManifest("vnTerrainHillshade"), fromManifest("vnTerrainRelief")] },
      { title: "地名 Gazetteer", layers: [fromManifest("vnPlaceNames")] },
    ],
  },
  {
    title: "人口社經",
    country: "VN",
    defaultCollapsed: true,
    groups: [{ title: "人口分布", layers: [fromManifest("vnPopulation")] }],
  },
  {
    // 觀光波（2026-11-17）：點層依知名度逐級出現（tier1 z4、tier2 z7、有名稱 z10、未命名 z12），不代表遊客量
    title: "觀光",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "玩・人文", layers: [fromManifest("vnTourAttractions")] },
      { title: "玩・自然", layers: [fromManifest("vnTourNature")] },
      { title: "玩・體驗", layers: [fromManifest("vnNationalTouristAreas")] },
      { title: "住・食", layers: [fromManifest("vnTourServices")] },
    ],
  },
  {
    title: "交通",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("vnStations")] },
      { title: "樞紐節點", layers: [fromManifest("vnTransportHubs")] },
      { title: "路網", layers: [fromManifest("vnMajorRoads")] },
      { title: "路網結構", layers: [fromManifest("vnBridges")] },
      { title: "共享運具", layers: [fromManifest("vnBicycleRental")] },
      { title: "停車", layers: [fromManifest("vnParking")] },
      { title: "航道", layers: [fromManifest("vnNavAids"), fromManifest("vnFerryRoutes")] },
    ],
  },
  {
    title: "能源",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("vnPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("vnPowerGrid")] },
      { title: "再生能源", layers: [fromManifest("vnRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("vnFuelStations")] },
      { title: "石化 · 油氣", layers: [fromManifest("vnOilGas")] },
      { title: "礦業", layers: [fromManifest("vnCoalMines")] },
    ],
  },
  {
    // envisoft 只有站點位置、沒有數值（使用者 2026-11-10）
    title: "環境氣候",
    country: "VN",
    defaultCollapsed: true,
    groups: [{ title: "環境監測站", layers: [fromManifest("vnEnvisoftStations")] }],
  },
  {
    // 安江示範：只涵蓋安江省（原堅江範圍），其他 33 省未涵蓋
    title: "工商登記",
    country: "VN",
    defaultCollapsed: true,
    groups: [{ title: "安江示範", layers: [fromManifest("vnAngiangDemo")] }],
  },
  // 越南第 2–7 波（2026-11-17）
  {
    title: "災害",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "災害事件", layers: [fromManifest("vnGlideEvents")] },
      { title: "崩塌", layers: [fromManifest("vnLandslideSusceptibility")] },
      { title: "河岸侵蝕", layers: [fromManifest("vnRiverbankErosion")] },
    ],
  },
  {
    title: "水資源",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "水利設施", layers: [fromManifest("vnDams"), fromManifest("vnWaterStructures")] },
      { title: "自來水", layers: [fromManifest("vnWaterSupply")] },
      { title: "面／線", layers: [fromManifest("vnRivers")] },
    ],
  },
  {
    title: "教育",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "學校 Schools", layers: [fromManifest("vnSchools"), fromManifest("vnKindergartens")] },
      { title: "校地 Campus", layers: [fromManifest("vnSchoolCampuses")] },
    ],
  },
  {
    title: "醫療",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("vnHealthFacilities")] },
    ],
  },
  {
    title: "執法治安",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "警政", layers: [fromManifest("vnPolice")] },
      { title: "司法矯正", layers: [fromManifest("vnCourtsPrisons")] },
    ],
  },
  {
    title: "基礎建設",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "郵政與便民", layers: [fromManifest("vnPostalServices")] },
      { title: "公共生活", layers: [fromManifest("vnPublicAmenities")] },
      { title: "金融據點", layers: [fromManifest("vnFinancialServices")] },
    ],
  },
  {
    title: "宗教",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "點位", layers: [fromManifest("vnPlacesOfWorship")] },
    ],
  },
  {
    title: "運動休閒",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "公園", layers: [fromManifest("vnParks")] },
    ],
  },
  {
    // WDPCA 站主限定（條款禁再散布，W6-1）；ODM 保護區公開但非商用
    title: "自然保育",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("vnProtectedAreasOdm"), fromManifest("vnWdpca")] },
    ],
  },
  {
    // 安江養殖只涵蓋安江省；農田邊界是 30 個樣本圖磚
    title: "農業",
    country: "VN",
    defaultCollapsed: true,
    groups: [
      { title: "養殖漁業", layers: [fromManifest("vnAngiangAquaculture")] },
      { title: "農地與農路", layers: [fromManifest("vnFieldBoundaries"), fromManifest("vnFarmTracks"), fromManifest("vnAngiangCrops")] },
      { title: "土壤", layers: [fromManifest("vnSoil")] },
    ],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇨🇳 中國（2026-11-13 第 0–1 波，站主限定：行政邊界、人口、交通、能源；群組比照菲律賓同主題）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("cnAdminBoundaries")] },
      { title: "海域", layers: [fromManifest("cnEez")] },
      { title: "地形", layers: [fromManifest("cnTerrain")] },
      { title: "地名", layers: [fromManifest("cnPlaceNames")] },
    ],
  },
  {
    title: "人口社經",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "人口分布", layers: [fromManifest("cnPopulation"), fromManifest("cnPopulationGrid")] },
      { title: "民族自治地方", layers: [fromManifest("cnEthnicAutonomy")] },
    ],
  },
  {
    title: "交通",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("cnBusStops")] },
      { title: "樞紐節點", layers: [fromManifest("cnTransportHubs")] },
      { title: "路網", layers: [fromManifest("cnMajorRoads")] },
      { title: "橋梁隧道", layers: [fromManifest("cnBridgesTunnels")] },
    ],
  },
  {
    title: "能源",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("cnPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("cnPowerGrid")] },
      { title: "石化 · 油氣", layers: [fromManifest("cnPipelines")] },
    ],
  },
  // 中國第 2–5 波（2026-11-16，站主限定）
  {
    title: "水資源",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "水庫 · 壩", layers: [fromManifest("cnDams")] },
      { title: "河川", layers: [fromManifest("cnRivers")] },
    ],
  },
  {
    title: "災害",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "活動斷層", layers: [fromManifest("cnActiveFaults")] },
      { title: "核安", layers: [fromManifest("cnNuclearPlants")] },
    ],
  },
  {
    title: "環境氣候",
    country: "CN",
    defaultCollapsed: true,
    groups: [{ title: "保護區", layers: [fromManifest("cnNatureReserves"), fromManifest("cnWdpa")] }],
  },
  {
    title: "農業",
    country: "CN",
    defaultCollapsed: true,
    groups: [
      { title: "養殖", layers: [fromManifest("cnAquaculture")] },
      { title: "土壤", layers: [fromManifest("cnSoil")] },
    ],
  },
  {
    title: "教育",
    country: "CN",
    defaultCollapsed: true,
    groups: [{ title: "學校", layers: [fromManifest("cnSchools")] }],
  },
  {
    title: "醫療",
    country: "CN",
    defaultCollapsed: true,
    groups: [{ title: "醫療院所", layers: [fromManifest("cnMedical")] }],
  },

  // ───────────────────────────────────────────────────────────────
  // 🇬🇧 英國（2026-10-29 英國第 0b 波：行政邊界；之後各波照台灣主題名登記）
  // ───────────────────────────────────────────────────────────────
  {
    title: "底圖",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "行政邊界", layers: [fromManifest("gbAdminBoundaries"), fromManifest("gbSmallAreaBoundaries")] },
      // 第 1 波 C002（UKHO）；第 3 波由「海洋」搬來，對齊台灣 maritimeBoundary 的「底圖 › 海域界線」
      { title: "海域界線", layers: [fromManifest("gbMaritimeLimits"), fromManifest("gbHarbourLimits")] },
      // 第 1 波：建成區比照台灣「底圖 › 建成環境」（buildingsGba）
      { title: "建成環境", layers: [fromManifest("gbBuiltUpAreas")] },
      // 第 1 波：OS Open Greenspace 同一檔三層。台灣同類分在「運動休閒」（parksTaipei、sports*）與「殯葬」（cemeteryOsm），
      // 英國目前沒有那兩個主題，先放底圖；之後開主題時整群搬過去即可
      { title: "綠地與開放空間", layers: [fromManifest("gbGreenspace"), fromManifest("gbSportsFacilities"), fromManifest("gbGolfCourses"), fromManifest("gbCemeteries")] },
      // C003：OS Terrain 50 山體陰影／色別標高，比照台灣 hillshade 與日本地理院地形的「底圖 › 地形」
      { title: "地形", layers: [fromManifest("gbTerrainHillshade"), fromManifest("gbTerrainRelief")] },
      // 第 11 波 C005／C031：比照台灣 urbanZoning*／nonUrbanZoning 的「底圖 › 土地使用分區 Zoning」。
      // 規劃限制區是法定分區疊加；棕地登記冊是地方規劃機關依法公告的「適合住宅開發土地」名冊，同屬規劃制度（同為 Planning Data 來源）
      { title: "土地使用分區 Zoning", layers: [fromManifest("gbPlanningConstraints"), fromManifest("gbBrownfield")] },
    ],
  },
  {
    // 第 3 波 C102：台灣沒有海岸侵蝕圖層，依語意歸「災害」，自成一群
    title: "災害",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      // 第 9 波 C066：比照台灣 earthquakes 的「災害 Hazard › 地震 / 斷層」
      { title: "地震 / 斷層", layers: [fromManifest("gbEarthquakes")] },
      // 第 9 波 C067／C072：GeoSure 六種地質災害與氡氣指示圖。台灣沒有同類圖層（GeoSure 不是液化，不放「土壤液化」），自成「地質災害」群
      { title: "地質災害", layers: [fromManifest("gbGroundStability"), fromManifest("gbRadon")] },
      // 第 9 波 C069：比照台灣 landslideAnnual 的「災害 Hazard › 崩塌 Landslide」
      { title: "崩塌 Landslide", layers: [fromManifest("gbLandslide")] },
      { title: "海岸侵蝕", layers: [fromManifest("gbCoastalErosionRisk")] },
    ],
  },
  {
    title: "海洋",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      // 第 3 波 C095：比照台灣 beachWaterQuality 的「海洋 › 海域環境」
      { title: "海域環境", layers: [fromManifest("gbBathingWaters")] },
      // 第 5 波 C097：比照台灣 natureReserves／marineWildlifeAreas 的「海洋 › 海域保護與漁業」
      { title: "海域保護與漁業 Protected Areas & Fisheries", layers: [fromManifest("gbMarineProtectedAreas")] },
    ],
  },
  {
    title: "水資源",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      // 第 3 波：比照台灣 riverLevel／rainGauge（點位）、waterRivers／waterLevees（面 / 線）
      { title: "點位", layers: [fromManifest("gbHydroStations")] },
      { title: "面 / 線", layers: [fromManifest("gbRivers"), fromManifest("gbFloodDefenceAssets")] },
    ],
  },
  {
    // 第 4 波：群組比照台灣「交通 Move」——stationsMetro／bikeStations（場站）、railRoutes／cctv（路網）、ports／airports（樞紐節點）；
    // 收費區台灣無同類，自成「收費與低排放區」
    // 第 10 波：主要路網比照台灣 highways／provincialRoads、AADF 計數點比照 etcGantry（路側計數設施），都在「路網」
    // 第 13 波（OSM 2026-11-13）：橋梁與隧道、道路設施（服務區／休息區／收費站／緊急停車區）同屬「路網」
    title: "交通",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "場站", layers: [fromManifest("gbLondonStations"), fromManifest("gbStationUsage"), fromManifest("gbLondonBikePoints")] },
      { title: "路網", layers: [fromManifest("gbMajorRoads"), fromManifest("gbBridgesTunnels"), fromManifest("gbRoadFacilities"), fromManifest("gbTrafficCountsAadf"), fromManifest("gbLondonRailLines"), fromManifest("gbLondonJamCams"), fromManifest("gbFerryOsm")] },
      { title: "樞紐節點", layers: [fromManifest("gbTransportHubs"), fromManifest("gbAirfields"), fromManifest("gbPortsOsm"), fromManifest("gbNavMarks")] },
      // 英國列車重播（本機預覽）：前一日 Darwin 實際／預估時刻，不是即時，所以不叫「即時運具」
      { title: "列車重播", layers: [fromManifest("gbRailReplay")] },
      { title: "收費與低排放區", layers: [fromManifest("gbLondonChargingZones")] },
    ],
  },
  {
    // 第 5 波：保護區放「環境氣候」（主 agent 決定；台灣無完全對應，自成「保護區」群）；
    // 樹木保護比照台灣 protectedTreesNational 的「環境氣候 › 都市樹木」（本層另含古老林地）
    title: "環境氣候",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "保護區", layers: [fromManifest("gbProtectedAreas")] },
      { title: "都市樹木 Urban Trees", layers: [fromManifest("gbTreeProtection")] },
      // 第 9 波 C072：加馬劑量率比照台灣 nuscGammaRadiation（環境輻射）的「環境氣候 › 環境污染」
      // 第 11 波 C092：污染排放申報比照台灣 pollutionFacility（申報工廠）；C090 噪音比照台灣「噪音／聲響 Noise」
      { title: "環境污染", layers: [fromManifest("gbRadiation"), fromManifest("gbPollutionInventory"), fromManifest("gbPollutionInventoryEngland")] },
      { title: "噪音／聲響 Noise", layers: [fromManifest("gbNoise")] },
    ],
  },
  {
    // 第 11 波 C086／C087：比照台灣「廢棄物 Waste」——wdRecyclingContainer（投放點；本層回收桶 11,412 佔 88%，
    // 回收中心 1,547 比照 wfRecycling 但一層只放一群，取多數）、wf*（處理設施）
    title: "廢棄物",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "投放點", layers: [fromManifest("gbRecyclingCentres")] },
      { title: "處理設施", layers: [fromManifest("gbWastePermits")] },
    ],
  },
  {
    // 第 5 波：比照台灣「林業 Forestry」——forestCompartments（分區）、forestTrailSigns（點位）、hikingTrails（線）；
    // 開放進入地台灣無同類，與步道同屬戶外通行，放「分區」（面）
    title: "林業",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "分區", layers: [fromManifest("gbWoodland"), fromManifest("gbOpenAccessLand")] },
      { title: "點位", layers: [fromManifest("gbForestRecreation")] },
      { title: "線", layers: [fromManifest("gbTrails")] },
    ],
  },
  {
    // 第 6 波：比照台灣「能源 Energy」的群組——facPrimary（電力 · 廠）、osmPowerLines／osmSubstations（電力 · 電網）、
    // osmWindTurbines 等（再生能源）、gasStation*（石化 · 加油站）、fossilFuelInfra／pipelineOilGas（石化 · 油氣）
    title: "能源",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "電力 · 廠", layers: [fromManifest("gbPowerPlants")] },
      { title: "電力 · 電網", layers: [fromManifest("gbPowerLines"), fromManifest("gbSubstations")] },
      { title: "再生能源", layers: [fromManifest("gbRenewables")] },
      { title: "石化 · 加油站", layers: [fromManifest("gbFuelStations")] },
      { title: "石化 · 油氣", layers: [fromManifest("gbOilGasFields"), fromManifest("gbOnshoreWells")] },
    ],
  },
  // 第 7 波：公共服務，主題與群組比照台灣同類圖層位置——schools 等（教育 › 學校 Schools）、
  // medHospital／medClinic／medPharmacy（醫療 › 點位）、welfareNursingHomes 等（社福長照 › 住宿照顧）、
  // welfareLtcInstitutions（社福長照 › 長照與托育）、fireStations（消防 › 點位）、court（執法治安 › 司法矯正）
  {
    title: "教育",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "學校 Schools", layers: [fromManifest("gbSchools")] }],
  },
  {
    title: "社福長照",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "住宿照顧", layers: [fromManifest("gbCareHomes")] },
      { title: "長照與托育", layers: [fromManifest("gbCareServices")] },
    ],
  },
  {
    title: "醫療",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("gbHealthFacilities")] }],
  },
  {
    title: "消防",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("gbFireStations")] }],
  },
  {
    title: "執法治安",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "司法矯正", layers: [fromManifest("gbCourts")] }],
  },
  // 第 8 波：文化與觀光，主題與群組比照台灣同類圖層位置——culturalFacilities／culturalMuseums（文化 › 設施 Facilities）、
  // performingVenues（文化 › 藝文活動 Arts & Events）、tourAttractions／visitorCentres（觀光 › 玩・自然 Nature；
  // 景點＋遊客中心佔本層 92%，主題樂園對應的 tourAmusementParks 在 玩・體驗，一層只能放一群取多數）
  {
    title: "文化",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "設施 Facilities", layers: [fromManifest("gbCulturalFacilities")] },
      { title: "藝文活動 Arts & Events", layers: [fromManifest("gbArtsVenues")] },
    ],
  },
  {
    title: "觀光",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "玩・自然 Nature", layers: [fromManifest("gbVisitorExperience")] }],
  },
  {
    // C028：比照台灣 statePropertyTenderListings 的「房地產 › 國有財產標售」；英國資料含 NHS、國防部與威爾斯公部門，
    // 不只國有，群組名改「公有財產標售」
    title: "房地產",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "公有財產標售", layers: [fromManifest("gbSurplusLand")] },
      { title: "租賃", layers: [fromManifest("gbBrmaSco")] }],
  },
  {
    // 第 12 波 C029／C030：比照台灣「工商登記 Business Registry」的「整體公司」（companyPoints）與「製造業」（manufacturingCompanyPoints）
    title: "工商登記",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "整體公司", layers: [fromManifest("gbCompanies")] },
      { title: "製造業", layers: [fromManifest("gbManufacturing")] },
    ],
  },
  {
    // 第 13 波（OSM 2026-11-13）：郵局、公廁、市場、社區活動中心比照台灣 publicToilets 等「基礎建設 › 公共生活」
    title: "基礎建設",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "公共生活", layers: [fromManifest("gbPublicFacilities")] }],
  },
  {
    // 第 13 波（OSM 2026-11-13）：比照台灣 religionTemples／日本 jpReligionOsm 的「宗教 › 點位」
    title: "宗教",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("gbPlacesOfWorship")] }],
  },
  {
    // 第 12 波 C051：比照台灣「殯葬 Funeral › 點位」（funeralFacilities 火化場、funeralOperators 禮儀業者）；墓園另在「底圖 › 綠地」
    title: "殯葬",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "點位", layers: [fromManifest("gbFuneral")] }],
  },
  {
    // 第 12 波 C106／C108：比照台灣「農業 Agriculture」的「養殖漁業 Aquaculture」（aquaculture*）與「土壤」（agriSoil）
    title: "農業",
    country: "GB",
    defaultCollapsed: true,
    groups: [
      { title: "養殖漁業 Aquaculture", layers: [fromManifest("gbAquaculture")] },
      { title: "土壤", layers: [fromManifest("gbSoilParentMaterial")] },
    ],
  },
  {
    title: "人口社經",
    country: "GB",
    defaultCollapsed: true,
    groups: [{ title: "城鄉分類", layers: [fromManifest("gbUrbanRuralSco"), fromManifest("gbNiSettlements")] }],
  },

];

/**
 * Layers 的第一層閱讀順序：不改 theme title、layer key 或資料契約，只提供 UI 分段。
 * 全球與日本主題由各自入口顯示；世界入口的大分類直接讀這張對照（layerPanels.ts `WORLD_MACRO_GROUPS`）。
 */
export const LAYER_MACRO_GROUPS = [
  { key: "baseline", zh: "基準", en: "Baseline" },
  { key: "city", zh: "移動與城市", en: "City & Mobility" },
  { key: "publicLife", zh: "公共生活", en: "Public Life" },
  { key: "safety", zh: "安全與治理", en: "Safety & Governance" },
  { key: "environment", zh: "環境與資源", en: "Environment & Resources" },
  { key: "intelligence", zh: "情報", en: "Intelligence" },
] as const;

export type LayerMacroGroup = (typeof LAYER_MACRO_GROUPS)[number]["key"];

/** 主題 → 大分類，依國家主體分組（主題身分是 (country, title)）。 */
type ThemeTable<T> = Readonly<Partial<Record<ThemeScope, Readonly<Record<string, T>>>>>;

const THEME_MACRO_GROUPS: Readonly<Record<ThemeScope, Readonly<Record<string, LayerMacroGroup>>>> = {
  TW: {
    // 台灣統計主題（與統計入口同一套分類，2026-11-08 TWL-12 甲案）
    "人口與教育 Population & Education": "city",
    "醫療與長照 Health & Care": "publicLife",
    [ADDICTION_STATISTICS_TAB_THEME_TITLE]: "publicLife",
    "犯罪與治安 Crime & Safety": "safety",
    "體育運動 Sports": "publicLife",
    "文化與藝文 Culture & Arts": "publicLife",
    "政府與開放資料 Government & Open Data": "publicLife",
    "工作與所得 Work & Income": "city",
    "住宅與不動產 Housing & Property": "city",
    "財稅與消費 Fiscal & Consumption": "city",
    "公共運輸 Public Transport": "city",
    "道路與車輛 Roads & Vehicles": "city",
    "交通用地 Transport Land": "city",
    "農林漁牧 Agriculture, Forestry & Fisheries": "environment",
    "環境與資源 Environment & Resources": "environment",
    [LANDSLIDE_STATISTICS_TAB_THEME_TITLE]: "environment",
    "災害風險 Disaster Risk": "environment",
    [MARINE_STATISTICS_THEME_TITLE]: "environment",
    "原民與農村 Indigenous & Rural": "city",
    "海洋 Marine": "environment",
    "底圖 Base Map": "baseline",
    "歷史底圖 Historical Basemaps": "baseline",
    "交通 Move": "city",
    "人口社經 People": "city",
    "都市分析 Urban Analysis": "city",
    "房地產 Real Estate": "city",
    "工商登記 Business Registry": "city",
    "基礎建設 Infrastructure": "publicLife",
    "教育 Education": "publicLife",
    "社福長照 Welfare": "publicLife",
    "運動休閒 Sports & Leisure": "publicLife",
    "文化 Culture": "publicLife",
    "宗教 Religion": "publicLife",
    "殯葬 Funeral": "publicLife",
    "觀光 Tourism": "publicLife",
    "醫療 Medical": "safety",
    "消防 Fire & Rescue": "safety",
    "災害 Hazard": "safety",
    "民防避難 Civil Defense": "safety",
    "執法治安 Law & Order": "safety",
    "環境氣候 Environment": "environment",
    "水資源 Water": "environment",
    "廢棄物 Waste": "environment",
    "能源 Energy": "environment",
    "農業 Agriculture": "environment",
    "動物福利 Animal Welfare": "environment",
    "林業 Forestry": "environment",
    "自然保育 Conservation": "environment",
    "太空 Space": "intelligence",
    "情勢 Situation": "intelligence",
    "政治 Politics": "intelligence",
    [TAIWAN_TELECOM_THEME_TITLE]: "publicLife",
  },
  JP: {
    // 日本 tab 在 desktop 仍獨立；主題 title＝台灣主題的中文短名（機器字串不同），大分類同台灣對應主題。
    "底圖": "baseline",
    "交通": "city",
    "人口社經": "city",
    "基礎建設": "publicLife",
    "教育": "publicLife",
    "社福長照": "publicLife",
    "宗教": "publicLife",
    "觀光": "publicLife",
    "運動休閒": "publicLife",
    "醫療": "safety",
    "災害": "safety",
    "執法治安": "safety",
    "環境氣候": "environment",
    "海洋": "environment",
    "水資源": "environment",
    "林業": "environment",
  },
  FR: {
    // 法國主題 title＝台灣主題中文短名，大分類同盧森堡（2026-12-05）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "災害": "safety",
    "水資源": "environment",
    "自然保育": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "文化": "publicLife",
    "殯葬": "publicLife",
    "社福長照": "publicLife",
    [FRANCE_TELECOM_THEME_TITLE]: "publicLife",
  },
  KR: {
    // 南韓主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照英國、日本）。
    "底圖": "baseline",
    "災害": "safety",
    "海洋": "environment",
    "水資源": "environment",
    "交通": "city",
    "環境氣候": "environment",
    "林業": "environment",
    "能源": "environment",
    // 第 6 波
    "人口社經": "city",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    // 第 7 波（同英國）
    "教育": "publicLife",
    "醫療": "safety",
    "消防": "safety",
    "執法治安": "safety",
    // 第 8 波（同台灣、英國）
    "文化": "publicLife",
    "觀光": "publicLife",
    "基礎建設": "publicLife",
    "社福長照": "publicLife",
    // 第 9 波（同台灣、愛爾蘭）
    "工商登記": "city",
    "廢棄物": "environment",
    // 第 10 波（同台灣）
    "動物福利": "environment",
    "宗教": "publicLife",
    "農業": "environment",
    // 南韓統計（完整目錄）：同英國歸移動與城市。
    "人口統計": "city",
    "社經統計": "city",
    // 火災、交通事故統計：同台灣「治安統計」歸安全與治理。
    "公共安全統計": "safety",
  },
  IE: {
    // 愛爾蘭主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照加拿大）。
    "底圖": "baseline",
    "原民與農村": "city",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "房地產": "city",
    "水資源": "environment",
    "災害": "safety",
    "海洋": "environment",
    "交通": "city",
    "觀光": "publicLife",
    "環境氣候": "environment",
    "林業": "environment",
    "能源": "environment",
    "教育": "publicLife",
    "文化": "publicLife",
    "宗教": "publicLife",
    "基礎建設": "publicLife",
    "社福長照": "publicLife",
    "醫療": "safety",
    "消防": "safety",
    "執法治安": "safety",
    "工商登記": "city",
    "農業": "environment",
    "廢棄物": "environment",
    // 愛爾蘭統計（完整目錄）：同英國、南韓、加拿大歸移動與城市。
    "人口統計": "city",
    "社經統計": "city",
  },
  TH: {
    // 泰國主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照菲律賓、越南）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    // 第 2–4 波（2026-11-22）：大分類同台灣、越南對應主題
    "工商登記": "city",
    "災害": "safety",
    "水資源": "environment",
    "廢棄物": "environment",
    // 第 5–7 波（2026-11-22）
    "教育": "publicLife",
    "社福長照": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "觀光": "publicLife",
    "自然保育": "environment",
    "文化": "publicLife",
    "基礎建設": "publicLife",
    "宗教": "publicLife",
    // 第 8–9 波（2026-11-23）
    "環境氣候": "environment",
    "海洋": "environment",
    "運動休閒": "publicLife",
    "農業": "environment",
  },
  ID: {
    // 印尼主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照泰國）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "災害": "safety",
    "水資源": "environment",
    "自然保育": "environment",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "工商登記": "city",
    "基礎建設": "publicLife",
    "文化": "publicLife",
    "宗教": "publicLife",
    "環境氣候": "environment",
    "運動休閒": "publicLife",
    "農業": "environment",
  },
  PR: {
    // 波多黎各：大分類同印尼
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "消防": "safety",
    "民防避難": "safety",
    "執法治安": "safety",
    "水資源": "environment",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "環境氣候": "environment",
    "林業": "environment",
    "廢棄物": "environment",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "工商登記": "city",
    "農業": "environment",
    "動物福利": "environment",
    "基礎建設": "publicLife",
  },
  NL: {
    // 荷蘭主題 title＝台灣主題中文短名，大分類同愛沙尼亞。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "醫療": "safety",
    "能源": "environment",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "執法治安": "safety",
    "觀光": "publicLife",
    "海洋": "environment",
    "文化": "publicLife",
    "宗教": "publicLife",
    "基礎建設": "publicLife",
    "自然保育": "environment",
  },
  CH: {
    // 瑞士主題 title＝台灣主題中文短名，大分類同荷蘭。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "廢棄物": "environment",
    "觀光": "publicLife",
    "自然保育": "environment",
  },
  LU: {
    // 盧森堡主題 title＝台灣主題中文短名，大分類同瑞士。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "廢棄物": "environment",
    "農業": "environment",
    "自然保育": "environment",
    "觀光": "publicLife",
    "執法治安": "safety",
    "基礎建設": "publicLife",
    "工商登記": "city",
    "殯葬": "publicLife",
  },
  AT: {
    // 奧地利主題 title＝台灣主題中文短名，大分類同盧森堡、法國（2026-12-05）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "文化": "publicLife",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "廢棄物": "environment",
    "基礎建設": "publicLife",
  },
  FI: {
    // 芬蘭主題 title＝台灣主題中文短名，大分類同奧地利（2026-12-05）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "環境氣候": "environment",
    "災害": "safety",
    "自然保育": "environment",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "執法治安": "safety",
    "文化": "publicLife",
    "運動休閒": "publicLife",
    "廢棄物": "environment",
    "基礎建設": "publicLife",
    "動物福利": "environment",
  },
  MT: {
    // 馬爾他主題 title＝台灣主題中文短名，大分類同丹麥（2026-12-12）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "執法治安": "safety",
    "文化": "publicLife",
    "運動休閒": "publicLife",
    "廢棄物": "environment",
    "基礎建設": "publicLife",
  },
  SG: {
    // 新加坡主題 title＝台灣主題中文短名，大分類同馬爾他（2026-12-18）。
    "底圖": "baseline",
    "人口社經": "city",
    "房地產": "city",
    "工商登記": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "消防": "safety",
    "執法治安": "safety",
    "文化": "publicLife",
    "觀光": "publicLife",
    "殯葬": "publicLife",
    "運動休閒": "publicLife",
    "廢棄物": "environment",
  },
  KH: {
    // 柬埔寨主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照馬爾他）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "林業": "environment",
    "房地產": "city",
    "工商登記": "city",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "宗教": "publicLife",
    "文化": "publicLife",
    "政治": "city",
    "原民與農村": "publicLife",
    "基礎建設": "publicLife",
    "都市分析": "city",
  },
  TL: {
    // 東帝汶主題 title＝台灣主題中文短名，大分類同印尼（2026-12-18）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "基礎建設": "publicLife",
    "文化": "publicLife",
    "宗教": "publicLife",
    "運動休閒": "publicLife",
  },
  BN: {
    // 汶萊主題 title＝台灣主題中文短名，大分類同馬爾他（2026-12-18）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "教育": "publicLife",
    "醫療": "safety",
    "宗教": "publicLife",
    "文化": "publicLife",
    "觀光": "publicLife",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "能源": "environment",
    "環境氣候": "environment",
    "災害": "safety",
    "消防": "safety",
    "執法治安": "safety",
    "基礎建設": "publicLife",
    "農業": "environment",
    "海洋": "environment",
    "自然保育": "environment",
    "廢棄物": "environment",
    "水資源": "environment",
  },
  MO: {
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "土地利用": "city",
    "基礎建設": "city",
    "水資源": "environment",
    "災害": "safety",
    "執法治安": "safety",
    "醫療": "safety",
    "社福長照": "publicLife",
    "教育": "publicLife",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "運動休閒": "publicLife",
    "文化": "publicLife",
    "觀光": "publicLife",
    "宗教": "publicLife",
  },
  HK: {
    // 香港（比照澳門）
    "底圖": "baseline",
    "人口社經": "city",
    "房地產": "city",
    "工商登記": "city",
    "土地利用": "city",
    "交通": "city",
    "能源": "environment",
    "基礎建設": "city",
    "通訊": "city",
    "水資源": "environment",
    "廢棄物": "environment",
    "災害": "safety",
    "消防": "safety",
    "民防避難": "safety",
    "執法治安": "safety",
    "醫療": "safety",
    "社福長照": "publicLife",
    "教育": "publicLife",
    "環境氣候": "environment",
    "海洋": "environment",
    "自然保育": "environment",
    "林業": "environment",
    "農業": "environment",
    "動物福利": "environment",
    "運動休閒": "publicLife",
    "文化": "publicLife",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "殯葬": "publicLife",
  },
  LA: {
    // 寮國（比照印度）
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "基礎建設": "city",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "文化": "publicLife",
    "觀光": "publicLife",
    "宗教": "publicLife",
  },
  IN: {
    // 印度主題 title＝台灣主題中文短名，大分類同東帝汶。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "基礎建設": "city",
    "海洋": "environment",
    "水資源": "environment",
    "災害": "safety",
    "廢棄物": "environment",
    "環境氣候": "environment",
    "自然保育": "environment",
    "執法治安": "safety",
    "運動休閒": "publicLife",
    "農業": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "文化": "publicLife",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "殯葬": "publicLife",
  },
  MY: {
    // 馬來西亞主題 title＝台灣主題中文短名，大分類同台灣對應主題（2026-12-18）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "廢棄物": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "農業": "environment",
    "動物福利": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "執法治安": "safety",
    "文化": "publicLife",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "運動休閒": "publicLife",
    "基礎建設": "publicLife",
    "殯葬": "publicLife",
  },
  DK: {
    // 丹麥主題 title＝台灣主題中文短名，大分類同芬蘭（2026-12-05）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "水資源": "environment",
    "海洋": "environment",
    "災害": "safety",
    "自然保育": "environment",
    "觀光": "publicLife",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "執法治安": "safety",
    "文化": "publicLife",
    "運動休閒": "publicLife",
    "廢棄物": "environment",
    "基礎建設": "publicLife",
    "動物福利": "environment",
  },
  EE: {
    // 愛沙尼亞主題 title＝台灣主題中文短名，大分類同泰國對應主題。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "能源": "environment",
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "執法治安": "safety",
    "運動休閒": "publicLife",
    "觀光": "publicLife",
    "文化": "publicLife",
    "宗教": "publicLife",
    "基礎建設": "publicLife",
    "自然保育": "environment",
  },
  NO: {
    // 挪威主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照泰國）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "災害": "safety",
    "水資源": "environment",
    "自然保育": "environment",
    "環境氣候": "environment",
    "海洋": "environment",
    "運動休閒": "publicLife",
  },
  US: {
    // 美國主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照印尼）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "海洋": "environment",
    "能源": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "消防": "safety",
    "民防避難": "safety",
    "執法治安": "safety",
    "基礎建設": "publicLife",
    "災害": "safety",
    "水資源": "environment",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "環境氣候": "environment",
    "林業": "environment",
    "廢棄物": "environment",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "工商登記": "city",
    "農業": "environment",
    "動物福利": "environment",
  },
  GU: {
    // 關島：大分類同印尼
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "災害": "safety",
    "教育": "publicLife",
    "醫療": "safety",
    "社福長照": "publicLife",
    "消防": "safety",
    "執法治安": "safety",
    "水資源": "environment",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "環境氣候": "environment",
    "林業": "environment",
    "廢棄物": "environment",
    "觀光": "publicLife",
    "宗教": "publicLife",
    "工商登記": "city",
    "農業": "environment",
    "動物福利": "environment",
    "基礎建設": "publicLife",
    "海洋": "environment",
  },
  CN: {
    // 中國主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照菲律賓）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    // 第 2–5 波（同南韓）
    "水資源": "environment",
    "災害": "safety",
    "環境氣候": "environment",
    "農業": "environment",
    "教育": "publicLife",
    "醫療": "safety",
  },
  PH: {
    // 菲律賓主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照加拿大、愛爾蘭）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    // 觀光波與第 2–9 波（2026-11-16）
    "都市分析": "city",
    "觀光": "publicLife",
    "災害": "safety",
    "水資源": "environment",
    "工商登記": "city",
    "教育": "publicLife",
    "醫療": "safety",
    "消防": "safety",
    "民防避難": "safety",
    "執法治安": "safety",
    "環境氣候": "environment",
    "自然保育": "environment",
    "林業": "environment",
    "海洋": "environment",
    "廢棄物": "environment",
    "文化": "publicLife",
    "基礎建設": "publicLife",
    "宗教": "publicLife",
    "運動休閒": "publicLife",
    "殯葬": "publicLife",
    "農業": "environment",
  },
  VN: {
    // 越南主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照菲律賓）。
    "底圖": "baseline",
    "人口社經": "city",
    "交通": "city",
    "能源": "environment",
    "環境氣候": "environment",
    "工商登記": "city",
    // 觀光波與第 2–7 波（2026-11-17）
    "觀光": "publicLife",
    "災害": "safety",
    "水資源": "environment",
    "教育": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "基礎建設": "publicLife",
    "宗教": "publicLife",
    "運動休閒": "publicLife",
    "自然保育": "environment",
    "農業": "environment",
  },
  CA: {
    // 加拿大主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照南韓、英國）。
    "底圖": "baseline",
    "交通": "city",
    "能源": "environment",
    "人口社經": "city",
    "原民與農村": "city",
    "環境氣候": "environment",
    "災害": "safety",
    // 第 3–8 波（2026-11-17）：大分類同台灣、越南對應主題
    "水資源": "environment",
    "自然保育": "environment",
    "林業": "environment",
    "海洋": "environment",
    "農業": "environment",
    "教育": "publicLife",
    "運動休閒": "publicLife",
    "文化": "publicLife",
    "觀光": "publicLife",
    "基礎建設": "publicLife",
    "醫療": "safety",
    "執法治安": "safety",
    "工商登記": "city",
    // 加拿大統計（完整目錄）：同英國、南韓歸移動與城市。
    "人口統計": "city",
    "社經統計": "city",
  },
  GB: {
    // 英國主題 title＝台灣主題中文短名，大分類同台灣對應主題（比照日本）。
    "底圖": "baseline",
    "災害": "safety",
    "海洋": "environment",
    "水資源": "environment",
    "交通": "city",
    "環境氣候": "environment",
    "林業": "environment",
    "能源": "environment",
    "廢棄物": "environment",
    "教育": "publicLife",
    "社福長照": "publicLife",
    "醫療": "safety",
    "消防": "safety",
    "執法治安": "safety",
    "文化": "publicLife",
    "觀光": "publicLife",
    "房地產": "city",
    // 第 12 波：同台灣「工商登記」「殯葬」「農業」
    "工商登記": "city",
    // 第 13 波 OSM：同台灣「基礎建設」「宗教」
    "基礎建設": "publicLife",
    "宗教": "publicLife",
    "殯葬": "publicLife",
    "農業": "environment",
    // 英國統計（完整目錄）：同台灣「人口統計」「住宅存量與使用」歸移動與城市。
    "人口統計": "city",
    "社經統計": "city",
    "住宅統計": "city",
    "人口社經": "city",
    // 第 12 波：作物面積，同台灣「農業統計」歸環境與資源
    "農業統計": "environment",
  },
  WORLD: {
    [GLOBAL_SITUATION_THEME_TITLE]: "intelligence",
    [GLOBAL_ENVIRONMENT_THEME_TITLE]: "environment",
    [COMMUNICATIONS_THEME_TITLE]: "publicLife",
    "全球氣候 Global Climate": "environment",
    "全球海事 Global Maritime": "intelligence",
  },
  SIM: {
    "雙北跨河橋梁中斷": "city",
    "臺北 307 走廊公車擁擠": "city",
    "全台交通可及性": "city",
    "雙北大眾運輸可及性": "city",
    "雙北國道逐車模擬": "city",
    "30 天地圖挑戰": "city",
    "衛星植被擾動（實驗）": "environment",
  },
};

/**
 * 主題的顯示名稱（spec §5.5 LT1、layer-panel-unify P3）。`theme.title` 是識別字串（manifest
 * `section.theme`、大分類、各入口清單都拿它當 key），**不拆字**；畫面一律讀這張表。
 * 依國家主體分組：同名主題（例：日本「交通」與之後英國「交通」）各自有顯示名稱與副標。
 * - `sub`：副標小字。台灣、統計、世界用英文；日本 15 個主題用日文漢字（P3 B，與中文同字也照樣顯示）。
 * 新增主題時在所屬國家補一列；`layerCatalog` 測試會擋漏列。
 */
export interface ThemeName {
  zh: string;
  sub?: string;
}

const THEME_NAMES: Readonly<Record<ThemeScope, Readonly<Record<string, ThemeName>>>> = {
  TW: {
    // 統計主題（統計入口與完整目錄同一套，data/statisticsTabThemes.ts）
    "人口與教育 Population & Education": { zh: "人口與教育", sub: "Population & Education" },
    "醫療與長照 Health & Care": { zh: "醫療與長照", sub: "Health & Care" },
    "成癮與減害 Addiction & Harm Reduction": { zh: "成癮與減害", sub: "Addiction & Harm Reduction" },
    "犯罪與治安 Crime & Safety": { zh: "犯罪與治安", sub: "Crime & Safety" },
    "住宅與不動產 Housing & Property": { zh: "住宅與不動產", sub: "Housing & Property" },
    "公共運輸 Public Transport": { zh: "公共運輸", sub: "Public Transport" },
    "道路與車輛 Roads & Vehicles": { zh: "道路與車輛", sub: "Roads & Vehicles" },
    "交通用地 Transport Land": { zh: "交通用地", sub: "Transport Land" },
    "農林漁牧 Agriculture, Forestry & Fisheries": { zh: "農林漁牧", sub: "Agriculture, Forestry & Fisheries" },
    "環境與資源 Environment & Resources": { zh: "環境與資源", sub: "Environment & Resources" },
    "崩塌與水土保持 Landslides & Soil Conservation": { zh: "崩塌與水土保持", sub: "Landslides & Soil Conservation" },
    "財稅與消費 Fiscal & Consumption": { zh: "財稅與消費", sub: "Fiscal & Consumption" },
    "體育運動 Sports": { zh: "體育運動", sub: "Sports" },
    "文化與藝文 Culture & Arts": { zh: "文化與藝文", sub: "Culture & Arts" },
    "政府與開放資料 Government & Open Data": { zh: "政府與開放資料", sub: "Government & Open Data" },
    "災害風險 Disaster Risk": { zh: "災害風險", sub: "Disaster Risk" },
    "海洋 Marine": { zh: "海洋", sub: "Marine" },
    "原民與農村 Indigenous & Rural": { zh: "原民與農村", sub: "Indigenous & Rural" },
    "地圖參考 Map Reference": { zh: "地圖參考", sub: "Map Reference" },
    "工作與所得 Work & Income": { zh: "工作與所得", sub: "Work & Income" },
    // 統計「海洋」：識別字與台灣圖層的「海洋 Marine」不同，顯示名相同（data/statisticsTabThemes.ts）
    [MARINE_STATISTICS_THEME_TITLE]: { zh: "海洋", sub: "Marine" },
    "底圖 Base Map": { zh: "底圖", sub: "Base Map" },
    "歷史底圖 Historical Basemaps": { zh: "歷史底圖", sub: "Historical Basemaps" },
    "交通 Move": { zh: "交通", sub: "Move" },
    "人口社經 People": { zh: "人口社經", sub: "People" },
    "都市分析 Urban Analysis": { zh: "都市分析", sub: "Urban Analysis" },
    "房地產 Real Estate": { zh: "房地產", sub: "Real Estate" },
    "工商登記 Business Registry": { zh: "工商登記", sub: "Business Registry" },
    "基礎建設 Infrastructure": { zh: "基礎建設", sub: "Infrastructure" },
    "教育 Education": { zh: "教育", sub: "Education" },
    "社福長照 Welfare": { zh: "社福長照", sub: "Welfare" },
    "運動休閒 Sports & Leisure": { zh: "運動休閒", sub: "Sports & Leisure" },
    "文化 Culture": { zh: "文化", sub: "Culture" },
    "宗教 Religion": { zh: "宗教", sub: "Religion" },
    "殯葬 Funeral": { zh: "殯葬", sub: "Funeral" },
    "觀光 Tourism": { zh: "觀光", sub: "Tourism" },
    "醫療 Medical": { zh: "醫療", sub: "Medical" },
    "消防 Fire & Rescue": { zh: "消防", sub: "Fire & Rescue" },
    "災害 Hazard": { zh: "災害", sub: "Hazard" },
    "民防避難 Civil Defense": { zh: "民防避難", sub: "Civil Defense" },
    "執法治安 Law & Order": { zh: "執法治安", sub: "Law & Order" },
    "環境氣候 Environment": { zh: "環境氣候", sub: "Environment" },
    "水資源 Water": { zh: "水資源", sub: "Water" },
    "廢棄物 Waste": { zh: "廢棄物", sub: "Waste" },
    "能源 Energy": { zh: "能源", sub: "Energy" },
    "農業 Agriculture": { zh: "農業", sub: "Agriculture" },
    "動物福利 Animal Welfare": { zh: "動物福利", sub: "Animal Welfare" },
    "林業 Forestry": { zh: "林業", sub: "Forestry" },
    "自然保育 Conservation": { zh: "自然保育", sub: "Conservation" },
    "太空 Space": { zh: "太空", sub: "Space" },
    "情勢 Situation": { zh: "情勢", sub: "Situation" },
    "政治 Politics": { zh: "政治", sub: "Politics" },
    [TAIWAN_TELECOM_THEME_TITLE]: { zh: "通訊", sub: "Telecommunications" },
  },
  JP: {
    "底圖": { zh: "底圖", sub: "ベースマップ" },
    "交通": { zh: "交通", sub: "交通" },
    "人口社經": { zh: "人口社經", sub: "人口・社会経済" },
    "基礎建設": { zh: "基礎建設", sub: "インフラ" },
    "教育": { zh: "教育", sub: "教育" },
    "社福長照": { zh: "社福長照", sub: "社会福祉・介護" },
    "宗教": { zh: "宗教", sub: "宗教" },
    "觀光": { zh: "觀光", sub: "観光" },
    "運動休閒": { zh: "運動休閒", sub: "スポーツ・レジャー" },
    "醫療": { zh: "醫療", sub: "医療" },
    "災害": { zh: "災害", sub: "災害" },
    "執法治安": { zh: "執法治安", sub: "警察・治安" },
    "環境氣候": { zh: "環境氣候", sub: "環境・気候" },
    "海洋": { zh: "海洋", sub: "海洋" },
    "林業": { zh: "林業", sub: "林業" },
    "水資源": { zh: "水資源", sub: "水資源" },
  },
  FR: {
    // 法國主題副標用法文（比照日本主題用日文）
    "底圖": { zh: "底圖", sub: "Fond de carte" },
    "人口社經": { zh: "人口社經", sub: "Population" },
    "交通": { zh: "交通", sub: "Transports" },
    "能源": { zh: "能源", sub: "Énergie" },
    "災害": { zh: "災害", sub: "Risques" },
    "水資源": { zh: "水資源", sub: "Eau" },
    "自然保育": { zh: "自然保育", sub: "Nature" },
    "教育": { zh: "教育", sub: "Éducation" },
    "醫療": { zh: "醫療", sub: "Santé" },
    "執法治安": { zh: "執法治安", sub: "Sécurité" },
    "文化": { zh: "文化", sub: "Culture" },
    "殯葬": { zh: "殯葬", sub: "Cimetières" },
    "社福長照": { zh: "社福長照", sub: "Action sociale" },
    [FRANCE_TELECOM_THEME_TITLE]: { zh: "通訊", sub: "Télécommunications" },
  },
  KR: {
    // 南韓主題副標用韓文（比照日本用日文、法國用法文）
    "底圖": { zh: "底圖", sub: "기본도" },
    "災害": { zh: "災害", sub: "재해" },
    "海洋": { zh: "海洋", sub: "해양" },
    "水資源": { zh: "水資源", sub: "수자원" },
    "交通": { zh: "交通", sub: "교통" },
    "環境氣候": { zh: "環境氣候", sub: "환경·기후" },
    "林業": { zh: "林業", sub: "임업" },
    "能源": { zh: "能源", sub: "에너지" },
    "人口社經": { zh: "人口社經", sub: "인구·사회경제" },
    "運動休閒": { zh: "運動休閒", sub: "체육·여가" },
    "殯葬": { zh: "殯葬", sub: "장사" },
    "教育": { zh: "教育", sub: "교육" },
    "醫療": { zh: "醫療", sub: "의료" },
    "消防": { zh: "消防", sub: "소방" },
    "執法治安": { zh: "執法治安", sub: "치안" },
    "文化": { zh: "文化", sub: "문화" },
    "觀光": { zh: "觀光", sub: "관광" },
    "基礎建設": { zh: "基礎建設", sub: "기반시설" },
    "社福長照": { zh: "社福長照", sub: "사회복지" },
    "工商登記": { zh: "工商登記", sub: "산업" },
    "廢棄物": { zh: "廢棄物", sub: "폐기물" },
    "動物福利": { zh: "動物福利", sub: "동물복지" },
    "宗教": { zh: "宗教", sub: "종교" },
    "農業": { zh: "農業", sub: "농업" },
    // 南韓統計：完整目錄三個、統計分頁三個
    "人口統計": { zh: "人口統計", sub: "인구 통계" },
    "社經統計": { zh: "社經統計", sub: "사회경제 통계" },
    "人口": { zh: "人口", sub: "인구" },
    "社經": { zh: "社經", sub: "사회경제" },
    "公共安全統計": { zh: "公共安全統計", sub: "공공안전 통계" },
    "公共安全": { zh: "公共安全", sub: "공공안전" },
  },
  IE: {
    // 愛爾蘭主題副標用英文（比照英國、加拿大）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "原民與農村": { zh: "原民與農村", sub: "Indigenous & Rural" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "房地產": { zh: "房地產", sub: "Real Estate" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazard" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "交通": { zh: "交通", sub: "Transport" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "林業": { zh: "林業", sub: "Forestry" },
    "能源": { zh: "能源", sub: "Energy" },
    "教育": { zh: "教育", sub: "Education" },
    "文化": { zh: "文化", sub: "Culture" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    // 愛爾蘭統計：完整目錄兩個、統計分頁兩個
    "人口統計": { zh: "人口統計", sub: "Population Statistics" },
    "社經統計": { zh: "社經統計", sub: "Socio-economic Statistics" },
    "人口": { zh: "人口", sub: "Population" },
    "社經": { zh: "社經", sub: "Socio-economic" },
  },
  TH: {
    // 泰國主題副標用英文（比照菲律賓、越南）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "教育": { zh: "教育", sub: "Education" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "文化": { zh: "文化", sub: "Culture" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "農業": { zh: "農業", sub: "Agriculture" },
  },
  ID: {
    // 印尼主題副標用英文（比照泰國）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "文化": { zh: "文化", sub: "Culture" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "農業": { zh: "農業", sub: "Agriculture" },
  },
  PR: {
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "災害": { zh: "災害", sub: "Hazard" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "民防避難": { zh: "民防避難", sub: "Civil Defense" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "水資源": { zh: "水資源", sub: "Water" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "林業": { zh: "林業", sub: "Forestry" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "動物福利": { zh: "動物福利", sub: "Animal Welfare" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
  },
  NL: {
    // 荷蘭主題副標用英文（比照愛沙尼亞）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "海洋": { zh: "海洋", sub: "Ocean" },
    "文化": { zh: "文化", sub: "Culture" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
  },
  CH: {
    // 瑞士主題副標用英文（比照荷蘭）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
  },
  LU: {
    // 盧森堡主題副標用英文（比照瑞士）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
  },
  AT: {
    // 奧地利主題副標用德文（比照法國主題用法文）
    "底圖": { zh: "底圖", sub: "Basiskarte" },
    "人口社經": { zh: "人口社經", sub: "Bevölkerung" },
    "交通": { zh: "交通", sub: "Verkehr" },
    "能源": { zh: "能源", sub: "Energie" },
    "水資源": { zh: "水資源", sub: "Wasser" },
    "災害": { zh: "災害", sub: "Naturgefahren" },
    "環境氣候": { zh: "環境氣候", sub: "Klima" },
    "自然保育": { zh: "自然保育", sub: "Naturschutz" },
    "觀光": { zh: "觀光", sub: "Tourismus" },
    "教育": { zh: "教育", sub: "Bildung" },
    "醫療": { zh: "醫療", sub: "Gesundheit" },
    "執法治安": { zh: "執法治安", sub: "Sicherheit" },
    "文化": { zh: "文化", sub: "Kultur" },
    "運動休閒": { zh: "運動休閒", sub: "Sport & Freizeit" },
    "殯葬": { zh: "殯葬", sub: "Friedhöfe" },
    "廢棄物": { zh: "廢棄物", sub: "Abfall" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastruktur" },
  },
  FI: {
    // 芬蘭主題副標用芬蘭文（比照奧地利用德文）
    "底圖": { zh: "底圖", sub: "Peruskartta" },
    "人口社經": { zh: "人口社經", sub: "Väestö" },
    "交通": { zh: "交通", sub: "Liikenne" },
    "能源": { zh: "能源", sub: "Energia" },
    "水資源": { zh: "水資源", sub: "Vesi" },
    "海洋": { zh: "海洋", sub: "Meri" },
    "環境氣候": { zh: "環境氣候", sub: "Sää" },
    "災害": { zh: "災害", sub: "Luonnonuhat" },
    "自然保育": { zh: "自然保育", sub: "Luonnonsuojelu" },
    "觀光": { zh: "觀光", sub: "Matkailu" },
    "教育": { zh: "教育", sub: "Koulutus" },
    "醫療": { zh: "醫療", sub: "Terveys" },
    "社福長照": { zh: "社福長照", sub: "Hoiva" },
    "執法治安": { zh: "執法治安", sub: "Turvallisuus" },
    "文化": { zh: "文化", sub: "Kulttuuri" },
    "運動休閒": { zh: "運動休閒", sub: "Liikunta" },
    "廢棄物": { zh: "廢棄物", sub: "Kierrätys" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastruktuuri" },
    "動物福利": { zh: "動物福利", sub: "Eläimet" },
  },
  MT: {
    // 馬爾他主題副標用英文（馬爾他官方語言之一）
    "底圖": { zh: "底圖", sub: "Base map" },
    "人口社經": { zh: "人口社經", sub: "Population" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "災害": { zh: "災害", sub: "Hazards" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Nature" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Health" },
    "社福長照": { zh: "社福長照", sub: "Care" },
    "執法治安": { zh: "執法治安", sub: "Safety" },
    "文化": { zh: "文化", sub: "Culture" },
    "運動休閒": { zh: "運動休閒", sub: "Leisure" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
  },
  SG: {
    // 新加坡主題副標用英文（新加坡官方語言之一）
    "底圖": { zh: "底圖", sub: "Base map" },
    "人口社經": { zh: "人口社經", sub: "Population" },
    "房地產": { zh: "房地產", sub: "Real estate" },
    "工商登記": { zh: "工商登記", sub: "Business" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "災害": { zh: "災害", sub: "Hazards" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Nature" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Health" },
    "社福長照": { zh: "社福長照", sub: "Care" },
    "消防": { zh: "消防", sub: "Fire and rescue" },
    "執法治安": { zh: "執法治安", sub: "Safety" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "運動休閒": { zh: "運動休閒", sub: "Leisure" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
  },
  KH: {
    // 柬埔寨主題副標用英文（比照菲律賓、馬爾他）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "林業": { zh: "林業", sub: "Forestry" },
    "房地產": { zh: "房地產", sub: "Real Estate" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "文化": { zh: "文化", sub: "Culture" },
    "政治": { zh: "政治", sub: "Politics" },
    "原民與農村": { zh: "原民與農村", sub: "Indigenous & Rural" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "都市分析": { zh: "都市分析", sub: "Urban Analysis" },
  },
  TL: {
    // 東帝汶主題副標用英文（比照印尼）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "文化": { zh: "文化", sub: "Culture" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
  },
  BN: {
    // 汶萊主題副標用英文（英語通行）
    "底圖": { zh: "底圖", sub: "Base map" },
    "人口社經": { zh: "人口社經", sub: "Population" },
    "交通": { zh: "交通", sub: "Transport" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Health" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "運動休閒": { zh: "運動休閒", sub: "Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "能源": { zh: "能源", sub: "Energy" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "災害": { zh: "災害", sub: "Hazards" },
    "消防": { zh: "消防", sub: "Fire & rescue" },
    "執法治安": { zh: "執法治安", sub: "Safety" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "自然保育": { zh: "自然保育", sub: "Nature" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "水資源": { zh: "水資源", sub: "Water" },
  },
  MO: {
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "土地利用": { zh: "土地利用", sub: "Land Use" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazards" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "教育": { zh: "教育", sub: "Education" },
    "環境氣候": { zh: "環境氣候", sub: "Climate" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
  },
  HK: {
    // 香港（比照澳門）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "房地產": { zh: "房地產", sub: "Real Estate" },
    "工商登記": { zh: "工商登記", sub: "Business" },
    "土地利用": { zh: "土地利用", sub: "Land Use" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "通訊": { zh: "通訊", sub: "Telecommunications" },
    "水資源": { zh: "水資源", sub: "Water" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "災害": { zh: "災害", sub: "Hazards" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "民防避難": { zh: "民防避難", sub: "Civil Defense" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "教育": { zh: "教育", sub: "Education" },
    "環境氣候": { zh: "環境氣候", sub: "Climate" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "林業": { zh: "林業", sub: "Forestry" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "動物福利": { zh: "動物福利", sub: "Animal Welfare" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
  },
  LA: {
    // 寮國（比照印度）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazards" },
    "環境氣候": { zh: "環境氣候", sub: "Climate" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
  },
  IN: {
    // 印度主題副標用英文（比照東帝汶）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazards" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "環境氣候": { zh: "環境氣候", sub: "Climate" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "運動休閒": { zh: "運動休閒", sub: "Recreation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
  },
  MY: {
    // 馬來西亞主題副標用英文（比照馬爾他、泰國）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "Population" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "災害": { zh: "災害", sub: "Hazards" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "動物福利": { zh: "動物福利", sub: "Animals" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Health" },
    "社福長照": { zh: "社福長照", sub: "Care" },
    "執法治安": { zh: "執法治安", sub: "Safety" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
  },
  DK: {
    // 丹麥主題副標用丹麥文（比照芬蘭用芬蘭文）
    "底圖": { zh: "底圖", sub: "Grundkort" },
    "人口社經": { zh: "人口社經", sub: "Befolkning" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energi" },
    "水資源": { zh: "水資源", sub: "Vand" },
    "海洋": { zh: "海洋", sub: "Hav" },
    "災害": { zh: "災害", sub: "Naturfarer" },
    "自然保育": { zh: "自然保育", sub: "Naturbeskyttelse" },
    "觀光": { zh: "觀光", sub: "Turisme" },
    "教育": { zh: "教育", sub: "Uddannelse" },
    "醫療": { zh: "醫療", sub: "Sundhed" },
    "社福長照": { zh: "社福長照", sub: "Pleje" },
    "執法治安": { zh: "執法治安", sub: "Sikkerhed" },
    "文化": { zh: "文化", sub: "Kultur" },
    "運動休閒": { zh: "運動休閒", sub: "Idræt og fritid" },
    "廢棄物": { zh: "廢棄物", sub: "Affald" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastruktur" },
    "動物福利": { zh: "動物福利", sub: "Dyr" },
  },
  EE: {
    // 愛沙尼亞主題副標用英文（比照泰國、挪威）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazard" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "文化": { zh: "文化", sub: "Culture" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
  },
  NO: {
    // 挪威主題副標用英文（比照泰國）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
  },
  US: {
    // 美國主題副標用英文（比照印尼）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "能源": { zh: "能源", sub: "Energy" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "民防避難": { zh: "民防避難", sub: "Civil Defense" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "林業": { zh: "林業", sub: "Forestry" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "工商登記": { zh: "工商登記", sub: "Business" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "動物福利": { zh: "動物福利", sub: "Animal Welfare" },
  },
  GU: {
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "災害": { zh: "災害", sub: "Hazard" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "水資源": { zh: "水資源", sub: "Water" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "林業": { zh: "林業", sub: "Forestry" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "動物福利": { zh: "動物福利", sub: "Animal Welfare" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "海洋": { zh: "海洋", sub: "Marine" },
  },
  CN: {
    // 中國主題副標用英文（比照菲律賓）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "水資源": { zh: "水資源", sub: "Water" },
    "災害": { zh: "災害", sub: "Hazards" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Health" },
  },
  PH: {
    // 菲律賓主題副標用英文（比照英國、加拿大、愛爾蘭）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "都市分析": { zh: "都市分析", sub: "Urban Analysis" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "民防避難": { zh: "民防避難", sub: "Civil Defense" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "林業": { zh: "林業", sub: "Forestry" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "文化": { zh: "文化", sub: "Culture" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    "農業": { zh: "農業", sub: "Agriculture" },
  },
  VN: {
    // 越南主題副標用英文（比照菲律賓）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "災害": { zh: "災害", sub: "Hazard" },
    "水資源": { zh: "水資源", sub: "Water" },
    "教育": { zh: "教育", sub: "Education" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "農業": { zh: "農業", sub: "Agriculture" },
  },
  CA: {
    // 加拿大主題副標用英文（官方雙語英法，介面先用英文；比照英國）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "交通": { zh: "交通", sub: "Transport" },
    "能源": { zh: "能源", sub: "Energy" },
    "人口社經": { zh: "人口社經", sub: "People" },
    "原民與農村": { zh: "原民與農村", sub: "Indigenous & Rural" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "災害": { zh: "災害", sub: "Hazard" },
    // 第 3–8 波（2026-11-17）
    "水資源": { zh: "水資源", sub: "Water" },
    "自然保育": { zh: "自然保育", sub: "Conservation" },
    "林業": { zh: "林業", sub: "Forestry" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "農業": { zh: "農業", sub: "Agriculture" },
    "教育": { zh: "教育", sub: "Education" },
    "運動休閒": { zh: "運動休閒", sub: "Sports & Leisure" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    // 加拿大統計：完整目錄兩個、統計分頁兩個
    "人口統計": { zh: "人口統計", sub: "Population Statistics" },
    "社經統計": { zh: "社經統計", sub: "Socio-economic Statistics" },
    "人口": { zh: "人口", sub: "Population" },
    "社經": { zh: "社經", sub: "Socio-economic" },
  },
  GB: {
    // 英國主題副標用英文（比照日本用日文、法國用法文）
    "底圖": { zh: "底圖", sub: "Base Map" },
    "災害": { zh: "災害", sub: "Hazard" },
    "海洋": { zh: "海洋", sub: "Marine" },
    "水資源": { zh: "水資源", sub: "Water" },
    "交通": { zh: "交通", sub: "Transport" },
    "環境氣候": { zh: "環境氣候", sub: "Environment" },
    "林業": { zh: "林業", sub: "Forestry" },
    "能源": { zh: "能源", sub: "Energy" },
    "廢棄物": { zh: "廢棄物", sub: "Waste" },
    "教育": { zh: "教育", sub: "Education" },
    "社福長照": { zh: "社福長照", sub: "Welfare" },
    "醫療": { zh: "醫療", sub: "Medical" },
    "消防": { zh: "消防", sub: "Fire & Rescue" },
    "執法治安": { zh: "執法治安", sub: "Law & Order" },
    "文化": { zh: "文化", sub: "Culture" },
    "觀光": { zh: "觀光", sub: "Tourism" },
    "房地產": { zh: "房地產", sub: "Real Estate" },
    "工商登記": { zh: "工商登記", sub: "Business Registry" },
    "基礎建設": { zh: "基礎建設", sub: "Infrastructure" },
    "宗教": { zh: "宗教", sub: "Religion" },
    "殯葬": { zh: "殯葬", sub: "Funeral" },
    // 英國統計：完整目錄三個、統計分頁三個
    "人口統計": { zh: "人口統計", sub: "Population Statistics" },
    "社經統計": { zh: "社經統計", sub: "Socio-economic Statistics" },
    "住宅統計": { zh: "住宅統計", sub: "Housing Statistics" },
    "人口社經": { zh: "人口社經", sub: "Population & Society" },
    "人口": { zh: "人口", sub: "Population" },
    "社經": { zh: "社經", sub: "Socio-economic" },
    "住宅": { zh: "住宅", sub: "Housing" },
    "農業統計": { zh: "農業統計", sub: "Agriculture Statistics" },
    "農業": { zh: "農業", sub: "Agriculture" },
  },
  WORLD: {
    [GLOBAL_SITUATION_THEME_TITLE]: { zh: "全球情勢", sub: "Global Situation" },
    [GLOBAL_ENVIRONMENT_THEME_TITLE]: { zh: "全球環境", sub: "Global Environment" },
    [COMMUNICATIONS_THEME_TITLE]: { zh: "全球通訊", sub: "Global Communications" },
    "全球氣候 Global Climate": { zh: "全球氣候", sub: "Global Climate" },
    "全球海事 Global Maritime": { zh: "全球海事", sub: "Global Maritime" },
  },
  SIM: {
    "雙北跨河橋梁中斷": { zh: "雙北跨河橋梁中斷", sub: "Bridge Disruption" },
    "臺北 307 走廊公車擁擠": { zh: "臺北 307 走廊公車擁擠", sub: "Bus Crowding" },
    "全台交通可及性": { zh: "全台交通可及性", sub: "Transit Reach" },
    "雙北大眾運輸可及性": { zh: "雙北大眾運輸可及性", sub: "Taipei Transit Access" },
    "雙北國道逐車模擬": { zh: "雙北國道逐車模擬", sub: "Freeway Vehicles" },
    "30 天地圖挑戰": { zh: "30 天地圖挑戰", sub: "30-Day Map Challenge" },
    "衛星植被擾動（實驗）": { zh: "衛星植被擾動（實驗）", sub: "Satellite Vegetation Disturbance" },
  },
};

/** 主題 → 顯示名稱；查不到時整串當中文（測試保證 THEMES 全部有列）。`names` 只給測試換 fixture 用。 */
export function themeName(theme: ThemeRef, names: ThemeTable<ThemeName> = THEME_NAMES): ThemeName {
  return names[theme.country]?.[theme.title] ?? { zh: theme.title };
}

/** 測試用：有登記顯示名稱的主題（`themeKey` 字串）。 */
export const THEME_NAME_KEYS: ReadonlySet<string> = new Set(
  Object.entries(THEME_NAMES).flatMap(([country, names]) => Object.keys(names).map((title) => themeKey({ country: country as ThemeScope, title }))),
);

/** 主題 → 大分類；未登記直接丟錯。`groups` 只給測試換 fixture 用。 */
export function themeMacroGroup(theme: ThemeRef, groups: ThemeTable<LayerMacroGroup> = THEME_MACRO_GROUPS): LayerMacroGroup {
  const group = groups[theme.country]?.[theme.title];
  if (!group) throw new Error(`[layerCatalog] 未分類的 theme: ${themeKey(theme)}`);
  return group;
}

const MACRO_GROUP_ORDER = new Map(
  LAYER_MACRO_GROUPS.map((group, index) => [group.key, index]),
);

/** Sidebar 顯示順序；同一大分類內保留目錄原有順序。 */
export const THEMES: ThemeDef[] = [...THEME_CATALOG].sort(
  (a, b) => MACRO_GROUP_ORDER.get(themeMacroGroup(a))! - MACRO_GROUP_ORDER.get(themeMacroGroup(b))!,
);

/** 以 (country, title) 找主題；找不到回 undefined。 */
export function findTheme(country: ThemeScope, title: string, themes: readonly ThemeDef[] = THEMES): ThemeDef | undefined {
  return themes.find((theme) => theme.country === country && theme.title === title);
}

/**
 * 某 scope（世界、日本、法國…）的主題：先依全站大分類，同一大分類內照 `THEME_SCOPE` 登記順序。
 * 台灣入口不走這裡（直接沿用 `THEMES` 順序，見 layerPanels.ts `MAIN_THEMES`）。
 * `themes`／`tables` 只給測試換 fixture 用。
 */
export function scopeThemes(
  scope: ThemeScope,
  themes: readonly ThemeDef[] = THEMES,
  tables: { scope?: Readonly<Partial<Record<ThemeScope, readonly string[]>>>; macroGroups?: ThemeTable<LayerMacroGroup> } = {},
): ThemeDef[] {
  const order = themeTitlesForScope(scope, tables.scope ?? THEME_SCOPE);
  const macroIndex = (theme: ThemeDef) => MACRO_GROUP_ORDER.get(themeMacroGroup(theme, tables.macroGroups ?? THEME_MACRO_GROUPS))!;
  return themes.filter((theme) => theme.country === scope)
    .sort((a, b) => macroIndex(a) - macroIndex(b) || order.indexOf(a.title) - order.indexOf(b.title));
}

// ── SECTIONS（derived flat — backward compat for 兩個 sidebar 元件）──
// 每個 SubGroup 攤平為一筆 SectionDef，title = `主題 English · 子群中文`，
// 視覺上連續行構成主題分組。下一階段 sidebar 升級後可直接消費 THEMES。

export const SECTIONS: SectionDef[] = THEMES.flatMap((theme) =>
  theme.groups.map((group) => ({
    title: `${theme.title} · ${group.title}`,
    layers: group.layers,
  })),
);

// SECTIONS 派生 → 給 overlayManager hydrate 等需要 user-facing label 的場景查表
export const LAYER_LABELS: Partial<Record<keyof LayerVisibility, string>> = (() => {
  const out: Partial<Record<keyof LayerVisibility, string>> = {};
  for (const section of SECTIONS) {
    for (const def of section.layers) out[def.key] = def.label;
  }
  return out;
})();

/** 結構化名稱查表（P2）：搜尋結果、資料來源、我的等只拿到 key 的清單用它顯示雙語名稱。 */
export const LAYER_NAMES: Partial<Record<keyof LayerVisibility, LayerName>> = (() => {
  const out: Partial<Record<keyof LayerVisibility, LayerName>> = {};
  for (const section of SECTIONS) {
    for (const def of section.layers) out[def.key] = def.name;
  }
  return out;
})();

/** key → 結構化名稱；查不到（例 orphan、Agent 臨時圖層）就用傳入的整串名稱當中文主名。 */
export function layerDisplayName(key: string, fallback?: string): LayerName {
  return LAYER_NAMES[key as keyof LayerVisibility] ?? { zh: fallback ?? key };
}

// ── owner-only 私人圖層（見 docs/features/owner-gated-layers）──
// 只有登入且 profiles.tier='owner' 的帳號能開啟。非 owner：面板、主題、模擬面板、搜尋一律顯示反灰＋鎖頭（spec §5.5），
// 點了走 App 端權限提示／登入；不可整個隱藏。DB 端 public.gated_layers 為同一份名單（gis-platform mig 276／494／499／500）。
// ⚠️ 明確排除（保持公開）：waterCanals（灌排渠道）、powerPoles（電桿 2.96M）。
//
// **唯一來源＝manifest `topics` 的 "OWNER_ONLY" 標記**（2026-11-06 統一；取代 P3-3「不收編」的結論）：
//    - topics 存在於每一筆 manifest entry（含已從 sidebar 下架的 orphan：facOffshore／osmPowerPlantsStatic／powerPlants），
//      不受 `gated` 只在 themed entry 的型別限制。
//    - 這是安全清單：派生後由 src/data/__tests__/ownerOnlyRegistry.test.ts 釘死完整 key 清單（少一個標記＝紅），
//      embedWhitelist／urlState／layerGates 的測試照舊以本 Set 為錨。
//    - 新增站主限定圖層：在 manifest topics 加 "OWNER_ONLY"，同步更新上述釘死清單與 gis-platform gated_layers。
export const GATED_LAYERS: ReadonlySet<keyof LayerVisibility> = new Set<keyof LayerVisibility>(
  layerGatedKeys() as (keyof LayerVisibility)[],
);

/**
 * 授權或再散布條件尚未驗證、且連站主研究檢視也不開放的圖層：所有帳號均 fail-closed。
 *
 * RIGHTS_HOLD（再利用授權未確認）的圖層**一律不可公開發布**；owner gate 不等於取得授權，
 * 不能拿來把 RIGHTS_HOLD 圖層開給其他帳號。但經站主決定（2026-09-29），RIGHTS_HOLD 圖層
 * 允許以 owner gate（App.tsx `lockedKeys` 依私人存取驗證解鎖＋私人 Range API，站主限定）做**研究用途**上線，
 * 這類圖層不列入本表（列入會連站主也鎖死）。目前適用：
 *   - 土壤液化 8 層：soilLiquefactionPotential、weakSoilClay0To5、weakSoilSand0To5、
 *     weakSoilClay5To10、weakSoilSand5To10、weakSoilClay10To20、weakSoilSand10To20、
 *     liquefactionMonitoringSites（manifest topics 帶 OWNER_ONLY／RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED）
 *   - 全臺橋梁研究（BSS）：bssNationalBridgePreview、bssNationalBridgePointsPreview
 *   - 雙北跨河橋梁韌性（研究中）：bridgeResilienceTwinCity
 *   - 日本水資源全國 8 層（KSJ 舊約款排除再配布；2026-09-29 站主決定改回站主限定，
 *     私人 Range API /api/private-research/jp-water/*）：jpWaterDams、jpWaterRivers、
 *     jpWaterSupplyFacilities、jpWaterSupplyAreas、jpWaterSewerFacilities、
 *     jpWaterGroundwaterSites、jpWaterNilimDams、jpWaterAgriculturalPonds
 * 新增同類圖層時照此辦理並補進上列清單；要對外公開前須先確認授權。
 */
export const RELEASE_HOLD_LAYERS: ReadonlySet<keyof LayerVisibility> = new Set<keyof LayerVisibility>([
  "historicalFlightTrails", "jpHistoricalFlightTrails",
]);

/** 對某使用者而言此 key 是否上鎖（gated 且非 owner）。 */
export function isLayerLockedFor(key: keyof LayerVisibility, isOwner: boolean): boolean {
  return !isOwner && GATED_LAYERS.has(key);
}
