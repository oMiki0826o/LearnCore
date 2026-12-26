# LearnCore v0.1 — foundation

UI remains a dependency-light TypeScript DOM application. The provider validates runtime JSON; the authoring database is independent and can be published separately.

- database/packs/gsat-math-a/manifest.json: subjects, topic taxonomy, years.
- exams/<year>/exam.json: official PDF, answer sheet key, grading guide, mixed group metadata.
- questions/qNN.md or .json: individual inline overrides; JSON front matter is a YAML subset. Reference-only questions use source links and official answer keys, not invented text or tags.
- scripts/compile-bank.mjs: deterministic merge and validation, outputs dist/packs/gsat-math-a.json.
- src/core.ts: provider, query, grading, schema; src/math.ts: bounded constant arithmetic, not symbolic algebra.
- src/app.ts: source-aware practice, exact answer-sheet slot sequences, written self-review, local wrong-answer review, scratch canvas, formula notes, MathJax rendering.
- PWA build hashes and precaches local assets and the bundled compiled bank; external PDFs and external banks are not available offline by default. First successful online load and service-worker installation required.
- Stable question IDs and revisions keep learning history independent. Browser localStorage can be cleared or exhausted; no server sync.
- This is a basic practice implementation, not official exam scoring. 100 classified individual records, 18 with inline paraphrases and 82 with source regions. Original PDFs are imported into local IndexedDB and rendered inside the app, including group passages and figures. All solution drafts require independent review and the region coordinates need actual-PDF visual QA. MathLive provides structured formula input; adaptive scheduling uses a deterministic interval ladder (not FSRS).

The original question records are not republished as PDFs. The browser bundles PDF.js and MathLive; local source PDFs are not uploaded or transmitted. Offline precaching includes vendor files and the bundled bank.

## Adaptive practice

src/adaptive.ts is independent of subject and UI. Incorrect attempts become due after 10 minutes; consecutive correct attempts use 1, 3, 7, 14, 30, 60 and 90 day intervals. Due questions precede new questions from weaker topics (smoothed observed accuracy). Future-due items are excluded and each session is limited to 20 unique records. The existing filters are preserved. Review state is local and revision-scoped; manual self-assessment is not objective grading. This heuristic is not FSRS or a validated mastery estimator.

## Navigation and bank library

- src/navigation.ts: route-based subject/group/chapter/year browsing and settings UI, no dropdown-based chapter navigation.
- src/session.ts: pure scope, deduplication, mode and group-aware random selection; session summary. Timed mode uses a 15-minute absolute deadline, up to 20 questions. Streak mode ends after the first wrong answer. Session progress is stored by bank ID/version and question revision.
- src/bank-import.ts / bank-store.ts: bounded validated JSON input, explicit preview and atomic IndexedDB commit. No arbitrary scripts, no bundled bank replacement. Browser imports compiled JSON and bounded portable ZIP archives with JSON-compatible Markdown front matter. The built-in annual GSAT source compiler remains CLI.

Service worker: precache complete release under scope-specific hash, activate only after successful installation; navigation is cache-consistent and controlled clients reload on worker replacement. CI produces mobile UI screenshots for visual review.

## Subject catalog and localization
Practice starts at a subject category catalog. Built-in Math A has 100 indexed records, 49 inline; the remaining PDF-backed records become available when annual papers are stored in Settings. Chapter progress denominators use unique indexed records, not sums of overlapping chapter tags. Imported Chinese and English subject IDs can be routed to their categories; arbitrary banks remain accessible under Custom banks. UI strings live in i18n.ts; subject and question content are not translated. The app offers a waiting service-worker update and uses generated PNG icons for iOS.
