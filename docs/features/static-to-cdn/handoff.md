# static-to-cdn 交接
<!-- portfolio-contract: frontend -->

此功能將既有靜態 RPC 快照交給前端。從 `scripts/export/export-static-rpc-snapshots.sh` 查來源，對照 `src/data/staticRpc.ts` 的 URL、欄位與快取。各資料集依自身契約核對，單次匯出成功不能證明 CDN 已更新。

[功能說明與驗收脈絡](README.md)
