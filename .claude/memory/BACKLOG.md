# Backlog

> **任務層正本（2026-11-08 起依主題群分段）。** 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)（專案層：上半部只放進行中／待拍板）；本檔是任務層，每列一個可關閉的 ID；[`STATUS.md`](./STATUS.md) 只放最近一次發版 checkpoint。`.gis-agent-system` 只放 ADR 與跨 repo 計畫書。
>
> 2026-11-08 單一入口整理：依健檢結果把有 PR／版號證據的完成項移到「已關閉」並附證據、重複項併入對方 ID（原文保留）、可能已過時或只差一次驗證的列經使用者 2026-11-08 勾選處理（關閉 21 項，其餘保留），所有列加 Tier 欄。舊稽核紀錄：[`docs/archive/2026-10-05/backlog-audit.md`](../../docs/archive/2026-10-05/backlog-audit.md)。

## 規則

- **不放完成列**：完成就移到檔尾「已關閉」並寫證據（PR 編號、版號、正式站讀回或使用者確認）；State 欄不得是 `done`／`idea`／`decision`。使用者待決寫成 `blocked`，blocker 寫「owner decision」。
- **一列一個主題群**：新列加進對應主題群；找不到合適的群才新增一群，並更新下方清單。同一件事只能有一列，重複的併入既有 ID。
- **主題群**（`FB-*`＝2026-11-09 從功能 backlog 搬入的列，原 ID 寫在 Item 內）：A 正式站目視包（VIS-PACK）、B Zeabur 收尾與金鑰輪換、C 資料保留／儲存／備份、D 資安與 DB 權限、E collector 與資料健康、F 站主資料與舊 RPC／舊路徑撤除、G 開發系統／CI／告警、H1 台灣圖層、H2 多國圖層、I Agent／MCP 分析、J 前端技術債與效能、K 產品舊決策、L 內容、M 文件與 repo 衛生、N 模擬實驗。
- **Tier（每列必填一個）**：
  - `底線:<資安|授權|資料正確|期限|花費|備份>`：不做會出事，優先於北極星。
  - `北極星:<效率|兼容|視覺|好用|AI|開發系統>`：北極星＝效率高、兼容性高、視覺化好、好用的 GIS 資料＋倉儲系統，AI 分析為核心。
  - `內容:<部落格|挑戰日|研究專題>`：部落格、#30DayMapChallenge、研究專題。
  - `待討論`：還不確定要不要做。
- **〔已併入 X〕**：與 X 同一題；原文保留在 X 下方供參考，進度只記在 X。
- **Priority**：`P0` 緊急發版／事故、`P1` 本期、`P2` 已排、`P3` 有空再做；有日期或上游閘門的事不因重要就升 P0。**State** 只能是 `ready`、`in_progress`、`blocked`、`waiting_external`、`conditional`、`verifying`（併入列為 `merged`）。本檔與 PROJECTS 的一致性由 `npm run check:entry-docs` 檢查（規則見 [memory README](README.md)「入口文件自動檢查」）。
- **本檔是唯一的待辦清單**（2026-11-09 起）：feature backlog 已封存（見檔尾 Feature backlog index）；細節可連到 feature 文件，但待辦列只開在這裡。

**重新稽核方法**：for each non-closed row, check git log + merged PRs (`gh pr list -R ianlkl11234s/<repo> --state merged --search <ID or keyword>` over mini-taiwan-pulse / taipei-gis-analytics / gis-platform / gis-data-collectors / mini-pulse-gis-mcp) + current code on `origin/develop`, plus bounded read-only production SQL (LIMIT, outside 10:00–20:00) or public HTTP probes where the acceptance is runtime. Repo, branch, worktree and asset counts come from re-running `.gis-agent-system/scripts/gen_repo_hygiene.py`.

## 這輪先做什麼（2026-12-22 盤點）

> 排序與驗收看 [PROJECTS「收尾計畫」](../../docs/PROJECTS.md)；本節只補計畫外的索引，進度記在各列。取代 2026-11-30 的停滯清單，該清單多數項目已關閉或移走。

- **要站主本人處理**：VIS-PACK-OWNER（登入目視 11 項）、SEC-14（輪換憑證）、EU-VIS-1、GLOBE-6、TERR-9（各一個決定）、ZB-1（確認末期帳單）。
- **半小時內能關**：SEC-9（三項唯讀查詢）、SEC-7（兩種來源 IP 實測）、JP-1（有界寫入嘗試，確認被拒）、FB-139（程式已改，只剩 analytics `docs/handoff/urban-zoning.md` 一行仍寫要加 `--insecure`）、SEO-4（貼連結看預覽）。
- **程式好了，只差看畫面**：TERR-11、FWY-1、FWY-5、KRW-6、GLOBE-3、GLOBE-4、GLOBE-5、GFW-1、COL-MICRO-1、CAT-1、DCAT-2，併入 VIS-PACK-1 第一批一起看。
- **留意**：HiCloud VM 可用記憶體三天內 272→243→229 MB，已低於 250 MB 門檻；在查清前不要再往上搬收集器。

## A. 正式站目視包 VIS-PACK

正式站目視集中在這一群，由 Claude 之後用瀏覽器一次截圖（先 All Off 再逐層開）。原 ID 保留；VP-* 是 2026-11-08 從 PROJECTS 各列「正式站待驗收」收進來的新 ID。需要站主帳號或本人操作的標 blocked。

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| EU-VIS-1 | 北極星:視覺 | P3 | verifying | 歐洲新國家兩處目視：瑞士「山區災害」三層疊加很滿（截圖 `~/Desktop/Pulse圖片/2026-12-01_switzerland落地/07_*`）、荷蘭地震層約一半是 KNMI 目錄收的德國／比利時事件。 | **2026-12-17 opus-r8**：mini #1533：瑞士危險提示維持 0.45（截圖比較後還原）、荷蘭地震圖例補邊境說明。owner decision：瑞士要不要再降透明度；荷蘭圖例要不要補「含德國與比利時邊境事件」。First action：站主看截圖回覆後在 ch／nl 國家包改 spec。 | 站主目視確認或改完上線。 |
| VP-12 | 北極星:AI | P2 | ready | **2026-12-01**：本機已驗 framingCheck 回傳（safeCoverage、legendCount 等）並隨 v2.51.0／MCP #128、#133（framing 預設 auto）上線；正式站分頁實測待做（DDC7 半夜連線中斷）。 Agent 實機驗 framingCheck（#881，v2.27.0）：問一題面狀結果（例：臺北各區房價），確認回傳含 framingCheck、覆蓋率 <0.15 時會重框且最多 2 輪。 | 需 pulse-research MCP 連正式站地圖分頁。<br>**2026-11-09 封存項併入**（原檔 [agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）：fresh session 驗 origin→scope→multi-result→clear／revoke | 一次實機紀錄。 |
| FB-001 | 底線:資安 | P2 | ready | 〔allen-coral-atlas〕用非站主真人帳號在瀏覽器驗證被拒（尚無測試帳號） | 原檔：[allen-coral-atlas](../../docs/archive/2026-11-09/features/allen-coral-atlas/backlog.md)。依據：檔內未勾；BACKLOG 無對應列（VP-11 是會員登入多裝置，非同題）；需另一個帳號，可能 blocked | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| VIS-PACK-1 | 北極星:視覺 | P2 | ready | 正式站目視包（worker 可跑）：42 項只差正式站目視的驗收，已收成一份清單，不再各自一列。 | First action：照 [清單](../../docs/audit/vis-pack/2026-11-30.md) 用 agent-browser 開正式站（`lang=zh-TW`、先 All Off）逐項截圖；截圖存 `~/Desktop/Pulse圖片/<日期>_目視包/`；通過的項目寫進「已關閉」，不通過的另開列。 | 清單內每項有截圖與通過／不通過結論。 |
| VIS-PACK-OWNER | 北極星:視覺 | P2 | blocked | 正式站目視包（要站主登入）：11 項要站主帳號或本人操作才能驗，已收成一份「一次坐下來看完」清單。 | Blocked：站主登入。清單見 [站主登入目視清單](../../docs/audit/vis-pack/2026-11-30.md)。 | 清單內每項有站主確認或截圖。 |

## B. Zeabur 收尾與金鑰輪換

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| ZB-1 | 底線:花費 | P1 | ready | Zeabur 搬遷收尾：停舊服務並清掉殘留依賴（Zeabur 2026-12-31 全停，以 12/1 前停完為準）。 | **2026-12-22**：nginx.conf 已由 #1556 移除，只剩末期帳單確認。 **2026-12-17**：mini #1556 已合（nginx.conf、根 .dockerignore、nginx 測試退役；安全標頭／快取斷言改由 worker.test.mjs 保護）。剩 Zeabur 末期帳單確認。 **2026-12-17 站主**：已轉移，請改 nginx.conf → mini #1556 退役 nginx.conf、根 .dockerignore 與 nginx 測試，安全標頭／快取斷言改由 worker.test.mjs 保護（CI 綠，待合）。 **2026-12-17 opus-r8**：新發現：nginx.conf:98,120 仍寫死 research-gateway.zeabur.internal:8080；Zeabur 末期帳單待站主。**2026-11-09 進度**：13 個靜態站逐一驗證新網址 200 後已刪；刪除不搬的服務（mini-tw-pulse-api、osrm、mini-tw-story 舊版、uk-trip、openAB 4 個，openAB 規格備份在 `~/.config/pulse-backups/zeabur-openab-20261109/`）與 11 個空專案也已刪。只剩 `mini-tw-pulse`（主站、gateway）與 `data-collectors-gomn`（collector、valhalla）兩個專案留作回滾，約 11-14 刪；uk-trip.itsmigu.com DNS 仍指向 Zeabur（見 ZB-7）。以下為 11-08 原文（已刪的項目不再適用）： 2026-11-08 使用者確認 collector 已搬到 pulse-host（gis-data-collectors #170／#171 11-07 合併、#175–#180 新主機調整；correctional 依 #174 移到 HiCloud VM，上游 today.xml 自 05-15 停更故 `265864d` 暫停）。剩：(1) 依序停 Zeabur 服務——11 個靜態站、主站與 gateway（目前留作回滾，定停用日）、collector 新主機穩定一週後停舊 collector、最後停專用主機續約；(2) SEC-6 換金鑰；(3) flight-arc-sharing 要不要給 itsmigu.com 網址（待使用者）；(4) 寫死的 zeabur.app 網址（2026-11-08 盤點：mini 作品連結已改 #905；plan-art 作品連結 PR flight-arc-graph #24 待合併（合併會部署 Flight Arc）；plan-art `scripts/fuse-collector-data.ts` 的 `COLLECTORS_API_BASE` 預設值待決定 collector 對外網址；OSRM 4 處——collectors `scripts/compute_waste_inferred_segments.py`、analytics `grid_accessibility.py` 預設值、`yunlin_poc.py` 2 處——待標停用或改 Valhalla；mini nginx.conf 回滾設定在停 Zeabur 時連同 Dockerfile／entrypoint.sh／deployContract 測試整批退役）；(5) `HC_PING_URL` 死人開關、備份 age 加密；(6) 1Password 重跑 `op-import.py`；(7) 主站 Worker routes 寫進 wrangler.jsonc、觀察 Worker 請求量（Free 每日 10 萬）；(8) NEWS-1 改在新主機（Linode 東京 IP）驗自由時報 RSS，CelesTrak 已擋該 IP。正本 `.gis-agent-system/projects/2026-10-zeabur-migration/README.md` §0（該檔 11-08 仍寫 collector 未搬，待同步）。Owner: 使用者（停服務、金鑰）／主 agent（清網址）. **2026-11-08 交接：約 11-14** Zeabur 26 個已暫停服務觀察滿一週，經使用者同意後刪除（變數備份在 1Password vault「Zeabur 已停服務備份」）；HiCloud VM 與 collector 的小遺留拆到 ZB-2、ZB-3。 **健檢 2026-11-08**：列內『README 仍寫 collector 未搬』『PR #24 待合併』兩句已過時；建議拆成 ZB-1a 刪服務(~11-14)/1b 寫死網址/1c 監控；證據：zeabur README 11-08 已更新 collector 已搬；flight-arc-graph #24 已 MERGED 11-08。 **2026-11-08 健檢拆分**：DNS 改 Worker custom domain 拆成 ZB-4（~11-14），停止續約拆成 ZB-5（12/1），殘留設定根治拆成 ZB-6。 **2026-11-09 晚**：剩兩個回滾專案約 **11-14** 刪，須使用者同意後才動；**12/1** 前使用者取消 Zeabur 續約見 ZB-5。<br>**2026-11-09 封存項併入**（原檔 [news](../../docs/archive/2026-11-09/features/news/backlog.md)）：NEWS-1 自由時報 RSS 是否仍被雲端 IP 403 **2026-11-13**：使用者回報已刪除最後兩個 Zeabur 專案（mini-tw-pulse、data-collectors-gomn）；主 agent 未另外查證。本列剩餘項若都完成即可關，接著 ZB-5 停約（12/1 前）。 **2026-11-23 過期查證**：`zeabur project list` 確認 Zeabur 帳號專案數 0；仍有一台專用主機 agent_test（見 ZB-5）。12-16 Mini 程式與部署檔查無 zeabur.app；11-30 站主已取消續約，剩末期帳單是否停扣待確認。 | Zeabur 專案無運行中服務、帳單停止；repo 內無 zeabur.app 依賴。 |
| SEC-6 | 底線:資安 | P2 | conditional | 決定 data-collectors 服務的其他秘密要不要輪換（2026-10-17 資安稽核後續）。 | 〔站主 2026-11-30：先不動，期限取消〕 2026-10-17 使用者決定先不處理（也未開額外存取紀錄）。已處理：外洩的 API key 已換、相關漏洞已修。脈絡、影響範圍、甲／乙／丙選項與代價只記在私有 repo（本 repo 公開，不寫細節）：gis-platform `docs/research/2026-10-17-security-audit.md` §回家要處理 1。Trigger: 發現異常存取或資料異動、或要做其他金鑰維護時順便做（也與 Zeabur 搬遷一起評估）。2026-10-27 起另有一組 DB 直連憑證列為必換（只曾出現在本機對話紀錄，未進任何 repo），排在 Zeabur 搬遷時一起換。**2026-11-08：觸發成立**——collector 已搬完，Zeabur 搬遷收尾要一起換（範圍見 `.gis-agent-system/projects/2026-10-zeabur-migration/README.md` §0 第 4 項／§6；coral-private S3、valhalla R2 仍沿用舊值）。原時機（已取消）：新主機 collector 穩定後、停 Zeabur 服務前。Owner: 使用者. First action: 讀私有稽核報告該節，選甲／乙／丙。 **以下為 2026-11-08 舊計畫，12/3 期限已取消**（Zeabur 專用主機到期日）；coral-private 的 S3 金鑰與 valhalla 的 R2 金鑰仍是舊值，一併換（HANDOFF-20261108 §5）。 **健檢 2026-11-08**：有期限；與 G016 合併；證據：HANDOFF §5。 **2026-11-08 健檢擴大**：範圍改為 22 把換、9 項刪／撤銷，原期限 12/3 已取消；Claude 前置 C1–C8（拿掉寫死連線字串、移除文件裡的舊金鑰、多 env 檔換值小腳本等）。計畫書：`.gis-agent-system/projects/2026-10-zeabur-migration/SEC-6-rotation-plan.md`（已放入 healthcheck-20261108/）。G016 可同批處理。 〔併入 G016：停用舊 AWS 金鑰要 AWS 管理員，可與 SEC-6 一起做〕 | 使用者選定選項並執行完畢，或明確結案。 |
| ZB-7 | 底線:花費 | P3 | blocked | uk-trip.itsmigu.com 的 DNS 仍指向 Zeabur（服務已刪，回 525）。 | 〔站主 2026-11-30：先不動〕 Blocked（owner decision）：刪記錄，或改指新站。 **2026-11-09**：要使用者在 Cloudflare 後台手動刪該 DNS 記錄（Owner：使用者）。 | DNS 記錄已刪或指向有效站。 |

## C. 資料保留、儲存與備份

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| ST-2 | 底線:備份 | P1 | in_progress | R2 獨有資料補回 S3，並在產生流程尾端持續上傳 S3（ADR-0026：S3 是所有資料的永久正本）。 | 只在 R2 的資料：warehouse packages 約 6 GB、pulse-staging `_detect` 約 1.09 GB、`sim/v1`（[健檢報告（2026-11-08）](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/) `architecture.md` 第 6 項）。補傳進行中。 | 各前綴 S3 有對應副本；產生腳本尾端有上傳 S3 步驟。 |
| ST-3 | 底線:花費 | P3 | ready | 日報「S3 136 GB、週增 +101%」的解讀與 `r2-mirror` 用途。 | 2026-11-16 唯讀調查：用量含舊版本；主要是 `warehouse-archive` 約 56.8 GiB、`r2-mirror` 約 8 GiB（**用途未查**）。12-08 已調整保留與清理，先重查同範圍總量（PROJECTS「有期限的事」12-10 回看）。First action：查 `r2-mirror` 由誰寫入、是否和 ST-2 重複。 | `r2-mirror` 用途寫明並決定去留；12-10 用量回到預期或查明原因。 |
| ST-AUDIT-1 | 底線:花費 | P3 | ready | S3 `deploy-assets/` 約 8.3 GB 同名同大小物件（22,838 組），`climate/frames/` 920 MB 無保留期限。來源：docs/audit/weekly/2026-W51-vm2.md。 | First action：唯讀列出重複物件的引用狀況與 frames 產生端；刪除或加 lifecycle 前要站主同意。 | 有引用核對結果與保留期限決定。 |
| WA-3 | 底線:期限 | P2 | ready | Give the large `live` time-series tables an explicit retention policy. | 2026-09-01 audit (mig 385/387/388) + gis-platform #113 (mig 412) registered the residual tables; as of 2026-10-05 `check_retention_coverage()` returns only `news_events` and `yt_live_history` ("archive/retention decision pending; deletion blocked"). Blocker: owner decision on archive verification + retention window for those two. `freeway_sections_current` is unregistered but not currently flagged. **2026-11-08 擴充（使用者同意「全做」，此部分不再 blocked）**：保留期限超過 6 個月或永久的表約 21 張、另有 22 張小表沒有期限；intel `global_event` 在 S3 沒有備份且有防刪 trigger。First action：先用 `export_table_to_s3.py` 全部匯出到 S3，再設期限；地震、颱風等事件史要先在 R2 留事件檔再縮短保留（否則回放消失）；重 DB 工作排 20:00 後；盤點報告已消失，需要清單時重跑唯讀盤點（摘要在 `.gis-agent-system/projects/2026-10-zeabur-migration/HANDOFF-20261108.md` §3）。Owner: 主 agent（匯出、migration 草稿）／使用者（套 migration 拍板）。 **健檢 2026-11-08**：主題群 C 的主項；證據：HANDOFF §3；mig 505–510 已套。 **2026-11-09 第 2 批完成**：gis-platform #228、#229、mig 540–543，ADR-0026 小表例外（gis-agent-system #57）。剩：`public_health_weekly` 二選一；launches 收集器要先改才能回補 5 年；intel 三表每月匯出（2027-03 前，另一 worker 進行中，見 WA-13）；shakemap 改 R2 事件檔；**11-10** 確認首次清理刪除量＋大表 vacuum；analytics `05_load_to_supabase.py`／`14_import_to_supabase.py` 仍寫入已刪的 drone／pollution 表要改；gis-platform `docs/data-safety-inventory.md` L170–173 動物 400→180 要改；`flood_hazard_zones`／`storm_drainage`／fire 兩表併入 WA-14。<br>**2026-11-09 封存項併入**（原檔 [road-congestion](../../docs/archive/2026-11-09/features/road-congestion/backlog.md)）：RC-4 每日 refresh 掃描量成長後分段 **2026-11-12 清理首跑驗證（原 ZB-V1 第 1 項、CHK-1110 第 4 項）**：mig 506／507／509 三支測試通過；13 支清理排程自 11-08 清晨起 5 晚、0 失敗。11 張表最舊資料都在期限內（多 1 天屬每日清理的正常落差）。`iot_wra_measurements` 還有約 307 萬列超過 30 天（集中在 09-01～10-13），每晚上限 200 萬列，預計 11-14 前後追平；另有約 540 列是站點回報的舊時間（2020 年起），同一個清理會刪。`check_retention_coverage()` 現在報 `intel.election_events`、`intel.election_event_updates` 未登記（選舉活動表；補登記要 migration，須使用者拍板，可與 OWD-4 選後轉檔一起做）。autovacuum 已處理 iot_wra（11-11 04:46，死列 12%），不需手動 vacuum；`analytics.marine_observation_hourly` 死列 11.5%、尚未觸發 autovacuum，先觀察。 **2026-11-30 週巡檢附註**：B2 有 57 張大表以字面比對找不到 cleanup，建議改對 `metadata.retention_policies` 複核（來源：docs/audit/weekly/2026-W49.md，🟡7）。 〔併入 WA-12：已併入 WA-3 的 climate/frames 保留政策〕 | `check_retention_coverage()` returns only intentional rows (owner-decided retention or keep-forever for news_events / yt_live_history). [proposal](../../docs/features/data-lifecycle-lean/retention-2026-09-01.md) |
| VW-EXP-1 | 底線:期限 | P3 | conditional | vessel_watch_positions 11 月以後的資料再匯出 S3。 | Trigger：2027-05 前（180 天保留會開始刪 2026-11 的資料）。Owner: 主 agent。First action：2027-04 用 `export_table_to_s3.py` 匯出 2026-11-01 起的資料，比對列數。 | S3 有完整月檔且列數與 DB 一致。 |
| DB-1 | 底線:資料正確 | P3 | in_progress | 晚上 8 點後用唯讀 psql 補查各表大小與 `cron.job` 清單。 | **2026-12-17 opus-r8**：表大小基準存 docs/audit/db-baseline-20261217.md（39 GB；iot_wra_measurements 3.8 GB 最大）；cron 清單 cloud_agent_ro 無權限，需站主帳號或彙總函式。健檢時避開餐期沒查；補上後更新保留期限第 2 群（WA-3）與 DIO 系列的基準。SQL 一律 LIMIT／有界聚合。 | 表大小與 cron 清單存檔並連到 WA-3。 |
| WA-13 | 底線:備份 | P2 | in_progress | intel 三表（含 `global_event`）每月匯出 S3，2027-03 前要有排程。 | 另一個 worker 2026-11-09 進行中；細節以該 PR 為準。 | 每月自動匯出到 S3、筆數核對通過。 |
| BKP-1 | 底線:備份 | P2 | blocked | Supabase「還原到新專案」演練。 | 〔站主 2026-11-30：改期延到 2027-01（PROJECTS「有期限的事」已加列）〕 11-06 決定要做、11-08 健檢「未見完成紀錄」，之前不在任何清單。**會產生費用，要使用者在 Supabase 後台操作**（Restore to new project）。Blocker：owner decision（排時間）。之後 Claude 唯讀核對表數與抽樣筆數，用完刪掉新專案。 | 演練紀錄：花多久、還原到哪個時間點、哪些東西沒還原。 |
| BKP-2 | 底線:備份 | P3 | ready | pulse-host 依文件在新機器從零重建演練。 | **2026-12-17 站主：延後**（Zeabur 收尾之後再排）。 runbook 在 `.gis-agent-system` `projects/2026-10-zeabur-migration/host/README.md` §3，未演練。用一台臨時 Linode 照文件跑到 compose 起得來（不接正式流量），記錄缺漏後刪機。 | 照文件可重建；缺的步驟補回 runbook。 |
| BKP-3 | 底線:備份 | P2 | ready | `auth.users` 納入 S3 備份。 | **2026-12-17 opus-r8**：查證：auth.users／identities 每日備份，S3 11-09～12-16 共 74 檔；只缺一次還原抽查紀錄。健檢：`auth.users`（會員帳號）、intel、tourism schema 不在 S3 備份範圍。First action：確認 data-collectors `backup_manifest.yaml` 與 `tasks/backup_supabase.py` 的範圍，加 `auth.users`（注意個資：只進私有 bucket）。intel／tourism 一併判斷。 | 每日備份含 `auth.users`，並有一次還原抽查。 |
| SRCT-1 | 底線:花費 | P2 | ready | 偵測快照（R2 pulse-staging `_detect/snapshots/`）不可無限期保留：改成只長期保存「變更紀錄」（新增、消失、屬性變更，ADR-0024 §3），原檔只暫留到算完差異。 | **2026-12-17 站主選 A（只在 Mac 手動跑，VM 不擴權限）並要求記錄**：查證快照目前無程式讀取，偵測只比對狀態檔指紋；changes 只有雜湊與時間，取代不了舊原檔，所以舊版深層封存不刪。pulse-data #241 已合（scripts/detect_snapshot_retention.py，每來源留 2 版）；pulse-secret-run 新增 detect-snapshot-archive（備份 pulse-secret-run.bak-20261217）。12-17 17:25 首次執行：雲端 301 檔 0.301 GB＋VM 93 檔 0.238 GB 搬 S3 `detect-archive/pulse-staging/`（DEEP_ARCHIVE，索引 `_index/20261217T092501Z.jsonl` 394 筆），R2 刪 394 物件（S3 皆已驗證）；changes 17 檔複製到 S3。淨省每月約 0.007 美元，重點是用量不再無限成長。每季手動跑一次，見 PROJECTS 有期限的事。 **2026-12-17 opus-r8**：12-17 量測：snapshots 2.42 GB（1,649 檔）＋VM 0.37 GB，平均 +0.2 GB／週，R2 費用約 0.04 美元／月；changes 才 2.2 MB。方案：changes 永久、R2 每來源留 2 版、更舊的每月搬 S3 DEEP_ARCHIVE 後刪 R2（刪除＋寫 S3 待站主拍板）。站主 2026-11-19 決定：「理論上不能讓他沒有期限，應該要能紀錄像是新增與消失的部分的資料就好了」。現況：每週偵測到內容變動就以 sha256 存一份上游原檔（單檔 ≤50MB、每份資料 ≤8 檔），沒有期限；`_detect` 11-08 約 1.09 GB（ST-2）。11-18 修好下載後成功率約 95%，累積會變快。First action：量 `snapshots/` 目前大小與每週增量；設計保留規則（建議：每個來源只留最新一版原檔供下次比對，差異紀錄永久存 R2＋S3），並和 ST-2 對齊（快照是中間檔，不必補進 S3 正本）。依賴步驟 4 試點與 D 變更紀錄；計畫 `.gis-agent-system/projects/2026-11-18-source-tracking-phase2/PLAN.md`。 | 快照有期限或清理規則且自動執行；新增／消失／屬性變更的差異紀錄長期保存並可查；`_detect` 用量不再無限成長。 |
| SRCT-2 | 底線:資料正確 | P2 | ready | 更新某份資料後，要在 VM 登記「已同步」，清單才不會一直列「需要更新」；目前沒有程式自動登記。 | 現況：手動在 VM `/opt/pulse-detect/app` 跑 `scripts/detect_baseline.py mark-synced <key> --note "…" --execute`（要載入 VM 環境檔，secret-guard 會擋 → 給站主一行 `! ssh`），避開週一 03:00–05:00。First action：步驟 4 試點 pipeline 發布成功後自動呼叫 mark-synced（pulse-data）。 | 試點資料發布後自動登記，清單不需人工就回到「已是最新」。 |
| SRCT-3 | 底線:期限 | P3 | conditional | `metadata.collector_run_daily`（gp mig 558）保留期：站主 2026-11-19 選 A＝每年匯出 S3、DB 只留約 400 天。 | not_before 2027-05-01（約 6–8MB/年，8–10 個月後超過 5MB 小表上限）；owner Claude；First action：寫匯出 S3＋清理排程（gis-platform migration＋collectors task），登記 retention_policies。 | 每年匯出到 S3 並可讀回；DB 只留約 400 天。 |
| SRCT-4 | 底線:資料正確 | P2 | in_progress | 收集器「沒有新資料」要能在更新清單看出來：補上游時間欄、清單不再把沒新資料的 collector 算「已是最新」。 | **2026-12-17 opus-r8**：清單端 pulse-data #238（「上游沒新資料」另列）；逐支補 upstream 時間欄未做。已有第一批 5 支（weather、freeway_vd、water_reservoir、npa_traffic_accident_a1、wra_drought_alert，collectors #210）。約 80 張表時間欄是收集時間，要逐支補 upstream 時間；pulse-data `scripts/update_list.py` 小改：子狀態為「N 天沒新資料」時不列「已是最新」。部署後第一輪一律 ok_unknown 是預期。 | 停更的上游在週報顯示「N 天沒新資料」，不再算已是最新。 |

## D. 資安與 DB 權限

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| D3 | 底線:資安 | P1 | blocked | Reduce anonymous PostgREST surface to the intended schemas. | First confirm no other gis-platform consumer relies on direct REST access to the schemas being removed (2026-10-05 still exposed reference, spatial, metadata, opendata, fire, maritime, rail, safety, demographics, intel; merged with former AR-41 on 2026-10-16). Include mini-taiwan-info, terrain-art, weather_change and tree-report in the consumer scan. **健檢 2026-11-08**：需掃 consumer；證據：10-05 仍曝露 10 schema。 | `public`/`graphql_public` only, regression checks for shared consumers, and reversible dashboard evidence. [Launch hardening](../../docs/launch/08_POST_LAUNCH_HARDENING.md) |
| SEC-7 | 底線:資安 | P2 | verifying | research-gateway 限流改用真實來源 IP、先驗 token 再扣額度（gis-platform #170）。 | **2026-12-22**：gis-platform #170 早已合併，下文「合併 #170」作廢；只剩兩種來源 IP 實測。 前提 mini #614（nginx real_ip）已隨 v2.9.0 上線。剩（2026-11-08 改寫：gateway 已於 11-06 搬到 pulse-host，經 Cloudflare Tunnel）：查清新主機上 gateway 前面的轉發來源（Tunnel／nginx）→ 在 pulse-host compose 設 `PULSE_RESEARCH_TRUSTED_PROXY_IPS` → 合併 gis-platform #170 並部署。舊的 Zeabur 轉發網段已不適用。 **健檢 2026-11-08**：文件寫「合併 #170」已過時；只剩 pulse-host 設 PULSE_RESEARCH_TRUSTED_PROXY_IPS 並驗證；證據：gp #170 已 MERGED 2026-10-17（b743e83）。 **2026-11-09**：pulse-host 已設定（主 agent 回報）；剩兩種網路來源實測（不同 IP 各自計額、無效 token 不扣額）。 | 不同來源 IP 各自計算額度；無效 token 不扣額度。 |
| SEC-5 | 底線:資安 | P3 | ready | 公開 RPC 在上限內仍可重複拖慢 DB（例：`get_waste_trails` 上限 180 分一次約 8 s，前端只用 60 分約 1 s）。 | 二選一：上限再收緊（垃圾車 180→120 分）或在上層加限流（PostgREST／Cloudflare）。稽核報告見 473 檔頭與 PR gis-platform #174。 **2026-11-09**：pgss 11-09 15:27 重置；**~11-12～14** 取乾淨慢查詢清單 → 先優化 >1s 的，再把 statement timeout 收到 10–15s；公車／船舶軌跡維持 60s 例外（軌跡另見 TRAIL-1）。 **2026-11-12 慢查詢清單（pgss 自 11-09 15:27 起約 78 小時，其間未再重置；被逾時取消的呼叫不會計入，數字是下限）**：anon／authenticated 最慢超過 1 秒的 RPC 共 12 支。平均超過 1 秒：`get_ship_trails` 2.16 s（最慢 7.5 s，21 次）、`get_youbike_h3_snapshots` 2.03 s（7.5 s，15 次）、`get_bus_trails` 1.59 s（5.7 s，34 次）、`get_internet_health_timeseries` 1.21 s（2.1 s，48 次）、`get_groundwater_latest` 1.21 s（1.7 s，7 次）。平均未滿 1 秒但最慢超過：`get_road_events_day`（0.96／6.2 s）、`get_bus_intercity_trails`（0.75／4.6 s）、`get_rain_gauge_day`（0.94／1.5 s，97 次）、`typhoon_agency_forecasts` 直接查表（1.8 s）、`fire_list_incidents`（1.5 s）、`satellite_classified` 直接查表（1.4 s，105 次）、`get_flight_trails`（1.3 s）。`get_waste_trails` 這段期間沒有超過 1 秒的紀錄。現行逾時：anon 3 s、authenticated 8 s；函式自帶上限（`pg_proc.proconfig`）：`get_ship_trails`、`get_bus_trails`、`get_bus_intercity_trails`、`get_youbike_h3_snapshots` 60 s，`get_road_events_day`、`get_waste_trails` 30 s。**排程類（postgres 角色，不在 SEC-5 範圍，供 TRAIL-1／SBE-5 參考）**：每 30 分的 `refresh_ship_trails_daily_incremental` 平均 4.45 s（最慢 57.8 s）、`refresh_road_congestion_daily_incremental` 2.2 s、`refresh_waste_trails_daily` 3.4 s、`refresh_bus_trails_daily_incremental` 3.3 s、`refresh_satellite_maneuvers_incremental` 3.2 s（最慢 37.7 s）；每日全量 `refresh_bus_trails_daily` 62 s、`refresh_youbike_h3_daily` 30 s、`refresh_satellite_maneuvers_full` 21 s、`refresh_ship_trails_daily` 21 s；`health_snapshot` 每次 11.4 s（每天一次，符合 R4 的例外）。**下一步（改 migration 與逾時，須使用者拍板）**：軌跡三支併入 TRAIL-1；其餘先做 `get_youbike_h3_snapshots`、`get_internet_health_timeseries`、`get_groundwater_latest`、`get_road_events_day`；逾時收到 10–15 s 等上面優化後再做。 **2026-11-13 第一輪優化上線**（使用者 11-12 要求不改變呈現、有差異先討論；11-13 同意套用）：gis-platform #241（main `330b47c3`）mig 552 `get_groundwater_latest`（每口井沿索引取最新一筆；熱快取約 500 ms→53–88 ms）、mig 553 `get_youbike_h3_snapshots`（補最後一格改跳掃城市清單＋函式內 `enable_nestloop=off`；過去日期 r7 冷快取 737–912 ms→276 ms），07:33 套用正式 DB，兩支 `.test.psql` 通過；套用前後指紋比對：YouBike 4 組（11-09／11-11／11-12 r7、11-11 r8）列數、順序、格子內容完全相同，地下水 765 列相同。已知差異兩點（使用者已知）：YouBike 過去日期補算列的格子陣列元素順序不同、內容相同；地下水 24 小時前有兩筆等距讀數時取哪筆新舊版都未定義。回滾：gis-platform `scripts/rollback_552_*.sql`、`rollback_553_*.sql`。**沒改**：`get_internet_health_timeseries`（熱 100–160 ms，冷 1.3 s 是資料散頁）、`get_road_events_day`（熱 130 ms）。再快要新增表（網路健康窄表、路況逐日結果、地下水每站最新值），主 agent 建議先不做、等下一輪 pgss 再看；YouBike r8／r9 要改輸出形狀，不做。逾時收到 10–15 s 尚未做。 **2026-11-13 正式站複驗（v2.36.2，匿名瀏覽器）**：「YouBike 有車率」今天與 11-12 都畫得出來、拖時間軸格子會變、RPC 都回 200（瀏覽器端含下載：今天 621–761 ms、11-12 4.45 MB 956–1,292 ms）；「水井點位」765 口井、popup 正常，RPC 首次 1,335 ms、之後 361–523 ms。 **2026-11-23 過期查證**：未能查證（沒有安全的唯讀 DB 通道）。pgss 自 11-09 累計混了 mig 552／553 前後，建議放棄比對，改用 `/check-rpc` 對 `get_groundwater_latest`、`get_youbike_h3_snapshots` 各跑一次 EXPLAIN ANALYZE，判斷冷快取 < 300ms。 | 單次最大範圍查詢 < 3 s，或同 IP 頻率受限。 |
| OG-4 | 北極星:好用 | P2 | ready | 私人 Range API（coral-private sidecar：jpWater、土壤液化、BSS、橋梁韌性、公車擁擠、allenCoralAtlas）改讀 `profiles.tier`，不再寫死 `OWNER_ID`。 | Trigger 已成立（2026-11-06 主站搬離 Zeabur，`/api` 經 Tunnel 到 pulse-host 的 sidecar）。現況：後台把這些層改成非 owner 只會解開介面、資料仍拿不到。Owner: 主 agent。First action: 搬遷方案定案後，在新 sidecar 以 Supabase JWT 查 tier，與 `public.gated_layers.required_tier` 對照。 **健檢 2026-11-08**：與 OWD-4 同一個 sidecar，排一起。 | 後台改 tier 後，對應帳號能讀到資料；未登入仍 401。 |
| JP-1 | 底線:資安 | P2 | ready | Verify the Japan religion view hardening through the real PostgREST write path. | Migration 374 readback proves SELECT-only grants, `security_invoker=true` and anon reads; perform bounded anon/authenticated REST write attempts without modifying valid rows. **健檢 2026-11-08**：一次唯讀驗證即可關；證據：mig 374。 | Reads remain 200 and INSERT/UPDATE/DELETE attempts are rejected by PostgREST; evidence records status/error without logging secrets. |
| SEC-9 | 底線:資安 | P3 | verifying | 確認 2026-10-17 資安 migration 沒有擋到正常功能。 | (1) `log_session_events` 90 天清理 cron（mig 472）首次執行在 2026-10-18 06:50 台北，查 `cron.job_run_details` 成功、刪約 9,600 筆；(2) tree-report 照片上傳（mig 470 限 5 MB、jpeg／png／webp）實際傳一張；(3) `ship_last_seen` 改 full_table 後，03:30 台北的備份有產出。 **健檢 2026-11-08**：一次唯讀查詢可關；證據：3 項待查。 | 三項都確認正常。正本：gis-platform `docs/research/2026-10-17-security-audit.md`。 |
| SEC-14 | 底線:資安 | P1 | blocked | 私有 repo 有一處寫死的資料庫憑證，待站主輪換；細節見站主本機掃描報告。來源：docs/audit/weekly/2026-W49.md（R3） | 〔2026-11-30 站主決定：先記著、之後再換；程式端已改成缺連線設定就報錯，不再內建預設值〕Blocked：等站主排時間輪換（可與 SEC-6／SEC-13 一起換）；要同步更新的位置見站主本機掃描報告。 | 憑證已輪換或站主決定不換；程式不再寫死憑證。 |
| FB-139 | 底線:資安 | P2 | verifying | 〔urban-zoning〕UZ-2 新北官方站 TLS 憑證，排程不再用 --insecure | **2026-12-17 opus-r8**：analytics #628（拿掉 --insecure，以驗證模式下載成功）。原檔：[urban-zoning](../../docs/archive/2026-11-09/features/urban-zoning/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-170 | 底線:授權 | P2 | ready | 〔agent-research-workbench〕Google geocoder quota／成本 ledger／circuit breaker 與條款 review（P0-D、地址 fallback 共 4 項） | 原檔：[agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)。依據：MCP 規則仍要求逐次 externalConsent，條款 review 未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| SEC-16 | 底線:資料正確 | P3 | verifying | pulse-host 收集器的 `GEMINI_API_KEY` 已失效（2026-12-14 實打 401：綁定的服務帳號被刪除或停用）。新聞標註走 OpenRouter 不受影響；其他程式是否還在用這把金鑰沒查。 | **2026-12-17 opus-r8**：collectors #282（新聞 LLM 預設改 openrouter）；合併前把環境檔範例的 provider 一併改、移除失效 GEMINI 金鑰。First action：各 repo 搜 `GEMINI_API_KEY` 讀者，確認哪些排程仍啟用。 | 仍在用的改走 OpenRouter 或換新金鑰；沒人用就從設定移除，並更新 SETUP-INVENTORY。 |

## E. collector 與資料健康

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| COL-PRECIP-1 | 底線:資料正確 | P3 | in_progress | 降雨雷達 `precipitation_raster`（R2 `imagery/precip/latest.json`）上游停擺反覆出現：2026-12-16 巡檢第三次報 7.4 小時沒更新，判定為上游。 | **2026-12-17 opus-r8**：前端停更標示 mini #1539（CI 綠）；調查報告 docs/audit/opus-r8-col-precip-1.md；collectors #288（上游錯誤記成錯誤）；DB 查證上游本就不規則（is_empty 全 0、每天 16–22 時刻）。 待做：CWA O-B0045-001 備援（部署需站主）；空窗要區分沒下雨與沒收到需 collector 在 manifest 寫空圖列。站主 12-16 選「查上游有沒有替代來源」，尚未開始。First action：查 collector 的上游端點與近三次停擺時段（巡檢 `reports/system-patrol/` 與 incidents.json `precip`），找氣象署其他降雨雷達產品或第二來源；同時評估前端在 manifest 超過門檻時顯示「資料暫停更新」。 | 有替代來源可切換並寫明切換條件，或確認無替代來源、前端會標示資料時間。 |
| COL-FOOD-RPT-1 | 底線:資料正確 | P3 | verifying | 2026-12-16 日報報 `food_prices`「S3 動但 SB 停寫」、`live.food_price_daily` 落後 4,747 分、`analytics.food_price_index_daily` 落後 5,760 分，但實查當時兩表都已是最新（trade_date 12-15；VM 12-16 00:53 寫入 17,853 筆，Mac 指數 06:01 入庫），日報 08:03 才產生，數字對不上。 | **2026-12-17 opus-r8**：12-17 唯讀查：12-13～15 三輪寫入 0 筆（上游），12-16 00:53 補回；12-16 巡檢 07:47 提交、落後 3.30 天對應 12-15 08:00 的狀態，推論巡檢讀到前一天日報（未證實日報產生時間）；指數表 4 天未查（無 analytics 權限）；上游失敗時 collector_status 沒記錯誤。已排除寫入失敗：VM `/var/log/moa-opendata/collect.log` 只有 12-10（連不上）、12-15（上游回 400）兩天沒抓到，隔天重抓前 7 天已補回。First action：讀 data-collectors `tasks/daily_report.py` 跨層一致性與 STALE 段實際查哪個欄位、何時取值（是否用快取或 pulse-host 本機狀態），對照 12-16 長版日報 `_daily_report/2026-12-16.md`。 | 找出日報落後數字的來源並修正，或寫明為何與 DB 不一致。 |
| COL-TYPHOON-1 | 底線:資料正確 | P3 | verifying | 三支颱風收集器的歸檔落後檢查：#204 改成閒置時不檢查，但颱風期間也不會檢查。 | **2026-12-17 opus-r8**：collectors #283（事件型近 2 天有原始檔才歸檔）。2026-11-16 登記。First action：reconcile 改成「有颱風（收集器有原始檔）時才檢查歸檔落後」。 | 有颱風時歸檔落後會告警，沒颱風時不誤報。 |
| COL-TYMC-1 | 底線:資料正確 | P1 | verifying | 桃捷 12/18 有 44 次 HTML、12 次斷線、2 次逾時，15:11 另缺心跳。12/19 有 1,440 輪。 | 12/20 16:59 已部署 collectors 057e217（PR #303），保留舊檔及原排程，59 測試通過。首輪 16:59:46 HTTP 200、20 列車，內容未變。12/21 17:00 後核滿 24 小時心跳、最新時間、落檔及翌日歸檔。另追 44 次 HTML 原因，歷史缺口不插值。 〔12/21〕12/20 16:59–23:27 台北時間逐分實查 389 輪 HTTP 200，197 檔解壓核 SHA、列車數與來源時間，192 輪未變，落後 21–171 秒。跨午夜需合讀兩日心跳，核 1,440 個時槽，首段未滿全天。 | 連續一整天逐分鐘比對心跳、失敗、來源時間及正常收班。 |
| COL-S2-AUDIT | 底線:資料正確 | P2 | ready | 補查集水區雨量 12/18 一輪失敗、台水 10 月缺表、氣象模式僅驗清冊。 | 確認可回補時次、台水發布期和排程，氣象分開起報及有效時間。 | 逐項有來源、缺漏與可回補性，未發布不補零。 |
| COL-PWR-WRA-1 | 底線:資料正確 | P1 | verifying | 台電 3 支（`power_taipower`、`nuclear_radiation`、`lightning_events`）與水利署 5 支（`river_water_level`、`groundwater_level`、`water_reservoir`、`water_reservoir_daily_ops`、`wra_drought_alert`）收集器自 2026-11-27 起連續失敗：台電 `service.taipower.com.tw` 讀取逾時；水利署回應不是 JSON（巡檢端打 fhy.wra.gov.tw 得 403）；對應 `live.*` 表停寫（gis-agent-system `reports/system-patrol/2026-11-29.md`；週巡檢 R1 同一件，來源：docs/audit/weekly/2026-W49.md；2026-11-30 登記）。 | 11-30 已移 HiCloud VM，12-09 收集與寫入有紀錄。12-16 早巡檢（採 12-15 日報）仍列 wra_drought_alert S3 動但 DB 停寫、台電三項本機保留期限告警。先核對各表最新觀測時間、寫入與日報規則，分辨舊告警、無新事件與真停寫。另確認微感測分類與歸檔；不要重新搬 VM。 〔2026-12-16 新發現：VM 台電歸檔 12-12～12-15 連 4 晚 `--_child-archive 超過 120s，已中止`；S3 `power_taipower/archives/` 只到 12-12，本機 12-09 起的日期目錄沒清（資料仍在、未遺失）。修法：給歸檔獨立上限（比照 er_hospital `ARCHIVE_TIMEOUT_SEC`）並手動補歸檔，動 VM 要站主同意〕 〔12/20 S2〕11/26–30 四表每日筆數與 88 包重讀相符。11/28–29 台電機組及區域均無列，水庫小時 11/28 無列，營運報告日 11/26–27 無列。7 個 S3 日包查無舊版本，勿補零。另追台電 37331 延遲歷史資料，按機組與時點驗明後才補。 〔12/21〕Monitor 曾讀到過期區域燈號，補查 get_drought_alert_latest 的擷取時間、公告時間及停更原因，逾 48 小時不得當作現況。 | 8 支收集器恢復成功、對應 `live.*` 表不再 DEAD，或已改走 VM 並連續 24 小時成功。 |
| COL-A1-LAG-1 | 底線:資料正確 | P2 | ready | `live.traffic_accidents_a1` 落後約 6 天（12-14 量 158.6 小時、12-20 量 135.6 小時；登記頻率 12 小時）。來源：docs/audit/weekly/2026-W51-vm2.md。 | First action：比對來源發布日期與收集器 log，判斷是來源固定延遲還是收集器漏抓。 | 根因寫明；登記頻率改正或收集器修好。 |
| COL-MICRO-1 | 底線:資料正確 | P1 | in_progress | 空品微型感測器 `live.micro_sensor_readings` 觀測時間停在 2026-09-01：11-09～11-29 的 21 個日期分割每個約 28 MB（collector 每天仍在寫），但每個分割的 `max(observed_at)` 都是 2026-09-01 16:08 UTC；正式站 `aqiMicroSensors` 可能把約 3 個月前的讀值當即時顯示。來源：docs/audit/weekly/2026-W49.md（R2） | **2026-12-22 站主**：下架 LASS，評估改接民生公共物聯網（12-22 已恢復 200）。 〔2026-11-30〕根因：上游 LASS 09-01 16:08 UTC 起所有裝置無新資料（單裝置 history 亦 0 筆），原因不明、無來源可回補。已做：data-collectors #238 上游凍結守門（部署 059308f）、#239 臺中市微型感測 collector（data.gov.tw 152428，部署 1848907，約 1,155 點／10 分）；gis-platform mig 573 已套（RPC 只回 1 小時內觀測，10.9 ms；新增 get_micro_sensor_sources）；mini #1288（改名「微型感測器」、停更提示、台灣時間）已合 develop。v2.51.0 tag 已含 #1288（d791d8082），補正式站停更時間顯示驗收；analytics 資料目錄登記臺中來源；每週看 LASS／民生物聯網是否恢復（見 PROJECTS）。 | 原因查明；新資料 observed_at 會前進，或圖層明標資料時間、不再當即時顯示。 |
| COL-REDACT-1 | 底線:資安 | P2 | in_progress | 約 12 支收集器把沒脫敏的例外原文存進結果 JSON，並隨結果歸檔到 S3；requests 的例外訊息可能含帶金鑰的網址。 | **2026-12-22**：collectors #279 已補多數位置（VM 已部署），下文「還沒修」清單裡 youbike、vd、parking_ref、parking_offstreet、road_congestion 五支不在該 PR 的檔案清單，要逐支確認；pulse-host 是否已換版也未確認。 2026-11-13 collectors #203 已修 8 支：wic_sewer、wic_evacuate、wic_pumb、tpml_seat、uswg_realtime、earthquake、pla_activity_daily、precipitation_raster。**還沒修**：youbike、bus、parking、waste_positions 的 `by_city[].error`；parking_offstreet、road_congestion 的 `by_variant[].error`；iot_wra 的 `per_type[].error`；precipitation_raster 的 `errors`；vd、parking_ref、cdc_public_health_weekly、climate_bake、global_events。另外 `vm_buffer.py` 有兩行 warning（不是資料不合法的補寫失敗、連線重試）會把完整例外印進 HiCloud VM 的 collect.log。First action：上述欄位與 log 一律先過 `utils.redact.redact_secrets`；再評估要不要掃既有 S3 歸檔（既有歸檔裡是否真的有金鑰未查證）。部署要使用者同意。 〔2026-12-16：collectors #279 已合 main（617b4fb，含清單外約 40 處與 workers／scripts／api／external VM 收集器），HiCloud VM 8 項已部署；pulse-host 待站主 ssh-add 後更新映像；站主決定不掃既有 S3 歸檔〕 | 結果 JSON 與 VM log 裡的例外文字都經過脫敏；既有 S3 歸檔查過並處理或註明不處理的理由。 |
| COL-VMMEM-1 | 底線:資料正確 | P2 | ready | HiCloud VM 可用記憶體 12-20～22 為 272→243→229 MB，低於 250 MB 門檻。 | 先看 VM 上哪個程序在長、是否只是健康報告取樣時段；查清前不再往上搬收集器。 | 連續 7 天高於門檻，或說明原因並調整門檻。 |
| COL-AIS-1 | 底線:資料正確 | P3 | ready | 船舶即時位置（aisstream）12-19 夜間停約 9.5 小時後自行恢復，原因未查。 | 登入 pulse-host 後看該時段日誌，分出是上游斷線還是重連失敗。 | 原因寫明；是我方問題就有重連修正。 |
| COL-PWR-ARCH-1 | 底線:資料正確 | P2 | verifying | HiCloud VM 台電 12/12–15 歸檔逾時後驗收，分開核對原始收集和壓縮上傳。 | 12/20 已核追蹤版 6e4b398 獨立上限 600 秒，三支 12/10–19 每天有包，不再重跑。核 VM 實際設定、日誌與保留告警。 | 連續 3 晚 `/var/log/taipower/archive.log` 無逾時；S3 三類 archives 每天有前一日檔；VM 健康報告不再列「日期目錄超過保留天數未清」。 |
| DS-01 | 底線:資料正確 | P1 | blocked | Stop losing 29/30 lightning snapshots now that the upstream has recovered. | 〔2026-12-16 更正與推薦：落雷收集器 11-30 起在 HiCloud VM（不在 pulse-host），VM cron 是 `1-59/5`，只設 `LIGHTNING_EVENTS_INTERVAL=1` 仍是每 5 分。推薦：等 COL-PWR-ARCH-1 修好後，落雷本機保留縮到 1～2 天、台電 runner 加 150 MB 可用記憶體保護、crontab 改 `* * * * *` 外層 timeout 55s，觀察 24 小時（週一 04:30 pulse-detect 時 VM 可用記憶體曾低到約 57 MB）。站主 12-16：先放 BACKLOG，等拍板〕 〔站主 2026-11-30：改期到 2026-12-08 再評估（PROJECTS「有期限的事」已加列）〕 Taipower source is delivering again (2026-10-05: 18–38 distinct collection runs/day since 10/01, latest strike 10/05 12:57 UTC), but run cadence still matches the 30-minute throttle; blocked on owner approval to reset `LIGHTNING_EVENTS_INTERVAL=1`（2026-11-08：collector 已搬到 pulse-host，改的是新主機的 collector env，不再是 Zeabur 變數）. **健檢 2026-11-08**：只差改 env 拍板；證據：10-05 證據；collector 已在 pulse-host。 | Consecutive one-minute source snapshots are collected; no recovery is inferred from HTTP 200 alone. [Outage pitfall](../pitfalls/2026-08-07-silent-upstream-outage.md) |
| BL-25 | 底線:資料正確 | P1 | blocked | Repair transport feeds that appear healthy in metadata but fail in runtime data. | **2026-12-17**：mini #1555 已合（刪 getYoubikeH3Dates）。 **2026-12-17 站主同意刪除並套用**：(1) mv_youbike_h3_dates／get_youbike_h3_dates 已撤（gis-platform #294 mig 591，正式庫已套用、測試通過；mini #1555 刪無呼叫者的 getYoubikeH3Dates，待合）。本列其他項照舊。 **2026-12-17 opus-r8**：12-17 唯讀查 (1)：mv_youbike_h3_dates 停在 2026-04-09，mini src 沒有呼叫者（RPC 開放 anon，其他 repo／外部未查）；建議刪 MV／RPC／cron（刪除需站主同意）。2026-10-05 collector-health investigation (collectors #126): the H3 limit defect is gone (`get_h3_demographics_yearly` has no 20000 cap; but year 113 has 0 res8 cells, so no res8 coverage can be claimed). Still open: (1) YouBike `public.mv_youbike_h3_dates` stops at 2026-04-09 while `live.youbike_h3_daily` reaches 10-05 — the MV has no refresh job; (2) flight 09-26 summary still reports 52,536 records while raw trails for that day = 0 (cleanup deletes raw only); (3) waste raw trails on 10-05 New Taipei 52 / Tainan 87 / Kaohsiung 105 but matched = 0 in all three (matching worker disabled, defaults to Kaohsiung only). Fixes touch gis-platform materialization/retention or collector config — owner approval needed. **健檢 2026-11-08**：拆三小項較好推；10-05 後未重驗；證據：collectors #126 調查 10-05。 | Each affected RPC is checked with recent rows and Pulse behavior. data-collectors `docs/investigations/2026-10-05-collector-health.md` §BL-25 (+ `transport-evidence.md`) |
| DS-04 | 底線:資料正確 | P2 | ready | Restore county-level lightning summaries. | Check whether the county polygon tables the refresh function looks for exist in production; if missing, provide them, if present, fix the refresh function's county join. Polygons per migration 201: `public.taiwan_counties_simplified`/`taiwan_counties`/`county_boundary`. Then rerun the summary path. 2026-10-05: last 10 days still only `county=NULL` rows (one per source). **健檢 2026-11-08**：mig 505–510 後要重查；證據：10-05 只有 county=NULL。 | Summary has county rows rather than only `county=NULL`. |
| HOST-1 | 底線:資料正確 | P2 | verifying | pulse-host 記憶體上限超賣：compose `mem_limit` 加總約 4,848 MiB，主機 4 GB＋swap。 | **2026-12-17 opus-r8**：需站主登入 pulse-host 看 docker stats／free／dmesg。先實測各容器實際用量（docker stats 數日峰值），再調整 `mem_limit` 或主機規格。 **2026-11-09 觀察中**：collector-mem 記峰值，**~11-16** 檢視後決定調整。 **2026-11-16 唯讀調查**：記錄的 peak 含檔案快取，上限 2,800 MB；扣掉快取後仍到 2.1–2.5 GB；開機以來沒有 OOM。16 支每小時收集器擠在整點後 5 分鐘內；嫌疑 `jma_raster`、`global_events`、`cems_stack_monitoring`。主機實體約 3.9 GB，各容器上限加總已超賣。建議先不調上限，等 collectors #204 的首輪錯開（COL-STAG-1）部署後再量。另：主機上的記憶體記錄腳本要加 anon／events 欄（改主機檔，需站主同意）。 **2026-11-23 過期查證**：整點記憶體每日最大值（含檔案快取）#204 前 11-12～15 為 2.0–2.5 GB，#204（11-16 10:50）後 11-17～23 為 1.8–2.2 GB，主機開機 17 天、dmesg OOM 0 次；建議維持不調 mem_limit，等站主決定是否關閉本列（Owner decision）。記憶體記錄腳本加 anon／events 欄要改主機檔，須站主同意。 | mem_limit 加總不超過實體記憶體＋合理 swap，或記錄接受理由。 |
| GFW-1 | 底線:資料正確 | P3 | verifying | GFW 小時檔停更是刻意（授權），在圖例標示。 | **2026-12-17 opus-r8**：mini #1535（每小時網格／航跡圖例加停更說明三語）。S3 `deploy-assets/global-maritime/gfw-hourly/manifest.json` 停在 2026-08-25。比照 #918 舊版每日船舶的寫法，圖例三語寫明停更原因與日期。使用者 2026-11-08 決定不藏層。<br>**2026-11-09 封存項併入**（原檔 [global-maritime](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）：區域正式化 5 項（固定切片 queue、每日增量、去重預產、DB／RPC、GFW 授權審查）；全球規模 6 項（tile catalog、overview／detail、PMTiles、容量成本 gate、分階段）；每日 job 產 GFW current snapshot 並驗授權 | 圖例顯示停更日期與原因。 |
| with-conn-timeout | 北極星:效率 | P2 | verifying | Bound custom SQL and long collector tasks. | **2026-12-17 opus-r8**：collectors #285（local_statement_timeout；satellite 5 分、waste_match 2 分，查完即 commit）。Add transaction-local timeout coverage for `satellite_passes` and `waste_match`. | Long calls terminate predictably without affecting unrelated pooled requests. |
| FP-1 | 底線:備份 | P2 | ready | **2026-11-08 使用者拍板乙：3 年歷史整理成一個檔放 S3，主機每天讀「歷史檔＋最新菜價」算 1095 天中位數**（燈號意義不變、不再靠 Mac；Supabase 照 180 天保留）。State 改 ready，約半天；完成後停掉 Mac 的 launchd `com.gis.foodprice_index`，AU-8 一併補文件。 Move the food-price **index** pipeline off the local Mac onto the same 24/7 footing as every other collector. | Blocked on history: the light thresholds use a rolling **1095-day median**, but `live.food_price_daily` holds only 71 days (2026-07-27~10-05, queried 2026-10-05); the 3.64M-row raw backfill was never loaded into Supabase. Either load the raw history first, or have the collector read local parquet (which defeats the decoupling). **健檢 2026-11-08**：新保留期 180 天 < 1095 天中位數需求 → 前提衝突，需重新決策；證據：10-05 只 71 天；mig 505 food_price_daily 180 天保留。 | Index lands daily without a human or a Mac being awake. **Interim (2026-08-21): option A** — launchd `com.gis.foodprice_index` runs `pipelines/food_prices/wholesale_prices/run_daily.sh` at 06:00 (index max trade_date 2026-10-03 on 2026-10-05). [food-price stale recovery](../../docs/archive/2026-10-16/proposal/monitor-tweaks-2026-08-21/food-price-stale-recovery.md) |
| FB-029 | 底線:資料正確 | P2 | ready | 〔civic-facilities-layers〕CF-4 welfareCenters 仍是 2023-04 快照，上游更新時重跑 | 原檔：[civic-facilities-layers](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)。依據：條件觸發；可交給 pulse-data 更新清單（ADR-0024）偵測 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-049 | 底線:資料正確 | P2 | ready | 〔er-hospital〕ER-2 確認 inform Y/N 旗標語意 | 原檔：[er-hospital](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)。依據：未見決策紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-056 | 底線:資料正確 | P2 | ready | 〔global-climate〕TY-2 颱風 popup 強度多為「—」，需新增 JMA 強度來源 | **2026-12-17 opus-r8**：唯讀查：JMA 預報點強度 100%，JMA 觀測點只有 5% 有值（過去軌跡本來就只有位置），JTWC 無氣壓；剩 JMA 過去軌跡點，兩種補法見 docs/audit/opus-r8-20261217.md。原檔：[global-climate](../../docs/archive/2026-11-09/features/global-climate/backlog.md)。依據：未見 collector PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-110 | 底線:資料正確 | P2 | ready | 〔noise-layers〕NOISE-4 上游 snapshot 更新時重建替換 | 原檔：[noise-layers](../../docs/archive/2026-11-09/features/noise-layers/backlog.md)。依據：條件觸發；可交給 pulse-data 更新清單偵測 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-116 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-1 共機航跡 588 天全量向量化（先抽驗 2025 前版型） | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：BACKLOG 索引寫 PA-1 只在此；PLA-190 只補 10/01–11/08 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-117 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-2 26 天待審形狀人工複核（不放寬門檻） | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：PLA-190 另有 10 天待審，可合併成一個複核批 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-122 | 底線:資料正確 | P2 | ready | 〔property-value〕PV-3 實價新季度快照重跑並重檢色階 | 原檔：[property-value](../../docs/archive/2026-11-09/features/property-value/backlog.md)。依據：條件觸發（季度更新）；可交給 pulse-data 更新清單 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-143 | 底線:資料正確 | P2 | ready | 〔vessel-watch〕VW-2 人工審 46 艘規則認不出的船 | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：未見紀錄；可與 VZ-8 待查 7 筆、VZ-10 合成一個人工審查批 〔併入 FB-148：vessel-watch needs_review 落地欄位與 999999999 路由邊界〕 〔併入 FB-150：無人載具 994161168 分類精修與 994161820 查證〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-149 | 底線:資料正確 | P2 | ready | 〔vessel-watch〕VZ-9 AIS 寫入端加 MMSI 格式閘門（A 格式＋B 測試碼黑名單） | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：未見 migration | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-186 | 底線:資料正確 | P2 | ready | 〔waste-collection〕Phase 4.4／4.5 PBF 月更與 hwms 月更自動化 | 原檔：[waste-collection](../../docs/features/waste-collection/research/roadmap.md)。依據：handoff：靜態資料無自動排程（301 註明）；可交給 pulse-data 更新清單 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| METOBS-1 | 底線:資料正確 | P3 | ready | 英國 Met Office 觀測：已知站抓取的重試沒帶保留額度，單站最多用 3 次額度，可能擠掉同日其他站；上游全面 5xx 時整輪 raise、額度消耗約 3 倍。 | 來源：2026-11-22 collectors #219 審查（已合併、已部署 pulse-host `2fb26dcb`）。每日上限仍 fail-closed，不會超過 API 上限。First action：看一週 `collector_run_daily` 的 metoffice 列，有沒有站因額度被跳過；有才改 `collectors/metoffice_obs.py` 已知站路徑帶 `reserve`。 | 一週內沒有站因重試額度被擠掉，或已改成帶保留額度。 |
| COL-VM-1 | 底線:資料正確 | P3 | in_progress | 國道部署已驗，五個 VM 目錄的共用檔同步尚待核對。 | 依 PROJECTS 12-15 列，國道三支排程成功。先核對急診、臺中微感測、農業部、台電與水利署的共用檔版本，若有差異，經站主確認後隨下次換版帶入。 | 國道三支排程成功；五個 VM 目錄的共用檔與 main 一致。 |
| AUTOUPD-1 | 北極星:效率 | P2 | ready | 每週資料自動更新（ADR-0029）擴大覆蓋。2026-12-15 盤點 pulse-data 登記簿 1,876 份：台灣 752 份＝不需更新 69、每週偵測 683；偵測的 683 份裡有配方能自動重建 28、理論上可無人跑但還沒接約 280（12-14 試 50 份卡 24、約 258 份沒試）、需要人或額外條件 375（轉座標 111、手動下載 70、金鑰 38、台灣 IP 35、人工 25、登記簿沒寫重建方式 96）；其中 73 份縣市統計走另一支發布器（SPEC P2 才併入）。外國 1,124 份大多一次性快照（1,066 份不偵測）。即時圖層走收集器，不在範圍內。畢業規則：每份連續放行 5 次、無退版無 block，再由站主合併 `release.auto: true` 的 PR（SPEC §5.7）；12-15 海污、中油各 1／5。 | **2026-12-22**：12-21 第二輪因 `git fetch` 連不上而失敗，只試一次、只跳 Mac 通知。先加重試與 Slack 通知再重跑，結果出來才能決定擴大節奏。 owner decision（站主 12-15 說「下週確認」）：看完 12-21 第二輪結果後決定 (a) 先等第二輪順再擴（推薦），12-22 起每批試 50 份沒試過的；或 (b) 同時進行。之後依序：卡住的 24 份逐份修（原因見 pulse-data `docs/release-line/RECIPES-20261214.md`）→ 需要金鑰／台灣 IP 的接 pulse-secret-run／VM → 轉座標與手動下載逐份判斷值不值得自動化。另有：網站載入日本索引分片（jp_world_heritage_unesco_current）、`import` 支援多成品檔（swc_special_zones）、站內 AI 查詢直接讀舊檔的 4 份（觀光活動、文化設施、郵局、i 郵箱）。 | 站主選定擴大節奏；之後每批有試跑結果與登記簿配方 PR，覆蓋數字更新在本列。 |

## F. 站主資料、舊 RPC／舊路徑撤除

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| OWD-4 | 底線:授權 | P2 | ready | 站主資料第 3 批。 **2026-12-01**：選舉活動隨 v2.51.0 改公開上線，正式站未登入可見（截圖 `~/Desktop/Pulse圖片/2026-12-01_v2.51.0發布/`、公開檔 1,542 點）；12-01 站主同意後套 gis-platform #264 PENDING.sql，`get_election_events_2026` 已撤（DROP FUNCTION、斷言通過；撤前掃正式站 107 個 JS chunk 0 命中）；底層 intel 表保留。剩：私人 bucket 舊副本刪不刪（站主決定）。 | 使用者已同意照同一套系統規則搬。Owner: 主 agent。First action：英格蘭 EA、愛爾蘭 Coillte（林道 1.7 萬條改 PMTiles）搬進 owner-data；water1944Taipei 搬進私人檔。選舉活動已改公開，私人舊副本保留待站主決定。最後更新 ADR-0026 與 analytics skill `pulse-layer-release/references/license-and-deploy.md` 的 sidecar 規則。〔併入 HIST-5：water1944Taipei 後續〕 | EA、Coillte、water1944Taipei 非站主讀不到資料（401）、站主正常；ADR 與 skill 規則已更新；IECOI-1 同步驗收。 |
| AR-11e | 北極星:效率 | P1 | ready | Retire the CWA imagery DB fallback and legacy RPCs now that R2 CORS answers (also absorbs the stale imagery-backlog item IMG-cwa-r2-cors, closed 2026-10-16). | **2026-12-17 opus-r8**：查證：PR #428 已 CLOSED 未合，cwaImageryLoader 仍呼叫舊 RPC。2026-10-05 probe: `data.itsmigu.com` returns `access-control-allow-origin: *` on GET and OPTIONS (204). Next: production browser check (cloud/radar/timeline, zero legacy RPC calls), then redo open PR #428 on latest develop and ship migration 344 as a separately approved DB release. Keep the 14-day DB copy and collector dual-write. **健檢 2026-11-08**：與 CL-3 的 #428 重複；證據：PR #428 仍 draft（2026-10-03）。 | Production browser reads manifest/CDN imagery without CORS errors, frontend makes zero legacy RPC calls, and the RPC retirement ships as an independently verified DB release. [Imagery backlog](../../docs/archive/2026-11-09/features/imagery/backlog.md) |

## G. 開發系統、CI 與告警

2026-11-08 健檢新增的開發系統與告警項目。來源：[健檢報告（2026-11-08）](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/) `dev-system.md`（自動化清單 A1–A15）、`telegram-alerts.md`。

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| LS-GEN-1 | 北極星:開發系統 | P2 | ready | `scripts/.../build-layer-status.mjs` 沒呼叫 `loadAllPacks`，直接跑會漏掉國家包圖層（只產 1,631 列）。 | 2026-12-01 #1331 改用暫時副本產生；產生器本身未修。First action：在產生器載入國家包，跑一次與 develop 版 layer-status.csv 比對只有預期差異。 | 直接跑產生器即含全部國家包列，與現行 csv 無非預期差異。 |
| CW-1 | 北極星:開發系統 | P2 | ready | `new-country-wiring` 腳本：讀 countryPackConfig 一次完成新國家的 mini 中央接線（i18n 群組名、側欄兩段式產索引、golden、countries.test 樣板、layer-status 只補本國列＋summary 計數）。 | 歐洲五國都手改十幾個檔，盧森堡佔前端 40% 時間（analytics skill `pulse-layer-release/references/country-landing.md` §8）。範本：mini #1318（荷蘭）、#1327（瑞士）。First action：列出五國 PR 共同改到的檔與段落，寫腳本並用盧森堡回放驗證零差異。 | 新國家接線只需跑腳本＋寫國家包；用盧森堡回放產出與 #1330 一致。 |
| DEV-4 | 北極星:開發系統 | P2 | in_progress | 開場瘦身（自動化 A15）。 | **2026-12-17**：站主說 Zeabur 已全刪，zeabur plugin 已在 ~/.claude-migu/settings.json 停用（下次開 session 生效）。 **2026-12-17 opus-r8**：zeabur plugin 仍啟用；停用待站主同意。Zeabur 刪除後停用 zeabur plugin；刪 `~/.claude-migu/skills` 的 docx／pdf／pptx／xlsx 手動副本；ctx-handoff 已有 PROJECTS／BACKLOG 正本的段落改成指標。 **2026-11-10 第一輪完成**：開場注入約 52.9K→31.3K 字（模擬值）；ctx-handoff 加注入上限、MEMORY.md 重整、GIS 根 `AGENTS.md` 與 `CLAUDE.md` 拆成兩個實體檔（之後各自維護）。進行中：GIS 專案排除公司全域 CLAUDE.md、停用 document-skills plugin。待做：Zeabur plugin 等使用者刪完 Zeabur 專案後停用。 | 開場注入量下降並記錄前後數字。 |
| AUDIT-6 | 北極星:開發系統 | P2 | ready | 〔2026-12-14：12-13 VM 排程因同一 ISO 週已有報告而跳過、仍記 exit 0；prompt 要改成同週已有報告時另存 `-vm2` 或只補 blocked 項〕 週巡檢在 VM 的剩餘問題（W50）：(1) 215 張按日期分表的舊表被 A1 判成斷更，是口徑雜訊；(2) D1 收集器算出 419 主題／2,450 開關，與 CI 守門 `check:doc-numbers`（382／2,352、0 不一致）口徑不同，需查哪個才對；(3) 報告的紅黃綠總數是 agent 估的，沒有逐項統計；(4) A7 亂碼掃描 5 張表失敗、`rclone size r2:mini-tw-pulse` 60 秒逾時、`terrain-tiles` AccessDenied；(5) `run_all.sh` 對 `ok:false` 的收集器仍印成功。已修：`jq` 參數過長導致 A1 空檔（mini #1430，12-09 VM 重跑 A1 有 436 張表的結果）。盲區（站主 12-09 決定不動 DB 權限）：pg_cron／慢查詢／孤兒 RPC 由每日系統巡檢涵蓋；圖層畫面與 `public/` 資產類在 VM 查不了。來源：docs/audit/weekly/2026-W50.md **2026-12-20 VM**（docs/audit/weekly/2026-W51-vm2.md）：`-vm2` 後綴已照做。新增三項：B6 抽樣寫死已停止部署的 `provincial_road.geojson`（固定 404）且快取狀態全 `unknown`；VM 排程不跑 `npm ci`，lockfile 升版後 layers／docs 失效；VM 缺 `agent-browser`，A6 不能跑。 | 12-16 Mini #1523 已修快取與 ok:false 判斷，ops #151 已安裝至 VM。12-20 檢查 W51 當日報告、PR 和 _all.json 的 ok、failed、skipped，不能沿用舊報告。 First action：A1 把 `_YYYYMMDD` 分表依母表合併判斷（只看最新一張），再處理 D1 口徑。 | 週報 A1 的紅燈不含預期中的舊分表；D1 與 `check:doc-numbers` 數字一致或文件寫明差異原因。 |
| FLOW-1 | 北極星:開發系統 | P2 | blocked | 2026-11-30 大掃除提出的流程改進待站主看內容：P1 收集器斷更告警（站主 11-30 確認 Telegram 有收到 → 要補「通知變成行動」，並讓巡檢看觀測時間而非只看寫入時間，COL-MICRO-1 就是漏在這裡）；P2 全域規則「不允許每天要人手動跑」；P3 SessionStart 自動 ff 乾淨主 checkout；P4 wt-triage 唯讀腳本（✅ 12-05 做成 `~/.local/bin/wt-sweep`）；P5 wrap-up 查證記憶裡的「待發版／#NNNN」；P7 草稿 PR 每月清單併進 repo-sweep；11-27 三組提案只做建議範圍（✅ 12-05 做完：ketchup、bro、wrap-up 預設套用 #1395、交付檢查、cd hook）；secret-guard 補擋「另寫設定讓程式自己讀 env」的繞法（11-30 worker 截圖時發生，未讀值）。細節：.gis-agent-system/projects/2026-11-30-overnight-cleanup/REPORT.md 第四節＋FOLLOWUP.md | 已查 #119 觀測時間查詢（12-05 6342 ms、12-16 6266 ms，8 項無跳過，詳 PROJECTS）；Slack、雷達與更新推播已有紀錄（PROJECTS 12-09、12-14）。 Blocked on owner decision：每項先給站主看 diff 摘要再套用（改 hook、全域 CLAUDE.md、skill 屬紅線） | 站主逐項拍板，採用的已套用並驗證 hook 有載入 |
| ASSET-1 | 底線:資料正確 | P2 | ready | 被前端引用但不在 lock 的資料檔補進 lock。 | mini #999 已上 `asset-lock-audit.yml`（每日 lock 596 筆 HEAD、輪替抽 sha、反向列 lock 外被引用的檔）並手動跑過成功；lock 外被引用的 216 個列入只減不增基準 `deploy/public-assets-not-in-lock.txt`。剩：其中 R2 供應的 215 個（約 5.5 GB）用 `build-public-assets-lock.py add` 補進 lock。 〔12/21〕Monitor 流域分析也依賴 public/geo/water_basins.geojson。12/17 稽核列缺，先核目前資產供應及來源版本，無本機檔的乾淨環境須能讀回有效流域幾何，缺檔顯示不可用。 | `public-assets-not-in-lock.txt` 清空。 |
| BOARD-1 | 北極星:開發系統 | P3 | in_progress | 任務看板試行：私人 repo `ianlkl11234s/pulse-board`＋GitHub Project（`users/ianlkl11234s/projects/2`），領票指令 `~/.local/bin/ticket`。 **2026-11-24**：看板已有 117 張票，近期多為「國家盤點」票（南美洲 56–63 號）；試行仍在進行。 | 試行期 BACKLOG 仍是待辦正本，票上寫 BACKLOG ID；試行一段時間後再決定是否取代。 | 決定採用或放棄看板，並記進本檔。 |
| BOARD-2 | 北極星:開發系統 | P3 | ready | `ticket` 指令與看板（GitHub Project）狀態欄未同步（2026-11-23 發現）。 2026-11-24 未重新驗證。 | First action：重現不同步的情形（領票後看板欄位有沒有動），補上同步或在文件寫明手動步驟。 | `ticket` 領票或結案後，看板狀態欄與票的實際狀態一致。 |
| EXT-WATCH | 北極星:開發系統 | P3 | waiting_external | 等外部清單：28 項在等政府上游、站主本人申請、事件發生或第三方平台，已收成一份清單，不再各自一列。 | 每月掃一次 [清單](../../docs/audit/external-wait/2026-11-30.md)：上游有動靜或事件發生的項目，拉出來另開列處理；其餘維持等待。 | 清單內每項有每月檢查紀錄；有結果的移出清單。 |
| DEP-2 | 北極星:開發系統 | P3 | verifying | 2026-12-14 週清理留下的相依升級 PR：跨大版本 data-collectors #256（Python 3.11→3.15）、gis-platform #273（Node 24→26）；CI 紅 data-collectors #246（numpy 版本裝不到）、pulse-data #166、MCP #124／#125（duckdb 2.0）；gis-platform #275（portal 19 個套件，CI 沒測 portal）。 | **2026-12-22**：剩 gis-platform #273。新一批升級 PR：collectors #289、#290（CI 紅）、gis-platform #293、pulse-data #239（CI 紅）、MCP #143、#144。 **2026-12-17 opus-r8**：紅燈原因逐支查明並加 dependabot ignore：collectors #284、pulse-data #237、MCP #141、gis-platform #290；合併後在原 PR 留言 @dependabot recreate；#273（Node 26）CI 綠但合併要重建 gateway 映像。First action：先修 #246 的版本限制；#275 本機 build portal 再合。 | 每支都已合併，或加進 dependabot ignore 並寫原因後關閉。 |
| PR-SWEEP-1 | 底線:資料正確 | P1 | in_progress | 2026-12-21 開出的錯誤修正 PR 都還沒合，正式站仍有這些錯誤。 | **2026-12-22 站主**：同意 CI 綠就合（含 #1607）；部署與 migration 另問。 網站先合：mini #1586、#1595、#1561、#1562、#1606、#1563、#1596；要先改：#1519（和 `ph/params.ts` 衝突）、#1587（文案）、#1494、#1520、#1547。收集器：collectors #288、#300、#302、#278、#292，#301 要先解測試檔衝突；gis-platform #296 要套 migration。多數只衝突 CHANGELOG，每合一支就要再同步一次。合併與部署須站主同意。 | 每支已合併或關閉並寫原因；發版後在正式站複驗。 |
| PATROL-FP-1 | 北極星:開發系統 | P2 | ready | 每日巡檢有重複誤報，會蓋掉真問題：等候人數「96 小時無成功」（疑似只讀輪替後的日誌）、「主 JS 讀不到版號」連三天、`env_jp_wbgt`；`wra_drought_alert`「DB 停寫」也可能是誤報（公告沒變就不寫，屬預期）。 | 等候人數先用 VM 腳本確認實際有跑，再合 collectors #301；版號檢查改用 `pulse-facts prod` 的讀法。 | 連續 3 天巡檢不再出現這四條。 |
| WIP-SAVE-1 | 底線:備份 | P1 | in_progress | 12-20 夜間 AI 工作的 MCP 與 gateway 修改只在站主電腦，沒有 commit。 | **2026-12-22**：MCP #145、gis-platform #297 已開草稿 PR；剩三條 mini 分支。 位置在 mini `.local/pulse-night-20261220/results/S1/`（`mcp` 5 個檔、`platform` 1 個檔）。各自從對應 repo 的 origin 開分支、套用、跑測試、推上去開 draft PR。同時處理沒有遠端的 mini 分支：`codex/place-wrap-20261216`、`feat/gnews-story-circles-proto`、`memory/wrapup-20261211-blog-tags`。 | 每份修改都有遠端分支，或站主確認不要。 |

## H1. 台灣圖層

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| TERR-1 | 北極星:好用 | P2 | ready | 領土格下一批「狀態問題」。站主 2026-12-01 改方向：新屬性要回答「這塊地實際怎麼樣」（帶因果或後果，像土地安穩度），先定問題再倒推資料，不是把更多資料落格。第一批五題（人口增減、30 坪房子要幾年所得、在地工作量、室內避難收容量、本地發電÷本地用電）已隨 v2.53.0 上線（mini #1337、analytics #516，資料 20261201）。治安試算後不放（事件資料跨縣市斷層）。第二批兩題（老人照顧床位、公共運輸服務）與鄉鎮檔案 隨 v2.63.0 發版（mini #1478、analytics #582，資料 20261214）；介面名稱改「地方輪廓」，程式與檔名沿用 territory／h3_territory。站主 2026-12-14 發版後要求「繼續盤點資料，把各種面向做出來」。剩健康、糧食、空屋率、族群組成，以及 state-questions 表其餘題。名次一律寫方向（第 N 高／低），0 不排名。 | 候選與資料缺口在 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/state-questions-20261201.md`、`gap-sources-20261201.md`、`gap-fill-progress-20261201.md`（已在該 repo origin/master）。乙線補資料後可往前的：健康（病床本來就是鄉鎮級）、糧食生產（作物產量只有 114 年）、空屋率（倉庫已有鄉鎮版）。做法照這輪：analytics `pipelines/analysis/tw_h3_state/` 先試算（分布、固定樣本、全台圖、QA）→ 站主定口徑 → `tw_h3_grid/14_state_attrs.py` 附加欄位、新版號。First action：重新盤點各面向的現有資料與缺口，逐題試算。新題同時要進「鄉鎮檔案」（`16_town_profile.py`＋`townProfileModel.ts`）。 | 站主挑定的題目有試算 QA 與截圖；進領土格後既有屬性的值與前一版逐格相同；截圖給站主看過同意後合併。 |
| TERR-2 | 底線:資料正確 | P3 | ready | 小島（琉球、綠島、蘭嶼、澎金馬等 18 個鄉鎮）沒有 20 公尺 DEM 高程，人口加權高程算不出來，類型改由人口密度判斷（`unit_type_src`≠popw）。 | 2026-11-29 查明不是 GHSL 問題，是 DEM 在小島為 nodata，本機無法補。First action：找涵蓋離島的高程來源（如 NLSC 離島 DEM 或 Copernicus 30 m），評估精度後在 analytics `13_admin_cells.py` 接上。 | 18 個鄉鎮都有人口加權高程，QA 不再列出退回項，或在 QA 明列無法補的原因。 |
| TERR-7 | 北極星:AI | P2 | ready | 領土格缺口 #9 空品測站年均：12-01 環境部 API 共用額度（5,000 次／日）用完，未完成。來源 28202 月值（只有 API）。⚠️ 測站基本資料 6075 要重抓（12-05 清 worktree 時找不到下載檔）。 | 從 analytics 本機分支 `feat/gapfill-points-20261201`（wip 2f00b612，未 push；worktree 已於 12-05 移除，備份 bundle 在 `GIS/_worktree-backups/2026-12-05/taipei-gis-analytics.bundle`）開新 worktree，重跑 `pipelines/environment/air_station_annual/01_download.py`；用 data.gov.tw 頁面公開 key、不換 key 繞限流。年均不滿 9 個月標 missing；再做前端圖層＋截圖給站主看、registry、入倉。正本 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/gap-fill-progress-20261201.md` | 測站×年×測項年均入倉並有圖層；不足月數標 missing 不補 0；站主看過截圖。 |
| TERR-8 | 底線:資料正確 | P2 | ready | 避難收容處所（73242）資料品質與正本：倉庫已修成 5,973 列（pulse-data #178，倉庫 20261201T102133Z），但 (1) 領土格 QA 找到 133 筆座標有問題（苗栗苑裡、三義與桃園新屋全錯，有的落在臺北），我方只排除 27 筆範圍外；(2) 連江南竿、東引預計收容人數全填 0；(3) 20260922 版原始下載沒保留、processed 只在本機（`_worktree-backups/2026-11-24/…/emergency_response/shelters/20260922/`），沒有 S3 正本。 | 把 (1)(2) 寫進 pulse-data `registry/shelters.yaml` pitfalls（細節 analytics `data/processed/analysis/tw_h3_state_v0/QA_v2.md` Q5）；決定座標錯的要不要用地址重新 geocode；processed 上 S3 正本（ADR-0026）。正本 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/gap-fill-progress-20261201.md` | pitfalls 有兩項；S3 有正本；座標處理方式由站主定。 |
| TERR-9 | 待討論 | P3 | verifying | 台電機組發電量（power_taipower，S3 2026-06-05～11-30）與水庫每小時／每日營運（water_reservoir 04-18～、water_reservoir_daily_ops 04-21～）只在 S3，沒登記 registry、沒入倉；11-27～29 缺日（pulse-host IP 被擋，11-30 搬 VM）。水庫→供水鄉鎮對照仍沒有。 | **2026-12-17 opus-r8**：analytics #629（power_reservoir_daily 日檔＋對帳，8 passed）；registry 登記與入倉要寫 R2，待站主。Blocker：owner decision——要不要登記並做每日彙總表入倉（或只讓 AI 讀 S3）。欄位與範圍見 正本 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/gap-fill-progress-20261201.md` §11。 〔12/20 S2〕已做 11/15–12/14 本機試算，95 包取 88，6 日受影響。11/30 回收 11/29 的 205 筆小時鍵及 11/28 的 9 筆營運，已含在原彙總。上游缺口見 COL-PWR-WRA-1。水利署比對頁可另補 54 筆日資料（重疊 164 個有效欄值全同）。原單位萬噸另列，30901 四列未驗。禁止補成小時觀測。待決為日表登記、保留期、缺測提示和是否發 dev。 | 站主決定後：registry 登記＋每日彙總入倉，或明寫不做。 |
| TERR-11 | 北極星:視覺 | P3 | verifying | 領土卡「狀態」組畫面待修（2026-12-01 #1337 已知）：英文介面屬性名太長時主值折成兩行（要改共用 `src/components/featureInfo/shared` 的 Row）；淺色模式人口增減 −3%～+3% 一級偏淡；鄉鎮卡上半部雷達與等級格佔高，狀態組收合後仍要捲一次；電力全台圖不到 1% 的鄉鎮是最深棕色（站主 12-01 看過選擇維持）。另：圖例標題村里值屬性有「（村里值）」、狀態屬性沒有「（鄉鎮值）」；格子卡片內的「請放大」未加「或切到鄉鎮檢視」（面板與圖例已於 #1343 改）。大格 res6／5 不給狀態值是站主 12-02 的決定，不要改成自動切鄉鎮面或補大格值。 | **2026-12-17 opus-r8**：mini #1538（名稱 flex 0 0 auto、45%，數值不折行；CI 綠；截圖 Pulse圖片/2026-12-17_夜間UI驗收）；卡片高度未動；Row 名稱可換行、數值不折行（分支 fix/terr11-row-wrap），截圖與 PR 交夜間 UI worker；卡片高度未動。 First action：先修英文折行（Row 讓數值不斷行、名稱可換行），照設計規範截圖；卡片高度要動上半部版型，先出一個方案給站主看。 | 英文、日文鄉鎮卡主值不折行；截圖給站主看過。 |
| TERR-13 | 待討論 | P3 | conditional | 地方輪廓要不要多一個「政治」分類（站主 2026-12-15：「政治類做一個分類，我有在想是否要這樣分主題」）。目前定案：政治只放鄉鎮檔案第 11 段（最近一次得票、總統三屆折線、與全國差距），地圖不做政治屬性；刑案不放（12-15 再確認）。trigger：站主決定地方輪廓的主題分法。 | 候選與風險在 analytics `docs/topic-research/place_profile_aspects/aspect_master_20261215.md`「政治」段（只寫黨名與得票、不上陣營色、未提名不寫 0%、2026 為開票當晚統計）。First action：站主想好主題分法後，列政治分類可放的地圖屬性與呈現方式給站主挑。 | 站主決定做或不做；做的話有截圖經站主同意。 |
| TERR-14 | 底線:資料正確 | P3 | ready | 實價登錄 2025 全國成交筆數約只有 2024 的一半（11.6 萬對 22.8 萬；去重、排除特殊關係、已歸鄉鎮），逐月看自 2024-08 緩降、無季檔交界斷崖，原因未查（市場變化或申報落差）。鄉鎮檔案「房價五年變化」與逐年折線（#1510，資料 20261222）已在畫面註明。 | **2026-12-17 opus-r8**：查證：2025 成交筆數少約四成在原始檔就已發生，非去重／篩選；官方棟數未取到。First action：用內政部不動產資訊平台公布的 2024、2025 買賣移轉棟數對照本機筆數，並檢查 analytics `pipelines/analysis/tw_h3_state/q20_housing5.py` 的去重與特殊關係排除條件。 | 說得出差異來源（含數字），並更新鄉鎮檔案註記；若是本機漏算，修正後重產 town_profiles／town_details。 |
| TERR-15 | 底線:效能 | P3 | conditional | 鄉鎮檔案 `town_profiles_<tag>.json` 已約 3.0 MB（gzip 約 0.64 MB，上限 3.05 MB），每開一個鄉鎮檔案都要整包載入。trigger：下一次要再加鄉鎮題時。 | First action：把各題的輔助欄 x 與註記字串移到展開才載入的 town_details（或依段落拆檔），前端改按段載入；舊欄位顯示值要和現版逐字相同（townProfileDisplay 基準）。 | town_profiles <1.5 MB；顯示值基準測試全過；tp_layout_check 1440／390 通過。 |
| BR-6 | 底線:資料正確 | P2 | ready | Improve Business Registry geocoding without substituting company coordinates. | TGOS is the chosen source: p01/p02 backfill (analytics `690be1bd`) cut 202609 misses 2,600→2,421 with denominator 656,713 stable, ambiguous kept unresolved; LOCAL_ONLY. Next: decide whether to run further TGOS packs and publish a dated 202609 asset (ties to BR-C-202609) without overwriting 202608. | Misses decrease with denominator stable; unresolved reasons retained; published asset has new dated filename and checksum. [Company backlog](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md) |
| MC-5 | 底線:資料正確 | P3 | ready | Refresh static LST after the 2026 warm season. | Gate passed (not_before 2026-10-01); as of 2026-10-05 the latest product is still `urban_heat_lst_*_20260729` and production serves that build. Rerun the median pipeline for the full 2026 warm season, review color ranges, then publish a dated replacement. | Replaced asset has date/provenance and expected P2–P98 ranges. [Urban Heat backlog](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md) |
| TWL-5 | 北極星:好用 | P2 | ready | 第二批：三個 worktree／三個 PR（使用者 2026-10-29 同意分組，「晚點再來處理」）。 | (1) 災害暴露：G32 涼適點（177893，約 7,100 點是超商，要能篩公有）＋熱傷害縣市日統計（157637，需瀏覽器 UA、cp950）；G30 鄉鎮「戶籍人口 ÷ 避難容量」衍生層（分母不可用 `ds_demographics_population`，容量總數與內政部的差異要說明）。(2) 科技執法：G34 各縣市科技執法點位（約 18 縣市有官方清單，臺東 178734 經緯度顛倒）。(3) 水：G31 河段申報排放負荷（EMS_S_03，依河川×申報期聚合，證據類型 Reported）＋G29 雨水下水道〔2026-12-02 完成：`stormDrainage` 管線＋人孔依真實管徑 1:1 畫，臺北、桃園、嘉義市；mini#1361、analytics#526、pulse-data#190，倉庫 20261202T142051Z 入倉。剩：桃園只在 2021 版的 1,944 段未收、多孔管涵／箱涵寬度是單孔或總寬待確認、其他縣市未涵蓋〕。同時最多 3 個 worker，共用登記檔由主 agent 接線。 | 三個 PR 合進 develop、CI 綠、本機 dev 目視。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md)／[G30](../../../.gis-agent-system/roadmap/candidates/G30-disaster-shelter-civil-defense.md)／[G31](../../../.gis-agent-system/roadmap/candidates/G31-drinking-water-source-pollution.md)／[G32](../../../.gis-agent-system/roadmap/candidates/G32-urban-heat-exposure.md)／[G34](../../../.gis-agent-system/roadmap/candidates/G34-police-traffic-enforcement.md) |
| FIRE119-1 | 北極星:好用 | P2 | in_progress | 即時 119 案件＋警廣路況（站主限定；roadmap G52）。2026-11-16：18 縣市端點實測、9 項決策（路段中點＋點開高亮整條路、臺北保留模糊點、只到區用面量、新北醫院「送醫中」、全部站主限定、14 天＋S3 永久）；gp #244 mig 555 已套用；collectors #207＋#208 已部署 HiCloud VM（每分鐘，VM 保護：錯開、flock、timeout、systemd 200M、MemAvailable<150MB 跳過）。 | 〔2026-12-11：新北 `e.ntpc.gov.tw` 擋 HiCloud IP 約 23 天，站主決定 VM 設 `FIRE119_DISABLED=new_taipei` 暫停；要恢復就請新北解封或找替代來源，恢復後改成每 5 分鐘抓一次，不要換 IP 繞過。臺東 SSL 憑證過期、屏東切斷連線，都是上游的問題，只觀察〕 2026-11-16 mini #1069 合 develop（74094da0；`fire119Live`、`pbsRoadEventsLive` 站主限定，pulse-data #116 列 display-only）。下一步：**發版時上傳 `public/base_map/road_lines_20261116.pmtiles`（約 45 MB，已在 asset lock）**，上傳前點照畫但沒有整條路高亮與路長；`roadEvents` 事故脈動強化（建議，未做）；之後 A1/A2 對回。計畫與決策：analytics 分支 research/realtime-incidents `docs/topic-research/realtime_incidents/{PLAN,decision-log,sources-119,sources-traffic}.md`。  **2026-11-17**：`road_lines_20261116.pmtiles` 已上 S3 deploy-assets（大小與 sha256 回讀與 lock 一致），隨 v2.38.0 發版後由每日同步進 R2。 **2026-11-17**：`roadEvents` 事故脈動強調已合 develop（#1083，只算交通事故、救護類不凸顯；已隨 v2.40.0 發布）。 **2026-11-23 過期查證**：(1) S3 歸檔已正常（fire119、pbs_road_events 各 4 個 tar.gz，VM 11-23 03:33 成功），但 lifecycle 沒有這兩個的 archive-deep 規則、AWS_INVENTORY 也沒登記，見 COL-LIFE-1；(3) VM crontab 仍有每分鐘 vmstat 監測，`setup_cron.sh --no-monitor` 未跑（改 VM crontab 須同意）；(2) 11-17 已驗；(4) 倉庫 `20261117T065821Z` 未能查證（要站主 /mcp 重連）。健康：11-23 22:06 sources=8 ok=7、VM 可用記憶體 336 MB、無 OOM。新北市端點逾時見 NTPC119-1。 | 站主在正式站看得到 119 圖層（路段中點、行政區面量、新北醫院），非站主看不到；VM 一週內無 OOM、垃圾車耗時無變化。 |
| TWL-6 | 北極星:好用 | P2 | ready | 第三批：需要新 collector 的即時層（水利署集水區即時降雨 178988–178990、消防署災情與收容開設）。 | **2026-12-22**：水利署集水區雨量已由 collectors #297 開始存原始檔，前端未接；消防署災情與收容開設未做。 原阻塞「Zeabur 搬遷完成」已解除（2026-11-08 使用者確認 collector 已搬到新主機 pulse-host）。First action: 依 G29／G30 規格在 data-collectors 新增 collector，部署到 pulse-host。 | collector 上線、前端即時圖層接上。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md)／[G30](../../../.gis-agent-system/roadmap/candidates/G30-disaster-shelter-civil-defense.md) |
| TWL-15 | 北極星:AI | P2 | ready | G35–G37 合併後的接續工作（2026-10-31；G35–G37＋#791 已隨 v2.19.0 上線）。 | (1) ~~發版日上傳~~ v2.19.0 已上傳 `traffic_accidents_2025.pmtiles`（正式站 200）；但正式站 `fire_hydrants_national.pmtiles` 是 #771 舊版（sha 15341b1c…，主 checkout 為 #791 新版 6ed4d0b1…），程式已是 #791 → 台水約 14 萬點畫成「其他」灰。使用者 2026-11-02 選「換新檔名、隨下次發版」：`fire_hydrants_national_v2.pmtiles`（fix/tw-hydrant-v2，與本筆同一個 PR），**下次發版日上傳**，本機主 checkout `public/geo/`：`fire_hydrants_national_v2.pmtiles`＝#791 版（6ed4d0b1…，要上傳），`fire_hydrants_national.pmtiles`＝#771 版（與 S3 相同，上傳守門會略過；之後無引用可清）；舊版備份 `GIS/_worktree-backups/fire_hydrants_national.pr771.pmtiles`。(2) pulse-data registry 補條目：G35 6 筆、G36 5 筆＋消防栓全國（含台水 44642 來源與型式對照）、G37 7 筆＋`importantWetlandZones`（#791，25659 功能分區 578 面），並同步 analytics data-catalog `used_by_pulse_layers`。(3) 村里教育程度統計層：analytics 已有資料與 `docs/handoff/village-education-recipes.draft.json`，走 R2 發布。(4) 跳過的來源：地質敏感區 27744（RAR 需另解）、暴潮線 158145（GeoTIFF 需轉向量）。濕地功能分區已做（#791）。(5) 合併後目視 2026-10-31 已完成。(6) `statsRiceHarvest`（datasetId `rice_harvested_area_township`）section.theme 隨 #777 改了，MCP datasetLabels 要重產。First action: (1) 下次發版日上傳 v2 檔；(2) 開 pulse-data PR。 **健檢 2026-11-08**：只剩 (3) 村里教育程度統計、(4) 地質敏感區／暴潮線；(1)(2)(6) 可劃掉；證據：(1) 正式站 fire_hydrants_national_v2.pmtiles 206、manifest 已用 v2；(2)(6) pulse-data #57–#60 補登、MCP #100 重產。 | (1) 正式站 `?layers=fireHydrants` 台水點顯示地上式／地下式；(2) registry 測試綠、MCP 查得到；(3) 統計入口看得到；(4) 每項做或結案。 |
| TWL-7 | 北極星:AI | P3 | ready | 縣市×降雨情境的淹水高潛勢面積比例做成統計圖層。 | 資料已在 Supabase（G29 深挖時算出），尚未發布 R2 snapshot。First action: 依 statistics-layer-guidelines 走 pulse-layer-release。 〔12/20 S2〕已用 migration 093 和 096 試算，220 組僅 190 組深度齊全。逐組核正式面積與缺層，保留 NULL。 | 統計面板可選情境、資料來源總覽同步。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md) |
| TWL-17 | 北極星:好用 | P2 | ready | 台灣圖層待辦池：使用者說「做更多台灣圖層」時從這裡挑（2026-11-09 用 data.gov.tw 探索器快照全量反查各 repo 現況；快照自帶的 pulse 欄已過時）。A 級 18 組（P01–P18，例：臺鐵平交道、郵筒、土石流潛勢溪流、特定水保區、山坡地範圍、TEDS 排放網格、抗蛇毒血清）、B 級 22 組（P19–P40）、統計 10 名（S01–S10），分四個建議批次。**2026-11-09 批 1（P02、P03、P04、P05、P07、P09、P10、P11）已合 develop**（mini #967、analytics #335、pulse-data #86，待發版）；剩批 4（P19–P40 B 級、統計 S01–S10）。**2026-11-10 批 2＋3（P01、P06、P08、P12–P18）共 11 層已上線**（v2.35.0；mini #982、analytics #341／#342、pulse-data #95，倉庫 20261109T183223Z）；主 agent 代決項（P06 點源工廠模式、P01／P13／P14 部分上圖、P12 粗化、各層群組位置）使用者 2026-11-10 確認 OK；P01 平交道 801 處中 440 處上圖、P13 煙火 19 處中 10 處、P14 監理所站 37 處中 34 處（其餘查無可驗證定位）；P06 未收非道路與 NH3。待辦：(b) #104 時間欄修正後有 11 表無法自動驗證時間口徑（dioxin、飲水保護區、焚化爐、噪音、PM2.5 人工站、海水水質、RPI 河段×2、RPI 測站、污水廠、水質站），要人工抽看；(c) mapchallengeDay09UrbanRural 尚未登記 registry（另一 session 的圖層）。已處理：舊 ds_water_resources_debris_flow 撤出倉庫、Day 8 四層補登記（pulse-data #87，使用者 11-09 決定）。剩小項：郵筒 pickup_times 入倉被推斷成時間型別（7 筒雙時段只留第一個，地圖正常），要改 mini-pulse-gis-mcp build_warehouse 讀成字串再重發包，待使用者決定。 | First action：請使用者用編號挑項目或批次（批 1 計畫書可當範本：`.gis-agent-system/projects/2026-11-tw-layer-pool-batch1/`）；開工前對挑到的項目再比一次 mini `origin/develop` 的 manifest 與 pulse-data registry，並重打 data.gov.tw 資料集頁。做完在 G53 表格把狀態改成 ✅＋PR。<br>**2026-11-09 封存項併入**（原檔 [social-statistics](../../docs/archive/2026-11-09/features/social-statistics/backlog.md)、[tourism-layers](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）：28 個延伸候選另輪規劃；TO-5 每月快照重跑接半動態提醒 〔併入 FB-166：居家托育（保母）全國來源，放台灣圖層池〕 〔12/20 S2〕補查 27 個跨界涼適點及 8/25 熱傷害缺列。高雄交通無表定版。地方清冊仍需補基隆、彰化、嘉義縣、臺東、連江與 TDX，463 筆候選先驗前 10 筆，勿當全新資料。 | 挑定的項目上線（圖層＋registry＋分析倉庫）且 G53 表格狀態已更新；池子做完或剩下的全部標 ❌ 理由後關閉本列。[G53](../../../.gis-agent-system/roadmap/candidates/G53-tw-layer-pool-atlas.md) |
| TWL-18 | 北極星:好用 | P2 | blocked | 台灣圖層延伸批次（2026-11-20 起）收尾：B1–B8 已隨 v2.43.0 上線，剩 B9 TCCIP、N09 SEGIS 與倉庫舊版清理。 | Blocked: (1) B9 TCCIP 氣候推估網格要站主本人申請帳號；(2) N09 SEGIS 最小統計區要 STATCloud 加密請求碼，自動化拿不到；(3) warehouse-archive 刪舊版要等 latest 切換滿 24 小時（見 PROJECTS 有期限的事）。First action: 站主給 TCCIP 帳號後開 B9。 **2026-11-24**：(3) warehouse-archive 已 --execute（R2 只留 `20261122T050929Z`、S3 留 current＋previous，事後 dry-run 0 版待刪），剩 (1)(2)。 **2026-11-23 過期查證**：(1) warehouse-archive dry-run（未 --execute）：latest 已切換 32.5 小時；保留 current `20261122T050929Z`＋previous `20261122T033431Z`，R2 刪 4 版 39.6 GB、S3 刪 3 版 28.9 GB（共 68.5 GB）；dry-run 用的是舊 worktree 版本，--execute 前先把 `main-ro` detach 到 origin/main 再 dry-run 一次。(2) HiCloud VM tw-live-snapshots 03:27 cron 有跑，但本機保留 7 天，只有 11-22、23 兩天 → 「無到期日期」，S3 尚無歸檔，首次歸檔預計 11-30 03:27，之後才可把 pulse-data 三個 B8 S3 欄位由 unverified 改 exists；日報把 cdc_dengue_cluster 標「從未歸檔」是誤報，等 gis-data-collectors #225（`archive_lag_days: 7`）合併。 | 驗收：archive 後 R2 只留目前版；TCCIP 若做，網格層上線並入倉。正本 `../.gis-agent-system/projects/2026-11-20-tw-layer-extend/PLAN.md` |
| TWL-19 | 北極星:好用 | P2 | in_progress | 台灣圖層 12-01 輪收尾（菸害／便民據點／115 年事故已隨 v2.53.0；禁菸補點 #1360、事故表重發已合 develop）：(1) 道路挖掘施工——12-04 驗收完、上游與 mini（#1359、#1381 兩段式載入）皆已合 develop，待發版；mig 586 輕量模式已套用；RPC 點模式 308 ms 略超 300 ms，站主 12-04 決定之後與其他效能題一起處理（做法：點模式只帶上色／篩選欄位、popup 點了才抓單筆文字）；(2) 115 年事故＋臺中 A3 每月自動收集（站主 12-02 第 6 題甲：先出設計再問）。 | Blocker：(1) 12-05 高雄來源 27→3 筆複查（PROJECTS 有期限的事）；(2) 尚未設計。Next：(1) 發版後正式站目視、RPC 瘦身併入下一輪效能題；(2) 寫設計（57023／57024 滾動檔快照、臺中市警局逐月檔）給站主。計畫書 `.gis-agent-system/projects/2026-12-01-tw-layers-tobacco-civic/` 〔2026-12-16：高雄複查結論＝來源夜間清空（01:05 GET 回 0 筆），收集器可疑門檻只擋剛好 0 筆，12-15 22:23 來源回 1 筆就一次關閉 52 件、隔天 09:53 全部當新案；blocker (1) 改為：可疑判斷門檻要改（例如筆數相對上一輪驟降也沿用），要先給站主看〕 〔2026-12-16：站主同意改門檻；collectors #280 已合 main（30c19ab）並部署 VM：本輪 < 上一輪 30% 且上一輪 ≥ 10 筆判可疑、連續 6 次才接受〕 | (1) 正式站可見、高雄複查結案；(2) 設計經站主拍板。 |
| TWL-20 | 待討論 | P3 | ready | 臺北以外的地下管線開放資料（2026-12-06 站主問「其他縣市有沒有像臺北這麼詳細的」，實抓檔頭查證）：(1) **臺南**：data.gov.tw 系列（122508 等約 15 類，工務局）標 WMS，但 `soa.tainan.gov.tw/Api/Service/GetGis/<uuid>` 實際是 WFS 2.0（`maps.tainan.gov.tw/server/services/Hosted/year_*_111/MapServer/WFSServer`），GetFeature 拿得到向量＋與臺北同一套 utilityex 欄位（管徑、材質、起訖埋深、設置日期、壓力、管理單位）；供氣管線 33,024 段；民國 111 年版、EPSG:3857 3D。(2) **桃園**：工務局 16 筆（149658 瓦斯、149665 自來水等 8 類＋人手孔），opendata.tycg 下載是 RAR 內 SHP（PolyLineZ、TWD97），只有類別碼／識別碼、無管徑材質埋深（瓦斯 51,064 段、自來水 93,606 段，2022-02）；其餘 6 類未抽看。(3) 臺中只有污水竣工管線、嘉義市只有雨水；新北、高雄等在目錄（12-01 同步）與網搜都沒有開放管線圖資（高雄有內部流通要點，需申請）。(4) analytics `docs/topic-research/utility_pipelines/research-note.md` §3c 寫臺南「WMS→放棄」是錯的，待更正。臺北原有工作在 GIS/mini-taipei-pipeline。 | **2026-12-17 opus-r8**：research-note 更正開 analytics #631；臺南主機今晚連不上，typeNames／hits 估量未做；做不做待站主。Blocker：owner decision——要不要做臺北以外的管線圖（臺南最接近臺北細節，可做爆炸圖等；桃園只能畫位置）。First action：先更正 research-note §3c；若要做，臺南 WFS 逐類列 typeNames＋resultType=hits 估量，再決定 PMTiles 範圍。 | research-note 已更正；站主決定做或不做（做則圖層上線並入倉，不做則關閉本列附理由）。 |
| FB-034 | 底線:授權 | P2 | ready | 〔demographics-statistics〕到 data.gov.tw 確認授權後更新來源卡措辭 | 原檔：[demographics-statistics](../../docs/archive/2026-11-09/features/demographics-statistics/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-045 | 底線:資料正確 | P2 | ready | 〔environment-layers〕RPI 河段 87 段 review_flags 待 analytics 人工複核回寫 | 原檔：[environment-layers](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| TWL-22 | 北極星:AI | P3 | ready | 大型崩塌地點（largeLandslideSites）入倉可分析：目前登記為 DISPLAY_ONLY（2026-12-11 圖層上線，pulse-data registry `large_landslide_sites`）；站主 2026-12-11 說之後做。 | First action：在 pulse-data registry 補 warehouse 區塊，走發包組裝（ADR-0023，流程見 layer-onboarding）；欄位語意（日期是影像區間、RI 單一時點、site 155 含堆積區、low_slope 17 處）要隨表帶註記。 | 倉庫有該表、`layer-status.csv` 的 largeLandslideSites 不再是 display_only／dataset_not_in_warehouse，`check:warehouse-gate` 基準減 1。 |
| TWL-23 | 北極星:好用 | P2 | in_progress | 台灣路跑／馬拉松／單車／三鐵活動與路線圖層（2026-12-15 站主開題）。站主拍板：(1) 先做 2026 年（活動、單車、路線都是），看效果再往回補到 2015；(2) 全馬與國際認證賽事照簡章描線（RideWithGPS 也照簡章描、只留連結），只上信心高／中且與官方距離差 ≤5% 的路線（12-16 由 4% 放寬），其餘只放起點；(3) 民間平台只抓列表欄位並連回原頁，不轉存簡章圖；(4) 固定自行車道沿用 `cyclingRoutes`；不用 Strava／Garmin 個人軌跡；封路公告只當描線輔助。 | 進度 2026-12-16：2026 台灣活動 597 場（起點場地級 530、低精度 26、無座標 41）；135 場全馬／認證賽事都沒有官方 GPX（計時公司、OSM、ctyeh 皆無），可上圖路線 8 條（描線 6＋站主匯出的 Google 我的地圖 2：臺南國際馬、板橋馬）。analytics 分支疊層 p1（PR #605 待合）→p3→p4→p5（P5 重找真正路線圖進行中，未 push）；草稿圖層 mini `.worktrees/sports-events-draft`（draft/sports-events-2026，不合併）。Next：P5 收尾 → push p3～p5 開 PR → 草稿補正式上線項（pulse-data 登記、layerRegistryKeys、nginx／deploy 清單、R2 上傳要站主同意、篩選 i18n、空心點圖例）→ PR 到 develop。 | 活動點位層＋可信路線層上線，在 pulse-data 登記更新契約並入倉；正式站可見。 |
| TWL-24 | 北極星:好用 | P3 | ready | 小型路跑／單車活動的路線（TWL-23 第一版只放起點；2026-12-15 站主要求記下來之後做）。 | 先在 TWL-23 挑 3–5 場 2026 年小型活動試做，看效果與工時後，再決定要全面數位化還是只做交管公告反推得到的部分。 | 小型活動有路線的比例與作法經站主拍板，並照該作法補齊。 |
| TWL-25 | 北極星:好用 | P2 | in_progress | 通用「活動在台灣哪裡發生」收集系統（2026-12-16 站主提出，從 TWL-23 擴大）：把賽事、國軍營地、競選活動這類「找出某些活動發生在哪」的工作固化成標準流程——每日或排程（可放 VM）偵測新活動、記內容與狀態（預告／報名中／已結束／取消）、地點名稱轉座標（OSM→Google 批次→內政部 TGOS 批次，結果累積成可重用的地點字典）、標在地圖上。來源分三類：政府開放資料、民間企業平台、國內外網路搜整。運動賽事是第一個主題。 | 過夜 2026-12-16 完成（analytics `research/activity-sourcing`，未 push）：D1 既有案例盤點、D2 43 個來源（新：觀光署活動檔、運動部 i運動 API）、skill `activity-sourcing`、共用件 `src/activity_sourcing`（活動格式、狀態、共用地點字典＋階梯、去重、快照比對，pytest 69 綠）、運動賽事每日管線 `pipelines/activity/sports_events`（六來源→1,058 活動（971 有座標）、同日重跑 diff 0）。計畫書 `.gis-agent-system/projects/2026-12-16-activity-sourcing/PLAN.md`（本機分支 plan/activity-sourcing-20261216）。Next（站主拍板）：push＋PR、地點字典待查 88 筆送 Google（站主 `!` 跑）、HiCloud VM 每日 06:30 部署與 S3 原始快照、接 pulse-data 登記與 Pulse 圖層；之後把選舉／藝文改用共用件。 | 站主拍板方法論收納形式；至少運動賽事一條管線依此流程每日或每週自動更新並上圖。 |
| LVR-1 | 底線:資料正確 | P2 | blocked | 實價登錄最新一季 115S3（2026-07～09 申報，官網 ZIP 16,619,746 bytes＝本機 `data/raw/real_estate/raw_zip/lvr_landcsv_115S3.zip`；115S4 未發布）轉 TGOS 上傳批次（2026-12-16 開題）。網站點位只到 2026Q1；115S2 批次 9 月已產，p03 未回收。季別是申報季，會混入舊交易；地號另走 NLSC。 | Blocker：owner action——取回 Drive 封存 `analytics-data/intermediate/tgos/real_estate.tar`（576,491,520 bytes、md5 6fd877647f87573ff51717924182bf15；瀏覽器下載 file id `1Ek69VNrRgu6duHOQJ89xAWVHR2Cft0oN`，或 `! rclone config reconnect gdrive: --auto-confirm`，rclone token 12-16 已過期；Drive 連接器無法傳 576 MB）。產批次的 `02d_build_tgos_batch.py`、`02c_geocode_parcels_nlsc.py` 沒進 git，在 analytics stash untracked commit `f31ae782f`。流程正本 analytics `data/processed/real_estate/STATUS.md` §3（未追蹤）。First action：還原 tar 到 `data/intermediate/tgos/real_estate/`，照 §3-1～3-3 做 115S3。 | `upload/tgos_115S3_full_*_pNN.csv` 產出且格式與 115S2 p01 一致（CP950、每檔 ≤10,000），扣掉 cache／L1／115S2 已排隊地址；STATUS.md 有 115S3 執行紀錄；02c／02d 進 git。 |
| BIZREG-1 | 底線:資料正確 | P2 | blocked | 工商登記月變動檔（2026-12-16 查證）。(1) 月清冊 data.gov.tw 6047／6049／6668／6670 最新 2026-10，2013 年起每月仍可下載（monthly_roster README「上游只列最近兩月」是錯的，待更正）；本機只到 202608。(2) company_stock 118 檔現為 202612（12-03 更新），每月覆蓋不留舊版；已存 202606／08／09（Drive 封存 `analytics-data/raw/business_registry/company_stock.tar`），202610／11 已無法取得。 | Blocker：owner decision——A 補 202609、202610 清冊＋抓 202612 存量，產「9→10 月事件檔」與「9→12 月存量比對」（推薦）；B 再加 2013 起歷史清冊全抓。⚠️ 202612 存量約 2027-01 初會被覆蓋，要在那之前下載。工具：analytics `pipelines/business_registry/run_monthly.py`。 | 站主選定後產出事件檔與比對檔（analytics 本機），README 錯誤更正並 commit。 |
| BIZREG-2 | 待討論 | P3 | blocked | 每日公司異動檔：GCIS API `4347A009-6489-4F19-AC79-78F366BE7976`（公司資料異動查詢，每小時更新，`$filter=Change_Of_Approval_Data eq <民國7碼>`，`$top` ≤1000）。12-16 實測 12-15 有 336 家、12-01 有 703 家；只回統編＋名稱，細節要用統編再查；以「最後核准變更日」索引，之後再變更就會從原日期消失，無法回補，只能往後逐日抓。另有每日解散（#57）、商業每日歇業（#59）、商業異動（#19 測試）未實打。 | Blocker：owner decision——推薦先寫腳本在本機手動試抓一週，看筆數與速度再決定要不要上 VM 排程（上 VM 另需同意）；或不做、只用月清冊。晚一天開始，那天的資料就抓不回。 | 站主決定；若做，有一週逐日檔與筆數紀錄，並決定排程位置。 |
| FB-092 | 底線:資料正確 | P2 | ready | 〔landslide〕崩塌地處理面積離群值釐清 | 原檔：[landslide](../../docs/archive/2026-11-09/features/landslide/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-133 | 底線:資料正確 | P2 | ready | 〔terrain-vector〕TV-2 坡度解析度精細化（現 100m 低估陡度） | 原檔：[terrain-vector](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-177 | 底線:資料正確 | P2 | ready | 〔i18n〕少數上游公車站英文名錯誤（例：財政部印刷廠→Dalijian library） | 原檔：[i18n](../../docs/features/i18n/ROADMAP.md)。依據：未見修正紀錄；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-184 | 底線:資料正確 | P2 | ready | 〔waste-collection〕表定動畫改沿路網（OSRM stop-to-stop，BL-17／Phase 4.2） | 原檔：[waste-collection](../../docs/features/waste-collection/research/roadmap.md)。依據：handoff.md 寫明目前直線插值會穿越建物水域，BL-17 未做 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| ARTS-CAT | 底線:資料正確 | P3 | ready | 藝文活動 category 1–19 來源代碼補官方對照。 | 查證 2026-11-09：`src/research/artsEventsOwnerDataset.ts` coverage 仍寫「category 為未對照的來源代碼」。原文：[culture-layers](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)。 | 代碼對照有官方出處，倉庫與 popup 顯示中文類別。 |
| FWY-1 | 北極星:視覺 | P2 | verifying | 國道車速回放前端圖層（高公局門架每 5 分鐘車速，看板 #118）。 | 〔2026-12-02 完成：mini #1354 合 develop（8fc9b4d），長期時間條每日塞車量長條＋點一天展開成當天（STANDARD §5 共用），資料讀 R2 `data.itsmigu.com/freeway-gantry/v1/`（43 天種子，`pulse-secret-run replay-seed-r2`）；站主 12-02 定：一次展開一天、不做跨日連播。已隨 v2.54.0 發布（CHANGELOG）。先確認正式站目視紀錄，缺項才補驗。後續：分享網址帶狀態、手機版、假日捷徑（見 PR #1354）〕 | 圖層在 develop：可拉時間軸回放、最近 4 天有「初步數字」標記、來源顯名正確；四鐵則齊備。 |
| FWY-5 | 北極星:視覺 | P2 | verifying | 國道看板文字回放圖層（高公局 motc20 CMS 每 10 分鐘快照；計畫書 .gis-agent-system projects/2026-12-02-freeway-layers 階段 A #2；沿用候選池舊編號）。 | 〔2026-12-03 完成：mini #1372 合 develop、analytics #528、collectors #263（當時未部署）、pulse-data #193（DISPLAY_ONLY＋登記）；R2 `freeway-cms/v1/` 種子 06-02～12-02 184 天（`pulse-secret-run cms-seed-r2`）。站主 12-03 定：獨立圖層依類別上色、popup LED＋前後一小時、沿線看板面板、先不入倉、全台一片橘接受、與車速回放撞色不改、看板點擊優先、LED 每行 10 字平均分兩行＋常用詞表。已隨 v2.55.0 發布（CHANGELOG），12-11 VM 已換版，R2 193 檔已核對（PROJECTS 12-06～08 結果）。下一步查 VM 連三日自動寫入及 R2 index，再核正式站目視；built=0 不算新產包〕 | VM 每日產包連 3 天 ok、R2 index 日期前進；發版後正式站目視。 |

## H2. 多國圖層

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| REL-NEXT | 北極星:好用 | P2 | conditional | 下一版發布。歷史版本查 CHANGELOG 和最近發版 STATUS，不沿用舊的分支同步結論。 | **2026-12-22 站主**：修正與 Monitor 新分區做完後一起發。 **2026-12-22**：正式站 v2.70.0。下一版會帶 Monitor 新分區（#1604）；時機見 PROJECTS 收尾計畫。 owner decision：下一版時機；發前列 `origin/master..origin/develop` 合併 PR，有範圍外 PR 先問站主。 | 正式站版號＝新版（`pulse-facts prod`）。 |
| SEA5-WH-1 | 北極星:AI | P2 | conditional | 東南亞五國的表（含 SG、MY、TL 的 WDPCA 保護區）只發包到 pulse-data，分析倉庫還沒重組，AI 查不到。網站不受影響。 | Trigger：PROJECTS 2026-12-21「何時重組進分析倉庫」那列（REL-NEXT）站主拍板重組，或有人先重組。Owner：Claude。First action：重組並過 `warehouse:gate` 後，各國抽一張表用 MCP 查；`warehouse:upload` 要站主同意。 | 新 MCP process 下五國各至少一張表 `pulse_find_data` 找得到、`pulse_sql` 筆數等於 `_manifest.json`；柬埔寨兩層地形（PNG）維持只顯示。 |
| SEA5-RASTER-1 | 北極星:好用 | P2 | ready | 東南亞五國延後的網格與大檔圖層（站主 2026-12-18：「下一輪，但要記得要做」；追蹤票 pulse-board #145）。東帝汶：地形 C003、地表溫度 C027、GloFAS 淹水 C118、樹冠高度 C129；馬來西亞：建物、地形。 | First action：讀 analytics 五國 `docs/topic-research/<國>_opendata/layer-mapping/outcomes.csv`，列出因 raster 或大檔記 HOLD 的概念，逐項估檔案大小，給站主一張可做清單。落地照 country-landing §5f，上傳前先看截圖。 | 清單每項都已上線，或在 outcomes.csv 記 HOLD／DROPPED＋原因；#145 關閉。 |
| MAR-3 | 底線:資料正確 | P2 | verifying | Explain AIS points whose displayed position violates geographic intuition. | Local browser clicked MMSI `994163329` near inland Tucheng; check raw coordinates, vessel/AtoN class, timestamp and upstream semantics before changing filters or geometry. | Each sampled inland point is classified as legitimate AtoN/static report, upstream bad coordinate, or transform bug; any required filter/fix has a reproducible test and denominator impact. [Global maritime backlog](../../docs/archive/2026-11-09/features/global-maritime/backlog.md) |
| EA-1 | 底線:期限 | P2 | conditional | 英格蘭 EA Pollution Inventory 授權一年到期（2026-10-29 起算，2027-10-29 自動終止）。 | Trigger／not_before：2027-10-01（到期 2027-10-29 前）；owner：使用者決定續期或下架，Claude 執行。First action: 確認 EA 是否續期或改發新年度檔；不續就刪 `reference.world_gb_ea_pollution_inventory` 資料並下架 `gbPollutionInventoryEngland`。⚠️ 圖例數字（2,544／1,693／851／8 處郵遞區號定位）寫死在前端，重新匯入時要一起改。 **健檢 2026-11-08**：OWD-4 搬 owner-data 後下架步驟要改寫。 | 到期前已續期換資料，或已刪資料並下架。 |
| KRH-1 | 北極星:好用 | P3 | ready | HOLD 兩層：C101 廣域淨水場、C117 생태자연도。 | 淨水場：地址名冊用 Nominatim 補座標，點位級命中只有 1/42，需另找座標來源。生態自然圖：KOGL 3（可商用、禁改作），全國 0.8–2.7GB、江原道單檔 614MB，等 Zeabur 主機搬遷後處理。First action: 搬遷完成後在 analytics 重評體積與切圖方式。 **2026-11-10 多國跨夜**：2026-11-10 重評：C101 淨水場 OSM 只對到 2/42、其他來源要金鑰（或使用者同意用 Google）→ 維持 HOLD；C117 生態自然圖要「一層多檔」新設計，且 KOGL 3 禁改作、低縮放簡化算不算改作未定 → 延後，等使用者決定。詳 analytics south_korea PLAN §3 w9。 | 兩層各有可用座標／PMTiles，或在 analytics PLAN §3 註明放棄原因。 **2026-11-10 使用者決定「做」**：C117 生態自然圖（一層多檔）與 C086 垃圾排出資訊（無座標，只能行政區表格或彈窗）都要新設計，先出設計稿給使用者看再實作；C101 淨水場維持 HOLD。 **2026-11-10 設計稿拍板**（https://claude.ai/artifact/3HbEoZF2C5Huw4xgwCKsR5，截圖 `.gis-agent-system/projects/2026-11-multi-country-night/shots/kr-design/`）：C117 選 A＝原樣幾何、依시·도分 17 檔按視窗載入、z10 以上才顯示，拉遠用既有提示卡（需新做「一層多檔」）；拉遠簡化版等 A 上線後再談（要先判斷算不算 KOGL 3 改作）。C086 選 B＝有資料的시군구標淡色、點選 popup 依排出日分組列規則（星期格子新元件要先登記 spec）；只寫到市的 15 列（例 수원시）套用到該市所有區。未查證：C117 等級 9 意義、EcoBank 全量下載是否要登入；C086 行政區要做正式代碼對照（名稱只對上 207／222）。First action: analytics 先下載 C117 全量與 C086 代碼對照，再開 mini 實作。 |
| KRW-6 | 北極星:好用 | P3 | verifying | 南韓第 8–10 波發版後驗收，第 11 波另待 data.go.kr key。 | 依 PROJECTS 南韓後續：第 8、9 波隨 v2.35.0 上線；第 10 波 #1042、#1050 已隨 v2.38.0 發布，私有圖磚已上傳，11-17 十表入倉。只補正式站目視、站主權限和各波驗收證據，不重傳。名稱、過期許可、偏移座標保留並加註。 | 每波照 PLAN §3 填 PR、驗收與 HOLD。 |
| IDW-2 | 北極星:資料正確 | P2 | in_progress | 印尼資料端問題（**repo：taipei-gis-analytics**；規格在 mini #1240 說明）：(1) `id_conservation_forest` 的 `area_km2` 取自來源 `kh_shapekm`，15,792 筆中 6,501 筆是 0（另 1,111 筆 <0.0005），應改由幾何以等積投影重算；(2) `id_outer_islands` 的 `kabkota_big`／`province_big` 混了行政代碼前綴，應拆成代碼欄與名稱欄；(3) `id_parks`／`id_sports_venues` 的 `area_km2` 只留 5 位小數，各有 21／236 筆變 0，建議存 `area_m2` 或留 7 位小數。 | **2026-12-17 opus-r8**：analytics #630 改程式（測地面積、代碼分欄、7 位小數）；本機無原始檔未重跑，重下載＋重跑＋重發 PMTiles（寫 R2 須站主）待做。First action：在 analytics 開 PR 修 pipeline 並重發 PMTiles（上傳 S3／R2 須站主同意）；前端目前把 0 當缺值不顯示，不會顯示錯誤數字，但保育林 6,501 筆面積資訊是缺的。 | 三項重算後保育林面積 0 的筆數降到真正的 0；外圍小島代碼與名稱分欄；公園、運動場地小面積不再變 0。 |
| RAWARC-1 | 北極星:效率 | P3 | ready | 研究原始下載檔進 S3：2026-11-23 新增 `pulse-secret-run raw-archive`，泰國 2,656 檔已封存 `analytics-raw/<主題>/th/2026-11-23.tar.gz`（25 包，約 1.1 GB）。ADR-0026 前綴與 journal 已補（gis-agent-system #85）。未做：(1) 只核對檔數與上傳後大小，沒有下載解壓驗證；(2) 其他國家（菲、越、中等）的原始檔是否也要封存未決定。 | **2026-12-17 opus-r8**：pulse-secret-run 沒有 S3 下載子指令、本機原始檔已清，抽驗需站主帳號下載小包。First action: 抽一包下載解壓比對檔數；(2) 問站主。 | 抽驗通過、站主對其他國家有決定。 |
| IEGTFSR-1 | 北極星:好用 | P3 | blocked | 愛爾蘭 GTFS-R 即時運具 C008：NTA key 已到手並驗證（832 輛／次、每 60 秒限 1 次；CC BY 4.0 對即時資料未明說）。 | **2026-12-17 opus-r8**：查證：data-collectors 沒有愛爾蘭／英國即時 collector，卡住；要不要排待站主。Blocked on 即時運具 collector 批次排程：與英國 BODS 公車一起評估 pulse-host 負擔。First action: 評估兩者合計負擔後排 collector。 | collector 上線並確認即時資料授權口徑。 |
| VNW-1 | 底線:資料正確 | P3 | ready | 越南環境監測站 (106.446, 11.136) 有兩筆地址寫 Tây Ninh，點卻落在胡志明市境內。 | **2026-12-17 opus-r8**：查證：兩站在上游就是同一座標（envisoft 來源錯）；自行定案：popup 標「來源座標與地址不一致」、不排除，analytics 加 coord_flag，等下次越南重發一起做。 2026-11-16 v2.37.0 正式站目視發現。First action：查 envisoft 原始資料這兩筆的座標與地址，判斷是座標錯、地址錯，還是 2025-07 改制後的行政區名對不上。 | 修正或在 popup／圖例註明來源座標與地址不一致。 |
| JPW-1 | 底線:資安 | P3 | blocked | `jp_welfare_facilities`：`name` 欄含居宅訪問型保育個人姓名與地址，未入倉。R2 上無引用的 `ds_world_jp_welfare_facilities` 資料包站主決定「留著」，等遮蔽版再處理，不要再催刪。 | Blocker：analytics 產遮蔽版（去除個人姓名與地址）。 | 遮蔽版入倉；舊資料包等遮蔽版後再處理。 |
| FB-058 | 北極星:視覺 | P3 | ready | 〔global-climate〕GC-9a 海溫＋波浪上圖（使用者 9-29 決定要做；需先查 CMEMS 授權、NaN 遮罩、深度） | 原檔：[global-climate](../../docs/archive/2026-11-09/features/global-climate/backlog.md)。依據：#456 只是 docs；src 無 cmems_sst；先過授權（底線:授權） 〔併入 FB-057：等壓線噴流海溫波浪上圖，與 GC-9a 同屬 global-climate 擴充〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-074 | 底線:資料正確 | P2 | ready | 〔jma-live-layers〕JMA-8 海冰色票改官方圖例（12 月） | 原檔：[jma-live-layers](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)。依據：觸發 12 月 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| GLOBE-1 | 底線:資料正確 | P2 | ready | 地球總覽（mini #1341，已合 develop、未發版）補實測：(1) 開海流時點台灣應出簡介卡；(2) 開全球地震＋風場時點地震點應出地震資訊；(3) 私人畫面與 AI 移動鏡頭時總覽不出現；(4) 真機開著風場時點國碼標籤（測試用瀏覽器按放相隔超過 1 秒會被當成點空白）。 | 2026-12-01 實測時電腦過載跳過，目前只有純函式測試與程式邏輯。First action：下次發版前在 develop 本機站各點一次並截圖。 | 四項都有瀏覽器實測紀錄；有問題另開列。 |
| GLOBE-3 | 北極星:好用 | P3 | verifying | 地球總覽簡介卡的代表圖層在英文／日文介面顯示中文名（例如日本的火山警戒、解析積雪深）：現有翻譯回退行為，缺譯名。 | **2026-12-17 opus-r8**：mini #1537：卡片打開時先載 layers.<cc>（根因），全國家檢查補 33 層名；日文卡片未目視。First action：列出 `countryHighlights.ts` 所有圖層在 en／ja 缺的名稱並補上。 | en、ja 介面的簡介卡代表圖層都是該語系名稱。 |
| GLOBE-4 | 北極星:AI | P3 | verifying | AI（MCP）把鏡頭飛到縮放 <3 後，地球總覽要等使用者下一次手動移動地圖才出現。 | **2026-12-17 opus-r8**：mini #1536：AI 移鏡頭停穩後卡片照常出現。First action：查 `useGlobeOverview` 的觸發事件為何漏掉程式移動鏡頭的結束事件；注意規格原本要求「AI 移動鏡頭途中不出現」，只修停下來之後。 | AI 飛遠停穩後總覽自動出現；途中仍不出現。 |
| GLOBE-5 | 北極星:好用 | P3 | verifying | 地球總覽手機兩個小問題：(1) 點 chip 轉國家時，國家落在簡介卡後面一部分；(2) 展開底部面板時簡介卡關閉，收回面板後不會回來。 | **2026-12-17 opus-r8**：mini #1536：手機點 chip 國家不被卡片蓋住。First action：(1) 轉國家時把鏡頭中心往上偏移卡片高度的一半；(2) 記住被面板關掉的國家，收回時還原。 | 手機兩項都修正並有截圖。 |
| GLOBE-6 | 待討論 | P3 | verifying | 地球總覽的海外領地跟著母國上色（阿拉斯加、夏威夷、法屬圭亞那、荷屬加勒比），實際上那些地方不一定有資料。 | **2026-12-17 opus-r8**：mini #1536：切片實數查證，荷屬加勒比無資料不上色、斯瓦巴標未確認（待站主確認標法）。Blocker：owner decision：維持現狀，或把領地從母國切開（切開後算不算有資料要另定）。 | 站主有決定並照做。 |
| CMP-1 | 北極星:好用 | P3 | ready | 跨國圖層對照表接進網站（11-23 清單 C1，站主當時說要做，一直沒進待辦）：依 analytics 各國 `layer-mapping/concepts.csv` 的概念編號，讓使用者看到「台灣的 X 在日本對應哪一層」。 | First action：出設計稿（放在哪、怎麼從地球總覽簡介卡或比較模式進入）給站主看。換國家時圖層跟著換、外國圖層搜尋等 CMP-1 做完再開列。 | 設計稿經站主同意並上線。 |
| CMP-2 | 北極星:好用 | P3 | ready | 國家涵蓋矩陣（國家 × 主題，11-23 清單 C2）：一眼看哪國有哪類資料。2026-12-01 設計稿已算過一版資料（https://claude.ai/artifact/DDagV7WaCpTosAH7ed7UqY）。 | First action：決定放在地球總覽（例如說明列的入口）或獨立頁面，出設計稿給站主看。 | 設計稿經站主同意並上線。 |
| WORLD-SKI-1 | 北極星:效率 | P3 | blocked | 把日韓公開滑雪三層（jpSkiAreas／jpSkiRuns／jpSkiLifts、krSki*）併進全球滑雪層（worldSkiAreas／worldSkiRuns／worldSkiLifts）；日韓 Skimap.org 站主限定層（jpSkiAreasSkimap、krSkiAreasSkimap）保留。2026-12-02 站主選「甲」：這次先並存，之後另開 PR 併掉。 | Blocker：全球層上線（PR 合併並發版）。Next step：移除日韓公開三層與其 registry、倉庫條目（pulse-data jp_／kr_ski_*，已入倉要先評估倉庫表的下架）。 | 切到日本不重複畫雪場、雪道、纜車；倉庫計數不重複（全球層為 DISPLAY_ONLY，日韓倉庫表移除或改由全球層分國碼入倉後不雙算）。 |
| WORLD-SKI-2 | 北極星:視覺 | P3 | ready | 日本放大到 z9 以上時，全球（及日韓）滑雪層的初級雪道綠色（#22c55e）和 jpForestOsm 森林面的綠色是否撞色，待實測（2026-12-03 截圖只拍到 z6，未驗 z9+）。 | First action：開 jpForestOsm＋worldSkiRuns 在長野（約 137.8E／36.7N）z9／z11 截圖；撞色就把初級雪道色或森林色其中一個調開。 | 兩層同開時 z9 以上初級雪道線在森林面上看得出來。 |
| JPSNOW-1 | 內容:挑戰日 | P3 | conditional | 日本雪場「雪況穩不穩」標註（Day 1 計畫 D 項）。 | 站主 12-04 決定先做日本現況與歷史、穩定度延後。Trigger：站主說要做穩定度。Owner：主 agent。First action：重讀計畫書 `.gis-agent-system/projects/2026-12-04-day01-jp-ski-snow/PLAN.md`（本機分支 plan/day01-jp-ski-snow）穩定度段，用測站逐冬 30 季算變異係數或少雪季比例，提案給站主。 | 雪場 popup 有穩定度等級與算法一行說明，站主看過截圖同意。 |

## I. Agent／MCP 分析

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| MC-7 | 北極星:AI | P3 | ready | 2026-12-01 新入倉 10 國（NO、EE、NL、CH、LU、US、PR、GU、TH、ID）只有國名與搜尋詞（MCP #136），沒接行政區界與人口分母，行政區排名與每人比率回「未涵蓋」。 | First action：各國第 0 波行政界與人口已發包，接進 MCP `warehouse/admin_tables.py` 的 boundaries_admin（會改差異表，組裝須站主同意）。 | 各國問一題「哪個區 X 最多／每萬人」有答案且與倉庫一致。 |
| AG-2 | 北極星:AI | P2 | verifying | 牧場資料包重發後的搜尋與幾何驗收。 | WH-NEXT 記錄 12-06 已重發。12-16 pulse_find_data「畜牧場」首筆 livestock_ranch，標題正確。MCP origin/main 的 datasetLabelOverrides.json 仍有牧場項；先測移除後的排名與淹水面交集，再處理覆寫。 | 重建後搜「畜牧場」第一名是點位資料且標題不是「肉品拍賣」；刪掉 `datasetLabelOverrides.json` 的牧場項後測試綠；淹水面交集不需要 MakeValid 也正確。 |
| CAT-1 | 北極星:AI | P2 | verifying | Restore verified upstream lineage for the 6 Global Maritime layers still declared `catalog_missing`. | **2026-12-17 opus-r8**：併入 DCAT-1 的 analytics #632＋mini #1540（AIS／GFW 6 層升 verified）；Fishing Effort 產生程式未找到，lifecycle=planned。In taipei-gis-analytics, define authoritative catalog entries and dataset ids for AISStream current vessels, GFW vessel presence, hourly grid, hourly tracks, fishing effort and SAR unmatched detections (none in `docs/data-registry.yaml` as of 2026-10-05); then bridge those exact ids in the Pulse manifest. | Data Source Overview reports 0 `catalog_missing` for these layers; every bridged id exists in the analytics catalog; the cross-repo `upstreamRegistry` catalog test runs without the worktree skip and stays green. [Global maritime backlog](../../docs/archive/2026-11-09/features/global-maritime/backlog.md) |
| AG-15 | 北極星:AI | P2 | verifying | 外國入倉基礎：行政界＋人口分母，先做英國。 **2026-12-01 實跑**：英國 LAD 361 區 `pulse_region_rank` 每十萬人（ONS mid-2025）通過；剩英國第 1 層（構成國）無界線與人口、加拿大界線未入倉。 | **2026-12-17 opus-r8**：MCP origin/main：GB 第 1 層仍無 boundary、CA 兩層都無 boundary；要 analytics 產界線→pulse-data 發包→倉庫組裝（寫 R2 需站主同意）。**2026-11-13 多國盤點**：英國已完成（MCP #106、pulse-data #92；倉庫 20261110T084641Z 有英國 LAD 361 區界＋ONS mid-2025 人口），但還沒實跑 `pulse_region_rank` 排名驗收。剩：英國第 1 層（構成國）countries.json 未設 boundary；加拿大界線表 `ca_admin_boundaries` 尚未入倉（人口 `ca_census2021_population` 已在倉）。南韓、愛爾蘭拆到 MC-KRIE。First action：實跑英國排名與人均一題；加拿大界線表發包入倉後補 countries.json。題庫回歸測試這輪暫不跑（使用者 2026-11-08）。<br>**2026-11-09 封存項併入**（原檔 [agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）：OSM 步行網路可重現 build、snap／unreachable、拓撲驗證（P0-E 與步行 pilot 共 6 項） | MCP 對英國回得出行政區排名與人均，不再回「未涵蓋」；加拿大同。 |
| MC-6 | 北極星:兼容 | P3 | verifying | 跨國行政區表補英文名（`boundaries_admin.name_en` 台灣、日本目前全空）。 **2026-11-24**：#118 已合 main：台灣縣市（5 碼）與鄉鎮市區（8 碼）英文名接內政部地名譯寫表；**村里未做、日本未做**。 | **2026-12-17 opus-r8**：MCP #142 補台灣 6 筆（COALESCE 現行譯名；倉庫實測 368/368），下次組裝生效；日本另案。Owner: mini-pulse-gis-mcp `warehouse/admin_tables.py`。First action: 台灣接內政部羅馬拼音 CSV（analytics `place_name_romanization_moi`），日本接國土數值情報或 geoBoundaries 英文名。 **2026-12-01 已生效**：倉庫 20261201T080321Z 組裝時放行 boundaries_admin（站主同意組裝）；台灣既有工具四題新舊一致。覆蓋：縣市 22/22、鄉鎮 362/368（98.4%），缺頭份市、員林市、新竹市東區／北區／香山區、高雄市三民區（改制或新設的名稱對不到譯寫表）。剩：補這 6 筆對照後下次組裝生效；日本英文名另案。 | 兩國 name_en 非空率 >99%，重組倉庫後台灣既有工具輸出不變。 |
| FB-128 | 底線:資料正確 | P2 | ready | 〔statistics-comparability〕取得交通曝險分母（VKT）後才談事故風險 | 原檔：[statistics-comparability](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-155 | 底線:授權 | P2 | ready | 〔viz-library〕4 食品價格指數原料授權查證後才開放分析卡 | 原檔：[viz-library](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)。依據：使用者 09-28 決定暫不公開 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| SAI-1 | 北極星:AI | P2 | ready | 站上 AI 接分析倉庫：設計文件已出（mini #1136，[DESIGN.md](../../docs/features/site-ai-warehouse/DESIGN.md)）。 | 站主 2026-11-23 決定（最低限度）：只接 3–4 個參數化工具（附近、範圍內計數、縣市排名）；訪客自備金鑰；先只開站主；不開自由 SQL；複雜分析交 Claude Code／MCP。實作未開始。First action：依 DESIGN.md 開第一個工具（附近）的實作分支。 〔併入 FB-023：預設模型檔位改中階，併入站上 AI 設計 Q6〕 | 站主登入後 AI 面板能呼叫 3–4 個參數化工具；無自由 SQL。 |
| WH-S2-FOOD | 北極星:AI | P2 | ready | 蔬果、毛豬、四種食品指數由 S2 附庫轉入可更新的分析資料。 | 私有 dev 內含三表，五張新增表仍為 inferred。核 10 筆異常、規格豬重疊、152 筆低覆蓋（含 FPI 115 日），決定增量與保留期。 〔12/21〕重驗蔬果 34,713 組、毛豬 18,500 列（20 市場）、食品指數 14,484 列。補基期、修訂規則，同版重跑不可增鍵，低涵蓋日不判異常。 | 抽三品項對帳，低覆蓋有提示，休市與缺報分開。 |
| WH-S2-TRANSIT | 北極星:AI | P2 | ready | 九系統軌道站班次、港埠運量補缺。 | 私有 dev 保留 524 站鍵與 2025 年港埠。核台鐵 3243、3245、3247、3249 與各系統基準日。港埠 2026 截止未明先限 2025。 〔12/21〕2025 dev 25 列含 3 列全國、22 列分港。8 列缺 port_uid（CMA、KTA、OWP、SHL、和平工業港、苗栗 MLI、蘇澳 SUA、麥寮工業港），僅用代碼替代港名並略拆項會剩 19 組。按港名、期間、指標、單位、範圍及拆項核 25 列不誤併。2026 的 23 列暫不納入。班次 524 鍵尖離峰加總一致，另核運量 231 列缺站碼與年月粒度。 | 未配對明列，班次對帳，全國和港別不可重加。 |
| WH-S2-MATCH | 北極星:AI | P2 | ready | 補村里教育分母、別名及缺登記對照。 | 教育 22 筆缺值與 2 筆界線待核。27 項別名已對 7 項，剩 20 項按來源鍵和期間查。46 項有條件資料按需求驗，18 項保留暫緩。 〔12/21〕村里年度人口 77,811 列中 77,809 列年齡加總不符，先查欄位映射，逐年分里對帳並列例外，不補零。 | 7,728 里可比值維持一致，逐項有正本或暫緩原因。 |
| WH-S2-DEV | 底線:資料正確 | P2 | blocked | 七表 dev 接線與授權。S2 證據在 Mini .local/pulse-night-20261220/results/S2/MORNING.md。 | 私有 dev 20261220T085100Z 為 29 表測試版，七表語意見 pulse-data e437a19（PR #250）。待設 dev 專屬讀取端與初版指標，禁共用正式 latest。owner decision 為對外發布範圍。核 EduGis、雲林、宜蘭、OSM。六表舊清冊仍標未入倉，測速清冊仍掛舊表，保留歷史。 〔12/21〕以留存遠端清單核 30 件鍵、大小、ETag 和本地 SHA，尚未以雲端 MCP SQL 驗讀。五張試算表維持 inferred，先核更新契約。 | 核對版本、登出清除、權限、CDN、點擊、年份與遮蔽，未授權不改正式。 |
| WH-NEXT | 北極星:AI | P2 | ready | 倉庫 `20261206T051743Z`（12-06）已做 ① 撤法國基地台空表 ③ 國小學生數別名 ④ 牧場重發包；② 已驗公車標題（pulse_find_data 已顯示靜態資料）⑤ 地震事件包（要先唯讀從正式 DB `live.earthquake_events` 重匯出再發）；⑥ 刪 MCP `datasetLabelOverrides.json` 的牧場覆寫（現在可刪）；〔結果 2026-12-06：⑦ registry 變更已合 pulse-data #199（7a7857c）〕；⑧ 海洋污染 1,872 筆已發包並合 pulse-data #217，站主 2026-12-14 決定先不重組，重組前倉庫仍是 1,821 筆；下次組裝另會帶進 112 張新表（MT 52、CH 24、FI 16、NO 11、JP 9，12-14 盤點），package-cache 約 10 GB，先確認磁碟 | **2026-12-22 站主**：同意重組；切正式前先給站主看結果。 **2026-12-22**：實測倉庫仍是 12-06 版，近兩週新圖層 AI 都查不到；排在兩週計畫第二週。 12-16 MCP 公車標題已驗，不重發；先查地震時間來源及牧場覆寫（AG-2），12/20 已授權本機重組，未授權切正式。 〔12/20 S2〕本機 20261219T172000Z 共 1,924 表，27 題通過。12/20 已允許私有 dev。全量版仍在本機，owner decision 待決為正式切換。地震 13 筆疑似 8 小時差待重發，賽事 ACT-sports-4ee467c907 日期待核。覆核 8 表仍 inferred、六表語意附錄、分母與不可見項回歸。正式切換前另核磁碟、備份及整庫回退。 〔12/21〕1,932 條候選校驗、附庫 26 個關聯列數重驗一致。完整 1,924 表只在本機，禁止用私有 dev 的 29 表子集取代全庫。 | 新版倉庫公車標題、地震時間正確；MCP 無牧場覆寫且標題正確。 |
| COUNTRY-MCP-1 | 北極星:AI | P2 | verifying | 讓 MCP 查得到奧地利、芬蘭、丹麥。〔結果 2026-12-06：MCP #138（國家清單 23 國＋三國擴充欄位）、#139（人口分母 boundary_column，讀界線表 population，市鎮層往上加總）已合；倉庫 `20261206T123030Z`（1324 表）上 R2，derived.admin 三國 OK：AT 9／2,092、9,215,956 人；FI 18／292、5,622,045 人（2025 年底）；DK 5／99、6,044,001 人；正式 MCP 已重建到 a2e231c〕 | **2026-12-22**：再測「國小學生數」：正確指標排第一但只有 0.56 分，低於門檻 0.7，仍列為次要候選。 **2026-12-17 opus-r8**：查證：國小學生數 relevant 仍空（0.55<0.7），法芬丹與四國每萬人排名未測。12-16 pulse_find_data「國小學生數」的 relevant 為空，education_county_statistics.student_count 只列為第一個候選，尚未通過。另驗法、奧、芬、丹各國排名與每萬人。倉庫重組保留預設 derive（neighbors、semantics、admin）。 | 四國各一題 `pulse_find_data`／`pulse_region_rank`（含每萬人）實測通過，「國小學生數」第 1 筆命中縣市教育統計。 |
| AI-1220 | 北極星:AI | P1 | ready | AI GIS 自由提問與追問。12-20 Codex 主機已驗 23 工具登記、跨表運算與完整 Mini 地圖讀回。Claude Code 驗到連線。 | 本機工具仍依賴指定快照及啟動器。先在隔離環境用未公開答案的新題驗兩端模型選表，再評估 MCP 開發分支和可攜式安裝。正式站另見 AI-1201。 | 兩端各從口語新題與追問實算，核對來源、分母、反例及地圖值。錯誤、缺資料、撤權均不得沿用舊圖冒充新結果。 |
| AI-1220-VIZ | 北極星:視覺 | P2 | ready | 將國小周邊事故比較擴充到人口、醫療和商圈。 | 現有比較欄位只支援固定時段與半徑，儲存限同分頁。先定義可比較時間、空間單位、分母與來源，確認跨分頁保存的權限和期限。 | 至少一個新主題可在桌面及手機雙向選取、切換條件、回原視圖。驗小樣本、缺值、零值、來源、撤權與重開。 |
| AI-1220-MCP | 底線:資安 | P1 | conditional | 多人 MCP 排隊原型僅驗合成資料，20 客戶、2 worker 上限。 | Trigger：準備外部試用時。先核對 OWNV-1，分離公用資料與站主權限，用獨立測試身分驗 Linux 隔離、配額、取消、重試及成本。 | 客戶間不可互讀結果、憑證或站主資料。重啟及撤權後仍隔離，量測重型查詢延遲、記憶體與溢出拒絕。通過前不邀客。 |
| AI-1220-SL | 北極星:AI | P2 | conditional | Slack 研究助理已驗合成事件與模擬傳輸。 | Trigger：同意啟用測試工作區後。先定最小 scopes、簽章、防重放、資料可見性、靜默時間與停用流程。 | 限測試頻道驗 thread 追問、換地區、取消、重送去重、撤權與無發現不推播，不能外洩站主結果。 |
| AI-1201 | 北極星:AI | P2 | ready | AI 跨夜（12-01）後續：(1) 正式站分頁實測 VP-12 自動重新取景、MCPD-2 兩個 session 的 wh-1 各自讀回；(2) 站主限定即時層（119、警廣）端到端實測：gateway f7134e8 已部署、v2.51.0 已上線，站主登入允許 Agent 連線後用 `pulse_live_read` 讀 fire119Live；(3) 最佳設點第二期：路段封閉情境（先驗自架 Valhalla 能否繞開封閉區）、拉桿左右放分析結果（mini＋MCP）；(4) 停擺影響第 1 名「可馨居家護理所-樹林區」座標落在淡水，疑來源定位錯。 | 計畫書：`.gis-agent-system` 分支 journal/ai-overnight-20261201 `projects/2026-12-01-ai-overnight/PLAN.md`；設計 D2 文件同目錄。 | (1)(2) 實測紀錄寫回本列；(3) 各自開 PR；(4) 查證後修來源或註記。 |
| OWNV-1 | 底線:資安 | P2 | conditional | 站主限定 18 張表放在 R2 倉庫：MCP 開放他人使用前必須先處理。 | 使用者 2026-11-10 選「維持，只要外人拿不到」。Trigger：決定讓站主以外的人使用 MCP 之前。owner：使用者決定時程、Claude 執行。相關：站上 AI 接倉庫設計 [DESIGN.md](../../docs/features/site-ai-warehouse/DESIGN.md)（mini #1136，等站主 Q1–Q7）。First action：`wh_catalog.visibility` 欄要有真值（現在 713 列全是 `owner`，沒有鑑別力），引擎端依身分擋；站主資料包移到私有儲存。 | 非站主身分查不到這 18 張表，資料包不在公開 R2。 |

## J. 前端技術債與效能

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| DEP-1 | 北極星:開發系統 | P3 | conditional | 釘住版本的套件：mapbox-gl `<3.19`（3.26 起 mapbox-pmtiles 圖層 0 要素、3.25 交通面圖層畫面不同）、satellite.js 5.x（7.x 打包 INVALID_TLA_FORMAT）、TypeScript `<6.1`（typescript-eslint 8.74 peer）、pbf 4／@mapbox/vector-tile 2；dependabot 都已 ignore（#1437／#1439／#1445）。 | trigger：mapbox-gl 有必要的修正或安全更新、或 typescript-eslint 支援 TS 6.1+。owner：站主決定時機。First action：mapbox 先評估換掉 mapbox-pmtiles（改用不依賴 mapbox 內部 API 的 PMTiles 載法），再用基礎建設 24 層要素數（3.18.1 基準 376,730）與交通 61 層截圖逐版比對。 | 升級後瀏覽器要素數與截圖和 3.18.1 一致，dependabot ignore 對應移除。 |
| VPB-23 | 北極星:好用 | P3 | ready | popup 來源列「Source information pending」的剩餘範圍（VPB-20 #1058 之後）。 | 2026-11-16 從 VPB-20 拆出：(1) `sourceFooterCoverage.test.ts` 的基準清單還有 433 層在屬性全空時會顯示待補（多數 feature 自帶來源欄，實際受影響層數未算）；(2) `indicators`、`socioeconomic`、`spatialEconomy` 共用面板未補（後兩層在 `InfoModal.tsx` 有來源句可引用）；(3) 4 層在測試環境無法渲染、沒掃到：`busCrowdingSim`、`busCrowdingSimVehicle`、`freewayTdcsSim`、`transitAccessGrid`。**注意**：#1058 合併後，其他開著的新圖層 PR 要先合 develop 再重跑 CI，可能被這支新測試擋下（基準清單只能刪不能加）。First action：先算 (1) 實際受影響層數。 **2026-11-16 v2.37.1 正式站目視**：觀光三層（活動、景點、餐廳）popup 底部仍顯示「Source information pending」，列入本列剩餘範圍。 | 基準清單縮到只剩確認自帶來源欄的層；三個共用面板與 4 層有出處或註明理由。 |
| POPSRC-1 | 底線:授權 | P2 | ready | popup 來源搬到圖層「說明・來源」後的剩餘 141 種 popup：圖層側找不到機關＋授權，popup 仍保留一行來源（清單在程式常數 `POPUP_SOURCE_PENDING`）。分兩類：(a) 約 82 種 popup 逐筆讀資料欄位、沒有授權常數（日本 47 種：水資源、自然公園、醫療、照護等；福利 9 種；Global Fishing Watch 5 種；橋梁、養殖、全國比較統計 `regionalStatistic`）；(b) 59 種 popup 本身也沒寫任何來源（法院、檢察署、停車場、測速照相、日本鐵道與學校等）。 | 2026-11-23 站主決定 popup 只放必要資料、來源與說明放圖層側，先補圖層側才可拿掉 popup 來源（mini 分支 `feat/popup-source-to-layer-info`，來源表 `src/data/layerSourceInfo.data.ts`）。First action：逐層查機關、資料名稱、授權與連結（pulse-data 登記簿、analytics data-catalog md、原始下載頁），查得到的補進來源表並從 `POPUP_SOURCE_PENDING` 移除，查不到的列出原因先給站主看。與 VPB-23（popup「來源資訊待補」剩餘範圍）有重疊，做時一併核對。 | `POPUP_SOURCE_PENDING` 只剩逐筆來源不同且整層無法歸納的層，每層註明理由；其餘 popup 不顯示來源列，圖層側有機關＋授權。 |
| RV-F039 | 北極星:視覺 | P3 | verifying | 消防局／港口 3D 柱不跟圖例類別篩選（review F039，2026-11-06 修正輪暫緩：跨多檔）。 | **2026-12-17 opus-r8**：mini #1542（共用 categoryFilter3d；消防／港口／發電 3D 都跟圖例；CI 綠；港口與發電未截圖）。First action: 讓 3D 柱的資料來源吃同一個 category filter（參考 2D 點層的 filter 寫法）。 **健檢 2026-11-08**：合併一列。 〔併入 RV-F045：發電機組光柱不跟圖例篩選，與 3D 柱同法一起做〕 | 圖例取消某類別後 3D 柱同步消失；有測試。 |
| RV-F026 | 北極星:視覺 | P2 | ready | 愛爾蘭 `ieOffshoreRenewables`、`ieSeabedSurveyCoverage` 缺點／面切換（map-layers V-5；review 2026-11-10 F026）。使用者 2026-11-10 選在 Mac 做。 | First action: analytics 產兩個 `_points.pmtiles`（每面一個面內代表點，z4–10），`build-public-assets-lock.py add` 後上傳 S3 deploy-assets，再在 `repPointLayers.ts` 登記（family `krData` 同類路徑）。 | 兩層有「樣式（點位／面）」選單，點模式可點出同一 popup；layerConsistency／golden 綠。 |
| RV-F022 | 北極星:好用 | P3 | blocked | R2 降雨 manifest 不含空圖觀測，空幀後仍顯示上一張雨量（review 2026-11-10 F022）。 | Blocker：上游 collector 要在 manifest 為空圖觀測加帶時間戳的標記（跨 repo 契約，上游先改）；之後前端選到空幀時隱藏。 | 空幀時段地圖不顯示舊雨量；有測試。 |
| RV-F079 | 底線:資料正確 | P3 | ready | gis-platform #235 的 migration 546 可重跑性。 | **2026-12-17 opus-r8**：查證：gis-platform #232／#235 掛 5 週，546 有 8 個 DROP 未帶 IF EXISTS；待站主決定補 IF EXISTS 再合或關掉。12-16 #235 仍開啟，0b371b15 的 546_drop_frozen_static_tables_info.sql 有 8 個 DROP（2 函式、2 view、4 表）未帶 IF EXISTS。先確認是否已套用；已套用的 migration 不追改。 | #235 合併前 DROP 皆可重跑。 |
| TRAIL-1 | 北極星:效率 | P2 | ready | 候選：過去日期的軌跡改讀每日檔，只有今天走 RPC。 | 公車過去日期改讀 S3／R2 每日檔（`trails/bus/<date>.arrow` 已有，S3 缺 10-01）；查船舶、航班、觀光接駁有沒有同樣每日檔。先調查再出方案給使用者（使用者 2026-11-09：「可以優化也最好」）。 〔併入 AR-14/15：船與公車軌跡改讀 CDN 加工檔，與過去日期改讀每日檔同一題〕 | 方案經使用者同意後實作；過去日期不再打 RPC。 |
| SBE-5 | 北極星:效率 | P2 | verifying | `get_alert_series_24h`（告警 24h 序列）、`get_er_wait_total_14d`（急診 14 天）改預算表；衛星分類表與 `p_entity_type` 函式慢的原因待查。 | **2026-12-17**：get_er_wait_total_14d 改預算表（mig 588）已套用正式庫，anon 實測 0.6 ms；其餘項照舊。 **2026-12-17 opus-r8**：唯讀實測 get_er_wait_total_14d 約 838 ms；gis-platform #291（588 預算表，CI 綠；回傳小時集合有小差異：只回完整小時；舊 RPC 只回 302／336 列，缺的約 35 小時是 12-09 23:30～12-11 11:00 上游擋境外 IP 的已知事件；get_alert_series_24h 實測 160 ms 不改），待站主套用。照 R1–R5（docs/supabase-optimization.md §0）出 gis-platform migration。 〔併入 SAT-PERF-1：衛星分類 view 讀取偏慢，與 SBE-5 同屬 RPC 預算表改造〕 | 冷快取 <300ms，pg_stat_statements 不再出現在慢查詢清單。 |
| FB-041 | 北極星:兼容 | P3 | ready | 〔embeddable-map〕EM-12 Protomaps 字型／sprite 自託管 | 原檔：[embeddable-map](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)。依據：basemapStyle.ts 仍指 protomaps.github.io | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-067 | 底線:資料正確 | P2 | in_progress | 〔imagery〕IMG-rain-history-label 雨量 2026-06-05 前日期顯示「無資料」而非 0 | **2026-12-22**：雨量載入失敗時會顯示成「沒有資料」，修正在 mini #1562，未合。 **2026-12-17 opus-r8**：mini #1539：雨量圖例接上觀測時間、起收日前無資料、依時距逾時；空窗用中性文字（分不出沒下雨或沒收到）；併入雨量柵格空狀態派工（與 COL-PRECIP-1 前端停更標示同一件）。 原檔：[imagery](../../docs/archive/2026-11-09/features/imagery/backlog.md)。依據：未見對應 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-120 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-10 單日模式遇資料斷層整片空白，需 fallback 或明示無資料 | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：未見 PR；符合「缺資料不當 0」原則 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-130 | 底線:資料正確 | P2 | in_progress | 〔statistics-comparability〕醫療 PARTIAL、住宅 STALE、年度錯配的可見說明 | **2026-12-22**：PARTIAL 但筆數齊全時不提示，修正在 mini #1587，未合；文案沿用「地區齊全，部分項目未納入」。 **2026-12-17 opus-r8**：程式已有 disclosure／availability（STALE 說明、PARTIAL 分子分母、學年與年底錯配說明），只剩正式站目視。原檔：[statistics-comparability](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-135 | 底線:資料正確 | P2 | ready | 〔tourist-shuttle〕TS-2 GPS 點與路線距離 gate（>500m fallback） | 原檔：[tourist-shuttle](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| VIZ-3 | 北極星:視覺 | P2 | ready | 配色第三階段：前兩段沒涵蓋的層。 | 剩 15 個面、2 個點、約 24 支 hook 寫死暗色、手寫圖例、淡底圖 44 個共用色層與約 73 個自繪點層；第一、二段截圖只驗過 4 層。 | 上述各類有處理或登記例外，暗／淡底圖抽樣截圖。 |
| VIZ-8 | 北極星:視覺 | P3 | ready | 多年份並排剩餘細項（村里層、區名補縣市、鍵盤選取、存量型月份規則、4 期留白）。 | **2026-12-17 opus-r8**：VIZ-13（區名補縣市）＋VIZ-17（4 期留白）→ mini #1545；剩 VIZ-12 村里層、VIZ-14 鍵盤、VIZ-16 月份規則。 〔2026-11-30 大清理：VIZ-12、VIZ-13、VIZ-14、VIZ-16、VIZ-17 併成本列，原文〕 **VIZ-12** 多年份並排：村里層開放。｜需要簡化的村里邊界檔放 R2 後才能開放；目前村里層不提供並排。First action：產簡化村里邊界、量檔案大小與載入時間。｜驗收：村里統計層可開多年份並排，載入時間可接受。 ／ **VIZ-13** 多年份並排：區名補縣市。｜目前只顯示鄉鎮名，同名鄉鎮（例如兩個「東區」）分不出來；需要鄉鎮→縣市對照。｜驗收：並排視窗的區名帶縣市，同名鄉鎮可分辨。 ／ **VIZ-14** 多年份並排：鍵盤逐區選取。｜目前只能滑鼠移入或點選；補鍵盤逐區移動與選取。｜驗收：只用鍵盤可逐區選取並看到各期數值。 ／ **VIZ-16** 多年份並排：存量型指標往年取月份規則檢討。｜存量型指標（如人口占比）往年是否優先取與最新期同月份的資料，規則要檢討。｜驗收：規則寫定並套用，圖上期別說明與取用月份一致。 ／ **VIZ-17** 多年份並排：4 期時視窗下方留白。｜勾滿 4 期時視窗下方仍有留白，版面要調。｜驗收：4 期時版面填滿、無多餘留白（暗／淡底截圖）。 | 各細項依原驗收完成或個別移出。 |
| VIZ-15 | 北極星:視覺 | P2 | ready | 統計資料目錄過期與逾時：高負載時小圖載入逾時。 | 目錄 60 秒過期重抓＋每檔 12 秒逾時，機器負載高時並排小圖會逾時，主地圖也受影響。First action：重現並量測，檢討過期時間與逾時設定。 | 高負載下並排小圖與主地圖不再逾時，或逾時有明確提示與重試。 |
| VIZ-9 | 北極星:視覺 | P3 | ready | 比較模式 P2 剩餘細項（靜態圖層分左右、Agent 設側別、右圖底圖、古地圖不同年代、只作用左側的功能、圖例側別、Esc 結束）。 | 〔2026-11-30 大清理：VIZ-18、VIZ-20、VIZ-21、VIZ-22、VIZ-23、VIZ-24、VIZ-25 併成本列，原文〕 **VIZ-18** 比較模式 P2：靜態 PMTiles／GeoJSON 圖層分左右。｜範圍與風險見 [compare-mode DESIGN](../../docs/features/compare-mode/DESIGN.md)「P2」。｜驗收：靜態圖層可放左／右／兩側。 ／ **VIZ-20** 比較模式：Agent（MCP）能設定側別與右側期別。｜P1 的 Agent 只作用在主地圖（左），不能設側別或右側期別。｜驗收：Agent 可把圖層放到指定側並設右側期別。 ／ **VIZ-21** 比較模式：右圖另選底圖。｜P1 右圖沿用主地圖底圖。｜驗收：右圖可選不同底圖。 ／ **VIZ-22** 比較模式：古地圖左右不同年代。｜目前古地圖只能放左／右／兩側，兩側同年代。｜驗收：左右可各選不同年代的古地圖。 ／ **VIZ-23** 比較模式：量測、右鍵選單、定位、Agent 結果、3D 圖層只在左側的行為。｜這些功能在比較模式只作用在左側，要決定是否支援右側或在 UI 明示。｜驗收：各功能在比較模式的行為有決定並落實。 ／ **VIZ-24** 比較模式：只在一側的古地圖圖例加側別註記。｜古地圖只放一側時，圖例沒寫是哪一側。｜驗收：圖例標出左／右。 ／ **VIZ-25** 比較模式：Esc 結束比較。｜目前只有焦點在把手上時按 Esc 才能結束比較。｜驗收：焦點在地圖或其他地方時 Esc 也能結束（不和其他 Esc 行為衝突）。 | 各細項依原驗收完成或個別移出。 |
| VIZ-6 | 北極星:視覺 | P3 | ready | 點密度剩餘細項（疊面量對比、圖層順序、一點＝N 規則、攔截點擊、真機效能）。 | 〔2026-11-30 大清理：VIZ-27、VIZ-28、VIZ-29、VIZ-30、VIZ-31 併成本列，原文〕 **VIZ-27** 點密度：疊在其他面量圖上的對比。｜點密度疊在其他統計面量圖上時沒有對比處理（比例圓有空心圈），點可能和下層填色混在一起（mini #1016 已知限制）。｜驗收：點密度疊在面量圖上暗／淡底都看得清楚（截圖）。 ／ **VIZ-28** 點密度／比例圓：圖層順序。｜`beforeCircles()` 先找比例圓層；一層從點密度切比例圓再切回點密度後，新開的統計面可能蓋到點上。First action：改成取樣式堆疊中最底的比例圓／點層（mini #1016 已知限制）。｜驗收：來回切換呈現方式後再開統計面，點仍在面之上（有測試）。 ／ **VIZ-29** 點密度：「一點＝N」改用各期最大總量。｜目前 N 只看本期（含細項）總量，換細項（例如年齡層）時 N 會變；人口類逐年不跨級距（mini #1016 與原規格不同處 1）。｜驗收：同一層換期別與細項時 N 不變，圖例一致（有測試）。 ／ **VIZ-30** 點密度層攔截下層點擊。｜點密度把面量填色改成 visible＋透明度 0，可重疊模式下會攔下底下面量圖的點擊，由上層的面開 popup（mini #1016 與原規格不同處 2）。｜驗收：開點密度時點擊下層統計面仍開下層 popup，或明訂行為並登記例外。 ／ **VIZ-31** 點密度：真機效能量測。｜目前只在無 GPU 的 headless（SwiftShader）量過：鄉鎮戶籍人口 46,446 點、計算約 180 ms、主執行緒最長 18 ms、平移約 19 fps（非真機）；村里約 360 ms。｜驗收：桌機與手機真機量計算時間與平移幀率，結果記錄，不足的開新列。 | 各細項依原驗收完成或個別移出。 |
| LTT-1 | 北極星:好用 | P2 | ready | 長期時間條：1a（mini #1121，manifest `longTerm` 欄位）、1b（#1127，時鐘標記、火災事件點時間條、一次一條時間軸）已隨 v2.43.0 發布。 | 待查證：共機架次、全球事件的涵蓋期間查不到，未登記 `longTerm`。其餘圖層逐類登記見 `docs/features/longterm-time/STANDARD.md`。 | 查證涵蓋期間後登記 longTerm，或標明不適用。 |
| RCM-1 | 北極星:視覺 | P3 | verifying | 樹高圖層 raster-color 寫法與 PRINCIPLES 對齊，並清掉 urban-heat-lst 的過時說法（原在未合併的 PR #762，2026-11-10 搬入）。 | **2026-12-17 opus-r8**：mini #1541（只改文件：changelog 註記、PRINCIPLES 登記 canopy 例外；程式改物理值仍待做）。2026-10-30 查證：canopy（`overlayRegistry.ts` canopy 段）把 `raster-color-mix` 輸出正規化到 0–1（係數 6.375＝255/40、range `[0,1]`），stop 不是物理值，和 `.claude/memory/PRINCIPLES.md`「stop 一律寫物理值」不一致；地表溫度圖層用物理值（係數 51＝0.2 K×255）是對的。另外 `docs/features/urban-heat-lst/changelog.md` 還留著已被推翻的早期係數說法。First action: 決定 canopy 改成物理值寫法（mix `[255/k,0,0,min]`、range `[min,max]`、stop 寫公尺）或在 PRINCIPLES 登記例外；changelog 舊說法加註「已推翻，見 handoff.md」。 | canopy 改完後像素取樣驗收顏色與舊版一致（golden 通過）；PRINCIPLES 與實作一致；changelog 不再誤導。公式：gis-map-kit 卡 05-11。 |
| PERF-GATE-1 | 北極星:效率 | P3 | ready | 開站下載量只有報告、沒有上限，變胖不會被擋。 | **2026-12-22 站主**：設門檻，超過基準 10% 就紅。 owner decision：要不要設門檻。2026-12-22 用同一量法（gzip 9）算正式站：2.99 MB，比 11-24 基準 3.47 MB 少約 14%，所以不急。做法：`size:entry` 超過基準 10% 就讓 CI 紅。 | 門檻上線並用一次故意變胖的分支驗過，或站主決定不設。 |
| PERF-RPC-1 | 北極星:效率 | P3 | conditional | 巡檢 12-22 有 3 條查詢平均 1.1～1.7 秒，超過 1 秒上限，但各只有 6～8 次樣本。 | Trigger：連續 3 天出現。之後用 `/check-rpc` 逐條看。 | 平均低於 1 秒，或登記例外。 |

## K. 產品舊決策（Monitor、情報等）

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| MON-FEEDS | 底線:資料正確 | P1 | in_progress | Monitor 台水停水、河川警戒與桃機預計異動僅開發版可讀。 | **2026-12-22 站主**：三源接好後和修正同一版發，不先隱藏上線。 **2026-12-22**：三源在正式版會整塊隱藏，不會出現空卡。可先不接後端就發版，待站主決定。 將資料集 6050、36692、177644 轉為後端採集與唯讀介面，保留來源時間與失敗狀態。流域界由 ASSET-1 追蹤。 | 非 DEV 建置能讀三源，斷線與空值分開，流域界校驗通過。 |
| MON-HISTORY | 底線:資料正確 | P1 | ready | 災防回放的日期索引與按日查詢不一致，缺收件及修訂史。 | 對 2026-12-18、19 跨午夜案例核發布、有效、取消與保留時間，保存版本。 | 索引差異可解釋；回看不洩漏未來修訂，到期和解除分列。 |
| MON-QA | 北極星:兼容 | P1 | verifying | Monitor 分割模式已有 Chromium 與模擬撤權結果，待實機及登入驗收。 | **2026-12-22**：#1604 已合 develop（CI 綠），未發版；正式站仍是舊版 Monitor。另有水情修正 #1607 待站主決定。 正式發布前驗 Safari、讀屏、鍵盤、地圖返回、登入後撤權與快取，對照候選版請求數及延遲。 | 最新基準 CI 綠，附實機版面、權限清除與效能紀錄，完成視覺複核。 |
| MON-WATER | 底線:資料正確 | P2 | ready | 水情只有同流域與站名參考，缺上下游、供水區及調度關係。 | 核有效站號、同名站、基準面、供水區與調度；燈號停更追 COL-PWR-WRA-1，日表追 TERR-9。 | 同名站不誤配，跨區供水有證據，水庫可比多年同旬；未核定不發警報。 |
| MON-EVENT | 底線:資料正確 | P2 | ready | 跨來源配對缺真實事件標註。 | 蒐集去識別雨量、積水、封路、新聞及解除紀錄，加入鄰近但無關的反例。 | 依當時已知資訊回放，列錯配、漏配、重複、延遲，與合成結果分開。 |
| MON-BASE | 底線:資料正確 | P2 | ready | 分區歷史長度不同，八週假日基準只驗合成資料。 | 補假日、缺報及各來源至少 60 次成敗和延遲紀錄。 | 同星期同時段至少 4 可比日，列樣本、分位數及兩組門檻差異，不足停算。 |
| MON-DAILY | 北極星:好用 | P2 | ready | 每日觀察與 JSON 主要涵蓋警報。 | 定義跨分區事件鍵、快照與狀態轉換，整合各區摘要。 | 最多五則，持續、解除、盲區與來源可回查，同截點輸出一致。 |
| MON-COVERAGE | 底線:資料正確 | P3 | ready | 交通、新聞、海空與網路異常缺涵蓋分母。 | 補實際起降與共掛鍵、車格異動、新聞轉載群組、海空接收率及網路探針數。 | 預計與實際分列，區分缺報與零，能辨認樣本變動。 |
| MON-MODES | 北極星:兼容 | P3 | blocked | 新分區只在繁中分割模式，離線範例僅部分來源。 | owner decision：確認全屏、停靠、英日語及離線範例擴充範圍。 | 已選模式均可查來源與限制，合成資料標明，窄版不截字。 |
| PH-2 | 底線:資料正確 | P2 | verifying | 疾管署登革熱週報卡退場及替代來源研究。 | 站主 2026-11-30 決定先退卡、再查新來源。第一步 #1514 已合 develop（0a29428b6），發版後核對畫面。VM 停抓仍待站主執行，另查首輪日誌。第二步查疾管署現行發布方式；10-05 舊 CSV 與 CKAN 均為 404，診所名單不可替代病例週報。 | An owner decision plus either a working source or the card removed. Candidates: [public-health proposal](../../docs/archive/2026-10-16/proposal/monitor-tweaks-2026-08-21/public-health-proposal.md) |
| GNEWS-3 | 底線:資料正確 | P2 | ready | 國際新聞收集器 #230 部署後的資料庫筆數與 GDELT 游標尚未補驗（pulse-host 的 Cloudflare 登入過期，當下無法連線查）。 | 登入恢復後唯讀查：`intel` 候選表近 24 小時筆數是否恢復、被拒的單筆是否以 pending＋原因寫入、游標是否前進、約 6～7 輪是否追平。同時列在 PROJECTS「有期限的事」。 **2026-11-30**：資料庫仍未補驗（要連 pulse-host 或正式庫唯讀查）。旁證：VM 巡檢 11-26 報告寫 global_events 停寫與日報旗標「自行恢復、原因未查」，11-27～29 報告未再出現 global_events；PROJECTS 期限改 12-03。 | 筆數與游標回到每小時正常，日報不再標 global_events 疑似停止。 |
| GNEWS-5 | 北極星:效率 | P3 | ready | 國際新聞新視窗 RPC 效能：冷快取第一次呼叫偏慢（2026-11-24 量測：31 天約 1.2–1.5 秒、7 天約 0.6 秒；套 568 後首呼 415 ms），超過 R1 的 300 ms 目標（舊 `get_global_event_candidates_window` 每頁約 500 ms 是原問題）。另 568 新增的雜訊判定單獨分析時是全表掃描（約 5.7 萬列），資料量變大後要再量。 | First action：對新視窗 RPC 跑 `/check-rpc`，依 supabase-optimize 評估 pre-aggregate；並記下 5.7 萬列的基準，之後每月量一次。（每月期別檔本身已完成，見已關閉 GNEWS-5a；掛到介面見 GNEWS-6。） | 冷快取每頁 <300 ms；全表掃描的判斷在資料量 2 倍時仍 <1 秒。 |
| GNEWS-6 | 北極星:好用 | P2 | in_progress | 國際新聞每月回看要掛在介面哪裡：2026-09、10、11 月檔已在 S3 與公開空間，但前端還沒讀（#1225／#1238 只做產檔程式）。 | **2026-12-22**：已隨 v2.68.0 上線；缺月份會顯示 0 件，修正在 mini #1561，未合。 **2026-12-17 opus-r8**：mini #1544（時間範圍加「每月回看」，404 顯示該月尚無資料；CI 綠；INTEL 列表未接月檔）。〔站主 2026-11-30：選甲，時間範圍選單加「每月回看」；月檔產生已完成（#1225、#1238、#1242），前端 `src/data/globalEventMonths.ts` 只有檔名函式、尚未接 UI〕 First action：前端讀 `https://data.itsmigu.com/site/static-rpc/get_global_event_month_YYYYMM.json`，接長期時間條（LTT-1）。 **2026-11-30**：月檔排程有在跑：公開空間 `202610.json` 更新於台北 11-26 04:30、`202611.json` 更新於台北 11-29 04:30（`pulse-facts url`）；`202612.json` 尚 404（12 月未開始）。 | 站主選定掛法；介面可選月份並顯示該月事件。 |
| GNEWS-8 | 北極星:好用 | P3 | ready | 圖例「藏了幾件雜訊」的數字，新舊兩種查詢口徑不同（新精簡查詢的雜訊判定在 568 改為看全部可見版本；舊查詢的算法細節本次未查證），同一時段兩種模式的數字可能對不上。 | First action：對同一時段兩種查詢各數一次，確認差異來源；決定是統一口徑，還是在圖例寫明口徑。 | 同一時段切換查詢模式，圖例雜訊數一致或有明確說明。 |
| GNEWS-10 | 北極星:好用 | P2 | in_progress | 國際新聞「可能有關聯」的方法論：Fable 5.2 於 2026-11-30 評估，結論是缺少跨小時的「故事」單位、網頁只能兩兩互比字面，真正漏連率沒有人量過（58/145 是分層抽樣，不是召回率），0/15、0/32 的誤連樣本太小。建議把關聯分五種：同一件事的多則報導（合成一點）、同一故事的後續（虛線）、同一行為者（點選才亮）、同主題同區域（用篩選）、因果（不用規則判斷）。**站主 2026-11-30 決定**：(1) 先做離線實驗、不改網站；(2) AI 先標記，站主抽 50 組複核；(3) 五種分類先當方向與標記標準，合點與收集器改動等實驗數字出來再決定；(4) 語意相似版用 OpenRouter（跑之前先估費用給站主看）。 | **2026-11-30 實驗結果**（analytics 分支 research/gnews-story-linking，`docs/topic-research/gnews_story_linking/results_round2.md`；AI 盲標、雙標 κ 0.93，站主 50 組複核未回）：第二輪用凍結設定、新種子只評一次：語意版（gemini-embedding-001，cosine ≥0.87、同國或同分類 ±48h）精準 100%（100 組，95% 下緣 96.3%）、大團純度 5 團皆 100%、事件層級召回 69.5%（現行虛線 42.4%）；現行點選加亮（含共同實體）最大團 1,111 件、純度 0%；IDF 加權與組合版大團純度不過。**站主 2026-11-30 決定**：改用語意版；相似新聞合成一個圈，報導越多、越廣圈越大；現在就開始做（三個 repo，migration／部署／合併仍逐一拍板）。**畫面 2026-11-30 拍板**：用 A 版（成員收進琥珀色圈、點圈列出報導並展開成員；原型 mini 本機分支 feat/gnews-story-circles-proto，截圖 ~/Desktop/Pulse圖片/2026-11-30_國際新聞故事圈/）；全球視角只畫 3 則以上的故事，放大後全部顯示。**12-01 進度**：gis-platform mig 580 已套正式庫（#276 已合）；collectors #250 已合併並部署 pulse-host（`f29f617`，`GLOBAL_EVENTS_SEMANTIC_LINKS_ENABLED=true`），第一輪寫入 49 條；S3 正本在 `global_events/archives/semantic_links/`（沿用 365 天深度封存）。12-01 03:07Z 回補 7 天 28,985 條（collectors #254 腳本，PR 未合併）。**mini #1321 已隨 v2.52.0 發布（CHANGELOG #1321）**：A 版故事圈、z4 以下只畫 ≥3 則、「只看同一故事」開關（預設關）、移除舊虛線與共同實體加亮、連結 RPC 分頁讀完（7 天約 3.3 萬條、2 頁）、RPC 失敗降級；30 天選項依站主決定拿掉。下一步：(1) 先查 #254 後續與回補收據，勿重複回補；(2) 核對正式站目視故事圈與開關；(3) 站主 50 組複核回來後算人與 AI 一致度；(4) 每月回看（GNEWS-6）要掛故事圈前，先驗一個月規模的大團純度。| 誤連 ≤2%（約 150 條中 0–1 錯）、召回比現行高 15 個百分點以上、最大故事 ≤50 件；兩輪調整增幅 <5 個百分點就停。 |

## L. 內容（部落格、挑戰日、歷史研究）

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| SEO-4 | 北極星:好用 | P2 | verifying | 社群分享預覽圖。 | **2026-12-22**：地圖站 `mini-taiwan-pulse.itsmigu.com` 的 og:image 回 200；只剩把連結貼進分享工具看預覽。 **2026-12-17 opus-r8**：預覽圖草稿 A／B 在 ~/Desktop/Pulse圖片/2026-12-17_社群分享預覽圖/（推薦 A），待站主選定後重拍並改 og 設定。〔2026-12-01：站主問用途，待回「做幾張給我挑」〕 需要一張 1200×630 站圖（`public/` 目前沒有適合的），到位後補 og:image 與 `twitter:card=summary_large_image`。 〔結果 2026-12-18：og:image（#1548）已隨 v2.68.0 上線；剩 12-19 用分享偵錯工具確認抓得到，見 PROJECTS 有期限的事〕 | 分享連結出現預覽圖。 |
| BLOG-1 | 內容:部落格 | P2 | conditional | 持續把 Threads 開發日記改寫成 `/blog/` 長文（SEO／AEO）。 | 2026-11-08 改寫：使用者 10-24 決定 Flight Arc 不寫進 Pulse 筆記（article-plan C1 已標「不寫」），且說先觀察效應、暫停一般長文；目前只照 30 天地圖挑戰產文（使用者發完 Threads 後）。Trigger: 使用者說恢復寫一般長文。D／E／H 三篇主題 id 待定。流程照 `.claude/skills/blog-writing/SKILL.md`。 **健檢 2026-11-08**：暫停中；證據：11-08 改寫。 | 新文章在 sitemap 與 llms.txt 登記、正式站文章頁 200；進度與清單在 [`docs/features/blog/article-plan.md`](../../docs/features/blog/article-plan.md)。 |

## M. 文件與 repo 衛生

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| G14-1 | 北極星:開發系統 | P3 | ready | G-14 維運 vs 產品提案（`.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/G14-ops-vs-product-PROPOSAL.md`）。 | 站主 2026-11-23 決定：巡檢接手可自動看的 16 條；PROJECTS 分維運／產品兩區；不固定產品日；月度量化只留巡檢能自動調查的項目；不設產品比例目標。實作未開始。First action：依決定改 PROJECTS 分區並把 16 條交給 system-patrol。 | PROJECTS 分維運／產品兩區；巡檢能自動看 16 條。 |
| SEA5-CLEAN-1 | 北極星:開發系統 | P3 | ready | 東南亞五國落地的收尾雜項（2026-12-18 查）：① 遠端 `feat/{sg,bn,my,kh,tl}-landing` 在 analytics、pulse-data、mini 各 5 條還在，都已合併；② analytics master 誤收 `_out/` 暫存 172 檔（SG、KH 的登記草稿，正本在 pulse-data）；③ analytics `docs/topic-research/README.md` 五國仍寫「審查中・待拍板」。 | First action：②③ 開一個 analytics PR（`git rm -r _out`、加 .gitignore、README 五國改已上線 v2.68.0）；① 刪遠端分支前先問站主。 | `git ls-tree -r origin/master _out` 為空；README 五國狀態正確；15 條遠端分支已刪或站主決定保留。 |
| DOC-AUDIT-1 | 北極星:開發系統 | P3 | ready | 8 個 feature 資料夾沒有實質 README、73 個過期資料夾要標 `historical` 或更新。來源：docs/audit/weekly/2026-W49.md（🟡11、12；報告所列「PROJECTS 4 列過期期限」已於 2026-11-30 處理，見 PROJECTS） | First action：列出 8＋73 個資料夾給站主挑，先補 8 個 README。 | 8 個 README 補齊；73 個資料夾各有標記。 |
| Unrouted-platform-programs | 北極星:開發系統 | P2 | blocked | Keep active programs without a feature backlog discoverable. | **2026-12-17 站主：延後**。 owner decision: 2026-10-05 check found water `BL-6/8–23`, climate/terrain `MC-*` and road coverage `CV-*` have no findable canonical plan in develop — re-home or drop them. Monitor `MO-4/7/8/12/14` live in `docs/proposal/monitor-v2-plan.md`; satellite `SAT-3/7/8A` in `docs/features/satellite-console-restyle/proposal.md`. **健檢 2026-11-08**：建議直接宣告封存那批 ID；證據：10-05。 | Every listed program ID resolves to an existing canonical doc. `docs/proposal/monitor-v2-plan.md`, `docs/features/satellite-console-restyle/proposal.md` |
| DCAT-2 | 北極星:AI | P3 | verifying | 30 天地圖挑戰 Day 4–9 共 15 層仍 `catalog_missing`，資料來源面板顯示 Pending：mapchallengeDay04Population、Day04Facility、Day04Overlap、Day04ScaleTcCh、Day05SeaView、Day05SeaViewRuns、Day06Coast、Day06Taipei1932、Day06Temples1921、Day06Lighthouses、Day08Access、Day08Parks、Day08Sites、Day08Plan1955、Day09UrbanRural。 | **2026-12-17 opus-r8**：analytics #633（4 新 catalog＋24 補 used_by）＋mini #1543（15 層 pulse_only，CI 綠，依賴 #633）；Day 5 OSM 抽取與 Day 9 郵局未建條目。照 Day 17 做法（analytics #405＋mini #1092，2026-11-18）：逐層核對 pipeline 實際讀的檔，缺的 catalog md 新建、既有的補 `used_by_pulse_layers`，analytics 先合 master（自動同步 Supabase），再把 manifest upstream 改 `pulse_only`＋`derivedFromDatasets`＋`derivationType: "custom"`，processing／note 原文保留。 | 15 層在資料來源面板不再顯示 Pending，上游 dataset 卡片可展開；每個 id 都在 analytics catalog。 |

## N. 模擬實驗

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| FWY-7 | 北極星:視覺 | P3 | conditional | 國道車速回放的可選立體近景（[國五北上實驗](../../docs/features/freeway-gantry-replay/n5-3d.md)）。2026-12-21 暫停，本機主站已驗，未發布。 | Trigger：站主決定重啟。Owner：Mini 前端。First action：對照最新 FWY-1 接線，在 30.9K 核對橋面高程與中階手機實機效能。 | 同鏡頭驗證時間、車種與缺值同步，關閉時不載模型且能釋放，失敗可回原生線色。記錄實機 p95 與 33 ms 門檻、橋面誤差及採用或暫緩決定。 |
| TA-3 | 北極星:視覺 | P2 | ready | 三市交通可及性合為一層，以選單切換城市。 | 依站主 11-30 決定，先做設計稿，標清高雄僅 GPS、沒有時刻表版。選定細節後才發布。 | 拍板後 publish_sim_bundle 上 R2、mini 接線 PR 進 develop。 |
| FB-179 | 內容:研究專題 | P3 | ready | 〔cctv-finetune-roadmap-2026-09-29〕階段 2–6：r2 標註批次（約 144 張）→ 切分 → 訓練 → 評估 → 主動學習 | 〔站主 2026-11-30：繼續掛在待辦〕〔併入 FB-181：不模糊影像訓練完成後才刪，站主 11-30 決定先不刪〕 原檔：[cctv-finetune-roadmap-2026-09-29](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)。依據：PROJECTS.md 列 ⏸️ 保留、待討論「本機訓練或封存」；BACKLOG 無 ID；需使用者決定 〔併入 FB-180：白天資料取得後重檢驗證集，屬 CCTV 微調系列〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| SND-4 | 內容:研究專題 | P3 | ready | 城市聲景前端接線：讀 R2 live／daily（經 manifest 取檔名、aviation-src 改讀 R2），再處理發布前置：pulse-data `_display_only` 登記、OSM ODbL 標示、CHANGELOG、PR 到 develop。 | SND-3 已於 2026-12-18 開上傳（R2 `sound-atlas/v1/live/`、`daily/`）。⚠️ 即時段河川族一直是 `no_new_data`：river_water_level 11-30 搬到 HiCloud VM 後主機沒有本機河川檔（每日段改讀 S3 歸檔、04:10 跑，沒問題）；接前端前決定即時河川改讀 DB／VM 推送，或接受只有每日檔有河川。前端在 mini 本機分支 `feat/city-sound-atlas-mvp`（未 push）；契約檔若前端再改要重跑 data-collectors `scripts/sound_atlas_build_contract.py`。站主要在該 session 視窗確認。 〔併入 SND-6：聲景即時 partial 分片顯示與重試上限，接前端時一起定〕 〔12/20 S2〕12/17、18 聲景日清單各列六檔，未驗資產內容、授權和正式前端。 | 前端讀 R2 正常、發布前置齊全、PR 進 develop。 |

> CCTV 長期目標（**保留中的長期目標，非放棄**，不排時程）：目標 2 衛星圖＋道路模型、目標 3 路口還原、緊急車輛裁切分類器，正本在 [cctv-finetune-roadmap §5、§6、§10.5](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)；依賴標註累積，排入時再開列。


## 已關閉（2026-12-22 全面盤點：附證據）

- **ADR-1**：gis-agent-system #156；ADR-0026 §3 於 12-17 依實測 lifecycle 補正（12-22 讀回）。
- **COL-ZERO-2**：collectors #287 已合，12-17 部署 `f2b11ac`；第 3 項寫明不改理由。
- **SQLL-2**：ADR-0026 與 `docs/supabase-optimization.md` R6 都寫了 L3 規則與豁免（12-22 讀回）。
- **CL-6**：`docs/investigations/2026-09-18-gfw-freshness.md` 已在 data-collectors main（12-22 讀回）。
- **DCAT-1**：analytics #632 補齊 catalog，manifest 已升 verified（mini #1540，v2.68.0）。
- **GLOBE-2**：analytics #627 清單有三項；東南亞五國上線時地球總覽的國界與代表圖層都有。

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

> 站主 2026-12-17 回覆「關」。證據逐項在 [`docs/audit/opus-r8-20261217.md`](../../docs/audit/opus-r8-20261217.md) 與 `opus-r8-outcomes-20261217.csv`（B 類）。AG-11、FB-008、WHDB-2 在 12-16 已關，不重複。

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

## Feature backlog index（2026-11-09 已封存）

各功能資料夾的 `backlog.md`（含 viz-library、agent-research-workbench、general-analysis 題庫 backlog）2026-11-09 讀過後整份封存到 [`docs/archive/2026-11-09/features/`](../../docs/archive/2026-11-09/features/)，索引見 [`docs/archive/README.md`](../../docs/archive/README.md) 2026-11-09 段。仍有效的項目已搬成各主題群的 `FB-*` 列，其餘項目 2026-11-09 經使用者確認後已關閉（見「已關閉（2026-11-09 封存清單清理）」）或併入目標列。之後待辦一律寫進本檔，不再新開 feature backlog。

設計／研究型 roadmap 未封存（只把未完成項搬進本檔）：`docs/features/i18n/ROADMAP.md`、`docs/research/cctv-finetune-roadmap-2026-09-29.md`、`docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md`。gis-analysis 與垃圾車兩份路線圖 2026-11-09 已封存到 `docs/archive/2026-11-09/`（原處留指標）。

## 已關閉（2026-11-09 封存清單清理：使用者確認，附證據／理由）

> 2026-11-09 feature backlog 封存時未搬成新列的清單，使用者確認：已完成、明顯過時一律關閉；已併入者記在目標列；需決定的 9 條依使用者決定處理（保留者已開成 AG-16、AG-17、EMB-3D、NEWS-3）；可查證的 13 條查完後關閉或轉列（TLD-1、DCAT-1、ARTS-CAT、WASTE-CITY、JP-TOUR-2）。原文在各封存檔。

### 已完成（115 條）

- **agri-statistics**（[原檔](../../docs/archive/2026-11-09/features/agri-statistics/backlog.md)）
  - 9 項已完成（24 層統計上線）（依據：PR #227、檔內 production 驗收證據）
- **agriculture**（[原檔](../../docs/archive/2026-11-09/features/agriculture/backlog.md)）
  - 9 項已完成（Phase 3 六層＋農企業 3 層上線）（依據：檔內 2026-07-01 用戶確認）
- **allen-coral-atlas**（[原檔](../../docs/archive/2026-11-09/features/allen-coral-atlas/backlog.md)）
  - 8 項已完成（站主限定 Range、白名單、目視）（依據：檔內勾選）
- **animal-adoption**（[原檔](../../docs/archive/2026-11-09/features/animal-adoption/backlog.md)）
  - 6 項已完成（依據：檔內勾選（mig 353–360 套用、browser 驗收））
- **aquaculture**（[原檔](../../docs/archive/2026-11-09/features/aquaculture/backlog.md)）
  - AQ-2 3.1MB aquaculture_ponds_osm.pmtiles 部署策略（git 或 S3）（依據：CI-4：deploy/public-assets.lock.json 已含 aquaculture_ponds_osm（S3／R2 正本））
  - AQ-1 初始 3 層 PR／正式站證據確認（依據：PR #64（07-12）、#77（07-20）已合，之後多次發版）
- **atlas-layers**（[原檔](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 4 項已完成（26 層接線、PMTiles 稽核、入倉、瀏覽器驗收）（依據：檔內勾選）
- **atlas-statistics**（[原檔](../../docs/archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 66 層統計接上 Statistics（依據：檔內勾選）
- **buildings-night-lights**（[原檔](../../docs/archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-1 README 與 changelog 狀態對齊（依據：檔內：2026-10-16 盤點關閉，#78／#80（v1.10.0））
- **bus**（[原檔](../../docs/archive/2026-11-09/features/bus/backlog.md)）
  - BUS-city-enum 擴充 BusCity 與城市清單（全台擴展）（依據：src/types/index.ts BusCity 已含 22 縣市＋8 組 BusGroup）
  - 6 項已完成（progress-based 架構等）（依據：檔內 commit b3bef73、bc4b3e9）
- **business-registry-company-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - 7 項已完成（B1–B3／A4、密度層）（依據：檔內勾選）
- **business-registry-industrial-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-industrial-layers/backlog.md)）
  - 7 項已完成（依據：檔內勾選）
- **byok-chat**（[原檔](../../docs/archive/2026-11-09/features/byok-chat/backlog.md)）
  - 5 項已完成（BC-1、P1–P2、FX）（依據：PR #51、#52）
- **chart-hover-tooltip**（[原檔](../../docs/archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 31 個圖表 tooltip 已套用（依據：commit d367a42、ca60346、057b9fd、7f2b71b、a4860c5）
- **civic-facilities-layers**（[原檔](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - 2 項已完成（CF-0、CF-1）（依據：PR #74）
- **common-registration-addresses**（[原檔](../../docs/archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
- **coral-reef-layers**（[原檔](../../docs/archive/2026-11-09/features/coral-reef-layers/backlog.md)）
  - 4 項已完成（本地整合與驗收）（依據：檔內勾選）
- **culture-layers**（[原檔](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-0 首批 5 層上線確認（依據：PR #72（v1.9.0），10-16 盤點關閉）
- **data-lifecycle-lean**（[原檔](../../docs/archive/2026-11-09/features/data-lifecycle-lean/backlog.md)）
  - DL-2 新聞、YouTube、水利署線上歷史保留期限（依據：2026-11-07 保留期限拍板：news_events、yt_live_history 180 天、iot_wra 30 天，gis-platform mig 505–510 已套用）
  - DL-1 Deep Archive 還原驗證（依據：2026-09-20 cold-archive.md）
- **demographics-statistics**（[原檔](../../docs/archive/2026-11-09/features/demographics-statistics/backlog.md)）
  - 2 項已完成（R2 發布、村里層）（依據：檔內勾選）
- **embeddable-map**（[原檔](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)）
  - 3 項已完成（EM-21、EM-13、EM-17）（依據：檔內 ✅、PR #125）
  - EM-11 嵌入底圖改放 R2（依據：src/embed/basemapStyle.ts 註明正式站 VITE_EMBED_BASEMAP_URL 指向 R2；CI-4 後資料皆走 R2）
- **environment-layers**（[原檔](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)）
  - 6 項已完成（9 層接線、驗收、RPI 全台版）（依據：檔內勾選）
- **environment-statistics**（[原檔](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 9 項已完成（37 層統計接線與驗收）（依據：檔內勾選）
- **er-hospital**（[原檔](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)）
  - ERCard 已完成（依據：PR #91）
- **fire-rescue**（[原檔](../../docs/archive/2026-11-09/features/fire-rescue/backlog.md)）
  - 11 項已完成（含 G36 消防栓全國化）（依據：檔內勾選、TWL-9 已關）
- **funeral-layers**（[原檔](../../docs/archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-1、FN-0、FN-8 已完成（依據：PR #107、#110；10-16 盤點確認正式站 200）
  - FN-4 套用 gis-platform mig 335_funeral（6 表）供跨主題分析（依據：gis-platform 有 418_funeral_enable_rls.sql（對 335 建的表開 RLS），推定 335 已套用）
- **global-climate**（[原檔](../../docs/archive/2026-11-09/features/global-climate/backlog.md)）
  - 12 項已完成（GC-1–7、TY-1 等）（依據：檔內勾選；collectors PR #24／#26／#27）
- **global-events**（[原檔](../../docs/archive/2026-11-09/features/global-events/backlog.md)）
  - 14 項已完成（七天情勢、避讓、INTEL 分頁等）（依據：PR #202／#205–#208／#215／#242）
  - INTEL 全球情勢分頁 CI／正式部署（依據：PR #215 已合（09-05），之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **global-maritime**（[原檔](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）
  - v3 full-fidelity 與 GFW 航跡／格網 POC 已完成 24 項（依據：檔內勾選、mig 376／377）
- **harm-reduction**（[原檔](../../docs/archive/2026-11-09/features/harm-reduction/backlog.md)）
  - 無待辦（後續在 RV-7）（依據：檔內寫明已上線、RV-7 在 BACKLOG）
- **historical-flight-trails**（[原檔](../../docs/archive/2026-11-09/features/historical-flight-trails/backlog.md)）
  - 12 項已完成（v1／v2 發布、PR #313）（依據：檔內勾選、PR #313）
- **imagery**（[原檔](../../docs/archive/2026-11-09/features/imagery/backlog.md)）
  - 4 項已完成（依據：mig 160、d85f5be）
- **isobath**（[原檔](../../docs/archive/2026-11-09/features/isobath/backlog.md)）
  - ISO-0 前端接線（依據：PR #160、#161）
- **isr-satellite-monitor**（[原檔](../../docs/archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - 5 項已完成（依據：PR #185–#191）
- **jp-core-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 9 項已完成（Batch 1／2、PR #199／#210、人口網格上 S3）（依據：PR #199、#210）
  - 日本全資料 S3 副本（小檔依 hash 存封存位置）（依據：CI-4 後所有資料檔以 S3 為正本（public-assets.lock.json））
- **jp-height-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-height-layers/backlog.md)）
  - 7 項已完成（東京 pilot 與本地驗收）（依據：檔內勾選）
- **jp-medical-static**（[原檔](../../docs/archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 2 項已完成（第一批）（依據：檔內勾選）
  - exact payload 上傳與 CDN／production readback（依據：PR #298「record production release」；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **jp-police-facilities**（[原檔](../../docs/archive/2026-11-09/features/jp-police-facilities/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
  - 正式發布：git 提交、production 資產與瀏覽器驗收（依據：mini #224「add full-density police facilities layer」已在 master）
- **jp-religion-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-religion-layers/backlog.md)）
  - JPR-2 宗教三檔走獨立 S3 deploy release（依據：CI-4 後資料檔皆走 S3／R2 lock）
  - JPR-0／1／1a 已完成（依據：檔內勾選）
- **jp-tourism-protected-heritage**（[原檔](../../docs/archive/2026-11-09/features/jp-tourism-protected-heritage/backlog.md)）
  - JP-TOUR-3 鳥獸保護與 Ramsar 授權／幾何 clearance（依據：manifest 已有 jpWildlifeProtection*、jpRamsarSites；#831 上線（VP-3 待目視））
- **labor-statistics**（[原檔](../../docs/archive/2026-11-09/features/labor-statistics/backlog.md)）
  - 9 項已完成（依據：PR #384）
- **landslide**（[原檔](../../docs/archive/2026-11-09/features/landslide/backlog.md)）
  - 4 項已完成（依據：檔內勾選）
- **layer-manifest**（[原檔](../../docs/archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-REL-1 manifest 涵蓋的 gitignored 資產實際部署與抽樣 browser（依據：CI-4：public-assets.lock.json＋check-assets 比對 R2 sha；Release-assets 已在 11-08 勾選關閉）
- **livestock**（[原檔](../../docs/archive/2026-11-09/features/livestock/backlog.md)）
  - LS-1 7 層上線確認（依據：PR #55（v1.7.0））
- **marine-observations**（[原檔](../../docs/archive/2026-11-09/features/marine-observations/backlog.md)）
  - 5 項已完成（依據：檔內勾選）
  - push／PR／merge／deploy（等授權）（依據：develop layerManifest 已有 marineObservationCwa／marineObservationIsohe；#961 已修其 7 天曲線）
- **monitor-grid-static**（[原檔](../../docs/archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - 4 項已完成（八版、九版等）（依據：PR #121）
- **monitor-split**（[原檔](../../docs/archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-1 窄版座標定稿（依據：2026-08-16 changelog 二版）
- **mountain-safety**（[原檔](../../docs/archive/2026-11-09/features/mountain-safety/backlog.md)）
  - MS-0 兩層對齊（依據：檔內勾選）
  - MS-0-RELEASE PR 與正式站證據補齊（依據：PR #99（2026-08-02）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **network-structures**（[原檔](../../docs/archive/2026-11-09/features/network-structures/backlog.md)）
  - 5 項已完成（依據：PR #222）
- **news**（[原檔](../../docs/archive/2026-11-09/features/news/backlog.md)）
  - NEWS-7 補建上游 docs/handoff/news.md（依據：analytics docs/handoff/news.md 已存在）
  - collector 與分類聚合已完成（依據：mig 162–165）
- **noise-layers**（[原檔](../../docs/archive/2026-11-09/features/noise-layers/backlog.md)）
  - NOISE-3 push／PR／發布資產與前端（依據：PR #213（2026-09-03）「撿回擱置的噪音六圖層（含 S3 資產補上傳）」）
  - NOISE-0／1／2 已完成（依據：檔內勾選）
- **owner-gated-layers**（[原檔](../../docs/archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-1 anon key 濫用防護（Spend Cap）（依據：BACKLOG 已關 OG-1：Spend Cap 10-17 已開）
  - OG-5（feature 版）PowerCard 匿名者看到永久 loading 假象（依據：PR #141「UNIT OUTPUT 權限狀態修復」；chart-hover backlog 記載 isAccessDenied() 已分流為 denied 並顯示「需登入後檢視」）
  - Phase 1–3 與電廠洩漏修補已完成（依據：PR #60、#62、#63；gis-platform #28／#30）
- **parking**（[原檔](../../docs/archive/2026-11-09/features/parking/backlog.md)）
  - PK-1 Batch 3 與時間軸回放上線確認（依據：10-16 盤點：develop 含 cea20cfe、a3247e08）
  - Batch 3 與回放已完成（依據：mig 288）
- **pla-activity**（[原檔](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-9／PA-11 已完成（依據：mig 337、PB-33）
- **property-value**（[原檔](../../docs/archive/2026-11-09/features/property-value/backlog.md)）
  - PV-1 四份 PMTiles 與 admin json 上線（依據：PR #295／#296（v1.20.0））
- **real-estate**（[原檔](../../docs/archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-CustomLayer 上線確認（依據：PR #32（v1.5.0））
  - RE-2025Q4 等 2025Q4 全國鏡像後重跑（依據：src/lib/realEstateTime.ts RE_PERIODS 已含 2025Q4、2026Q1）
  - 6 圖層上線（依據：PR #31）
- **religion**（[原檔](../../docs/archive/2026-11-09/features/religion/backlog.md)）
  - RL-1 宗教 6 層上線（依據：PR #101（v1.11.0））
  - RL-2 Supabase 表補 deity_family（已作廢，表已刪）（依據：mig 510 已刪表；檔內寫作廢）
- **road-congestion**（[原檔](../../docs/archive/2026-11-09/features/road-congestion/backlog.md)）
  - RC-1 mig、PMTiles 上線（依據：gis-platform #82 mig 386）
  - v1 省道路況已完成（依據：changelog）
- **social-statistics**（[原檔](../../docs/archive/2026-11-09/features/social-statistics/backlog.md)）
  - 10 項已完成（45 層統計上線）（依據：檔內勾選）
- **static-to-cdn**（[原檔](../../docs/archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-1 25 個 snapshot 上線（依據：PR #54（v1.6.0））
- **statistics-comparability**（[原檔](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)）
  - 3 項已完成（本地測試、build、browser）（依據：檔內勾選）
  - 以 receipt 重驗 preview pointer、SHA 與 loader（依據：mini #255（statistics-comparability recovery）已合併且在 master，之後多次發版）
  - release handoff（immutable 先行、current.json 後更新）（依據：同上 #255）
  - production readback、部署與實體手機證據（依據：同上 #255）
- **street_trees_taipei_diff**（[原檔](../../docs/archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-0 上線確認（依據：PR #65／#67（v1.8.0））
- **telecom-world-layers**（[原檔](../../docs/archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 8 項已完成（海纜、Ookla、RIPE Atlas 等）（依據：檔內勾選）
  - Ookla 下一季前四個資產改走 S3（依據：CI-4：public-assets.lock.json 已含 ookla_*，且有帶季度檔名 ookla_fixed_global_20260930.pmtiles）
- **terrain-vector**（[原檔](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)）
  - 坡度坡向向量分級已完成（依據：changelog）
- **tourism-layers**（[原檔](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-2 D 類 3 檔上傳 S3 與正式站驗證（依據：CI-4 後 public-assets.lock.json 含 public/tourism/ 12 檔、R2 sha 比對）
  - TO-1 12 層首發（依據：PR #82）
- **tourist-shuttle**（[原檔](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-1 route JSON、mig 284 與正式站確認（依據：路線檔走 bus-gz-cache 同步家族（site_manifest.py L69／L80、pull-deploy-assets.sh L293），不在 lock 是設計如此）
  - v1 接線與驗收（依據：changelog）
- **transport-hub-display**（[原檔](../../docs/archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 2 項已完成（依據：PR #217）
  - deploy／production browser（依據：PR #217（09-05）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-1 5 個大檔上傳（依據：10-16 盤點正式站 200/206）
  - TL-4、TL-0 已完成（依據：PR #83）
- **urban-form**（[原檔](../../docs/archive/2026-11-09/features/urban-form/backlog.md)）
  - UF-1、UF-3 上線（依據：PR #71（v1.9.0））
- **urban-heat-lst**（[原檔](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-2 上傳熱島 PMTiles（依據：10-16 正式站 206）
  - UH-0／3／4 已完成（依據：changelog）
- **urban-zoning**（[原檔](../../docs/archive/2026-11-09/features/urban-zoning/backlog.md)）
  - UZ-4、UZ-0、UZ-6 已完成（依據：PR #73、#100）
- **water-resources**（[原檔](../../docs/archive/2026-11-09/features/water-resources/backlog.md)）
  - WR-1 lakesPondsOsm 上線（依據：10-16 正式站 206）
  - WR-2 11.3MB PMTiles 走 git 或 S3（依據：CI-4：lakes_ponds_osm 已在 public-assets.lock.json）
- **vessel-watch**（[原檔](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)）
  - 已完成 9 項（VW-3、VW-7、VW-8、VW-9、VZ-1–4、VZ-8、兩批 MMSI 排除）（依據：mig 361–366、PR #146、collectors 39efbcc）
- **welfare-layers**（[原檔](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-1 預設開啟三層（使用者拍板不開）（依據：2026-08-13 使用者拍板維持全關）
- **agent-research-workbench**（[原檔](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 約 30 項已完成（統計 adapter、空間 kernel、result collection、geocoder consent、Valhalla POC、M2 卡、Phase A／B、Codex 配對等）（依據：檔內勾選；現行 MCP 已有 pulse_isochrone、pulse_geocode_address、pulse_show_result 等工具）
- **general-analysis**（[原檔](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - ✅ 已入倉可答的題目（基礎設施周邊、淹水×房價、畜牧分佈、新聞持續性、多縣市並排等約 10 題）（依據：檔內標 ✅；10 月 Agent 改版題庫 3/20→18/20（記憶 feedback_agent_iteration_method））
- **i18n**（[原檔](../../docs/features/i18n/ROADMAP.md)）
  - P0–P5 與收尾全部完成（工具列、側欄、說明框、圖例、監測、衛星、時間軸、會員、AI 介面、站名、底圖語言）（依據：PR #576、#603–#608 等，隨 v2.9.0 上線）
- **agent-research-workbench**（[原檔](../../docs/features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M3 向量與行政區交叉分析（spatial join、buffer、nearest、cluster、版本化邊界）（依據：MCP 已上線 pulse_show_nearby、pulse_region_rank、pulse_spatial_stats、pulse_cross_analysis（ADR-0022 A 10-21））
  - M7 Production 化（auth、TLS、監控、部署）（依據：research-gateway 已正式部署（SEC-7 指 gis-platform #170；VP-12 為正式站實機驗收））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - G0 分析語意修正（missing≠0、樣本截斷、結果契約）（依據：MCP 規則與倉庫回答格式已強制「未涵蓋不寫 0」；ADR-0022 結果契約）
  - Q1／P1 AI 結果問答與分析規劃（依據：pulse-research MCP＋pulse-conductor 分派已上線（取代 BYOK planner））
  - A2 路網可達性（版本化路網、不可達不補假結果）（依據：pulse_isochrone 上線；交通可及性模擬 v2.20.0（#801））
- **waste-collection**（[原檔](../../docs/features/waste-collection/research/roadmap.md)）
  - Phase 1 Track A：TGOS 7 天批次與 unified callback，22 縣市 stops 進 DB（依據：handoff.md：hwms 22 縣市、3,991 路線、308K unified stops 已入 waste_collection_stops）
  - Phase 3 時刻表捷運式動畫（22 縣市）（依據：wasteSchedule 圖層與 WasteScheduleScene.ts 已上線（v1 直線插值））
  - Phase 4.3 ETL UNIQUE constraint（每天少寫 5 萬重複列）（依據：handoff.md 記載 migration 458 與 collectors #148 去重）

### 明顯過時（100 條）

- **agriculture**（[原檔](../../docs/archive/2026-11-09/features/agriculture/backlog.md)）
  - 農企業 GeoJSON 座標精度與冗欄位太大，等上游出瘦身版（依據：農企業層已改站主資料（OWD／WA-1 已關），上游瘦身前提不存在）
  - 3 個農企業 GeoJSON 約 34MB 在 style.load 一次載入，超過門檻才評估 lazy load（依據：同上，農企業層已改站主資料，不再隨首屏載入 34MB）
- **atlas-layers**（[原檔](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 疏濬工程低精度座標改空心符號（依據：目前已用 popup 標示，效益小）
- **atlas-statistics**（[原檔](../../docs/archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 電子發票行業門檻待月份多了再調（依據：條件觸發、無期限，效益小）
- **bloom-experiments**（[原檔](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-6 bloom 改重 RPC 時補 loading task（依據：條件觸發（目前輕量不需要），規則已由 lint pulse/loader-rpc-with-loading 守）
- **buildings-night-lights**（[原檔](../../docs/archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-2 同一 GL context 同時跑兩個 Three.js bloom scene（依據：觸發條件（產品要同時顯示）未出現）
- **bus**（[原檔](../../docs/archive/2026-11-09/features/bus/backlog.md)）
  - BUS-lazy-load-routes 路線 JSON 依城市 lazy load（依據：公車全台已上線多月，沒有效能問題回報；屬無觸發條件的優化）
  - BUS-max-instances 是否升到 1–2 萬（依據：同上）
  - BUS-city-filter-progress ensureProgressPaths 加城市過濾（依據：同上）
  - BUS-preprocess-script 建 build_bus_routes.py（依據：scripts 無此檔，但全台擴展已用別的路徑完成）
- **business-registry-company-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - BR-C-202609 202609 新版資料到位時換檔名不覆寫（依據：新版資料到位改由每週更新清單（ADR-0024）偵測提醒）
- **byok-chat**（[原檔](../../docs/archive/2026-11-09/features/byok-chat/backlog.md)）
  - BC-6 Anthropic 進階檔開 extended thinking（依據：條件觸發、無需求）
  - BC-7 Phase 4：站方付費額度／pin 到 Monitor／tool 目錄改 manifest（依據：AR-43、AR-44 已在 BACKLOG 關閉（被 MCP 取代／無需求））
- **chart-hover-tooltip**（[原檔](../../docs/archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 靠近上緣往下翻的 tooltip 只有單元測試、沒瀏覽器驗證（依據：檔內自評架構風險低，只是記錄）
  - TimelineDock 新聞密度柱刻意不改（依據：明確不做）
- **civic-facilities-layers**（[原檔](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - CF-5 iPostBoxes payment_method 空值（產品要顯示才處理）（依據：觸發條件無人提出，效益小）
- **common-registration-addresses**（[原檔](../../docs/archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - BR-B4-NEXT 202609 新檔到位換檔名（依據：同上，由每週更新清單偵測）
- **culture-layers**（[原檔](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-3 arts_events 每月整檔更新 SOP（依據：arts_events 已轉站主資料＋CI-4 移出 git，「替換 public/culture」流程已不適用）
  - CU-4 venue 粒度與空白變體由上游改善（依據：P3、無進展）
- **earthquake-replay**（[原檔](../../docs/archive/2026-11-09/features/earthquake-replay/backlog.md)）
  - EQ-3 沙灘球鋸齒改 SVG path（依據：純美觀，無人反映）
  - EQ-4 town_intensity autovacuum 觀察（依據：檔內寫無需動作、僅記錄）
- **education-layers**（[原檔](../../docs/archive/2026-11-09/features/education-layers/backlog.md)）
  - EDU-14 補習班取消抽稀（使用者已拍板維持）（依據：使用者 08-09 已拍板維持抽稀）
- **embeddable-map**（[原檔](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)）
  - EM-07 facade 模式（先縮圖再載入）（依據：檔內降級為純效能優化）
  - EM-22 popup 欄位標籤擴充（依據：小、無需求）
- **environment-layers**（[原檔](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)）
  - commit 時正式 git add river_rpi_segments.geojson（依據：CI-4 已把 public 資料檔移出 git，題目消失）
  - Zeabur collector 啟用後再看即時 4 層（依據：收集器已搬 pulse-host，Zeabur 前提不存在；如需目視併 VIS-PACK）
  - 輻射 ≥0.2 紅框非官方分級，要對齊需上游門檻（依據：目前已標為提示性質）
  - cmux 背景 surface 無法跑 Mapbox（驗收注意事項）（依據：不是待辦，是操作注意）
- **environment-statistics**（[原檔](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 環境 catalog 約 211KB 在首屏共享 chunk，需要時走家族 lazy details（依據：2026-11-08 使用者決定首屏維持現狀（HOME-1／PERF-1 已關））
  - 四個 GeoJSON 正式 git add（依據：CI-4 已把資料檔移出 git）
- **er-hospital**（[原檔](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)）
  - ER-3 急救責任醫院名單變動時核對命中率（依據：條件觸發、非 release gate）
- **fire-rescue**（[原檔](../../docs/archive/2026-11-09/features/fire-rescue/backlog.md)）
  - FR-adr-blaze-removal 補 ADR 記錄火焰特效移除（依據：過小，backlog 內已有記錄）
  - FR-station-csv-schema 兩份消防站 CSV 欄位順序不同（依據：消防圖層已全國化（TWL-9 已關），CSV 欄位順序屬上游小問題）
- **global-climate**（[原檔](../../docs/archive/2026-11-09/features/global-climate/backlog.md)）
  - GC-7b CAMS bbox 擴域（依據：觸發條件（使用者要全球覆蓋）未出現）
  - GC-11 海流 × 船舶軌跡疊圖分析（依據：構想、無需求）
- **global-maritime**（[原檔](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）
  - 下一次 probe metadata 加入完整 wall time（依據：GFW 收集等授權停用（GFW-1））
- **imagery**（[原檔](../../docs/archive/2026-11-09/features/imagery/backlog.md)）
  - IMG-upstream-handoff 上游 imagery handoff 補前端 loader／hook 清單（依據：文件小項；#871 影像改讀 R2 manifest 後原檔名清單已過時）
- **jma-live-layers**（[原檔](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-9 雲圖在亮色底圖可讀（依據：「需要的話」，無人提）
  - JMA-13 分析圖點擊讀值（依據：P3 機會型）
  - JMA-11 雪覆蓋多日合成（依據：P3 需要時再做）
  - JMA-16 梅雨地方界線精修（依據：P3 需要時）
  - JMA-6 積雪深點擊讀值（依據：P3，列 NO_POPUP ledger）
- **jp-core-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 上游兩支 _manifest.json 已改未提交（patch 在舊 scratchpad）（依據：舊 session scratchpad 多半已消失；上游檔需另查）
  - 上游 handoff／catalog 反向引用本 feature 資料夾（依據：過小文件連結）
  - 鐵道加線寬滑桿（依據：小 UX，無人提）
  - auto-flyTo JAPAN_CAMERA 座標微調含沖繩（依據：10-28 國家主體化後改用國家全覽視角（z5））
  - Locations 面板加「日本」跳點（依據：國家選單（v2.16.0）已取代）
  - 上游 handoff 3.1 節學校切片配方（-Z4 -z14 會產 54MB）更正（依據：只在舊 codex 分支的上游文件更正，日本學校層已上線）
- **jp-medical-static**（[原檔](../../docs/archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 延期：疫情、collector、排程（依據：檔內標延期）
- **jp-water**（[原檔](../../docs/archive/2026-11-09/features/jp-water/backlog.md)）
  - 日本水資源舊案（原編號 JPW-1，與現行日本福利設施無關）上游提供 release.json 與 asset SHA（依據：jpWater 已改站主限定私人資料（#458），release.json 前提不適用）
  - JPW-3 橫濱水位站接觀測序列（依據：P2 條件型，無需求）
- **layer-manifest**（[原檔](../../docs/archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-SPEC-1 拆 layerParamsSpec.ts 上半段型別與 builder（依據：G008 已關（無具體痛點不拆大檔））
- **livestock**（[原檔](../../docs/archive/2026-11-09/features/livestock/backlog.md)）
  - LS-3 低精度 769 場視覺處理再評估（依據：P3、無人提）
- **monitor-grid-static**（[原檔](../../docs/archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - MG-1 沙盒模擬流式高度（依據：觸發條件未出現）
  - MG-2 alertBoard +5px、situationOverview +11px 微幅溢出（依據：檔內寫只在影響閱讀時才追）
  - MG-3 偶發 1 failed／440 測試（依據：之後全綠；CI 已重構（#899 等））
- **monitor-split**（[原檔](../../docs/archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-9 split 在 1440 以下退化成單欄（刻意不修）（依據：檔內寫刻意不修，使用者沙盒定稿）
  - MS-11 dock 版災害四卡比照 split 拆列（依據：dock 非主要模式，純美觀）
  - MS-10 layersWidth 目前是 no-op（依據：檔內註明不是 bug）
  - MS-8 沙盒寫入 5 個 widget 實測最小高度並警告（依據：與 MG-1 同類，觸發條件未出現）
  - MS-4 mapPaddingRight 觀察後移除（依據：小清理）
  - MS-6 兩份沙盒維護成本重估（依據：檔內判斷維持現狀）
- **news**（[原檔](../../docs/archive/2026-11-09/features/news/backlog.md)）
  - NEWS-4 sidebar「臺灣即時新聞」清單（依據：#215 INTEL 分頁已提供新聞清單）
- **owner-gated-layers**（[原檔](../../docs/archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-3 第一個 ui 鎖圖層出現時驗收鎖頭→登入即開（依據：條件觸發，目前無 ui 鎖圖層）
  - OG-4（feature 版）powerPlants 總圖恢復給站主（依據：觸發條件未出現；站主改走 facPrimary 與站主資料（OWD））
- **pla-activity**（[原檔](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-4 794×1115 版型 3 張配準失敗（依據：檔內寫樣本變多才處理）
  - PA-6 回放速度、暫停與拖曳（依據：檔內「夠用」）
  - PA-8 日期正則寫死 0600、未偵獲時共艦未記 0（使用者決定先不改）（依據：使用者 08-03 已決定不改）
- **real-estate**（[原檔](../../docs/archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-ADR-CustomLayer 補 ADR：放棄點層 hover 換效能（依據：過小文件項）
- **religion**（[原檔](../../docs/archive/2026-11-09/features/religion/backlog.md)）
  - RL-4 「其他神祇」4,276 筆是否細分（依據：等使用回饋，無人提）
- **static-to-cdn**（[原檔](../../docs/archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-2 /static-rpc/ 建 Cloudflare cache rule（依據：主站已改 Workers＋R2（ZB-4、#918 static-rpc 改 CDN），舊 nginx 路徑前提不存在）
- **street_trees_taipei_diff**（[原檔](../../docs/archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-2 多個 Wayback 基準快照（依據：條件觸發、無需求）
- **telecom-world-layers**（[原檔](../../docs/archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 更完整海纜幾何需可合法再散布來源（依據：無來源、無需求）
  - Ookla 兩套配色預設值待實際使用後確認（依據：過小）
- **terrain-vector**（[原檔](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)）
  - TV-1 是否套用 mig 289_h3_terrain（56,376 cells）（依據：ADR-0026：不會變的資料不進 Supabase，應走 PMTiles／R2；原案前提已被取代）
  - TV-3 AOI 地形統計前端入口（依據：觸發需求未出現；GUI-4 範圍圈選涵蓋類似需求）
- **tourist-shuttle**（[原檔](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-3 sub-route 級精準幾何（依據：需先驗 TDX 是否提供，無需求）
  - TS-4 upstreamRegistry 沿用 bus_realtime id 是否合理（依據：觸發條件未出現）
- **transport-hub-display**（[原檔](../../docs/archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 取得捷運站體範圍才開 Polygon 模式（依據：條件觸發）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-5 全國行道樹上游瘦身（去 lat/lon 冗欄）（依據：條件觸發、效益未量化）
- **urban-heat-lst**（[原檔](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-A 維持不做 popup ΔT（除非有需求）（依據：決策紀錄、不是待辦）
- **vessel-watch**（[原檔](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)）
  - VW-1 回補 2026-02-03～02-27 S3 逐檔版面（依據：vessel_watch_positions 2026-11-07 起保留 180 天，2 月資料回補後會被清；S3 正本已永久保存（比照 TD-1 不回補））
  - VZ-7（選）進出事件表與事件列表（依據：檔內標「選」）
  - VW-4 週掃排程化（使用者刻意手動）（依據：使用者先前已決定維持手動週掃）
- **viz-library**（[原檔](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)）
  - 5 倉庫長期存放 Google geocode 座標是否違反條款（依據：2026-10-09 授權政策：Google 座標維持不標注，同類意見判 NA）
  - 6 allDescriptors() 無快取（依據：檔內寫目前無可感延遲）
- **welfare-layers**（[原檔](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-9 社福 9 張 Supabase reference 表 migration（依據：ADR-0026：不會變的資料不進 Supabase；跨主題分析改走 MCP 倉庫）
  - WF-13 BYOK DATASET_WHITELIST 未加社福 9 層（依據：BYOK 資料問答已由 pulse-research MCP 倉庫取代（AR-43 已關））
- **agent-research-workbench**（[原檔](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 正式服務拓樸 5 項（同源 /api/research/v1、Gateway sidecar、MCP stdio、state store、分項驗收）（依據：research-gateway 已部署（SEC-7 提 gis-platform #170）、MCP 已日常使用；VP-12 等正式站實機驗收另列）
  - 地址作為探索起點 4 項（共用流程、新 command 同步檢查、排查順序、未註冊資料說明）（依據：pulse_geocode_address＋pulse_show_nearby 已上線，pulse-conductor skill 已固定流程）
  - 09-14 增量 4 項（新 grid 配對 mobile、第二個 library asset、network 證據、學區與實價資料）（依據：Research Library 路線已被 MCP 倉庫（ADR-0022／0023）取代）
  - Implementation backlog 11 項（holes geometry、正式 HTTPS 部署、桌面 MCP 日常、本地快取、共用 catalog、估價、私有 artifact、S3-only 等）（依據：原 workbench 規劃；正式部署已透過 research-gateway 完成，其餘被倉庫組裝（ADR-0023）取代）
- **general-analysis**（[原檔](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - Jev 路由器 pulse_route_request 寫入題型、路由正確率 ≥80%（依據：現行 MCP 工具無 pulse_route_request，改由 pulse-conductor skill 分派）
- **i18n**（[原檔](../../docs/features/i18n/ROADMAP.md)）
  - 「其他」603 行歸類後分到各階段（依據：近似指標，非具體待辦）
  - 後台 29 行不翻、新聞警報內文不翻（依據：使用者已決定不翻）
- **agent-research-workbench**（[原檔](../../docs/features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M1 三類 pilot：新聞非空樣本、統計 boundary join、醫院資產證據（依據：統計已接行政界（ARW backlog 勾選），MCP 倉庫已涵蓋新聞；09-15 後文件未更新）
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)）
  - 台北監視器擋國外 IP 的收集方案（VPN 或台灣雲端）（依據：使用者已回台，10-21 收集結束）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - M1 手機 App 封裝（依據：未見任何進展，北極星未列 App）
- **waste-collection**（[原檔](../../docs/features/waste-collection/research/roadmap.md)）
  - Phase 1B.2／1B.3 新北台南 OSRM 收尾、高雄 5/9 落差查證（BL-9、BL-14）（依據：5 月舊項；OSRM map-matching 已上線（waste_trails_matched_daily））
  - 待拍板 Q1–Q4（callback 誰寫、視覺選項、台中 GPS、TGOS 節奏）（依據：Q1、Q2、Q4 已因實作完成而失效；Q3 併入 1B.1）

### 使用者決定關閉（6 條）

- **bloom-experiments**（[原檔](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-7 真 UnrealBloomPass（風險大、投報低）（C：使用者 2026-11-09 決定關閉（風險大、效果不確定））
- **funeral-layers**（[原檔](../../docs/archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-7 OSM 與都計墓地差集分析（F：使用者 2026-11-09 決定關閉）
- **tourism-layers**（[原檔](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-4 交互分析候選（民宿聚落×吸引核等）（G：使用者 2026-11-09 決定關閉（需要時由 Agent 分析現做））
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)）
  - 目標 2 衛星圖＋道路模型、目標 3 整合還原路口（I：使用者 2026-11-09 關閉勾選項；目標 2、3 保留在 cctv roadmap（保留中的長期目標，非放棄），N 群留指標）
  - 緊急車輛每類 100 個以上後做裁切分類器（I：同上（緊急車輛裁切分類器保留在 roadmap §10.5））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - E1 情報事件↔周邊分析↔Monitor 卡（H：使用者 2026-11-09 決定關閉（情報牆暫停））

### 查證後關閉（4 條）

- **jma-live-layers**（[原檔](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-4 解析積雪深以真實發布幀播放（查證 2026-11-09：manifest `jmaSnowDepth` 已改讀發布幀（RPC get_weather_imagery_manifest → R2 PNG，#871）；正式站是否有實幀播放未目視）
  - JMA-7 其餘發布幀產品以真實資料驗證（同 P-101 查證）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-2 上游補 7 個 dataset catalog（目前 catalog_missing）（查證 2026-11-09：行道樹 7 層（streetTreesNational、streetTreesTaipei3epoch、streetTreesTaipeiDiff、protectedTreesNational、riversideTreesTaipei、treePitsTaipei 等）manifest upstream 皆已 verified）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - S1 共用圖層搜尋（manifest 派生索引、alias）（查證 2026-11-09：側欄 LayersPanel、站內 AI catalogTools 與 MCP 經 MainMapConnection→discovery.ts 都用 `src/lib/layerSearch` 同一索引）

### 已併入（目標列已關閉）（1 條）

- **isr-satellite-monitor**（[原檔](../../docs/archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - ISR-MON-5 ISR collector 在 collector_status 無專屬列（已併入 DIO-4，DIO-4 已關閉）

## 已關閉（2026-11-08 單一入口整理：已完成，附證據）

- **CI-2**：清理「讀 src 原始碼再 regex 比對」的測試（2026-11-08，PR #904）。 已完成：loading（改規則 `pulse/loader-rpc-with-loading`）、mapReadyTick（改行為測試）、dayPrefetch 原始碼那條（刪）、layerConsistency 鐵則 4（規則 `pulse/sidebar-shared-param-controls`＋行為測試）、monitorResourceCards（改行為測試）；補漏 card、privacy、seo（改 ESLint 內建規則）。保留並附理由：hookLineFill、hookPoint、r5Heatmap、mobileTimelineTheme、mapContextCountry、warehouseResultRestore、LayerSidebar。待拍板：energyLoader `_l1Cached` 的 `has_realtime` RPC 沒包 withLoading（舊測試因 ±10 行誤放行），暫列 `LOADER_RPC_EXEMPT`。 驗收：#904 合併；energyLoader 空窗有決定。[docs/ci.md](../../docs/ci.md) §6。 **健檢證據（2026-11-08）**：#904
- **CI-4**：public/ 所有資料檔移出 git（2026-11-08 完成：611 檔 1.75GB → 69 檔網站素材約 24MB） B0–B4＋收尾：#935／#936／#937／#940＋res7，隨 v2.31.2、v2.31.3 上線；R2 整檔核對 529/529、正式站 43 資料夾抽查皆 206 自 R2。新增資料檔：上傳 S3＋lock add，不 commit 驗收：[計畫](../../docs/features/public-assets-r2/PLAN.md)、[逐檔清單](../../docs/features/public-assets-r2/inventory.tsv)。 **健檢證據（2026-11-08）**：#909（v2.28.0）、#935／#936／#937／#940（v2.31.2、v2.31.3）
- **CI-1**：本機與 CI 分工（2026-11-08 使用者決定：本機 `npm run verify`，全套交給 CI）。 已隨 PR #899 改 CLAUDE.md §1、development-rules §6、git-workflow 第 4 步。 驗收：[docs/ci.md](../../docs/ci.md) §5。 **健檢證據（2026-11-08）**：#899
- **CI-3**：deploy-workers 的 build-deploy 不等 S3→R2 同步（2026-11-08 使用者同意，接受新資產晚幾分鐘到的 404 空窗）。 已隨 PR #899 移除 `needs: sync-assets`；下次發版看 build-deploy 是否與 sync 同時開始。 驗收：[docs/ci.md](../../docs/ci.md) §8。 **健檢證據（2026-11-08）**：#899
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

## 舊段落來源索引（2026-11-08 前依稽核日期分段時的段落說明）

改依主題群分段後，原段落開頭的來源與事故摘要集中保留在這裡，供追溯各列證據。

### Disk IO incident follow-ups (2026-09-04)

> Incident: Supabase Disk IO budget exhaustion, three forced restarts in 6 days (08-30, 09-02, 09-04).
> Fixed via gis-platform PR #92-#95 (mig 400-404) and data-collectors PR #82-#84. 330 → ~178 GB/day measured.
> Full record: [pitfall](../../../data-collectors/.claude/pitfalls/2026-09-04-disk-io-bloat-spiral.md)

### Repo cleanup follow-ups (2026-09-29)

> Cross-repo worktree/branch cleanup + reviewer-finding sweep (pulse #412–#459, collectors #106–#115, gis-platform #122–#125/#129, analytics #109–#119, mcp #28/#29). Backups of deleted branches, removed worktree data and local-only branch bundles: `GIS/_worktree-backups/2026-09-29/`. Cloudflare purge credentials stay under **G017**.

### Performance audit follow-ups (2026-09-30)

> Full write-up (causes, changes, measurements): [`docs/audit/perf-audit-2026-09-30.md`](../../docs/audit/perf-audit-2026-09-30.md). Audit trigger: opening 工商登記 layers spun up the fans. Shipped: #464 (render lifecycle — stuck paint transitions, All Off, repaint only on change, dense point overrides, lazy 3D/h3 chunks, deploy exclusions), analytics #124 + #467 (allzoom `--buffer=8`, bus route JSON without `cumDist`, 4 GeoJSON → PMTiles), #471 (no App re-render per timeline tick, lazy statistics recipe details, superseded assets off the deploy lists), and the follow-up PR for PF-8–PF-12 (per-key LayerHost visibility, explicit 3D repaint signal, per-family recipe details, ripple only inside the quake window, flight count reset, cancelled loads not flagged as failures, superseded GeoJSON out of the image). PF-1/2/4/6–14 closed (PF-13 ship count reset and PF-14 chat waste-stop columnar file in the PF-13/14 PR); history is in those PRs. Remaining items below.

### Map design-system follow-ups (2026-10-03)

> Found while shipping R5 dense-point heatmaps (#498); both pre-date R5 and were left unchanged. Write-up: [`docs/design-system/CHANGELOG.md`](../../docs/design-system/CHANGELOG.md) 2026-10-03.

### Code review follow-ups (2026-10-09)

> Source: Codex code review 2026-10-09 (`.gis-agent-system/reports/code-review/2026-10-09/`); Fid = finding id in that report. Items below were confirmed still valid but need product/contract decisions or cross-repo work, so they were not fixed in the review PRs. Trigger = when to pick it up; owner = repo that does the work.

### Code review follow-ups (2026-10-27)

> Source: Codex review 第二輪（`.gis-agent-system/reports/code-review/2026-10-27/`）；278 則中已修 245、NA 24，以下為未修或修了程式但資料未重產的項目。

### Site health follow-ups (2026-10-16)

> 全站健檢（效能、無障礙、安全、SEO、AEO、i18n、隱私、可靠性 8 面向，實測）：[`docs/audit/site-health-2026-10-16.md`](../../docs/audit/site-health-2026-10-16.md)。SEO-1～3、AEO-1～2（robots／sitemap／llms.txt、首頁靜態說明與結構化資料、soft-404）已在 #609 完成，隨下一版上線。下表只列需要跨週追蹤的；其餘 ID（SEC-*、AEO-3～5、OPS-2／3、PRIV-2、SEO-7／8、A11Y-2／3、PERF-3／4）見報告 §5。

### Weekly audit findings

> Appended by the `weekly-audit` skill. One `WA-*` ID per finding that needs cross-week tracking;
> transient or already-fixed findings stay in the weekly report only.
> Report: [2026-W34](../../docs/audit/weekly/2026-W34.md)

### 地圖基礎 GIS 元件（2026-11-03，#803／#804 隨 v2.21.0 上線，#808 已合 develop）

規格：spec §5.43（導航控制 N-1）、§5.44（游標座標、右鍵選單、量測）。設計稿：使用者 artifact（導航 2YijJqCfxZrWpRdebiTwe9、座標選單量測 PNjE95bytVvi2Qinms5Jxp）。

### 夜間三國圖層、站主限定統一（2026-11-06，#830–#836 隨 v2.24.0 發版）

南韓第 6 波、加拿大第 3 波、日本第二輪 16 層；pulse-data registry 全面補登（#57–#60，check_layer_coverage.py 0 缺口）；英格蘭 EA 站主限定（gis-platform mig 499 已套用、2,540 筆）；站主限定名單與呈現統一（mig 500 已套用，DB gated_layers 59 列）。

### 大眾運輸可及性 transit_access：三市與雲端運算（2026-11-06）

雙北版 #810 隨 v2.22.0 發布，2026-11-07 實測正式站已是 v2.25.1（`main-BdTubvoM.js`），雙北網站版已上線（正式站畫面驗收見 PROJECTS.md 該列）。臺中／臺南／高雄（含國道客運上下車限制）與雲端工具 `tools/cloud_run/`、skill `cloud-run` 都只在 analytics 本機分支 `feat/transit-access-cities`（worktree `.worktrees/transit-access-cities`，未 push）。各市結果與方法：analytics `docs/topic-research/transit_access/`（taichung／tainan／kaohsiung.md、methodology.md §6、_status.md）。

### 歷史圖層（2026-11-06 #30DayMapChallenge Day 6 Vintage 起頭）

已合 develop、未發版：mini #856（Day 6 四層：臺南海岸線三代、1932 臺北町界、1921 祠廟、燈塔與測候所；古地圖 historicalMapSinica 改公開並加 1944 美軍地形圖年代）、#860（站主限定 water1944Taipei）。gis-platform mig 503（古地圖解鎖）、504（gated_layers 補 water1944Taipei）已套用。資料與探索成果：`GIS/_worktree-backups/2026-11-06/`（thcts/ 盤點 CSV、授權摘要、raw 62 圖層、explore/1..10 FINDINGS.md；water1944/ 抽取腳本）。

### 愛爾蘭全波次、南韓第 7 波與統計（2026-11-07～08）

愛爾蘭第 0–10 波＋統計＋Coillte（mini #868 #870 #877 #884–#895；analytics #305–#322；pulse-data #63–#79；gis-platform #209 mig 511、#210 mig 512 已套用）；南韓第 7 波（#869）與火災／交通事故統計（#874，DB＋R2 已發布）；MCP countries.json 補 IE／KR／CA（#98，本機正式版已 build）。第 0、1 波與南韓第 7 波隨 v2.26.0 上線，#874 起未發版。正本：analytics `ireland_opendata/waves/PLAN.md` §5–6。

### 站主資料改存法、撤舊 RPC 與 Zeabur 交接（2026-11-08 HANDOFF）

來源：`.gis-agent-system/projects/2026-10-zeabur-migration/HANDOFF-20261108.md`（origin/master）。站主資料第 1 批 #911 隨 v2.28.0、第 2 批 #917 與圖層調整 #918 隨下一版發布；設計正本 `.gis-agent-system/projects/2026-10-zeabur-migration/owner-only-storage-plan.md`、ADR-0026。保留期限、git 資料檔、Zeabur 刪除、金鑰分別併入 WA-3、WA-8、ZB-1、SEC-6。

### GBA 建物足跡缺口（2026-11-08，#30DayMapChallenge Day 8 發現）

Day 8 烏托邦分析中永和時發現 GBA 建物足跡在部分市區大量缺漏。
