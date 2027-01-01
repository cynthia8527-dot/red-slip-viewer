# 第一階段最新交接｜2027-01-02 台北00:05

**尚未正式接通。回歸已修且必要測試全過；同意頁及封閉MCP已裝，OAuth設定未成功保存。** 不要求本人重登管理帳號、不用公司機或家機，02–04階段仍暫停。

## 已完成且可核對

- 原 vendor-visibility 超時已定位：原生 dialog 的延後 close 事件搶回下一欄焦點／捲動。先以 source713c013真瀏覽器 red（預期 fItem、實際 fVendor），a998283改同步且冪等收尾，保留焦點與立即重開兩案例及原超時案例。完整177/177、0 fail、0 skip；真隔離Auth/mail/PostgREST/import及四模式重建success。去敏回條 `../evidence/headless-vendor-close-regression-20270101.json`。修正留PR10，不隨OAuth頁部署原員工HTML。
- 同版a998283 headless CI 53161231983 / job164622031108 success：11 focused、9 pgTAP、真Auth/Storage、原商品與月份頁、NULL待補不按0、日期/單位及舊價、兩類原圖/重送/hash皆過。正常session在15:54:33Z到期401後新程序續期可讀寫，OAuth另在15:57:36Z到期401後續期／撤銷400拒絕皆過。artifact18410192990 SHA256 `6b66b2155891f4f4364690155e1760a20ae21acf9eb133e79d62baf88c2c791e`。這是隔離平台，不是真Dot。
- 新同意頁另拆PR13只新增三檔；153/153、0 skip及四模式重建success後正常合併。正式main `baedfd6d2ffdb357d55e66330dee275cf687ed07`，Pages53162103491success；已在原雲端實際開 `https://cynthia8527-dot.github.io/red-slip-viewer/board/oauth/consent/`。client/callback未配置即隱藏登入表單。320/360/390合成渲染、固定身分/client/callback、員工storage不變皆有證據。原員工頁/config/SiteURL未改。
- 原正式專案新增 `factory-agent-mcp` v1，僅本次新函式；6檔source讀回完全一致，ezbr `0d0e6385bab05912726a68272160ae30d12a57dd7d757d834a214c8e5c2e1bce`。未新增環境值，未配置前封閉：實際匿名GET/POST/discovery皆503 `entry_disabled`。gateway verify_jwt=false供日後OAuth discovery；已測程式配置後仍每次官方Auth＋固定UUID/client＋12scope與非員工驗證，不是公開業務API。
- 16:02:54Z正式metadata：原專用UUID `a6d5c633-501a-4e5d-9852-32098949997a`，enabled=true/12scopes、employee/allowlist0、request/photo-stage0、OAuth client0。既有6函式版本/hash不變。此SQL只是管理設定盤點，不算日常專用身分成功。

## 當前卡點：OAuth設定

原23:34明確批准Sentinel_8d86f4082f388191be9d64de2a69af91仍有效，非欠原業務權限批准。正式相對path `oauth/consent/` 在官方UI提交未持久保存，reload仍off；未取得精確後端錯誤，不能編造原因或稱成功。

依官方文件/原始碼確認前導path `/oauth/consent/` 與原SiteURL經Auth TrimRight組合，實際仍是已上線單一 `/board/oauth/consent/`；Studio只用字串相加而預覽雙斜線。此格式兩次被自動安全審核拒絕（第二次僅在新無副作用組合檢查及批准原訊息重核後送正常審核），理由預覽可能中斷OAuth。依審核指示採相對path的最後一次官方提交仍未保存。已停止全部送出、未走API或取管理token。

最終重新載入UI off/Save disabled，公開 discovery16:05:17Z是404 feature_disabled。尚未建任何client或私人plugin，沒有正式OAuth session。詳細證據 `../evidence/headless-formal-rollout-20270101.json`。

## 下一步與保留的入口

先由主線處理上述路徑格式審核／官方設定保存卡點；不要再重問12scopes或管理登入。若確需追加確認，只問此次官方path格式及預覽差異的精確平台審核，不要求本人繞過。

原雲端管理tab1347404133、平台草稿1347404137、函式設定1347404138、實際同意頁1347404139已保留。平台草稿callback仍 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`；不可重建猜新callback，正式建單一public client前再讀目前值。DCR保持off。管理session已可用。

OAuth正常保存後，建唯一public client/精確callback（不產secret），填同意頁公開config，僅新增本函式4個public綁定env（enabled/user/approval/client；照片origin預設空），完成原私人平台OAuth。本人必要時只做一次專用帳號正常登入同意，不重做管理登入。再實驗正式唯讀、實際到期續期、免桌面新Dot及真附件；不拿真營業資料試寫。不宣稱已可正式上傳。

未定價nullable/dispatcher/原員工顯示候選尚未正式部署，不藉OAuth核准混入。實際Dot附件的宿主origin尚未核對，空名單先拒絕；CI原圖只是合成本機host。

## 精確回退

新函式目前就封閉，可保持停用；後續如已啟用先將本專用env enabled=false，撤唯一client同意/平台連線。僅移除本次三檔同意頁（先核未有後續編輯），其前main為91e8f76482af99c3609267ea18f8d153b28fd8f4。要停身分用已備revoke-approved.sql綁此UUID與原批准單列enabled=false，留request/photo audit。原政策結構、業務、舊價、歷史原圖與備份排程保留；不整庫覆蓋、不填0、不硬改NOT NULL。
