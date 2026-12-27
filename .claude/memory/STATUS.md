# Status

**最後更新**：2026-12-27 v2.80.0（前一版 v2.79.0 於 12-26）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.79.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-27：v2.80.0

- 印度 78 層 #1708、寮國 42 層 #1712；上游 analytics #729、#734，pulse-data #269、#272，資料包 74＋41 份已發布；圖磚 123 檔約 957 MB。
- 站主登出或失去權限時，站主限定的資訊卡一併關閉 #1704。
- 寮國電廠（WRI 2021 版）有 6 座來源標錯位置，已依 OSM 與水壩資料修正；4 座未能核對。
- 沒有資料庫變更；AI 分析倉庫未重組（站主決定先不組裝）。
- 12-27 20:06 核對正式站為 2.80.0（#1713，`425df7bde`），tag 與 Release 已建；123 個圖磚在 data.itsmigu.com 的 sha256 全部相符；120 層在正式站逐層開啟（全國與城市兩種縮放），圖磚都正常載入、無錯誤，截圖已目視。
- 印度國會選區放大後選區之間有細縫，是來源的簡化版界線造成（圖例已註明簡化版），不修。
- 未測：正式站點擊資訊卡、英日文介面、Safari／Firefox、實體手機。
