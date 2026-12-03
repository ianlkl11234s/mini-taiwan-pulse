# 臺中 A3 財損事故（tw-accidents-taichung-a3）

> **Slug**：`tw-accidents-taichung-a3`（analytics `pipelines/transportation/taichung_a3_accident/`）
> **狀態**：dev（分支 `feat/tw-accidents-taichung-a3`，PR 到 develop，未合併）

## 一句話說明
新增子圖層 `trafficAccidentsTaichungA3`（執法治安 › 交通事故）：臺中市警察局 115 年 1～9 月 A3（僅財損）事故 52,079 點，只有臺中市；全國 A1／A2 檔（見 [tw-accidents-2026](../tw-accidents-2026/README.md)）沒有 A3，全國 A3（87495）只有地址，所以這是唯一有座標的 A3 來源。

## 圖層
| Key | 檔案 | 點數 | 來源 |
|---|---|---|---|
| `trafficAccidentsTaichungA3` | `public/geo/taichung_a3_accidents_2026_v1.pmtiles`（4.5 MB，gitignored，走 S3 deploy-assets） | 52,079 | 臺中市政府警察局 115 年各月交通事故資料（data.gov.tw 177293 等 9 檔） |

## 口徑與限制
- 範圍：臺中市、2026-01～09（10 月檔尚未發布；來源月檔續發布時重做，PMTiles 用 `_v2` 新檔名）。
- 只取事故類別代碼 3（A3）。**代碼 4 每月約 300 筆，官方代碼表（臺中市警察局「112 年 7 月起新版道路交通事故調查報告表代碼對照」）沒有定義，未納入、不猜。**
- 代碼依該官方表轉寫（天候、道路類別、事故類型、肇因、當事者車種）；對不到的代碼 popup 顯示原碼並標「未解碼」，空白不顯示。轉寫後的文字是中文（en／ja 的 popup 欄名有翻譯，值沒有）。
- A3 很多欄位沒填：道路類別約 11% 有值、事故類型約 73% 有值，照實留空；圖例 5 類是當事者車種的併組（大型車＝大客車、大貨車、聯結車、曳引車；沒填歸「其他」）。
- 不輸出機關電話／傳真、職業、駕照、飲酒、受傷程度等欄。
- 來源月檔表頭各月不一致（pipeline 已處理）。
