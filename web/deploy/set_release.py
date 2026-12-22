"""Write komando's release number, and its install script's sha256, into the site at release time.

Run it from the repository root, with the tag that was just released:

    python3 -I web/deploy/set_release.py v0.14.0

What it changes:

- web/site/download/index.html and web/site/id/download/index.html: every data-release element and the releases/tag
  link, as on the home pages below (they name no sha256).
- web/site/index.html and web/site/id/index.html (the Indonesian home page): every element with a data-release attribute holds the tag as its whole text (the hero's
  "Latest komando release" line, the Install link and its address (releases/tag/<tag>), the tag inside the install one-liner's URL,
  .../sgnd/komando/<tag>/install.sh, and its pin, KOMANDO_VERSION=<tag>, so the line installs exactly that release). Every element with data-install-sha holds the sha256 of that tag's
  install.sh.
- web/site/content/home.en.mjs: `release` and `installSha`, the copy web/site/build.mjs renders both home pages from
  (home.id.mjs takes them from there), so a later build keeps the same tag and sha256.
- web/site/docs/src/desktop/first-ten-minutes.md and first-ten-minutes.id.md: the tag in each install.sh URL, in "release vX.Y.Z"
  ("rilis" in Indonesian) and in each KOMANDO_VERSION= pin, and the sha256 after "should be" ("harus"). Then it builds the
  Desktop docs again, English and Indonesian (docs/build_apps.py).

The sha256 is worked out here from the public file, https://raw.githubusercontent.com/sgnd/komando/<tag>/install.sh,
so it always belongs to the tag the page names. The script stops with an error, and changes nothing, if that file
cannot be read or if a place it expects is missing.

The page itself never asks GitHub: a visit sends nothing to a third party. Commit the changed files with the release.
"""

import hashlib
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
PAGES = [REPO / "web" / "site" / "index.html", REPO / "web" / "site" / "id" / "index.html"]
# the download pages (design round 4) name the tag too, in their release badges and the Releases link, but no sha256
DOWNLOAD_PAGES = [REPO / "web" / "site" / "download" / "index.html", REPO / "web" / "site" / "id" / "download" / "index.html"]
CONTENT = REPO / "web" / "site" / "content" / "home.en.mjs"
GUIDE_DIR = REPO / "web" / "site" / "docs" / "src" / "desktop"
# (the Desktop page source, the word before the tag in "release vX.Y.Z", the words before the sha256)
GUIDES = [(GUIDE_DIR / "first-ten-minutes.md", "release ", "should be `"),
          (GUIDE_DIR / "first-ten-minutes.id.md", "rilis ", "harus `")]
GUIDE_BUILD = REPO / "web" / "site" / "docs" / "build_apps.py"
SCRIPT_URL = "https://raw.githubusercontent.com/sgnd/komando/{tag}/install.sh"

TAG = re.compile(r"v\d+\.\d+\.\d+")
SHA = re.compile(r"[0-9a-f]{64}")


def element(attr):
    # <tag ... attr ...>text</tag>: the attribute as its own name in the start tag (after a space, and followed by a
    # space, "=", "/" or ">"), so data-release-line or "data-release" inside another attribute's value never counts;
    # the text is the element's whole text
    return re.compile(r"(<[a-z]+\b[^>]*\s" + attr + r"(?=[\s=/>])[^>]*>)([^<]*)(</[a-z]+>)")


def swap_elements(text, attr, shape, new, what):
    found = []

    def swap(m):
        if not shape.fullmatch(m.group(2)):
            raise SystemExit(f"set_release: a {attr} element holds {m.group(2)!r}, not {what}")
        found.append(m.group(2))
        return m.group(1) + new + m.group(3)

    text = element(attr).sub(swap, text)
    if not found:
        raise SystemExit(f"set_release: no {attr} element in the home page")
    return text, found


def script_sha(tag):
    url = SCRIPT_URL.format(tag=tag)
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            body = r.read()
    except Exception as e:
        raise SystemExit(f"set_release: could not read {url} ({e}); is {tag} tagged on GitHub?")
    return hashlib.sha256(body).hexdigest()


def main():
    if len(sys.argv) != 2 or not TAG.fullmatch(sys.argv[1]):
        raise SystemExit("usage: python3 -I web/deploy/set_release.py vMAJOR.MINOR.PATCH")
    tag = sys.argv[1]
    sha = script_sha(tag)

    pages = {}
    for path in PAGES + DOWNLOAD_PAGES:
        page = path.read_text(encoding="utf-8")
        page, tags = swap_elements(page, "data-release", TAG, tag, "a vX.Y.Z tag")
        if path in PAGES:
            page, _ = swap_elements(page, "data-install-sha", SHA, sha, "a sha256")
        # the link that shows the tag goes to that release, not to "latest", which moves with the next release
        page, n_link = re.subn(r"(sgnd/komando/releases/tag/)v\d+\.\d+\.\d+", r"\g<1>" + tag, page)
        if not n_link:
            raise SystemExit(f"set_release: {path.name} has no link to releases/tag/vX.Y.Z")
        pages[path] = page

    content = CONTENT.read_text(encoding="utf-8")
    content, n_tag = re.subn(r"(export const release = ')v\d+\.\d+\.\d+(';)", r"\g<1>" + tag + r"\g<2>", content)
    content, n_csha = re.subn(r"(export const installSha = ')[0-9a-f]{64}(';)", r"\g<1>" + sha + r"\g<2>", content)
    if not (n_tag == 1 and n_csha == 1):
        raise SystemExit("set_release: home.en.mjs lost its release or its installSha line")

    guides = {}
    for path, release_word, sha_words in GUIDES:
        guide = path.read_text(encoding="utf-8")
        guide, n_url = re.subn(r"(sgnd/komando/)v\d+\.\d+\.\d+(/install\.sh)", r"\g<1>" + tag + r"\g<2>", guide)
        guide, n_rel = re.subn("(" + re.escape(release_word) + r")v\d+\.\d+\.\d+", r"\g<1>" + tag, guide)
        guide, n_sha = re.subn("(" + re.escape(sha_words) + r")[0-9a-f]{64}(`)", r"\g<1>" + sha + r"\g<2>", guide)
        guide, n_pin = re.subn(r"(KOMANDO_VERSION=)v\d+\.\d+\.\d+", r"\g<1>" + tag, guide)
        if not (n_url and n_rel and n_sha and n_pin == 2):
            raise SystemExit(f"set_release: {path.name} lost its install URL, its release tag, its sha256 line "
                             "or one of its two KOMANDO_VERSION pins")
        guides[path] = guide

    for path, page in pages.items():
        path.write_text(page, encoding="utf-8")
    CONTENT.write_text(content, encoding="utf-8")
    for path, guide in guides.items():
        path.write_text(guide, encoding="utf-8")
    subprocess.run([sys.executable, str(GUIDE_BUILD)], check=True)
    print(f"set_release: both home pages ({len(tags)} places each) and the Desktop docs' first page say {tag}; "
          f"install.sh sha256 {sha}")


if __name__ == "__main__":
    main()
