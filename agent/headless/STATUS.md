## 新批准已核實，待回歸全過才執行

本人23:34:55選「同意，測試通過後正式接通」Sentinel_8d86f4082f388191be9d64de2a69af91，回覆Sentinel_81ae36aa66308191a3f9b811992c1f9b。已以主對話原訊息核實新增官方登入同意頁、OAuth Server、必須認證MCP入口、只允許此一連線、不開放外人註冊、不改員工登入或營業資料。條件是先修完剩餘回歸並驗必要測試。尚未重試先前被拒的Save或部署；條件未完成不執行。

## OAuth新設定被平台擋住（未執行）

平台 Add custom MCP server 的原草稿已給出精確 callback `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`；原ChatGPT本人session可用，不需重登。草稿URL固定原專案 `https://icqdmzndjmxffnlciijs.supabase.co/functions/v1/factory-agent-mcp`，OAuth模式，未勾風險確認、未建立plugin。分頁1347404137須保留，不重建以免callback變動。

嘗試儲存正式OAuth Server（enabled=true、authorization path=`oauth/consent/`、dynamic=false）被自動安全審核拒絕，理由：此新增OAuth設定／入口未獲明確核准，且同意頁尚未上線。沒有重試或改用API。Cancel後實際讀回enabled=false、Save disabled。讀取主對話截至Sentinel_013cf294952c8191b09034a88a5b914d（本人建帳好了）未見新增OAuth明確批准。須由主線取得精確新增設定批准後，先部署並核實同意頁，再重試同一Save一次，不跳過平台。

新增同意頁草稿在 `agent/headless/consent/`，目前client/redirect空值會關閉表單；固定專用UUID／email，官方SDK session只在記憶體，不讀管理登入，不做業務寫入。3筆控制器測試通過；本機因測試瀏覽器缺失與官方下載CDN403未能渲染。原CI 53157899755／job164611574589的Focused checks已success，補驗320／360／390手機尺寸完成；整組真Auth平台工作53157899755已success，回條 ../evidence/headless-consent-platform-20270101.json。既有MCP到期／原圖success證據維持b3898905。

## 23:08 最新狀態（覆蓋以下較早盤點）

本人已在官方UI建立唯一專用身分，email confirmed，UUID `a6d5c633-501a-4e5d-9852-32098949997a`。依12/30既定批准已啟用該一列12scopes；必要唯讀驗證員工profile／allowlist0、請求及照片暫存0，原政策及員工指紋與啟用前一致。回條 `agent/evidence/headless-formal-enrollment-20270101.json`。這是正式帳號／權限設定證據，不是專用帳號業務登入成功。尚未部署MCP、啟用OAuth或建立平台連線，真Dot附件／新對話未驗。管理登入已完成，不要求重登。

# 2027-01-01 第一階段交接

本輪範圍只有原公司程式長期後台。PR #10 保持 draft，未合併、未部署，未使用公司機或家機，未寫正式業務資料或更改正式權限。

## 已實測，不能混稱

1. `1bdecaff1f0ad45ed1846ae2d8d08080b93a4eeb` / CI [53150461914](https://github.com/cynthia8527-dot/red-slip-viewer/actions/runs/53150461914)，job 164588251771 success。完整去敏回條在 `agent/evidence/headless-normal-oauth-20270101.json`。artifact 18406233583，SHA256 `f916bc21b3a4163867267d4f5b243afa0383cd4c3bc0d4fb1bbe3186ac2e42bf`。
2. 官方CLI新建拋棄式Supabase，正常非員工專用Auth／相同MCP業務入口／真REST與私有Storage／9筆pgTAP／原商品及月份頁實際讀回均通過；不是用管理SQL當寫入身分。
3. 普通Auth在台北22:21:08觀察舊token到期401；獨立新程序續期後讀寫成功。正式規格的本機OAuth client＋PKCE另在22:24:10觀察到期401，續期、同UUID/client、寫入、輪替及撤銷後不得續期都通過。測試登入秘密僅存在當次程序記憶體，測試結束整個平台／volume移除。
4. 未定價NULL→原頁待補／月份金額不按0→依日期及單位補價→省略價欄改文字和兩類照片→現價／歷史／原照不變→重送不重複→同入口下載hash，均有該次回條。原12/12日期案例不重做。
5. 原圖增量已推至 `b38989050946f5ca6aa3d3cd3ffb1ff452f05acf`。官方fileParams四欄契約、原圖下載不帶認證／cookie、精確來源空名單預設拒絕、大小／MIME／redirect拒絕，本機10項相關測試成功。該版本CI 53152514877／job 164594680129已success，原圖下載不帶工廠認證、原位元組、MCP image讀回及hash均通過。普通session在22:39:19到期401後續期成功，OAuth client另在22:42:21到期401後續期／撤銷拒絕均通過。回條 `agent/evidence/headless-file-input-20270101.json`，artifact 18406683017，SHA256 `70e60f6bea13c35fd61a4530072bd24dc826f9333a1decc5c77882c009b16616`。來源仍是本機合成宿主，不是真Dot附件。離線回歸及fresh／upgrade／volume／recovery四種完整平台重建皆success。

6. 精確啟用／撤權範本已在一次性程序內PostgreSQL實際執行：原樣NULL UUID拒絕、綁合成UUID只開12scopes、重送不覆寫既有列、單獨停用、員工profile不變。回條 `agent/evidence/headless-enrollment-20270101.json`；這不是hosted Auth或正式權限已啟用。

## 正式狀態與真正缺口

2027-01-01 22:35:14台北，正式 `icqdmzndjmxffnlciijs` 必要唯讀核對：核准的 `cynthia8527+majiu-factory@gmail.com` Auth身分0、員工profile0、allowlist0。舊12/30隔離權限結構已裝，不重裝。現有管理Supabase連接器沒有Auth建帳／OAuth配置工具；不能拿它當日常專用帳號。

實際Dot附件、平台受保護refresh-token保存、真正新對話與正式專用身分仍未驗。CI的fileParams來源是本機合成檔案，不能冒充真Dot附件。

已在雲端瀏覽器開原正式專案的官方Auth入口：
`https://supabase.com/dashboard/project/icqdmzndjmxffnlciijs/auth/users`
目前實際被導到Supabase sign-in（returnTo仍為上述專案Auth頁），沒有可用管理登入；沒有送信、建帳或操作帳號。不是Cloudflare阻擋，也不是專用後台session過期。

## 正常正式接入的必要差異（尚未執行）

已准的12scopes不再口頭重問。先由本人在已備官方安全登入頁使用原Cynthia管理帳號一次登入；成功後核對原專案、準備唯一專用非員工Create user表單，不寄信、不建employee profile／allowlist。新專用密碼不得進聊天、工具輸出或檔案。

尚需正常平台審核／配置的具體新差異：
- 原專案OAuth Server啟用、固定authorization/consent path，dynamic registration關閉；註冊唯一平台client及平台實際提供的精確redirect URI。不能猜URI。
- 部署原專案必須認證的MCP資源（`agent/headless/edge/index.ts`），gateway容許OAuth discovery及原Bearer進入，由每次官方Auth驗證＋固定UUID/client＋server grant守住業務。保留原12scopes、沒有刪業務／舊照片或管理員工工具。
- 在正常平台建立私人受保護OAuth連線，refresh token只進平台秘密儲存。這是新路由／client／連線設定，不能假借12/30舊SQL宣稱已做。
- 先隔離實際Dot附件核實宿主origin才固定名單；候選已預設空名單拒絕。採一張現成合成640×480原圖，真工具呼叫→原頁→重送→同入口原檔hash，不能拿DL-005或真資料試寫。
- 未定價的nullable欄／dispatcher／原頁顯示是另列的schema與前端差異；`pending-prices.sql`從未套正式。

本人一次管理登入後不代表日常都用管理帳號。真正平台專用OAuth連結仍須一次正常專用登入／同意，跨到期後的新對話驗收才算接通。

精確帳號啟用及撤回範本：`enroll-approved.sql`、`revoke-approved.sql`；未執行，未核UUID的原樣範本必定拒絕。只新增／停用該已准身分的單列12scopes，不更新既有列或員工／業務資料。

## 可回復與保留

本輪正式無變更，可直接停候選。未來如啟用，只停該UUID grant、撤該client consent／平台連線、停MCP；保留全部業務、request/photo audit、舊價與歷史原圖。若已出現真實NULL待補價，不可填0或硬回NOT NULL。不得整庫覆蓋，也不改原備份排程。

本輪離線回歸174／175過、1筆失敗，單次診斷重跑在同一tests/vendor-visibility.test.mjs:168等待貨件POST回應超時；未拉長時間、略過斷言或再重跑。此整套離線檢查尚未過，不可整份合併PR10。完整平台重建四模式success；同意頁／headless真Auth工作success。
