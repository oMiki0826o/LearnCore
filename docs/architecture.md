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
