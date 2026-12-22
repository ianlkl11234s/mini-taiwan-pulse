/**
 * URL 深連結狀態（EM 系列 — 可嵌入地圖）
 *
 * 把「相機位置 + 開啟哪些圖層 + 圖層參數 + 凍結日期」序列化進 query string，
 * 讓一條網址就能重現特定畫面 —— 主站用於分享連結，`/embed` 用於文章嵌入。
 *
 * 設計原則（見 docs/archive/2026-10-04/proposal/embeddable-map-impl.md §4）：
 * 1. **Diff-based**：只序列化與預設不同的項目。預設幾乎全關，故 `layers=` 就是「要開的清單」。
 * 2. **Human-readable**：寫文章時要手打／手改，不做 base64 壓縮。
 * 3. **版本化**：`v=1`。缺版本或版本不符一律回空物件，避免舊嵌入碼被新解析器誤讀。
 *    新增**可選**欄位（如 `rsys=`）不升版 —— 舊網址少那一欄，解析結果與升版前完全相同；
 *    要升版的是「同一個 key 的語意改了」或「必要欄位變了」。
 *
 *    ⚠️ **2026-08 的例外（owner 拍板）**：`rsys=trtc` 的**涵蓋範圍縮小**了
 *    （原本連機場捷運與新北四線一起收，現在只有北捷本體五線），照上面那條規則本該升版，
 *    但沒有升 —— 理由是升版會讓**所有**舊嵌入碼（含與 rail 無關的）整組作廢、變成預設畫面，
 *    代價遠大於這一欄的語意修正；且舊網址的**解析結果**其實沒變（仍是 `["trtc"]`），
 *    變的是下游怎麼詮釋它。差異記錄在 `docs/features/embeddable-map/README.md`
 *    「rsys= 代碼表」，要回到舊範圍寫 `rsys=trtc,tymc,ntm`。
 * 4. **靜默降級**：未知 key／越界數值／上鎖圖層一律 drop，絕不 throw ——
 *    別人的文章裡出現白屏是最糟的失敗模式，寧可少一層。
 */
import type { LayerVisibility } from "../types";
import { LAYER_COLORS, GATED_LAYERS, RELEASE_HOLD_LAYERS } from "../components/sidebar/layerCatalog";
import { COMPARISON_STATISTICS_KEYS, STATISTICS_COMPARISONS_UI_ENABLED } from "../data/comparisonStatisticsRecipes";
import { isRailCode } from "../constants/railLines";
import { DEFAULT_LOCALE, matchLocale, type Locale } from "../i18n/locales";
import type { StatisticsDisplayMode } from "../state/statisticsDisplayModeStore";
import { DEFAULT_COUNTRY, countryForPoint, isCountryCode, type CountryCode } from "../constants/countries";

export const URL_STATE_VERSION = 1;

export interface UrlCamera {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface UrlState {
  camera?: UrlCamera;
  /** 要開啟的圖層（已濾除未知 key / gated / 不在白名單者） */
  layers?: (keyof LayerVisibility)[];
  /** Statistics choropleth display mode. URL presence takes precedence over local preference. */
  statisticsMode?: StatisticsDisplayMode;
  /**
   * 統計圖層呈現方式（`pm=<layerKey>:<mode>,…`）：只記開著而且不是預設的層（例 `pm=statsDemographicsTownshipPopulationTotal:circle`）。
   * 這裡只驗格式；key 與模式是否合法由主站套用時對推導出的可選清單驗（`statisticsPresentationStore`）。
   */
  presentation?: Record<string, string>;
  /**
   * 比較模式（雙地圖＋把手，docs/features/compare-mode/DESIGN.md §3；選填欄位不升版）。
   * `cmp=1` 開比較；`cmpx=` 把手位置（0.05–0.95，預設 0.5 不寫）；`cmpl=`／`cmpr=` 只在左側／只在右側的圖層（兩側＝預設不寫）；
   * `cmpdl=`／`cmpdr=` 比較中統計層左／右側的期別與細項：`<layerKey>:<控制項後綴>=<值>;…`，多層以 `,` 分隔
   * （後綴＝統計連動選單的 name 去掉 layerKey，例 `Period`、`DimSex`）。這裡只驗格式；圖層是否支援、值是否還存在由主站套用時驗。
   * 兩國並排（G2-1）：`cmp=2`；`cmpc=<國碼小寫>` 右側國家（台灣不收）；`cmpv=<lng>,<lat>,<zoom>[,<bearing>,<pitch>]` 右圖鏡頭；
   * `cmpsl=0` 關掉比例尺同步（預設開不寫）；`cmpt=local` 當地同時刻（G2-4；同一刻＝預設不寫）。並排不寫 `cmpx`／`cmpl`／`cmpr`（側別由圖層國家推出）。
   * 兩地並排（2026-12-22）：`cmp=3`；`cmpa=`／`cmpb=<鄉鎮代碼 8 碼>` 左右鄉鎮；`cmpsl=0` 同上。
   */
  compare?: UrlCompareState;
  /**
   * overlayParams 覆寫（`p.<overlay out key>=<數字>`；boolean 走 0/1、select 走索引、多選走 bitmask）。
   * `/embed` 直接當 overlayParams 用；主站由 `lib/urlLayerParams.ts` 對照圖層規格解回控制項的值
   * （只套用網址裡有開、而且看網址的人有權限的圖層）。同一份共用值（sharedGroup）共用 out key，只寫一次。
   */
  params?: Record<string, number>;
  /**
   * 單地圖時統計層的期別與細項（`sel=<layerKey>:<控制項後綴>=<值>;…`，多層以 `,` 分隔；語法同 `cmpdl=`，選填欄位不升版）。
   * 比較模式改由 `cmpdl=` 記左側，不重複寫。這裡只驗格式；值是否還存在由主站等選項載入後驗。
   */
  selection?: Record<string, Record<string, string>>;
  /** 凍結歷史畫面的日期 YYYY-MM-DD */
  date?: string;
  /** 搭配 date 的小時 0–23（台北時區）。embed 快照是日級，這只影響主站時間軸 */
  hour?: number;
  /**
   * 底圖樣式 id（對應 StyleSelector 的 MAP_STYLES：dark / light / satellite /
   * satellite-streets / nav-night / streets / black）。
   * 這裡只做格式驗證不查表 —— 消費端 `getStyleUrl()` 本身對未知 id 就會 fallback 到預設，
   * 且 urlState 要能被 `/embed` 使用，不該相依於主站的 StyleSelector 元件。
   */
  style?: string;
  theme?: "dark" | "light";
  /** UI 元件白名單（attribution 永遠存在、不可移除） */
  ui?: string[];
  /**
   * 鐵路只顯示哪幾個**代碼**（`rsys=trtc` / `rsys=trtc-bl,tymc`）。
   *
   * 一個參數吃三種粒度（代碼表 = `src/constants/railLines.ts`）：
   * 營運者級 `trtc` `tymc` `ntm` `krtc` `klrt` `tmrt`、系統級 `tra` `thsr`、
   * 線路級 `trtc-bl` `krtc-r` …（線路碼**必帶營運者前綴**，因為北捷與高捷都有 R/O）。
   * 欄位名沿用 `railSystems`（歷史名，也仍是 `rsys=` 的對稱欄位），值已不只是系統。
   *
   * **未指定 = 全部**（不是空集合）—— 全部代碼都不合法時本欄位為 undefined，
   * 消費端因此自動回到「顯示全部」，而不是變成空白畫面。
   *
   * 為什麼不是 `p.railSystems`：`p.*` 的契約只收數字（見 parseParams），
   * 代碼是字串塞不進去，故立為一等公民欄位（比照 `h=` / `style=`）。
   */
  railSystems?: string[];
  /** 介面語系（`?lang=`）。zh-TW 為預設，buildUrl 不寫；主站的 localeStore 另外直接讀網址。 */
  lang?: Locale;
  /**
   * 國家主體（`?c=jp`，選填欄位不升版）。網址一律小寫國碼；台灣是預設，buildUrl 不寫。
   * 未給時主站依相機中心所屬國決定（`countryStore.resolveInitialCountry`）。
   */
  country?: CountryCode;
}

export interface UrlCompareState {
  /** 缺省＝同地點拉桿（`cmp=1`）；`countries`＝兩國並排（`cmp=2`）；`places`＝兩地並排（`cmp=3`） */
  mode?: "countries" | "places";
  /** 兩地並排的左右鄉鎮代碼（`cmpa`／`cmpb`） */
  leftPlace?: string;
  rightPlace?: string;
  /** 並排的右側國家（`cmpc`） */
  rightCountry?: CountryCode;
  /** 並排右圖鏡頭（`cmpv`） */
  rightCamera?: UrlCamera;
  /** `false`＝關掉比例尺同步（`cmpsl=0`）；缺省＝開 */
  scaleLocked?: false;
  /** `local`＝當地同時刻（`cmpt=local`）；缺省＝同一刻 */
  timeAlign?: "local";
  split?: number;
  left?: string[];
  right?: string[];
  /** layerKey → { 控制項後綴 → 值 } */
  leftSelection?: Record<string, Record<string, string>>;
  rightSelection?: Record<string, Record<string, string>>;
}

export interface ParseOptions {
  /**
   * 額外的圖層白名單（`/embed` 傳入靜態圖層集合）。
   * 未提供時只做「key 存在 + 非 gated」檢查。
   */
  allowedLayers?: ReadonlySet<string>;
}

const ALL_LAYER_KEYS = new Set(Object.keys(LAYER_COLORS));
const COMPARISON_STATISTICS_KEY_SET = new Set<string>(COMPARISON_STATISTICS_KEYS);
const NON_SHAREABLE_PARAM_NAMES = new Set(["allenCoralAtlasOpacity", "allenCoralAtlasView", "allenCoralAtlasRegion"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `rsys=` 白名單擺在 parse 而非消費端，是因為「未知代碼 → 顯示全部」這條降級規則必須
 * 在同一處收斂：全部 drop 後 `railSystems` 為 undefined，下游看到的永遠是
 * 「未指定」或「至少一個合法代碼」，不會出現空陣列導致的空白畫面。
 *
 * 代碼表本身住在 `src/constants/railLines.ts`（純資料模組、零相依，主站與 embed
 * 基礎 bundle 都吃得下），組裝端 `embed/railReplayData.ts` 與圖例 `LegendPanel`
 * 共用同一份 —— 三處都不准自己重寫一套。
 */
/** 底圖 id 格式（不查表，見 UrlState.style 註解） */
const STYLE_ID_RE = /^[a-z0-9-]{1,32}$/;

/** 有限數字才收；NaN / Infinity / 非數字字串一律回 undefined。 */
function finiteNum(raw: string | null): number | undefined {
  if (raw == null || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** 在範圍內才收，否則 undefined（不夾取 —— 越界多半是壞掉的網址，不是想要邊界值）。 */
function inRange(n: number | undefined, min: number, max: number): number | undefined {
  return n != null && n >= min && n <= max ? n : undefined;
}

/** bearing 正規化到 -180~180（0=正北）。 */
function normalizeBearing(n: number | undefined): number | undefined {
  if (n == null) return undefined;
  const m = ((n % 360) + 540) % 360 - 180;
  return Object.is(m, -0) ? 0 : m;
}

function parseCamera(q: URLSearchParams): UrlCamera | undefined {
  const lng = inRange(finiteNum(q.get("lng")), -180, 180);
  const lat = inRange(finiteNum(q.get("lat")), -90, 90);
  const zoom = inRange(finiteNum(q.get("z")), 0, 22);
  // 經緯度與 zoom 三者缺一就沒有可用的相機（半套相機比沒有更糟）
  if (lng == null || lat == null || zoom == null) return undefined;
  return {
    center: [lng, lat],
    zoom,
    pitch: inRange(finiteNum(q.get("pitch")), 0, 85) ?? 0,
    bearing: normalizeBearing(finiteNum(q.get("bearing"))) ?? 0,
  };
}

function parseLayers(q: URLSearchParams, opts: ParseOptions): (keyof LayerVisibility)[] | undefined {
  const raw = q.get("layers");
  if (!raw) return undefined;
  const seen = new Set<string>();
  const out = raw
    .split(",")
    .map((s) => s.trim())
    .filter((k) => {
      if (!k || seen.has(k)) return false;
      if (!ALL_LAYER_KEYS.has(k)) return false;          // 未知 key（含已下架圖層）
      if (GATED_LAYERS.has(k as keyof LayerVisibility)) return false; // owner-only 私人圖層
      if (RELEASE_HOLD_LAYERS.has(k as keyof LayerVisibility)) return false; // 授權/再散布尚未驗證
      // Comparison selectors stay in the runtime manifest for local contract validation,
      // but production deep links must obey the same release gate as the visible catalog.
      if (COMPARISON_STATISTICS_KEY_SET.has(k) && !STATISTICS_COMPARISONS_UI_ENABLED) return false;
      if (opts.allowedLayers && !opts.allowedLayers.has(k)) return false;
      seen.add(k);
      return true;
    }) as (keyof LayerVisibility)[];
  return out.length > 0 ? out : undefined;
}

/**
 * `rsys=trtc,tmrt` → `["trtc","tmrt"]`。未知代碼逐一 drop（不整包作廢），
 * 全部 drop 後回 undefined ＝ 視同未指定 ＝ 顯示全部（同 parseLayers 的收尾）。
 * 大小寫敏感（同 `style=` 的格式契約，網址一律小寫）。
 *
 * 三種粒度同吃一個參數（見 constants/railLines.ts）：`trtc`（營運者）、
 * `trtc-bl`（線路）、`tra`（系統即最細）。混用取聯集，解析階段不做收斂 ——
 * 這裡只負責「這串代碼合不合法」，語意交給 resolveRailCodes。
 */
function parseRailSystems(q: URLSearchParams): string[] | undefined {
  const raw = q.get("rsys");
  if (!raw) return undefined;
  const seen = new Set<string>();
  const out = raw
    .split(",")
    .map((s) => s.trim())
    .filter((id) => {
      if (!id || seen.has(id) || !isRailCode(id)) return false;
      seen.add(id);
      return true;
    });
  return out.length > 0 ? out : undefined;
}

const PRESENTATION_ENTRY_RE = /^([A-Za-z][A-Za-z0-9]{0,95}):([a-z]{1,16})$/;

/** `pm=` 格式驗證；壞掉的項目逐一略過，全部壞掉回 undefined。 */
function parsePresentation(q: URLSearchParams): Record<string, string> | undefined {
  const raw = q.get("pm");
  if (!raw) return undefined;
  const out: Record<string, string> = {};
  for (const item of raw.split(",").slice(0, 32)) {
    const matched = PRESENTATION_ENTRY_RE.exec(item.trim());
    if (matched) out[matched[1]!] = matched[2]!;
  }
  return Object.keys(out).length ? out : undefined;
}

const COMPARE_KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,95}$/;
const COMPARE_SUFFIX_RE = /^[A-Za-z][A-Za-z0-9]{0,47}$/;
/** 值不得含分隔字元 `;` `,` `:` `=`（實際 release id 與細項值都是英數、連字號或中文） */
const COMPARE_VALUE_RE = /^[^;,:=]{1,160}$/u;

function parseCompareKeys(raw: string | null): string[] | undefined {
  if (!raw) return undefined;
  const out = [...new Set(raw.split(",").map((s) => s.trim()).filter((k) => COMPARE_KEY_RE.test(k)))].slice(0, 64);
  return out.length ? out : undefined;
}

function parseCompareSelection(raw: string | null): Record<string, Record<string, string>> | undefined {
  if (!raw) return undefined;
  const out: Record<string, Record<string, string>> = {};
  for (const item of raw.split(",").slice(0, 32)) {
    const at = item.indexOf(":");
    if (at <= 0) continue;
    const key = item.slice(0, at).trim();
    if (!COMPARE_KEY_RE.test(key)) continue;
    const values: Record<string, string> = {};
    for (const pair of item.slice(at + 1).split(";").slice(0, 16)) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const suffix = pair.slice(0, eq);
      const value = pair.slice(eq + 1);
      if (COMPARE_SUFFIX_RE.test(suffix) && COMPARE_VALUE_RE.test(value)) values[suffix] = value;
    }
    if (Object.keys(values).length) out[key] = values;
  }
  return Object.keys(out).length ? out : undefined;
}

/** `cmpv=<lng>,<lat>,<zoom>[,<bearing>,<pitch>]`；經緯度與 zoom 缺一或越界就整個不收 */
function parseCompareCamera(raw: string | null): UrlCamera | undefined {
  if (!raw) return undefined;
  const [lngRaw, latRaw, zoomRaw, bearingRaw, pitchRaw] = raw.split(",");
  const lng = inRange(finiteNum(lngRaw ?? null), -180, 180);
  const lat = inRange(finiteNum(latRaw ?? null), -90, 90);
  const zoom = inRange(finiteNum(zoomRaw ?? null), 0, 22);
  if (lng == null || lat == null || zoom == null) return undefined;
  return {
    center: [lng, lat],
    zoom,
    bearing: normalizeBearing(finiteNum(bearingRaw ?? null)) ?? 0,
    pitch: inRange(finiteNum(pitchRaw ?? null), 0, 85) ?? 0,
  };
}

/**
 * 統計期別／細項走單地圖 `sel`（true）還是拉桿比較的 `cmpdl`／`cmpdr`（false）。
 * 兩國並排的統計資料只由左圖擁有，沒有 cmpdl，所以和沒比較一樣用 `sel`（review PR #1212 r4676209967）。
 */
export function usesSingleMapSelection(compare: Pick<UrlCompareState, "mode"> | undefined | null): boolean {
  return !compare || compare.mode === "countries" || compare.mode === "places";
}

/** 兩國並排（`cmp=2`）：右側國家必須是外國；國家不合法＝仍開並排，由主站挑預設的右側國家 */
function parseCountriesCompare(q: URLSearchParams): UrlCompareState {
  const compare: UrlCompareState = { mode: "countries" };
  const country = q.get("cmpc");
  if (country && /^[a-z]{2}$/.test(country) && isCountryCode(country.toUpperCase()) && country.toUpperCase() !== DEFAULT_COUNTRY) {
    compare.rightCountry = country.toUpperCase() as CountryCode;
    const camera = parseCompareCamera(q.get("cmpv"));
    if (camera) compare.rightCamera = camera;
  }
  if (q.get("cmpsl") === "0") compare.scaleLocked = false;
  if (q.get("cmpt") === "local") compare.timeAlign = "local";
  return compare;
}

const PLACE_CODE_RE = /^\d{8}$/;
/** 兩地並排（`cmp=3`）：鄉鎮代碼不合法或左右相同就當作還沒選，由面板請使用者挑 */
function parsePlacesCompare(q: URLSearchParams): UrlCompareState {
  const compare: UrlCompareState = { mode: "places" };
  const a = q.get("cmpa"), b = q.get("cmpb");
  if (a && PLACE_CODE_RE.test(a)) compare.leftPlace = a;
  if (b && PLACE_CODE_RE.test(b) && b !== compare.leftPlace) compare.rightPlace = b;
  if (q.get("cmpsl") === "0") compare.scaleLocked = false;
  return compare;
}

/** `cmp*`：沒有 `cmp=1`（拉桿）、`cmp=2`（兩國並排）或 `cmp=3`（兩地並排）時其他比較參數一律不採用（只記開著的比較） */
function parseCompare(q: URLSearchParams): UrlCompareState | undefined {
  if (q.get("cmp") === "2") return parseCountriesCompare(q);
  if (q.get("cmp") === "3") return parsePlacesCompare(q);
  if (q.get("cmp") !== "1") return undefined;
  const compare: UrlCompareState = {};
  const split = inRange(finiteNum(q.get("cmpx")), 0.05, 0.95);
  if (split != null) compare.split = split;
  const left = parseCompareKeys(q.get("cmpl"));
  if (left) compare.left = left;
  const right = parseCompareKeys(q.get("cmpr"))?.filter((k) => !left?.includes(k));
  if (right?.length) compare.right = right;
  const leftSelection = parseCompareSelection(q.get("cmpdl"));
  if (leftSelection) compare.leftSelection = leftSelection;
  const rightSelection = parseCompareSelection(q.get("cmpdr"));
  if (rightSelection) compare.rightSelection = rightSelection;
  return compare;
}

function buildCompareSelection(selection: Record<string, Record<string, string>> | undefined): string | undefined {
  if (!selection) return undefined;
  const items = Object.entries(selection)
    .filter(([key]) => COMPARE_KEY_RE.test(key))
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([key, values]) => {
      const pairs = Object.entries(values).filter(([suffix, value]) => COMPARE_SUFFIX_RE.test(suffix) && COMPARE_VALUE_RE.test(value));
      return pairs.length ? [`${key}:${pairs.map(([suffix, value]) => `${suffix}=${value}`).join(";")}`] : [];
    });
  return items.length ? items.join(",") : undefined;
}

function parseParams(q: URLSearchParams): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  let has = false;
  for (const [key, value] of q.entries()) {
    if (!key.startsWith("p.")) continue;
    const name = key.slice(2);
    if (!name || NON_SHAREABLE_PARAM_NAMES.has(name)) continue;
    const n = finiteNum(value);
    if (n == null) continue;   // overlayParams 契約：只收數字（boolean 走 0/1、select 走 Idx）
    out[name] = n;
    has = true;
  }
  return has ? out : undefined;
}

/**
 * 解析 query string 成 UrlState。任何欄位壞掉都只 drop 該欄位，不 throw。
 *
 * @param search `window.location.search`（可含或不含前導 `?`）
 */
export function parseUrlState(search: string, opts: ParseOptions = {}): UrlState {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  } catch {
    return {};
  }

  // 版本閘門：缺版本或版本不符 → 整組不採用（未來改 schema 時舊網址不會被誤讀）
  if (finiteNum(q.get("v")) !== URL_STATE_VERSION) return {};

  const state: UrlState = {};
  const camera = parseCamera(q);
  if (camera) state.camera = camera;

  const layers = parseLayers(q, opts);
  if (layers) state.layers = layers;

  const statisticsMode = q.get("sm");
  if (statisticsMode === "single" || statisticsMode === "overlap") state.statisticsMode = statisticsMode;

  const presentation = parsePresentation(q);
  if (presentation) state.presentation = presentation;

  const compare = parseCompare(q);
  if (compare) state.compare = compare;

  const params = parseParams(q);
  if (params) state.params = params;

  const selection = parseCompareSelection(q.get("sel"));
  if (selection) state.selection = selection;

  const date = q.get("date");
  if (date && DATE_RE.test(date) && !Number.isNaN(Date.parse(date))) state.date = date;

  const hour = inRange(finiteNum(q.get("h")), 0, 23);
  if (hour != null) state.hour = Math.floor(hour);

  const style = q.get("style");
  if (style && STYLE_ID_RE.test(style)) state.style = style;

  const theme = q.get("theme");
  if (theme === "dark" || theme === "light") state.theme = theme;

  const railSystems = parseRailSystems(q);
  if (railSystems) state.railSystems = railSystems;

  const ui = q.get("ui");
  if (ui) {
    const items = ui.split(",").map((s) => s.trim()).filter(Boolean);
    if (items.length > 0) state.ui = items;
  }

  const lang = matchLocale(q.get("lang"));
  if (lang) state.lang = lang;

  // 只收小寫國碼（同 `style=` 的格式契約）；未知國碼 drop。
  const country = q.get("c");
  if (country && /^[a-z]{2}$/.test(country) && isCountryCode(country.toUpperCase())) state.country = country.toUpperCase() as CountryCode;

  return state;
}

/** 相機數值的輸出精度：經緯度 4 位（~11m）、zoom/pitch/bearing 各 1~2 位，避免網址被浮點雜訊撐長。 */
function round(n: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/**
 * 由 UrlState 組回網址（分享／嵌入按鈕用）。
 * 只寫出有值的欄位 —— 空的 state 產出的就是乾淨的 `?v=1`。
 */
export function buildUrl(state: UrlState, base: string): string {
  const q = new URLSearchParams();
  q.set("v", String(URL_STATE_VERSION));

  if (state.camera) {
    const { center, zoom, pitch, bearing } = state.camera;
    q.set("lng", String(round(center[0], 4)));
    q.set("lat", String(round(center[1], 4)));
    q.set("z", String(round(zoom, 2)));
    if (pitch) q.set("pitch", String(round(pitch, 1)));
    if (bearing) q.set("bearing", String(round(bearing, 1)));
  }
  const layers = state.layers?.filter(k => k !== "allenCoralAtlas");
  if (layers?.length) q.set("layers", layers.join(","));
  if (state.statisticsMode) q.set("sm", state.statisticsMode);
  if (state.presentation) {
    const entries = Object.entries(state.presentation).filter(([key, mode]) => PRESENTATION_ENTRY_RE.test(`${key}:${mode}`)).sort(([a], [b]) => a.localeCompare(b));
    if (entries.length) q.set("pm", entries.map(([key, mode]) => `${key}:${mode}`).join(","));
  }
  if (state.compare?.mode === "countries") {
    const { rightCountry, rightCamera, scaleLocked, timeAlign } = state.compare;
    q.set("cmp", "2");
    if (rightCountry && rightCountry !== DEFAULT_COUNTRY) {
      q.set("cmpc", rightCountry.toLowerCase());
      if (rightCamera) {
        const { center, zoom, bearing, pitch } = rightCamera;
        const parts = [round(center[0], 4), round(center[1], 4), round(zoom, 2)];
        if (bearing || pitch) parts.push(round(bearing, 1), round(pitch, 1));
        q.set("cmpv", parts.join(","));
      }
    }
    if (scaleLocked === false) q.set("cmpsl", "0");
    if (timeAlign === "local") q.set("cmpt", "local");
  } else if (state.compare?.mode === "places") {
    const { leftPlace, rightPlace, scaleLocked } = state.compare;
    q.set("cmp", "3");
    if (leftPlace) q.set("cmpa", leftPlace);
    if (rightPlace) q.set("cmpb", rightPlace);
    if (scaleLocked === false) q.set("cmpsl", "0");
  } else if (state.compare) {
    const { split, left, right, leftSelection, rightSelection } = state.compare;
    q.set("cmp", "1");
    if (split != null && Number.isFinite(split) && Math.abs(split - 0.5) > 0.004) q.set("cmpx", String(round(Math.min(0.95, Math.max(0.05, split)), 2)));
    const leftKeys = left?.filter((k) => COMPARE_KEY_RE.test(k));
    if (leftKeys?.length) q.set("cmpl", leftKeys.join(","));
    const rightKeys = right?.filter((k) => COMPARE_KEY_RE.test(k) && !leftKeys?.includes(k));
    if (rightKeys?.length) q.set("cmpr", rightKeys.join(","));
    const dl = buildCompareSelection(leftSelection);
    if (dl) q.set("cmpdl", dl);
    const dr = buildCompareSelection(rightSelection);
    if (dr) q.set("cmpdr", dr);
  }
  if (state.params) {
    for (const [k, v] of Object.entries(state.params).sort(([a], [b]) => a.localeCompare(b))) {
      if (NON_SHAREABLE_PARAM_NAMES.has(k)) continue;
      if (Number.isFinite(v)) q.set(`p.${k}`, String(round(v, 4)));
    }
  }
  const sel = buildCompareSelection(state.selection);
  if (sel) q.set("sel", sel);
  if (state.date) q.set("date", state.date);
  // 0 時是有效值但等同預設，省略以保持網址精簡
  if (state.hour) q.set("h", String(Math.floor(state.hour)));
  if (state.railSystems?.length) q.set("rsys", state.railSystems.join(","));
  if (state.style) q.set("style", state.style);
  if (state.theme) q.set("theme", state.theme);
  if (state.ui?.length) q.set("ui", state.ui.join(","));
  if (state.lang && state.lang !== DEFAULT_LOCALE) q.set("lang", state.lang);
  if (state.country) {
    // 預設國（台灣）通常省略；但相機中心落在他國時，還原端會依相機推成他國，此時 c=tw 必須明寫
    const cam = state.camera?.center;
    const cameraCountry = cam ? countryForPoint(cam[0], cam[1]) ?? DEFAULT_COUNTRY : undefined;
    if (state.country !== DEFAULT_COUNTRY || (cameraCountry !== undefined && cameraCountry !== state.country)) {
      q.set("c", state.country.toLowerCase());
    }
  }

  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}${q.toString()}`;
}

/** 清空網址（私人畫面）時保留語系：中文回到乾淨路徑，外文留 `?v=1&lang=xx`。 */
export function cleanUrl(pathname: string, lang: Locale): string {
  return lang === DEFAULT_LOCALE ? pathname : buildUrl({ lang }, pathname);
}
