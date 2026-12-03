# Status

**最後更新**：2026-12-02 v2.53.0 發版（地球總覽、2026 交通事故、日韓滑雪與台灣新圖層）。最近一次發版：2026-12-02 v2.53.0（前一版 v2.52.0 於 12-01）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## develop 待發版（未發布，2026-12-03）

- #1365 全球滑雪三層（worldSki*，DISPLAY_ONLY）：develop `ba27b0fa3`，CI 綠；R2 `site/world/world_ski_{areas,runs,lifts}.pmtiles` 已上傳並讀回大小一致（31,608,461／148,241,114／27,310,136 bytes）；analytics #527、pulse-data #192 已合。正式站未驗（`pulse-facts prod` 12-03 仍為 2.53.0）。
- #1360 禁菸場所補定位 69 點（`smokeFreePlaces` 改指 `smoke_free_places_points_20261204.pmtiles`，S3 deploy-assets 已上傳 3,331,735 bytes，未另讀回）；倉庫 `ds_poi_smoke_free_places`（10,734 列）與事故兩表（403,050／320,103 列，已移除 monthly_completeness）12-03 重發包（pulse-data #191），尚未 assemble_store（隨發版）。道路挖掘 #1359 未合（見 PROJECTS 12-04）。
- 下一步：站主拍板發版；發版後在正式站開全球滑雪三層目視；之後 BACKLOG WORLD-SKI-1（併掉日韓公開三層）、WORLD-SKI-2（日本 z9+ 雪道與森林撞色）。

## 2026-12-02：v2.53.0（已發布）

- 範圍：develop 領先 master 的全部（#1341 地球總覽；#1302 2026 A1／A2 事故與 2025 重做、#1348 臺中 A3；#1347 日韓滑雪與森林；#1339 菸害空間等六層；#1334 Wi-Fi 熱點與老人收容；#1336 鄉鎮統計 6 層；#1337／#1343 領土格狀態大類；#1352 小修；#1349／#1350／#1351 記帳、孤兒資產移出 lock、快照匯出改讀表）；站主 2026-12-02「連最近上 dev 的一起」發布。
- 發版前 site-sync dry-run：待上傳 0、S3 缺檔 0；三個事故 PMTiles 在 R2 皆 200。
- 發版後：coral-private 已於 12-02 14:12 重建（GUI-3 站主版門牌、日韓 Skimap 站主限定雪場；healthy、0 重啟，容器內 owner-data-assets 含 2 筆 skimap）；gis-platform #283（mig 583，Skimap 兩列 gated_layers）已合 main（`4d8ad878`，CI 綠），正式庫兩列已在（12-02 套用時 INSERT 0 0）；ASSET-2 刪 42 個孤兒檔（另取同意）；VIS-PACK-1 目視。

## 2026-12-01：v2.52.0（已發布）

- 範圍：develop 領先 master 的全部（#1318 荷蘭 38 層、#1327 瑞士 39 層、#1330 盧森堡 46 層、#1329 國家選單搜尋與依洲分組、#1321 同一故事圈、#1320 北市都計／崩塌小修、#1331 layer-status 329 層可分析）；站主 2026-12-01 同意整包發布。
- 分析倉庫 12-01 已組裝 20261201T080321Z（1129 表）並上 R2；MCP #136 已合並重建 analysis-prod（11 國各一題實測通過）；舊版 20261122 留一週（WH-ARCH-1，12-08）。整國落地檢討 skill 已合 analytics #512（`pulse-layer-release/references/country-landing.md`）。後續：CW-1、LS-GEN-1、MC-7、EU-VIS-1、LU-FLOOD-1。master dff3584a、tag v2.52.0、GitHub Release 已建；`pulse-facts prod` 確認正式站 2.52.0（main-DRLdAMhn.js）。

## 2026-12-01：v2.51.0（已發布）

- 範圍：develop 領先 master 的全部（#1245、#1246、#1309／#1310、#1312 新國家；#1277／#1284／#1285 選舉活動公開與 Day 12；#1288 微型感測器；AI：#1303、#1307、#1308、#1311、#1314、#1316；路況事故判斷 #1315、#1319；小修 #1304、#1305、#1299）。
- master 4f0501b、tag v2.51.0、GitHub Release；`pulse-facts prod` 確認正式站 2.51.0。不含之後合進 develop 的 #1318 荷蘭。
- 同日部署：research gateway f7134e8（#279 比較設定、#281 站主限定即時層分段代取）、collector cdb2391（#253 地震時區）；正式 MCP 更新到 2826be0（核心 27 支）。
- 發版後：選舉活動未登入可見（公開檔 1,542 點）；剩套 gis-platform #264 撤 RPC（站主確認）。

## 2026-11-29：v2.50.0（已發布）

| 項目 | 現況 |
|---|---|
| 正式版號 | v2.50.0 發版（站主 11-29「安穩度 乙，做完就發」）：develop → master。MINOR：領土格新類別。 |
| 範圍 | 領土格 10 大類與 6 軸雷達 #1274（上游 analytics #486；資產 `geo/h3_territory/*_20261130` 8 檔已上 S3／R2 並核對大小）；選舉統計 2026 開票結果 #1273（另一 session，計票資訊非正式公告，站主 11-29「發版 甲」一起發）；收尾記錄 #1272。 |
| 待續 | TERR-1 第二批新類別；TERR-2 小島（琉球、綠島、澎金馬）缺 DEM；TERR-5 ADR／計畫書補記；TERR-6 Mapbox 標誌；英文介面來源行與地名仍中文。 |

## 發版後動態（2026-11-30 查證）

| 項目 | 現況 |
|---|---|
| 正式站 | `pulse-facts prod`（2026-11-30 00:16）：正式站 `main-*.js` 為 2.50.0，與 origin/master 一致。 |
| develop 領先 master | #1277＋#1284（選舉活動改公開；mig 572 已套、公開檔已上 S3／R2，不需重建 coral-private）＋#1285（Day 12 文章）＋#1286／#1287（README 數字檢查、週巡檢讀國家包）＋#1288（「微型感測器」改名、停更提示、台灣時間）＋文件 PR。發版後：非站主身分驗選舉 1,542 點再撤舊 RPC（OWD-4）；目視微型感測器停更提示。 |
| 收集器 | 台電 3 支、水利署 5 支因 pulse-host IP 被擋，11-30 搬到 HiCloud VM（data-collectors #235／#236；pulse-host 8 個開關關閉），12-01 驗證（COL-PWR-WRA-1）。微型感測器：上游 LASS 09-01 起停更、無法回補；#238 守門部署 059308f、#239 臺中收集器部署 1848907（約 1,155 點）、mig 573 已套（RPC 只回 1 小時內觀測，10.9 ms）、S3 規則已加；12-07 起每週確認 LASS（COL-MICRO-1）。 |
| 其他 | 國道車速手動抓取停在 11-26（FWY-2）；全球事件月檔排程有在跑（11 月檔更新於台北 11-29 04:30）。 |

- 大掃除後續追蹤表：`.gis-agent-system/projects/2026-11-30-overnight-cleanup/FOLLOWUP.md`；未做的流程提案併在 BACKLOG FLOW-1。
- 接手：從 origin/develop 開分支；進度文件用 `git show origin/develop:<path>` 讀。
