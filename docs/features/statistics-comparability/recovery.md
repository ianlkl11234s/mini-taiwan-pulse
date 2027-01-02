# 統計比較復原操作

> **2027-01-02 更新（pulse-board #414）**：下面提到的 `recovery/` 資料夾已不存在，改用本段重跑；其餘內容是 2026-09-17 的歷史紀錄。

## 現在怎麼重跑

來源的網址與 SHA-256 登記在 `scripts/statistics/comparison_inputs.py`。缺檔會自動從登記的網址補，內容不同就停。

```sh
python3 scripts/statistics/build_a2_statistics.py
python3 scripts/statistics/build_area_comparisons.py
python3 scripts/statistics/build_additional_comparisons.py   # 要先跑完 A2
python3 scripts/statistics/build_education_transport_comparisons.py
```

- 產出在 `scripts/statistics/.cache/`（不進版控），`--data-root` 可換位置；只寫本機，不會上傳。
- 行政區邊界與人口檔在 taipei-gis-analytics，位置用環境變數 `GIS_ANALYTICS_ROOT` 指定；邊界檔也可用 `--crosswalk`。
- 另外幾支（土地、一級產業、住宅）用 `--manifest` 與 cache 參數，清單與分子檔可共用同一個 `.cache/`。
- 人口比較：`python3 scripts/statistics/build_population_comparisons.py --out <產出資料夾>`，清單與分子檔缺了會自己從公開網址補（pulse-board #420）。

2027-01-02 重產結果：全部 244 組、33,172 列的數值與狀態和線上相同，其中 221 組整檔位元相同。其餘 23 組只有附帶欄位不同：
- A2 事故 3 組與由它算出的 6 組：線上的來源欄寫著本機路徑，現在改寫官方網址；後 6 組的 release_id 因此不同。
- 醫療與長照人口比 14 組：程式在 2026-09-18 之後多帶了分子的維度標籤。

線上資料沒有更換。日後要重新發布，release_id 有變的組要一併更新前端登記。

## 範圍與資料位置

本輪從 `a9d522f4` 後的 forensics replay 重建本地程式與資料。使用下列持久位置：

```text
/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/mini-taiwan-pulse/recovery/data/statistics-audit-live-manifest.json
/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/mini-taiwan-pulse/recovery/data/statistics-comparison-cache
/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/mini-taiwan-pulse/recovery/data/statistics-comparison-data
```

`statistics-comparison-data/cdn/assembly-receipt.json` 是本輪組裝結果的 receipt；其 `LOCAL_ONLY` 狀態表示不具發布或 production 意義。`inventory.json`、`layer-audit.md` 是重建盤點，並非原檔 byte 恢復。

## 本地重跑

在 `recovery/statistics-comparability` 下，以顯式路徑執行：

```sh
python3 -m pytest scripts/statistics -q
VITE_STATISTICS_CDN_BASE=http://127.0.0.1:5373 npx vite-node scripts/statistics/verify_comparison_runtime.ts
npm test
npm run build
```

若需本地 preview，使用復原資料根目錄與 cache；不讀取或記錄 `.env` 值：

```sh
python3 scripts/statistics/serve_comparison_preview.py \
  --root ../data/statistics-comparison-data/cdn \
  --cache ../data/statistics-comparison-cache
```

## 證據邊界

- Python 24 passed、runtime 256/256、組裝 receipt 與 648 routing results 是本輪已寫入 `../forensics`／`../data` 的本地證據。
- frontend、build 與 browser 必須讀本輪 `*-recovery.log` 或 [`evidence/recovery/`](./evidence/recovery/)；早期 `evidence/`、舊 `/private/tmp` 和先前驗收記錄不可替代。
- frontend 為 1,390 passed、4 skipped（28.84s）；build 已通過（只有既有 chunk 警告），browser 已完成代表情境且 dev errors 為空。詳見 [驗收](./acceptance.md)。

## Bundle 備份

`evidence/local-preview-bundle.tar.gz` 包含完整增量合併 manifest 與 244 組比較資產；以 `evidence/recovery/bundle-receipt.json` 核對 SHA。原有 534 個 artifact／geometry 位於 sibling cache，bundle 不重複封裝，保留其原始 CDN content hash 參照。

復原分支：`codex/statistics-comparability-recovery-20260917`。本機 `.env.local` 的 Statistics base 指向 `http://127.0.0.1:5373`，未納入 Git；本地 preview 使用 port 3761。
