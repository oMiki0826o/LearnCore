"""Check compiled GSAT answers against the PDF table columns, independent of Markdown."""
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
            if not re.fullmatch(r"[A-J0-9,－]+", value):
                continue
            numbers = [w for w in words if w["x1"] < cell["x0"]
                       and abs(w["top"] - cell["top"]) < 5 and re.fullmatch(r"\d+(-\d+)?", w["text"])]
            assert numbers, (path, cell)
            number = max(numbers, key=lambda w: w["x1"])["text"]
            key, _, slot = number.partition("-")
            if slot:
                row = answers.setdefault(key, [])
                assert len(row) + 1 == int(slot), (path, number)
                row.append(value.replace("－", "-"))
            else:
                assert key not in answers, (path, key)
                answers[key] = list(value.replace(",", ""))
    return answers


def verify(root):
    total = 0
    for subject, name in {"chinese":"國綜","english":"英文","math-a":"數學A","math-b":"數學B",
                          "social":"社會","science":"自然"}.items():
        pack = json.loads(Path(f"dist/packs/gsat-{subject}.json").read_text())
        for year in range(111,116):
            prefix = f"{year}-{name}"
            expected = answer_columns(root / f"{prefix}-A.pdf")
            rows = [q for q in pack["questions"] if q["source"]["year"] == year]
            actual = {q["source"]["number"]: q["response"]["answer"] for q in rows
                      if q["response"]["type"] != "manual"}
            if expected != actual:
                raise ValueError((prefix, [(k,expected.get(k),actual.get(k)) for k in expected.keys()|actual.keys()
                                          if expected.get(k)!=actual.get(k)]))
            digest = hashlib.sha256((root / f"{prefix}-Q.pdf").read_bytes()).hexdigest()
            for row in rows:
                if "paperSha256" in row["source"]:
                    assert row["source"]["paperSha256"] == digest, prefix
            total += len(expected)
    print(f"Verified {total} objective keys across 30 papers.")


if __name__ == "__main__":
    verify(Path(sys.argv[1]))
