# Status

**最後更新**：2026-11-30 進度文件整理（無發版；develop 領先 master 只有 #1277）。最近一次發版：2026-11-29 v2.50.0（領土格 10 大類與 6 軸雷達、2026 選舉開票結果）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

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
| develop 領先 master | #1277 選舉活動改讀站主私人檔（11-29 合 develop `dbd93e8c`，`pulse-facts sha` 確認不在 master、無 tag）＋文件 #1278、#1280。下一次發版後緊接 OWD-4 收尾：重建 pulse-host coral-private → 站主目視 → 才撤 RPC（PROJECTS「有期限的事」）。 |
| 收集器 | 11-27 起台電 3 支、水利署 5 支連續失敗（COL-PWR-WRA-1）；微型感測器觀測時間停在 09-01（COL-MICRO-1）；來源：VM 巡檢 11-29 與週巡檢 2026-W49。 |
| 其他 | 國道車速手動抓取停在 11-26（FWY-2）；全球事件月檔排程有在跑（11 月檔更新於台北 11-29 04:30）。 |

- 接手：從 origin/develop 開分支；進度文件用 `git show origin/develop:<path>` 讀。
