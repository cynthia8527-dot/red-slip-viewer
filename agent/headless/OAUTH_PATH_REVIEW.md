> **已被本人實際後端錯誤取代：勿照下文相對path重送。** Sentinel_fc6a816fe3c88191a86a254fc516837b明示 `OAUTH_SERVER_AUTHORIZATION_PATH must be a valid URL path starting with "/"`。目前正以PR14修同意頁固定模組根路徑，待單／雙slash正式驗過後，才走正常平台審核保存 `/oauth/consent/`。原SiteURL／員工不動，MCP封閉。下文保留為此前診斷歷史，不是現行操作指示。

# OAuth路徑正常平台審核證據｜2027-01-02

## 結論與安全設定

使用原SiteURL `https://cynthia8527-dot.github.io/red-slip-viewer/board/` 與相對Authorization Path `oauth/consent/`，Studio預覽與官方Auth組合結果都指向唯一已部署頁 `https://cynthia8527-dot.github.io/red-slip-viewer/board/oauth/consent/`。DCR=false，僅原專用非員工身分／12scopes，原員工登入和營業資料不變。原23:34明確批准仍有效，不重問同一範圍。

官方文件的 `/oauth/consent` 是範例，沒有說只能此前導格式。已驗CLI使用的Auth v2.196.0實作TrimRight(siteURL,"/")再必要時補path首slash，因此兩種寫法的服務端結果相同；不能把Studio字串直接相加的雙斜線預覽當成真實Auth組合結果。正式hosted版本和真redirect尚未驗，不過度外推。

## 實際HTTP與瀏覽器證據

- 單／雙斜線頁GET都200，3854bytes，SHA256 `76b0061f31b33b88b429c29f2e2b12f957d48b74948416f78de6620b8725ee57`，Location皆無；加純合成authorization_id查詢亦無轉址或query流失。沒有使用真code/token/登入。
- 單斜線三個相對import解析至root config.js及agent/headless/consent兩模組，HTTP皆200。原Chrome執行後顯示「連線尚未就緒…」（固定client未配置時正常拒絕）。
- 雙斜線不轉正規網址，相對import多留一層board，三個模組皆404；原Chrome頁維持「正在確認連線…」。所以直接點雙斜線預覽真的會壞，不能僅以HTML200核准它作實際路徑；本方案只使用單斜線地址。
- 實際相對path輸入原生valid=true、aria-invalid=false、沒有pattern、無原生錯誤；Save type=submit/hasForm/enabled，各原生欄位valid。公開Studio schema只在enabled且path.trim為空時加error。這不能替代尚未取得的正式管理端提交回應。

## 正常提交的已知與未知

前導格式舊自動審核拒絕原文：「雖已核准正式接通，但目前填入的 `/oauth/consent/` 會產生雙斜線預覽並可能中斷正式 OAuth 流程；應先改為已驗證的相對路徑 `oauth/consent/` 再儲存。」未用API或其他身分繞過。

本輪有新HTTP/模組/原生表單及官方固定版來源證據後，只依正常平台補一次**相對path**提交。沒有明示審核拒絕，也沒有捕獲官方成功或失敗toast（20秒等待）；reload仍off。未取得管理HTTP status/body，不可宣稱後端400/500、未送到後端、React/Zod錯誤或平台攔截。停止反覆提交。

## 精確待執行動作與目前頁面

原雲端tab1347404133：正式factory-board main PRODUCTION，Cynthia管理session正常，現在OAuth off、Save disabled；未留有已勾選的錯誤草稿。需要診斷的是同一個官方表單正常提交：

1. Enable the Supabase OAuth Server=true；Authorization Path=`oauth/consent/`；Allow Dynamic OAuth Apps=false；SiteURL原值不動。
2. 當正常平台允許且有可擷取該次回饋的方式時，才用 **Save changes**。先核真正管理回應的非敏感status/error，不再無證據連續按。不要取管理token、要求任何密碼或改走API。
3. 僅在實際reload與公開discovery證實enabled後才建立唯一public client。原平台tab1347404137 callback再次核為 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`，User-Defined OAuth Client/none，草稿未重建。後續固定UUID/client/env與真正專用登入仍依原已准方案。

目前**尚未證實需要本人操作**，故不要叫本人重新登入或再按同一批准，也沒有以人工代按繞過審核的接管要求。若平台或官方確實要求本人操作，屆時只交上述精確表單／按鈕和當次錯誤，不要讓本人猜。

## 來源與回退

原始去敏HTTP回條：[oauth-path-diagnostic-20270102.json](../evidence/oauth-path-diagnostic-20270102.json)。

- [官方文件](https://supabase.com/docs/guides/auth/oauth-server/getting-started)
- [官方Auth v2.196.0組合實作](https://github.com/supabase/auth/blob/v2.196.0/internal/api/oauthserver/authorize.go)
- [官方Studio表單／非空schema／預覽實作](https://github.com/supabase/supabase/blob/eebd1f8a849a7c3f8a40cc25d9096982f5e527ed/apps/studio/components/interfaces/Auth/OAuthApps/OAuthServerSettingsForm.tsx)

本輪未新增正式部署／設定、權限、env或業務資料；目前off/client0、MCP entry_disabled沿上輪可核回條，沒有新的要回退。後續正常啟用的單client／env／grant可獨立撤回，詳CONNECTION_CHANGE.md；原員工／業務／歷史照片不動。
