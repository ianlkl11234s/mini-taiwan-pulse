# Status

**最後更新**：2026-12-26 v2.79.0（前一版 v2.78.1 於 12-25）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.78.1 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-26：v2.79.0

- 東南亞第一批網格 11 層（東帝汶、汶萊、新加坡地形；東帝汶、汶萊地表溫度；柬埔寨易淹區、紅樹林；馬來西亞 2021 淹水）#1702；上游 analytics #728、pulse-data #268，5 份資料包已發布。
- 從 #1702 合併點切出發版，**沒有帶 develop 上較晚合併的 #1704**（撤權時關閉資訊卡），留給下一版。
- 沒有資料庫變更；AI 分析倉庫未重組（站主決定只發版）。
- 01:15 核對正式站為 2.79.0（#1705，`2b0c39273`），tag 與 Release 已建；11 個圖磚在 data.itsmigu.com 的 sha256 全部相符；11 層逐層開啟，畫面與圖例正常、無錯誤。
- 未測：正式站點擊資訊卡、Safari／Firefox、實體手機。
