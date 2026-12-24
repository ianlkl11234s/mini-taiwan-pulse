# 前端效能實驗：開站卡頓、鄉鎮檔案、Mapbox 升級（2026-12-22 夜～12-23）

> 基準：develop `3dd4a61ec`（v2.74.0）。上線 PR：#1654（開站）、#1655（鄉鎮檔案，BACKLOG TERR-15）。
> 前一次效能盤點：[`perf-audit-2026-09-30.md`](../perf-audit-2026-09-30.md)。
> 146 次瀏覽器執行、18 個時段、5,286 筆樣本。實驗在獨立副本進行，離線、不碰正式資料。

## 結論

| 題目 | 結果 | 關鍵數字 |
|---|---|---|
| 開站連續卡頓 | **採用**（#1654） | 最長卡頓 4,070 → 1,235 ms；可操作 6,408 → 3,747 ms（4 輪中位數，4／4 較快） |
| 鄉鎮檔案整包下載 | **採用**索引＋縣市切片（#1655） | 平均首次下載 641 → 124 KB（gzip）；慢速 4G 首次面板 4,000 → 1,285 ms（4／4） |
| 六角格偶爾很慢才出現 | **採用**（併在 #1655） | 原版 4 次有 1 次 6.6 秒，修正後 4／4 正常（樣本少） |
| 開站時跳過圖層檢查（bulk-add） | **放棄** | 一樣快，但一個壞圖層會讓後面全部不載入 |
| 鄉鎮檔案「摘要＋明細」（方案 A） | **放棄** | 首次仍要 350 KB，首屏主程式多 41,550 bytes |
| 升級 mapbox-gl（DEP-1） | **維持 `<3.19`** | 根因已查明，見下方 |
| 大圖層首次畫出、關掉再開、開關 100 次 | **無法判定** | 差距小於各輪波動 |

## 1. 開站為什麼卡

`MapView` 的 `style.load` → `addAllOverlays` → 每次 `addLayer`／`addSource` → `Style._validate` → `this.serialize()`。
Mapbox 每加一個圖層就把目前整份樣式序列化一次。開站要加約 590 個來源、1,226 個圖層，成本是平方級：5.6 秒的長任務裡約 3.5 秒花在這裡（[`traces/startup-base.hot.txt`](./traces/startup-base.hot.txt)）。

**做法**：批次期間讓 `style.serialize` 回傳精簡樣式，驗證本身全部保留；結束或丟錯都指回原方法。程式在 `src/map/overlayManager.ts` 的 `withLightStyleValidation`。

走過的路：

1. **bulk-add**：直接跳過驗證，速度夠快。獨立審查餵 17 種壞規格，發現原版是「少一層＋一則錯誤事件」，這版會丟例外並中斷後面全部圖層 → 放棄（[審查](./reviews/bulk-add.md)、[補丁](./abandoned/bulk-add-superseded.patch)）。
2. **light-validate**：保留驗證、只省序列化。92 組壞規格與 582 個來源／1,210 個圖層和原版逐項相同（[審查](./reviews/light-validate.md)）。
3. **還原方式**：第一版用 `delete style.serialize` 還原，會讓 Style 物件變成 V8 字典模式。改成指回原方法。當時猜它造成「關掉再開慢 60 ms」，三版各跑 5 輪**沒有支持這個猜測**；改法是因為比較正確，不是比較快。

**合併前用真實 Mapbox 底圖對照**（12-23，production build，各 1 次）：開站 → 衛星 → 淡色 → 純黑，四個畫面的圖層順序、可見清單、規格、畫出要素數全部相同；最長卡頓 3,720 → 780 ms，切到衛星 1,858 → 882 ms。單次數字只看方向。

**剩下的**：約 1.2 秒是建立來源與圖層本身，沒有處理。`swapPmtilesSourceIfMigrated` 也走同一條檢查路徑，讀碼發現、沒有量。

## 2. 鄉鎮檔案

- 切檔 `scripts/preprocess/split-town-profiles.mjs` 是無損的：合回後與原檔 deep-equal。
- 代價：每換一個新縣市，面板多約 0.14 秒、地圖多約 0.3–0.5 秒；看完 22 縣市總下載量多 12.7%。可再試「選到鄉鎮就先抓該縣市」。
- 資料換版：改 `TOWN_PROFILES_URL` 的日期 → 重跑切檔 → 重新登記並上傳 23 檔。
- 網址是組出來的，`audit_asset_lock.py --offline` 看不到；漏登記由 `townProfileAssetsLock.test.ts` 擋。

## 3. mapbox-gl 為什麼不能升

- 3.26 把兩個內部介面改成 Promise：`RequestManager.transformRequest()` 與 `Actor.send()`。`mapbox-pmtiles` 1.0.56 仍用舊寫法，圖磚一張都載不進來。只補這兩處就恢復，證明是根因。
- 3.28 起拿掉 `Style.getSourceType`，套件一匯入就丟錯，補丁救不了。
- 建議下一步：3.21 起內建的 TileProvider（實驗性 API）。矩陣、遷移步驟與難搬的兩個圖層見 [`dep1-mapbox-upgrade.md`](./dep1-mapbox-upgrade.md)，重現程式在 [`tools/dep1/`](./tools/dep1/)。
- 3.25 的透明度差異**原因未定**；1 px 細線的畫法有改，可能是來源之一。

## 4. 量測方法（下次可沿用）

- 兩版在同一輪交錯跑、輪換順序，每次記 load；回報中位數、範圍、同輪差與勝出輪數。範圍重疊就寫「無法判定」。
- 為加速而略過或替換框架內建檢查時，要拿**壞輸入**和原版逐項比。只測正常輸入不算等價。
- 兩版截圖不同時，先量同一版重跑的差異，再判斷是不是改動造成。
- App 啟動後會改寫網址並丟掉 `?debug`。暖載入要重新開帶 `?debug` 的網址，不要用 reload，否則等不到 `window.__map`。
- 負載很高時全套測試會撞 5 秒上限（load 88–239 時 5 項）；單獨重跑都過才算環境問題。

## 5. 限制與未測

- 主要秒數來自離線環境（假 token、最小底圖、外網全擋、機器同時有其他工作），不等於正式站。
- **未測**：時間軸播放、Safari／Firefox、實體手機、英文與日文版面。五鄉鎮連看只量了 3 個縣市。
- GPU 記憶體拿不到。沒有宣稱任何記憶體外洩結論。
- 升級 mapbox-gl 時要重跑 `src/map/__tests__/lightStyleValidation.test.ts` 並實際開站量一次；`serialize` 改名時會退回慢速方式，不會報錯。
- 批次加圖層期間 `map.getStyle().layers` 是空的，新監聽者不要在當下讀。

## 檔案

| 檔案 | 內容 |
|---|---|
| [`results.md`](./results.md) | 全部情境的對照表 |
| [`samples.csv`](./samples.csv)、[`analysis.csv`](./analysis.csv) | 原始樣本與彙整 |
| [`environment.json`](./environment.json) | 機器、瀏覽器、網路、各版本 |
| [`reviews/`](./reviews/) | 獨立審查報告（含被放棄版本的反例） |
| [`traces/`](./traces/) | 效能紀錄的熱點摘要 |
| [`abandoned/`](./abandoned/) | 沒採用的補丁，**只供參考，不要套用** |
| [`tools/`](./tools/) | 量測與重現程式的存檔；`<RUN>`、`<mini>` 是當時的實驗資料夾與 repo 路徑，要重跑得自己改 |

報告裡的 `patches/`、`workers/`、`out/` 是當時實驗資料夾的路徑；採用的補丁已在上述 PR。

## 正式站複驗（2026-12-24，v2.76.0）

- 桌機 Chromium：衛星切回暗色後，涼適點仍是 2,809 個圖形，沒有載入失敗字樣。
- 松山、埔里、萬榮的鄉鎮檔案都打得開；埔里與萬榮各自只多抓一份縣市切片（10008、10015），都回 200。
- 沒驗：Safari、Firefox、實體手機、時間軸播放；正式站沒有重新量卡頓秒數。
