# LearnCore architecture

LearnCore runs as a static TypeScript DOM application. There is no server-side account or scoring service. Source material, release artifacts and learning history have independent lifecycles.

## Content

The design draws on [Astro content collections](https://docs.astro.build/en/guides/content-collections/) for validated build-time discovery and on [Hugo content organization](https://gohugo.io/content-management/organization/) for colocating related materials.

1. `scripts/compile-bank.mjs` walks pack and exam folders in deterministic order. Each pack supplies its own curriculum, source and answer data. `src/markdown.ts` also parses individual question files in browser ZIP imports.
2. `src/schema.ts` accepts the legacy v1 model and a v2 envelope with manifest, subjects and questions. It maps choice and numeric aliases to the runtime schema. Unknown schema versions are rejected. Extra metadata survives normalization.
3. `src/core.ts`, `src/responses.ts` and `src/bank-import.ts` check data and responses before activation. Unknown responses fall back to self-review without automatic scoring. Only handlers bundled with the application execute.
4. `src/collection.ts` reads the generated scope index. It loads the selected year on demand and requests each solution after submission. Custom packs retain their embedded content. `src/curriculum.ts` validates parent IDs and indexes questions once per ancestor. The category catalog also provides legacy subject and exam navigation.
5. `src/session.ts` filters by active subject, topic subtree, year and exam identity. It deduplicates each ID and revision. The practice count is independent of the source exam length. `src/adaptive.ts` uses a deterministic interval schedule.
6. `src/materials.ts` renders text through DOM text nodes and images through restricted paths. Missing mandatory images block grading. Original PDFs remain optional for external banks. Known PDF revisions use digest-based storage keys. A full reload checks the release manifest. It does not poll individual third-party PDFs.

## Persistence and delivery

The user previews imports before committing. IndexedDB stores the active and previous imported versions in one transaction. Removing or rolling back a bank leaves learning records intact. Language changes affect the interface independently of exam text.

```mermaid
flowchart LR
  App[app.ts] --> UI[navigation.ts]
  UI --> Catalog[collection.ts]
  UI --> Imports[bank-store.ts]
  App --> Session[session.ts]
  App --> Log[learning.ts]
  Log --> Review[adaptive.ts]
  UI --> Extras[extras.ts]
  Extras --> Backup[backup.ts]
  Backup --> Log
  Backup --> Imports
  App --> Update[update.ts]
  Update --> Worker[sw-template.js]
```

| State | Owner | Lifetime |
| --- | --- | --- |
| Route, selected tree nodes | navigation.ts | Current page |
| Selected bank, queue, timer | app.ts | Active practice, with per-bank checkpoints |
| Scope index and requested papers | collection.ts | Index and at most three paper promises per tab |
| Answer events, derived progress, recovery marker | learning.ts | IndexedDB until cleared or restored |
| Installed and previous custom banks | bank-store.ts | Separate IndexedDB transactions |
| Shell and downloaded resources | Service Worker | Cache Storage on this origin |

The shell includes the navigation index. Opening a paper requests its year file. Revealing the answer requests a separate solution file. The build generates a per-bank manifest with size and SHA-256 for each content file. An explicit offline download uses three concurrent requests at most per bank. A marker is saved after successful download. During installation the new worker prepares previously selected banks before activation. Requests use the release's integrity value in the cache key. Removing a subject's downloads targets the subject files, its manifest, artwork and matching legacy content. It leaves the learning stores alone.

See [learning data and recovery](learning-data.md) for backup semantics and [the verification record](phase-1-verification.md) for observed results.

## 首頁題庫索引

建置時 scripts/build.mjs 使用 src/pack-index.ts 將共用欄位寫入各題庫自己的 headers，並驗證可還原成題目摘要。packs/index.json 的 indexVersion 為 2。questions 中每列依序包含題目 ID、修訂版、從 0 開始的 headers 位置、字串題號、章節 ID 陣列及可選題組 ID。共用欄位包含科目、顯示方式、詳解狀態及試卷來源資訊。位置只在該版索引內有效，學習紀錄仍按穩定 ID 關聯。

瀏覽器可讀取未標版本的舊物件摘要與新版索引。兩者都只保留摘要欄位，題幹、評分及解答必須分別讀取。單包驗證失敗會提示並隔離該包。完整題庫、備份及自訂題庫的格式不變。首頁仍讀取全部題目的摘要，未延遲到各科才展開。

## 第一階段狀態與相依關係盤點

以 03c37ec 的 src 為基準。靜態掃描 33 個 TypeScript 檔的相對路徑 import、再匯出與字串常值動態 import，得到 84 條去重後的模組關係。深度優先走訪發現兩組雙向引用。core 會載入 materials 與 responses，兩者反向只透過 `import type` 取得題目型別，不會在執行時載入 core。catalog 依賴的 catalog-data.js 由 compile-bank.mjs 產生。此盤點不涵蓋以變數拼接的動態路徑或第三方模組內部。

| 位置 | 共享狀態與責任 | 讀寫界線 |
|---|---|---|
| app.ts | pack、builtin、readyPapers | 啟動先選內建題庫，再以 active-bank 查索引或讀自訂包。activate 透過 selectBank 換包並記住 ID。refreshPapers 更新原卷清單。 |
| app.ts | queue、pos、partialCount、sessionMode、results、deadline、timer、sessionId | selectBank 停止舊計時器並清空本次畫面。開始、作答、續練和結算共用這些欄位。儲存鍵由 pack.id 分隔，避免不同題庫覆寫進度。 |
| app.ts、learning.ts | attempts、reviews、attemptKeys、reviewKeys、progress | 前四項供相容舊紀錄與抽題，progress 是作答資料的記憶體索引。新增作答經 learning 寫入，統計由紀錄彙整。 |
| navigation.ts | route、renderId、notice、displayed、inPractice、restoring | 由導覽實例持有。從 p.pack() 讀取題目與科目，透過 p.activate 切換，非同步更新須比對 renderId。管理頁直接呼叫 bank-store，資料變更後必須讓頁面快取失效。 |
| collection.ts、bank-store.ts | entries、cached、changes | 內建目錄與本機題庫各自持有索引。題庫異動透過 BroadcastChannel 通知其他分頁。備份直接讀取資料庫，不依賴過濾後的清單。 |
| app.ts、resource.ts、pdf.ts | scripts、mathQueue、requests、modulePromise | 腳本與下載請求共用 Promise，公式工作排隊，PDF 模組惰性載入。這些狀態不屬於學習紀錄。 |
| app.ts、i18n.ts、extras.ts | theme、locale、promptEvent | 介面偏好與安裝事件由各自模組持有。安裝事件僅在當前頁面有效。 |
| backup.ts | 匯出、合併及覆蓋還原 | 畫面直接組合 learning、bank-store 和 localStorage。跨資料庫還原依賴安全快照與中斷恢復，不能把單一資料庫交易成功當作整體成功。 |

responses 的 registry 與 bank-import 的 reserved 在初始化時建立，沒有開放題庫程式動態註冊執行邏輯。
