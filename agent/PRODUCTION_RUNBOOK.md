# 正式啟用準備：預設關閉，未部署

## 已確認的最短路徑

沿用原工廠 Auth 登入、profiles 的 active/role、既有 RLS、RPC、shipments 與 product-photos。麻啾透過同一 Node 業務實作呼叫；員工繼續使用原網頁、原登入及同一份正式資料。不建立新 MCP 伺服器、公開入口或另一套資料庫。

2026-12-08 唯讀核對：正式 shipments v9、product-photos v7 均 verify_jwt=true，取得的 index.ts 與目前追蹤的函式來源逐位元相同。所需商品／初始價格防重、改價留歷史、貨件防重與修改 RPC 已存在，授權維持 authenticated 或僅 service_role 的原設計。一般麻啾登入不拿 service_role；Edge 自身沿用既有服務端權限。

因此**目前不需要為入口重部署這兩個後台函式**。保存的唯讀版本與指紋在 release-reference/20261208/，僅用於比對與回退規劃，不是部署指令。正式啟用前仍要重查版本與簽章；若已變更，先比較，不能用舊快照蓋回。

現有 Supabase 管理連線有廣泛管理權限，未變更其設定；日常廠商、價格、貨件和照片操作改走使用者 Auth 的固定入口，不用管理 SQL 當業務捷徑。

## 已備妥但關閉的正式綁定

同一 test-client.mjs 業務實作提供 createTestEntry 與 createMainEntry，沒有複製一套業務碼：
- 測試建構器只允許 zfcsuxihpakrsohvcwlr / factory-photos-test，現有 CLI 與固定命令仍只走測試建構器。
- 正式建構器固定 icqdmzndjmxffnlciijs / factory-photos，預設拒絕任何請求。
- 正式草稿須完整提供 enabled、固定專案、expected_user_id、逐項 allowed_actions、authorization_reference；使用者 token 的帳號須符合，再由 Auth 及啟用中 profile 實際確認。沒有任意 URL／bucket 選項或服務角色金鑰入口。
- main.activation.example.json 保持 enabled=false。**這份檔案只是防誤用開關，不是人類授權證據**；不得自行填一個 reference 就視為已獲批准。
- 正式建構器只做過完全攔截的離線驗證，沒有登入或呼叫正式業務 API；目前未安裝正式登入器／CLI。它不會因私人流程安裝或測試通過而啟用。

## 必須由夏萊決定的事項

| 決定 | 建議 | 決定後才能做的具體動作 |
|---|---|---|
| 麻啾使用哪個正式身分 | 依現有機制建立／核准專用可登入帳號，便於辨識及單獨停用 | 設定其 profiles active/role；把該帳號認證由原 Windows 使用者 DPAPI 保護，與測試檔分開，綁定確切 user UUID。不得複製測試帳號去正式庫，也不借用管理服務金鑰 |
| 首批允許哪些正式操作 | 先 read，再逐項加入已核准的新增、改價與照片；不要用「全部」作未說明授權 | 填精確 allowed_actions，保存可核對的本人授權參照。現在所有寫入在入口層要求 admin；只給 staff 就只開 read，不能宣稱可改廠商／價格 |
| 執行主機及可用時段 | 先沿用原安全 Windows 電腦 | 主機在線才執行；離線停止並保留待辦。若要求全天候，要另決定主機／認證保護安排，不自行搬密碼或新增主機 |
| 是否批准正式啟用 | 待麻啾主對話測試呼叫及具體權限確認後再批准 | 綁定正式使用者登入、先以本人核准的 read 核對；再開核准的 action。此步會接觸正式資料，現在未執行 |

這些是身分、權限與正式啟用決定；不是要求本人找檔案、貼金鑰或逐筆點網頁。若之後碰到必須本人完成的登入／驗證，才交接該確切一步。

## 可以自行完成／批准後的操作順序

現在可完成：私人流程安裝、同一測試入口與原認證引用、主對話呼叫測試、離線／CI、唯讀相容性盤點、版本與回退包。不能把工程代跑當主對話已可用。

批准後依序做：
1. 重查正式函式版本、必要 RPC 簽章、RLS 與 private bucket；只讀結構，不改員工頁面。
2. 按已批准身分準備獨立 DPAPI 認證參照；登入後核對 Auth user UUID 與 profiles，不能僅信本機設定或 JWT 自解碼。
3. 用同一固定建構器接正式的安全登入器；保留測試 CLI 硬隔離，不把 TEST_CLOUD 參數改成正式。
4. 保存啟用前的本機程式指紋與 enabled=false 設定。由本人批准的具體範圍啟用 read，從麻啾主對話驗證，再逐項開 action。
5. 真實寫入前重新讀取 ID／updated_at；改價走原 RPC 保留舊價與日期，照片沿用同一 request ID／內容指紋及原 Edge 掛圖。寫後回讀及原頁核對，記錄 ID、結果及不確定狀態。

現有 shipment.update 是送 Edge 前的版本檢查，與 Edge PATCH 間仍有競速；price.create 的期間重疊檢查亦不是資料庫排他限制。它們不能宣稱支援所有並發交錯。建議首批 action 不開 shipment.update／price.create，若要在多人同改時自動寫入，先準備並驗證既有路徑的原子版本條件／價格衝突保護，再提交具體變更供批准；不為此重做後台。

## 回退與事故處理

1. 先把麻啾本機正式啟用關閉，移除其 allowed_actions／停用私人流程的正式路由；停止新請求。員工頁面及原後台不受影響。
2. 若是認證問題，透過既有 Auth 撤銷專用工作階段，或只停用該專用 profiles 帳號；不要停用共用員工或本人帳號。這是正式權限變更，需納入批准範圍。
3. 已提交的資料不隨程式回退自動倒帶。先按精確 request ID／貨件 ID／照片路徑查回；未知結果不要換 UUID 重建。價格保留歷史，不重算舊貨件；資料修正只做本人核准的精確紀錄。
4. 本路徑未部署後台，因此正常回退**不需要還原 Edge 或資料庫**。不可因停用麻啾而把 release-reference 舊來源覆蓋現站，也不可整庫還原、重播全部待辦或批次刪圖。
