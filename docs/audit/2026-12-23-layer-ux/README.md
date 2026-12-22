# 圖層品質與資料血緣健檢（2026-12-22 夜間執行）

範圍：全部 3,365 層（含站主限定 97 層與沒放進側欄的）。做法與之後怎麼重跑見 [`layer-quality` skill](../../../.claude/skills/layer-quality/SKILL.md)。

## 三種證據分開看

| 方式 | 涵蓋 | 說明 |
|---|---|---|
| 程式檢查 | 3,365 層 | 登記、血緣、商用標記、來源顯示、圖例、資訊卡、透明度、文案、靜態檔 |
| 線上檔案讀回 | 541 個檔 | 比對前端用到的欄位；多數外國圖層走另一套畫法，**沒有比到** |
| 開瀏覽器並看過截圖 | 64 層（公開站） | 52 層正常、4 層不正常、8 層無法判斷（其中 5 層是站主限定） |

其餘約 3,300 層**沒有實際看過畫面**。

## 前後對照

| 項目 | 開始 | 現在 |
|---|---|---|
| 可否商用標記 | 幾乎沒有 | 登記簿 1,861 筆有標（可商用 1,799、不可 47、部分來源不可 15）；516 筆來源沒寫清楚，依規則不標 |
| 來源、授權、上游查不到 | 112 | 5（另有 92 筆沒寫產生程式，本來沒檢查，新列入） |
| 沒寫產生程式的登記 | 480 | 177（其中 92 筆有網站圖層） |
| 「說明・來源」卡沒有機關 | 88 層 | 0 層（未實作的 `medICUBeds` 已移除） |
| 使用者看得到的內部字樣 | 3 層＋人口與日本觀光卡 | 0 |

## 檔案

- [`layers.csv`](./layers.csv)：一層一列；每格是通過、不通過、不適用（附理由）、未測。
- [`issues.csv`](./issues.csv)：不通過的。[`browser.csv`](./browser.csv)：開過瀏覽器的 64 層。
- [`field_drift.csv`](./field_drift.csv)：欄位比對。527 個通過、7 個不適用、6 個待查（檔案沒有名稱欄，只是少文字標籤）、1 個讀取逾時未判定。
- [`orphans.csv`](./orphans.csv)：孤立資料候選 44 個（4 筆登記沒人用、40 個線上檔查不到引用；多數是程式組檔名，**刪除前要逐一確認**）。

## 本次修好

1. 資源回收廠、廢車場、其他廢棄物設施、投放點單獨打開時沒有任何點（建立條件漏寫）。本機開過四層，都畫得出來。
2. 等深線關掉「分帶填色」後圖例變灰。有單元測試；本機缺檔，沒有看過畫面。
3. 戶籍人口、日本觀光、越南保護區資訊卡外露內部查證字樣。
4. 噪音三層補上點位大小控制。
5. 83 層補上機關與授權；淹水感測授權查到 data.gov.tw 142979（第 1 版）。
6. 「說明・來源」卡新增「可否商用」。

## 還沒好

| 問題 | 層數 | 下一步 |
|---|---|---|
| 線上有檔、但不在部署清單 | 13 | ✅ 12-23 補進 `deploy/public-assets.lock.json`（19 檔，取線上檔核對；沒有重傳） |
| GFW 小時網格、航跡只到 2026-08-20 | 2 | ✅ 12-23 改讀 v3 版（到 2026-10-29）、圖例改寫停更原因。之後的資料抓不到：GFW 自 2026-11-03 起暫停逐船細格查詢，恢復日未公布 |
| 沒寫產生程式 | 92 筆 | 逐筆補，基準只減不增 |
| 上游沒有登記（日本建物與樹冠高度） | 2 | 補登 `jp_heights` |
| 臺北河濱樹木原始下載頁未記錄 | 1 | 查 analytics 紀錄 |
| 重症床位圖層沒有實作 | 1 | ✅ 12-23 站主同意刪除：網站空殼圖層已移除，pulse-data 登記待網站合併後另開 PR |
| 「圖層資料索引」偶發載入失敗 | 全站 | 抽驗時多次出現；索引本身 0.5 秒可讀到，疑似本機過忙，需在正常機器複測 |

## 端到端追蹤（12 層）

「看過」指本次在公開站看過截圖。

| 圖層 | 來源 | 產生程式 | 儲存 | 可否商用 | 看過 |
|---|---|---|---|---|---|
| 等深線 `isobath` | GEBCO 2025 | `base_map/gebco_isobath` | 向量磚＋倉庫 | 可 | 是 |
| 國有林班 `forestCompartments` | 農業部開放資料 | `forestry/national_forest_compartments` | 向量磚＋倉庫 | 可 | 是 |
| 山崩地滑敏感區 `landslideSensitiveZones` | data.gov.tw 27744 | `hazards/gsmma_landslide_sensitive_zones` | 向量磚 | 可 | 是 |
| 韓國橋梁 `krBridges` | data.go.kr 15081953 | `transportation/kr/bridges` | 向量磚＋倉庫 | 可 | 是 |
| 愛爾蘭土壤 `ieSoils` | data.gov.ie | `agriculture/ie/soils` | 向量磚＋倉庫 | 可 | 是 |
| 美國公路 `usHighways` | BTS 國家公路系統 | `transportation/us/rail_highways` | 向量磚＋倉庫 | 可 | 是 |
| 加拿大潮位站 `caTideStations` | open.canada.ca | `misc/ca/w04_build.py` | 向量磚＋倉庫 | 可 | 是 |
| 宗教場所 `religionTemples` | 內政部宗教資訊網 | `religion/temples` | 向量磚＋倉庫 | 可 | 是 |
| 淹水感測 `floodSensor` | data.gov.tw 142979 | 收集器 `uswg_realtime` | 即時資料庫 | 可 | 是 |
| 桃園水位 `taoyuanWaterLevel` | data.gov.tw 178962 | 收集器 `taoyuan_water_level` | 即時資料庫 | 可 | 是 |
| 航班 `flights` | OpenSky | 收集器 `flight_opensky` | 即時資料庫 | **不可** | 是 |
| 戶籍人口 `statsDemographicsTownshipPopulationTotal` | 內政部戶政司 | `demographics/household_registration_population` | 統計快照＋倉庫 | 未標（來源沒寫清楚） | 是 |
