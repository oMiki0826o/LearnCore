"""Check compiled GSAT and AST answers against the PDF table columns, independent of Markdown."""
from pathlib import Path
import hashlib
import json
import re
import sys
import pdfplumber


def answer_columns(path):
    with pdfplumber.open(path) as doc:
        words = doc.pages[0].extract_words()
    headers = [w for w in words if w["text"] == "答案"]
    assert headers, path
    answers = {}
    for header in headers:
        x = (header["x0"] + header["x1"]) / 2
        for cell in words:
            if cell["top"] <= header["bottom"] or abs((cell["x0"] + cell["x1"]) / 2 - x) > 12:
                continue
            value = cell["text"]
            if not re.fullmatch(r"[A-J0-9,－±]+", value):
                continue
            if value.isdigit() and len(value) > 2:
                continue
            numbers = [w for w in words if w["x1"] < cell["x0"]
                       and abs(w["top"] - cell["top"]) < 5 and re.fullmatch(r"\d+(-\d+)?", w["text"])]
            assert numbers, (path, cell)
            number = max(numbers, key=lambda w: w["x1"])["text"]
            key, _, slot = number.partition("-")
            # Dates in the instructions below the grid can align with an answer column.
            if len(key) > 2:
                continue
            if slot:
                row = answers.setdefault(key, [])
                assert len(row) + 1 == int(slot), (path, number)
                row.append(value.replace("－", "-"))
            else:
                assert key not in answers, (path, key)
                answers[key] = list(value.replace(",", ""))
    return answers


def verify(root, report=None):
    total = 0
    audit = []
    names = {"chinese":"國綜","english":"英文","math-a":"數學A","math-b":"數學B",
             "social":"社會","science":"自然"}
    for entry in json.loads(Path("dist/packs/registry.json").read_text()):
        file = Path("dist/packs") / entry["file"]
        pack = json.loads(file.read_text())
        if entry["families"] == ["training"]:
            continue
        family = pack.get("examType", "gsat")
        paper_root = root if family == "gsat" else root.parent / "ast-pdf"
        subject = file.stem.removeprefix("gsat-")
        for year in sorted({q["source"]["year"] for q in pack["questions"]}):
            prefix = f"{year}-{names[subject]}" if family == "gsat" else f"{file.stem}-{year}"
            expected = answer_columns(paper_root / f"{prefix}-A.pdf")
            rows = [q for q in pack["questions"] if q["source"]["year"] == year]
            actual = {q["source"]["number"]: q["response"]["answer"] for q in rows
                      if q["response"]["type"] != "manual"}
            if len(rows) != len({q["source"]["number"] for q in rows}):
                raise ValueError(f"Duplicate question number in {prefix}")
            if expected != actual:
                raise ValueError((prefix, [(k,expected.get(k),actual.get(k)) for k in expected.keys()|actual.keys()
                                          if expected.get(k)!=actual.get(k)]))
            digest = hashlib.sha256((paper_root / f"{prefix}-Q.pdf").read_bytes()).hexdigest()
            for row in rows:
                if "paperSha256" in row["source"]:
                    assert row["source"]["paperSha256"] == digest, prefix
            audit.append({
                "pack": pack["id"], "version":pack["version"], "year": year,
                "objective": len(expected), "manual": len(rows)-len(expected),
                "answerPdfSha256": hashlib.sha256((paper_root / f"{prefix}-A.pdf").read_bytes()).hexdigest(),
                "paperSha256": digest,
                "registeredPaperHashes": sum("paperSha256" in row["source"] for row in rows),
                "compiledPackSha256":hashlib.sha256(file.read_bytes()).hexdigest(),
                "solutionStatus": {status:sum(q.get("solutionStatus","missing")==status for q in rows)
                                   for status in sorted({q.get("solutionStatus","missing") for q in rows})},
            })
            total += len(expected)
    if report:
        report.write_text(json.dumps({"schemaVersion":1, "papers":audit}, ensure_ascii=False,
                                     indent=2)+"\n",encoding="utf-8")
    print(f"Verified {total} objective keys across {len(audit)} papers.")


if __name__ == "__main__":
    verify(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv)>2 else None)
