# OM Firmware Index

A static, searchable index of Olympus / OM System camera firmware: browse by series, model number, model identifier (e.g. `OLY_E097`) and release year.

**Prototype.** Cameras only; lenses and accessories are not yet included.

## How it works

- `docs/OM firmware delivery system.md` is the editable source of truth.
- `python scripts/build_data.py` parses its "Section #5: Indexed Cameras" tables into `data/models.json` (and `data/models.js`, which lets the page also work when opened from disk).
- `index.html` is the landing page; `browse.html` is the searchable index. Both, and `assets/`, are plain HTML/CSS/JS with no build step or dependencies.

## Preview locally

    python scripts/build_data.py
    python -m http.server 8000   # then open http://localhost:8000

(or open `index.html` directly).

## Publish

Settings → Pages → Deploy from a branch → `main` / root. `.nojekyll` is included.

## Notes and disclaimers

- Unofficial and independent. Olympus and OM System are trademarks of their owners; no affiliation or endorsement.
- No firmware files are hosted or redistributed here. "Download" shows whether the official OM server returned a file when tested.
- Rebranded models (FE / X / C series etc.): the servers serve only the firmware identified for the original model; it may not install on the rebrand.
- Markers: `*` version inferred; `§` status set by the author; `‡` filename from an old olympus-imaging.com link (not downloaded); `¶` unofficial mirror; `†` link filled from scan.

See [CREDITS.md](CREDITS.md) and [SOURCES.md](SOURCES.md). No licence has been chosen yet.
