# Status

**最後更新**：2026-12-22 v2.71.0 發版（前一版 v2.70.0 於 2026-12-20）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-12-22/STATUS-history.md`](../../docs/archive/2026-12-22/STATUS-history.md)（v2.70.0 以前）、[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-22：v2.71.0

- Monitor 新版分區 #1604；停水、水利署警戒水位、桃機異動由 Worker 代取接上正式站 #1610。發版後要在正式站確認三個來源沒有被上游擋掉。
- 整合修正 #1609（13 支 PR，原 commit 保留）；LASS 微型感測下架、開站下載量上限 #1610。
- 全面盤點與文件校正 #1608；週紀錄 #1603、#1605。
- 沒做：收集器部署（gis-data-collectors #304）、gis-platform #296 套用、分析倉庫切換，三者都要站主另外同意。
