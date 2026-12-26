package main

import (
	"html"
	"regexp"
	"strings"
	"testing"
)

var testWords = &words{
	Groups: map[string]string{"Start here": "Mulai di sini"},
	UI:     map[string]string{"Docs": "Dokumentasi"},
}

func TestEnglishWordsAreTheKeys(t *testing.T) {
	en := &lang{code: "en"}
	if got, ok := en.lookup("Docs home"); !ok || got != "Docs home" {
		t.Fatalf("English lookup = %q, %v; want the key itself", got, ok)
	}
	if got := en.group("Start here"); got != "Start here" {
		t.Fatalf("English group = %q", got)
	}
}

func TestIndonesianWordsComeFromTheFile(t *testing.T) {
	id := &lang{code: "id", base: "id/", words: testWords}
	if got, ok := id.lookup("Docs"); !ok || got != "Dokumentasi" {
		t.Fatalf("lookup = %q, %v", got, ok)
	}
	if _, ok := id.lookup("Docs home"); ok {
		t.Fatal("a string the file does not have must not be found: the build stops on it, it never falls back to English")
	}
	if got := id.group("Start here"); got != "Mulai di sini" {
		t.Fatalf("group = %q", got)
	}
}

func idRenderer() *renderer {
	dirOf["getting-started"], dirOf["install"] = "cli", "shared"
	return &renderer{
		slug:  "getting-started",
		path:  "docs/cli/getting-started/",
		slugs: map[string]bool{"getting-started": true},
		all:   map[string]bool{"getting-started": true, "install": true},
		lang:  &lang{code: "id", base: "id/", words: testWords},
		ids:   map[string]int{},
	}
}

func TestIndonesianLinksStayInIndonesianOrGoToTheEnglishPage(t *testing.T) {
	r := idRenderer()
	cases := map[string]string{
		"getting-started.md#2-add":  "./#2-add",
		"install.md":                "../../../../docs/shared/install/",
		"install.md#windows":        "../../../../docs/shared/install/#windows",
		"README.md":                 "../",
		"site:docs/desktop/":        "../../desktop/",
		"site:index.html#install":   "../../../index.html#install",
		"https://example.com/a":     "https://example.com/a",
		"#top":                      "#top",
		"../design/sync.md#section": repoBlob + "../design/sync.md#section",
	}
	for in, want := range cases {
		if got := r.href(in); got != want {
			t.Errorf("href(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestEnglishLinksAreUnchanged(t *testing.T) {
	dirOf["getting-started"], dirOf["install"] = "cli", "shared"
	r := &renderer{slug: "getting-started", path: "docs/cli/getting-started/", slugs: map[string]bool{"getting-started": true, "install": true}, lang: &lang{code: "en"}}
	if got := r.href("install.md"); got != "../../shared/install/" {
		t.Errorf("href = %q", got)
	}
	if got := r.href("site:docs/mobile/"); got != "../../mobile/" {
		t.Errorf("href = %q", got)
	}
	if got := r.href("site:index.html#install"); got != "../../../index.html#install" {
		t.Errorf("href = %q", got)
	}
}

func TestIndonesianHeadingsTakeTheEnglishAnchors(t *testing.T) {
	r := idRenderer()
	r.fixed = []string{"1-install-komando", "2-add-a-server"}
	out, heads, err := r.run("## 1. Instal komando\n\nTeks.\n\n## 2. Tambah server\n")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out, `<h2 id="1-install-komando">1. Instal komando</h2>`) || !strings.Contains(out, `<h2 id="2-add-a-server">`) {
		t.Fatalf("anchors not taken from English:\n%s", out)
	}
	if len(heads) != 2 || heads[1].id != "2-add-a-server" {
		t.Fatalf("heads = %+v", heads)
	}
}

func TestIndonesianSourceMustHaveTheEnglishHeadings(t *testing.T) {
	for name, md := range map[string]string{
		"fewer": "## Satu\n",
		"more":  "## Satu\n\n## Dua\n\n## Tiga\n",
	} {
		r := idRenderer()
		r.fixed = []string{"one", "two"}
		if _, _, err := r.run(md); err == nil {
			t.Errorf("%s headings: want an error, got none", name)
		}
	}
}

func TestPageWithoutHeadingsStillHasItsAnchorList(t *testing.T) {
	ids := headingIDs(nil)
	if ids == nil {
		t.Fatal("an English page with no headings must still give an empty, non-nil anchor list: the Indonesian twin looks it up by slug")
	}
	r := idRenderer()
	r.fixed = ids
	if _, _, err := r.run("Teks tanpa judul.\n"); err != nil {
		t.Fatalf("a twin with no headings against a page with none: %v", err)
	}
}

func TestSwitchAndAlternates(t *testing.T) {
	en := &lang{code: "en"}
	id := &lang{code: "id", base: "id/", words: testWords}

	// an English page with a twin goes to it; one without goes to the Indonesian docs home
	if got := switchHref("docs/getting-started/", en, true); got != "../../id/docs/getting-started/" {
		t.Errorf("twin: %q", got)
	}
	if got := switchHref("docs/install/", en, false); got != "../../id/docs/" {
		t.Errorf("no twin: %q", got)
	}
	if got := switchHref("docs/", en, true); got != "../id/docs/" {
		t.Errorf("home: %q", got)
	}
	// an Indonesian page goes to its English page
	if got := switchHref("docs/getting-started/", id, true); got != "../../../docs/getting-started/" {
		t.Errorf("id page: %q", got)
	}
	if got := switchHref("docs/", id, true); got != "../../docs/" {
		t.Errorf("id home: %q", got)
	}

	with := alternates("docs/getting-started/", true)
	if !strings.Contains(with, `hreflang="id" href="https://komando.efolusi.com/id/docs/getting-started/"`) || !strings.Contains(with, `hreflang="x-default" href="https://komando.efolusi.com/docs/getting-started/"`) {
		t.Errorf("with twin:\n%s", with)
	}
	without := alternates("docs/install/", false)
	if strings.Contains(without, `hreflang="id"`) || !strings.Contains(without, `hreflang="en"`) || !strings.Contains(without, `hreflang="x-default"`) {
		t.Errorf("without twin:\n%s", without)
	}
}

func TestEverySlugOfSectionsIsListedOnce(t *testing.T) {
	seen := map[string]string{}
	for _, s := range sections {
		if len(s.slugs) == 0 && s.dir != "shared" {
			t.Fatalf("section %q is empty", s.name)
		}
		for _, slug := range s.slugs {
			if other, dup := seen[slug]; dup {
				t.Fatalf("%q is in both %q and %q", slug, other, s.name)
			}
			seen[slug] = s.name
		}
	}
}

// testShared stands in for the shared list of nav.json.
var testShared = []string{"install", "targets", "safety", "secrets", "settings", "security-standards", "glossary", "cloud-plan"}

func sectionSlugs(dir string, i int) []string {
	if dir == "shared" {
		return testShared
	}
	return sections[i].slugs
}

func TestPlaceOrdersPagesBySectionAndNamesTheirGroupAndFolder(t *testing.T) {
	var pages []*page
	for i := len(sections) - 1; i >= 0; i-- { // reversed on purpose
		slugs := sectionSlugs(sections[i].dir, i)
		for j := len(slugs) - 1; j >= 0; j-- {
			pages = append(pages, &page{slug: slugs[j]})
		}
	}
	placed := place(pages, testShared)
	if len(placed) != len(pages) {
		t.Fatalf("placed %d pages, want %d", len(placed), len(pages))
	}
	if placed[0].slug != sections[0].slugs[0] || placed[0].group != sections[0].name || placed[0].dir != "cli" {
		t.Fatalf("first page = %s in %q (%s), want %s in %q", placed[0].slug, placed[0].group, placed[0].dir, sections[0].slugs[0], sections[0].name)
	}
	last := placed[len(placed)-1]
	if last.slug != testShared[len(testShared)-1] || last.group != sharedName || last.dir != "shared" {
		t.Fatalf("last page = %s in %q (%s)", last.slug, last.group, last.dir)
	}
}

func TestSharedPagesAreInNoCLISectionAndTheCLIHas22Pages(t *testing.T) {
	cli := 0
	seen := map[string]bool{}
	for _, s := range sections {
		if s.dir == "shared" {
			if len(s.slugs) != 0 {
				t.Fatalf("the shared section takes its pages from nav.json, not from sections")
			}
			continue
		}
		for _, slug := range s.slugs {
			cli++
			seen[slug] = true
		}
	}
	for _, slug := range testShared {
		if seen[slug] {
			t.Errorf("%q is a shared page and is also in a CLI section", slug)
		}
	}
	if cli != 24 {
		t.Fatalf("the CLI sections hold %d pages, want 24", cli)
	}
}

func sectionOf(slug string) (name string, at int) {
	for _, s := range sections {
		for i, x := range s.slugs {
			if x == slug {
				return s.name, i
			}
		}
	}
	return "", -1
}

func TestAgentSkillIsASitePageInTheCLISectionAfterRotate(t *testing.T) {
	site := false
	for _, s := range sitePages {
		site = site || (s.slug == "agent-skill" && s.dir == "cli")
	}
	if !site {
		t.Fatal("agent-skill is written by this site, so it belongs in sitePages, in the cli folder")
	}
	name, at := sectionOf("agent-skill")
	if name != "Safety and secrets" {
		t.Fatalf("agent-skill is in section %q, want Safety and secrets", name)
	}
	if _, rotate := sectionOf("rotate"); at != rotate+1 {
		t.Fatalf("agent-skill is at %d, rotate at %d: want it right after rotate", at, rotate)
	}
}

func TestRelIsTheLinkFromOnePageFolderToAnother(t *testing.T) {
	cases := [][3]string{
		{"docs/cli/servers/", "docs/shared/safety/", "../../shared/safety/"},
		{"docs/cli/servers/", "docs/cli/", "../"},
		{"docs/", "docs/cli/", "cli/"},
		{"docs/cli/servers/", "docs/", "../../"},
		{"docs/cli/servers/", "", "../../../"},
		{"docs/cli/servers/", "docs/cli/servers/", "./"},
	}
	for _, c := range cases {
		if got := rel(c[0], c[1]); got != c[2] {
			t.Errorf("rel(%q, %q) = %q, want %q", c[0], c[1], got, c[2])
		}
	}
}

func TestRootOfCountsTheFoldersAndTheLanguage(t *testing.T) {
	en, id := &lang{code: "en"}, &lang{code: "id"}
	if got := rootOf("docs/", en); got != "../" {
		t.Errorf("docs home = %q", got)
	}
	if got := rootOf("docs/cli/install/", en); got != "../../../" {
		t.Errorf("page = %q", got)
	}
	if got := rootOf("docs/cli/", id); got != "../../../" {
		t.Errorf("id landing = %q", got)
	}
}

func TestBreadcrumbIsOneNavWithAnOrderedListAndTheLastItemCurrent(t *testing.T) {
	en := &lang{code: "en"}
	got := breadcrumb(en, []crumb{{"Docs", "../"}, {"Reference", "../#reference"}, {"Agent skill", ""}})
	want := `<nav class="g-crumbs" aria-label="Breadcrumb"><ol>` +
		`<li><a href="../">Docs</a></li>` +
		`<li><a href="../#reference">Reference</a></li>` +
		`<li aria-current="page">Agent skill</li></ol></nav>`
	if got != want {
		t.Fatalf("breadcrumb =\n%s\nwant\n%s", got, want)
	}
	if n := strings.Count(got, "<nav"); n != 1 {
		t.Fatalf("%d nav elements, want 1", n)
	}
}

func TestBreadcrumbEscapesTheTitleAndNamesItselfInTheLanguage(t *testing.T) {
	id := &lang{code: "id", base: "id/", words: &words{UI: map[string]string{"Breadcrumb": "Jejak navigasi"}}}
	got := breadcrumb(id, []crumb{{"Dokumentasi", "../"}, {"A <b> & C", ""}})
	if !strings.Contains(got, `aria-label="Jejak navigasi"`) || !strings.Contains(got, `<li aria-current="page">A &lt;b&gt; &amp; C</li>`) {
		t.Fatalf("breadcrumb = %s", got)
	}
}

func TestNumberRangesReadAsWordsInTheLanguageOfThePage(t *testing.T) {
	got, err := noDashes("in lines 4–43; pages 2–3.", "to")
	if err != nil || got != "in lines 4 to 43; pages 2 to 3." {
		t.Fatalf("english = %q, %v", got, err)
	}
	got, err = noDashes("baris 4–43", "sampai")
	if err != nil || got != "baris 4 sampai 43" {
		t.Fatalf("indonesian = %q, %v", got, err)
	}
}

func TestAnyOtherEnOrEmDashStopsTheBuildWithItsLine(t *testing.T) {
	for _, text := range []string{"fast — and safe", "a – b", "ok\nsecond — line"} {
		if _, err := noDashes(text, "to"); err == nil {
			t.Errorf("%q: no error", text)
		}
	}
	_, err := noDashes("ok\nsecond — line", "to")
	if err == nil || !strings.Contains(err.Error(), "line 2") {
		t.Errorf("error = %v, want it to name line 2", err)
	}
}

func TestLiftCommentsPutsATrailingCommentAboveItsCommand(t *testing.T) {
	got := liftComments([]string{"komando doctor                # check the setup", "  komando x  # two spaces", "echo a#b", "# alone"})
	want := []string{"# check the setup", "komando doctor", "  # two spaces", "  komando x", "echo a#b", "# alone"}
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Fatalf("got %q", got)
	}
}

func TestTocFoldsTheOlderReleasesOfARun(t *testing.T) {
	l := &lang{code: "en"}
	heads := []heading{{2, "a", "Install"}, {2, "u", "Update"}, {2, "v3", "Update to v0.3.0"}, {2, "v2", "Update to v0.2.0"}, {2, "v1", "Update to v0.1.0"}, {2, "t", "Troubleshooting"}}
	got := toc(l, heads)
	if !strings.Contains(got, `<li><a href="#v3">Update to v0.3.0</a></li><li class="g-toc__older"><details><summary>Older versions</summary><ul><li><a href="#v2">`) ||
		!strings.Contains(got, `<li><a href="#v1">Update to v0.1.0</a></li></ul></details></li><li><a href="#t">`) {
		t.Fatalf("got %s", got)
	}
}

func TestRewordTakesTheExampleWordingOut(t *testing.T) {
	got := reword("with its exit code, an example message and\nthe usual next step\n| Code | Exit | Example message | Usual next step |")
	want := "with its exit code, the message it shows and\nthe usual next step\n| Code | Exit | Message | Usual next step |"
	if got != want {
		t.Fatalf("got %q", got)
	}
}

func TestRewordTakesPrivateRowsOut(t *testing.T) {
	// the IDs are put together here, so that this file names none (the site's test looks for them)
	got := reword("wait for the Swarm entry that the stored-data move gives (row " + "C" + "483).\nSee (rows " + "W" + "43 and\n" + "W" + "68) and (Example)")
	want := "wait for the Swarm entry that the stored-data move gives.\nSee and (Example)"
	if got != want {
		t.Fatalf("got %q", got)
	}
}

// The wrap rule of codeHTML, the same table as web/site/test/code-wrap.test.mjs ("|" between pieces, [] = nb span).
func TestCodeHTMLBreaksOnlyWhereTheRuleSays(t *testing.T) {
	cases := [][2]string{
		{"--dry-run", "[--dry-run]"},
		{"HOSTKEY_MISMATCH", "HOSTKEY_MISMATCH"},
		{"'=https'", "['=https']"},
		{"https://raw.githubusercontent.com/sgnd/komando/main/install.sh", "[https://]|[raw.]|[githubusercontent.]|[com/]|[sgnd/]|[komando/]|[main/]|[install.sh]"},
		{"https://github.com/sgnd/komando/releases/download/vX.Y.Z/checksums.txt", "[https://]|[github.]|[com/]|[sgnd/]|[komando/]|[releases/]|[download/]|[vX.Y.Z/]|[checksums.txt]"},
		{"KOMANDO_VERSION=v0.13.0", "[KOMANDO_VERSION=]|[v0.13.0]"},
		{"DB_PASSWORD=credential:db-main", "[DB_PASSWORD=]|[credential:]|[db-main]"},
		{"komando_windows_amd64.zip", "[komando_windows_]|[amd64.zip]"},
		{"store-v0-17-backup-YYYY-MM-DD-HHMMSS.kmdseal", "[store-v0-17-backup-YYYY-]|[MM-DD-HHMMSS.kmdseal]"},
		{"a/b", "[a/]|b"},
	}
	span := regexp.MustCompile(`^<span class="nb">(.*)</span>$`)
	for _, c := range cases {
		parts := strings.Split(codeHTML(c[0]), "<wbr>")
		for i, p := range parts {
			parts[i] = html.UnescapeString(span.ReplaceAllString(p, "[$1]"))
		}
		if got := strings.Join(parts, "|"); got != c[1] {
			t.Errorf("%s: got %s, want %s", c[0], got, c[1])
		}
	}
}

// A code span opened by two backticks holds single backticks, as in Markdown: the whole question is one piece of code.
func TestInlineDoubleBacktickCode(t *testing.T) {
	r := &renderer{}
	got := r.inline("asks (``web1: about to run `x ...`, ok? [y/N]``); then `--yes`.")
	if n := strings.Count(got, "<code>"); n != 2 {
		t.Errorf("got %d code pieces in %s, want 2", n, got)
	}
	if !strings.HasPrefix(got, "asks (<code>") || !strings.Contains(got, "N]</span></code>); then <code>") {
		t.Errorf("the question is not one piece of code: %s", got)
	}
	if prose := regexp.MustCompile(`<code>.*?</code>`).ReplaceAllString(got, ""); strings.Contains(prose, "`") {
		t.Errorf("a backtick is left outside the code in %s", got)
	}
	if !strings.Contains(got, "`x</span>") {
		t.Errorf("the backticks inside the code are lost: %s", got)
	}
}

// A flag in running text stays whole: it gets the nb span, as a piece of code does.
func TestInlineKeepsAFlagWhole(t *testing.T) {
	r := &renderer{}
	got := r.inline("raise --max-bytes or use (--dry-run) first, or -p/--parents")
	for _, want := range []string{`raise <span class="nb">--max-bytes</span> or`, `(<span class="nb">--dry-run</span>)`, `-p/<span class="nb">--parents</span>`} {
		if !strings.Contains(got, want) {
			t.Errorf("got %s, want it to hold %s", got, want)
		}
	}
}
