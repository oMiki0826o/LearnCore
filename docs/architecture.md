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
- This is a basic practice implementation, not official exam scoring. 18 inline paraphrases / 82 reference-only records; chapter classification is incomplete. No WYSIWYG formula editor or adaptive scheduler yet.
