# LearnCore

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Tech](https://img.shields.io/badge/stack-TypeScript-lightgrey)
![Node.js](https://img.shields.io/badge/Node.js-22-orange)

[中文](#中文) | [English](#english)

---

## 中文

### 目錄
- [關於](#關於)
- [功能](#功能)
- [安裝](#安裝)
- [使用方式](#使用方式)
- [授權](#授權)

### 關於

LearnCore 是一款開源, 模組化的學習與刷題平台, 以台灣學測數學 A 為首個應用場景. 透過獨立題庫與通用學習引擎, 讓題目資料與操作介面分離, 並保留未來擴充其他科目與自訂題庫的能力.

目前為 v0.1.0 基礎開發版本. 內建題目僅供功能測試, 尚未收錄經校對的正式歷屆學測試題. Markdown 題庫編譯, 結構化公式輸入, 符號等價判題, 適性學習及 PWA 離線功能尚未實作.

### 功能

- 獨立 JSON 題庫及統一資料來源介面, 支援載入外部題庫.
- 依科目, 章節及年份篩選題目, 並顯示原始考試來源與題號.
- 支援單選, 多選, 數值及指定公式別名判題, 作答後顯示解析.
- 提供根號, 分數及平方等數學輸入快捷鍵與基本手寫草稿板.
- 本機作答結果保存, 響應式介面及系統深色模式.
- 透過 GitHub Actions 執行測試及建置, 支援 GitHub Pages 部署.

### 安裝

需要 Node.js 22 及 npm.

```bash
git clone https://github.com/oMiki0826o/LearnCore.git
cd LearnCore
npm install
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

外部題庫可透過 `?pack=<JSON 題庫網址>` 載入, 資料來源需允許 CORS. 題庫規格及模組架構詳見 [核心型別](./src/core.ts) 與 [架構文件](./docs/architecture.md).

GitHub Pages 部署請前往 Settings > Pages, 將 Source 設為 GitHub Actions. 主分支工作流程會先測試及建置, 再執行部署.

### 授權

本專案程式碼採用 MIT 授權, 詳見 [LICENSE](./LICENSE). 第三方試題與教材的權利依各自來源及適用條件處理, 不因程式碼授權而變更.

---

## English

### Table of Contents
- [About](#about)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [License](#license)

### About

LearnCore is an open-source, modular learning and exam practice platform, starting with Taiwan's GSAT Mathematics A. Its independent question banks and reusable learning engine separate content from the user interface, allowing future expansion to other subjects and custom question banks.

Version 0.1.0 is an early development foundation. The bundled questions are test fixtures, not verified past GSAT questions. Markdown compilation, structured formula input, symbolic equivalence grading, adaptive learning, and offline PWA support are not yet implemented.

### Features

- Independent JSON question banks and a shared provider interface for external content.
- Filter questions by subject, topic, and year, with original exam source and question number labels.
- Single-choice, multiple-choice, numeric, and explicit expression-alias grading with explanations.
- Mathematical input shortcuts for square roots, fractions, and squares, plus a basic handwriting workspace.
- Local answer history, responsive layout, and system dark mode.
- Automated testing and builds through GitHub Actions, with GitHub Pages deployment support.

### Installation

Requires Node.js 22 and npm.

```bash
git clone https://github.com/oMiki0826o/LearnCore.git
cd LearnCore
npm install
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

Load an external question bank using `?pack=<JSON question bank URL>`. The host must permit CORS. See the [core types](./src/core.ts) and [architecture documentation](./docs/architecture.md) for the data contract and module boundaries.

For GitHub Pages, navigate to Settings > Pages and select GitHub Actions as the source. The main branch workflow tests and builds the project before deployment.

### License

The project code is licensed under the MIT License, see [LICENSE](./LICENSE). Third-party exam questions and educational materials remain subject to their respective rights and terms.
