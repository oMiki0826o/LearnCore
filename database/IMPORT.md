# Question bank import

Use Settings > Import bank with a UTF-8 JSON file, ZIP archive, or an HTTPS URL (CORS required). Both JSON and Markdown-source ZIP examples are generated in the build and downloadable from Settings.

## Accepted formats

1. A compiled JSON Pack (see public/packs/import-example.json).
2. ZIP with pack.json at its root and optional assets.
3. ZIP with manifest.json (the same Pack fields except questions) and questions/<id>.md or questions/<id>.json. Each JSON question is a complete Question. Each Markdown question has JSON-compatible YAML front matter containing all Question fields except content and solution, then # 題目 and # 解析 sections. Files are sorted and merged before schema validation. You may include assets/<name>.webp, .png or .jpg referenced by the assets array on a question or material. Every reference must resolve and unused files are rejected. No remote images, arbitrary paths, scripts or nested archives.

ZIP files and extracted folders support up to 64 MiB of content and 25,001 entries. The ZIP itself must also fit in 64 MiB. Standalone JSON and serialized banks have a 88 MiB ceiling to accommodate Base64 image expansion. Imports have a 20,000 question limit, strict ID/reference/choice validation, preview, confirmation and atomic IndexedDB replacement. Source URLs must be HTTPS. Unsafe TeX commands are rejected. ZIP files are processed in memory, not extracted to the filesystem. Existing bundled IDs are reserved. Same-ID updates require a new version and a higher revision for changed questions. Removing a bank does not delete revision-scoped answer records. Imported banks are stored on-device and work offline after the app is cached. PDF source rendering is a separate local import flow. The importer validates structure, not mathematical or factual accuracy.

Schema example: public/packs/import-example.json. Source metadata distinguishes demo, mock and official exams. Keep option IDs stable; labels A/B/C are display labels only. The built-in GSAT source tree with annual official answer sheets still uses npm run compile-bank; it is a distinct authoring layout from the portable ZIP format.

Imported raster files are converted to data URLs and included in the validated size limit. The previous installed version can be restored once from Settings. Learning history survives removal.
