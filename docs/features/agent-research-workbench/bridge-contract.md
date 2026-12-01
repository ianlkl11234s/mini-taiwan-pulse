# Research bridge Phase B wire contract

Implementation contract for local integration; production acceptance remains separate.

> **2026-10-03 更新**：正式站連線（P1–P3）已上線，端點以本段「正式站連線端點」為準，完整契約（request／response／錯誤碼／timeout 鏈）見 [SPEC-prod-connect-p1-p3.md](../general-analysis/SPEC-prod-connect-p1-p3.md) §2。下方 Phase B 原文保留當時脈絡；其中 `/pairings*`、`/browser/query` 已移除。
All endpoints prefix `/api/research/v1`. JSON only, private no-store, no secrets in URLs.
Browser auth: `Authorization: Bearer <Supabase access token>`, fixed same-origin API.
Agent auth: `Authorization: Research <session credential>`; credential only companion memory.

## 正式站連線端點（2026-10-03，SSOT 為 SPEC §2）

Browser owner API（`Bearer <Supabase access token>`；本機測試身分為 `Bearer test-local`，僅 loopback）：
- POST `/studies`、`/studies/revoke`、`/browser/sync`（單次，recover／暫停用）、`/browser/status`、`/browser/manual`、`/browser/ack`、`/browser/report`、`/browser/pause`：語意同下方 Phase B。
- POST `/browser/wait` `{studyId,tabId,...}`：取代舊 3 s sync 迴圈與 `/browser/query` 迴圈，long-poll 同時回狀態與待處理 query；事件發生時 wake。
- POST `/browser/query-result`：回傳 query 結果（沿用）。
- POST `/browser/network-provider` `{studyId,tabId,operation,args}`（`operation` 為 `route_distance` 或 `walking_isochrone`）：瀏覽器端 `BridgeClient.networkProvider`（`src/research/bridgeClient.ts`）呼叫，回 `{graph,payload}`；回應大小有上限（`MAX_NETWORK_PROVIDER_RESPONSE_BYTES`）。SPEC-prod-connect-p1-p3 §2 尚未收錄此端點，以程式為準。
- POST `/browser/results/meta`、GET `/browser/results/{studyId}/{tabId}/{resultId}`：瀏覽器讀取結果通道的 meta 與檔案（sha256 驗證）。
- POST `/agent-tokens/create` `{label}`、`/agent-tokens/list`、`/agent-tokens/revoke` `{tokenId}`：token 只在 create 回應出現一次；每帳號 active 最多 10 把，30 天到期；revoke 連帶撤銷該 token 建立的 session。

Agent token API（`Authorization: Agent <token>`）：
- POST `/agent/tabs`：列出本帳號活躍分頁（`studyId`、`tabLabel`、`lastSeenMs`、`agent: none|self|other`）。
- POST `/agent/bind` `{studyId,deviceLabel}`：綁定分頁，回 session credential（同形於舊 pairing exchange）；同分頁其他 live session 被撤銷（`displaced`）。

Agent session API（`Authorization: Research <credential>`）：
- POST `/session`、`/disconnect`、`/state`、`/commands`、`/commands/status`（支援 `waitMs`）、`/agent/query`、`/agent/query-status`（支援 `waitMs`）：語意同 Phase B。
- POST `/agent/results/declare`、PUT `/agent/results/{uploadId}`：宣告後串流上傳大結果（落盤＋sha256），再以 `import_warehouse_result` query 讓瀏覽器匯入。上傳路徑 body 上限 24 MiB（nginx 上傳 location 另放行），一般路徑維持 32 KiB。

已移除：`/pairings*`（含 `/pairings/claim`，正式站回 404）、`/dev/pairings*`、`/browser/query`。新增 session 錯誤碼：`SESSION_EXPIRED`、`SESSION_DISPLACED`、`TOKEN_REVOKED`、`TOKEN_EXPIRED`、`TOKEN_LIMIT`、`TOKEN_NOT_FOUND`、`TAB_NOT_ACTIVE` 等，見 SPEC §2.2。

## 兩國並排右圖（G2-3，2026-11-24）

- **讀**：`map_context` 最上層欄位一律是左圖（主地圖）；另加 `compare`：`{mode:"off"}`／`{mode:"slider"}`／`{mode:"countries",scaleLocked,right:{country,camera,bounds,visibleLayerKeys,visibleSummary,resultPresentation}}`（右圖未就緒或手機回 `right.status:"map_not_ready"`）。沒有 `compare`＝舊網頁。
- **寫**：scene／patch 多一個 `right`：`{country?,camera?,framing?,results?}` 或 `null`（關並排）。gateway 淺層合併、整個取代，所以 MCP 每次送完整物件；網頁只在該次 patch 帶 `right` 時處理右圖，`country` 不同於目前右國＝打開並排／換國（右圖重建），拿不到右圖時指令回 error、不會改做在左圖。網頁 manual scene 只在 gateway 已送過 `right` 後才帶回 `right`（舊 gateway 不認得這個 key）。
- 圖層開關與 layerControl 不分側：右國圖層本來就畫在右圖。實作 `src/research/compareBridge.ts`；MCP 端 `src/research/compareSide.ts`；gateway `relay-service.mjs` `validatePatch`。

## 站主限定即時圖層代取 `read_owner_live`（ADR-0028，2026-12-01）

- **請求**（query operation）：`{ layer: "fire119Live"|"pbsRoadEventsLive", sinceMinutes: 60–360, fields: [白名單子集], offset, snapshotId? }`；`offset>0` 必須帶 `snapshotId`。欄位白名單三端相同（gateway `OWNER_LIVE_LAYERS`、網頁 `src/research/ownerLiveRows.ts`、MCP `src/warehouse/ownerLiveRead.ts`），不含 `location_text`、`units`、`hospital`、目的地座標、`status_history`。
- **回應**：`{ layer, sinceMinutes, snapshotId, fields, offset, nextOffset|null, total, truncated, generatedAt, blocks }`；`blocks` 是列（純量陣列，順序同 `fields`）的分組，每組 ≤100 列，整段 ≤256 KiB。第一段（沒帶 `snapshotId`）分頁以站主 session 呼叫 RPC 一次、存 2 分鐘快照；之後各段從快照切。
- **錯誤碼**（分頁回）：`OWNER_ONLY`（lockedKeys 含該層或 RPC 42501）、`OWNER_LIVE_SNAPSHOT_EXPIRED`、`OWNER_LIVE_RPC_MISSING`、`OWNER_LIVE_UPSTREAM`、`OWNER_LIVE_INPUT`。
- gateway 核對該段回答的是待處理請求，MCP 讀走後立即刪除列資料（未領取 60 秒後刪）。舊網頁不認得這個操作時，wait envelope 驗證失敗、通道重試到該查詢逾期（約 30 秒），MCP 回逾時。

## Phase B 原始契約（歷史，部分端點已移除）

Browser owner API:
- POST `/studies` `{tabId}` => `{studyId,tabId}`
- POST `/pairings` `{studyId,tabId}` => `{pairingId,code,expiresAt}`
- POST `/pairings/status` `{pairingId,tabId}` => `{claimed,approved,deviceLabel,phrase,...}`
- POST `/pairings/approve` `{pairingId,tabId,phrase}` => approved
- POST `/browser/sync` `{studyId,tabId}` => StudyState; refreshes 45s heartbeat
- POST `/browser/manual` `{studyId,tabId,expectedRevision,scene}` => StudyState; cancels pending command and increments revision
- POST `/browser/ack` `{studyId,tabId,commandId,expectedRevision}` => StudyState; CAS commit pending scene patch, revision+1, phase applied
- POST `/browser/report` `{studyId,tabId,revision,phase:'ready'|'error'}` => StudyState
- POST `/browser/pause` `{studyId,tabId,paused:boolean}` => StudyState; cancels pending command
- POST `/studies/revoke` `{studyId}` => revoked; invalidates pending claims and active sessions

Unauthenticated, trusted-IP rate-limited pairing API:
- POST `/pairings/claim` `{pairingId,code,deviceLabel}` => `{pairingId,claimSecret,deviceLabel,phrase}`
- POST `/pairings/exchange` `{pairingId,claimSecret}` => `{sessionId,studyId,tabId,credential,capabilities,expiresAt}`
  Before owner confirms, HTTP 409 `{error:{code:'PAIRING_PENDING'}}`; other denial sanitized.
  Pilot pairing ticket contains public pairingId plus eight-character short code; code-only discovery is deferred.

Agent API:
- POST `/session` `{}` => session metadata (never credential)
- POST `/disconnect` `{}` => revoked
- POST `/state` `{}` => StudyState scoped by credential
- POST `/commands` Command => `{commandId,status:'accepted'|'applied'|'ready'|'error'|'conflict',revision}`
- POST `/commands/status` `{commandId}` => same receipt (command must belong to session)

Command = `{protocolVersion:'1',sessionId,studyId,tabId,commandId,expectedRevision,expiresAt,patch}`.
`expiresAt` Unix ms, max now+30s. IDs ASCII safe max128. `patch` strict object with
optional camera and/or resultMode, at least one. camera `{center:[lng,lat],zoom}`
finite lng[-180,180],lat[-85,85],zoom[0,18]. resultMode `'empty'|'synthetic'` only.
No arbitrary GeoJSON, URL, code, HTML or stored artifact reads in this phase.

StudyState = `{studyId,tabId,revision,scene:{camera:{center,zoom},resultMode},
view:{revision,phase:'empty'|'applied'|'ready'|'error'},connected:boolean,paused:boolean,
pendingCommand:Command|null}`. Initial revision0, center[121.525,25.025],zoom12,resultMode empty.
Owner and agent scopes resolved server-side; agent state strips owner identity and
pairing material. A scene command only becomes applied after owner browser ack;
ready follows actual renderer idle report at the same revision. Acceptance is not readiness.

One pending command per study; a hard cap of 32 accepted commands per study. All receipts stay until study TTL; no eviction that could reopen replay. Create a new study when full. Repeated commandId
+ same normalized payload returns its existing receipt; changed payload rejected.
Manual operations cancel pending commands. Browser serial controller suspends command application during gestures and queued manual edits; CAS at ack rejects old commits.
Expired/disconnected/paused/revoked sessions cannot submit new mutations. Browser
reports do not authorize data access. No screenshot, upload or acquisition endpoints.

API errors `{error:{code}}`, HTTP400 validation,401/403 authorization,409 conflict,
410 expiry,413 size,429 throttle,503 upstream unavailable. Clients must never echo
raw upstream errors or request headers. HTTP body cap32KiB; responses bounded.

## 主地圖圖層開關增量（2026-09-11）

scene/patch 可選 `layers: Record<string, boolean>`，最多20鍵，key 為 `[A-Za-z][A-Za-z0-9_]{0,79}` 且不得使用 prototype 特殊鍵。每筆 layers 全組取代上一組 overrides；未列出的原地圖開關保持原狀。主地圖 adapter 驗證 catalog/lock 並呼叫既有 handler，lab 拒絕非空 layers。`pulse_set_layers({layers,expectedRevision})` 是專用入口。主地圖 ready 僅證明開關狀態已讀回，不代表 source/geometry 完成。完整可見圖層 discovery、資料 readiness 另立後續契約，不從此 receipt 推論。

## Browser query relay（2026-09-11）

讀取不走scene mutation。Agent `POST /agent/query {requestId,operation,args,expiresAt}`，browser `POST /browser/query {studyId,tabId}` 取得pending request，回 `/browser/query-result {studyId,tabId,requestId,result}`。result為 `{ok:true,data:object}` 或 `{ok:false,error:CODE}`；Agent `/agent/query-status {requestId}` 回receipt。固定operations為 search_layers/describe_layer/read_layer/map_context/find_places/nearby；無任意URL、SQL或程式碼。MCP等候至多25秒，pending可用pulse_get_query_result繼續讀。

30秒requestTTL、45秒browser heartbeat、一次1pending、每study32次request，最多4筆完成資料、24KiB/depth6/array100邊界。淘汰回expired但保留ID tombstone。配對撤銷／pause不再交付；session/tab隔離。回覆receipt即使complete也不是地圖變更；scene.nearby可設 `{queryId}` 或null。queryId為成功nearby requestId，browser記憶體保存相應衍生資料；show由expectedRevision決定，禁止跨session呈現。

map_context回真正camera、selection、visibleLayerKeys及截斷旗標、loading清單及totalLoading/loadingTruncated，不能把visible當資料已載齊。find_places只搜尋既有camera presets，不是地址geocoder。

### 本機地址解析（2026-09-20）

`pulse_geocode_address` 是既有單一入口，不另增重複 tool。MCP 本機 adapter 優先查 `tw-address-geocoder` 的 L1 TGOS cache、L2 OSM 門牌與 L1.5 同路段內插；命中分別標為 `exact_cache`、`exact_osm`、`interpolated`，輸出為 WGS84 `[longitude, latitude]`。MCP 不把 query 傳給 OpenRouter、外部 geocoder 或 browser bundle，也不回傳本機 path、normalized cache key 或私有上游欄位。未命中或 adapter 不可用時，才退回既有 browser-side camera preset／公開學校／圖書館完整名稱與完整地址比對。

這是 local paired-session capability，不是公開網站地址服務。`no_match`、`unavailable` 與地號需專用 parcel geocoder 的狀態保持不同；內插位置不得宣稱為精確門牌。完整 TGOS cache 不得打包進公開前端，OSM 衍生資料若未來發布須另行完成 ODbL attribution 與發布驗收。
