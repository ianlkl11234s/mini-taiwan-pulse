最後更新：2026-10-31（新增 §3.8 全國視角可見性；G-2 熱區預設色改依主題）

# Mini Taiwan Pulse — 地圖圖層視覺規格

> 本檔是 [`spec.md`](./spec.md) §13 的完整版：**地圖上**的點、線、面、3D、熱區、網格、影像、文字標籤與圖例該用什麼數值。UI chrome（面板、按鈕、popup）仍以 `spec.md` 為準。資料夾入口：[`README.md`](./README.md)；每輪決定：[`CHANGELOG.md`](./CHANGELOG.md)。
>
> - **資料表**：[`layer-style-inventory.json`](./layer-style-inventory.json)（803 個圖層逐一列出，重跑 `npm run design:audit-layers` 產生）。本檔只放分佈、離群與規則，不逐層抄。
> - **數值來源（改值只改程式）**：`src/map/mapStyleScale.ts`（拍板數值常數）、`src/map/pointTiers.ts`（點分階）、`src/map/pointSpec.ts`（registry 點圖層集中套用）、`src/components/legend/legendKit.tsx`（圖例元件）。
> - **視覺參考**：活的元件頁 `tools/design-system.html`（`src/design-system/`，`npm run dev` 後開 `/tools/design-system.html`）「地圖圖層」區塊；靜態快照 [`reference.html`](./reference.html)；拍板用的比較頁 [`map-layer-picks.html`](./map-layer-picks.html)（真實底圖 1:1，現況 vs 提案，暗／淡並排）。
> - **狀態**：§2 是 R1 前（2026-09-28）的盤點基準，開頭另列 R2 後的目前值；§3、§4 **已於 2026-09-28 逐項拍板**（結果見 §7）。**已套用**：R1（統計面、缺值／遮蔽、地圖中文字型、圖例元件與標題）、R2（點圖層：registry 192＋hook 122 層）、R3a／R3b（線面、網格、影像、文字、擠出）、R4（圖例色）、R5（密集點熱區與密度透明度，2026-10-03）、R7（熱區／網格色盤可選，2026-10-03）。**未套用**：R6 Three.js。§3 各條有標套用狀態。逐層調整時照 §6 工作流。
> - 分析結果（Agent 畫在地圖上的結果）的視覺規格已定案於 [`features/viz-library/DECISIONS.md`](../features/viz-library/DECISIONS.md)，本檔只引用，不重寫。統計圖層配色另見 [`statistics-layer-guidelines.md`](../statistics-layer-guidelines.md) §4。

## 目錄

1. [怎麼用這份文件](#1-怎麼用這份文件)
2. [現況總覽](#2-現況總覽)
3. [規格（拍板版）](#3-規格2026-09-28-拍板)
   - [3.8 全國視角可見性（V-1～V-7）](#38-全國視角可見性2026-10-31)
   - [3.9 圖層色對底圖的對比（C-1～C-5）](#39-圖層色對底圖的對比2026-11-10)
   - [3.10 統計呈現方式：比例圓、點密度（K-6）](#310-統計呈現方式比例圓點密度k-62026-11-11)
   - [3.11 左右比較（K-7）](#311-左右比較k-72026-11-11)
4. [圖例規格](#4-圖例legend規格)
5. [組合範例](#5-組合範例)
6. [調整工作流](#6-調整工作流)
7. [拍板結果](#7-拍板結果2026-09-28)
8. [盤點方法與限制](#8-盤點方法與限制)

---

## 1. 怎麼用這份文件

### 1.1 調整一個圖層前先看的欄位

在 `layer-style-inventory.json` 的 `layers.<key>` 查：

| 欄位 | 看什麼 |
|---|---|
| `resolution` | 數值從哪來：`runtime`（`OVERLAY_REGISTRY`，已求值）／`shared-renderer`（統計共用 renderer）／`static-scan`（hook 字面值，**hook 層級，可能是兄弟圖層的值**）／`unresolved`（Three.js 或找不到，只有原因與檔案） |
| `evidence` | 要改的檔（只記檔名不記行號，避免無關改動造成行號位移讓 CI 比對失敗；在檔內用 layer key 或圖例 id 搜尋） |
| `sublayers[]` | 每個子圖層的 `type`、`role`（`main` 資料本體／`decoration` 光暈、漣漪、點擊熱區）、`values`（z10／z14 半徑、線寬、透明度…）、`colors`（編碼型別 `constant`／`categorical`／`sequential`…）、`themeDiff`（暗／淡不同的屬性） |
| `params` | 控制項預設值：`opacity`、`size`（大小倍率）、`lineWidth`、`height` |
| `legend`／`legendType` | 圖例 id 與型別；到 `legends[]` 查同 id 的 `issues` |
| `ironRules` | 盤點欄位（不是規則本身）：`opacity`、`pointSize`（只判 runtime 點層，來自 `layer-ux-policy.md` 的點位大小政策）、`legend`、`categoricalWithoutLegend`、`popup`；select 規則由共用元件自動處理不逐層記。規則正本見 development-rules §4a |

⚠️ runtime 數值**已乘上滑桿預設值**（例如 `circle-opacity` 已含透明度預設、半徑已含大小倍率 1.0）。要改「使用者可調範圍」改 `layerParamsSpec.ts`。

⚠️ **點圖層的半徑與描邊不看 paint 字面值**（R2 起）：registry 點圖層在匯出前經 `withPointSpec()`（`src/map/pointSpec.ts`）覆寫半徑與描邊，`overlayRegistry.ts` 裡的 `circle-radius`／`circle-stroke-*` 字面值**改了不會生效**。要改點大小改 `src/map/pointTiers.ts` 的階（registry `POINT_TIERS`、hook `HOOK_POINT_TIERS`，S／M／L／B）；要改階的數值改 `src/map/mapStyleScale.ts`（`POINT_RADIUS`、`POINT_STROKE`）。顏色、透明度等其他屬性才改 paint。

### 1.2 改哪些檔

| 要改的 | 檔案 |
|---|---|
| 拍板數值（點半徑、描邊、線寬、面透明度、缺值斜線、熱區、標籤、地圖中文字型） | `src/map/mapStyleScale.ts`（各圖層只引用這裡的常數或 helper） |
| 點半徑分階 | `src/map/pointTiers.ts`：registry 點圖層 `POINT_TIERS`、hook／factory 點圖層 `HOOK_POINT_TIERS` |
| 點描邊與光暈（registry） | `src/map/pointSpec.ts` `withPointSpec()` 集中套用，不逐層改；hook 點圖層在各 hook 用 `pointRadius()`／`pointStrokePaint()` |
| 一般 Mapbox 圖層的 paint／layout（點半徑與描邊除外） | `src/map/overlayRegistry.ts`（在檔內搜 `id: "<key>"`）；色票常數在 `src/data/*Types.ts` |
| 自行接線圖層 | `evidence` 指的 `src/hooks/use*Layer*.ts`、`src/map/*Factory.ts`、`src/map/*CustomLayer.ts` |
| 統計圖層（320 層共用） | `src/map/regionalStatisticsMap.ts`（一改全改）；色階 `src/data/statisticsVisuals.ts`／各 recipe |
| 透明度、大小、線寬預設與範圍 | `src/data/layerParamsSpec.ts` |
| 圖例 | `src/components/LegendPanel.tsx`（`LEGEND_REGISTRY` 與子元件）；統計 `src/components/sidebar/StatisticsDetails.tsx` `StatisticsLegend`；色票與標題一律用 `src/components/legend/legendKit.tsx`（`spec.md` §5.32） |
| Three.js 立體 | `src/three/*Scene.ts`、`src/map/*CustomLayer.ts`（照 `three-3d-component` skill） |

### 1.3 驗收步驟（每改一層）

1. **All Off**：側欄按「All Off」，只開這一層（避免別層蓋住或共用 source 干擾）。
2. **兩個縮放**：z10（縣市尺度）與 z14（街區尺度）各看一次；點層再看最密的區域（台北市中心）。
3. **兩種底圖**：暗色（預設）與淡色（`light`／`streets`）各看一次；確認描邊、文字 halo、線色有跟著切換。
4. **四鐵則**：透明度滑桿有效（0.1 與 1.0 兩端）、圖例色與地圖一致（同色、同級距、同單位）、點得到 popup（R2 選取圈出現在正確位置）、選項 ≥4 時是原生下拉。另看兩項產品政策：點層的大小滑桿有效、有分類欄位的層可多選篩選。四鐵則與政策的對照、哪些有測試守門，見 [`development-rules.md` §4a](../development-rules.md#4a-圖層-ux-標配四大鐵則)。
5. **重跑盤點**：`npm run design:audit-layers`，`git diff docs/design-system/layer-style-inventory.json` 只該動到這一層（與它的圖例）。
6. `npx tsc -b`；改到 `overlayRegistry` paint 時黃金快照會紅——確認差異是本次有意的，再照 `scripts/preprocess/dump-layer-golden.ts` 檔頭說明重產 fixture。點圖層另跑 `src/map/__tests__/pointSpec.test.ts`、`hookPointSpec.test.ts`（hook 內隨縮放的點半徑 ≤ 3 處、非 B 的 hook 檔必用 `pointRadius(`＋`pointStrokePaint(`、不得手寫描邊透明度公式）；圖例跑 `src/components/legend/__tests__/legendKit.test.ts`（`LegendPanel.tsx` 手寫色票 ≤ 6，只准減少）。

---

## 2. 現況總覽

> **目前值（R2 後；`layer-style-inventory.json` 由 #396／#398 重產）**：runtime 子圖層 524 個；主體點半徑 z10／z14 中位皆 **4.5**（4.5×122、3×25、6.5×12–13，其餘為泡泡 B 階）；主體點描邊 1px 196 個、全數隨底圖切換，唯一例外 `maritimeBoundary` 基準點 0.6px（跟線寬控制，登記例外）；裝飾子圖層 **114 個（91 層）**，circle 88／line 26；暗／淡有差異的子圖層 **304／524**（`circle-stroke-color`、`circle-stroke-opacity` 各 196）；圖例與圖層不一致 **29 個**（§4.3）。線、面、文字尚未改（R3），下方 §2.3–§2.5 的數字仍有效。
>
> 以下 §2.1–§2.7 是 **R1 前的盤點基準（2026-09-28 快照）**，保留作改版前後對照；點（§2.2、§2.7 #1–#3）與統計外框（§2.4）已被 R1／R2 改掉。

來源：`layer-style-inventory.json`（2026-09-28，`summary`／`stats`）。以下「主體子圖層」指 `role: main`；光暈、漣漪、點擊熱區等 115 個裝飾子圖層（92 層）另計，不進分佈。

### 2.1 盤點範圍

| 項目 | 數量 |
|---|---|
| 圖層 key（manifest） | **803** |
| `runtime`（`OVERLAY_REGISTRY` 318 筆 config、523 個子圖層） | 294 |
| `shared-renderer`（統計，`regionalStatisticsMap.ts`） | 320 |
| `static-scan`（hook／factory 字面值） | 159 |
| `unresolved` | **30**：Three.js／WebGL CustomLayer 13、有渲染檔但 paint 非字面值 7、無 hook／factory（App 掛載或尚無實作）10 |
| 圖例 entry（`LEGEND_REGISTRY`） | 544（SSR 實際渲染 222、原始碼啟發式 322） |

各 geometry 的圖層數（一層可有多種，例：點＋標籤）：

- **只算 runtime＋統計（數值確定）**：面 385（含統計 320）、點 199、線 94、網格 14、文字標籤 6、3D 3、影像 3。
- **含 static-scan（hook 層級，會混入兄弟層）**：面 489、點 321、線 192、3D 23、影像 22、網格 14、文字標籤 6（＋點／標籤 3）、熱區 2。例：影像 22 中 13 個是 `jpWater*`，只因 `useJpWaterLayers` 同時畫了一個 raster 兄弟層。

### 2.2 點（circle，主體 191 個子圖層）

| 屬性 | 最小 | P25 | **中位** | P75 | 最大 | 最常見 |
|---|---|---|---|---|---|---|
| 半徑 z10（px） | 0.5 | 3.3 | **4.75** | 6 | 15.3 | 5（25 層）、6.67（17）、1.2（11） |
| 半徑 z14（px） | 1.2 | 4.5 | **6** | 8 | 24.5 | 8（29）、6（26）、3／6.5（各 11） |
| 描邊寬 z14（px） | 0 | 0.6 | **1** | 1 | 2 | 1（62）、0.8（23）、0.5（21）、1.2（20） |
| 不透明度 | 0.08 | 0.7 | **0.85** | 0.9 | 1 | 0.85（71）、0.9（37） |

- 資料驅動半徑（依屬性放大）39 個，以範圍中點計入。
- **描邊色**：133 個隨底圖切換（最常見 暗 `#000000` → 淡 `#ffffff` 50 個；另有 `#0f172a`、`#0d1117`、`#0b1118` 三種近黑）；30 個暗淡都用白 `#ffffff`；15 個反向（暗白 → 淡黑）；11 個無描邊。暗色底圖用白描邊的點層共 47 個。
- 單色點層的 paint 主色與 `LAYER_COLORS` 一致 83 個、不一致 10 個（醫療 5 層 `medHospital`／`medClinic`／`medPharmacy`／`medLTC`／`medAED`、`taxiStand`、`landingStations`、`facHistorical` 等）。
- 點大小控制缺口（runtime 點層）：`noiseEnforcementEvents`、`officialNoiseMonitoring`、`soundCameraLocations`（即 `layerUxPolicy.test.ts` 的 backlog）；`maritimeBoundary` 為登記例外。

### 2.3 線（line，主體 103 個子圖層）

| 屬性 | 最小 | P25 | **中位** | P75 | 最大 |
|---|---|---|---|---|---|
| 線寬 z10（px） | 0.15 | 0.5 | **0.93** | 1.25 | 2.36 |
| 線寬 z14（px） | 0.15 | 0.7 | **1.0** | 1.8 | 4.5 |
| 不透明度 | 0.04 | 0.5 | **0.65** | 0.8 | 1 |

- 端點／接合：107 個用 Mapbox 預設（butt／miter），21 個 round／round，1 個 butt／round。
- 虛線 8 處：`[2,2]`（`osmPowerLines` 海纜、`pipelineOilGas`、`waterBasins`）、`[2,1]`（`noiseCaptureGrid` 三尺度外框）、`[4,3]`（`maritimeBoundary` 24 浬）、`facOffshore` 依狀態切 4 種。
- 11 層的**線寬**隨底圖改變（`airports`、`ports`、`stationsTHSR`、`stationsTRA`、`water*` 等），不是只換色。

### 2.4 面（fill，主體 94 個子圖層＋統計 320 層）

| 屬性 | 最小 | P25 | **中位** | P75 | 最大 |
|---|---|---|---|---|---|
| 面不透明度（runtime） | 0 | 0.2 | **0.37** | 0.55 | 0.85 |

依用途拆開（runtime 主體）：

| 類型 | 數量 | 中位 | 範圍 |
|---|---|---|---|
| 類別色面（分區、範圍） | 24 | 0.5 | 0.16–0.75 |
| 單色面（覆蓋範圍、背景） | 27 | 0.24 | 0–0.6 |
| 序列色面（分級） | 6 | 0.6–0.72 | 0.55–0.72 |
| 網格 | 20 | 0.7–0.85 | 0–0.85 |
| **統計（共用 renderer）** | 320 | 0.55 | 滑桿 |

- 統計圖層（R1 前；R1 已改成 `gradedSeamPaint()` 底圖色細縫＋缺值單向斜線／遮蔽交叉斜線，見 §3.3 F-2／F-3）：面 0.55（＝透明度滑桿）、外框 **0.8px、色階最深一格**、外框透明度**綁同一個滑桿**、遮蔽 `suppressed` 用 8px 斜線 pattern；色階 5 級 316 層（6 級 2、4 級 1、3 級 1），雙向（負值）2 層；暗／淡完全同值。
- 行政界（`countyBoundary` 等）面透明度 0，只當點擊熱區；外框用線圖層。
- 用 `fill-outline-color`（固定 1px、無法縮放）的主體面 7 個。
- `fill-extrusion` 5 個子圖層預設不透明度 0（3D 開關預設關）。

### 2.5 3D／熱區／網格／影像／文字

| 類型 | 現況 |
|---|---|
| 3D（Mapbox extrusion） | `buildingsGba`、`jpBuildingHeight`、`propertyValueGrid`：高度 = 資料屬性（`get h`、對數壓縮等），開啟後的透明度與高度倍率由滑桿決定 |
| 3D（Three.js／CustomLayer） | 13 層 `unresolved`：`realEstate*Point` ×3、`wf*` 廢棄物設施 ×5、`powerPlantGlow`、`substationEhvGlow`、`powerRegionDemand`、`windField`、`oceanCurrents`；另 `flights`／`ships`／`busLive` 等由 App 掛載的 scene |
| 熱區（heatmap） | 2 層（`powerPoles`、`rainGauge`），皆 static-scan、數值為非字面表達式；runtime 無 heatmap |
| 網格 | 14 層（企業網格、房價網格、`urbanFormGrid`、`noiseCaptureGrid`…），面 0.7–0.85；格線 0.15–0.3px 或無 |
| 影像（raster） | runtime 3 層 0.7／0.75（`urbanHeat` 等）；其餘 CWA 雲圖／雷達、`dustForecast`、`canopyHeight` 為 hook 設定 |
| 文字標籤 | 6 個 symbol 文字子圖層：字型 `["DIN Pro Medium","Arial Unicode MS Regular"]`（`newsEvents` 計數用 Bold），字級 z14 10–13（中位 11.5），halo 1.2–1.25px；R1 前地圖**沒有**設定 `localIdeographFontFamily`（R1 已設，見 T-1），但 mapbox-gl 3.x 的**預設值就是 `'sans-serif'`**（`node_modules/mapbox-gl` Map 預設選項），所以中文字（CJK 表意字）已經由瀏覽器用本機系統字在前端繪製，不向伺服器下載 glyph；DIN Pro／Arial Unicode MS 只負責英數。（初版盤點誤寫成「中文由伺服器 Arial Unicode MS 提供」，2026-09-28 更正） |
| icon（symbol） | 2 層（`osmSubstations`、`osmSubstationsEhv`，`substation-diamond`），`icon-size` 0.06–0.45（依 sprite 原圖尺寸，無法與 circle 半徑直接比） |

### 2.6 暗／淡底圖差異（現況）

523 個 runtime 子圖層中 257 個有暗／淡差異：`circle-stroke-color` 134、`line-color` 63、`circle-opacity` 43、`line-opacity` 39、`circle-color` 39、`fill-color` 11、`line-width` 11、`fill-opacity` 10、`text-color`／`text-halo-color` 各 6。

### 2.7 明顯離群與不一致（前 10）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 點半徑過小 | z14 `wasteStopsStatic` 1.2、`busStationsCity` 1.4、`busStationsIntercity`／`fireHydrants` 1.6、`waterMonitorStations` 2（中位 6） |
| 2 | 點半徑過大 | z14 `newsEvents` 24.5（資料驅動）、`librarySeats`／`livestockMarket` 14、`lngTerminal` 12.8 |
| 3 | 描邊色三套慣例並存 | 暗黑→淡白 50、四種近黑色號、暗淡皆白 30、反向 15 |
| 4 | 線寬離群 | z14 `osmExpressway` 4.5、`speedZoneSegment` 4；細端 `policeIso*` 0.15、房價網格格線 0.3 |
| 5 | 線透明度離群 | `policeIso*` 0.04、`nonUrbanZoning` 0.21、`ports` 0.25、`osmPowerLines` 海纜 0.28 |
| 6 | 面透明度兩極 | 企業網格 0.85、`buildingsGba`／`jpBuildingHeight` 0.75 vs 大量 0.15–0.25 |
| 7 | 暗淡切換時改尺寸 | 11 層改線寬、10 層改面透明度、11 層改點透明度（尺寸與透明度通常不該隨底圖變） |
| 8 | 統計外框 | 用色階最深色 0.8px，與 viz-library M4「區域間 1px 底圖色細縫」不同 |
| 9 | 圖例與地圖色不同 | 醫療 5 層：圖例用 `LAYER_COLORS`（如 `#d32f2f`），地圖用較亮色（`#e53935`）且暗淡不同 |
| 10 | 類別色卻登記無圖例 | `waterLevees`：manifest 寫「單色，無分類維度故無圖例」，但 paint 依 `status`（待建）用 `match` 變色——建議重審是否補圖例 |

完整離群清單在 JSON `stats.outliers`（規則：> 2×中位或 < 0.5×中位，只計主體子圖層）。

R2 後：#1、#3 已解決（固定三階、底圖色描邊）；#2 只剩泡泡（B 階，例 `newsEvents` z14 24.48），全為依資料放大；#8 已由 R1 改掉。

§2.5 補充（2026-09-29）：地形 DEM 只在地圖傾斜（pitch > 0）時才載入，傾斜後不再移除（`src/map/MapView.tsx` `ensureTerrainIfTilted`，#395）。

---

## 3. 規格（2026-09-28 拍板）

> 每條有代號（對應 §7）。數值以「現況中位值」為錨，並對齊 viz-library 與 `layer-onboarding` skill 的 UX baseline。以下是**拍板後的版本**；與原提案不同處標「拍板改」。
>
> **套用狀態（2026-09-30）**：R1／R2／R3a／R4 已完成。R3b 已按使用者確認接線，待 Claude 驗收：hook 線面使用 `HOOK_LINE_TIERS`／`HOOK_FILL_TIERS` 與 registry 共用 `lineFillSpec` 計算；影像引用 `RASTER`，擠出引用 `EXTRUSION`，文字引用 `LABEL`。資料編碼與裝飾子層保留。G-3 本輪 14 層全部維持既有零值／缺值語意。驗收與例外見 `docs/features/map-layer-restyle/R3b-report.md`。

### 3.1 點

**P-1 尺寸三階**（拍板改：採 **B**＝viz-library M1，**固定半徑、不隨縮放**，再乘大小滑桿）

| 階 | 半徑 px（所有 zoom） | 用途 |
|---|---|---|
| 小 S | **3** | 密集點（>10k）、參考點（消防栓、公車站、行道樹） |
| **標準 M** | **4.5** | 一般 POI（預設） |
| 強調 L | **6.5** | 少量重點設施（≤ 50 點）、即時事件 |

寫法：`circle-radius: 4.5 * size`（常數，不寫 `interpolate zoom`）。與分析結果（viz-library M1）同一組值，全站點大小一致。低縮放時點會較密：由 P-3 的密度透明度與 P-4 的熱區門檻處理，不靠縮小半徑。onboarding 表（<1k：z6 4／z12 8）是舊值，逐層改時一併更新該表。
資料驅動大小（泡泡，分階 **B**）：**目前保留各層原本的半徑表達式，只統一描邊**（部分仍隨縮放，例 `newsEvents`）；viz-library M3（面積 ∝ 值、rMin 4、rMax 28）正規化：**使用者 2026-10-02 決定不統一**，各層維持原本大小；R5 只替其中的密集層加熱區。
（原提案 A「隨縮放 S 2.5／4、M 4／6、L 6／9」未採用。）

**分階表**（改階只改 `src/map/pointTiers.ts`，不改 `overlayRegistry.ts` 字面值）：

| 表 | 範圍 | S | M | L | B | 合計 |
|---|---|---|---|---|---|---|
| `POINT_TIERS` | `OVERLAY_REGISTRY` 點圖層，由 `withPointSpec()` 集中套用（#392） | 25 | 119 | 10 | 38 | 192 |
| `HOOK_POINT_TIERS` | hook／factory 自己畫的點，各 hook 用 `pointRadius()`（#396、#398；R6 段 3 加列車、垃圾車平面點，2026-10-10 兩者升 L） | 2 | 105 | 8 | 16 | 131 |

- **P-8**：hook 的 B 階 16 層中，**11 層是 2026-09-29 拍板改 B**（點大小代表資料數值）：`animalAdoption`、`earthquakes`、`earthquakesGlobal`、`floodSensor`、`gfwHourlyTracks`、`groundwater`、`iotWraRiver`、`iotWraStructure`、`rainGauge`、`riverLevel`、`earthquakeReplay`（只處理站點）。其餘 5 層（`fireEvents`、`fireLatest`、`gfwDarkVessels`、`gfwHourlyGrid`、`aqiMicroSensors`）原本就是 B。
- 例外：`maritimeBoundary` 基準點跟著線寬控制縮放，不分階（`layerUxPolicy` 登記例外）；`globalEvents` 主體是 symbol icon，circle 不是主體點（`hookPointSpec.test.ts` `NOT_A_POINT_FILE`）。
- **特例：allzoom 高密度點層（2026-09-30，效能）**：`factoryLocations`（約 8 萬）、`manufacturingCompanyPoints`、`regulatedFacilities`（各約 18 萬）全台視角合計約 35 萬點，固定 M 4.5px＋1px 描邊使低 zoom 填充率暴增。這三層仍屬 M 階，但登記在 `pointSpec.ts` 的 `DENSE_POINT_OVERRIDES`：半徑隨縮放（z0 0.7／z7 1／z11 2／z14 起回到 M 階 4.5，皆乘大小滑桿），描邊 z11 以下為 0、z13 起 1px（底圖色，P-2 同）。新增類似規模（>~5 萬點）的 allzoom 點層應照此登記，不要直接用固定半徑。測試：`pointSpec.test.ts`。
- **大小滑桿**：半徑＝階 ×（滑桿值 ÷ 滑桿預設），預設時剛好等於階的半徑；描邊透明度同理乘透明度滑桿的倍率。

**P-2 描邊**

| 底圖 | 色 | 寬（z10／z14） | 透明度 |
|---|---|---|---|
| 暗 | `#e5e7eb`（淺色細環；2026-11-10 起，原 `#0a0a14` 0.8） | 1 | 0.45 |
| 淡 | `#ffffff`（白框） | 1 | 0.9 |

**2026-11-10 使用者同意重開 P-2**：暗底原本的 `#0a0a14` 疊在暗陸 `#292828` 上對比只有 1.29，等於沒有邊，深色點直接融進底圖（63 個低對比點層都用它）。改成淺色細環 0.45：點的外緣在暗底一定看得到，又不搶點本身的顏色。常數 `POINT_STROKE.color`／`pointStrokeColor()`；registry（`withPointSpec`）與 hook（`pointStrokePaint`）同一個來源；面細縫 `MAP_SEAM` 不變。**資料編碼描邊（P-9）的點**：非編碼分支維持 `#0a0a14` 0.8（`POINT_STROKE_DATA_ENCODED`），否則淺色細環會和白色編碼外框混在一起。圖例點色票外環同步（`LegendPalette.pointRing`）。

理由：現況中位寬 1、多數已是「暗黑淡白」；色號收斂成 viz-library M1 的 `#0a0a14`／`#ffffff`，取代 `#000000`、`#0f172a`、`#0d1117`、`#0b1118` 四種。暗色底圖用白描邊的 47 層**全部改為深色**（拍板 A，不因「即時」設例外；只有**依屬性變化的描邊**＝資料編碼才保留，見下表）。描邊寬配合 P-1 固定半徑，也固定 1px（原提案 z10 0.6／z14 1 的插值不再需要）。

- **例外：淺色底圖保留自訂描邊色（2026-11-06，review F071）**：`pollingStations2024` 的「中性」模式是白點，淺色底圖接縫色也是白，白點白邊看不見 → 淺色底圖改用圖層自訂的深灰描邊。只動描邊色，半徑／寬度／透明度仍依點規格。登記在 `pointSpec.ts` 的 `POINT_STROKE_COLOR_KEEP_LIGHT`，新增同類例外要加進這個集合並在此列出。

寫法：registry 由 `withPointSpec()` 自動套；hook 用 `pointStrokePaint(isDark, 滑桿值 ÷ 預設)`（`mapStyleScale.ts`，第二參數是透明度倍率，`circle-stroke-opacity = min(1, 0.45／0.9 × 倍率)`，暗／淡）。不要手寫 `Math.min(1, POINT_STROKE.opacity…)`（`hookPointSpec.test.ts` 擋）。

**P-9 資料編碼描邊（保留，#396、#398、#401）**：描邊依資料屬性變化時不換成底圖色細縫；其餘點仍用細縫。hook 層逐一寫在各 hook；registry 層由 `withPointSpec` 自動判斷（`isDataDriven()`：描邊顏色／粗細／透明度有讀 feature 資料就保留原值），#401 還原了 #392 誤蓋的 34 層（急救醫院 ICU、規劃中設施狀態色、山難死亡、輻射過期、噪音、污染、運動場館開放、社福座標精度、警政司法層級粗細等）。圖例要寫出外框的意思（例火災「有外框＝有死傷」，用 `LegendNote`）。

| 圖層 | 條件 | 描邊 | 實作 |
|---|---|---|---|
| 火災歷史／最新 `fireEvents`、`fireLatest` | `casualty` 為真 | 暗 `#ffffff`／淡 `#111827`，1px | `useFireEventsLayer.ts`、`useFireLatestLayer.ts` |
| 北市抽水站 `taipeiPumb` | `pumb_running == true` | 暗 `#ffffff`／淡 `#111827`，2px | `useTaipeiPumbLayer.ts` |
| 日本警察設施 `jpPoliceFacilities` | `geom_status == "degraded"`（約略位置） | `#fb923c` 1.5px | `useJpPoliceFacilitiesLayer.ts`、`jpPoliceFacilityTypes.ts` |
| 衛星 `satellites*` | `maneuver == 1`（變軌中） | `#ef4444` 2px（另有紅色 pulse ring） | `useSatellitesLayer.ts` |
| 颱風軌跡 `typhoonTracks` | `point_type == "forecast"` | 空心環：填色透明＋`#38bdf8` 1.5px | `useTyphoonTracksLayer.ts` |
| 英國公有地標售 `gbSurplusLand` | `sale_status == "not_on_market"`（尚未上市） | 同色空心框：填色 ×0.15＋`#9333ea` 1.5px；洽談中 ×0.55、上市中實心用底圖色細縫 | `useGbLandLayers.ts`、`gbLandTypes.ts` |
| 地震 `earthquakes`、`earthquakesGlobal` | 描邊色＝依深度的點色 | 不套底圖色細縫 | `hookPointSpec.test.ts` `STROKE_EXEMPT` |

其他描邊例外：
- **移動物件平面點（2026-10-10 使用者回饋，R6 段 3）**：列車（`rail` 立體效果關）、垃圾車 GPS（`wasteTruck` 立體效果關）的平面圓點與方向箭頭**不用底圖色細縫**，改用對比描邊：暗 `#ffffff`／淡 `#111827`（色號同 P-9），1.5px、不透明度 1（乘透明度滑桿）；箭頭同色 SDF halo 1.5px。理由：移動物件要在暗底上一眼找到，且箭頭常壓在同色軌道線上，底圖色細縫兩種情況都等於沒邊。大小同步升一階：行進中 L 6.5px、停車／離線 M 4.5px，箭頭 16px。單一來源 `MOVING_POINT`（`mapStyleScale.ts`），paint 與圖例（`SwatchArrow`、垃圾車 `SwatchDot`）共用；`hookPointSpec.test.ts` `STROKE_EXEMPT` 登記。
- 日本宗教設施（國土地理院 `jpReligionGsi`，約 16.7 萬點）：z ≤ 8 描邊寬 0、z9 起 1px（低縮放描邊會糊成一片，`useJpReligionLayers.ts`，#396）。
- 特殊船舶 `vesselWatch`：訊號中斷 `stale` ×0.3、推定 `presumed` ×0.4 的淡化同時乘在點與描邊透明度上；透明度滑桿當倍率乘進同一式，不蓋掉淡化（`useVesselWatchLayer.ts` `vesselPointPaint`，#398）。

**P-3 不透明度**：主體點 0.85（現況中位）；密集 1k–10k 0.8、10k–100k 0.75、>100k 0.6（沿 onboarding 表）。裝飾子圖層見 P-6。（**R5 已套用**：依全台點數改透明度滑桿預設，`densePointOpacity`；1k–10k 改 0.8，<1k 不動；共用滑桿與乘數型滑桿維持。點數盤點見 `docs/features/map-layer-restyle/r5-all.html`。）

**P-4 密集點處理門檻**

| 點數（全台） | 做法 |
|---|---|
| < 10k | 直接畫 circle |
| 10k–100k | z < 10 用**熱區**（G-2），z ≥ 10 畫點 |
| > 100k | 必須用**熱區**或 PMTiles 低 zoom 抽稀；z ≥ 12 才畫單點 |

拍板改：低縮放一律用**熱區**，不用聚合（cluster 數字泡泡）。（**R5 已套用**：42 層＋示範 2 層；原本點 minzoom 較高者保留原出點縮放、熱區補在其下（使用者 2026-10-02 選 B）；唯一的 Mapbox 聚合 `aqiMicroSensors`（456 點）改為直接顯示；既有低縮放做法保留：`powerPoles` 熱區、`companyPoints` 密度格網、`jpMedical*`／`jpCare*` 10km 格網。`eduCramSchool` 因 PMTiles 低縮放抽稀過重不套熱區；`gbRenewables`（英國再生能源專案 1.46 萬點）不套熱區：裝置容量從 150 kW 到 GW 級差距大，熱區只反映案件數會誤導，改 z5 起直接畫點、半徑依裝置容量 4 級（B 階，同 `gbPowerPlants`），2026-10-30 使用者決定，`r5HeatmapContract.test.ts`「R5 hook 熱區豁免」守門。）

（2026-10-25 補：日本第一波 `jpEvacuationSites`（199k，S 階）、`jpPublicOffices`（79k，M 階）、`jpBusStops`（278k，S 階）三層依 R5 新增，出點縮放 z12／z10／z12，透明度預設 0.6／0.75／0.6；無描邊例外。）

（2026-10-30 補：英國全英視角 z5.5 可見。≥1 萬點 7 層依 R5 加熱區（`useGbWaterLayers.ts` `gbHeatmapBuild`）：`gbSchools`、`gbBrownfield`、`gbCareHomes`、`gbCareServices`、`gbLandslide`，以及 `gbHealthFacilities` 只算 GP＋藥局（醫院維持畫點）、`gbRecyclingCentres` 只算回收桶（回收中心維持畫點）；出點縮放一律 z10（原 z9，山崩原 z7），強度在全英 z5.5–6 目視校正。<1 萬點各層、`gbSubstations`（低縮放切片只含 ≥132 kV）、`gbCompanies`／`gbManufacturing` 聚合點改 z5 起直接畫；`gbRenewables` 為上方豁免。）

（2026-10-26 補：日本第二波面層 `jpLandslideWarningAreas`（HOOK_FILL_TIERS `coverage`，紅黃災害語意色、`fill-sort-key` 紅疊黃）、`jpInlandFloodAreas`（`graded`，色盤庫 PuBu 8 階）；網格可換色 +1。）

**P-5 icon 與 circle 的選用**：預設 circle。只有「形狀本身帶語意且 circle 分不出」時才用 icon（例：變電所菱形、方向箭頭），且 ≤ 5k 點；icon 顯示尺寸對齊點的直徑：預設 M 階 9px；形狀在 9px 分不清時用 L 階 13px（`icon-size` = 目標 px ÷ sprite 原圖邊長；P-1 採固定半徑後，icon 也固定大小）。icon 也必須有對應的圖例圖示。

**P-6 選取與裝飾**：選取狀態**只用** R2 選取圈（`spec.md` §5.4，`src/map/selectionRing.ts`；`useSelectedFeatureHalo` 已是它的別名），圖層不自己畫選取高亮。光暈／漣漪等裝飾子圖層只給即時或進行中資料（呼應 viz-library M8：同時 ≤ 20 個脈衝）。拍板：現有 92 層的裝飾子圖層**逐層檢視**。

- **靜態資料的光暈**：`circle-opacity`／`line-opacity` 改 0，**子圖層保留**（很多被 `gisClickRegistry` 當點擊範圍）；`hit` 子圖層不動（`pointSpec.ts` `decorationPaint`）。
- **即時光暈上限**（`LIVE_DECORATION_CAP`）：不透明度 ≤ 0.35、`circle-blur` ≥ 0.6、半徑 ≤ 主體 ×2。⚠️ 目前半徑上限**只對固定階（S／M／L）生效**；泡泡（B）即時層（`newsEvents`、`a1AccidentRealtime`）只限透明度與 blur，不限半徑（`pointSpec.ts` 只在有固定階半徑時才限）。要補需拍板怎麼定 B 的主體半徑。
- **即時層名單**：registry 集中在 `LIVE_DECORATION_LAYERS`：`newsEvents`、`lightning`、`lightningCwa`、`nuclearRadiation`、`a1AccidentRealtime`。hook **沒有集中名單**，各 hook 自己限制：引用 `LIVE_DECORATION_CAP` 的有淹水感測、地下水、IoT 河川、IoT 水工結構、河川水位；另有 AQI 測站、海洋觀測（CWA／ISOHE）、雨量、北市抽水站、災害示警 pulse、颱風目前位置 halo、衛星變軌 ring 自帶光暈（各層數值未逐一核對，待確認）。靜態 hook 層（待認領養動物、動物服務據點、清潔隊）光暈透明度 0（待確認）。
- **例外**：捷運站「實際範圍（光暈示意）」模式的 `metro-pt-*` 光暈是範圍表示法，不套 P-6（`POINT_SPEC_EXEMPT`，2026-09-28 使用者）。
- **例外**：30 天地圖挑戰 Day 6「廟不搬家」（`mapchallengeDay06Temples1921`）的 `same-mark` 外圈：只畫在 14 處「今天仍有同名寺廟」的 1921 祠廟上，中空圓圈、描邊 1.5px、中性對比色（暗 `#f8fafc`／淡 `#0f172a`，同今日位置點），半徑 z7 6／z10 7.5／z14 10（乘大小滑桿）。是資料編碼（同名原址）、不是選取或光暈；圖例有對應列（`POINT_SPEC_EXEMPT`，2026-11-06 使用者同意）。
- **例外**：30 天地圖挑戰 Day 5「海景路段」（`mapchallengeDay05SeaView`）的 `glow-outer`／`glow-inner` 兩層靜態線光暈（開闊海景、看得到海才畫；寬為主體 ×8／×3、blur ×6／×2、透明度 0.35／0.7×圖層透明度，淡底圖再減半），暗底圖線芯往白混 40%（偏離 YlGnBu）；類別預設只勾這兩類。圖層本身就是「哪裡看得到海」，光暈是資料編碼的強調，不是裝飾（`POINT_SPEC_EXEMPT`，2026-11-05 使用者在設計稿選 G5）。同層另有兩項線寬例外：z7 開闊／看得到海加粗到道路 2、鐵路 2.5（V-1），「最長連續海景」前 3 名 3／5（`mapchallengeDay05Style.ts`）。
- **例外（使用者 2026-11-17 確認）**：30 天地圖挑戰 Light & dark「漁火模擬」（`ships` 的 `shipFishingLights` toggle，預設關）：只對 AIS 船種碼 30（漁船）畫外圈＋內核兩層 Three.js 光暈（`ShipScene` glow InstancedMesh，徑向 falloff shader）。外圈半徑＝光點 ×8，夾在視口寬 ×0.005 與 ×0.025 之間（1400px 寬約 7–35px，拉近不再放大）、內核＝外圈 ×0.3；透明度外圈 0.35、內核 0.9（超過 `LIVE_DECORATION_CAP` 0.35），暗底 additive 暖白 `#ffe8b0`，淡底改 normal blending 琥珀 `#d97706`、透明度再 ×0.5（避免洗白）。強度依船位太陽高度：≥ 0° 為 0，降到 −8° 全亮（smoothstep，`src/utils/solarElevation.ts`）。光暈是資料編碼（夜間漁船燈光的模擬），不是選取或裝飾；圖例有對應列與免責註記（依 AIS 位置模擬、不是衛星觀測、沒有 AIS 的小漁船不在內），漁船 popup 同句附註。色票單一出處 `SHIP_FISHING_GLOW_LEGEND`（`src/data/shipTrails.ts`）。
- **例外（站主 2026-12-17 選乙）**：運動賽事：點場館時高亮該館路線（跨圖層關聯，無光暈）。`sportsEventRoutes` 的 `focus` 子圖層平時不畫，點選場館（`sportsEvents`）時只畫該館路線，一條強調線（`lineWidthExpr("emphasis", 線寬滑桿)`），popup 關閉即消失；滑過不亮、點路線本身只用共用選取圈（`useSportsEventRouteHighlight`，同 `useLandOfficeHighlight`）。
- **例外（使用者 2026-11-17 確認）**：30 天地圖挑戰 Day 17「衛星看不到光的路段」（`mapchallengeDay17DarkRoads`）的 `glow-outer`／`glow-inner` 兩層靜態線光暈，比照 Day 5 海景發光：只畫連續暗路段的最長前 10 段（寬為前 10 名線寬 3／5 的 ×8／×3、blur ×6／×2、透明度 0.35／0.7×圖層透明度，淡底圖再減半），暗底冷藍 `#93c5fd`、淡底 `#1d4ed8`；前 10 名線寬 3／5（同 Day 5 前 3 名的線寬例外，`mapchallengeDay17Style.ts`）。圖層本身就是「哪裡衛星看不到光」，光暈是最長路段的資料編碼強調，不是裝飾；圖例有對應列（`POINT_SPEC_EXEMPT`）。連續暗路段 11 名以後的線透明（`line-opacity` 0），只當點擊範圍，畫面由路段層的「0」負責。
- **例外（使用者 2026-11-22 指定「發光圓點」）**：30 天地圖挑戰 Day 23 味覺兩層（`mapchallengeDay23TasteTerms`、`mapchallengeDay23TasteVariants`）的 `glow-r6`／`glow-r7` 靜態圓光暈：每個六角格家數圓外加一圈同色模糊圓（半徑＝家數圓 ×2.1、`circle-blur` 0.7、透明度 0.32×圖層透明度，淡底圖再減半），沿用預覽圖的三層發光圓。光暈跟著家數放大，和家數圓是同一筆資料，不另外編碼；不可點（`POINT_SPEC_EXEMPT`，`mapchallengeDay23Style.ts`）。
- **例外（使用者 2026-11-23 指定，Day 23 味覺第二批）**：`mapchallengeDay23TastePlaces`（店名裡的地名）與 `mapchallengeDay23TasteForeign`（外來料理店名）的 `glow-r6`／`glow-r7` 沿用上一條的靜態圓光暈。`mapchallengeDay23TastePlaces` 另有兩個資料編碼子圖層：`origin`＝店名裡那個地名的位置，畫成只有描邊的空心圈（半徑 7、描邊 2，暗底白 `#ffffff`、淡底 `#1a1a2e`，不套標準細環，`POINT_SPEC_EXEMPT`）；`arc-r6`／`arc-r7`＝地名到各六角格的示意弧線，線寬＝0.6＋0.4×該格家數（資料驅動），透明度 0.4（淡底 0.55）×圖層透明度，低於 L-4 的參考線 0.6：弧線最多上百條、從同一點放射，只是連結示意，壓低才不蓋住家數圓。圖例三列（空心圈、圓點、弧線）並註明弧線不代表人或貨的移動；弧線與空心圈不可點。
- **例外（使用者 2026-11-23 指定，Day 23 味覺第三批）**：`mapchallengeDay23TasteKr`、`mapchallengeDay23TasteGb`、`mapchallengeDay23TasteJp`（南韓／英國／日本店名裡的味道）的 `glow-r5`／`glow-r6`／`glow-r7` 沿用同一套靜態圓光暈（南韓 res 6／7、z9 切換；英國與日本 res 5／7、z8 切換）。半徑係數依詞與格網級別而定（大格＝目標最大半徑／√單格最多家數，目標南韓 18、英國 15、日本 12 px，夾在 1–3；小格＝18／√單格最多家數，夾在 1.5–3），圖例分「縮小時」「放大後」兩列大小，並註明不同詞、不同國家、不同縮放之間不能用圓的大小互比。

**P-7 車站（#393，2026-09-28）**：高鐵、台鐵、捷運的光柱預設**關**（`layerParamsSpec.ts` `thsrPillarVisible`／`traPillarVisible`／`metroPillarVisible` `default: false`）。捷運有兩種顯示模式（預設「Mapbox 點位」）：「Mapbox 點位」所有縮放都顯示點；「實際範圍（光暈示意）」z ≥ 10 用光暈示意站點範圍（捷運沒有站體面資料）、z < 10 顯示點。選項名稱「Mapbox 點位」含英文品牌名，與中文優先不一致，待決。

### 3.2 線

**L-1 線寬三階**（px，`interpolate linear zoom`，再乘線寬滑桿；常數 `LINE_WIDTH`／`lineWidthExpr()`；registry 線已接線（R3a），各層分階見 `lineFillTiers.ts`）

| 階 | z10 | z14 | 用途 |
|---|---|---|---|
| 細 | 0.5 | 1 | 網格線、次要參考線、行政區內界 |
| **標準** | 1 | 2 | 一般路線、管線、河川 |
| 強調 | 2 | 3.5 | 主要路網、焦點路線、縣市界 |

只有 z10、z14 兩個插值點：z10 以下固定為 z10 值、z14 以上固定為 z14 值（原表的 z6 欄未實作，已刪）。

理由：現況中位 z10 0.93／z14 1.0、P75 1.8；本案標準 z14 提到 2，讓 z14 的線與 6px 點視覺重量相當。viz-library L1（1.5／2.5／4）是分析結果在固定尺度的值，對應本案 z12 附近的標準～強調。onboarding 表（主要路網 z6 1／z14 3）與本案強調接近。

**L-2 虛線只用在四種語意**：規劃中／施工中、非實體或推估（海纜、推估路線）、法定界線（海域）、網格外框。值收斂成兩種：`[2,2]`（一般）、`[4,3]`（界線）；`[2,1]` 改 `[2,2]`。實線不得用來表示「不確定」。（常數 `LINE_DASH`；R3a 已把 registry 的 `[2,1]`（噪音格網外框）改成 `[2,2]`；依資料變化的虛線（離岸風場依狀態）保留。）

**L-3 端點與接合**：路網、軌跡、河川、管線 `line-cap: round`、`line-join: round`；界線與網格 `butt`／`miter`（保持銳角）。

**L-4 透明度**：標準 0.85、參考線 0.6、網格線 0.4；不低於 0.3（現況 `policeIso*` 0.04 在淡底圖幾乎看不到）。（常數 `LINE_OPACITY`；registry 線已接線（R3a）。透明度依資料變化的線（堤防待建、電壓）與「保留」的面圖層外框（警察等時圈、Ookla 等）不套階，列為已知例外。）

**L-5 道路類與邊界類**（常數 `BOUNDARY_GRAY`；行政界三層已接線（R3a）；L-3：行政界、海域界、流域界尖角，其他主體線圓頭圓角）

| 類 | 顏色 | 寬 | 暗／淡 |
|---|---|---|---|
| 道路／路網 | 依道路等級類別色 | 等級對應 L-1 細／標準／強調 | 色可切換，寬不變 |
| 行政界 | 中性灰：暗 `#9ca3af`、淡 `#374151`（現況 `countyBoundary`） | 縣市 強調、鄉鎮 標準、村里 細 | 只換色 |
| 法定／海域界 | 類別色＋虛線 `[4,3]` | 標準 | 只換色 |

**L-6 外框（casing）**：拍板改：**一般圖層不加線外框**。（原提案「強調線 +1.5px 底圖色外框」未採用；分析結果的 viz-library L1 不受影響。）

### 3.3 面

**F-1 面透明度三階**（常數 `FILL_OPACITY`；統計 0.55 本來就是現值；registry 面已接線（R3a），透明度依資料變化的面保留；暗底另見下方 F-1 暗底）

| 階 | fill-opacity | 用途 | 依據 |
|---|---|---|---|
| 統計分級面 | **0.55**（統計圖層暗底 0.75，見 K-4 統計例外） | 行政區統計、分級 choropleth | 統計 renderer 現值；onboarding「熱區／密度」0.55 |
| 覆蓋範圍面 | **0.35** | 等時圈、服務範圍、分區、保護區 | onboarding 0.35；現況中位 0.37 |
| 背景參考面 | **0.15** | 行政區、底層分區、只為提示範圍 | onboarding 0.15 |
| 網格 | 0.7 | 規則網格（格小、需讀值） | 現況 0.7–0.85 |

企業網格 0.85、建物 0.75 調到 0.7（網格）或 0.55（分級）。

**F-1 暗底（2026-11-10 使用者同意重開 F-1／K-4）**：暗陸上同一透明度看起來比淡底淡很多（中低明度色幾乎等於底圖），registry 面在暗底改用 `FILL_OPACITY_DARK`；淡底不變。只由 `lineFillSpec` 的 registry 路徑讀，hook 自建（`hookFillPaint`）與統計圖層（另有規格）不跟著改。

| 階 | 淡底 | 暗底 |
|---|---|---|
| 分級面 | 0.55 | **0.7** |
| 覆蓋範圍面 | 0.35 | **0.5** |
| 背景參考面 | 0.15 | **0.3** |
| 網格 | 0.7 | **0.8** |

個別例外 `FILL_DARK_OPACITY_OVERRIDE`（`lineFillTiers.ts`）：Day 9 城鄉 0.85（最高階亮黃在 0.7 會變橄欖色）。同日的面個別修正：Day 9 城鄉暗底最低兩、三階由深藍黑改靛藍（`MAPCHALLENGE_DAY09_*_COLORS_DARK`，仍是越亮越多）；山坡地暗底改沙褐 `#e8b27a`、透明度 ×1.5（`ATLAS_SLOPELAND_DARK`）；警察等時圈 overlap 色階暗底改暗紅 → 亮黃（重疊越多越醒目，`POLICE_ISO_OVERLAP_COLORS`）。

**F-2 外框**

| 面類型 | 外框 |
|---|---|
| 統計分級面 | 有數值：1px 底圖色細縫（暗 `#0a0a14` 0.6、淡 `#ffffff` 0.8），對齊 viz-library M4；取代舊的「色階最深色 0.8px」。**沒有數值（缺值／遮蔽，透明底）：1px 行政界中性灰（暗 `#9ca3af`／淡 `#374151`）0.5**——底圖色細縫在透明底上會消失（2026-09-28 使用者看淡色截圖回饋） |
| 覆蓋範圍面 | 1px、與面同色、0.8 |
| 背景參考面 | 0.5px 中性灰，同 L-5 行政界色 |
| 網格 | 無外框，或 0.5px 底圖色格縫（viz-library M6「格間 1px 縫」在 z14 以下降為 0.5） |

一律用獨立 line 子圖層畫外框，不用 `fill-outline-color`（固定 1px、無法隨縮放；現況 7 處）。

統計分級面已實作（R1，#391）：`gradedSeamPaint(isDark, hasValue)`（`GRADED_SEAM`：寬 1、暗 0.6／淡 0.8、無數值 0.5），外框透明度**不綁**透明度滑桿。其他面類型已由 R3a 接線（常數 `FILL_OUTLINE`）：覆蓋面 1px 同色 0.8、背景面 0.5px 中性灰 0.6、分級面與網格底圖色細縫（網格 0.5px），外框顏色依資料變化時（例：港口依等級、離岸風場依狀態）保留，屬資料編碼。registry 已無 `fill-outline-color`（`lineFillSpec.test.ts` 守門）；`jpBuildingHeight` 走網格「無外框」，`parkingOnstreet` 新增 `outline` 子圖層。

其他外框例外：
- 英國海岸侵蝕 `gbCoastalErosionRisk`（2026-11-01 使用者拍板，VIS-2）：面模式（預設）的同色外框低縮放加寬，z5 2.2px → z8 1.5px → z10 起 1px（覆蓋面 F-2 為 1px）。理由：線狀細長的海岸侵蝕面在全國視角 1px 看不到。寬度逐縮放，`lineFillTiers.ts` 標 `keep`（`useGbWaterLayers.ts` `useGbCoastalErosionLayer`）。

**F-3 分級色階**：不自創。統計圖層照 `statistics-layer-guidelines.md` §4（各主題 ColorBrewer 序列色、正負用 PuOr、門檻不隨當次資料重算、至少 `breaks + 1` 色）；Agent 分析結果照 viz-library §1（viridis／magma、暗淡方向相反、5 級）。缺值（拍板 A）：統計圖層改成 viz-library N1「透明底＋45° 細斜線」，取代舊的灰色 `#64748b`＋遮蔽斜線，全站缺值只有一種畫法。已實作（R1）：**缺值＝透明底＋45° 單向細斜線；遮蔽（suppressed）＝交叉斜線**，與缺值區分（2026-09-28 使用者確認）。8px 圖磚、暗白／淡黑 alpha 0.35（`MISSING_HATCH`、`hatchImageData()`）；圖例 `SwatchHatch` 同一組顏色。

**F-3a 差異面（模擬）**：情境減基準的差異圖照 spec §5.40 S-4：單向差異用序列色、雙向用 PuOr（門檻對稱於 0）、無變化畫成背景參考面、缺值仍是斜線。

**F-4 fill-extrusion**：既有資料高度與配色語意保留（包括市值高度／人均配色雙通道），最高約畫面 1/4；開啟時不透明度 0.85、`fill-extrusion-vertical-gradient: true`；高度倍率由滑桿控制，預設 1。

### 3.4 3D／熱區／網格／影像

- **G-1 Three.js／CustomLayer**：拍板加碼：每個 Three.js／CustomLayer 圖層都要有**「基本點線面」模式**，用 Mapbox 原生 circle／line／fill 畫同一份資料，並套用本檔 §3 的數值階；**預設是 Mapbox 模式**，Three.js 立體版保留為可切換的選項（圖層控制項加一個切換）。理由：點線面比較好理解，但不放棄立體效果。Three.js 模式本身的值在 shader／材質，不進數值階；透明度、圖例、popup 兩種模式都照四鐵則。13 層 `unresolved` 在 JSON 有檔案指標，實作時逐層讀值、補記到該層 `docs/features/<slug>/`。
  - **2026-10-05 修訂（R6 段 1，使用者拍板）**：預設改為「**移動物件立體、其他平面**」；每個非移動物件圖層一個「立體效果」toggle（預設關、可在圖層設定開啟，參數名沿用既有）。電廠／變電所 Bloom 測試層（`powerPlantGlow`、`substationEhvGlow`）維持原樣、不加 toggle（使用者決定）。詳見 [`R6-PROPOSAL.md`](../features/map-layer-restyle/R6-PROPOSAL.md)。
  - **R6 段 3（2026-10-06）**：移動物件台鐵／高鐵／捷運列車（`rail.railTrain3D`）、垃圾車 GPS（`wasteTruck.wasteTruck3D`）加「立體效果」toggle，**預設開**。關閉時用 Mapbox 畫：圓點 L 6.5px（垃圾車停車／離線 M 4.5px）、對比描邊（P-2 例外，見 §3.1）、色同立體版；z ≥ 12 有行進方向的物件換 SDF 方向箭頭（16px、`icon-rotate`＝方位角、描邊＝對比色 halo 1.5px），停著的維持圓點；不畫拖尾，只畫點選物件的近段軌跡（L-1 標準線）。每幀位置由純函式插值、約 25fps setData（`src/map/flatMovingController.ts`）。圖例箭頭列為 LG-6（`SwatchArrow`）。**2026-10-10 使用者回饋修正**：①原 M 4.5／S 3、底圖色描邊、箭頭 13px 在暗底看不清 → 改為上述大小與對比描邊；②換底圖後 2D 軌道消失（`RailTracksHost` 沒有換底圖重建），平面列車看起來浮在街區 → 改為 `styleReady`＋`style.load` 重建；列車與 2D 軌道本來就用同一份幾何（實測距離 ≤ 0.4px）。
- **G-2 熱區**：色階由**色盤庫**給（`src/map/palettes.ts`，17 組序列色階：magma、viridis、YlOrBr、PuBuGn、Burg、speed、batlow、BuPu、bilbao、YlGnBu、acton、tokyo、rocket、PuBu、turku、cividis、oslo；清單順序把太像的分開放）。每組**暗／淡兩版各 7 階**：暗底越密越亮、淡底越密越深（淡版方向反轉，兩版都讓低密度融進底圖）；色值沿用 `docs/features/layer-color-picker/ramp-validation.md` §5，dataviz 驗證器在四種陸地色通過（多色相組「單一色相」N/A），`palettes.test.ts` 鎖階數與方向。**預設色依主題**（2026-10-31 取代 R7 Q4 A「預設全部 magma」，見 §3.8 V-6）：`src/map/heatmapPaletteDefaults.ts` 依 manifest `section.theme` 第一段（「醫療 Medical」→「醫療」）查主題表，同國同主題的其他熱區層在逐層覆寫表錯開，查不到主題（統計主題、舊 key）才用 magma；新圖層不寫就自動套主題色，`layerPalette.test.ts` 鎖「預設＝主題表結果」並擋同國同主題撞色（使用者點名同色的組合列在 `HEATMAP_SAME_PALETTE_ALLOWED`）。只改預設，使用者選過的色與場景存檔照舊。主題表見下表。熱區色＝密度 0 完全透明，0.05／0.15／0.3／0.45／0.6／0.8／1 七個密度節點對到 7 階，alpha 低密度淡入 min(1, d×2.2)（`heatmapColorExpr`）。使用者可在圖層設定「熱區顏色」換成色盤庫任一組（spec §5.36），只換熱區、**拉近後的點顏色不變**；顏色由 `state/layerPalette.ts` 解析器依圖層選色＋底圖給，registry 熱區（`denseHeatmapLayer`）與 9 個 hook 熱區都讀它，圖例 LG-8 同源。**多層熱區疊放（R7 Q6 B）**：同時開 ≥2 層可換色熱區時，每層熱區透明度再乘 `HEATMAP.stackedOpacity` 0.7，只剩一層時恢復；以圖層開關判定（不看當下縮放），自有色熱區（雨量、電桿）不計入也不降。其餘不變：`heatmap-radius` z10 12／z14 20、`heatmap-opacity` 0.8（× 滑桿 ÷ 預設 × 疊放倍率）；z ≥ 10 切回點（10k–100k 點）；> 100k 點為 z ≥ 12（見 P-4）。常數 `HEATMAP.pointsFromZoomOver10k`／`pointsFromZoomOver100k`（10／12），helper `densePointsFromZoom`／`heatmapPaint`。熱區 maxzoom 為出點縮放 +0.01（`heatmapMaxzoom`）；強度 `intensity` 為 z12 值、每拉遠一級減半，**每層目視校正**（0.01–5）；熱區與點共用 filter、不可點擊。可換色熱區 55 層（2026-10-30 加英國 7 層；名單＝規格有 `heatmapPalette` 的 key，`layerPalette.test.ts` 鎖數量）；不開放：即時雨量（語意分級，K-3）、電桿（藍→紅經典熱區，另議）。

  | 主題 | 預設色盤 | 主題 | 預設色盤 |
  |---|---|---|---|
  | 交通、執法治安、通訊、全球通訊 | BuPu | 醫療 | PuBu |
  | 社福長照、運動休閒 | PuBuGn | 宗教 | batlow |
  | 文化、動物福利 | acton | 殯葬、廢棄物、全球環境 | turku |
  | 觀光、工商登記、住宅存量與使用、工作與所得 | Burg | 教育、基礎建設、都市分析 | cividis |
  | 水資源、民防避難 | YlGnBu | 海洋、全球海事、太空 | oslo |
  | 能源、房地產、人口社經、全球氣候 | YlOrBr | 環境氣候、底圖（英國綠地） | viridis |
  | 林業 | speed | 農業、原民與農村 | tokyo |
  | 災害、情勢、全球情勢 | rocket | 消防 | magma |

  逐層覆寫（同主題錯開＋使用者點名）：英國公園綠地 viridis、運動場地 PuBuGn、墓園與宗教場地 batlow、照護之家與長照服務 PuBuGn（使用者點名同色）、棕地登記冊 bilbao；台灣 AED rocket、長照機構 PuBuGn；行道樹三時點 speed、行道樹變化 tokyo、河濱喬木 YlGnBu、污染潛勢設施 bilbao、一般裁處 Burg、重大裁處 rocket、移動污染 magma、噪音裁處 BuPu；火災最新年度 rocket、消防栓 oslo；製造業公司 YlOrBr、工廠 bilbao、列管設施 rocket；公路客運站 PuBu、自行車支援 speed、橋梁清冊 turku；公廁 PuBu、無障礙設施 YlGnBu；蔬果批發 speed；日本宗教 OSM acton、Wikidata turku，旅宿 OSM acton，兒童福祉 acton。完整清單以 `HEATMAP_PALETTE_OVERRIDES` 為準。

- **G-3 網格**：建議面 0.7、格縫同 F-2；R3b 使用者確認 14 層全部維持現況。只有來源明確計數 0 才可視為空格，缺值／未涵蓋／遮蔽不可改成 0 或刪除；H3 解析度與方格尺寸照 viz-library M6。
  - **網格換色（R7）**：網格色改讀解析器（`gridRampFor`，色盤 7 階依該層級數重新取樣），設定多一列「網格顏色」。**預設沿用現行色系**在色盤庫裡的那一組：viridis（公司登記密度格、登記產業合計密度模式、生產中工廠／製造業公司／列管設施密度、不動產人均市值、日本醫療 5 層與照護 6 層低縮放格）、magma（公司資本額網格）、cividis（公司年齡結構）；YlOrRd／inferno／Oranges 不在庫內 → **YlOrBr**（不動產總市值 9 級〔原為 inferno 9〕、預售熱力圖 3 點、日本人口網格人口指標、日本旅宿密度 7 級〔原 Oranges〕）；租賃熱力圖（原青→橘 6 點）→ **batlow**（庫內唯一暗底「冷→暖」序列，淡底依庫規則反轉為橘→深藍），**只換網格、租賃 3D 點色表 `RE_PALETTES.rental` 不動**，圖例網格與 3D 點同時開時分兩條色帶。日本人口網格的高齡比指標在選單停在預設時用庫內 BuPu（兩種指標預設維持可區分），換色後兩種指標都用所選色盤。日本醫療 5 層、照護 6 層各共用一張聚合格，選單以 `sharedGroup` 共用一份值。淡色底圖用各色盤淡版（越高越深）。缺值／遮罩色（公司網格 `#64748b`、人均低人口 `#555`、人口網格遮罩灰）不換。可換色 23 個 key；不開放：買賣熱力圖（發散）、溫度、NoiseCapture（語意分級）、都市紋理網格（6 種模式各自色階、含 2 種發散，`showWhen` 只能比對單值，等 C 段連動選單）、人流模擬 H3（顏色烘進每格資料、無圖例，換色要走資料重建）。
- **G-4 影像**：預設 0.7、滑桿 0.3–1.0（onboarding）；量測值影像（熱島、樹冠高）`raster-resampling: nearest`，照片／雲圖 `linear`；`raster-fade-duration: 0` 給時間序列影像（避免換幀閃爍）。（R3b 已接線：`RASTER`；量測類含雷達、AQI、沙塵、降雨、淹水深度。）

### 3.5 文字標籤

- **T-1 字型**：`text-font` 維持 `["DIN Pro Medium","Arial Unicode MS Regular"]`（英數），強調用 Bold。中文：明確設定 `localIdeographFontFamily: "PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif`（與 `--font-cjk` 同 stack）。mapbox-gl 預設已是 `'sans-serif'`（中文本來就在前端用系統字繪製），這次只是把字型名稱指定成與 UI 相同，**不增加下載或運算負擔**。已實作（R1）：`src/map/MapView.tsx`（主站）與 `src/bbox/BboxSelectorApp.tsx`（bbox 工具）以 `MAP_LOCAL_IDEOGRAPH_FONT`（= `FONT_CJK`）設定。embed（`src/embed/EmbedApp.tsx`，MapLibre）與分析卡片頁（`src/card/`，MapLibre）未設定——是否需要未驗證。
- **T-2 字級與 halo**：POI 名稱 z10 10／z14 12；計數徽章 11／13 Bold；halo 1.25px、底圖色（暗 `rgba(15,23,42,0.92)`、淡 `rgba(255,255,255,0.94)`，現況已如此）。viz-library N2（分析標籤 10px 粗體＋3px halo）只用於分析結果。（常數 `LABEL`；R3b 已接線，GFW 計數字級保留 vessel_count step。分析卡片頁的地圖標籤另用 11／12px、halo 1.2／1.4，見 `spec.md` §5.34。）
- **T-3 密度**：POI 名稱 minzoom = max(現值, 13)、`text-allow-overlap: false`；計數徽章保留原出現縮放並可 overlap。廁所 16、垃圾桶 15、回收與遊戲場 14 維持；旅客中心 10 → 13。
  - **例外**：30 天地圖挑戰 Day 6「1932 臺北市町界」（`mapchallengeDay06Taipei1932`）町名 z12 起（`MAPCHALLENGE_DAY06_TAIPEI_LABEL_MINZOOM`）。町名不是一般 POI，而是本層主體（面＋町名才看得出哪些町名留下）；z12 正好一眼看完整個舊城 74 町，z13 只看得到一半。仍 `text-allow-overlap: false`。2026-11-06 使用者同意；`r3bStyleContract.test.ts` 釘住。

### 3.6 暗／淡底圖差異規則（K-4）

| 隨底圖切換 | 不切換 |
|---|---|
| 點描邊色（P-2）、行政界線色（L-5）、文字色與 halo（T-2）、序列色階方向（viz-library：暗底越亮越多、淡底越深越多）、類別色的淡色版（viz-library C2）、**點／線的暗底亮度下限（C-4）、registry 面透明度（F-1 暗底，2026-11-10 起）** | 半徑、線寬、點透明度、虛線、高度 |

現況有 11 層改線寬、10 層改面透明度、11 層改點透明度（去重共 23 層），拍板後逐層改成只換色（若淡底圖真的需要更不透明，應整體調 F-1 的值，而不是單層例外）。R3a 已處理 registry 線面（`lineFillSpec.test.ts` 的 K-4 測試守門），剩依資料的「保留」層與 hook 圖層。

**K-4 統計例外（2026-11-10 使用者決定）**：行政區統計 choropleth（`regionalStatisticsMap`，約 910 個 key）**兩種底圖同方向**（低 → 高＝淺 → 深，越深越多）；暗底版只調透明度、明度下限與彩度，讓最深一級不沉進底圖。第一版曾在暗底反轉成「暗 → 亮」，使用者看過前後對比後改回（不好第一時間理解、又跟淡底不同）：

| | 淡色底圖（light、streets） | 暗色底圖（dark、Pure Black、衛星等其餘） |
|---|---|---|
| 色階 | `colors`：ColorBrewer，低 → 高＝淺 → 深 | `darkColors`：同方向淺 → 深；合成到暗陸後 OKLab 明度約 0.80 → 0.50、彩度遞增，最深一級用中低明度、高彩度的飽和色（不用近黑深色） |
| 雙向（PuOr） | 近 0 淺、兩端深 | `PU_OR_6_DARK`：同方向，近 0 最淺、兩端最深最飽和 |
| 政黨色（藍綠差、依政黨得票率、最高黨類別） | 不分底圖 | 不分底圖（不動，基準登記 `statistics-party`） |
| 填色透明度 | 滑桿值（預設 0.55） | 滑桿值（預設 0.75）；斜線同滑桿值 |
| 圖例說明 | 「淺 → 深」「最淺／最深」 | 同左（不依底圖換說法） |
| 描邊 | F-2 底圖色細縫 | 同左（不另加淺色描邊，見下） |

單一來源：`src/data/statisticsVisuals.ts`（`THEMES[*].darkColors`、`statisticsVisualColors(…, { isDark })`、`statisticsDefaultOpacity`）；地圖與圖例都經 `statisticsRenderRecipe(…, { isDark })`，換底圖時已開啟的統計圖層即時換色。門檻見 §3.9 C-2。

**透明度滑桿（2026-11-10 使用者決定）**：滑桿顯示的就是實際填色透明度，拖動的值直接套用，不做底圖換算。預設值跟底圖走（淡 0.55、暗 0.75）：使用者**沒動過**某個統計圖層的滑桿時，換底圖會把滑桿一起換成新底圖的預設值；**動過**就保留他的值（`regionalStatisticsMap` 記住每個 key 上次自動寫入的預設，目前值不等於它即視為動過）。主站分享網址不記圖層參數；embed 與會員場景記的是滑桿值（＝實際透明度），語意不變。

**不加淺色描邊**：F-2 已拍板統計面用 1px 底圖色細縫（有值）＋中性灰（無值）。淺色描邊會讓每條行政界都變亮、和最淺一級搶視覺，也違反 F-2；最深一級改靠彩度與明度和底圖分開。

### 3.7 顏色

- **K-1 `LAYER_COLORS` 的角色**：圖層的**識別色**（側欄 icon、單色圖層的預設 paint 色、圖例標題色塊）。單色圖層的 paint 主色必須等於 `LAYER_COLORS`（R4 前 13 層不一致，R4 已把 manifest 的 `color` 改成地圖暗色版主色）。拍板 B：**以地圖現在的顏色為準**：`LAYER_COLORS` 改成地圖的暗色版主色；若地圖暗淡不同色，圖例色票跟著暗淡切換（醫療 5 層：暗 `#e53935`／淡 `#c62828`）；類別或序列圖層的 paint 用自己的色票，`LAYER_COLORS` 只當識別，不要求出現在 paint。
- **K-2 類別色與序列色分工**：拍板**不採用**「一般圖層 ≤ 7 類＋其他」的限制：一般圖層的類別數與配色維持各層自訂（例：非都市分區 12 類照舊）。**2026-11-10 補充**：「類別、無外部語意」的新配色從共用類別色盤 C-5 取（§3.9），不要另挑；既有圖層只有同色相深淺區分、在暗底分不開的（警察、法院、檢察署）改用 C-5，其餘照舊。**不做自動縮減**：程式不得自動把少數類別併成「其他」或自動減色；某層要縮減類別，由該層在自己的色票與圖例中明確定義（2026-09-28 使用者確認）。viz-library C2 只約束分析結果；統計圖層仍照 `statistics-layer-guidelines.md` §4。
- **K-3 語意色不可挪用**：`spec.md` §3.5 STATUS（即時綠、警告橘、錯誤紅）與 §3.15 災害語意色只給狀態與警報；資料類別不得用這幾個色號表達一般分類。紅色保留給警報，一律搭配圖示或文字。拍板 B：**只寫成規則**，不加自動 guard，靠 review 把關。

### 3.8 全國視角可見性（2026-10-31）

使用者要求「拉遠後要知道東西在哪裡」。四國共用；盤點與分批計畫見 PR 描述（南韓 32、英國 62、台灣＋日本 257 列）。

- **V-1 全國視角一定看得到**：開著的圖層在「國家全覽縮放」（台灣 z7、日本 z5、英國 z5.5、南韓 z6、加拿大 z3.5、愛爾蘭 z6、菲律賓 z5、越南 z5、中國 z3.4）必須畫出東西。< 1 萬點直接畫點；≥ 1 萬點畫熱區（P-4）；交通、能源等骨幹點線優先直接畫，太多時低縮放只畫主要類別（例：電廠低縮放只畫大型、太陽光電從 z8 起）。做不到的登記例外並附提示（V-3）。
- **V-2 縮放連續**：同一層各子圖層的顯示區間要接續，layer 最早出現縮放不得比圖磚 minzoom 晚超過 1 級（低縮放熱區＋高縮放點算接續）；有理由（例：行政界、z4 起的密度網格）要登記。契約測試 `src/map/__tests__/visibilityContract.test.ts`（ratchet：既有違規列基準、只准減少）。
- **V-3 看不到時要說明**：圖層開著、但目前縮放不畫或視野內沒資料時，擴充既有視野提示卡（spec §5.42，不另做元件）顯示「放大到 zN 顯示」；資料只在局部（例：倫敦）時給「前往有資料處」。規格見 [spec §5.42.1](./spec.md)（2026-10-31 使用者選示意「甲」）；局部資料層登記在 `src/data/layerCoverage.ts`，名稱含城市卻沒登記會被 `layerCoverage.test.ts` 擋下。
- **V-4 分類圖例＝可篩選**：圖例有 ≥ 2 個名目類別，就要有類別篩選（多選，spec §5.12）；序位分級不算。類別差異大、各自量大時（例：運動場地 vs 高爾夫、學校各級）拆成子圖層。契約測試同 V-2（判斷：registry paint 以字串 `match` 分 ≥ 2 色、或南韓 `cats` ≥ 2，且規格沒有「資料篩選」類控件）。
- **V-5 面可切成點**：面圖層提供「點／面」切換；行政界、網格、警報區、統計 choropleth 這類區劃面不適用。小而零散的面（墓園、宗教場所、保育區、規劃限制區）預設點。GeoJSON 面前端算代表點；PMTiles 面由 analytics 另出代表點檔。
  - 台灣＋日本 PMTiles 面層（2026-10-31）：登記表 `src/data/repPointLayers.ts`（檔、點數、預設樣式），控件由 `layerParamsSpec` 依表補（樣式、≥1 萬點補熱區顏色、大小）；registry 圖層由 `map/repPointOverlays.ts` 自動產生同 id 的第二個 config（`<sourceId>-points`，顏色、篩選沿用面層），自建 hook／factory 讀同一張表。「面」樣式在面出現前補熱區或代表點；土砂警戒的代表點檔只到 z7，不提供切換、只補熱區。
- **V-6 熱區顏色多樣**：取代 G-2 原「預設一律 magma」，改依主題給預設色盤（表見 §3.4 G-2），同國同主題的熱區層不同色；使用者仍可換。
- **V-7 驗收**：每層在國家全覽縮放截圖一張，確認有東西（點或熱區）或有提示；契約測試只涵蓋 registry overlay 與南韓資料層，其他 hook 圖層靠截圖。

### 3.9 圖層色對底圖的對比（2026-11-10）

稽核（暗底圖統計最高級合成後對比只有 1.05–1.60）後補上的規則。合成一律用 gamma 空間 source-over（Mapbox 實際畫法，已用正式站像素驗證），算法在 `src/map/colorContrast.ts`。

- **C-1 底圖色**：暗陸 `#292828`、淡陸 `#f8f8fa`（正式站截圖實測，常數 `BASEMAP_LAND`）。Pure Black、衛星等其他暗底圖以暗陸近似。注意 `MAP_SEAM.dark #0a0a14` 不是底圖色。
- **C-2 分級色階**（方向與淡底相同：低 → 高＝淺 → 深）：每一級「色 × 預設透明度」疊在暗陸上的對比要**單調**，最淺一級對比 **6–9**（亮但不刺眼），最深一級對比 ≥ **2.2** 且 OKLCH 彩度 ≥ **0.10**（靠彩度與明度兩者和中性灰底圖分開），相鄰級 OKLab ΔE ≥ **4**（目標 8；重新取樣到 2–9 級都要符合）。雙向色階兩端最深（各自 ≥ 2.2、彩度 ≥ 0.10）、近 0 最淺。統計圖層由 `statisticsDarkRamp.test.ts` 逐 render key 驗；實測（暗底、0.75）：最深一級 2.24–2.61、彩度 0.118–0.160，最淺一級 7.82–8.45；五級色系相鄰 ΔE 7.5–10.7，所得八級 4.7–9.7。
- **C-3 單層對比下限**：每個圖層「最顯眼主體子圖層」（circle／line／fill／fill-extrusion，排除 glow、outline、label 等裝飾）各色合成到暗陸後對比的中位數 ≥ **3**。契約測試 `src/map/__tests__/contrastContract.test.ts`（ratchet：既有違規列在 `__fixtures__/contrast-baseline.json`，不准新增、不准變差；違規減少時跑 `npm run contrast:baseline` 重產）。涵蓋 registry overlay（`layer-golden/`）與統計；hook 自建、Three.js、heatmap／raster、文字不涵蓋。2026-11-10 C-4 之後基準 152 → 41 筆：點 96 → 2、線 10 → 0、面 22 → 15、政黨色 24 不動（剩餘原因見下）。
- **C-4 暗底點／線亮度下限（2026-11-10，使用者：「點的部分可以修正，現在很多預設會是暗色的」）**：registry 主體 circle／line 的字面色，在該子圖層暗底預設透明度下疊暗陸對比 < 3 時，由 `withDarkContrast()`（`src/map/darkContrast.ts`，`withLineFillSpec` 之後）保留色相、提高 OKLab 亮度到 ≥ 3.15（超出色域降彩度）。
  - 類別（match／case）逐色提亮；提亮後與同層其他色 ΔE < 8 時，依原深淺順序往上錯開，最多再 +0.12 亮度（推到近白會失去色相）。
  - 色階（step／interpolate，以及有彩色色相差 ≤ 45° 的 match）由暗到亮逐級處理：每級亮度 ≥ 原值、≥ 自己的下限、≥ 前一級，且和先前各級 ΔE ≥ min(6, 原本兩色的 ΔE)；本來就夠亮的級不動（不整段壓縮，避免中高段被推成粉彩）。級數多的登記在 `RAMP_FLOOR_FIRST`（isobath 12 級）改成整段亮度線性壓縮，級距平均縮小（相鄰 ΔE 約 1–3）、每級都到 3。
  - **共用或兩套**：提亮後的顏色在淡底預設透明度下對比也 ≥ 3、且不在 `LIGHT_KEEP`（品牌色：台塑、中油；選舉陣營色）時，兩種底圖共用新色（45 層）；其餘只換暗底、淡底維持原色（198 層；2026-11-10 不可達維持原色後重算）。實測同色相在兩底都 ≥ 3 的範圍很窄：透明度 0.75 以下不存在，0.85 時只有 OKLab L≈0.77 一帶，所以多數層是兩套。
  - **提亮基準是規格預設參數**（`layerParamsSpec` 的 default，不是 paint 裡的 `??` 後備值、也不是使用者當下的滑桿值）：拖低透明度滑桿只會淡化、不會改色，地圖與圖例對照用同一份基準。
  - **目標不可達時維持原色**（2026-11-10）：子圖層預設透明度低到連白色疊暗陸都到不了 3.15（約 0.35 以下，例：選舉精度外環、汙染裁處點、警察等時圈線、臺鐵站範圍點）時不提亮——提亮只會把各類別都推成白、抹掉資料色（K-2 不自動減色）。這些層留在 C-3 ratchet。
  - 讀資料的顏色（`["get","color"]`）、裝飾子圖層、面不處理。圖例 `SwatchDot`／`SwatchLine` 由 `LegendPanel` 的 `LegendLiftCtx`（`legendLiftMap()`）換成同一份對照；手寫色票（非 legendKit）的圖例不會自動同步，警政司法已改。
  - 剩下 1 個點層：`pollutionPenaltyMobile`（透明度 0.33，連白色都到不了目標，維持行動污染源綠色，只能靠透明度）。`pollutionPenaltyGeneral` 2027-01-02 起改為一般 0.6、高額 0.9 並換 C-5 色。
  - 剩下 15 個面層：背景／覆蓋面在 0.3–0.5 透明度下中位數本來就難到 3（噪音管制、航空噪音、工業設施、植被、Day 4／6／8 等），以及警察等時圈（色階一半是低重疊的暗紅）；面不設 3 的硬門檻，維持 ratchet。
- **C-5 類別色盤 `MAP_CATEGORICAL`（2026-11-10）**：`mapStyleScale.ts`，暗／淡各 8 色、同色相；順序即挑選順序（貪婪法，前 n 色彼此最遠）。暗底版 0.85 疊暗陸 ≥ 3.15，淡底版 0.85 疊淡陸 ≥ 3.4；中性（其他）用 `MAP_CATEGORICAL.neutral`。

  | # | 暗底 | 淡底 |
  |---|---|---|
  | 0 藍 | `#2d82ff` | `#216bff` |
  | 1 朱紅 | `#ef4614` | `#d93c0f` |
  | 2 青 | `#00daff` | `#003e5d` |
  | 3 琥珀 | `#ffa41b` | `#652800` |
  | 4 洋紅 | `#d749c7` | `#c23fb4` |
  | 5 藍綠 | `#00b6a6` | `#006057` |
  | 6 綠 | `#0c9743` | `#07873a` |
  | 7 薰衣草 | `#978fff` | `#4840e0` |

  OKLab ΔE（×100）最小值：前 4 色一般 19.8／17.7（暗／淡），紅綠色弱 protan 21.8／13.4、deutan 15.4／14.8、藍黃 tritan 18.0／18.2；6 色一般 14.4／11.5、色弱 ≥ 7.7；8 色一般 12.2／10.0、色弱 ≥ 6.2。所以**4 類以內完全達到 ΔE ≥ 15 的目標，5 類以上一般視覺仍 ≥ 10，色弱模擬會降到 6–9，要靠大小或圖例補**。
  套用（`src/map/justiceTierColors.ts`，地圖、圖例、popup 共用）：警察 總署 2、縣市局 3、分局 6、派出所 0、專業警隊 1、保安 4、其他中性（一般 ΔE 暗 16.2／淡 16.9，色弱 ≥ 6.1）；法院 最高 3、高等 4、地方 7、高等行政 2、智財商業 1、少家 6（一般 17.7，色弱 ≥ 8.1）；檢察署 最高 3、高等 4、地方 7（一般 17.7，色弱 ≥ 8.1），**形狀用外圈**：院檢常在同一處且同級同色，檢察署改空心圈，內緣比同級法院大一道底圖色間隙（1.2–2.5px），圖例也畫圈（2027-01-02 使用者選 A2；`pointSpec` 豁免標準描邊）。裁處介質（`pollutionTypes.ts` `pollutionMediumColor`，地圖、圖例、popup 共用；2027-01-02 使用者選 B）：水污 0、廢棄物 3、毒化物 4、土污 6、噪音 1、其他中性，空污用中性灰 暗 `#cbd5e1`／淡 `#334155`；白框（淡底深框，2px 不透明）只表示連續處罰／停工，用獨立子圖層 `critical-frame` 畫在所有點之上、和填色隔 1px 細縫（同址多筆會互相蓋住，且白框貼著空污淺灰分不出來）。量最多的一階維持機關原色相（派出所藍、地方法院／地檢署紫）；重要階層原本就較大（半徑係數），不另加亮。

### 3.10 統計呈現方式：比例圓、點密度（K-6，2026-11-11）

設計提案 Q-A 方案 2、Q-C 照表（使用者 2026-11-11 拍板；可選清單規則見 [`statistics-layer-guidelines.md`](../statistics-layer-guidelines.md) §7）。統計 choropleth 展開後有「呈現方式」（面量圖／比例圓／點密度），預設一律面量圖。

- **位置**：每個行政區一個圓，放在面內代表點（`src/map/interiorPoint.ts`，保證落在面內，不用可能掉到區外的幾何中心）。
- **大小**：圓面積正比於數值（半徑 ∝ √值）；半徑是固定螢幕 px、不隨縮放（拉近時圓自然分開）。最大半徑依層級：縣市 28、鄉鎮市區 20、村里 9 px。最大圓對應「本期觀測最大值往上取整到 1／2／2.5／5 × 10ⁿ」，換期別只有跨過取整級距才縮放。
- **只畫正值觀測**：缺值、遮蔽保留原本的斜線面層（不畫成 0 大小的圓）；觀測值 0 不畫圓，圖例寫明。大的先畫、小的疊在上面（`circle-sort-key`）。
- **實心／空心**：單獨顯示＝實心（該指標色階最深一級、透明度＝滑桿）＋白色細邊；有其他開著的統計面量圖時＝空心圈（暗底白圈、淡底 `#1f2937` 圈，外墊一圈 3.5 px 反差 halo），不蓋掉底下的顏色。圖例跟著換實心／空心。
- **同時最多一層非面量圖（比例圓或點密度）**：任何寫入（面板、`pm=` 網址、場景、Agent）把第二層切成比例圓／點密度時，原本那層自動改回面量圖，新那一層的控制區顯示一行說明（`statisticsPresentationStore.ts`）。面量圖照「單一／可重疊」規則可同時好幾層。
- **圖層順序**：比例圓永遠在所有統計面之上；之後才開的統計面插在比例圓之前。
- **點擊**：圓帶與面相同的 properties，點圓開同一個區域統計 popup、選取外框（`gisClickRegistry` regionalStatistic 排在 fill 前）。
- **網址**：`pm=<key>:circle`／`pm=<key>:dots`（逗號分隔），只記開著而且不是預設值的層。
- **圖例**：圖例只負責顯示（不放切換、不寫「呈現：比例圓」）；比例圓時色階列換成三圓套疊（LG-5，`LegendNestedCircles`）＋「圓面積代表數量」，固定門檻說明換成「最大圓對應本期最大值往上取整」。
- **範圍限制**：台灣縣市／鄉鎮市區／村里；外國層與統計區先不開放。

**點密度**（2026-11-12，`src/map/statisticsDots.ts`；只給鄉鎮市區與村里的人／件／戶計數，見 guidelines §7）：

- **一點＝N**：N＝本期全圖總量 ÷ 點數上限 `DOT_BUDGET`（6 萬點），往上取到 1／2／5 × 10ⁿ，至少 1。只由目前資料決定（重新整理、分享網址看到的一樣）；人口類總量逐年變化小，換期別通常不跨級距、N 不變。比較模式左右期別不同時兩張圖共用較大的 N（§3.11）。
- **各區點數**：值 ÷ N 的整數部分，餘數大於該區代碼雜湊出的固定門檻 u 就多一點。u 不隨期別變 → 點數對值單調、換期別只增減尾端的點；不足一點的小區約有「餘數」比例會分到一點，不會永遠 0 點。圖例寫明。
- **點位**：第 i 點只由「區代碼＋i」的種子決定：依面積（cos 緯度校正）選一塊面（含離島），在那塊面的外框內均勻取點、奇偶規則扣掉洞，落在面內才收（最多 64 次，退回面內代表點）。平移、縮放、換期別、重新整理都不跳。幾何直接用統計資料已帶的參考邊界（與面量圖同一份物件，不另抓），取樣器與點位依幾何物件快取。
- **只撒有觀測值、> 0 的區**：缺值、遮蔽保留原本的斜線面層，不撒點也不當 0。
- **計算**：每片約 12 ms 就讓出主執行緒（2026-11-12 量測：鄉鎮人口 4.6 萬點 CPU 約 180 ms、主執行緒最長卡 18 ms；村里 4.6 萬點約 360 ms），計算中註冊 loadingRegistry；算好前保留上一份點，不閃白。
- **畫法**：點 source `<key>-dot-points`、circle 層 `<key>-dots`，顏色＝該指標色階最深一級（暗淡底各自的色階）、透明度＝滑桿、無描邊。點半徑隨縮放微調（z5 0.6 → z8 1 → z11 1.6 → z14 2.4 px）——**R2「點半徑固定」的正式例外（使用者 2026-11-12 決定）**：點密度的點不是資料點位，全國視角好幾萬點要小、拉近要看得見。lint `pulse/no-zoom-circle-radius` 只對 `src/map/statisticsDots.ts`（`statisticsDotPaint`）豁免，名單在 `eslint.config.js` 的 `ZOOM_RADIUS_EXCEPTIONS`；其他點圖層照 R2。面量填色關掉（fill 保持 visible、透明度 0），細縫換成淡淡的行政區界（`BOUNDARY_GRAY`，暗 0.28／淡 0.22、0.6 px）。點層排在所有統計面之上。
- **點擊**：點本身不進點擊登記（不是實際地點）；點到區內任何地方命中透明的面，開原本的區域統計 popup，數值不變。

### 3.11 左右比較（K-7，2026-11-11）

UI 規格見 `spec.md` §5.45；設計與分期見 [`docs/features/compare-mode/DESIGN.md`](../features/compare-mode/DESIGN.md)。圖層樣式這邊只有幾條：

- **右圖的圖層樣式＝左圖**：同一套 attach／hook 掛到第二張地圖，配色、透明度、暗淡底規則（§3.6、§3.9）全部共用；透明度滑桿一次改兩側。
- **P1 支援分左右的層**：古地圖六層、統計（面量圖、比例圓、點密度）。其他層一律只畫在左側並在圖層列標示，不靜默消失。
- **統計左右不同期別／細項**：右側選擇存在 `regionalStatisticsStore` 的 `key::R`（不寫 localStorage），左側換指標就丟掉右側選擇。比例圓左右期別不同時，兩張地圖共用較大的參考值（同大小的圓左右代表同一數量，§3.10）；點密度同理共用較大的「一點＝N」。
- **圖例**：仍一個面板；色階相同時一份並列左右期別，細項讓門檻不同才拆兩份（`spec.md` §5.32）。

---

## 4. 圖例（legend）規格

### 4.1 現況

> 下表是 **R1 前（2026-09-28）** 的狀態，字型、淡色字、標題三項已由 R1（#391）修掉：面板容器改 `FONT_CJK`、`StatisticsLegend` 改 `useLegendTheme()`、163 個標題改「中文＋英文小字」；面板底暗 `SURFACE.strong`／淡 `LIGHT.surfaceStrong`。表內行號已失效。

| 項目 | 現況（R1 前） |
|---|---|
| 面板 | 右下 200px、收合預設、Agent 分析結果自動展開並排最上（`LegendPanel.tsx:674–770`） |
| 字級 | 9px（`FONT_SIZE.xs`，222 個 SSR 圖例都有）、10px（`FONT_SIZE.sm`，20 個） |
| 字型 | **面板容器 `fontFamily: FONT_DATA`（`LegendPanel.tsx:728`）**，只有標題鈕是 `FONT_CJK`——中文標籤繼承到等寬字，違反 `spec.md` §4.1 規則 1 |
| 色票尺寸 | 29 種：`10×10` 圓 107、`10×10` 方 37、`9×9` 圓 31、`8×8` 方 14、`8×8` 圓 11、`14×10` 9、`12×12` 圓 5… |
| 淡色 | 子圖例用 `LIGHT_LEGEND` 手刻色（§10.3 已列）；**`StatisticsLegend` 直接用 `COLORS.textDefault`（`StatisticsDetails.tsx:375`），淡色底圖時仍是暗色主題的淺字**，320 個統計圖例都受影響 |
| 標題語言 | 37 個子圖例標題是「英文大寫＋中文」（如 `MEDICAL 醫療據點`、`RELIGION 宗教`），與 §6.1「中文優先」不符（R1 實際轉換時共 163 個標題有英文大寫，含「中文＋英文大寫」；已全部改完） |

圖例型別（`summary.legendTypes`，2026-09-29 重產值）：

| 型別（腳本分類） | 數量 | 代表 |
|---|---|---|
| 方塊色階列＋遮蔽斜線 | 321（統計 320＋1） | `StatisticsLegend`（斜線僅 agri／social recipe 顯示） |
| 圓點類別 | 118 | `religionTemples`、`tourAttractions` |
| 方塊類別 | 48 | `aviationNoiseZones`、`ecoNetworkZones` |
| 漸層 | 18 | `urbanHeat`、`realEstateRentalGrid`、`windField` |
| 圓點＋方塊 | 16 | `schools`、`funeralFacilities` |
| 線型 | 6 | `osmPowerLines`、`waterCanals`、`roadCongestion`、`freewayCongestion` |
| 大小＋圓點 | 5 | `powerPlants`、`performingVenues`、`commonRegistrationAddresses`、`osmSubstations`、`globalEvents` |
| 圓點＋虛線 | 2 | `maritimeBoundary`、`typhoonTracks` |
| 圓點＋方塊＋線 | 2 | `forestCompartments`、`gasStationCpc` |
| 漸層＋大小＋圓點 | 2 | `earthquakes`、`earthquakesGlobal` |
| 漸層＋圓點／漸層＋方塊 | 各 1 | `riverLevel`／`officialNoiseMonitoring` |
| 大小＋圓點＋方塊＋線 | 1 | `policeStation` |
| 純文字說明 | 3 | `aqiImagery`、`gfwFishingEffort`、`jpWaterFloodHazard`（色階來自 runtime 資料，SSR 取不到） |

沒有雙變量圖例（viz-library V3 已決定不用 3×3 bivariate）。

### 4.2 各型規格（2026-09-28 拍板）

共通結構：**標題列 → 內容列 → 註記 → 來源（可選）**。

| 元素 | 規格 |
|---|---|
| 標題 | 拍板 LG-11：**中文在前、英文小字在後**，同側欄主題標題（`spec.md` §5.5，`splitThemeTitle()` 拆中英）：中文 `FONT_SIZE.sm` 10px、`FONT_WEIGHT` 600、`textStrong`；英文 `FONT_SIZE.xs` 9px、`textDim`、`FONT_CJK`、字距 0.3、**不轉大寫**、baseline 對齊、gap 4、標題下距 4。例：`MEDICAL 醫療據點` → `醫療據點 Medical`。沒有英文名時只顯示中文 |
| 列標籤 | 9px `FONT_CJK`、`textMuted`；數字與單位用 `FONT_DATA`＋tabular-nums |
| 註記（方法、缺值、來源） | 9px、`textDim` |
| 組間距 | 10px；列間距 2–4px；色票與文字間 6px |
| 數值格式 | viz-library N1（≥1 萬寫「1.2 萬」、千分位、百分比 1 位、必寫單位、缺值寫「無資料」） |

| 型 | 色票 | 對應圖層 |
|---|---|---|
| **LG-1 點類別** | 10×10 圓，1px 描邊同 P-2（暗 `#e5e7eb` 0.45、淡 `#ffffff`；2026-11-10 起） | circle 類別色；色號與 paint 同一常數 |
| **LG-2 面類別** | 12×10 方、圓角 2；只畫外框的面用 2px 同色框（`SwatchSquare outline`） | fill 類別色 |
| **LG-3 序列分級** | 等寬方塊列（每級 1 格，高 8），下方標實際分界數字；或連續漸層條高 8、滿寬 | 同一組 breaks／colors（統計走 `statisticsLegendRows`，同源） |
| **LG-4 線型** | 20×線寬（最少 2px）的線段；虛線用同一 dasharray | line；線寬用 L-1 的 z14 值等比縮小 |
| **LG-5 大小** | 3 個圓（小／中／大），直徑 = 地圖 z14 實際直徑，標值 | 資料驅動半徑（M3） |
| **LG-6 icon** | 與地圖同一 sprite 圖示 14px | symbol icon |
| **LG-7 缺值／遮蔽** | 16×12 斜線，同地圖 pattern | 統計 suppressed、N1 缺值 |
| **LG-8 熱區／影像漸層** | 漸層條＋兩端「低／高」＋單位；熱區漸層讀 `state/layerPalette.ts`（與地圖同一色盤、依底圖暗／淡），一個圖例管多層且色盤不同時各畫一條並標層名 | heatmap、raster |
| **LG-14 合成色**（2026-11-10） | 面類別（LG-2 實心）與序列分級（LG-3 方塊列）畫「色 × 圖層**目前**填色透明度 × 底圖陸地色（C-1）」的合成色，不透明，外加 1px 面板邊框（`legendTheme.border`）；透明度很低時色塊接近底圖色，但邊框讓位置仍看得到。透明度跟滑桿與底圖即時變 | 一般圖層：`LegendPanel` 以 overlayRegistry 中**目前畫著**的 fill 子圖層（多尺度只看選中的尺度、V-5 點模式時面隱藏不算、略過 hit／hatch 等裝飾子圖層）`paint(isDark, overlayParams)` 求出的 `fill-opacity`（含 `opacityParam`）經 `LegendFillOpacityCtx` 傳入；統計：`statisticsFillOpacity`。透明度是表達式、hook 自建或 3D 圖層查不到時維持原色票；呼叫端自己傳 `opacity` 的色票也維持原畫法。一張圖例管多個面圖層時，整組色票用第一個開著且查得到的成員的透明度（`legendFillOpacity`），不逐列各算（2026-11-10 使用者決定，POLICIES G5） |

元件：`legendKit.tsx` 的 `LegendTitle`／`LegendRow`／`LegendNote`／`LegendNum`／`Swatch*`、`useLegendTheme`、`useLegendCompact`、尺寸常數 `LEGEND_SWATCH`（`spec.md` §5.32）。LG-5 大小：`LegendSizeRow`（點大小三圓並排）、`LegendNestedCircles`（三圓套疊，統計比例圓 §3.10；統計點密度用 `SwatchDot` 一列＋「一點＝N」）；LG-6 icon 目前只有方向箭頭 `SwatchArrow`（R6 段 3，`LEGEND_SWATCH.icon = 14`），其他 sprite 逐層做時補。

**暗／淡**：色票色必須用**與地圖同一邊**的 hex（`LegendContext.isDark` 已提供）；文字色一律走 `useLegendTheme()`，不直接用 `COLORS.*`。

**常駐與收合**（LG-9）：
- 必須有圖例：顏色或大小有編碼資料的圖層（類別 ≥ 2、序列、大小）；單色圖層可省略（標題色塊即可），但要在 manifest 以 `legend: null` 登記理由（`layerConsistency` ledger）。
- 面板可整體收合（使用者控制），預設收合維持；分析結果出現時自動展開一次（現行為）。
- popup 開啟時圖例轉精簡版：只留標題＋色階（viz-library G1／G2，現只套用在分析結果；提案擴及一般圖層）。
- 圖例內的註記與來源可收合；色階、分界數字、單位不可收合。

### 4.3 與圖層樣式不一致的圖例（29 個）

> **R4（2026-09-30）已處理**：28 個對齊（形狀、色票、暗淡），色票引用與 paint 同一常數（`src/map/layerPaintColors.ts`、各 `src/data/*Types.ts`）。盤點仍列 3 個（`facPrimary`、`parkingOnstreet`、`powerPlants`）：顏色寫在 feature 屬性（`facilityFuelColor`／`fuelColorOf`／空位率色階），圖例與 hook 讀同一張色表，盤點腳本讀不到屬性色，接受為已知限制。「暗淡只有一套」中有 8 個其實是外框線造成的盤點誤報（R3a 已修腳本）；分級面／網格外框的圖例描邊改用 `mapSeamColor`，與 R3a 地圖同源。細節見 `docs/features/map-layer-restyle/R4-report.md`。

來源：`legends[].issues`（2026-09-29 重產，R4 前的清單）。分四類；「另有 hook 可能覆寫 paint」的需人工在瀏覽器確認哪一邊是實際畫面。

| 類 | 圖例 id |
|---|---|
| 形狀不符：面圖層用圓點 | `buildingsGba`、`propertyValueGrid`、`urbanFormGrid` |
| 形狀不符：點圖層用方塊 | `fireHydrants`、`govServiceOffices`、`noiseEnforcementEvents`、`soundCameraLocations` |
| 形狀不符：線圖層用點／方塊 | `osmBridgeCarriers`、`osmRoadDrive` |
| 色票不在圖層 paint（確定） | `medHospital`（醫療 5 色全不同）、`officialNoiseMonitoring`（2/9）、`propertyValueGrid`（缺值灰 1/10）、`mountainRescueIncidents`（1/10） |
| 色票不在 registry paint（hook 可能覆寫，待確認） | `facPrimary`（9/11）、`gasStationCpc`（12/14）、`livestockFarmPig`（全部）、`parkingOnstreet`（1/6）、`pollutionPenaltyCritical`（3/11）、`powerPlants`（9/10） |
| 地圖主色暗淡不同、圖例只有一套 | `companyCapitalGrid`、`ecoNetworkZones`、`forestCompartments`、`industrialParkBoundaries`、`industrialParkComparison`、`jpAccommodationDensity`、`medHospital`、`newsEvents`、`ooklaPerformanceGrid`、`realEstateRentalGrid`、`schools`、`waterCanals` |

原列的「統計 320 個圖例淡色時文字色錯、37 個英文大寫標題、面板容器等寬字」三項已由 R1 修掉。

---

## 5. 組合範例

| 組合 | 地圖建議值 | 圖例 | 現有代表圖層（R1 前現況；點類 R2 後已改成固定階） |
|---|---|---|---|
| 點＋類別色 | M 階 4.5（固定）、描邊 P-2、0.85 | LG-1 圓點列 | `religionTemples`（R2 前 4.5／5.5、描邊 0.8 暗黑淡白、0.8，9 類；R2 後 M 4.5、底圖色描邊） |
| 點＋單色（識別色） | M 階 4.5、主色＝`LAYER_COLORS`（K-1：取地圖現色） | 可省略或 LG-1 單列 | `playgrounds`（R2 前 5.1／6、描邊 1.2、0.85；R2 後 M 4.5） |
| 點大小＋大小圖例 | 目標 M3 泡泡 rMin 4／rMax 28、0.75（未實作：泡泡目前保留原半徑） | LG-5 三圓（尚無元件） | `performingVenues`（3–14、描邊 1、0.85） |
| 密集點 | S 階 3（固定）、0.75、z<10 熱區 | LG-1 | `fireHydrants`（R2 前 0.8／1.6，過小；R2 後 S 3） |
| 線＋類別色 | 標準 1／2、0.85、round | LG-4 線段 | `osmPowerLines`（0.35–2.1、0.24–0.56、海纜虛線 `[2,2]`） |
| 行政界線 | 強調／標準／細、中性灰暗淡切換 | 不需 | `countyBoundary`（1.9／2.4、0.85、round） |
| 面＋序列色階（統計） | 0.55、1px 底圖色縫 | LG-3 方塊列＋分界數字＋LG-7 | 統計 320 層（0.55；R1 已改 1px 底圖色縫＋缺值／遮蔽斜線） |
| 面＋類別色（分區） | 0.35、1px 同色外框 | LG-2 方塊 | `aviationNoiseZones`（0.18、外框 0.88／1.57） |
| 背景參考面 | 0.15、0.5px 灰 | 不需 | `nonUrbanZoning`（線 0.21） |
| 網格＋序列色 | 0.7、空格不畫、0.5px 縫 | LG-3 漸層或方塊 | `realEstateRentalGrid`（0.7、格線 0.3 暗白淡黑） |
| 3D 擠出 | 0.85、高度＝顏色指標 | LG-3＋高度說明 | `buildingsGba`（面 0.75，extrusion 預設關） |
| 熱區 | 依主題預設色盤（可換色盤，G-2／V-6）、0.8（多層 ×0.7）、radius 12／20 | LG-8 漸層 | `medClinic`；自有色例外 `powerPoles`（hook 設定，非字面） |
| 影像 | 0.7、nearest | LG-8 漸層 | `urbanHeat`（0.75、9 色 diverging） |
| 文字標籤 | 10／12、halo 1.25 底圖色 | 不需 | `playgrounds` label（10／11.5、1.25） |

---

## 6. 調整工作流

逐層調整時的 checklist（一次一層或一個家族，一個 PR 可含多層）：

1. **查現況**：`layers.<key>` 的 `evidence`、`sublayers`、`params`、`legend` issues。
2. **改 paint**：照 §1.2 改 `overlayRegistry.ts`／hook／factory；數值一律引用 `src/map/mapStyleScale.ts` 的常數或 helper，不散落字面值。**點的大小改 `src/map/pointTiers.ts` 的階，不改 `overlayRegistry.ts` 字面值**（會被 `withPointSpec` 覆寫）；hook 點用 `pointRadius()`／`pointStrokePaint()`。
3. **改控制項**：預設值、範圍改 `layerParamsSpec.ts`；透明度滑桿必須影響全部主體子圖層（四鐵則 1）。
4. **同步圖例**：色票用同一個常數、同一邊（暗／淡）、同一 breaks；形狀照 §4.2 對應表；文字走 `useLegendTheme()`。
5. **截圖比對**：All Off → 單開 → 暗／淡 × z10／z14 四張；改前改後並排存到 `docs/features/<slug>/`（或 PR 描述）。
6. **重跑盤點**：`npm run design:audit-layers`，確認 JSON diff 只動目標層、`legends[].issues` 減少。
7. **黃金快照**：`overlayRegistry` 改動會讓 `layerGoldenSnapshot.test.ts` 紅，確認 diff 後重產 fixture（`npx vite-node scripts/preprocess/dump-layer-golden.ts`）。
8. **guard**：點圖層已有 `pointSpec.test.ts`、`hookPointSpec.test.ts`，圖例有 `legendKit.test.ts`（§1.3 第 6 步）。其他規則若可機械檢查（例：`fill-outline-color` 禁用、描邊色只能是兩個值、暗淡不得改寬度），在 `layerUxPolicy.test.ts` 加 ratchet（現況違規列 backlog，只減不增），不要一次改完全部。
9. **更新本檔**：§2 數字以重跑結果為準；§7 備註欄記下已完成的圖層家族與 PR。

---

## 7. 拍板結果（2026-09-28）

使用者在比較頁（[`map-layer-picks.html`](./map-layer-picks.html)）逐題選定。P-7–P-9 是 2026-09-28／29 套用時追加的決定。§3、§4 內文已改成拍板版；本表是索引與原話紀錄。

| 代號 | 題目 | 拍板 | 使用者補充／備註 |
|---|---|---|---|
| **P-1** | 點尺寸三階 | **B**：固定 S 3／M 4.5／L 6.5，不隨縮放 | R2 完成：registry 192 層（#392）＋hook 122 層（#396、#398），`pointTiers.ts`＋`pointSpec.ts`；2026-09-29 拍板 11 個 hook 層改 B；泡泡 registry 38＋hook 16 層待 M3 正規化 |
| **P-2** | 點描邊 | **A**：暗 `#0a0a14`／淡 `#ffffff`，1px，47 層白框全改 | R2 全部完成（registry＋hook）；依屬性變化的描邊（資料編碼）保留，見 §3.1。**2026-11-10 使用者同意調整**：暗底改淺色細環 `#e5e7eb` 0.45（資料編碼描邊的點維持 `#0a0a14` 0.8），見 §3.1 P-2 |
| **P-3** | 點不透明度 | 同意：0.85；依密度 0.8／0.75／0.6 | R5 已套用（滑桿預設依點數） |
| **P-4** | 密集點門檻 | 同意，**改用熱區** | 「想要不要是聚合，可以是熱區的形式來顯示」 |
| **P-5** | icon 使用條件 | 同意 | R2：變電所固定大小，超高壓 L 13px、一般 M 9px |
| **P-6** | 選取與裝飾 | 同意，**逐層檢視 92 層** | R2：registry 即時 5 層保留並限制；其他光暈透明度 0（保留當點擊範圍）；hook 即時層各自限制，見 §3.1；泡泡即時層半徑未設上限 |
| **L-1** | 線寬三階 | 同意：細 0.5／1、標準 1／2、強調 2／3.5（z10／z14） | 線仍隨縮放（點不隨縮放，見 P-1） |
| **L-2** | 虛線語意與值 | 同意 | |
| **L-3** | 端點接合 | 同意 | |
| **L-4** | 線透明度 | 同意 | |
| **L-5** | 道路 vs 邊界 | 同意 | |
| **L-6** | 線外框 | **不要外框** | |
| **F-1** | 面透明度三階 | 同意 | **2026-11-10 使用者決定**：統計 choropleth 暗底預設 0.75、滑桿顯示實際值（§3.6 K-4 統計例外）。**2026-11-10 使用者同意調整**：registry 面暗底 0.7／0.5／0.3／0.8（§3.3 F-1 暗底）；Day 9 城鄉暗底 0.85（原「維持 0.55」一併重開） |
| **F-2** | 面外框 | 同意（統計 renderer 一起改，影響 320 層） | |
| **F-3** | 缺值表示 | **A**：統一成 N1 透明底＋細斜線 | R1 完成；遮蔽改交叉斜線以與缺值區分（2026-09-28 使用者確認） |
| **F-4** | 3D 擠出 | 同意 | |
| **G-1** | Three.js 圖層 | 同意＋**新增「基本點線面」模式，預設 Mapbox，可切回 Three.js**；**2026-10-05 修訂**：預設＝移動物件立體、其他平面，每層「立體效果」toggle；電廠／變電所 Bloom 測試層維持原樣 | 「想要是 three.js 的圖層，都可以返璞歸真，還是要回到最基本的點 線 面，有這個切換選項……預設是 mapbox 的元件」 |
| **G-2** | 熱區 | 同意 | |
| **G-3** | 網格 | 同意 | |
| **G-4** | 影像 | 同意 | |
| **T-1** | 地圖字型 | 同意（條件：不增加系統負擔） | 查證：mapbox-gl 預設已在前端用系統字畫中文，只是把字型名稱指定成與 UI 相同，不增加負擔 → 採用。R1 完成（`MapView.tsx`、`BboxSelectorApp.tsx`）；embed 未設 |
| **T-2** | 標籤字級與 halo | 同意 | |
| **T-3** | 標籤密度 | 同意 | |
| **K-1** | `LAYER_COLORS` 角色 | **B**：以地圖現色為準，圖例跟著暗淡切換 | |
| **K-2** | 類別／序列分工 | **不採用** | 「不同意」；「各層自己決定，如果要縮減也要自己縮減，而不是顏色自動縮減」。**2026-11-10 使用者同意調整**：新增共用類別色盤 C-5（不縮減類別），警察、法院、檢察署改用；新圖層的無語意類別色從 C-5 取 |
| **K-3** | 語意色保留 | **B**：只寫成規則，不加 guard | |
| **K-4** | 暗／淡切換範圍 | 同意：只換色（23 層要改） | **2026-11-10 使用者決定**：統計 choropleth 為例外，暗底版只調透明度（0.75）、明度下限與彩度，色階方向兩種底圖相同（淺 → 深，越深越多），見 §3.6 K-4 統計例外。**2026-11-10 使用者同意調整**：registry 面透明度改分底圖（F-1 暗底）；點／線暗底可換亮度（C-4） |
| **LG-1–LG-8** | 各型圖例規格 | 同意 | |
| **LG-9** | 常駐與收合 | 同意（popup 開啟時一般圖層也轉精簡） | |
| **LG-10** | 圖例字型 | 同意 | |
| **LG-11** | 圖例標題 | 同意，**中文在前、英文小字在後** | 「且同現在標題，先是中文 再來英文（小一點）」；R1 完成（163 個） |
| **LG-12** | 統計圖例淡色 | 同意 | |
| **LG-13** | 28 個不一致圖例 | 同意（hook 6 個先人工確認） | 2026-09-29 重產為 29 個（新增 `mountainRescueIncidents`），R4 處理 |
| **P-7** | 車站光柱與捷運顯示模式 | 高鐵／台鐵／捷運光柱預設關；捷運「Mapbox 點位」／「實際範圍（光暈示意）」兩種模式（2026-09-28 使用者） | #393；見 §3.1 P-7 |
| **P-8** | hook 依資料半徑的點改泡泡 | 11 層改 B，保留依資料半徑、只統一描邊（2026-09-29 使用者） | #396；名單見 §3.1 |
| **P-9** | 資料編碼描邊 | 描邊依資料屬性變化時保留，圖例要寫出外框的意思 | #396、#398；例外表見 §3.1 P-2 |
| **V-1–V-7** | 全國視角可見性（§3.8） | 同意（2026-10-31）：熱區預設依主題（取代 G-2 一律 magma）、所有面圖層做點／面切換（區劃面除外）、V-3 提示卡選示意「甲」（spec §5.42.1） | 點名色盤：英國公園綠地 viridis、運動場地 PuBuGn、宗教場所 batlow、長照服務與照護之家 PuBuGn、棕地登記冊 bilbao |

---

## 8. 盤點方法與限制

- **腳本**：`scripts/design/audit-layer-styles.ts`（`npm run design:audit-layers`，vite-node）。只讀程式碼與 runtime 常數，不讀 `.env`、不連網。輸出排序穩定，重跑結果逐位元相同。
- **runtime**：沿用 `layerGoldenExtract.extractGolden()`（與黃金快照同一把尺），paint／layout 以「暗／淡 × 預設 overlayParams」求值。zoom 插值以自寫求值器算 z10、z14；依屬性變化的值記 `{min,max}`，分佈用中點。
- **shared-renderer**：統計 320 層由 `regionalStatisticsMap.ts` 一支畫，數值記在 `stats.statisticsProfile`，各層只記色階級數。
- **static-scan**：從 `LAYER_HOOK_REGISTRY` 找 hook 檔（找不到時從 MapView／App／Host 的呼叫點反查，只收函式名含圖層字根的呼叫），掃描該檔與其 `../map`、`../three` 匯入檔的 paint 字面值。**是 hook 層級**：`useEnergyPoiLayer` 一支服務 20 層，值可能屬於兄弟層（`siblings` 已列），所以不進統計分佈；geometry 也可能混入兄弟層（例：`useJpWaterLayers` 讓 13 層都帶 raster）。
- **unresolved**：Three.js／WebGL 的值在 shader 與材質、表達式非字面、或沒有渲染實作，**不猜值**。
- **圖例**：`renderToStaticMarkup` 實際渲染每個 `LEGEND_REGISTRY` entry（暗／淡各一次）後分類；用 `useSyncExternalStore` 的圖例（統計、GFW、日本高度）在 SSR 取不到，退回原始碼啟發式（`resolution: static`）。色票比對容差 RGB 各通道 ±6；hook 在 runtime 用 `setPaintProperty` 覆寫的顏色，靜態比對會誤報，已標「需人工確認」。
- **四鐵則**：`opacity`／`pointSize` 與 `layerUxPolicy.test.ts` 的判定相同；`legend`／`popup` 看 manifest 是否為 `null`；select 規則由 `LayerParamControls` 自動處理，不逐層記。
- 本盤點**沒有**截圖逐層目視；所有「看起來太小／太淡」的判斷都以數值離群為準，拍板前請以 §1.3 驗收步驟實看。
