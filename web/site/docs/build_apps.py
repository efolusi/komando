#!/usr/bin/env python3
"""Build the docs of the komando apps: web/site/docs/<platform>/<slug>/index.html from web/site/docs/src/<platform>/<slug>.md.

    python3 web/site/docs/build_apps.py           build every page, then check every link
    python3 web/site/docs/build_apps.py --check   only check the links (the home pages and the docs, English and Indonesian)

The platforms this file builds are desktop (Komando for Mac today), tablet and mobile. The CLI and the pages every platform
shares are built by scripts/docsgen. Standard library only. The built pages are committed, so the site keeps needing no build
step to serve. Each page's head, header and footer come from the shell partials in web/site/_shell/<lang>/, which
web/site/build.mjs renders with Meridian. The side navigation's platform switch and its "Shared by all" block come from
web/site/docs/nav.json, the file scripts/docsgen reads too.

Two languages. English pages come from src/<platform>/<slug>.md into docs/<platform>/<slug>/. An Indonesian page comes from
src/<platform>/<slug>.id.md into id/docs/<platform>/<slug>/ and takes its words (page titles and summaries, groups, the
interface text this file writes, and the "coming" list) from i18n/apps.id.json. The Indonesian page keeps the English page's
heading anchors, heading by heading; the build stops if the two sources do not have the same headings. Every page has a twin.

Each platform's landing page is its src/<platform>/index.md, with a status table and the list of its pages built under it.

Lists that live in this file and nowhere else:
  PAGES   every page of a platform: its section, slug, title and one-line summary, in the order of the platform's pages.
  COMING  every part of the apps the docs describe that is not built yet, with the platforms whose "Coming soon" page lists
          it. A page marks it with {coming:ID}. When a part ships, delete its entry, take its {coming:ID} out of the pages,
          write the steps, and build.
  STATUS  each system of each platform and its state today.

The page text is a small Markdown: ## and ### headings, paragraphs, "1." and "-" lists (one level), **bold** for the app's own
button names, `mono` for commands, addresses and paths, [text](target) links, and "> " for a note box. Link targets:
"docs:PLATFORM/SLUG" or "docs:PLATFORM/SLUG#anchor" for a docs page of any platform (cli, desktop, tablet, mobile, shared),
"site:#anchor" for the home page, "#anchor" on the same page, or a full https:// address. Directives, each on its own:
  {coming:ID}            an inline "Coming" pill that links to the item on the platform's Coming soon page
  {shot:NAME|caption}    on its own line: a picture of the app. NAME is an entry of pictures/pictures.json. The page shows it,
                         light and dark, only when the entry is ready; check_pictures.py stops the build on a name that is
                         not in the list or a page that names a picture that is not ready.
"""
import html
import json
import os
import re
import sys
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))          # web/site/docs
SITE = os.path.dirname(HERE)                                # web/site
SRC = os.path.join(HERE, "src")
ID_JSON = os.path.join(SITE, "i18n", "apps.id.json")
NAV_JSON = os.path.join(HERE, "nav.json")
PICTURES_JSON = os.path.join(SITE, "pictures", "pictures.json")

PLATFORMS = ["desktop", "tablet", "mobile"]                 # the ones this file builds

# (section, slug, title, summary). A platform's landing lists them in this order, under each section.
PAGES = {
    "desktop": [
        ("Start here", "first-ten-minutes", "Your first ten minutes",
         "Install the Komando command line, open the app, add one server and open a terminal on it."),
        ("Start here", "add-a-host", "Add a server",
         "Put a server in the inventory, test it, and import the ones you already have."),
        ("Start here", "log-in", "Log in with a key or a password",
         "Choose how Komando logs in to a server, trust its identity, and change it later."),
        ("Start here", "add-a-connection", "Add a database, cache or anything else",
         "Add a database, cache, storage, cluster, registry or message queue, and check it."),
        ("Start here", "home-and-findings", "Home and findings",
         "See what needs attention and fix it with one button."),
        ("Start here", "the-window", "Find your way around the window",
         "The places and their groups, their shortcuts, making room, reloading, tabs and the menu bar icon."),
        ("Servers", "open-a-terminal", "Open a terminal",
         "Get a command prompt on a server, split it, and reconnect."),
        ("Servers", "files", "Files and copying between servers",
         "Copy files between this Mac and a server."),
        ("Servers", "services", "Services",
         "See a server's services and restart, stop or start one."),
        ("Servers", "logs", "Logs",
         "Read a server's system log, one service's log or a log file, and follow it live."),
        ("Servers", "updates", "Updates",
         "See which updates a server is waiting for, install them, and reboot when one needs it."),
        ("Servers", "containers", "Containers",
         "See a server's Docker containers, their logs, and restart or stop one."),
        ("Servers", "jobs", "Jobs",
         "Start a long command that keeps running after you disconnect, and follow its log."),
        ("Data and networks", "databases", "Databases",
         "Query a database safely, and change data only when you mean to."),
        ("Data and networks", "caches", "Caches",
         "Find a key in a cache such as Redis, read it, and change it on purpose."),
        ("Data and networks", "port-forwarding", "Port forwarding",
         "Reach a database or a web page on a server from this Mac through a tunnel."),
        ("Data and networks", "vpn", "VPNs",
         "Add a VPN, bring it up and down, and know when it drops."),
        ("Tools", "vault", "Vault",
         "Give Komando the passwords and keys it needs, and put a key on a server."),
        ("Tools", "snippets", "Snippets",
         "Run a saved command on one server or a whole group, and save your own."),
        ("Tools", "agent", "The agent",
         "Describe a problem in words and let the agent find it and fix it, asking first."),
        ("Safety", "touch-id-and-safety", "Touch ID and safety",
         "Allow changes, protected targets, the audit log and the Touch ID lock."),
        ("Safety", "edit-or-remove", "Edit, protect or remove",
         "Change a server or connection, protect it, or take it out of the inventory."),
        ("About these pages", "coming", "Coming soon",
         "The parts of Komando on a desktop that these pages describe and that are coming soon."),
    ],
    "tablet": [],
    "mobile": [
        ("Start here", "pair", "Pair the phone",
         "Connect the phone to the machine where Komando lives and trust its identity."),
        ("Start here", "network-checks", "The read key and Network checks",
         "What the phone's read key may do, how to turn Network checks on, and what to do when the line and the switch differ."),
        ("Use it", "home-and-targets", "Home and targets",
         "See what needs attention, fix it with Face ID, and look at a target."),
        ("Use it", "agent", "The agent on the phone",
         "Describe a problem in words and let the agent look into it, asking first."),
        ("Use it", "settings", "Settings, notifications and importing",
         "The Komando machine, notifications, and bringing your inventory over."),
        ("About these pages", "coming", "Coming soon",
         "The parts of Komando on a phone that these pages describe and that are coming soon."),
    ],
}

# The systems of each platform. The site shows the product as it will ship (no dates, no test stages): each system
# carries the Coming soon badge until its app can be downloaded.
STATUS = {
    "desktop": ["Mac", "Windows", "Linux"],
    "tablet": ["iPad", "Android tablet"],
    "mobile": ["iPhone", "Android phone"],
}

# The platforms whose app can be downloaded. While a platform's whole app is Coming soon, its landing page says so
# once (the box at the top and the systems table) and its page cards carry no chip; once the app ships, a card whose
# page marks parts as Coming soon carries the "Parts coming soon" chip.
RELEASED = set()

# id: (title, what it does, in the present tense, what works today instead, the platforms whose Coming soon page lists it).
# One place: the pages only point here.
COMING = {
    "app-download": (
        "A download link for the apps",
        "A link to Komando for Mac and to the App Store for iPhone and iPad.",
        "The command line: see Getting started.",
        ("desktop", "mobile")),
    "ask-each-time": (
        "Ask each time, for a server or connection",
        "A fourth choice under Log in with on New Host and Edit Host, and on a connection's password: nothing "
        "is saved, and the password is asked for in a tab each time Komando connects.",
        "Komando has the mode (`--login ask`). The forms offer SSH Agent, Saved Key and Password, and a connection's "
        "password is saved. VPN forms already have their own Ask each time.",
        ("desktop",)),
    "edit-login": (
        "Change a connection's password in its Edit sheet",
        "Edit… on a database or cache gets a new-password field, as Edit Host… has: the saved one shows as a line, "
        "and an empty field keeps it.",
        "Replace the value on the Vault page.",
        ("desktop",)),
    "group-tools": (
        "Group tools on Servers",
        "Add Servers to Group… (tick several servers), Change Login for Group… (one login for every server in a "
        "group, with a practice run first), and Add to group when you import.",
        "You set a server's groups under Groups when you add or edit it.",
        ("desktop",)),
    "held-screens": (
        "More screens in the apps",
        "Services, Jobs, a cache's Keys tab and Info check, a database's quick checks and the tables beside its "
        "query, a cluster's checks and its pod and deployment pages, a container's Start, Stop and Restart and freeing its space, a log's Follow, installing updates and rebooting a server, and changing a server's files in Files.",
        "Each of these runs on the command line: each page shows the command.",
        ("desktop", "mobile")),
    "phone-files": (
        "Files on iPhone and iPad",
        "A Browse Files button on each server and storage bucket in the phone app.",
        "Copy files with `komando copy` on the command line.",
        ("mobile",)),
    "phone-snippets": (
        "Snippets on iPhone and iPad",
        "Pick a saved snippet and run it on a server from the phone. One that changes something goes "
        "through the agent's approval card.",
        "Run snippets with `komando snippet exec` on the command line.",
        ("mobile",)),
    "home-updates": (
        "Security updates on Home",
        "A card on Home such as \"3 servers have security updates.\" with Review, and one for a server "
        "that needs a reboot.",
        "You see updates on each server's Updates tab.",
        ("desktop",)),
    "db-backups": (
        "A database's Backups tab",
        "The database's backups, Back Up Now, and Restore, which always asks first.",
        "Back up and restore on the command line: see Databases in the CLI docs.",
        ("desktop",)),
    "connection-changes": (
        "Changing storage, a cluster, a registry or a queue",
        "Buttons to upload to a bucket, restart a deployment or send a message to a queue.",
        "⌘K, then Run a Command….",
        ("desktop",)),
    "upgrade": (
        "The upgrade",
        "Sync between devices, teams, built-in AI without your own key, and approving from your phone.",
        "Komando and its apps are free, and everything on your own devices works without it.",
        ("desktop", "mobile")),
}

with open(NAV_JSON, encoding="utf-8") as _f:
    NAV = json.load(_f)
TITLE = {(pf, p[1]): p[2] for pf, ps in PAGES.items() for p in ps}
SUMMARY = {(pf, p[1]): p[3] for pf, ps in PAGES.items() for p in ps}
BUTTON_NAMES = "The app's own button names are in {bold}."
# the first pages a platform's landing points to
START = {
    "desktop": ["first-ten-minutes", "updates", "coming"],
    "tablet": [],
    "mobile": ["pair", "home-and-targets", "coming"],
}
PLATFORM_NAME = {"cli": "CLI", "desktop": "Desktop", "tablet": "Tablet", "mobile": "Mobile"}


class Lang:
    """English words are the ones in this file; Indonesian words come from i18n/apps.id.json."""

    def __init__(self, code):
        self.code = code
        self.base = "id/" if code == "id" else ""   # the folder the language lives in, under web/site/
        if code == "id":
            with open(ID_JSON, encoding="utf-8") as f:
                self.words = json.load(f)
        else:
            self.words = None

    def out(self, platform):
        return os.path.join(SITE, self.base, "docs", platform)

    def ui(self, text):
        """An interface string: the English text itself, or its Indonesian twin."""
        if self.words is None:
            return text
        if text not in self.words["ui"]:
            raise SystemExit(f"{ID_JSON}: no Indonesian text for {text!r}")
        return self.words["ui"][text]

    def group(self, name):
        return name if self.words is None else self.words["groups"][name]

    def platform(self, pf):
        return self.ui(PLATFORM_NAME[pf])

    def title(self, pf, slug):
        return TITLE[(pf, slug)] if self.words is None else self.words["pages"][f"{pf}/{slug}"]["title"]

    def summary(self, pf, slug):
        return SUMMARY[(pf, slug)] if self.words is None else self.words["pages"][f"{pf}/{slug}"]["summary"]

    def coming(self, cid):
        """(title, what it does, what works today instead) of a COMING entry."""
        if self.words is None:
            return COMING[cid][:3]
        t = self.words["coming"][cid]
        return t["title"], t["what"], t["waits"]

    def shared_title(self, slug):
        for s in NAV["shared"]:
            if s["slug"] == slug:
                return s["title"][self.code]
        raise SystemExit(f"nav.json has no shared page {slug!r}")


def slugify(text):
    text = re.sub(r"<[^>]+>", "", text)
    text = html.unescape(text).lower()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "section"


def page_path(platform, slug):
    """A page's own path under the site: docs/desktop/ for a landing (slug None), docs/desktop/files/ for a page."""
    return f"docs/{platform}/" + ("" if slug is None else f"{slug}/")


def rel(src, dst):
    """The link from the folder src to the folder dst; both are paths under the site that end in '/' ('' is the root)."""
    a = [x for x in src.split("/") if x]
    b = [x for x in dst.split("/") if x]
    i = 0
    while i < len(a) and i < len(b) and a[i] == b[i]:
        i += 1
    out = "../" * (len(a) - i) + "/".join(b[i:])
    if b[i:]:
        out += "/"
    return out or "./"


def rel_root(path, lang):
    """The way from a page's folder up to web/site/."""
    return "../" * len([x for x in path.split("/") if x]) + ("../" if lang.code == "id" else "")


class Page:
    def __init__(self, platform, slug, lang):
        self.platform = platform
        self.slug = slug
        self.path = page_path(platform, slug)
        self.lang = lang
        self.coming = []      # COMING ids this page names
        self.shots = []       # picture names this page asks for
        self.ids = None       # heading ids to use, in order (an Indonesian page takes its English page's)


def docs_href(page, target):
    """A link to a docs page of any platform: target 'PLATFORM/SLUG' or 'PLATFORM/SLUG#anchor' (SLUG may be empty)."""
    where, _, anchor = target.partition("#")
    platform, _, slug = where.partition("/")
    if platform not in ("cli", "desktop", "tablet", "mobile", "shared"):
        raise SystemExit(f"{page.path}: no platform named {platform!r} in the link docs:{target}")
    if platform in PAGES and slug and (platform, slug) not in TITLE:
        raise SystemExit(f"{page.path}: no {platform} page named {slug!r}")
    href = rel(page.path, f"docs/{platform}/" + (f"{slug}/" if slug else ""))
    return href + (f"#{anchor}" if anchor else "")


CODE_PLAIN = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_")
CODE_PIECE_MAX = 24   # the longest nb span: 24 characters of code fit a 320 px screen


def code_break_after(w, i):
    """Whether a line may end after w[i] (see code_html)."""
    if i + 1 >= len(w) or w[i + 1] == w[i]:
        return False
    c, n = w[i], w[i + 1]
    if c in "/|":
        return True
    if c in ",=&":
        return i >= 2
    if c == ":":
        return i >= 2 and n != "/"
    if c != "." or len(w) <= 20 or not ("a" <= n <= "z" or "A" <= n <= "Z"):
        return False
    label = CODE_PLAIN | {"-"}
    before = 0
    while i - 1 - before >= 0 and w[i - 1 - before] in label:
        before += 1
    after = 0
    while i + 1 + after < len(w) and w[i + 1 + after] in label:
        after += 1
    end = i + 1 + after
    return before >= 3 and after >= 2 and end < len(w) and w[end] in "./"


def code_html(s):
    """The HTML inside a <code> element: a command, flag or address wraps only at a space,
    after a / or |, or after a , = & or : (not a :/) that has two characters before it, never
    inside a word or a flag such as --dry-run. In a word of more than 20 characters a "." may end a line too, when it ends
    a host label: at least 3 label characters before it, a label of at least 2 that starts with a letter after it, and a
    "." or "/" after that label, so a version (v0.33.1, vX.Y.Z) and a file ending (install.sh) never split. Each piece
    between those points that holds more than ASCII letters, digits and "_" and has at most 24 characters is one
    unbreakable span (class nb, white-space: nowrap in assets/site.css); a longer one is cut into spans of at most 24
    (after its last "-" or "_" that fits, else at 24), joined by <wbr>, so it breaks only at those joins. A <wbr> marks each break point.
    The same rule as codeText in parts.mjs and codeHTML in scripts/docsgen."""
    def piece(p):
        if set(p) <= CODE_PLAIN:
            return html.escape(p)
        spans, k = [], 0
        while k < len(p):
            end = min(k + CODE_PIECE_MAX, len(p))
            if end < len(p):
                end = next((j for j in range(end, k, -1) if p[j - 1] in "-_"), end)
            spans.append(f'<span class="nb">{html.escape(p[k:end])}</span>')
            k = end
        return "<wbr>".join(spans)

    def word(w):
        out, start = [], 0
        for i in range(len(w)):
            if code_break_after(w, i):
                out += [piece(w[start:i + 1]), "<wbr>"]
                start = i + 1
        if start < len(w):
            out.append(piece(w[start:]))
        return "".join(out)

    return "".join(word(p) if p and not p.isspace() else p for p in re.split(r"(\s+)", s))


def inline(text, page):
    """Escape, then **bold**, `mono`, links and {coming:ID}."""
    codes = []
    lang = page.lang

    def keep_code(m):
        codes.append(m.group(1))
        return f"\x00{len(codes) - 1}\x00"

    text = re.sub(r"`([^`]+)`", keep_code, text)
    text = html.escape(text, quote=False)
    # a flag in running text (--dry-run) is one unbreakable piece, as in code
    text = re.sub(r"(^|[\s(\[/])(--[a-z][a-z0-9-]*)", r'\1<span class="nb">\2</span>', text)

    def link(m):
        label, target = m.group(1), m.group(2)
        if target.startswith("docs:"):
            href = docs_href(page, target[len("docs:"):])
        elif target.startswith("site:"):
            href = rel_root(page.path, lang) + lang.base + "index.html" + target[len("site:"):]
        elif target.startswith("https://"):
            href = target
        elif target.startswith("#"):
            href = target
        else:
            raise SystemExit(f"{page.path}: link target {target!r} must start with docs:, site:, # or https://")
        return f'<a href="{html.escape(href)}">{label}</a>'

    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)

    def coming(m):
        cid = m.group(1)
        if cid not in COMING:
            raise SystemExit(f"{page.path}: no COMING entry {cid!r}")
        if page.platform not in COMING[cid][3]:
            raise SystemExit(f"{page.path}: the COMING entry {cid!r} is not listed for {page.platform}")
        if cid not in page.coming:
            page.coming.append(cid)
        href = rel(page.path, page_path(page.platform, "coming")) + f"#{cid}"
        title = html.escape(f"{lang.coming(cid)[0]}: {lang.ui('coming soon')}")
        return f'<a data-slot="badge" class="ef-badge ef-badge--warning" href="{href}" title="{title}">{lang.ui("Coming soon")}</a>'

    text = re.sub(r"\{coming:([a-z0-9-]+)\}", coming, text)
    text = re.sub(r"\x00(\d+)\x00", lambda m: f"<code>{code_html(codes[int(m.group(1))])}</code>", text)
    return text


def load_pictures():
    """name -> entry of pictures/pictures.json (a missing file is an empty list)."""
    if not os.path.exists(PICTURES_JSON):
        return {}
    with open(PICTURES_JSON, encoding="utf-8") as f:
        return {p["name"]: p for p in json.load(f)["pictures"]}


PICTURES = load_pictures()


def shot(name, caption, page):
    """A picture of the app, light and dark. Left out until its entry is ready; check_pictures.py checks the names."""
    if name not in PICTURES:
        raise SystemExit(f"{page.path}: the picture {name!r} is not in pictures/pictures.json")
    entry = PICTURES[name]
    page.shots.append(name)
    if entry["status"] != "ready":
        return ""
    cap = inline(caption, page)
    alt = html.escape(entry["alt"][page.lang.code], quote=True)
    root = rel_root(page.path, page.lang)
    pf = entry["platform"]
    w, h = entry["width"], entry["height"]
    imgs = "".join(
        f'<img class="g-shot__img g-shot__img--{theme}" src="{root}assets/shots/{pf}/{name}-{theme}.png" alt="{alt}" '
        f'width="{w}" height="{h}" loading="lazy">' for theme in ("light", "dark"))
    return f'<figure class="g-shot">{imgs}<figcaption>{cap}</figcaption></figure>'


def render(md, page):
    out, para, items, kind, note = [], [], [], None, []
    headings = []

    def flush():
        nonlocal para, items, kind, note
        if para:
            out.append(f"<p>{inline(' '.join(para), page)}</p>")
        if items:
            tag = "ol" if kind == "ol" else "ul"
            lis = "".join(
                f"<li>{inline(text, page)}"
                + (f'<ul class="g-list g-list--ul">{"".join(f"<li>{inline(x, page)}</li>" for x in sub)}</ul>' if sub else "")
                + "</li>" for text, sub in items)
            out.append(f'<{tag} class="g-list g-list--{tag}">{lis}</{tag}>')
        if note:
            out.append(f'<aside class="g-note"><p>{inline(" ".join(note), page)}</p></aside>')
        para, items, kind, note = [], [], None, []

    for raw in md.splitlines():
        line = raw.rstrip()
        if not line.strip():
            flush()
            continue
        m = re.match(r"^(#{2,3}) (.+)$", line)
        if m:
            flush()
            level = len(m.group(1))
            text = inline(m.group(2), page)
            if page.ids is None:
                hid = slugify(m.group(2))
                if hid in [h[1] for h in headings]:
                    raise SystemExit(f"{page.path}: two headings make the anchor #{hid}")
            elif len(headings) < len(page.ids):
                hid = page.ids[len(headings)]
            else:
                raise SystemExit(f"{page.path}: the Indonesian source has more headings than the English one")
            headings.append((level, hid, text))
            out.append(f'<h{level} id="{hid}">{text}</h{level}>')
            continue
        m = re.match(r"^\{shot:([a-z0-9-]+)\|(.+)\}$", line)
        if m:
            flush()
            out.append(shot(m.group(1), m.group(2), page))
            continue
        if line.startswith("> "):
            if para or items:
                flush()
            note.append(line[2:])
            continue
        m = re.match(r"^(\d+)\. (.+)$", line)
        if m:
            if para or note or (items and kind != "ol"):
                flush()
            kind = "ol"
            items.append([m.group(2), []])
            continue
        m = re.match(r"^- (.+)$", line)
        if m:
            if para or note or (items and kind != "ul"):
                flush()
            kind = "ul"
            items.append([m.group(1), []])
            continue
        m = re.match(r"^ {2,}- (.+)$", line)
        if m and items:
            items[-1][1].append(m.group(1))
            continue
        if line.startswith("   ") and items:
            if items[-1][1]:
                items[-1][1][-1] += " " + line.strip()
            else:
                items[-1][0] += " " + line.strip()
            continue
        if note:
            note.append(line.strip())
            continue
        if items:
            flush()
        para.append(line.strip())
    flush()
    if page.ids is not None and len(headings) != len(page.ids):
        raise SystemExit(f"{page.path}: the Indonesian source has {len(headings)} headings, the English one {len(page.ids)}; "
                         "keep them heading for heading")
    return "\n".join(out), headings


# where the site is served: a Cloudflare Worker on a subdomain of efolusi.com
SITE_URL = "https://komando.efolusi.com/"
# Every page title ends in the product name: "<Page> · <Platform> · Docs · Komando".
PRODUCT = "Komando"


def shell(name, root, lang, switch, current=None):
    """A page shell partial that web/site/build.mjs renders with Meridian; {{root}} becomes the way up to web/site/ and
    {{switch}} the address of the page in the other language."""
    with open(os.path.join(SITE, "_shell", lang.code, name + ".html"), encoding="utf-8") as f:
        text = f.read().replace("{{root}}", root).replace("{{switch}}", switch).rstrip("\n")
    if current:
        text = text.replace(f'data-nav="{current}"', f'data-nav="{current}" aria-current="page"')
    return text


def head(title, description, path, lang):
    root = rel_root(path, lang)
    switch = root + ("" if lang.code == "id" else "id/") + path
    return f"""<!doctype html>
<html lang="{lang.code}" data-shape="pill">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(description, quote=True)}">
<link rel="canonical" href="{SITE_URL}{lang.base}{path}">
<link rel="alternate" hreflang="en" href="{SITE_URL}{path}">
<link rel="alternate" hreflang="id" href="{SITE_URL}id/{path}">
<link rel="alternate" hreflang="x-default" href="{SITE_URL}{path}">
{shell("head", root, lang, switch)}
<link rel="stylesheet" href="{root}docs/docs.css">
<!-- built by docs/build_apps.py from docs/src/; edit the source, not this file -->
</head>
<body>
{shell("header", root, lang, switch, "docs")}
"""


def foot(path, lang):
    root = rel_root(path, lang)
    switch = root + ("" if lang.code == "id" else "id/") + path
    return shell("footer", root, lang, switch) + "\n</body>\n</html>\n"


def breadcrumb(trail, lang):
    """Docs > Platform > Page as a labelled nav with an ordered list; the step with no address is the page itself."""
    items = "".join(
        f'<li aria-current="page">{html.escape(text)}</li>' if href is None
        else f'<li><a href="{html.escape(href)}">{html.escape(text)}</a></li>'
        for text, href in trail)
    return f'<nav class="g-crumbs" aria-label="{lang.ui("Breadcrumb")}"><ol>{items}</ol></nav>'


def trail_head(platform, path, lang, own=True):
    """The first two steps of every trail: the docs home, then the platform's landing."""
    return [(lang.ui("Docs"), rel(path, "docs/")), (lang.platform(platform), rel(path, page_path(platform, None)) if own else None)]


def sidebar(platform, slug, lang):
    """The side navigation: the platform switch, this platform's pages by section, and the shared pages."""
    path = page_path(platform, slug)
    cur = lambda on: ' aria-current="page"' if on else ""
    parts = [f'<p class="g-label g-side__group">{lang.ui("Platform")}</p><ul class="g-switch">']
    for pf in NAV["platforms"]:
        link = rel(path, "docs/" + pf + "/")
        # the platform's home is the page you are on; on its other pages the platform is the group you are in
        mark = cur(True) if pf == platform and slug is None else (' aria-current="true"' if pf == platform else "")
        parts.append(f'<li><a href="{link}"{mark}>{html.escape(lang.platform(pf))}</a></li>')
    parts.append("</ul>")
    section = None
    for sec, s, _, _ in PAGES[platform]:
        if sec != section:
            if section is not None:
                parts.append("</ul>")
            parts.append(f'<p class="g-label g-side__group">{html.escape(lang.group(sec))}</p><ul>')
            section = sec
        parts.append(f'<li><a href="{rel(path, page_path(platform, s))}"{cur(s == slug)}>{html.escape(lang.title(platform, s))}</a></li>')
    if section is not None:
        parts.append("</ul>")
    if platform == "tablet":
        # one page: the iPad's differences; everything else is the phone's pages
        parts.append(f'<p class="g-label g-side__group">{html.escape(lang.group("Same as on a phone"))}</p><ul>')
        for sec, s, _, _ in PAGES["mobile"]:
            parts.append(f'<li><a href="{rel(path, page_path("mobile", s))}">{html.escape(lang.title("mobile", s))}</a></li>')
        parts.append("</ul>")
    parts.append(f'<p class="g-label g-side__group">{html.escape(lang.group("Shared by all"))}</p><ul>')
    for s in NAV["shared"]:
        link = rel(path, "docs/shared/" + s["slug"] + "/")
        parts.append(f'<li><a href="{link}">{html.escape(s["title"][lang.code])}</a></li>')
    parts.append("</ul>")
    return (f'<nav class="g-side" aria-label="{lang.ui("Docs")}"><details class="g-side__fold"><summary>{lang.ui("All docs pages")}</summary>'
            f'<p class="g-side__home"><a href="{rel(path, "docs/")}">{lang.ui("Docs home")}</a></p>{"".join(parts)}</details></nav>')


def toc(headings, lang):
    h2 = [h for h in headings if h[0] == 2]
    if len(h2) < 3:
        return ""
    links = "".join(f'<li><a href="#{hid}">{text}</a></li>' for _, hid, text in h2)
    on_page = lang.ui("On this page")
    return f'<nav class="g-toc" aria-label="{on_page}"><p class="g-label g-muted">{on_page}</p><ul>{links}</ul></nav>'


def prev_next(platform, slug, lang):
    slugs = [p[1] for p in PAGES[platform]]
    path = page_path(platform, slug)
    i = slugs.index(slug)
    prev_l, next_l = lang.ui("Previous"), lang.ui("Next")
    cells = []
    if i > 0:
        p = slugs[i - 1]
        cells.append(f'<a class="g-pn g-pn--prev" href="{rel(path, page_path(platform, p))}"><span class="g-label g-muted">{prev_l}</span>{html.escape(lang.title(platform, p))}</a>')
    else:
        cells.append(f'<a class="g-pn g-pn--prev" href="{rel(path, page_path(platform, None))}"><span class="g-label g-muted">{prev_l}</span>{html.escape(lang.platform(platform))}</a>')
    if i + 1 < len(slugs):
        n = slugs[i + 1]
        cells.append(f'<a class="g-pn g-pn--next" href="{rel(path, page_path(platform, n))}"><span class="g-label g-muted">{next_l}</span>{html.escape(lang.title(platform, n))}</a>')
    return f'<nav class="g-pager" aria-label="{lang.ui("Previous and next page")}">{"".join(cells)}</nav>'


def pill(lang):
    return f'<span data-slot="badge" class="ef-badge ef-badge--warning">{lang.ui("Coming soon")}</span>'


def app_status(path, lang, parts=False):
    """The one Coming soon box at the top of an apps page; parts: the page marks parts of its own as Coming soon."""
    link = f'<a href="../coming/">{lang.ui("Coming soon")}</a>'
    marked = " " + lang.ui("The parts marked Coming soon are listed on the {link} page.").replace("{link}", link) if parts else ""
    return (f'<p class="g-status">{pill(lang)} '
            f'{lang.ui("The Komando apps put your servers, databases and the rest of your inventory in one window on a computer, and on your phone or tablet, with every change confirmed first. These pages describe them.")} '
            f'{lang.ui("The command line works today: see")} '
            f'<a href="{rel(path, "docs/cli/getting-started/")}">{lang.ui("Getting started")}</a>.{marked}</p>')


def status_table(platform, lang):
    """The systems of a platform, each with the Coming soon badge. The caption is a small line above the box (docs.css,
    .d-fig, .d-cap), and names the box and the table for a screen reader."""
    rows = "".join(f'<tr><th scope="row">{html.escape(system)}</th><td>{pill(lang)}</td></tr>' for system in STATUS[platform])
    caption = lang.ui("The systems this group covers")
    cid = f"systems-{platform}"
    return (f'<figure class="d-fig"><figcaption class="d-cap" id="{cid}">{html.escape(caption)}</figcaption>'
            f'<div class="d-table" role="region" aria-labelledby="{cid}" tabindex="0"><table aria-labelledby="{cid}">'
            f'<thead><tr><th scope="col">{lang.ui("System")}</th><th scope="col">{lang.ui("State")}</th></tr></thead><tbody>{rows}</tbody></table></div></figure>')


def coming_body(platform, pages_by_id, page):
    lang = page.lang
    out = [f"<p>{lang.ui('Each page marks them with a {pill} pill and says what to do today.').replace('{pill}', pill(lang))}</p>"]
    for cid, entry in COMING.items():
        if platform not in entry[3]:
            continue
        title, what, waits = lang.coming(cid)
        used = pages_by_id.get(cid, [])
        where = ", ".join(
            f'<a href="../">{html.escape(lang.platform(platform))}</a>' if s is None
            else f'<a href="../{s}/">{html.escape(lang.title(platform, s))}</a>' for s in used) or lang.ui("this list only")
        out.append(f'<section class="g-coming" id="{cid}"><h2>{html.escape(title)}</h2>'
                   f'<p>{inline(what, page)}</p>'
                   f'<p class="g-muted"><b>{lang.ui("Today:")}</b> {inline(waits, page)}</p>'
                   f'<p class="g-small g-muted">{lang.ui("On these pages:")} {where}</p></section>')
    return "\n".join(out)


def read_source(platform, slug, lang):
    path = os.path.join(SRC, platform, (slug or "index") + (".id" if lang.code == "id" else "") + ".md")
    if not os.path.exists(path):
        raise SystemExit(f"missing {path}")
    with open(path, encoding="utf-8") as f:
        return f.read()


def split_lead(md, where):
    """The page's first paragraph is its lead; the rest is its body."""
    lines = md.split("\n")
    i = 0
    while i < len(lines) and not lines[i].strip():
        i += 1
    lead = []
    while i < len(lines) and lines[i].strip() and not lines[i].startswith("#"):
        lead.append(lines[i].strip())
        i += 1
    if not lead:
        raise SystemExit(f"{where}: no first paragraph")
    return " ".join(lead), "\n".join(lines[i:])


def build_platform(platform, lang, english_ids):
    """Build one platform in one language. english_ids: (platform, slug) -> heading ids (None while building English)."""
    pages, bodies, ids = {}, {}, {}
    for _, slug, _, _ in PAGES[platform]:
        if slug == "coming":
            continue
        page = Page(platform, slug, lang)
        if english_ids is not None:
            page.ids = english_ids[(platform, slug)]
        bodies[slug] = render(read_source(platform, slug, lang), page)
        pages[slug] = page
        ids[(platform, slug)] = [h[1] for h in bodies[slug][1]]

    # the landing: its source is src/<platform>/index.md
    land = Page(platform, None, lang)
    if english_ids is not None:
        land.ids = english_ids[(platform, None)]
    lead, rest = split_lead(read_source(platform, None, lang), f"{platform}/index")
    land_body, land_heads = render(rest, land)
    ids[(platform, None)] = [h[1] for h in land_heads]

    pages_by_id = {}
    for cid in land.coming:
        pages_by_id.setdefault(cid, []).append(None)       # the landing itself
    for _, slug, _, _ in PAGES[platform]:
        if slug in pages:
            for cid in pages[slug].coming:
                pages_by_id.setdefault(cid, []).append(slug)
    if any(p[1] == "coming" for p in PAGES[platform]):
        cp = Page(platform, "coming", lang)
        bodies["coming"] = (coming_body(platform, pages_by_id, cp), [])
        pages["coming"] = cp

    docs_title = lang.ui("Docs")
    for _, slug, _, _ in PAGES[platform]:
        body, headings = bodies[slug]
        page = pages[slug]
        title, summary = lang.title(platform, slug), lang.summary(platform, slug)
        doc = (head(f"{title} · {lang.platform(platform)} · {docs_title} · {PRODUCT}", summary, page.path, lang)
               + f'<main id="top" class="g-main"><div class="g-wrap g-grid">{sidebar(platform, slug, lang)}'
               + f'<article class="g-article">{breadcrumb(trail_head(platform, page.path, lang) + [(title, None)], lang)}'
               + f'<h1 class="ef-page-title">{html.escape(title)}</h1><p class="g-lead">{html.escape(summary)}</p>{app_status(page.path, lang, bool(page.coming) and slug != "coming")}{toc(headings, lang)}'
               + f'<div class="g-body">{body}</div>{prev_next(platform, slug, lang)}'
               + f'<p class="g-path g-small g-muted">{lang.ui("Help link for this page")}: <code>{code_html("/" + lang.base + page.path)}</code></p>'
               + '</article></div></main>\n' + foot(page.path, lang))
        os.makedirs(os.path.join(lang.out(platform), slug), exist_ok=True)
        with open(os.path.join(lang.out(platform), slug, "index.html"), "w", encoding="utf-8") as f:
            f.write(doc)

    # the platform's landing page
    cards, section = [], None
    for sec, slug, _, _ in PAGES[platform]:
        if sec != section:
            if section is not None:
                cards.append("</div></section>")
            cards.append(f'<section class="g-group" id="{slugify(sec)}"><h2>{html.escape(lang.group(sec))}</h2><div class="g-cards">')
            section = sec
        parts = (f' <span data-slot="badge" class="ef-badge ef-badge--warning">{lang.ui("Parts coming soon")}</span>'
                 if platform in RELEASED and pages[slug].coming and slug != "coming" else "")
        cards.append(f'<a class="g-card" href="{slug}/"><span class="g-card__title">{html.escape(lang.title(platform, slug))}</span>{parts}'
                     f'<span class="g-small g-muted">{html.escape(lang.summary(platform, slug))}</span></a>')
    if section is not None:
        cards.append("</div></section>")
    if platform == "tablet":
        cards.append(f'<section class="g-group" id="same-as-on-a-phone"><h2>{html.escape(lang.group("Same as on a phone"))}</h2><div class="g-cards">'
                     + "".join(f'<a class="g-card" href="{rel(land.path, page_path("mobile", s))}"><span class="g-card__title">{html.escape(lang.title("mobile", s))}</span>'
                               f'<span class="g-small g-muted">{html.escape(lang.summary("mobile", s))}</span></a>'
                               for _, s, _, _ in PAGES["mobile"] if s != "coming")
                     + "</div></section>")
    begin = "".join(f'<li><a href="{s}/">{html.escape(lang.title(platform, s))}</a>. {html.escape(lang.summary(platform, s))}</li>'
                    for s in START[platform])
    where = (f'<p>{lang.ui("Where to begin:")}</p><ul class="g-list g-list--ul">{begin}</ul>') if begin else ""
    bold = f"<b>{lang.ui('bold')}</b>"
    legend = (f"<p>{lang.ui(BUTTON_NAMES).replace('{bold}', bold)} "
              f"{lang.ui('Commands, addresses and file paths are in {mono}.').replace('{mono}', '<code>mono</code>')}</p>")
    index_title = lang.platform(platform)
    lead_html = inline(lead, land)
    doc = (head(f"{index_title} · {docs_title} · {PRODUCT}", re.sub(r"<[^>]+>", "", lead_html), land.path, lang)
           + f'<main id="top" class="g-main"><div class="g-wrap g-grid">{sidebar(platform, None, lang)}'
           + f'<article class="g-article g-article--index">{breadcrumb(trail_head(platform, land.path, lang, own=False), lang)}<h1 class="ef-page-title">{index_title}</h1>'
           + f'<p class="g-lead">{lead_html}</p>{app_status(land.path, lang)}'
           + f'<div class="g-body g-intro">{status_table(platform, lang)}{land_body}{where}{legend}</div>'
           + "".join(cards)
           + f'<p class="g-path g-small g-muted">{lang.ui("Help link for this page")}: <code>{code_html("/" + lang.base + land.path)}</code></p></article></div></main>\n'
           + foot(land.path, lang))
    os.makedirs(lang.out(platform), exist_ok=True)
    with open(os.path.join(lang.out(platform), "index.html"), "w", encoding="utf-8") as f:
        f.write(doc)
    return pages, ids


def build():
    en, id_ = Lang("en"), Lang("id")
    total, shots = 0, set()
    english_ids = {}
    for pf in PLATFORMS:
        pages, ids = build_platform(pf, en, None)
        english_ids.update(ids)
        total += len(PAGES[pf]) + 1
        for p in pages.values():
            shots.update(p.shots)
    for pf in PLATFORMS:
        build_platform(pf, id_, english_ids)
    ready = sum(1 for n in shots if PICTURES[n]["status"] == "ready")
    print(f"built {total} pages in English and {total} in Indonesian; pictures named by pages: {len(shots)}, ready: {ready}")


# ---------------------------------------------------------------- link check

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids = [], set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for key in ("href", "src"):
            if key in a and a[key] is not None:
                self.refs.append(a[key])


def parse(path):
    p = Links()
    with open(path, encoding="utf-8") as f:
        p.feed(f.read())
    return p


def check():
    files = [os.path.join(SITE, "index.html"), os.path.join(SITE, "id", "index.html")]
    for prefix in ("", "id"):
        for pf in PLATFORMS:
            for dirpath, _, names in os.walk(os.path.join(SITE, prefix, "docs", pf)):
                files += [os.path.join(dirpath, n) for n in names if n.endswith(".html")]
    cache, bad, count = {}, [], 0
    for path in files:
        for ref in parse(path).refs:
            if re.match(r"^(https?:|mailto:|data:|javascript:)", ref) or ref.startswith("//"):
                continue
            count += 1
            target, _, anchor = ref.partition("#")
            target = target.partition("?")[0]  # a version query (the tab icons) names the same file
            if target.startswith("/"):
                bad.append((path, ref, "starts with /: the site's domain is not decided, use a relative link"))
                continue
            dest = os.path.normpath(os.path.join(os.path.dirname(path), target)) if target else path
            if os.path.isdir(dest):
                dest = os.path.join(dest, "index.html")
            if not os.path.exists(dest):
                bad.append((path, ref, "no such file"))
                continue
            if anchor and dest.endswith(".html"):
                ids = cache.setdefault(dest, parse(dest).ids)
                if anchor not in ids:
                    bad.append((path, ref, f"no id {anchor!r} in {os.path.relpath(dest, SITE)}"))
    for path, ref, why in bad:
        print(f"BROKEN {os.path.relpath(path, SITE)}: {ref} ({why})")
    print(f"checked {count} internal links in {len(files)} pages: {len(bad)} broken")
    return not bad


if __name__ == "__main__":
    if "--check" not in sys.argv:
        build()
    sys.exit(0 if check() else 1)
