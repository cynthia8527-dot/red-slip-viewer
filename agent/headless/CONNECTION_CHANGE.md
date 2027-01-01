# 正式OAuth連線：已批准範圍與目前差額

本人23:34批准Sentinel_8d86f4082f388191be9d64de2a69af91（回覆Sentinel_81ae36aa66308191a3f9b811992c1f9b）已核實。原專用身分及12scopes沿12/30批准，不重問。最新可驗證狀態見 [STATUS](STATUS.md) 及 [正式回條](../evidence/headless-formal-rollout-20270101.json)。

## 已做與未做

- 必要測試全過：修正vendor picker焦點競態，完整177/177、0 skip；四種重建success；headless真Auth/Storage/pgTAP/兩種實際到期續期及撤銷success。原圖重送/hash、原商品及月份頁日期/單位/舊價讀回皆過。這是隔離證據，不是真Dot成功。
- 僅三個同意頁檔案由獨立PR13合併至main baedfd6，Pages53162103491success並實際開頁。原員工HTML/config/SiteURL不改。client/redirect仍空值，沒有從一般網址顯示專用密碼輸入。
- 正式新增factory-agent-mcp v1，6檔source讀回與測試來源完全一致。沒有新增env，預設封閉；匿名GET/POST/discovery實測503 entry_disabled。既有六函式不變。
- 正式OAuth Server仍off，client0，私人平台plugin未建立，沒有正式專用session。相對path官方UI送出未持久保存；前導path兩次被自動安全審核以雙斜線預覽疑慮拒絕。按審核建議改相對path的最後一次提交仍未保存。已停止送出，沒有API或token繞過。公開discovery16:05:17Z是404 feature_disabled。

## 仍待正常設定的最小步驟

1. 先處理正式OAuth保存卡點。保持原SiteURL `https://cynthia8527-dot.github.io/red-slip-viewer/board/`，DCR=false，只指向已上線 `https://cynthia8527-dot.github.io/red-slip-viewer/board/oauth/consent/`。原UI是tab1347404133，管理Cynthia session已登入，不需重登。
2. 路徑表示差異須正常平台審核：Studio用site+path直接相加而預覽雙斜線；官方Auth實作TrimRight(siteURL,"/")後加slash-prefixed path，`/oauth/consent/`實際結果仍是上述單一正確URL。已無副作用核對此組合，不等於正式保存已成功。來源：[官方Auth組合實作](https://github.com/supabase/auth/blob/95779f4f14e06405c0aeaf825f189ea64b1546cd/internal/api/oauthserver/authorize.go)、[官方Studio表單](https://github.com/supabase/supabase/blob/eebd1f8a849a7c3f8a40cc25d9096982f5e527ed/apps/studio/components/interfaces/Auth/OAuthApps/OAuthServerSettingsForm.tsx)。不能替代平台批准，也不能為預覽改全域SiteURL。
3. 正常保存後只建一個public OAuth client，PKCE S256/token endpoint auth none，不產secret、不開DCR。callback先從保留的私人平台tab1347404137重新讀；目前精確值 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`，不可猜或重建草稿。平台風險確認按原批准範圍正常處理。
4. 填同意頁config的公開clientId/redirectUri；fixedUUID/email保持。這是公開識別值，不存密碼或refresh token。僅在原專案新增以下本函式專用env（tab1347404138已定位表單，現仍未填／未存）：
   - `FACTORY_AGENT_USER_ID=a6d5c633-501a-4e5d-9852-32098949997a`
   - `FACTORY_AGENT_APPROVAL_REFERENCE=Sentinel_41dea3d0750481918f7b0947e60dbea0`
   - `FACTORY_AGENT_OAUTH_CLIENT_ID`綁第3步真實public client ID
   - `FACTORY_AGENT_ENABLED=true`只在上述全部綁定且正常審核允許後開
   - `FACTORY_AGENT_FILE_ORIGINS`預設不設；只在真附件host origin核實後設精確名單，不猜、無wildcard。
5. 既有adapter已部署，不重裝SQL、不重建帳號。gateway verify_jwt=false容許discovery，函式內每次官方Auth驗證＋fixedUUID/client＋零employee profile＋server grant/scopes；僅原12scopes，無業務刪除/歷史照片刪除/員工管理。自己的未掛失敗stage只沿原補償流程清理。
6. 完成原私人平台OAuth連線。本人必要時只一次使用**專用帳號**登入同意，不重登管理帳號、不借管理session；refresh token只進平台受保護儲存，不能進聊天/程式檔案。先factory_profile及正式既有資料/原照唯讀，跨實際到期、真正新Dot免桌面，再做真附件原圖驗收。不拿DL-005或其他真營業資料試寫。

未定價nullable SQL/dispatcher/員工顯示候選不隨本次OAuth部署，仍留PR10；不能宣稱正式未知價已可存。實際Dot附件、本平台protected refresh儲存、正式專用OAuth及新對話尚未驗。

## 回退

目前MCP已封閉、OAuth off/client0，沒有需收回的真業務寫入。後續啟用後先將本函式enabled=false，撤唯一client grant及私人平台連線；必要時新OAuth復off。移除僅本次三個新增同意頁檔（先核無後續變更）；前main91e8f76482af99c3609267ea18f8d153b28fd8f4。已備revoke-approved.sql只對確切UUID/原批准單列enabled=false，留audit與全部營業資料、舊價、歷史原圖。原權限結構及備份排程不改，不整庫覆蓋、不填0或硬復NOT NULL。
