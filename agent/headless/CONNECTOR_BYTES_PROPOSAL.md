# 原始 bytes 傳輸候選｜未部署，等待本輪核可

這是獨立於文件選檔的明確候選；不自動在既有URL/檔案拒絕後改走它。只取既有授權來源的完整原圖，不接受Library渲染圖、網頁URL、簽名URL、手寫/重建圖像。新程式留隔離分支，正式函式/權限/資料/Storage完全未改。

## 兩條路徑分清

- 本輪實際來源是原私人熱處理記錄區的既有合成測試PNG/JPEG，經Cynthia原Drive connector `fetch(download_raw_file=true, include_base64=true)`取得完整b64_string；未新增任何Drive授權、未改分享或原檔。另外已確認已配對群有line_group_original_part(claimId,eventRef,ordinal)唯讀原圖分片工具，不會claim/ack；但缺本輪已知圖片的既有回條refs，因此不猜、不為測試take新claim、不動配對。這輪真正取回與驗過的來源只列Drive，不宣稱直接LINE原圖或新群自動存圖通過。
- 原生ChatGPT官方fileParams/Library selector支援附件，但此Dot的Codex介面仍轉成本機路徑；Library image_file渲染圖不保證原bytes。新bytes工具不是讓這條原路突然免電腦；它只讓已由合法connector取得的原始bytes經普通JSON參數傳送，無fileParams標記/本機path/下載URL。

## 候選介面

同一原MCP、同一專用UUID/client、原12業務scope。新 `factory_photo_original_check(original)` 只驗格式/大小/原bytes與SHA，不寫業務或Storage；需要既有photo.read。新 `factory_photo_upload_bytes(operation, original)` 需要該照片種類原有photo.product.upload或photo.shipment.upload；photo operation、request_id、previous_storage_path沿既有schema。

original只有bytes_base64、size、mime_type及sha256四欄；檢查時sha可省，上傳時必須為檢查回條的64位SHA。Base64須完整且canonical，解碼size相同，PNG/JPEG/WebP簽名與MIME相同，最高10MiB。沒有URL、SQL、Auth、role或金鑰參數。重新計算SHA在任何prepare/staging前完成。沿用原scoped client的reserve/upload/commit、同request_id重送及僅自有未掛失敗暫存清理；不新增DB表/政策/授權scope。

`forward-drive-original.mjs` 是不依賴Node/檔案系統/crypto全域的純JS工具間串接：核已選定file_id與parent_id、讀回原b64_string/size/mime→只讀check→把同一字串與check回條SHA交upload。不要text整個Drive結果、不要把b64拼到聊天提示或回條。來源存取授權由原Drive connector執行；MCP驗完整性及目的權限，不冒稱能獨立驗Drive帳號/來源證明。

## 關閉、只讀驗收及上傳

候選新增單一env `FACTORY_AGENT_CONNECTOR_BYTES_MODE`：
- 未設/off/未知值：原4工具保持，新2工具不列出且拒呼叫。
- inspect：只列出新check工具；新bytes upload不列出且403。原已批准4工具及其12scope不變，不能稱整個帳號唯讀。
- upload：列出check/upload兩工具；仍逐次原Auth、固定UUID/client、非員工及scope驗證。

這輪沒有設定任何正式env或部署。後續最小核可可只包含：用候選7個server檔正常更新既有factory-agent-mcp，加MODE=inspect（不部署PR10的其他頁面、consent候選或pending-prices.sql）；不動OAuth/client/員工/DB/Storage或原file-origin名單。先以無電腦新對話、同一正式專用身份跑PNG88bytes與JPEG94357bytes的check，核下面SHA及真正平台參數容量；check不寫資料。既有原圖取回已證明可由官方Drive工具完成，但正式新MCP工具呼叫因尚未部署，不能先稱已通。

核可範圍確定後才可轉upload，且只對實際交辦的合法目標/照片，或另外明確核准可留存的合成試件；本輪不建立任何正式廠商/商品/貨件。

## 已跑到的證據

實際原PNG24×24：88bytes，SHA161d0bdb3c113d3dc9cb934ae740a1fa3bc4058f70694b3878d832671a94d90f。
實際原JPEG1199×1365：94357bytes，SHA247815768d4f1f44dda92d543a6b60374518947bbd603587cfccf3d5db6c0538。
兩者以原圖decode驗格式後，在隔離candidate MCP→真PostgreSQL RLS/PGlite→既有staging→Storage byte adapter→同入口photo.read逐byte與SHA相同。商品/貨件重送不重掛，舊照片及價格/歷史不變，失敗stage retired且無半套reference，撤scope拒寫。Auth與Storage HTTP是明確adapter，不能冒充真hosted Auth/Storage。原12scope及fixed client錯誤拒絕另有聚焦回歸。

新增聚焦測試本機及CI53227317802/job164831913924均10/10，0fail/skip；未手動重跑舊15價格日期全集或到期全集；原倉庫既定push CI若自動觸發另記，不把它當成新bytes通路證據。純工具間helper另在functions V8以實際Drive原字串和隔離callbacks驗過，沒有Node/crypto/atob/TextEncoder或本機path依賴；callbacks不是已正式註冊工具，不稱正式成功。

## 容量及平台界線

服務端單張10MiB、JSON RPC既有15MiB上限；本輪實際隔離JSON大小見去敏回條，正常94357bytes JPEG已過，平台端新工具的參數容量/審核仍未知，不能宣稱10MiB正式可用。開發時一次約126KB終端輸入被平台以太大難審拒絕；依工具指示用小段、無回顯輸入才完成原圖測試。這不是正式MCP拒絕，也沒有為它新增分段後台/表/權限。若新MCP容量實測需要分段，再具體設計原子、有界、可撤銷的協定；不拿記憶體Map假裝Edge跨實例持久化，不盲重試或繞過平台拒絕。

## 回退及仍缺項

先MODE=off即可撤掉新傳輸，保留原4工具；必要時還原既有函式v1。沒有新DB結構需退、沒有正式合成業務資料或照片要刪。已掛歷史照片與舊價不刪。

仍缺：正常批准後正式check容量/無電腦實證、新工具實際hosted Storage上傳/原圖讀回（須合法目標）、正式跨到期回條。ChatGPT直接附件的舊宿主限制保留，第2至4階段不先開。官方文件與Codex橋接來源見file-ingress-capabilities-20270102.json。
