# LearnCore question database

111–115 GSAT Mathematics A, 100 individual Markdown records. All 100 include self-contained paraphrased question content and independently drafted solutions, plus official answer keys in annual exam.json. Two scatter diagrams use structured approximate points. Other figures are represented by textual or coordinate conditions where possible. Original source regions remain available for reference.

Original PDFs are not republished or required for practice. Optional PDF import is available for compatible external banks. All solutions are marked draft pending independent human verification; the diagrams and paraphrases are not a certified verbatim transcription.

Official source: https://www.ceec.edu.tw/xmfile?xsmsid=0J052424829869345634 . Public reproduction of exam content is subject to the applicable rights; see TIPO opinion 1151123: https://www.tipo.gov.tw/tw/copyright/692-105092.html . The MIT code license does not apply to third-party source PDFs or materials.

## Schema

Each qNN.md has JSON-compatible YAML front matter and # 題目 / # 解析 sections. sourceRegions and groupRegions contain printed page (PDF page index + one cover page), x/y/width/height normalized to 0–1, measured from the page top-left. Optional figure objects contain bounded numeric scatter data and labels, never executable HTML. Source coordinates are retained for reference. For inline records, options are editable text; PDF records use option IDs and exact answer slots. solutionStatus=draft until independently reviewed. Compile with npm run compile-bank.
