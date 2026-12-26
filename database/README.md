# LearnCore question database

The database is independent of the UI. Each pack has a manifest, annual exam metadata/official answer keys, and individual Markdown overrides. The compiler produces a runtime JSON pack. Files are data only.

## GSAT Mathematics A (108 curriculum)

111–115: 5 official papers, 100 question references (including 10 manually assessed written questions). 18 questions have paraphrased standalone text and independently written explanations. Remaining questions are reference-only: open the original PDF and locate the indicated question number before answering. They are not falsely classified by chapter. Question 18–20 may depend on the common passage in the official paper.

Official source: https://www.ceec.edu.tw/xmfile?xsmsid=0J052424829869345634 . Each annual exam.json records the actual PDF, official answer key and written marking guide. Slot answers preserve the original answer-sheet cell sequence, not a guessed numeric fraction. The 5 annual keys were read from the published answer sheets.

## Authoring

Each .md uses JSON front matter (the JSON subset of YAML) between --- delimiters, followed by exactly one # 題目 and one # 解析 section. One question per file. A .json override can use the same metadata plus content and solution strings. The compiler joins the override with its official source and answer key. Topic IDs must exist in the manifest. The source-only fallback does not invent text, options, explanations or chapter assignments.

Question IDs are stable: tw-gsat-math-a-111-q01. Update revision if question content or answer semantics change. Source references are not licensed under the software MIT license.
