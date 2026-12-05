"""Copy the renders of the apps into the site, at the right names and size, and record them in the source list.

    python3 -I web/deploy/sync_pictures.py --from PICTURES_DIR [--dry-run]

PICTURES_DIR is a folder of renders made by the apps side, with an index.md that says three things, each on a line of its own:

    build: 853
    commit: 97a0858
    profile: stand-in

The script refuses a folder without them: "profile: stand-in" says every render shows the stand-in profile name and sample
data, never a real name. For each entry of web/site/pictures/pictures.json it looks for <source>-light.png and
<source>-dark.png in the folder. An entry with both is copied to web/site/assets/shots/<platform>/<name>-<theme>.png, halved
to 1280 wide with macOS `sips` (the renders are 2560 x 1640; a person runs this on a Mac, CI only runs check_pictures.py),
read back (the width and height come from the PNG header), given its sha256 and set to "ready". An entry with a missing
render stays "pending" and is named in the output. An entry with a "hold" (a reason in words) is never copied,
even when its render exists: it stays "pending" with the reason in the list. The list's build and commit are the folder's.

Why a script: the apps change in the coming weeks, and the pictures must follow without hand work. The check
(check_pictures.py) fails when a page, a file and the list disagree.
"""

import hashlib
import json
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = REPO / "web" / "site"
LIST = SITE / "pictures" / "pictures.json"
SHOTS = SITE / "assets" / "shots"
THEMES = ("light", "dark")
RENDER_SIZE = (2560, 1640)
SITE_SIZE = (1280, 820)


def fail(message):
    raise SystemExit(f"sync_pictures: {message}")


def png_size(path):
    """(width, height) from the PNG header; stops on a file that is not a PNG."""
    head = path.read_bytes()[:24]
    if head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
        fail(f"{path} is not a PNG")
    return struct.unpack(">II", head[16:24])


def read_index(folder):
    text = (folder / "index.md").read_text(encoding="utf-8") if (folder / "index.md").is_file() else fail(f"{folder} has no index.md")
    found = {}
    for key in ("build", "commit", "profile"):
        m = re.search(rf"(?im)^\s*{key}\s*:\s*(.+?)\s*$", text)
        if not m:
            fail(f"{folder / 'index.md'} has no line '{key}: ...'")
        found[key] = m.group(1)
    if found["profile"] != "stand-in":
        fail(f"{folder / 'index.md'} says profile: {found['profile']}; only a stand-in profile name may go on the site")
    if not re.fullmatch(r"\d+", found["build"]):
        fail(f"build must be a number, not {found['build']!r}")
    return found


def halve(src, dst):
    """The render at SITE_SIZE, with macOS sips."""
    if sys.platform != "darwin" or not shutil.which("sips"):
        fail("this step needs macOS (sips); run it on a Mac")
    dst.parent.mkdir(parents=True, exist_ok=True)
    done = subprocess.run(["sips", "--resampleWidth", str(SITE_SIZE[0]), str(src), "--out", str(dst)], capture_output=True, text=True)
    if done.returncode != 0:
        fail(f"sips failed on {src}: {done.stderr.strip()}")


def main(argv):
    dry = "--dry-run" in argv
    args = [a for a in argv if a != "--dry-run"]
    if len(args) != 2 or args[0] != "--from":
        fail("usage: python3 -I web/deploy/sync_pictures.py --from PICTURES_DIR [--dry-run]")
    folder = Path(args[1]).expanduser().resolve()
    if not folder.is_dir():
        fail(f"{folder} is not a folder")
    meta = read_index(folder)
    data = json.loads(LIST.read_text(encoding="utf-8"))
    ready, pending = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for entry in data["pictures"]:
            if entry.get("hold"):  # held on purpose, with a reason: never copied, even when a render exists
                pending.append(f"{entry['name']} (held: {entry['hold']})")
                entry["status"] = "pending"
                entry["sha256"] = {t: None for t in THEMES}
                for t in THEMES:
                    old = SHOTS / entry["platform"] / f"{entry['name']}-{t}.png"
                    if old.is_file() and not dry:
                        old.unlink()
                continue
            sources = {t: folder / f"{entry['source']}-{t}.png" for t in THEMES}
            missing = [p.name for p in sources.values() if not p.is_file()]
            if missing:
                pending.append(f"{entry['name']} (missing {', '.join(missing)})")
                entry["status"] = "pending"
                entry["sha256"] = {t: None for t in THEMES}
                for t in THEMES:  # a picture that is pending again leaves no old file behind
                    old = SHOTS / entry["platform"] / f"{entry['name']}-{t}.png"
                    if old.is_file() and not dry:
                        old.unlink()
                continue
            for t, src in sources.items():
                if png_size(src) != RENDER_SIZE:
                    fail(f"{src} is {png_size(src)}, the renders are {RENDER_SIZE}")
                scratch = Path(tmp) / entry["platform"] / f"{entry['name']}-{t}.png"
                halve(src, scratch)
                if png_size(scratch) != SITE_SIZE:
                    fail(f"{scratch.name} came out {png_size(scratch)}, the site wants {SITE_SIZE}")
                entry["sha256"][t] = hashlib.sha256(scratch.read_bytes()).hexdigest()
                if not dry:
                    dst = SHOTS / entry["platform"] / scratch.name
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(scratch, dst)
            entry["status"] = "ready"
            ready.append(entry["name"])
    data["build"], data["commit"] = int(meta["build"]), meta["commit"]
    if not dry:
        LIST.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"sync_pictures: build {meta['build']} ({meta['commit']}): {len(ready)} ready, {len(pending)} pending"
          + (" (dry run, nothing written)" if dry else ""))
    for p in pending:
        print(f"  pending: {p}")


if __name__ == "__main__":
    main(sys.argv[1:])
