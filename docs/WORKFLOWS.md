# Pulse 開發方法索引

在 mini 根目錄跑 `npm run guide` 列選單，`npm run guide -- layer` 只讀該節。每節列出正本與驗收，細節仍維護在原 Skill。開工先 `npm run resume -- --workspace` 比對各 repo 的本機追蹤版本，再用 `npm run resume -- <主題或 ID>` 看有無先前決定。版本落後時先用 git show 查正本，不能假設舊分支的指令已更新。以下路徑以前綴指定的 repo 為準。

## search 找開放資料，先擴範圍，再查樣本

1. 先寫要回答的問題、地理單位、時間和用途。查既有圖層、catalog 與主題研究。把使用者說法、機關用語、同義詞、當地語言、縣市名稱分組。例「哪裡能避難」要分清收容場所、防災公園、災害圖和非防災用途的收容所。
2. 在 analytics 用下列指令掃本地目錄。比較有無 --balanced 的入選分布，保留 portal 與 dataset_id；只在同一平台內用短號。目錄缺失時指定現有 --catalog 路徑。看目錄快照日期，不能把查不到當作不存在。

```sh
python3 .claude/skills/catalog-search/scripts/build_routing_table.py --query '避難收容,防災公園,避難處所,收容所,避難所,防災地圖' --limit 18 --balanced --out /tmp/pulse-shelter.csv
```

3. 做「子問題 × 地區 × 點／線／面／即時」缺口表。對空格換詞或從地方政府、主責機關、開放平台、API 文件與資料字典補搜。記錄實際查過的源、沒命中的詞和限制。連續一輪未補到重要缺口就記下未解原因。
4. 每個重要子題挑代表來源及一筆反例，檢查真檔或 API 回應。核對更新日期、主鍵、座標系、完整幾何、涵蓋分母、抑制與零值、授權、穩定性。只有欄名或網站摘要時留待核，不能算可用。抽查高分候選，避免漏掉同名異義。
5. 紀錄放 analytics 的 docs/topic-research/<slug>/，跨主題 API 踩雷放 docs/api-platforms/。保留排除原因、替代源及下一個可驗證問題。

- analytics `.claude/skills/catalog-search/SKILL.md`
- analytics `.claude/skills/catalog-search/references/working-memory-template.md`
- analytics `.claude/skills/catalog-search/scripts/build_routing_table.py`
- analytics `.claude/skills/theme-factory/SKILL.md`

## data 新資料從研究到更新

查現有 manifest、資料契約與更新責任人，再決定資料放哪裡。探索先留 analytics，確認需要定期更新才移交 pulse-data。整批替換走檔案與 R2，S3 留正本。即時來源若所有人都讀相同快照可由 collector 寫檔；按時間、空間或帳號查詢才評估 live.* 與 public RPC、保留期限與歸檔。個人或受限資料先核對存取範圍。

依既有 pipeline 產版本、來源、checksum、筆數、主鍵重複、缺失與幾何 QA。比較上版，異常空檔不能覆蓋最後可用版本。analytics 寫 docs/handoff/<slug>.md 或沿用 -frontend.md，mini 只反向引用。記下更新契約、失敗時如何回復與各環境證據。交付工具只核對紀錄，不能代驗真檔。

- analytics `.claude/skills/gis-data-onboard/SKILL.md`
- analytics `pipelines/_scaffold/new_dataset.py`
- analytics `docs/handoff/README.md`
- ops `decisions/0026-pulse-architecture-and-data-placement.md`
- mini `scripts/dev/eval/README.md`

## country 開新國家或補下一波

先查既有國別 _status、matrix、scout、outcomes、平台與現有圖層。新國家盤點與已研究國家補洞分開。先核行政層級、官方代碼、人口分母及語言；同一概念分中央／地方查資料，用 n/N 列出未涵蓋地區，保留當地特有概念。

在 analytics 將 D 指向 layer-mapping 目錄，CC 設國碼。先檢查資料，不要用舊報告放行。國別完整檢查與 PR 的基礎檢查不同。

```sh
python3 .claude/skills/country-opendata-scout/scripts/check_scout.py "${D:?}" --v2 --cc "${CC:?}" --strict --json "$D/scout_check.json"
```

確認檢查與當前輸入一致，再看 build_report.py 產生的 verify_first / build_now。每波逐項對照來源授權、資料落地、前端、更新契約、全國視角可見性、倉庫查詢。完成後回填 outcomes.csv，用 score_outcomes.py 查誤判。發現錯分時補一個可重播案例。

- analytics `.claude/skills/country-opendata-scout/SKILL.md`
- analytics `.claude/skills/country-opendata-scout/references/layer-scout-protocol.md`
- analytics `.claude/skills/country-opendata-scout/scripts/check_scout.py`
- analytics `.claude/skills/pulse-layer-release/references/country-landing.md`

## layer 新增或調整圖層

先核對是否能調整既有圖層。來源、時間、缺值、座標精度與授權有變時，先修上游契約。新圖層依 new-layer 骨架與 layer-onboarding 步驟，既有層按本次變動查下列位置。

| 改動 | 同步核對 |
|---|---|
| 名稱、分類、國家 | manifest、catalog、搜尋、翻譯、來源卡、預設關閉與權限 |
| 資料與時間 | loader、hook/host、loadingRegistry、取消過期回應、timeStore 訂閱、空資料與錯誤 |
| 呈現 | 原幾何與 source-layer、overlay、圖層順序、全國與街區視角、縮放門檻、深淺底圖 |
| 互動 | opacity、圖例、選項、篩選與 popup 同步，點選優先權、換底圖、關閉與登出清理 |
| 傳遞與更新 | pulse-data 登記、版本讀回、MCP 查詢能力或展示限制；增刪重產 gen:layer-registry-keys |

```sh
npm test -- src/components/sidebar/__tests__/layerConsistency.test.ts src/data/__tests__/layerManifest.test.ts src/map/__tests__/visibilityContract.test.ts src/state/__tests__/layerPalette.test.ts src/data/__tests__/layerRegistryKeysGenerated.test.ts
```

程式通過後用真實頁面檢查全國與代表縮放、點選、篩選、透明度、圖例、關閉、重新開啟與手機版。授權撤回時檢查 source 與 cache 已清除。留版本、網址、實際畫面與未驗項。

- mini `.claude/commands/new-layer.md`
- mini `.claude/skills/layer-onboarding/SKILL.md`
- mini `src/data/layerManifest.ts`
- mini `src/data/layerParamsSpec.ts`
- mini `docs/design-system/map-layers.md`

## lineage 查資料血緣、可否商用與圖層健檢

血緣正本是 pulse-data 登記簿。改資料前先查會影響哪些圖層，改完檢查本次動到的圖層；`pulse start` 的主題若是圖層 key 會直接印血緣，`verify` 與 `pulse finish` 會自動檢查。商用標記只依來源授權原文，沒寫就不標，也不影響圖層能不能上線。

```sh
npm run lineage -- <圖層 key｜資料 id｜倉庫表>
npm run lineage -- --changed
```

全部圖層健檢、瀏覽器抽驗與修正順序依 skill。每週巡檢的 lineage 收集器會重算並列出增減。

- mini `.claude/skills/layer-quality/SKILL.md`
- mini `scripts/audit/layers/build_layer_audit.py`
- mini `scripts/dev/lineage.mjs`

## ml 機器學習與回測

先寫要預測的目標、預測當下可取得的特徵、標籤來源、簡單基準、最容易錯的情境與驗收指標。模型與規則用同一批資料比較。標籤缺漏不算負例，特徵不能帶入未來資訊。

先分組再訓練。影像按鏡頭、時段隔離，相鄰幀不能隨機分散；遙測按縣市或空間區塊留出，核對重疊、跨界與同一標籤重複；時間序列用過去預測未來，保留最後一段不參與調參。資料版本、切分清單、程式版本、環境與 seed 一起保存。

比較 precision、recall、IoU 或適合任務的誤差，分區列出真值與預測分母、跳過原因、失敗案例與適用範圍。沒有有效留出樣本不可報成功。魚塭腳本已有部分硬檢查；鏡頭、時序、標籤品質與基準比較仍需逐案驗。以模型估算上圖時標明估算、不確定性與版本。

- analytics `pipelines/fishery/aquaculture_water_satellite/retrain_moa_labels.py`
- analytics `docs/topic-research/digital_twin/backtest-events.md`
- mini `scripts/research/xinyi-cctv-poc/training-split.json`
- mini `scripts/research/xinyi-cctv-poc/score_boxes.py`

## ops 自動化與積壓工作

先用 npm run portfolio 讀當前工作樹，再查 delegate-box 的 pulse-status、實際 crontab、當日日誌及該次產物。每日巡檢與 review 只送進 session 不算完成。每週檢查要有當次報告與 _all.json；資料更新推播核對通道接收，雷達核對 PR 或無新增紀錄。上游觀測時間、DB 寫入、S3 歸檔及畫面各自核對。錯誤持續出現時依 subject 和責任 repo 合併追蹤，不要每天另開重複工作。

- ops `ops/delegate-box/README.md`
- ops `ops/delegate-box/crontab.txt`
- mini `.claude/skills/weekly-audit/SKILL.md`
- mini `scripts/audit/weekly/run_all.sh`
- mini `.claude/HARNESS.md`

## team 模型分工與驗收

| 工作 | 主責 | 升級條件 |
|---|---|---|
| 查路徑、找候選、讀有界清單、比對已知欄位 | Luna | 有衝突、版本不明或需跨來源推論，交 Terra |
| 單一模組實作、建立 fixture、比對多份收據、整理誤報 | Terra | 缺證據、資料含義或權限有爭議，交 Astra |
| 研究範圍、跨 repo 設計、資料品質、未知判斷、最後驗收 | Astra | 部署、刪除、外部寫入等依使用者授權 |

可計算的結果直接使用腳本。模型只說明例外，不替工具代填數字。分工依任務風險與結果選擇，沒有分數足以自動授予外部操作權限。新流程先用歷史失敗重播，再在新樣本查是否回歸。

2026-12-16 用 W50、W51、VM 日誌、12-16 台北 07:47 巡檢與 #1321 發版記錄做八題盲審。GPT-5.6 Luna 把 07:47 的告警用來否定 09:07 review 的修復，且把 W50 寫成 W51；GPT-6.1 Terra 和 GPT-6.3 Astra 都保留未確認狀態。關於 08:00 日報是否存在，兩者分別答未知和否，理由同為手上只有前一天日報。結論限此批，未測成本或工程速度。

- mini `scripts/dev/eval/README.md`
- mini `.claude/skills/wrap-up/SKILL.md`
