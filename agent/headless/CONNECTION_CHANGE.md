# 正式新增連線：待精確核准的最小變更

已完成：正式專用Auth UUID `a6d5c633-501a-4e5d-9852-32098949997a`、已確認email、非員工、僅既定12scopes的單列grant。這些不是本次重問事項。員工／原政策不變，專用業務請求與照片暫存0。

本次待新增的是正式OAuth與受限MCP路由，尚未執行：

1. 在原GitHub Pages僅新增登入同意頁 `board/oauth/consent/index.html` 與其兩個候選模組 `agent/headless/consent/controller.mjs`、`config.mjs`。現有員工HTML、Site URL、登入方式與資料不更動。頁面只供專用身分一次登入及明示同意，不是新的業務填寫網頁。
2. 原正式Supabase OAuth Server設enabled=true、Authorization Path=`oauth/consent/`、Allow Dynamic OAuth Apps=false。畫面預覽為 `https://cynthia8527-dot.github.io/red-slip-viewer/board/oauth/consent/`。先確認新頁實際上線再儲存設定。原有Site URL保留。
3. 只建立一個public OAuth client（token endpoint auth method=none，PKCE S256，不產生client secret），只列平台原草稿實際給出的 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`。不設wildcard，不新增其他callback或開DCR。原平台分頁1347404137須保留，不重新建立以免callback改變。
4. 原正式專案只新增 `factory-agent-mcp` Edge函式。必須每次由官方Auth驗證專用JWT，再比對固定UUID、固定client、零員工profile與server enabled/scopes；沒有服務金鑰日常身分。HTTP gateway需容許OAuth discovery進入（verify_jwt=false），函式內仍強制正常使用者驗證；未登入只能取得OAuth公開metadata／401，不得取得業務資料或執行工具。
5. 僅夏萊私人平台連線採OAuth／User-Defined OAuth Client／none，不公開上架或分享、不建立第二份業務庫。refresh token只交平台受保護儲存，不進模型、聊天、操作檔或程式設定。平台風險確認與必要安全步驟正常處理，不代繞。
6. 本人只需在完成配置的正式同意頁使用剛建立的專用帳號登入並同意一次。初驗從實際新對話先factory_profile及正式唯讀紀錄／原照，跨真正到期後再讀。實際Dot附件先用現成640×480合成圖在隔離環境；來源origin實際核對後才設定固定白名單，預設空名單不得任意下載。不能拿正式DL-005或其他真資料試寫。

沒有新增刪業務資料、舊照／歷史原圖或員工管理權限。只可沿原流程清理自己未掛的失敗暫存照。此新增連線設定本身不改正式業務資料；真實新增修改仍需每筆實際交辦。

未定價nullable schema、dispatcher及原員工顯示候選另留PR10，這張OAuth／路由核准不把它們一併部署。正式目前仍是原既有schema；不要宣稱已正式支援空價。

## 變更前證據與驗收界線

- 回條 `../evidence/headless-formal-enrollment-20270101.json`，2027-01-01 23:08台北：員工／allowlist0、requests/photos0，原政策 `cd5988aebf69c53667b48f2026310239`、員工 `3cbd9d3d9af85856fefacdbc4352ff20`。
- MCP原圖／實際到期／原頁讀回CI成功來源b3898905。新同意頁的3筆控制器拒絕測試已過；CI 53157899755／job164611574589的Focused checks已success，320／360／390手機渲染已過。整組真Auth平台工作53157899755已success，回條 ../evidence/headless-consent-platform-20270101.json，不混稱真Dot成功。
- 尚無正式專用OAuth session、可呼叫私人factory工具或新Dot附件端到端證據。管理SQL只盤點設定，不算日常讀回成功。

## 回復

如新連線失敗，先停MCP／平台連線並撤該client同意，不改員工。需要整段停止則將本次新OAuth Server復為false（變更前0apps）、移除本次新增同意頁並停新函式；保留業務／舊價／所有歷史原圖。依已備 `revoke-approved.sql` 綁確切UUID可獨立停專用grant，不刪其request/photo audit。原SQL權限結構保留。不上整庫備份覆蓋、不改既有備份排程。

## 平台拒絕紀錄

儲存第2項被自動安全審核拒絕：認定新增OAuth設定／回呼／入口未獲明確核准，同意頁尚未上線可能影響認證流程。動作未執行；Cancel後已讀回OAuth關閉。未改走API或其他工具執行同一動作。取得針對上列新設定的明確批准並先核實同意頁後，才可依正常平台流程重試一次；若仍拒絕，停止受影響動作並保留原錯誤。

本輪離線回歸174／175過、1筆失敗，單次診斷重跑在同一tests/vendor-visibility.test.mjs:168等待貨件POST回應超時；未拉長時間、略過斷言或再重跑。此整套離線檢查尚未過，不可整份合併PR10。完整平台重建四模式success；同意頁／headless真Auth工作success。
