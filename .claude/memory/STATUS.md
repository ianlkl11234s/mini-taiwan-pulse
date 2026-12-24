# Status

**最後更新**：2026-12-24 v2.77.1 hotfix（前一版 v2.77.0 於同日）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.76.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-24：v2.77.1（hotfix）

- 鄉鎮檔案載入中不再空白、提早下載程式檔（#1692）；正式站實測正常與慢速都正確。develop 的國道看板文章沒有隨這版發布。

## 2026-12-24：v2.77.0

- 鄉鎮檔案第 8 批（資料 20261224）與地方輪廓打開預設鄉鎮 #1686（analytics #725）；24 個資料檔已在 S3／R2，逐檔核對雜湊。
- 美國第 3～8 波 #1678、波多黎各與關島第 2～8 波及美國文化、遊憩 2 層 #1682：共 191 層、195 個圖磚檔；倉庫未組裝，AI 分析查不到。
- 日本周邊即時船舶（站主限定）#1679：後端 12-24 已上線。
- 18:13 核對正式站為 2.77.0（#1689，`da8d0139a`），tag 與 Release 已建；219 個新資料檔公開網址大小相符。
- 正式站看過：打開地方輪廓預設鄉鎮、埔里鎮的孩子與教育／氣候／災害／觀光四段；美國、波多黎各、關島各 3 層畫得出來。
- 未測：其餘 182 層海外圖層未逐層看；日本船舶需站主登入（PELYR-1）；Safari／Firefox、實體手機。
