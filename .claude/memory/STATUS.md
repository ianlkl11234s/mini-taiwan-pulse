# Status

**最後更新**：2026-12-25 v2.78.1（前一版 v2.78.0 於 12-25）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.78.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-25：v2.78.1

- 日本周邊即時船舶（站主限定）：船位之間的直線會穿過陸地時改沿船多的海面繞行 #1699；海面格網 `world/jp_sea_routing/sea_grid.v1.bin.gz`（0.98 MB）已在 S3／R2，產生程式 analytics #727。
- 登出或撤權後清掉殘留船位 #1698；另關掉算路線的 Worker（快取含船位）。
- 用 12-24 真實船位在本機量：穿過陸地的 412 段有 385 段改走海面，補上的路線 0 段穿陸；30 段短距離維持直線。
- 用假船位在瀏覽器測撤權：船位、畫面數量、拖尾、Worker 都歸零。
- 沒有資料庫變更。
- 16:55 核對正式站為 2.78.1（#1701，`a1cb50d7c`），tag 與 Release 已建；格網檔 sha256 相符、算路線的 Worker 可讀、首頁與文章無錯誤；未登入呼叫三支日本船舶函式都被拒。
- 未測：Safari／Firefox、實體手機；正式站畫面待站主登入確認（PELYR-1）。
