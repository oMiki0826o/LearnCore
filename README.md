# LearnCore

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Tech](https://img.shields.io/badge/stack-TypeScript-lightgrey)
![Node.js](https://img.shields.io/badge/Node.js-24.24.0-orange)

[中文](#中文) | [English](#english)

---

## 中文

[第一階段與長期 Backlog](docs/master-backlog.md) · [驗證紀錄](docs/phase-1-verification.md) · [更新日誌](CHANGELOG.md)

練習中可連按「上一題」，也可點右上角題號跳到已作答、跳過或正在寫的題目。改選後按「確認答案」，系統會以最新結果計分，不增加作答次數。只想往前看時，點「不修改，下一題」即可。練習結束後只能回看。重新載入後保留分數，但原先填寫的選項可能不會顯示。

匯入模考題庫後，可從「練習」的對應科目進入，或到「歷屆 → 模擬考歷屆」依年份選卷。學測與分科模考共用這個入口，與正式考卷分開。

在「設定」展開「＋ 匯入題庫」可選用 JSON、Markdown ZIP 或題庫網址。支援「選擇資料夾」的瀏覽器也能直接匯入解壓後的資料夾。請選擇直接包含 `pack.json` 或 `manifest.json` 的那一層，結構與 ZIP 相同。ZIP 本身、解壓內容及資料夾各限 64 MiB，單一 JSON 上限 88 MiB。每包最多 20,000 題。預覽後再確認儲存。點內建科目進入詳情，下載後可離線讀取試卷、題圖與解答。展開科目下的章節樹可直接選擇練習範圍。

在「設定 → 自訂題庫」點選卡片，進入詳情頁底部即可移除題庫。有保留舊版本時，也可以選「還原上一版」。兩項操作都會先請你確認，並保留學習紀錄。

製作自訂題庫時請固定題庫和題目的 ID。若出版識別碼必須更名，新版可填入 `"previousId": "old-bank"`（v1 放根層，v2 放 manifest），並提高版本號。已安裝 old-bank 的裝置會在預覽時顯示沿用提示，確認後保留原本的本機 ID，同題號的舊紀錄可繼續查閱。後續各版請持續提供原始 previousId。若新舊兩份已同時安裝，請先備份再整理，不會自動合併。題號也變更時不推測對應關係。

在「設定」打開「本機備份與還原」，點「下載備份」即可，不必選格式或解壓縮。手機支援檔案分享時，可在系統選單選擇儲存位置。確認檔案存好後，點「我已確認檔案存好了」可重設 30 天提醒。備份未加密，請妥善保管。更換裝置前請確認檔案已存妥。還原需瀏覽器支援 Web Locks。還原時先關閉其他分頁，點「從備份檔還原」選取原檔即可合併。「進階還原選項」中的覆蓋操作會取代本機學習紀錄、偏好與自訂題庫。內建下載及個人原卷 PDF 需另行準備。


### 目錄
- [關於](#關於)
- [功能](#功能)
- [安裝](#安裝)
- [使用方式](#使用方式)
- [授權](#授權)

### 關於

LearnCore 是以 Markdown 題庫驅動的靜態練習平台。題庫、章節與評分共用同一套核心，學習紀錄儲存在本機。

分科測驗收錄數學甲、數學乙、物理、化學、生物、歷史、地理、公民與社會，共 37 卷、1,304 題。數乙為 114–115 學年度，其他科目為 111–115。1,054 題已核對官方答案，250 題採自評。展開「查看原卷圖表」可逐頁查看大考中心原卷，下載該科後可離線使用。解析仍為草稿。

「練習 → 國文 → 國綜加強」另收錄 1,309 題講義衍生練習。古文十五篇共 1,084 題，可按篇名選字音、字形、字義。另有成語與典故 153 題，以及文意理解、文言文語法、國學與文學常識各 24 題。解析待複核，題數不計入歷屆試卷。在「設定 → 題庫管理 → 專項練習」可單獨下載。

學測收錄 111 至 115 學年度國綜、英文、數學 A、數學 B、社會及自然共 1,256 題，均附解析。1,105 題可自動核對答案，151 題供自評。作答不需匯入 PDF。新增題目的分類、轉錄與解答仍待複核，未收錄國寫。詳見[題數、來源及使用範圍](./database/README.md)。

學測題幹與選項優先顯示文字，公式採 LaTeX，寬表格可左右滑動。「查看原圖」可展開題目截圖，點圖放大或縮回。需要判讀圖片、表格或缺少符號時，請以原卷為準。文字比對不代表數學式、表格版面與圖示皆已逐項人工複核。選「混合」可亂序練習最多 20 題，續練沿用抽題順序。 [逐題文字核對結果](docs/gsat-text-audit.md)

題庫管理會區分內建詳解的 AI 複核與自訂題庫作者的複核標記。自訂題庫的標記會隨匯出保留，LearnCore 未獨立複核其內容。官方答案比對只核對作答結果，無法證明解析推導正確。

### 功能

- 獨立 JSON 題庫及統一資料來源介面, 支援載入外部題庫.
- 依科目, 章節及年份篩選題目, 並顯示原始考試來源與題號.
- 支援單選, 多選, 數值及指定公式別名判題, 作答後顯示解析.
- 提供根號, 分數及平方等數學輸入快捷鍵與基本手寫草稿板.
- 本機作答結果保存, 響應式介面及系統深色模式.
- 透過 GitHub Actions 執行測試及建置, 支援 GitHub Pages 部署.

### 安裝

需要 Node.js 24.24.0 及 npm.

```bash
git clone https://github.com/oMiki0826o/LearnCore.git
cd LearnCore
npm ci
```

### 使用方式

啟動本機開發預覽:

```bash
npm run dev
```

開啟 http://127.0.0.1:8765, 選擇科目, 章節或年份後即可開始練習.

執行型別檢查, 單元測試及正式建置:

```bash
npm run typecheck
npm test
npm run build
```

外部題庫可透過 `?pack=<JSON 題庫網址>` 預填匯入網址，驗證預覽後確認安裝, 資料來源需允許 CORS. 題庫規格及模組架構詳見 [核心型別](./src/core.ts) 與 [架構文件](./docs/architecture.md), [題庫資料結構](./database/README.md).

GitHub Pages 部署請前往 Settings > Pages, 將 Source 設為 GitHub Actions. 主分支工作流程會先測試及建置, 再執行部署.

### 授權

LearnCore 的程式碼及所有由專案作者擁有權利的原創內容，包括文件、題目、詳解、分類與圖表，統一採用 [MIT 授權](./LICENSE)。

大考中心試題、原卷、選文、第三方圖片、教材及套件依各自來源的條件使用。自行匯入的題庫保留原有授權。

---

## English

Use **Previous** repeatedly or tap the question counter to jump between visited questions. Submit to replace the grade without adding an attempt, or choose **Keep answer**. Review is read-only on the results screen. Your original input may be unavailable after reloading.

Imported GSAT and AST mock papers appear under the corresponding practice subject and in the mock exam history.


### Table of Contents
- [About](#about)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [License](#license)

### About

LearnCore is a static, Markdown-driven practice app with local learning history and shared curriculum, practice and scoring logic.

Eight AST subjects add 37 papers with 1,054 checked objective keys and 250 self-assessment questions. Worked solutions remain drafts.

The six GSAT collections cover years 111–115 with 1,105 automatically checked responses and 151 self-review items. Original PDFs are optional. Transcriptions, topic assignments and draft answers still need editorial review. See the [collection inventory](./database/README.md).

### Features

- Independent JSON question banks and a shared provider interface for external content.
- Filter questions by subject, topic, and year, with original exam source and question number labels.
- Single-choice, multiple-choice, numeric, and explicit expression-alias grading with explanations.
- Mathematical input shortcuts for square roots, fractions, and squares, plus a basic handwriting workspace.
- Local answer history, responsive layout, and system dark mode.
- Automated testing and builds through GitHub Actions, with GitHub Pages deployment support.

### Installation

Requires Node.js 24.24.0 and npm.

```bash
git clone https://github.com/oMiki0826o/LearnCore.git
cd LearnCore
npm ci
```

### Usage

Start the local development preview:

```bash
npm run dev
```

Open http://127.0.0.1:8765, select a subject, topic, or year, and start practicing.

Run type checks, unit tests, and a production build:

```bash
npm run typecheck
npm test
npm run build
```

Choose a ZIP or JSON file, or select the extracted folder containing `pack.json` or `manifest.json` where folder selection is supported. Prefill the import preview using `?pack=<JSON question bank URL>`. The host must permit CORS. See the [core types](./src/core.ts) and [architecture documentation](./docs/architecture.md), [question database](./database/README.md) for the data contract and module boundaries.

For GitHub Pages, navigate to Settings > Pages and select GitHub Actions as the source. The main branch workflow tests and builds the project before deployment.

### License

The [MIT License](./LICENSE) covers LearnCore code and all original content owned by the project author, including documentation, questions, explanations, classifications and illustrations. Third-party materials, including CEEC exams, source papers, passages, images, educational resources, libraries and imported banks, retain their respective terms.

## 適性練習 / Adaptive practice

- 錯題 10 分鐘後到期, 連續答對延長間隔, 優先安排到期題及薄弱章節新題. 每次最多 20 題.
- Wrong answers return after 10 minutes; correct streaks extend review intervals. Due reviews and weaker topics are prioritized, up to 20 questions per session.
- Local deterministic interval scheduler; not FSRS. All records remain on the device.
