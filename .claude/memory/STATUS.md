# Status

**最後更新**：2026-12-22 v2.74.0 發版（前一版 v2.73.0 於同日）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.73.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-22：v2.74.0

- 桃園水位站圖層 #1631（gis-platform mig 594、collectors #307、pulse-data #252）；12-23 04:00 後驗首份 S3 歸檔與清理。時間軸圖層資料先到時補畫點位。
- 監看模式補上民生、交通、國安與社會指標 #1632；19:09 正式站實看，收集器資料已進來（血液庫存、營運公告有值），計畫停電、油價、缺藥與兩座機場歷史不足，顯示「還不能比」。
- #1632 review P1（傳染病只用整批最新週次判斷新舊）已由 #1638 修正，在 develop、待下一版。
