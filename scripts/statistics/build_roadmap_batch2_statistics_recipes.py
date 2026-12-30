#!/usr/bin/env python3
"""Build the Roadmap batch-2 atlas statistics families from the analytics handoff recipes.

Families (one output JSON each, atlas recipe schema in src/data/atlasStatisticsTypes.ts):
  financeAccess 金融服務據點與可及性（G10；docs/handoff/finance-access-statistics-recipes.json，11 recipes）
  twTelecom    電信信令人口（鄉鎮／縣市 × 停留／活動人數 4＋比率 3＝14 recipes；docs/handoff/telecom-population-recipes.json）
  stateAssets  國有資產與國營事業資產（G16；docs/handoff/state-assets-statistics-recipes.json，23 recipes）
  culture      街頭藝人登記人數（G23；docs/handoff/culture-coin-street-performers-recipes.json，2 recipes）
  financeAccessExt 金融服務可及性延伸（G10 延伸；docs/handoff/finance-access-ext-statistics-recipes.json，10 recipes）
  openData     縣市開放資料完整度（30 天地圖挑戰 Day 18 NULL；docs/handoff/tw-opendata-completeness-recipes.json，5 recipes）
  twExtB2      台灣圖層延伸 B2 統計（新住民子女就學 5、鄉鎮前二十大姓 3、現存坑洞數 1；
               docs/topic-research/tw_layer_ext_20261120/b2/r2/b2-recipes.json，9 recipes；各層 tab_theme 併入既有統計主題）
  twExtB1      台灣圖層延伸 B1 統計（法定傳染病鄉鎮／縣市 × 病例數／每十萬人，4 recipes，維度 疾病×感染來源；
               docs/topic-research/tw_layer_ext_20261120/b1/r2/b1-recipes.json；tab_theme 併入「醫療與長照」的「傳染病」）
  twExtB4      台灣圖層延伸 B4 統計（109 年普查常住人口 6、原住民族別 4、住宅用電鄉鎮／縣市 4、公司登記動態 4、未參加健保比 2、
               工商普查鄉鎮 3；docs/topic-research/tw_layer_ext_20261120/b4/r2/b4-recipes.json，23 recipes；tab_theme 併入既有統計主題）
  twAdminRollup 村里／鄉鎮公司登記與實價登錄彙總（公司家數、每千人家數、地方特色產業〔類別〕、房屋買賣單價中位數、成交筆數，2 層級 × 5 指標＝10 recipes；
               docs/topic-research/tw_h3_grid/stat_bundles/admin-rollup-recipes.json，公司 tab_theme＝財稅與消費、不動產併入「住宅與不動產」）
  twGapfill    領土格缺口補資料（統計軌，2026-12-01）：國土利用現況調查 168851（公園綠地廣場面積／每人面積、一級用地面積 3 層）、
               健保第五、六類身心障礙者 26770／26771（人數、每千人 2 層）、NCC 行動通信基地臺執照數 41256（1 層），共 6 recipes；
               docs/handoff/tw-gapfill-statistics-recipes.json；tab_theme 分別併入「環境與資源」「醫療與長照」
  twExtB5      台灣圖層延伸 B5 縣市間遷徙（由縣市 OD 加總：淨遷入人數／率、遷入、遷出，4 recipes；
               docs/topic-research/tw_layer_ext_20261120/b5/r2/b5-recipes.json；併入「人口與教育」的「遷徙」；淨遷入用 diverging）

Inputs (taipei-gis-analytics, read-only):
  --root     analytics checkout. The handoff recipes are the trimmed R2 form (release_id／period／dimensions only),
             so each option's bundle is read from data/processed/<theme>/<dataset_id>/releases/<release_id>.json.

The handoff carries no presentation, so this script owns it: sidebar group／option labels, default dimensions, fixed
breaks (quantiles of the default period, fixed across periods), partial-period flags, status legend labels and legend
notes. Values, periods, boundaries, publishers, licences and source URLs always come from the release bundles; every
option is cross-checked against its bundle (dataset／indicator／unit／id／period／boundary／level and the exact
(area_code, dimensions) tuple covering all 22 counties／368 townships), and statuses without a legend label abort.

Usage:
  python3 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --root <analytics checkout> [--family culture]
  （twExtB2 的 handoff 檔在 analytics worktree、bundle 在主 checkout 的 data/processed：用一個 staging root，
   docs/ 連到 worktree、data/ 連到主 checkout。）
  npx vite-node --script scripts/statistics/build_statistics_recipe_catalogs.ts
"""
from __future__ import annotations

import argparse
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parents[2] / "src/data"
AREA_COUNT = {"village": 7973, "township": 368, "county": 22}
OGDL = "政府資料開放授權條款-第1版"

# ── 各家族的呈現設定 ────────────────────────────────────────────────────────────
# layer：key、group（同一列的群組 key）、group_label、option_label、subgroup、visual、digits，
# 選填 defaults（維度預設值）、notes（圖例逐行說明）、status（狀態→圖例標籤）、zero_note、breaks、annual（年資料：非全年期別標部分期）、
# binary（0／1 旗標的兩級標籤 (值 0, 值 1)：breaks 固定 [1]，圖例只列兩級）。

CULTURE_SOURCE = "出典：文化部 文化幣可用藝文消費點（data.gov.tw 177601，2026-10-24 下載）；政府資料開放授權條款-第1版。"
CULTURE_NOTES = [
    CULTURE_SOURCE,
    "名冊登記人數，依登記或聯絡地址所在行政區計，不是表演地點；不含姓名。",
    "臺中市西區 100 人多為登記於草悟道（登記地址只定位到地名），不代表居住於西區。",
    "名冊為自願登記，臺中市偏多可能反映制度差異，不宜解讀為各地實際街頭藝人分布。",
    "點位見「文化」主題的「文化幣藝文消費點」（不含街頭藝人）。",
]


# ── 國有資產（G16）──────────────────────────────────────────────────────────────
def src_note(org: str, title: str, nid: str) -> str:
    return f"出典：{org} {title}（data.gov.tw {nid}）；政府資料開放授權條款-第1版。"


FNP = "財政部國有財產署"
SA_LAND_SRC = src_note(FNP, "國有非公用土地管理區分報告表", "30583")
SA_PROP_SRC = src_note(FNP, "國有非公用房地數量價值報告表", "30580")
SA_RENT_SRC = src_note(FNP, "歷年國有非公用不動產出租統計", "6720")
SA_RES_SRC = src_note(FNP, "國有非公用住宅用地統計表", "36963")
TS_RENT_SRC = src_note("台灣糖業股份有限公司", "可供出租土地資訊", "25754")
TS_ANN_SRC = src_note("台灣糖業股份有限公司", "資產公告土地明細資料", "101669")
MOJ_SRC = src_note("法務部行政執行署", "所屬分署已拍定不動產資料（各年季度檔）", "178752 等")
SA_STOCK = "114 年底存量（單一期）。"
SA_LAND_SUBTOTAL = "管理區分含「未處理土地」「已處理土地」兩個小計，不可跨類加總；已處理土地不屬現有庫存。"
SA_PROP_SUBTOTAL = "分類含「土地」「房屋」兩個小計，不可跨類加總；房屋面積為建物面積。"
SA_VALUE = "每平方公尺價值只供縣市間比較，不可乘回面積或加總成國有財產總值（來源未註明是帳面價值或公告現值）。"
SA_IDLE_SHARE = "占比分母為未處理土地面積（13 個管理區分合計）。"
SA_RENT = "91–99 年臺中、臺南、高雄為改制前縣＋市合併值；連江縣 91–93 年無資料。"
TS_RENT = "台糖公告「可供出租」的土地清單，不是台糖持有土地總量；清單沒列到的鄉鎮為未涵蓋（斜線），不是 0。"
TS_ANN = "歷年標租標的，非持有地（2016 年起至下載日累計公告）；清單沒列到的鄉鎮為未涵蓋（斜線），不是 0。"
TS_LISTINGS = "公告列數未去重（同地號被公告幾次就計幾次）；面積與地號數已依地號去重。"
MOJ = "行政執行（欠稅、罰鍰等）拍賣的已拍定件數，不是國有財產、也不含法院拍賣，不代表當地房市；來源無金額。"
MOJ_PARTIAL = "2026 年只到 9 月 30 日（部分年），不可與全年比較。"
MOJ_TOWN = "某縣市當年有標的未填鄉鎮時，該縣市所有鄉鎮當年標示為無資料（斜線），不是 0；小鄉鎮逐年波動大。"
SA_NA_VALUE = {"not_applicable": "不適用（該類面積為 0，沒有單位價值）"}
SA_RENT_MISSING = {"missing": "無資料（連江縣 91–93 年來源為「-」，不是 0）"}
TS_MISSING = {"missing": "未涵蓋（台糖清單未列此鄉鎮，不是 0）"}
MOJ_TOWN_MISSING = {"missing": "無資料（該縣市當年有標的未填鄉鎮，鄉鎮值不完整；不是 0）"}


def sa(key, group, group_label, option, sub, digits, notes, **extra):
    return dict(key=key, group=group, group_label=group_label, option_label=option, subgroup=sub, visual="housing", digits=digits, notes=notes, **extra)


STATE = "國有資產"
SOE = "國營事業資產"
MOJ_SUB = "行政執行拍賣"
LAND_DEF = {"管理區分": "未處理土地"}
PROP_DEF = {"分類": "土地"}
STATE_ASSETS_LAYERS = [
    sa("statsStateLandIdleArea", "stateLandIdle", "閒置國有地", "面積", STATE, 1, [SA_LAND_SRC, SA_STOCK]),
    sa("statsStateLandIdleShare", "stateLandIdle", "閒置國有地", "占未處理土地比例", STATE, 1, [SA_LAND_SRC, SA_STOCK, SA_IDLE_SHARE]),
    sa("statsStateLandIdleParcels", "stateLandIdle", "閒置國有地", "筆戶數", STATE, 0, [SA_LAND_SRC, SA_STOCK]),
    sa("statsStateLandStatusShare", "stateLandStatus", "國有地管理區分占比", "各管理區分占比", STATE, 1, [SA_LAND_SRC, SA_STOCK, SA_IDLE_SHARE], defaults={"管理區分": "閒置"}),
    sa("statsStateLandArea", "stateLand", "國有非公用土地", "面積", STATE, 1, [SA_LAND_SRC, SA_STOCK, SA_LAND_SUBTOTAL], defaults=LAND_DEF),
    sa("statsStateLandParcels", "stateLand", "國有非公用土地", "筆戶數", STATE, 0, [SA_LAND_SRC, SA_STOCK, SA_LAND_SUBTOTAL], defaults=LAND_DEF),
    sa("statsStateLandValuePerSqm", "stateLand", "國有非公用土地", "每平方公尺價值", STATE, 0, [SA_LAND_SRC, SA_STOCK, SA_VALUE, SA_LAND_SUBTOTAL], defaults=LAND_DEF, status=SA_NA_VALUE),
    sa("statsStatePropertyArea", "stateProperty", "國有非公用房地", "面積", STATE, 1, [SA_PROP_SRC, SA_STOCK, SA_PROP_SUBTOTAL], defaults=PROP_DEF),
    sa("statsStatePropertyParcels", "stateProperty", "國有非公用房地", "筆戶數", STATE, 0, [SA_PROP_SRC, SA_STOCK, SA_PROP_SUBTOTAL], defaults=PROP_DEF),
    sa("statsStatePropertyValuePerSqm", "stateProperty", "國有非公用房地", "每平方公尺價值", STATE, 0, [SA_PROP_SRC, SA_STOCK, SA_VALUE, SA_PROP_SUBTOTAL], defaults=PROP_DEF, status=SA_NA_VALUE),
    sa("statsStateLandRentalArea", "stateLandRental", "國有不動產出租", "出租面積", STATE, 1, [SA_RENT_SRC, SA_RENT], annual=True, status=SA_RENT_MISSING),
    sa("statsStateLandRentalParcels", "stateLandRental", "國有不動產出租", "出租筆數", STATE, 0, [SA_RENT_SRC, SA_RENT], annual=True, status=SA_RENT_MISSING),
    sa("statsStateResidentialArea", "stateResidential", "國有住宅用地", "面積", STATE, 1, [SA_RES_SRC, SA_STOCK], defaults={"計畫區別": "都市計畫區"}),
    sa("statsStateResidentialParcels", "stateResidential", "國有住宅用地", "筆數", STATE, 0, [SA_RES_SRC, SA_STOCK], defaults={"計畫區別": "都市計畫區"}),
    sa("statsTaisugarRentableArea", "taisugarRentable", "台糖可供出租土地（公告）", "面積", SOE, 1, [TS_RENT_SRC, TS_RENT], status=TS_MISSING),
    sa("statsTaisugarRentableParcels", "taisugarRentable", "台糖可供出租土地（公告）", "地號數", SOE, 0, [TS_RENT_SRC, TS_RENT], status=TS_MISSING),
    sa("statsTaisugarAnnouncedArea", "taisugarAnnounced", "台糖歷年標租標的", "面積（依地號去重）", SOE, 1, [TS_ANN_SRC, TS_ANN, TS_LISTINGS], status=TS_MISSING),
    sa("statsTaisugarAnnouncedParcels", "taisugarAnnounced", "台糖歷年標租標的", "地號數（去重）", SOE, 0, [TS_ANN_SRC, TS_ANN, TS_LISTINGS], status=TS_MISSING),
    sa("statsTaisugarAnnouncedListings", "taisugarAnnounced", "台糖歷年標租標的", "公告列數（未去重）", SOE, 0, [TS_ANN_SRC, TS_ANN, TS_LISTINGS], status=TS_MISSING),
    sa("statsMojAuctionItems", "mojAuction", "行政執行署拍定不動產", "縣市・標的數", MOJ_SUB, 0, [MOJ_SRC, MOJ, MOJ_PARTIAL], annual=True),
    sa("statsMojAuctionLots", "mojAuction", "行政執行署拍定不動產", "縣市・拍賣案數", MOJ_SUB, 0, [MOJ_SRC, MOJ, MOJ_PARTIAL], annual=True),
    sa("statsMojAuctionItemsByCategory", "mojAuction", "行政執行署拍定不動產", "縣市・標的數（依類別）", MOJ_SUB, 0, [MOJ_SRC, MOJ, MOJ_PARTIAL], annual=True, defaults={"拍賣類別": "住宅"}, breaks=[1, 3, 6, 12]),
    sa("statsMojAuctionItemsTown", "mojAuction", "行政執行署拍定不動產", "鄉鎮・標的數", MOJ_SUB, 0, [MOJ_SRC, MOJ, MOJ_PARTIAL, MOJ_TOWN], annual=True, status=MOJ_TOWN_MISSING, breaks=[1, 2, 4, 8]),
]

# 交付 disclosure 照用，只把內部欄名／dataset id／狀態代碼換成中文（資料限制卡給一般讀者看）。
DISCLOSURE_REPLACEMENTS = [
    # G10 延伸（要在通用的「標 missing」之前）：handoff 寫「臺中市標 missing」已過期：bundle 為兩列合計（analytics TAICHUNG_MODE=sum，UDI-0076）
    ("本處不自行加總也不擇一，臺中市兩指標標 missing，兩列原值留在 processing.parameters.taichung_raw_rows。", "臺中市兩指標為來源兩列合計（來源未說明第二列所指）。"),
    ("臺中市 missing（來源重複列）。", "臺中市為來源兩列合計。"),
    ("dimensions 管理區分含兩個小計", "管理區分含兩個小計"),
    ("dimensions.管理區分 為 20 類（含兩個小計）。", "管理區分為 20 類（含兩個小計）。"),
    ("dimensions.分類 為 9 類（含土地、房屋兩個小計）。", "分類為 9 類（含土地、房屋兩個小計）。"),
    ("dimensions 計畫區別分都市計畫區、非都市計畫區。", "計畫區別分都市計畫區、非都市計畫區。"),
    ("dimensions.計畫區別。", ""),
    ("dimensions.拍賣類別 為來源原值。", "拍賣類別為來源原值。"),
    ("面積 0 為 not_applicable。", "面積 0 時單位價值為不適用。"),
    ("標 missing", "標示為無資料"),
    ("announced_listings 才是", "「公告列數」才是"),
    ("auctioned_items＝", "標的數＝"),
    ("auctioned_lots＝", "拍賣案數＝"),
    # G10
    ("（data.gov.tw 24357，A15_City_CNT.csv）", "（data.gov.tw 24357）"),
    ("（household_registration_population）", ""),
    ("也不產每萬人 release", "也不產每萬人期別"),
    ("underserved_area_flag：", "名單旗標："),
    ("underserved_institution_count：", "各類機構家數："),
    ("金馬合併值保留在 processing.parameters.merged_regions", "金馬合併值另存於處理參數"),
    ("改用 financial_branches_county（", "改用「金融機構分支數（縣市）」（"),
    ("dimensions.機構類別 16 類（含家數合計）；金門、連江 missing（來源合併）。", "機構類別 16 類（含家數合計）；金門、連江無資料（來源合併）。"),
    ("dimensions.機構類別；只名單內鄉鎮有值。", "機構類別；只名單內鄉鎮有值。"),
    ("dimensions.機構類別 7 值（含合計）。", "機構類別 7 值（含合計）。"),
    ("（筆數見 processing.parameters）", "（筆數見處理參數）"),
    ("機台數請看縣市 atm_count_county", "機台數請看縣市「金融卡 ATM 台數」"),
    ("分支數口徑同 financial_branches_county（前六類）", "分支數口徑同「金融機構分支數（縣市）」（前六類）"),
    # G10 延伸
    ("（含總計；階層見 processing.parameters.industry_hierarchy）", "（含總計，有上下層）"),
    ("與既有 industry_census_county（全行業 × 組織別的場所單位數）互補", "與既有「工商普查場所單位數」（全行業 × 組織別）互補"),
    ("戶籍人口（household_registration_population 同年 12 月底）", "戶籍人口（同年 12 月底）"),
    ("dimensions.行業別 35 值（含總計）；階層見 industry_hierarchy。", "行業別 35 值（含總計）。"),
    ("dimension 交易類型區分三種；txn_count 單位萬筆", "交易類型分三種；筆數單位萬筆"),
    ("，txn_share 為該縣市", "，結構比為該縣市"),
    ("其萬筆與結構比逐月放在 processing.parameters.non_physical_channel。", "其萬筆與結構比逐月另存於處理參數。"),
    ("dimensions.交易類型：金融卡交易／跨行通匯／國際卡在台提款；交易發生地口徑。", "交易類型：金融卡交易／跨行通匯／國際卡在台提款；交易發生地口徑。"),
    ("dimensions.交易類型；分母含其他非實體通路（24356、24367）。", "交易類型分三種；分母含其他非實體通路（24356、24367）。"),
    ("與央行 13653 的 financial_institutions_county 不同", "與央行 13653 的「各縣市金融機構家數」不同"),
    ("（data.gov.tw 24315，Comm5_Merchant.csv）", "（data.gov.tw 24315）"),
    ("（原檔 sha256 見 raw_sha256）", ""),
]

# ── 金融服務據點與可及性（G10）──────────────────────────────────────────────────
FISC = "財金資訊股份有限公司"
FA_ATM_SRC = src_note(FISC, "金融卡-ATM 台數縣市分佈", "24357")
FA_ATM_MACHINES = "加入財金跨行系統的金融卡 ATM 機台數，不是裝設地點數；裝設點見鄉鎮「ATM 裝設點數」。"
FA_ATM_PER10K = "每萬人只在有戶籍人口快照的期別計算（各年 12 月與 2026 年 8 月），其他月份不外推。"
FA_UNDER_SRC = src_note("金融監督管理委員會銀行局", "金融服務欠缺地區鄉鎮名單", "119808")
FA_UNDER_BASIS = ("判定依據：金管會金管銀合字第 11002745482 號令所定「金融機構分支機構家數待增加地區」第一類"
                  "（無本國銀行或信用合作社，且平均每一金融機構服務人口高於全國平均）；資料日 115/06/30，48 鄉鎮、14 縣市。第二類名單未開放，不在本圖。")
FA_UNDER_ZERO = "0＝不在名單（不是缺值，也不代表當地金融服務充足）。"
FA_UNDER_BINARY = ("不在名單", "列入名單")
FA_UNDER_INST = "只有名單內 48 鄉鎮有值；屏東獅子鄉、花蓮萬榮鄉、臺東金峰鄉各類皆 0 家（含郵局、農會）。"
FA_UNDER_MISSING = {"missing": "不在名單（來源未提供，不是 0）"}
FA_CBC_SRC = src_note("中央銀行金融業務檢查處", "各縣市金融機構分布情形統計表", "13653")
FA_CBC = "基準日 115/09/30；總機構與分行（局、庫、社、部、公司）各算一單位，其餘分支不計。"
FA_KINMATSU = "金門縣、連江縣來源合併為「金馬地區」一列，合併計算未拆分，兩縣標無資料（斜線）。"
FA_KINMATSU_MISSING = {"missing": "無資料（金門、連江來源合併計算未拆分；不是 0）"}
FA_BRANCH_SRC = src_note(FISC, "總分支機構位置查詢一覽表", "24323")
FA_BRANCH = "依名冊地址計數（下載日 2026-10-24），只計本國銀行、外國銀行、陸商銀行、信用合作社、農會與漁會信用部的分支機構；郵局營業據點見郵局圖層。"
FA_BRANCH_VS_CBC = "本國銀行比央行統計略多（名冊含營業部、國外部等非分行單位）。"
FA_SITES_SRC = src_note(FISC, "金融機構 ATM 位置查詢一覽表、總分支機構位置查詢一覽表", "24333、24323")
FA_SITES = "ATM 為「裝設點」數（同一地點多台算一點），不是機台數；下載日 2026-10-24。"
FA_TOWN = "地址只寫市名或解析不到時，依定位點所在鄉鎮歸屬。"
FA_PER10K_POP = "每萬人以戶籍人口（2026 年 8 月）為分母。"
FA_SUB = "金融服務可及性"


def fa(key, group, group_label, option, digits, notes, **extra):
    return dict(key=key, group=group, group_label=group_label, option_label=option, subgroup=FA_SUB, visual="labor", digits=digits, notes=notes, **extra)


BRANCH_DEF = {"機構類別": "合計（前六類）"}
FINANCE_ACCESS_LAYERS = [
    fa("statsAtmCount", "financeAtmCount", "金融卡 ATM 台數（縣市）", "台數", 0, [FA_ATM_SRC, FA_ATM_MACHINES]),
    fa("statsAtmPer10k", "financeAtmCount", "金融卡 ATM 台數（縣市）", "每萬人台數", 1, [FA_ATM_SRC, FA_ATM_MACHINES, FA_ATM_PER10K]),
    fa("statsFinanceUnderserved", "financeUnderserved", "金融服務欠缺鄉鎮（第一類）", "名單鄉鎮", 0, [FA_UNDER_SRC, FA_UNDER_BASIS],
       binary=FA_UNDER_BINARY, zero_note=FA_UNDER_ZERO),
    fa("statsFinanceUnderservedInstitutions", "financeUnderserved", "金融服務欠缺鄉鎮（第一類）", "名單內各類機構家數", 0, [FA_UNDER_SRC, FA_UNDER_BASIS, FA_UNDER_INST],
       defaults={"機構類別": "金融機構數合計"}, status=FA_UNDER_MISSING),
    fa("statsFinancialInstitutions", "financeInstitutionsCbc", "各縣市金融機構家數（央行）", "家數", 0, [FA_CBC_SRC, FA_CBC, FA_KINMATSU],
       defaults={"機構類別": "家數合計"}, status=FA_KINMATSU_MISSING),
    fa("statsFinancialBranches", "financeBranches", "金融機構分支數", "縣市・分支數", 0, [FA_BRANCH_SRC, FA_BRANCH, FA_BRANCH_VS_CBC], defaults=BRANCH_DEF),
    fa("statsFinancialBranchesPer10k", "financeBranches", "金融機構分支數", "縣市・每萬人分支數", 2, [FA_BRANCH_SRC, FA_BRANCH, FA_PER10K_POP]),
    fa("statsFinancialBranchesTown", "financeBranches", "金融機構分支數", "鄉鎮・分支數", 0, [FA_SITES_SRC, FA_BRANCH, FA_TOWN], defaults=BRANCH_DEF),
    fa("statsFinancialBranchesPer10kTown", "financeBranches", "金融機構分支數", "鄉鎮・每萬人分支數", 2, [FA_SITES_SRC, FA_BRANCH, FA_TOWN, FA_PER10K_POP]),
    fa("statsAtmSitesTown", "financeAtmSites", "ATM 裝設點數（鄉鎮）", "裝設點數", 0, [FA_SITES_SRC, FA_SITES, FA_TOWN]),
    fa("statsAtmSitesPer10kTown", "financeAtmSites", "ATM 裝設點數（鄉鎮）", "每萬人裝設點數", 1, [FA_SITES_SRC, FA_SITES, FA_TOWN, FA_PER10K_POP]),
]

# ── 金融服務可及性延伸（G10 延伸）──────────────────────────────────────────────
FE_SRC = src_note("行政院主計總處", "工業及服務業普查 金融及保險業場所單位數－按縣市別及細行業別分", "122340")
FE_UNIT = "場所單位＝金融及保險業的營業處所（銀行分行、證券商、保險代理人公司、投顧公司等），不是公司數；北中南東與金馬小計不收。"
FE_CHANGE = "105→110 年多項行業大幅變動（如其他金融服務業 +63%、投資顧問業 +99%），原因未查證；兩期請分開看，不建議比較變化。"
FE_PER10K = "每萬人＝場所單位數 ÷ 110 年底戶籍人口 ×10,000；只有 110 年（105 年無人口分母）。"
TX_SRC = src_note(FISC, "金融卡交易、跨行通匯、國際卡在台提款 交易縣市分佈（月）", "24356、24348、24367")
TX_BASIS = "口徑是交易發生地（交易系統記錄的縣市），不是持卡人居住地，不可解讀為居民消費、所得或金融活躍度。"
TX_INTERBANK = "跨行通匯臺北占 5–6 成，疑為依入帳機構所在地計，不是民眾所在地，不可解讀為消費或所得；三種交易類型各用自己的色階。"
TX_SHARE = "結構比＝占該類型全部交易的百分比；金融卡交易與國際卡在台提款的分母含其他非實體通路，所以 22 縣市加總小於 100%。"
TX_ZERO = "0 代表不到約 50 筆（來源四捨五入到 0.01 萬筆），不是沒有交易。"
TX_SHARE_ZERO = "0 代表占比不到 0.005%（來源四捨五入到 0.01%），不是沒有交易。"
LI_SRC = src_note("財團法人保險事業發展中心", "最近一年壽險業分支機構家數", "24593")
LI_TAICHUNG = "臺中市為來源兩列合計（2025 年分公司 12＋3 家、通訊處 417＋43 處），來源未說明第二列所指；兩列合計才等於來源總計。"
LI_OFFICE = "通訊處是壽險公司的業務單位，來源只有各縣市家數、沒有地址。"
DM_SRC = src_note(FISC, "金融卡特約商店", "24315")
DM_SCOPE = "金融卡（簽帳）特約商店名冊，不是所有商店；不含只收信用卡或行動支付的店。"
DM_DATE = "期別＝下載日 2026-10-24；上游檔沒有資料日。"
DM_UNALLOC = "新竹市約 8.3%、嘉義市約 11.5% 的商店地址沒寫區，無法歸屬，兩市各區值偏低（全國未歸屬 1,937 家、0.47%）。"
DM_EXCL = "已排除全國同址超過 200 家的 9 個地址（共 5,489 家：平台代收、計程車隊、連鎖總部集中登記）。"
DM_INCL = "含集中登記地址，會灌高總部所在區（如臺北南港 4,606 家，排除後 2,372 家）；一般比較請用「排除集中登記地址」。"
DM_ADDR = "同址多店算一處（夜市、市場攤商會被壓成一處）。"
DM_PER10K = "每萬人＝排除集中登記地址後的家數 ÷ 戶籍人口（2026 年 8 月）×10,000。"
DM_ZERO = "0 自成最淺一級（如金門烏坵鄉為 0，不是無資料）。"
FAX_FE = "金融及保險業場所單位（縣市）"
FAX_TX = "金融卡類交易縣市分佈"
FAX_LI = "壽險業分支機構（縣市）"
FAX_DM = "金融卡特約商店（鄉鎮）"
TX_DEF = {"交易類型": "金融卡交易"}
FE_DEF = {"行業別": "總計"}
FINANCE_ACCESS_EXT_LAYERS = [
    fa("statsFinanceEstablishments", "financeEstablishments", FAX_FE, "場所單位數", 0, [FE_SRC, FE_UNIT, FE_CHANGE], defaults=FE_DEF, dim_order="industry_hierarchy"),
    fa("statsFinanceEstablishmentsPer10k", "financeEstablishments", FAX_FE, "每萬人場所單位數", 2, [FE_SRC, FE_UNIT, FE_PER10K], defaults=FE_DEF, dim_order="industry_hierarchy"),
    fa("statsDebitCardTxnCount", "debitCardTxn", FAX_TX, "交易筆數", 2, [TX_SRC, TX_BASIS, TX_INTERBANK], defaults=TX_DEF, fractional=True, zero_note=TX_ZERO, nonphysical=True),
    fa("statsDebitCardTxnShare", "debitCardTxn", FAX_TX, "縣市結構比", 2, [TX_SRC, TX_BASIS, TX_INTERBANK, TX_SHARE], defaults=TX_DEF, zero_note=TX_SHARE_ZERO, nonphysical=True),
    fa("statsLifeInsurerBranches", "lifeInsurerBranches", FAX_LI, "分公司家數", 0, [LI_SRC, LI_TAICHUNG]),
    fa("statsLifeInsurerAgencyOffices", "lifeInsurerBranches", FAX_LI, "通訊處家數", 0, [LI_SRC, LI_OFFICE, LI_TAICHUNG]),
    fa("statsDebitMerchantsPer10k", "debitMerchants", FAX_DM, "每萬人商店數（排除集中登記）", 1, [DM_SRC, DM_SCOPE, DM_DATE, DM_EXCL, DM_PER10K, DM_UNALLOC]),
    fa("statsDebitMerchantsExclBulk", "debitMerchants", FAX_DM, "商店數（排除集中登記）", 0, [DM_SRC, DM_SCOPE, DM_DATE, DM_EXCL, DM_UNALLOC], zero_note=DM_ZERO),
    fa("statsDebitMerchants", "debitMerchants", FAX_DM, "商店數（含集中登記）", 0, [DM_SRC, DM_SCOPE, DM_DATE, DM_INCL, DM_UNALLOC], zero_note=DM_ZERO),
    fa("statsDebitMerchantAddresses", "debitMerchants", FAX_DM, "店址數", 0, [DM_SRC, DM_SCOPE, DM_DATE, DM_ADDR, DM_UNALLOC], zero_note=DM_ZERO),
]

CULTURE_ZERO = "0 人自成最淺一級（名冊在該區無登記，不是無資料）。"

# ── 縣市開放資料完整度（30 天地圖挑戰 Day 18 NULL，2026-11-18）──────────────────────
# 衍生統計：本站整理的開放資料平台目錄，不是單一 data.gov.tw 資料集，所以授權與來源名稱照實寫（family license／spec source_title）。
OD_LICENSE = "衍生統計；目錄 metadata 取自各政府開放資料平台（多為政府資料開放授權條款-第1版）"
OD_SOURCE_TITLE = "政府開放資料平台目錄（本站整理，2026-10-30 版）"
OD_SRC = "出典：本站整理的政府開放資料平台目錄（data.gov.tw＋14 縣市平台＋9 中央平台，2026-10-30 版）。"
OD_SCOPE = "只算縣市自己發布、同名去重後的資料集；0 或偏少＝本目錄查無，不代表縣市沒有公開。"
OD_PORTAL = "基隆、新竹縣、彰化、嘉義縣、屏東、花蓮、臺東、金門的自有平台不在目錄內，新北、連江只收幾十列：這 10 縣市的筆數與主題數是下限，比例只代表目錄內收到的部分。"
OD_SPLIT = "資料集數不是資料量：同一報表逐月、逐區拆檔會讓數字膨脹。"
OD_COORD = "座標＝有經緯度、座標欄或圖資格式（SHP、KML、GeoJSON 等），依目錄標籤判定，未逐筆驗證。"
OD_SHARE = "比例＝座標級資料集數 ÷ 該縣市資料集數。"
OD_SPATIAL = "空間資訊＝座標、地址或只到行政區；地址與行政區要再定位，不能直接上地圖。"
OD_THEMES = "18 類主題中至少有 1 筆座標級資料的類數（不含未分類）；不受拆檔灌水影響。"
OD_CLASS = "主題沿用目錄既有分類，抽查錯誤約 12%；1–5 筆的小格子對分類很敏感。"
OD_ZERO = "最淺色含 0（本目錄查無，不代表沒有公開）。"
OD_GROUP = "openDataCompleteness"
OD_GROUP_LABEL = "縣市開放資料完整度"
OD_SUB = "開放資料完整度（Day 18 NULL）"
OD_DIM = {"主題": "全部"}


def od(key, option, digits, notes, **extra):
    return dict(key=key, group=OD_GROUP, group_label=OD_GROUP_LABEL, option_label=option, subgroup=OD_SUB, visual="utilities",
                digits=digits, notes=[OD_SRC, OD_SCOPE, OD_PORTAL, *notes], source_title=OD_SOURCE_TITLE, **extra)


OPEN_DATA_LAYERS = [
    od("statsOpenDataDatasets", "資料集數", 0, [OD_SPLIT, OD_CLASS], defaults=OD_DIM, dim_order="theme_order",
       default_breaks=[400, 800, 1500, 2500], zero_note=OD_ZERO),
    od("statsOpenDataCoordDatasets", "有座標資料集數", 0, [OD_COORD, OD_SPLIT, OD_CLASS], defaults=OD_DIM, dim_order="theme_order",
       default_breaks=[10, 50, 100, 300], zero_note=OD_ZERO),
    od("statsOpenDataCoordShare", "有座標比例", 1, [OD_SHARE, OD_COORD], breaks=[3, 6, 10, 20]),
    od("statsOpenDataSpatialShare", "有空間資訊比例", 1, [OD_SPATIAL], breaks=[20, 30, 45, 60]),
    od("statsOpenDataThemesWithCoords", "有座標主題數", 0, [OD_THEMES, OD_CLASS], breaks=[5, 9, 13, 16]),
]

# ── 台灣圖層延伸 B2（2026-11-20）：新住民子女就學、鄉鎮前二十大姓、現存坑洞數 ──────────
MOE = "教育部統計處"
NRC_SRC = f"出典：{MOE} 新住民子女就讀國中小學生人數資料－鄉鎮市區別（data.gov.tw 146649）；政府資料開放授權條款-第1版。"
NRC_SCOPE = "依就讀學校所在鄉鎮市區，不是學生住家；108–114 學年，學年度為 8 月 1 日至翌年 7 月 31 日。"
NRC_SMALL = "小鄉鎮學生少，占比與人數的年度波動大。"
NRC_HSINCHU = "113、114 學年新竹市國小鄉鎮加總比教育部縣市表少約 4%，來源未說明原因。"
NRC_NA = {"not_applicable": "不適用（該鄉鎮沒有該學制學生，占比無從計算）"}
SUR_SRC = "出典：內政部戶政司 全國各鄉鎮市區前二十大姓人口數按性別分（data.gov.tw 42518）；政府資料開放授權條款-第1版。"
SUR_SCOPE = "戶籍登記姓氏，不等於族群；2023 年 6 月與 2018 年 6 月兩期；每鄉鎮只公開前 20 姓。"
SUR_MISSING = {"missing": "未進該鄉鎮前二十大（來源未公開，不是 0）"}
PIT_SRC = "出典：經濟部地質調查及礦業管理中心 各縣市現存坑洞數統計（data.gov.tw 29076）；政府資料開放授權條款-第1版。"
PIT_SCOPE = "早期盜濫採土石遺留坑洞；94–113 年（民國年，日曆年區間）；台中、台南、高雄為改制前縣＋市合併值。"
PIT_BREAK = "113 年起為專案列管，口徑與 112 年以前不同，不可直接比較增減。"
PIT_ZERO = "0＝來源填 0（該縣市當年列管坑洞為 0），不是無資料。"
SURNAME_CATEGORIES = [
    (1, "陳", "#e45756"), (2, "林", "#4c78a8"), (3, "黃", "#f2a93b"), (4, "張", "#54a24b"),
    (8, "劉", "#b279a2"), (7, "吳", "#72b7b2"),
]
SURNAME_OTHER_COLOR = "#9ca3af"


def b2(key, group, group_label, option, sub, digits, notes, **extra):
    return dict(key=key, group=group, group_label=group_label, option_label=option, subgroup=sub, digits=digits, notes=notes, **extra)


TW_EXT_B2_LAYERS = [
    b2("statsNrcStudentsTownship", "nrcStudents", "新住民子女就讀國中小", "國小＋國中人數", "新住民子女就學", 0, [NRC_SRC, NRC_SCOPE, NRC_SMALL, NRC_HSINCHU],
       visual="education", theme_dir="education", breaks=[10, 50, 150, 400]),
    b2("statsNrcStudentsElementaryTownship", "nrcStudents", "新住民子女就讀國中小", "國小人數", "新住民子女就學", 0, [NRC_SRC, NRC_SCOPE, NRC_SMALL, NRC_HSINCHU],
       visual="education", theme_dir="education", breaks=[10, 50, 150, 400]),
    b2("statsNrcStudentsJuniorTownship", "nrcStudents", "新住民子女就讀國中小", "國中人數", "新住民子女就學", 0, [NRC_SRC, NRC_SCOPE, NRC_SMALL],
       visual="education", theme_dir="education", breaks=[5, 20, 60, 150]),
    b2("statsNrcShareTotalTownship", "nrcStudents", "新住民子女就讀國中小", "占國中小學生比（111–114 學年）", "新住民子女就學", 1, [NRC_SRC, NRC_SCOPE, NRC_SMALL, "108–110 學年各有 1 所私立實驗學校對不到鄉鎮，合計占比未產。"],
       visual="education", theme_dir="education", status=NRC_NA, breaks=[3, 5, 8, 12]),
    b2("statsNrcShareElementaryTownship", "nrcStudents", "新住民子女就讀國中小", "占國小學生比", "新住民子女就學", 1, [NRC_SRC, NRC_SCOPE, NRC_SMALL, NRC_HSINCHU],
       visual="education", theme_dir="education", status=NRC_NA, breaks=[3, 5, 8, 12]),
    b2("statsSurnameTop1Township", "surname", "鄉鎮前二十大姓", "第一大姓", "姓氏（戶籍）", 0, [SUR_SRC, SUR_SCOPE, "色塊只標前 6 名（共 326 個鄉鎮），其餘姓氏併為灰色「其他姓氏」；點選鄉鎮看姓氏。"],
       visual="population", theme_dir="demographics",
       categorical=dict(categories=SURNAME_CATEGORIES, other_color=SURNAME_OTHER_COLOR, other_label="其他姓氏")),
    b2("statsSurnameTop1ShareTownship", "surname", "鄉鎮前二十大姓", "第一大姓占戶籍人口比", "姓氏（戶籍）", 1, [SUR_SRC, SUR_SCOPE],
       visual="population", theme_dir="demographics", breaks=[10, 12, 15, 20]),
    b2("statsSurnameShareTownship", "surname", "鄉鎮前二十大姓", "選姓占戶籍人口比", "姓氏（戶籍）", 1, [SUR_SRC, SUR_SCOPE, "選姓後只顯示該姓；全國前 20 姓取各鄉鎮前二十大名單內合計人口最多者，是下界，不是戶政司官方排名。"],
       visual="population", theme_dir="demographics", defaults={"surname": "陳"}, status=SUR_MISSING),
    b2("statsAbandonedPitsCounty", "abandonedPits", "現存坑洞數（早期盜濫採土石遺留）", "現存坑洞數", "遺留坑洞", 0, [PIT_SRC, PIT_SCOPE, PIT_BREAK, PIT_ZERO],
       visual="environment", theme_dir="environment", tab_theme="災害風險 Disaster Risk", data_theme="災害風險統計", breaks=[1, 5, 30, 150], zero_note=PIT_ZERO),
]
TW_EXT_B2_LOCATION = {
    "nrcStudents": "就讀學校所在鄉鎮市區（不是學生住家）",
    "surname": "戶籍登記地所在鄉鎮市區（戶籍人口）",
    "abandonedPits": "坑洞所在縣市（來源表所列縣市；台中、台南、高雄為改制前縣＋市合併值）",
}

# ── 台灣圖層延伸 B1（2026-11-20）：疾管署法定傳染病（鄉鎮 10 病、縣市 12 病）──────────
CDC_SRC = "出典：衛生福利部疾病管制署 法定傳染病地區年齡性別統計表（data.gov.tw 179290 等 12 檔，月檔）；政府資料開放授權條款-第1版。"
CDC_SCOPE = "疾管署確定病例，依發病日（梅毒、淋病為診斷日）的年份；病例居住地所在行政區；2026 年未完整，不收。"
CDC_ZERO = "月檔只列有病例的列，未列的行政區在該年記為 0 例（最淺一級），不是無資料。"
CDC_SMALL = "小數字照來源不遮蔽；人口少的鄉鎮 1 例就會有很高的每十萬人比率，年度波動大，宜看多年。"
CDC_UNALLOC = "改制前舊縣鄉鎮與「其他」的病例不歸屬任何鄉鎮、不攤分（10 病 2003–2025 合計 116 例，占比極小）。"
CDC_ORIGIN = "感染來源分全部、本土、境外移入：境外移入指感染來源，不是居住地。"
CDC_RATE = "每十萬人比率＝病例數 ÷ 當年年底戶籍人口 × 10 萬，只有 2018 年起。"
CDC_SCALE = "色階每個疾病各一套（取全部期別非零值的分位數），不同疾病的顏色不可互比。登革熱 2023 年單年爆發（26,706 例），其他年份大多落在較淺的級距。"
CDC_COUNTY_ONLY = "梅毒、淋病來源只有縣市欄，只在縣市層可選；兩病的本土與境外移入病例也各自有資料（境外移入指感染來源），可用感染來源切換。"
CDC_ONLY_COUNTY = "縣市版另含梅毒、淋病（診斷日）。"


CDC_LOC_TOWN = "病例居住地所在鄉鎮市區（境外移入病例也依居住地）"
CDC_LOC_COUNTY = "病例居住地所在縣市（境外移入病例也依居住地）"
CDC_DISC = "疾管署法定傳染病確定病例（地區年齡性別統計表）。月檔只列有病例的列，未列的行政區在該年記為 0 例；改制前舊縣鄉鎮與「其他」的病例未歸屬、不攤分；小數字照來源不遮蔽，人口少的鄉鎮比率年波動大，宜看多年；每十萬人口比率只有 2018 年起（分母為當年年底戶籍人口）；境外移入為感染來源，不是居住地。"
CDC_NA = {"not_applicable": "不適用（該病當年尚未列為法定傳染病，不是 0）"}


CDC_RATE_STATUS = {**CDC_NA, "missing": "無資料（2018、2019 年有 2 個鄉鎮缺當年戶籍人口分母，比率無從計算；不是 0）"}


def b1(key, option, digits, notes, **extra):
    return dict(key=key, group="notifiableCases", group_label="法定傳染病", option_label=option, subgroup="傳染病",
                visual="health", digits=digits, notes=notes, disclosure=CDC_DISC, defaults={"disease": "dengue", "origin": "all"},
                pool_periods=True, tab_theme="醫療與長照 Health & Care", data_theme="疾病與健康統計 Disease & Health Statistics", **extra)


TW_EXT_B1_LAYERS = [
    b1("statsHealthNotifiableCasesTownship", "鄉鎮・病例數", 0, [CDC_SRC, CDC_SCOPE, CDC_ZERO, CDC_UNALLOC, CDC_ORIGIN, CDC_SCALE], counts=True, qs=(0.5, 0.75, 0.9), status=CDC_NA, location_semantics=CDC_LOC_TOWN, label="法定傳染病病例數"),
    b1("statsHealthNotifiableRatePer100kTownship", "鄉鎮・每十萬人病例率", 1, [CDC_SRC, CDC_SCOPE, CDC_RATE, CDC_ZERO, CDC_SMALL, CDC_UNALLOC, CDC_ORIGIN, CDC_SCALE], qs=(0.25, 0.5, 0.75, 0.9), status=CDC_RATE_STATUS, location_semantics=CDC_LOC_TOWN, label="法定傳染病病例率"),
    b1("statsHealthNotifiableCasesCounty", "縣市・病例數", 0, [CDC_SRC, CDC_SCOPE, CDC_ZERO, CDC_ORIGIN, CDC_ONLY_COUNTY, CDC_COUNTY_ONLY, CDC_SCALE], counts=True, qs=(0.5, 0.75, 0.9), status=CDC_NA, location_semantics=CDC_LOC_COUNTY, label="法定傳染病病例數"),
    b1("statsHealthNotifiableRatePer100kCounty", "縣市・每十萬人病例率", 1, [CDC_SRC, CDC_SCOPE, CDC_RATE, CDC_ZERO, CDC_ORIGIN, CDC_ONLY_COUNTY, CDC_COUNTY_ONLY, CDC_SCALE], qs=(0.25, 0.5, 0.75, 0.9), status=CDC_RATE_STATUS, location_semantics=CDC_LOC_COUNTY, label="法定傳染病病例率"),
]
TW_EXT_B1_ORIGIN_LABELS = {"all": "全部", "local": "本土", "imported": "境外移入"}
TW_EXT_B1_DIM_LABELS = {"disease": "疾病別", "origin": "感染來源"}

# ── 台灣圖層延伸 B4（2026-11-20）：普查常住人口、原住民族別、住宅用電、公司登記動態、健保未參加比、工商普查鄉鎮 ──────────
B4_TAB_POP = "人口與教育 Population & Education"
B4_TAB_HEALTH = "醫療與長照 Health & Care"
B4_TAB_ENV = "環境與資源 Environment & Resources"
B4_TAB_FISCAL = "財稅與消費 Fiscal & Consumption"
B4_DATA = "台灣圖層延伸統計 B4"
B4_CENSUS_SRC = "出典：行政院主計總處 109 年人口及住宅普查 各縣市鄉鎮市區別常住人口統計（data.gov.tw 18505 等系列）；戶籍人口取內政部 ODRP014 109 年 10 月底；政府資料開放授權條款-第1版。"
B4_CENSUS_SCOPE = "普查標準時點 2020-11-08（109 年，10 年一次）；常住人口不含移工。"
B4_CENSUS_DIFF = "「常住減戶籍」＝常住人口減戶籍人口：戶籍人口取 10 月底，與普查標準時點相差 8 天；負值＝戶籍在此、人住別處，正值＝人住這裡、戶籍不在。0 為分界，不是無資料。"
B4_CENSUS_RATIO = "占比依普查表分母（大專以上占比的分母為 15 歲以上常住人口）；人口少的鄉鎮占比波動大。"
B4_TRIBE_SRC = "出典：內政部戶政司 現住原住民人口按性別、身分、原住民族別分（data.gov.tw 77052）；政府資料開放授權條款-第1版。"
B4_TRIBE_SCOPE = "平地＋山地原住民（戶籍登記）；平埔族群不含；107–114 年每年 12 月，另有 115 年 10 月。「尚未申報」族別者另列、不計入最多族。"
B4_TRIBE_TOP1 = "色塊只標前 8 族（以最新期各族為最多族的鄉鎮數計；並列第 9 名的賽德克併入其他族），其餘族別併為灰色「其他族」；點選鄉鎮看族別。並列第一或該鄉鎮無原住民時不上色。"
B4_TRIBE_NA = {"not_applicable": "不適用（該鄉鎮無原住民或並列第一，不上色）"}
B4_KWH_SRC = "出典：台灣電力公司 鄉鎮市（郵遞區）別用電統計資料（data.gov.tw 14135）；政府資料開放授權條款-第1版。"
B4_KWH_SCOPE = "只取「表燈非營業用」（以一般住宅為主，不等於住宅）；105–114 年，每年 12 個月加總。用戶數是電表戶數，不是戶籍戶。"
B4_KWH_GAP = "新竹市、嘉義市台電只分到市，鄉鎮層東／北／香山區、東／西區未涵蓋，縣市層完整。烏坵用戶數不揭露。"
B4_KWH_29935 = "與縣市「住宅用電（月）」（台電 29935）口徑不同：本層全國約為其 94%，兩者不可混用。"
B4_KWH_DONG = "東引每戶用電全台最高（約 400 戶、每月 50–80 萬度），來源如此，原因未查。"
B4_KWH_STATUS = {"missing": "未涵蓋（台電只分到市，不是 0）", "suppressed": "不揭露（用戶數來源不揭露，不是 0）"}
B4_CO_SRC = "出典：經濟部商業發展署 公司解散、撤銷及廢止家數／新設立家數／現有家數－按縣市分（data.gov.tw 29262、29269、29261）；政府資料開放授權條款-第1版。"
B4_CO_SCOPE = "按公司登記所在地（總公司），不是營業地或工廠；只含公司，不含商業登記（行號）；2010–2025 年，月檔加總為年；舊縣市已併入現行直轄市。"
B4_CO_RATE = "每千家解散率＝當年解散撤銷廢止家數 ÷ 年底現有家數 × 1,000；2010、2019 等年份比率明顯跳高，原因未查證，不宜直接讀成倒閉潮。"
B4_NHI_SRC = "出典：衛生福利部中央健康保險署 全國設籍人口參加健保人數（data.gov.tw 37276）；分母為內政部戶政司同月（113 年 12 月）戶籍人口；政府資料開放授權條款-第1版。"
B4_NHI_SCOPE = "未參加健保比＝（戶籍人口 − 設籍人口參加健保人數）÷ 戶籍人口。未參加含長期出國停保、在監、失聯等，不等於經濟弱勢，也不是欠費；兩個來源同月相減，不是健保署提供的比率。"
B4_IND_SRC = "出典：行政院主計總處 110 年工商及服務業普查 各縣市／鄉鎮市區別場所單位經營概況（data.gov.tw 15707 等系列）；政府資料開放授權條款-第1版。"
B4_IND_SCOPE = "按場所單位所在地；2021 年底（110 年普查）；鄉鎮表沒有行業別。縣市版見「普查」群組。"
B4_IND_GAP = "桃園市新屋區從業員工數來源與平鎮區重複（疑誤植），標為無資料、差額不歸屬。"
B4_IND_STATUS = {"missing": "無資料（新屋區來源重複，不是 0）"}
B4_TRIBE_CATEGORIES = [
    (1, "阿美族", "#e45756"), (3, "排灣族", "#f2a93b"), (2, "泰雅族", "#4c78a8"), (4, "布農族", "#54a24b"),
    (8, "賽夏族", "#b279a2"), (7, "鄒族", "#72b7b2"), (12, "太魯閣族", "#ff9da6"), (5, "魯凱族", "#9d755d"),
]
B4_TRIBES = ["阿美族", "泰雅族", "排灣族", "布農族", "魯凱族", "卑南族", "鄒族", "賽夏族", "雅美族", "邵族", "噶瑪蘭族", "太魯閣族", "撒奇萊雅族", "賽德克族", "拉阿魯哇族", "卡那卡那富族", "尚未申報"]


def b4(key, group, group_label, option, sub, digits, notes, theme_dir, tab_theme, **extra):
    return dict(key=key, group=group, group_label=group_label, option_label=option, subgroup=sub, digits=digits, notes=notes,
                theme_dir=theme_dir, tab_theme=tab_theme, data_theme=extra.pop("data_theme", B4_DATA), **extra)


def b4_census(key, option, digits, notes, **extra):
    return b4(key, "censusResident", "109 年普查常住人口", option, "109 年普查常住人口", digits, [B4_CENSUS_SRC, B4_CENSUS_SCOPE, *notes], "demographics", B4_TAB_POP,
              visual="population", location_semantics="普查常住地所在鄉鎮市區（常住人口，不含移工）", source_title="109 年人口及住宅普查 各縣市鄉鎮市區別常住人口統計（data.gov.tw 18505 等系列）", **extra)


def b4_tribe(key, option, digits, notes, **extra):
    return b4(key, "indigenousTribe", "原住民族別人口", option, "原住民族別", digits, [B4_TRIBE_SRC, B4_TRIBE_SCOPE, *notes], "demographics", B4_TAB_POP,
              visual="population", location_semantics="戶籍登記地所在鄉鎮市區（戶籍原住民人口）", **extra)


def b4_kwh(key, option, digits, notes, **extra):
    return b4(key, "residentialKwh", "住宅用電（表燈非營業用，年）", option, "住宅用電（年）", digits, [B4_KWH_SRC, B4_KWH_SCOPE, *notes, B4_KWH_29935], "infrastructure", B4_TAB_ENV,
              tab_group="住宅用電", visual="utilities", annual=True, location_semantics="電表所在郵遞區對到的鄉鎮市區（縣市層為縣市）", **extra)


def b4_co(key, option, digits, notes, **extra):
    return b4(key, "companyDynamics", "公司登記動態（年）", option, "公司登記動態", digits, [B4_CO_SRC, B4_CO_SCOPE, *notes], "socioeconomic", B4_TAB_FISCAL,
              data_theme="財稅與消費統計 Fiscal & Consumption Statistics", visual="labor", annual=True, location_semantics="公司登記所在縣市（總公司）", **extra)


def b4_ind(key, option, digits, notes, **extra):
    return b4(key, "industryCensusTownship", "工商普查（鄉鎮）", option, "普查（鄉鎮）", digits, [B4_IND_SRC, B4_IND_SCOPE, *notes], "socioeconomic", B4_TAB_FISCAL,
              data_theme="財稅與消費統計 Fiscal & Consumption Statistics", visual="labor", location_semantics="場所單位所在鄉鎮市區", **extra)


TW_EXT_B4_LAYERS = [
    b4_census("statsCensusResidentVsRegisteredPctTownship", "常住相對戶籍（%）", 1, [B4_CENSUS_DIFF], diverging=True, breaks=[-40, -20, 0, 10, 20]),
    b4_census("statsCensusResidentMinusRegisteredTownship", "常住減戶籍（人）", 0, [B4_CENSUS_DIFF], diverging=True, breaks=[-10000, -3000, 0, 3000, 10000]),
    b4_census("statsCensusResidentPopulationTownship", "常住人口", 0, [], breaks=[5000, 15000, 40000, 100000]),
    b4_census("statsCensusElderlyShareTownship", "65 歲以上占比", 1, [B4_CENSUS_RATIO], breaks=[14, 17, 21, 26]),
    b4_census("statsCensusCollegeShareTownship", "大專以上占比", 1, [B4_CENSUS_RATIO], breaks=[22, 30, 40, 52]),
    b4_census("statsCensusMovedFromOtherCountyShareTownship", "5 年前住他縣市占比", 1, [B4_CENSUS_RATIO], breaks=[3, 4.5, 7, 11]),
    b4_tribe("statsIndigenousTribeTop1Township", "人數最多的族", 0, [B4_TRIBE_TOP1], status=B4_TRIBE_NA,
             categorical=dict(categories=B4_TRIBE_CATEGORIES, other_color="#9ca3af", other_label="其他族")),
    b4_tribe("statsIndigenousTribeTop1ShareTownship", "最多族的占比", 1, ["占該鄉鎮原住民人口比；並列第一或無原住民時不上色。"], status=B4_TRIBE_NA, breaks=[35, 45, 60, 80]),
    b4_tribe("statsIndigenousTribePopulationTownship", "各族人數", 0, ["選族別後只顯示該族人數；多數鄉鎮為個位數，0 自成最淺一級。"], defaults={"tribe": "阿美族"}, dim_values=B4_TRIBES, dim_labels={"tribe": "族別"}, breaks=[10, 50, 300, 1500]),
    b4_tribe("statsIndigenousTribeShareTownship", "各族占該鄉鎮原住民比", 1, ["選族別後只顯示該族占該鄉鎮原住民人口的比例；小鄉鎮分母小、比例波動大。"], defaults={"tribe": "阿美族"}, dim_values=B4_TRIBES, dim_labels={"tribe": "族別"}, breaks=[1, 5, 15, 40]),
    b4_kwh("statsResidentialKwhPerCustomerTownship", "鄉鎮・每戶每月用電（度）", 0, [B4_KWH_GAP, B4_KWH_DONG, "平均每戶每月用電＝全年度數 ÷ 12 個月用戶數加總。"], status=B4_KWH_STATUS, breaks=[200, 250, 300, 360], label="住宅用電每戶每月"),
    b4_kwh("statsResidentialKwhTownship", "鄉鎮・全年售電度數", 0, [B4_KWH_GAP], status=B4_KWH_STATUS, breaks=[20000000, 50000000, 150000000, 400000000], label="住宅用電全年度數"),
    b4_kwh("statsResidentialKwhPerCustomerCounty", "縣市・每戶每月用電（度）", 0, ["平均每戶每月用電＝全年度數 ÷ 12 個月用戶數加總。"], breaks=[260, 290, 340, 400], label="住宅用電每戶每月"),
    b4_kwh("statsResidentialKwhCounty", "縣市・全年售電度數", 0, [], breaks=[300000000, 1000000000, 3000000000, 6000000000], label="住宅用電全年度數"),
    b4_co("statsCompanyDissolvedPer1000County", "每千家解散撤銷廢止", 1, [B4_CO_RATE], breaks=[25, 30, 35, 45]),
    b4_co("statsCompanyNewCounty", "新設立家數", 0, [], breaks=[100, 500, 2000, 7000]),
    b4_co("statsCompanyDissolvedCounty", "解散撤銷廢止家數", 0, [], breaks=[60, 250, 1000, 4000]),
    b4_co("statsCompanyExistingCounty", "年底現有家數", 0, [], breaks=[2000, 6000, 30000, 100000]),
    b4("statsNhiUninsuredShareTownship", "nhiInsured", "未參加全民健保比", "鄉鎮・未參加健保比", "健保參加", 1, [B4_NHI_SRC, B4_NHI_SCOPE], "poi", B4_TAB_HEALTH,
       data_theme="疾病與健康統計 Disease & Health Statistics", visual="health", breaks=[2, 2.5, 3.3, 4.5], location_semantics="戶籍登記地所在鄉鎮市區（戶籍人口）", label="未參加健保比"),
    b4("statsNhiUninsuredShareCounty", "nhiInsured", "未參加全民健保比", "縣市・未參加健保比", "健保參加", 1, [B4_NHI_SRC, B4_NHI_SCOPE], "poi", B4_TAB_HEALTH,
       data_theme="疾病與健康統計 Disease & Health Statistics", visual="health", breaks=[2.2, 2.7, 3.2, 3.7], location_semantics="戶籍登記地所在縣市（戶籍人口）", label="未參加健保比"),
    b4_ind("statsIndustryEstablishmentsTownship", "場所單位數", 0, [], breaks=[300, 1000, 4000, 13000]),
    b4_ind("statsIndustryPersonsEngagedTownship", "年底從業員工人數", 0, [B4_IND_GAP], status=B4_IND_STATUS, breaks=[1000, 5000, 25000, 75000]),
    b4_ind("statsIndustryProductionValueTownship", "生產總額（千元）", 0, [], breaks=[1000000, 10000000, 100000000, 300000000]),
]

# ── 台灣圖層延伸 B5（2026-11-21）：縣市間遷徙（由縣市 OD 加總）──────────────────────
ODM_SRC = "出典：內政部 各直轄市、縣（市）間遷徙人口數按性別分（data.gov.tw 168209，月檔加總成年）；政府資料開放授權條款-第1版。"
ODM_SCOPE = "只算跨縣市的戶籍遷徙：不含遷往或遷自國外、初設戶籍、廢止戶籍、縣市內跨鄉鎮；戶籍登記不等於實際居住移動。"
ODM_DIFF = "與「人口遷徙（縣市）」層口徑不同（那層含國外遷入遷出與初設戶籍、率用年中人口），兩者數值不會相同，不可混看。"
ODM_NET = "淨遷入＝遷入－遷出，全國加總為 0；紫＝淨遷入、棕＝淨遷出。"
ODM_RATE = "淨遷入率＝淨遷入 ÷ 同年 12 月底戶籍人口 × 1000（‰；分母是年底，不是年中）。"
ODM_FLOWS = "縣市之間的流向弧線見「縣市間遷徙流向」圖層。"
ODM_DISC = ("內政部各直轄市、縣（市）間遷徙人口數（村里×遷入縣市月檔）加總成縣市 22×22 年度 OD 後取欄合計（遷入）、列合計（遷出）。"
            "只含跨縣市戶籍遷徙，不含國外、初設戶籍、縣市內跨鄉鎮；與「人口遷徙（縣市）」層（含國外、初設戶籍、年中人口）口徑不同。"
            "淨遷入率分母為同年 12 月底戶籍人口。")


def b5(key, option, digits, notes, **extra):
    return dict(key=key, group="countyOdMigration", group_label="縣市間遷徙（不含國外）", option_label=option, subgroup="遷徙",
                visual="population", digits=digits, notes=[ODM_SRC, ODM_SCOPE, ODM_DIFF, *notes, ODM_FLOWS], disclosure=ODM_DISC,
                location_semantics="戶籍登記地（遷入縣市／遷出縣市依戶籍登記）", **extra)


TW_EXT_B5_LAYERS = [
    b5("statsCountyOdNetMigration", "淨遷入人數", 0, [ODM_NET], diverging=True, breaks=[-15000, -5000, 0, 5000, 15000]),
    b5("statsCountyOdNetMigrationRate", "淨遷入率（‰）", 2, [ODM_NET, ODM_RATE], diverging=True, breaks=[-5, -2, 0, 2, 5]),
    b5("statsCountyOdInMigration", "遷入人數", 0, [], breaks=[5000, 15000, 30000, 60000]),
    b5("statsCountyOdOutMigration", "遷出人數", 0, [], breaks=[5000, 15000, 30000, 60000]),
]

# ── 村里／鄉鎮公司登記與實價登錄彙總（2026-11-27；analytics tw_h3_grid 12_export_stat_bundles）─────────────────
AR_DATA_CO = "財稅與消費統計 Fiscal & Consumption Statistics"
AR_DATA_RE = "不動產交易統計 Real Estate Transactions"
AR_TAB_CO = "財稅與消費 Fiscal & Consumption"
AR_TAB_RE = "住宅與不動產 Housing & Property"
AR_CO_LICENSE = "授權待確認（部分縣市來源授權待核；僅本人分析）"
AR_CO_SRC = "出典：經濟部商業發展署 公司登記存量（data.gov.tw 166152，202608 快照；本站以營業地址 geocode）；授權待確認。"
AR_CO_SCOPE = "公司登記一家算一家，不代表規模；不含行號與獨資；登記地址不等於營運地點，總公司集中登記會讓該區家數偏高。清冊 657,882 筆中 654,165 筆地址定位成功才計入，未定位者不在內。"
AR_CO_UNCOVERED = "金門縣、連江縣來源近乎無資料，視為未涵蓋（斜線），不是 0。"
AR_CO_POP = "分母為 112 年底戶政人口、分子為 202608 公司登記快照，期別不同；缺戶政人口的村里為缺值。"
AR_CO_POP_TOWN = "鄉鎮內缺戶政人口的村里其公司超過該鄉鎮公司的 2% 時，該鄉鎮為缺值。"
AR_CO_SPEC = "地方特色＝該大類佔比是全台平均的幾倍（區位商數最高者）；只比該區家數 ≥5 的大類，且該區公司需 ≥30 家才計算。"
AR_CO_SPEC_COLOR = "色塊只標 8 個最常見的大類，其餘大類併為灰色「其他產業」；點選看實際大類。"
AR_RE_SRC = "出典：內政部 不動產交易實價登錄（買賣）；政府資料開放授權條款-第1版；地址以 TGOS 或快取 geocode。"
AR_RE_SCOPE = "成交日 2024-10-01 至 2026-03-03；只含房屋標的（房地、房地加車位、建物；排除純土地、純車位）且建物移轉總面積 ≥10 ㎡；已去重。座標為地址 geocode，依座標落區。"
AR_RE_PRICE = "單價中位數取各區成交單價（元/㎡）的中位數；成交少於 10 筆不給（斜線），不是 0。"
AR_RE_ZERO = "0＝期間內該區確實無成交。"
AR_SPEC_CATEGORIES = [  # 碼＝大類 A=1…S=19
    (3, "製造業", "#4c78a8"), (6, "營建工程業", "#f2a93b"), (12, "不動產業", "#b279a2"), (8, "運輸及倉儲業", "#72b7b2"),
    (9, "住宿及餐飲業", "#e45756"), (14, "支援服務業", "#9d755d"), (1, "農林漁牧業", "#54a24b"), (4, "電力及燃氣供應業", "#eeca3b"),
]
AR_LABEL = {"village": "村里", "township": "鄉鎮市區"}
AR_LOC_CO = {"village": "公司登記營業地址 geocode 後所在的村里（不是營運地點）", "township": "公司登記營業地址 geocode 後所在的鄉鎮市區（不是營運地點）"}
AR_LOC_RE = {"village": "房屋座落地址 geocode 後所在的村里", "township": "房屋座落地址 geocode 後所在的鄉鎮市區"}


def ar_co(key, lv, group, group_label, digits, notes, **extra):
    return dict(key=key, label=group_label, group=group, group_label=group_label, option_label=AR_LABEL[lv], subgroup="公司登記與產業", visual="labor", digits=digits,
                notes=[AR_CO_SRC, AR_CO_SCOPE, *notes], license=AR_CO_LICENSE, theme_dir="socioeconomic", data_theme=AR_DATA_CO, tab_theme=AR_TAB_CO,
                location_semantics=AR_LOC_CO[lv], source_title="公司登記存量（經濟部商業發展署，data.gov.tw 166152；202608 快照，營業地址 geocode）", **extra)


def ar_re(key, lv, group, group_label, digits, notes, **extra):
    return dict(key=key, label=group_label, group=group, group_label=group_label, option_label=AR_LABEL[lv], subgroup="實價登錄（買賣）", visual="housing", digits=digits,
                notes=[AR_RE_SRC, AR_RE_SCOPE, *notes], theme_dir="real_estate", data_theme=AR_DATA_RE, tab_theme=AR_TAB_RE,
                location_semantics=AR_LOC_RE[lv], source_title="內政部不動產交易實價登錄（買賣；2024-10 至 2026-03，地址 geocode）", **extra)


AR_MISSING_CO = {"missing": "未涵蓋（金門縣、連江縣公司登記近乎無資料；不是 0）"}
AR_MISSING_PER1000 = {"missing": "無資料（金門縣、連江縣未涵蓋，或缺戶政人口；不是 0）"}
AR_MISSING_SPEC = {"missing": "未算（公司少於 30 家、沒有家數 ≥5 的大類，或金門縣、連江縣未涵蓋；不是 0）"}
AR_MISSING_PRICE = {"missing": "樣本不足（成交少於 10 筆，不給中位數；不是 0）"}
AR_DISC = {
    "count": "經濟部商業發展署公司登記存量 202608 快照（清冊 657,882 筆中 654,165 筆地址定位成功才計入），以營業地址定位後落到{lv}界計數；公司登記一家算一家，不代表規模；登記地址不等於營運地點，總公司集中登記會讓該區家數偏高；金門縣、連江縣來源近乎無資料，視為未涵蓋。",
    "per1000": "每千人公司家數＝{lv}內公司家數 ÷ 戶政人口 × 1,000（四捨五入至 2 位）；分母為 112 年底戶政人口，分子為 202608 公司登記快照，期別不同；缺戶政人口的村里、金門縣與連江縣為缺值。",
    "specialty": "依稅務行業標準分類第 9 版大類，比較{lv}內各大類佔比與全台佔比的倍數（區位商數），取最高者；該區公司需 ≥30 家、且只比家數 ≥5 的大類；地圖以 8 種常見大類著色，其餘併為其他產業。",
    "price": "內政部實價登錄買賣（成交日 2024-10-01 至 2026-03-03），{lv}內房屋成交單價（元/平方公尺）取中位數並取整數；成交少於 10 筆不給。",
    "salecount": "內政部實價登錄買賣（成交日 2024-10-01 至 2026-03-03，去重後），{lv}內房屋成交筆數。",
}
TW_ADMIN_ROLLUP_LAYERS = []
for _lv, _sfx in (("village", "Village"), ("township", "Township")):
    _d = {k: v.format(lv=AR_LABEL[_lv]) for k, v in AR_DISC.items()}
    TW_ADMIN_ROLLUP_LAYERS += [
        ar_co(f"stats{_sfx}CompanyCount", _lv, "adminCompanyCount", "公司登記家數", 0, [AR_CO_UNCOVERED], status=AR_MISSING_CO, disclosure=_d["count"]),
        ar_co(f"stats{_sfx}CompanyPer1000", _lv, "adminCompanyPer1000", "每千人公司家數", 1,
              [AR_CO_UNCOVERED, AR_CO_POP, *([AR_CO_POP_TOWN] if _lv == "township" else [])], status=AR_MISSING_PER1000, disclosure=_d["per1000"]),
        ar_co(f"stats{_sfx}CompanySpecialty", _lv, "adminCompanySpecialty", "地方特色產業", 0, [AR_CO_SPEC, AR_CO_SPEC_COLOR], status=AR_MISSING_SPEC, disclosure=_d["specialty"],
              categorical=dict(categories=AR_SPEC_CATEGORIES, other_color="#9ca3af", other_label="其他產業")),
        ar_re(f"stats{_sfx}SalePriceMedian", _lv, "adminSalePrice", "房屋買賣單價中位數", 0, [AR_RE_PRICE], status=AR_MISSING_PRICE, disclosure=_d["price"]),
        ar_re(f"stats{_sfx}SaleCount", _lv, "adminSaleCount", "房屋買賣成交筆數", 0, [AR_RE_ZERO], disclosure=_d["salecount"]),
    ]

# ── 領土格缺口補資料（2026-12-01）：國土利用 168851、健保身障 26770／26771、NCC 基地臺 41256（鄉鎮）─────────────────
GF_LU_SRC = "出典：內政部國土測繪中心 111-112 年（data.gov.tw 168851）與 113-114 年（178038）國土利用現況調查成果鄉鎮市區統計資料（108 年版分類）；政府資料開放授權條款-第1版。"
GF_LU_SCOPE = "兩個調查期：111–112 年與 113–114 年（各為單一期，不是即時；分類與欄位相同）；公園綠地廣場是土地利用現況分類，不等於都市計畫公園用地，也不代表開放時間或可近用程度。"
GF_LU_RATIO = "每人面積＝公園綠地廣場面積 ÷ 調查最後一年 12 月底戶籍人口（111–112 年調查用 112 年底、113–114 年調查用 114 年底）；戶籍人口不含觀光與通勤人口，遊客多或常住人口少的鄉鎮偏高；分子為兩年調查、分母為年底，期別相近但不同。"
GF_LU_CLASS = "一級用地由 93 個 3 級用地加總；水利含海面，沿海鄉鎮的水利面積包含近岸海域；遊憩含公園綠地廣場、文化設施、遊樂與體育場所。"
GF_NHI_SRC = "出典：衛生福利部中央健康保險署 全民健康保險第五類（低收入戶）／第六類（地區人口）身心障礙者人數統計資料（data.gov.tw 26770、26771）；政府資料開放授權條款-第1版。"
GF_NHI_SCOPE = "只含健保第五類（低收入戶）與第六類（地區人口）身分的身心障礙者，不含受僱、公教等其他投保類別，不是全部身心障礙者；104-12 至 115-06 每半年一期。"
GF_NHI_ZERO = "來源只列人數大於 0 的列：全期出現過的鄉鎮某期沒列視為 0 人（最淺一級）；新竹市東區、北區、香山區與嘉義市東區、西區來源只有市級資料，標無資料（斜線），不攤分。"
GF_NHI_AGE = "年齡組別各期寫法不同（104-12 期 70 歲以上合併、106-06 至 108-12 期 80 歲以上合併），所以只提供各期一致的「全部年齡」與「65 歲以上」。"
GF_NHI_BAD = "113-06 期第六類有 14 筆人數欄資料損毀，受影響鄉鎮該期受影響的年齡組標無資料。"
GF_NHI_RATE = "每千人＝人數 ÷ 同年 12 月底全部戶籍人口 × 1,000，只有 12 月期（107-12 起）；分母是全部戶籍人口，不是 65 歲以上人口，也不是投保人口。"
GF_NHI_MISSING = {"missing": "無資料（新竹市、嘉義市來源只有市級資料，或該期資料損毀、缺同期人口；不是 0）"}
GF_NCC_SRC = "出典：國家通訊傳播委員會 行動通信業務基地臺統計數（區分鄉鎮，data.gov.tw 41256）；政府資料開放授權條款-第1版。"
GF_NCC_SCOPE = "基地臺執照數（一張執照一座基地臺），不是涵蓋率、訊號品質或用戶數；只收各年 12 月 31 日與最新期（115 年 10 月 31 日），從 108-12 起。"
GF_NCC_BREAK = "口徑斷點：107-12-31 起原 3G 基地臺改列為「4G 一般型基地臺」併入 4G；113 年起 3G 陸續拆除；114-12-31 起 4G 不再含「4G 一般型基地臺」（全國 4G 114-11 為 71,388、114-12 為 58,905），114-12 以後的 4G 不可與之前直接比較增減。"
GF_NCC_5G = "5G 自 109-12 起；來源沒列的鄉鎮標為來源未列（斜線），不補 0。109-12 的 4G 來源同鄉鎮有兩列、拆分原因未說明，不使用（該期只收 5G）。"
GF_NCC_MISSING = {"missing": "來源未列（可能尚無該類基地臺，也可能未涵蓋；不是 0）"}
GF_LU_DATA = "國土利用統計 Land Use Statistics"
GF_NHI_DATA = "疾病與健康統計 Disease & Health Statistics"
GF_NCC_DATA = "通訊基礎設施統計 Telecom Infrastructure Statistics"
GF_TAB_ENV = "環境與資源 Environment & Resources"
GF_TAB_HEALTH = "醫療與長照 Health & Care"
GF_LU_CLASSES = ["農業", "森林", "交通", "水利", "建築", "公共", "遊憩", "礦鹽", "其他"]


def gf(key, group, group_label, option, sub, digits, notes, theme_dir, data_theme, tab_theme, visual, **extra):
    return dict(key=key, group=group, group_label=group_label, option_label=option, subgroup=sub, visual=visual, digits=digits, notes=notes,
                theme_dir=theme_dir, data_theme=data_theme, tab_theme=tab_theme, **extra)


def gf_lu(key, group, group_label, option, digits, notes, **extra):
    return gf(key, group, group_label, option, "國土利用現況", digits, [GF_LU_SRC, GF_LU_SCOPE, *notes], "environment", GF_LU_DATA, GF_TAB_ENV, "forestry",
              location_semantics="土地所在鄉鎮市區（國土利用現況調查，111–112、113–114 年）", source_title="國土利用現況調查成果鄉鎮市區統計資料（108 年版分類，111-112 年 data.gov.tw 168851、113-114 年 178038）", **extra)


def gf_nhi(key, option, digits, notes, **extra):
    return gf(key, "nhiDisabled", "健保第五、六類身心障礙者", option, "身心障礙（健保第五、六類）", digits, [GF_NHI_SRC, GF_NHI_SCOPE, GF_NHI_ZERO, GF_NHI_AGE, *notes, GF_NHI_BAD],
              "poi", GF_NHI_DATA, GF_TAB_HEALTH, "health", status=GF_NHI_MISSING, zero_note="0＝來源該期沒列（全期出現過的鄉鎮），不是無資料。",
              defaults={"insurance_category": "第五、六類合計", "age_group": "全部年齡"}, dim_labels={"insurance_category": "保險類別", "age_group": "年齡組"}, location_semantics="被保險人身心障礙者所屬鄉鎮市區（健保署統計；來源未說明依戶籍或投保地）",
              source_title="全民健康保險第五類（低收入戶）／第六類（地區人口）身心障礙者人數統計資料（data.gov.tw 26770、26771）", **extra)


TW_GAPFILL_LAYERS = [
    gf_lu("statsParkGreenspaceAreaTownship", "parkGreenspace", "公園綠地廣場", "面積", 1, [], defaults={}, disclosure="公園綠地廣場是土地利用分類（含廣場），不等於都市計畫公園用地。"),
    gf_lu("statsParkGreenspacePerResidentTownship", "parkGreenspace", "公園綠地廣場", "每人面積", 1, [GF_LU_RATIO], defaults={}, disclosure="面積 ÷ 調查最後一年 12 月底戶籍人口（112、114 年底）；不含觀光與通勤人口。"),
    gf_lu("statsLandUseClassAreaTownship", "landUseClass", "國土利用一級用地", "面積", 0, [GF_LU_CLASS], defaults={"land_use_class": "農業"}, dim_values=GF_LU_CLASSES, dim_labels={"land_use_class": "用地類別"}, disclosure="9 個一級用地由 93 類加總；水利含海面。"),
    gf_nhi("statsNhiDisabledInsuredTownship", "人數", 0, [], disclosure="只含健保第五、六類身分，不是全部身障者。新竹市、嘉義市只有市級資料，標無資料。"),
    gf_nhi("statsNhiDisabledInsuredPer1000Township", "每千人", 1, [GF_NHI_RATE], disclosure="每千人＝人數 ÷ 同年 12 月底全部戶籍人口。只含健保第五、六類身分，不是全部身障者。"),
    gf("statsMobileBaseStationLicencesTownship", "mobileBaseStation", "行動通信基地臺執照數", "執照數", "行動通信基地臺", 0, [GF_NCC_SRC, GF_NCC_SCOPE, GF_NCC_BREAK, GF_NCC_5G],
       "infrastructure", GF_NCC_DATA, GF_TAB_ENV, "utilities", status=GF_NCC_MISSING, defaults={"generation": "4G"}, dim_labels={"generation": "類別"},
       disclosure="執照數，不是涵蓋率。114-12-31 起 4G 不含「4G 一般型基地臺」，不可與之前比較。", location_semantics="基地臺執照所載鄉鎮市區", source_title="行動通信業務基地臺統計數（區分鄉鎮，data.gov.tw 41256）"),
]

# ── 用電（twElec）與教育程度（twEdu）（2026-12-18；analytics tw-stats-electricity／tw-stats-education；先用 stage_tw_elec_edu_handoff.py 整理）──
# 用電的圖例說明、門檻、狀態標籤沿用 analytics 交付（passthrough）；群組、選項名稱與維度中文名由這裡決定。
EL_DATA = "用電統計 Electricity Statistics"
EL_TAB = "環境與資源 Environment & Resources"
EL_TAB_A = "用電：部門與機關"
EL_TAB_B = "用電：契約別（年）"
EL_SECTOR_LABELS = {"residential": "住宅", "services": "服務業", "industry": "工業", "agri_forestry_fishery_animal": "農林漁牧"}
EL_VILLAGE_SRC = "出典：台灣電力公司 各縣市非營業用戶售電量（data.gov.tw 83418 等 19 份）；政府資料開放授權條款-第1版。"
EL_VILLAGE_NOTES = [
    "只有 2023 年一年，不可當趨勢；非營業用戶不等於住宅，沒有戶數。",
    "台電舊村里碼以同鄉鎮同名比對到現行村里；有值的村里度數占 83.2%。",
    "臺南市（有值約 30%）與嘉義市（全部留空）留空最多。",
    "澎湖縣、金門縣、連江縣台電沒有村里檔：未涵蓋，不是 0。",
    "村里合計只有鄉鎮檔表燈非營業用的 88.0%～94.1%，兩者不可混用。",
]
EL_VILLAGE_DISC = "2023 年一年；村里碼對得上現行村里者才有值（82.7%），同鄉鎮有對不上者整鄉留空，不是 0。"
EL_VILLAGE_STATUS = {"missing": "無資料（對不上現行村里，或同鄉鎮疑為里整併而整鄉留空；不是 0）", "not_applicable": "未涵蓋（台電沒有澎湖、金門、連江的村里檔；不是 0）"}


EL_DISC = {
    "statsElecServicesKwhCounty": "各部門每月售電量（度），不含機關用電；與年度機關占比口徑不同。",
    "statsElecIndustryKwhCounty": "各部門每月售電量（度），不含機關用電；與年度機關占比口徑不同。",
    "statsElecAgriKwhCounty": "各部門每月售電量（度），不含機關用電；與年度機關占比口徑不同。",
    "statsElecSectorShareCounty": "占比分母是四部門合計（不含機關），與年度機關占比口徑不同，不可混用。",
    "statsElecGovShareCounty": "機關含政府、路燈與大專院校；分母是縣市總用電，不可與部門占比混用。",
    "statsCommercialKwhTownship": "營業用＝表燈營業用加低壓綜合營業用；不含電動車營業用。新竹市、嘉義市鄉鎮層未涵蓋。",
    "statsCommercialKwhCounty": "營業用＝表燈營業用加低壓綜合營業用；不含電動車營業用。",
    "statsPowerUseKwhTownship": "電力用電＝低壓電力加高壓及特高壓電力，不等於工業。新竹市、嘉義市鄉鎮層未涵蓋。",
    "statsPowerUseKwhCounty": "電力用電＝低壓電力加高壓及特高壓電力，不等於工業。",
    "statsContractCapacityTownship": "契約容量是約定上限，不是實際尖峰負載；取每年 12 月值。新竹市、嘉義市鄉鎮層未涵蓋。",
    "statsContractCapacityCounty": "契約容量是約定上限，不是實際尖峰負載；取每年 12 月值。",
    "statsEvTariffKwhTownship": "只含電動車專用電價用戶，不等於充電量；0 是來源列 0，斜線是未涵蓋。",
    "statsEvTariffKwhCounty": "只含電動車專用電價用戶，不等於充電量（家用充電混在表燈）。",
}


EL_NOTE_REPL = [  # 前綴 → 新句（None＝刪）：出典在「說明・來源」；去掉 data.gov.tw 代號，每則 ≤2 行
    ("出典：", None),
    ("與 38959", "與年度用電比例（另列機關）口徑不同，不可混用。"),
    ("分母是該縣市總用電", "分母是縣市總用電，與各部門占比口徑不同，不可混用。"),
    ("新竹市（東、北、香山區）", "新竹市、嘉義市鄉鎮層未涵蓋（缺值，不是 0）。"),
    ("按電表所在郵遞區", "鄉鎮依電表郵遞區對應；非現行鄉鎮的數值列未分配。"),
    ("只含申請電動車專用電價", "只含電動車專用電價用戶；2022-09 起才有，2023 起整年。"),
]
EL_ZERO_REPL = {"0＝來源列 0（該區無電動車專用電價用電，有資料）；斜線＝未涵蓋": "0＝來源列 0（該區無電動車專用電價用電，有資料）。"}


def el_notes(notes):
    out = []
    for note in notes:
        for prefix, new in EL_NOTE_REPL:
            if note.startswith(prefix):
                note = new
                break
        if note:
            out.append(note)
    return out


def el(key, group, group_label, option, tab_group, **extra):
    extra.setdefault("disclosure", EL_DISC[key])
    return dict(key=key, passthrough=True, group=group, group_label=group_label, option_label=option, subgroup=tab_group, tab_group=tab_group,
                visual="utilities", theme_dir="infrastructure", **extra)


TW_ELEC_LAYERS = [
    el("statsElecServicesKwhCounty", "elecSector", "各部門用電（月）", "服務業・用電度數", EL_TAB_A),
    el("statsElecIndustryKwhCounty", "elecSector", "各部門用電（月）", "工業・用電度數", EL_TAB_A),
    el("statsElecAgriKwhCounty", "elecSector", "各部門用電（月）", "農林漁牧・用電度數", EL_TAB_A),
    el("statsElecSectorShareCounty", "elecSector", "各部門用電（月）", "各部門占比（%）", EL_TAB_A, defaults={"sector": "residential"},
       dim_values=["residential", "services", "industry", "agri_forestry_fishery_animal"], value_labels={"sector": EL_SECTOR_LABELS}, dim_labels={"sector": "部門"}),
    el("statsElecGovShareCounty", "elecGov", "機關用電占比（年）", "縣市", EL_TAB_A),
    el("statsCommercialKwhTownship", "tariffCommercial", "營業用電（年）", "鄉鎮", EL_TAB_B),
    el("statsCommercialKwhCounty", "tariffCommercial", "營業用電（年）", "縣市", EL_TAB_B),
    el("statsPowerUseKwhTownship", "tariffPower", "電力用電（年）", "鄉鎮", EL_TAB_B),
    el("statsPowerUseKwhCounty", "tariffPower", "電力用電（年）", "縣市", EL_TAB_B),
    el("statsContractCapacityTownship", "tariffCapacity", "契約容量（年底）", "鄉鎮", EL_TAB_B),
    el("statsContractCapacityCounty", "tariffCapacity", "契約容量（年底）", "縣市", EL_TAB_B),
    el("statsEvTariffKwhTownship", "tariffEv", "電動車專用電價用電（年）", "鄉鎮", EL_TAB_B, first_class_label="0（沒有這類用電）"),
    el("statsEvTariffKwhCounty", "tariffEv", "電動車專用電價用電（年）", "縣市", EL_TAB_B),
    dict(key="statsElecVillageNonbusinessKwh", group="tariffNonbusiness", group_label="非營業用電（村里，2023）", option_label="村里", subgroup=EL_TAB_B, tab_group=EL_TAB_B,
         visual="utilities", theme_dir="infrastructure", digits=0, notes=EL_VILLAGE_NOTES, breaks=[2000000, 3000000, 5000000, 9000000], status=EL_VILLAGE_STATUS,
         disclosure=EL_VILLAGE_DISC, location_semantics="台電電表所在村里（舊村里碼對到現行村里；非營業用戶）",
         source_title="台灣電力公司各縣市非營業用戶售電量（data.gov.tw 83418 等 19 份）"),
]

ED_DATA = "教育程度統計 Education Attainment Statistics"
ED_TAB = "人口與教育 Population & Education"
ED_TAB_GROUP = "教育程度（戶籍）"
ED_BASE = ["戶籍登記人口、15 歲以上、年底，不是普查常住口徑；比率由人數重算，不可平均或加總子區比率。"]
ED_YEARS = {"county": "1997–2025 年。", "township": "2013–2025 年；2013、2014 年來源沒有性別。", "village": "2018–2025 年。"}
ED_TERTIARY_DEF = "大專以上＝研究所＋大學＋專科（含五專後二年），不含五專前三年。"
ED_TERTIARY_COUNTY_NOTE = "固定門檻以 2025 年可讀為準；早年多在最淺級（低於 20%）。"
ED_VILLAGE_NOTE = ["村里是現行界線的身分對應，不是當年原生界線。", "分母少於 30 人遮蔽（交叉斜線）；30–99 人照算但比率不穩定。"]
ED_STATUS = {"county": {"missing": "無資料（桃園 1997–2009 來源缺值；不是 0）", "suppressed": "遮蔽（分母少於 30 人）"},
             "township": {"missing": "無資料（來源缺值；不是 0）", "suppressed": "遮蔽（分母少於 30 人）"},
             "village": {"missing": "無資料（該年該鄉鎮有村里對不到現行界線而整鄉留空，或無此村里資料；不是 0）", "suppressed": "遮蔽（分母少於 30 人）"}}
ED_GAP_NOTE = "性別差＝女性占比減男性占比（百分點）；顏色越深＝女性相對越低，不代表好壞。"
ED_GAP_TOP = "−2 以上（含 0 與正值；0 以上＝女性較高）"
ED_SEX = {"sex": {"total": "全部", "male": "男", "female": "女"}}


ED_DISC = {
    "tertiary": "戶籍 15 歲以上、年底；大專以上含專科（五專後二年），不是普查常住口徑。",
    "illiteracy": "戶籍 15 歲以上、年底；不識字率＝不識字人數 ÷ 15 歲以上人口。",
    "gap": "女性大專以上占比減男性占比（百分點）；負值＝女性較低。",
    "age": "戶籍、年底；該年齡層大專以上人數 ÷ 該年齡層人口。",
}
ED_DISC_VILLAGE = " 村里為現行界線對應，對不上的鄉鎮整鄉留空。"


def ed(key, group, group_label, option, label, level, digits, breaks, notes, **extra):
    kind = "tertiary" if "Tertiary" in key and "Gap" not in key and "ByAge" not in key else "illiteracy" if "Illiteracy" in key else "gap" if "Gap" in key else "age"
    extra.setdefault("disclosure", ED_DISC[kind] + (ED_DISC_VILLAGE if level == "village" else ""))
    return dict(key=key, group=group, group_label=group_label, option_label=option, label=label, subgroup=ED_TAB_GROUP, tab_group=ED_TAB_GROUP, visual="education",
                theme_dir="demographics", digits=digits, breaks=breaks, notes=[*ED_BASE, *([ED_TERTIARY_DEF] if kind != "illiteracy" else []), ED_YEARS[level], *notes], status=ED_STATUS[level],
                location_semantics={"county": "戶籍所在縣市", "township": "戶籍所在鄉鎮市區（由村里列加總）", "village": "戶籍所在村里（現行界線的身分對應）"}[level],
                source_title="內政部戶籍登記教育程度（縣市：統計查詢網；鄉鎮、村里：戶政司 RIS，data.gov.tw 8409）", **extra)


def ed_pct(level):
    return dict(unit="%", value_transform="times_100", defaults={"sex": "total"}, dim_values=["total", "male", "female"], value_labels=ED_SEX, dim_labels={"sex": "性別"})


TW_EDU_LAYERS = [
    ed("statsDemographicsCountyTertiaryShare", "eduTertiary", "大專以上人口占比（戶籍）", "縣市", "大專以上人口占比（戶籍）", "county", 1, [20, 32, 40, 48, 55], ["縣市依現行 22 縣市回溯合併。", ED_TERTIARY_COUNTY_NOTE], **ed_pct("county")),
    ed("statsDemographicsTownshipTertiaryShare", "eduTertiary", "大專以上人口占比（戶籍）", "鄉鎮", "大專以上人口占比（戶籍）", "township", 1, [25, 30, 36, 42, 50], ["鄉鎮由村里列加總人數。"], **ed_pct("township")),
    ed("statsDemographicsVillageTertiaryShare", "eduTertiary", "大專以上人口占比（戶籍）", "村里", "大專以上人口占比（戶籍）", "village", 1, [30, 36, 42, 48, 56], ED_VILLAGE_NOTE, **ed_pct("village")),
    ed("statsDemographicsCountyIlliteracyRate", "eduIlliteracy", "不識字率（戶籍）", "縣市", "不識字率（戶籍）", "county", 1, [0.4, 0.8, 1.6, 3.2, 6.4], ["不識字率＝不識字人數 ÷ 15 歲以上人口。"], **ed_pct("county")),
    ed("statsDemographicsTownshipIlliteracyRate", "eduIlliteracy", "不識字率（戶籍）", "鄉鎮", "不識字率（戶籍）", "township", 1, [0.2, 0.4, 0.8, 1.5, 3], ["不識字率＝不識字人數 ÷ 15 歲以上人口。"], **ed_pct("township")),
    ed("statsDemographicsVillageIlliteracyRate", "eduIlliteracy", "不識字率（戶籍）", "村里", "不識字率（戶籍）", "village", 1, [0.1, 0.3, 0.6, 1.2, 2.5], ["不識字率＝不識字人數 ÷ 15 歲以上人口；小村里的 0% 多半是真零。", *ED_VILLAGE_NOTE], **ed_pct("village")),
    ed("statsDemographicsCountyTertiaryGenderGap", "eduGap", "大專以上占比性別差（女減男）", "縣市", "大專以上占比性別差（戶籍，女減男）", "county", 1, [-6, -5, -4, -3, -2], [],
       direction="descending", scale_note=ED_GAP_NOTE, last_class_label=ED_GAP_TOP),
    ed("statsDemographicsCountyTertiaryShareByAge", "eduAge", "大專以上占比（依年齡層）", "縣市", "大專以上占比（依年齡層，戶籍）", "county", 1, [30, 50, 70, 78, 84],
       ["年齡層占比＝該年齡層大專以上人數 ÷ 該年齡層人口。"],
       unit="%", value_transform="times_100", tuple_breaks={"65歲以上": [5, 10, 15, 20, 30]}, defaults={"age_group": "25-34歲"}, dim_values=["25-34歲", "65歲以上"], dim_labels={"age_group": "年齡層"}),
]

# ── 交通違規舉發（twTraffic）（2026-12-19；analytics tw-traffic-enforcement-stats；先用 stage_tw_traffic_enforcement_handoff.py 整理）──
# 一個側欄入口、30 個 key：項目×指標攤成 30 筆 recipe，同一個 group，用既有群組選單切換。門檻取交付的固定分級。
TR_TAB = "犯罪與治安 Crime & Safety"
TR_GROUP = "交通違規舉發（縣市）"
TR_UNSTATED = "未載明（警政署統計查詢網未標示授權；依站主政策照常上線，登記為『授權未明示』）"
TR_ITEMS = {
    "total": ("Total", "舉發總件數"), "speeding_new": ("SpeedingNew", "超速（新定義，2024 起）"), "speeding_legacy": ("SpeedingLegacy", "超速（舊定義，2003–2022）"),
    "dangerous_new": ("DangerousNew", "危險駕車（新定義，2024 起）"), "dangerous_legacy": ("DangerousLegacy", "危險駕車（舊定義，2003–2022）"),
    "cat_parking": ("CatParking", "2025 類別：違規停車與臨停"), "cat_speeding": ("CatSpeeding", "2025 類別：超速（移送監理）"),
    "cat_dangerous": ("CatDangerous", "2025 類別：危險駕車"), "cat_red_light": ("CatRedLight", "2025 類別：闖紅燈"),
    "cat_pedestrian": ("CatPedestrian", "2025 類別：不暫停讓行人"), "cat_helmet": ("CatHelmet", "2025 類別：未戴安全帽"),
    "cat_drunk_drug": ("CatDrunkDrug", "2025 類別：酒駕、毒駕與拒測"), "cat_license_plate": ("CatLicensePlate", "2025 類別：無照、駕照與牌照"),
    "cat_road_rules": ("CatRoadRules", "2025 類別：行車規則與管制"), "cat_seatbelt_phone": ("CatSeatbeltPhone", "2025 類別：安全帶、手機等"),
    "cat_other": ("CatOther", "2025 類別：其他"),
}
TR_MEASURES = {"count": ("Count", "件數", 0), "per1000": ("Per1000", "每千輛", 1), "share": ("Share", "占比（%）", 1)}
TR_STATUS = {"missing": "無資料（來源寫「－」，不是 0）"}


def tr_notes(item: str, measure: str) -> list[str]:
    notes = ["舉發是警察開出的違規紀錄，反映執法量，不是違規多寡。", "署所屬機關（國道警察等）不歸縣市，不在圖上。"]
    if item.endswith("_new"):
        notes.append("2023-07 起定義改變：新舊定義分開，不可直接比；2023 為混合年，未上圖。")
    if item.endswith("_legacy"):
        notes.append("2023-07 以前的舊定義，與新定義不可直接比。")
    if item == "speeding_legacy":
        notes.append("2007 年來源缺值，未上圖。")
    if item.startswith("cat_"):
        notes.append("類別為 2025 年表：約 76 個條款合併成 10 類加其他。")
    if measure == "per1000":
        notes.append("每千輛＝舉發件數÷年底汽機車登記數×1000，只有 2023、2024 年。")
    if measure == "share":
        notes.append("占該縣市 2025 年舉發總件數；各類合計為 100%。")
    return notes


def tr_label(item: str, item_label: str, measure_label: str) -> str:
    """圖層標題（圖例標題）：去掉選單用的「2025 類別：」前綴；總件數不重複「舉發」；單位（%）與「執法量」口徑放圖例單位與說明，不進標題。"""
    measure = measure_label.split("（")[0]
    if item == "total":
        return "舉發總件數" if measure == "件數" else f"舉發{measure}"
    return f"{item_label.replace('2025 類別：', '')}舉發{measure}"


def tr_layer(item: str, measure: str) -> dict:
    item_key, item_label = TR_ITEMS[item]
    measure_key, measure_label, digits = TR_MEASURES[measure]
    return dict(key=f"statsTraffic{item_key}{measure_key}County", from_handoff=True, annual=True, group="trafficCitations", group_label=TR_GROUP,
                option_label=f"{item_label}・{measure_label}", label=tr_label(item, item_label, measure_label), subgroup=TR_GROUP, tab_group=TR_GROUP,
                visual="security", theme_dir="police_justice", digits=digits, notes=tr_notes(item, measure), status=TR_STATUS, license=TR_UNSTATED if not item.startswith("cat_") else "政府資料開放授權條款-第1版",
                disclosure="舉發件數反映執法量與執法重點，不是違規多寡；署所屬機關不歸縣市。", location_semantics="舉發機關所在縣市",
                source_title="內政部警政署統計查詢網／違規類別統計（data.gov.tw 39362）／主計總處汽機車登記數")


TW_TRAFFIC_LAYERS = [tr_layer(item, measure) for item, measure in [
    ("total", "count"), ("total", "per1000"), ("speeding_new", "count"), ("speeding_new", "per1000"), ("speeding_legacy", "count"),
    ("dangerous_new", "count"), ("dangerous_new", "per1000"), ("dangerous_legacy", "count"),
    *[(i, m) for i in TR_ITEMS if i.startswith("cat_") for m in ("count", "share")],
]]

# ── 學校與升學（twSchools）、終身學習（twLifelong1）（2026-12-19；analytics tw-stats-schools／tw-lifelong-learning；先用 stage_tw_schools_lifelong_handoff.py 整理）──
SC_DATA = "教育統計 Education Statistics"
SC_TAB_GROUP = "學校與升學（學年）"
LL_TAB_GROUP = "終身學習與補習班"
SC_OWNERSHIP = {"ownership": {"all": "全部", "national": "國立", "county_city": "縣市立", "private": "私立"}}
SC_BASE_NOTE = "學年為民國學年：114 學年＝2025 學年。"
SC_GRAD_NOTES = ["學校所在地別，不是畢業生戶籍。", "占比不可跨縣市平均；四個設立別共用同一組分級，不依各自分布重切。", "設立別有改隸斷點，預設看「全部」。", "畢業生少於 100 人的縣市比率不穩。"]
SC_GRAD_STATUS = {"missing": "無資料（來源沒有該縣市該設立別；不是 0）", "suppressed": "遮蔽（畢業生少於 30 人）", "not_applicable": "未涵蓋（沒有畢業生）"}
LL_CC_NOTES = ["人次不是人數：同一人修幾門課就算幾次。", "全年＝春季班＋秋季班；缺一期的縣市無資料。", "春季班只與各年春季班比；2026 只有春季。", "每千人＝人次÷同年 18 歲以上人口。"]
LL_CC_STATUS = {"missing": "無資料（來源缺該縣市該期；不是 0）", "not_applicable": "未涵蓋（連江縣）"}
LL_CC_SOURCE = "教育部終身教育司社區大學學員年度統計（data.gov.tw 15949）；分母：內政部戶政司 RIS 單一年齡人口（授權待確認）"
LL_CRAM_SOURCE = "教育部終身教育司全國立案短期補習班基本資料（data.gov.tw 16461）；分母：內政部戶政司 RIS 單一年齡人口（授權待確認）"


def sc_layer(key, group, group_label, option, label, level, digits, notes, status, source_title, disclosure, **extra):
    return dict(key=key, from_handoff=True, group=group, group_label=group_label, option_label=option, label=label, subgroup=SC_TAB_GROUP, tab_group=SC_TAB_GROUP,
                visual="education", theme_dir="education", digits=digits, notes=notes, status=status, disclosure=disclosure, source_title=source_title,
                location_semantics={"county": "學校所在縣市", "township": "學校所在鄉鎮市區"}[level], **extra)


def sc_grad(key, option, label, source_title, disclosure):
    return sc_layer(key, "schoolGrad", "高中職應屆畢業生去向（縣市）", option, label, "county", 1, SC_GRAD_NOTES, SC_GRAD_STATUS, source_title, disclosure,
                    unit="%", value_transform="times_100", defaults={"ownership": "all"}, dim_values=list(SC_OWNERSHIP["ownership"]), value_labels=SC_OWNERSHIP, dim_labels={"ownership": "設立別"})


TW_SCHOOLS_LAYERS = [
    sc_layer("statsEducationTownshipElementaryStudents", "schoolElementary", "國小學生數（鄉鎮）", "國小學生數", "國小學生數", "township", 0,
             [SC_BASE_NOTE, "學校所在地，不是學生住處。", "該學年沒有國小的鄉鎮顯示未涵蓋，不是 0 人。", "舊學年少數已消失學校無法判定鄉鎮，未計入。"],
             {"not_applicable": "未涵蓋（該學年該鄉鎮沒有國小；不是 0 人）"},
             "教育部統計處國民小學校別資料（data.gov.tw 6240）", "教育部統計處校別資料；學年為民國學年（114 學年＝2025 學年）。該學年該鄉鎮沒有國小者顯示未涵蓋，不是 0 人。"),
    sc_grad("statsEducationCountySeniorProgression", "升學率", "高中職應屆畢業生升學率", "教育部統計處高級中等學校應屆畢業生升學情形（data.gov.tw 9628）",
            "分母為應屆畢業生人數；畢業生少於 30 人遮蔽、30–99 人照算。比率不可跨縣市平均。學年為民國學年。"),
    sc_grad("statsEducationCountySeniorNeither", "未升學未就業比率", "高中職應屆畢業生未升學未就業比率", "教育部統計處高級中等學校應屆畢業生未升學未就業情形（data.gov.tw 9630）",
            "含補習、服役、受訓、待業等七類，不是失業率。升學、就業與未升學未就業相加不等於畢業生人數（來源未歸類約 0.4–0.7%）。學年為民國學年。"),
]


def ll_layer(key, group, group_label, option, label, level, digits, notes, status, source_title, disclosure):
    return dict(key=key, from_handoff=True, group=group, group_label=group_label, option_label=option, label=label, subgroup=LL_TAB_GROUP, tab_group=LL_TAB_GROUP,
                visual="education", theme_dir="education", digits=digits, notes=notes, status=status, disclosure=disclosure, source_title=source_title,
                location_semantics={"county": "社區大學所在縣市", "township": "補習班立案地址所在鄉鎮市區"}[level])


def ll_cc(period, measure, option, label, digits):
    suffix = {("annual", "total"): "AnnualTotal", ("annual", "per1000"): "AnnualPer1000", ("spring", "total"): "SpringTotal", ("spring", "per1000"): "SpringPer1000"}[(period, measure)]
    return ll_layer(f"statsCommunityCollegeEnrol{suffix}County", "communityCollege", "社區大學修課人次（縣市）", option, label, "county", digits, LL_CC_NOTES, LL_CC_STATUS, LL_CC_SOURCE,
                    "人次不是人數；每千人以同年 18 歲以上人口為分母（授權待確認）；連江縣來源未涵蓋。")


TW_LIFELONG1_LAYERS = [
    ll_cc("annual", "total", "全年・修課人次", "社區大學全年修課人次", 0), ll_cc("annual", "per1000", "全年・每千人人次", "社區大學全年每千人修課人次", 1),
    ll_cc("spring", "total", "春季班・修課人次", "社區大學春季班修課人次", 0), ll_cc("spring", "per1000", "春季班・每千人人次", "社區大學春季班每千人修課人次", 1),
    ll_layer("statsCramSchoolCountTownship", "cramSchool", "補習班（鄉鎮）", "家數", "補習班家數", "township", 0,
             ["只算立案短期補習班，不含規模。", "沒有補習班的鄉鎮是 0 家，不是缺值。", "名冊 2026-08-07 的快照。"], {}, LL_CRAM_SOURCE, "立案短期補習班名冊快照（2026-08-07），不含規模；0 家是真零。"),
    ll_layer("statsCramSchoolPer1000Township", "cramSchool", "補習班（鄉鎮）", "每千名學齡人口家數", "補習班每千名 5～17 歲人口家數", "township", 2,
             ["每千人＝家數÷5～17 歲戶籍人口×1000。", "5～17 歲不足 300 人的鄉鎮不顯示比率。", "名冊 2026-08-07、人口 2026-08，差 24 天。"], {"suppressed": "人口不足 300 人，不顯示比率"}, LL_CRAM_SOURCE,
             "家數÷5～17 歲戶籍人口；人口不足 300 人遮蔽，授權待確認。"),
]

# ── 其他能源（twEnergy1）（2026-12-19；analytics tw-energy-layers；先用 stage_tw_energy_handoff.py 整理，10 個側欄圖層、27 個選項各攤成一個 key）──
EN_DATA = "能源統計 Energy Statistics"
EN_TAB = "環境與資源 Environment & Resources"
EN_TAB_A = "能源：再生能源"
EN_TAB_B = "能源：天然氣、油品與瓦斯價格"
EN_TAB_C = "能源：路燈用電"
EN_MISS = "無資料（來源空值或「-」；不是 0）"
EN_PIPE = "無管線供氣（不是 0，也不是無資料）"
EN_PERMIT = "同意備案核准，不是完工併網。"
EN_PER1000_NOTE = "每千人＝全年度數÷年底戶籍人口×1000。"


def en_layer(key, group, group_label, option, label, tab, level, digits, notes, disclosure, status=None, **extra):
    return dict(key=key, from_handoff=True, group=group, group_label=group_label, option_label=option, label=label, subgroup=tab, tab_group=tab,
                visual="utilities", theme_dir="infrastructure", digits=digits, notes=notes, status=status or {"missing": EN_MISS}, disclosure=disclosure,
                location_semantics={"county": "來源分縣市彙整", "township": "來源分鄉鎮市區彙整"}[level], **extra)


EN_TP_NOTES = ["只含台電購入，不含自用、轉供、直供。", "不是縣市再生能源總發電量。"]
EN_TP_DISC = "只含台電購入的再生能源，不含自用、轉供、直供；不是縣市再生能源總發電量。"
EN_CUM_NOTES = [EN_PERMIT, "來源累計把年度「-」計為 0，故 0 只能讀成「無資料或 0」。", "資料停在 2022 年；單年太稀疏，年度值不上圖。"]
EN_CUM_DISC = "同意備案核准容量，不是完工併網；來源累計把年度「-」計為 0，0 只能讀成「無資料或 0」。"
EN_SOLAR_NOTES = [EN_PERMIT, "當年度新核准，不是累計。", "舊年份「-」是無資料，不是 0。"]
EN_SOLAR_DISC = "當年度新核准的同意備案，不是完工併網；舊年份來源標「-」是無資料，不是 0。"
EN_GAS_YEAR = "年份由戶數推得（與 2025 年底戶數相同），尚未向能源署確認。"
EN_GAS_TOWN_DISC = "未列出的鄉鎮是無管線供氣，不是 0；來源檔標示 114 年，戶數與 2025 年底相同，尚未向能源署確認。"
EN_GAS_COUNTY_DISC = "來源檔標示 115 年，戶數與 2025 年底相同，尚未向能源署確認；2023、2024 來源沒有檔，不內插；2017 分母口徑不同，未發布。"
EN_FUEL_DISC = "賣在哪裡，不等於車主住哪裡；每站＝同月銷量÷同檔站數，連江縣僅 1～3 站，每站數字不穩。"
EN_STREET_DISC = "包制、表制、LED 三類分開，不可直接相加；每千人＝全年度數÷年底戶籍人口×1000。"

TW_ENERGY1_LAYERS = [
    en_layer("statsTpRenewableSolarKwh", "tpRenewable", "台電購入再生能源（年）", "太陽光電・發電量（度）", "台電購入太陽光電發電量（年）", EN_TAB_A, "county", 0, [*EN_TP_NOTES, "發電量＝本年累計購電度數。"], EN_TP_DISC),
    en_layer("statsTpRenewableWindKwh", "tpRenewable", "台電購入再生能源（年）", "風力・發電量（度）", "台電購入風力發電量（年）", EN_TAB_A, "county", 0, [*EN_TP_NOTES, "發電量＝本年累計購電度數。"], EN_TP_DISC,
             zero_class=True, first_class_label="0（台電未購入）", zero_note="0＝台電未購入，是有資料的 0，不是無資料。"),
    en_layer("statsTpRenewableSolarKw", "tpRenewable", "台電購入再生能源（年）", "太陽光電・容量（kW）", "台電購入太陽光電容量（年）", EN_TAB_A, "county", 0, [*EN_TP_NOTES, "容量＝躉購容量。"], EN_TP_DISC),
    en_layer("statsTpRenewableWindKw", "tpRenewable", "台電購入再生能源（年）", "風力・容量（kW）", "台電購入風力容量（年）", EN_TAB_A, "county", 0, [*EN_TP_NOTES, "容量＝躉購容量。"], EN_TP_DISC,
             zero_class=True, first_class_label="0（台電未購入）", zero_note="0＝台電未購入，是有資料的 0，不是無資料。"),
    en_layer("statsWindApprovedKw", "windApproved", "風力同意備案容量（陸域，年）", "陸域風力・容量（kW）", "陸域風力同意備案容量（年）", EN_TAB_A, "county", 0,
             [EN_PERMIT, "資料停在 2023 年。", "空值與「-」是無資料，不是 0。", "離岸風力僅少數年度、縣市有案，不另開圖層。"], "同意備案核准容量，不是完工併網；來源空值與「-」是無資料，不是 0；資料停在 2023 年。",
             few_classes=True),
    *[en_layer(f"statsRenewableApprovedCum{cat}Kw", "renewableApprovedCum", "同意備案核准容量（累計 2015～2022）", opt, label, EN_TAB_A, "county", 0, EN_CUM_NOTES, EN_CUM_DISC,
               status={}, zero_class=True, first_class_label="無資料或 0", zero_note="來源累計把年度「-」計為 0，故 0 只能讀成「無資料或 0」。")
      for cat, opt, label in [("Biomass", "生質能", "生質能同意備案容量（累計）"), ("Waste", "廢棄物發電", "廢棄物發電同意備案容量（累計）"),
                              ("SmallHydro", "小水力", "小水力同意備案容量（累計）"), ("Geothermal", "地熱", "地熱同意備案容量（累計）")]],
    en_layer("statsSolarApprovedCases", "solarApproved", "太陽光電新核准（年）", "件數", "太陽光電新核准件數（年）", EN_TAB_A, "county", 0, EN_SOLAR_NOTES, EN_SOLAR_DISC),
    en_layer("statsSolarApprovedKw", "solarApproved", "太陽光電新核准（年）", "容量（kW）", "太陽光電新核准容量（年）", EN_TAB_A, "county", 0, EN_SOLAR_NOTES, EN_SOLAR_DISC),
    en_layer("statsGasTownshipCustomers", "gasTownship", "天然氣供氣（鄉鎮）", "供氣戶數（戶）", "天然氣供氣戶數（鄉鎮）", EN_TAB_B, "township", 0,
             ["未列出的鄉鎮＝無管線供氣，不是 0。", "來源檔標示 114 年，戶數與 2025 年底相同（尚未向能源署確認）。", "供氣戶數含非住家戶。"], EN_GAS_TOWN_DISC, status={"not_applicable": EN_PIPE, "missing": EN_MISS}),
    en_layer("statsGasTownshipShare", "gasTownship", "天然氣供氣（鄉鎮）", "占戶籍戶數（%）", "天然氣供氣戶數占戶籍戶數（鄉鎮）", EN_TAB_B, "township", 1,
             ["未列出的鄉鎮＝無管線供氣，不是 0。", "來源檔標示 114 年，戶數與 2025 年底相同（尚未向能源署確認）。", "占比分母：鄉鎮戶籍戶數（2025 年底）。"], EN_GAS_TOWN_DISC, status={"not_applicable": EN_PIPE, "missing": EN_MISS}),
    en_layer("statsGasCountyHouseholds", "gasCounty", "天然氣普及（縣市）", "占縣市戶籍戶數（%）", "天然氣用戶占縣市戶籍戶數", EN_TAB_B, "county", 1,
             ["全縣市分母，各縣市、各年可比；預設看這個。", "來源檔標示 115 年，戶數與 2025 年底相同（尚未向能源署確認）。", "2023、2024 來源沒有檔，不內插。"], EN_GAS_COUNTY_DISC, status={"not_applicable": EN_PIPE, "missing": EN_MISS}),
    en_layer("statsGasCountyScope", "gasCounty", "天然氣普及（縣市）", "供氣範圍內普及率（縣市間不可比）", "天然氣供氣範圍內普及率", EN_TAB_B, "county", 1,
             ["分母只計供氣範圍，縣市間不可比；要比縣市請看「占縣市戶籍戶數」。", "來源檔標示 115 年，戶數與 2025 年底相同（尚未向能源署確認）。", "2023、2024 來源沒有檔，不內插。"], EN_GAS_COUNTY_DISC, status={"not_applicable": EN_PIPE, "missing": EN_MISS}),
    *[en_layer(f"statsFuelStation{fuel}{kind}", "fuelStation", "加油站汽柴油銷量（月）", opt, label, EN_TAB_B, "county", 1 if per else 0,
               ["賣在哪裡，不等於車主住哪裡。", *(["每站＝同月銷量÷同檔站數。", "連江縣僅 1～3 站，每站數字不穩。"] if per else [])], EN_FUEL_DISC, status={"missing": EN_MISS}, location_semantics_override="加油站所在縣市")
      for fuel, kind, per, opt, label in [("Gasoline", "Sales", False, "汽油・月銷量（公秉）", "加油站汽油銷量（月）"), ("Diesel", "Sales", False, "柴油・月銷量（公秉）", "加油站柴油銷量（月）"),
                                          ("Gasoline", "PerStation", True, "汽油・平均每站（公秉/站）", "加油站汽油平均每站銷量（月）"), ("Diesel", "PerStation", True, "柴油・平均每站（公秉/站）", "加油站柴油平均每站銷量（月）")]],
    en_layer("statsLpg20kgPrice", "lpgPrice", "桶裝瓦斯 20 公斤均價（月）", "均價（元/桶）", "桶裝瓦斯 20 公斤均價（月）", EN_TAB_B, "county", 0,
             ["查報均價，不是每家實際售價。", "分級跨月固定，早期多落在較低級。"], "查報均價，不是每家實際售價；分級跨月固定，早期多落在較低級。"),
    *[en_layer(f"statsStreetlight{cat}{kind}", "streetlight", "路燈用電（年）", opt, label, EN_TAB_C, "county", 0,
               ["包制、表制、LED 三類分開，不可直接相加。", *([EN_PER1000_NOTE] if kind == "Per1000" else []), *(["屏東、金門表制 2021～2023 無資料。"] if cat == "Metered" else [])], EN_STREET_DISC)
      for cat, kind, opt, label in [("Flat", "Kwh", "包制・用電量（度）", "包制路燈用電量（年）"), ("Metered", "Kwh", "表制・用電量（度）", "表制路燈用電量（年）"), ("Led", "Kwh", "LED・用電量（度）", "LED 路燈用電量（年）"),
                                    ("Flat", "Per1000", "包制・每千人（度/千人）", "包制路燈每千人用電量（年）"), ("Metered", "Per1000", "表制・每千人（度/千人）", "表制路燈每千人用電量（年）"), ("Led", "Per1000", "LED・每千人（度/千人）", "LED 路燈每千人用電量（年）")]],
    en_layer("statsStreetlightLedShare", "streetlightLedShare", "LED 路燈用電占比（年）", "占比（%）", "LED 路燈用電占比（年）", EN_TAB_C, "county", 1,
             ["LED÷(包制＋表制＋LED)；任一類缺值則標缺。", "LED 用電量常大於包制＋表制，視為獨立類別。"], "LED 用電量占路燈用電合計（包制＋表制＋LED）；任一類缺值則標缺。"),
]

# ── 電信信令人口（twTelecom）（2026-12-30；analytics pipelines/demographics/telecom_signaling_population）──
TC_GROUP = "電信人口"
TC_TOWN_DAYUAN = "大園區 2020→2023 由 11.1 萬增為 26.7 萬，原因未查。"
TC_NOTES = ["手機訊號推估，不等於常住或戶籍人口。", "三期全國合計基準不同（約 2,387 萬／2,339 萬），小幅變化勿當增減。"]
TC_METRICS = [
    ("WeekdayNight", "平日夜間停留人數", 0), ("WeekdayDay", "平日日間活動人數", 0), ("WeekendNight", "假日夜間停留人數", 0), ("WeekendDay", "假日日間活動人數", 0),
    ("WeekdayDayNightRatio", "平日日間÷平日夜間", 1), ("WeekendDayRatio", "假日日間÷平日日間", 1), ("NightRegisteredRatio", "平日夜間÷戶籍人口", 1),
]


def tc_layer(level: str, level_label: str, metric: str, option: str, digits: int) -> dict:
    notes = list(TC_NOTES)
    if metric == "NightRegisteredRatio":
        notes.append("分母為同年 12 月底戶籍人口。")
    if level == "township":
        notes.append(TC_TOWN_DAYUAN)
    return dict(key=f"statsTelecom{level.capitalize()}{metric}", from_handoff=True, group=f"telecom{level.capitalize()}",
                group_label=f"電信人口（{level_label}・手機訊號推估）", option_label=option, label=f"電信人口 {option}（{level_label}）",
                subgroup=TC_GROUP, tab_group=TC_GROUP, visual="population", digits=digits, notes=notes, status={
                    "missing": "無資料（手機訊號人數為 0，例如烏坵；不是 0 人）"},
                source_title="內政部電信信令人口統計（SEGIS 行政區統計）", location_semantics="手機訊號推估的停留地，不是戶籍地或居住地。")


TW_TELECOM_LAYERS = [tc_layer(level, label, *metric) for level, label in (("township", "鄉鎮"), ("county", "縣市")) for metric in TC_METRICS]

FAMILIES: dict[str, dict] = {
    "twTelecom": {
        "file": "twTelecomStatisticsRecipes",
        "handoff": "docs/handoff/telecom-population-recipes.json",
        "theme_dir": "demographics",
        "data_theme": "人口統計 Population Statistics",
        "tab_theme": "人口與教育 Population & Education",
        "observation_policy": {"observed_zero": "not used", "missing": "value null; the telecom count is 0 in the source (Wuqiu); no zero fill", "not_applicable": "registered population below 100 (none in current periods)", "suppressed": "not used"},
        "layers": TW_TELECOM_LAYERS,
    },
    "financeAccess": {
        "file": "financeAccessStatisticsRecipes",
        "handoff": "docs/handoff/finance-access-statistics-recipes.json",
        "theme_dir": "socioeconomic",
        "data_theme": "財稅與消費統計 Fiscal & Consumption Statistics",
        "tab_theme": "財稅與消費 Fiscal & Consumption",
        "observation_policy": {"observed_zero": "status observed and value 0 (source lists 0 or roster has no point in the area)", "missing": "value null; township not on the underserved list, or Kinmen/Lienchiang merged in the source; no zero fill", "suppressed": "not used"},
        "layers": FINANCE_ACCESS_LAYERS,
    },
    "financeAccessExt": {
        "file": "financeAccessExtStatisticsRecipes",
        "handoff": "docs/handoff/finance-access-ext-statistics-recipes.json",
        "theme_dir": "socioeconomic",
        "data_theme": "財稅與消費統計 Fiscal & Consumption Statistics",
        "tab_theme": "財稅與消費 Fiscal & Consumption",
        "observation_policy": {"observed_zero": "status observed and value 0 (source lists 0, rounds below 0.01 ten-thousand transactions, or roster has no merchant in the township)", "missing": "not used", "suppressed": "not used"},
        "layers": FINANCE_ACCESS_EXT_LAYERS,
    },
    "stateAssets": {
        "file": "stateAssetsStatisticsRecipes",
        "handoff": "docs/handoff/state-assets-statistics-recipes.json",
        "theme_dir": "socioeconomic",
        "data_theme": "國有資產統計 State Assets Statistics",
        "tab_theme": "住宅與不動產 Housing & Property",
        "observation_policy": {"observed_zero": "status observed and value 0 (source lists 0)", "missing": "value null; area not covered by the source list or source '-'; no zero fill", "not_applicable": "value null; per-sqm value where the area is 0", "suppressed": "not used"},
        "layers": STATE_ASSETS_LAYERS,
    },
    "openData": {
        "file": "openDataStatisticsRecipes",
        "handoff": "docs/handoff/tw-opendata-completeness-recipes.json",
        "theme_dir": "open_data_monitor",
        "data_theme": "開放資料統計 Open Data Statistics",
        "tab_theme": "政府與開放資料 Government & Open Data",
        "license": OD_LICENSE,
        "observation_policy": {"observed_zero": "status observed and value 0 (no dataset of that theme in the catalogue for that county; not proof that the county publishes none)", "missing": "not used", "suppressed": "not used"},
        "layers": OPEN_DATA_LAYERS,
    },
    "twExtB2": {
        "file": "twExtB2StatisticsRecipes",
        "handoff": "docs/topic-research/tw_layer_ext_20261120/b2/r2/b2-recipes.json",
        "theme_dir": None,  # 各層 theme_dir（教育／人口／環境）
        "data_theme": "台灣圖層延伸統計 B2",
        "tab_theme": "人口與教育 Population & Education",
        "observation_policy": {"observed_zero": "status observed and value 0 (source lists 0)", "missing": "value null; surname not in the township top-20 list; no zero fill", "not_applicable": "value null; no pupils of that school level in the township, so the share is undefined", "suppressed": "not used"},
        "layers": TW_EXT_B2_LAYERS,
    },
    "twExtB1": {
        "file": "twExtB1StatisticsRecipes",
        "handoff": "docs/topic-research/tw_layer_ext_20261120/b1/r2/b1-recipes.json",
        "theme_dir": "poi",
        "license": "政府資料開放授權條款-第1版（data.gov.tw）",
        "data_theme": "疾病與健康統計 Disease & Health Statistics",
        "tab_theme": "醫療與長照 Health & Care",
        "observation_policy": {"observed_zero": "status observed and value 0 (the monthly source lists only rows with cases; an unlisted township-year is 0 cases)", "missing": "not used", "not_applicable": "not used", "suppressed": "not used"},
        "layers": TW_EXT_B1_LAYERS,
    },
    "twExtB4": {
        "file": "twExtB4StatisticsRecipes",
        "handoff": "docs/topic-research/tw_layer_ext_20261120/b4/r2/b4-recipes.json",
        "theme_dir": None,  # 各層 theme_dir（demographics／infrastructure／socioeconomic／poi）
        "data_theme": B4_DATA,
        "tab_theme": B4_TAB_POP,
        "observation_policy": {"observed_zero": "status observed and value 0 (the source lists 0)", "missing": "value null; area not covered or source gap; no zero fill", "not_applicable": "value null; no indigenous residents or a tie for first, so the top tribe is undefined", "suppressed": "value null; customers not disclosed by the source"},
        "layers": TW_EXT_B4_LAYERS,
    },
    "twExtB5": {
        "file": "twExtB5StatisticsRecipes",
        "handoff": "docs/topic-research/tw_layer_ext_20261120/b5/r2/b5-recipes.json",
        "theme_dir": "demographics",
        "data_theme": "人口統計 Population Statistics",
        "tab_theme": "人口與教育 Population & Education",
        "observation_policy": {"observed_zero": "not used", "missing": "not used", "not_applicable": "not used", "suppressed": "not used"},
        "layers": TW_EXT_B5_LAYERS,
    },
    "twAdminRollup": {
        "file": "twAdminRollupStatisticsRecipes",
        "handoff": "docs/topic-research/tw_h3_grid/stat_bundles/admin-rollup-recipes.json",
        "theme_dir": None,  # 各層 theme_dir（socioeconomic／real_estate）
        "data_theme": AR_DATA_CO,
        "tab_theme": AR_TAB_CO,
        "observation_policy": {"observed_zero": "status observed and value 0 (the area is covered and has no company or no sale in the period)", "missing": "value null; Kinmen and Lienchiang not covered, no resident population, fewer than 30 companies or 10 sales; no zero fill", "not_applicable": "not used", "suppressed": "not used"},
        "layers": TW_ADMIN_ROLLUP_LAYERS,
    },
    "twTraffic": {
        "file": "twTrafficStatisticsRecipes",
        "handoff": "docs/handoff/tw-traffic-enforcement-layers.json",
        "theme_dir": "police_justice",
        "data_theme": "治安統計 Crime Statistics",
        "tab_theme": TR_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0", "missing": "value null; the source writes a dash (new-definition speeding and dangerous driving, some legacy years); no zero fill", "not_applicable": "not used", "suppressed": "not used"},
        "layers": TW_TRAFFIC_LAYERS,
    },
    "twSchools": {
        "file": "twSchoolsStatisticsRecipes",
        "handoff": "docs/handoff/tw-schools-layers.json",
        "theme_dir": "education",
        "data_theme": SC_DATA,
        "tab_theme": ED_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0", "missing": "value null; the source has no row for the county and ownership; no zero fill", "not_applicable": "township with no elementary school in the school year, or county with no graduates (not zero)", "suppressed": "graduates below 30"},
        "layers": TW_SCHOOLS_LAYERS,
    },
    "twLifelong1": {
        "file": "twLifelongStatisticsRecipes",
        "handoff": "docs/handoff/tw-lifelong-layers.json",
        "theme_dir": "education",
        "data_theme": SC_DATA,
        "tab_theme": ED_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0 (a township with no registered cram school)", "missing": "value null; no period row for the county; no zero fill", "not_applicable": "Lienchiang is not covered by the community college source", "suppressed": "5-17 population below 300"},
        "layers": TW_LIFELONG1_LAYERS,
    },
    "twEnergy1": {
        "file": "twEnergyStatisticsRecipes",
        "handoff": "docs/handoff/tw-energy-layers.json",
        "theme_dir": "infrastructure",
        "data_theme": EN_DATA,
        "tab_theme": EN_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0 (not purchased by Taipower, or approved capacity 0; the cumulative A11 series counts a source dash as 0)", "missing": "value null; the source is blank or a dash; no zero fill", "not_applicable": "township or county without natural gas pipeline supply (not zero, not missing)", "suppressed": "not used"},
        "layers": TW_ENERGY1_LAYERS,
    },
    "twElec": {
        "file": "twElecStatisticsRecipes",
        "handoff": "docs/handoff/tw-electricity-recipes.json",
        "theme_dir": "infrastructure",
        "data_theme": EL_DATA,
        "tab_theme": EL_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0 (the source row lists 0)", "missing": "value null; Hsinchu City and Chiayi City townships (Taipower reports only the city), village codes that cannot be matched, whole townships with unmatched villages; no zero fill", "not_applicable": "village layer only: Penghu, Kinmen and Lienchiang have no Taipower village file", "suppressed": "not used"},
        "layers": TW_ELEC_LAYERS,
    },
    "twEdu": {
        "file": "twEduStatisticsRecipes",
        "handoff": "docs/handoff/tw-education-attainment-recipes.json",
        "theme_dir": "demographics",
        "data_theme": ED_DATA,
        "tab_theme": ED_TAB,
        "observation_policy": {"observed_zero": "status observed and value 0 (illiteracy rate zero is a real zero)", "missing": "value null; Taoyuan 1997-2009 source gap, townships with unmatched villages (whole township), no row; no zero fill", "not_applicable": "not used", "suppressed": "denominator below 30 people"},
        "layers": TW_EDU_LAYERS,
    },
    "twGapfill": {
        "file": "twGapfillStatisticsRecipes",
        "handoff": "docs/handoff/tw-gapfill-statistics-recipes.json",
        "theme_dir": None,  # 各層 theme_dir（environment／poi／infrastructure）
        "data_theme": GF_LU_DATA,
        "tab_theme": GF_TAB_ENV,
        "observation_policy": {"observed_zero": "status observed and value 0 (land use: the source lists 0; health insurance: the source lists only rows above 0, so a township that appears in some period and is unlisted in another is 0)", "missing": "value null; never listed in any period, city-level rows only, damaged cells, no same-period denominator, or the base-station table does not list the township; no zero fill", "not_applicable": "not used", "suppressed": "not used"},
        "layers": TW_GAPFILL_LAYERS,
    },
    "culture": {
        "file": "cultureStatisticsRecipes",
        "handoff": "docs/handoff/culture-coin-street-performers-recipes.json",
        "theme_dir": "culture",
        "data_theme": "文化統計 Culture Statistics",
        "tab_theme": "文化與藝文 Culture & Arts",
        "observation_policy": {"observed_zero": "status observed and value 0 (no registration in the roster for that area; the roster is a full national list)", "missing": "not used", "suppressed": "not used"},
        "layers": [
            dict(key="statsCultureStreetPerformersTown", group="cultureStreetPerformers", group_label="街頭藝人登記人數",
                 option_label="鄉鎮市區", subgroup="街頭藝人", visual="education", digits=0, notes=CULTURE_NOTES, breaks=[1, 3, 6, 15], zero_note=CULTURE_ZERO),
            dict(key="statsCultureStreetPerformersCounty", group="cultureStreetPerformers", group_label="街頭藝人登記人數",
                 option_label="縣市", subgroup="街頭藝人", visual="education", digits=0, notes=CULTURE_NOTES, breaks=[1, 10, 30, 60], zero_note=CULTURE_ZERO),
        ],
    },
}

BREAK_BASIS = ("固定門檻：預設期別（年資料取最新全年）每個維度組合各一組，取 observed 正值的分位數"
               "（比率 20/40/60/80%、計數 25/50/75%，有 0 的計數組合第一級固定為 1）取 2 位有效數字，跨期固定。")


def nice(value: float) -> float:
    if value <= 0:
        return 0
    digits = 2 - int(math.floor(math.log10(value))) - 1
    rounded = round(value, digits)
    return int(rounded) if rounded >= 10 or float(rounded).is_integer() else rounded


def quantile(values: list[float], q: float) -> float:
    ordered = sorted(values)
    position = (len(ordered) - 1) * q
    low, high = math.floor(position), math.ceil(position)
    return ordered[low] + (ordered[high] - ordered[low]) * (position - low)


def make_breaks(values: list[float], counts: bool, qs: tuple | None = None) -> list[float]:
    positive = [v for v in values if v > 0]
    if counts and len(positive) < len(values):
        raw = [1] + [max(1, round(nice(quantile(positive, q)))) for q in (qs or (0.25, 0.5, 0.75))] if positive else [1]
    elif counts:
        raw = [max(1, round(nice(quantile(positive, q)))) for q in (qs or (0.2, 0.4, 0.6, 0.8))]
    else:
        raw = [nice(quantile(positive, q)) for q in (qs or (0.2, 0.4, 0.6, 0.8))] if positive else []
    breaks: list[float] = []
    for value in raw:
        if value > 0 and (not breaks or value > breaks[-1]):
            breaks.append(value)
    if len(breaks) < 2:
        base = breaks[0] if breaks else 1
        breaks = [base, base * 2]
    return breaks[:4]


def public_disclosure(key: str, text: str) -> str:
    for old, new in DISCLOSURE_REPLACEMENTS:
        text = text.replace(old, new)
    leftover = re.findall(r"[A-Za-z]+_[A-Za-z_]+|dimensions|processing|not_applicable|\bmissing\b", text)
    if leftover:
        raise SystemExit(f"{key}: internal tokens left in disclosure: {sorted(set(leftover))}")
    return text


def partial_label(start: str, end: str) -> str | None:
    """年資料的非全年期別（例如 2026 年 1–9 月）；全年回 None。"""
    if start.endswith("-01-01") and end == f"{start[:4]}-12-31":
        return None
    if start[:4] != end[:4] or start[5:] != "01-01":
        raise SystemExit(f"unexpected annual period {start}..{end}")
    return f"{start[:4]} 年 {int(start[5:7])}–{int(end[5:7])} 月"


def roc_month(period_end: str) -> str:
    return f"{int(period_end[:4]) - 1911} 年 {int(period_end[5:7])} 月"


def nonphysical_note(key: str, layer: dict, config: dict, root: Path, defaults: dict) -> str:
    """「其他非實體通路」不歸任何縣市：從預設交易類型最早／最新期 bundle 的處理參數取比重寫進圖例（不推估）。"""
    picked = sorted((o for o in layer["release_options"] if o["dimensions"] == defaults), key=lambda o: o["period_end"])
    shares = []
    for option in (picked[0], picked[-1]):
        path = root / "data/processed" / config["theme_dir"] / layer["dataset_id"] / "releases" / f"{option['release_id']}.json"
        channel = json.loads(path.read_text())["release"]["provenance"]["processing"]["parameters"]["non_physical_channel"]
        shares.append((option["period_end"], channel))
    (first_end, first), (last_end, last) = shares
    kind = defaults["交易類型"]
    if set(last) != {"金融卡交易", "國際卡在台提款"}:
        raise SystemExit(f"{key}: unexpected non_physical_channel kinds {sorted(last)}")
    return (f"「其他非實體通路」不屬任何縣市、不併入地圖：{roc_month(last_end)}占金融卡交易 {last['金融卡交易']['share_pct']:.2f}%"
            f"（{roc_month(first_end)}為 {first[kind]['share_pct']:.2f}%）、占國際卡在台提款 {last['國際卡在台提款']['share_pct']:.2f}%；跨行通匯沒有這一欄。")


def build_family(name: str, config: dict, root: Path) -> dict:
    handoff_path = root / config["handoff"]
    delivered = json.loads(handoff_path.read_text())
    by_key = {r["layer_key"]: r for r in delivered["recipes"]}
    specs = {spec["key"]: spec for spec in config["layers"]}
    if set(by_key) != set(specs):
        raise SystemExit(f"{name}: handoff keys {sorted(by_key)} != layers {sorted(specs)}")
    cache: dict[Path, dict] = {}
    recipes, report = [], []
    for spec in config["layers"]:
        key = spec["key"]
        layer = by_key[key]
        if spec.get("passthrough"):
            legend = layer["legend"]
            spec = {"notes": el_notes(legend["notes"]) if layer["layer_key"].startswith("statsElec") or layer["layer_key"].startswith(("statsCommercial", "statsPower", "statsContract", "statsEv")) else legend["notes"], "breaks": legend["breaks"], "status": layer.get("status_labels") or {}, "zero_note": next((v for k, v in EL_ZERO_REPL.items() if (legend.get("zero_note") or "").startswith(k)), legend.get("zero_note")),
                    "digits": layer["format"]["maximumFractionDigits"], "location_semantics": layer["location_semantics"], "source_title": layer["source_title"],
                    "tuple_breaks": {k: v["breaks"] for k, v in (legend.get("by_dimension") or {}).items()}, **spec}
        if spec.get("from_handoff"):
            spec = {**spec, "breaks": [1, *layer["legend"]["breaks"]] if spec.get("zero_class") else layer["legend"]["breaks"]}  # zero_class：0 自成最淺一級（交付規格：0 獨立一類）
            if spec.get("location_semantics_override"):
                spec["location_semantics"] = spec["location_semantics_override"]
        if not layer["enabled"]:
            raise SystemExit(f"{key}: disabled in handoff")
        level = layer["level"]
        options, receipts, statuses, zero, meta = [], [], Counter(), 0, None
        values: dict[tuple, dict[str, list[float]]] = defaultdict(lambda: defaultdict(list))
        dim_keys = sorted({k for o in layer["release_options"] for k in o["dimensions"]})
        for option in layer["release_options"]:
            path = root / "data/processed" / spec.get("theme_dir", config["theme_dir"]) / layer["dataset_id"] / "releases" / f"{option['release_id']}.json"
            if path not in cache:
                cache[path] = json.loads(path.read_text())
            body = cache[path]
            release = body["release"]
            if (body["dataset"]["id"] != layer["dataset_id"] or body["indicator"]["id"] != layer["indicator_id"]
                    or body["indicator"]["unit"] != layer["unit"] or release["id"] != option["release_id"]):
                raise SystemExit(f"{key}: {option['release_id']} does not match dataset/indicator/unit/id")
            if (release["period_start"], release["period_end"]) != (option["period_start"], option["period_end"]):
                raise SystemExit(f"{key}: {option['release_id']} period differs")
            if release["boundary_version"] != layer["boundary_version"]:
                raise SystemExit(f"{key}: {option['release_id']} boundary differs")
            dims = option["dimensions"]
            if sorted(dims) != dim_keys:
                raise SystemExit(f"{key}: option dims {dims} vs {dim_keys}")
            obs = [o for o in body["observations"] if o["dimensions"] == dims]
            codes = {o["area_code"] for o in obs}
            if {o["area_level"] for o in obs} != {level} or len(obs) != len(codes) or len(codes) != AREA_COUNT[level]:
                raise SystemExit(f"{key}: {option['release_id']} {dims} needs {AREA_COUNT[level]} unique {level} rows, got {len(obs)}")
            tuple_key = "|".join(dims[d] for d in dim_keys)
            for o in obs:
                statuses[o["status"]] += 1
                if o["status"] == "observed":
                    if not isinstance(o["value"], (int, float)):
                        raise SystemExit(f"{key}: observed non-number")
                    zero += o["value"] == 0
                    values[(option["period_end"], option["period_start"])][tuple_key].append(o["value"])
                elif o["value"] is not None:
                    raise SystemExit(f"{key}: non-observed value must be null")
            meta = meta if meta and meta["release"]["period_end"] >= release["period_end"] else body
            entry = {"release_id": option["release_id"], "period_start": option["period_start"], "period_end": option["period_end"], "dimensions": dims}
            if spec.get("annual"):
                label = partial_label(option["period_start"], option["period_end"])
                if label:
                    entry["partial_period_label"] = label
            options.append(entry)
            receipts.append({"release_id": option["release_id"], "raw_sha256": release["raw_sha256"], "method_version": release["method_version"], "retrieved_at": release["retrieved_at"]})
        assert meta is not None
        if len({(o["release_id"], json.dumps(o["dimensions"], sort_keys=True)) for o in options}) != len(options):
            raise SystemExit(f"{key}: duplicate options")
        status_labels = spec.get("status", {})
        unexpected = set(statuses) - {"observed"} - set(status_labels)
        if unexpected:
            raise SystemExit(f"{key}: statuses {sorted(unexpected)} have no legend label")

        defaults = spec.get("defaults", {})
        if sorted(defaults) != dim_keys:
            raise SystemExit(f"{key}: defaults {defaults} must cover dims {dim_keys}")
        dimensions = []
        for dim in dim_keys:
            present = sorted({o["dimensions"][dim] for o in options})
            if defaults[dim] not in present:
                raise SystemExit(f"{key}: default {defaults[dim]} not in {present}")
            ordered = [defaults[dim], *[v for v in present if v != defaults[dim]]]
            if spec.get("dim_values"):
                # 維度選項順序由 spec 明定（原住民 16 族依來源欄序，最後「尚未申報」）；必須與 release 內的值完全一致
                if sorted(spec["dim_values"]) != present:
                    raise SystemExit(f"{key}: dim_values {spec['dim_values']} does not match {present}")
                ordered = [defaults[dim], *[v for v in spec["dim_values"] if v != defaults[dim]]]
            if spec.get("dim_order"):
                # 依 release 處理參數的來源順序（例如行業階層：總計→大類→細類），不用字典序
                source_order = [row[dim] for row in meta["release"]["provenance"]["processing"]["parameters"][spec["dim_order"]]]
                if sorted(source_order) != present or source_order[0] != defaults[dim]:
                    raise SystemExit(f"{key}: {spec['dim_order']} order {source_order} does not match {present}")
                ordered = source_order
            if name == "twExtB1":
                # 疾病名取 release 處理參數的 dimension_labels（「登革熱（全部）」去掉括號後綴）；感染來源用固定三值
                tuple_labels = meta["release"]["provenance"]["processing"]["parameters"]["dimension_labels"]
                if dim == "disease":
                    labels = {v: tuple_labels[f"{v}|all"].removesuffix("（全部）") for v in present}
                    source_order = [k.split("|")[0] for k in tuple_labels if k.endswith("|all")]  # 來源順序＝2021–25 病例量由多到少
                    ordered = [defaults[dim], *[v for v in source_order if v in present and v != defaults[dim]]]
                else:
                    labels = TW_EXT_B1_ORIGIN_LABELS
                    ordered = [defaults[dim], *[v for v in TW_EXT_B1_ORIGIN_LABELS if v in present and v != defaults[dim]]]
                if set(present) - set(labels):
                    raise SystemExit(f"{key}: no label for {sorted(set(present) - set(labels))}")
                dimensions.append({"key": dim, "label": TW_EXT_B1_DIM_LABELS[dim], "default": defaults[dim], "options": [{"value": v, "label": labels[v]} for v in ordered]})
                continue
            value_labels = spec.get("value_labels", {}).get(dim, {})
            dimensions.append({"key": dim, "label": spec.get("dim_labels", {}).get(dim, dim), "default": defaults[dim], "options": [{"value": v, "label": value_labels.get(v, v)} for v in ordered]})

        full = [o for o in options if "partial_period_label" not in o and all(o["dimensions"][d] == defaults[d] for d in dim_keys)]
        default_option = max(full, key=lambda o: (o["period_end"], o["period_start"]))
        basis_period = (default_option["period_end"], default_option["period_start"])
        # fractional：計數但單位是萬筆等小數（不走整數門檻），門檻用比率路徑的分位數
        counts = (layer["aggregation"] == "sum" and not spec.get("fractional")) or bool(spec.get("counts"))
        default_tuple = "|".join(defaults[d] for d in dim_keys)
        tuples = sorted({"|".join(o["dimensions"][d] for d in dim_keys) for o in options})
        by_dimension = {}
        for tuple_key in tuples:
            source_values = values[basis_period].get(tuple_key)
            if spec.get("pool_periods"):
                # 跨期合併的非零分位數（疾病年際差大：登革熱 2023 單年爆發，只看最新年會讓爆發年全擠在最深級）
                source_values = [v for period in values.values() for v in period.get(tuple_key, [])]
            if not source_values:
                for period in sorted(values, reverse=True):
                    if values[period].get(tuple_key):
                        source_values = values[period][tuple_key]
                        break
            if tuple_key != default_tuple:
                by_dimension[tuple_key] = {"breaks": spec.get("tuple_breaks", {}).get(tuple_key) or spec.get("breaks") or make_breaks(source_values or [], counts, spec.get("qs")), "direction": "diverging" if spec.get("diverging") else spec.get("direction", "ascending")}
        binary = spec.get("binary")
        categorical = spec.get("categorical")
        if categorical:
            # 類別碼圖層（第一大姓）：值域必須是整數碼，類別表要涵蓋全部碼；只有 categories 內列色的碼在圖例畫一列，
            # 其餘碼灰色且圖例隱藏（popup 仍顯示名稱），圖例最後補一列「其他」（碼 0，不會對到資料）。
            tables = {json.dumps(cache[root / "data/processed" / spec.get("theme_dir", config["theme_dir"]) / layer["dataset_id"] / "releases" / f"{o['release_id']}.json"]["release"]["provenance"]["processing"]["parameters"]["top1_codes"], sort_keys=True) for o in options}
            if len(tables) != 1:
                raise SystemExit(f"{key}: top1 code tables differ between releases")
            names = {int(k): v for k, v in meta["release"]["provenance"]["processing"]["parameters"]["top1_codes"].items()}
            observed = {v for period in values.values() for vs in period.values() for v in vs}
            if not observed <= set(names):
                raise SystemExit(f"{key}: observed codes {sorted(observed - set(names))} not in code table")
            listed = {code: (label, color) for code, label, color in categorical["categories"]}
            for code, (label, _) in listed.items():
                if names.get(code) != label:
                    raise SystemExit(f"{key}: code {code} is {names.get(code)} in bundle, recipe says {label}")
            categories = [{"value": code, "label": label, "color": color} for code, (label, color) in listed.items()]
            categories += [{"value": code, "label": names[code], "color": categorical["other_color"], "legend_hidden": True}
                           for code in sorted(names) if code not in listed]
            categories.append({"value": 0, "label": categorical["other_label"], "color": categorical["other_color"]})
            breaks = sorted(c["value"] for c in categories)[1:]
        elif binary:
            # 0／1 旗標：門檻固定 [1]（0 一級、1 一級），值域必須只有 0 與 1，且不帶維度組合門檻。
            observed = {v for period in values.values() for vs in period.values() for v in vs}
            if not observed <= {0, 1} or by_dimension or spec.get("breaks") or len(binary) != 2:
                raise SystemExit(f"{key}: binary layer needs 0/1 values only, no dimension scales or breaks; got {sorted(observed)}")
            breaks = [1]
        else:
            default_values = [v for period in values.values() for v in period.get(default_tuple, [])] if spec.get("pool_periods") else values[basis_period][default_tuple]
            breaks = spec.get("default_breaks") or spec.get("breaks") or make_breaks(default_values, counts, spec.get("qs"))
        for scale in [] if categorical else [{"breaks": breaks}, *by_dimension.values()]:
            b = scale["breaks"]
            if spec.get("direction") == "descending":
                # 門檻全為負值的反向序列色階（教育性別差）：值越低越深，不以 0 為界；說明由 scale_note 寫明
                if len(b) != 5 or sorted(set(b)) != b:
                    raise SystemExit(f"{key}: bad descending breaks {b}")
                continue
            if spec.get("diverging"):
                # 以 0 為界的雙向色階：breaks 必為 [a, b, 0, c, d]（a<b<0<c<d）
                if len(b) != 5 or b[2] != 0 or sorted(set(b)) != b:
                    raise SystemExit(f"{key}: diverging breaks must be [a, b, 0, c, d], got {b}")
                continue
            if sorted(set(b)) != b or not (len(b) == 1 if binary else (1 if spec.get("few_classes") else 2) <= len(b) <= 5) or b[0] <= 0:
                raise SystemExit(f"{key}: bad breaks {b}")
        zero_note = spec.get("zero_note")
        if zero_note is None and zero:
            zero_note = "0 自成最淺一級（該區為 0，不是無資料）。" if counts and breaks[0] == 1 else "最淺色含 0（該區為 0，不是無資料）。"
        release = meta["release"]
        params = release["provenance"]["processing"]["parameters"]
        notes = list(spec["notes"])
        if spec.get("nonphysical"):
            notes.append(nonphysical_note(key, layer, config, root, defaults))
        nid = release["provenance"]["source_dataset_id"]
        if release["license"] != spec.get("license", config.get("license", OGDL)):
            raise SystemExit(f"{key}: unexpected licence {release['license']}")
        recipes.append({
            "layer_key": key, "enabled": True, "family": name,
            "label": spec.get("label") or layer["label"], **({"value_transform": spec["value_transform"], "source_unit": layer["unit"]} if spec.get("value_transform") else {}), "group": spec["group"], "group_label": spec["group_label"],
            "option_label": spec["option_label"], "subgroup": spec["subgroup"],
            "data_theme": spec.get("data_theme", config["data_theme"]), "tab_theme": spec.get("tab_theme", config["tab_theme"]), **({"tab_group": spec["tab_group"]} if spec.get("tab_group") else {}),
            "visual_theme": spec["visual"],
            "dataset_id": layer["dataset_id"], "indicator_id": layer["indicator_id"], "level": level,
            "boundary_version": layer["boundary_version"], "unit": spec.get("unit", layer["unit"]), "aggregation": meta["indicator"]["aggregation"],
            "default_release_id": default_option["release_id"],
            "dimensions": dimensions,
            "release_options": options,
            "legend": {
                "method": "categorical" if categorical else "binary" if binary else "fixed_breaks", "breaks": breaks, "direction": "diverging" if spec.get("diverging") else spec.get("direction", "ascending"),
                **({"binary_labels": list(binary)} if binary else {}),
                **({"categories": categories} if categorical else {}),
                "scale_note": spec.get("scale_note"), **({"last_class_label": spec["last_class_label"]} if spec.get("last_class_label") else {}), **({"first_class_label": spec["first_class_label"]} if spec.get("first_class_label") else {}), "zero_note": zero_note if zero else None, "display_note": None,
                "notes": notes,
                "by_dimension": by_dimension or None, "dimension_notes": None,
            },
            "status_labels": {kind: label for kind, label in status_labels.items() if statuses.get(kind)},
            "format": {"locale": "zh-TW", "maximumFractionDigits": spec["digits"]},
            "derived": layer["aggregation"] == "ratio",
            "location_semantics": spec.get("location_semantics") or params.get("location_semantics") or TW_EXT_B2_LOCATION[spec["group"]],
            "disclosure": public_disclosure(key, spec.get("disclosure") or layer["disclosure"]),
            "publisher": release["publisher"], "license": release["license"],
            "source_landing_url": release["source_landing_url"], "source_download_url": release["source_download_url"],
            "source_title": spec.get("source_title") or f"{release['source_metadata']['dataset_title']}（data.gov.tw {nid}）",
            "delivery": {"observed_statuses": dict(sorted(statuses.items())), "observed_zero": zero, "receipts": receipts,
                         "breaks_basis": BREAK_BASIS, "breaks_period": list(basis_period)},
        })
        report.append(f"{key:38} options={len(options):3} default={default_option['release_id'][:40]} breaks={breaks} zero={zero} statuses={dict(statuses)}")
    keys = [recipe["layer_key"] for recipe in recipes]
    if len(set(keys)) != len(keys):
        raise SystemExit(f"{name}: duplicate layer keys")
    print(f"{name}: recipes={len(recipes)} selectors={sum(len(r['release_options']) for r in recipes)}")
    print("\n".join(report))
    return {
        "version": 1,
        "scope": "production_r2",
        "family": name,
        "generated_from": {"recipes": handoff_path.name, "bundles": f"taipei-gis-analytics data/processed/{config['theme_dir']}/<dataset_id>/releases/<release_id>.json"},
        "release_selector": {"type": "exact_whitelist", "identity_fields": ["dataset_id", "indicator_id", "release_id", "period_start", "period_end", "boundary_version", "dimensions"], "unknown_release": "reject"},
        "observation_policy": config["observation_policy"],
        "recipes": recipes,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True, type=Path)
    parser.add_argument("--family", action="append", choices=sorted(FAMILIES))
    args = parser.parse_args()
    for name in args.family or list(FAMILIES):
        config = FAMILIES[name]
        document = build_family(name, config, args.root)
        out = OUT_DIR / f"{config['file']}.json"
        out.write_text(json.dumps(document, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(f"wrote {out.name} bytes={out.stat().st_size}")


if __name__ == "__main__":
    main()
