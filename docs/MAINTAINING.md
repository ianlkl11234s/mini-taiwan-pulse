# 維護文件

給維護者和想改程式的人。只想使用地圖，請看 [README](../README.zh-TW.md)。

| 你想做什麼 | 看哪裡 |
|---|---|
| 在本機改程式 | [開始開發](#開始開發) |
| 找程式在哪 | [專案結構](#專案結構) |
| 新增圖層 | [資料怎麼進到網站](#資料怎麼進到網站)、[`development-rules.md`](development-rules.md) §4 |
| 改介面 | [`design-system/spec.md`](design-system/spec.md)，PR 前照 §8 checklist |
| 發版或部署 | [發版與部署](#發版與部署) |
| 知道現在做到哪 | [專案進度](#專案進度) |
| 更新圖層總數 | [圖層規模](#圖層規模) |

## 開始開發

需要 Node.js 22 以上（用 `npm`，不用 pnpm）和 Mapbox token。Python 3 只有部分預處理腳本會用到。

```bash
npm ci
cp .env.example .env
npm run dev               # http://localhost:3721
npm run verify            # commit／PR 前必跑：型別、lint、樣式盤點、相關測試
```

| 指令 | 用途 |
|---|---|
| `npm run build` | 型別檢查並打包 |
| `npm test` | 全套測試；平常交給 CI |
| `npm run check` | 依序跑 CI 的全部檢查，CI 紅燈要在本機重現時才用 |
| `npm run guide` | 查各種工作的做法 |
| `npm run test:manifest` | 改圖層登記後，檢查有沒有漏接 |
| `npm run design:snapshot` / `design:audit-layers` | 設計系統快照、圖層樣式盤點 |
| `npm run research:local:start` / `dev:exploration` | 本機 Agent 測試環境 |
| `npm run research:layer-status` | 重產可分析圖層總表 |
| `npm run dev:private-research` | 本機起私有研究服務 |

型別檢查要用 `npx tsc -b`，不可用 `--noEmit`。`npm run lint` 的 `pulse/design-*` 紅燈要修程式碼，不可用改基準繞過。

大型靜態資產（PMTiles、路網 GeoJSON、軌道時刻表）不進 git。`npm run dev` 會依 [`public-assets.lock.json`](../deploy/public-assets.lock.json) 自動改讀 R2 上的正式檔，不用另外下載；打包後的版本不會。新資產還沒登記進這份清單時，對應圖層不會有資料。正式環境必須通過部署契約，不得把缺資產當成正常。

### 環境變數

複製 `.env.example` 為 `.env` 後填入。這裡只列變數名與用途。

| 變數 | 什麼時候要填 | 用途 |
|---|---|---|
| `VITE_MAPBOX_TOKEN` | 必填 | Mapbox 底圖，打包時寫入 |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | 要看動態圖層 | Supabase 專案與 anon key（只讀 RPC） |
| `VITE_STATISTICS_CDN_BASE` | 選填 | 改統計資料的讀取位置 |
| `VITE_GLOBAL_MARITIME_CDN_BASE` | 選填 | 改全球海事資料的讀取位置 |
| `VITE_IMAGERY_CDN_BASE` | 選填 | 氣象衛星／雷達影像改走 CDN |
| `VITE_EMBED_BASEMAP_URL` | 選填 | `/embed` 的 PMTiles 底圖位置 |
| `VITE_WASTE_MATCHED_TRAILS` | 選填 | 設 `0` 時，垃圾車路線只用 GPS |
| `VITE_STATISTICS_COMPARISONS_ENABLED` | 選填 | 開啟統計比較；正式部署在 `deploy-workers.yml` 設為 `false` |
| `PULSE_RESEARCH_GATEWAY_ORIGIN` / `VITE_RESEARCH_TEST_IDENTITY` | 本機 Agent 測試 | 指定 gateway、測試身分（只在 DEV 有效） |
| `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` / `S3_REGION` | 部署與腳本 | 上傳大型資產（S3 是正本，再同步到 R2） |

`SUPABASE_SERVICE_ROLE_KEY` 只給後端腳本用，**絕不可進 bundle**。

## 專案結構

```
mini-taiwan-pulse/
├── src/
│   ├── data/          圖層登記（layerManifest、layerParamsSpec）與 *Loader.ts（104 個）
│   ├── countries/     各國圖層，選到該國才載入
│   ├── territory/     地方輪廓與鄉鎮檔案
│   ├── hooks/ layers/ 圖層 hook 與掛載總表
│   ├── map/           Mapbox 容器、點擊與疊放順序、*CustomLayer.ts（22 個）
│   ├── three/         Three.js 場景（21 個 *Scene.ts）
│   ├── components/    側欄、時間軸、圖例、popup、監看模式（intel/monitor）
│   ├── i18n/          中英日文字
│   ├── chat/          站內 AI 助手（自備金鑰）
│   ├── research/      Agent 面板與地圖執行端
│   ├── card/ embed/   分析卡、嵌入版
│   ├── blog/          Pulse 筆記的產生器
│   ├── design-system/ 設計系統元件頁
│   └── state/ lib/ styles/   全站狀態、共用工具、設計變數
├── content/blog/      Pulse 筆記的文章
├── public/            按資料域分類的靜態資產
├── server/coral-private/   站主限定圖層的 API
├── deploy/            Cloudflare 部署設定
├── lab/ tools/        研究畫布、開發頁面
├── scripts/           抓取、預處理、部署、檢查
└── docs/
```

目錄規則以 [`CLAUDE.md`](../CLAUDE.md) 為準。

| 網址 | 內容 |
|---|---|
| `/` | 主站 |
| `/embed` | 可嵌入的輕量地圖，用 MapLibre，不吃 Mapbox 額度 → [`embeddable-map`](features/embeddable-map/README.md) |
| `/blog/` | Pulse 筆記 → [`blog`](features/blog/) |
| `/card/<slug>` | 分析卡：Agent 產草稿，使用者按發布，30 天後失效，可撤銷 |
| `/lab/`、`/tools/…` | 研究畫布、開發頁面 → [`tools/README.md`](../tools/README.md) |

| 文件 | 內容 |
|---|---|
| [`development-rules.md`](development-rules.md) | 完整開發規則 |
| [`design-system/`](design-system/README.md) | 介面與地圖圖層的視覺規格 |
| [`features/`](features/README.md) | 各功能的脈絡、交接與限制 |
| [`LESSONS.md`](LESSONS.md) | 踩過的坑與做法 |
| [`archive/`](archive/README.md) | 已完成或被取代的文件 |

## 資料怎麼進到網站

這個 repo 只讀資料並畫在地圖上，不收集資料。

| repo（未公開） | 負責什麼 |
|---|---|
| `data-collectors` | 持續收集即時資料 |
| `pulse-data` | 靜態資料的登記簿、更新、檢查與發布 |
| `gis-platform` | 資料庫（Supabase／PostGIS）與 research-gateway |
| `taipei-gis-analytics` | 研究、開放資料目錄與處理流程 |
| `mini-pulse-gis-mcp` | Agent 分析的 MCP server 與 skills |

資料格式要改時，**上游先改，這裡後改**，見 [`CLAUDE.md`](../CLAUDE.md)。

| 資料型態 | 走哪條路 |
|---|---|
| 會隨時間變動 | Supabase `public.*` RPC，前端不可直接讀 `live.*`；超過 1 秒或 1 萬列要先彙總 → [`supabase-optimization.md`](supabase-optimization.md) |
| 區域統計 | 一律讀 R2 上預先發布的檔案 → [`statistics-layer-guidelines.md`](statistics-layer-guidelines.md) |
| 不常變的大型圖資 | PMTiles／GeoJSON 放 R2；網址是契約，不可任意搬 |

新增圖層只寫一筆 `layerManifest.ts` 登記和一筆 `layerParamsSpec.ts` 規格，其他登記表會自動產生。請走 `/new-layer` 和 `layer-onboarding`，並遵守四項必備：透明度、圖例、popup、點選 → [`development-rules.md`](development-rules.md) §4、§4a。

動態圖層不可把 `currentTime` 放進 hook deps，一律訂閱 [`timeStore`](../src/state/timeStore.ts) → [`TIMELINE_ARCHITECTURE.md`](TIMELINE_ARCHITECTURE.md)。

### 誰看得到什麼

- **所有人**：一般圖層、統計、分享、嵌入。
- **登入的會員**：另可儲存地點與畫面 → [`member-area`](features/member-area/handoff.md)
- **站主**（`profiles.tier = 'owner'`）：上鎖的圖層與 Agent 面板，後端 RPC 會再檢查一次 → [`owner-gated-layers`](features/owner-gated-layers/README.md)

### 涵蓋範圍的例外

台灣圖層預設涵蓋全台，下面是例外：

- 廢棄物的表定清運動畫涵蓋 22 縣市，即時車輛 GPS 以高雄為主 → [`waste-collection`](features/waste-collection/README.md)
- 都市計畫的墓葬用地只有台北與新北
- 都市熱島不含澎湖
- 部分官方來源只保留最新資料，本專案的資料庫是**唯一的歷史紀錄**，例如地震回放

## 圖層規模

> 有自帶日期的列以該日期為準；其餘以 2026-12-31 為基準。圖層登記以 [`layerManifest.ts`](../src/data/layerManifest.ts) 為準，側欄主題以 [`layerCatalog.ts`](../src/components/sidebar/layerCatalog.ts) 的 `THEMES` 為準。

| 項目 | 數量 | 來源 |
|---|---:|---|
| manifest 登記的 layer key | 3938（資料路徑 A 239／B 244／C 76／D 3379；含 29 個延後載入的國家包 1843 key） | `LAYER_MANIFEST` |
| 側欄主題 | 684 個，分 6 大分類 | `THEMES` + `LAYER_MACRO_GROUPS` |
| 側欄圖層開關（不重複 key） | 3933 | `THEMES` 內的圖層 |
| 站主限定圖層 | 259 | `GATED_LAYERS` |
| Agent 倉庫可分析（L2） | 1925／3938（分批核對至倉庫 20261202T142051Z） | [`layer-status-summary.md`](features/general-analysis/layer-status-summary.md)（腳本產生） |

六大分類（主題數／圖層開關數）：基準 34／156、移動與城市 123／1231、公共生活 197／698、安全與治理 109／476、環境與資源 216／1274、情報 5／98。

資料路徑的意思：A 是整份 GeoJSON、B 是 PMTiles、C 是 RPC 或即時 API、D 是自行接線。

登記的數量比訪客看得到的多。統計比較在正式站關閉，站主限定圖層對訪客顯示鎖頭。

`npm run check:doc-numbers` 會核對圖層總數、可分析圖層數和 MCP 工具數，增減圖層時請一起更新本節。其餘數字由每週巡檢核對。

## 發版與部署

- **分支**：功能分支從 `develop` 開，PR 也送回 `develop`。`master` 只收發版合併與 `hotfix/*` → [`git-workflow.md`](git-workflow.md)
- **合併**：一律用 merge commit，不用 squash 或 rebase。合併前等 CI 綠燈 → [`ci.md`](ci.md)
- **更新紀錄**：使用者會感覺到的改動，在 [`CHANGELOG.md`](../CHANGELOG.md) 的 `## [Unreleased]` 加一行
- **版號**：以 `package.json` 為準（SemVer），步驟見 [`RELEASING.md`](RELEASING.md)
- **commit**：用 Conventional Commits；更新 `.claude/memory` 用 `memory:`

**合進 `master` 就會直接上線。** [`deploy-workers.yml`](../.github/workflows/deploy-workers.yml) 會打包並部署到 Cloudflare Worker。網頁走 Workers 靜態資產，圖層大檔走 R2，`/api/*` 轉到後端主機。路由、標頭與快取以 `deploy/cloudflare/src/worker.js` 為準 → [`deploy/cloudflare/README.md`](../deploy/cloudflare/README.md)

## 專案進度

| 想知道什麼 | 看哪裡 | 什麼時候更新 |
|---|---|---|
| 每一版改了什麼 | [`CHANGELOG.md`](../CHANGELOG.md)、[Releases](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) | 每次發版 |
| 對外的功能狀態 | [README「開發狀態」](../README.zh-TW.md#開發狀態)（英文版 `README.md` 要一起改） | 功能開放、結束測試或下架時 |
| 進行中與待決定的專案 | [`PROJECTS.md`](PROJECTS.md) | 每次發版與盤點 |
| 每週新增了什麼 | [`weekly/`](weekly/README.md) | 每週 |
| 圖層與資料健康度 | [`audit/weekly/`](audit/weekly/README.md) | 每週巡檢 |

## Agent 分析（MCP）

站主可以用本機的 Claude Code 或 Codex 問地理問題。Agent 會移動鏡頭、開圖層，並把結果畫在開著的地圖分頁上。計算在本機做，瀏覽器只負責呈現。這和站內的 [AI 助手](features/byok-chat/README.md)是兩條不同的路線。

```
本機 Claude Code／Codex
   → pulse-research MCP（本機，含 DuckDB 分析倉庫）
   → research-gateway（後端主機）
   → 已登入的瀏覽器分頁 → 地圖
```

預設 `PULSE_TOOLSET=core` 共 24 個工具，分成地圖控制、找資料、分析計算、呈現和發布五類。分析卡只能由使用者在畫面上按發布。

第一次連線：

1. 用站主帳號登入正式站，在 Agent 面板產生 token（30 天有效，可撤銷）。
2. 複製 token，到 `mini-pulse-gis-mcp` 目錄執行 `pbpaste | npm run token:save`。
3. 讓地圖分頁開著。Agent 第一次動地圖時會自動接上；有多個分頁時，會請你選一個。
4. MCP 更新後，在 Claude Code 用 `/mcp` 重新連線。

| 文件 | 內容 |
|---|---|
| [`general-analysis/README.md`](features/general-analysis/README.md) | 入口與架構 |
| [`general-analysis/STATUS.md`](features/general-analysis/STATUS.md) | 現況 |
| [`general-analysis/PROD-HOME.md`](features/general-analysis/PROD-HOME.md) | 本機正式環境 |
| [`PLAN-prod-connect-20261003.md`](features/general-analysis/PLAN-prod-connect-20261003.md) | 連線與配對 |
| [`viz-library`](features/viz-library/README.md) | 結果的呈現樣式 |
