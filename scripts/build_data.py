#!/usr/bin/env python3
"""Build data/models.json and data/models.js from docs/OM firmware delivery system.md.

The Markdown file stays the editable source. Run:  python scripts/build_data.py
"""
import json, re, sys, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "OM firmware delivery system.md")

# Where a row came from when it is not the update-service survey.
FROM_2010_LIST = {"E031", "E043", "E064", "E066", "E067", "E072", "E073"}
FROM_MANUALS = {"E001", "E002", "E003", "E004", "E005", "E006", "E007", "E013", "E014", "E017"}

LINK = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
CODE = re.compile(r"`(OLY|SAN|PRE)_([A-Z])(\d{3})`\s*$")


def parse():
    text = open(SRC, encoding="utf-8").read()
    start = text.index("## Section #5: Indexed Cameras")
    end = text.index("## Section #6: Indexed Lenses")
    series = None
    out = []
    for line in text[start:end].split("\n"):
        if line.startswith("### "):
            series = line[4:].strip()
            continue
        if not line.startswith("| ") or line.startswith("| Model |"):
            continue
        c = [x.strip() for x in line.strip().strip("|").split(" | ")]
        if len(c) != 7:
            continue
        name, year, ver, dl, fname, info, mm = c
        m = CODE.search(mm)
        maker, kind, num = (m.group(1), m.group(2), int(m.group(3))) if m else (None, None, None)
        code = f"{maker}_{kind}{num:03d}" if m else None
        dl_word = re.sub(r"[¶§]", "", dl).strip()
        status = {"Yes": "yes", "No": "no", "Mirror": "mirror"}.get(dl_word, "untested")
        fn = re.sub(r"[`‡]", "", fname).strip()
        fn = "" if fn in ("—", "") else fn
        link = LINK.search(info)
        if code and num is not None and f"E{num:03d}" in FROM_MANUALS and maker == "OLY":
            source = "Olympus service manual"
        elif code and maker == "OLY" and f"E{num:03d}" in FROM_2010_LIST:
            source = "2010 updater model list"
        elif "‡" in fname:
            source = "Old olympus-imaging.com link (CHDK forum)"
        elif status == "mirror":
            source = "Unofficial mirror"
        elif status in ("yes", "no"):
            source = "OM update service"
        else:
            source = "Survey (not tested)"
        out.append({
            "id": code or "unknown-" + re.sub(r"\W+", "-", name.lower()),
            "model_id": code,
            "maker": maker,
            "kind": kind,
            "number": num,
            "names": [n.strip() for n in name.split(" / ")],
            "name": name,
            "series": series,
            "year": int(year) if year.isdigit() else None,
            "version": ver if ver != "—" else "",
            "version_inferred": ver.endswith("*"),
            "status": status,
            "status_set_by_author": "§" in dl,
            "filename": fn,
            "info_page": link.group(1) if link else "",
            "source": source,
        })
    return out


def main():
    rows = parse()
    meta = {
        "generated": datetime.date.today().isoformat(),
        "count": len(rows),
        "source_file": "docs/OM firmware delivery system.md",
    }
    data = {"meta": meta, "models": rows}
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "models.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, "data", "models.js"), "w", encoding="utf-8") as f:
        f.write("window.OM_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
    by = {}
    for r in rows:
        by[r["status"]] = by.get(r["status"], 0) + 1
    print(len(rows), "rows", by)


if __name__ == "__main__":
    sys.exit(main())
