# LearnCore 題庫

題庫以 Markdown 維護。執行 `npm run compile-bank` 會先編譯 TypeScript，再掃描 `database/packs/`、驗證資料並產生 `dist/packs/registry.json`、各科 JSON 及作答圖片。建置網站請執行 `npm run build`。發布時須保留完整 dist 目錄。

## 學測 111 至 115 學年度

| 題庫 | 111 | 112 | 113 | 114 | 115 | 合計 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 國文（國綜） | 37 | 37 | 36 | 36 | 36 | 182 |
| 英文 | 51 | 52 | 52 | 52 | 52 | 259 |
| 數學 A | 20 | 20 | 20 | 20 | 20 | 100 |
| 數學 B | 20 | 20 | 20 | 20 | 20 | 100 |
| 社會 | 67 | 66 | 64 | 64 | 65 | 326 |
| 自然 | 60 | 60 | 56 | 57 | 56 | 289 |

分科八科共 1,304 題。[逐卷紀錄](../docs/ast-audit.md)列出答案與原卷頁數。原卷圖表來自各卷 exam.md 的大考中心試題，權利歸原權利人。

學測六科共 1,256 筆，含 1,105 題客觀題和 151 題自評題，未包含國寫。題題有解析。答案比對與解題過程複核分開記錄，練習得分不代表正式級分。

新增題目依[大考中心歷年試題](https://www.ceec.edu.tw/xmfile?xsmsid=0J052424829869345634)整理。版面、上下標及特殊符號以原卷為準。詳見[詳解資料與審閱流程](../docs/solutions.md)。專案作者擁有權利的原創內容採用 [MIT 授權](../LICENSE)。第三方試題、選文及圖表依原來源條件使用。公開使用前請查核素材權利，參閱[智慧財產局說明](https://www.tipo.gov.tw/tw/copyright/692-105092.html)。

## 新增題庫

每個題庫的資料夾名稱只用英數、連字號和底線。題庫 ID 應永久保持穩定。每次發布修改後的題庫需增加 version，更動題目需增加 revision。

- `pack.md` 的 JSON 前置資料提供 schemaVersion、id、name、version、subject、examType 等欄位。primary 設定預設開啟的題庫。
- `curriculum.md` 的標題層級決定上下層關係，如 `# 物理 {#physics}` 下接 `## 力學 {#mechanics}`。章節 ID 不能重複，且不可跳層。
- `exams/<year>/exam.md` 提供年份、試卷名稱、來源、收錄題數。僅收客觀題的試卷須標 `objectiveOnly`。兼容原有數學 A 在試卷層定義 keys 的方式，同一題不得重複定義兩份答案。
- `exams/<year>/01.md` 或其 questions 子目錄放個別題目。JSON 前置資料置於兩行 `---` 之間，正文分為題目、選項、提示、解析。選項與提示可選。選項亦可寫入 response.options。
- `exams/<year>/materials/<key>.md` 放共用題幹。以 material 指向 key，同題組用相同的 source.groupId。
- `assets/` 放 PNG、JPG 或 WebP。檔名只用英數、連字號和底線。visualOptions 表示選項內容已包含於圖中。
- 個人題庫匯入格式見 [IMPORT.md](IMPORT.md)。外部格式與編輯用目錄各自有解析入口，最後共用資料驗證。

## 核對答案

在裝有 pdfplumber 的環境執行 `scripts/verify-ceec.py <資料夾>`。先將 30 份原卷與選擇（填）題答案放入資料夾，檔名採 `115-英文-Q.pdf`、`115-英文-A.pdf`，科目名稱依序為國綜、英文、數學A、數學B、社會、自然。工具按答案表欄位解析，逐題比對編譯結果，另核對已登記的原卷 SHA-256。這項檢查不驗證圖片構圖或章節分類。

### 保留核對證據

可將第二個參數指定為報告檔案，例如 `scripts/verify-ceec.py <資料夾> docs/answer-audit.json`。完成全部比對後才寫入，包含各卷的客觀題數、自評數、原卷及答案 PDF 雜湊、建置題庫雜湊與解析狀態。只對有登記 paperSha256 的題目比較原卷雜湊。取得新勘誤或更動原始題庫後應重新核對。

詳解與答案分別驗收。請勿將客觀答案比對成功當成詳解已複核。詳見[實測範圍](../docs/phase-1-verification.md)。

## 尚未安裝的科目

`catalog.md` 保存預設類別和考試入口。`outlines/` 提供分科數學甲、數學乙、物理、化學、生物、歷史、地理、公民與社會的瀏覽目錄。這些是編輯用分類，尚未逐條對照所有課綱學習內容。範圍可參照[大考中心 115 學年度簡章](https://www.ceec.edu.tw/files/file_pool/1/0q014502265656441471/115%E5%AD%B8%E5%B9%B4%E5%BA%A6%E7%B0%A1%E7%AB%A0v.2.pdf#page=15)。未安裝時不提供空白練習。
