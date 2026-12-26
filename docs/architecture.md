# LearnCore v0.1 — foundation

- UI is TypeScript DOM for this dependency-light bootstrap. A later React/Vite shell can consume the same pure core.
- The app depends on QuestionProvider; the bundled JSON is explicitly a demo fixture, not an exam bank. External packs can be loaded via ?pack=URL (host must permit CORS).
- Authoring convention: one Markdown question with YAML metadata, compiled to versioned JSON. Compiler is not implemented yet.
- Source, subject, topic and stable question ID are independent. Year/topic filters intersect. Questions without years are not assigned invented years.
- Initial grading is exact choice, decimal or explicit expression aliases. Symbolic equivalence and official scores are not implemented.
- UI uses textContent for pack text; Markdown/LaTeX renderers are future work. Canvas notes are temporary; localStorage keeps latest result by pack/question/revision.
- Future: shared passages, exam scoring, IndexedDB, offline PWA, object canvas, MathLive, reviewed official packs.
