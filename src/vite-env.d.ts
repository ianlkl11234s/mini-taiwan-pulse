/// <reference types="vite/client" />

/** package.json 的 version，由 vite.config.ts define 注入（見 docs/RELEASING.md）。 */
declare const __APP_VERSION__: string;
/** 最近幾版的更新紀錄，打包時取自 CHANGELOG.md（lib/parseReleases.ts）。 */
declare const __RECENT_RELEASES__: import("./lib/parseReleases").ReleaseSummary[];
/** 建置識別碼（commit SHA 前 12 碼，可能是空字串），與 /version.json 同值（AG-10）。 */
declare const __APP_BUILD__: string;

interface ImportMetaEnv {
  readonly VITE_MAPBOX_TOKEN: string;
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_WASTE_MATCHED_TRAILS?: string;
  readonly VITE_IMAGERY_CDN_BASE?: string;
  readonly VITE_STATISTICS_CDN_BASE?: string;
  /** 靜態圖層資產索引 base（預設 https://data.itsmigu.com/layers/v1/），本機演練用 */
  readonly VITE_LAYER_ASSET_BASE?: string;
  /** 公開模擬資料根目錄（預設 https://data.itsmigu.com/sim/v1/），只在 DEV 生效，本機資料伺服器用 */
  readonly VITE_SIM_BUNDLE_BASE?: string;
  /** 國道車速回放資料根目錄（預設 https://data.itsmigu.com/freeway-gantry/v1/），只在 DEV 生效，本機資料伺服器用 */
  readonly VITE_FREEWAY_GANTRY_BASE?: string;
  /** 國道看板文字回放資料根目錄（預設 https://data.itsmigu.com/freeway-cms/v1/），只在 DEV 生效，本機資料用 */
  readonly VITE_FREEWAY_CMS_BASE?: string;
  /** 日本雪場現在雪況 JSON 網址（預設 https://data.itsmigu.com/ski-snow/jp/v1/latest.json），只在 DEV 生效，本機預覽用 */
  readonly VITE_JP_SKI_SNOW_URL?: string;
  /** 本機測試身分（僅 DEV 生效）；需搭配 loopback gateway 的 PULSE_RESEARCH_TEST_IDENTITY=1 */
  readonly VITE_RESEARCH_TEST_IDENTITY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "*.vert" {
  const value: string;
  export default value;
}

declare module "*.frag" {
  const value: string;
  export default value;
}
