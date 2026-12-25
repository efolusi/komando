"""Copy the servable website into one output folder, and write its _headers file.

Run it from the repository root:

    python3 -I web/deploy/build_dist.py            # writes web/dist/
    python3 -I web/deploy/build_dist.py OUT_DIR    # writes OUT_DIR/
    python3 -I web/deploy/build_dist.py --keep-assets-from LIVE_DIST   # also keeps the live release's asset files

With --keep-assets-from, every file under LIVE_DIST/assets/ that this build does not have is copied in, so a tab left
open on the live release keeps its pictures and fonts for one more release (deploy-site.yml builds the live release
into LIVE_DIST first). A folder that is not there only warns.

Only these parts of web/site are copied (an allowlist):

    index.html, 404.html, share.jpg, assets/,
    the tab icons (favicon.ico, icon.svg, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png and
    manifest.webmanifest: efolusi/efolusi brand/logos/favicons/komando/),
    pricing/index.html, security/index.html, compare/index.html, download/index.html (the pages of design round 4),
    docs/index.html, docs/<platform>/index.html, docs/<platform>/<page>/index.html, docs/docs.css,
    id/index.html, id/404.html, id/<page>/index.html for the four pages above, id/docs/index.html, id/docs/<platform>/index.html, id/docs/<platform>/<page>/index.html
    (the Indonesian pages; they share docs.css and assets/ with the English ones; the platforms are cli, desktop, tablet,
    mobile and shared)

Hidden files (.DS_Store, .taste-skill/ ...) are never copied. A symbolic link anywhere in what is copied stops the
build: a committed link would otherwise publish whatever it points to (test: web/deploy/test_build_dist.py).
Everything else stays behind: README.md, build.mjs, content/, _shell/, test/, node_modules/, package.json,
docs/README.md, docs/build_apps.py, docs/nav.json, docs/src/, redirects.json, pictures/pictures.json, i18n/. After the copy, the script checks the output again
and stops with an error if a file that must never be served is in it (notes, Python, Markdown sources,
checker state, a demo page under assets/).

Every published stylesheet loses its comments (a /*! licence */ stays); the sources keep them.

Three things are written at build time, never committed, so they cannot drift from the pages:

- The release marker: every page gets <meta name="release" content="<full git sha>"> in its head, so anyone can
  check from outside which commit is live (as GET /healthz does for the APIs). The sha is GITHUB_SHA (in CI, on a v*
  tag it is the tag's commit) or `git rev-parse HEAD` of the checkout. It must be 40 hex digits. A committed page that
  already has one is refused, and the build checks the result: exactly one marker on every page.
- sitemap.xml: every page but the two not-found pages, with the hreflang alternates of the pages that exist in both languages
  and its lastmod: the day its committed file last changed in git.
- robots.txt: everything allowed, and the sitemap's address.
- A JSON-LD block in the head of every page but the not-found pages, and llms.txt and llms-full.txt (search.py).
- _redirects: every address the site had before the docs were grouped by platform, from web/site/redirects.json (301, each
  rule with and without the trailing slash, in both languages). Test: web/deploy/test_redirects.py.

The _headers file (Cloudflare Workers static assets read it; wrangler.jsonc serves this folder) sets the Content-Security-Policy and a few other
safety headers. script-src lists the sha256 hash of every inline <script> in the copied pages, worked out
now, so a later page edit gets the right hash at the next build. The site has no inline script (Meridian's
theme-init.js and marketing.js are same-origin files, covered by 'self'), so today the list is empty.
style-src is 'self' only: no page carries a style="..." attribute or a <style> element, and the build stops
when one does (the browser would ignore it under this policy, so the page would look wrong in production only).
Scripts may still set styles through the CSSOM (element.style.setProperty), which the policy allows.
"""

import base64
import hashlib
import html
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = REPO / "web" / "site"
DEFAULT_OUT = REPO / "web" / "dist"

SITE_URL = "https://komando.efolusi.com/"

# search.py beside this file: the structured data, the page dates and llms.txt (loaded by path: python3 -I does not put
# this folder on the import path)
_spec = importlib.util.spec_from_file_location("search", Path(__file__).with_name("search.py"))
search = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(search)
# what engines read beside the pages: fetched again within the hour, and served stale for a day while a new copy is read,
# so a crawler never waits on a cold read (the sitemap once took 3.6 s)
TEXT_CACHE = "public, max-age=3600, stale-while-revalidate=86400"
TEXT_FILES = {"/sitemap.xml": "application/xml; charset=utf-8", "/robots.txt": "text/plain; charset=utf-8",
              "/llms.txt": "text/plain; charset=utf-8", "/llms-full.txt": "text/plain; charset=utf-8"}

# 404.html and id/404.html are the not-found pages (wrangler.jsonc: "404-page"): Cloudflare serves the nearest one up the path
# the tab icons are the favicon set of the logo files (efolusi/efolusi brand/logos/favicons/komando/), copied as they are
ICON_FILES = ["favicon.ico", "icon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "manifest.webmanifest"]
TOP_FILES = ["index.html", "404.html", "share.jpg", *ICON_FILES]
# the product pages beside the home page (web/site/pages.mjs), in both languages
PAGES = ["pricing", "security", "compare", "download"]
PAGE_FILES = [f"{prefix}{page}/index.html" for prefix in ("", "id/") for page in PAGES]
TOP_DIRS = ["assets"]
DOCS_FILES = ["docs/index.html", "docs/docs.css"]
# the Indonesian tree: the home page and the docs home; its pages are found like the English ones
ID_FILES = ["id/index.html", "id/404.html", "id/docs/index.html"]

SHA = re.compile(r"[0-9a-f]{40}")
RELEASE_META = '<meta name="release" content="{sha}">'

# a <script> with one of these types holds data, not code: the browser never runs it, so it needs no hash
DATA_TYPES = {"application/json", "application/ld+json", "importmap"}

# the origins the pages load from, besides their own (checked against index.html and the guide pages)
CSP = [
    ("default-src", ["'self'"]),
    # Cloudflare injects its Web Analytics beacon on the zone; it loads from static.cloudflareinsights.com
    # and reports to cloudflareinsights.com. The inline script hashes are added here as well.
    ("script-src", ["'self'", "https://static.cloudflareinsights.com"]),
    # no 'unsafe-inline': the drawn app screens take colour from classes and Meridian 2.4.0 writes no style
    # attribute; refuse_inline_style() stops the build when a page brings one back
    ("style-src", ["'self'"]),
    ("font-src", ["'self'"]),  # Meridian's fonts are served from assets/meridian/assets/fonts/
    ("img-src", ["'self'", "data:"]),
    # the release number is written in at release time (set_release.py); the beacon reports to Cloudflare
    ("connect-src", ["'self'", "https://cloudflareinsights.com"]),
    ("frame-ancestors", ["'none'"]),
    ("base-uri", ["'self'"]),
    ("form-action", ["'self'"]),
    ("object-src", ["'none'"]),
]

OTHER_HEADERS = [
    ("X-Content-Type-Options", "nosniff"),
    # https only: the same value the efolusi.com zone sets for every host once (one year, subdomains, no preload); the
    # zone replaces what the Worker sends, so the site sends exactly that value and the two never disagree
    ("Strict-Transport-Security", "max-age=31536000; includeSubDomains"),
    ("Referrer-Policy", "strict-origin-when-cross-origin"),
    ("Permissions-Policy", "camera=(), microphone=(), geolocation=()"),
    # frame-ancestors already stops framing; this says the same to a browser too old to read it
    ("X-Frame-Options", "DENY"),
    # a page this site opens, or that opens it, gets no handle on its window
    ("Cross-Origin-Opener-Policy", "same-origin"),
]

# Every file under /assets/ is published under a name that carries its content (name.<10 hex of its sha256>.ext,
# hash_assets()), and every link to it, from a page, a stylesheet or a script, is rewritten to that name. A changed
# file is a new address, so a year-long immutable cache can never keep an old script beside a new page (what once
# reset the theme to dark), and a page change costs no revalidation round trip per file. The pages keep the
# Workers default (public, max-age=0, must-revalidate): a deploy is seen at once.
ASSET_CACHE = "public, max-age=31536000, immutable"
# The speculation rules (Chrome and Edge fetch a page of the site before the click): a same-origin file every page names
# in a Speculation-Rules header, so no inline script and no CSP keyword are needed (Safari rejects that keyword). A
# link held under the pointer for a moment, or pressed, is fetched ahead; never a file, another site or the page itself.
SPECULATION_FILE = "speculation-rules.json"
SPECULATION_PAGES = {"and": [{"href_matches": "/*"}, {"not": {"href_matches": "/*.*"}}]}
# a page of this site is fetched when its link is held under the pointer for a moment, and drawn ahead when it is pressed
SPECULATION_RULES = {
    "prefetch": [{"where": SPECULATION_PAGES, "eagerness": "moderate"}],
    "prerender": [{"where": SPECULATION_PAGES, "eagerness": "conservative"}],
}

# the files hash_assets() renames; anything else under assets/ (a licence text) keeps its name
HASHED = (".css", ".js", ".woff2", ".png", ".svg", ".jpg", ".webp")
# docs/docs.css is published under assets/ so it is cached like the other stylesheets
MOVED = {"docs/docs.css": "assets/docs.css"}


def fail(message):
    raise SystemExit(f"build_dist: {message}")


def hidden(rel):
    return any(part.startswith(".") for part in rel.parts)


def refuse_link(src):
    """Stop the build when src, or any folder between web/site and it, is a symbolic link.

    A committed link would make the build publish whatever it points to (a key in ~/.ssh, say), so no link is
    ever followed: the file must be a real file inside web/site.
    """
    rel = src.relative_to(SITE)
    path = SITE
    for part in rel.parts:
        path = path / part
        if path.is_symlink():
            fail(f"{path.relative_to(SITE)} is a symbolic link; the site holds only real files, so it is never published")
    root = SITE.resolve()
    if root not in src.resolve().parents:
        fail(f"{rel} resolves outside web/site")


def copy_file(src, out):
    rel = src.relative_to(SITE)
    if hidden(rel):
        return
    refuse_link(src)
    dst = out / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst, follow_symlinks=False)


def copy_site(out):
    for name in TOP_FILES + PAGE_FILES + DOCS_FILES + ID_FILES:
        src = SITE / name
        refuse_link(src)
        if not src.is_file():
            fail(f"{name} is missing from web/site")
        copy_file(src, out)
    for name in TOP_DIRS:
        refuse_link(SITE / name)
        for src in sorted((SITE / name).rglob("*")):
            if hidden(src.relative_to(SITE)):
                continue
            refuse_link(src)  # a linked folder too: rglob would list it without walking into it
            if src.is_file():
                copy_file(src, out)
    for prefix in ("", "id/"):
        # a platform's landing page (docs/cli/index.html) and its pages (docs/cli/<page>/index.html)
        pages = sorted(p for p in (SITE / f"{prefix}docs").glob("*/index.html") if p.parent.name != "src")
        pages += sorted(p for p in (SITE / f"{prefix}docs").glob("*/*/index.html") if p.parent.parent.name != "src")
        if not pages:
            fail(f"no {prefix}docs pages found: run scripts/docsgen and web/site/docs/build_apps.py first")
        for src in pages:
            copy_file(src, out)


class PageScan(HTMLParser):
    """Collects the code of every inline <script> and every on* attribute (CSP would block those)."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.scripts = []
        self.handlers = []
        self._code = None

    def handle_starttag(self, tag, attrs):
        for name, _ in attrs:
            if name.lower().startswith("on"):
                self.handlers.append(f"<{tag} {name}=...>")
        if tag == "script":
            a = dict(attrs)
            kind = (a.get("type") or "").strip().lower()
            self._code = None if "src" in a or kind in DATA_TYPES else []

    def handle_endtag(self, tag):
        if tag == "script" and self._code is not None:
            self.scripts.append("".join(self._code))
            self._code = None

    def handle_data(self, data):
        if self._code is not None:
            self._code.append(data)


class StyleScan(HTMLParser):
    """Collects every style="..." attribute and every <style> element (style-src 'self' blocks both)."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.found = []

    def handle_starttag(self, tag, attrs):
        if tag == "style":
            self.found.append("<style>")
        if any(name.lower() == "style" for name, _ in attrs):
            self.found.append(f"<{tag} style=...>")


def refuse_inline_style(out):
    """Stop the build when a page, or a fragment under assets/ that is pasted into one, has inline style."""
    for page in sorted(out.rglob("*.html")):
        scan = StyleScan()
        scan.feed(page.read_text(encoding="utf-8"))
        scan.close()
        if scan.found:
            fail(f"{page.relative_to(out).as_posix()} has inline style, which the CSP (style-src 'self') blocks; "
                 f"use a class in a stylesheet instead: {sorted(set(scan.found))}")


def script_hashes(out):
    hashes = []
    for page in sorted(out.rglob("*.html")):
        if page.relative_to(out).parts[0] == "assets":
            continue  # fragments under assets/ are pasted into a page as HTML; their scripts never run
        scan = PageScan()
        scan.feed(page.read_text(encoding="utf-8"))
        scan.close()
        if scan.handlers:
            fail(f"{page.relative_to(out)} has inline event handlers, which the CSP blocks: {scan.handlers}")
        for code in scan.scripts:
            digest = base64.b64encode(hashlib.sha256(code.encode("utf-8")).digest()).decode()
            h = f"'sha256-{digest}'"
            if h not in hashes:
                hashes.append(h)
    return hashes


def release_sha():
    """The commit being published: GITHUB_SHA in CI, otherwise the checkout's HEAD. Always 40 hex digits."""
    sha = os.environ.get("GITHUB_SHA", "").strip()
    if not sha:
        try:
            sha = subprocess.run(["git", "-C", str(REPO), "rev-parse", "HEAD"], check=True, capture_output=True, text=True).stdout.strip()
        except (OSError, subprocess.CalledProcessError):
            fail("no release to write into the pages: set GITHUB_SHA, or run this inside the git checkout")
    if not SHA.fullmatch(sha):
        fail(f"the release must be a full commit sha of 40 lowercase hex digits, not {sha!r}")
    return sha


def pages_of(out):
    """Every HTML page of the output, as paths relative to it (the fragments under assets/ are not pages)."""
    return [p.relative_to(out) for p in sorted(out.rglob("*.html")) if p.relative_to(out).parts[0] != "assets"]


def mark_release(out, sha):
    """Put the release marker in the head of every page, then check that each page has exactly one."""
    meta = RELEASE_META.format(sha=sha)
    for rel in pages_of(out):
        page = out / rel
        text = page.read_text(encoding="utf-8")
        if 'name="release"' in text:
            fail(f"{rel.as_posix()} already has a release meta; the build adds it, a page never carries its own")
        if text.count("</head>") != 1:
            fail(f"{rel.as_posix()} has no single </head> to put the release meta in")
        page.write_text(text.replace("</head>", meta + "\n</head>", 1), encoding="utf-8")
    for rel in pages_of(out):
        found = re.findall(r'<meta name="release" content="([^"]*)">', (out / rel).read_text(encoding="utf-8"))
        if found != [sha]:
            fail(f"{rel.as_posix()} must carry exactly one release meta with {sha}, found {found}")


EF_CLASS = re.compile(r"\.(ef-[A-Za-z0-9_-]+)")
EF_TOKEN = re.compile(r"\bef-[A-Za-z0-9_-]+")
CSS_URL = re.compile(r"""url\(\s*(['"]?)([^'")]+)\1\s*\)""")
CSS_IMPORT = re.compile(r"""@import\s+(?:url\()?\s*['"]([^'"]+)['"]\s*\)?\s*;""")
JS_IMPORT = re.compile(r"""(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}/[^'"]+)\2""")
HTML_REF = re.compile(r'((?:src|href)=")([^"#?:]+)((?:[?#][^"]*)?")')
GROUPS = ("@media", "@supports", "@layer", "@container", "@scope", "@starting-style")


def _skip(text, i):
    """The index after a string or a comment that starts at i, or i when none does."""
    if text.startswith("/*", i):
        end = text.find("*/", i + 2)
        return len(text) if end < 0 else end + 2
    if text[i] in "\"'":
        q, j = text[i], i + 1
        while j < len(text) and text[j] != q:
            j += 2 if text[j] == "\\" else 1
        return j + 1
    return i


def css_items(text):
    """The top-level parts of a stylesheet: ("stmt", prelude) for an at-statement, ("block", prelude, body) otherwise."""
    items, i, n = [], 0, len(text)
    while i < n:
        while i < n and (text[i].isspace() or text.startswith("/*", i)):
            i = _skip(text, i) if text.startswith("/*", i) else i + 1
        if i >= n:
            break
        j, depth = i, 0
        while j < n:
            k = _skip(text, j)
            if k != j:
                j = k
                continue
            c = text[j]
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
            elif depth == 0 and c in "{;":
                break
            j += 1
        prelude = text[i:j].strip()
        if j >= n:
            break
        if text[j] == ";":
            items.append(("stmt", prelude))
            i = j + 1
            continue
        k, d = j + 1, 1
        while k < n and d:
            m = _skip(text, k)
            if m != k:
                k = m
                continue
            d += {"{": 1, "}": -1}.get(text[k], 0)
            k += 1
        items.append(("block", prelude, text[j + 1:k - 1]))
        i = k
    return items


def _outside_parens(selector):
    """The selector without what stands in parentheses: :not(.ef-x) or :where(.ef-x) never decides that a rule is used."""
    out, depth = [], 0
    for c in selector:
        if c == "(":
            depth += 1
        elif c == ")":
            depth -= 1
        elif depth == 0:
            out.append(c)
    return "".join(out)


def _split_selectors(prelude):
    parts, depth, cur = [], 0, []
    for c in prelude:
        depth += c == "("
        depth -= c == ")"
        if c == "," and depth == 0:
            parts.append("".join(cur).strip())
            cur = []
        else:
            cur.append(c)
    parts.append("".join(cur).strip())
    return [p for p in parts if p]


def purge_components(text, used):
    """Keep the rules of Meridian's components.css whose ef- classes the site uses (the rest is 300 KB the pages never
    match). A selector stays when every ef- class it names outside parentheses is used; a block of a group rule
    (@media, @layer ...) stays when anything in it does; every other at-rule stays."""
    out = []
    for item in css_items(text):
        if item[0] == "stmt":
            out.append(item[1] + ";")
            continue
        _, pre, body = item
        if pre.startswith("@"):
            if pre.split()[0].split("{")[0].lower() in GROUPS:
                inner = purge_components(body, used)
                if inner.strip():
                    out.append(f"{pre}{{{inner}}}")
            else:
                out.append(f"{pre}{{{body}}}")
            continue
        keep = [sel for sel in _split_selectors(pre) if all(c in used for c in EF_CLASS.findall(_outside_parens(sel)))]
        if keep:
            out.append(",".join(keep) + "{" + body + "}")
    return "\n".join(out)


def drop_unused_keyframes(text, elsewhere):
    """Remove the @keyframes no kept rule and no other stylesheet of the site names."""
    names = re.findall(r"@keyframes\s+([A-Za-z0-9_-]+)", text)
    for name in names:
        rest = re.sub(r"@keyframes\s+" + re.escape(name) + r"\b", "", text)
        if not re.search(r"\b" + re.escape(name) + r"\b", rest + elsewhere):
            text = re.sub(r"@keyframes\s+" + re.escape(name) + r"\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", "", text)
    return text


def bundle_meridian(out):
    """assets/meridian/styles.css becomes one file: its @imports are inlined in order (no chain of eight requests
    before the first paint), and components.css keeps only the rules the site's pages and scripts can match. The
    inlined files leave the output."""
    root = out / "assets" / "meridian" / "styles.css"
    if not root.is_file():
        return
    texts = [p.read_text(encoding="utf-8", errors="replace") for p in sorted(out.rglob("*")) if p.suffix in (".html", ".js")]
    texts += [p.read_text(encoding="utf-8") for p in (out / "assets").rglob("*.css") if "meridian" not in p.parts]
    used = set(EF_TOKEN.findall("\n".join(texts)))
    inlined = []

    def inline(path):
        text = path.read_text(encoding="utf-8")
        if path.name == "components.css":
            text = purge_components(text, used)

        def rebase(match):
            q, link = match.group(1), match.group(2)
            if re.match(r"[a-z]+:|/|#", link):
                return match.group(0)
            target = (path.parent / link).resolve()
            return f"url({q}{os.path.relpath(target, root.parent.resolve()).replace(os.sep, '/')}{q})"

        text = CSS_URL.sub(rebase, text)

        def expand(match):
            child = (path.parent / match.group(1)).resolve()
            if not child.is_file():
                fail(f"{path.relative_to(out).as_posix()} imports {match.group(1)}, which is not in the output")
            inlined.append(child)
            return inline(child)

        return CSS_IMPORT.sub(expand, text)

    bundle = inline(root.resolve())
    elsewhere = "\n".join(texts)
    root.write_text(drop_unused_keyframes(bundle, elsewhere), encoding="utf-8")
    for p in inlined:
        if p.resolve() != root.resolve() and p.is_file():
            p.unlink()


def _word(c):
    return c.isalnum() or c in "-_"


# url( with no quote after it: everything up to the closing ) is the address
UNQUOTED_URL = re.compile(r"url\(\s*(?![\s'\"])[^)]*\)", re.I)


def strip_comments(text):
    """A stylesheet without its comments: a /* ... */ outside a string goes, a /*! ... */ (a licence) stays. A comment
    reads as nothing, so nothing takes its place, except a space between two word characters, which would otherwise
    run into one word; a line it emptied goes. An escaped character (a backslash and the one after it) and an unquoted
    url(...) are copied as they are: a "/*" there starts no comment."""
    out, i, n = [], 0, len(text)
    while i < n:
        if text[i] == "\\":
            out.append(text[i:i + 2])
            i += 2
            continue
        m = UNQUOTED_URL.match(text, i)
        if m:
            out.append(m.group(0))
            i = m.end()
            continue
        j = _skip(text, i)
        if j == i:
            out.append(text[i])
            i += 1
            continue
        if text.startswith("/*", i) and not text.startswith("/*!", i):
            if out and j < n and _word(out[-1][-1]) and _word(text[j]):
                out.append(" ")
        else:
            out.append(text[i:j])
        i = j
    return re.sub(r"\n[ \t]*(?=\n)", "", "".join(out))


def strip_css_comments(out):
    """Every published stylesheet loses its comments (they are for the people who edit the sources, which keep them):
    on a docs page they were about a tenth of what the three stylesheets weigh."""
    for p in sorted((out / "assets").rglob("*.css")):
        p.write_text(strip_comments(p.read_text(encoding="utf-8")), encoding="utf-8")


HASHED_NAME = re.compile(r"\.[0-9a-f]{10}\.[a-z0-9]+$")
NOTICES = "notices"


def move_notices(out):
    """The files under assets/ that keep their names (licence and version texts, the icon credits) go to notices/: the
    year-long immutable cache of /assets/* is only safe for a name that carries its content."""
    for p in sorted((out / "assets").rglob("*")):
        if p.is_file() and not HASHED_NAME.search(p.name):
            dst = out / NOTICES / p.relative_to(out / "assets")
            dst.parent.mkdir(parents=True, exist_ok=True)
            p.rename(dst)


def move_files(out):
    for src, dst in MOVED.items():
        if not (out / src).is_file():
            continue
        (out / dst).parent.mkdir(parents=True, exist_ok=True)
        moved_from = (out / src).resolve()
        (out / src).rename(out / dst)
        for rel in pages_of(out):
            page = out / rel

            def relink(match):
                link = match.group(2)
                if re.match(r"[a-z]+:", link):
                    return match.group(0)
                t = ((out / link.lstrip("/")) if link.startswith("/") else (page.parent / link)).resolve()
                if t != moved_from:
                    return match.group(0)
                new = "/" + dst if link.startswith("/") else os.path.relpath(out / dst, page.parent).replace(os.sep, "/")
                return f"{match.group(1)}{new}{match.group(3)}"

            page.write_text(HTML_REF.sub(relink, page.read_text(encoding="utf-8")), encoding="utf-8")


def _target(base, link, rel_name, out):
    """The output file a link points to, or None when it leaves assets/; only 404.html may link from the root."""
    root = out.resolve()
    from_root = link.startswith("/")
    if from_root and rel_name != "404.html" and link.startswith("/assets/"):
        fail(f"{rel_name} links {link} from the site root; only 404.html may, every other page links relative to itself")
    target = (root / link.lstrip("/") if from_root else base / link).resolve()
    return target


def hash_assets(out):
    """Publish every asset under a name that carries its content, leaves first (fonts and pictures, then the
    stylesheets and scripts that name them), and rewrite every link to it: in a stylesheet's url(), in a script's
    import, and in the pages. A link to a file that is not in the output stops the build."""
    root = out.resolve()
    assets_dir = (out / "assets").resolve()
    pending = {p.resolve() for p in (out / "assets").rglob("*") if p.is_file() and p.suffix in HASHED}
    names = {}

    def refs(p):
        if p.suffix == ".css":
            links = [m.group(2) for m in CSS_URL.finditer(p.read_text(encoding="utf-8"))]
        elif p.suffix == ".js":
            links = [m.group(3) for m in JS_IMPORT.finditer(p.read_text(encoding="utf-8"))]
        else:
            return []
        found = []
        for link in links:
            if re.match(r"[a-z]+:|#|data:", link):
                continue
            t = (root / link.lstrip("/") if link.startswith("/") else p.parent / link.split("?")[0].split("#")[0]).resolve()
            if not t.is_file() and t not in names:
                fail(f"{p.relative_to(root).as_posix()} links {link}, which is not a file of the output")
            found.append(t)
        return found

    def rewrite(p):
        def swap(link):
            t = (p.parent / link).resolve()
            if t not in names:
                return link
            new = os.path.relpath(names[t], p.parent).replace(os.sep, "/")
            # a module specifier must start with ./ or ../, or the browser reads it as a package name
            return new if new.startswith("../") or p.suffix == ".css" else "./" + new
        text = p.read_text(encoding="utf-8")
        if p.suffix == ".css":
            text = CSS_URL.sub(lambda m: f"url({m.group(1)}{swap(m.group(2))}{m.group(1)})", text)
        else:
            text = JS_IMPORT.sub(lambda m: f"{m.group(1)}{m.group(2)}{swap(m.group(3))}{m.group(2)}", text)
        p.write_text(text, encoding="utf-8")

    while pending:
        ready = [p for p in sorted(pending) if not any(d in pending and d != p for d in refs(p))]
        if not ready:
            fail("the assets import each other in a circle: " + ", ".join(p.relative_to(root).as_posix() for p in sorted(pending)))
        for p in ready:
            if p.suffix in (".css", ".js"):
                rewrite(p)
            digest = hashlib.sha256(p.read_bytes()).hexdigest()[:10]
            new = p.with_name(f"{p.stem}.{digest}{p.suffix}")
            p.rename(new)
            names[p] = new
            pending.discard(p)

    for rel in pages_of(out):
        page = out / rel

        def swap(match):
            link = match.group(2)
            if re.match(r"[a-z]+:", link) or not (link.startswith("/assets/") or "assets/" in link):
                return match.group(0)
            t = _target(page.parent, link, rel.as_posix() if rel.name != "404.html" else "404.html", out)
            if assets_dir not in t.parents:
                return match.group(0)
            if t not in names:
                if t.is_file():
                    return match.group(0)  # an asset that keeps its name (a licence text)
                fail(f"{rel.as_posix()} links {link}, which is not a file of the output")
            new = names[t]
            link_new = "/" + new.relative_to(root).as_posix() if link.startswith("/") else os.path.relpath(new, page.parent.resolve()).replace(os.sep, "/")
            return f"{match.group(1)}{link_new}{match.group(3)}"

        page.write_text(HTML_REF.sub(swap, page.read_text(encoding="utf-8")), encoding="utf-8")


def page_url(rel):
    return SITE_URL + rel.as_posix().removesuffix("index.html")


def write_sitemap(out, dates):
    """sitemap.xml: every page but the not-found pages, its lastmod when git knows it (dates: search.page_dates()), and
    for a page that exists in both languages its hreflang alternates."""
    rels = [r for r in pages_of(out) if r.name != "404.html"]
    known = {r.as_posix() for r in rels}
    entries = []
    for rel in rels:
        name = rel.as_posix()
        english = name[3:] if name.startswith("id/") else name
        lines = [f"<loc>{html.escape(page_url(rel))}</loc>"]
        if dates.get(name):
            lines.append(f"<lastmod>{dates[name]}</lastmod>")
        if english in known and "id/" + english in known:
            for code, target in (("en", english), ("id", "id/" + english), ("x-default", english)):
                lines.append(f'<xhtml:link rel="alternate" hreflang="{code}" href="{html.escape(page_url(Path(target)))}"/>')
        entries.append("<url>" + "".join(lines) + "</url>")
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
           + "\n".join(entries) + "\n</urlset>\n")
    (out / "sitemap.xml").write_text(xml, encoding="utf-8")


def redirect_rules():
    """(from, to) of every rule: the English address and the Indonesian one, each with and without its trailing slash."""
    data = json.loads((SITE / "redirects.json").read_text(encoding="utf-8"))
    rules = []
    for prefix in ("", "/id"):
        for r in data["redirects"]:
            src, dst = prefix + r["from"], prefix + r["to"]
            rules.append((src, dst))
            rules.append((src.rstrip("/"), dst))
    return data.get("status", 301), rules


def write_redirects(out):
    """_redirects: Workers static assets read it beside _headers. Each line is: from to status."""
    status, rules = redirect_rules()
    (out / "_redirects").write_text("".join(f"{a} {b} {status}\n" for a, b in rules), encoding="utf-8")


def write_speculation_rules(out):
    (out / SPECULATION_FILE).write_text(json.dumps(SPECULATION_RULES, indent=1) + "\n", encoding="utf-8")


def write_robots(out):
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n", encoding="utf-8")


def check_output(out):
    """Stop the build when anything that must never be served is in the output."""
    bad = []
    for path in sorted(out.rglob("*")):
        rel = path.relative_to(out)
        if rel.name in ("_headers", "_redirects"):
            continue
        name = rel.name.lower()
        if path.is_symlink():
            bad.append(f"{rel} (a symbolic link)")
        elif hidden(rel):
            bad.append(f"{rel} (hidden file)")
        elif rel.parts[:2] == ("docs", "src") or rel.parts[:3] == ("id", "docs", "src"):
            bad.append(f"{rel} (source)")
        elif path.is_file() and name.endswith((".md", ".py", ".pyc", ".sh", ".map")):
            bad.append(f"{rel} (notes or source)")
        elif path.is_file() and rel.parts[0] == "assets" and name.endswith(".html"):
            head = path.read_text(encoding="utf-8", errors="replace")[:400].lower()
            if "<!doctype" in head or "<html" in head:
                bad.append(f"{rel} (a full demo page under assets/)")
    if bad:
        fail("these must never be served:\n  " + "\n  ".join(bad))


def write_headers(out, hashes):
    policy = []
    for directive, sources in CSP:
        if directive == "script-src":
            sources = sources + hashes
        policy.append(" ".join([directive] + sources))
    lines = ["/*", f"  Content-Security-Policy: {'; '.join(policy)}"]
    lines += [f"  {name}: {value}" for name, value in OTHER_HEADERS]
    lines += [f'  Speculation-Rules: "/{SPECULATION_FILE}"']
    lines += ["", f"/{SPECULATION_FILE}", "  Content-Type: application/speculationrules+json"]
    for path, kind in TEXT_FILES.items():
        lines += ["", path, f"  Content-Type: {kind}", f"  Cache-Control: {TEXT_CACHE}"]
    lines += ["", "/assets/*", f"  Cache-Control: {ASSET_CACHE}", ""]
    (out / "_headers").write_text("\n".join(lines), encoding="utf-8")


def keep_assets(out, live):
    """Copy the live release's asset files that this build does not have, so an open tab keeps them a release longer."""
    if not (live / "assets").is_dir():
        print(f"build_dist: warning: {live}/assets is not there; the live release's assets are not kept")
        return 0
    kept = 0
    for src in sorted((live / "assets").rglob("*")):
        rel = src.relative_to(live)
        if src.is_file() and not src.is_symlink() and not hidden(rel) and not (out / rel).exists():
            (out / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, out / rel, follow_symlinks=False)
            kept += 1
    return kept


def main():
    args = sys.argv[1:]
    live = None
    if "--keep-assets-from" in args:
        i = args.index("--keep-assets-from")
        if i + 1 >= len(args):
            fail("--keep-assets-from needs the folder of the live release's build")
        live = Path(args[i + 1]).resolve()
        del args[i:i + 2]
    if len(args) > 1:
        fail("usage: python3 -I web/deploy/build_dist.py [OUT_DIR] [--keep-assets-from LIVE_DIST]")
    out = Path(args[0]).resolve() if args else DEFAULT_OUT
    sha = release_sha()  # first: a bad release must not leave a half-written output behind
    # the output is deleted and made again: never let it be the site, the repository or a folder above them
    if out == SITE or SITE in out.parents or out in SITE.parents or out == REPO or out in REPO.parents:
        fail(f"{out} overlaps the site sources; pick a folder outside web/site, such as web/dist")
    # only an earlier output (it holds _headers) or an empty folder is deleted: a wrong path such as
    # ~/Documents stops here instead of being emptied
    if out.exists():
        if not out.is_dir() or (any(out.iterdir()) and not (out / "_headers").is_file()):
            fail(f"{out} exists and is not an earlier output of this script (no _headers in it); "
                 "pick a new folder, or delete that one yourself")
        shutil.rmtree(out)
    out.mkdir(parents=True)
    copy_site(out)
    check_output(out)
    mark_release(out, sha)
    dates = search.page_dates(REPO)
    ld = search.add_structured_data(out, pages_of(out), dates)
    bundle_meridian(out)
    move_files(out)
    strip_css_comments(out)
    hash_assets(out)
    refuse_inline_style(out)
    hashes = script_hashes(out)
    move_notices(out)
    write_headers(out, hashes)
    write_sitemap(out, dates)
    write_robots(out)
    docs = search.write_llms(out)
    write_redirects(out)
    write_speculation_rules(out)
    kept = keep_assets(out, live) if live else 0
    files = [p for p in out.rglob("*") if p.is_file()]
    print(f"build_dist: {len(files)} files in {out}, {len(hashes)} inline script hashes in _headers, "
          f"structured data on {ld} pages, {docs} docs pages in llms.txt, page dates from git: {len(dates)} files"
          + (f", {kept} asset files kept from the live release" if live else ""))


if __name__ == "__main__":
    main()
