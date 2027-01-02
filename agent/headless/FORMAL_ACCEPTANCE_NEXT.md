# 正式免桌面續驗｜同一專用身分

已成功連線，不再開授權、不再叫本人登入。先前新頁在原雲端恢復後tab1347420520已自行回ChatGPT Plugins；本輪只讀、未按或新建授權。原公司／家機未用。

## root已證明與仍待證明

root在無電腦主對話實際factory_profile：固定UUID／dedicated-scoped／12業務scope。issue1798849554，expiry1798853154，台北09:25:54。官方Auth POST授權200、OAuth token200，平台Primary已記openid/email/offline_access。這是正式連線，非管理SQL冒充。

09:26:10以後，由另一實際Dot對話直接用同一connector factory_profile，核固定UUID和12scope不變、issue/expiry向後更新，並讀一筆已知原資料。保存去敏profile前後時間；不要輸出token或再登入。若平台仍用未過期的新token，依其實際expiry延後驗，不把新程序當跨到期。可讀必要官方Auth token路由status作佐證，不讀payload。root主對話已不同於工程對話；額外新對話實際呼叫仍需留回條，不能拿CI模擬代替。

## 本輪選定原圖

已保存的 `FACTORY-AGENT-SYNTHETIC-ONLY-640x480.png`：Library `libfile_fde3_f-201a4c454188819192f0e826ee277b78_7dce1dee57948191932291191ef52e0b`，file `file_00000000b78492129cf49fb9924d2954`，v0，PNG640×480，22480 bytes，SHA256 `76bbb937891e3fa08b97d1c75d963b9c50ee28a70a428694c0ad252b49ce0723`。原已用純合成彩條圖位元組不改，只加清楚副本檔名；不是登入錯誤截圖、真人或真商品照。

由平台選擇此Library檔並注入factory_photo_upload的photo參數；不要手寫download_url、拿Library網頁網址代替，或重建base64／截圖重編碼。

## 圖片安全前置（尚未完成）

原正式函式file origin allowlist仍空，會先拒絕附件，不表示OAuth過期。先從本次平台選檔的受支援metadata核實實際HTTPS origin，只保留origin，不保存／回傳簽名URL。沿已批准照片入口，在正常平台審核允許下只加該精確origin；不能通配、加轉址、轉送Authorization/cookie或換公開圖床。若平台無法提供可信origin，停受影響附件，不先造商品。

## 最小合成商品照片方案（本輪只準備、未執行）

只用全新自有、明確標記的合成試件；不得借DL-005或任何真客戶／商品做測試。標記統一 `ZZ-AGENT-E2E-SYNTHETIC-20270102`，note/process_notes註明「合成連線驗收，非營業／不可開單」。所有request_id生成一次並保存於原安全執行回條，未知結果先讀回，不換ID重送。

1. 真寫之前先核既有最近成功備份回條及本次試件的精確基線；不取秘密、不整庫匯出、不改daily/monthly排程，也不把既有partial備份稱成整站可還原。root依原批准核試件留存範圍。若已有專屬合法合成試件，讀精確UUID、updated_at、原照片path；否則最少新增同標記廠商和商品。正式現版product.create仍要求真數值測試單價、單位、生效日，可用純合成1.23/kg、2027-01-02，不能填0假裝缺價。未定價nullable候選尚未正式套用，此題繼續保留隔離證據，不混裝遷移。
2. 用新商品、previous_storage_path=null和上圖呼叫factory_photo_upload一次。保留同request_id重送一次確認replay及同一storage_path，沒有重掛／新照片筆數；不覆蓋歷史原圖。
3. 同一正式connector執行photo.read，必須得到size22480、上述完整SHA，及平台能顯示的原圖；不只比縮圖或工具回成功字串。
4. 商品文字update省略全部價格欄，核現價、歷史價不變。原員工商品頁實際讀回另留證據；未到該畫面不得說員工頁已驗。
5. 回退僅把自有合成商品is_active=false及自有合成廠商is_hidden=true/is_active=false（更新前先讀updated_at）；保留標記、價歷史、已掛原圖和稽核。這不是刪除／零足跡回退。若不能接受合成試件留存，就只做隔離寫入＋正式唯讀，不能以管理SQL刪照片清帳。

先不建立正式進出貨試件，避免污染待辦與月底帳。貨件照片已在隔離／hosted TEST驗過；其正式照片真通路須合法專屬試件或實際交辦後再驗，不能把商品照片通過當成貨件也過。

## 停用

必要時只將本函式FACTORY_AGENT_ENABLED=false，撤唯一client／平台同意，或單獨撤此UUID grant；不動員工、真實資料、舊價及歷史原圖。02–04仍停。完整來源與去敏回條見../evidence/formal-connected-fixture-20270102.json。
