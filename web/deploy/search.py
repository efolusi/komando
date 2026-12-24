"""What search engines and AI answer engines read beside the pages, written by build_dist.py into the output only.

- Structured data: a JSON-LD block in the head of every page but the not-found pages, built from what the page itself
  shows (its title, description, canonical address, h1, breadcrumb and the release it names), so it cannot say
  something the page does not. The home pages: the company (a short reference to efolusi.com's record), the website
  and the command line as a SoftwareApplication, made and published by its author, a Person. Every other page: a
  BreadcrumbList. A docs page (not a landing) also a TechArticle with dateModified.
- Dates: the day the page's committed file last changed in git (its content, never the build time). They fill
  dateModified and the sitemap's lastmod. The deploy checks out the whole history; a shallow clone gives every page
  the date of its one commit.
- llms.txt and llms-full.txt (the llmstxt.org shape): what komando is (the home page's description), its facts
  (licence, systems, release, price, source), who makes it, the product pages and every English docs page with its
  description; llms-full.txt has the text of every English docs page as Markdown, in the same order. The release is
  the one the home page names.

The JSON is serialised with every "<" written as \\u003c, so no text in it can end its <script> element.
"""

import json
import re
import subprocess
from html.parser import HTMLParser
from urllib.parse import urljoin

SITE_URL = "https://komando.efolusi.com/"
GITHUB = "https://github.com/sgnd/komando"
LICENSE = GITHUB + "/blob/main/LICENSE"
# the company's record lives on efolusi.com; a product site repeats only these four fields and points to it
ORGANIZATION = {
    "@type": "Organization",
    "@id": "https://efolusi.com/#organization",
    "name": "Efolusi",
    "legalName": "PT Efolusi Dunia Teknologi",
    "url": "https://efolusi.com",
}
# the command line is free software made and published by its author in person; the website is the company's
AUTHOR = {"@type": "Person", "@id": "https://efolusi.com/#holder", "name": "Sugeng Agung Suganda"}
# the systems the release ships for, as the download page lists them (macOS and Linux, Windows)
SYSTEMS = "macOS, Linux, Windows"
WEBSITE_ID = SITE_URL + "#website"
SOFTWARE_ID = SITE_URL + "#software"
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


class Facts(HTMLParser):
    """The facts of one built page that the structured data and llms.txt repeat."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = self.title = self.description = self.canonical = self.h1 = self.release = self.rights = ""
        self.crumbs = []  # (text, href or None) of the breadcrumb, in order
        self.index = False  # a landing page (a list of pages), not an article
        self.article = False
        self._in = None
        self._buf = []
        self._crumbs = False
        self._crumb_href = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        if tag == "html":
            self.lang = a.get("lang", "")
        elif tag == "meta" and a.get("name") == "description":
            self.description = a.get("content") or ""
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href") or ""
        elif tag == "article" and "g-article" in cls:
            self.article = True
            self.index = "g-article--index" in cls
        elif tag == "nav" and "g-crumbs" in cls:
            self._crumbs = True
        elif self._crumbs and tag == "li":
            self._start("crumb")
            self._crumb_href = None
        elif self._crumbs and tag == "a" and self._in == "crumb":
            self._crumb_href = a.get("href")
        elif tag == "title" and not self.title:
            self._start("title")
        elif tag == "h1" and not self.h1:
            self._start("h1")
        elif "data-release" in a and not self.release:
            self._start("release")
        elif tag == "div" and "foot-bottom" in cls:
            self._start("rights")

    def _start(self, what):
        self._in, self._buf = what, []

    def handle_data(self, data):
        if self._in:
            self._buf.append(data)

    def handle_endtag(self, tag):
        text = " ".join("".join(self._buf).split())
        if self._in == "crumb" and tag == "li":
            self.crumbs.append((text, self._crumb_href))
            self._in = None
        elif self._in == "title" and tag == "title":
            self.title, self._in = text, None
        elif self._in == "h1" and tag == "h1":
            self.h1, self._in = text, None
        elif self._in == "release" and tag == "span":
            self.release, self._in = text, None
        elif self._in == "rights" and tag == "span":
            self.rights, self._in = text, None
        elif tag == "nav" and self._crumbs:
            self._crumbs = False


def facts(text):
    p = Facts()
    p.feed(text)
    return p


def page_dates(repo, site_rel="web/site"):
    """{path under the site: YYYY-MM-DD} of the last commit that changed each file; {} without git history."""
    try:
        log = subprocess.run(["git", "-C", str(repo), "log", "--format=%x01%cs", "--name-only", "--no-renames", "--", site_rel],
                             check=True, capture_output=True, text=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return {}
    dates, day = {}, None
    prefix = site_rel.rstrip("/") + "/"
    for line in log.splitlines():
        if line.startswith("\x01"):
            day = line[1:]
        elif line.startswith(prefix) and day and DATE.fullmatch(day):
            dates.setdefault(line[len(prefix):], day)
    return dates


def home_url(lang):
    return SITE_URL + ("id/" if lang == "id" else "")


def page_name(f):
    """The page's own name: the title before its first " · " (the rest names the group and the product)."""
    return f.title.split(" · ")[0]


def breadcrumb(f):
    items = [("komando", home_url(f.lang))]
    if f.crumbs:
        for text, href in f.crumbs:
            items.append((text, urljoin(f.canonical, href) if href else f.canonical))
    else:
        items.append((page_name(f), f.canonical))
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [{"@type": "ListItem", "position": i, "name": name, "item": url} for i, (name, url) in enumerate(items, 1)],
    }


def graph(rel, f, date, software_description=None):
    """The JSON-LD of one page, or None for a page that gets none (the not-found pages)."""
    if rel.endswith("404.html") or not f.canonical:
        return None
    if rel in ("index.html", "id/index.html"):
        nodes = [
            ORGANIZATION,
            {"@type": "WebSite", "@id": WEBSITE_ID, "url": SITE_URL, "name": "komando", "inLanguage": ["en", "id"],
             "publisher": {"@id": ORGANIZATION["@id"]}},
            {"@type": "SoftwareApplication", "@id": SOFTWARE_ID, "name": "komando",
             "description": software_description or f.description,
             "url": SITE_URL, "image": SITE_URL + "icon-512.png", "applicationCategory": "DeveloperApplication",
             "operatingSystem": SYSTEMS, "softwareVersion": f.release.lstrip("v"), "license": LICENSE, "sameAs": [GITHUB],
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
             "author": {"@id": AUTHOR["@id"]}, "copyrightHolder": {"@id": AUTHOR["@id"]}, "publisher": {"@id": AUTHOR["@id"]}},
            AUTHOR,
        ]
    else:
        nodes = [breadcrumb(f)]
        if f.article and not f.index:
            article = {"@type": "TechArticle", "headline": f.h1, "description": f.description, "url": f.canonical,
                       "inLanguage": f.lang}
            if date:
                article["dateModified"] = date
            article.update({"about": {"@id": SOFTWARE_ID}, "isPartOf": {"@id": WEBSITE_ID},
                            "publisher": {"@id": ORGANIZATION["@id"]}})
            nodes.append(article)
    return {"@context": "https://schema.org", "@graph": nodes}


def script(data):
    """The <script> element of a JSON-LD block; "<" is written \\u003c so no text can close the element."""
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return f'<script type="application/ld+json">{text}</script>'


def add_structured_data(out, pages, dates):
    """Put one JSON-LD block before </head> of every page that gets one. Returns how many pages got one."""
    # both home pages describe the one #software record, so it takes the English home page's description on both
    home = out / "index.html"
    english = facts(home.read_text(encoding="utf-8")).description if home.is_file() else None
    done = 0
    for rel in pages:
        page = out / rel
        text = page.read_text(encoding="utf-8")
        data = graph(rel.as_posix(), facts(text), dates.get(rel.as_posix()), english)
        if data is None:
            continue
        page.write_text(text.replace("</head>", script(data) + "\n</head>", 1), encoding="utf-8")
        done += 1
    return done


# the docs groups in the order of the docs side list
GROUPS = [("cli", "CLI"), ("shared", "Shared by all"), ("desktop", "Desktop"), ("tablet", "Tablet"), ("mobile", "Mobile")]
# left out of the text: the page's navigation (breadcrumb, contents, pager), drawings and buttons
SKIP = {"nav", "script", "style", "svg", "button", "h1"}


class Markdown(HTMLParser):
    """The text of a page's <article> as Markdown: headings, paragraphs, lists, code, tables and links."""

    def __init__(self, base):
        super().__init__(convert_charrefs=True)
        self.base = base
        self.out = []
        self.inside = 0  # depth of <article>
        self.skip = 0  # depth of skipped elements
        self.pre = 0
        self.lists = []
        self.href = None
        self.cells = None  # the cells of the table row being read
        self.rows = 0  # rows of the table being read

    def emit(self, s):
        if self.cells:
            self.cells[-1].append(s)
        else:
            self.out.append(s)

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            self.inside += 1
            return
        if not self.inside:
            return
        if self.skip or tag in SKIP:
            self.skip += tag in SKIP
            return
        a = dict(attrs)
        if tag in ("h2", "h3", "h4"):
            self.emit("\n\n" + "#" * int(tag[1]) + " ")
        elif tag in ("p", "figcaption"):
            self.emit("\n\n")
        elif tag == "table":
            self.rows = 0
            self.emit("\n\n")
        elif tag in ("ul", "ol"):
            self.lists.append(tag)
            self.emit("\n")
        elif tag == "li":
            self.emit("\n" + "  " * (len(self.lists) - 1) + ("1. " if self.lists and self.lists[-1] == "ol" else "- "))
        elif tag == "pre":
            self.pre += 1
            self.emit("\n\n```\n")
        elif tag == "code" and not self.pre:
            self.emit("`")
        elif tag == "a" and a.get("href"):
            self.href = urljoin(self.base, a["href"])
            # a card of a landing page is one item of a list
            self.emit(("\n- [" if "g-card" in (a.get("class") or "").split() else "["))
        elif tag == "tr":
            self.cells = []
        elif tag in ("td", "th") and self.cells is not None:
            self.cells.append([])
        elif tag == "br":
            self.emit("\n")

    def handle_endtag(self, tag):
        if tag == "article":
            self.inside -= 1
            return
        if not self.inside:
            return
        if self.skip:
            self.skip -= tag in SKIP
            return
        if tag in ("ul", "ol") and self.lists:
            self.lists.pop()
            self.emit("\n")
        elif tag == "pre":
            self.pre -= 1
            self.emit("\n```\n")
        elif tag == "code" and not self.pre:
            self.emit("`")
        elif tag == "a" and self.href:
            self.emit(f"]({self.href})")
            self.href = None
        elif tag in ("h2", "h3", "h4", "p"):
            self.emit("\n")
        elif tag == "span":
            self.emit(" ")
        elif tag == "tr" and self.cells is not None:
            row, self.cells = self.cells, None
            self.out.append("\n| " + " | ".join(" ".join("".join(c).split()).replace("|", "\\|") for c in row) + " |")
            self.rows += 1
            if self.rows == 1:
                self.out.append("\n|" + " --- |" * len(row))

    def handle_data(self, data):
        if not self.inside or self.skip:
            return
        if self.pre:
            self.emit(data)
            return
        words = " ".join(data.split())
        if words:
            self.emit((" " if data[0].isspace() else "") + words + (" " if data[-1].isspace() else ""))
        elif data:
            self.emit(" ")

    def text(self):
        tidy, code = [], False
        for line in "".join(self.out).split("\n"):
            if line.startswith("```"):
                code = not code
            if not code and not line.startswith("```"):
                line = re.sub(r" {2,}", " ", line).strip()
                line = re.sub(r"^(#+|-|1\.) +", r"\1 ", line)
                line = re.sub(r"\[ +", "[", re.sub(r" +\]\(", "](", line))
            line = line.rstrip()
            if line or (tidy and tidy[-1]):
                tidy.append(line)
        return "\n".join(tidy).strip() + "\n"


def docs_pages(out):
    """(group label, [(rel, facts)]) of the English docs pages: each group's landing first, then its pages by title."""
    groups = []
    for folder, label in GROUPS:
        landing = out / "docs" / folder / "index.html"
        rows = [(p.relative_to(out), facts(p.read_text(encoding="utf-8"))) for p in sorted((out / "docs" / folder).glob("*/index.html"))]
        rows.sort(key=lambda r: r[1].h1.lower())
        if landing.is_file():
            rows.insert(0, (landing.relative_to(out), facts(landing.read_text(encoding="utf-8"))))
        groups.append((label, rows))
    return groups


def url_of(rel):
    return SITE_URL + rel.as_posix()[: -len("index.html")]


def write_llms(out):
    """Write llms.txt and llms-full.txt into the output. Returns the number of docs pages in them."""
    home = facts((out / "index.html").read_text(encoding="utf-8"))
    # the company named in the footer's rights line ("© <year> PT Efolusi Dunia Teknologi. ...")
    company = re.sub(r"^©\s*\d{4}\s*", "", home.rights.split(".")[0])
    lines = [
        "# komando",
        "",
        f"> {home.description}",
        "",
        f"Made and published by {AUTHOR['name']}. The website is run by {company}.",
        "",
        f"- Licence: AGPL-3.0, free and open source ({LICENSE})",
        f"- Runs on: {SYSTEMS}",
        f"- Release: {home.release} ({GITHUB}/releases/tag/{home.release})",
        "- Price: the command line is free; the paid plans (sync, approval from your phone, the AI assistant, teams) are coming soon",
        f"- Source: {GITHUB}",
        f"- Report a security flaw: {GITHUB}/blob/main/SECURITY.md",
        f"- In Indonesian: {SITE_URL}id/",
        "",
        "## Pages",
        "",
    ]
    for slug in ("pricing", "security", "compare", "download"):
        f = facts((out / slug / "index.html").read_text(encoding="utf-8"))
        lines.append(f"- [{page_name(f)}]({SITE_URL}{slug}/): {f.description}")
    full = [f"# komando docs\n\n> {home.description}\n\nEvery page of {SITE_URL}docs/ as Markdown, for release {home.release}.\n"]
    count = 0
    for label, rows in docs_pages(out):
        lines += ["", f"## Docs: {label}", ""]
        for rel, f in rows:
            lines.append(f"- [{f.h1}]({url_of(rel)}): {f.description}")
            md = Markdown(url_of(rel))
            md.feed((out / rel).read_text(encoding="utf-8"))
            full.append(f"\n---\n\n# {f.h1}\n\nSource: {url_of(rel)}\n\n{md.text()}")
            count += 1
    lines += ["", "## Optional", "", f"- [Every docs page as one Markdown file]({SITE_URL}llms-full.txt)", ""]
    (out / "llms.txt").write_text("\n".join(lines), encoding="utf-8")
    (out / "llms-full.txt").write_text("".join(full), encoding="utf-8")
    return count
