# 麻啾主對話呼叫驗收

目前狀態：**主對話已回報實際觸發通過**。接續委派提供唯一 nonce `majiu-main-1796703780733-557655`，note_write_confirmed、note_restored、photo_replay_confirmed 均 true；本人隨後於 Sentinel_2eb07ccbef94819180e54b3c8e51eedd 核准專用帳號正式唯讀。此證據來源是主對話回報，與本工程及獨立任務各自的驗證分開。正式唯讀接通狀態見 readonly/README.md，不能把測試通過當成正式接通。

沿用同一份 agent/run-test.mjs、Auth、RPC、Edge 與測試資料。不新增服務、公開 URL、後台專案或認證副本。

## 固定執行位置

原安全電腦 DESKTOP-TA98K94；環境 ID：
`ccarenv_b64_Y2NhcmVudl82YWJjNzI1OTQ5Nzg4MTkxOWQ4ZDM5ZGQwY2YyOGJkZA`

候選副本：
`C:\Users\SYNNEX\.codex\.chatgpt-projects\g-p-6aab363e46748191a0bcf865f26b7580\red-slip-viewer-agent-test-20261208`

認證仍是同層原 red-slip-viewer 專案中的 tests/cloud/credentials.local.json。invoke-test.ps1 只引用路徑，暫時清除其他登入環境變數，以原 Windows 使用者 DPAPI 解密，呼叫完成後登出；不輸出或搬移認證值。entry.manifest.json 的文字指紋須符合；Windows 換行不影響比對。

## 主對話驗收命令

從麻啾主對話讀取本文件，attach 上述原機（strict_match=true），核對此候選的已保存版本，再由該對話的電腦工具執行。私人「工廠後台操作」技能目前未安裝：平台保存時回覆「Skill was not saved because it did not pass the safety check.」，未提供具體理由，已停止該安裝；不得宣稱載入已安裝技能或繞過檢查。既有專案固定入口仍可獨立驗收。

原 Windows 認證綁定真正的原使用者。先用 `whoami` 核對執行身分，不以 `$env:USERNAME` 判斷；受限執行器可能顯示 USERNAME=SYNNEX，但 whoami 為 codexsandboxoffline，後者無法解密原使用者 DPAPI。這時在既有電腦工具以 `sandbox_permissions=require_escalated` 要求按原使用者執行同一命令，說明只引用既有加密測試登入、不讀回認證。自動審核拒絕則停止，不換帳號、不搬檔或降低保護。此執行要求不等於新授權或正式啟用。

固定驗收命令：

```powershell
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Text.UTF8Encoding]::new($false)
$nonce='majiu-main-'+[guid]::NewGuid().ToString()
pwsh -NoProfile -File '.\agent\probe-caller.ps1' -CallerNonce $nonce
```

工作目錄為上述候選副本。CallerNonce 只接受 8–80 個英文字母、數字和連字號。不要重用工程驗證的 nonce。

腳本先讀已保留的合成貨件 f620e2cc-2991-4d54-a32e-00aed66c547a 並核對廠商／商品 UUID，再經同一入口寫入 nonce 備註、回讀確認、還原原備註、再回讀；最後重送原照片關聯，須 replayed=true，不新增貨件或照片。失敗時保留當次 receipt 與 operation，先查同一 ID／nonce，再用同一 nonce 接續，不換 UUID 另建資料。

只有以下兩項都成立才標為通過：
1. 麻啾主對話實際工具呼叫及其唯一 nonce／回條可核對，且不是原工程對話代跑。
2. 回條 project_id 正確、note_write_confirmed / note_restored / photo_replay_confirmed 均 true，並回查測試庫仍一筆貨件、一筆照片關聯及物件。

腳本刻意輸出 requires_main_thread_invocation_evidence=true；caller_nonce 不是身分驗證，也不是使用者授權。獨立技能驗證者成功也不等於麻啾主對話成功。

## 平常測試操作

主對話使用同一固定命令，不依賴本工程對話內的變數或暫存登入：

```powershell
pwsh -NoProfile -File '.\agent\invoke-test.ps1' -OperationFile '完整的 operation.json 路徑'
```

operation 格式見 agent/README.md。先讀精確 ID，再做已授權修改；使用檔案工具建立 JSON，不把使用者文字拼成 shell 程式。錯誤或多義廠商／商品先停止核對。操作與認證欄位都採白名單；誤選認證檔或多傳 password/token 等欄位，會在登入與寫待辦前拒絕。

此階段只允許測試資料。不得把真實業務要求默默寫進測試庫後回報正式完成。原機不在線就回報待執行項目，不搬認證到雲端替跑。
