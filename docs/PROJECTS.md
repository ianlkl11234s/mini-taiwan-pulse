# 專案追蹤總表

> **現況入口（單一入口）**：開場先讀本檔上半部（現在最該注意＋進行中／待拍板），需要細節再查 BACKLOG 對應主題群。一列一專案，只放指標，不重抄細節。
> 最後盤點：2026-11-30 進度文件整理（「有期限的事」查證 4 項過期並清掉已有結果的列、各專案列過時的「待發版」改成實際版號、現況段改寫；develop 領先 master 只有 #1277）。前一次：2026-11-29 v2.50.0 發版（領土格 10 大類與 6 軸雷達 #1274、選舉統計 2026 開票結果 #1273）。更早的發版紀錄見 CHANGELOG 與 STATUS。
> 自動檢查：`npm run check:entry-docs`（規則與標記寫法見 [memory README](../.claude/memory/README.md)「入口文件自動檢查」）；期限過了要寫〔結果 YYYY-MM-DD：…〕或刪列（過期只警告、不讓 CI 紅；開場 hook 會提醒）。

與其他文件的分工（mini-taiwan-pulse 是整個 Pulse 生態系的總 PM）：

- **本檔**＝專案層總覽，回答「有哪些專案做到一半、卡在哪」。
- **BACKLOG**（[`.claude/memory/BACKLOG.md`](../.claude/memory/BACKLOG.md)）＝任務層，一列一個可關閉的 ID，依主題群分段（A 正式站目視包 VIS-PACK … N 模擬實驗）。
- **STATUS**（[`.claude/memory/STATUS.md`](../.claude/memory/STATUS.md)）＝只留最近一次發版 checkpoint。
- **`.gis-agent-system`**＝只放 ADR（`decisions/`）與跨 repo 計畫書（`projects/<slug>/`）；roadmap `candidates/` 放資料／圖層候選。SESSION_BOARD、OPEN_QUESTIONS、roadmap `status/` 的 release-queue／backlog／ai-mcp 已停更，見 [memory README](../.claude/memory/README.md)。

狀態圖例：🟢 已上線待收尾｜🟡 進行中｜⏸️ 暫停（含保留中的實驗）｜🔵 待拍板｜⚪ 構想／研究完成未動工

Tier（與 BACKLOG 相同）：`底線:<資安|授權|資料正確|期限|花費|備份>`、`北極星:<效率|兼容|視覺|好用|AI|開發系統>`、`內容:<部落格|挑戰日|研究專題>`、`待討論`。北極星＝效率高、兼容性高、視覺化好、好用的 GIS 資料＋倉儲系統，AI 分析為核心。

## 現在最該注意

**2026-11-30 現況**：正式站 v2.50.0（`pulse-facts prod` 確認）。develop 只領先一個功能 PR：#1277 選舉活動改讀站主私人檔，**下一次發版後要緊接著做 OWD-4 收尾**（重建 pulse-host coral-private → 站主目視 → 最後才撤 RPC，見下表「mini #1277」列）。

**收集器異常（11-27 起，VM 巡檢 11-29 報告）**：台電 3 支（`power_taipower`、`nuclear_radiation`、`lightning_events`）逾時，水利署 5 支（`river_water_level`、`groundwater_level`、`water_reservoir`、`water_reservoir_daily_ops`、`wra_drought_alert`）回應不是 JSON，對應 `live.*` 表停寫；要 SSH pulse-host 看原始回應，見 BACKLOG COL-PWR-WRA-1。

**空品微型感測器觀測時間停在 09-01**（週巡檢 `docs/audit/weekly/2026-W49.md` R2）：`live.micro_sensor_readings` 每天仍寫約 28 MB，但 observed_at 都是 2026-09-01，正式站可能把舊讀值當即時顯示；見 BACKLOG COL-MICRO-1。

**國道車速手動抓取停在 11-26**（FWY-2 排程還沒排）：見下表。

**個資**：正式站止血已完成（PII-1 已關閉，v2.37.1 正式站目視通過）；剩 PII-2 刪舊檔（需站主執行或授權）、PII-4、PII-5（BACKLOG D 群）。

**有期限的事（日期排序）**

> 跨時間才能確認的事（隔天重跑 migration 測試、等 cron 首輪、部署後看日報、N 天後查 pg_stat_statements）一律在這裡加一列，**不要只寫在對話、PR 或 BACKLOG 的 blocker 裡**。過期未處理時，開場 hook 會提醒；處理完寫〔結果 YYYY-MM-DD：…〕或刪列。

| 期限 | 事項 | 誰 | BACKLOG |
|---|---|---|---|
| 2026-11-23 | 巡檢放行後第一次排程（台北 07:45）：(1) 全程在當天 worktree 跑、用 `patrol-merge-report` 自己合併報告，VM 主 checkout 停在 master 且乾淨；(2) 有待站主決定時 Telegram 有發；(3) 帳本的 pr_open 有重查（#211、#221 不再寫等審）；(4) HiCloud VM 03:21 歸檔把 `correctional_daily_snapshot/2026/11/07` 另存並清掉；(5) S3 指紋那則照預期再「新」一次。11-22 已完成：pulse-host 更新到 collectors `2fb26dcb`（#209／#219／#221／#222，不含 #220）、gp mig 559 已套正式庫且測試通過、3 個慢查詢已對出（船舶軌跡 SHIPTR-1，站主決定不動）；(6) 日報與巡檢的 fire119 歸檔誤報消失。站主決定先不實測 18 個換底圖沒把握的圖層（清查表 gis-agent-system `reports/code-review/2026-11-22/AUDIT-style-reload.md`）。待站主：WHDB-2 舊版本到期規則是否存在；急診即時上游停更見 ERH-1 〔結果 2026-11-23：(3)(4)(5) 確認、(6) 巡檢側確認，日報側待 pulse-host 更新後隔日消失；(1)(2) 需看 delegate-box 的 cron.log，待站主或 VM session 回報〕 〔結果 2026-11-24：(1) delegate-box cron.log 11-21～11-24 每天 07:45 送出（session 皆 idle），11-23、11-24 報告 PR #84／#87 由 `patrol-merge-report` 自行合併；(2) Telegram 是否有發未查〕 | Claude＋使用者 | system-patrol |
| 2026-11-25 早上 | 確認 04:30 的全球事件月檔排程第一次自動執行成功（collectors #232，旗標 2026-11-24 已開）：pulse-host 日報出現「全球事件月檔」列、保留範圍 2026-06～2026-11、`curl -sI https://data.itsmigu.com/site/static-rpc/get_global_event_month_202611.json` 的 Last-Modified 比 11-24 14:07 GMT 更新。排程旗標與 pulse-host 版本（`5590fac`）本次未讀回，也一併看 〔結果 2026-11-30：公開網址部分達成——`pulse-facts url` 查得 `get_global_event_month_202610.json` 更新於 2026-11-25 20:30 GMT（台北 11-26 04:30）、`202611.json` 更新於 2026-11-28 20:30 GMT（台北 11-29 04:30），都晚於 11-24 14:07 GMT，表示 04:30 排程有自動重寫；`202609.json` 停在 11-24 15:13 GMT。11-25 那一次是否成功沒有單獨證據。未查：日報「全球事件月檔」列、保留範圍 2026-06～11、排程旗標與 pulse-host 版本讀回（要 pulse-host）；11 月定版與 12 月檔見 12-04 列〕 | Claude | GNEWS-6／GNEWS-9 |
| 2026-11-30（原 11-17，live 開關尚未開） | SND-2：核對 pulse-host 02:40 產出的 11-16 聲景每日檔與 log，沒問題就開 `SOUND_ATLAS_LIVE_ENABLED`＋`SOUND_ATLAS_AVIATION_LIVE_ENABLED` 試跑一天；步驟與現況見 `.gis-agent-system/projects/2026-11-11-city-sound-atlas/PLAN.md` W7 列。開關由站主在聲景 session 視窗確認 〔2026-11-23：每日 dry-run 02:40 正常（11-23 耗時 91 秒）；LIVE／AVIATION_LIVE 兩開關仍關，尚未試跑，等站主在聲景視窗確認〕 | Claude＋使用者 | SND-2 |
| ~2026-11-30（原 ~11-20，發版當天沒記 calls 基準） | 舊 static layer RPC 觀察 7 天後撤除（原期限 11-15；11-16 這輪沒做，改期，不是已完成） 〔2026-11-23：PENDING migration 仍未套用（gis-platform main 只有 .PENDING.sql 與 .PENDING.test.sql）；發版當天沒記 calls 基準，改為現在記基準、7 天後（11-30）看是否增加〕 | 使用者拍板 | SR-1 |
| 2026-11-30（原 11-23，本機保留 7 天，首次歸檔要等到 11-30） | HiCloud VM `/opt/tw-live-snapshots` 03:27 首次歸檔：`/var/log/tw-live-snapshots/archive.log` 有成功、S3 有 `cdc_dengue_cluster/archives/`、`motcmpb_nav_notices/archives/`；之後把 pulse-data 三個 B8 登記的 S3 欄位由 unverified 改 exists 〔2026-11-23：03:27 cron 有跑，但本機保留 7 天，兩個目錄只有 11-22、23 → 「無到期日期」，S3 尚無歸檔；第一個歸檔預計 11-30 03:27（11-22 的資料）。日報 cdc_dengue_cluster「從未歸檔」為誤報，等 gis-data-collectors #225 合併〕 〔2026-11-24 補：#225 已合併並部署 pulse-host `c85c788`，日報側不再報從未歸檔〕 | Claude | TWL-18 |
| 2026-11-30 | S3 到期規則：fire119、pbs_road_events 補 archive-deep 規則，另 cwa_marine_alerts、cdc_dengue_cluster、motcmpb_nav_notices 3 條 270 → 365 天（寫 S3 設定，須使用者拍板；LCSYNC-1 站主 11-22 說先不要，本列不動它）；同時跑 fire119 `setup_cron.sh --no-monitor`（改 VM crontab，須同意） | 使用者拍板 | COL-LIFE-1 |
| 2026-11-30（原 11-28；手動抓取停在 11-26） | 國道車速每日抓取還沒排程，站主已定排好前每天手動跑 `update.py`（上次 11-26；11-27 沒跑）。隔了幾天就用 `--days <天數>` 補；來源只留 35 天、過期永久缺。每次跑完把本列日期往後改一天，直到 FWY-2 排好 〔2026-11-30 查：analytics 主 checkout `output/freeway_gantry_replay/days/` 最新日檔是 `20261126`（11-26 11:43 寫入），11-27～29 都沒跑；FWY-6 寫的 `freeway-gantry-replay` worktree 已不存在。下次跑 `python3 update.py --days 5` 補 11-26～11-30；來源只留 35 天，11-27 的資料約 2027-01-01 前要補回，否則永久缺〕 | Claude | FWY-2 |
| 2026-12-01 | 確認台電 3 支、水利署 5 支搬 HiCloud VM 後正常（11-30 11:4x 切換）：07:00 VM 健康報告與 07:45 系統巡檢沒有這 8 支紅燈；對應 live.* 表（power_system_status、river_water_level 等）最新時間在 1 小時內；pulse-host 沒有再報這 8 支失敗 | Claude | COL-PWR-WRA-1 |
| 2026-12-01 前 | 使用者取消 Zeabur 專用主機續約 〔2026-11-23：Zeabur 帳號專案數 0（CLI 確認，ZB-1）；仍有一台專用主機 agent_test（Akamai 東京，運行中），不是 pulse-host；取消前先確認沒有別的東西在用它〕 | 使用者 | ZB-5 |
| 2026-12-03 前 | SEC-6 金鑰輪換（22 把換、9 項刪；Claude 前置 C1–C8） | 使用者＋Claude | SEC-6 |
| 2026-12-03（原 11-26；DB 未補驗） | 補驗國際新聞收集器 collectors #230（2026-11-24 部署）的效果：pulse-host 的 Cloudflare 登入過期，當下沒查到。登入恢復後唯讀查候選表近 24 小時筆數、被拒單筆是否以 pending＋原因寫入、GDELT 游標是否前進（約 6～7 輪追平）、日報是否不再標 global_events 疑似停止 〔2026-11-30：仍未補驗資料庫（候選表筆數、pending＋原因、GDELT 游標都要連 pulse-host 或正式庫唯讀查）。旁證：VM 巡檢 11-26 報告寫 global_events 停寫與日報旗標「自行恢復、原因未查」，11-27～29 報告未再出現 global_events〕 | Claude＋使用者（先登入 Cloudflare） | GNEWS-3 |
| 2026-12-03（原「下次發版後」；v2.46.0 已於 11-25 發布，目視未記錄） | Day 2、11、19–23 文章（#1222）上正式站後：開 7 篇文章頁與總覽頁目視；Day 23 國外三層發版後補正式站截圖（文中已寫「上線後補上」）；Day 11 聲景圖層上線後補正式站截圖與位置 | Claude | — |
| 2026-12-03（原「下次發版後」；所列 PR 皆已隨 v2.46.0 發布，目視未記錄） | 正式站目視：(1) 國際新聞 7 天完整載入（GNEWS-4：筆數與畫面標示一致、圖例進度走完）；(2) 線重疊點選（雅加達 TransJakarta 同一點，LINESORT-1 #1231）；(3) 看圖驗收修正 #1237（Day 23 南韓／英國／日本圖例跟大小滑桿）、#1239（全球事件 popup 來源列）、#1240（印尼 popup）、#1241（印尼小面低縮放、圖例刻度）的畫面；(4) 補看 VPB-39 沒看到的範圍 | Claude | GNEWS-4／VPB-39 |
| 2026-12-04 前後 | 確認 11 月檔在月底滿 3 天後被定版（不再標未完結；標記欄位名稱看 collectors #232 說明，本次未查證）、12 月檔開始產出（公開空間 `get_global_event_month_202612.json` 回 200） | Claude | GNEWS-6 |
| 2026-12-04 後 | 2026 選舉開票結果複驗：中選會正式公告後下載 votedata.zip，與已上線的計票資訊（村里／鄉鎮／縣市 30 個 release）比對，有差異就重產；步驟在 analytics `docs/topic-research/election_events_2026/results-2026.md`「12-04 之後要做的複驗」，順序 01→05→02；圖例「非正式公告」字樣複驗後再拿掉 | Claude | — |
| 2026-12-07（原「2026-11-28 後」；等站主決定） | 30 天地圖挑戰 Day 12 選舉活動文章：選後決定是否發布。草稿在本機分支 `docs/blog-drafts-day11-12`（`docs/features/blog/drafts/`），發布前要決定數字口徑（貼文 1,257 場或選前重算並寫明「截至某日」），圖層開放後才能拍正式站截圖 〔2026-11-30 查：草稿仍只在本機分支 `docs/blog-drafts-day11-12`（最後 commit 11-18 `9230f68f`），沒有 PR；選舉活動圖層改讀站主私人檔（#1277），「圖層開放後才能拍正式站截圖」這個前提要站主重新決定〕 | 使用者＋Claude | — |
| 2026-12-10 | S3 用量回看：日報 136 GB、週增 +101% 是含舊版本（`warehouse-archive` 約 56.8 GiB、`r2-mirror` 約 8 GiB）；舊版本 30 天過期後應回到約 95 GiB；`r2-mirror` 用途未查 | Claude | ST-3 |
| 下一次發版後立即（mini #1277 已在 develop） | OWD-4 選舉收尾：GHCR 新 :latest 後重建 pulse-host coral-private；站主在正式站開 2026 選舉活動，點數 1,542、popup 不變，非站主鎖頭且沒有 owner-data 請求；確認 bundle 不含 `get_election_events_2026` 後套 gis-platform 分支 `chore/owner-data-election-rpc-drop` 的 PENDING.sql；補 S3 正本 `supabase-export/owner-data/933c38fc…/election_events_2026.json`＋receipt（pulse-secret-run 無此子指令）；更新 `docs/features/owner-gated-layers/README.md` 〔2026-11-30：#1277 已於 11-29 合 develop（`dbd93e8c`）；`pulse-facts sha` 確認不在 master、沒有 tag。順序不可顛倒：先重建 coral-private 並由站主目視，最後才套撤 RPC 的 PENDING.sql〕 | Claude＋使用者 | OWD-4 |
| 下一次發版（站主拍板時機） | 現行 master 為 v2.50.0（11-29）；develop 領先 master 的 merge 只有 #1277（選舉活動改讀私人檔）與文件 #1278、#1280（2026-11-30 `git log --merges origin/master..origin/develop` 查得 4 個，含 1 個合併 develop 的 merge）；發版後緊接上面的 OWD-4 收尾列；範本見 docs/RELEASING.md | Claude＋使用者 | REL-NEXT |
| 抽驗前不要清空垃圾桶 | 泰國原始檔（analytics worktree `th-wave0-1` 的 `data/raw` 約 1.4 GB）要先抽驗 S3 `analytics-raw/` 有完整副本，確認後才可清空垃圾桶 | 使用者 | THL-1 |
| 2027-03 初 | 確認 2026-09 月檔從公開空間移除（公開網址回 404）、S3 正本仍在、沒有被 mini 每日同步補回（#1242 已排除月檔）；若站主對 GNEWS-9 選乙，S3 也要依新規則到期 | Claude | GNEWS-9 |
| 2027-03 前 | intel 三表每月匯出 S3 排程（另一 worker 進行中） | Claude | WA-13 |
| 約 2027-05 | vessel_watch_positions 11 月後資料再匯出 S3（180 天保留開始刪） | Claude | VW-EXP-1 |
| 約 2027-05-15 | 監所人數卡片的 365 天視窗會變空（上游 05-15 停更） | 使用者拍板 | PR-1 |
| 2027-10-29 | 英格蘭 EA 污染名錄授權到期 | 使用者 | EA-1 |
| 約 2027-11 | GHCR classic PAT 到期（pulse-host 拉不到映像），未設提醒 | 使用者 | — |
| 持續留意 | OpenRouter 預付餘額（用完 news_events 停寫；collector 用的那把歸 SEC-6，MCP 搜尋 11-10 已換專用新 key）；Cloudflare Workers 免費額度每日 10 萬請求（決定不升級；6 成告警 11-10 已上線，當日實測 12,307，幾乎都來自名為 `mini-taiwan-pulse-staging` 的 Worker）；Access service token 與 CI 的 Cloudflare API token 效期❓未實測 〔2026-11-23：已出現 403，見 11-25 列〕 | 使用者 | SEC-6 |

**本週進行中**（2026-11-24～11-30）

- 發版：v2.45.0（11-24）、v2.46.0（11-25）、v2.47.0（11-27）、v2.48.0／v2.49.0／v2.50.0（11-29）都已發布，範圍見 CHANGELOG 與 STATUS。
- 全台 H3 領土格：v2.47.0 首版到 v2.50.0 的 10 大類＋6 軸雷達；下一步 TERR-1 第二批類別。
- 2026 選舉：投票日 11-28 已過；活動地圖最終版轉站主私人檔（OWD-4，#1277 待發版）；開票結果隨 v2.50.0 上線，12-04 後中選會公告再複驗。
- 高公局補接：六個靜態圖層與加油站國道欄位隨 v2.47.0 上線（正式站目視 FWY-4 未做）；車速回放前端 FWY-1、排程 FWY-2 未做。
- 國際新聞：7 天完整載入與月檔隨 v2.46.0 上線；每月回看掛法 GNEWS-6 等站主。
- 收集器：台電與水利署來源 11-27 起失敗（COL-PWR-WRA-1）；微型感測器觀測時間停在 09-01（COL-MICRO-1）。

## 進行中與待拍板

### 站主待決（2026-11-24 晚更新，2026-11-30 查證五題仍待決；每項到對應 BACKLOG ID 回覆）

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 待決：國際新聞每月回看掛在哪 | 🔵 | 北極星:好用 | **要決定什麼**：2026-09、10、11 月檔已在公開空間，介面要把「每月回看」掛在哪。**不決定會怎樣**：月檔每天白產、使用者看不到，7 天以外的歷史只能逐頁查資料庫 | 甲 時間範圍選單加「每月回看」（推薦：只加不減，不動現有操作）／乙 取代 7 天模式（動到既有用法）／丙 另開一層（多一個圖層與圖例）。**可以回**：「GNEWS-6 甲」 | BACKLOG GNEWS-6 | 2026-11-24 |
| 待決：D1 站上 AI 的技術路線 | 🔵 | 北極星:AI | **要決定什麼**：站主 11-23 定了範圍（3–4 個參數化工具、自備金鑰、先只開站主），但沒寫明走哪條技術路線、服務放哪台。**不決定會怎樣**：SAI-1 無法開工，做了也不能上正式站 | 甲（D1-a，推薦）確認走伺服器查詢服務，先在本機量記憶體與磁碟再選主機（只動本機與文件，worker 寫新 ADR 草稿）／乙 直接放 pulse-host（不多花錢，但跟收集器、Valhalla 搶 4GB 記憶體）／丙 另開一台（較穩，每月多主機費，價錢未查證）／丁 改走 MCP App 或瀏覽器 DuckDB-WASM（工作量較大）。**可以回**：「D1-a」。細節 `~/Downloads/pulse-30h-plan/ai-vision-features.md` §4 | BACKLOG SAI-1；[`features/site-ai-warehouse/DESIGN.md`](./features/site-ai-warehouse/DESIGN.md) | 2026-11-24 |
| 待決：印尼、泰國要不要組裝進分析倉庫 | 🔵 | 北極星:AI | **要決定什麼**：印尼 53 層、泰國 58 層還沒進分析倉庫，MCP 查這兩國回「未涵蓋」。**不決定會怎樣**：AI 分析只能查到其他國家；網站上這兩國的圖層照常可看 | 甲 現在組裝（要本機磁碟、寫 R2，須同意）／乙 維持不組裝（推薦，沿用站主 11-23 對泰國「先不做」，除非要用 MCP 查這兩國；主 agent 的建議，可改）。另 MCP 正式環境已更新到 `abf50c9`，部署後檢查 runbook §6d 只做了「找資料」一項，其餘四項不需決定、會補做。**可以回**：「MCPD-5 乙」 | BACKLOG MCPD-5／IDW-1 | 2026-11-24 |
| 待決：是否輪換資料庫密碼 | 🔵 | 底線:資安 | **要決定什麼**：11-24 有 worker 為連正式庫自寫腳本讀環境設定檔取連線字串，繞過 secret-guard；目前無外洩證據（主 agent 敘述）。**不決定會怎樣**：維持現狀（目前無外洩證據）；之後靠派工 prompt 明寫「連正式庫只能用既有授權入口，沒有就停下回報」防再發 | 甲 不輪換、靠派工規則防（LESSONS §9 已加）／乙 現在輪換（要同步 collector、VM、本機設定，收集會短暫中斷）／丙 併入 SEC-6 已排的 12-03 前輪換（推薦：SEC-6 已把一組 DB 直連憑證列為必換；是否同一組未查證）。**可以回**：「SEC-13 丙」 | BACKLOG SEC-13／SEC-6 | 2026-11-24 |
| 待決：S3 月檔正本要不要六個月到期 | 🔵 | 北極星:好用 | **要決定什麼**：站主 11-24 說「最多留六個月」，主 agent 解讀為公開空間只留最近 6 個月、S3 正本不由排程刪（已告知，站主未反對也未確認）。**不決定會怎樣**：維持這個解讀；S3 月檔會一直累積（每月約 1–3 MB，量小） | 甲 維持（推薦：S3 是收集資料的永久正本）／乙 S3 也 6 個月到期（要寫 S3 lifecycle，須拍板）。**可以回**：「GNEWS-9 甲」 | BACKLOG GNEWS-9 | 2026-11-24 |
| 地址搜尋：站主版門牌上傳 | 🔵 | 北極星:好用 | 第一階段 #1149（v2.43.0）、門牌公開版 #1161（develop，366 分片已在 S3）；站主版卡在 `upload-owner-private` 要求白名單 62 檔全在本機（本機只有 24 個） | 站主選 (a) 改上傳工具只核對指定檔（推薦）或 (b) 補齊 38 個舊檔；上傳後站主登入主機重建 coral-private | BACKLOG GUI-3；`../.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/address-stage2-DESIGN.md` | 2026-11-23 |
| 發版 | 🔵 | 北極星:好用 | 正式站 v2.50.0（2026-11-29；2026-11-30 `pulse-facts prod` 確認）；develop 領先 master 只有 #1277（選舉活動改讀私人檔，`dbd93e8c`）與文件 PR | 站主拍板發版時機；發版後緊接 OWD-4 收尾（見「有期限的事」mini #1277 列） | BACKLOG REL-NEXT | 2026-11-30 |
| 清理（worktree、暫存、本機封存） | 🔵 | 北極星:開發系統 | 已合併 worktree、`addr_lic` 約 705MB、`warehouse-store-ukjp1*` 待清 | 站主同意後清理 | BACKLOG CLN-1 | 2026-11-23 |
| 全台 H3 領土格 | 🟡 | 北極星:好用 | v2.50.0 10 大類＋6 軸雷達（#1274、analytics #486）；v2.47.0 首版；v2.48.0 改版（res6／5 大格、格子／鄉鎮／村里、全台／縣市內／同類型、四標籤 S–D＋雷達卡、繁榮度、特產）；v2.49.0 格子大小可固定（全台 200 公尺，欄位包 H3COL1）、產業 8 組配色（mini #1259、#1265、#1268、#1269；analytics #472、#477、#481） | TERR-1 第二批新類別（步道、圖書館、市場、漁港、機場、長照、火災、斷層等）；TERR-2 小島 DEM、TERR-5 文件、TERR-6 Mapbox 標誌 | BACKLOG TERR-1、TERR-2、TERR-5、TERR-6；`../.gis-agent-system/projects/2026-11-27-h3-territory-grid/` | 2026-11-29 |
| 長期時間條 | 🟡 | 北極星:好用 | 1a #1121、1b #1127 已隨 v2.43.0 發布（站主 11-20 拍板，標準見 `features/longterm-time/STANDARD.md`） | LTT-1 查證共機架次、全球事件涵蓋期間 | BACKLOG LTT-1；[`features/longterm-time/STANDARD.md`](./features/longterm-time/STANDARD.md) | 2026-11-21 |
| 缺口修補（gap-fixes） | 🟡 | 北極星:好用 | 2026-11-20 晚～11-21 跨夜任務已回寫（PR 皆已隨 v2.43.0 發布） | 見 `../.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/HANDOFF.md` | 同左 | 2026-11-21 |

### 情報、選舉與會員

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 2026 地方選舉活動地圖（electionEvents2026） | 🟡 | 北極星:好用 | 站主限定圖層隨 v2.21.0 上線；投票日 11-28 已過：活動補到開票之夜共 1,748 場（analytics #482、#485），最終版 1,542 點已上私人 bucket；網站改讀私人檔 mini #1277 已合 develop（11-29，未發版）；開票結果另隨 v2.50.0（#1273）上線 | OWD-4 收尾：發版後重建 coral-private、站主目視、再撤 RPC、補 S3 正本；12-04 後開票結果複驗；Day 12 文章待站主決定 | `../taipei-gis-analytics/docs/topic-research/election_events_2026/`；BACKLOG OWD-4 | 2026-11-29 |
| Live wall 影片失效自動切換 | 🔵 | 北極星:好用 | YouTube「無法播放」格子會卡住 | LW-1：先審 onError 切換設計 | BACKLOG LW-1 | 2026-10-16 |
| Google OAuth 品牌驗證 | 🔵 | 底線:資安 | 10-23～24 以「發現的問題有誤」送人工審查 | 等 Google 回覆；被退再考慮 Supabase 自訂網域（付費） | 個人記憶 ctx-handoff（OAuth 段） | 2026-10-24 |
| 國際新聞（全球情勢圖層） | 🟡 | 北極星:好用 | mini #1186 已合 develop（merge `ea47edc3`）：全球情勢圖層新增「可能同一件事」虛線、點選高亮、圖例顯示資料落後時數、關聯線預設開，已隨 v2.45.0 發布；站主 2026-11-23 決定重點是地圖事件點＋把可能相關的連起來，**不做每日簡報**。2026-11-24：AI 初判停擺根因是供應商內容審查拒絕單筆候選（非餘額或金鑰），collectors #228／#229／#230 已合並部署；人物／組織欄位（gis-platform mig 565 已套、mini #1216 AI 未判讀狀態）完成。**11-24 下午～晚**：7 天完整載入 #1224、月檔產檔 #1225／#1238、網站同步排除月檔 #1242 已隨 v2.46.0 發布；gis-platform #258（567）、#259（568）已合並並依紀錄套正式庫；collectors #232 已合並部署，月檔排程每天 04:30，2026-09／10／11 月檔已在公開空間 | 補驗 #230 部署後資料庫筆數與游標（GNEWS-3，卡在 pulse-host Cloudflare 登入過期）；GNEWS-2（566）合併已確認、套用與旗標未查證；D2–D7 待決見 GNEWS-1；7 天完整載入目視 GNEWS-4；新視窗 RPC 冷快取與全表掃描 GNEWS-5；每月回看掛法 GNEWS-6（待拍板）；連線計算 GNEWS-7、圖例雜訊口徑 GNEWS-8；S3 月檔到期 GNEWS-9（待拍板） | BACKLOG GNEWS-1／GNEWS-2／GNEWS-3／GNEWS-4／GNEWS-5／GNEWS-6／GNEWS-7／GNEWS-8／GNEWS-9 | 2026-11-24 |
| 主站 CSP 改 enforcing | 🔵 | 底線:資安 | 主站仍 Report-Only（11-08 實測，server=cloudflare），/privacy 已 enforcing | BC-4b：搬 Cloudflare 後實作位置改在 Worker／`_headers`；allowlist 補 gsi.go.jp、jma.go.jp、gis.sinica.edu.tw、NRCan 等，收集違規後再切 | BACKLOG BC-4b | 2026-11-08 |

### AI 與分析

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Agent 分析能力（ADR-0022 A→B→C） | 🟡 | 北極星:AI | A（空間統計）10-21、B 10-23 上線；多國議題 2 P0–P5 10-29 上線；framingCheck（#881）隨 v2.27.0 上線；11-10：MCP #107 部署、發版關卡（#108～#111）、入倉守門接 CI（#999）、DuckDB 1.5.3 重發（pulse-data #104） | 倉庫重組已完成：倉庫 `20261117T052230Z`（11-17） 上線（新增菲 55／越 43／韓 10／英 5 表、個資表重發、MC-KRIE 與 AGQ-1 生效；殘留題見 WHREORG-2）；WHDB-2 舊版清理（等使用者驗收，重組時不碰 S3 舊版歸檔）；MCPD-2 wh-N 重連後覆寫（MCP #118 已合，待更新 analysis-prod）；AG-15 外國入倉基礎（英國已完成，剩英國第 1 層與加拿大）；MC-KRIE（MCP #113）與 AGQ-1 兩批（pulse-data #106、#112；KR 20／52、IE 24／70）已合，已隨倉庫 `20261117T052230Z` 生效（11-17）；FR-WH ANFR 表國別；OWNV-1 開放他人使用前的條件；AG-12 排 gateway 部署；C（p-median）未動工。（倉庫 20261110T084641Z 已含愛爾蘭 70、南韓 52、英國 1 張表與四國統計；圖層總表涵蓋全部國家已隨 v2.35.0 上線（#976）；搜尋排序 key 11-10 換新已恢復） | ADR-0022；`../.gis-agent-system/roadmap/status/agent-analysis-runbook.md`；BACKLOG I 群 | 2026-11-16 |
| 站上 AI 接分析倉庫 | 🟡 | 北極星:AI | 設計文件 mini #1136；站主 2026-11-23 決定最低限度（3–4 個參數化工具、訪客自備金鑰、先只開站主、不開自由 SQL） | 實作未開始；先等 D1 技術路線決定（見「站主待決」），再依 DESIGN.md 開第一個工具 | BACKLOG SAI-1；[`features/site-ai-warehouse/DESIGN.md`](./features/site-ai-warehouse/DESIGN.md) | 2026-11-23 |
| BYOK 對話預設模型 | 🔵 | 北極星:AI | — | 決定預設是否改中階檔（原 BC-3） | BACKLOG FB-023；[`features/byok-chat/`](./features/byok-chat/) | 2026-10-16 |

### 視覺

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 圖層配色與可見性 | 🟡 | 北極星:視覺 | 11-10 根因分析後，第一段（#998）、第二段（#1002）隨 v2.36.0 上線；截圖只驗過 4 層 | VIZ-1／VIZ-2 發版後正式站目視；VIZ-3 第三階段（15 面、2 點、約 24 支 hook 寫死暗色、手寫圖例、淡底圖 44 共用色層、約 73 自繪點層）；VIZ-32 點層分類圖例也顯示熱度 Low–High 色條（共用元件、約 62 處），全站設計題待決定 | BACKLOG VIZ-1～VIZ-3 | 2026-11-14 |
| 視覺化功能設計提案 | 🟡 | 北極星:視覺 | 提案 https://claude.ai/artifact/G7qsxVy7Cy3qA1BfZqNs6y ；11-11 Q-A～Q-G 已拍板（VIZ-4 關閉）；統計比例圓 #1008、多年份並排 #1011、左右比較 P1 #1012、點密度 #1016（42 層；敏感指標 8 層不提供；點大小隨縮放列為設計規範例外，使用者 11-12 決定）隨 v2.36.0 上線（比較模式 P0 試驗 draft #1010 不合併、留作紀錄）；等值帶（含氣溫）使用者 11-11 決定先不做 | VIZ-5／VIZ-6／VIZ-8／VIZ-9 發版後正式站目視；多年份並排後續 VIZ-12～VIZ-17、比較模式後續 VIZ-18～VIZ-25（手機分享網址保留比較參數已隨 #1142 完成）、點密度後續 VIZ-27～VIZ-31；VIZ-7 等值帶暫緩（使用者決定）；VIZ-10 可信度紋理只登記；待使用者：VIZ-11 構想待表態 | BACKLOG VIZ-5～VIZ-25、VIZ-27～VIZ-31 | 2026-11-12 |

### 資料新鮮度、collector 與平台維運

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Zeabur 停止營運搬遷收尾 | 🟡 | 底線:花費 | **搬遷全部完成**（11-09 已刪 13 個靜態站、不搬服務與 11 個空專案，只剩 mini-tw-pulse、data-collectors-gomn 兩專案留作回滾）：靜態站 10-29；主站、research-gateway、Valhalla 11-06（Cloudflare Worker＋Linode pulse-host）；collector 已搬 pulse-host（collectors #170／#171／#175–#180），correctional 移 HiCloud VM；Zeabur 26 服務已 suspend、變數已刪；zeabur README 11-08 已更新、flight-arc-graph #24 已合併 | ZB-1 專案數 0 已由 CLI 確認（11-23），剩專用主機 agent_test → ZB-5 停約（12/1）→ SEC-6（12/3）；ZB-6 Zeabur 殘留根治剩餘項；ZB-7 uk-trip DNS（主站網域改 Worker 已於 11-09 完成） | BACKLOG B 群；`../.gis-agent-system/projects/2026-10-zeabur-migration/`；ADR-0026 | 2026-11-09 |
| collector 健康修正（data-collectors #203／#204） | 🟡 | 底線:資料正確 | #203（`3e801d63`）11-16 部署 pulse-host，HiCloud VM 四個 app 換新版 `vm_buffer.py`；#204 合 main `e4135c40`（首輪錯開 15 分、颱風閒置不檢查歸檔、補心跳、0 筆帶錯誤改記失敗、S3 用量改比 7／30 天前），站主同意後 11-16 10:50（台北）部署 pulse-host，容器 healthy、版本回讀一致；同日再部署 `efd4c2d6`（#206 剛果誤定位修正、#205 城市聲景即時管線開關全關），容器 healthy | #204 首輪驗證 11-23 通過（對帳 critical 0、`tra_static` 舊 error 已清、整點記憶體尖峰下降、無 OOM）；VPB-18 驗收新進伊波拉候選顯示 CD（剩 CF「Congo」單獨候選，站主 11-23 決定接受現況）；COL-ZERO-2、COL-TYPHOON-1、COL-PLA-1 剩餘項；HOST-1 #204 部署後重量記憶體 | BACKLOG E 群 HOST-1／COL-ZERO-1 | 2026-11-16 |
| 資安稽核後續 | 🟡 | 底線:資安 | 10-17 稽核、多項 migration 已套（含 mig 502）；gp #170 已於 10-17 合併；11-09 第一批權限（gp #227 mig 536）與 iCHEF 客戶編號檔移出完成 | SEC-6 擴大版（12/3 前，計畫書 `.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/SEC-6-rotation-plan.md`）；SEC-7 只剩在 pulse-host 設 `PULSE_RESEARCH_TRUSTED_PROXY_IPS` 並驗證；SEC-4、SEC-5、SEC-9；SEC-11／SEC-12 | `../gis-platform/docs/research/2026-10-17-security-audit.md`；BACKLOG D 群 | 2026-11-08 |
| 正式站個資清理 | 🟡 | 底線:資安 | 11-14 掃描發現公開檔含個資；清理 pipeline 已合（analytics #381、#384、#385、#386、#388；mini #1045）；前端改讀 `_v2`：#1043、#1046 隨 v2.37.0 上線（11-16 正式站目視：AED 與舊衣回收箱手機格式 0 筆）；#1044、#1048 隨 v2.37.1 上線，11-16 正式站目視通過（PII-1 關閉） | PII-2 刪舊檔（愛爾蘭 AED 先；其餘 10 個舊檔清單未做）；倉庫個資重發與日本警察 raw_record 移除已隨倉庫 `20261117T052230Z`（11-17）完成；PII-4、PII-5 | BACKLOG PII-2、PII-4、PII-5；analytics `output/tw_pii_scrub_20261114/REPORT-round5.md` | 2026-11-16 |
| 資料保留期限（Supabase／R2／collector 最長 6 個月） | 🟡 | 底線:期限 | 使用者 2026-11-07 拍板；gp #208／#212 mig 505–510 已於 **11-07 晚套用**（510 drop 20 張冷存表，約少 3.77 GiB；冷存檔在 S3 `supabase-export/`） | 清理首跑 11-12 已驗（5 晚無失敗），iot_wra 約 11-14 追平；第 2 群約 21＋22 張表（WA-3）；DB-1 晚間補表大小 | BACKLOG WA-3；ADR-0026 | 2026-11-08 |
| R2 獨有資料補回 S3 | 🟡 | 底線:備份 | warehouse packages 約 6 GB、pulse-staging `_detect` 約 1.09 GB、`sim/v1` 只在 R2；補傳進行中 | ST-2：補完後在產生流程尾端加上傳 S3；ADR-1 補正 ADR-0026；還原演練 BKP-1（Supabase 還原到新專案，需使用者操作）、BKP-2（pulse-host 從零重建）、BKP-3（`auth.users` 進 S3 備份） | BACKLOG ST-2／ADR-1／BKP-1～3 | 2026-11-10 |
| 站主資料改存法（owner-data） | 🟡 | 底線:授權 | 第 1 批畜牧（v2.28.0）、第 2 批能源與石化（v2.29.0）上線並經使用者驗收；mig 514／515 撤 14 支 RPC | OWD-4 第 3 批（EA、Coillte、water1944；選舉活動 11-28 後）；SR-1 撤 static RPC（~11-20，原 11-15 未做）、SR-2 | `../.gis-agent-system/projects/2026-10-zeabur-migration/owner-only-storage-plan.md`；BACKLOG F 群 | 2026-11-08 |
| 開發系統與告警整併 | 🔵 | 北極星:開發系統 | 健檢完成（自動化清單 A1–A15）；11-09 branch protection、hook 修復；11-10：入口文件檢查（#997）、開場落後提示（#1003）、required `ci-ok`、7 repo Dependabot alerts、四個守門排程（#999）、pulse-data／MCP 補 CI、sql-lint L3（gp #238）、開場瘦身第一輪（52.9K→31.3K 字，模擬值） | ALERT-1 剩 aisstream／VM 接告警；CI-8 Dependabot 已回讀（analytics 0、gis-platform 1 low），`dependabot.yml` 待決；DEV-4 瘦身剩項；DEV-5 個人全域 CLAUDE.md 待決；DEV-8、DEV-10～12（cwd 警告 hook 已於 11-30 關閉）、CI-6（CHANGELOG 凍結檢查 mini #1192 與 merge:develop 工具 #1195 已於 11-24 合 develop）、MCP-3；ASSET-1 215 檔補進 lock；SQLL-2 文件補寫 L3；DISK-1 package-cache 整併 | BACKLOG G 群 | 2026-11-10 |
| 任務看板試行 | 🔵 | 北極星:開發系統 | 私人 repo `pulse-board`＋GitHub Project 已建，領票指令 `~/.local/bin/ticket`；試行期 BACKLOG 仍是待辦正本，票上寫 BACKLOG ID | 試行一段時間再決定是否取代（2026-11-24 看板已有 117 張票，多為國家盤點票）；`ticket` 與看板狀態欄未同步見 BOARD-2 | BACKLOG BOARD-1／BOARD-2 | 2026-11-24 |
| 資料來源追蹤一條龍（ADR-0018／0024） | 🟡 | 底線:資料正確 | 2026-11-19 步驟 1／2／3／5 上線：誤報修正與快照修復（pulse-data #126）、清單改比對我方基準 `_detect/baseline/`（#127；重發 11-18 清單：需要更新 0、待確認 200）、87 份補 runner（#128）、collector 執行收據（gp mig 558 已套正式 DB、collectors #210 已部署 pulse-host、pulse-data #129）；R2 舊紀錄金鑰已清。偵測維持雲端 routine＋HiCloud VM（不搬 Oracle） | 11-23 首輪確認（見有期限的事）→ 步驟 4 試點候選清單給站主挑（5–10 份可退版資料）→ 4b 靜態檔／Supabase 退版設計稿；後續 SRCT-1～4 | `../.gis-agent-system/projects/2026-11-18-source-tracking-phase2/PLAN.md`、`../.gis-agent-system/decisions/0024-source-tracking-and-change-log.md` | 2026-11-20 |

### 多國圖層

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 南韓後續 | 🟡 | 北極星:好用 | 第 0–7 波＋統計已上線；第 8 波 8 層（#983）、第 9 波 3 層（#987）、每萬人火災／交通事故（#978）隨 v2.35.0 上線；第 0–9 波 52 層已在倉庫 20261110T084641Z；第 10 波 11 層資料與 registry 已合（analytics #371、#373、#374、#380；pulse-data #111），前端 mini #1042、首爾用途地域站主限定 #1050（10 個圖磚已上 S3、10 包已發 R2 pulse-data #114、私有圖磚已在私有 bucket）已隨 v2.38.0 發布（11-17）；站主已決定名稱、過期許可、偏移座標照現況保留並加註 | KRW-6：v2.38.0 發版後正式站目視、第 10 波已入倉（11-17）；第 11 波等 data.go.kr key；KRH-1、C086 尚無實作 PR | BACKLOG KRW-6／KRH-1；`../.gis-agent-system/projects/2026-11-multi-country-night/PLAN.md` | 2026-11-16 |
| 日本後續 | 🔵 | 北極星:好用 | P1 第 1–4 波隨 v2.15.0；第二輪隨 v2.24.0；交通事故 2025、DID z5 隨 v2.25.0；市町村道 jpMunicipalRoads（#988，6 地區分檔）、事故期間口徑改字（#986）隨 v2.35.0 上線；11-14 JPACC-1 查證：本票＝當年計入統計口徑（與警察庁年度件數一致），圖例改字 mini #1040 隨 v2.37.0 發版（待正式站驗證） | JPACC-1 v2.37.0 上線後正式站目視再結案；JPW4-1 等填 WAM NET 表單；第二輪重掃待選落地波次 | BACKLOG JPACC-1／JPW4-1；`../taipei-gis-analytics/docs/topic-research/japan_opendata/_status.md` | 2026-11-16 |
| 英國後續 | 🔵 | 北極星:好用 | 第 0–12 波隨 v2.18.0；UKLZ-1／2 熱區實為 #784 隨 v2.19.0；11-10 夜 UKD-1 各項結案（analytics #339）、補測試 #979；高爾夫點蓋熱區使用者 11-10 決定維持現狀；11-13～14 UKOSM-1 資料（analytics #378、#379，PBF 快照 2026-11-13）已合 | UKOSM-1：mini #1039、pulse-data #109 已合（5 個圖磚已上 S3、5 包已發 R2），已隨 v2.38.0 發布（11-17），正式站目視未做；B 級線寬站主選 C（z10 1.5px／z14 2.5px）；UKFLOOD-1 擴英國時做；UKW13-1 第 13 波四把 key（使用者申請）；AG-15 國家面板 64 層尚未入倉；EA-1 授權 2027-10-29 到期 | BACKLOG UKFLOOD-1／UKOSM-1／EA-1 | 2026-11-16 |
| 中國 | 🟡 | 北極星:好用 | 11-10 跨夜盤點：系統盤點排進第 0–7 波 33 層、暫緩 90；第 0–1 波資料端已合（analytics #370、#377；pulse-data #107、#108）；gis-platform #243 mig 554 已套用正式站（`gated_layers` 10 列＝9 個 cn key＋krSeoulZoning）；9 個私有圖磚上傳狀態未查證（兩份紀錄矛盾，下次接手先唯讀確認） | CNW-0：mini #1037 已隨 v2.39.0 發布（STATUS 記 11-18 coral-private 已重建、mem_limit 改 512m）；剩站主登入開 9 層＋珊瑚／日本水／BSS 確認（2026-11-30 待確認：9 個私有圖磚上傳狀態仍未查證）；不含台港澳、爭議區不畫、不入倉 | BACKLOG CNW-0／HKMO-0；`../taipei-gis-analytics/docs/topic-research/china_opendata/waves/PLAN.md` | 2026-11-16 |
| 菲律賓 | 🟡 | 北極星:好用 | 11-10 跨夜盤點＋系統盤點 → P1 22、排進第 0–11 波 70 層；第 0–1 波 10 層（mini #1033、analytics #369、pulse-data #105、MCP #112）與第 2 波（analytics #387／#390／#391／#393、pulse-data #113、mini #1047、#1049）已合 develop，隨 v2.37.0 上線，11-16 正式站冒煙 4 層通過；5 個圖磚與 3 個資料包已上 R2；phStations 476 站（未通車 37 站已排除） | 已入倉（11-17）；analytics `layer-mapping/outcomes.csv` 補第 2 波；C117、C123 等使用者填表（PHGEO-1） | BACKLOG PHW-0／PHGEO-1；`../taipei-gis-analytics/docs/topic-research/philippines_opendata/waves/PLAN.md` | 2026-11-16 |
| 越南 | 🟡 | 北極星:好用 | 11-10 跨夜盤點＋系統盤點：分母新制 34 省／3,321 社；排進第 0–8 波 50 層、暫緩 76；第 0–1 波 12 層隨 v2.37.0 上線，11-16 正式站冒煙通過（analytics #375、#382／#383／#389；pulse-data #110；MCP #114；mini #1038）；12 個資料包＋圖磚已上 R2（6 個為 `_v2`） | VPB-22 清單外兩項（切回台灣不殘留、375 寬）未驗；VNW-1 兩筆監測站地址與位置不符；已入倉（11-17）；主權爭議改做全球版 WDISP-1 | BACKLOG VNW-0／VNW-1／WDISP-1；`../taipei-gis-analytics/docs/topic-research/vietnam_opendata/waves/PLAN.md` | 2026-11-16 |
| 泰國 | 🟡 | 北極星:好用 | 11-22～23 落地：第 0–9 波 58 層隨 v2.44.0 上線（mini #1163；analytics #436／#437／#438；pulse-data #151：54 入倉登記、4 影像層 DISPLAY_ONLY）；58 個圖磚已上 S3 與 R2 site、54 個資料包已發 R2；原始下載檔 2,656 檔封存 S3 `analytics-raw/<主題>/th/`（pulse-secret-run raw-archive）；正式站只確認版號並抽查 2 個圖磚 | THWH-1 分析倉庫組裝（MCP 目前查不到泰國表）；THQA-1 正式站逐層目視＋英日譯文校對；THL-1 沒做的層與第 10／11 波；RAWARC-1 封存抽驗與 ADR／journal 補記 | BACKLOG THWH-1／THQA-1／THL-1／RAWARC-1；analytics `docs/topic-research/thailand_opendata/waves/PLAN.md` §4 | 2026-11-23 |
| 印尼 | 🟢 | 北極星:好用 | 2026-11-24 第 0–9 波 53 層落地：analytics #448／#450、pulse-data #156／#157（47 份發包入倉、5 份純展示）、mini #1199（已隨 v2.45.0 發布）、MCP #119 全部已合；圖磚 53 檔與原始檔 26 包已上傳 | 保護區（WDPA 條款待站主決定）、需金鑰或當地 IP 的來源、分析倉庫未組裝見 MCPD-5（待拍板）；資料端問題（保育林面積 0、外圍小島代碼）見 IDW-2；看圖驗收修正 #1237／#1239／#1240／#1241 已隨 v2.46.0 發布（正式站目視見 VPB-39） | BACKLOG IDW-1／IDW-2 | 2026-11-24 |

### 台灣圖層

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 高公局開放資料補接 | 🟡 | 北極星:好用 | 六個靜態圖層 #1244、加油站國道欄位 #1256 已隨 v2.47.0 發布（正式站目視 FWY-4 未做）；車速回放資料包與更新程式已備妥（analytics #468，2026-10-21 起） | 車速回放前端圖層；每日抓取排程（步驟草案給站主看）；排好前手動跑更新（停在 11-26，見有期限的事）；倉庫重組等站主 | BACKLOG FWY-1～FWY-6；`../taipei-gis-analytics/pipelines/transportation/freeway_gantry_replay/README.md` | 2026-11-30 |
| 古地圖（臺灣百年歷史地圖） | 🟡 | 底線:授權 | 11-06 改公開（v2.26.0）；#882 拆成歷史底圖 6 層隨 v2.27.0 上線（85 張，CC BY-NC）；11-12 正式站目視通過（v2.36.1） | 主站 CSP enforcing 時補 gis.sinica.edu.tw；HIST-1 授權信：**使用者 2026-11-08 決定暫不寄，不要再催**（研究成果搬進 git 已於 11-09 完成） | BACKLOG HIST-1；`src/data/historicalMapSinica.ts` | 2026-11-10 |
| 30 天地圖挑戰（#30DayMapChallenge） | 🟡 | 內容:挑戰日 | Day 4–6、Day 8 圖層已公開；Day 7、Day 8 獨立站（mapchallenge-mrt／mapchallenge-utopia.itsmigu.com）；部落格總覽頁與 Day 3–7 文章已上線；Day 8 圖層隨 v2.32.0（河濱口徑）、Day 8 文章 #957、Day 9 城鄉圖層 #972（下拉切 10 指標，素材 analytics docs/topic-research/mapchallenge_2026_day09_urban_rural/）已分別隨 v2.33.0／v2.34.0 發布；所有文章文末有資料來源（#959）；analytics #330 已合；Day 21 OSM（雙北＋基隆道路畫進 OSM 的年份）圖層 #1147 已隨 v2.43.0 發布（上游 analytics #429、pulse-data #146；PMTiles 已上傳 S3 並同步 R2），動畫在 map-atelier `osm-growth-v1` | 發版後正式站目視 Day 8 文章與 Day 9 圖層（圖例、popup、指標切換）、Day 21 OSM 圖層（年份拉桿、只看當年新增、popup）；HIST-4 Day 6 正式站重拍；主站分享網址記方案與步速（#1142 已隨 v2.43.0 發布）；GBA-1 | CHANGELOG v2.23.0～v2.32.0；`src/blog/mapChallenge.ts`；`docs/features/blog/article-plan.md` | 2026-11-09 |
| G27 臺北市局處公務統計 | 🟡 | 北極星:好用 | 部分隨 v2.13.0 上線 | BLOG-V 目視；PDF 獨有表 | candidates/G27；BACKLOG BLOG-V | 2026-10-24 |
| G32 熱島與高溫曝露 | 🟡 | 北極星:好用 | queued；涼適點、熱傷害排進 TWL-5 第二批 | TWL-5 災害暴露組（使用者說晚點再處理） | candidates/G32；BACKLOG TWL-5 | 2026-10-29 |

設施研究 M（站主限定圖層，四層）：分支 feat/site-study-m；細節見私人編排倉庫 projects/2026-11-25-site-study-m。

### 模擬實驗

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| City Sound Atlas 城市聲景（實驗） | 🟡 | 內容:研究專題 | 前端在本機分支 `feat/city-sound-atlas-mvp`（未 push）；即時管線 data-collectors #205 已合併、已隨 `efd4c2d6` 部署；11-16 開每日 dry-run（`SOUND_ATLAS_DAILY_ENABLED`，只寫主機本機），其餘開關仍關 | 每日 dry-run 已開（11-16，UPLOAD 仍關）；SND-2～SND-4 依序開即時 dry-run → 上傳 → 前端接線（每步站主在該 session 視窗確認）；SND-5 站主待決 | `../.gis-agent-system/projects/2026-11-11-city-sound-atlas/PLAN.md`；設計 data-collectors `docs/sound-atlas-live/DESIGN.md`；BACKLOG SND-2～5 | 2026-11-16 |
| 雙北大眾運輸可及性（含臺中、臺南、高雄） | 🟡 | 北極星:AI | 雙北 #810 上正式站；三市 11-04 算完、analytics #323 已合；雙北重算 P1 完成、P2／P3 未跑；11-12 正式站目視通過（v2.36.1） | TA-3 三市上網站形式（待決定）；TA-2 雙北雲端重算（TA-6 已併入，待使用者說跑） | `../taipei-gis-analytics/docs/topic-research/transit_access/_status.md`；BACKLOG N 群 | 2026-11-06 |

## 已上線待收尾、暫停、構想

<details>
<summary>🟢 已上線待收尾（多數只剩正式站目視，集中在 BACKLOG A 群）</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 國內新聞圖層維運 | 🟢 | 底線:資料正確 | 2026-06 已上線 | NEWS-1：在 pulse-host（Linode 東京 IP）驗自由時報 RSS 是否可抓 | BACKLOG NEWS-1；[`features/news/`](./features/news/) | 2026-11-10 |
| 衛星主控台改版收尾（#533） | 🟢 | 北極星:視覺 | 最早含在 v2.5.0；正式站目視 11-13 暗／淡主題通過、11-16 v2.37.0 切底圖與手機百科卡通過（VP-2 關閉） | VPB-8 手機主控台入口與百科卡版面（待使用者決定） | [`features/satellite-console-restyle/README.md`](./features/satellite-console-restyle/README.md) | 2026-11-16 |
| 選舉圖層第二批（投開票所、2026 議員選區、歷屆統計） | 🟢 | 北極星:好用 | mini #807／#811／#816 隨 v2.22.0；gp #197 mig 496／498 已套用；11-12 正式站目視通過（v2.36.1） | — | CHANGELOG v2.22.0 | 2026-11-04 |
| 會員區 v1（Google 登入、配額） | 🟢 | 北極星:好用 | 前端 #220、gp #98（mig 408）；v2.12.0 可自行刪帳號 | VP-11 真實 Google 登入／多裝置；BC-2 收藏＋chat_logs 未動工 | [`features/member-area/`](./features/member-area/) | 2026-10-23 |
| 愛爾蘭 | 🟢 | 北極星:AI | 第 0–10 波＋統計＋Coillte 隨 v2.26.0／v2.27.0；70 表入倉（倉庫 20261110T084641Z）、IEADD 6 層（#985）隨 v2.35.0 上線、統計 5 筆已進倉 | MC-KRIE（MCP #113）、AGQ-1 兩批已隨倉庫 `20261117T052230Z`（11-17）生效；IECOI-1 站主目視；Limerick 淹水分區憑證修好後重試 | analytics `ireland_opendata/waves/PLAN.md`；BACKLOG H2 群 | 2026-11-13 |
| 加拿大第 0–3 波＋統計 | 🟢 | 北極星:好用 | 第 0–3 波＋統計＋即時地震隨 v2.22.0～v2.26.0；review 兩項（縮放範圍、衍生標示）11-10 查證後不用改；11-12 正式站目視通過（v2.36.1）（抽樣，第 0 波未抽）；11-13 CALODE-1 上圖前查核完成（analytics #376） | CALODE-1：7 筆執業者姓名改成機構類型、9 點白名單，改 pipeline 後接前端（尚未開工）；第 2 波建物 HOLD；CAC002-1 海域來源二選一（等使用者）；行政界未入倉（AG-15） | analytics `canada_opendata/waves/PLAN.md` §4–5 | 2026-11-16 |
| 多國化議題 1 收尾 | 🟢 | 北極星:兼容 | 國家主體化隨 v2.16.0；主題識別名拆分查證已由 #733 完成（11-10 關閉） | MC-3 目視 | BACKLOG MC-3 | 2026-11-10 |
| 多國化議題 2 收尾（MCP 跨國） | 🟢 | 北極星:AI | P0–P5 10-29 上線；countries.json 11-07 補 KR／CA／IE（MCP #98） | MC-6 補 name_en；MC-7 拆 airspace／coral 表；MC-8 觀察 eval 不穩點 | `../.gis-agent-system/projects/2026-10-multi-country/PLAN-topic2-mcp.md` §5 | 2026-11-07 |
| 主題分類統一（TWL-12） | 🟢 | 北極星:好用 | 6 題全部完成：#910（v2.28.0）、#912（v2.29.0）、MCP #100 | STAT-SYNC-1 稽核 parser 待選來源 | BACKLOG STAT-SYNC-1 | 2026-11-08 |
| G10／G16／G20／G23（金融、國營事業、健康行為、文化幣） | 🟢 | 北極星:開發系統 | #688–#690 merge commit 均在 v2.14.0（健檢 git tag --contains）；roadmap frontmatter 仍寫 in_progress | 改 frontmatter 為 live 或寫剩餘項 | roadmap `candidates/G10`、`G16`、`G20`、`G23` | 2026-11-08 |
| G33 海洋保育補接 | 🟢 | 北極星:好用 | #735 已於 10-29 合併並隨 v2.18.0 上線（舊表誤寫「沒有圖層接」） | roadmap frontmatter 改 live | candidates/G33 | 2026-11-08 |
| G29 淹水即時與情境（含多情境） | 🟢 | 北極星:好用 | 方向 A：10 情境切換（#737）已上線 | TWL-5 雨水下水道；TWL-7 縣市×情境統計層；TWL-6 即時降雨 collector（可排） | candidates/G29；BACKLOG TWL-5／6／7 | 2026-10-29 |
| G34 治安與交通執法 | 🟢 | 北極星:好用 | 測速照相換新版（#736）；TWL-3 popup 標題已修（89571efc） | TWL-5 各縣市科技執法 | candidates/G34；BACKLOG TWL-5 | 2026-11-08 |
| G35–G37 第二輪補強 | 🟢 | 北極星:好用 | TWL-8／9／10 隨 v2.19.0 上線 | TWL-15 只剩 (3) 村里教育程度統計、(4) 地質敏感區／暴潮線；frontmatter 改 live | BACKLOG TWL-15 | 2026-11-01 |
| 土壤液化（站主限定） | 🟢 | 底線:授權 | #407、#408 上線（09-29） | VP-10 站主目視；MCP 題庫 PR #27 保留（draft） | [`features/soil-liquefaction/handoff.md`](./features/soil-liquefaction/handoff.md) | 2026-09-29 |
| 靜態資產版本化（R2 layers/v1） | 🟢 | 北極星:效率 | 讀取端 #700 隨 v2.14.0；試點 immigration_offices、dui_crash_points v1 | VPB-11 讀取端備援；批 2 起遷移（DESIGN §4）；與 public 資料檔移出 git（已完成）的 R2 正本是否合流待決定 | `../.gis-agent-system/projects/2026-10-static-asset-versioning/` | 2026-10-25 |
| 國道逐車模擬（G39） | 🟢 | 北極星:視覺 | #814 隨 v2.22.0；MCP #95 已部署；11-12 正式站目視通過（v2.36.1） | 跟車減速 wip 暫停中（決定續或封存） | `../taipei-gis-analytics/docs/topic-research/freeway_tdcs/_status.md` | 2026-11-04 |
| 全台交通可及性 | 🟢 | 北極星:視覺 | v2.20.0 上線（#801），使用者確認效果 OK | 兩層同開時點擊只跳網格 popup（已知問題）；色階細分、雙北尺度方向未選 | `../taipei-gis-analytics/docs/topic-research/transit_reach/_status.md` | 2026-11-02 |
| 公車擁擠模擬 | 🟢 | 北極星:AI | #701 隨 v2.14.0 上線（站主限定） | VP-10 站主目視 | `../taipei-gis-analytics/docs/topic-research/bus_crowding/` | 2026-10-25 |
| AWS 雲端運算工具 cloud_run | 🟢 | 北極星:開發系統 | analytics `tools/cloud_run/`＋skill `cloud-run`；11-06 smoke 兩項通過；隨 analytics #323 合併 | TA-4 測 Spot 中斷接續（S3 測試檔去留已決定不追蹤） | analytics `tools/cloud_run/README.md` | 2026-11-10 |
| 地圖圖層改版 R6 | 🟢 | 北極星:視覺 | 段 1–3 隨 v2.8.0 上線 | R6-V 目視；段 4 R6-4 暫不碰 | [`features/map-layer-restyle/R6-PROPOSAL.md`](./features/map-layer-restyle/R6-PROPOSAL.md) | 2026-10-15 |
| 地圖基礎 GIS 元件（指北針、量測、右鍵） | 🟢 | 北極星:好用 | #803／#804 隨 v2.21.0；#808 隨 v2.22.0 | GUI-2：手機實機觸控、真實定位、實體雙擊；GUI-3／4 待決 | BACKLOG GUI-2～4 | 2026-11-04 |
| 地圖可見性整修 | 🟢 | 北極星:視覺 | v2.19.0；#795 隨 v2.20.0 | VIS-3 剩餘目視 | [`design-system/map-layers.md`](./design-system/map-layers.md) §3.8 | 2026-11-01 |
| 多語系 i18n | 🟢 | 北極星:兼容 | P0–P5 隨 v2.9.0 | P4-C（Agent 依網頁語言回答）；11-21 統計資料限制、菲越來源、載入狀態列英日文已完成（#1124～#1139，已隨 v2.43.0 發布）；位置口徑（#1206）、手機比較提示（#1208）、英日文三個小問題（#1210）已隨 v2.45.0 發布；剩資料來源面板與內部代碼一句（I18N-7） | [`features/i18n/ROADMAP.md`](./features/i18n/ROADMAP.md) | 2026-11-21 |

</details>

<details>
<summary>⏸️ 暫停（含保留中的實驗：POC 草稿 PR、未合併 worktree 一律留存不關）</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 新聞地點證據 shadow 面板（POC） | ⏸️ 保留 | 待討論 | draft：mini #427、gp #128（migration 須重編號）、collectors #117；mini #425 已於 10-17 合併 | 使用者決定全部留存（2026-11-08）；要重啟再看 CL-3 | BACKLOG CL-3 | 2026-10-03 |
| 國際媒體台灣情資 feed（GDELT，POC） | ⏸️ 保留 | 待討論 | draft：mini #426、gp #127、collectors #116 | 同上 | BACKLOG CL-3 | 2026-10-03 |
| Monitor 可拖曳版面 | ⏸️ 保留 | 待討論 | 本機分支 feat/monitor-grid-layout、feat/monitor-widgets-batch1 已於 10-18 依使用者「2甲」刪除，bundle 備份在 `GIS/_worktree-backups/2026-10-18/` | 要重啟時從 bundle 還原 | BACKLOG 已關閉 G015（實驗留在 bundle）<!-- entry-docs-ignore closed-id: 刻意註明已關閉、實驗留在備份 --> | 2026-10-18 |
| gis-platform portal（Next.js 個人管理介面） | ⏸️ 停用 | 待討論 | 9 月後未更新；main 上 build／lint 失敗、CI 不建置、原部署在 Zeabur；Dependabot 漏洞已清到剩 1 個 low（gp #239） | 使用者 11-10 決定標記停用、不要移除；不修建置、不封存 | `../gis-platform/` portal 目錄 | 2026-11-10 |
| 情報牆（mini-taiwan-intel） | ⏸️ | 待討論 | 資安稽核 C1 完成（mig 477、站主登入才可寫） | W30 計畫 §3、§6 待拍板項；W2：「否決關聯」改標 rejected | `../.gis-agent-system/projects/2026-W30-intel-wall/` | 2026-10-17 |
| Monitor 四域子指數／壓力指數重建 | ⏸️ | 待討論 | 規格 §5.35 I2 已有，無觸發 | MON-P6：決定重啟後先寫公開權重與基期提案 | BACKLOG MON-P6 | 2026-10-16 |
| 衛星主控台歷史模式機動清單 | ⏸️ 保留 | 待討論 | 2026-10-04 擱置；gp 分支 `feat/satellite-maneuvers-anchor` 本機 commit 未 push | SAT-Z3：解除擱置後先過三項核准 | BACKLOG SAT-Z3 | 2026-10-16 |
| 站主限定圖層機制（owner-gated） | ⏸️ | 北極星:好用 | 機制已上；UI 鎖類型尚無實際圖層 | 目前無待辦：原「有第一個 ui 鎖圖層時驗完整鏈」在 11-09 封存清單判定過時關閉；真的出現 ui 鎖圖層時另開列 | [`features/owner-gated-layers/`](./features/owner-gated-layers/) | 2026-11-10 |
| 移民署金門／連江座標錯 | ⏸️ | 底線:資料正確 | 上游資料兩點座標是台北 | 等上游修正後發 v2 | 個人記憶 ctx-handoff | 2026-10-25 |
| 閃電快照遺失／縣市彙總 | ⏸️ | 底線:資料正確 | DS-01 等改 env 拍板（collector 已在 pulse-host）、DS-04 ready | DS-04：mig 505–510 後重查縣市面表 | BACKLOG DS-01／DS-04 | 2026-10-05 |
| A1 事故 feed | ⏸️ | 底線:資料正確 | 上游凍結在 2026-06 | 另找資源或標示非即時 | BACKLOG DS-02 | 2026-10-05 |
| 交通 feed 假健康 | ⏸️ | 底線:資料正確 | 10-05 調查後未重驗 | BL-25：搬 pulse-host 後重跑一次健康調查再拆小項 | BACKLOG BL-25 | 2026-10-05 |
| G38 全國都市計畫區邊界 | ⏸️ | 底線:授權 | 授權不明 | TWL-13：寄信問國土署／國土測繪中心 | BACKLOG TWL-13 | 2026-10-31 |
| 情境推演／數位雙生（G28） | ⏸️ | 北極星:AI | P1 靜態鏈已合 analytics #225，主站沒接 | P2 八仙回測或封存（待拍板） | candidates/G28；`../taipei-gis-analytics/docs/topic-research/digital_twin/REPORT.md` | 2026-10-26 |
| 橋梁韌性 | ⏸️ | 內容:研究專題 | 全臺 v5 上線；雙北 73 座，其中 47 座待複核 | 複核 47 座或封存 | `../taipei-gis-analytics/pipelines/analysis/bridge_resilience/README.md` §0 | 2026-10-24 |
| GIS 圖台 plugin（gis-map-kit） | ⏸️ | 待討論 | 課程版、公開版皆已發布 | 處理 inventory/_OPEN_QUESTIONS.md 未決項 | `../gis-map-kit/` | 2026-10-31 |
| CCTV×YOLO 機車微調 | ⏸️ 保留 | 待討論 | 10-02 資料全失、10-07 重建 worktree；10-21 收集結束；r2 標註批次已備好 | 決定本機訓練或封存（worktree 留存） | 個人記憶 cctv-finetune-status-ref | 2026-10-21 |
| CCTV 鏡頭朝向 | ⏸️ 保留 | 待討論 | 判完 537／4,697 支；兩個分支未 push | 先 push 分支保全成果；等 Codex 額度接續（Claude 模型驗證不過，不可投票） | analytics worktree `cctv-url-fix-20261002` 的 `cctv_heading/STATUS.md` | 2026-10-17 |
| Pulse 筆記 /blog | ⏸️ | 內容:部落格 | v2.13.0 上線；一般長文暫停，只照 30 天地圖挑戰產文 | BLOG-1 conditional；BLOG-V 目視；SEO-5 看 Search Console | [`features/blog/article-plan.md`](./features/blog/article-plan.md) | 2026-11-07 |
| mini-taiwan-stories | ⏸️ | 內容:研究專題 | 08-23 開 repo，第一篇台鐵 | 內容重心已轉到 /blog；是否封存待確認 | 個人記憶 mini-taiwan-stories-status-ref | 2026-08-23 |

</details>

<details>
<summary>⚪ 構想／研究完成未動工</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| SEO／AEO 實質內容頁 | ⚪ | 內容:部落格 | 11-08 實測 GPTBot 取首頁回 200（舊表寫 403 已不成立；搬 Cloudflare 後需再看 AI Crawl 設定） | SEO-6 等 SEO-5 收錄結果；SEO-4 補 og:image | BACKLOG SEO-4～6 | 2026-11-08 |
| Monitor 小項（警報序列增量、TRA 格座標、匯率卡、聊天釘選） | ⚪ | 待討論 | 只有定位，未動工（OG-5 已決定維持現狀） | G025、TD-3（匯率卡、聊天釘選已於 11-08 決定不做、關閉） | BACKLOG 同 ID | 2026-11-10 |
| 分析倉庫收尾小項 | ⚪ | 北極星:AI | — | AG-2、AG-11、RV27-4（layer-status 重產 #1138 已完成，等新倉庫上傳後再重產 L2）、TWL-4、JMA 入倉延後；MCP #27 土壤液化題庫 draft 保留 | BACKLOG I 群 | 2026-10-29 |
| 靜態 LST 更新 | ⚪ | 底線:資料正確 | 已過 10-01 門檻，可做 | 重跑 LST pipeline | BACKLOG MC-5 | 2026-10-05 |
| 法國 | ⚪ | 待討論 | 國家選單已有 FR（v2.16.0），圖層只有 ANFR 無線站點；MCP 缺邊界與人口 | 決定要不要開 `france_opendata`；最低門檻：countries 一筆＋admin1 邊界＋人口分母 | `../pulse-data/docs/new-country-onboarding.md` §4 | 2026-11-07 |
| G30 災情、避難與民防 | ⚪ | 北極星:好用 | 研究完成；避難容量衍生層排在 TWL-5 | B 部分需 collector（TWL-6，可排） | candidates/G30 | 2026-11-08 |
| G31 飲用水源與污染 | ⚪ | 北極星:好用 | queued | 照 G31「下一步」 | candidates/G31 | 未查證 |
| 次優先候選（TWL-14）＋ researched 群 | ⚪ | 北極星:好用 | researched：G01／03／05／06／07／09／11–15／18／21／22／24–26；TWL-14 是多縣市拼接清單（與 roadmap 重複，BACKLOG 列已於 11-08 關閉，留 roadmap） | 有空時挑一群排批次 | candidates/_index.md | 2026-10-31 |
| OSINT 研究體系擴充 | ⚪ | 待討論 | 研究結論只在記憶裡 | 等決定是否做；建議先做以統一編號為核心的法人實體表（FtM 格式） | 個人記憶 ctx-handoff（2026-10-30） | 2026-10-30 |

</details>

## 其他／衍生專案

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Flight Arc（plan-art） | ⏸️ | 內容:研究專題 | FR24 Top-1000 抓到 28.6%；作品連結 flight-arc-graph #24 已於 11-08 合併 | 見 plan-art memory 的 11 步流程 | 個人記憶 flight-arc-campaign-pointer；`../plan-art/` | 2026-11-08 |
| Codex special-event-scenarios（F1 cargo Gantt） | ⏸️ 保留 | 待討論 | `~/.codex/worktrees/special-event-scenarios`，分支未 push | 使用者決定留存；有遺失風險，要不要先 push 待問 | — | 2026-10-05 |
| pulse-api（FastAPI＋DuckDB 備援） | 停用 | 待討論 | 使用者 2026-11-08 列為停用專案（ship、airspace Arrow IPC 備援；主站資料走 Supabase／R2） | 不封存，只記錄於此 | `../pulse-api` | — |

## 發現的不一致（待清理）

2026-11-10 差異檢核後重寫（舊 5 條：停更檔封存標記、HANDOFF 註記、個人記憶 status-ref、FP-1 前提衝突已處理或已拍板，不再列）。

- roadmap candidates frontmatter 仍寫 `in_progress`、與本表狀態不符的剩 3 個：G28（本表 ⏸️）、G30（⚪）、G34（🟢）；在 `.gis-agent-system` 改，本 repo 不改。
- `.gis-agent-system` 本機 checkout 與 origin 分叉（落後 61、領先 10，其中 5 個 commit 只在本機，含 `roadmap/candidates/G52-realtime-119-cases.md`）；ADR-0026 只在 origin。要 push 或丟棄待使用者決定（開場提示見 DEV-6）。
- 本表與 BACKLOG 的引用一致性改由 `npm run check:entry-docs` 自動檢查，不再手動列在這裡。

## 怎麼維護

- 專案完成或狀態改變時，改該列的狀態與「最後進展」；新專案加一列，並填 Tier。
- 🟡／🔵 放上半部「進行中與待拍板」；🟢／⏸️／⚪ 放下方摺疊區。狀態改變就搬區。
- 「現在最該注意」只放有期限的事（日期排序）與本週進行中；過期或完成就刪。
- 收尾（wrap-up）與發版後順手更新本檔與「最後盤點」日期（`docsFreshness` 測試會檢查）。
- 改完跑 `npm run check:entry-docs`：下一步／正本／BACKLOG 欄不可引用已關閉或不存在的 ID、「正本」不可指向 `docs/archive/`（CI 也會跑，違規會紅）；期限過了要寫〔結果 YYYY-MM-DD：…〕或刪列（只警告）。
- 結案的列從表中移到檔尾「已結案」，一行帶過。
- 每列「正本」要能找到：repo 內用相對連結，跨 repo 用 `../<repo>/…` 文字路徑；BACKLOG 項寫 ID 或主題群。
- 只放指標與一兩句現況，細節留在正本。

## 已結案

- Supabase Disk IO 複量：2026-11-08 使用者同意結案（DIO-1／DIO-11 關閉；基準被 mig 505–510 打亂，要量另開）。
- 舊檔去留（public/fishery）：2026-11-08 結案（TWL-2 關閉；CI-4 已把資料檔移出 git）。

回顧影片 v5.4（2026-10-05 發布封存）、隱私說明頁（v2.12.0）、多國議題 2 主體（2026-10-29）；roadmap G02、G08、G17、G19 已上線；TWL-8~12、TWL-16、KRREL-1、UKREL-1、IEREL-1、VIS-1／2／4／5／6 已結案；多國化議題 3 主站遷移（MC-4，2026-11-06 隨 Zeabur 搬家完成）；2026-11-06 review 修正輪（mini #844／#845／#850、gp #202／#204 mig 502 已套用、collectors #172）；G04 parked；**public/ 資料檔移出 git（CI-4，v2.31.2／v2.31.3）**；CI 加速（CI-1～3，#899／#904）；站主資料第 1、2 批與撤 RPC（OWD-1～3）；sync-rotating 修復（#945／#946）。

## 不確定項

- 國道逐車 wip 的細節以 analytics `freeway_tdcs/_status.md` 為準，本表未再核對。
- G27／31 的實際進度只看了 roadmap frontmatter status，沒讀內文。
- 情報牆 W30 計畫的待拍板項是否已在別處處理：未查證（目錄最後 commit 07-29）。
- 新鮮度 VM 11/2 首次自動執行結果：未查證。
- Supabase 表大小與 `cron.job` 清單：健檢避開餐期未查（DB-1）。
- Cloudflare Access service token 與 CI 用 Cloudflare API token 的效期：未實測。
- 「最後進展」多半取記憶或 BACKLOG 日期，沒逐一對照 git log。
