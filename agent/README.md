# 麻啾直接讀寫入口：獨立測試階段

接續 2026-12-07 保存、12-08 核對後的需求：在既有後台讀寫廠商、價格、進出貨、商品照及貨件照，員工仍使用原網頁及相同資料。本階段只允許 `factory-board-test` (`zfcsuxihpakrsohvcwlr`)，不連正式專案。

這是可由麻啾在專案電腦直接呼叫的 Node 入口；尚未建立 ChatGPT 外掛，也沒有部署新公開服務、修改正式網站或資料庫。它沿用現有 Auth/RLS、原子商品 RPC、改價 RPC、`shipments` 與 `product-photos` Edge Functions。

## 執行

需要 Node 22.13+。登入沿用被 git 忽略的 `tests/cloud/credentials.local.json`，與既有雲端測試相同；原 Windows 使用者可透過 DPAPI 解密既存密碼。此入口不建立帳號、不重設密碼。

也接受由安全環境注入的 `TEST_CLOUD_PROJECT_ID`、`TEST_CLOUD_PUBLISHABLE_KEY` 及 `TEST_CLOUD_EMAIL` / `TEST_CLOUD_PASSWORD`，或 `TEST_CLOUD_ACCESS_TOKEN`。專案 ID 必須是上述測試專案；拒絕服務角色金鑰和其他專案的使用者 token。每次執行先由 Auth 驗證使用者並查啟用中的 profile，讀取可使用 staff，這個入口的修改限 admin；請求仍受既有 RLS 或 Edge 權限限制。自行登入的工作階段結束時會登出，外部傳入的 token 由原持有人管理。

```sh
npm run agent:test -- agent/examples/read-shipments.json
```

一次傳入一份 JSON operation。成功以 JSON 輸出紀錄 ID、回讀資料及重送狀態；錯誤退出碼為 1。寫入前會將 operation 存於本機被忽略的 `tests/tmp/agent-operations/`。同一 request_id 不可改內容；失去回應時重跑同一份檔案。這份本機待辦不是跨電腦備份。

## 操作

| action | 必要參數 | 行為 |
|---|---|---|
| `read` | `entity`，可選 `id` 或 `limit`/`cursor` | 僅 vendors、products、vendor_prices、shipments、shipment_photos；價格含歷史。每頁 1–200 筆，依 next_cursor 續讀 |
| `vendor.create` | `request_id` UUID、`data.short_name` | request_id 同時作為廠商 ID；相同內容重送讀回原列，異內容拒絕 |
| `vendor.update` | `id`、`expected_updated_at`、`data` | 沿用廠商欄位白名單，以更新時間做條件修改 |
| `product.create` | `request_id`、`data.name`/`vendor_id`/`unit_price`/`effective_date` | 沿用原子商品＋初始價格的防重 RPC；可傳 material、standard_process、process_notes、minimum_charge、unit、vendor_process、price_note |
| `product.update` | `id`、`expected_updated_at`、`data` | 僅 name、material、standard_process、process_notes、is_active |
| `price.create` | `request_id`、`data.vendor_id`/`product_id`/`unit_price`/`effective_date` | 穩定 ID 新增；廠商名稱由 ID 回讀，既有價格期間重疊時拒絕並要求改走 price.replace |
| `price.replace` | 價格 `id`、`expected_updated_at`、`data.unit_price`/`effective_date` | 呼叫 replace_vendor_price，保留舊價及期間；未指定的最低收費、單位、製程、備註沿用原值。失去成功回應後核對舊期間與唯一吻合的新列，不另插一筆 |
| `shipment.create` | `request_id`、`data.vendor_id`/`product_id` | 原 Edge 建立貨件＋群組，重送沿用 Idempotency-Key；其餘欄位與看板相同 |
| `shipment.update` | `id`、`expected_updated_at`、`data` | 先查目前資料，再走原 Edge PATCH。變更 vendor_id/product_id 時回讀名稱 |
| `photo.upload` | `kind` (`product`/`shipment`)、目標 `id`、`request_id`、`image_base64`、`content_type` | 固定測試私有桶；路徑包含目標 ID、request_id、內容 SHA-256。支援 PNG/JPEG/WebP、至多 10 MiB；不覆寫物件，重送核對內容後補原關聯 |

`photo.upload` 商品照另須 `previous_storage_path`，無舊圖時明確填 `null`。原照已改變時拒絕覆蓋。上傳和資料關聯分兩步；中斷時同一 operation 會檢查原物件並續接，結果不確定時不換 request_id。兩類照片均由原 Edge 建關聯，貨件照不直接 insert。

數字使用 JSON number；日期使用 `YYYY-MM-DD`，不可省略價格生效日。ID 與 `expected_updated_at` 先從 read 結果取得。改價範例：

```json
{
  "action": "price.replace",
  "id": "從 read 取得的價格 UUID",
  "expected_updated_at": "從 read 取得的 updated_at",
  "data": { "unit_price": 70, "effective_date": "2026-12-09" }
}
```

## 邊界與驗收

新入口對出貨額外要求：選定 vendor/product ID 必須有且僅有一筆當日生效價格，單位須為現有 Edge 可計算的公斤類單位，重量須為非負數字。已出貨紀錄的廠商、商品、重量變動拒絕由此入口直接寫入，避免既有金額快照風險。未翻修既有計價程式。

`shipment.update` 的更新時間檢查是送往既有 Edge 前的檢查，與該 PATCH 之間仍有競速時間窗，不能視為資料庫原子比較更新。廠商／商品一般修改以 REST 條件更新，舊時間不符會拒絕。價格重送核對同樣不取代資料庫級 operation ledger；本階段不保證各流程在多操作者交錯下的完整序列化。

離線驗證：`npm run test:agent-entry`；可用 `TEST_BROWSER_PATH` 指定 Chromium。這個測試把新入口接到真實候選 SQL 與原 Edge handler，以 Auth/Storage/HTTP 測試替身隔離；再打開未修改的 `board/index.html`，確認員工模式看到該貨件和一張可載入的關聯圖片。它不是雲端登入驗收。

2026-12-08 已在原安全 Windows 環境完成真實測試專案的一筆進貨與一張合成照片，並用原看板接真實 Auth／API／Storage 確認同一 ID 與圖片載入；沒有發布正式網站。回條與遮蔽帳號的畫面、仍未覆蓋的項目見 [VALIDATION.md](VALIDATION.md)。本輪合成資料暫留於獨立測試庫供核對。

原安全 Windows 電腦可用 `pwsh -NoProfile -File agent/invoke-test.ps1 -OperationFile <operation.json>`；它驗證 entry.manifest.json，直接引用同層原專案的加密測試認證，不搬檔案。也可用 TEST_CLOUD_CREDENTIAL_FILE 指定原認證檔路徑；檔案的 projectId 必須自行符合測試專案，不能被環境變數覆蓋。

[麻啾主對話驗收](MAIN_CALLER_ACCEPTANCE.md) 與 [正式啟用／回退準備](PRODUCTION_RUNBOOK.md) 分開記錄。正式建構器只有預設關閉的草稿與離線測試，現有命令仍僅測試模式。


專用帳號正式唯讀已核准，接通尚未完成；入口仍預設關閉。真正的伺服器 SELECT-only 權限、一次原機安全登入及驗收／回退步驟見 [readonly/README.md](readonly/README.md)。它沿用此業務實作，沒有新增公開服務或重裝被拒的私人技能。


本人已重申最終目標是麻啾直接讀寫廠商、價格、進出貨與照片，唯讀只是第一道驗收；同一測試入口補驗及正式動作範圍見 [WRITE_ACCEPTANCE.md](WRITE_ACCEPTANCE.md)。原公司機離線時保留待辦，不搬測試登入到雲端，不把離線模擬說成真實站驗收。
