> **最新目標是完整直接讀寫，唯讀不是結案。** 本輪原公司機 attach 明確離線，沒有發新 Chrome 卡；已備妥同一保留測試商品的照片補驗與後續廠商／價格／出貨驗收，見 [../WRITE_ACCEPTANCE.md](../WRITE_ACCEPTANCE.md)。正式目前仍只有原已批准的 SELECT 結構，未啟用寫入。

# 正式唯讀目前狀態（2026-12-08 05:31 UTC）

本人兩次批准已讀回：Sentinel_2eb07ccbef94819180e54b3c8e51eedd 核准專用帳號唯讀；Sentinel_41c4e221008c8191b4924aa6f8cfac51 核准依 6dd9893 增加獨立唯讀權限。無需重複批准這兩件事。

## 已完成
- 在正式 factory-board（icqdmzndjmxffnlciijs）成功套用 add_dedicated_factory_readonly_access，內容與核准的 access.sql 相同，SHA256=938b0b59e16a2cf2084e3c7aa7e7d13fb12dd7a1da9faa86e3f054f427a2c787。
- 新增 1 private 表、2 private 函式、2 專用身分 guard trigger、6 條只限 SELECT 的 policies。未改原 roles、policies、業務欄位、員工網頁或 Edge。
- 原 policies 指紋前後同為 0ad5b85380b1120569287c76d99a8b74；員工 profiles 同為 7a3ee27590675fb6defb3718fe55a443（仍 1 筆）；原 3 個授權／provision 函式同為 ce9b3a117c87a570e0dc783829381561。
- 一般 authenticated 無權讀寫 private.factory_readonly_access，RLS 開啟，沒有 public helper/RPC 曝光；新 policies 全為 SELECT。
- 原 6 個 Edge 版本／內容指紋前後相同。security check 無新增告警。
- 來源 6dd9893 的 Offline regression CI（47991806765）重跑成功、Full rebuild CI（47991806758）成功。第一次 offline 的唯一失敗是原 vendor-visibility 網頁測試 3 秒等待回應逾時，未改測試斷言或網頁。
- 已讀回主對話 nonce majiu-main-1796703780733-557655 的原機回條，三項皆 true。這是測試入口證據，不是正式接通證據。

## 尚未完成與實際卡點
正式私有授權列=0、enabled=0、專用 Auth 候選=0。本機 activation 仍關閉。沒有正式日常登入、業務紀錄讀回或業務寫入。

Supabase 連接器沒有新增 Auth 使用者操作，不能以 admin 或服務金鑰代替日常身分。原機 Chrome 沒有 browser 連接介面；改用已觀察到的原 Chrome window 656612 時，cua.getApp 的平台 app approval 等待 303 秒後回「Computer Use app approval timed out」。請求訊息 Sentinel_490e23d2a8e88191a9a404a8a24329a7。沒有取得視窗控制、沒有進入 Supabase 管理頁，也沒有建立帳號或輸入密碼；因此尚不能斷言 Dashboard 是否還需本人登入。

**下一個精確操作**：本人願意繼續時，由同一任務重新要求原機 Google Chrome 的電腦操作許可；讓本人按允許。舊請求已逾時，不假定仍能使用。這是平台的 app 操作許可，不是重批已批准的正式唯讀／結構。取得控制後先看狀態，再按既有 README 的專用帳號與原機安全登入流程接續；遇到必須本人完成的認證畫面，才交接該實際一步，不要求貼認證到對話。

原安全環境：ccarenv_b64_Y2NhcmVudl82YWJjNzI1OTQ5Nzg4MTkxOWQ4ZDM5ZGQwY2YyOGJkZA。原候選：C:\Users\SYNNEX\.codex\.chatgpt-projects\g-p-6aab363e46748191a0bcf865f26b7580\red-slip-viewer-agent-test-20261208。先重新 attach strict_match=true，確認版本及權限仍空，再續做，不能重複套用已存在的 access.sql。

## 接續與回退
帳號建立後仍須核對精確 Auth UUID、email confirmed、零員工 profile／未加入 allowed_emails，才在私有授權表加該 UUID 並綁定原機唯讀 activation。正式驗收只讀廠商、價格歷史、進出貨及已關聯照片；不送正式寫入探測，也不重送被中止的測試庫 SQL 卡。私人技能不重裝。

目前沒有啟用身份，因此沒有日常讀取權可撤銷。之後撤回時先關閉精確專用 UUID 的 private enabled 與本機 activation，再撤銷其 Auth sessions；原員工不中斷。不刪業務資料或圖片、不回退 Edge 或整庫。若要完整移除新增權限物件，先核對 rollback.sql 的精確物件仍屬本案，另按授權執行，現在未做移除。
