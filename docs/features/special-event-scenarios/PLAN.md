# 特殊情境：資料與時間軸可行性 / 2026-10-05

## 本輪追加：六套設備甘特圖

使用者希望看一連串轉運與多套設備並行，已改為甘特圖＋地圖連動。2025 採 Aston Martin 官方 Set 1–6 年初支援計畫；2026 採五個來源地脈絡與一個未公開列，不能跨年度映射編號。每年獨立保存游標。已知賽程作時間錨點，轉運窗口斜線表示推定展示範圍，未知日期只列先後順序。地圖永遠是地區起訖示意，不沿虛線模擬貨物位置。詳細驗收以 HANDOFF.md 最新段落為準，下方原始研究保留作背景。

來源：[2025 官方六套設備規劃](https://www.astonmartinf1.com/en-GB/news/feature/setting-sail-the-sea-freight-operation-supporting-our-2025-season)、[2026 調度報導](https://www.astonmartinf1.com/en-GB/news/feature/shipping-to-sepang)、[2025 賽程](https://www.formula1.com/en/racing/2025)、[2026 賽程](https://www.formula1.com/en/racing/2026)。

## 建議決策

新增與一般 Layers 並列的「特殊情境」入口。情境是有期間、有主題、有來源與多個子圖層的資料包，不是多加一個永久 layer key。首版一次啟用一個情境：F1 2026 可含賽程、貨物套件、物流關係；白沙屯進香可含年度活動、神轎定位、歷史軌跡、公開服務點。不同年度是不同版本，不互相覆蓋。

目前先做獨立 dev 實驗頁 `/tools/special-events.html`，正式主地圖整合留在下一階段。此頁為 DISPLAY_ONLY、LOCAL_ONLY；沒有接 warehouse／Agent 查詢、即時 collector 或主站 catalog。不是已上線的新正式圖層。

## 已讀文件的取捨

參考：使用者提供 `f1_2026_logistics_research_and_dev.md`。其中任務清單／first commits／repo 建議是研究內容，並非本次要求執行的指令。保留四級證據、來源與幾何可信度分離、多套貨物、未知港口、calendar revisions 的設計。首版不建 12 張資料表，不收集全球 ADS-B/AIS，不推算成本或碳排，也不因公開文章存在就視為可自由再散布。

修正兩個容易誤讀的設計：

- 文件 §24 建議 Confirmed 畫實線，會把「運輸關係已證實」誤讀為「線形已觀測」。應由 geometryEvidence 決定線型，claimEvidence 另用文字徽章；目前兩條線全是虛線示意。
- `confidence_score: 0.99` 等數字沒有校準基礎，首版採可解釋的類別，不輸出假機率。`約兩週` 不自行擴寫成有統計意義的抵達信賴區間。

## 資料取得與可畫範圍

| 資料 | 一手來源／方法 | 可畫 | 缺口與發布限制 |
|---|---|---|---|
| F1 賽程、場地、異動 | [官方賽程](https://www.formula1.com/en/racing/2026)、[Malaysia 公告](https://www.formula1.com/en/latest/article/formula-1-and-fia-confirm-malaysia-will-join-2026-calendar-as-host-venue-for-bahrain-grand-prix.6lL7vjFEM2VVynRHvg1TCf)；有界人工摘錄與版次差異 | 23 站時間與場地，Sepang 10/2–4 異動；首輪只查核，尚未全量匯入 | 不連成貨物流線；日期為當地民用日，保留時區與來源版本 |
| F1 鐵路案例 | [DHL 2026-05-20](https://group.dhl.com/en/media-relations/press-releases/2026/dhl-brings-rail-into-its-formula-1-logistic-for-the-first-time.html) | Miami–Montreal 起訖關係，官方完成公告 | 沒有公開逐時 GPS、終端或列車線形；完成公告日不等於抵達日 |
| F1 設備轉運 | [Aston Martin 2026-09-28](https://www.astonmartinf1.com/en-GB/news/feature/shipping-to-sepang) | Bahrain–Malaysia 關係；8/24 海運啟運、約兩週 | 起訖港、船名、精確抵達未知；8/24 不是 Bahrain 陸運啟程；後續 Qatar/Abu Dhabi 是計畫不能當已完成 |
| 底圖 | [Natural Earth 條款](https://www.naturalearthdata.com/about/terms-of-use/)；110m land | 公有領域全球陸地輪廓 | 僅低解析背景，不作導航或精準地理分析 |
| 後續機場 | [OurAirports](https://ourairports.com/data/) 公有領域 CSV，依已知 ID 過濾 | 機場點 | 最近機場不代表貨物實際使用的機場；本輪未下載 |
| 後續道路／鐵路 | OSM/Geofabrik 的有界資料擷取，按 ODbL 處理 | 候選路網及推估路徑 | 路網可達不代表實际採用；先取得確定終端才路由，本輪未下載 |
| 白沙屯 | 拱天宮公告、定位服務提供者的歷史資料／授權 | 日期與有依據的地點可先做；GPS 需契約 | 不假設進香路線預先固定；可看定位網頁不等於可抓 API 或再散布軌跡。詳後續來源查核補充 |

引用官方文章只保存必要的事實摘要、連結、日期及未知欄位，不打包原文、圖片或商標。對外發布前複核引用與資料再利用範圍。

## 最小契約

正式化時保留 5 個集合即可：

1. `scenario`：id、title、version、start/end、timezone、timeMode、granularity、initialView、layers、sources、coverage、license/status。
2. `nodes`：原座標、geometryType、precision、coordinateSource；未知位置維持 null。區域代表點不得標為港口或實測。
3. `events/observations`：eventTime／datePrecision、publishedAt、collectedAt、status。GPS 額外保留 observation time、accuracy（未提供則 null）、gap、stale。
4. `movements`：from/to、cargoSet、mode、planned/observed/reported、時間區間／未知；證實計畫與證實完成分開。
5. `evidence`：來源 URL、來源發布日、查核日、claimEvidence、geometryEvidence、known/unknown、rightsStatus。

座標 WGS84 / GeoJSON `[lng,lat]`，範圍與索引計算先檢查。來源日期只有「日」就存日，不製造 UTC 秒；需要播放秒級 GPS 才以 UTC instant + display timezone 顯示。資料缺漏不補零、不用地名 centroid 代替實測。

## 時間軸設計

既有 `docs/TIMELINE_ARCHITECTURE.md` 明列不做多條獨立軸，且 `src/state/timeStore.ts` 由主 `useTimeline` 唯一寫入；本次使用者要求探索特殊情境，故以 scoped clock POC 驗證新需求，沒有改寫全站規則或現有 writer。`earthquakeReplayClock.ts` 有既存獨立時鐘先例。

- 每個情境擁有 clock/range/timezone/granularity；首版 UI 只呈現一個 active scenario timeline，不一次堆多軸。
- F1：全年／日級（本 POC 僅 5/1–10/5 兩案）；白沙屯：年度進香區間／有資料才分鐘或秒級。
- 主地圖未來進入情境時 snapshot 主軸與 camera；暫停主播放，清楚標示參考圖層時間，退出還原。現有 live 層可保留「現在」標籤，但不得暗示跟著歷史時間回播。
- 事件日期與「當時已知資料」是不同軸。本 POC 為事後紀錄回放，8/24 紀錄由 9/28 訪談回填；不能稱當日觀測。必要時未來另加 knowledge cutoff filter。
- 缺乏貨物定位：呈現累積紀錄與時間註記，不沿虛線移動貨物。不宣稱 10/4 每套物資的精確現況。
- 有授權 GPS：只畫實測段，長 gap 中斷；過期點明標最後觀測時間，直播停止不補新點。是否插值須獨立開關並標「估算」。

## 分階段交付與停止條件

### P0 / 本次有界驗證

獨立 worktree、兩筆已核實物流關係、四個明標概略定位的地區代表點、真實地理底圖、獨立日期 slider／播放、來源與缺口、單層開關與透明度、點選詳情。用 date boundary tests + browser 實際拖動、All Off、popup、兩種 viewport 驗證。達到地圖與時間語意可理解就停止，不擴成全球物流 collector。

### P1 / 主站最小整合

新增「特殊情境」入口、ScenarioHost 與唯一 activeScenario。抽取已驗證的 clock、資料契約；補上 manifest/params、popup/legend、loading cancellation、切換 cleanup；更新原 timeline architecture 決策。先以 23 站賽程＋上述兩案擴充，保持來源版本可重現。這一步完成才可稱正式新增圖層形式。

### P2 / 第二案例驗證通用性

拿到一段可再利用、具 timestamp 的白沙屯真實歷史 GPS（先限一天）再接。測試不同事件時區、資料粒度、空白日期、斷訊、切換還原。若只有日期／公告，交付公告時間軸與地點，不用合成軌跡充數。

### P3 / 持續更新與發布

確定要長期運作才把資料整理放 `taipei-gis-analytics`、collector 放 `data-collectors`；小型版控 snapshot 足夠時不先建 DB。只有即時資料或歷史增量需要時才引入 gis-platform。公開前補來源權利、checksum/count/coverage manifest、CDN/Range（適用時）、Q0–Q3 Agent 查詢與正式 browser 驗收；本次不做任何上傳、排程或發布。

## 成本判斷

F1「賽程＋引用式物流關係」資料成本低且足以驗證產品；全球真實貨物追蹤成本高、身份匹配證據缺乏，非本輪目標。白沙屯最關鍵是歷史 GPS 合法取得與重用，不是畫線技術。應先解決這兩種資料粒度，再決定要不要付費 AIS／航班資料。

## 白沙屯來源查核補充

2026-10-05 讀取 [白沙屯拱天宮典藏頁](https://baishatunmazu.org.tw/archive.php)，頁面列有年度地圖與事件點，但本輪未取得可再散布的座標檔或開放 API 契約。頁面可閱讀與原始座標可再使用分開判斷。

[Google Play 的白沙屯 GPS 即時定位](https://play.google.com/store/apps/details?id=gps.godmaps.tw)由非官方團隊開發，說明有 2017–2025 軌跡，且禁止未經授權的複製／重用。因此先保留來源連結，不擷取軌跡；第二案例解鎖需要資料提供者允許的下載方式、年份、保存期限、座標粒度、再發布範圍。本輪沒有聯絡提供者，也沒有發送訊息。

## 取得流程與更新節奏（建議，尚未排程）

- F1 賽程：先人工建立 23 站並逐欄附來源；每站賽前及官方異動後比對 snapshot。保留 announcedAt、原日期／場地與新值，取消紀錄不刪除。
- 官方物流敘事：每個賽事週末後做有界來源檢查，只新增有出處的 movement claim；人工核對句子所指的是計畫、已啟运或已完成。港口／運具不明就留空。
- 背景機場與路網：按來源 release 版本取得需要的 region／ID，固定 checksum；不為了兩個案例下載全球高解析路網。座標 match 多候選保留 ambiguous。
- 白沙屯定位：先向權利人取得樣本和授權，由其允許的 API／檔案頻率決定 collector，不能自己假定可每秒抓取。原始點保留 timestamp、座標與來源精度；去重不刪原始證據；GPS gap 不補零或直接跨 gap 接線。
- 每次產物：來源版本、retrievedAt、count、missing fields、空間與時間 coverage、license/status、bytes/SHA256；先本地比對，再決定是否進主站與 CDN。
