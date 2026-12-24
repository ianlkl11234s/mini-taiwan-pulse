# 地方輪廓・鄉鎮檔案 handoff（2026-12-15）

> 原名「領土格」，2026-12-14 改名為「地方輪廓」，卡片叫「輪廓卡」。本文件只放指標；口徑與數字以下方正本為準。

## 現況

- 正式站（v2.66.0 起）：鄉鎮檔案十一段，七批約 70 題，推估人口改依 2025-12 戶籍校正。
- #1510 已隨 v2.67.0 發布：英文介面輪廓卡、說明預設收合、房價五年變化。正式站逐項驗收未做。

## PR

| 內容 | mini | analytics | 版本 |
|---|---|---|---|
| 老人照顧、公共運輸兩題＋鄉鎮檔案（版面 B）、改名 | #1478、#1479 | #582 | v2.63.0 |
| 十一段、12 題、人口戶籍校正（資料 20261215） | #1497 | #598 | v2.64.0 |
| 第 2–6 批：人口社經、距離與醫療、農漁牧、污染、族群、政治（資料 20261220） | #1501 | #604 | v2.65.0 |
| 第 7 批 19 題、英日文屬性提示（資料 20261221） | #1505 | #609 | v2.66.0 |
| 英文輪廓卡、說明收合、房價五年變化（資料 20261222） | #1510 | #612 | v2.67.0 |
| 索引＋22 縣市切片 | #1655 | — | v2.76.0 |
| 第 8 批：氣候、教育、育兒、觀光、網路與日常服務、公司設立解散、災害補充；打開預設鄉鎮（資料 20261224） | #1686 | #725 | 待發版 |
| 發版 PR | #1499／#1500、#1502／#1503、#1506／#1507 | — | — |

## 正本與程式位置

- **盤點與口徑**：在 analytics `docs/topic-research/place_profile_aspects/`
  - `aspect_master_20261215.md`：總表 89 題、章節、分批計畫
  - `b7_caliber_compare_20261215.md`：第 7 批兩種算法對照、109–112 年房價回補計畫
- **資料管線**：analytics `pipelines/analysis/tw_h3_grid/`
  - 主要程式：`14b_aspects_town.py`、`_aspects*.py`、`16_town_profile.py`、`19_regression.py`、`17_handoff_<tag>.py`
  - 說明：README 的各版段落；輸出目錄裡的 `FRONTEND_HANDOFF.md`（§8–§15）
- **試算與驗證**：analytics `pipelines/analysis/tw_h3_state/q9`～`q20*.py`
- **前端**：`src/territory/`
  - `TownProfile.tsx`、`townProfileModel.ts`
  - `townProfileSections.ts`：十一段設定表，每段主畫面最多 6 個
  - `TownProfileNotes.tsx`：說明收合
  - `townProfileGlossary.ts`、`cardTextTranslations.ts`、`sourceLabelTranslations.ts`、`attrNoteTranslations.ts`：三語
- **資料檔**：都在 `public/geo/h3_territory/`，登記在 lock
  - 鄉鎮檔案：`town_profiles_<tag>.json`
  - 展開時才載入：`town_details_<tag>.json`
  - 格網、PMTiles、欄位包：沿用 `20261215`
- **版面檢查**：`scripts/qa/tp_layout_check.py`，參數有 `--lang en`、`--notes`、`--cjk`、`--focus`

## 站主定案（改之前先問）

- **版面**：版面 B，檔案頁取代左側面板。十一段，沒有資料的段隱藏，每段主畫面最多 6 個。
- **說明收合**：每列只留名稱、年份、數字、名次，其餘說明預設收合。不收的只有缺值原因、段落開頭句、前三後三、相似鄉鎮表。
- **名次**：一律寫方向（第 N 高／低）；值為 0 不排名。
- **中性題**：族群、政治、宗教、組成類不排名，也不進有利／不利與相似鄉鎮。
- **政治**：只放檔案頁，不進地圖；只寫黨名與得票率，不用陣營色；未提名寫「未提名」；2026 縣市長標「開票當晚統計」。
- **刑案**：不放。
- **育兒條件**：只列各項與全台位置，不打總分（2026-12-24）。
- **商家**：只用公司設立與解散，小吃店等行號不抓（2026-12-24）。
- **預設單位**：地方輪廓打開是鄉鎮（2026-12-24）。
- **缺值**：null 寫「未涵蓋」並說明原因，不寫 0。資料有疑慮時照樣呈現，並註明限制。

## 新增鄉鎮題的流程

1. 資料端開新 tag，`TW_H3_PREV` 設成前一版。只重產 town_profiles／town_details，格網不重算。
2. 跑 `19_regression`，舊欄位必須 0 變動；每題抽 3 個鄉鎮，從原始檔手算核對。
3. 前端換 tag，用 `scripts/preprocess/split-town-profiles.mjs` 切片，lock 只登記索引、22 個縣市切片與 town_details（整包原檔與 schema_ref 不登記）。資料測試要先用 existsSync 判斷有沒有資料檔再讀，因為 CI 沒有資料檔。
4. `deploy-asset-put` → `site-sync` dry-run → `--execute` → 用 curl 核對大小 → PR → 發版。上傳、合併、發版都要站主同意。

## 待辦

- TERR-13：政治要不要獨立成一個分類，等站主決定。
- TERR-14：2025 年房價成交筆數約只有 2024 年的一半，原因未查。
- 村里名沒有官方英譯，英文介面仍顯示中文，已決定先不處理。
