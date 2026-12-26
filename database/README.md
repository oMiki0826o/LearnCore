# LearnCore question database

111–115 GSAT Mathematics A, 100 individual Markdown records. Each record contains a stable exam/question ID (derived at compilation), title, topics, original PDF page and normalized source crop, optional common passage crop, and an independently drafted worked solution. The annual exam.json contains official answer keys. 18 records also include a text paraphrase; 82 use original PDF regions. No question is left unclassified.

Original PDFs are not republished. Download the linked official PDF and import into the app once for that year. The file remains in local IndexedDB, and PDF.js renders each question and its common passage/figures inside the app. The image regions were mapped from official PDF page previews and need visual regression checking with the real PDFs. All solutions are marked draft pending independent human verification. 

Official source: https://www.ceec.edu.tw/xmfile?xsmsid=0J052424829869345634 . Public reproduction of exam content is subject to the applicable rights; see TIPO opinion 1151123: https://www.tipo.gov.tw/tw/copyright/692-105092.html . The MIT code license does not apply to third-party source PDFs or materials.

## Schema

Each qNN.md has JSON-compatible YAML front matter and # 題目 / # 解析 sections. sourceRegions and groupRegions contain printed page (PDF page index + one cover page), x/y/width/height normalized to 0–1, measured from the page top-left. The source PDF preserves all mathematical glyphs and figures. For inline records, options are editable text; PDF records use option IDs and exact answer slots. solutionStatus=draft until independently reviewed. Compile with npm run compile-bank.
