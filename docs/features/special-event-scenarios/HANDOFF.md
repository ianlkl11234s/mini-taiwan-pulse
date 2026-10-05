# 特殊情境 POC 接手點

日期：2026-10-05（Asia/Taipei）。規劃見 [PLAN.md](./PLAN.md)，資料收據見 [source-receipt.json](./source-receipt.json)。

## 執行

Worktree：`/Users/migu/.codex/worktrees/special-event-scenarios/mini-taiwan-pulse`

Branch：`codex/special-event-scenarios`，base `origin/develop` / `dcd09427`。

```sh
npm run dev -- --host 127.0.0.1 --port 3743 --strictPort
```

開啟 http://127.0.0.1:3743/tools/special-events.html 。此入口為 dev-only，未加入 production build inputs。node_modules 為主 checkout 現有依賴的 symlink；無需 .env。若搬移 worktree，先重新準備依賴。

## 本輪已驗證：六套設備甘特圖

- 2025 官方 Set 1–6 支援計畫：6 列、41 個賽程／轉運／整備階段；2026 來源地脈絡：5 列＋第六套未公開列，18 個階段。兩年不能對應編號。
- 26 個手工地區代表點，未提供港口或貨物 GPS；所有連線是起訖示意，實測貨物軌跡 0 條。
- 日期有依據的賽程錨點、推定展示窗口、約略兩週航程、報導日、完全未知日期五種語意。窗口不是真實工期，未知日期只列先後順序。
- 地圖與甘特圖選段連動、每年獨立游標、播放／暫停、月份跳轉、All Off、透明度、暗／淡色。
- `npx tsc -b` 通過；25 tests passed（cargoData 4、cargoTimeline 3、timeline 3、design guard 15）。沒有執行全站測試或部署。
- 瀏覽器已目視地圖與六列，操作選段詳情、2025/2026 游標保留、播放/重設、All Off、暗淡色。窄視窗 433 CSS px（390 viewport override，既有 zoom）body scrollWidth=innerWidth；甘特圖區域橫向捲動。已還原 viewport。
- 開發 HMR 曾遇 mapReady 殘留造成 source 尚未存在，已加入來源／圖層 guard 與重新初始化 ready，後續 HMR 恢復正常。
- 預覽截圖：`/Users/migu/.codex/visualizations/2026/10/05/01a10acd-595e-7711-8270-61319ebead19/cargo-gantt-preview.jpg`。
- 已取代前一版兩段路線 fixture；目前 source contract 是 `src/special-events/cargoData.ts`。Natural Earth 底圖仍用原驗證資產。

## 明確未做

沒有全年度物流實績資料包、F1 以外情境切換、真實 GPS／AIS／ADS-B、白沙屯軌跡、warehouse/Agent reader、主 App 整合、collector、排程、資料庫、公開資產或部署。主 checkout 保持原分支且無本輪改動；本 worktree 成果依使用者要求提交保留於 `codex/special-event-scenarios`。沒有 push / PR / merge / deploy。

下一步：先檢閱情境入口與回放語意，確認後按 PLAN P1 在主站整合 ScenarioHost。白沙屯需先取得可再利用 GPS；不用虛構資料補齊。
