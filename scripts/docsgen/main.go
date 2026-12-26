// Command docsgen builds the komando command line docs on the website: web/site/docs/<slug>/index.html.
//
//	go run scripts/docsgen/main.go -src KOMANDO/docs/features -tag vX.Y.Z -out web/site/docs
//	go run scripts/docsgen/main.go -out web/site/docs -check
//
// Run it from the repository root. Standard library only. The built pages are committed, as the guide's are,
// so the site keeps needing no build step to serve. Edit the sources, never the built index.html files.
//
// Two kinds of source, one renderer:
//   - -src: the feature pages of the komando repository (docs/features/*.md), read only. Its README.md gives
//     the order and the one-line summaries of the docs home (its "Every feature" table).
//   - <out>/src: this site's own pages, listed in sitePages.
//
// Two languages. Every page is built in English into <out>/<slug>/. A page with an Indonesian twin,
// <out>/src/<slug>.id.md, is also built into web/site/id/docs/<slug>/ (the folder beside <out>'s parent), with its words
// (groups and interface text) from web/site/i18n/docs.id.json. An Indonesian page keeps its English page's heading
// anchors, heading by heading, so the two share their #links; the build stops if their headings differ. A page without a
// twin is not built in Indonesian: a link to it from an Indonesian page goes to the English page, and its language
// switch goes to the Indonesian docs home.
//
// Each page's title is its "# " heading and its lead is its first paragraph. The Markdown is the subset the
// sources use: ## to #### headings, paragraphs, "-" and "1." lists (nested by indent), fenced code, tables,
// "> " notes, `code`, **bold**, *italic* and [text](target) links. A link to NAME.md becomes that page here,
// "site:PATH" a page of this site, and any other relative link the file on GitHub. -check only checks links.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"html"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"
)

// The komando repository's docs on GitHub, for links to files that are not built here.
const repoBlob = "https://github.com/sgnd/komando/blob/main/docs/features/"

// sitePages lists this site's own pages (in <out>/src/<dir>/): the folder each lives in.
var sitePages = []struct{ dir, slug string }{
	{"cli", "getting-started"}, {"cli", "switch-from-termius"}, {"cli", "agent-skill"}, {"shared", "cloud-plan"},
}

// sections is the docs grouped for the docs home and the side navigation, in order. dir is the folder under docs/ the
// section's pages live in: cli (the CLI group) or shared (what every platform relies on). Every page is in exactly one
// section; a page that is in none stops the build, so a new feature page is placed on purpose. The shared pages are the
// list in web/site/docs/nav.json, so the apps builder reads the same list.
var sections = []struct {
	dir, name string
	slugs     []string
}{
	{"cli", "Start here", []string{"getting-started", "switch-from-termius", "import"}},
	{"cli", "What Komando manages", []string{"servers", "databases", "caches", "queues", "storage", "files", "cluster", "registry", "sites", "vpn", "cloud", "tunnels", "windows", "system", "health"}},
	{"cli", "Safety and secrets", []string{"rotate", "agent-skill"}},
	{"cli", "Reference", []string{"commands", "output", "answers", "error-codes"}},
	{"shared", sharedName, nil}, // slugs come from nav.json
}

// sharedName is the section and group that holds the pages of every platform.
const sharedName = "Shared by all"

// place puts every page in its section and in the order of sections.
func place(pages []*page, shared []string) []*page {
	at := map[string]int{}
	var placed []*page
	for _, s := range sections {
		slugs := s.slugs
		if s.dir == "shared" {
			slugs = shared
		}
		for _, slug := range slugs {
			at[slug] = len(at) + 1
			var found *page
			for _, p := range pages {
				if p.slug == slug {
					found = p
				}
			}
			if found == nil {
				fail("section %q lists %q, which is not a page", s.name, slug)
			}
			found.group = s.name
			found.dir = s.dir
			placed = append(placed, found)
		}
	}
	for _, p := range pages {
		if at[p.slug] == 0 {
			fail("page %q is in no section of sections in scripts/docsgen/main.go", p.slug)
		}
	}
	return placed
}

type page struct {
	slug, dir, group, title, lead string
	md                            string
	site                          bool // one of this site's own pages
}

type heading struct {
	level    int
	id, html string
}

func main() {
	src := flag.String("src", "", "the komando repository's docs/features folder (read only)")
	out := flag.String("out", "web/site/docs", "where the built pages go; its src/ holds this site's own pages")
	tag := flag.String("tag", "", "the komando release tag the -src checkout is at (v0.33.1); written on every page")
	checkOnly := flag.Bool("check", false, "only check the links of the built pages")
	flag.Parse()
	outDir = *out
	if !*checkOnly {
		if *src == "" {
			fail("-src is required: the docs/features folder of a komando checkout")
		}
		if !tagRe2.MatchString(*tag) {
			fail("-tag is required: the release tag the -src checkout is at, such as v0.33.1 (written on every page, so the source cannot drift unseen)")
		}
		sourceTag = *tag
		build(*src, *out)
	}
	ok := check(*out)
	if !check(filepath.Join(*out, "..", "id", "docs")) {
		ok = false
	}
	if !ok {
		os.Exit(1)
	}
}

func fail(format string, a ...any) {
	fmt.Fprintf(os.Stderr, "docsgen: "+format+"\n", a...)
	os.Exit(1)
}

func read(path string) string {
	b, err := os.ReadFile(path)
	if err != nil {
		fail("%v", err)
	}
	return strings.ReplaceAll(string(b), "\r\n", "\n")
}

// sourceTag is the komando release the pages are built from; tagRe2 is the form of a release tag
var (
	sourceTag string
	tagRe2    = regexp.MustCompile(`^v\d+\.\d+\.\d+$`)
)

// rewords are the command line's English words the site does not show: a product page names no "example", and no
// row of a private work list (a row ID in brackets). They are rewritten here, also across a line break, until the command
// line's docs say it themselves.
var rewords = []struct {
	re  *regexp.Regexp
	new string
}{
	{regexp.MustCompile(`an\s+example\s+message(\s+)and`), "the message it shows${1}and"},
	{regexp.MustCompile(`\|\s*Example message\s*\|`), "| Message |"},
	{regexp.MustCompile(`\s*\(rows?\s+[A-Z]{1,3}\d+(?:(?:,\s*|\s+and\s+)[A-Z]{1,3}\d+)*\)`), ""},
}

func reword(text string) string {
	for _, r := range rewords {
		text = r.re.ReplaceAllString(text, r.new)
	}
	return text
}

var rangeRe = regexp.MustCompile(`(\d)–(\d)`)

// noDashes keeps the rendered text free of en and em dashes. A number range such as 4–43 reads "4 to 43"
// (to is "sampai" in Indonesian); any other dash is an error that names its line, so the source gets rewritten.
func noDashes(text, to string) (string, error) {
	text = rangeRe.ReplaceAllString(text, "$1 "+to+" $2")
	for i, line := range strings.Split(text, "\n") {
		if strings.ContainsAny(line, "–—") {
			return "", fmt.Errorf("line %d has an en or em dash: %q", i+1, line)
		}
	}
	return text, nil
}

// ---------------------------------------------------------------- the pages

var rowRe = regexp.MustCompile(`^\|\s*\[([^\]]+)\]\(([a-z0-9-]+)\.md\)\s*\|\s*([^|]+?)\s*\|`)

// words is the Indonesian text of the interface (web/site/i18n/docs.id.json).
type words struct {
	Groups map[string]string `json:"groups"`
	UI     map[string]string `json:"ui"`
}

// lang is one language of the docs. English words are the strings in this file; Indonesian words are in words.
type lang struct {
	code  string // "en" or "id"
	base  string // the folder the language lives in under web/site/: "" or "id/"
	words *words
}

// lookup returns the text for an interface string. English is the string itself; Indonesian is looked up, and a
// string the file lacks is not found, so the build stops instead of showing English on an Indonesian page.
func (l *lang) lookup(text string) (string, bool) {
	if l.words == nil {
		return text, true
	}
	t, ok := l.words.UI[text]
	return t, ok
}

func (l *lang) ui(text string) string {
	t, ok := l.lookup(text)
	if !ok {
		fail("i18n/docs.id.json has no Indonesian text for %q", text)
	}
	return t
}

func (l *lang) group(name string) string {
	if l.words == nil {
		return name
	}
	t, ok := l.words.Groups[name]
	if !ok {
		fail("i18n/docs.id.json has no Indonesian group %q", name)
	}
	return t
}

func readWords(path string) *words {
	var w words
	if err := json.Unmarshal([]byte(read(path)), &w); err != nil {
		fail("%s: %v", path, err)
	}
	return &w
}

// navFile is web/site/docs/nav.json: the platforms in order and the pages every platform shares, with their titles in
// both languages. This builder and build_apps.py read the same file, so the side navigation cannot differ between them.
type navFile struct {
	Platforms []string `json:"platforms"`
	Shared    []struct {
		Slug  string            `json:"slug"`
		Title map[string]string `json:"title"`
	} `json:"shared"`
}

var (
	nav   navFile
	dirOf = map[string]string{} // every English page's folder under docs/: cli or shared
)

func readNav(path string) navFile {
	var n navFile
	if err := json.Unmarshal([]byte(read(path)), &n); err != nil {
		fail("%s: %v", path, err)
	}
	return n
}

// pagePath is the page's own path under the site: docs/cli/servers/.
func pagePath(p *page) string { return "docs/" + p.dir + "/" + p.slug + "/" }

func build(src, out string) {
	nav = readNav(filepath.Join(out, "nav.json"))
	var shared []string
	for _, s := range nav.Shared {
		shared = append(shared, s.Slug)
	}
	readme := read(filepath.Join(src, "README.md"))
	var pages []*page
	for _, sp := range sitePages {
		pages = append(pages, load(filepath.Join(out, "src", sp.dir, sp.slug+".md"), sp.slug, "", true))
	}
	summary := map[string]string{}
	seen := map[string]bool{}
	for _, line := range strings.Split(readme, "\n") {
		m := rowRe.FindStringSubmatch(line)
		if m == nil || seen[m[2]] {
			continue
		}
		seen[m[2]] = true
		summary[m[2]] = m[3]
		pages = append(pages, load(filepath.Join(src, m[2]+".md"), m[2], "", false))
	}
	// a feature page the table does not list yet is loaded too; place() stops the build if no section has it
	files, _ := filepath.Glob(filepath.Join(src, "*.md"))
	sort.Strings(files)
	for _, f := range files {
		slug := strings.TrimSuffix(filepath.Base(f), ".md")
		if slug != "README" && !seen[slug] {
			pages = append(pages, load(f, slug, "", false))
		}
	}
	slugs := map[string]bool{}
	for _, p := range pages {
		if slugs[p.slug] || p.slug == "src" {
			fail("two pages are named %q, or a page is named src", p.slug)
		}
		slugs[p.slug] = true
	}
	pages = place(pages, shared)
	for _, p := range pages {
		dirOf[p.slug] = p.dir
	}
	for _, s := range nav.Shared {
		for _, p := range pages {
			if p.slug == s.Slug && p.title != s.Title["en"] {
				fail("nav.json names the shared page %q %q, its source says %q", s.Slug, s.Title["en"], p.title)
			}
		}
	}

	ref := gitRef(src)
	// the pages that have an Indonesian twin, in the same order
	var twins []*page
	idSlugs := map[string]bool{}
	for _, p := range pages {
		path := filepath.Join(out, "src", p.dir, p.slug+".id.md")
		if _, err := os.Stat(path); err != nil {
			continue
		}
		t := load(path, p.slug, p.group, p.site)
		t.dir = p.dir
		for _, s := range nav.Shared {
			if s.Slug == p.slug && t.title != s.Title["id"] {
				fail("nav.json names the shared page %q %q in Indonesian, its source says %q", s.Slug, s.Title["id"], t.title)
			}
		}
		twins = append(twins, t)
		idSlugs[p.slug] = true
	}
	en := &lang{code: "en"}
	headIDs := writeLang(en, pages, slugs, idSlugs, summary, ref, out, nil)

	id := &lang{code: "id", base: "id/", words: readWords(filepath.Join(out, "..", "i18n", "docs.id.json"))}
	writeLang(id, twins, slugs, idSlugs, nil, ref, filepath.Join(out, "..", "id", "docs"), headIDs)
	fmt.Printf("built %d pages in English and %d in Indonesian from %s and %s\n", len(pages)+2, len(twins)+2, src, filepath.Join(out, "src"))
}

// platformName is the name of a platform group in this language: CLI, Desktop, Tablet or Mobile.
func platformName(l *lang, id string) string {
	return l.ui(map[string]string{"cli": "CLI", "desktop": "Desktop", "tablet": "Tablet", "mobile": "Mobile"}[id])
}

// groupLabel is the group a page belongs to, as the title and the breadcrumb name it.
func groupLabel(l *lang, p *page) string {
	if p.dir == "shared" {
		return l.group(sharedName)
	}
	return platformName(l, p.dir)
}

// writeLang builds the pages of one language and the CLI landing (the docs home is web/site/build.mjs's). all is every English slug (a link to
// one that has no page in this language goes to the English page); twin is the slugs that have an Indonesian page. fixed
// holds the English heading ids by slug while building Indonesian; it returns the heading ids of what it built.
func writeLang(l *lang, pages []*page, all, twin map[string]bool, summary map[string]string, ref, out string, fixed map[string][]string) map[string][]string {
	own := map[string]bool{}
	for _, p := range pages {
		own[p.slug] = true
	}
	ids := map[string][]string{}
	for _, p := range pages {
		path := pagePath(p)
		r := &renderer{slug: p.slug, path: path, slugs: own, all: all, lang: l, ids: map[string]int{}}
		if fixed != nil {
			r.fixed = fixed[p.slug]
			if r.fixed == nil {
				fail("%s: no English page to take its anchors from", p.slug)
			}
		}
		body, heads, err := r.run(p.md)
		if err != nil {
			fail("%s (%s): %v", p.slug, l.code, err)
		}
		ids[p.slug] = headingIDs(heads)
		group := pagesOf(pages, p.dir)
		at := 0
		for i, q := range group {
			if q == p {
				at = i
			}
		}
		var b strings.Builder
		b.WriteString(head(p.title+" · "+groupLabel(l, p)+" · "+l.ui("Docs")+" · "+productName, p.lead, path, l, l.code == "id" || twin[p.slug]))
		fmt.Fprintf(&b, `<main id="top" class="g-main"><div class="g-wrap g-grid">%s`, sidebar(l, pages, path, p.dir))
		groupHome := rel(path, "docs/cli/") + ""
		if p.dir == "shared" {
			groupHome = rel(path, "docs/") + "#guides" // the feature guide of the docs home (web/site/build.mjs)
		}
		trail := []crumb{{l.ui("Docs"), rel(path, "docs/")}, {groupLabel(l, p), groupHome}, {p.title, ""}}
		fmt.Fprintf(&b, `<article class="g-article">%s`, breadcrumb(l, trail))
		fmt.Fprintf(&b, `<h1 class="ef-page-title">%s</h1><p class="g-lead">%s</p>%s`, r.inline(p.title), r.inline(p.lead), toc(l, heads))
		fmt.Fprintf(&b, `<div class="g-body">%s</div>%s`, body, pager(l, group, at, path))
		fmt.Fprintf(&b, `<p class="g-path g-small g-muted">%s</p></article></div></main>`+"\n", source(l, p, ref))
		b.WriteString(foot(l, path, l.code == "id" || twin[p.slug]))
		dir := filepath.Join(out, p.dir, p.slug)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			fail("%v", err)
		}
		write(filepath.Join(dir, "index.html"), b.String())
	}

	writeCLIHome(l, pages, summary, ref, out)
	return ids
}

// pagesOf lists the pages of one folder (cli or shared), in order.
func pagesOf(pages []*page, dir string) []*page {
	var out []*page
	for _, p := range pages {
		if p.dir == dir {
			out = append(out, p)
		}
	}
	return out
}

// writeCLIHome writes the CLI group's landing page: one card per CLI page, under its section.
func writeCLIHome(l *lang, pages []*page, summary map[string]string, ref, out string) {
	path := "docs/cli/"
	var b strings.Builder
	b.WriteString(head(l.ui("CLI")+" · "+l.ui("Docs")+" · "+productName, l.ui("How to use Komando, the free command line for your servers, databases, caches, queues and more: one page per feature, for people and AI agents."), path, l, true))
	fmt.Fprintf(&b, `<main id="top" class="g-main"><div class="g-wrap g-grid">%s`, sidebar(l, pages, path, "cli"))
	fmt.Fprintf(&b, `<article class="g-article g-article--index">%s<h1 class="ef-page-title">%s</h1><div class="g-body g-intro">`,
		breadcrumb(l, []crumb{{l.ui("Docs"), rel(path, "docs/")}, {l.ui("CLI"), ""}}), esc(l.ui("CLI")))
	start, agent := "Getting started", ""
	for _, p := range pages {
		switch p.slug {
		case "getting-started":
			start = p.title
		case "agent-skill":
			agent = p.title
		}
	}
	// the agent skill page is written in both languages; a language without it leaves the sentence out
	agentLine := ""
	if agent != "" {
		agentLine = fmt.Sprintf(` %s <a href="agent-skill/">%s</a>.`, esc(l.ui("Connecting an AI agent? Read")), esc(agent))
	}
	fmt.Fprintf(&b, `<p>%s %s %s <a href="%s">%s</a>.%s</p>`, esc(l.ui("How to use Komando, the free command line for your servers, databases, caches, queues and more, for people and AI agents.")),
		esc(l.ui("One page per feature.")), esc(l.ui("New to Komando? Start with")), rel(path, "docs/cli/getting-started/"), esc(start), agentLine)
	fmt.Fprintf(&b, `<p>%s %s <code>%s</code>.</p>`,
		strings.Replace(esc(l.ui("Commands, flags and file paths are in {mono}.")), "{mono}", "<code>mono</code>", 1),
		esc(l.ui("Help for any command:")), codeHTML("komando <command> --help"))
	b.WriteString(`</div>`)
	b.WriteString(cards(l, pagesOf(pages, "cli"), summary, path))
	if l.code == "en" {
		fmt.Fprintf(&b, `<p class="g-path g-small g-muted">Built from <a href="https://github.com/sgnd/komando/tree/main/docs/features">docs/features</a> in sgnd/komando%s.</p>`, refText(ref))
	}
	b.WriteString("</article></div></main>\n")
	b.WriteString(foot(l, path, true))
	if err := os.MkdirAll(filepath.Join(out, "cli"), 0o755); err != nil {
		fail("%v", err)
	}
	write(filepath.Join(out, "cli", "index.html"), b.String())
}

// cards draws one card per page, under its section.
func cards(l *lang, pages []*page, summary map[string]string, path string) string {
	var b strings.Builder
	group := ""
	for _, p := range pages {
		if p.group != group {
			if group != "" {
				b.WriteString("</div></section>")
			}
			fmt.Fprintf(&b, `<section class="g-group" id="%s"><h2>%s</h2><div class="g-cards">`, anchor(p.group), esc(l.group(p.group)))
			group = p.group
		}
		sum := p.lead
		if s, ok := summary[p.slug]; ok {
			sum = upper(s) + "."
		}
		fmt.Fprintf(&b, `<a class="g-card" href="%s"><span class="g-card__title">%s</span><span class="g-small g-muted">%s</span></a>`,
			esc(rel(path, pagePath(p))), esc(p.title), plain(sum, l))
	}
	if group != "" {
		b.WriteString("</div></section>")
	}
	return b.String()
}

// headingIDs lists the anchors of a page's headings. It is never nil, so a page without headings (the glossary) still
// counts as an English page whose anchors an Indonesian twin can take.
func headingIDs(heads []heading) []string {
	ids := []string{}
	for _, h := range heads {
		ids = append(ids, h.id)
	}
	return ids
}

// load reads a page and splits off its title (the "# " line) and its lead (the first paragraph).
func load(path, slug, group string, site bool) *page {
	to := "to"
	if strings.HasSuffix(path, ".id.md") {
		to = "sampai"
	}
	text, err := noDashes(reword(read(path)), to)
	if err != nil {
		fail("%s: %v", path, err)
	}
	lines := strings.Split(text, "\n")
	p := &page{slug: slug, group: group, site: site}
	i := 0
	for i < len(lines) && strings.TrimSpace(lines[i]) == "" {
		i++
	}
	if i == len(lines) || !strings.HasPrefix(lines[i], "# ") {
		fail("%s: the first line must be a \"# \" title", path)
	}
	p.title = strings.TrimSpace(lines[i][2:])
	i++
	for i < len(lines) && strings.TrimSpace(lines[i]) == "" {
		i++
	}
	var lead []string
	for i < len(lines) && strings.TrimSpace(lines[i]) != "" && !strings.HasPrefix(lines[i], "#") {
		lead = append(lead, strings.TrimSpace(lines[i]))
		i++
	}
	// the feature pages end their first paragraph with a link back to their README; the sidebar does that here
	p.lead = strings.TrimSpace(strings.ReplaceAll(strings.Join(lead, " "), "[All docs](README.md)", ""))
	if p.lead == "" {
		fail("%s: no first paragraph under the title", path)
	}
	p.md = strings.Join(lines[i:], "\n")
	return p
}

func gitRef(dir string) string {
	b, err := exec.Command("git", "-C", dir, "rev-parse", "--short=7", "HEAD").Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(b))
}

func refText(ref string) string {
	if ref == "" {
		return ""
	}
	return fmt.Sprintf(" at commit <code>%s</code>", codeHTML(ref))
}

func source(l *lang, p *page, ref string) string {
	if p.site {
		suffix := ""
		if l.code == "id" {
			suffix = ".id"
		}
		return fmt.Sprintf("%s <code>%s</code>, %s", esc(l.ui("Source:")), codeHTML("web/site/docs/src/"+p.dir+"/"+p.slug+suffix+".md"), esc(l.ui("written from Komando's own docs.")))
	}
	return fmt.Sprintf(`Source: <a href="%s%s.md">docs/features/%s.md</a> in sgnd/komando%s.`, repoBlob, p.slug, p.slug, refText(ref))
}

func write(path, text string) {
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		fail("%v", err)
	}
}

func upper(s string) string {
	if s == "" {
		return s
	}
	return strings.ToUpper(s[:1]) + s[1:]
}

func esc(s string) string { return html.EscapeString(s) }

// codeHTML is the HTML inside a <code> element: a command, flag or address wraps only at a space,
// after a / or |, or after a , = & or : (not a :/) that has two characters before it, never
// inside a word or a flag such as --dry-run. In a word of more than 20 characters a "." may end a line too, when it ends
// a host label: at least 3 label characters before it, a label of at least 2 that starts with a letter after it, and a
// "." or "/" after that label, so a version (v0.33.1, vX.Y.Z) and a file ending (install.sh) never split. Each piece
// between those points that holds more than ASCII letters, digits and "_" and has at most 24 characters is one
// unbreakable span (class nb, white-space: nowrap in assets/site.css); a longer one is cut into spans of at most 24
// (after its last "-" or "_" that fits, else at 24), joined by <wbr>, so it breaks only at those joins. A <wbr> marks each break point.
// The same rule as codeText in web/site/parts.mjs and code_html in web/site/docs/build_apps.py.
func codeHTML(s string) string {
	var b strings.Builder
	piece := func(p []rune) {
		plain := true
		for _, c := range p {
			plain = plain && codePlain(c)
		}
		if plain {
			b.WriteString(esc(string(p)))
			return
		}
		for k := 0; k < len(p); {
			end := min(k+codePieceMax, len(p))
			if end < len(p) {
				for j := end; j > k; j-- {
					if p[j-1] == '-' || p[j-1] == '_' {
						end = j
						break
					}
				}
			}
			if k > 0 {
				b.WriteString("<wbr>")
			}
			b.WriteString(`<span class="nb">` + esc(string(p[k:end])) + `</span>`)
			k = end
		}
	}
	word := func(r []rune) {
		start := 0
		for i := range r {
			if codeBreakAfter(r, i) {
				piece(r[start : i+1])
				b.WriteString("<wbr>")
				start = i + 1
			}
		}
		if start < len(r) {
			piece(r[start:])
		}
	}
	w := []rune{}
	for _, c := range s {
		if unicode.IsSpace(c) {
			word(w)
			w = w[:0]
			b.WriteRune(c)
		} else {
			w = append(w, c)
		}
	}
	word(w)
	return b.String()
}

// flagRe finds a flag in running text: two dashes and a name, after a space, a bracket, a "/" (-p/--parents) or the start.
var flagRe = regexp.MustCompile(`(^|[\s(\[/])(--[a-z][a-z0-9-]*)`)

// codePieceMax is the longest nb span: 24 characters of code fit a 320 px screen.
const codePieceMax = 24

// codePlain: an ASCII letter, a digit or "_", the characters a browser never breaks between.
func codePlain(c rune) bool {
	return c == '_' || ('0' <= c && c <= '9') || ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z')
}

// codeBreakAfter says whether a line may end after r[i] (see codeHTML).
func codeBreakAfter(r []rune, i int) bool {
	if i+1 >= len(r) || r[i+1] == r[i] {
		return false
	}
	c, n := r[i], r[i+1]
	switch c {
	case '/', '|':
		return true
	case ',', '=', '&':
		return i >= 2
	case ':':
		return i >= 2 && n != '/'
	case '.':
		if len(r) <= 20 || !(('a' <= n && n <= 'z') || ('A' <= n && n <= 'Z')) {
			return false
		}
		label := func(c rune) bool { return codePlain(c) || c == '-' }
		before := 0
		for j := i - 1; j >= 0 && label(r[j]); j-- {
			before++
		}
		after := 0
		for j := i + 1; j < len(r) && label(r[j]); j++ {
			after++
		}
		end := i + 1 + after
		return before >= 3 && after >= 2 && end < len(r) && (r[end] == '.' || r[end] == '/')
	}
	return false
}

var tagRe = regexp.MustCompile(`<[^>]+>`)

// plain is the inline HTML of text with the links taken out (for a card, which is itself a link).
func plain(text string, l *lang) string {
	h := inline(text, "", nil, l)
	h = regexp.MustCompile(`</?a[^>]*>`).ReplaceAllString(h, "")
	return h
}

// ---------------------------------------------------------------- Markdown

var (
	headRe   = regexp.MustCompile(`^(#{2,4}) (.+)$`)
	ulRe     = regexp.MustCompile(`^( *)[-*] (.*)$`)
	olRe     = regexp.MustCompile(`^( *)(\d+)\. (.*)$`)
	fenceRe  = regexp.MustCompile("^( *)```")
	anchorRe = regexp.MustCompile(`[^a-z0-9 _-]`)
)

// anchor makes a heading's id the way GitHub does, so the sources' own #links keep working.
func anchor(text string) string {
	text = strings.ToLower(html.UnescapeString(tagRe.ReplaceAllString(text, "")))
	return strings.ReplaceAll(anchorRe.ReplaceAllString(text, ""), " ", "-")
}

type renderer struct {
	slug  string
	path  string          // the page's own path under the site (docs/cli/servers/); empty is the docs home
	slugs map[string]bool // the pages that exist in this language
	all   map[string]bool // every English page: a link to one that is not in slugs goes to the English page
	lang  *lang
	heads []heading
	ids   map[string]int
	fixed []string // heading ids to use, in order (an Indonesian page takes its English page's); nil: make them
	err   error
}

// run renders the Markdown of a page. With fixed ids, the page must have exactly those headings.
func (r *renderer) run(md string) (string, []heading, error) {
	out := r.blocks(strings.Split(md, "\n"))
	if r.err == nil && r.fixed != nil && len(r.heads) != len(r.fixed) {
		r.err = fmt.Errorf("the Indonesian source has %d headings, the English one %d; keep them heading for heading", len(r.heads), len(r.fixed))
	}
	return out, r.heads, r.err
}

func indent(s string) int { return len(s) - len(strings.TrimLeft(s, " ")) }

// trailingComment is a command followed by two spaces or more and a # comment
var trailingComment = regexp.MustCompile(`^(\s*)(\S.*?\S)\s{2,}(#\s.*)$`)

// liftComments puts a comment that trails a command on its own line above it, at the same indent: a long line would
// otherwise run past the right edge of the code box
func liftComments(lines []string) []string {
	var out []string
	for _, l := range lines {
		if m := trailingComment.FindStringSubmatch(l); m != nil {
			out = append(out, m[1]+m[3], m[1]+m[2])
			continue
		}
		out = append(out, l)
	}
	return out
}

// dedent takes n spaces (or fewer, on a short line) off the front of each line.
func dedent(lines []string, n int) []string {
	out := make([]string, len(lines))
	for i, l := range lines {
		k := min(indent(l), n)
		out[i] = l[k:]
	}
	return out
}

func startsBlock(line string) bool {
	t := strings.TrimSpace(line)
	return t == "" || headRe.MatchString(line) || fenceRe.MatchString(line) || strings.HasPrefix(t, "|") ||
		strings.HasPrefix(t, ">") || ulRe.MatchString(line) || olRe.MatchString(line)
}

func (r *renderer) blocks(lines []string) string {
	var out []string
	for i := 0; i < len(lines); {
		line := lines[i]
		t := strings.TrimSpace(line)
		switch {
		case t == "":
			i++
		case fenceRe.MatchString(line):
			n := indent(line)
			// the block's language (bash, powershell, text ...) goes on the block: its Copy button follows it
			kind := strings.ToLower(strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(line), "```")))
			var code []string
			i++
			for i < len(lines) && !strings.HasPrefix(strings.TrimSpace(lines[i]), "```") {
				code = append(code, lines[i])
				i++
			}
			i++
			lang := ""
			if kind != "" {
				lang = ` data-lang="` + esc(kind) + `"`
			}
			out = append(out, `<pre class="d-code"`+lang+` tabindex="0" role="region" aria-label="`+esc(r.lang.ui("Code"))+`"><code>`+esc(strings.Join(liftComments(dedent(code, n)), "\n"))+`</code></pre>`)
		case headRe.MatchString(line):
			m := headRe.FindStringSubmatch(line)
			level := len(m[1])
			text := r.inline(m[2])
			var id string
			if r.fixed != nil {
				if len(r.heads) >= len(r.fixed) {
					r.err = fmt.Errorf("the Indonesian source has more headings than the English one")
					id = fmt.Sprintf("extra-%d", len(r.heads))
				} else {
					id = r.fixed[len(r.heads)]
				}
			} else {
				id = anchor(text)
				if k := r.ids[id]; k > 0 {
					r.ids[id] = k + 1
					id = fmt.Sprintf("%s-%d", id, k)
				} else {
					r.ids[id] = 1
				}
			}
			r.heads = append(r.heads, heading{level, id, text})
			out = append(out, fmt.Sprintf(`<h%d id="%s">%s</h%d>`, level, id, text, level))
			i++
		case strings.HasPrefix(t, "|"):
			var rows []string
			for i < len(lines) && strings.HasPrefix(strings.TrimSpace(lines[i]), "|") {
				rows = append(rows, strings.TrimSpace(lines[i]))
				i++
			}
			out = append(out, r.table(rows))
		case strings.HasPrefix(t, ">"):
			var note []string
			for i < len(lines) && strings.HasPrefix(strings.TrimSpace(lines[i]), ">") {
				note = append(note, strings.TrimPrefix(strings.TrimPrefix(strings.TrimSpace(lines[i]), ">"), " "))
				i++
			}
			out = append(out, `<aside class="g-note">`+r.blocks(note)+`</aside>`)
		case ulRe.MatchString(line) || olRe.MatchString(line):
			var h string
			h, i = r.list(lines, i)
			out = append(out, h)
		default:
			para := []string{t}
			i++
			for i < len(lines) && !startsBlock(lines[i]) {
				para = append(para, strings.TrimSpace(lines[i]))
				i++
			}
			out = append(out, "<p>"+r.inline(strings.Join(para, " "))+"</p>")
		}
	}
	return strings.Join(out, "\n")
}

// list reads one list from lines[i]: every item and the lines indented under it, each rendered as blocks.
func (r *renderer) list(lines []string, i int) (string, int) {
	ordered := !ulRe.MatchString(lines[i])
	base := indent(lines[i])
	var items []string
	for i < len(lines) {
		line := lines[i]
		var text string
		var width int
		if m := ulRe.FindStringSubmatch(line); m != nil && !ordered && len(m[1]) == base {
			text, width = m[2], base+2
		} else if m := olRe.FindStringSubmatch(line); m != nil && ordered && len(m[1]) == base {
			text, width = m[3], base+len(m[2])+2
		} else {
			break
		}
		body := []string{text}
		i++
		for i < len(lines) {
			l := lines[i]
			if strings.TrimSpace(l) == "" {
				// a blank line stays in the item only when the next text is indented under it
				j := i
				for j < len(lines) && strings.TrimSpace(lines[j]) == "" {
					j++
				}
				if j < len(lines) && indent(lines[j]) >= width {
					body = append(body, "")
					i++
					continue
				}
				break
			}
			if indent(l) <= base {
				break
			}
			body = append(body, l)
			i++
		}
		inner := dedent(body[1:], width)
		// lines that only carry on the first one belong to its sentence
		first := []string{strings.TrimSpace(body[0])}
		for len(inner) > 0 && !startsBlock(inner[0]) {
			first = append(first, strings.TrimSpace(inner[0]))
			inner = inner[1:]
		}
		items = append(items, "<li>"+r.inline(strings.Join(first, " "))+r.blocks(inner)+"</li>")
		// a blank line between two items of the same list keeps the list going
		j := i
		for j < len(lines) && strings.TrimSpace(lines[j]) == "" {
			j++
		}
		if j > i && j < len(lines) && indent(lines[j]) == base && (ulRe.MatchString(lines[j]) || olRe.MatchString(lines[j])) {
			i = j
		}
	}
	tag := "ul"
	if ordered {
		tag = "ol"
	}
	return fmt.Sprintf(`<%s class="g-list g-list--%s">%s</%s>`, tag, tag, strings.Join(items, ""), tag), i
}

// cells splits a table row on "|", but not on "\|" or a "|" inside `code`.
func cells(row string) []string {
	row = strings.TrimSuffix(strings.TrimPrefix(row, "|"), "|")
	var out []string
	var cur strings.Builder
	inCode := false
	for i := 0; i < len(row); i++ {
		c := row[i]
		switch {
		case c == '\\' && i+1 < len(row) && row[i+1] == '|':
			cur.WriteByte('|')
			i++
		case c == '`':
			inCode = !inCode
			cur.WriteByte(c)
		case c == '|' && !inCode:
			out = append(out, strings.TrimSpace(cur.String()))
			cur.Reset()
		default:
			cur.WriteByte(c)
		}
	}
	return append(out, strings.TrimSpace(cur.String()))
}

var sepRe = regexp.MustCompile(`^\|?[\s:|-]+$`)

func (r *renderer) table(rows []string) string {
	var b strings.Builder
	b.WriteString(`<div class="d-table" role="region" aria-label="` + esc(r.lang.ui("Table")) + `" tabindex="0"><table>`)
	body := rows[1:]
	if len(body) > 0 && sepRe.MatchString(body[0]) {
		body = body[1:]
	}
	b.WriteString("<thead><tr>")
	for _, c := range cells(rows[0]) {
		fmt.Fprintf(&b, `<th scope="col">%s</th>`, r.inline(c))
	}
	b.WriteString("</tr></thead><tbody>")
	for _, row := range body {
		b.WriteString("<tr>")
		for _, c := range cells(row) {
			fmt.Fprintf(&b, "<td>%s</td>", r.inline(c))
		}
		b.WriteString("</tr>")
	}
	b.WriteString("</tbody></table></div>")
	return b.String()
}

var (
	// a code span: two backticks around text that holds a backtick, or one around plain text
	codeRe   = regexp.MustCompile("`` ?(.+?) ?``|`([^`]+)`")
	linkRe   = regexp.MustCompile(`\[([^\]]+)\]\(([^)\s]+)\)`)
	boldRe   = regexp.MustCompile(`\*\*(.+?)\*\*`)
	italicRe = regexp.MustCompile(`(^|[\s(])\*([^*\s](?:[^*]*[^*\s])?)\*($|[\s.,;:)])`)
	keepRe   = regexp.MustCompile("\x00(\\d+)\x00")
)

func inline(text, slug string, slugs map[string]bool, l *lang) string {
	return (&renderer{slug: slug, slugs: slugs, lang: l}).inline(text)
}

// inline escapes the text, then turns `code`, links, **bold** and *italic* into HTML.
func (r *renderer) inline(text string) string {
	var codes []string
	text = codeRe.ReplaceAllStringFunc(text, func(m string) string {
		s := codeRe.FindStringSubmatch(m)
		codes = append(codes, s[1]+s[2])
		return fmt.Sprintf("\x00%d\x00", len(codes)-1)
	})
	text = esc(text)
	// a flag in running text (--dry-run) is one unbreakable piece, as in code
	text = flagRe.ReplaceAllString(text, `$1<span class="nb">$2</span>`)
	text = linkRe.ReplaceAllStringFunc(text, func(m string) string {
		s := linkRe.FindStringSubmatch(m)
		return fmt.Sprintf(`<a href="%s">%s</a>`, esc(r.href(html.UnescapeString(s[2]))), s[1])
	})
	text = boldRe.ReplaceAllString(text, "<b>$1</b>")
	text = italicRe.ReplaceAllString(text, "$1<i>$2</i>$3")
	return keepRe.ReplaceAllStringFunc(text, func(m string) string {
		var n int
		fmt.Sscanf(strings.Trim(m, "\x00"), "%d", &n)
		return "<code>" + codeHTML(codes[n]) + "</code>"
	})
}

// rel is the link from the page at path to the folder to (both are paths under the site that end in "/"; "" is the
// site's root): "../shared/safety/".
func rel(from, to string) string {
	r, err := filepath.Rel(strings.TrimSuffix(from, "/"), strings.TrimSuffix(to, "/"))
	if err != nil {
		fail("%v", err)
	}
	r = filepath.ToSlash(r)
	if r == "." {
		return "./"
	}
	return r + "/"
}

// href maps a link in the sources to its place on this site.
func (r *renderer) href(target string) string {
	for _, p := range []string{"https://", "http://", "#", "mailto:"} {
		if strings.HasPrefix(target, p) {
			return target
		}
	}
	file, frag, _ := strings.Cut(target, "#")
	if frag != "" {
		frag = "#" + frag
	}
	from := r.path
	if from == "" {
		from = "docs/"
	}
	switch {
	case file == "README.md":
		return rel(from, "docs/cli/") + frag
	case strings.HasPrefix(file, "site:"): // a page of this site, in this language: site:docs/desktop/ or site:download/
		to := strings.TrimPrefix(file, "site:")
		if strings.HasSuffix(to, "/") || to == "" {
			return rel(from, to) + frag
		}
		dir, name := filepath.Split(to)
		return rel(from, dir) + name + frag
	case !strings.Contains(file, "/") && strings.HasSuffix(file, ".md") && r.slugs[strings.TrimSuffix(file, ".md")]:
		slug := strings.TrimSuffix(file, ".md")
		return rel(from, "docs/"+dirOf[slug]+"/"+slug+"/") + frag
	case !strings.Contains(file, "/") && strings.HasSuffix(file, ".md") && r.all[strings.TrimSuffix(file, ".md")]:
		// a page this language does not have yet: the English page, up to the site's root and down again
		slug := strings.TrimSuffix(file, ".md")
		return rootOf(from, r.lang) + "docs/" + dirOf[slug] + "/" + slug + "/" + frag
	case file == "":
		return frag
	}
	// any other relative file lives in the komando repository: link to it on GitHub
	return repoBlob + filepath.ToSlash(filepath.Clean(file)) + frag
}

// ---------------------------------------------------------------- the page frame (as guide/build.py draws it)

// siteURL is where the site is served: a Cloudflare Worker on a subdomain of efolusi.com
const siteURL = "https://komando.efolusi.com/"

// productName ends every page title: "<Page> · Docs · Komando".
const productName = "Komando"

// shellDir holds the page shell partials web/site/build.mjs renders with Meridian, relative to -out; one folder per language
const shellDir = "../_shell"

var outDir string

// shell reads one partial; {{root}} becomes the way up to web/site/, {{switch}} the address of the page in the other
// language, and the nav link named current is marked
func shell(l *lang, name, root, switchTo, current string) string {
	text := read(filepath.Join(outDir, shellDir, l.code, name+".html"))
	text = strings.ReplaceAll(strings.ReplaceAll(text, "{{root}}", root), "{{switch}}", switchTo)
	if current != "" {
		text = strings.ReplaceAll(text, `data-nav="`+current+`"`, `data-nav="`+current+`" aria-current="page"`)
	}
	return strings.TrimRight(text, "\n")
}

// rootOf is the way from the page at path (such as "docs/" or "docs/cli/install/") up to web/site/.
func rootOf(path string, l *lang) string {
	root := strings.Repeat("../", strings.Count(strings.Trim(path, "/"), "/")+1)
	if l.code == "id" {
		root += "../"
	}
	return root
}

// switchHref is where the language switch of the page at path goes. An English page goes to its Indonesian twin, or to
// the Indonesian docs home when it has none; an Indonesian page goes to its English page.
func switchHref(path string, l *lang, hasTwin bool) string {
	root := rootOf(path, l)
	if l.code == "id" {
		return root + path
	}
	if !hasTwin {
		path = "docs/"
	}
	return root + "id/" + path
}

// alternates are the hreflang links of the page at path: en and x-default (the English page), and id when it has a twin.
func alternates(path string, hasTwin bool) string {
	line := func(code, base string) string {
		return fmt.Sprintf(`<link rel="alternate" hreflang="%s" href="%s%s%s">`, code, siteURL, base, path)
	}
	lines := []string{line("en", "")}
	if hasTwin {
		lines = append(lines, line("id", "id/"))
	}
	return strings.Join(append(lines, line("x-default", "")), "\n")
}

// head starts a docs page; path is the page's own path under the site, such as "docs/" or "docs/install/"; hasTwin says
// whether the page exists in both languages (the docs home always does)
func head(title, description, path string, l *lang, hasTwin bool) string {
	// every docs page marks the header's Docs link as the current one
	root, current := rootOf(path, l), "docs"
	description = html.UnescapeString(tagRe.ReplaceAllString(inline(description, "", nil, l), ""))
	switchTo := switchHref(path, l, hasTwin)
	return fmt.Sprintf(`<!doctype html>
<html lang="%s" data-shape="pill">
<head>
<meta charset="utf-8">
<title>%s</title>
<meta name="description" content="%s">
<meta name="docs-source" content="sgnd/komando %[11]s">
<link rel="canonical" href="%[4]s%[5]s%[6]s">
%[7]s
%[8]s
<link rel="stylesheet" href="%[9]sdocs/docs.css">
<!-- built by scripts/docsgen from komando's docs/features and docs/src/; edit the source, not this file -->
</head>
<body>
%[10]s
`, l.code, esc(title), esc(description), siteURL, l.base, path, alternates(path, hasTwin), shell(l, "head", root, switchTo, ""), root, shell(l, "header", root, switchTo, current), sourceTag)
}

func foot(l *lang, path string, hasTwin bool) string {
	return shell(l, "footer", rootOf(path, l), switchHref(path, l, hasTwin), "") + "\n</body>\n</html>\n"
}

// sidebar is the side navigation of a docs page at path: the platform switch (platform is the one the page belongs to,
// "" for a page that belongs to none), that platform's sections (CLI only: the other platforms' pages are built by
// build_apps.py), and the shared pages, the same on every page.
func sidebar(l *lang, pages []*page, path, platform string) string {
	var b strings.Builder
	cur := func(on bool) string {
		if on {
			return ` aria-current="page"`
		}
		return ""
	}
	fmt.Fprintf(&b, `<p class="g-label g-side__group">%s</p><ul class="g-switch">`, esc(l.ui("Platform")))
	for _, id := range nav.Platforms {
		mark := cur(id == platform && path == "docs/"+id+"/")
		if mark == "" && id == platform {
			mark = ` aria-current="true"` // a page of this platform: the platform is the group you are in
		}
		fmt.Fprintf(&b, `<li><a href="%s"%s>%s</a></li>`, rel(path, "docs/"+id+"/"), mark, esc(platformName(l, id)))
	}
	b.WriteString("</ul>")
	list := func(ps []*page) {
		group := ""
		for _, p := range ps {
			if p.group != group {
				if group != "" {
					b.WriteString("</ul>")
				}
				fmt.Fprintf(&b, `<p class="g-label g-side__group">%s</p><ul>`, esc(l.group(p.group)))
				group = p.group
			}
			fmt.Fprintf(&b, `<li><a href="%s"%s>%s</a></li>`, rel(path, pagePath(p)), cur(pagePath(p) == path), esc(p.title))
		}
		if group != "" {
			b.WriteString("</ul>")
		}
	}
	if platform == "cli" {
		list(pagesOf(pages, "cli"))
	}
	list(pagesOf(pages, "shared"))
	return fmt.Sprintf(`<nav class="g-side" aria-label="%s"><details class="g-side__fold"><summary>%s</summary>`+
		`<p class="g-side__home"><a href="%s"%s>%s</a></p>%s</details></nav>`, esc(l.ui("Docs")), esc(l.ui("All docs pages")), rel(path, "docs/"), cur(path == "docs/"), esc(l.ui("Docs home")), b.String())
}

// crumb is one step of a breadcrumb trail; an empty href marks the page itself.
type crumb struct{ text, href string }

// breadcrumb draws the trail "Docs > Group > Page" as a labelled nav with an ordered list. The last step is the
// current page: it is text, not a link, and carries aria-current.
func breadcrumb(l *lang, trail []crumb) string {
	var b strings.Builder
	fmt.Fprintf(&b, `<nav class="g-crumbs" aria-label="%s"><ol>`, esc(l.ui("Breadcrumb")))
	for _, c := range trail {
		if c.href == "" {
			fmt.Fprintf(&b, `<li aria-current="page">%s</li>`, esc(c.text))
		} else {
			fmt.Fprintf(&b, `<li><a href="%s">%s</a></li>`, esc(c.href), esc(c.text))
		}
	}
	b.WriteString("</ol></nav>")
	return b.String()
}

// versionHead is a heading of one release, such as "Update to v0.32.0" ("Update ke v0.32.0")
var versionHead = regexp.MustCompile(`\bv\d+\.\d+(\.\d+)?$`)

func toc(l *lang, heads []heading) string {
	var links []string
	var older []string
	for i, h := range heads {
		if h.level != 2 {
			continue
		}
		link := fmt.Sprintf(`<li><a href="#%s">%s</a></li>`, h.id, h.html)
		// a run of release headings keeps its newest; the older ones fold under one entry (the headings stay)
		if versionHead.MatchString(h.html) && i > 0 && len(links) > 0 && versionHead.MatchString(prevH2(heads, i).html) {
			older = append(older, link)
			continue
		}
		if len(older) > 0 {
			links = append(links, foldOlder(l, older))
			older = nil
		}
		links = append(links, link)
	}
	if len(older) > 0 {
		links = append(links, foldOlder(l, older))
	}
	if len(links) < 3 {
		return ""
	}
	on := esc(l.ui("On this page"))
	return `<nav class="g-toc" aria-label="` + on + `"><p class="g-label g-muted">` + on + `</p><ul>` + strings.Join(links, "") + `</ul></nav>`
}

// prevH2 is the level 2 heading before heads[i]
func prevH2(heads []heading, i int) heading {
	for j := i - 1; j >= 0; j-- {
		if heads[j].level == 2 {
			return heads[j]
		}
	}
	return heading{}
}

func foldOlder(l *lang, links []string) string {
	return `<li class="g-toc__older"><details><summary>` + esc(l.ui("Older versions")) + `</summary><ul>` + strings.Join(links, "") + `</ul></details></li>`
}

func pager(l *lang, group []*page, i int, path string) string {
	prevL, nextL := esc(l.ui("Previous")), esc(l.ui("Next"))
	home, homeTitle := rel(path, "docs/cli/"), l.ui("CLI")
	if group[0].dir == "shared" {
		home, homeTitle = rel(path, "docs/"), l.ui("Docs home")
	}
	prev := fmt.Sprintf(`<a class="g-pn g-pn--prev" href="%s"><span class="g-label g-muted">%s</span>%s</a>`, home, prevL, esc(homeTitle))
	if i > 0 {
		prev = fmt.Sprintf(`<a class="g-pn g-pn--prev" href="%s"><span class="g-label g-muted">%s</span>%s</a>`, rel(path, pagePath(group[i-1])), prevL, esc(group[i-1].title))
	}
	next := ""
	if i+1 < len(group) {
		next = fmt.Sprintf(`<a class="g-pn g-pn--next" href="%s"><span class="g-label g-muted">%s</span>%s</a>`, rel(path, pagePath(group[i+1])), nextL, esc(group[i+1].title))
	}
	return `<nav class="g-pager" aria-label="` + esc(l.ui("Previous and next page")) + `">` + prev + next + `</nav>`
}

// ---------------------------------------------------------------- link check

var (
	refRe = regexp.MustCompile(`(?:href|src)="([^"]*)"`)
	idRe  = regexp.MustCompile(`\sid="([^"]*)"`)
	extRe = regexp.MustCompile(`^(https?:|mailto:|data:)`)
)

// check follows every relative link and anchor in the built pages, as guide/build.py does for the guide.
func check(out string) bool {
	var files []string
	filepath.WalkDir(out, func(path string, d os.DirEntry, err error) error {
		if err == nil && !d.IsDir() && strings.HasSuffix(path, ".html") {
			files = append(files, path)
		}
		return nil
	})
	if len(files) == 0 {
		fmt.Println("no built pages to check")
		return false
	}
	ids := map[string]map[string]bool{}
	idsOf := func(path string) map[string]bool {
		if m, ok := ids[path]; ok {
			return m
		}
		m := map[string]bool{}
		for _, x := range idRe.FindAllStringSubmatch(read(path), -1) {
			m[html.UnescapeString(x[1])] = true
		}
		ids[path] = m
		return m
	}
	bad, count := 0, 0
	for _, path := range files {
		for _, m := range refRe.FindAllStringSubmatch(read(path), -1) {
			ref := html.UnescapeString(m[1])
			if extRe.MatchString(ref) || strings.HasPrefix(ref, "//") {
				continue
			}
			count++
			target, frag, _ := strings.Cut(ref, "#")
			target, _, _ = strings.Cut(target, "?") // a version query (the tab icons) names the same file
			if strings.HasPrefix(target, "/") {
				fmt.Printf("BROKEN %s: %s (starts with /: the site's domain is not decided, use a relative link)\n", path, ref)
				bad++
				continue
			}
			dest := path
			if target != "" {
				dest = filepath.Join(filepath.Dir(path), target)
			}
			if st, err := os.Stat(dest); err == nil && st.IsDir() {
				dest = filepath.Join(dest, "index.html")
			}
			if _, err := os.Stat(dest); err != nil {
				fmt.Printf("BROKEN %s: %s (no such file)\n", path, ref)
				bad++
				continue
			}
			if frag != "" && strings.HasSuffix(dest, ".html") && !idsOf(dest)[frag] {
				fmt.Printf("BROKEN %s: %s (no id %q in %s)\n", path, ref, frag, dest)
				bad++
			}
		}
	}
	fmt.Printf("checked %d internal links in %d pages: %d broken\n", count, len(files), bad)
	return bad == 0
}
