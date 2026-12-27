# Weekly Audit — 每週巡檢報告

> 每週一份，ISO 週編號（`YYYY-Www.md`）。跑法：對 Claude 說 `/weekly-audit`。
> 設計依據：[`docs/proposal/weekly-audit-2026-08-21/README.md`](../../proposal/weekly-audit-2026-08-21/README.md)

## 這裡放什麼

上線之後的**持續健康度**：圖層還有沒有資料、線上資產還在不在、Supabase 長多大、
效能有沒有退化、文件有沒有跟上、結構有沒有跑掉。

不放：單次 feature 的驗收（→ `docs/features/<slug>/`）、
session 收尾（→ `.claude/memory/STATUS.md`）、一次性稽核（→ `docs/audit/` 頂層）。

## 趨勢表

每週報告產出後追加一列。數字直接來自該週報告，**不依賴 `.claude/.cache/`**
（cache 不進版控，換機器就沒了；報告進版控，才是可靠的比較基準）。

| 週次 | Supabase | live schema | S3 | 慢 RPC(>200ms) | 真斷更表 | 線上 404 | 孤兒資產 | 🔴 | 🟡 |
|---|---|---|---|---|---|---|---|---|---|
| [2026-W34](2026-W34.md) | 37 GB | 509 表 / 33 GB | 3.74 GB / US$0.09 | 40（無基準） | 0 | 2（刻意下架） | 41 / 809 MB | 0 | 17 |
| [2026-W38](2026-W38.md) | 39 GB | 657 表 / 32 GB | 9.96 GB / US$0.25 | 40（snapshot） | 待人工判讀 | 未完成全資產 sweep | 待引用核對 | 0 | 見報告 |
| [2026-W49](2026-W49.md) | 40 GB | 815 表 / 34 GB | blocked（listing 逾時）；R2 70.1 GB | ≥40（LIMIT 上限，11-17 reset） | 9 | 0（1 筆暫時性） | 184 / 3.92 GB（含國家包誤報，實約 69 / 1.1 GB） | 3 | 14 |
| [2026-W49 VM 複查](2026-W49-vm.md) | blocked | blocked | blocked | blocked | blocked | 0（1 筆收集器誤報） | blocked | 0（僅可驗範圍） | 9 |
| [2026-W50](2026-W50.md) | 40 GB | 837 表 / 34 GB | 62.64 GB（deploy-assets）/ US$1.57；R2 86.4 GB（2 bucket） | blocked | 2（地震兩表；重跑後） | 0（1 筆誤報） | blocked | 0（僅可驗範圍） | 8 |
| [2026-W51 本機](2026-W51-mac.md) | 38 GB | 847 表 / 32 GB | 62.96 GB（deploy-assets）/ US$1.57；R2 全帳號 103.8 GB | ≥40（12-13 reset） | 0 確認、1 待查 | 13（誤刪，ASSET-3；收集器 blocked，手動 HEAD） | blocked | 1 | 8 |
| [2026-W51 VM](2026-W51-vm2.md) | 38 GB | 860 表 / 32 GB | 64.75 GB（deploy-assets）/ US$1.62；R2 68.0 GB（2 bucket） | blocked | 0 確認、1 落後 | 0（1 筆誤報） | blocked | 0（僅可驗範圍） | 8 |
| [2026-W52](2026-W52.md) | 39 GB | 881 表 / 32 GB | 67.85 GB（deploy-assets）/ US$1.70；R2 74.1 GB（2 bucket） | blocked | 3（CEMS、放流水、AISStream） | 0（手動全量 2,547；404 皆預期） | blocked | 1 | 10 |

## 怎麼讀報告

| 級別 | 意思 | 處置 |
|---|---|---|
| 🔴 | 資料斷更／線上 404／成本異常跳升／安全 | **停下來問**，不自行處置 |
| 🟡 | 需要判斷或有成本，不緊急 | 進報告 + append 到 `.claude/memory/BACKLOG.md` |
| 🟢 | 純整潔問題 | 依白名單自動修（分開 commit，可單獨 revert） |

收集器失敗時報告會標 `blocked`，**不會**因為沒收到資料就寫成「無異常」。
