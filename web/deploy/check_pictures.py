"""Check that the pages, the picture files and the source list agree.

    python3 -I web/deploy/check_pictures.py

web/site/pictures/pictures.json is the source list (see sync_pictures.py). This check stops the build, with the reason, when:

- a page names a picture ({shot:NAME|caption}) that is not in the list;
- the two languages of a page name different pictures;
- a "ready" picture has a missing file, a file that is not a PNG of 1280 x 820, or a file whose sha256 differs from the list
  (a copy that is older than, or edited apart from, its list: run sync_pictures.py again);
- a "ready" picture is named by no page;
- a file under assets/shots/ belongs to no ready picture (a leftover);
- an entry with a "hold" is not pending;
- an entry has no alt text in English or Indonesian, an unknown platform, a wrong size, or a status that is not ready or pending;
- any entry is ready while the list names no apps build and commit.

A page may name a "pending" picture: the page builder leaves it out until the entry is ready.
It cannot prove a picture is current, only that the list, the files and the pages agree; sync_pictures.py is what brings new
renders in.
"""

import hashlib
import json
import re
import struct
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = REPO / "web" / "site"
LIST = SITE / "pictures" / "pictures.json"
SHOTS = SITE / "assets" / "shots"
SRC = SITE / "docs" / "src"
THEMES = ("light", "dark")
PLATFORMS = ("desktop", "tablet", "mobile")
SIZE = (1280, 820)
SHOT = re.compile(r"(?m)^\{shot:([a-z0-9-]+)\|.+\}$")


def png_size(path):
    head = path.read_bytes()[:24]
    if head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
        return None
    return struct.unpack(">II", head[16:24])


def problems():
    bad = []
    data = json.loads(LIST.read_text(encoding="utf-8"))
    entries = {}
    for e in data["pictures"]:
        n = e["name"]
        if n in entries:
            bad.append(f"{n}: listed twice")
        entries[n] = e
        if e["status"] not in ("ready", "pending"):
            bad.append(f"{n}: status {e['status']!r} is neither ready nor pending")
        if e.get("hold") and e["status"] != "pending":
            bad.append(f"{n}: held ({e['hold']}) but its status is {e['status']}")
        if e["platform"] not in PLATFORMS:
            bad.append(f"{n}: platform {e['platform']!r}")
        if (e["width"], e["height"]) != SIZE:
            bad.append(f"{n}: size {e['width']} x {e['height']}, every picture is {SIZE[0]} x {SIZE[1]}")
        for lang in ("en", "id"):
            if not e.get("alt", {}).get(lang, "").strip():
                bad.append(f"{n}: no alt text in {lang}")
    if any(e["status"] == "ready" for e in entries.values()) and not (data.get("build") and data.get("commit")):
        bad.append("a picture is ready but the list names no apps build and commit")

    # what the pages name, per page, per language
    named = {}
    for md in sorted(SRC.rglob("*.md")):
        rel = md.relative_to(SRC).as_posix()
        lang = "id" if rel.endswith(".id.md") else "en"
        page = rel[: -len(".id.md")] if lang == "id" else rel[: -len(".md")]
        for name in SHOT.findall(md.read_text(encoding="utf-8")):
            named.setdefault(page, {}).setdefault(lang, []).append(name)
            if name not in entries:
                bad.append(f"docs/src/{rel}: names the picture {name!r}, which is not in pictures/pictures.json")
    for page, langs in named.items():
        if sorted(langs.get("en", [])) != sorted(langs.get("id", [])):
            bad.append(f"{page}: the two languages name different pictures ({langs.get('en')} and {langs.get('id')})")
    used = {n for langs in named.values() for names in langs.values() for n in names}

    expected = set()
    for n, e in entries.items():
        if e["status"] != "ready":
            continue
        if n not in used:
            bad.append(f"{n}: ready but no page names it")
        for t in THEMES:
            f = SHOTS / e["platform"] / f"{n}-{t}.png"
            expected.add(f)
            if not f.is_file():
                bad.append(f"{n}: {f.relative_to(REPO)} is missing")
                continue
            size = png_size(f)
            if size != SIZE:
                bad.append(f"{f.relative_to(REPO)}: {size}, not a PNG of {SIZE[0]} x {SIZE[1]}")
            if hashlib.sha256(f.read_bytes()).hexdigest() != (e.get("sha256") or {}).get(t):
                bad.append(f"{f.relative_to(REPO)}: its sha256 differs from the list; run sync_pictures.py again")
    if SHOTS.is_dir():
        for f in sorted(SHOTS.rglob("*")):
            if f.is_file() and f not in expected:
                bad.append(f"{f.relative_to(REPO)}: belongs to no ready picture of the list")
    return bad, len(entries), sum(1 for e in entries.values() if e["status"] == "ready")


def main():
    bad, total, ready = problems()
    for b in bad:
        print(f"check_pictures: {b}")
    print(f"check_pictures: {total} pictures in the list, {ready} ready, {len(bad)} problems")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
