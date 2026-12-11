> **最新狀態：獨立唯讀權限已獲批准並套用；名單仍空，專用帳號與實際讀取未完成。見 [STATUS.md](STATUS.md)。** 下文保留原提案與接通步驟，不代表需要重複批准或重新套用已存在的結構。

# 正式專用唯讀：接入已核准，新增權限結構待確認

本人批准：Sentinel_2eb07ccbef94819180e54b3c8e51eedd（2026-12-08），只讀廠商、價格、進出貨與照片。麻啾主對話已回報測試入口驗收 nonce `majiu-main-1796703780733-557655`，備註寫入、還原、照片 replay 均成功。這些授權不包含正式業務寫入、admin、服務金鑰、改員工權限、公開入口或私人技能重裝。

目前**尚未讀取正式業務紀錄**。正式資料庫只有 admin/staff，staff 可寫貨件與照片，不能當唯讀帳號。正式未找到專用 Auth 身分或既有唯讀角色；沒有啟用新權限、登入或部署。下列正式連線程式已備妥，activation 範例保持 false。主對話已澄清：唯讀接入批准不涵蓋直接更改正式權限結構；本案只提交相容性與最窄變更，不自行套用 access.sql，也不自行建立正式帳號。

## 伺服器端唯讀機制

沿原 Supabase Auth、REST、private bucket 與業務實作，新增最小的獨立 SELECT 授權：

- 專用 Auth 使用者**不建立員工 profiles，也不加入 allowed_emails**；不是 staff/admin。
- `private.factory_readonly_access` 僅保存其 UUID、enabled 與本人授權參照。一般 authenticated/anon/service_role 都不能讀寫這張私有表。
- private helper 只判斷當次 Auth UUID 的 enabled 授權；資料庫 SELECT policies 允許讀 vendors、products、vendor_prices、shipments、shipment_photos 與原私有照片桶。
- 不新增 INSERT/UPDATE/DELETE 政策。原寫入 RLS/RPC 需要 active profile／admin；shipments、shipments-demo 需要 active profile，product-photos 需要 active admin，故專用身分被原函式拒絕。新 guard 同時阻止把這個專用身分加成員工 profile，或把既有員工身分加入唯讀表。
- 原員工及管理員的政策、角色和網頁不改。helper 在 private schema，沒有新增公開 HTTP／RPC 入口。
- 命令層也只接受 read/photo.read，但**真正的限制是上列伺服器政策與原 Edge gate**。不能只憑 allowed_actions 宣稱唯讀。

access.sql 不在自動部署路徑。測試套用時只替換 bucket literal 為 factory-photos-test，並加 test_guard 識別；正式使用原 factory-photos。套用前檢查同名物件是否已存在；不要以 CREATE OR REPLACE 蓋掉未知規則。

## 待確認的最窄正式變更

共一張 private 授權表、兩個 private 函式、兩個身分隔離 trigger、六條僅 SELECT 的 policy。六條政策只涵蓋五張業務表與原照片桶；沒有改原 policy、表欄位、角色清單或 Edge。兩個 guard 中一個附在 profiles，但只拒絕本案已登記 UUID 的員工 profile，既有員工 UUID 不受限制；另一個附在新私有表，拒絕把既有員工混入本案。這仍是正式權限結構變更，所以目前不套用。

相容性已核對：原 is_active_factory_user 以 active profile 判斷，is_factory_admin 額外查 admin；原寫入 RLS/RPC 與兩個貨件 Edge／商品照 Edge 的入口拒絕沒有 profile 的 Auth 身分。既有 admin/staff 不能直接當唯讀；只設 active=false 又會失去原讀取權。新增獨立 SELECT 授權因此是接通的必要差異。更改為新 viewer 角色還需改角色約束及 Edge 判斷，範圍較大，未採用。

原始被中止的 SQL 請求、精確目標與觸發原因記在 [blocked-cloud-probe.md](blocked-cloud-probe.md)，不是待執行腳本。

## 目前驗證及待辦

- 本機 PGlite 執行真實業務 SQL／RLS：資料及私有圖片可讀、資料表新增/修改/刪除及寫入 RPC 被拒，原 Edge 拒絕無 profile 身分，原 staff/admin 寫入權仍在；關閉 enabled 立即讀不到，完整移除後每一條原 policy 相同。
- 同一 client 的唯讀模式檢查 Auth UUID 與零員工 profile，拒絕寫入 action，查圖核對原商品／貨件關聯與固定 bucket。登入器固定正式 project+UUID，拒絕服務金鑰、明文密碼欄位、錯誤專案與不同登入身分；工作階段結束登出。
- 完整離線 `TEST_BROWSER_PATH=/tmp/chromium npm test`：172 passed / 0 failed / 0 skipped；正式連線=0。Focused 20 passed。這不是正式 Auth 接通證據。
- 已在 factory-board-test 套用空的唯讀權限架構（prepare_dedicated_readonly_access）；enabled 身分=0，沒有改原測試帳號。前後 security check 相同，沒有此架構的新告警。
- 雲端交易內模擬身分的 RLS 探測觸發 Supabase destructive SQL 確認卡（Sentinel_b8177c74d5dc8191a00cb1763d0d4397 / lucky-pond-85931126），工具後來回 `aborted by user`；沒有重送、不能報通過。回查臨時 Auth=0、授權列=0，原貨件及照片各一筆，備註已還原。不要繞過該確認卡再送同一動作。
- 正式回查：新權限表不存在、majiu readonly policies=0、專用 Auth 候選=0，原一個 active admin profile 不變。

下一個真正卡點是建立專用 Auth 身分與原機安全登入。現有 Supabase 連接器沒有新增 Auth 使用者操作，不能用原管理員帳號或服務金鑰代替。須先讓主對話確認下面提出的新權限結構；確認後若能使用已授權且登入中的 Dashboard，再建立這個專用 Auth 使用者。不重複詢問已核准的唯讀目標，但不把它當成新增結構的批准。若 Dashboard 需本人登入，只交接登入一步，不要求貼密碼／金鑰到對話。

## 權限結構確認後的最少帳號與登入步驟

1. 在原專案 [Authentication Users](https://supabase.com/dashboard/project/icqdmzndjmxffnlciijs/auth/users) 建立專用 Email/Password 使用者，建議識別 `majiu-readonly-20261208@example.invalid`；確認 email，記 UUID。這是專用系統身分，不寄信、不加入員工名單，不碰原帳號。建立前再次查該識別是否已存在，避免重建。
2. 在原安全 Windows 電腦、原 SYNNEX 使用者執行下列已備妥的安全登入保存命令；密碼只在本機遮蔽輸入。資料留在 git 忽略、僅原使用者／SYSTEM 可讀的 tests/tmp/factory-readonly，密碼以該使用者 DPAPI 加密。程式不輸出密碼或 token。若不是原 whoami，不能靠 USERNAME 環境變數假裝原身分。

```powershell
pwsh -NoProfile -File '.\agent\readonly\save-login.ps1' -UserId '已核對的專用 Auth UUID' -Email '已核對的專用帳號'
```

save-login 只保存加密登入，activation 仍 false，不送登入或業務要求。若帳號由麻啾安全建立且可直接原機保存，可由麻啾完成；否則本人只需輸入該專用帳號密碼一次，不傳到對話。

## 權限結構獲確認後的接通順序（現在不執行）

1. 唯讀重查正式函式版本、原 policies/helper/RPC fingerprint、私人桶、Auth UUID/email confirmed；確認此 UUID 沒有 profiles 或 active allowed_emails。若已有新規則，先比較，不能覆寫。
2. 套用 access.sql（只建立空的專用 SELECT 授權與身分隔離 guard，不改原政策）。以原管理連線只對精確 UUID 加一列 private.factory_readonly_access，approval_reference=本人核准訊息。這是專用權限設定，不是業務資料寫入。
3. 核對原 policy fingerprints、staff/admin profile 及 Edge versions 未改。確認專用身分仍零 profiles，私有授權表無 authenticated 權限，只有預期六條 SELECT policies；做 security check。
4. 本機 activation 綁定該 UUID、identity_mode=dedicated-readonly、allowed_actions 僅 read/photo.read、實際核准參照，確認後 enabled=true。不要改測試入口目標。
5. 從麻啾主對話以同一原機通道執行下列固定命令。一般 read 格式不變，可查 vendors、products、vendor_prices（含歷史日期）、shipments（進出貨狀態／原金額快照）及 shipment_photos，每頁上限 200，依 next_cursor 續讀。

```powershell
pwsh -NoProfile -File '.\agent\readonly\invoke.ps1' -OperationFile '完整 operation JSON 路徑'
```

商品照：`{"action":"photo.read","kind":"product","id":"商品 UUID"}`。
貨件照：`{"action":"photo.read","kind":"shipment","id":"貨件 UUID","photo_id":"照片紀錄 UUID"}`。
圖片取自已核對關聯，原地讀私有 Storage，儲存在同一私有本機暫存目錄，回傳檔案路徑與內容指紋，不輸出帶 token 網址或 base64。

6. 正式驗收讀每類最多一筆及可用的已關聯照片，僅保存非敏感計數、動作與通過狀態。若某類沒有資料，據實回報，不能補造。正式不要送會成功新增／更新的探測資料；寫入否定證據使用已驗證 RLS/函式原碼與無副作用的 gate 檢查。不得把不存在 ID 的 PATCH=0 當成真唯讀的唯一證據。
7. 回傳實際主對話調用與讀取範圍、權限核對、未驗證項；這一步完成前仍不得報正式接通。

## 回退

正常停止：關閉本機 activation，並以原管理連線把**精確專用 UUID** 的 enabled=false。相同未過期 JWT 的後續 SQL/Storage SELECT 也失效；原員工不中斷。再透過原 Auth 管理機制撤銷該專用身分的 sessions。不要只刪 Auth user 就當 token 已撤銷。

若要移除此方案，先撤銷專用授權與 sessions，再逐一核對 rollback.sql 的物件仍屬本案後執行；不刪任何業務紀錄、價格歷史或圖片，不回退原 Edge／整庫。已下載到原機的圖片不會因 server 授權撤銷自動消失，需按精確本機路徑另行清理。未來開正式寫入要重新決定權限，本唯讀專用身分不直接轉 staff/admin。
