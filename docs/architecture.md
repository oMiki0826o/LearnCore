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
- This is a basic practice implementation, not official exam scoring. 100 classified individual records, 18 with inline paraphrases and 82 with source regions. Original PDFs are imported into local IndexedDB and rendered inside the app, including group passages and figures. All solution drafts require independent review and the region coordinates need actual-PDF visual QA. MathLive provides structured formula input; no adaptive scheduler yet.

The original question records are not republished as PDFs. The browser bundles PDF.js and MathLive; local source PDFs are not uploaded or transmitted. Offline precaching includes vendor files and the bundled bank.
