# COL-PRECIP-1 調查報告：降雨雷達 precipitation_raster 上游與替代來源

查詢時間：2026-12-16 17:38 UTC（= 台北 12-17 01:38）。標記：【實測】打公開端點、【讀程式】、【推論】、【未查到】。

## 關鍵發現（先看這個）
1. 現行來源不是氣象署，是水利署 IoT（iot.wra.gov.tw）的「累積雨量柵格」，需 OAuth2 帳密。圖層名「降雨雷達」其實是累積雨量柵格（1/3/6/24h），不是雷達回波。【讀程式】
2. 氣象署另有同類產品：QPESUMS 過去 1 小時定量降雨估計格點 O-B0045-001（0.0125 度、每 10 分鐘），需 CWA 金鑰（專案已有 CWA_API_KEY，cwa_satellite 在用）。它是目前最合適的第二來源。【網頁文件】
3. 水利署柵格 bbox（119.98125–122.04375E、21.85625–25.34375N）剛好落在 0.0125 度網格上，推測它本身就是 QPESUMS QPE 的再包裝，若是則與 CWA 並非獨立來源，只是少一層轉手。【推論，未證實】
4. R2 上這個來源每天只有 2–4 個影格（不是每小時一張），且 ch1 影像僅約 2 KB，像是接近空白的圖。收集器會把 IsEmptyRasterMap 或 <100 byte 的圖記成 is_empty，且不進 R2 manifest。所以「停更」有一部分可能是無雨日空圖被略過而不是上游壞掉。這點沒有查 DB，需要用 live.precipitation_raster_frames 的 is_empty 欄位唯讀確認。【讀程式＋實測，成因為推論】

## (a) 現行收集器端點與失敗處理（讀程式；data-collectors origin/main）
- 檔案：`collectors/precipitation_raster.py`
- 端點：`GET https://iot.wra.gov.tw/rasterMap/precipitation?cumulativeHours=N`（L50、L188），N 預設 1,3,6,24（L56）。Token：`POST /Oauth2/token`，client_credentials，環境變數 IOW_CLIENT_ID／IOW_CLIENT_SECRET（L51、L164–173），TLS 驗證關閉（政府憑證缺 SKI，L173、L193）。
- 時間戳：取自回應 header `RasterMepMetaData` 的 TimeStamp（L99–106、L204）。上游給什麼時間就寫什麼，不用抓取時間。
- 頻率：每 60 分鐘（L113，env PRECIPITATION_RASTER_INTERVAL）。逾時：單輪 120 秒、單次請求 30 秒（L114、L192）。
- 失敗處理：
  - HTTP 非 2xx、缺 header、TimeStamp 解析失敗：印 log 並回 None，該 ch 當輪略過，不 raise（L195–207）。
  - 例外：記入 errors，繼續下一個 ch（L274–277）。
  - 只有「0 幀且有例外」才設 `_collector_error` 算失敗（L290–291）。HTTP 非 2xx 的 None 不算例外，所以上游回錯誤時整輪 0 幀也可能被當成功心跳。這是巡檢看到「collector 在跑無錯誤」的原因。
  - 同 (ch, observed_at) 不重寫（DB ON CONFLICT DO NOTHING，L18）。上游時間戳沒前進就等於沒新資料，不會報錯。
  - R2 上傳與 manifest 為 best-effort，失敗只印 log（L153–155、L280）。
  - 空圖不進 R2 manifest（L260 要求有 image_key）。
- R2 輸出：`imagery/precip/ch{N}/{YYYYMMDD}/{HHMMSS}.png`、每日 `manifest-<日期>.json`、`latest.json`（`storage/imagery_manifest.py` L10、L47–48、L107–143）。latest.json 只在 observed_at 前進時改寫。

## (b) 近三次停擺時段（巡檢＋實測）
資料：`.gis-agent-system` origin/master `reports/system-patrol/`（2026-12-13.md、2026-12-16.md、raw/、incidents.json 的 `storage:r2_manifest_stale:precip`、`collectors:no_new_data:precipitation_raster`）。巡檢門檻：>150 分 🟡、>360 分 🔴（11-19 校正）。

| 次 | 巡檢日 | 落後 | 上游最新觀測／最後新資料 | 恢復 | 備註 |
|---|---|---|---|---|---|
| 1 | 12-03 報（事件 12-02） | 151 分（🟡） | max_observed 12-02 19:00Z | 隔日 12-04 未再出現 | 只有報告日，開始與恢復精確時刻未查到 |
| 2 | 12-13 | 208 分（🟡） | 報告未載 | 12-15 未再出現 | 同上 |
| 3 | 12-16 | 7.4 小時（🔴） | collector last_new_data 12-15 16:21Z；manifest max_observed 12-15 14:00Z | 見下 | 巡檢標「上游，待確認是否恢復」 |

更早還有 11-23（151 分）、11-26（209 分）等 🟡 事件，同樣短暫。reopen_count 已達 5。

第 3 次的實測補充【實測 17:37Z】：
- ch1 manifest 12-15 的影格 UTC 為 02、07、10、14 時；12-16 為 06、10 時。所以 12-15 14:00Z 到 12-16 06:00Z 之間約 16 小時沒有影格。
- latest.json 現值：ch1 12-16 10:00Z、ch3 08:00Z、ch6 05:00Z、ch24 **12-15 11:00Z**（一天多沒進）；updated_at 12-16 13:00:46Z。
- 現在落後：ch1 約 7.6 小時、ch24 約 30 小時。也就是第 3 次之後有短暫恢復，隨後又停（時間戳停在 10:00Z，manifest 13:00Z 後沒再改）。
- 不同 ch 的 observed_at 彼此不同步（ch1=10:00、ch3=08:00、ch6=05:00），說明上游各時距各自更新，且間隔不固定。
- 影格稀疏（每天 2–4 張、每 ch 不到每小時一張）與前述空圖略過假說相符，但也可能是上游本來就不穩。成因未確定。

## (c) 前端目前是否顯示資料時間／停更標示（讀程式；mini-taiwan-pulse origin/develop）
- 結論：沒有。畫面不顯示資料時間，也沒有任何「超過 N 小時就標示暫停更新」的邏輯。【讀程式】
- 讀取路徑：`src/hooks/usePrecipRasterLayer.ts`（L137）→ `src/data/precipRasterLoader.ts`（L76–115）：先讀 R2 每日 manifest（`loadImageryManifestFrames`，source "precip"，產品 `ch{N}`），一份都沒有才退回 Supabase RPC `get_precipitation_raster_frames`。前端不讀 latest.json（收集器註解寫「前端不依賴，給監控／除錯」，`imagery_manifest.py` L10）。窗口為「所選日期往前 48 小時到往後 24 小時」（hook L40–41）。
- 選幀：`pick()`（hook L107–131）取「observedAtMs ≤ 目前時間軸」的最後一張，沒有就隱藏。沒有「這張太舊」的判斷，所以停更期間會一直把 7 小時甚至 1 天前的雨量圖當現況顯示，使用者看不出來。
- 重新整理：定時重抓，只在今天重載（hook L155–159，REFRESH_MS）。
- 圖例與時間顯示：`layerManifest.ts` 的 precipRaster 條目 `legend: null`、`popup: null`（約 L10575–10580），沒有圖例，也沒有資料時間文字。
- 可重用的現成樣式：【未查到】專案是否已有通用的「資料暫停更新」元件，本次沒有深查；建議實作前先 `rg "暫停更新|stale"` 找既有慣例。

## (d) 候選替代來源比較
| 來源 | 代號／端點 | 格式 | 頻率 | 延遲 | 解析度 | 授權 | 需金鑰 | 實測最新時間 |
|---|---|---|---|---|---|---|---|---|
| 現行：水利署 IoT 累積雨量柵格 | iot.wra.gov.tw/rasterMap/precipitation?cumulativeHours=N | PNG＋header 中 bbox／時間 | 每小時輪詢，上游時間戳不規則 | 未知 | bbox 0.0125 度網格對齊，header 寫 426m×773m（讀程式） | 【未查到】 | 需 OAuth（帳密） | R2 latest：ch1 12-16 10:00Z、ch24 12-15 11:00Z（7.6h／30h 前）【實測，未直打上游】 |
| CWA QPESUMS 過去 1 小時定量降雨估計格點 | O-B0045-001（opendata.cwa.gov.tw） | 格點數值（XML／JSON），單位 mm，無效值 -1 | 每 10 分鐘 | 【未查到】 | 0.0125 度（約 1.25 km） | 【網頁文件】政府資料開放授權條款第 1 版（同系列 QPESUMS 資料集頁面所載，此代號本身頁面未讀到） | 需 CWA 金鑰（無金鑰回 401，已實測） | 無法取得（需金鑰，未呼叫） |
| CWA QPESUMS 雷達整合回波格點 | O-A0059-001 | XML／JSON 格點 dBZ，921×881 | 每 10 分鐘（API 保留近 10 天） | 【未查到】 | 0.0125 度 | 政府資料開放授權條款第 1 版 | 需金鑰（401 已實測） | 無法取得 |
| CWA 整合回波圖（PNG） | O-A0058-001/002/003/004、005（透明）、006 | PNG 圖檔（回波，不是雨量） | 約 10 分鐘 | 小 | 圖檔 | 同上 | 需金鑰 | 專案已收 O-A0058-005：R2 `imagery/cwa/latest.json` 12-16 17:20Z（落後 18 分）【實測】 |
| CWA 官網公開雷達圖 | www.cwa.gov.tw/Data/radar/CV1_TW_3600.png 等 | PNG（回波） | 約 10 分鐘 | 小 | 圖檔 | 【未查到】官網圖檔條款，不建議當正式來源 | 不需 | HTTP Last-Modified 12-16 17:27:10Z（落後 11 分）【實測】 |
| CWA QPESUMS 未來 1 小時降雨預報 | F-B0046-001 | 格點 mm，441×561 | 每 10 分鐘 | 預報非觀測 | 0.0125 度 | 同上 | 需金鑰 | 無法取得；不適合當觀測替代 |
| NASA GPM IMERG Early Run | PPS（jsimpsonhttps.pps.eosdis.nasa.gov/imerg/gis/early/） | GeoTIFF，30 分／3 小時／1 日累積 | 30 分 | 約 4 小時（官方頁） | 約 0.1 度（我的背景知識，頁面未載，【推論】） | 頁面未載授權（NASA 資料一般開放，【未查到】明文） | 需註冊 PPS／Earthdata 帳號 | 未實測（需註冊）。台灣 IP 限制：無（境外服務）【推論】 |
| NCDR 網格化觀測雨量 | datahub.ncdr.nat.gov.tw | API，日資料 | 不定期 | 日級以上 | 網格 | 依申請提供 | 需申請 | 不適合即時 |
| Himawari 衍生降水 | — | — | — | — | — | — | — | 【未查到】可直接用的公開產品，不評估 |
| 水利署其他即時雨量 | 專案已有 `rain_gauge_realtime` 測站雨量（點位，非柵格） | 點 | 10 分 | — | 站點 | — | — | 本次未查其新鮮度 |

【實測】CWA 5 個代號（O-A0059-001、O-A0058-001/003、O-B0045-001 相關檔案 API）無金鑰皆回 401，所以拿不到它們的最新時間戳，沒有嘗試任何金鑰。

## (e) 建議

1. 先釐清「是真停更還是無雨空圖」（成本最低，必做）：唯讀查 `live.precipitation_raster_frames` 近 7 天的 `is_empty` 與 observed_at 分布，以及比對 12-15 14:00Z 到 12-16 06:00Z 這段中央氣象署雨量站是否有降雨。若無雨時段上游本來就給空圖或不更新，那是「正常的稀疏」，不是壞掉，巡檢門檻應改成看雨量站有沒有降雨再報。【建議，需 DB 資料才能下結論】
2. 要不要切換第二來源：建議「要，但先做備援不做直接替換」。
   - 首選 CWA O-B0045-001：同為 QPESUMS 0.0125 度網格，每 10 分鐘，專案已有 CWA 金鑰與 cwa_satellite 的取用模式。它只提供 1 小時累積，沒有 3／6／24h，這三個時距要自己用 10 分鐘資料累加（需存最近 24 小時）或暫不支援，所以只能先取代 ch1。【推論】
   - 切換條件建議：水利署 ch1 的 observed_at 落後超過 3 小時，且同時段 CWA 雨量站（rain_gauge_realtime）有降雨（>0 mm）時，才啟用 CWA QPE 補幀；落後超過 6 小時再升級為巡檢紅燈。若是無雨期間落後，不切換、不報警。
   - IMERG Early 延遲約 4 小時、約 0.1 度，解析度比現行粗很多，且要註冊帳號，不建議當切換對象，只留作事後比對。
   - 不建議用雷達回波圖（O-A0058／官網 PNG）冒充雨量。它是 dBZ，不是 mm，圖層語意不同；專案已有「雷達回波」圖層。
3. 前端建議（不論是否切換都該做）：在 precipRaster 圖層顯示「資料時間：MM/DD HH:mm（台北）」，並在所選幀距目前時間超過門檻時標示「資料暫停更新」。門檻建議：ch1 超過 3 小時、ch3 超過 4 小時、ch6 超過 6 小時、ch24 超過 12 小時才標示（對應現行每小時輪詢加上間歇空圖的容忍度）。標示時不要把舊幀當成現在，可降低透明度或加註「此為 N 小時前資料」。時間取自該幀的 observedAtIso，不用 latest.json（前端不依賴它）。【建議】
4. 巡檢側：`precipitation_raster` 在 HTTP 非 2xx 時不算失敗（見 (a)），建議讓 0 幀且全部 ch 非 2xx 也走 `_collector_error`，避免「有在跑無錯誤」。【建議】

## 驗收對照（COL-PRECIP-1）
- 「有替代來源可切換並寫明切換條件」：有，CWA O-B0045-001（只能補 ch1），條件見 (e)2；尚未實測其資料，需用金鑰另行驗證。
- 「前端會標示資料時間」：目前沒有，需實作，門檻見 (e)3。

## 未查到／限制
- 水利署 IoW 的官方 API 文件、授權、更新頻率：未查到，也沒有直打上游端點（需帳密）。
- CWA O-B0045-001 頁面本體在本機抓不到內容（SPA），格式／頻率來自 data.gov.tw 與搜尋摘要；授權同系列條款，非該頁直接證實。
- CWA 各資料集與 IMERG 的實測最新時間戳：未取得（需金鑰或註冊）。
- 停擺的精確開始與恢復時刻只有巡檢日粒度。
