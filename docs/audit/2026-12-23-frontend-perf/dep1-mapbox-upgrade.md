# DEP-1：mapbox-gl 3.26 起 PMTiles 圖層 0 要素（第二版，2026-12-23 01:3x，Lead 填入瀏覽器矩陣）

## 結論
1. **根因已在 Node 層重現**：3.26.0（最早是 3.26.0-rc.1）把內部兩個介面從同步／callback 改成 Promise，mapbox-pmtiles 1.0.56 仍照舊寫法呼叫，所以圖磚沒有一張載得進來。**瀏覽器矩陣已證實**：3.26／3.27 用現行套件是 0 要素，只補這兩處介面（a2）就恢復 10 面／5 線。
2. **現在維持鎖版 `<3.19`**。修補 mapbox-pmtiles 只能撐到 3.27：3.28 拿掉註冊自訂 source 的入口，套件一匯入就丟錯。
3. **建議試的方向：載法 c（TileProvider）**。mapbox-gl 3.21 起內建支援 PMTiles，標準 `vector` source 就能直接讀 `.pmtiles`，不必加伺服器。代價是 `addTileProvider` 在型別檔標了 `@experimental`、`@private`，之後仍可能改。
4. 3.25 的透明度差異**原因未定**，只排除了一部分可能，矩陣有探針。

## 實證（讀過發行檔，並以 `tools/node-probe.mjs` 跑過，輸出在 `out/node-probe.txt`）
做法：真的 mapbox-pmtiles 1.0.56 發行檔＋真的 mapbox-gl UMD，接上從 `mapbox-gl-dev.js` 抽出的 `transformRequest` 與 `Actor` 原文；地圖、圖磚物件和 worker 端是替身，序列化改成直通。

| 版本 | 現行套件 | 只修第 1 處 | 兩處都修 | 套件匯入 |
|---|---|---|---|---|
| 3.18.1、3.25.0 | 載入成功 | 成功 | 成功 | 正常 |
| 3.26.0-rc.1、3.26.0、3.27.0 | `TypeError … reading 'match'`，worker 沒收到圖磚 | worker 收到，但 callback 3 秒內沒被呼叫 | 成功 | 正常 |
| 3.28.0、3.37.1 | — | — | — | `Style.getSourceType is not a function` |

- **第 1 處**：`RequestManager.transformRequest()` 由回傳物件改成 `async`（3.25.0 dev.js 第 57097 行；3.26.0 第 55576 行）。套件做 `{...request}`，展開 Promise 得到空物件，`params.url` 是 undefined。
- **第 2 處**：`Actor.send(type, data, callback, …)` 改成 `send(type, data, options)` 並回傳 Promise（3.25.0 第 50897 行；3.26.0 第 48853 行）。套件的 callback 被當成 options，永遠不會執行，也不報錯。
- **第 3 處（只讀碼，沒跑）**：取消圖磚改呼叫 `tile.request.abort()`，套件的 request 只有 `cancel()`，只修前兩處的話，快速平移時會丟錯。
- 3.26.0 的 CHANGELOG 沒寫這些改動；「transformRequest 可回 Promise」列在 3.25.0，但 3.25.0 的發行檔仍是同步版。3.25、3.26 各只有 .0 一個穩定版。
- 官方 PMTiles 支援：3.21 加向量、3.23 加點陣、3.32 修正 `transformRequest` 標頭沒帶到 PMTiles。官方外掛從 api.mapbox.com 載入，npm 上用 `@mapbox/mapbox-gl-pmtiles-provider` 這個名稱查不到。

## 推論
- INCIDENTS 記「沒有錯誤訊息」，但第 1 處應該會觸發地圖的 `error` 事件。可能是 app 有些 hook 掛了 `map.on("error")`，使預設的 console 輸出不出現。矩陣會記錄錯誤事件，可以確認。
- 3.25 透明度：
  - 面的 shader 和 3.18.1 只差一個預設為 1 的倍率，**固定透明度的純色面不太可能是主因**。
  - 線的 shader 改了：3.25 有「細線變淡」（傾斜視角、線寬 ≥1 時），有邊框的線邊緣算法也不同。若「交通面圖層」帶外框線，這是第一嫌疑。
  - 套件重送圖磚的已知缺陷（見 `gfwPmtilesSourceType.ts` 註解）也可能讓改樣式後的畫面不同。
  - 還不知道當時是哪一層，要拿那一層單獨比。

## 未驗
瀏覽器矩陣、傾斜與 globe、點陣 PMTiles、Safari／Firefox、正式站 CSP、61 層交通截圖、其他圖層與 Three.js 在新版的相容性。

## 套件與 app 用到的內部 API
- mapbox-pmtiles：`Style.getSourceType/setSourceType`、繼承 `VectorTileSource`、`map._requestManager.normalizeTileURL/transformRequest`、`map._refreshExpiredTiles`、`map.painter`、`dispatcher.getActor()`、`actor.send("loadTile")`、`_tileWorkers`，以及 tile 的 `state/actor/request/loadVectorData/setExpiryData/setTexture/reloadCallback`。
- 註冊點：共用的 `src/map/pmtilesSourceType.ts`（約 48 個檔案引用），另有 7 處自己呼叫 `setSourceType`：`gfwPmtilesSourceType.ts`、`privateCoralPmtiles.ts`、`usePowerPolesLayer`、`useAviationAirspaceLayer`、`useAviationRestrictedGlowLayer`、`useFloodSensorIsochroneLayer`、`useDroneRestrictedZonesLayer`。
- 建 source：`overlayManager.ts` 的 `defaultPmtilesSource`；`swapPmtilesSourceIfMigrated` 只用公開 API（移除後重加），換載法不必改流程。全 repo 約 60 處直接指定這類 source type（字串比對估計）。
- 難搬的兩個：GFW（改寫 `_protocol` 並自送 `reloadTile`）、站主珊瑚（替換 `_instance`，每次讀取帶新 token）。
- 與 PMTiles 無關但升版也要查：`mapAttribution.ts` 用了 `_updateAttributions` 和 `_mergedSourceCaches`。

## 替代載法比較
| | b：標準 z/x/y 端點 | c：TileProvider（建議先試） |
|---|---|---|
| 最低版本 | 3.18.1 就能用 | 3.21（點陣 3.23） |
| 正式站怎麼對應 | Cloudflare Worker 讀 R2 的 PMTiles，回 `/tiles/<檔>/{z}/{x}/{y}` | 瀏覽器照舊對 R2 做 Range 讀取，多放一支同源 JS |
| 成本 | 每張圖磚一次 Worker 請求，未命中快取再加 R2 讀取；用量未估 | 與現在相同 |
| 風險 | 多一個線上元件；檔名白名單、CORS、快取與 404 語意都要自己守 | 實驗性 API；CSP 要允許 worker 匯入該 JS |

Service Worker 也能做 b，但第一次開頁可能還沒接管請求，mapbox 的 blob worker 在各瀏覽器是否會被攔截也沒驗，所以沒做。
空圖磚語意要注意：官方外掛缺圖磚時回 `null`（會放大上層圖磚），現行套件是留白。本重現的 c 用自製 provider 回 `{data:null}`，保持留白。

## 相容矩陣（2026-12-23 01:20 實測，headless Chromium 1228、Metal、load 約 50，每格 1 次）
a＝現行套件；a2＝只補上述內部介面的因果驗證版，不是正式方案；b＝標準 z/x/y 端點；c＝TileProvider。格內為「面／線要素數・首次畫出 ms」；首次畫出只有 1 個樣本，**不可用來比快慢**。

| 版本 | a | a2 | b | c |
|---|---|---|---|---|
| 3.18.1（現用） | 10／5・179 | — | 10／5・129 | 不支援 |
| 3.25.0 | 10／5・201 | — | 10／5・169 | 10／5・153 |
| 3.26.0 | **0 要素** | 10／5・397 | 10／5・126 | 10／5・168 |
| 3.27.0 | **0 要素** | 10／5・192 | 10／5・99 | 10／5・166 |
| 3.37.1（latest） | **匯入即丟錯** | — | 10／5・427 | 10／5・166 |

- **要素與幾何**：畫得出來的 13 格，要素數（面 10、線 5）、來源要素數（15、9）、紅綠畫素數（12,613、2,814）全部相同。
- **樣式**：0.45 不透明度的面與 3 px 線，平均畫素值 13 格都是 118.5，沒有差異。
- **細線有差異**：1 px 線在 3.18.1 平均 130，3.25.0–3.27.0 是 115.3，3.37.1 是 127.5；傾斜 60 度時為 108.3／71.5／90.2，畫素數 982／1,507／1,705。同一版本內 a、a2、b、c 完全相同，所以是 mapbox-gl 本體的線條畫法改變，和 PMTiles 讀法無關。這是「3.25 透明度差異」的一個可能來源，但沒有拿當時那一層單獨比，不能說就是它。
- **無效探針**：`zoomexpr_center`、`datadriven_center` 的中心畫素落在背景（0,0,0），不能用來判斷 zoom 或資料驅動的不透明度，這兩項仍未驗。
- 錯誤訊息：3.26／3.27 的 a 會觸發地圖 `error` 事件「Cannot read properties of undefined (reading 'match')」，不是真的沒有錯誤。

## 遷移步驟（矩陣通過後）
1. 先把 7 處自行註冊收斂到共用入口，source 規格改由一個函式產生；仍用 3.18.1，行為不變。
2. 開分支升級並改用 c；一般向量圖層先走，GFW 與珊瑚最後做。珊瑚 token 每次請求都要更新，需另外驗證。
3. 驗收：基礎建設 24 層要素數（基準 376,730）、交通 61 層截圖、點陣、globe、傾斜、Three.js 圖層、出處標示、CSP。
4. 通過後才移除 dependabot 的 ignore。

**回滾**：c 需要 ≥3.21，不能只退 mapbox-gl。版本、lock 和 source 規格要放在同一個 PR，整個 revert。

## 執行
```
W3_MAPBOX_TOKEN='<公開 pk. token>' node <RUN>/workers/W3-dep1/repro/run-matrix.mjs --deadline 2026-12-23T05:20:00+08:00
```
- 16 格，預設 285 秒停止開新格，超時的格標 `skipped-deadline`；重要的先跑。只跑幾格用 `--cells 3.26.0:a,3.26.0:a2`。
- 輸出在 `out/matrix-<時間>/`：`matrix.csv`、每格 JSON 與截圖。
- **token 由 Lead 決定**：mapbox-gl 沒有 token 就不畫。腳本不內建、不寫進輸出。W2 bench 用的是假字串；那是否符合「不可繞過 token 檢查」請 Lead 判斷，我沒有代為採用。
- 已測：`node --check`、伺服器 Range／MIME／z-x-y 端點、provider 在 Node 讀檔、用假瀏覽器跑過 runner 流程。頁面本身沒在真瀏覽器跑過。

## 測試資產
| 用途 | 檔案 | sha256 |
|---|---|---|
| 面 | `geo/water_reservoirs.pmtiles`（410,348 B，z5–13） | `7a5eef9ce8bcb8187aefbf114e43db19dc704999e0ed0b7b5495683f6593937a` |
| 線 | `geo/provincial_road_monitored_sections_v2.pmtiles`（350,847 B，z7–12，與正式 lock 相符） | `9e50dfa72119a47e6f4e3f957d9f4f93dbd2fe54bd64d50b7000d21f589fc46e` |
