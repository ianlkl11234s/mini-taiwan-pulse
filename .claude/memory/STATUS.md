# Status

**最後更新**：2026-12-31 v2.85.0（前一版 v2.84.0 於同日）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.80.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-31：v2.85.0

- 臺灣交通基礎設施 28 層：隧道、軌道、港口、航空、行人、道路與其他，加上斜坡密度與臺南行穿線路口。官方資料為主、OpenStreetMap 補缺；計畫書 `.gis-agent-system/projects/2026-12-30-tw-transport-infrastructure/PLAN.md`。
- 一起上線：大面積光電（彰化、雲林、臺南）、首頁起點卡、說明頁與約 220 句文字白話化、冷空氣文章、348 層商用標記。
- 站主決定：交通各層先不進分析倉庫；空拍辨識行穿線停在試作。
- 未測：手機、拖曳流暢度、Safari／Firefox。

## 2026-12-31：v2.84.0

- 船舶圖層拆成船、漁網標、身分未明三層；12-30 的船由約 4,700 艘補到 14,340 艘。正式站三層、切日期、點漁網標都看過。
- 資料庫：gis-platform mig 602（公開查詢上限 15／30 秒）、603、604（分類表與查詢）已套用並合併；pulse-data #280 已合併。
- 一起上線：美國、波多黎各、關島圖層設定延後載入，正式站各抽看一層正常。
- 從 master 開發版分支（#1754），develop 上的隧道、軌道、港口設施、光電、白話文案與冷空氣文章都**未發版**。
- 未測：手機、Safari／Firefox。

## 2026-12-30：v2.81.2（hotfix）訪客暴增壓垮資料庫

- 台北 20:23 起零星斷線、約 21:00 起連不上，站主 22:30 重啟後恢復。訪客端查詢以 `get_ship_trails` 最重（約占 anon 執行時間四成，每位訪客各查一次整天軌跡）。
- 修正：船舶／航班／公車軌跡改走 Worker `/api/live-rpc/`（`deploy/cloudflare/src/live-rpc.js`，10 分鐘共用、舊資料保留 6 小時）。新增 RPC 要同時改 Worker 白名單與 `src/lib/cachedRpc.ts`。

## 2026-12-30：v2.81.1（hotfix）

- 地方輪廓電信三題（夜間÷戶籍、週末÷平日、白天÷夜間）改用內政部 2025-09 電信人口，資料版 20261230；格子圖磚與明細檔沿用舊版。
- 只從 master 出 hotfix：develop 上的隧道圖層、寒流文章與開站加速不在這一版。

## 2026-12-28：v2.81.0

- 澳門 63 層 #1715、香港 98 層 #1717，整國站主限定；私人圖磚 64＋99 支已上傳並讀回核對。上游 analytics #741、#744，pulse-data #273、#275。
- 南韓河川集水區 1 層 #1716（公開）。
- 修正同一圖磚檔裡層級較低的子圖層放大後消失（#1717）；約 1,187 個讀不到檔頭的圖磚檔未逐一核對。
- 開站下載量 gzip 比基準多 9.1%（上限 10%），下一個國家落地前要先整理。
- 資料庫：gis-platform #306（mig 600、601）只補站主限定名單，未套用不影響前端鎖定。
- AI 分析倉庫未重組（站主決定先不組裝）。
- 發版後要做：更新 pulse-host 的 coral-private，站主用自己帳號實測澳門、香港與登出清除。
- 未測：Safari／Firefox、實體手機。
