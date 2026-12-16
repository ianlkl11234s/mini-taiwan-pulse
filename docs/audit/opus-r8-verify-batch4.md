# verify-batch4（唯讀查證，2026-12-17 03:00 台北）
同前三批的限制：DB 用 roq.sh（讀得到 live／public／reference／spatial／safety，讀不到 intel／analytics／cron，也沒有 pg_stat_statements，無法執行多數 RPC）；S3／R2 只用清單；沒開瀏覽器、沒登 pulse-host。沒有刪、改、寫任何東西（BK-1／CL-5／DISK-1／DEV-4 只列清單）。暫存腳本只放 scratchpad。

- **BK-1**｜已完成（沒有超過 30 天的資料夾）｜`GIS/_worktree-backups/` 現有 19 項，最舊是 2026-11-23（距今 24 天），沒有任何一項超過 30 天；2026-09-29、2026-10-04、2026-11-06 等舊夾已不存在（`_disk-inventory/README.md` 記 11-21 起 `_worktree-backups` 11 個已封存到 Drive `worktree-backups/<日期>.tar`）。目前由大到小：2026-12-05 約 1.9 GB、2026-11-24 約 1.1 GB、2026-12-05-election-cna 8.2 MB、2026-11-30 5.8 MB、2026-11-23 38 MB（原始清單另含 `fire_hydrants_national.pr771.pmtiles` 15 MB）。｜backlog 寫「無 >30 天資料夾」可關；11-24 起滿 30 天（12-24、12-25）再檢查，兩個 GB 級的夾最先到期。｜不用。

- **CAC002-1**｜已完成可結案｜走了乙（VLIZ WFS）：pulse-data `registry/ca_maritime_zones.yaml`（2026-11-17，CC BY 4.0，來源 `geo.vliz.be/geoserver/MarineRegions/wfs`，status draft）、前端 `caMaritimeZones`（`src/countries/ca/caWavesLayers.ts:134`、`layerCatalog.ts:3448`「海域界線」）已在。VLIZ WFS 目前 GetCapabilities 回 200。註：registry 仍寫 `status: draft`、`freshness.detect: none`。｜backlog 關單；registry 補 `static_reason／recheck` 欄位是否合規另看 pulse-data CI。｜不用。

- **CL-5**｜已完成（目標資料夾不在了）｜`_worktree-backups/2026-09-29/` 已不存在；見 BK-1。無需再丟垃圾桶。｜關單；註明「已隨 11-21 Drive 封存」。｜不用。

- **DISK-1**｜部分完成（已量到分流）｜GIS/runtime/package-cache 有 1,627 個檔、`mini-pulse-gis-mcp/runtime/package-cache` 有 1,135 個，後者全部與前者同相對路徑且同 inode（硬連結，stat 比對：1,135 中 1,135 相同、0 不同）；GIS/runtime 多出 492 個 MCP 端沒有的新檔（所以已經分流，MCP 端沒有跟上）。`du` 顯示兩端各自像是約 13 GB／10 GB，但實際只占一份。目前 Data volume 使用 822 GiB／94%、可用 58 GiB（`df`，此為資料磁碟區）。我沒有改檔、也沒做新增檔追蹤。｜先決定哪端是唯一正本（建議 `GIS/runtime/package-cache`，MCP 端改指向它或改設定檔指到共用路徑），再清掉重複；清之前記錄前後 `df` 數字。｜要：以哪個為唯一 package-cache。

- **DOC-AUDIT-1**｜仍未做（缺 README 由 8 變 9）｜origin/develop `docs/features/` 132 個資料夾，缺 `README.md` 的 9 個：address-search、freeway-tdcs-sim、longterm-time、public-assets-r2、realtime-incidents、simulation、site-ai-warehouse、storm-drainage、territory-grid。W50 週巡檢報告：>60 天未實質更新由 73 增至 83（`docs/audit/weekly/2026-W50.md:37,53`）。｜先補這 9 個 README（W49 的 8 個加新增的 site-ai-warehouse 或 territory-grid），再把 83 夾列清單給站主挑標 `historical`。｜要：83 個舊夾哪些標 historical。

- **FB-034**｜仍未做｜前端契約測試 `src/data/__tests__/demographicsStatisticsContract.test.ts:156,170,216` 仍斷言 provider 為「內政部戶政司 RIS（授權條款待確認）」；外來人口那層已寫「政府資料開放授權條款第 1 版」(`:174`)。我沒有去 data.gov.tw 逐個資料集頁取授權。｜到 data.gov.tw 查人口密度、出生等資料集授權欄，更新 provider／license 字串與測試。｜不用。

- **FB-041**｜仍未做｜`src/embed/basemapStyle.ts:21` `PROTOMAPS_ASSETS = "https://protomaps.github.io/basemaps-assets"`，字型／sprite 仍走第三方 GitHub Pages。｜把 basemaps-assets 的字型與 sprite 放進 R2 `site/`（需站主同意寫 R2），再改常數；建議一併設定 CORS。｜要：同意寫 R2（約數十 MB）。

- **FB-058**｜仍未做（需授權先查）｜`src` 內沒有 `cmems_sst` 之類的程式；CMEMS 資料只在收集器端（`DATA_SCOPE.md:538`：cmems 海流／SST／波浪），前端沒有 SST／波浪圖層。授權、NaN 遮罩、深度我都沒查（沒去 Copernicus 官方頁）。｜先讀 Copernicus Marine 授權條款與署名要求，再用既有 `cmems` 檔檢查陸地遮罩與深度。｜要：授權通過後要不要做（9-29 已說要做，但仍是 P3）。

- **FB-092**｜仍未釐清，但已找到離群點｜此題實際是縣市統計 `slope_works_collapsed_land_treated_ha`。來源 `slope_treatment_works.csv`（analytics `data/intermediate/hazards/landslide/slope_treatment_works_87430/`）445 列，`CollapsedLand` 中位數 0.2、75 分位 2.0、平均 57.7、最大 4,286；前 6 筆為雲林縣 2024（4,286 ha）、桃園市 2025（4,005）、雲林縣 2022（2,063）、南投縣 2022（2,017）、臺南市 2022（1,800）、高雄市 2015（1,504）。同年同縣的總經費（例如桃園 2025 約 1.12 億）並不特別大。判斷：幾筆值比典型大三個數量級，疑似單位（m²／公頃）或欄位誤填，未向農水署確認。｜向農水署確認單位與這幾筆；在確認前不上地圖（原決定）。｜不用。

- **FB-117**｜仍未做｜`spatial.pla_tracks_runs` 共 281 日：ok 且未引導 189、ok 且引導（guided）37、不通過（ok=false）55，其中 54 筆沒有錯誤訊息（品質門檻擋下），1 筆是 404 下載失敗。原先「26 天待審」已增為 54 天（舊 26 ＋ PLA-190 的 10 ＋之後新增）。2026-12-13 仍有不通過的日期。｜把 54 天做成一個複核批（含 precision／recall、圖檔連結），逐日人工放行／保留，不放寬門檻。｜要：由誰複核（人工看圖）。

- **FB-143**｜部分完成（人工待審由 46 降到 25）｜`live.vessel_watch_registry` 共 686 艘，其中沒有 rule_class、confirmed、verified 也未排除的剩 25；verified_class 已有 37 筆；confirmed_class（人工確認）0 筆。994161168 已 verified＝軍艦；994161820 與 999999999 仍無任何分類。｜把這 25 艘（外加 994161820、999999999）列成人工審查批；`verified` 欄位不能由 AI 單方面當「人工確認」。｜要：誰審這 25 艘。

- **FB-186**｜部分完成｜pulse-data `registry/waste_collection_stops.yaml:20-22` 已有 `detect: datagov_metadata`、`cadence: irregular`（多為靜態快照、數月一次），所以「偵測有更新」有了；但月更重跑（PBF、hwms 清運資料）沒有自動排程，`docs/features/waste-collection/handoff.md:14` 仍寫「靜態，無自動排程」。｜等偵測報有更新時由 data-update-release 流程手動重跑；若要全自動，需把 hwms 下載＋TGOS 補座標串進 pulse-data 更新清單（TGOS 有額度，不建議全自動）。｜不用。

- **FB-186 附註**：waste 其他表 `public.waste_collection_stops` 欄位名與我猜的不同，沒有取到最新更新時間。

- **GNEWS-5**｜未量測（無權限）｜新視窗 RPC 與雜訊判定都在 `intel` schema，roq 帳號對 intel 與 `get_global_event_candidate_links_window` 都是 permission denied，所以沒有冷快取數字。2026-11-24 的基準（415 ms、5.7 萬列全表掃描）是最新紀錄；gis-platform 之後沒有針對該 RPC 的新 migration（580 只是新表與讀寫 RPC）。｜請有 intel 權限的 session 執行 `/check-rpc`，並每月記錄一次列數。｜不用。

- **GNEWS-8**｜未量測（同 GNEWS-5）｜新舊兩種查詢都讀 intel，唯讀帳號沒權限，沒辦法對同時段各數一次。｜由有權限的 session 比對；或在圖例寫明口徑（新：全部可見版本；舊：未查）。｜要：統一口徑還是在圖例寫明。

- **HOST-1**｜需站主登入｜pulse-host 的 `docker stats`、`mem_limit` 實際值與 dmesg 都在主機上，今晚不能非互動登入。已有的證據（backlog 內）：11-17～23 整點記憶體每日最大值 1.8–2.2 GB（含檔案快取），開機 17 天、OOM 0 次，建議不調 `mem_limit`。｜站主登入後只需看：`free -m`、`docker stats --no-stream`、`dmesg | grep -i oom`、`uptime`。｜要：是否同意以「維持不調、記錄接受理由」結案，以及是否同意在主機記憶體記錄腳本加 anon／events 欄。

- **JP-1**｜部分完成（權限已證明，實際 REST 寫入嘗試未做）｜DB 唯讀查詢（`has_table_privilege`）：`public.world_jp_religion_osm`、`world_jp_religion_wikidata` 對 `anon`、`authenticated` 都是只有 SELECT（INSERT／UPDATE／DELETE 皆 false），兩個 view 的 reloptions 都有 `security_invoker=true`。migration 374 原本提到三個 view，目前只剩這兩個。我沒有對 PostgREST 發寫入請求（那會是對正式庫的寫入嘗試，超出這批唯讀規則）。｜如要走完驗收，由站主同意後在一次性匿名 key 下對一個不存在的 id 試 INSERT／PATCH／DELETE，預期 401／403／permission denied。｜要：是否同意做那一次寫入嘗試。

- **KRW-6**｜部分完成（只缺目視證據）｜第 8–9 波隨 v2.35.0（11-10）、第 10 波隨 v2.38.0（11-17）已發（CHANGELOG:39,45）；PROJECTS:154 說明 10 個私有圖磚已上 S3、10 包已發 R2。我沒有重驗倉庫入倉與正式站目視，也沒有看 data.go.kr key 狀態。｜站主或有瀏覽器 session 逐波目視，補 PR 與驗收到 PLAN §3。｜不用。

- **LTT-1**｜資料條件已齊，尚未登記｜`src/data/layerManifest.ts` 的 `plaActivity`（`:2959`）、`globalEvents`（`:2439`）兩者都沒有 `longTerm` 欄位（全檔 13 處 `longTerm: {` 不含這兩個）。涵蓋期間已能查：`spatial.pla_tracks`＝2026-01-02～2026-12-15（277 個日期）、`live.pla_activity_daily`＝2024-08-02～2026-12-15（866 列）；`globalEvents` 候選自 2026-09-02 起、保留 180 天，月期別檔程式 `scripts/export/export-global-event-months.sh` 已有（`STANDARD.md:193-194`）。｜登記 `plaActivity` 的 longTerm（日資料、2024-08 起）；`globalEvents` 等月檔實際上線後登記，不適用的標明。｜不用。

- **MC-7**｜仍未做｜MCP `src/warehouse/countries.ext.json` 中 NO、EE、NL、CH、LU、US、PR、GU、TH、ID 的 levels 都只有名稱，沒有 `boundary` 區塊；已接的是 TW、JP、GB、KR、IE、AT、FI、DK。`warehouse/admin_tables.py` 沒有這 10 國。｜各國加 `boundary`（表名、code、name）與人口分母（`boundary_column` 或表）；組裝倉庫需站主同意。｜要：下次組裝是否一起帶（HOST／WH-NEXT 的 10 GB 磁碟問題）。

- **RAWARC-1**｜抽驗無法做（沒有下載子指令），其他國家問題已有答案｜`pulse-secret-run` 沒有 S3 下載子指令（只有 list／delete／put 類），本機也已把原始檔清掉（`taipei-gis-analytics/data/raw/culture/th` 不存在），所以不能下載解壓比對。可看的：`analytics-raw/` 現有 218 個包、約 8.86 GB，已涵蓋 AT、CH、DK、EE、FI、FR、GU、ID、LU、NL、NO、US、TH（TH 的 `culture/th` 單包 7.3 MB、`base_map/th` 792 MB）等，所以「其他國家要不要封存」實際上已在做；最大單包 `base_map/id` 合計 1.29 GB（4 包）、`base_map/at` 643 MB（>500 MB 規則，沒碰）。｜若要抽驗，由站主以有 S3 讀取權的帳號下載 `culture/th/2026-11-23.tar.gz`（7 MB）比對檔數；菲、越、中是否封存要站主說。｜要：菲、越、中等國的原始檔是否也封存（本機磁碟已 94%）。

- **SEC-9**｜部分完成｜(3) 通過：S3 `supabase-snapshots/realtime/2026-12-13／14／15/realtime.ship_last_seen.csv.gz` 每天都有（約台北 03:3x 上傳，約 7.9 MB）。(1) 查不到：`cron.job_run_details` 與 `analytics.session_events` 讀不到。(2) 照片上傳要實際傳一張，屬寫入，未做。｜請有權限的人查 `cron.job_run_details` 與 `analytics.session_events` 最舊日期（應 ≤90 天）；上傳測試由站主在 tree-report 傳一張 ≤5 MB 的 jpeg。｜不用。

- **ST-3**｜部分完成（用途已查明）｜`r2-mirror/` 是 2026-11-07 起 R2→S3 的一次性鏡像：S3 現有 2,000+ 個物件（清單被 2000 筆上限截斷），最後修改全是 2026-11-08；原因是 pulse-data `docs/storage-policy.md:117` 與 gis-agent-system `data-placement-s3-gap-audit-20261107.md:22` 說「R2 的 `comparison_statistics` 188 層與 R2 發布層，S3 原始包蓋不到，靠 R2→S3 鏡像」。寫入者是人工一次性流程，沒有常駐排程（與 ST-2 同一件事）。用量面：PROJECTS:70 記 12-08 已把 `warehouse-archive/` 舊版本保留 30→1 天，回看日改 12-23（待日報）。｜決定：保留這份 11-08 快照當一次性備份，或補一個定期同步；在 ST-2 一併處理。12-23 看日報用量。｜要：r2-mirror 要保留成一次性備份，還是補定期同步。

- **TERR-14**｜已查明大半：不是漏算，是來源筆數本身減少｜用本機 27 季原始 zip（`data/raw/real_estate/raw_zip`，只讀買賣 `_a.csv`）唯讀統計（依交易年）：原始 2023＝351,275、2024＝352,574、2025＝212,638（-40%）；依編號去重後 351,267／352,571／212,633（去重幾乎不影響）；加「交易標的含建物」後 257,760／255,540／137,196；再排特殊關係備註後 238,233／234,743／120,035（2024 約 -8%，2025 約 -12.5%）；單價>0 後 238,028／234,656／119,993。逐月原始筆數（民國 113～114 年）：113 年 1～7 月 24k～40k，113-08 起降到 26k、22k、20k…；114 年全年約 15.6k～22.1k（114-01 15,586、114-12 19,524），沒有任何單月斷崖或缺月。所以 2025 約只有 2024 的一半在「原始」那層就已發生，不是去重或特殊關係篩選造成；「含建物」篩選讓差距從 -40% 擴大到 -46%（土地、車位為主的成交比例升高）。內政部官方 2024／2025 買賣移轉棟數我沒有取到，無法判定是市場降溫還是申報落差。｜取內政部不動產資訊平台 2024、2025 買賣移轉棟數對照（約 20 分鐘）；鄉鎮檔案註記寫「原始成交筆數 2025 比 2024 少約四成，非計算造成」。｜不用。

- **TERR-2**｜仍未做｜`13_admin_cells.py:239` 仍以 `unit_type_src` 區分來源；沒有離島高程來源的接線，我也沒查 NLSC 離島 DEM 與 Copernicus 30 m 的授權與覆蓋。｜找來源後在 `13_admin_cells.py` 接上，或在 QA 明列無法補的原因。｜不用。

- **TRAIL-1**｜調查完成，方案可出｜S3 `trails/<dataset>/<date>` 每日凍結檔四種都有：`bus`（2026-08-05～12-16）、`bus_intercity`（同）、`ships`（2026-07-31～12-16）、`flights`（`.json.gz`，07-31～12-16），每個資料夾另有 `manifest.json`（ships 的 manifest 12-17 02:00 台北才更新）；`bus/2026-10-01.arrow` 仍缺。匯出程式 data-collectors `scripts/export_daily_trails.py`（`TRAILS_EXPORT_ENABLED` 預設 false，只能單一實例）。前端只有航班（`src/data/historicalFlightTrailsLoader.ts`，`VITE_FLIGHT_TRAILS_CDN_BASE`）改讀 CDN 每日檔；公車、船舶在 `src` 找不到讀 `trails/*.arrow` 的程式，仍走 RPC。R2 `site/` 與 pulse-staging／pulse-warehouse 沒有 `trails/`，公開讀取要先同步到 R2（寫 R2）。｜出方案給站主：S3 每日檔 → R2 `site/trails/` → 前端過去日期讀 CDN、只有今天打 RPC；先做公車（量最大）。｜要：同意把軌跡每日檔同步到 R2 並改前端。

- **TWL-15**｜部分完成｜(1) 完成：`fire_hydrants_national_v2.pmtiles`（15,928,423 bytes）已在 S3 `deploy-assets/geo/`（11-02）與 R2 `site/geo/`（11-05），正式站 HTTP 200；`layerManifest.ts:2030`、`overlayRegistry.ts:2507` 都已指向 v2，R2 上舊檔已不在。(2) 大致完成：pulse-data 已有 `registry/hydrants.yaml`、`important_wetland_zones.yaml`（且在 `_warehouse_baseline.yaml`）；G35／G36／G37 其餘條目沒逐筆核對。(3) 村里教育程度統計層：沒查到上線紀錄。(4) 跳過來源：未查。｜核對 G35～G37 的 registry 條目與 `used_by_pulse_layers`；(3) 確認 R2 `statistics/v1` 有無教育程度村里檔。｜不用。

- **TWL-22**｜仍未做｜pulse-data `registry/large_landslide_sites.yaml` 為 `status: draft`、`runner: manual`，沒有 warehouse 區塊；`layer-status.csv` 的 largeLandslideSites 是 `display_only`／`dataset_not_in_warehouse`。｜補 warehouse 區塊（語意註記：日期為影像區間、RI 單一時點、site 155 含堆積區、low_slope 17 處）→ 發包組裝（與 WH-NEXT 一起，需站主同意）。｜不用（組裝時間同 WH-NEXT）。

- **TWL-5**｜大部分未做｜CHANGELOG 只看到 G29 雨水下水道（`stormDrainage`）隨 v2.5x 上線與領土格「室內避難收容量」（#1337，屬領土格不是 G30 衍生層）；G32 涼適點／熱傷害、G30 戶籍人口÷避難容量鄉鎮層、G34 科技執法點位、G31 河段排放負荷：在 develop 的 CHANGELOG、`src`、pulse-data registry 都沒找到對應條目。｜三組各開一個 worktree（最多 3 個 worker），主 agent 接共用登記檔；先做 G34（點位，最單純）。｜要：三組的優先順序，以及是否本週動工。

- **Unrouted-platform-programs**｜部分完成｜BACKLOG 目前只有 `BL-25`（1 列）與 `MC-*`（3 列）有對應；`BL-6/8–23` 與 `CV-*` 在 BACKLOG 與非封存文件都找不到（grep 零命中）；`SAT-3/7/8A` 的 `docs/features/satellite-console-restyle/proposal.md` 存在；但 `docs/proposal/monitor-v2-plan.md` 已不在 develop（只剩 `docs/archive/2026-10-04/proposal/monitor-v2-night/*` 與 `monitor-v2-overnight-runbook.md`）。｜決定：宣告 `BL-6/8–23`、`CV-*`、`MO-4/7/8/12/14` 封存（指到 archive 路徑），backlog 此列關單。｜要：同意把這批舊編號宣告封存。

- **VIZ-6**｜仍未做（程式沒變）｜`src/map/statisticsDots.ts:4` 一點代表 N 仍是「本期全圖總量 ÷ 點數上限」（VIZ-29 要改成各期最大總量，未做）；`regionalStatisticsMap.ts:127,263` 的 `beforeCircles()` 在（VIZ-28），沒看到取最底層的改法；VIZ-27、VIZ-30、VIZ-31 沒有新紀錄。最近一次改動是 `5d2f34bad`（半徑隨縮放、毒品案件不提供點密度）。｜五個細項各自排；VIZ-29（N 不隨細項變）與 VIZ-28（層序）有明確驗收，先做；VIZ-31 需要真機。｜不用。

- **VPB-23**｜部分完成（待補清單已由 433 降到 130）｜`src/components/featureInfo/__tests__/sourceFooterPendingBaseline.json` 目前 `pending` 130 層（2026-11-24 最後修改）；共用面板與 4 層不可渲染的細項我沒逐一重驗，觀光三層是否已補沒查。｜把 130 層逐層歸類（自帶來源欄／要補），三個共用面板補來源句。｜不用。

- **WH-NEXT**｜仍卡住（沿用 12-14 暫緩重組）｜MCP `src/warehouse/datasetLabelOverrides.json:2` 仍有 `ds_agriculture_livestock_ranch` 的牧場覆寫（⑥ 尚未刪）；⑤ 地震事件包：沒查到重匯出紀錄；⑧ 重組前倉庫仍 1,821 筆。磁碟：資料磁碟區 822 GiB／94%、可用 58 GiB，大於組裝所需約 10 GB package-cache，但已逼近高水位。MCP 與 GIS 兩邊 package-cache 是硬連結（見 DISK-1）。｜維持暫緩；要重組前先處理 DISK-1，確認可用空間再同意組裝。｜要：何時重組（含 112 張新表、MC-7、TWL-22 一起帶）。

- **ZB-2**｜已完成可結案｜(2) S3 已有 `correctional_daily_snapshot/archives/2026-11-07.hicloud-vm.tar.gz`（11-22 上傳）與原 `2026-11-07.tar.gz`；(1) 之前已回報完成。｜backlog 關單。｜不用。

- **DEV-4**｜部分完成｜`~/.claude-migu/settings.json` 的 `enabledPlugins`：`zeabur@zeabur` 仍為 `true`（Zeabur 專案已全刪，可停用）；`document-skills@anthropic-agent-skills` 已是 `false`；`~/.claude-migu/skills`（25 項）已沒有 docx／pdf／pptx／xlsx 手動副本。開場注入量的前後數字沒再量。｜停用 zeabur plugin（改 settings，需站主同意，因為屬 Claude 設定）；再量一次開場注入量記入列。｜要：同意停用 zeabur plugin。

## 需要站主決定的事
1. **DISK-1**：兩處 package-cache 以哪個為唯一正本（推薦 `GIS/runtime/package-cache`，MCP 端改指向它）；資料磁碟區現在 94%、剩 58 GiB。
2. **DOC-AUDIT-1**：83 個超過 60 天的 feature 資料夾，哪些標 `historical`（我可以列出清單給你挑）。
3. **FB-041**：同意把 Protomaps 字型與 sprite 放進 R2 自託管。
4. **FB-058**：CMEMS 海溫與波浪授權確認後要不要做。
5. **FB-117／FB-143**：54 天航跡待審、25 艘待審船，誰來人工複核。
6. **HOST-1**：同意「維持不調 `mem_limit`、記錄接受理由」結案；另是否在主機的記憶體記錄腳本加 anon／events 欄（改主機檔）。
7. **GNEWS-8**：新舊查詢雜訊數口徑要統一，還是圖例寫明口徑。
8. **JP-1**：是否同意做一次實際的匿名 REST 寫入嘗試（預期被拒）。
9. **MC-7／WH-NEXT／TWL-22**：何時重組倉庫（一起帶 112 張新表、10 國行政界、大型崩塌入倉）。
10. **RAWARC-1**：菲、越、中等國的原始檔要不要也封存；抽驗要由你用有權限帳號下載一個小包。
11. **ST-3**：`r2-mirror` 保留為一次性備份，還是補定期同步。
12. **TRAIL-1**：同意把軌跡每日檔同步到 R2 並讓前端過去日期讀 CDN。
13. **TWL-5**：G32／G30／G34／G31 三組的優先順序與動工時間。
14. **Unrouted-platform-programs**：同意把 `BL-6/8–23`、`CV-*`、`MO-4/7/8/12/14` 宣告封存。
15. **DEV-4**：同意停用 zeabur plugin。
無須決定、可直接結案：BK-1、CL-5、CAC002-1、ZB-2（已完成）；TERR-14（寫結論後結案）；其餘照「下一步」做。
