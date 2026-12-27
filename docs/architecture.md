# LearnCore architecture

LearnCore runs as a static TypeScript DOM application. There is no server-side account or scoring service. Source material, release artifacts and learning history have independent lifecycles.

## Content

The design draws on [Astro content collections](https://docs.astro.build/en/guides/content-collections/) for validated build-time discovery and on [Hugo content organization](https://gohugo.io/content-management/organization/) for colocating related materials.

1. `scripts/compile-bank.mjs` walks pack and exam folders in deterministic order. Each pack supplies its own curriculum, source and answer data. `src/markdown.ts` also parses individual question files in browser ZIP imports.
2. `src/schema.ts` accepts the legacy v1 model and a v2 envelope with manifest, subjects and questions. It maps choice and numeric aliases to the runtime schema. Unknown schema versions are rejected. Extra metadata survives normalization.
3. `src/core.ts`, `src/responses.ts` and `src/bank-import.ts` check data and responses before activation. Unknown responses fall back to self-review without automatic scoring. Only handlers bundled with the application execute.
4. `src/collection.ts` reads the generated registry. It loads the primary pack first, caches requested packs and isolates load failures. `src/curriculum.ts` validates parent IDs and indexes questions once per ancestor. The category catalog also provides legacy subject and exam navigation.
5. `src/session.ts` filters by active subject, topic subtree, year and exam identity. It deduplicates each ID and revision. The practice count is independent of the source exam length. `src/adaptive.ts` uses a deterministic interval schedule.
6. `src/materials.ts` renders text through DOM text nodes and images through restricted paths. Missing mandatory images block grading. Original PDFs remain optional for external banks. Known PDF revisions use digest-based storage keys. A full reload checks the release manifest. It does not poll individual third-party PDFs.

## Persistence and delivery

The user previews imports before committing. IndexedDB stores the active and previous imported versions in one transaction. Removing or rolling back a bank leaves learning records intact. The localStorage key still uses the bank ID, question ID and revision. Changes to UI language do not translate exam text.

The build hashes the complete static release. The service worker caches those assets with integrity checks, including illustrations needed offline. The new worker waits for manual approval before replacing an active release. GitHub Actions runs the test, typecheck, build and browser jobs before Pages deployment from main.
