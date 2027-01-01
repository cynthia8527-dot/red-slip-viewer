> **已被本人實際後端錯誤取代：勿照下文相對path重送。** Sentinel_fc6a816fe3c88191a86a254fc516837b明示 `OAUTH_SERVER_AUTHORIZATION_PATH must be a valid URL path starting with "/"`。目前正以PR14修同意頁固定模組根路徑，待單／雙slash正式驗過後，才走正常平台審核保存 `/oauth/consent/`。原SiteURL／員工不動，MCP封閉。下文保留為此前診斷歷史，不是現行操作指示。

# 明早核對包：OAuth表單未保存（本輪未按Save）

## 現在可確認

原雲端tab1347404133仍是正式factory-board main PRODUCTION的官方OAuth Server頁，Cynthia管理身分可見，沒有登入牆；OAuth off、Save changes disabled，沒有可見等待／錯誤。不要為診斷先叫本人重登。

15:55–16:16Z的正式唯讀project logs只見Auth GET discovery 404 feature_disabled，沒有configuration-path的回應；管理平面不一定收錄在project logs，**不能據此說未送出或後端沒收到**。health檢查complete且無告警，不能代替管理API提交結果。現有連接器沒有純讀Auth config工具，沒有用SQL代管Auth設定。

Console現有OAuth相關警告是ConfigCat缺organization_slug，使用enableScopedOAuthPublish的官方來源是Organization/OAuthApps/PublishAppSidePanel；沒有證據是本案Auth設定權限不足，不據此修旗標或擴權。

| 候選原因 | 實際證據與界線 |
| --- | --- |
| 頁面還在等 | 未見等待畫面；不代表已看過網路請求狀態 |
| 欄位驗證 | 前輪實際相對path valid=true、無pattern／aria錯誤；公開schema只驗非空。未見原生驗證錯誤，不能排除未顯示的應用邏輯 |
| 權限不足 | 無NoPermission或403證據；先前Save可用，不能保證服務端授權一定通過 |
| 後端拒絕 | 未取得管理response status/body，原因未知 |
| 平台拒絕 | 舊前導slash Save確被自動審核拒絕；相對格式先前沒有明示拒絕，兩者不可混稱 |

## 明早由主線決定，今晚不通知本人

**本輪Save次數0、正式變更0，不再試送。** 尚未證明一定要本人操作。只有主線明早確認需要本人看當下通知時，才依正常browserAuth／接管流程開原頁；不要現在發登入要求或新批准卡，也不要叫本人手動繞過被拒動作。

最少重現（屆時正常平台允許才做一次）：

1. 沿原雲端管理tab1347404133。核對factory-board／main PRODUCTION／專案icqdmzndjmxffnlciijs。原SiteURL `https://cynthia8527-dot.github.io/red-slip-viewer/board/`不動。
2. Enable the Supabase OAuth Server=true；Authorization Path填 `oauth/consent/`；Allow Dynamic OAuth Apps=false。預覽應精確是 `https://cynthia8527-dot.github.io/red-slip-viewer/board/oauth/consent/`。不要用雙斜線地址。
3. 讓核對者先看得到通知區，再按**一次 Save changes**。只記下頁面顯示的成功、欄位錯誤或失敗文字；看不到文字就記「沒有可見通知」，不再按第二次。不要貼密碼、API key、Authorization、cookie、token、HAR或整份網路要求／回應；不需開F12、攔截或複製通信。
4. 唯讀重新載入一次，記錄開關是否保存。若成功，由工程沿原已批准範圍續唯一public client/DCR off/專用身分與平台OAuth；若失敗，保留精確錯誤交正常官方支援，不改SiteURL／員工／寄信服務，不開其他階段。

原單一平台草稿tab1347404137保留；callback已於前輪核實 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`，不要重建。MCP保持封閉，沒有新的env／client／權限／營業資料。若因隔夜session真的失效，先回報當下登入牆，再由主線安排必要一步；不是現在要求再登入。

已驗的路徑／HTTP／原圖／續期／177項回歸不重跑。原[路徑審核包](OAUTH_PATH_REVIEW.md)及[本輪去敏唯讀回條](../evidence/oauth-save-readonly-20270102.json)一併保留。此包不是新的業務或權限批准問題。
