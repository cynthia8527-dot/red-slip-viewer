# 第一階段：原工廠長期後台候選（未部署）

目標：麻啾在新的 Dot 對話可透過平台的受保護 OAuth 連線，使用獨立非員工身分操作原工廠資料；不依賴公司、家裡或雲端桌面，不讓管理 Supabase 連接器成為日常業務身分。

## 核准與目前邊界

12/30 `Sentinel_41dea3d0750481918f7b0947e60dbea0` 已核准專用身分 `cynthia8527+majiu-factory@gmail.com` 的既定12 scopes。該業務範圍不用重問。12/30正式已裝 `factory_agent_scoped_access_approved_20261230`，不重裝。2027/1/1 21:37台北必要唯讀計數仍為 Auth/Profile/allowlist/enrollment/enabled 全0。本輪未改正式權限、資料或部署，未使用公司機／家機。

本輪只做第一階段。第二、三、四階段維持暫停；不做研磨填表、群組、LINE回覆、GPT API，也不合入研磨G1。原被拒絕的私人技能不重裝。

原PR10的業務交易、重送及私有照片保護保留；候選合併目前 main 的原員工頁，不用舊頁冒充最新頁。此分支不能整份直接合併上線。

## 持久方式比較

| 方式 | 新對話免桌面 | 權限／續期 | 本輪判定 |
| --- | --- | --- | --- |
| 現有Supabase管理連接器 | 可被對話叫用 | 專案管理能力，不是麻啾非員工Auth/RLS；沒有Auth建帳工具 | 只作必要設定／唯讀盤點，不能當業務驗收 |
| 舊Windows DPAPI＋每次密碼登入 | 否 | 綁原Windows使用者；不是跨環境OAuth | 保留原檔，不搬移、解密或延伸作免桌面方案 |
| 桌面／瀏覽器session | 否 | 可到期，且不是新對話的工具連接 | 不當替代品 |
| 原Supabase Auth OAuth 2.1＋平台受保護連接儲存＋同專案受限MCP資源 | 設計上可；仍須實際平台接入證據 | 平台保護並輪替refresh token；每次業務請求帶專用使用者JWT，沿原server grant/RLS | 正式候選。尚未部署、註冊或在真Dot新對話接通 |

官方依據：
- https://supabase.com/docs/guides/auth/sessions
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
- https://supabase.com/docs/guides/auth/oauth-server/getting-started
- https://supabase.com/docs/guides/auth/oauth-server/token-security
- https://supabase.com/docs/guides/storage/uploads/standard-uploads

OAuth 的 openid/email/profile scope 不是資料庫操作權限。資料庫權限仍來自專用UUID的既定12 scopes，不能把OAuth同意或user_metadata當業務授權。候選可再綁唯一已註冊OAuth client_id；不改員工RLS。初次登入只准專用非員工身分，不能用Cynthia員工管理身分冒充。

## 最小接口

`handler.mjs` 是未部署的 stateless MCP HTTP 候選，預設關閉，正式建構器固定原 main。驗證原Auth `/user`、確切專用UUID、零員工profile、server enabled/scopes；不接受任意SQL、目的URL、角色、密碼、refresh token或管理金鑰。

- `factory_profile`：經官方Auth核實的專用身分、server scopes及非秘密iat/exp時間，供新對話確認身分與跨實際續期；不回傳token。
- `factory_photo_upload`：官方宿主fileParams直接接已授權原圖，無需桌面或模型編碼；只下載正式部署明確核對過的HTTPS來源（預設空名單）、不重導、不帶工廠認證或cookie、10MiB上限／MIME魔術位元核對，臨時URL與file_id不進業務回條。
- `factory_operation`：沿原白名單讀、增、改及商品／貨件私有照片交易；拒絕刪除／員工管理。
- `factory_month`：台北月份的已出貨紀錄分頁，未知金額回NULL／待補，已知部分用十進位整數精確合計。`page_known_amount`只是此頁已知額；待補或有下一頁時 `amount_complete=false`，不冒充完整月結。
- server不保存登入原憑證；OAuth刷新由受保護平台連線層負責，不把token傳給模型、存操作檔或回條。
- `photo.read`以MCP image content回傳原位元組及雜湊，不把整張base64塞進模型文字，也不公開照片桶。
- 照片沿原標準小圖上傳，immutable path、no-upsert、同request回條、失敗未掛暫存補償清理。這輪沒有大檔／斷線需求，不新增TUS。

`agent/headless/edge/index.ts` 是未部署的原專案Edge轉接稿，放在候選目錄，不自動加入現有函式清單；只在拋棄式驗收複製至該平台的functions目錄。轉接稿；只讀公開key及非秘密UUID/client/approval設定，預設503。啟用必須同時具備明確 enabled、唯一專用UUID及唯一OAuth client。CI先驗可編譯且預設關閉；功能測試經同一handler，正式Edge閘道／OAuth完整連接仍須後續實驗，不冒充已驗。

候選測試建構器只接受 HTTP loopback，無遠端URL。它不是正式任意換站開關。

## 未定價缺口與候選資料變更

原 `vendor_prices.unit_price NOT NULL` 及專用 `product.create` 強制價格，無法保存未定價商品。本輪候選 `pending-prices.sql`：

1. 僅在隔離平台放寬 `unit_price` 可NULL；原產品主檔保留，原廠商商品關聯以NULL待補列保留，不假造0元／生效日。
2. 第一次真實補價依UUID、單位和ISO生效日新增；待補列停止日為生效日前一天，保留歷史。既有已知價格重疊仍拒絕。
3. 未定價出貨快照／金額留NULL，原月份清單標待補且不算0；日後補價不偷偷改舊出貨快照。
4. 省略價格欄的商品文字／照片操作不動任何現價或歷史；原圖片物件保留。

只改隔離候選的原商品／看板顯示空值，不另建一套填寫網站。本輪沒有改原員工新增商品表單或舊管理RPC的必填流程；麻啾最小入口新增可未定價。未套正式SQL；該欄位與新dispatcher行為是後續須正式審查的新差異，不能用12/30舊DDL核准冒充已裝。

## 證據層級

- `tests/headless/*.test.mjs`：本機 PGlite PostgreSQL／合成Auth及Storage適配器，驗許可／拒絕、空價→補價→圖文、舊價及原照、重送／下載hash。不是實際Auth／Storage。
- `tests/headless/permissions.sql`：原CLI `supabase test db --local` 跑9筆pgTAP，只在新生成的空平台內以合成專用角色驗真資料庫權限。不能拿管理SQL結果當日常業務成功。
- `tests/headless/platform.mjs`：原CLI2.118.0新生成一次性Supabase，正式Auth/REST/Storage服務；一般專用Auth登入，所有業務經同一MCP接口及獨立新程序；原產品頁／原台北月份篩選讀回。實際等待原access token到期及401拒絕，再由全新程序用官方SDK refreshSession，記錄iat/exp/觀察時間、同UUID及輪替證據，再讀寫／重送並驗撤權拒絕。
- 正常Auth refresh grant與新補的本機OAuth client／PKCE／client綁定／到期續期／撤銷分開記錄。兩者都不是正式OAuth設定、平台token保管或真Dot新對話驗收，不能混稱；以實際回條判斷有沒有跑到。

原12/12日期／15筆價格測試證據保留。只補未定價、價格省略與續期缺口，不重做既有hosted TEST進貨照片驗收。CLI／Docker僅在既有原專案拋棄式CI用；本機無Docker時不聲稱已跑。

## 後續正式接入與一次性本人操作

先等隔離證據完成。正式端不再重裝12/30結構或重問相同業務範圍。依最小差異另經正常平台要求：

1. 在官方Auth管理介面／支援的官方Auth API建立唯一已准專用身分，讀回實際UUID、email確認狀態及零員工profile/allowlist；不SQL直接造Auth、不寄未批准信。若缺建帳工具，就先備可實際操作的官方表單，按正常安全規則讓本人一次建立／驗證，不能叫她找資料或貼密碼。
2. 原專案若未啟用OAuth Server，啟用、固定受審authorization/consent path、只註冊指定平台client與精確redirect URI；dynamic registration保持關閉。這是新的正式接入設定，不能擅開。
3. 需要在原專案部署受限、必須Auth的MCP資源及最小同意頁；不是另一個業務資料庫或外部雲端登入服務。新路由的OAuth metadata／401 challenge需可被平台發現，工具呼叫仍每次由官方Auth、固定UUID/client及server grant驗證；正式閘道設定必須與該流程一併實測及審核。部署／平台私有connector新增需正常平台核准，不繞過安全檢查；不利用舊被拒私人技能繞路。
4. 本人一次以專用身分在正式同意頁連結平台；refresh token只能交平台受保護儲存，不能回聊天／檔案。OAuth Client_ID公開可比對，client secret不給模型或日常業務。
5. 初次平台實際附件測試須核對宿主給的檔案來源origin再設固定白名單；不得讓工具參數改來源白名單。以合成原圖在真Dot新對話驗官方fileParams→同一專用入口→原頁→同入口原圖hash。現有CI的檔案來源仍是本機合成宿主，不能冒充真Dot附件。
6. 核實確切UUID後依原核准只啟用該一列12scopes。先從真的新Dot對話用新連線最小讀回與關聯原照，跨實際access到期後續讀；再等真正交辦的資料／照片做第一次正式寫入。不能拿現有DL-005或任何真記錄當假資料測試。

目前沒有可用持久工廠MCP連接器，也無Auth建帳工具，不能宣稱用管理連接器證明了免桌面操作。本輪不反覆叫舊瀏覽器，不使用任何使用者電腦。

## 安全回退

未部署候選：刪除／停止一次性本機平台即可；正式端沒有本輪變更。
正式之後：只停專用grant enabled、停／撤該client的同意或平台連線及正常session；停MCP入口。保留request/photo audit、retired-path guard、所有業務與歷史照片。
NULL價欄若已寫入真實待補資料，不可硬回NOT NULL或填0；先停止新功能並保留待補資料，經逐筆核對後才另審結構回退。不能用整庫舊備份覆蓋現有業務。
