# Format/size supplement and hosted readiness (2026-12-09)

[Focused real-platform receipt](evidence/readiness-image-formats-20261209.json) passed JPEG/WebP for both photo kinds, valid PNG at 10MiB-1 and 10MiB, and client/server rejection at 10MiB+1. All new uploads replayed to one object, privately downloaded with matching SHA and decoded at 640x480. Disposable cleanup was zero. This round did not rerun the preceding 174-case/full-rebuild suite.

[Separate hosted TEST/main/current-PC plan](scoped/hosted-test/PLAN.md) records actual metadata and the precise remaining approvals. Neither remote project has a dedicated nonemployee Auth identity or the new scoped schema. The prepared TEST-only SQL has strict project/bucket guards and has been tested only in a disposable platform. It has not been applied to hosted TEST; main remains unchanged. Original-PC dedicated login/write/revoke is therefore still unverified, not replaced by a CI identity or the prior disabled guard.

---

# Dedicated writable candidate implemented; production remains disabled (2026-12-09)

The independently revocable server permissions, atomic updates, private request ledger and both photo paths are implemented in [scoped/access.sql](scoped/access.sql). This supersedes the older statement below that scoped server enforcement is only planned. No production or hosted TEST migration/enrollment was performed.

The exact server source fe071335 passed [full disposable Supabase CI](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48199190477) in all four modes and [offline CI](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/48199190523). Real dedicated Auth had no employee profile. Same-version concurrent edits produced one winner. Failed product+price, price-period replacement and shipment+group mutations rolled back. Old prices remained readable. Both types of 640x480 synthetic PNG uploaded, replayed once and downloaded with the same hash. Revocation between upload and association denied the write and removed the unlinked stage. Existing employee APIs could not resurrect retired scoped paths. Final disposable data/accounts/sessions/objects were zero.

[Actual CI receipts](evidence/scoped-write-platform-20261209.json), [synthetic image](evidence/scoped-normal-640x480.png), and [exact caller, permission and rollback instructions](scoped/README.md). Hosted TEST dedicated-account invocation and production login/read/write are still unverified. The existing original TEST receipt below is retained, not rerun. Production invoker is prepared with disabled activation, not installed/enabled for daily writes.

Minimum later authorization: exact reviewed SQL fingerprint, exact dedicated Auth UUID, explicit selected action scopes and an approval reference; then enable only that grant and its actor-bound local activation. No employee role/helper policy rewrite, Edge/site deployment or sample real business mutation is included. No account password/credential transfer is required. Keep the audit/retirement rows on rollback; Storage cleanup failures are reported pending and never described as atomic rollback.

---

# Live TEST acceptance completed on 2026-12-09

The company computer DESKTOP-TA98K94 is connected again. The earlier offline checkpoint below is historical. The fixed TEST entry and the unchanged employee pages have now been exercised against real isolated Auth, REST, Edge and private Storage. This is live TEST acceptance, separate from offline CI and separate from production activation.

| Capability | Live result | Evidence |
|---|---|---|
| Vendor update | Existing synthetic vendor note changed through the fixed entry, visible in original vendors detail, then restored | vendor-modified-20261209.png |
| Price replacement | 70/kg effective 12/8 preserved; 71/kg effective 12/9 shown in original calculator history; exact replay returned the same new row | price-history-20261209.png |
| Shipment update and outgoing | Same retained shipment changed to progress and shipped; original board showed both; shipped snapshot was 3 kg x 71 = 213; original status/note restored and snapshots cleared | shipment-progress-20261209.png; shipment-shipped-20261209.png |
| Product photo | Fixed request uploaded and linked once; same-request replay, private download and original calculator image all matched SHA256 | product-photo-20261209.png |
| Existing intake and shipment photo | Reused the already accepted fixture; no new intake or shipment photo created | final count check: 1 shipment, 1 shipment photo link, 1 product object |

Receipt: [write-acceptance-live-20261209.json](evidence/write-acceptance-live-20261209.json). All five screenshots are cropped to synthetic fixture details. Browser network counters: production requests 0, blocked unexpected requests 0. Test price history and product image are intentionally retained for review; vendor note and shipment were restored.

Production writes are still disabled. The TEST identity is the existing authorized test identity, not proof of a dedicated production writer. Dedicated production Auth setup and server-enforced action scopes remain pending; do not use an admin or service key for daily access. Production business rows and staff pages were not changed. The image is the retained synthetic 1x1 PNG, not broad image-format acceptance.

See [acceptance/README.md](acceptance/README.md) for the fixed entry, exact local receipts and rerun behavior. The sections below retain the earlier plan and production permission requirements.

---

# 直接讀寫是目標；唯讀只是第一道驗收

最新方向：麻啾不開原網頁也能登記／修改廠商、商品／價格、進出貨與上傳商品照／貨件照；員工沿用同一原網頁。本人授權把寫入能力做出來，但沒有指定可改任何真實業務資料，所以所有寫入驗收只在 factory-board-test。正式讀取接通與隔離寫入補驗分開推進；正式寫入尚未開啟，唯讀不是結案。

## 可直接接續的既有證據

| 項目 | 已完成 | 尚缺真實測試站驗收 |
|---|---|---|
| 廠商／商品／初始價 | 原安全帳號真 Auth 經固定入口建立同一組合成紀錄 | 廠商修改後在原廠商頁核對 |
| 價格日期／單位／歷史 | 原測試價 70/kg，生效 2026-12-08；離線改價 RPC 已驗日期與舊價保留 | 同一測試品改價後原商品頁歷史可見，重送不重複 |
| 進貨／貨件照 | 真實一筆進貨、一張貨件照、原 board 實際顯示與載圖；同 key 重送各仍一筆 | 不重做這兩項 |
| 貨件修改 | 工程與主對話均真實寫入備註、回讀、還原，原照片 replay 成功 | 既有同一筆貨件的進度及出貨狀態／原金額快照，在 board 核對 |
| 商品照 | shared client／原 SQL/Edge 離線已驗；測試 deployed product-photos v4 支援首次掛圖及同路徑 replay | 真上傳、私有下載、原 calculator 商品頁可見、Storage 仍一個物件 |
| 正式讀取 | 已核准並加入專用 SELECT 權限，原員工政策與 Edge 不變 | 專用 Auth 未建立、實際讀取未完成，詳 readonly/STATUS.md |

## 目前原機狀態及安全邊界

本輪原公司安全環境 attach strict_match=true 明確回 unavailable/offline。沒有發新 Chrome 卡、沒有登入或重送任何照片。原 DPAPI 測試登入只留原 Windows 使用者，不能搬到雲端替跑。主對話應用自己的等待機制稍後重查環境清單，恢復 online 後續交同一任務；先查目的端是否已有結果，再接續。

原環境：ccarenv_b64_Y2NhcmVudl82YWJjNzI1OTQ5Nzg4MTkxOWQ4ZDM5ZGQwY2YyOGJkZA。
候選：C:\Users\SYNNEX\.codex\.chatgpt-projects\g-p-6aab363e46748191a0bcf865f26b7580\red-slip-viewer-agent-test-20261208。
原帳號／認證路徑沿 invoke-test.ps1 預設，不複製、不讀回。確認 whoami 是原 SYNNEX；沙箱使用者不能以 USERNAME 變數冒充。只用已授權的原使用者執行通道。

原機上線後如平台確實要求 Chrome 控制，就由平台正常發新卡；不重用過期卡、不代按、不繞過。先前負向 SQL 卡不重送，私人技能不重裝。

## 第一個補驗：既有同一商品的照片

已保存不含認證的固定操作 agent/examples/product-photo-test.json，request ID 16fa5f2a-f72e-49f4-acda-8c2faa85f58b。只允許商品 b8785b5d-92a8-4d0d-8cae-fa8002e65007 / AGENTITEM_824367dc。確認商品仍無照片或已是該操作的相同路徑；如變成另一張圖就停，不覆蓋、不刪除。

在原使用者、候選目錄執行：

```powershell
node agent/probe-product-photo-test.mjs
```

它沿同一 invoke-test.ps1 入口讀取、掛圖、同一 operation 重送、回讀商品並下載已關聯私有物件核對 SHA。只使用同一張既存 1×1 合成測試 PNG；這不是所有實際照片格式的驗收。收據留 tests/tmp/product-photo-test-20261208/receipt.json。中斷後核對該收據、同 product ID、同 request ID／路徑，不產生新 UUID。

腳本不會把 API 成功當商品頁成功，刻意保留 original_product_page_verified=false：

1. 原 calculator/index.html 不改內容，沿先前看板驗收方式接測試 config、真 Supabase SDK/Auth/API/Storage，禁止 mock 紀錄或圖片。
2. 選精確廠商 AGENTTEST_824367dc，打開 AGENTITEM_824367dc 的商品詳情。核對 #dName、價格日期／單位，並確認 #detailPhoto img 已載入、naturalWidth>0；圖片位元組指紋須與固定 PNG 相同。保存遮蔽登入資訊的證據。
3. 管理工具只用 SELECT 計數：該 product reference 等於固定路徑、該測試 bucket 下該 product prefix 僅一個 Storage object。原貨件照片仍一張。這是計數查回，不用管理 SQL 替代入口寫圖。
4. 只有 API、重送、私有物件、原商品頁與計數皆成立才報商品照真實驗收完成。

## 其餘寫入補驗：只動同組保留合成資料

固定 vendor d31a0dc7-d0f5-47de-97ed-5960b65702d4、product b8785b5d-92a8-4d0d-8cae-fa8002e65007、shipment f620e2cc-2991-4d54-a32e-00aed66c547a；不新建另一筆進貨或貨件照片。

- 廠商：先經固定入口 read，保存原 note 及精確 updated_at；vendor.update 加測試標記，原 vendors 頁核對同 UUID，再以新 updated_at 還原原 note。未知結果先查回，不換 ID 重寫。
- 價格：目前原價 ID 60e6d80f-41dd-4934-ae23-6292afffcdb7、70/kg、effective_date 2026-12-08、end_date null。執行前必須重查。用 price.replace 與保存操作改成另一個合成測試價、生效日嚴格晚於舊價（例如 2026-12-09），保留舊價、單位、最低計價及歷史。原 calculator 詳情要可見兩段日期，重送只一個新版本；不刪測試歷史來假裝還原，也不重算舊貨件。
- 進出貨：同一筆先讀版本，按 shipment.update 驗進度及出貨；原 board 核對同 UUID、狀態及執行當日有效的價格／單位／金額快照，不硬編單價。改價若是未來日，不能提前拿來計價。保存原值與每個回條，最後依新版本還原原狀態／note；過程未知先查同一筆，不建新進貨。
- 所有操作先保存 UTF-8 JSON，走固定入口；不把使用者文字拼成 shell。每筆更新要求 exact updated_at，保存舊值與回讀結果。原網頁核對與離線模擬分開報。

## 主對話如何實際呼叫

測試讀寫目前走原使用者固定入口，不需要開網頁才能寫：

```powershell
pwsh -NoProfile -File '.\agent\invoke-test.ps1' -OperationFile '已保存的 operation JSON 完整路徑'
```

只對 TEST project；格式見 agent/README.md。employee 網頁只用於此次驗收及員工原使用方式。正式 readonly/invoke.ps1 仍拒絕所有 mutation；不得修改 TEST_CLOUD 目標成正式，也不得把 createMainEntry 的 activation 開關當成 server 寫入權限。

## 正式寫入啟用所需的精確權限（目前不套用）

正式要開放的是 vendor.create/update、product.create/update、price.create/replace、shipment.create/update、商品／貨件 photo.upload 及必要的關聯讀取；不含永久刪除、紅單移除、掃描、LINE、帳號管理、備份管理或任意 SQL。先以真實隔離驗收結果呈現可用動作及限制，再按既有正式授權流程核准精確 user UUID、動作與啟用／撤銷。

既有 catalog RLS／價格 RPC／商品照 Edge 要 admin；staff 可寫貨件但仍不含 catalog，不能只給 staff 或把本機 action 清單當完整權限，也不借 admin／服務金鑰作日常身分。原專用讀取身分無 employee profile，且 guard 阻止直接升 staff/admin；不要拆掉 guard 強行升權。

需要先在隔離環境準備同一身分的 server 動作權限：私有預設關閉的動作授權、相對應 RLS／原 RPC 的精確 scope gate，以及原 shipments／product-photos Edge 的非 admin 專用身分路徑。只沿原端點與原業務實作，保留員工現行規則，不新增公開服務；每個新授權須有真正的拒絕其他動作證據。這些正式寫入權限目前未加入。

shipment.update 現在的版本比對在 client preflight，與 Edge PATCH 之間仍有競速；正式啟用此動作前需把新入口的 expected_updated_at 條件落在同一筆 DB 更新／群組交易，保留舊員工呼叫相容。price.create 的重疊 preflight 也不是資料庫排他保障；不能宣稱現況涵蓋所有並發。僅修新入口必要保護，不翻修舊功能或清理正式既有資料。

正式啟用時先完成已獲批准的專用讀取接通，再依批准範圍開寫入；本人未指定真實紀錄時不送任何正式試寫。回退只關精確專用動作授權、關本機入口及撤銷專用 sessions；資料未知結果查回原 ID／路徑，不整庫回復、不重播全部、不批次刪照片。
