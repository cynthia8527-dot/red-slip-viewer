# 2026-12-08 測試入口驗證與接續點

需求依據：昨日保存 Sentinel_9bace119bd708191bad3a9f292475049；照片需求 Sentinel_2748010f0de08191951b09b5526137cb；今日開工 Sentinel_134c41a6056c8191b8718e6683c73904 與先核對 Sentinel_84a096ad81948191ae87a8d2412b1260。已直接讀回原訊息，範圍一致。

基線：`cynthia8527-dot/red-slip-viewer` main `df76042b79a0298950c64a1f39d88bf262b821a0`。候選分支 `feat/agent-test-entry-20261208`。變更限 agent/、入口測試、package scripts 和固定離線測試清單；未修改既有網頁、SQL 或 Edge 來源。

## 已確認

- Supabase 管理工具列出 factory-board-test `zfcsuxihpakrsohvcwlr` 為 ACTIVE_HEALTHY，與正式 factory-board `icqdmzndjmxffnlciijs` 分離。
- 測試專案實際列出的部署為 shipments **v10**、product-photos **v4**，verify_jwt 均 true。舊 README 的 v9/v3 敘述不是目前測試部署版本；本次沒有覆蓋部署。
- 無正式寫入、無雲端測試寫入、無 migration、無帳號或權限變更、無 LINE 變更。
- 入口固定測試專案和私有測試桶；所有請求禁止重新導向；登入前拒絕正式設定及服務角色金鑰，實際動作前驗證 Auth 使用者及 profile。
- 本機 SQL/Edge 整合覆蓋廠商防重、商品及初始價格原子新增、改價留歷史與保留條件、貨件成功回應遺失重送、Storage 成功回應遺失、照片關聯成功回應遺失、商品照關聯、分頁、staff 限讀、舊版本資料修改拒絕、出貨價格模糊及不支援單位拒絕、進度修改及出貨金額快照。
- 真實原看板 HTML 在 Chromium 143 中以員工模式讀同一份本機 SQL 資料：一筆貨件、一張貨件照；DOM 確認圖片實際載入 naturalWidth=1。Auth/Storage/HTTP 為明確的離線替身；不可宣稱雲端測試或真正員工帳號登入已通過。

## 測試

2026-12-08 約 03:15 UTC，最後候選來源的相關回歸 **53 Passed / 0 Failed / 0 Skipped**（含入口 12 項計數及既有相關測試；不是全套 npm test 或 CI 結果）。命令：

```sh
TEST_BROWSER_PATH=/tmp/chromium node --test --test-concurrency=1 --test-reporter=tap tests/agent-entry.test.mjs tests/edge-function.test.mjs tests/product-photo-edge.test.mjs tests/product-photo-pending.test.mjs tests/shipment-photo-pending.test.mjs tests/config.test.mjs tests/pricing.test.mjs
```

本機 node 24.22.3；既有 pnpm lockfile 安裝未變。系統 Chromium 是缺失的 symlink，Playwright 預設下載回 403，已在被忽略的 tests/tmp/browser-tool 安裝固定版本 @sparticuz/chromium 143.0.4 取得 /tmp/chromium；未更動專案依賴。截圖生成於被忽略的 tests/tmp/agent-entry-original-board.png，是本機證據，未承諾跨環境可讀。

## 雲端仍未驗證／阻礙

- 對測試專案的兩次唯讀 SQL（test_guard／圖片桶）都回 `Connection terminated due to connection timeout`。管理查詢仍正常，不能因此假定資料庫內容或隔離標記已核實。
- 本環境沒有既有 `tests/cloud/credentials.local.json`；歷史文件說明該帳號密碼由原 Windows 使用者 DPAPI 保護，未複製、重設或繞過。
- 因此沒有以真實 Auth/REST/Storage/Edge 完成約定的一筆進貨＋一張照片，不能標示全部完成，也沒有以真正員工帳號驗證即時同步或執行整套原 npm test。

下一步：在既有安全測試憑證可用的電腦取同一候選版本，先用 agent/examples/read-shipments.json 驗證登入與讀取，核對測試桶／標記，再依 README 執行合成進貨與照片並用原看板確認。若前次寫入結果不確定，先按 request_id／精確路徑查回，重跑同一 operation，不另建 UUID。正式上線仍未授權於本階段。

接續技能：handoff-cloud；Supabase 任務使用 supabase 技能。原環境 ID：ccarenv_b64_Y2NhcmVudl82YWNlMzIzYjExZjA4MTkxOWM1N2M4NTkwNmI0ZDlkZg。本機專案 /workspace/scratch/4e27dab0a341/factory-agent-entry-20261208；程式持久版本以候選分支提交為準。
