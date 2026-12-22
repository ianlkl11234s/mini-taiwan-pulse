# BACKLOG 已關閉項目（2026-12-22 自 BACKLOG.md 移入，原文不改）

## 已關閉（2026-12-20 週巡檢驗收：附證據）
- **AUDIT-4**：mini #1523 修正後，12-20 VM 週巡檢核對通過：A3 共 472 個資產 0 個 404（含 `forest_reserve.pmtiles` 絕對網址），D1 有比對總數與 A–D。依據 docs/audit/weekly/2026-W51-vm2.md。

## 已關閉（2026-12-18 收尾：FB-070、WA-8）

- **SND-2／SND-3**（2026-12-18 站主「SND-3 開」）：dry-run 12-16～18 無錯後，pulse-host `collector.env` 設 `SOUND_ATLAS_UPLOAD_ENABLED=true`（即時、每日同一開關，一起開）、`SOUND_ATLAS_DAILY_TIME=04:10`（備份 `.bak-20261218-snd3`）。natural 族 12-15～17 每天被暫擋＝河川水位搬到 VM 後主機沒有本機檔、02:40 時 VM 03:37 的 S3 歸檔還沒到，所以改 04:10。手動 `run_daily('2026-12-17')` 發到 R2：6 檔齊、held 空、river ok；標頭 JSON gzip、不可變檔 `immutable`、manifest `max-age=60`；13:19 起即時分片上 R2。collectors #294 對齊預設值與文件。過期清理要等 14 天才有東西可刪，追蹤在 PROJECTS 有期限的事。
- **COL-ISR-BBOX-1**（2026-12-18 站主「BBOX 修」）：collectors #293（afb6fa4，已部署 pulse-host）過境軌跡前後各帶一個 bbox 外取樣點，起訖、時長、筆數不變；重算同一過境時更新 track。真資料對照（12-10、12-16）：東引 1～2 → 10～13、亮島 1～2 → 8，與南北竿（10～17）同量級；與領海相交 +8%。回補 11-18～12-17 軌跡並重算 ISR（總數 3,251 → 3,531，+8.6%，過境筆數 0 增加）；11-18 因台北 06:28 前的過境已被保留期清掉，還原成重算前的 88。腳本 GIS/_handoff/isr-bbox-*.sh。

- **FB-070**：金馬併入 twmain_12nm。gis-platform #295 mig 590 已套用（國防部 (93) 猛獅字第 0930001493 號限制水域 7 塊，87,927→89,887 km²，舊面存 area_geom_moi98）；船位分帶 21,899 筆重算、vessel_zone_daily 171 天重算（06-20 因保留期還原舊值）；ISR 11-18～12-16 重算。站主 12-17 選甲：11-17 以前不重算（TLE 歷史只留 30 天），mini #1560 在 Monitor 卡註明「自 2026-11-18 起含金馬」。紀錄 analytics #639。後續少算問題另開 COL-ISR-BBOX-1。
- **WA-8**：>5MB 追蹤檔重盤（32 個 363.5MB → 7 個 49MB）；站主 12-17 選重壓部落格影片，mini #1558 已合（6 支換新，48.8→38.9 MB，SSIM ≥0.9926；另 7 支重壓不會更小，保留原檔）。
- **COL-PLA-1**：gis-agent-system #152 合併後首輪巡檢 reports/system-patrol/2026-12-17.md 寫「pla_tracks_vectorize 三個歸檔洞」已清，不再報紅燈（12-18 讀回）。

## 已關閉（2026-12-17 站主回覆：migration 套用與決定）

- **SEC-4**：mig 589 收回 anon／authenticated 執行權，站主 12-17 同意並套用正式庫（套用前 pg_stat_statements 無呼叫；套用後 has_function_privilege(anon)=f）。回復：gis-platform scripts/rollback_589_*.sql。
- **SEC-11**：mig 587 兩表開 RLS＋讀取政策，站主 12-17 同意並套用正式庫，587 測試 1、2 通過。
- **DISK-1**：站主 12-17 決定以 GIS 端 package-cache 為正本；兩處為硬連結，無可回收空間，MCP 端維持現狀。

## 已關閉（2026-12-17 opus-r8 跨夜查證：站主同意關單）

> 站主 2026-12-17 回覆「關」。證據逐項在 [`docs/audit/opus-r8-20261217.md`](../../audit/opus-r8-20261217.md) 與 `opus-r8-outcomes-20261217.csv`（B 類）。AG-11、FB-008、WHDB-2 在 12-16 已關，不重複。

- **CALODE-1**：已完成——analytics e36f7abdb（11-17，遮蔽 7、白名單 9）＋mini LODE 四層已在 master；建議結案。（原列：加拿大 LODE 補座標（analytics #287）資料已完成，前端未接：缺座標 5,582 筆中可上圖 2,656 筆（47.6%）。）
- **LU-FLOOD-1**：已被 12-15 補洞取代（lu_flood_hazard HQ10／HQ100／極端，data.public.lu AGE 2021 全國檔，mini luFloodHazard 已接 develop）；抽驗 HQ100 原檔 3,724 塊、64.5 km² 為全國範圍。（原列：盧森堡完整洪氾潛勢區（Géoportail 3263/11，約 65 萬面）。）
- **CAC002-1**：查證：已走 VLIZ WFS，caMaritimeZones 已上線，可結案。（原列：加拿大 C002 海域（HOLD）。）
- **ALERT-1**：兩項已完成：aisstream worker 已接 mark_write（f026411）；VM 五個部署目錄都有 utils/alerting.py、redact.py（ssh 實查）。（原列：告警分級剩餘項（主體 2026-11-09 已完成，見已關閉）。）
- **ZB-2**：查證：S3 有 2026-11-07.hicloud-vm.tar.gz，可結案。（原列：HiCloud VM 小遺留。）
- **FWY-2**：唯讀查證：R2 日檔連續 7 天以上、missing_dates 空，可結案（docs/audit/opus-r8-verify-batch2.md）。（原列：國道車速每日抓取排程（放 HiCloud VM）。）
- **NEWS-1**：唯讀查證：live.news_events 近 8 天自由時報每天 570～925 筆，可結案。（原列：自由時報 RSS 在新主機是否可抓（原 news feature backlog 的 NEWS-1，2026-11-09 封存時未搬成列，2026-11-10 ）
- **SRCT-5**：查證：雲端 12-13 輪 96.6% 可達、35 筆失敗已分類，可結案。（原列：資料來源追蹤偵測快照成功率未達 90% 目標：2026-11-23 雲端 294 個快照 54 個失敗＝81.6%（11-15 為 41.7%，已大幅改善）；V）
- **TD-1**：站主 11-08 已決定不回補；原始資料在 S3 永久保存。（原列：2026-11-08 使用者拍板乙：不回補（原始資料在 S3 永久保存；4/02 已超過 180 天保留期，補了也會被清）。剩下唯一動作：唯讀確認 pulse-）
- **FB-154**：查證：published_ts 是 timestamptz、倉庫引擎固定台北時區，寫結論即可結案。（原列：〔viz-library〕3 新聞 published_ts 時區查證（影響 Q19、Q28 期望值））
- **FB-047**：已知限制：兩座污水廠只有地號地址，Google 只回區級位置所以座標相同；不修座標。（原列：〔environment-statistics〕羅浮／義盛水資源回收中心 geocode 同座標重疊）
- **JPSNOW-2**：已知限制：長野東北 24 格的 0 是原始 shp 本來就 0，不是轉檔錯；popup 補一句說明另做。（原列：1 km 平年值網格（G02-22）長野盆地出現 0 值，疑似偏低，未核對。）
- **FB-024**：不改：日期戳檔名是不可變版本網址；下次換版時再讓另外 4 處改讀 manifest。（原列：〔byok-chat〕BC-5 police_stations_20260626 日期戳 URL 改讀 manifest／latest）
- **BK-1**：查證：沒有超過 30 天的備份夾，可結案。（原列：`GIS/_worktree-backups/` 超過 30 天的資料夾丟垃圾桶。）
- **CL-5**：查證：與 BK-1 一併確認，可結案。（原列：Delete the 2026-09-29 cleanup backup folder once nothing in it is needed.）

### 移到候選池

- **TWL-21**：站主 2026-12-10 說「可以做，這次先不做」，移候選池（要做時整列搬回；來源衛福部醫院病床統計 ZIP）。

## 已關閉（2026-12-16 任務分級與查證）

- **WHDB-2**：舊倉庫歸檔符合原驗收（與 WH-ARCH-1 同一批）。依 PROJECTS 12-16 warehouse-archive 收據，S3 留 20261206T123030Z、20261206T051743Z 各 1,326 物件，R2 只剩現行版。未重跑刪除。
- **AG-11**：pulse-data #170 修正公車標題。12-16 實測 pulse_find_data「公車」首筆 bus 標題為「公車路線線形、站位與站牌（全台 22 縣市，靜態資料，不含車輛位置）」，不含「即時」。
- **FB-008**：含 FB-010。analytics #445、pulse-data 7f6ddad 的 wh_search_aliases 包 4380aa54 已有鯨豚、客單價。12-16 pulse_find_data 實查「鯨豚」「擱淺」首筆 cetacean_strandings，「鯨魚」「海豚」在候選中以 alias 命中該表；「海廢」首筆 marine_debris_cleaned_tonnes，「客單價」首筆 einvoice_avg_ticket。不必重發。

## 已關閉（2026-12-16 分析倉庫口徑核實）

- **TERR-12**：pulse-data #234 對齊 25 個統計圖層、移除 5 個舊鍵。#235 校正過期的指標清單，對照組裝版 20261202T142051Z 的 stats_observations（SHA-256 前綴 c6990b19）和正式統計 CDN，5 指標各含村里及鄉鎮。10 項舊豁免已移除，嚴格 layerRegistryCoverage 5/5 通過。每千人、產業代碼和房價中位數單位須依口徑說明，未改寫 Parquet。
- **AGQ-1**：驗收門檻為南韓、愛爾蘭各 10 張表口徑 verified。pulse-data #106、#112 已達南韓 20／52、愛爾蘭 24／70，含南韓交通指標 43 個市郡區未涵蓋說明。11-17 隨倉庫 `20261117T052230Z` 生效（wh_semantics 724 列）。見 docs/PROJECTS.md「Agent 分析能力」及「愛爾蘭」。其餘表未宣稱完成。

## 已關閉（2026-12-16 站主待決回覆：附證據）

- **WH-ARCH-1**：12-16 站主同意清舊版；warehouse-archive --execute 後 R2 只剩 20261206T123030Z、S3 留 123030Z／051743Z 完整副本（各 1,326 物件），共刪約 46 GB；本機舊 store 移垃圾桶（見 PROJECTS 有期限的事 2026-12-16 列）。

## 已關閉（2026-12-14 週清理：附證據）

- **ASSET-3**：12-02 誤刪的 13 個圖磚已救回，S3／R2 上傳後正式站整檔 sha256 與原登記相符；mini #1474 補回 lock，並加測試檢查每個換檔選項都有登記。
- 新聞標註卡住（未開過 ID）：data-collectors #277 已合併並部署 pulse-host `4b324f3`；12-14 22:08 一輪寫入 69 則、失敗 0 批、待標註清空。
- 14 支 Codex 修正 PR 與 10 支其他 PR 已合併、10 支舊草稿已關閉（分支保留）；gis-platform mig 582 已套用（兩個唯讀角色可執行 `get_micro_sensors_latest`），research-gateway 已換 `b34d21e`。

## 已關閉（2026-12-09 delegate-box 週巡檢接線：附證據）

- **AUDIT-5**：已完成（站主 12-09「都甲」）。不必新開金鑰：VM `~/.config/pulse-patrol/env` 已有唯讀 DB 連線（`cloud_agent_ro`）、S3、R2 金鑰，週巡檢腳本改成沒有本機環境檔時讀它並對應名稱（mini #1428）；VM 裝 `rclone`、`python3-psycopg2`，設定檔補 `S3_BUCKET`。12-09 VM 實跑兩次，storage `ok:true`、supabase B1 可跑、upstream A1 有結果（#1430 修 `jq` 參數過長後）；W50 報告 #1429 已合併；排程 12-09 啟用（gis-agent-system #135，台北週日 10:30）。站主決定不給 `cloud_agent_ro` cron／pg_stat_statements 權限（gis-platform mig 560 的既有決定），那幾類由每日系統巡檢涵蓋；`agent-browser`、`public/` 資產、sibling clone 過舊仍是盲區，併入 AUDIT-6。

## 已關閉（2026-12-05 worktree 第二輪清理：附證據）

- **TERR-10**：已完成（站主 12-05「TERR-10 先存再收」）；10 個 worktree（analytics 4、pulse-data 3、mini 2、data-collectors 1）移到 `~/.Trash/worktrees-20261205/`，紀錄與 bundle 在 `GIS/_worktree-backups/2026-12-05/`；10 GB 組裝目錄 `warehouse-store-gapfill-20261201` 與 R2 `20261201T102133Z` 逐檔比對 key＋大小一致後移到垃圾桶；台水 CSV、iTaiwan、老人 geojson 複製到 analytics 主 checkout（gitignored），原始下載 6 包上 S3 `analytics-raw/…/2026-12-05.tar.gz`；倉庫舊版 `warehouse-archive --execute`：R2 只留 latest 20261204T085809Z、S3 留它＋20261202T142051Z（R2 刪 5 版 55 GB、S3 刪 3 版 31 GB；事後 dry-run 0 版待刪）。小瑕疵不補（圖例「涵蓋 —/368」、老人名冊 24 筆）。正本 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/gap-fill-progress-20261201.md`「收尾清理」節。

## 已關閉（2026-12-02 BACKLOG 大清理第 8 批：發版後收尾）

> v2.53.0 發布後：mig 583 套用（gis-platform #283）、孤兒檔刪除、coral-private 重建；站主 12-02 驗收 ok。

- **GUI-3**：22 縣市站主版門牌（address_owner_*.json，約 8.6 MB）2026-12-02 上私有 bucket（readback sha256 相符、匿名 403）；v2.53.0 發布後主 agent 重建 pulse-host coral-private（新映像、healthy、0 重啟）；站主 12-02 驗收「都 ok」
- **ASSET-2**：mini #1350 lock 移除後隨 v2.53.0 發布；2026-12-02 依 delete-plans/asset2-lock-{s3,r2}-plan.json 刪 S3＋R2 各 42 個（345.6 MB），HEAD 404，紀錄 ~/.local/state/pulse-secret-run/delete-log.tsv

## 已關閉（2026-12-02 BACKLOG 大清理第 7 批）

> 站主 2026-12-02「全部合、套 584、上傳門牌、部署收集器」（收集器已是含 #251 的版本，不必重部署）。

- **SR-1**：gis-platform #284（mig 584）2026-12-02 套正式庫：6 支舊 static RPC 撤除，test OK、cron 失敗 0、collector 錯誤 0；先合 mini #1351（匯出腳本改直接讀表，105 檔與正式站逐檔相等）；rollback scripts/rollback_584_retire_static_layer_rpcs.sql
- **VPB-16**：mini #1352 合 develop（790c09ef）：地下水井 popup 加「24 小時變化」數字（帶正負號與 m，缺值顯示—）；發版後目視併入 VIS-PACK-1
- **VPB-8**：mini #1352：手機（<768px）衛星 popup 不再顯示沒作用的百科按鈕；發版後目視併入 VIS-PACK-1
- **FB-125**：mini #1352：保留最新可得快照 clamp，圖例顯示實際快照時間並加註；發版後目視併入 VIS-PACK-1

## 已關閉（2026-12-02 BACKLOG 大清理第 6 批：PR 合併後記帳）

> 站主 2026-12-01「全部合」「套」「重產上傳」「其他照推薦」。TERR-1 由其他 session 改方向，本批不動。

### 關閉

- **FB-048**：mini #1305 合 develop（e6eca89c）：醫療統計切換被拒訊息改精確說明
- **RV27-3**：mini #1305：新增 jmaClampToCoverageTo，歷史查詢 t 限在 coverage_to 內，含單元測試
- **VPB-35**：mini #1305：Locations 按鈕與面板標題改走 rail.locations 三語鍵
- **AU-4**：mini #1305：四個 Three 場景改用 toMercatorGround、不再直接引用 mapbox-gl；嵌入版座標目視併入 VIS-PACK-1
- **TERR-6**：mini #1304 合 develop（9fe844f7）：桌機 Mapbox logo 讓開 56px icon 欄；正式站目視併入 VIS-PACK-1
- **COLGAP-3**：mini #1304：「氣象站」說明改成實際內容（站點屬性、即時觀測未接）；接 weather_current 薄 RPC 移候選池
- **GBA-1**：mini #1304：建物輪廓圖例加涵蓋不足註記（三語）；補資料方案移候選池
- **TERR-5**：gis-agent-system #104 合 main：ADR-0027 補第二至五輪決定
- **FB-093**：analytics #496 合 master＋重產；mini #1320 合 develop（新檔 hazards/landslide_dod_impact_20261201.geojson 已上 S3／R2，12 縣市全名），隨下次發版上線
- **FB-140**：analytics #495＋#507（後續修正）合 master＋重產；mini #1320：北市都計面與代表點檔換 _20261201 新檔（"nan" 134,933→0、範圍框 4 筆剔除、點數 15,514），已上 S3／R2，隨下次發版上線
- **RET-CS-1**：gis-platform #277（mig 581）2026-12-01 套正式庫，test OK；check_retention_coverage 不再報
- **CL-7**：analytics #497 合 master：歷史航跡 ADR 改號 0005→0009
- **G021**：gis-platform #278 合 main：gis-wiki submodule 指標對齊 wiki main
- **CL-3**：站主 2026-12-01 決定關閉：#426／#427／#428 已 close（#425 早已合併），想法移候選池

### 移到候選池

- **WA-14**：站主 2026-12-01 照推薦移候選池：資料庫空間無壓力、工程大（ADR-0026 仍適用，要做時整列搬回）

## 已關閉（2026-12-01 AI 跨夜與 v2.51.0：附證據）

- **地震時間晚 8 小時（D5 資料問題）**：已完成；collector #253（cdb2391）12-01 部署修寫入；站主同意後校正正式 `live.earthquake_events` 20 筆 significant（2026-02-16～04-05，原估 13 筆只是對得上目錄的數），still_wrong=0；舊值備份 `GIS/_worktree-backups/2026-12-01-db/db1201_quake_backup.csv`。倉庫重發歸 WH-NEXT ⑤。
- **MC-KRIE**：已完成；12-01 正式 MCP（倉庫 20261122T050929Z）實跑 `pulse_region_rank`：南韓 16 個시·도 每十萬人（分母住民登錄 2026-09-30）、愛爾蘭 31 個地方政府每十萬人（2022 普查）全部有值，不再回未涵蓋；MCP #131 加設定守門測試。紀錄：`.gis-agent-system` 分支 journal/ai-overnight-20261201 projects/2026-12-01-ai-overnight/PLAN.md E1。
- **MC-8**：已完成；12-01 D1 評測 N08 3/3（skill、移鏡頭、上圖）；N10 原本 0/3 真的畫上，根因是分級圖頂點上限與圖例遮擋誤判，MCP #132＋mini #1311 修正後 3/3 畫上；評測判準改成「畫過圖卻沒一次 shown:true 判失敗」（#132）。

## 已關閉（2026-12-01 BACKLOG 大清理第 5 批：批次修判定）

> 122 列「批次修」逐列判定（`.gis-agent-system/projects/2026-11-30-backlog-burndown/batch-fix-result-{J,H1,E,rest}.tsv`）：已完成者關閉；需目視併入 VIS-PACK-1（`docs/audit/vis-pack/2026-11-30.md` 第 5 批段）；等外部併入 EXT-WATCH；構想／效益小移候選池。已開 PR 的列待合併後再關；不是小修但屬底線或在用功能者保留。

### 關閉

- **FB-046**：已完成；CDN readback 2025：公害陳情總計 272,191 = 六類加總；自來水不合格 22 縣市 19 個 0、檢驗件數皆>0（0 為真值）；裁處率確有>100（一般廢棄物 10017=125.77%、總計 10014=112.26%、移動污染源 09007=1870%）；抽查完成；>100% 為來源口徑（罰鍰含跨期案件），建議在說明加註；未改
- **FWY-6**：已完成（盤點）；mini 剩 .worktrees/wrap-20261127-freeway（memory 分支，已進 origin/develop，無獨有）；analytics .worktrees/freeway-gantry-replay（PR #468 已合 master，FWY-2 可能仍用，258M）；mini freeway-static-layers、gas-freeway-popup、pulse-data、gis-platform 對應 worktree 已不存在；暫存 GIS/_worktree-tmp/ freeway-*-2026112[45].txt 三檔與 gas-snapshot-20261126(16M，含 public-old.json)；未刪；可清單依上
- **VPB-32**：已完成；CountryMenu.tsx:50,162-163,206；country.pinFull 三語；已有停用與 tooltip 提示（提示為 title／aria-label，非常駐文字，需目視確認是否足夠）
- **COL-POP-1**：已完成（上游停更）；curl https://prisonmuseum.moj.gov.tw/jqw_pub/today.xml 2026-12-01 仍回 115/05/15；gis-platform mig 576 已處理視窗；非收集器問題，解析正確；上游停更，可關（圖卡已顯示停更）；同題已由 gis-platform mig 576 處理
- **COLGAP-1**：已完成（設計變更）；2026-11-09 ADR-0026 起事件檔進 R2；https://data.itsmigu.com/events/shakemap/index.json 有 2026-08 多個事件；前端 earthquakeReplayShakemapR2 讀 R2；Supabase 表 0 列是保留期＋事件檔已存在即整輪略過的預期行為；可關
- **FB-115**：已完成（程式）；啟用需部署；config.py:392 PARKING_REF 預設 43200 分（月更）、預設關閉；是否在 pulse-host 開啟是部署設定，條件觸發，不在此處動
- **SBE-6**：2026-12-01 主 agent 唯讀查 pg_stat_statements，無超過 100KB 的查詢（0 列）
- **CI-10**：已完成；關閉；mini #1197 方案 A 已合；(2) 項下次有新檔 PR 時自然驗證
- **MCP-3**：已完成；關閉；pulse-data origin/main README.md:24 已寫 Python 3.14＋DuckDB 1.5.3
- **AG-MAR**：已完成；關閉；pulse-data #83 MERGED 2026-11-09；registry/marine_observation_hourly.yaml:80 有 warehouse 區塊
- **MCPD-4**：已完成；關閉；(1) mcp #118 已合、(2) analysis-prod 已更新至 abf50c9（見列內 11-24 紀錄）
- **TWL-4**：已完成；關閉；mcp origin/main src/warehouse/datasetLabels.json:6770,6781 已是「自來水保護區與地下水管制」
- **FB-178**：已完成；關閉；launchctl list 與 ~/Library/LaunchAgents 皆無 cctv 相關 job

### 已併入

- → VIS-PACK-1：LINESORT-2、VPB-13、VPB-33、VPB-34、VPB-36、VPB-41、VPB-5、FB-072、FB-142、MCPD-2、HIST-4、SEO-5
- → EXT-WATCH：FB-088、RV27-4

### 移到候選池

- AU-8、FB-145、FB-113、VPB-37、VPB-38、VPB-29、FB-114、FB-123、FB-164、FWY-5、ZB-3、ZB-6、FB-032、AUDIT-2、AUDIT-3、DEV-10、FB-167、FB-063、FB-064、I18N-5、I18N-7、FB-009、FR-WH、WHREORG-3、FB-103、DCAT-3、DCAT-4、DOCST-2、FB-099、FB-151、HYG-1、ROAD-1

## 已關閉（2026-11-30 BACKLOG 大清理第 4 批：記帳整理）

> 子項跟著主項走：主項已移候選池的子項一併移過去（原文在 `.gis-agent-system/roadmap/candidates/_pool/backlog-ideas-20261130.md` 第 2 批段）；VIZ 細項併成 VIZ-8／VIZ-9／VIZ-6 三列。

### 已併入

- VIZ-12→VIZ-8、VIZ-13→VIZ-8、VIZ-14→VIZ-8、VIZ-16→VIZ-8、VIZ-17→VIZ-8、VIZ-18→VIZ-9、VIZ-20→VIZ-9、VIZ-21→VIZ-9、VIZ-22→VIZ-9、VIZ-23→VIZ-9、VIZ-24→VIZ-9、VIZ-25→VIZ-9、VIZ-27→VIZ-6、VIZ-28→VIZ-6、VIZ-29→VIZ-6、VIZ-30→VIZ-6、VIZ-31→VIZ-6

### 移到候選池

- FB-102（主項 FB-101）、THL-1、IDW-1、FB-084（主項 FB-083）、FB-086（主項 FB-085）、FB-106（主項 FB-105）、FB-107（主項 FB-105）、FB-172（主項 FB-171）、FB-173（主項 FB-171）、FB-174（主項 FB-171）、FB-175（主項 FB-171）、FB-014（主項 FB-013）、FB-015（主項 FB-013）、FB-016（主項 FB-013）、FB-017（主項 FB-013）、FB-018（主項 FB-013）、FB-153（主項 FB-026）、FB-182（主項 FB-022）、TA-6（主項 TA-2）

### 關閉

- **THWH-1**：同 MCPD-5：印尼泰國先不組裝進分析倉庫（主 agent 2026-11-30 照推薦維持現狀，站主未反對）

## 已關閉（2026-11-30 國際新聞拍板：附證據）

- **GNEWS-1**：國際新聞 D1～D7 都已決定（舊列「D2–D7 待決」是過時資訊）。證據：草稿 `~/Downloads/pulse-30h-plan/news-pulse-report.md` 第二段寫明站主 2026-11-23 晚決定 D2（先用虛線串、不合併）、D4（地圖預設藏雜訊＋開關）、D5（做人物／組織）、D7（做每月期別檔），已由 mini #1186／#1190、gis-platform #255、collectors #228、GNEWS-5a 完成；D1 關聯線預設開隨 v2.45.0 上線；D6＝VPB-27 站主 11-23 接受現況；D3 站主 2026-11-30 選「維持以現在往回算＋圖例寫明落後幾小時」（現行做法，不改）。

## 已關閉（2026-11-30 BACKLOG 大清理第 3 批）

> 紀錄在 `.gis-agent-system/projects/2026-11-30-backlog-burndown/PLAN.md`；刪除清單在同層 `delete-plans/`。

- **G013**：VM `/opt/immigration-apis-airport/` 已是 data-collectors main 版（collect 37fba43、bulk cc3191a，11-09 已部署）；2026-11-30 手動執行寫入 11,039 筆，KHH1 441、KHH5 572，18:07 cron 輪次相同 —— 依據：B3 worker 檔案 blob 比對＋執行輸出
- **COL-LIFE-1**：S3 lifecycle：新增 `archive-deep-365d:fire119`、`archive-deep-365d:pbs_road_events`，3 條 270→365 天（共 107 條，重讀比對只有 5 條改變）；VM fire119 crontab 以 `setup_cron.sh --no-monitor` 移除 vmstat_monitor（備份 `/root/crontab.bak.20261130181058`）—— 依據：data-collectors #248（附兩份改前備份）
- **COLGAP-2**：現行保留期 `satellite_positions` 3 天、`freeway_vd_traffic` 21 天，皆短於站主要的 30 天，不需 migration —— 依據：2026-11-30 `metadata.retention_policies` 唯讀查
- **CLN-1**：列內 worktree 與 `addr_lic` 已於 11-30 大整理消失；`runtime/warehouse-store-ukjp1`（20261121T100341Z，已被取代）、`-zh`（20261122T050929Z＝R2 現行）mv `~/.Trash/cln1-20261130/` —— 依據：R2 pulse-warehouse 清單比對（垃圾桶清空才回收約 9.8 GB）
- **CCTV-URL-1**：丟棄：develop 所有呼叫端都不會傳空 `streamUrl`，元件已用 `imageOnly` 處理只有圖片的攝影機（`CctvPanel.test.ts` 有測試）；本機分支 `rescue/cctv-url-fix-145b1d06`（145b1d069）已刪 —— 依據：B5 worker 查證，站主 2026-11-30 同意
- **EM-30**：fallback 已移除（mini #1299 合 develop）；S3 `deploy-assets/embed-rail/rail_slim.json.gz`（366,717 B）已刪，R2 原本就沒有、公開網域早已 404 —— 依據：2026-11-30 `s3-delete --execute` 紀錄
- **WA-11**：S3 `deploy-assets/` 根目錄 50 個重複物件（約 434 MB）已刪，子目錄同名檔保留；全部不在 lock、無字面引用 —— 依據：清單 `.gis-agent-system/projects/2026-11-30-backlog-burndown/delete-plans/wa11-review.tsv`，站主 2026-11-30 核可，`s3-delete --execute` 50/50

## 已關閉（2026-11-30 BACKLOG 大清理第 2 批：第二組執行）

> 站主 2026-11-30「二全部同意」與後續回覆；紀錄在 `.gis-agent-system/projects/2026-11-30-backlog-burndown/`（`PLAN.md`、`DECISIONS-20261130.md`）。

- **SB-1**：Supabase `migu` project 已不存在 —— 依據：站主 2026-11-30 截圖（組織 Projects 只剩 gis-platform），站主說之前已刪
- **DIO-6**：空輪次心跳＋run receipt 已由 data-collectors #558／#559 補上；站主 2026-11-30 選「只靠收據、不寫哨兵列」 —— 依據：站主決定＋既有 PR
- **R2-COST-1**：R2 `mini-tw-pulse` 已有 `imagery-expire-180d`（另 `imagery/jma/` 90 天），不需刪物件 —— 依據：2026-11-30 `pulse-secret-run r2-lifecycle-get` 實查
- **PII-2**：愛爾蘭 AED 舊檔 S3 `deploy-assets/world/ie_defibrillators.pmtiles`、R2 `site/world/ie_defibrillators.pmtiles` 已刪（HEAD 404，`_v2` 仍 200）；S3 舊版本依站主決定等 30 天到期 —— 依據：2026-11-30 `pulse-secret-run s3-delete／r2-delete --execute` 紀錄。其餘 10 個舊 key 與 PII-4 清單未列，需要時另開
- **WA-4**：11 支孤兒 RPC 已撤（`get_iot_wra_timeseries` 保留）—— 依據：gis-platform #267 mig 574 套正式庫 2026-11-30，test OK；套前唯讀查無函式／cron／view／policy 引用、pg_stat_statements 0 呼叫
- **SR-2**：`public.data_catalog` 已撤 —— 依據：gis-platform #268 mig 575 套正式庫 2026-11-30；S3 `supabase-snapshots/static/public.data_catalog.csv.gz`（2,034 列，與正式庫一致）；analytics #493 匯入腳本標停用
- **PR-1**：監所人數視窗改以最新資料日為錨點 —— 依據：gis-platform #269 mig 576 套正式庫 2026-11-30，test OK
- **GP-296**：`reference` schema 預設權限不再自動授 `cloud_agent_ro` —— 依據：gis-platform #270 mig 577 套正式庫 2026-11-30（撤 1 筆，其他 schema 17 筆不在範圍）
- **HERMES-2**：`gis_monitor_hermes` 改為 NOLOGIN、無任何 public 函式 EXECUTE（postgres 非 superuser，supabase_admin 授的 realtime USAGE 收不掉，無法 drop）—— 依據：gis-platform #270 mig 578 套正式庫 2026-11-30；data-collectors #242 文件標已退役
- **FARE-1**：整個 `air_tickets` schema（4 表）、`air_tickets_fare_offers_storage()`、2 個 cron、`air_ticket_writer` 角色已移除，資料在 S3 `supabase-snapshots/static/air_tickets.*.csv.gz` —— 依據：data-collectors #241（退役設定）、#247（巡檢腳本）→ gis-platform #274 mig 579 套正式庫 2026-11-30，test OK
- **CI-8**：`dependabot.yml`（每月、同生態系合併成一個 PR）—— 依據：mini #1294、gis-platform #271、data-collectors #243、pulse-data #164、mcp #122 已合併；analytics 依站主決定不加
- **FB-181** → 併入 FB-179（站主 2026-11-30）

## 已關閉（2026-11-30 BACKLOG 大清理：附證據）

> 大清理第 1 批：關閉、移候選池、併入、目視包、等外部。分類與決定紀錄在 `.gis-agent-system/projects/2026-11-30-backlog-burndown/`（`classify/all.tsv`、`DECISIONS-20261130.md`、`classify/reconcile.tsv`）。

- **LCSYNC-1**：S3 365 天文件同步，站主 11-22 說「先不要」，決定已做 —— 依據：使用者指示已知決定＋文字「站主 2026-11-22 說先不要」
- **SEC-13**：是否輪換 DB 密碼，站主決定不用換 —— 依據：站主已決定「不用換」（使用者指示已知決定；ctx-handoff 11-30）
- **VMH-1**：VM 健康快照誤報 0 次成功，已修並部署；僅剩 11-14 日報複看 —— 依據：collectors #200 MERGED 2026-11-12；11-13 部署 VM，手動跑 ship_ais 144/144 等正確（列內記載）
- **BKP-4**：備份 reconcile 每日 31 則警告已修；22 筆已刪表紀錄已清，事件型缺口併 COL-TYPHOON-1 —— 依據：collectors #200 MERGED 11-12；11-13、11-14 warn 為 0；已關閉段 ELEC-RET-1 記 mig 571 清 22 筆
- **COL-ZERO-1**：收集器 0 筆不更新成功時間，已修並部署，兩支 last_success_at 已前進 —— 依據：collectors #201 MERGED 2026-11-13，pulse-host 11-13 部署；#203 11-16 部署（列內 COL-GE-2 記載）
- **COL-GE-1**：國際事件補寫檔重試失敗，根因已修、卡住檔已刪、隔離機制上線 —— 依據：collectors #201 MERGED 11-13、#202 部署 pulse-host 4cf019d4（列內記載）
- **WHREORG-2**：正式站兩個含個資舊圖磚，站主 11-17 決定先不換、維持現狀（底線資安） —— 依據：站主 2026-11-17 與 2026-11-30 兩次決定維持（先不換）
- **SHIPTR-1**：船舶軌跡冷快取偏慢，站主 11-22 決定現在不動 —— 依據：文字記載「站主同日決定現在不動」；任務簡報亦列為已決定
- **VPB-18**：剛果伊波拉卡片國碼，站主接受現況（舊資料不回填） —— 依據：PROJECTS collector 健康列記「站主 11-23 決定接受現況」；文字記載 11-16 新卡片已顯示 CD
- **VIZ-7**：溫度網格等值帶，站主 11-11 決定先不做 —— 依據：文字記載「使用者 2026-11-11 決定先不做，含氣溫」
- **HIST-1**：中研院授權寄信，站主 11-08 決定暫不寄、不要再催 —— 依據：文字記載「使用者 2026-11-08 決定暫不寄」；底線授權，有站主決定
- **ZB-5**：12/1 前取消 Zeabur 專用主機 agent_test 續約，先確認無人用 —— 依據：站主 2026-11-30 告知已取消 Zeabur 專用主機續約
- **FB-065**：歷史航跡授權未確認卻已公開上線，需站主決定授權處置 —— 依據：站主 2026-11-30 決定歷史航跡維持公開
- **VIS-3**：問站主 landslideAnnual 要不要調亮，其餘 11-01 已驗 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **DIO-3**：公車每日 30GB 寫入是否降頻，屬產品取捨需站主決定 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **PII-6**：站主限定長照 263 分片要不要上雲，要的話定 key 與讀取設計 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **COL-GE-2**：VM 補寫隔離已部署，但從未真實觸發；要站主接受以測試為準才能關 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **FB-087**：要不要重新評估公開日本宗教 canonical 點（精度與授權） —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **JP-TOUR-2**：日本自然公園等三層是否比照規則解除非商用限制公開 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **AG-3**：地震漣漪暫停要不要循環，健檢建議維持現狀即關 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **AG-4**：生活品質綜合題沒有標準答案，要決定題庫收哪些口徑 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **FB-097**：6 個無 popup 邊界案例要站主拍板 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **DEV-5**：個人全域 CLAUDE.md 分流與模型指派段落是否刪，是站主自己的檔 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **G003**：獨立 Three showcase 是否繼續追蹤，站主一句話可決定 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **RV27-1**：review 未修 9 則，其中 3 則要站主選方向 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **MCPD-5**：印尼泰國要不要組裝進分析倉庫（要本機磁碟與寫 R2） —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **GNEWS-9**：S3 月檔正本要不要設到期，站主只說公開空間留 6 個月 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）

### 移到候選池（120 條）

完整原文（Item／Next action／Acceptance）依主題群存在 `.gis-agent-system/roadmap/candidates/_pool/backlog-ideas-20261130.md`（只存檔、未 commit）。要做時從那裡搬回對應主題群。

FB-108、FB-109、FB-118、FB-183、AR-12/13、CI-6、DEV-11、DEV-12、DEV-8、FB-098、FB-100、COLGAP-4、COLGAP-5、FB-004、FB-005、FB-006、FB-007、FB-011、FB-019、FB-020、FB-021、FB-037、FB-053、FB-095、FB-111、FB-126、FB-131、FB-138、FB-144、FB-146、FB-147、FB-162、WASTE-CITY、COLGAP-6、FB-054、FB-055、FB-061、FB-062、FB-073、FB-079、FB-080、FB-081、FB-083、FB-085、FB-132、HKMO-0、UKFLOOD-1、WDISP-1、AG-12、AG-16、AG-17、ALIAS-1、CL-4、FB-043、FB-052、FB-105、FB-124、FB-127、FB-129、FB-136、FB-152、FB-156、FB-157、FB-158、FB-160、FB-161、FB-163、FB-169、FB-171、FB-176、FB-185、MC-7、STAT-SYNC-1、AR-32~36、CL-8、DS-COLOR、FB-013、FB-026、FB-035、FB-040、FB-042、FB-077、FB-119、G022、G025、GUI-3B、GUI-4、LTT-2、MVT-1、R6-4、RV-1、RV-2、RV-3、RV-4、RV-5、RV-6、RV-7、RV-8、TD-3、TLD-1、VIZ-10、VIZ-11、VIZ-32、EMB-3D、FB-022、FB-031、FB-036、FB-059、FB-112、FB-141、G023、GNEWS-7、LW-1、MON-P6、SAT-Z3、HIST-2、SEO-6、G019、TA-2、TA-4

### 已併入（18 條）

- **WA-12** → WA-3
- **FB-121** → ASSET-2
- **G016** → SEC-6
- **FB-148** → FB-143
- **FB-150** → FB-143
- **FB-166** → TWL-17
- **FB-057** → FB-058
- **FB-010** → FB-008
- **SAT-PERF-1** → SBE-5
- **AR-14/15** → TRAIL-1
- **RV-F045** → RV-F039
- **FB-023** → SAI-1
- **HIST-5** → OWD-4
- **FB-180** → FB-179
- **SND-6** → SND-4
- **PII-4** → PII-2
- **PII-5** → PII-2
- **SND-5** → SND-2

### 目視包與等外部

- 目視：worker 可跑 42 項 → `VIS-PACK-1`；要站主登入 11 項 → `VIS-PACK-OWNER`；清單 `docs/audit/vis-pack/2026-11-30.md`。
- 等外部：28 項 → `EXT-WATCH`；清單 `docs/audit/external-wait/2026-11-30.md`。

## 已關閉（2026-11-30 進度文件整理：附證據）

- **DEV-9**：Bash `cd` 進 worktree 的警告 hook。證據：`~/.claude-migu/hooks/workflow-guard.py` 已上線，2026-11-30 本次整理時實際攔下 `cd …/.worktrees/overnight-docs`（訊息要求改用 `git -C`／子殼／絕對路徑），符合驗收「hook 實測會在 cd 進 worktree 時提示」。
- **FB-168**（WF-12）：`layerParamsSpec.ts` 含 NUL byte。證據：2026-11-30 在 origin/develop `dbd93e8c` 的 `src/data/layerParamsSpec.ts` 實測 NUL byte 0 個（哪個 commit 修掉的未追）。
- **ELEC-RET-1**：選舉活動兩表登記保留期限、清 22 筆已刪表備份紀錄。證據：gis-platform mig 571 已套用（兩表 kind=na、22 筆清為 0，PROJECTS 11-29 結果）、gis-platform #263 已合 main（2026-11-29 15:48Z）。覆蓋檢查剩的 `metadata.collector_status` 不在本列範圍，另開 RET-CS-1。

## 已關閉（2026-11-24 下午～晚上：附證據）

> 證據的 PR 狀態以 `gh pr view` 於 2026-11-24 晚查過；「在哪個分支」以 `git merge-base --is-ancestor <merge commit> origin/master` 查過：下列 mini PR 都在 develop、**不在 master**（v2.45.0 之後、待發版）。

- **v2.45.0 發布**：證據見上方「已關閉（2026-11-24 收尾）」與 mini #1226（發版後狀態回寫）；master `60c0bf8b1`、tag `v2.45.0`。本次不重複記錄。
- **LINESORT-1**：半透明線層重疊時點選取到下層。證據：mini #1231 已合 develop（`59ad53a7b`，待發版）。根因：mapbox-gl 3.18 對常數透明度 0<α<1 的線走 stencil 遮罩，畫面上「先畫的在上」，但 `queryRenderedFeatures` 同圖層同圖磚是「後畫的排前面」，兩者相反；只調點選結果順序，繪製順序不變（原建議的 `line-sort-key` 會讓兩者一起換位，解不了）。**殘留**：嵌入頁、研究頁各自的點選程式仍是舊行為，另列 LINESORT-2。
- **CI-11**：CI `assets` 檢查擋「圖磚沒上傳就合併」。證據：mini #1232 已合 develop（`0b8131135`）：lock 相對基準新增或變更的每筆 r2 條目，公開空間或 S3 都要有同大小的檔；對 v2.44.0（73 筆）、v2.43.0（499 筆）本機演練全部相符。**殘留**：S3 HeadObject 查檔路徑只有單元測試涵蓋，等下一個帶新資產且檔案只在 S3 的 PR 實際走到（看 assets log「只在 S3（發版時同步）N」），記在 CI-10。
- **GNEWS-5a（每月期別檔）**：國際新聞長期時間條每月期別檔產檔、排程、上傳。證據：mini #1225、#1238（月檔已發布檢查改用 `/site/static-rpc/` 並只認定版檔）、#1242（網站同步不從 S3 補回月檔）已合 develop；gis-platform #258（migration 567，合 2026-11-24 10:24Z）、#259（568，13:52Z）已合 main，依本 session 紀錄 18:26、21:53 已套正式庫（本次未讀回資料庫）；data-collectors（repo `gis-data-collectors`）#232 已合 main（13:57Z），依本 session 紀錄已部署 pulse-host `5590fac`、排程旗標已開（每天 04:30）。讀回：2026-09／10／11 月檔公開空間 `https://data.itsmigu.com/site/static-rpc/get_global_event_month_YYYYMM.json` 於 2026-11-24 晚 HTTP 200（1.68／2.52／1.36 MB，Last-Modified 14:07 GMT）；S3 正本本次未讀回。排程旗標與 pulse-host 版本本次未查證。保留期限解讀見 GNEWS-9。
- **正式站看圖驗收（印尼 53 層＋v2.45.0 新功能）**：報告 `~/Desktop/Pulse圖片/2026-11-24_正式站看圖驗收/REPORT.md`：fail 0、suspect 18、pass 53（印尼逐層 pass 38／suspect 15；其他功能 pass 15／suspect 3）；沒有圖層空白或圖磚載入失敗（53 個圖磚檔皆 206、console 無錯誤）。修正 mini #1237（Day 23 南韓／英國／日本圖例圓跟著大小滑桿）、#1239（全球事件 popup 逐筆列報導來源、不再顯示「來源資訊待補」）、#1240（印尼 popup 類別、面積、STALE、代碼前綴、固定備註）、#1241（印尼小面低縮放可見度、圖例刻度交錯）已合 develop（待發版）。輕微項七個另列 VPB-32～VPB-38，資料端問題列 IDW-2，沒看到的範圍列 VPB-39。刻意不改：英國學校 popup 底部來源列（涵蓋四個來源，逐筆不同）。
- **時間軸開頁在「現在減 1 小時」**：站主 2026-11-24 決定維持現狀、不加說明（驗收報告第 3 項）。記在這裡避免之後又被當成時鐘錯誤回報。

## 已關閉（2026-11-24 VM 巡檢待決事項接手：附證據）

- **ERH-1**：急診即時上游凍結已恢復。證據：2026-11-24 14:32 實打健保署 `/SQL0002` 回 `sysdate`＝2026-11-24 14:30；正式庫 `live.er_hospital_status` 11-18 後第一筆 2026-11-23 02:32 UTC、最新 2026-11-24 06:15 UTC（唯讀角色查）；缺資料期間 2026-11-17 15:00～11-23 約 10:30（台北），不補、不當 0。巡檢帳本已改 cleared（gis-agent-system #89）。

## 已關閉（2026-11-24 收尾：附證據）

> 2026-11-24 session 結果寫回；證據欄的 PR 狀態都用 `gh pr view` 查過。待發版者標明。

- **IDW-0**：印尼第 0–9 波 53 層落地。證據：analytics #448（資料端 53 資料集）、#450（發包紀錄）、pulse-data #156（登記 52 份＋6 個純展示圖層）、#157（47 份發包入倉）、mini #1199（53 層接線，已隨 v2.45.0 發布）、mini-pulse-gis-mcp #119（國家清單）全部已合；其中 47 份發包、5 份純展示（地形、InaRISK 三張、DIBI）；圖磚 53 檔與原始檔 26 包已上傳（依本 session 紀錄，PR 本身未載明，未重新讀回）。沒做的另列 IDW-1。
- **OPENR-1**：OpenRouter 403 使國際新聞 AI 初判停擺。證據：根因查明（非餘額或金鑰）：單筆或同批候選被模型供應商 Alibaba 內容審查拒絕（`data_inspection_failed`），收集器把它當致命錯誤、整輪中止、游標不動；data-collectors #229（審查拒絕二分重試、單筆標 pending＋原因、其餘照常）與 #230（固定白話句、輸出中途審查錯誤也二分）已合 main，部署 pulse-host 依本 session 紀錄（PR 本身未載明）。部署後資料庫筆數與游標待補驗見 GNEWS-3。
- **IN-1**：情報面板三個數字統一口徑。證據：mini #1215（三個數字同一口徑）、#1217（「全部」＝三個分頁相加）已隨 v2.45.0 發布（`git tag --contains` 對照）。
- **VPB-27**：INTEL 伊波拉剛果候選仍顯示 CG。證據：站主 2026-11-23 決定接受現況，不改判斷方式。
- **DEV-7**：CHANGELOG 已發布段落被改的自動檢查。證據：mini #1192 已合 develop。另：`npm run merge:develop`（自動處理合併 develop 的共用檔衝突）mini #1195 已合 develop（無獨立 ID，對應 ctx-handoff 記錄人工做過 16 次以上的衝突處理）。
- **VPB-4**：英文介面混中文或內部代碼。證據：修正 mini #1034（2026-11-13 合 develop）已隨 v2.37.0 發版（`git tag --contains` 對照，v2.37.0 與 v2.37.1 都含）；拆出項 VPB-15、VPB-16 另列。
- **FB-096**：29 個無 popup 圖層補接。證據：develop 上多個 `feat(popup)` 補接提交（例 `442555acf`、`2f469673a`）與 layerConsistency 守門；依 manifest 與提交紀錄判斷已補完，**未逐層實測**。
- **VPB-24**：救援等時圈說明不一致。證據：mini #1204 已隨 v2.45.0 發布。
- **VPB-25**：英文介面救援等時圈 popup「全台」。證據：mini #1205 已隨 v2.45.0 發布。
- **I18N-4**：統計「位置口徑」缺 44 句英日譯文。證據：mini #1206 已隨 v2.45.0 發布（補 44 句並加檢查）；原文是內部代碼的一句另列 I18N-7。
- **I18N-6**：手機比較模式退回單地圖提示英日文。證據：mini #1208 已隨 v2.45.0 發布。
- **VPB-31**：英日文介面三個小問題（統計圖層名、手機按鈕、時間軸刻度）。證據：mini #1210 已隨 v2.45.0 發布。
- **DOCWH-1**：mcp-warehouse 組裝指令文件過期。證據：analytics #445 已合 master（改為現行 `--allow-change '<表>=<理由>'` 寫法並補 `warehouse:gate`）。
- **Codex review 修正（海洋熱浪、圖例、道路等級、更新提示、比較還原）**：mini #1162 已合 develop（無獨立 ID）。
- **worktree 清理**：2026-11-24 清 49 個，備份在 `GIS/_worktree-backups/2026-11-24/`。


## 已關閉（2026-11-23 過期查證：附證據）

> 2026-11-23 晚逐題唯讀查證 PROJECTS「有期限的事」過期列；只關驗收條件確實滿足者，其餘只補紀錄。

- **COL-ANIMAL-1**：動物收容成果有新 run。證據：VM `animal_shelter_outcomes/` 最新檔 11-20 00:53（5.2 MB），S3 `animal_shelter_outcomes/archives/2026-11-20.tar.gz`（11-21 上傳）與 `animal_shelter_pressure` 同日歸檔；10-23 → 11-20 符合低頻設計（30／90／180／365 天）。
- **COL-STAG-1**：collectors #204 部署 pulse-host 後首輪正常。證據：Robot C 對帳 11-22 `critical=0 warn=0`；`tra_static` 近 72 小時無 error；整點記憶體每日最大值 #204 前（11-12～15）2.0–2.5 GB → 後（11-17～23）1.8–2.2 GB，dmesg OOM 0 次；映像 `90c3b101` 含 #204 之後多版、healthy。是否調 mem_limit 留在 HOST-1。

## 已關閉（2026-11-23 收尾：附證據）

> 2026-11-23 站主「先收尾」；待辦已拆成 GUI-3、GUI-3B、MCPD-4、ALIAS-1、JPW-1、LCSYNC-1、CLN-1 等列。

- **AG-10**：新版本提示。證據：站主選樣式 A（右下卡片），mini #1143 已合 develop（2026-11-22，merge `ed118373b`），隨 v2.43.0 上線。
- **GUI-3 第一階段**：地址搜尋搜尋框選 A（側欄 Locations，⌘K），本地索引縣市／鄉鎮／村里／車站。證據：mini #1149（2026-11-22 合，隨 v2.43.0）；「台北車站」維持四筆分開。
- **GUI-3 門牌第二階段公開版**：公開版 17 縣市政府門牌＋5 縣市 OSM、不混用；不放 TGOS、稅籍、公司地址。證據：mini #1161 已合 develop（2026-11-23，merge `1ddeb30b5`，develop CI 綠，已隨 v2.44.0 發布）；公開分片 366 檔已用 `deploy-asset-put` 上傳 S3 `deploy-assets/address-index/v1/`（2026-11-24 稽核：公開網域已有；Worker 新路由 `/address-index/` 已隨 v2.44.0 發布）；建置腳本 tw-address-geocoder #1、#2。站主版只放公開版沒有的門牌、不收路段內插（上傳卡住，見 GUI-3）。
- **UKJP-1 第一批**：英日第一批入倉。證據：倉庫 `20261121T100341Z`（英 31.1%→50.0%、日 22.6%→28.3%），analytics #426、pulse-data #145、mini #1146；中文標題與同義詞 analytics #431、#433、pulse-data #148，倉庫 `20261122T050929Z`；2026-11-23 實測「日本避難所」「日本公所」「英國養老院」「台灣公車站」皆命中。
- **LTT-1 附帶：S3 archives 轉 Deep Archive 270→365 天**：站主 2026-11-21 apply，97 條規則；備份 `data-collectors/docs/aws-lifecycle-backups/2026-11-21-before-365d.json`（未 commit）。文件與腳本同步見 LCSYNC-1。


## 已關閉（2026-11-21 跨夜任務：附證據）

> 2026-11-20 晚～11-21 跨夜任務；PR 皆已合 develop（已隨 v2.43.0 發布）。工作紀錄 `.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/HANDOFF.md`。

- **VPB-28**：AED（`medAED`）與長照（`medLTC`）popup 補官方欄位。證據：mini #1122。
- **I18N-3**：載入狀態列任務名稱依語系翻譯。證據：mini #1124。備註：動態 id 的任務仍顯示通用名稱。
- **I18N-1、VPB-15**：台灣統計「資料限制」304 句＋人口指標說明 15 句補英日文，`DONE_FAMILIES` 涵蓋全家族。證據：mini #1126、#1128、#1132、#1133、#1134。
- **I18N-2**：菲律賓、越南圖層來源、授權、單位補英日文，新增 `phVnSourceText` 測試。證據：mini #1137（菲律賓）、#1139（越南）。
- **VPB-12**：開站時間軸停在「現在 −1 小時」並暫停，依站主 2026-11-20 決定維持現狀結案（不改程式）。
- **D8-1（併入 FE-01）、VIZ-26**：主站分享網址帶圖層參數 `p.*` 與統計期別，手機退回單地圖時保留比較參數 `cmp*`。證據：mini #1142。
- **RV27-2**：layer-status 重產為 2,069 層、L2 1,572 層（倉庫 `20261119T011401Z`），新增 `check-doc-numbers` 一致性檢查。證據：mini #1138。備註：倉庫 `20261121T020310Z` 上傳 R2 後 L2 要再重產，開 RV27-4。

## 已關閉（2026-11-17 倉庫重組：附證據）

> R2 `pulse-warehouse` latest 由 `20261110T084641Z` 切到 `20261117T052230Z`（724 表，發版關卡 PASS：固定驗算題 27／27、失敗 0、接受 4）。舊版與舊資料包未刪（WHDB-2、PII-2 不動）。PR：analytics #392、#400；MCP #115；pulse-data #119、#120。

- **WHREORG-1**：新增 113 表（菲 55、越 43、韓 10、英 5），重發 12 張個資表與 56 張 DuckDB 2.0.0 寫出的表（改用 1.5.3，列數不變），KR／IE 行政區與人口分母（+3,723 列，台日英不變）與 AGQ-1 口徑生效。上傳後 MCP 唯讀查證（storeVersion `20261117T052230Z`）：日本警察 13,197 列且無 raw_record、愛爾蘭 AED 2,463 列 operator 電話格式 0、英國主要路網 134,824、南韓緊急鈴 87,711、菲律賓學校 53,825、越南車站 989。
- **PII-3**：個資表改用清理後來源重發，逐欄比對只有預期欄變動、列數不變：愛爾蘭 AED operator 12／location 3／opening_hours 1、商業房產 address 4、活動地點 address 2／website 3；台灣長照 Address 6、Phone 2（身分證）、土砂照片 description 51、AED OpenHoursNote 50、觀光活動／景點／餐飲 description 4／12／8、景點 open_time 5（analytics #400 補洗）、海巡 address 14；南韓緊急鈴 bell_no 4。新版全表掃描：身分證 0、愛爾蘭三表電話與 email 0；台灣手機格式只剩官方電話欄（殘留 1 筆見 WHREORG-2）。舊版 `20261110T084641Z` 確實含上述髒欄位（例如長照身分證 8、AED 備註欄手機 49）。
- **PII-7**：日本警察設施 `raw_record` 不入倉（MCP #115 `EXCLUDED_SOURCE_COLUMNS`，站主 2026-11-17 同意）；同時座標 points 檔依既有規則不再重複，26,392→13,197 列（設施 13,196），pulse-data 口徑已改寫。

## 已關閉（2026-11-16 v2.37.1 正式站目視：附證據）

> 正式站 v2.37.1（發版 PR #1062，master `8f0cdd39`），匿名、唯讀；截圖 `.gis-agent-system/projects/2026-11-13-vis-pack-batch2/shots-v2371/`。A–E 全過。新問題開 VPB-28、VPB-29；觀光三層來源列併入 VPB-23；Gaza 卡片歸屬 IL 記在 VPB-27 備註。

- **PII-1**：正式站個資止血版。證據：v2.37.1 上線後 10 層都改讀 `_v2`（10 個 `_v2` 檔公開網域全 206，發版前 S3 回讀 sha256 與 lock 一致），無 4xx／console error；各層身分證格式與 email 0 筆；手機格式只出現在官方電話欄（AED `EmergencyPhone` 47、長照 `Phone` 79＋`phone` 1、觀光活動 5／景點 215／餐廳 428，皆為畫面內筆數；站主決定官方電話欄保留）；愛爾蘭兩層與英國醫療院所電話 0 筆。愛爾蘭 AED 與舊衣回收箱已於 v2.37.0 驗過。舊檔刪除在 PII-2，倉庫重發在 PII-3。
- **VPB-17**：Gaza Strip 卡片 4 張皆顯示 PS（mini #1056 隨 v2.37.1）。
- **VPB-20**：7 層 popup 出處（mini #1058 隨 v2.37.1）；抽驗三個 popup 來源列正常。剩餘範圍在 VPB-23。
- **VPB-21**：網格首次載入空白（mini #1058 隨 v2.37.1）：正式站 z9 首次載入 `h3Population` 3,993 格、`popCount` 3,970 格。

## 已關閉（2026-11-16 城市聲景：附證據）

- **SND-1**：城市聲景每日 dry-run。證據：2026-11-16 已部署（data-collectors `efd4c2d6`）並開每日 dry-run：聲景 session 回報站主在該視窗同意後，於 pulse-host 設 `SOUND_ATLAS_DAILY_ENABLED=true`（UPLOAD 仍關，只寫主機本機目錄）；手動試跑 11-15 六檔全出、88 秒、約 180 MB。後續 SND-2。

## 已關閉（2026-11-16 v2.37.0 正式站目視：附證據）

> 正式站 v2.37.0（發版 PR #1054 合 master `3629f1b5`、tag `v2.37.0`），匿名、唯讀。截圖：`.gis-agent-system/projects/2026-11-13-vis-pack-batch2/shots-v2370/`。11 項：9 通過、2 部分通過、0 失敗。部分通過的 VPB-9（Gaza 仍顯示 GZ）拆成 VPB-17（mini #1056 已修）；#1034 分享網址開成 VPB-19 後查明是刻意設計、同日關閉；其他新問題開 VPB-18、VPB-20～VPB-22 與 VNW-1。

- **VP-2**：衛星主控台改版目視。證據：Trigger（VPB-7 修好上線後重跑切底圖與手機版）已滿足：VPB-7 切底圖通過；手機衛星百科卡可開可關（#1036）。手機百科卡版面與主控台入口留在 VPB-8。
- **VPB-3**：首頁載入不再有 4xx；救援等時圈三段都在（#1052 補 lock＋S3 鏡像 key，舊的扁平 key 保留）；歷史模式高縮放退回粗網格、不報錯（#1034）。
- **VPB-7**：衛星切底圖通過：切 Light／Dark、關再開，衛星數量不變（#1036）。
- **VPB-9**：INTEL 國碼主體通過：IL、RU、CN、UA、BH 已顯示 ISO（#1036）。剩 Gaza 顯示 GZ，拆成 VPB-17。
- **VPB-10**：日本醫療圈 popup 通過：點川口一帶顯示「南部」（#1036）。
- **VPB-14**：小格網點擊通過：抽驗台灣 H3 人口數、日本 1 km 人口網格，都顯示游標正下方那一格（#1036）。其他候選格網未逐一點。
- **VPB-19**：分享網址只帶 `?c=ie`（沒有 `v=1`）開在台灣。不修：查明是刻意設計（`src/lib/urlState.ts` 缺版本號就整組不採用，有對應測試），已更正 CHANGELOG 說明為 `?v=1&c=ie`（mini #1056）。
- **VPB-26**：`h3Population` 出處措辭「內政部大數據模擬資料（日夜人流）」。證據：站主 2026-11-16 確認正確（原話「確實是這個」）；英日譯文沿用 mini #1058 的版本。

## 已關閉（2026-11-13 正式站目視包第二批：附證據）

> 正式站 v2.36.2（`main-BMoQO1i6.js`），agent-browser headless、1440×900（VP-2 另用 390×844）、匿名、英文介面；方法同第一批。截圖與完整紀錄：`.gis-agent-system/projects/2026-11-13-vis-pack-batch2/`（RESULT.md、shots/）。發現的問題開成 VPB-7～VPB-13；History 的 H3 人口 404 併入 VPB-3。VP-2 未關（見 A 群）。

- **VP-13**：靜態資產版本化讀取端。證據：用擋路徑實驗確認移民署冷啟動正常時最終讀 R2 `layers/v1`（索引載完後改抓版本化檔、丟掉部署版結果），「使用部署時版本」warning 只是過渡訊息。正常情況下的實際請求網址因 Resource Timing 緩衝已滿沒抓到。任一方失敗不改用另一方的穩健性缺口開成 VPB-11。
- **VP-14**：INTEL 全球情勢分頁通過。證據：Global 分頁 149 件（24H），PR 當時擔心的「全球分頁必為 0」已不成立；卡片格式與國內新聞一致，點卡片會飛到事件位置並展開細節（`VP-14-intel-global-*.png`）。國碼用 FIPS 開成 VPB-9；其他小問題在 VPB-13。未驗：歷史日期、1H／6H。
- **VP-15**：日本醫療院所通過。證據：`jpMedicalHospitals` 東京 z12 點位與 popup、z5 切 10 km 密度網格、北海道正常；`jpCareResidential` 大阪 z12 約 970 點、popup 正常；`jpMedicalAreasSecondary` 關東 z8 面量與 STALE 2020 說明正常。醫療圈 popup 沒名稱且顯示鄰區開成 VPB-10。未驗：牙科、助產所、藥局、其他 5 類長照、一次／三次醫療圈；淡色底圖。
- **VP-16**：山域安全通過。證據：從面板開 `mountainRescueIncidents`，9 類原因上色、圖例與 popup 完整，年份選 2024 去重 533 筆與 PR 一致；`mountainHuts` 136 筆中畫面內 135 筆、4 類色與圖例一致、有 ODbL 標示，淡色底圖正常（`VP-16-*.png`）。小問題在 VPB-13。
- **VP-17**：轉運站顯示通過。證據：`stationsTRA` z7 低縮放總覽點＋大站面心點、z11.5 切一般站點、「Actual extent」切站體面；`ports` 依港口等級上色與圖例一致；`airports` 14 點有 ICAO／IATA；`stationsMetro`＋`stationsTHSR` 依路線上色、圖例完整（`VP-17-*.png`）。小問題在 VPB-13。未驗：淡色底圖。

## 已關閉（2026-11-13 多國盤點：附證據）

> 唯讀盤點報告（倉庫 20261110T084641Z、mini origin/develop ead47324a 查證）；主 PM session 驗收。

- **AG-14**：layer-status 涵蓋全部國家（TW／JP／GB／KR／CA／IE／FR）並標入倉狀態。證據：mini #976 隨 v2.35.0 上線，`layer-status-summary.md` 列 1,817 層、七國入倉表。L2 欄仍讀舊 catalog 的問題併入 RV27-2；原併入的 P0-A capability compiler 等 4 項移到 AG-16。

## 已關閉（2026-11-13 v2.36.2 正式站複驗：附證據）

> 匿名瀏覽器、真滑鼠點擊；截圖與紀錄在 `.gis-agent-system/projects/2026-11-13-verify-v2362/`（`RESULT.md`）。

- **VPB-1**／**R5-2**：分享網址還原圖層時預設篩選沒生效。證據：mini #1025 隨 v2.36.2 上線；正式站用分享網址開汙染裁處一般／重大／移動源三層（高雄 z12.5），圖層 filter 都有 `penalty_year == 2026`，畫面 542／49／447 點全部是 2026；`newsEvents` 用分享網址開有套時間條件（當下沒有晚於現在的事件，只驗到條件存在）。
- **VPB-2**：統計面量圖拉遠時 popup 顯示鄰區。證據：mini #1025 隨 v2.36.2 上線；南韓火災財損 z6.8 點大邱中區、首爾中區、大田儒城區都顯示正確的區；加拿大 Muskoka、愛爾蘭 Roscommon 邊界內點顯示本區、界外對照點顯示鄰區；台灣戶籍人口 z8 大同區、中正區正確。未驗：比較模式右圖（只有單元測試）；南韓人口六角格 `krPopulationH3` 的同型錯位屬另一處點擊登記，尚未修（見本列原文，另開 VPB-6）。

## 已關閉（2026-11-13 隔日驗證：附證據）

- **GP-550**：gis-platform mig 550／551。證據：2026-11-13 07:27 重跑 `551_retention_batch2_catchup_hardening.test.psql`（`origin/main` 版）回「551 OK：索引、權限、列比較等價、3 支 cron 補洞、每日彙總近期無缺日」；過去 24 小時 `cron.job_run_details` 0 失敗。550 冷快取 393 ms（高於 300 ms 目標、在 1 s 內）是 533 原查詢既有，未另開列。
- **COL-199**：collectors #199 部署。證據：pulse-host collector `6e82d27e` 連續跑 21 小時 healthy；2026-11-13 08:00 日報產生並送出（log「✓ 每日日報已發送」，長版在 S3 `_daily_report/2026-11-13.md`），有「NEVER（無資料）」區段；HiCloud VM `/var/log/cdc-public-health/archive.log` 03:20 上傳 11-12 歸檔無錯；moa VM 00:53 `collect.log` 有 `[food_prices] ✓ DB 寫入 16198 筆`。日報整體標「嚴重」：18 項異常裡 17 項是持續中的舊項，新增 1 項 `live.disaster_alerts` DEAD 查證為沒有生效中示警（COL-ZERO-1），另發現國際事件補寫重試失敗（COL-GE-1）。moa VM 的 `utils/alerting.py`、`utils/redact.py` 仍在 ALERT-1。collector 已於 08:06 換到 `448b3bbf`（#200）。

## 已關閉（2026-11-12 正式站目視包第一批：附證據）

> 正式站 v2.36.1（`main-sLA1SScm.js`），agent-browser headless、1440×900、匿名、英文介面；用只帶單一圖層的分享網址開乾淨頁面。只看暗色底圖與桌機寬度。截圖與完整紀錄：`.gis-agent-system/projects/2026-11-12-vis-pack-batch1/`（RESULT.md）。發現的問題開成 VPB-1～VPB-5。

- **VP-1**：選舉第二批通過。`pollingStations2024`（z7 中性白熱區、z14.5 點與 popup 票數／投票率）、`councilDistricts2026`（外框＋填色＋標籤、popup 席次與組成鄉鎮）、`statsElectionPresidentTopPartyTownship`（點信義鄉→KMT 正確）。圖例內部代碼問題記在 VPB-4。
- **VP-3**：日本第二輪＋交通事故 2025 通過。`jpNaturalParkAreas2015`、`jpNationalParksMoe`、`jpWildlifeProtectionMoe`、`jpDid` 各有圖、圖例、popup；`jpTrafficAccidents2025` z5 熱區、z12.5 起有點且 popup 完整（BACKLOG 原寫「z10 點」不正確，z10 仍是熱區）。視覺細節記在 VPB-5。
- **VP-4**：加拿大抽樣通過：第 1 波 `caTransitStops`、`caPowerPlants`；第 2 波 `caDeprivation`、`caRents`；第 3 波 `caNpriFacilities`；即時 `caEarthquakesLive`（276 筆，四類色與圖例一致）；統計 `statsCaUnemploymentRateCd`。**第 0 波行政邊界、`caPopulationGrid`、`caEarthquakes`（歷史）沒抽。** 統計 popup 邊界錯位記在 VPB-2。
- **VP-5**：南韓抽樣通過：第 6 波 `krUrbanParks`、`krPopulationH3`；第 7 波 `krSchoolDistricts`、`krPoliceBoxes`；公共安全統計只驗了 `statsKrFireDamageSgg`（**交通事故統計沒抽**）。低縮放 popup 顯示隔壁區記在 VPB-2。
- **VP-6**：愛爾蘭抽樣通過：國家選單切換飛到 z6 全島；每波抽 1 層（W2 `ieCommercialValuations`、W3 `ieRiverWaterBodies`、W4 `ieTransitStops`、W5 `ieNationalParks`、W6 `ieWindFarms`、W7 `ieSchools`、W8 `ieHeritageSites`、W9 `ieZoning`、W10 `ieSoils`）＋統計 `statsIeAverageRentLa`（Dublin 4 區與 Cork 斜線未涵蓋符合說明）。**每波其餘層沒抽。**
- **VP-7**：歷史底圖六層通過：六層都畫得出來；boundaries 疊在 postwar 之上；戰後地形圖切 1988 1:250,000 時 tile 與圖例同步；現代地名提示卡可隱藏地名。點陣層無 popup 屬預期。
- **VP-8**：國道逐車模擬通過：今天不在資料範圍時有「Jump to 9/28 16:00」，跳過去 12,156 輛依車速著色；點車 popup 有入出口、均速、Follow。
- **VP-9**：雙北大眾運輸可及性通過：`transitAccessGrid` 三級分區＋人口比例圖例、popup 醫院 P5/P50/P95 與開車比較；`transitAccessPlayback` 起點與 0–4 小時色階。

## 已關閉（2026-11-12 過期檢查補驗：附證據）

> 2026-11-12 晚間唯讀查證（正式 DB 用 `BEGIN READ ONLY`、pulse-host 經 SSH）。後續工作已拆到 WA-3、VMH-1、BKP-4、SBE-6、ALERT-1。

- **ZB-V1**：11-09 清晨首跑五項。證據：(1) 清理排程（mig 505–509）13 支自 11-08 04:45 起 5 晚全部 succeeded，`cron.job_run_details` 近 5 天無失敗；506／507／509 測試通過；iot_wra 尚未降到 30 天，進度記在 WA-3。(2) reconcile 的 critical：11-07 52 則、11-08 51 則、11-09 0 則，之後只有 11-10 一則（颱風路徑歸檔落後 3 天）、11-11 與 11-12 為 0。(3) collector `/health` 的 `backup.last_success_date` = 2026-11-12、`last_status` ok、連續失敗 0；`auth_snapshot` 自 11-09 起每天有紀錄。(4) 日報的 HiCloud VM 區段有磁碟（28%）與告警欄位（S3 快照 11-08～11-12 都有 `checks`、`alerts`，目前無告警）；是在容器內只產生該區段文字確認的，沒有看 Telegram 訊息本身；同時發現收集器成功數誤報（VMH-1）。(5) 日本雷達 `jma/radar` 最新幀延遲 12 分鐘、近 24 小時 286 幀全部 ok。
- **CHK-1110**：11-10 四件事。證據：(1) mig 532 測試通過（見 SBE-2）。(2) moa VM 00:53 寫入：`live.food_price_daily` 在 11-10、11-11、11-12 的 00:53 各寫入 4,958／3,389／3,495 列，`animal_adoption_snapshot_runs` 最新完成 11-12 00:53；VM 的 log 檔本身沒有讀（本次沒找到 VM 的連線方式：位址在私人筆記，不在 repo 與 SSH 設定裡），以 DB 寫入為證。菜價 11-07 交易日有 2,502 列，不再缺。(3) pgss 查詢文字共 5,075 KB、2,929 筆、dealloc 0（11-09 重置前是 233 MB、4,977 筆、dealloc 99）。(4) 清理刪除量與 vacuum：排程回傳值只有 `CALL`、沒有逐晚刪除列數，改以各表最舊資料日期驗證，結果記在 WA-3。
- **SBE-2**：mig 532 刪掉的 11 個索引沒有長回。證據：2026-11-12 21:10 跑 `migrations/532_drop_unused_indexes_round4.test.psql`（gis-platform `origin/main` 版）回 `532 OK`：11 個索引不存在、該保留的 12 個都在、無 INVALID 索引、子分區沒有舊索引。
- **SBE-1**：VM 收集器固定形狀寫入。證據：collectors #194 已部署；pgss 重置 78 小時後查詢文字 5 MB（原 233 MB），moa VM 寫入正常（見 CHK-1110）；R5 已在 `docs/supabase-optimization.md` §0 由建議升為必須。剩餘：兩支低頻寫入未改（SBE-6）、moa VM 帶 `utils/alerting.py`（ALERT-1）。

## 已關閉（2026-11-11 視覺化提案拍板）

- **VIZ-4**：視覺化功能設計提案 Q-A～Q-G 使用者 2026-11-11 回答：Q-A 方案 2（控制區「呈現方式」，圖例保持單純，與圖層相關的調整都放圖層展開）、Q-B 方案 1（自動推導＋逐層覆寫）、Q-C 照表、Q-D 先記錄不做、Q-E 方案 2（通用比較模式）、Q-F 方案 1（多年份並排視窗）、Q-G 方案 2（溫度先做，其他場類另查）。已拆成 VIZ-5～VIZ-11。

## 已關閉（2026-11-11 review 第五輪接手：附證據）

- **RV-1110**：Codex review 第五輪修正 PR 審查與合併。證據：mini #1005（develop `cf31e4fe`）、#1006（合 develop、golden 重產無差異、verify 綠，develop `33b80b12`），合併前 develop vs PR 截圖驗收（#1005 F002／F044／F067 通過；#1006 接受兩筆對比下降、對比不足時保留原色，使用者 2026-11-11 授權）；gis-platform #240（main `c43270e3`）；collectors #199（補修 PLA 項次誤刪後合併，main `6e82d27e`）。剩餘套用與部署在 GP-550、COL-199。
- **RV-F065**：`cloud_agent_ro` 是否繼承 `authenticated` 寫入 RPC。證據：2026-11-11 正式 DB 唯讀查詢（BEGIN READ ONLY）：`pg_has_role` USAGE／MEMBER 皆 false，該角色不屬於任何角色；依 mig 536 判準找出的 94 支寫入型函式可執行 0 支 → NA，不需新 migration。

## 已關閉（2026-11-10 差異檢核收尾：附證據）

- **MCPD-1**：部署 mini-pulse-gis-mcp #107 到 analysis-prod。證據：2026-11-10 analysis-prod/mcp 更新到 main `f6c8d61` 並 build，冒煙通過（主 agent 回報）。
- **MCPD-3**：`pythonCompat.test.ts` 受本機 DuckDB 2.0.0 影響常紅。證據：MCP #108——測試依 `$PULSE_PYTHON` 或候選清單挑 duckdb＝1.5.3 的直譯器，找不到時 CI 失敗、本機略過並寫原因；CI 裝釘版 duckdb 真的跑這支測試。
- **AGQ-2**：新踩到的口徑陷阱寫回 pulse-data registry。證據：pulse-data #103 回寫台灣三個陷阱（捷運站含貓空纜車 4 站、臺北實價點落市界外、`health_center` 只含有健保門診的衛生所），三題也列入 MCP #108 固定驗算題（TW13、TW14、TW17）。
- **WHREL-1**：倉庫發版前固定驗算題＋逐表差異門檻＋DuckDB 版本斷言。證據：MCP #108（`warehouse:gate`：DuckDB 釘版含每個 parquet 檔尾、27 題 golden、表消失／列數 ±20%／幾何有效比例；例外 `--accept 表=理由`；`duckdb_pin.py` 各腳本斷言 1.5.3）、#109（通過才寫 `release-gate-proof.json`，`upload-store execute` 無證明拒絕切 latest）、#110（清空 writer 例外、TW16 驗台灣時間 20:00）、#111（欄位消失或型別改變算失敗）。
- **WHVER-1**：各處倉庫版本一致性檢查。證據：MCP #108 `npm run warehouse:versions`（R2 latest、cache、store、MCP 部署 commit 與 dist、manifest.assembler、layer-status 日期、runbook §1），不一致 exit 1；#109 起 R2 latest 因私有 bucket 無公開網址顯示 UNVERIFIED。
- **WHDB-1**：愛爾蘭等以 DuckDB 2.0.0 寫的資料包重發。證據：pulse-data #104 以 DuckDB 1.5.3 重發 72 表（台灣 8＋愛爾蘭 64），新版 `20261110T084641Z` 上 R2 並切 latest、冒煙通過；接受的差異：`ie_river_flood_extents` 580 列空幾何改 NULL、`ie_courts.district_number` JSON→VARCHAR；MCP #110 清空 writer 例外。剩 S3 歸檔與 R2 舊版清理見 WHDB-2。
- **CI-9**：mini develop／master 設 required status check `ci-ok`。證據：2026-11-10 已設（主 agent 回報）；`enforce_admins` 仍為 false。
- **DEV-6**：開場提示本機落後 origin 與過期期限。證據：mini #1003；主 checkout 2026-11-10 已快轉到 develop（備份分支 `backup/main-checkout-pre-ff-20261110`，17 個不在 lock 的資料檔備份在 `GIS/_worktree-backups/2026-11-10/mini-main-checkout-pre-ff/`）。
- **DEV-13**：入口文件自動檢查 `npm run check:entry-docs`。證據：mini #997 合併；develop CI 綠。
- **SQLL-1**：gis-platform sql-lint L3：新表必須登記保留期限與 S3 正本。證據：gis-platform #238（套用於編號 ≥550 的 migration）。文件補寫見 SQLL-2。
- **DOCST-1**：analytics `_status.md` 統一檔頭。證據：analytics #357（84 份加 `status`／`as_of` 與盤點腳本）。剩餘見 DOCST-2。
- **CI-7**：pulse-data 補 CI；MCP CI 跑倉庫 Python 測試。證據：pulse-data #103（CI-7a：registry 檢查、baseline 只減不增、pytest、layer-coverage 近似模式）、MCP #108（CI-7b：`warehouse-python` job 跑 `pytest warehouse/tests`）。
- **UPT-1**：正式站週期性外部檢查。證據：mini #999 `site-watch.yml`（每 30 分：首頁、main-*.js、主站 PMTiles Range、R2 資產 Range），合併後手動跑過成功。
- **SYNCR-1**：sync-rotating 實際頻率不足的偵測。證據：mini #999 `rotating-freshness.yml`（每小時檢查 R2 climate manifest `generated_at` ≤12 小時），合併後手動跑過成功。只偵測、排程本身未搬家。
- **CFW-1**：Workers 用量超過 6 成告警。證據：mini #999 `workers-usage.yml`（每 2 小時，當日 >6 萬發 Telegram），合併後手動跑過成功；實測 12,307／100,000，幾乎都來自名為 `mini-taiwan-pulse-staging` 的 Worker（名稱與實際用途不符，只記錄）。不升級、不直連的決定不變。
- **LINT-1**：前端禁讀非 public schema。證據：mini #999 ESLint 規則 `pulse/no-nonpublic-schema`，現況 0 違規。
- **AG-13**：新圖層上線即入倉的守門接 CI。證據：#975（純函式與 owner-local 檢查）＋mini #999 `check:warehouse-gate`（`layer-status.csv` 的 missing 只准比 PR base 少）。

## 已關閉（2026-11-10 入口文件差異檢核）

- **CI-5**：CI 從 R2 下載測試需要的資產（健檢 D10）。證據：mini #935（`a831c33d`，CI-4 B0）新增 `assets` job 與 `npm run check:assets`（依 lock 從 R2 下載比對 sha256），隨 v2.31.2 上線；origin/develop `ci.yml` 現有 `assets` job。只核對部分檔案的缺口另開 ASSET-1。
- **MCPK-1**：MCP 搜尋排序元件失效（OpenRouter key 回 401，`pulse_find_data` 降級為 deterministic_only）。證據（主 agent 2026-11-10 驗證）：使用者申請新的 OpenRouter key（只給 Jev 用）寫入 mini `.env`（原重複兩行合成一行；analysis-prod 的 `.env` 是指向它的 symlink）；向 OpenRouter 驗證回 200；`/mcp` 重連後 `pulse_find_data` ranking 回到 `jev`、9/9 候選完成評分；模型名 `typesafe/jev-1.13` 可正常呼叫（先前降級純粹是 key 失效，不是模型改名）。pulse-host collector 用的 OpenRouter key 是另一把、未動，仍歸 SEC-6。

## 已關閉（2026-11-10 多國跨夜：附證據）

> 計畫與流水帳：`.gis-agent-system/projects/2026-11-multi-country-night/PLAN.md`。

- **KRI18N-1**：南韓 50 層＋統計的英文、日文介面只抽查，沒有逐層驗。 104 層＋統計程式檢查，補 45 個類別篩選選項英日譯名，其餘 0 缺漏（ja 未人工逐句）。證據：mini #986。
- **RV-CA-DERIVED**：加拿大失業率／勞參率／就業率統計是否該標 derived（review F036／F073 修正時發現，未確認）。 查證後不用改：pipeline 直接取 StatCan 表 98-10-0485-01 公布值，recipes `derived:false` 正確。證據：2026-11-10 多國跨夜 PLAN 第 2 項。
- **KRSTAT-1**：南韓火災、交通事故統計補每萬人比率；火災某區某年 0 件會被標成「無資料」的程式問題。 0 件寫 0（潛在 bug，正式站未發生；回歸測試覆蓋）＋每萬人火災（2021–23）／交通事故（2025）4 層。證據：analytics #338、pulse-data #91、mini #978；R2 PUBLIC_VERIFIED。分母授權（jumin.mois.go.kr）為推定（依 data.go.kr 同系列「이용허락범위 제한 없음」），使用者 2026-11-10 接受，4 層保留。
- **JPRD-2**：決定日本主要道路的收費道路要不要在地圖上另外標示。 使用者 11-09 決定維持現狀（收費只在 popup 與篩選），不新增樣式語意。
- **JPRD-1**：日本主要道路補上市町村道（2026-10-28 使用者決定先不做）。 新圖層 jpMunicipalRoads（N13 2024，2,221 萬線段，依 6 地區切檔 64–216MB、z12 起，DISPLAY_ONLY）。證據：analytics #352、mini #988；抽 3 網格 z14 總長度比 1.0000。待發版才上 R2。
- **UKLZ-1**：規劃限制區 `gbPlanningConstraints` 縮到全英（z5.5）也看得到。 實為 2026-10-31 已做（analytics 234c70d7 retile_visibility、mini #784 隨 v2.19.0）；11-10 dev 實測全英 z5.5 熱區與 z8／z10 交接正常，補 r5 測試 mini #979。
- **UKLZ-2**：森林遊憩設施 `gbForestRecreation`（2.4 萬點）與樹木保護 TPO `gbTreeProtection` 單株（26 萬點）低縮放改熱區。 同 UKLZ-1（#784 隨 v2.19.0；mini #979 補測試）。
- **RV-F068**：加拿大 PMTiles 縮放範圍的資料端問題（review F068；前端部分已在 #845 修）。 查證後不用改：24 支 ca_*.pmtiles header min/max 與前端 source 一致，minzoom ≤3 低於全覽 z3.5。
- **IEW-11**：愛爾蘭第 11、12 波與大名冊（房價 PPR、公司 CRO）。 原第 11／12 波重評皆 HOLD（理由寫在 analytics ireland PLAN）；改做 IEADD-1 6 層。證據：analytics #348／#349、mini #985、pulse-data #99（6 包已發未組裝）。
- **UKD-1**：英國第 0–12 波累積的待拍板項（配色、授權依據、大檔縮檔、主題擺放等）。 使用者 11-09 全照建議；各項決定寫進 analytics `united_kingdom_opendata/waves/PLAN.md` §3（analytics #339）。C070 洪水區端點恢復，另開 UKFLOOD-1。
- **IEADD-1**：愛爾蘭未納入項目要不要補：AED、監獄、身障照護機構、pNHA（提議中自然遺產區約 630 處）、郡議會淹水分區 A/B（5/31 郡）、GSI 地下水洪水（NC-ND）、Bord na Móna 泥炭地界（授權不明）。 使用者 11-09 選「挑可做的」：AED、監獄、pNHA、郡議會淹水分區（4/31）、GSI 地下水淹水、泥炭開採沼地上線（mini #985）；身障機構不做（無地址）、Limerick 憑證過期待重試、PPR／CRO 暫緩。
- **IEWH-1**：愛爾蘭各波圖層都沒進 MCP 分析倉庫；NC-ND（淹水、侵蝕）是否可入倉未定。 使用者 11-09 選甲（NC-ND 原樣入倉並標授權、Coillte 不入倉）；64 層入倉，R2 倉庫 latest＝20261109T171745Z。證據：MCP #105、analytics #340、pulse-data #93／#94。剩統計 5 筆隨 AG-15 合併後 `--stats-cdn` 進倉；噪音圖缺向量檔。
- **UKLZ-3**：英國高爾夫點蓋住運動場地熱區。使用者 2026-11-10 選乙「維持現狀」，不改樣式、不登記例外。
- **MC-1**：主題識別名與顯示名拆開。查證已由 mini #733（`themeKey` 改為 country:title，摺疊狀態與測試都用此鍵）隨 v2.18.0 上線；南韓、愛爾蘭的「工商登記」「廢棄物」與台灣同名主題各自獨立。2026-11-10 查證關閉。

## 已關閉（2026-11-09 封存清單清理：使用者確認，附證據／理由）

> 2026-11-09 feature backlog 封存時未搬成新列的清單，使用者確認：已完成、明顯過時一律關閉；已併入者記在目標列；需決定的 9 條依使用者決定處理（保留者已開成 AG-16、AG-17、EMB-3D、NEWS-3）；可查證的 13 條查完後關閉或轉列（TLD-1、DCAT-1、ARTS-CAT、WASTE-CITY、JP-TOUR-2）。原文在各封存檔。

### 已完成（115 條）

- **agri-statistics**（[原檔](../../archive/2026-11-09/features/agri-statistics/backlog.md)）
  - 9 項已完成（24 層統計上線）（依據：PR #227、檔內 production 驗收證據）
- **agriculture**（[原檔](../../archive/2026-11-09/features/agriculture/backlog.md)）
  - 9 項已完成（Phase 3 六層＋農企業 3 層上線）（依據：檔內 2026-07-01 用戶確認）
- **allen-coral-atlas**（[原檔](../../archive/2026-11-09/features/allen-coral-atlas/backlog.md)）
  - 8 項已完成（站主限定 Range、白名單、目視）（依據：檔內勾選）
- **animal-adoption**（[原檔](../../archive/2026-11-09/features/animal-adoption/backlog.md)）
  - 6 項已完成（依據：檔內勾選（mig 353–360 套用、browser 驗收））
- **aquaculture**（[原檔](../../archive/2026-11-09/features/aquaculture/backlog.md)）
  - AQ-2 3.1MB aquaculture_ponds_osm.pmtiles 部署策略（git 或 S3）（依據：CI-4：deploy/public-assets.lock.json 已含 aquaculture_ponds_osm（S3／R2 正本））
  - AQ-1 初始 3 層 PR／正式站證據確認（依據：PR #64（07-12）、#77（07-20）已合，之後多次發版）
- **atlas-layers**（[原檔](../../archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 4 項已完成（26 層接線、PMTiles 稽核、入倉、瀏覽器驗收）（依據：檔內勾選）
- **atlas-statistics**（[原檔](../../archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 66 層統計接上 Statistics（依據：檔內勾選）
- **buildings-night-lights**（[原檔](../../archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-1 README 與 changelog 狀態對齊（依據：檔內：2026-10-16 盤點關閉，#78／#80（v1.10.0））
- **bus**（[原檔](../../archive/2026-11-09/features/bus/backlog.md)）
  - BUS-city-enum 擴充 BusCity 與城市清單（全台擴展）（依據：src/types/index.ts BusCity 已含 22 縣市＋8 組 BusGroup）
  - 6 項已完成（progress-based 架構等）（依據：檔內 commit b3bef73、bc4b3e9）
- **business-registry-company-layers**（[原檔](../../archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - 7 項已完成（B1–B3／A4、密度層）（依據：檔內勾選）
- **business-registry-industrial-layers**（[原檔](../../archive/2026-11-09/features/business-registry-industrial-layers/backlog.md)）
  - 7 項已完成（依據：檔內勾選）
- **byok-chat**（[原檔](../../archive/2026-11-09/features/byok-chat/backlog.md)）
  - 5 項已完成（BC-1、P1–P2、FX）（依據：PR #51、#52）
- **chart-hover-tooltip**（[原檔](../../archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 31 個圖表 tooltip 已套用（依據：commit d367a42、ca60346、057b9fd、7f2b71b、a4860c5）
- **civic-facilities-layers**（[原檔](../../archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - 2 項已完成（CF-0、CF-1）（依據：PR #74）
- **common-registration-addresses**（[原檔](../../archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
- **coral-reef-layers**（[原檔](../../archive/2026-11-09/features/coral-reef-layers/backlog.md)）
  - 4 項已完成（本地整合與驗收）（依據：檔內勾選）
- **culture-layers**（[原檔](../../archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-0 首批 5 層上線確認（依據：PR #72（v1.9.0），10-16 盤點關閉）
- **data-lifecycle-lean**（[原檔](../../archive/2026-11-09/features/data-lifecycle-lean/backlog.md)）
  - DL-2 新聞、YouTube、水利署線上歷史保留期限（依據：2026-11-07 保留期限拍板：news_events、yt_live_history 180 天、iot_wra 30 天，gis-platform mig 505–510 已套用）
  - DL-1 Deep Archive 還原驗證（依據：2026-09-20 cold-archive.md）
- **demographics-statistics**（[原檔](../../archive/2026-11-09/features/demographics-statistics/backlog.md)）
  - 2 項已完成（R2 發布、村里層）（依據：檔內勾選）
- **embeddable-map**（[原檔](../../archive/2026-11-09/features/embeddable-map/backlog.md)）
  - 3 項已完成（EM-21、EM-13、EM-17）（依據：檔內 ✅、PR #125）
  - EM-11 嵌入底圖改放 R2（依據：src/embed/basemapStyle.ts 註明正式站 VITE_EMBED_BASEMAP_URL 指向 R2；CI-4 後資料皆走 R2）
- **environment-layers**（[原檔](../../archive/2026-11-09/features/environment-layers/backlog.md)）
  - 6 項已完成（9 層接線、驗收、RPI 全台版）（依據：檔內勾選）
- **environment-statistics**（[原檔](../../archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 9 項已完成（37 層統計接線與驗收）（依據：檔內勾選）
- **er-hospital**（[原檔](../../archive/2026-11-09/features/er-hospital/backlog.md)）
  - ERCard 已完成（依據：PR #91）
- **fire-rescue**（[原檔](../../archive/2026-11-09/features/fire-rescue/backlog.md)）
  - 11 項已完成（含 G36 消防栓全國化）（依據：檔內勾選、TWL-9 已關）
- **funeral-layers**（[原檔](../../archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-1、FN-0、FN-8 已完成（依據：PR #107、#110；10-16 盤點確認正式站 200）
  - FN-4 套用 gis-platform mig 335_funeral（6 表）供跨主題分析（依據：gis-platform 有 418_funeral_enable_rls.sql（對 335 建的表開 RLS），推定 335 已套用）
- **global-climate**（[原檔](../../archive/2026-11-09/features/global-climate/backlog.md)）
  - 12 項已完成（GC-1–7、TY-1 等）（依據：檔內勾選；collectors PR #24／#26／#27）
- **global-events**（[原檔](../../archive/2026-11-09/features/global-events/backlog.md)）
  - 14 項已完成（七天情勢、避讓、INTEL 分頁等）（依據：PR #202／#205–#208／#215／#242）
  - INTEL 全球情勢分頁 CI／正式部署（依據：PR #215 已合（09-05），之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **global-maritime**（[原檔](../../archive/2026-11-09/features/global-maritime/backlog.md)）
  - v3 full-fidelity 與 GFW 航跡／格網 POC 已完成 24 項（依據：檔內勾選、mig 376／377）
- **harm-reduction**（[原檔](../../archive/2026-11-09/features/harm-reduction/backlog.md)）
  - 無待辦（後續在 RV-7）（依據：檔內寫明已上線、RV-7 在 BACKLOG）
- **historical-flight-trails**（[原檔](../../archive/2026-11-09/features/historical-flight-trails/backlog.md)）
  - 12 項已完成（v1／v2 發布、PR #313）（依據：檔內勾選、PR #313）
- **imagery**（[原檔](../../archive/2026-11-09/features/imagery/backlog.md)）
  - 4 項已完成（依據：mig 160、d85f5be）
- **isobath**（[原檔](../../archive/2026-11-09/features/isobath/backlog.md)）
  - ISO-0 前端接線（依據：PR #160、#161）
- **isr-satellite-monitor**（[原檔](../../archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - 5 項已完成（依據：PR #185–#191）
- **jp-core-layers**（[原檔](../../archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 9 項已完成（Batch 1／2、PR #199／#210、人口網格上 S3）（依據：PR #199、#210）
  - 日本全資料 S3 副本（小檔依 hash 存封存位置）（依據：CI-4 後所有資料檔以 S3 為正本（public-assets.lock.json））
- **jp-height-layers**（[原檔](../../archive/2026-11-09/features/jp-height-layers/backlog.md)）
  - 7 項已完成（東京 pilot 與本地驗收）（依據：檔內勾選）
- **jp-medical-static**（[原檔](../../archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 2 項已完成（第一批）（依據：檔內勾選）
  - exact payload 上傳與 CDN／production readback（依據：PR #298「record production release」；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **jp-police-facilities**（[原檔](../../archive/2026-11-09/features/jp-police-facilities/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
  - 正式發布：git 提交、production 資產與瀏覽器驗收（依據：mini #224「add full-density police facilities layer」已在 master）
- **jp-religion-layers**（[原檔](../../archive/2026-11-09/features/jp-religion-layers/backlog.md)）
  - JPR-2 宗教三檔走獨立 S3 deploy release（依據：CI-4 後資料檔皆走 S3／R2 lock）
  - JPR-0／1／1a 已完成（依據：檔內勾選）
- **jp-tourism-protected-heritage**（[原檔](../../archive/2026-11-09/features/jp-tourism-protected-heritage/backlog.md)）
  - JP-TOUR-3 鳥獸保護與 Ramsar 授權／幾何 clearance（依據：manifest 已有 jpWildlifeProtection*、jpRamsarSites；#831 上線（VP-3 待目視））
- **labor-statistics**（[原檔](../../archive/2026-11-09/features/labor-statistics/backlog.md)）
  - 9 項已完成（依據：PR #384）
- **landslide**（[原檔](../../archive/2026-11-09/features/landslide/backlog.md)）
  - 4 項已完成（依據：檔內勾選）
- **layer-manifest**（[原檔](../../archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-REL-1 manifest 涵蓋的 gitignored 資產實際部署與抽樣 browser（依據：CI-4：public-assets.lock.json＋check-assets 比對 R2 sha；Release-assets 已在 11-08 勾選關閉）
- **livestock**（[原檔](../../archive/2026-11-09/features/livestock/backlog.md)）
  - LS-1 7 層上線確認（依據：PR #55（v1.7.0））
- **marine-observations**（[原檔](../../archive/2026-11-09/features/marine-observations/backlog.md)）
  - 5 項已完成（依據：檔內勾選）
  - push／PR／merge／deploy（等授權）（依據：develop layerManifest 已有 marineObservationCwa／marineObservationIsohe；#961 已修其 7 天曲線）
- **monitor-grid-static**（[原檔](../../archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - 4 項已完成（八版、九版等）（依據：PR #121）
- **monitor-split**（[原檔](../../archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-1 窄版座標定稿（依據：2026-08-16 changelog 二版）
- **mountain-safety**（[原檔](../../archive/2026-11-09/features/mountain-safety/backlog.md)）
  - MS-0 兩層對齊（依據：檔內勾選）
  - MS-0-RELEASE PR 與正式站證據補齊（依據：PR #99（2026-08-02）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **network-structures**（[原檔](../../archive/2026-11-09/features/network-structures/backlog.md)）
  - 5 項已完成（依據：PR #222）
- **news**（[原檔](../../archive/2026-11-09/features/news/backlog.md)）
  - NEWS-7 補建上游 docs/handoff/news.md（依據：analytics docs/handoff/news.md 已存在）
  - collector 與分類聚合已完成（依據：mig 162–165）
- **noise-layers**（[原檔](../../archive/2026-11-09/features/noise-layers/backlog.md)）
  - NOISE-3 push／PR／發布資產與前端（依據：PR #213（2026-09-03）「撿回擱置的噪音六圖層（含 S3 資產補上傳）」）
  - NOISE-0／1／2 已完成（依據：檔內勾選）
- **owner-gated-layers**（[原檔](../../archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-1 anon key 濫用防護（Spend Cap）（依據：BACKLOG 已關 OG-1：Spend Cap 10-17 已開）
  - OG-5（feature 版）PowerCard 匿名者看到永久 loading 假象（依據：PR #141「UNIT OUTPUT 權限狀態修復」；chart-hover backlog 記載 isAccessDenied() 已分流為 denied 並顯示「需登入後檢視」）
  - Phase 1–3 與電廠洩漏修補已完成（依據：PR #60、#62、#63；gis-platform #28／#30）
- **parking**（[原檔](../../archive/2026-11-09/features/parking/backlog.md)）
  - PK-1 Batch 3 與時間軸回放上線確認（依據：10-16 盤點：develop 含 cea20cfe、a3247e08）
  - Batch 3 與回放已完成（依據：mig 288）
- **pla-activity**（[原檔](../../archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-9／PA-11 已完成（依據：mig 337、PB-33）
- **property-value**（[原檔](../../archive/2026-11-09/features/property-value/backlog.md)）
  - PV-1 四份 PMTiles 與 admin json 上線（依據：PR #295／#296（v1.20.0））
- **real-estate**（[原檔](../../archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-CustomLayer 上線確認（依據：PR #32（v1.5.0））
  - RE-2025Q4 等 2025Q4 全國鏡像後重跑（依據：src/lib/realEstateTime.ts RE_PERIODS 已含 2025Q4、2026Q1）
  - 6 圖層上線（依據：PR #31）
- **religion**（[原檔](../../archive/2026-11-09/features/religion/backlog.md)）
  - RL-1 宗教 6 層上線（依據：PR #101（v1.11.0））
  - RL-2 Supabase 表補 deity_family（已作廢，表已刪）（依據：mig 510 已刪表；檔內寫作廢）
- **road-congestion**（[原檔](../../archive/2026-11-09/features/road-congestion/backlog.md)）
  - RC-1 mig、PMTiles 上線（依據：gis-platform #82 mig 386）
  - v1 省道路況已完成（依據：changelog）
- **social-statistics**（[原檔](../../archive/2026-11-09/features/social-statistics/backlog.md)）
  - 10 項已完成（45 層統計上線）（依據：檔內勾選）
- **static-to-cdn**（[原檔](../../archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-1 25 個 snapshot 上線（依據：PR #54（v1.6.0））
- **statistics-comparability**（[原檔](../../archive/2026-11-09/features/statistics-comparability/backlog.md)）
  - 3 項已完成（本地測試、build、browser）（依據：檔內勾選）
  - 以 receipt 重驗 preview pointer、SHA 與 loader（依據：mini #255（statistics-comparability recovery）已合併且在 master，之後多次發版）
  - release handoff（immutable 先行、current.json 後更新）（依據：同上 #255）
  - production readback、部署與實體手機證據（依據：同上 #255）
- **street_trees_taipei_diff**（[原檔](../../archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-0 上線確認（依據：PR #65／#67（v1.8.0））
- **telecom-world-layers**（[原檔](../../archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 8 項已完成（海纜、Ookla、RIPE Atlas 等）（依據：檔內勾選）
  - Ookla 下一季前四個資產改走 S3（依據：CI-4：public-assets.lock.json 已含 ookla_*，且有帶季度檔名 ookla_fixed_global_20260930.pmtiles）
- **terrain-vector**（[原檔](../../archive/2026-11-09/features/terrain-vector/backlog.md)）
  - 坡度坡向向量分級已完成（依據：changelog）
- **tourism-layers**（[原檔](../../archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-2 D 類 3 檔上傳 S3 與正式站驗證（依據：CI-4 後 public-assets.lock.json 含 public/tourism/ 12 檔、R2 sha 比對）
  - TO-1 12 層首發（依據：PR #82）
- **tourist-shuttle**（[原檔](../../archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-1 route JSON、mig 284 與正式站確認（依據：路線檔走 bus-gz-cache 同步家族（site_manifest.py L69／L80、pull-deploy-assets.sh L293），不在 lock 是設計如此）
  - v1 接線與驗收（依據：changelog）
- **transport-hub-display**（[原檔](../../archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 2 項已完成（依據：PR #217）
  - deploy／production browser（依據：PR #217（09-05）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **tree-layers**（[原檔](../../archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-1 5 個大檔上傳（依據：10-16 盤點正式站 200/206）
  - TL-4、TL-0 已完成（依據：PR #83）
- **urban-form**（[原檔](../../archive/2026-11-09/features/urban-form/backlog.md)）
  - UF-1、UF-3 上線（依據：PR #71（v1.9.0））
- **urban-heat-lst**（[原檔](../../archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-2 上傳熱島 PMTiles（依據：10-16 正式站 206）
  - UH-0／3／4 已完成（依據：changelog）
- **urban-zoning**（[原檔](../../archive/2026-11-09/features/urban-zoning/backlog.md)）
  - UZ-4、UZ-0、UZ-6 已完成（依據：PR #73、#100）
- **water-resources**（[原檔](../../archive/2026-11-09/features/water-resources/backlog.md)）
  - WR-1 lakesPondsOsm 上線（依據：10-16 正式站 206）
  - WR-2 11.3MB PMTiles 走 git 或 S3（依據：CI-4：lakes_ponds_osm 已在 public-assets.lock.json）
- **vessel-watch**（[原檔](../../archive/2026-11-09/features/vessel-watch/backlog.md)）
  - 已完成 9 項（VW-3、VW-7、VW-8、VW-9、VZ-1–4、VZ-8、兩批 MMSI 排除）（依據：mig 361–366、PR #146、collectors 39efbcc）
- **welfare-layers**（[原檔](../../archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-1 預設開啟三層（使用者拍板不開）（依據：2026-08-13 使用者拍板維持全關）
- **agent-research-workbench**（[原檔](../../archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 約 30 項已完成（統計 adapter、空間 kernel、result collection、geocoder consent、Valhalla POC、M2 卡、Phase A／B、Codex 配對等）（依據：檔內勾選；現行 MCP 已有 pulse_isochrone、pulse_geocode_address、pulse_show_result 等工具）
- **general-analysis**（[原檔](../../archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - ✅ 已入倉可答的題目（基礎設施周邊、淹水×房價、畜牧分佈、新聞持續性、多縣市並排等約 10 題）（依據：檔內標 ✅；10 月 Agent 改版題庫 3/20→18/20（記憶 feedback_agent_iteration_method））
- **i18n**（[原檔](../../features/i18n/ROADMAP.md)）
  - P0–P5 與收尾全部完成（工具列、側欄、說明框、圖例、監測、衛星、時間軸、會員、AI 介面、站名、底圖語言）（依據：PR #576、#603–#608 等，隨 v2.9.0 上線）
- **agent-research-workbench**（[原檔](../../features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M3 向量與行政區交叉分析（spatial join、buffer、nearest、cluster、版本化邊界）（依據：MCP 已上線 pulse_show_nearby、pulse_region_rank、pulse_spatial_stats、pulse_cross_analysis（ADR-0022 A 10-21））
  - M7 Production 化（auth、TLS、監控、部署）（依據：research-gateway 已正式部署（SEC-7 指 gis-platform #170；VP-12 為正式站實機驗收））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - G0 分析語意修正（missing≠0、樣本截斷、結果契約）（依據：MCP 規則與倉庫回答格式已強制「未涵蓋不寫 0」；ADR-0022 結果契約）
  - Q1／P1 AI 結果問答與分析規劃（依據：pulse-research MCP＋pulse-conductor 分派已上線（取代 BYOK planner））
  - A2 路網可達性（版本化路網、不可達不補假結果）（依據：pulse_isochrone 上線；交通可及性模擬 v2.20.0（#801））
- **waste-collection**（[原檔](../../features/waste-collection/research/roadmap.md)）
  - Phase 1 Track A：TGOS 7 天批次與 unified callback，22 縣市 stops 進 DB（依據：handoff.md：hwms 22 縣市、3,991 路線、308K unified stops 已入 waste_collection_stops）
  - Phase 3 時刻表捷運式動畫（22 縣市）（依據：wasteSchedule 圖層與 WasteScheduleScene.ts 已上線（v1 直線插值））
  - Phase 4.3 ETL UNIQUE constraint（每天少寫 5 萬重複列）（依據：handoff.md 記載 migration 458 與 collectors #148 去重）

### 明顯過時（100 條）

- **agriculture**（[原檔](../../archive/2026-11-09/features/agriculture/backlog.md)）
  - 農企業 GeoJSON 座標精度與冗欄位太大，等上游出瘦身版（依據：農企業層已改站主資料（OWD／WA-1 已關），上游瘦身前提不存在）
  - 3 個農企業 GeoJSON 約 34MB 在 style.load 一次載入，超過門檻才評估 lazy load（依據：同上，農企業層已改站主資料，不再隨首屏載入 34MB）
- **atlas-layers**（[原檔](../../archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 疏濬工程低精度座標改空心符號（依據：目前已用 popup 標示，效益小）
- **atlas-statistics**（[原檔](../../archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 電子發票行業門檻待月份多了再調（依據：條件觸發、無期限，效益小）
- **bloom-experiments**（[原檔](../../archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-6 bloom 改重 RPC 時補 loading task（依據：條件觸發（目前輕量不需要），規則已由 lint pulse/loader-rpc-with-loading 守）
- **buildings-night-lights**（[原檔](../../archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-2 同一 GL context 同時跑兩個 Three.js bloom scene（依據：觸發條件（產品要同時顯示）未出現）
- **bus**（[原檔](../../archive/2026-11-09/features/bus/backlog.md)）
  - BUS-lazy-load-routes 路線 JSON 依城市 lazy load（依據：公車全台已上線多月，沒有效能問題回報；屬無觸發條件的優化）
  - BUS-max-instances 是否升到 1–2 萬（依據：同上）
  - BUS-city-filter-progress ensureProgressPaths 加城市過濾（依據：同上）
  - BUS-preprocess-script 建 build_bus_routes.py（依據：scripts 無此檔，但全台擴展已用別的路徑完成）
- **business-registry-company-layers**（[原檔](../../archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - BR-C-202609 202609 新版資料到位時換檔名不覆寫（依據：新版資料到位改由每週更新清單（ADR-0024）偵測提醒）
- **byok-chat**（[原檔](../../archive/2026-11-09/features/byok-chat/backlog.md)）
  - BC-6 Anthropic 進階檔開 extended thinking（依據：條件觸發、無需求）
  - BC-7 Phase 4：站方付費額度／pin 到 Monitor／tool 目錄改 manifest（依據：AR-43、AR-44 已在 BACKLOG 關閉（被 MCP 取代／無需求））
- **chart-hover-tooltip**（[原檔](../../archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 靠近上緣往下翻的 tooltip 只有單元測試、沒瀏覽器驗證（依據：檔內自評架構風險低，只是記錄）
  - TimelineDock 新聞密度柱刻意不改（依據：明確不做）
- **civic-facilities-layers**（[原檔](../../archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - CF-5 iPostBoxes payment_method 空值（產品要顯示才處理）（依據：觸發條件無人提出，效益小）
- **common-registration-addresses**（[原檔](../../archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - BR-B4-NEXT 202609 新檔到位換檔名（依據：同上，由每週更新清單偵測）
- **culture-layers**（[原檔](../../archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-3 arts_events 每月整檔更新 SOP（依據：arts_events 已轉站主資料＋CI-4 移出 git，「替換 public/culture」流程已不適用）
  - CU-4 venue 粒度與空白變體由上游改善（依據：P3、無進展）
- **earthquake-replay**（[原檔](../../archive/2026-11-09/features/earthquake-replay/backlog.md)）
  - EQ-3 沙灘球鋸齒改 SVG path（依據：純美觀，無人反映）
  - EQ-4 town_intensity autovacuum 觀察（依據：檔內寫無需動作、僅記錄）
- **education-layers**（[原檔](../../archive/2026-11-09/features/education-layers/backlog.md)）
  - EDU-14 補習班取消抽稀（使用者已拍板維持）（依據：使用者 08-09 已拍板維持抽稀）
- **embeddable-map**（[原檔](../../archive/2026-11-09/features/embeddable-map/backlog.md)）
  - EM-07 facade 模式（先縮圖再載入）（依據：檔內降級為純效能優化）
  - EM-22 popup 欄位標籤擴充（依據：小、無需求）
- **environment-layers**（[原檔](../../archive/2026-11-09/features/environment-layers/backlog.md)）
  - commit 時正式 git add river_rpi_segments.geojson（依據：CI-4 已把 public 資料檔移出 git，題目消失）
  - Zeabur collector 啟用後再看即時 4 層（依據：收集器已搬 pulse-host，Zeabur 前提不存在；如需目視併 VIS-PACK）
  - 輻射 ≥0.2 紅框非官方分級，要對齊需上游門檻（依據：目前已標為提示性質）
  - cmux 背景 surface 無法跑 Mapbox（驗收注意事項）（依據：不是待辦，是操作注意）
- **environment-statistics**（[原檔](../../archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 環境 catalog 約 211KB 在首屏共享 chunk，需要時走家族 lazy details（依據：2026-11-08 使用者決定首屏維持現狀（HOME-1／PERF-1 已關））
  - 四個 GeoJSON 正式 git add（依據：CI-4 已把資料檔移出 git）
- **er-hospital**（[原檔](../../archive/2026-11-09/features/er-hospital/backlog.md)）
  - ER-3 急救責任醫院名單變動時核對命中率（依據：條件觸發、非 release gate）
- **fire-rescue**（[原檔](../../archive/2026-11-09/features/fire-rescue/backlog.md)）
  - FR-adr-blaze-removal 補 ADR 記錄火焰特效移除（依據：過小，backlog 內已有記錄）
  - FR-station-csv-schema 兩份消防站 CSV 欄位順序不同（依據：消防圖層已全國化（TWL-9 已關），CSV 欄位順序屬上游小問題）
- **global-climate**（[原檔](../../archive/2026-11-09/features/global-climate/backlog.md)）
  - GC-7b CAMS bbox 擴域（依據：觸發條件（使用者要全球覆蓋）未出現）
  - GC-11 海流 × 船舶軌跡疊圖分析（依據：構想、無需求）
- **global-maritime**（[原檔](../../archive/2026-11-09/features/global-maritime/backlog.md)）
  - 下一次 probe metadata 加入完整 wall time（依據：GFW 收集等授權停用（GFW-1））
- **imagery**（[原檔](../../archive/2026-11-09/features/imagery/backlog.md)）
  - IMG-upstream-handoff 上游 imagery handoff 補前端 loader／hook 清單（依據：文件小項；#871 影像改讀 R2 manifest 後原檔名清單已過時）
- **jma-live-layers**（[原檔](../../archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-9 雲圖在亮色底圖可讀（依據：「需要的話」，無人提）
  - JMA-13 分析圖點擊讀值（依據：P3 機會型）
  - JMA-11 雪覆蓋多日合成（依據：P3 需要時再做）
  - JMA-16 梅雨地方界線精修（依據：P3 需要時）
  - JMA-6 積雪深點擊讀值（依據：P3，列 NO_POPUP ledger）
- **jp-core-layers**（[原檔](../../archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 上游兩支 _manifest.json 已改未提交（patch 在舊 scratchpad）（依據：舊 session scratchpad 多半已消失；上游檔需另查）
  - 上游 handoff／catalog 反向引用本 feature 資料夾（依據：過小文件連結）
  - 鐵道加線寬滑桿（依據：小 UX，無人提）
  - auto-flyTo JAPAN_CAMERA 座標微調含沖繩（依據：10-28 國家主體化後改用國家全覽視角（z5））
  - Locations 面板加「日本」跳點（依據：國家選單（v2.16.0）已取代）
  - 上游 handoff 3.1 節學校切片配方（-Z4 -z14 會產 54MB）更正（依據：只在舊 codex 分支的上游文件更正，日本學校層已上線）
- **jp-medical-static**（[原檔](../../archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 延期：疫情、collector、排程（依據：檔內標延期）
- **jp-water**（[原檔](../../archive/2026-11-09/features/jp-water/backlog.md)）
  - 日本水資源舊案（原編號 JPW-1，與現行日本福利設施無關）上游提供 release.json 與 asset SHA（依據：jpWater 已改站主限定私人資料（#458），release.json 前提不適用）
  - JPW-3 橫濱水位站接觀測序列（依據：P2 條件型，無需求）
- **layer-manifest**（[原檔](../../archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-SPEC-1 拆 layerParamsSpec.ts 上半段型別與 builder（依據：G008 已關（無具體痛點不拆大檔））
- **livestock**（[原檔](../../archive/2026-11-09/features/livestock/backlog.md)）
  - LS-3 低精度 769 場視覺處理再評估（依據：P3、無人提）
- **monitor-grid-static**（[原檔](../../archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - MG-1 沙盒模擬流式高度（依據：觸發條件未出現）
  - MG-2 alertBoard +5px、situationOverview +11px 微幅溢出（依據：檔內寫只在影響閱讀時才追）
  - MG-3 偶發 1 failed／440 測試（依據：之後全綠；CI 已重構（#899 等））
- **monitor-split**（[原檔](../../archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-9 split 在 1440 以下退化成單欄（刻意不修）（依據：檔內寫刻意不修，使用者沙盒定稿）
  - MS-11 dock 版災害四卡比照 split 拆列（依據：dock 非主要模式，純美觀）
  - MS-10 layersWidth 目前是 no-op（依據：檔內註明不是 bug）
  - MS-8 沙盒寫入 5 個 widget 實測最小高度並警告（依據：與 MG-1 同類，觸發條件未出現）
  - MS-4 mapPaddingRight 觀察後移除（依據：小清理）
  - MS-6 兩份沙盒維護成本重估（依據：檔內判斷維持現狀）
- **news**（[原檔](../../archive/2026-11-09/features/news/backlog.md)）
  - NEWS-4 sidebar「臺灣即時新聞」清單（依據：#215 INTEL 分頁已提供新聞清單）
- **owner-gated-layers**（[原檔](../../archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-3 第一個 ui 鎖圖層出現時驗收鎖頭→登入即開（依據：條件觸發，目前無 ui 鎖圖層）
  - OG-4（feature 版）powerPlants 總圖恢復給站主（依據：觸發條件未出現；站主改走 facPrimary 與站主資料（OWD））
- **pla-activity**（[原檔](../../archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-4 794×1115 版型 3 張配準失敗（依據：檔內寫樣本變多才處理）
  - PA-6 回放速度、暫停與拖曳（依據：檔內「夠用」）
  - PA-8 日期正則寫死 0600、未偵獲時共艦未記 0（使用者決定先不改）（依據：使用者 08-03 已決定不改）
- **real-estate**（[原檔](../../archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-ADR-CustomLayer 補 ADR：放棄點層 hover 換效能（依據：過小文件項）
- **religion**（[原檔](../../archive/2026-11-09/features/religion/backlog.md)）
  - RL-4 「其他神祇」4,276 筆是否細分（依據：等使用回饋，無人提）
- **static-to-cdn**（[原檔](../../archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-2 /static-rpc/ 建 Cloudflare cache rule（依據：主站已改 Workers＋R2（ZB-4、#918 static-rpc 改 CDN），舊 nginx 路徑前提不存在）
- **street_trees_taipei_diff**（[原檔](../../archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-2 多個 Wayback 基準快照（依據：條件觸發、無需求）
- **telecom-world-layers**（[原檔](../../archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 更完整海纜幾何需可合法再散布來源（依據：無來源、無需求）
  - Ookla 兩套配色預設值待實際使用後確認（依據：過小）
- **terrain-vector**（[原檔](../../archive/2026-11-09/features/terrain-vector/backlog.md)）
  - TV-1 是否套用 mig 289_h3_terrain（56,376 cells）（依據：ADR-0026：不會變的資料不進 Supabase，應走 PMTiles／R2；原案前提已被取代）
  - TV-3 AOI 地形統計前端入口（依據：觸發需求未出現；GUI-4 範圍圈選涵蓋類似需求）
- **tourist-shuttle**（[原檔](../../archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-3 sub-route 級精準幾何（依據：需先驗 TDX 是否提供，無需求）
  - TS-4 upstreamRegistry 沿用 bus_realtime id 是否合理（依據：觸發條件未出現）
- **transport-hub-display**（[原檔](../../archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 取得捷運站體範圍才開 Polygon 模式（依據：條件觸發）
- **tree-layers**（[原檔](../../archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-5 全國行道樹上游瘦身（去 lat/lon 冗欄）（依據：條件觸發、效益未量化）
- **urban-heat-lst**（[原檔](../../archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-A 維持不做 popup ΔT（除非有需求）（依據：決策紀錄、不是待辦）
- **vessel-watch**（[原檔](../../archive/2026-11-09/features/vessel-watch/backlog.md)）
  - VW-1 回補 2026-02-03～02-27 S3 逐檔版面（依據：vessel_watch_positions 2026-11-07 起保留 180 天，2 月資料回補後會被清；S3 正本已永久保存（比照 TD-1 不回補））
  - VZ-7（選）進出事件表與事件列表（依據：檔內標「選」）
  - VW-4 週掃排程化（使用者刻意手動）（依據：使用者先前已決定維持手動週掃）
- **viz-library**（[原檔](../../archive/2026-11-09/features/viz-library/BACKLOG.md)）
  - 5 倉庫長期存放 Google geocode 座標是否違反條款（依據：2026-10-09 授權政策：Google 座標維持不標注，同類意見判 NA）
  - 6 allDescriptors() 無快取（依據：檔內寫目前無可感延遲）
- **welfare-layers**（[原檔](../../archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-9 社福 9 張 Supabase reference 表 migration（依據：ADR-0026：不會變的資料不進 Supabase；跨主題分析改走 MCP 倉庫）
  - WF-13 BYOK DATASET_WHITELIST 未加社福 9 層（依據：BYOK 資料問答已由 pulse-research MCP 倉庫取代（AR-43 已關））
- **agent-research-workbench**（[原檔](../../archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 正式服務拓樸 5 項（同源 /api/research/v1、Gateway sidecar、MCP stdio、state store、分項驗收）（依據：research-gateway 已部署（SEC-7 提 gis-platform #170）、MCP 已日常使用；VP-12 等正式站實機驗收另列）
  - 地址作為探索起點 4 項（共用流程、新 command 同步檢查、排查順序、未註冊資料說明）（依據：pulse_geocode_address＋pulse_show_nearby 已上線，pulse-conductor skill 已固定流程）
  - 09-14 增量 4 項（新 grid 配對 mobile、第二個 library asset、network 證據、學區與實價資料）（依據：Research Library 路線已被 MCP 倉庫（ADR-0022／0023）取代）
  - Implementation backlog 11 項（holes geometry、正式 HTTPS 部署、桌面 MCP 日常、本地快取、共用 catalog、估價、私有 artifact、S3-only 等）（依據：原 workbench 規劃；正式部署已透過 research-gateway 完成，其餘被倉庫組裝（ADR-0023）取代）
- **general-analysis**（[原檔](../../archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - Jev 路由器 pulse_route_request 寫入題型、路由正確率 ≥80%（依據：現行 MCP 工具無 pulse_route_request，改由 pulse-conductor skill 分派）
- **i18n**（[原檔](../../features/i18n/ROADMAP.md)）
  - 「其他」603 行歸類後分到各階段（依據：近似指標，非具體待辦）
  - 後台 29 行不翻、新聞警報內文不翻（依據：使用者已決定不翻）
- **agent-research-workbench**（[原檔](../../features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M1 三類 pilot：新聞非空樣本、統計 boundary join、醫院資產證據（依據：統計已接行政界（ARW backlog 勾選），MCP 倉庫已涵蓋新聞；09-15 後文件未更新）
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../research/cctv-finetune-roadmap-2026-09-29.md)）
  - 台北監視器擋國外 IP 的收集方案（VPN 或台灣雲端）（依據：使用者已回台，10-21 收集結束）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - M1 手機 App 封裝（依據：未見任何進展，北極星未列 App）
- **waste-collection**（[原檔](../../features/waste-collection/research/roadmap.md)）
  - Phase 1B.2／1B.3 新北台南 OSRM 收尾、高雄 5/9 落差查證（BL-9、BL-14）（依據：5 月舊項；OSRM map-matching 已上線（waste_trails_matched_daily））
  - 待拍板 Q1–Q4（callback 誰寫、視覺選項、台中 GPS、TGOS 節奏）（依據：Q1、Q2、Q4 已因實作完成而失效；Q3 併入 1B.1）

### 使用者決定關閉（6 條）

- **bloom-experiments**（[原檔](../../archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-7 真 UnrealBloomPass（風險大、投報低）（C：使用者 2026-11-09 決定關閉（風險大、效果不確定））
- **funeral-layers**（[原檔](../../archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-7 OSM 與都計墓地差集分析（F：使用者 2026-11-09 決定關閉）
- **tourism-layers**（[原檔](../../archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-4 交互分析候選（民宿聚落×吸引核等）（G：使用者 2026-11-09 決定關閉（需要時由 Agent 分析現做））
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../research/cctv-finetune-roadmap-2026-09-29.md)）
  - 目標 2 衛星圖＋道路模型、目標 3 整合還原路口（I：使用者 2026-11-09 關閉勾選項；目標 2、3 保留在 cctv roadmap（保留中的長期目標，非放棄），N 群留指標）
  - 緊急車輛每類 100 個以上後做裁切分類器（I：同上（緊急車輛裁切分類器保留在 roadmap §10.5））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - E1 情報事件↔周邊分析↔Monitor 卡（H：使用者 2026-11-09 決定關閉（情報牆暫停））

### 查證後關閉（4 條）

- **jma-live-layers**（[原檔](../../archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-4 解析積雪深以真實發布幀播放（查證 2026-11-09：manifest `jmaSnowDepth` 已改讀發布幀（RPC get_weather_imagery_manifest → R2 PNG，#871）；正式站是否有實幀播放未目視）
  - JMA-7 其餘發布幀產品以真實資料驗證（同 P-101 查證）
- **tree-layers**（[原檔](../../archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-2 上游補 7 個 dataset catalog（目前 catalog_missing）（查證 2026-11-09：行道樹 7 層（streetTreesNational、streetTreesTaipei3epoch、streetTreesTaipeiDiff、protectedTreesNational、riversideTreesTaipei、treePitsTaipei 等）manifest upstream 皆已 verified）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - S1 共用圖層搜尋（manifest 派生索引、alias）（查證 2026-11-09：側欄 LayersPanel、站內 AI catalogTools 與 MCP 經 MainMapConnection→discovery.ts 都用 `src/lib/layerSearch` 同一索引）

### 已併入（目標列已關閉）（1 條）

- **isr-satellite-monitor**（[原檔](../../archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - ISR-MON-5 ISR collector 在 collector_status 無專屬列（已併入 DIO-4，DIO-4 已關閉）

## 已關閉（2026-11-08 單一入口整理：已完成，附證據）

- **CI-2**：清理「讀 src 原始碼再 regex 比對」的測試（2026-11-08，PR #904）。 已完成：loading（改規則 `pulse/loader-rpc-with-loading`）、mapReadyTick（改行為測試）、dayPrefetch 原始碼那條（刪）、layerConsistency 鐵則 4（規則 `pulse/sidebar-shared-param-controls`＋行為測試）、monitorResourceCards（改行為測試）；補漏 card、privacy、seo（改 ESLint 內建規則）。保留並附理由：hookLineFill、hookPoint、r5Heatmap、mobileTimelineTheme、mapContextCountry、warehouseResultRestore、LayerSidebar。待拍板：energyLoader `_l1Cached` 的 `has_realtime` RPC 沒包 withLoading（舊測試因 ±10 行誤放行），暫列 `LOADER_RPC_EXEMPT`。 驗收：#904 合併；energyLoader 空窗有決定。[docs/ci.md](../../ci.md) §6。 **健檢證據（2026-11-08）**：#904
- **CI-4**：public/ 所有資料檔移出 git（2026-11-08 完成：611 檔 1.75GB → 69 檔網站素材約 24MB） B0–B4＋收尾：#935／#936／#937／#940＋res7，隨 v2.31.2、v2.31.3 上線；R2 整檔核對 529/529、正式站 43 資料夾抽查皆 206 自 R2。新增資料檔：上傳 S3＋lock add，不 commit 驗收：[計畫](../../features/public-assets-r2/PLAN.md)、[逐檔清單](../../features/public-assets-r2/inventory.tsv)。 **健檢證據（2026-11-08）**：#909（v2.28.0）、#935／#936／#937／#940（v2.31.2、v2.31.3）
- **CI-1**：本機與 CI 分工（2026-11-08 使用者決定：本機 `npm run verify`，全套交給 CI）。 已隨 PR #899 改 CLAUDE.md §1、development-rules §6、git-workflow 第 4 步。 驗收：[docs/ci.md](../../ci.md) §5。 **健檢證據（2026-11-08）**：#899
- **CI-3**：deploy-workers 的 build-deploy 不等 S3→R2 同步（2026-11-08 使用者同意，接受新資產晚幾分鐘到的 404 空窗）。 已隨 PR #899 移除 `needs: sync-assets`；下次發版看 build-deploy 是否與 sync 同時開始。 驗收：[docs/ci.md](../../ci.md) §8。 **健檢證據（2026-11-08）**：#899
- **TWL-3**：測速照相 popup 標題依類型顯示。 闖紅燈、平交道共 16 點的 popup 標題顯示成泛稱「測速照相」（#736 前就存在的舊 bug）。First action: 查 speedCamera popup 的標題欄位對應。 驗收：這 16 點標題顯示正確類型；其他點不變。 **健檢證據（2026-11-08）**：commit 89571efc（2026-11-06）fix(speed-camera) 已在 develop＝master
- **PERF-2**：啟用 brotli（現在只有 gzip）。 nginx 加 brotli 模組，或讓 Cloudflare 邊緣壓縮；先查 CF 設定。 驗收：回應帶 `Content-Encoding: br`。 **健檢證據（2026-11-08）**：2026-11-08 curl main-*.js 回 content-encoding: br（Cloudflare）
- **WA-1**：Remove the dangling `fallbackUrl` on the owner-gated agriculture layers. 8 manifest entries still declare them (2026-10-05): 7 `livestockFarms` sub-layers → `./agriculture/livestock_farms.geojson` and `slaughterhouses` → `./agriculture/slaughterhouses.geojson` (`src/data/layerManifest.ts` ~9195-9363). Those files are deliberately excluded from the CDN by `scripts/deploy/pull-deploy-assets.sh:67-74`; prod HEAD returns 404 for both, so an RPC permission failure falls back to a 404. 驗收：All entries either drop `fallbackUrl` or point at `_empty.geojson`; `probe_layers` reports 0 unexpected 404s. **健檢證據（2026-11-08）**：11-08 layerManifest.ts 無 livestock_farms/slaughterhouses.geojson（畜牧改 owner-data #911）
- **TWL-8**：G35 文化、觀光、原民與人口補強。 2026-10-31 #772 合進 develop（748c49ca，analytics #265）：`tourServiceSites` 797、`tourVisitorStats` 270（98 筆對不到點位）、`indigenousRegions` 55、`indigenousLanguageDialects` 59、`hakkaCulturalZones` 70、`tourHeritage` 擴到 7 類 3,013、`medClinic` 加設施類型篩選（衛生所 407）。村里教育程度只做到 analytics 與 recipe 草稿 → TWL-15。未發版。 驗收：已合 develop、CI 綠；合併後目視見 TWL-15。[G35](../../../.gis-agent-system/roadmap/candidates/G35-culture-tourism-indigenous-fill.md) **健檢證據（2026-11-08）**：#772（v2.19.0）
- **TWL-9**：G36 消防、民防、災害範圍與 2025 全國 A1／A2 交通事故點位。 2026-10-31 #771 合進 develop（7111951d）：`trafficAccidents2025` 321,534 點（執法治安 › 交通事故，既有 4 層同群組）、`fireHydrants` 擴到全國 211,530 點、`disasterResourceSites` 5,379、`tsunamiSirens` 376、`nuclearEpzEvacuation`、`firingNoticeAreas`（94＋93，修正一筆經度 +10° 錯誤、刪電話）。地質敏感區 27744（RAR）、暴潮線 158145（GeoTIFF）跳過 → TWL-15。未發版；發版日 S3 見 TWL-15。 驗收：已合 develop、CI 綠；FR-hydrants-expand 已關。[G36](../../../.gis-agent-system/roadmap/candidates/G36-fire-civil-defense-traffic-accidents.md) **健檢證據（2026-11-08）**：#771 v2.19.0
- **TWL-11**：主題分配確定項（2026-10-31 盤點 routeC）。 2026-10-31 #777 合進 develop：刪死主題名「治安與交通」「行政區參考」；兩個農業統計合併（只動 `statsRiceHarvest`）；4 個 Glow 視覺實驗層改走 `localResearchGroup`（只在本機 DEV 顯示、key 保留）；海洋、農業各自在主題內新增「自然保育」群組；交通 › 道路設施、水資源 › 海象觀測／水利設施、林業 › 樹冠群組歸位；en／ja 補約 80 個主題與群組名並加 `sectionTitleCoverage` 測試；刪孤兒檔 `exclusive_fishery_rights.geojson`。中英日側欄已用瀏覽器目視。未發版；MCP datasetLabels 重產見 TWL-15。 驗收：已合 develop、CI 綠。[報告](../../../.gis-agent-system/roadmap/scout/2026-10-31-tw-gap/routeC_theme_allocation.md) **健檢證據（2026-11-08）**：#777 v2.19.0
- **KRREL-1**：南韓＋圖層可見性整修（#769／#773–#775、#779–#788）整批發版到正式站。 2026-11-01 v2.19.0 上線（#790、#792 merge `3110ba9c`，tag＋Release；範圍外 #766／#770／#771／#772／#777／#791 經使用者同意一起發）。S3 deploy-assets 256 檔已上傳。 驗收：已驗：`main-*.js` 含 2.19.0；8 支大檔 206；四國全國視角截圖；提示卡、點面切換、類別篩選、消防栓彈窗實測通過；console 無新錯誤。 **健檢證據（2026-11-08）**：v2.19.0
- **OG-6**：清掉 `urlState.parseLayers` 寫死排除 allenCoralAtlas 的那行。 2026-11-06 #842 完成；`buildUrl` 的同名排除保留（buildUrl 不套 GATED_LAYERS，刪了分享網址會帶出該層）。 驗收：urlState 測試綠、行為不變。 **健檢證據（2026-11-08）**：#842
- **EA-2**：EA 座標錯誤修正。 2026-11-06 完成（analytics #299、gis-platform #203 mig 501 已套用、mini #839）：實際 8 筆（原 4 筆＋4 筆落海被舊 pipeline 靜默丟掉），錯在來源 xlsx，改放 ONSPD 郵遞區號中心並以 `coord_source` 標記；DB 2,544 筆全在英格蘭。pipeline 不再把含 EA 的 PMTiles 複製到 mini `public/world/`。 驗收：DB 2,544、圖例同步。 **健檢證據（2026-11-08）**：analytics #299 等
- **LIC-1**：自己托管的 CC BY-NC（非商用）檔案規則。 2026-11-06 使用者拍板：公開上線＋圖例／popup 標示「CC BY-NC・非商業使用」與署名（網站不營利）；外部圖磚照個案，古地圖維持站主限定。規則寫進 analytics skill `pulse-layer-release/references/license-and-deploy.md`。 驗收：規則已寫入 skill。 **健檢證據（2026-11-08）**：skill 已寫
- **N3-1**：夜間批次資料限制。 2026-11-06（#842、analytics #300）：日本 DID z5 已改清楚（填色不透明度隨縮放）。加拿大「398 格在美國」複核為 Natural Earth 1:10M 國界誤差，實際只有 16 格（約 380 人）在原始省界外、多在界河湖岸；2026-11-06 使用者決定加拿大網格不裁切（16 格約 380 人在省界外），維持現檔。南韓墓地：data.go.kr 查無有座標的全國墓地官方資料（추모공원 15114135 只收追悼公園），維持 OSM。 驗收：全部已結。
- **N3-2**：日本 C083 交通事故。 2026-11-06 上 develop（mini #843、analytics #301、pulse-data #61）：`jpTrafficAccidents2025` 警察庁 2025 本票 287,020 點（死亡 2,495），`jp_traffic_accidents_2025.pmtiles` 28.9MB 已上 S3。未做：warehouse 入倉、2019–2024 年度。 驗收：隨 v2.25.0 發布（`git tag --contains` 181c3cb6，2026-11-07 查）。 **健檢證據（2026-11-08）**：v2.25.0
- **N3-3**：加拿大即時地震 FDSN。 2026-11-06 使用者選照 NRCan 站條款（非商業、需署名）上線：`caEarthquakesLive` 瀏覽器直連 FDSN 近 30 天、每 5 分鐘更新（mini #847、pulse-data #62 `ca_earthquakes_fdsn`），圖例／popup／右下來源三處署名與非背書聲明。 驗收：隨 v2.25.0 發布（71007555）；四類分色 #864 在 develop 未發版（2026-11-07 查）。 **健檢證據（2026-11-08）**：v2.25.0；#864 已在 v2.26.0
- **GP-502**：套用 gis-platform mig 502（#202／#204）：收回 `cloud_agent_ro` 對英國 EA 污染名錄表與 `get_gb_ea_pollution_inventory()` 的讀取與執行權。 2026-11-07 已套用正式 DB：套用前唯讀查證 cloud_agent_ro 可讀表（2,544 筆）、可執行函式；套用後 `502_…test.psql` 回 `502 OK`。回滾指令在 migration 檔頭。 驗收：`cloud_agent_ro` 讀表、執行函式皆被拒；service_role 仍可讀；anon／authenticated 仍無表權限。 **健檢證據（2026-11-08）**：11-07
- **OWD-1**：發版後步驟：coral-private 改回 `:latest`（2026-11-08）。 已完成：主 agent 於 v2.29.0（含 #917）發布後把主機 `CORAL_PRIVATE_TAG` 改回 `latest` 並重啟 coral-private。 驗收：容器跑的是 GHCR `:latest`；未登入 `/api/private-research/owner-data/*` 仍 401（2026-11-08 複驗 401）。 **健檢證據（2026-11-08）**：HANDOFF ✅
- **OWD-2**：站主資料第 2 批正式站驗收（2026-11-08）。 已完成：使用者 2026-11-08 於正式站 v2.29.0 用站主帳號驗收第 1、2 批（畜牧、能源與石化）沒問題。 驗收：使用者確認。 **健檢證據（2026-11-08）**：使用者確認
- **OWD-3**：撤除畜牧 2 支、能源 12 支 owner-only RPC（2026-11-08）。 已完成：gis-platform #215（mig 514 畜牧、515 能源與石化，各附 test.psql）＋#216（515 test 字串修正），已套用正式庫；14 支函式已不存在，`gated_layers` 61 列保留、對應 32 列 `rpc_name` 清空，底層表保留，`get_gas_station_layers` 等保留 RPC 仍在。套用前後證據：五個 repo 無程式呼叫；正式站 v2.29.0 bundle 約 450 支 JS 只剩說明文字提及（manifest note、資料集語意），無 `rpc(` 呼叫；DB 無依賴、`access_audit_log` 最後呼叫 2026-11-06。回滾：gis-platform `scripts/rollback_515_owner_data_energy_drop_rpc.sql`（畜牧依 mig 275／276／317 重建）。worktree 已清。 驗收：14 支 RPC 已撤；owner-data 未登入仍 401。 **健檢證據（2026-11-08）**：gp #215 MERGED 11-08
- **CI-SYNC-1**：sync-rotating（氣候、GFW 輪替每小時同步）11-06 起失敗的修復。證據：mini #945、#946 合併，2026-11-08 補同步成功。
- **MCP-SEC-1**：mini-pulse-gis-mcp 套件漏洞修補。證據：mini-pulse-gis-mcp #101 合併，本機正式版已切 `012ab13`；剩餘 dev 依賴轉 MCP-1。

## 已關閉（2026-11-09 白天：已完成，附證據）

- **ALERT-1（主體）**：告警重整。證據：collectors #185（分級）、#187（日報誤報修正、中文 label、排除停用／事件型／非當季）、#188（太久沒新資料才發 🔴、恢復 ✅）、#189（停更檢查零 DB 讀取、資料庫連不上告警）；healthchecks.io 死人開關 3 個皆設好（主機 `HC_PING_URL`、`HC_BACKUP_PING_URL`、collector `HC_DAILY_REPORT_PING_URL`）；GitHub 排程失敗通知 mini #950、gis-platform #218，secrets 已設、測試訊息成功；gis-agent-system #48、#53；gis-platform refresh-dataflow 排程依使用者決定停用。
- **SBE-0（Supabase 效率大掃除）**：盤點報告 [db-waste-20261109](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/db-waste-20261109.md)。證據：gis-platform #220（mig 518–520）、#221（mig 526–531）、#223（mig 532 刪 11 個索引約 3.8 GB）、#222（sql-lint L1／L2）、#224（匯出腳本改交易層級唯讀）；mini #958（R1–R5 鐵則）；collectors #191（每週一 DB 體檢）、#192＋#193（收集器固定形狀 SQL，已部署 pulse-host）。實測：機場旅客 RPC 1.46 s→約 70 ms、YouBike H3 12 s→0.4–1.6 s、警訊 2.3 s→98 ms、颱風 2.6–9.4 s→0.15–0.3 s。VM 5 支未換見 SBE-1。
- **MAR-HR**：海洋固定站 popup 長範圍改讀每小時表。證據：gis-platform #225（mig 533 已套用並測試通過）、mini #961（7 天曲線，隨 v2.33.0）。登記 AI 倉庫見 AG-MAR。
- **INC-20261109**：唯讀檢查腳本的 session 唯讀設定經 6543 pooler 殘留，收集器寫入失敗。證據：13:03–13:23 共 20 分鐘，buffer 全數補寫、無資料遺失；根因修在 gis-platform #224，教訓寫入個人記憶。
- **PLA-190**：共軍航跡支援國防部 10/01 起新尺寸 1125×1625。證據：collectors #190；補算 10/01–11/08 共 29 天（19 通過、10 待審，10-14 原圖 404 無法補）。
- **HERMES-1**：Hermes（機票雷達寫入端）退役。證據：2026-11-09 使用者決定；ALERT-1 原待決項 (3) 一併結案；資料去留見 FARE-1。
- **REL-v2.33.0**：發版。證據：mini #963，tag 已打，正式站 main-*.js 為 2.33.0；內容含 Day 8 文章（#957）、10 篇補資料來源（#959）、移除 Zeabur 部署檔（#954）、海洋 7 天曲線（#961）。
- **LOCAL-1**：本機負載規則與磁碟。證據：`~/.claude-migu/CLAUDE.md` 已加本機負載規則；約 38 GB 移到 `~/.Trash/gis-cleanup-20261109/`（待使用者清空垃圾桶才實際釋放）。

## 已關閉（2026-11-09 夜間執行：已完成，附證據）

- **ZB-4**：刪 Zeabur 前把 `mini-taiwan-pulse.itsmigu.com` DNS 改成 Worker custom domain 或佔位記錄（期限約 11-14）。 正式網域改 Worker custom domain。證據：2026-11-09 00:20 使用者刪 Zeabur A 紀錄（172.105.197.215）、`wrangler triggers deploy` 綁定，mini #952 寫進 `wrangler.jsonc`；v2.32.0 部署後正式站 200、main-*.js 為 2.32.0（斷線約數分鐘：後台 Connect domain 回 No zones match，改用 wrangler）。
- **MCP-1**：mini-pulse-gis-mcp 的 vitest 3→5。 證據：mini-pulse-gis-mcp #102（9d37274），vitest 5.1、`npm audit` 0 漏洞、729 測試通過；只動 dev 依賴，正式 MCP 不需重部署。
- **MCP-2**：MCP README 部署步驟補 `npm ci`。 證據：mini-pulse-gis-mcp #102 README 部署段改 `npm ci && npm run build`。
- **DEV-1**：GitHub branch protection（required `ci-ok`、strict up-to-date）＋關 squash／rebase merge（健檢自動化 A1）。 證據：2026-11-09 七個 repo 皆 `allow_squash_merge=false`、`allow_rebase_merge=false`；mini（develop、master）與 gis-data-collectors（main）禁 force push／刪除；其餘 5 個 private repo 需 GitHub Pro，無法設；required `ci-ok` 未開（避免擋住現行流程）。
- **DEV-2**：journal `[auto]` hook 改寫到不進版控的位置（自動化 A4）。 證據：gis-agent-system #50 改寫到 gitignored `journal/_auto/`；settings 改指 `~/.claude-migu/hooks/session_end_journal.sh`，實測寫入 `_auto/2026-11.md`。
- **DEV-3**：修 2 支失效 hook（自動化 A2、A3）。 證據：2026-11-09 cbm gate 路徑改 `~/.claude-migu/hooks/cbm-code-discovery-gate`（實測 exit 0）；pre-push-check 從未生效（讀已失效的 `$CLAUDE_TOOL_INPUT`），依「本機 verify＋CI 把關」移除註冊、檔案保留；settings 備份 `settings.json.bak-20261109`。
- **G027**：Clear the remaining workspace residue left untouched on 2026-08-22. 證據：2026-11-09 清理 87 個已合併且乾淨的 worktree、333 條已合併本機分支（bundle 備份 `GIS/_worktree-backups/2026-11-08/`），實驗與有資料的 worktree 保留。

## 已關閉（2026-11-09 晚間：主 agent 第一、二批執行回報）

> ZB-2 第 1 部分、WA-3 第 2 批、SBE-1 VM 部分也完成，但原列仍有剩餘工作，進度寫在原列。

- **DIO-5**：`aisstream_archive_manifests` 監測欄位改用 `uploaded_at` 已修。證據：主 agent 2026-11-09 回報（PR 編號待補）。
- **SEC-10**：analytics 帶 iCHEF 客戶編號的 geojson 已移出 GIS 工作區。證據：主 agent 2026-11-09 回報（細節不寫入公開 repo）。
- **HIST-3**：THCTS 今昔對比與 1944 水域研究已搬進 analytics `docs/topic-research/historical_thcts/`。證據：analytics #334（MERGED）；原始檔 619 個（428 MB）在 S3 `research-source/historical_thcts/20261106/`。
- **SBE-3**：`get_iot_wra_timeseries` 改為修正後保留（非退役）。證據：主 agent 2026-11-09 回報。
- **SBE-4**：`youbike_h3_daily`、`parking_availability_daily` RLS。證據：主 agent 2026-11-09 回報完成（PR／mig 編號待補）。
- **TD-4**：台鐵誤點軌跡欄無限增長。證據：gis-platform mig 507（保留期限 180 天）。
- **COL-F010**：`weather_raster_frames` 舊 partial 蓋掉新 ok。證據：collectors #195。
- **SEC-3**：公開 RPC 收回多餘 PUBLIC EXECUTE。證據：gis-platform #227（mig 536）。
- **SEC-8**：`cloud_agent_ro` 對會刪資料的 SECURITY DEFINER 函式收回 EXECUTE。證據：gis-platform #227（mig 536）。
- **G026**：正式庫備份表與改寫備份分支。證據：gis-platform #227（mig 539）。
- **ST-1**：回收 retention／aqi 刪除後的磁碟。證據：主 agent 2026-11-09 回報已回收約 2.35 GB。
- **DIO-4**：`metadata.collector_status` 涵蓋缺口。證據：主 agent 2026-11-09 回報完成（PR 編號待補）。
- **FP-2**：菜價指數停更改為數天內偵測。證據：主 agent 2026-11-09 回報完成（PR 編號待補）。

## 已關閉（2026-11-08 使用者勾選：過時／效益小／被取代）

使用者 2026-11-08 回「照建議」關閉；原文需要時見 git 歷史（PR #947 前一版）。TWL-4 原建議關，查證 MCP origin/main `datasetLabels.json` 仍是舊名「管制區」，改為保留。

- **Release-assets**：Resolve asset/deploy gaps without duplicating per-feature implementation. 理由：內容已拆進 VIS-PACK（VP-*、BR-3、MAR-2）逐項截圖，傘狀列重複。
- **G017**：Provide safe, scoped Cloudflare cache purge for deploy recovery. 理由：檔名帶 hash＋R2，部署後不需要清快取工具；真遇到再開。
- **G004**：Remove the remaining unreachable files baked into the Docker image. 理由：主站已改 Cloudflare Worker，Dockerfile 只剩回滾用，隨 Zeabur 收尾（ZB-6）退役。
- **DIO-1**：Confirm the incident is actually closed. 理由：超過 30 天未再發生 Disk IO 事故。
- **DIO-11**：Disk IO round 3: cut reads from ~215 GB/day (round-2 re-measure) toward an estimated 140-160 GB/day. 理由：mig 505–510 刪 20 張表後舊基準失效；要複量照新基準另開。
- **WA-5**：Decide what to do with orphan assets on disk that the manifest does not reference. 理由：主站已不用 Docker /data，CI-4 已重整資產；S3 孤兒要盤另開。
- **DIO-8**：Decide whether `animal_adoption_current`'s `last_seen_at` index earns its cost. 理由：animal_adoption 單一索引，影響極小。
- **WA-10**：Produce the first trustworthy weekly slow-query ranking. 理由：weekly-audit 9 月後停跑；要恢復是重新排程稽核，不是留本列。
- **OG-1**：Bound anon-key abuse cost. 理由：Supabase Spend Cap 10-17 已開。
- **TWL-2**：決定 `public/fishery` 舊檔去留。 理由：CI-4 已把 public/ 資料檔移出 git，題目自然消失。
- **TWL-14**：2026-10-31 盤點的次優先候選。 理由：與 roadmap candidates 重複，留 roadmap。
- **BR-5**：Add science-park analysis only from authoritative geometry. 理由：無進展、無需求。
- **PERF-1**：首屏 JS 由 gzip 2.11 MB 降到 1 MB 內（2026-10-16 本機 Lighthouse 行動版效能 0.26、LCP 15.9 s，機器負載偏高）。 理由：與健檢 D11「首屏維持現狀」（HOME-1）衝突。
- **PF-3**：Optional RDP simplification of bus route geometry (~3 m). 理由：效益小（約 3 m 簡化），無人提起。
- **PF-5**：Cap Mapbox render resolution on Retina. 理由：效益不明且可能變糊，無人提起。
- **MO-6**：Add a central-bank exchange-rate signal; TWSE work is no longer part of this item. 理由：Monitor 小功能，無程式、無需求。
- **AR-42**：Serialize layer preferences as manifest keys. 理由：無程式、無需求。
- **AR-44**：Pin chat results to Monitor. 理由：無程式、無需求。
- **G018**：Feed rail turnback geometry artifacts to upstream data owner. 理由：無進展，上游無回報管道。
- **G015**：Decide whether to revive draggable Monitor layout work. 理由：10-18 使用者「2甲」已刪分支並 bundle 備份，實驗保留在備份。
- **TA-5**：S3 `migu-private-research-ap-southeast-2/cloud_run/cloud_run_smoke/`（幾 KB 測試檔）要不要刪。 理由：S3 smoke 測試檔僅幾 KB，不必追蹤。

## 已關閉（2026-11-08 單一入口整理：決定不做／維持現狀）

- **OG-5**：分享網址要不要讓站主還原站主限定圖層。 決定：11-06 決定 原列記載：2026-11-06 使用者決定維持現狀：分享網址一律不還原站主限定圖層（含站主）。`urlState.parseLayers` 現行行為與測試不變。
- **N3-4**：日本舊研究層 jpWildlifeProtection 與新層 jpWildlifeProtectionMoe 同源；舊 jpNaturalParks（2010，有公園名）與新 2015 版。 決定：使用者 11-06 決定並存（First action 寫「無」，可關） 原列記載：使用者 2026-11-06 決定兩組都並存。First action: 無；若之後要合併，先讓新層帶公園名。
- **HOME-1**：首屏 JS 再瘦身（健檢 D11：`statisticsText`、`propertyValueAdminTypes`、`simPlaybackClock` 移出首屏 modulepreload，約少 1 MB br）。決定：使用者 2026-11-08 拍板首屏維持現狀、不做，原因未記錄。健檢量測：首屏傳輸量約 2.9 MB（br），PERF-1 目標 1 MB（健檢 northstar.md E1）。PERF-1 已於 2026-11-08 使用者勾選時一併關閉。

## 已關閉（2026-10-16 盤點，非完成而是不做／被取代）

- **G008**：無具體維護痛點（layerManifest.ts 12.1k 行等大檔無新問題），原條件「除非點名痛點否則 no-action」成立；日後有痛點再開窄範圍項。
- **TD-2**：owner 2026-08-22 已明確拒絕回補 2026-03 前的 TRA delay（舊格式 64 天缺 scheduled_trains／coverage_pct／to-arrival delay）；S3 原檔仍保留，要重啟請新增 trigger 與 owner。
- **AR-43**：自述已被 pulse-research MCP／倉庫（AG-*）取代，無程式；拆自原 AR-41~44。

## 已關閉（2026-11-06）

- **GUI-1**：#808 修正已隨 v2.22.0（2026-11-04）發布；正式站因 Zeabur 不再自動部署仍是 v2.21.0，部署驗收併入搬家後的正式站驗收（GUI-2）。
- **PRIV-1**：隱私說明頁已隨 v2.12.0 上線（CHANGELOG v2.12.0 / 2026-10-23 紀錄）。

## 已關閉（2026-11-08 現況盤點）

- **MC-4**：多國化議題 3（主站遷移）已於 2026-11-06 隨 Zeabur 搬家完成（R2＋Workers＋pulse-host），收尾併入 ZB-1。
- **UKREL-1**：#766 已隨 v2.19.0 上線。
- **VIS-1／VIS-2／VIS-4／VIS-5／VIS-6**：#795（`7aaafe66`）已隨 v2.20.0 上線；VIS-1、VIS-6 為使用者決定維持現狀。
- **TWL-10**：#770 已隨 v2.19.0 上線。
- **TWL-16**：使用者決定題已全部拍板並落實。
- **IEREL-1**：v2.27.0 於 2026-11-08 發布（master `f3ffd118`、tag／Release 已建，正式網域 `main-D47-9O-X.js`＝2.27.0）；愛爾蘭全覽與南韓公共安全統計的瀏覽器目視仍待做。
- **REG-2**：pulse-data #80 合併（Day 6 四層、water1944 兩筆新條目；WMTS 五層加進 `_no_upstream.yaml`），`check_layer_coverage.py --from-checkout` 0 缺口。
- **TA-1**：analytics #323 合併（三市可及性＋cloud_run，已合入 master、未 rebase），分支與 worktree 已清。
- **TWL-12**：6 題全部拍板並完成——第 2–5 題（自然保育主題、基礎建設拆組、發光測試層站主限定、農村再生社區）mini #910 隨 v2.28.0 上線；第 1 題甲案統一統計分類 mini #912（develop，待下次發版）、MCP #100（已部署 analysis-prod/mcp `025a69f`）、analytics #328；第 6 題統計比較維持不開。稽核 parser 後續見 STAT-SYNC-1。

## 已關閉（2026-12-01 歐洲五國落地、倉庫組裝、v2.52.0）

- **FWY-3**（與 THWH-1、IDW-1 第 3 點、MCPD-5 同一次）：站主 2026-12-01 同意組裝；倉庫 20261122T050929Z（800 表）→ 20261201T080321Z（1129 表，新增 329：TH 54、ID 47、LU 46、EE 42、CH 39、NL 38、NO 25、US 12、GU 10、PR 10＋高公局六表）；MCP #136 合 main 並重建 analysis-prod；11 國各一題實測＝倉庫列數；layer-status mini #1331。

## 已關閉（2026-11-30 大掃除後續）

- **SEC-15**：環境變數範本為誤報（11-30 站主跑檢查確認）；workflows 最小權限 pulse-data #163、gis-platform #265、data-collectors #237、mcp #121 已合併（mini 本來就有）；gitleaks 掃 6 個核心 repo＋63 個應用 repo，公開 repo 無有效祕密（結果只在站主本機）；公開 repo 已開 secret scanning＋push protection，私有 repo 個人帳號不提供。
- **AUDIT-1**：mini #1287 合併，週巡檢載入國家包（圖層 1,599→2,219，`world/` 孤兒 2.80→0.13 GB）；剩餘真孤兒見 ASSET-2。

