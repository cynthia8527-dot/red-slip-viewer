## 09:05 新原始bytes候選隔離通過，正式未部署

依本輪新委派另做受支援來源的原圖JSON傳輸，原fileParams/URL拒絕及allowlist不變、不自動fallback。實際原Drive授權資料夾PNG88bytes/JPEG94357bytes，工具直接取完整b64_string且不輸出到模型/對話；候選同MCP/同專用身份與12scope，新增只讀check及受原照片scope限制的bytes upload。原圖byte/SHA、重送、舊圖與價格歷史、失敗staging還原及撤權在隔離RLS全過。10個聚焦測試本機與CI53227317802均0fail/skip；Auth/Storage為明確adapter，非正式新工具驗收。

新mode off/inspect/upload預設off，後續可先只核可inspect做無正式寫入的真正平台容量試驗；這輪未部署、未改正式env/權限/資料/Storage、未建正式合成試件。ChatGPT直接附件仍現有Codex本機path限制；此候選只解原群已落存Drive等合法原始bytes，不硬套Library渲染圖。完整方案CONNECTOR_BYTES_PROPOSAL.md，實際原圖隔離回條../evidence/connector-original-byte-isolation-20270102.json。原到期驗收仍由主線追，第2–4階段不先開。

## 08:40 檔案入口實核：讀取可免電腦，上傳目前的Codex介面仍要求原檔路徑

本輪未附加任何電腦、未開瀏覽器；正式factory_profile在00:40:09.896Z實際成功，固定UUID／dedicated-scoped／12scope與原到期時間不變。已完成的跨對話真價格／原圖讀取不重跑，沒有叫本人登入。

實際factory_photo_upload的photo schema是string「absolute local file path」。官方原生ChatGPT fileParams與Library selector確實支援受授權附件，但公開Codex橋接實作會把這種欄位轉成本機路徑，執行時解析單一selected environment、讀原始bytes、由平台上傳並注入file object。原服務fileParams四欄schema符合官方契約；不能把模型端顯示string誤判為服務schema壞掉，也不能把Library ID或網頁URL塞成path。這輪可用工具沒有thread_management附件掛載操作；Library materialize是取回workspace原檔，不是把photo變成file-ID參數。

因此不能承諾當前Dot工具完全無電腦即可收圖上傳。可用的既有方式是背景雲端工作環境materialize原圖／核SHA→交官方fileParams上傳，不用開Chrome或員工網頁、但仍有電腦依賴；原生ChatGPT app對話直接選聊天附件是官方支援的另一宿主路徑，尚未在本案完成端到端實測，不拿文件當成成功。

尚未觀測到本次實際host注入的upload origin，精確名單未改；沒有收集簽名URL或憑證，沒有用Library下載端點猜host。沒有合法file-ID直傳參數，故未用假path／重編碼圖硬試。要取得可信origin和原檔hash而不寫正式資料，可在原MCP準備受同一UUID/client與既有scope限制的唯讀檔案檢查（只回origin／允許狀態；核准origin後回MIME/bytes/SHA），再用真正native附件或既有背景worker測一次；目前此檢查工具尚未實作/部署，不宣稱可用。

去敏schema、實際profile及官方來源見../evidence/file-ingress-capabilities-20270102.json。本輪正式試件/業務/Storage/權限/新授權均0，沒有需本人重新登入的步驟。第1階段附件與真續期仍未結案，第2階段不先啟動。

## 08:26 正式專用連線已接通，root已免桌面讀回；續期／附件仍待驗

本人已完成同意。官方Auth授權POST200及OAuth token200，平台Primary已記openid/email/offline_access。root實際用正式factory_profile在無電腦主對話讀到固定專用UUID、dedicated-scoped、12scope、issue1798849554/expiry1798853154（台北09:25:54）；不是管理SQL。停止所有新授權及密碼要求。本輪重新附加原雲端，只讀恢復的原tab到ChatGPT Plugins，沒有按鈕、重建或導航打斷本人。

原始合成彩條PNG已保存Library，22480bytes/SHA76bbb937891e3fa08b97d1c75d963b9c50ee28a70a428694c0ad252b49ce0723，非登入截圖。精確ID、續期後免桌面核對時間、最小自有試件與不可刪歷史的回退、file-origin空名單待核，均在FORMAL_ACCEPTANCE_NEXT.md／../evidence/formal-connected-fixture-20270102.json。本輪正式業務寫入0、員工/權限改動0；實際跨expiry、新Dot／原圖上傳讀回仍未驗，不宣稱整個第1階段完成。

同時已定位vendor測試的等待條件不足：舊CI152/153於讀空writes[1].body失敗；本機原案例6次及CPU4倍1次皆過，不能假裝舊CI完整時序已還原。純合成延後按鈕事件100ms，舊等待enabled會提前過關，重現同類undefined.body、零請求／無alert／貨品正確。只改測試先等指定shipment POST200、再等按鈕及精確請求1/2筆；原所有斷言、timeout保留，正式HTML不改。相同fault修後4次pass；PR16/source6200a58，CI53223522051/job164819596446新增聚焦步驟、153/153離線0fail/0skip及真隔離Auth/mail/PostgREST/import皆success；PR CI53223544607亦success，rebuild53223544508四模式全success後才合併。正式main9ebfe467只改測試/CI，沒有員工HTML或資料改動。去敏回條../evidence/vendor-request-sync-20270102.json。

另main的Full rebuild53221987354 fresh失敗在映像registry rate limit及54322埠被占、尚未跑到測試，其餘3模式成功；不是OAuth或vendor失敗，沒有盲重跑全套。後續正常PR16 CI四模式皆過，保留兩次結果差異。

## 08:19 最新：已找到並修正第二次專用登入被同意頁誤拒的根因

本輪不是重演舊請求404。00:09後官方Auth只讀核：2次password token200、getUser200、authorization details200，然後local signout204，沒有approve請求。固定唯一client的該授權pending、approved_at空、UUID/callback/resource全對；實際scope是 `openid email offline_access`。同意頁allowlist遺漏offline_access，load階段便拒絕並登出，不能把這誤報成密碼錯誤或本人未按。本人原08:14說重新輸入／讓代理按時，原雲端恢復後tab已換ID且回登入畫面，沒有可直接按的有效同意狀態；未讀任何密碼、沒有盲按。

只修新同意controller允許已批准持續登入所需offline_access；固定身分/唯一client/精確回呼/明示同意不動，admin、phone、factory.write仍拒絕，不新增十二項業務權限。PR15 main7935c76；精確測試先red後green，本機5/5。CI53221863703/job164814170191成功，實際HTML/同controller以正式同scope跑單雙路×320/360/390共6組、approval前零自動同意及員工storage不變皆過。artifact18435035441，hash036e02f32717a2ebd8ee851010ad58e0d50854e9c85284e7299d67f159d8371a。必要OIDC公開JWKS1筆ES256已核，未讀私鑰。

Pages53221986398已success，正式公開controller HTTP200/hash2aecb668623ffe553625b066edfa3c43a74165e80ee3872d8ad5fc65da32cd2f，offline_access及原固定身分/client/回呼與明示同意保護皆實際讀回；新OAuth實際同意仍未驗，不可提前說完成。上一筆授權expires_at台北08:21:05，不能重送已過期頁；正式發布後需由既有私人plugin產生新請求，用專用身分完成正常同意。第1階段仍缺平台連線/正式讀取/續期/新Dot與實際附件，不讀token、不改營業資料，02–04仍停。精確去敏證據 `../evidence/oauth-refresh-scope-fix-20270102.json`。回退只回復此controller的一項allowlist；需停入口先關FACTORY_AGENT_ENABLED，不撤員工或業務權限。

## 08:08 最新：專用密碼登入成功，舊OAuth授權請求失效，平台尚未接通

2027-01-02 00:04:41.117482Z（台北08:04）固定專用UUID的Auth last_sign_in_at已更新；同時段必要Auth日誌只讀核到 password token POST200、getUser200、authorization details GET404／`oauth_authorization_not_found`、local signout204。這證明本次安全輸入的專用密碼登入成功，不能叫本人更改密碼或說密碼錯誤；後續失敗是舊授權請求已找不到。安全輸入等候約7小時，過期很可能但未另證明確切失效原因，不編造過期時間。

原私人plugin仍在且實際顯示 **Continue connecting app**，不是已連線。已回到該既有入口，不重建client/plugin，不重試憑證、不取token/密碼。需要本人可當下完成時，由此按Continue發起新授權並一次安全登入／同意，避免再讓短期授權頁等候數小時。原管理登入、OAuth儲存、唯一client、12scope與匿名401結果保持；尚未取得平台token，正式免桌面讀取、續期、新對話與實際附件仍未驗，第1階段不宣稱完成。日誌回條已附在 `../evidence/oauth-connect-ready-20270102.json`，未保存authorization_id、request ID、cookie或秘密。其他階段不動。

## 最新：OAuth已正常保存，單一client／平台入口已建，待專用登入

本人畫面揭示相對path被後端拒絕，不再未知。PR14僅修已發布同意頁3個import至固定 `/red-slip-viewer/` 根路徑；5項相關測試0fail/0skip、單／雙路×320/360/390共6組，authorization_id、無關next拒絕、固定approve/deny回呼及員工storage不變全過。正式兩路實際Chrome與HTTP已驗，hash `4ec1426893747d3b5478daadb93f9d6b2b83f6035943bb9667821e21f44ec310`、必要模組200，不再破圖。source02c4ab8、merge7f1868f、CI53167058416、artifact18412656337。

帶新證據走**同一官方UI正常審核**，`/oauth/consent/`已保存、reload仍enabled=true/DCR=false、SiteURL原值不變。公開OAuth discovery200。唯一public client `64d8adda-fb1e-4c76-bd4c-3c455d4be798`（未產secret），唯一URI仍 `https://chatgpt.com/connector/oauth/P8M_jDTQxKRs`，平台在恢復後重新讀出相同值，未猜URI。

main ac930a7僅把公開client/callback綁到原config，Pages53168029338success／HTTP讀回正確。正式同意頁單一來源是 **board/oauth/consent/index.html@main**；PR10較早agent/headless/consent/index.html候選仍屬歷史，勿拿舊相對路徑覆蓋正式修正。

16:44:12Z正式只讀核：原專用UUID非員工/allowlist0、authenticated/email confirmed、原12scopes enabled、business request/photo-stage0、OAuth client1。只新增4個本函式專用公開綁定env，未讀舊secret值。16:46:06Z已存，實際MCP metadata200，匿名POST401且有Bearer challenge，沒有任何匿名業務存取。這是**必認證受限入口**，不是開匿名寫入；沒有正式業務試寫。照片host名單仍空，真附件未驗。

私人平台plugin `plugin_asdk_app_6b37d8d319fc81918253e80ec6081e46`已建，名「辰峯工廠專用後台」，normal OAuth discovery成功、public client none、base openid。Continue已真正導至原GitHub Pages專用OAuth頁，先前快取空config以正常reload一次後已顯示「專用密碼」遮罩欄位。現在待剛建立專用帳號的一次正常登入／明示同意，**不是再登入管理Supabase**。不讀或代填密碼、不保存token，refresh只歸平台。

新證據 `../evidence/oauth-connect-ready-20270102.json`。還未實驗正式專用登入、真正新Dot／platform refresh保存及跨到期、真Dot附件，不可宣稱第1階段完成。原隔離續期／兩類照片已過證據不重跑，02–04仍停。回退：本函式FACTORY_AGENT_ENABLED=false即停，撤唯一client同意／平台連線；必要時OAuth off，僅此grant可單獨撤回，保留員工、業務、舊價與歷史照片。

## 00:32 已取得正式後端明確錯誤（覆蓋下列未知／相對格式建議）

本人實際畫面Sentinel_fc6a816fe3c88191a86a254fc516837b已核實回報：`Failed to update OAuth server settings: OAUTH_SERVER_AUTHORIZATION_PATH must be a valid URL path starting with "/"`。因此相對path雖原生valid，**正式後端拒絕缺首slash**，不再是未知，也不可再叫本人按相對格式。

只修已批准新增同意頁的三個import為固定同origin `/red-slip-viewer/` 根路徑，令單／雙slash頁載入同一controller/config；不跳轉、不丟authorization_id，不接受next或改SiteURL／員工。最小PR14 source02c4ab8，匯入契約先red後green＋控制器4/4通過，6組合成瀏覽器增量CI進行中。測過及正式兩路驗證後，才用新證據按原23:34批准走正常審核保存必須的 `/oauth/consent/`。不是讓本人代繞前導格式拒絕；本人接管未交還前不改頁。MCP維持封閉。

## 00:21 唯讀保存診斷／明早核對包

本輪Save 0次、正式變更0、未重跑測試。現有官方頁可用且無登入牆，off/Save disabled，沒有可見等待或錯誤。正式15:55–16:16Z project logs無configuration回應，只見Auth discovery404 feature_disabled；無紀錄不代表管理後端沒收到。health complete且無告警，不等於保存正常。現有console的enableScopedOAuthPublish缺org-slug警告屬Organization OAuth發布功能，沒有證據是本案權限不足；不改旗標。

目前仍不能判定管理頁應用邏輯、傳輸、服務端欄位／授權何處失敗。沒有取憑證、自由文字日誌正文或攔截通信，也未用API。已備 `OAUTH_SAVE_REPRO.md`，由主線明早決定是否需本人看**同一官方頁一次Save的通知文字**；今晚不叫本人重登、重複批准或手動繞過。去敏回條 `../evidence/oauth-save-readonly-20270102.json`。MCP封閉、OAuth off，其他階段停。

## 00:15 新增唯讀路徑診斷（覆蓋先前僅以組合邏輯判斷的部分）

實際GET：單／雙斜線頁皆200、3854bytes且同hash，但沒有301/302；雙斜線原URL保留。依瀏覽器URL規則解析原相對import後，單斜線三模組皆200，雙斜線三模組皆404。原雲端Chrome亦見單斜線進「連線尚未就緒」，雙斜線卡「正在確認連線…」。因此直接開雙斜線預覽確實有模組故障，不能以首頁200說沒問題。

官方文件使用slash-prefixed例子；CLI已驗的Auth v2.196.0原始碼會去掉SiteURL尾slash，再在path缺slash時補上，兩種path都產生**單斜線正確頁**。Studio預覽則僅字串相加。這是官方來源／純計算證據，正式hosted Auth版本和真OAuth redirect仍未驗，不能混稱。

相對path在實際未送出表單原生valid=true/aria-invalid=false、無pattern、Save正常submit且enabled；公開Studio schema只檢非空。帶上述新證據及重核23:34原批准，依正常審核只補一次相對path提交，同步等待官方成功／失敗回饋20秒，沒有取得任何訊息、沒有明示自動審核拒絕；重新載入仍off。不能把未保存擅自歸因為原生驗證或平台拒絕，也不能宣稱後端400/500。已停止試送；下一步需這次管理端提交的非敏感status/error，非讓本人重登或重複批准。

新去敏證據 `../evidence/oauth-path-diagnostic-20270102.json`，精確設定／風險／下一步 `OAUTH_PATH_REVIEW.md`。本輪沒有新增正式部署、帳號、權限、env或營業資料，MCP仍封閉。原平台callback已再次唯讀核對不變，草稿保留。尚未證明需要本人操作，暫勿打擾本人。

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
