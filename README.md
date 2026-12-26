# LearnCore

模組化學習與刷題平台，以學測數學 A 為起點。

## v0.1 基礎版

- 獨立 JSON 題庫與 TypeScript provider；科目、章節、年份篩選。
- 單選、多選、數值及公式別名判題；基本數學快捷鍵與手寫草稿。
- 本機作答結果、響應式介面及系統深色模式。
- 內建兩道自製示範題，不是正式學測題。

## 開發

Node.js 22；執行 `npm install`、`npm test`、`npm run build`。`npm run dev` 啟動本機預覽（8765）。

GitHub Pages：Settings → Pages → Source → GitHub Actions。合併 main 後工作流程先驗證，再部署。

外部題庫：`?pack=https://example.com/pack.json`，需提供 CORS。資料規格見 `src/core.ts`、`public/packs/demo.json`，架構見 `docs/architecture.md`。

尚未實作：正式歷屆題庫、Markdown 編譯／渲染、LaTeX 編輯器、符號等價判題、草稿保存、錯題本、PWA 離線。
