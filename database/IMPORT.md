# Question bank import

Use Settings > Import bank with a UTF-8 JSON file or an HTTPS URL (CORS required). Download import-example.json from the settings screen. Markdown/JSON authoring files for GSAT are compiled with npm run compile-bank; browser import accepts the compiled schema, not arbitrary PDFs, source trees or executable code.

The import has a 12 MiB limit, 20,000 question limit, strict ID/reference/choice validation, preview, confirmation and atomic IndexedDB replacement. Existing bundled IDs are reserved. Same-ID updates require a new version and a higher revision for changed questions. Removing a bank does not delete revision-scoped answer records. Imported banks are stored on-device and work offline after the app is cached. PDF source rendering is a separate local import flow. The importer validates structure, not mathematical or factual accuracy. Imported content is rendered as text/TeX, never arbitrary HTML/JS.

Schema example: public/packs/import-example.json. Source metadata distinguishes demo, mock and official exams. Keep option IDs stable; labels A/B/C are display labels only.
