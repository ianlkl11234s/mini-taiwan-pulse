# owner-gated-layers（私人圖層鎖定）

> **Slug**：`owner-gated-layers`
> **狀態**：上線（2026-11-06 名單與呈現統一，見「現況」）
> **Owner**：migu
> **上線日期**：2026-07-07
> **相關 PR**：前端 #60（Phase 1+2）· #62（lock_type）；gis-platform #28（275/276/277）· #30（278/279）
> **依賴 migration**：275（RPC owner 檢查 + REVOKE anon）· 276（分層 tier + 治理表 + admin RPC + `get_layer_gates`）· 277（gated RPC STABLE→VOLATILE 修 read-only tx）· 278（lock_type 分型）· 279（電廠 public schema 洩漏修補）；profiles.tier 讀取靠 migration 270 的 `profiles_select_own` RLS

## 一句話說明

把一批敏感私有資料圖層鎖起來：只有登入且 `profiles.tier='owner'` 的帳號能開啟；
其他訪客照常看到圖層名稱但顯示鎖頭、無法 toggle、資料也不會下載。

## 現況（2026-11-06 統一）

### 名單：一份

- **唯一來源＝manifest `topics` 的 `"OWNER_ONLY"` 標記**（`src/data/layerManifest.ts`）。
  `layerCatalog.ts` 的 `GATED_LAYERS` 由它派生（名稱、型別不變，urlState／embedWhitelist／layerGates／搜尋等消費端照舊）。
- 釘死清單測試 `src/data/__tests__/ownerOnlyRegistry.test.ts`：manifest 標記與 `GATED_LAYERS` 都必須等於表內的 key（2026-11-06 古地圖改公開，59→58；之後陸續加入，完整清單以該測試為準）；
  少一個標記（＝私人圖層對外開放）或多一個都會紅。新增站主限定圖層時三處一起改：manifest topics、該測試、gis-platform `public.gated_layers`。
  **改回公開**同樣三處反向：拿掉 `OWNER_ONLY`、測試移除 key、gated_layers 刪列（只改前端的話，`get_layer_gates()` 回來的 full 列仍會把非站主鎖住）；hook 若 `registerOwnerGateReset` 一併拿掉。前例：古地圖（見下表）。
- DB `public.gated_layers`：mig 276（34 列）＋494（electionEvents2026；**2026-11-30 改公開**，mig 572 刪列，套用前正式站仍對非站主上鎖）＋499（gbPollutionInventoryEngland）＋512（ieCoillteRecreation、ieCoillteForestRoads，愛爾蘭 Coillte 條款不得轉供；2026-11-08 已套用＋匯入）＋**500**（補前端獨有的 22 個 key 與 allenCoralAtlas，共 23 列，`rpc_name` NULL、`required_tier='owner'`、`lock_type='full'`）。
  另 **555**（2026-11-16）：`fire119Live`（`get_fire119_live`）、`pbsRoadEventsLive`（`get_pbs_road_events_live`）兩列，即時 119 案件與警廣即時路況；前端 hook 每分鐘重抓、撤權時 `registerOwnerGateReset` 清快取並移除 source。
  DB 另有 `info_medical_ltc`（member tier，mig 281）不屬站主限定，不在前端名單。
- 舊的 manifest 第三套名單（`OWNER_ONLY` 標記執行時沒人讀）與 `OWNER_ONLY_THEME_TITLES` 已併入／移除。

### 呈現：一種（spec §5.5）

非站主一律看到**反灰＋鎖頭**，點了走 `App.tsx` `handleGatedIntercept`（未登入導 Google 登入；已登入非站主顯示「私人圖層，僅擁有者可檢視」）。不可整個隱藏。

| 位置 | 2026-11-06 前 | 現在 |
|---|---|---|
| 圖層面板列（含 jpWater、土壤液化、BSS、allenCoralAtlas 等私人 Range API 層） | 鎖頭 | 鎖頭（不變） |
| 主題「歷史底圖」（古地圖） | 非站主整個主題隱藏 | **2026-11-06 改為公開**：不在名單、所有人可開、地名提示卡所有人都會出現；DB 列待 gis-platform migration 刪除（mig 500 補進的那一列），刪之前正式站仍依 DB 對非站主上鎖 |
| 2026 選舉活動（electionEvents2026） | 站主限定（RPC → 2026-11-29 #1277 改 owner-data 私人檔） | **2026-11-30 改為公開**（站主決定）：拿掉 `OWNER_ONLY`、釘死清單移除、hook 拿掉 `registerOwnerGateReset`；資料改讀公開 lock 資產 `geo/election_events_2026_20261128.geojson`（私人檔內容拿掉 `source_count`、`first_seen_at`），owner-data 白名單兩份刪列；DB 列由 gis-platform mig 572 刪除 |
| 模擬面板（busCrowdingSim、bridgeResilienceTwinCity） | 非站主濾掉 | 列出鎖頭列（`resolveLayerPanel` 不再分站主） |
| 面板搜尋（圖層、資料來源） | 上鎖層不出結果 | 照常列出並帶鎖頭（`searchLayers(…, { excludeLocked: false })`）；Agent 工具 `catalogTools` 仍用預設 fail-closed |
| facOffshore／osmPowerPlantsStatic／powerPlants | 無介面 | 不變：沒有 LayerDef，只擋程式化開啟 |

`lockedKeys`（`App.tsx`）＝ tier＋`get_layer_gates()` 解析 ∪ RELEASE_HOLD ∪ 各私人 Range API 探測結果。
私人 API 探測（jpWater、土壤液化、BSS、橋梁韌性、公車擁擠、allenCoralAtlas）負責資料能不能讀，名單負責介面上不上鎖，兩者都要過。

**不屬站主權限、維持原樣**：`RELEASE_HOLD_LAYERS`（授權未驗證，連站主都鎖）、`IS_PRODUCTION`／`localResearchGroup`（開發中，只在本機 DEV 顯示；4 個 Glow 層同時在名單內）、統計比較 build flag。

### 撤權清除（登出／失去權限，review F088）

`App.tsx` 以 `lockedKeys` 為唯一訊號，邏輯集中在 `src/lib/ownerGateRevoke.ts`：

1. **關層**：已上鎖但仍開著的 key 一律經 `handleBulkSetVisibility(keys, false)` 關掉（popup、展開面板一併清；URL 與場景由 visibility 派生，不會再帶）。
2. **清快取**：這次「有→無」權限的 key（`newlyLockedKeys`）交給 `runOwnerGateResets`，各模組用 `registerOwnerGateReset(keys, reset)` 註冊：
   gbEa、畜牧、石化（只清 owner-gated 那份，加油站不動）、`energyLoader` 的 owner-gated `cachedOnce`（電廠 L1–L6、OSM 電網、化石設施、機組出力）與 `useEnergyPoiLayer` 暫存。
   module cache 都帶 generation：撤權前發出、撤權後才回來的請求不寫回。
3. **清 Mapbox**：`MapView` 註冊的清除把 registry 中被撤權的 GeoJSON overlay source `setData(空)`；
   source／layer 殼保留（`addAllOverlays` 建立、feed 靠 `getSource` 找它，直接移除會讓重新授權後開層空白或破壞 z-order），layer 由 visible=false 隱藏。
   私人 Range API 六組（Allen、日本水資源、土壤液化、BSS、橋梁韌性、公車擁擠）原本就由各自 host 在 `!access.allowed` 時 `removeSource` 並清快取，沿用不重做。

新增站主限定圖層若有 module cache 或自建 source，記得 `registerOwnerGateReset`。

### owner-data 家族（2026-11-08 起，站主限定靜態資料的標準存法）

使用者 2026-11-08 拍板：站主限定的**靜態或整批替換**資料不再用 Supabase owner-only RPC，改成私人檔＋coral-private sidecar；
只有要伺服器端依時間視窗查詢的即時資料（電廠出力等）留在 RPC。計畫與批次：`.gis-agent-system/projects/2026-10-zeabur-migration/owner-only-storage-plan.md`。

- 路徑 `/api/private-research/owner-data/<key>`；白名單 `server/coral-private/owner-data-assets.mjs`（key、filename、size、sha256），前端鏡像 `src/data/ownerDataAssets.ts` 只放 filename 與 size、不放 sha256（會進開站下載；`src/lib/__tests__/ownerData.test.ts` 逐一比對）。
- 儲存：私有 S3 `migu-private-research-ap-southeast-2/private-research/owner-data/<sha256>/<filename>`（內容定址，舊版並存＝回滾只要改回舊常數）；正本另放 `migu-gis-data-collector/supabase-export/owner-data/<sha256>/<filename>`（ADR-0026），底層表另有 `supabase-export/<schema>.<table>/full-YYYYMMDD.csv.gz`。
- sidecar **不暖機**：第一次請求某檔才對 S3 做 HeadObject 驗大小與 ChecksumSHA256；其他家族暖機失敗不影響它。
- **按需讀取（2026-11-17 起，所有私有家族共用）**：sidecar 不再把整檔載進記憶體，每個 Range 請求只向 S3 讀那一段。完整性在第一次用到某檔時驗一次：大小要符合，S3 存的整檔 ChecksumSHA256 要等於白名單 sha256；沒有整檔 checksum（例如 multipart 上傳）時改成串流算一次 sha256，記憶體用量固定。之後每次讀取都帶 If-Match。全程序共用一個 LRU 快取，上限 64 MiB（`PRIVATE_RESEARCH_CACHE_MAX_BYTES`）。2 MiB 以下的檔整檔快取，並在本機再驗一次 sha256；其他 2 MiB 以下的 range 也進同一個快取；更大的 range 直接串流，不留在快取裡（單筆上限用 `PRIVATE_RESEARCH_CACHE_MAX_ENTRY_BYTES` 調整）。新增私有檔只要加白名單列，不用改 sidecar。
- 路由：Caddy（pulse-host `Caddyfile`）、`nginx.conf`、`vite.config.ts` 都用前綴式 `owner-data/[a-z0-9-]+`，**之後加檔不用再改路由**；未知 key 由 sidecar 回 404。
- 前端：`fetchOwnerJson(asset, taskId, label)`（`src/lib/ownerData.ts`）帶站主 token、分段 Range、註冊 loadingRegistry；非 401／403 的失敗寫進 `ownerDataStatus`，圖例用它顯示「讀取失敗（原因）」。loader 只把 `supabase.rpc` 換成它，回傳形狀不變。
- 新增一支檔：匯出（RPC 函式本體 SELECT，形狀與 RPC 相同）→ `owner-data.local/` 寫檔與 `local_validation.json` → 兩份 assets 常數加一列 → `node scripts/deploy/upload-owner-data-private.mjs <repo>/owner-data.local`（set -a 載入 .env）→ PR → 主機重建 coral-private → 前端發版後才撤舊 RPC。
- 目前收錄：`livestock-farms`（13,087 筆）、`livestock-slaughterhouses`（185 筆），2026-11-08 第 1 批。舊 RPC `get_livestock_*` 待前端發布到 master 後撤除。
- 第 2 批（2026-11-08，能源與石化，12 支 JSON）：`fossil-fuel-layers`（石化 9 層 1,520 列；匯出時**剔除** `gas_station_*` 5 層，加油站仍是公開 `get_gas_station_layers`）、`fossil-fuel-infrastructure`（9）、`osm-substations`（785）、`osm-power-lines`（2,305）、`osm-power-towers`（26,589）、`osm-power-plants-static`（513）、`fac-primary`（209）、`fac-offshore`（8）、`fac-planned`（35）、`fac-historical`（15）、`fac-secondary`（341）、`fac-osm-supplement`（1,215）。Glow 實驗層共用同一 loader 自動跟著改。
  - `facPrimary` 拆分：點位讀 `fac-primary`，`has_realtime` 仍由即時 RPC `get_ssot_realtime_facility_output` 標記。
  - **保留 RPC**：`powerGenerationUnit`（`get_ssot_facility_output_24h`）、電廠 popup（`get_power_plant_output_24h`、`get_ssot_facility_units`、`get_ssot_facility_provenance`）、隱藏層 `powerPlants`（`get_ssot_power_plants_with_output`）。
  - 匯出：函式本體 SELECT 外包 `AS t(<RETURNS TABLE 欄位名>)`，否則 `ST_X(...)`、`CASE` 等無別名欄位名會跑掉；驗收逐支比對欄位集合與筆數。
  - 圖例「讀取失敗」提示只接了畜牧；能源／石化讀取失敗仍只寫 console（與舊 RPC 相同）。
- 南韓首爾用途地域（2026-11-14）：`kr-seoul-zoning`＝`kr_seoul_zoning.pmtiles`（向量圖磚，`application/vnd.pmtiles`）。KR 規格 `ownerAsset` 標記後，`useKrDataLayer` 改掛 `PRIVATE_CORAL_PMTILES_SOURCE_TYPE`；存取判斷 `src/hooks/useOwnerPmtilesAccess.ts`（`?access=1` 探測、401／403／404 靜默、撤權移除 layer 與 source），沒驗證就不掛 source、不退回公開 `./world/`。
  - 舊 RPC 12 支待前端發布到 master、站主驗收後撤除（gis-platform PENDING migration）。
- 越南 WDPCA 保護區（2026-11-17）：`vn-wdpca-raster`＝`vn_wdpca_raster.pmtiles`（PNG raster 圖磚 z5–12，WDPCA 條款禁再散布與可下載地圖，站主 W6-1 選 A＋B）。`VnWdpcaHost` 以 `useOwnerPmtilesSource` 取私人來源後交給 `useVnRasterLayer`（raster＋`private`），沒驗證就不掛 source、不退回公開 `./world/`。
  - 待辦：`upload-owner-data-private.mjs` 上傳、主機重建 coral-private、gis-platform `public.gated_layers` 補 `vnWdpca`（migration 須拍板）。
- 設施研究 M（2026-11-24，四層）：`study-m-sites`、`study-m-ranges`、`study-m-parcels`、`study-m-past` 四支 GeoJSON（頂層另帶 `meta.legend`），對應圖層 `siteStudyM`、`siteStudyMRanges`、`siteStudyMParcels`、`siteStudyMPast`，四層共用同一份 loader／hook／host／圖例／popup（`src/data/siteStudyMLoader.ts`、`src/hooks/useSiteStudyMLayer.ts`，資料檔對照在 `siteStudyMTypes.ts`）。類別名稱、顏色、筆數與 popup 文字全部讀檔案，程式不寫類別值；換資料只要重新匯出、上傳並更新兩份 assets 常數的 size／sha256，不用改圖例或 popup。
  - 待辦：`upload-owner-data-private.mjs` 上傳四支、主機重建 coral-private、gis-platform `public.gated_layers` 補四個 key（migration 須拍板；未補前前端仍以靜態名單鎖定）、pulse-data `_display_only.yaml` 登記四個 key。
- 澳門國家包（2026-12-27，整國 63 層站主限定）：`mo-*` 共 64 支向量／raster PMTiles（地形兩支；`src/countries/mo/`）。作法＝`usePhDataLayer` 多一個 `privateSource` 參數，Host 用 `useOwnerPmtilesSource` 取私人來源、`useOwnerRevokeCleanup` 撤權移除，沒驗證就不掛 source。國家本身 `ownerOnly`。
  - 2026-12-28：64 支已上傳私有 bucket（讀回相符、匿名 403）；pulse-data 登記另開 PR。待辦：gis-platform mig 600（#306）合併與套用；發版後 `publish-coral-private` 建新映像、主機更新 coral-private（映像只從 master 建，發版前站主也讀不到）。
- 香港國家包（2026-12-28，整國 98 層站主限定）：`hk-*` 共 99 支向量／raster PMTiles（約 173 MB，地形兩支；`src/countries/hk/`）。作法與澳門相同（`usePhDataLayer` 的 `privateSource`、`useOwnerPmtilesSource`、`useOwnerRevokeCleanup`），國家本身 `ownerOnly`，未改共用程式。
  - 待辦：`upload-owner-data-private.mjs` 上傳、pulse-data 登記（`countries.json` 與 `_display_only.yaml`）、gis-platform `public.gated_layers` 補 98 個 key（migration 須拍板）、發版後重建 coral-private 並用站主帳號實測。

### 已知限制

- 私人 Range API（`server/coral-private/*`）仍認寫死的站主 `OWNER_ID`，不讀 `profiles.tier`；把某層在後台降到 insider 只會解開介面，資料端仍只給站主。
- 分享網址：`urlState.parseLayers` 在解析階段就丟掉所有 `GATED_LAYERS`（測試 `urlState.test.ts`「🔒 gated 圖層一律 drop」釘住），所以站主收到含私人圖層的分享網址也不會還原。這是設計上的丟棄，不是 tier 載入時序問題；要改需使用者拍板。

## 機制摘要（Phase 1，2026-07-07 原始設計）

三層防護：

1. **前端 SSOT 旗標**：`src/components/sidebar/layerCatalog.ts` 的 `GATED_LAYERS`（Set）為單一真實來源（2026-11-06 起改由 manifest 派生，見上），
   LayerDef 另加 `gated?: boolean` 型別欄位。桌機 `IconRailSidebar` 與手機 `LayerSidebar` 兩邊
   都依 `GATED_LAYERS.has(key) && !isOwner` 顯示鎖頭（inline SVG，非 emoji）+ 降透明度 + title 提示。
2. **前端 toggle gate**：`App.tsx` 的 `handleGatedIntercept` 攔截所有「開啟」意圖
   （`handleToggleVisibility` / `handleLayerClick` / 手機 inline onLayerClick / `handleBulkSetVisibility`）——
   非 owner 點鎖層：未登入→導 Google 登入（`signInWithGoogle`）；已登入非 owner→顯示「私人圖層，僅擁有者可檢視」提示。
   因所有 loader 都「visible 才 fetch」，toggle 擋住 → 資料永不下載（避免 403 洗版）。
3. **後端 owner 檢查（migration 275）**：對應 RPC 加 owner 檢查 + REVOKE anon（另一 agent 負責）。

owner 判定：`src/lib/auth.ts` 的 `useMemberGate()` 登入後 `select tier from profiles where id = auth.uid()`；
tier 載入為非同步，載入完成前 `isOwner=false`（先顯示鎖），完成後才解鎖。

Phase 1 的 key 分組（電力、石化、畜牧與 3 個無介面層）與後來加入的日本水資源、BSS、橋梁韌性、公車擁擠、選舉活動、土壤液化、
英格蘭污染排放、allenCoralAtlas（古地圖 2026-11-05 加入、2026-11-06 改公開移出），完整清單看 `ownerOnlyRegistry.test.ts`。

**明確排除（保持公開，不鎖）**：`waterCanals`（灌排渠道）、`powerPoles`（電桿 2.96M）、
加油站 5 層（gasStationCpc/Fpcc/Taisugar/Other/Canonical）與加油站覆蓋分析。

## 資料路徑變更

| 圖層群 | 原路徑 | 新路徑 |
|---|---|---|
| 畜牧飼養場 / 屠宰場 | 靜態 `./agriculture/*.geojson` | owner-only RPC `get_livestock_farms` / `get_livestock_slaughterhouses`（dynamicData + setData）→ **2026-11-08 起** owner-data 私人檔 `livestock-farms`／`livestock-slaughterhouses`（同形狀） |
| 石化 9 層 | staticRpc CDN `get_fossil_fuel_layers` | 直連 `supabase.rpc("get_fossil_fuel_layers")` → **2026-11-08 起** owner-data `fossil-fuel-layers`（剔除加油站列） |
| 加油站 5 層（公開） | staticRpc `get_fossil_fuel_layers`（共用） | 拆出走公開 `staticRpc("get_gas_station_layers")` |
| 電網 4 + 電廠 5 + fossil infra + offshore + osm static | staticRpc CDN | 直連 `supabase.rpc(...)` → **2026-11-08 起** owner-data 私人檔（`facPrimary` 的即時標記仍走 RPC） |

## 關鍵檔案

- Auth：`src/lib/auth.ts`（`useMemberGate`）
- Catalog SSOT：`src/components/sidebar/layerCatalog.ts`（`GATED_LAYERS`、`isLayerLockedFor`）
- Sidebar：`src/components/IconRailSidebar.tsx`、`src/components/LayerSidebar.tsx`（鎖頭 UI）
- Toggle gate：`src/App.tsx`（`handleGatedIntercept` + 提示 toast）
- Loaders：`src/data/fossilFuelLoader.ts`（拆兩路）、`src/data/energyLoader.ts`、`src/data/livestockLoader.ts`（新）
- Hooks：`src/hooks/useFossilFuelLayers.ts`、`src/hooks/useLivestockLayers.ts`（新）
- Overlay：`src/map/overlayRegistry.ts`（畜牧 8 config 加 `dynamicData: true`）
- Deploy：`scripts/deploy/upload-deploy-assets.sh`、`scripts/deploy/pull-deploy-assets.sh`、`scripts/export/export-static-rpc-snapshots.sh`

## livestock RPC 契約（前端依賴的 properties）

- `get_livestock_farms` → GeoJSON FeatureCollection（Point）：`證號 / 場名 / 縣市 / 主畜種 / 總隻數 / 種類明細 / 段 / 地號 / 定位來源 / 精度`
  - paint/filter 實際依賴：`主畜種`（分 7 畜種）、`總隻數`（size/color ramp）、`種類明細`（品項高亮）、`精度`（低精度淡化）
- `get_livestock_slaughterhouses` → GeoJSON FeatureCollection（Point）：`場名 / 種類 / 來源 / 地址 / geocode_type`
  - paint 實際依賴：`種類`（首字分家畜/家禽）

## 風險

- ⚠️ **`get_fossil_fuel_layers` 一 RPC 餵兩類**：公開加油站 + 私有石化。migration 若對它 blanket REVOKE anon 會連加油站也斷。
  已依 coordinator 契約拆出公開 `get_gas_station_layers`，前端加油站改走它；`get_fossil_fuel_layers` 可安全鎖。
- tier 讀取失敗（RLS/網路）→ isOwner 保持 false（fail-safe 上鎖，不會誤放行）。

## Phase 2 — 分層治理系統（migration 276 + 站內後台）

把 Phase 1 的「單人 owner 硬鎖」升級成可治理的分層存取 + owner-only 後台。

### 分層 tier 模型（有序 4 級）

| tier | rank | 意義 |
|---|---|---|
| `free` | 0 | 一般訪客 / 未升級會員 |
| `member` | 1 | 登入會員（保留給未來一般付費層） |
| `insider` | 2 | 受信任、可看敏感圖層的授權帳號 |
| `owner` | 3 | 全權 + 後台唯一管理者 |

授權判斷一律 `tier_rank(使用者tier) >= tier_rank(圖層required_tier)`。`insider` 只是「能看鎖定圖層」，**不能進後台**（後台仍限 `is_owner()`）。

### 動態 gating 機制（取代寫死的 GATED_LAYERS Set）

- 公開 RPC `get_layer_gates()`（anon 可呼叫，只回 `layer_key / required_tier / enabled`，**不含任何地理資料**）為圖層鎖定的權威來源。
- 前端 `src/lib/layerGates.ts`：
  - `loadLayerGates()` — App 啟動拉一次，存 module-level cache；admin 改動後 refetch。
  - `useLayerGates()` — `useSyncExternalStore` 訂閱，載入 / refetch 後自動 re-render。
  - `isLayerLocked(key, tier, gates)` — 純函式解析；`tierRank()` 做 4 級對應。
  - `isAccessDenied(err)` — 辨識 403 / code 42501，供 loader 靜默處理。
- **fail-safe（絕不因 RPC 失敗而解鎖）**：`get_layer_gates()` 失敗 / 尚未回來時 `gatesCache=null`，一律 fallback 回靜態 `GATED_LAYERS` Set（保持鎖定，需 owner 才解鎖）；載入成功後動態清單為權威（owner 若把某層設 `enabled=false` 或降到 `insider`，地圖鎖頭即時跟隨）。
- `App.tsx` 從動態清單 + 當前使用者 tier 算出 `lockedKeys: Set`，取代兩個 sidebar 原本 inline 的 `!isOwner && GATED_LAYERS.has(key)`（sidebar prop 由 `isOwner` 改為 `lockedKeys`）；`handleGatedIntercept` / `handleBulkSetVisibility` 亦改讀 `lockedKeys`。
- `useMemberGate()` 擴充回傳 `tier`（字串），供分層判斷；`isOwner` 保留為 `tier==='owner'` 捷徑。

### 站內治理後台（owner-only）

- 入口：`UserAvatar` 下拉新增「🛡 資料治理」項，**僅 `isOwner` 才渲染**（非 owner 完全看不到）。
- `src/components/admin/AdminPanel.tsx` — 站內 modal（跟隨 design token，無新路由 / 無新套件），四分頁：
  1. **會員管理** — `admin_list_members`，每列 tier `<select>`（4 選項）→ `admin_set_member_tier`；自己那列禁改（呼應 DB 端防呆），改動後 refetch。
  2. **稽核記錄** — `admin_list_audit`（預設 limit 200），granted=false 紅底；「只看被拒」toggle 切 `p_only_denied`。**匿名限制**（頂部灰字說明）：anon 打鎖定 RPC 在 API gateway / ACL 層就被擋、函式未執行 → **不進 audit_log**；本表只涵蓋「已登入且函式有跑到」的存取（owner 正常使用 + 登入者越權嘗試），真正的匿名掃描記錄需看 Supabase 平台 logs。
  3. **圖層鎖定** — `admin_list_gated_layers` 依 category 分組，每列 required_tier `<select>` + enabled checkbox → `admin_set_layer_gate`，改動後 `loadLayerGates()` refetch 讓地圖鎖頭即時更新；`is_stale` 紅點。
  4. **資料新鮮度** — 唯讀顯示各 dataset 的 source_date / next_refresh / refresh_cadence / row_count / is_stale（過期紅標）；編輯（`admin_upsert_freshness`）留待未來。
- `src/lib/adminApi.ts` — admin RPC 型別化薄封裝。

### 錯誤處理（§6.4）

鎖定 RPC 對非授權者回 403 / code 42501。gated loader 的 hook catch 以 `isAccessDenied()` 辨識並靜默（不噴 console、不重試）；正常路徑仍由前端 gate 擋在 fetch 之前（Phase 1 行為不變）。專案所有 gated loader 一律 `console.warn` + 無 retry（Supabase resilientFetch 只 retry 5xx/429，不 retry 403）。

### Phase 2 關鍵檔案

- `src/lib/layerGates.ts`（新）、`src/lib/adminApi.ts`（新）、`src/components/admin/AdminPanel.tsx`（新）
- `src/lib/auth.ts`（`useMemberGate` 加回傳 `tier`）
- `src/components/auth/UserAvatar.tsx`（加 owner-only 後台入口）
- `src/App.tsx`（`lockedKeys` 動態計算 + 接線 + 掛 AdminPanel）
- `src/components/IconRailSidebar.tsx` / `LayerSidebar.tsx`（prop `isOwner` → `lockedKeys`）
- `src/hooks/useLivestockLayers.ts` / `useFossilFuelLayers.ts`（access-denied 靜默）

## Phase 3 — 鎖型分型（UI 鎖 vs 乾淨鎖，migration 278）

`gated_layers` 加 `lock_type`（`'ui'` | `'full'`），區分兩種鎖的**目的與強度**：

| lock_type | DB 端 | 前端行為 | 用途 |
|---|---|---|---|
| `full`（乾淨鎖，預設）| REVOKE anon，資料真鎖 | 鎖頭；非授權完全拿不到 | 機密資料（現有 34 圖層全是這種）|
| `ui`（UI 鎖）| **不** REVOKE，資料公開 | 未登入顯示鎖頭引導登入，登入即可開 | 非機密、想引導註冊的圖層 |

**關鍵安全取捨**：`lock_type` 是純宣告欄位，**後台改它不會自動改任何 DB grant**。理由：若切成 `ui` 就自動 GRANT anon，會有「誤觸把機密公開」的風險。所以真正要上線一個 `ui` 圖層，除了後台設 `lock_type='ui'`，還必須另跑 migration GRANT anon。寧可「切了 ui 但資料仍被 DB 擋」的錯配，也不誤洩。

⚠️ **anon key 是公開的**：任何人打開網站就能從前端 bundle 取得 anon key。所以「UI 鎖」（不 REVOKE）等於資料對所有人公開——機密資料**只能**用乾淨鎖（`full` + DB REVOKE），這是本系統的根本前提。

`isLayerLocked(key, tier, gates)`（`src/lib/layerGates.ts`）依 lock_type 分支：`full` 依 tier rank（現狀）；`ui` 未登入一律鎖（引導登入）、登入且 tier 足夠即開。後台「圖層鎖定」分頁每列可切 lock_type。

## 安全模型與審計

### 三道防線
1. **DB GRANT/RLS（唯一真防線）** — 機密表 REVOKE anon + 鎖定 RPC 改 SECURITY DEFINER + `enforce_layer_access` owner 守門。就算拿到公開 anon key 也擋在門外。
2. **前端 gating** — 鎖頭 UI + toggle gate，防一般使用者、引導登入。**不是安全邊界**（DevTools 可繞），只是體驗層。
3. **CDN 斷源 + gitignore** — 靜態機密檔不進 CDN 供應、不進 git。

### 稽核涵蓋範圍
- `access_audit_log` 記「已登入且函式有執行到」的存取（owner 正常使用 granted=true；登入者越權嘗試 granted=false 另寫 Postgres server log，因 RAISE 會 rollback 表 INSERT）。
- **匿名掃描記不到本表**（ACL 在函式執行前就擋 → 不進 audit）；需看 Supabase 平台 API logs。

### 安全審計紀錄（2026-07-07）
上線後做過一次全面洩漏掃描（DB 繞道 / PostgREST exposed schema / GitHub git 歷史 / 前端 bundle / CDN），結論：

- ✅ **守住**：畜牧 / 石化油氣 / 電網 / PostgREST schema 繞道（`agriculture`/`energy`/`realtime` 未 expose）/ git 歷史（無機密資料檔或 service key 進過歷史，`.env` 未 track）/ CDN 靜態機密檔 404 / profiles 防提權（authenticated 不能自改 tier）。
- 🔴 **發現並修補（migration 279）**：`public` schema 有 4 個電廠 table/view（`all_power_plants_v` 全台電廠 SSOT 鏡像、`power_plants`、`nuclear_plants`、`ipp_thermal_plants`）migration 275 漏了 REVOKE，anon 用公開 key 直打 `/rest/v1/` 可讀，繞過所有 owner-gated 電廠圖層。已 REVOKE + DROP anon policy；前端 `powerPlants`（用 `all_power_plants_v` 的已下架圖層）補進 GATED_LAYERS。
- ⚙️ **確認維持公開（開放資料）**：離島電廠 `island_power_grid`、OSM 太陽能/風機、政府離岸風電潛力場址——皆為 OSM/政府開放資料且有公開圖層在用，經 owner 確認維持公開。

**教訓**：鎖 schema-level（未 expose 的 schema）很安全，但散在 `public` schema 的同主題 table/view 容易漏。新增機密資料時，凡放 `public` schema 的一律確認 anon grant + RLS policy 都收斂。

## 相關 backlog / changelog / ADR

看 [backlog.md](../../archive/2026-11-09/features/owner-gated-layers/backlog.md)、[changelog.md](./changelog.md)。上游 handoff：taipei-gis-analytics/docs/handoff/owner-gated-layers.md（migration 275 由 DB agent 維護）。
