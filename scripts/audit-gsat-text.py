"""Compare all compiled GSAT fields to local original PDF text layers, without exporting text."""
from pathlib import Path
from hashlib import sha256
import csv
import json
import re
import sys
import unicodedata
import pdfplumber


def compact(text):
    return re.sub(r"\s+", "", unicodedata.normalize("NFC", text))


def compare(text, region, page):
    if not text:
        return "empty"
    if re.search(r"[\ue000-\uf8ff\ufffd]", text):
        return "glyph"
    needle = compact(text)
    if needle and needle in region:
        return "region"
    if needle and needle in page:
        return "page"
    return "review"


def audit(root, packs):
    names = {"chinese": "國綜", "english": "英文", "math-a": "數學A", "math-b": "數學B",
             "science": "自然", "social": "社會"}
    reports = json.loads(Path("docs/answer-audit.json").read_bytes())["papers"]
    hashes = {(r["pack"], r["year"]): r["paperSha256"] for r in reports}
    rows = {}
    for subject, name in names.items():
        bank = json.loads((packs / f"gsat-{subject}.json").read_bytes())
        for year in range(111, 116):
            pdf = root / f"{year}-{name}-Q.pdf"
            digest = sha256(pdf.read_bytes()).hexdigest()
            questions = [q for q in bank["questions"] if q["source"]["year"] == year]
            if not questions or hashes[bank["id"], year] != digest:
                raise ValueError(pdf)
            with pdfplumber.open(pdf) as document:
                pages = document.pages
                texts = [compact(p.extract_text()) for p in pages]
                cache = {}

                def evidence(regions, fallback):
                    parts = []
                    for r in regions:
                        p = pages[r["page"]]
                        bounds = (p.width*r["x"], p.height*r["y"], p.width*(r["x"]+r["width"]),
                                  p.height*(r["y"]+r["height"]))
                        key = (r["page"], bounds)
                        if key not in cache:
                            cache[key] = compact(p.crop(bounds, strict=False).extract_text())
                        parts.append(cache[key])
                    indices = sorted({r["page"] for r in regions} or {fallback})
                    return "".join(parts), "".join(texts[i] for i in indices)

                for q in questions:
                    src = q["source"]
                    if src.get("paperSha256", digest) != digest or q["id"] in rows:
                        raise ValueError(q["id"])
                    group = src.get("groupRegions", [])
                    question = evidence(src.get("regions") or group, src["page"])
                    row = {"stem": compare(q["content"], *question)}
                    if q.get("material"):
                        row["passage"] = compare(q["material"]["content"], *evidence(group, src["page"]))
                    for option in q["response"].get("options", []):
                        value = option["text"]
                        row["option-" + option["id"]] = ("image" if q.get("visualOptions") and value.strip() == option["id"]
                                                           else compare(value, *question))
                    rows[q["id"]] = row
            print(year, name, len(questions), flush=True)
    return rows


if __name__ == "__main__":
    result = audit(Path(sys.argv[1]), Path(sys.argv[3] if len(sys.argv)>3 else "dist/packs"))
    output = Path(sys.argv[2])
    if output.suffix == ".csv":
        keys = sorted({key for fields in result.values() for key in fields if key.startswith("option-")})
        with output.open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, ["questionId", "stem", "passage", *keys], lineterminator="\n")
            writer.writeheader()
            for question, fields in result.items():
                writer.writerow({"questionId": question, **fields})
    else:
        output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
