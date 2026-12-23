# R2 審查：bulk-add.patch（基準 3dd4a61ec，mapbox-gl 3.18.1）

## 結論：修後可採用

正常規格下，批次和逐層的結果完全相同，找不到反例。要修的是壞規格的後果：原本「少一層＋一則 error 事件」，patch 後變成「丟例外、後面的圖層全部不建、style.load 後半段不執行」。
目前沒找到會觸發的執行期參數，所以是防護不足，不是現在就會壞。

| 編號 | 等級 | 問題 | 處理 |
|---|---|---|---|
| F1 | 採用前要修 | 壞的 paint／layout 表達式會中斷整個 style.load | `out/fix-bulk-fallback.patch`（或改用下方替代做法） |
| F2 | 中，未修 | 壞的 filter 在主執行緒不報錯，改在 worker 丟例外，波及同一批的所有圖層 | 替代做法可一併解決；fix patch 擋不到 |
| F3 | 低 | 延後補建（asset:）會沿用 bulkLoad，離開開站批次後仍略過驗證 | fix patch 已含；目前登記簿沒有 asset: 圖層，不會觸發 |
| F4 | 低 | 「最後一筆走公開方法」有不成立的情況，測試也沒守到 | 主站不受影響，見第 3 節；建議改註解 |

## 1. map.* 和 Style 同名方法的差別
- 讀碼：`map.addLayer`／`addSource` 只多三件事：`_isValidId`、`_lazyInitEmptyStyle`、`_update(true)`。事件、slot、imports、順序、錯誤事件都在 Style 方法裡，兩條路徑相同。
- 讀碼：`map.style` 就是根樣式，公開方法呼叫的是同一個物件，所以 Standard／imports 也沒有差別。主站底圖選單全是傳統 v9／v11／v12／nav-v1，沒有 Standard（Standard 沒實測）。
- 實測：登記簿沒有空的或含特殊分隔字元的 id，`_isValidId` 不會擋到任何一筆。
- 實測（`a-real.log`）：用真的 Map 原型＋真的 Style（worker 換成假的、不建 WebGL），全登記簿含國家包、預設參數、約 1/7 圖層可見。582 source／1,210 layer，以下全部逐字相同：最終樣式、`_order`、`_mergedOrder`、待更新圖層、待更新 source、送往 worker 的訊息摘要、事件、錯誤（0 筆）。
- 讀碼：全 src 沒有人改寫 `map.addLayer`／`addSource`（只有測試），批次不會繞過任何攔截。

## 2. 跳過驗證後的壞規格
實測 17 種（`b-bad-before-fix.log`），真的 Style：

| 壞法 | 原本 | patch 後 |
|---|---|---|
| 斷點不遞增、表達式語法錯、zoom 包在乘法內、match 標籤重複、layer type 不存在（5 種） | 少一層＋error 事件 | **丟例外，後面全部不建** |
| filter 語法錯、filter 含 undefined（2 種） | 少一層＋error 事件 | 圖層建進去，`compileFilter` 丟例外 |
| 常數型別錯、NaN、undefined、無效色字串、空陣列、layout 列舉錯、geojson 的 attribution 型別錯 | 少一層（或整個 source）＋error 事件 | 靜默建進去，沒有 error 事件 |

- 讀碼：`Evented.fire` 沒有 try/catch，MapView 的 style.load 也沒有。中斷後 `overlayMapRef`、索引就緒註冊、hydrate、靜態軌跡、H3、農業、等時圈都不會執行，排在後面的 style.load 監聽者也收不到。
- 讀碼：worker 的 `StyleLayerIndex.update` 逐層 compileFilter，中途丟例外就不會重建 `familiesBySource`。開站時這批圖層是一起送的，所以一個壞 filter 會讓整批都畫不出來。瀏覽器沒驗。
- 推論：無效色字串的圖層打開後可能在繪製時出錯，沒驗。

執行期參數會不會產生壞值（實測，抽樣）：
- 規格允許的值（slider 上下限與中間、toggle、select 全選項、多選全開／全關／單選，加部分兩兩組合）：**0 筆不合法**。
- 涵蓋不完整：因時限，約 500–730／1,214 層測過表達式與 filter；其中 228 層用完整驗證器。其餘沒測。
- 越界值（NaN、-1、1e9、Infinity）會產生不合法的常數（558 筆），但沒有產生會丟例外的表達式。另有 4 筆是 paint 函式自己丟例外，patch 前後相同。
- 讀碼：網址參數會檢查範圍，色盤會檢查選項，store 不寫 localStorage。場景與 Agent 的寫入路徑沒逐一查。

兩個測試合起來還漏的：
- paint／layout 只用空參數驗。filter 只掃 0–11 與全關，而且參數名是猜的，猜不中會走預設。
- 空參數不等於真實預設值（真實是 `encodeParamsToOverlay(buildDefaultParams())`）。我用真實預設在真的 Style 上跑過，0 錯。
- `opacityParam` 乘法（`applyLayerOpacity`）只在參數有值時生效，兩個測試都沒走到。

## 3. 「最後一筆走公開方法」
實測（`f-last.log`）：
- 最後一筆是 JP 高度層（跳過）或 asset: 延後，且其餘**全部可見**時：`_update` 0 次、`_styleDirty` 仍是 false，這段程式本身不會通知重畫。
- 只要有一層隱藏就會通知，因為隱藏走公開的 `map.setLayoutProperty`。全登記簿批次時 `_update` 有 1,301 次。PMTiles source 也仍走公開的 `map.addSource`。
- 最後一筆已存在時不會加圖層；重複呼叫的情境沒實測。

主站不會不重畫（讀碼）：style.load 之前 Style 已發 `data(style)`，Map 收到就 `_update(true)`；重畫在下一個影格，會涵蓋同一輪同步加入的圖層。之後的 `ensureH3Layers` 等也會再呼叫公開方法。
目前最後一筆是 `mapchallengeDay23TasteJp`（一般 GeoJSON），特例成立。這個特例是多一層保險，不是必要條件，註解寫成「由它通知」會誤導。

## 4. 其他路徑
patch 沒有改到它們：不傳 `bulkLoad` 時 `bulk` 是 undefined，走原本的呼叫。唯一例外是 F3 的延後補建。`addAllOverlays` 對其他呼叫端也只是多傳一個 `bulkLoad: false`。

| 路徑 | 平方級成本 | 建議 |
|---|---|---|
| 主站換底圖 | 有 | 同一個 handler，已受惠 |
| `addLateOverlays` | 有，每筆還多一次 `getStyle()` | 不值得：全部國家包合計只多 17 筆／28 層（實測，`e-count.log`） |
| `CountryCompareMapView` | 有 | 先看右國筆數再決定，沒量 |
| `/embed`（MapLibre） | 沒查 MapLibre 內部 | 只建要求的圖層，不建議動 |
| `swapPmtilesSourceIfMigrated` | 有，每換一個 source 就 `getStyle()` 一次，再逐層驗證 | **值得查**：索引晚於 style.load 時會連續換很多個。實際數量沒驗，外網全擋的 bench 量不到 |

## 5. 測試品質
逐一改壞後重跑新測試（`mutation.log`）：

| 改動 | 結果 |
|---|---|
| 關掉 bulk | 紅 |
| addLayer 不帶 validate:false | 紅 |
| addSource 不帶 validate:false | 紅 |
| MapView 沒開 bulkLoad | 紅 |
| 拿掉「最後一筆走公開方法」 | **仍全過**：`n.public > 0` 被 PMTiles 的 addSource 滿足 |
| 批次漏傳 beforeId | **仍全過**：目前沒有呼叫端同時用兩者，風險低 |

核心改動守得住。「批次與逐層相同」用的是假 map，證明的是我們送出的內容相同；真的 Style 的部分由本次 `a-real` 補上。

## 6. 修正
**fix-bulk-fallback.patch**（已確認可套在 bulk-add 之上）
- 批次 addLayer 丟例外時退回公開的 `map.addLayer`，只少那一層並發 error 事件；延後補建改回照常驗證；加 1 個測試。
- 實測：上表 5 種丟例外的情況全部恢復成和原本一樣。新測試在修正前紅、修正後綠。4 個相關測試檔 715 過，`eslint --no-inline-config` 0 錯（overlayManager、MapView）。tsc 沒跑。
- 擋不到 F2 和靜默建進去的那幾種。

**替代做法（建議 Lead 評估，我沒有做成 patch）**
- 照走公開方法、保留全部驗證，只在 addAllOverlays 期間把 `map.style.serialize` 換成輕量版（`sources` 按需讀取、`layers: []`、帶 glyphs／sprite），結束後還原。單層驗證只用到這些欄位。
- 實測：17 種壞規格的結果和原本**完全相同**，全登記簿的最終樣式與批次相同。
- Node 粗測（負載約 300、各 2 次，只供參考）：批次 2.05／2.48 秒，輕量驗證 2.51／3.35 秒。
- 代價：要暫時覆寫 Mapbox 的內部方法，升級 mapbox-gl 時要重驗。

## 沒驗的
瀏覽器畫面、真 worker、真底圖、效能數字、tsc、全套測試。

## 執行紀錄
- **更正（第二輪補）**：本輪所有 vitest 執行都可能寫進共用的 `src/pulse/node_modules/.vitest-cache`。原本寫「之後改用自己的設定檔」不正確，那份設定沒擋住模組快取。詳見 `REVIEW-light.md`。檔案沒刪。
- 測試原始碼在 `out/tests/`，要放回 repo 的 `src/r2/` 才能跑。
