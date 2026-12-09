# 2026-12-08 測試入口驗證與接續點

需求已和原訊息核對：昨日保存 Sentinel_9bace119bd708191bad3a9f292475049、照片需求 Sentinel_2748010f0de08191951b09b5526137cb；今日開工 Sentinel_134c41a6056c8191b8718e6683c73904 與先核對 Sentinel_84a096ad81948191ae87a8d2412b1260。

基線 main：df76042b79a0298950c64a1f39d88bf262b821a0。候選分支 feat/agent-test-entry-20261208，草稿 PR #10。直接入口的真實驗收來源是 c84b46788234a8d8acec53f4c858a88cc905cfe3；之後只加登入錯誤診斷、既有測試的明確等待與驗證證據，未修改網頁、SQL 或 Edge 來源。

## 真實測試專案驗收：已通過

2026-12-08 03:32–03:35 UTC，在原 Windows 電腦以既有 DPAPI 保護的測試帳號原地登入；未回傳、複製或搬移密碼、金鑰、token 或認證檔。管理端單一查詢確認 test_guard 對應一筆預期識別、只有 factory-photos-test 私有桶、正式桶數為零。

- 專案：factory-board-test / zfcsuxihpakrsohvcwlr。
- 透過新入口建立一個合成廠商、商品／初始價格及一筆進貨，重送同一 request ID 回到同一貨件。
- 真實 Storage 上傳一張 1×1 合成 PNG，再由原 shipments Edge 建立關聯；同一路徑重送回原關聯。
- 管理端回查同一請求貨件數 = 1、照片關聯數 = 1、物件數 = 1。
- 用未修改的 board/index.html、原 SDK、真實 Auth / REST / Edge / Storage，在本機測試設定下開啟原看板，搜尋本輪合成廠商，找到同一貨件 ID。編輯視窗有一張照片，DOM 確認完整載入且 naturalWidth = 1。
- 這是原看板接真實測試後台；不是 mock，也不是發布新的測試網站。瀏覽器只允許本機、測試 Supabase 與原 SDK 網域，正式站請求為零；瀏覽器及本輪登入工作階段已關閉／登出。
- 使用的是原管理測試帳號。沒有另外用真正員工帳號登入；商品照實測、所有管理操作的雲端覆蓋、併發交錯及正式部署不在本輪通過宣稱內。

貨件 ID：f620e2cc-2991-4d54-a32e-00aed66c547a；run ID：824367dc-0747-4fff-9812-7c79056e95e1。完整無認證回條：[cloud-acceptance-20261208.json](evidence/cloud-acceptance-20261208.json)。[原看板畫面](evidence/cloud-board-20261208.png) 已遮蔽登入帳號；最小合成 PNG 本身是白色，因此圖片載入另以 DOM 與 Storage／關聯回查佐證。

本輪合成資料暫留於獨立測試庫供核對，精確 ID 在回條；如清理，只處理該回條所列本輪紀錄及圖片路徑，不清理其他測試或正式資料。若恢復中斷作業，先查回同一 ID，不要重新產生 request ID。

## 已解決的環境卡點

初始管理 SQL 逾時已恢復；測試專案目前為 Postgres 17.11.0.003。原安全環境是 DESKTOP-TA98K94（C:\Users\SYNNEX）；認證檔仍留在原 red-slip-viewer 專案。新候選副本是同層 red-slip-viewer-agent-test-20261208，原專案工作檔未修改。

Auth 起初回 HTTP 526，未登入、未造成資料寫入；有限次唯讀健康檢查於 03:31:32 UTC 恢復 HTTP 200 後才續做。管理端隔離檢查已完成；一般帳號列桶中繼資料回空，因此使用該帳號既有允許的測試桶物件讀取權限做額外前檢，沒有擴權。入口現在對非 JSON 的登入回應明確回報 HTTP 狀態，避免 JSON parser 錯誤掩蓋服務問題。

## 離線與 CI

既有雲端電腦上，以下相關命令在入口來源 c84b467 對應內容為 53 Passed / 0 Failed / 0 Skipped；它是本機隔離結果，與上述真實驗收分開計數：

```sh
TEST_BROWSER_PATH=/tmp/chromium node --test --test-concurrency=1 --test-reporter=tap tests/agent-entry.test.mjs tests/edge-function.test.mjs tests/product-photo-edge.test.mjs tests/product-photo-pending.test.mjs tests/shipment-photo-pending.test.mjs tests/config.test.mjs tests/pricing.test.mjs
```

該測試使用真實候選 SQL、原 Edge handler 與原看板 HTML，但 Auth / Storage / HTTP 是明確測試替身。本機 Chromium 143 由被忽略的隔離工具目錄提供，未更動專案依賴。

c84b467 的 Full Supabase rebuild CI 已成功。Offline regression tests CI 為 163 Passed / 1 Failed / 0 Skipped：失敗在既有 vendor-visibility 測試於儲存請求結果尚未記錄時讀 writes[1].body。單項原測試在原 Windows Chrome 連跑 12 次通過，未重現固定失敗；候選只加強等待真正 POST 回應與表單清空，不改斷言或網頁。修改後單項亦通過。Windows 整份該測試檔為 18 Passed / 1 Failed / 0 Skipped，失敗僅因原電腦未安裝 xlsx，不是該儲存情境；不更動原專案依賴。最後候選的完整 CI 結果以 PR checks 為準，不能把上述 focused 綠燈當成全套通過。

## 接續範圍

本階段約定的一筆真實進貨、一張照片與原看板確認已完成。正式 main、正式資料、正式網頁、帳號權限與 LINE 都未變動；未 merge、未部署正式後台，也未建立 ChatGPT 外掛。

原安全環境 ID：ccarenv_b64_Y2NhcmVudl82YWJjNzI1OTQ5Nzg4MTkxOWQ4ZDM5ZGQwY2YyOGJkZA。
雲端開發環境 ID：ccarenv_b64_Y2NhcmVudl82YWNlMzIzYjExZjA4MTkxOWM1N2M4NTkwNmI0ZDlkZg。
建議技能：handoff-cloud、supabase。CI 問題使用 diagnosing-bugs；不用再找或搬移原憑證。


## 2026-12-08 正式使用準備（未啟用）

新增原機認證路徑引用、固定指紋命令及輸入欄位白名單；不搬認證或建立公開入口。正式建構器與 action 範圍／帳號綁定只有預設關閉的草稿，未執行正式登入或業務 API。原正式函式與既有來源相同，唯讀快照及指紋存於 release-reference/20261208/。

完整離線回歸 169 Passed / 0 Failed / 0 Skipped；正式綁定的測試全部攔截，主正式資料連線為零。最後入口邊界測試另以 tests/agent-entry.test.mjs 執行 17 項通過。原機固定命令、私人技能與麻啾主對話呼叫是不同驗收層級，結果以 PR 說明與 MAIN_CALLER_ACCEPTANCE.md 為準；不得只憑 caller 標籤標示主對話通過。

正式啟用及回退成品見 PRODUCTION_RUNBOOK.md。現在仍僅允許已授權測試；正式帳號、逐項操作範圍、執行主機及正式啟用須由本人決定。

## 呼叫入口準備（2026-12-08 04:19 UTC checkpoint）

業務來源固定在 555c99be9c33466c06eb10eaf5a0c3daa0d5fbb0。該版 Offline regression tests（47984903069）與 Full Supabase rebuild（47984903061）均 success；完整離線回歸 169 項通過。後續只更動文件及下列去認證證據，最後 PR checks 另核對。

- 工程固定命令真實寫入、還原備註及原照片 replay 成功，證據 caller-engineering-smoke-20261208.json。
- 獨立任務以固定命令讀取同貨件及照片成功，證據 caller-independent-read-20261208.json；這不等於主對話呼叫。沙箱實際使用者不能解密原使用者 DPAPI，使用經核准的原使用者執行通道及外層 UTF-8 後成功；未搬移認證或寫入資料。
- 管理端僅對保留測試 fixture 查計數，仍 1 筆貨件、1 張照片關聯、1 個原物件，原備註已還原。
- 私人 factory-records 技能保存被平台安全檢查拒絕，未給具體理由；已停止該安裝並確認遠端無新增該技能，不能報已安裝。既有專案入口本身仍可用。

下一步由麻啾主對話讀 MAIN_CALLER_ACCEPTANCE.md，以唯一 nonce 觸發同一 probe 命令、回傳實際工具與回條證據，再查回 fixture 計數。這不需要夏萊找資料或貼認證。主對話通道驗證仍 pending；正式綁定、登入器、資料及部署均未啟用。私人技能安裝拒絕是獨立待處理項，不能繞過。正式身分、首批權限、主機與正式啟用留待本人決定，具體順序及回退見 PRODUCTION_RUNBOOK.md。

建議接續技能：handoff-cloud、supabase；必要時 diagnosing-bugs。保留草稿 PR #10，不合併。

## 專用正式唯讀 checkpoint（2026-12-08 04:59 UTC）

本人核准訊息 Sentinel_2eb07ccbef94819180e54b3c8e51eedd 已讀回；主對話提供已通過的唯一測試 nonce majiu-main-1796703780733-557655。正式角色只有 admin/staff，staff 仍可寫貨件及照片，且沒有專用身份。因此未借用既有帳號、未給服務金鑰。

新增同一 client 的 dedicated-readonly 模式、原機 DPAPI session/固定命令、關閉的 activation 範例，以及 private SELECT 授權／profile 隔離 guard／回退包。它們尚未在正式套用或登入。完整離線172通過，focused20通過；正式連線0。測試庫已成功安裝空的權限架構，沒有啟用身分；security前後同一既有告警、無新增。本機驗證與雲端真Auth仍分開。

雲端交易權限probe觸發Supabase destructive SQL確認卡後中止，未重送。回查臨時Auth0、授權列0、原貨件1/照片1/備註已還原；因此雲端負向權限驗收未完成。正式新表不存在、唯讀policies0、專用Auth候選0、原admin不變。工具中斷不是可以重送未知寫入的理由。

下一步先完成專用Auth使用者建立和原機安全登入；Supabase連接器沒有Auth新增操作，若Dashboard已登入可用原授權處理，若需本人登入才交接那一步。全部必要檔案與逐項接通驗收見 readonly/README.md；不把staff當唯讀、不重裝私人技能、不動正式業務資料。回退以精確UUID關閉private enabled及撤銷專用sessions，原員工不受影響。

主對話後續澄清：SQL確認卡必須停止；只讀批准不涵蓋新增正式權限結構。已停止且不重送，當前不建立正式帳號、不套用正式access.sql。最窄提案為1 private表、2 private函式、2身分guard trigger、6 SELECT政策；附在profiles的guard僅作用於新授權列UUID，原員工權限經本機驗證未改。完整SQL卡記錄在readonly/blocked-cloud-probe.md。只有該結構獲確認後才接續帳號與安全登入。

## 已核准並加入正式唯讀結構（2026-12-08 05:31 UTC）

依本人新批准 Sentinel_41c4e221008c8191b4924aa6f8cfac51，正式已成功套用 6dd9893 的 add_dedicated_factory_readonly_access。前後原政策、員工身分、原授權函式指紋及全部 Edge 版本相同；新增只有六條 SELECT policies，私有表對 authenticated 不可讀寫。授權列／enabled=0，專用 Auth 尚未建立，未讀寫正式業務。來源 6dd9893 的兩組 CI 均已成功（offline 重跑通過原網頁回應逾時）。Chrome 原機 app 操作確認逾時，未取得 UI 控制、未進管理頁、未輸入認證。精確接續一步與所有證據見 readonly/STATUS.md、evidence/production-readonly-structure-20261208.json。不得重送舊 SQL 卡、不重裝私人技能、不可把結構成功當正式接通成功。

## 接續直接寫入目標（原機離線）

最新委派要求唯讀不是結案：不開原網頁可直接修改廠商、價格、進出貨並上傳照片；正式業務不作測試。本輪原公司環境 attach strict_match 回 offline，後續清單仍 offline，沒有發 Chrome 卡或登入。test 只讀核對保留商品 reference_photo_path=null、商品物件0、原貨件照1、原備註完整；deployed product-photos v4 已有首次掛圖／同路徑 replay，不需為這個補驗部署。

新增固定商品照 operation、同一入口的可續跑探針及 WRITE_ACCEPTANCE.md，未執行上傳；探針 node --check 通過，雲端非 Windows 執行在入口前拒絕，沒有要求送出。原 1×1 PNG SHA 不變。尚缺原機真 Auth 上傳／原 calculator 商品頁／物件計數，及同組合成資料的廠商修改、改價歷史、出貨快照真站核對。已通過的進貨與貨件照片不重做；私人技能與舊 SQL 卡不重試。正式寫入仍預設關閉，所需精確動作與 server scope gate 差異見 WRITE_ACCEPTANCE.md。


## Live isolated acceptance: 2026-12-09

Original company computer strict-matched and source 0e517900d133ddc998f5abb626d3677dd9ffa861 synchronized. Both existing GitHub checks passed (Full Supabase rebuild 48048257672; Offline regression 48048257775). No business-source changes were needed for the live acceptance.

Fixed-entry live writes and original-page checks passed for vendor note (restored), price replacement/history/replay, progress and shipped states (same shipment, restored), and product photo upload/replay/private download/original image. Shipment snapshot was 71/kg x 3 kg = 213. Counts remained one shipment, one shipment photo link and one product object. Production request count was zero. Receipt and cropped screenshots: evidence/write-acceptance-live-20261209.json.

The initial local acceptance helper stopped at a filename assertion before a price request was sent; the read filename was corrected, then resumed the saved run. A first product-page check used an ambiguous detail selector; the read-only check was corrected to the detail button. Neither required a new fixture or repeated intake/shipment-photo creation.

Dedicated production identity, production scoped-write enforcement and production login/readback remain unverified. The production readonly structure alone is not activation. Do not call the TEST admin acceptance proof of least-privilege production writes.


## Dedicated writer candidate (2026-12-09)

Server source fe071335: full real disposable Auth/PostgREST/Storage CI 48199190477 passed fresh/upgrade/volume/recovery; offline CI 48199190523 passed. Actual sanitized receipts are in evidence/scoped-write-platform-20261209.json. The same scoped executor used by the fixed caller was exercised with a dedicated normal Auth JWT, no employee profile. This is separate from in-process PostgreSQL Auth/Storage doubles and separate from original hosted TEST acceptance.

The candidate keeps staff pages, original SQL helpers/policies and Edge functions intact. Only new scoped paths receive the extra retirement invariant. No hosted TEST/main migration or enrollment. Later preparation of the disabled production invoker and extra initial-price/product-update/revocation assertions is checked separately by final PR checks. The original Windows dedicated credential invocation is not verified. Cloud local browser binary was unavailable and Playwright's public download returned HTTP 403; complete browser regression and image decode ran in CI, without reducing assertions or skips.


## Focused readiness supplement

Source 3c029e7: only new JPEG/WebP, exact byte-size boundaries and prepared TEST target guards were exercised. Focused Supabase run 48203742739/job 147962457440 succeeded; source checks run 48203742662 succeeded (four new tests). Prior complete baseline d22ec38 was retained, not rerun. The source selector fails back to original complete suites for any changed business source/original test/unknown path. Actual receipts are evidence/readiness-image-formats-20261209.json; remote version/Auth inspection is evidence/readiness-deployment-inspection-20261209.json. No existing remote project mutations or credential reads/copies.
