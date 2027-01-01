# LearnCore 逐題解答與審閱

## 建置與核對

建置時由 scripts/build.mjs 將每道題的題幹與解答分開。題庫頁分列已有詳解、已複核詳解和已比對官方答案的數量。作答後只要求當題的解答。自訂題庫保留原作者內嵌的解答，不套用內建核對結果。

核對來源是工作區保存的大考中心答案 PDF。先建置，再執行 `python scripts/verify-ceec.py <本機原卷目錄> docs/answer-audit.json`，最後重新建置與執行 `node --test tests/split-content.mjs`。核對腳本需要 pdfplumber。原卷目錄僅供本機使用，部署保留核對報告。答案有差異時應先對照原卷與勘誤，未釐清前不得手工補上核對標記。

## 解答檔 v1

路徑為 `packs/content/<bank>/solution-<questionId>.json`。舊版整包離線轉換與建置共用 scripts/solution-record.mjs 的資料生成函式。

| 欄位 | 定義 |
| --- | --- |
| schemaVersion、bank、questionId、revision | 格式版本、題庫、題目與題目修訂。id 為相容舊檔的題號別名 |
| solution、solutionVersion | Markdown 正文及其 UTF-8 SHA-256。內容變更會更新版本，題目 ID 保留 |
| status | answer-key 表示僅答案。draft 表示未複核的詳解。reviewed 表示已完成推導複核，本批為 AI 複核，非教師審定。僅核對答案不會提升為 reviewed |
| answerVerified | 客觀題答案欄位與該年度核對報告相符。自評題為 false。未驗證內文推導與最新勘誤 |
| answerPdfSha256、answerUrl | 核對所用 PDF 雜湊與題庫記錄的官方答案網址。自評題為 null |
| source | kind 分為 answer-key、local-draft、answer-checked（僅答案已核對）、local-reviewed（已複核推導）。origin 為資料來源說明，version 為來源題庫版本。author、license、reviewedAt 尚無明確證據時為 null |

專案作者擁有權利的原創詳解統一適用 [README 的 MIT 授權](../README.md#授權)。單題來源欄位保留個別來源資料，第三方內容依各自授權。

整包 SHA-256、版本、年度和題數都須符合 docs/answer-audit.json，該卷才會取得答案核對標記。來源不明的授權不能推定為 MIT 或 CC0。資料比對不提供外部簽章。瀏覽器缺少 Web Crypto 時可讀解答，但不顯示核對徽記。

## 離線草稿流程

1. 在建置後執行 `node scripts/solution-tasks.mjs missing`。可改用 review 重新獨立解題，或於模式後加上題庫 ID。標準輸出為 JSONL，任務含題圖雜湊，排除原有答案與詳解欄位。
2. 每筆結果保留 packId、packVersion、questionId、revision、inputHash，新增 answer 與 solution。客觀題 answer 使用字串陣列，自評題可留空。solution 為非空白繁體中文 Markdown。每筆一行。
3. 使用 `node scripts/check-solutions.mjs < drafts.jsonl > checked.jsonl`。資料留在本機，不會寫回正式題庫。題號重複、輸入雜湊不符或缺少正文會拒絕整批。多選忽略順序，選填依欄位順序核對。
4. 結論不同標為 disputed。相同或自評題保留 draft。matchesBank 僅指與題庫的答案欄位比對，自評題為 null。工具一律保留 answerVerified 為 false。人工核對公式、單位、圖表、選項推導、結論及授權後再決定是否更新原始 Markdown。

## 111–115 學測整合紀錄

六科 30 卷共有 1,256 題，含 1,105 題客觀題及 151 題自評題。五份國寫原卷另計。五年度共 35 份上傳原卷逐檔 SHA-256 與本機大考中心試卷相符。檔案相符無法證明題幹轉錄正確。

111、115 數學 A 全卷共 40 題經 AI 逐題複核，尚未經教師審閱。其餘 1,216 題維持草稿，其中 1,069 題已比對官方答案、147 題為自評題。

91 篇考點文章透過題目概念標籤雙向連結。115 數學 B 第 2 題補入金融與數學模型，111 自然第 23 題改連生物科技，多考點題由 605 增至 606。CI 檢查雙向連結及離線清單，文章內容仍需逐篇審閱。

## 複核標記的適用範圍

內建題庫顯示 AI 複核數量。自訂題庫的 reviewed 僅為作者聲明，管理頁、作答及回看畫面均標示來源，匯出時保留作者填寫的原始欄位。

[複核內容基準](review-baseline.json)包含 7efb40f 既有 21 題及後續複核的題目，供後續變更比對。此基準沒有補做歷史審閱，也不能證明當初的審閱日期或正確性。每筆以題庫 ID 和題目 ID 定位，使用 scripts/review-fingerprint.mjs 計算包含完整題目、答案、詳解、題組材料與附件的 SHA-256。僅調整物件欄位順序也會觸發檢查。

CI 的 tests/split-content.mjs 會阻擋內容變更後仍沿用舊標記、缺少基準的新標記和已失效的多餘基準。修改後若尚未重新審閱，應將該題改回 draft 並移除對應基準，更新數量測試與文件。重新審閱後才可記錄該題的新指紋，不可為通過測試直接整批更新。

## 111 學測數學 A 第 2–20 題

本次以 8300b8b 為修訂前基準。對照大考中心試題第 1–6 頁、答案檔與非選擇題評分原則，重新推導並改寫 19 題。第 1 題沿用既有紀錄。題號、評分欄位與作答修訂號維持不變。

- 第 2–6 題以換底、投影、等比中項、條件機率與垂線逐題求解。第 3 題另以重繪座標計算五個投影標準差，最小的是選項 ⑤。此數值只用來檢查重繪散布圖。
- 第 7–12 題逐項論證。第 9、10 題補入反例，第 12 題另構造能達到其餘選項的多項式。
- 第 13–17 題核對十連抽次數、代回聯立方程、相似面積比、平面法向量與最大體積的等號條件。
- 第 18–20 題依三邊長求兩端極角差。第 19 題補回斜線作圖要求與四段邊界的畫法，第 20 題分開推導第一象限及總面積。第 19、20 題仍須自行作圖或列式核對，未提供自動給分。
