# Math A foundation implementation plan

> Required: tests before merge; verify compilation and question data.

Goal: a usable basic Math A practice flow with independently maintainable exam references.

1. Add five official annual exam records, one question override per file, and schema documentation. Check all 20 question numbers per exam and slot lengths.
2. Add a deterministic compiler, test all years and question types, reject malformed overrides and duplicate IDs.
3. Extend core grading for slot responses and numeric constant expressions; test invalid input and equivalence.
4. Add source links, coverage indicators, filters, review and a basic math workspace. Build and run tests. Add PWA shell cache only if verified.
5. Verify CI and keep the PR open for review. No fabricated transcriptions or claims of full offline PDFs.
