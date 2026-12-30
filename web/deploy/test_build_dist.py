"""Tests for build_dist.py and wrangler.jsonc: a symbolic link in the site is never followed or published,
and the Worker serves only the build output, on komando.efolusi.com only.

Run from the repository root:

    python3 -I web/deploy/test_build_dist.py

Each test builds a small stand-in site in a temporary folder, so the real web/site is never touched.
"""

import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ beside the deploy scripts
HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("build_dist", HERE / "build_dist.py")
build_dist = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_dist)


SHA = "0123456789abcdef0123456789abcdef01234567"
PAGE = "<!doctype html>\n<html lang=\"{lang}\">\n<head>\n<meta charset=\"utf-8\">\n<title>{title}</title>\n</head>\n<body></body>\n</html>\n"


def page(title, lang="en"):
    return PAGE.format(title=title, lang=lang)


class SymlinkTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        base = Path(self.tmp.name)
        self.repo = base / "repo"
        self.site = self.repo / "web" / "site"
        self.out = self.repo / "web" / "dist"
        # a file outside the site, standing in for a private key the link would publish
        self.secret = base / "outside" / "id_ed25519"
        self.secret.parent.mkdir(parents=True)
        self.secret.write_text("PRIVATE KEY STAND-IN\n")
        for rel, text in {
            "index.html": page("t").replace("</head>", "<script>1</script>\n</head>"),
            "404.html": page("n"),
            **{name: "icon" for name in build_dist.ICON_FILES},
            "share.jpg": "jpg",
            "glyphs/a.svg": "<svg/>",  # a build input, never published
            "art/a.svg": "<svg/>",  # a build input too, inlined into the pages
            **{f"{lang}{name}/index.html": page(name[0], lang.strip("/") or "en") for lang in ("", "id/") for name in ("pricing", "security", "compare", "download")},
            "assets/site.css": "body{}",
            "docs/desktop/index.html": page("g"),
            "docs/desktop/start/index.html": page("s"),
            "docs/index.html": page("d"),
            "docs/docs.css": "pre{}",
            "docs/shared/install/index.html": page("i"),
            "id/index.html": page("t", "id"),
            "id/404.html": page("n", "id"),
            "id/docs/desktop/index.html": page("g", "id"),
            "id/docs/desktop/start/index.html": page("s", "id"),
            "id/docs/index.html": page("d", "id"),
            "id/docs/cli/start/index.html": page("m", "id"),
            "redirects.json": '{"status": 301, "redirects": [{"from": "/docs/old/", "to": "/docs/cli/start/"}]}',
        }.items():
            p = self.site / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text)
        self.saved = (build_dist.REPO, build_dist.SITE, build_dist.DEFAULT_OUT, sys.argv, os.environ.get("GITHUB_SHA"))
        build_dist.REPO, build_dist.SITE, build_dist.DEFAULT_OUT = self.repo, self.site, self.out
        sys.argv = ["build_dist.py"]
        os.environ["GITHUB_SHA"] = SHA

    def tearDown(self):
        build_dist.REPO, build_dist.SITE, build_dist.DEFAULT_OUT, sys.argv, sha = self.saved
        if sha is None:
            os.environ.pop("GITHUB_SHA", None)
        else:
            os.environ["GITHUB_SHA"] = sha
        self.tmp.cleanup()

    def published(self):
        return [p for p in self.out.rglob("*") if p.is_file()] if self.out.exists() else []

    def assert_refused(self, link_name):
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("symbolic link", str(stop.exception))
        self.assertIn(link_name, str(stop.exception))
        for p in self.published():
            self.assertNotIn("PRIVATE KEY", p.read_text(errors="replace"), f"{p} holds the linked file")

    def test_plain_site_builds(self):
        build_dist.main()
        self.assertEqual(len(list((self.out / "assets").glob("site.*.css"))), 1)
        self.assertTrue((self.out / "_headers").is_file())
        self.assertTrue((self.out / "docs" / "shared" / "install" / "index.html").is_file())
        self.assertFalse(any(p.is_symlink() for p in self.out.rglob("*")))

    def test_indonesian_pages_are_published(self):
        build_dist.main()
        served = {p.relative_to(self.out).as_posix() for p in self.published()}
        for rel in ("id/index.html", "id/docs/desktop/index.html", "id/docs/desktop/start/index.html", "id/docs/index.html", "id/docs/cli/start/index.html"):
            self.assertIn(rel, served)

    def test_the_not_found_pages_are_published_and_not_listed(self):
        # Cloudflare serves the nearest 404.html up the path, so both languages ship one; a sitemap names real pages only
        build_dist.main()
        served = {p.relative_to(self.out).as_posix() for p in self.published()}
        self.assertLessEqual({"404.html", "id/404.html"}, served)
        xml = (self.out / "sitemap.xml").read_text(encoding="utf-8")
        self.assertNotIn("404", xml)

    def test_a_missing_not_found_page_stops_the_build(self):
        for rel in ("404.html", "id/404.html"):
            with self.subTest(rel=rel):
                kept = (self.site / rel).read_text()
                (self.site / rel).unlink()
                with self.assertRaises(SystemExit) as stop:
                    build_dist.main()
                self.assertIn(rel, str(stop.exception))
                (self.site / rel).write_text(kept)
                shutil.rmtree(self.out, ignore_errors=True)  # the stopped build left a half-written folder

    def test_a_missing_indonesian_home_stops_the_build(self):
        (self.site / "id" / "index.html").unlink()
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("id/index.html", str(stop.exception))

    def test_node_build_files_stay_behind(self):
        # build.mjs, its content, the shell partials and node_modules are sources of the pages, never served
        for rel in ("build.mjs", "package.json", "pnpm-lock.yaml", "content/home.en.mjs", "_shell/en/header.html",
                    "node_modules/react/index.js", "test/build.test.mjs"):
            p = self.site / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("x")
        build_dist.main()
        served = {p.relative_to(self.out).as_posix() for p in self.published()}
        for rel in ("build.mjs", "package.json", "pnpm-lock.yaml", "content/home.en.mjs", "_shell/en/header.html",
                    "node_modules/react/index.js", "test/build.test.mjs"):
            self.assertNotIn(rel, served)

    def test_meridian_css_is_served(self):
        p = self.site / "assets" / "meridian" / "styles.css"
        p.parent.mkdir(parents=True)
        p.write_text("@import './components.css';")
        (p.parent / "components.css").write_text(".ef-x{color:red}")
        build_dist.main()
        self.assertEqual(len(list((self.out / "assets" / "meridian").glob("styles.*.css"))), 1)

    def test_headers_hold_the_safety_headers(self):
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        for want in ("Content-Security-Policy:", "frame-ancestors 'none'", "Strict-Transport-Security: max-age=",
                     "X-Content-Type-Options: nosniff", "Referrer-Policy: strict-origin-when-cross-origin"):
            self.assertIn(want, headers)

    def test_hsts_is_the_zone_value(self):
        # the efolusi.com zone sets max-age=31536000; includeSubDomains for every host and replaces the Worker's
        # value, so the site sends exactly the same: one year, subdomains, no preload
        build_dist.main()
        lines = [l.strip() for l in (self.out / "_headers").read_text().splitlines() if "Strict-Transport-Security" in l]
        self.assertTrue(lines)
        for line in lines:
            self.assertEqual(line, "Strict-Transport-Security: max-age=31536000; includeSubDomains")

    def test_csp_allows_the_cloudflare_beacon(self):
        # Cloudflare Web Analytics runs on the zone; a CSP without these blocks its script and its reports.
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        self.assertRegex(headers, r"script-src 'self' https://static\.cloudflareinsights\.com( 'sha256-[^']+')*;")
        self.assertIn("connect-src 'self' https://cloudflareinsights.com;", headers)

    def test_csp_is_exactly_the_policy_with_style_src_self_only(self):
        # No 'unsafe-inline' anywhere; every other directive stays as it was
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        csp = re.search(r"^  Content-Security-Policy: (.*)$", headers, re.M).group(1)
        csp = re.sub(r"'sha256-[A-Za-z0-9+/=]+'", "'sha256-HASH'", csp)  # the one <script>1</script> of index.html
        self.assertEqual(csp, "default-src 'self'; "
                              "script-src 'self' https://static.cloudflareinsights.com 'sha256-HASH'; "
                              "style-src 'self'; font-src 'self'; img-src 'self' data:; "
                              "connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; "
                              "form-action 'self'; object-src 'none'")
        self.assertNotIn("unsafe-inline", headers)

    def assert_inline_style_refused(self, rel, text):
        p = self.site / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text)
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn(rel, str(stop.exception))
        self.assertIn("inline style", str(stop.exception))

    def test_a_style_attribute_stops_the_build(self):
        # style-src 'self' makes the browser ignore it, so the page would look wrong in production only
        for rel in ("index.html", "id/index.html", "docs/desktop/start/index.html", "id/docs/desktop/start/index.html",
                    "docs/shared/install/index.html", "id/docs/cli/start/index.html"):
            with self.subTest(rel=rel):
                original = (self.site / rel).read_text()
                self.assert_inline_style_refused(rel, page("x").replace("<body></body>", '<body><p style="color:red">x</p></body>'))
                (self.site / rel).write_text(original)
                __import__("shutil").rmtree(self.out)  # the stopped build left a half-written output behind

    def test_a_style_attribute_on_an_inline_svg_or_a_self_closing_tag_stops_the_build(self):
        self.assert_inline_style_refused("docs/shared/install/index.html", page("x").replace(
            "<body></body>", '<body><svg><path d="M0 0" style="fill:red"/></svg></body>'))

    def test_a_style_element_stops_the_build(self):
        self.assert_inline_style_refused("docs/desktop/start/index.html", page("x").replace("</head>", "<style>p{}</style>\n</head>"))

    def test_a_fragment_under_assets_with_inline_style_stops_the_build(self):
        # fragments under assets/ are pasted into a page, so their style attributes would land in it
        self.assert_inline_style_refused("assets/part.html", '<div style="--c: red">x</div>')

    def test_the_brand_folder_is_not_published(self):
        # brand/share-card.html draws the share picture with a <style> block; it is a source, never served
        p = self.site / "brand" / "share-card.html"
        p.parent.mkdir(parents=True)
        p.write_text(page("card").replace("</head>", "<style>body{}</style>\n</head>"))
        build_dist.main()
        self.assertFalse((self.out / "brand").exists())
        self.assertFalse(any(q.name == "share-card.html" for q in self.published()))

    def pages_out(self):
        return [p for p in sorted(self.out.rglob("*.html")) if p.relative_to(self.out).parts[0] != "assets"]

    def test_every_page_carries_one_release_meta_with_the_full_sha(self):
        build_dist.main()
        pages = self.pages_out()
        self.assertGreaterEqual(len(pages), 8)
        for p in pages:
            text = p.read_text(encoding="utf-8")
            metas = re.findall(r'<meta name="release" content="([^"]*)">', text)
            self.assertEqual(len(metas), 1, f"{p.relative_to(self.out)} has {len(metas)} release metas")
            self.assertRegex(metas[0], r"^[0-9a-f]{40}$")
            self.assertEqual(metas[0], SHA)
            self.assertLess(text.index('name="release"'), text.index("</head>"), "the meta sits in the head")

    def test_the_release_comes_from_the_checkout_when_there_is_no_github_sha(self):
        del os.environ["GITHUB_SHA"]
        env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
        subprocess.run(["git", "init", "-q", str(self.repo)], check=True, env=env)
        subprocess.run(["git", "-C", str(self.repo), "add", "-A"], check=True, env=env)
        subprocess.run(["git", "-C", str(self.repo), "commit", "-qm", "x"], check=True, env=env)
        head = subprocess.run(["git", "-C", str(self.repo), "rev-parse", "HEAD"], check=True, env=env, capture_output=True, text=True).stdout.strip()
        build_dist.main()
        self.assertIn(f'<meta name="release" content="{head}">', (self.out / "index.html").read_text(encoding="utf-8"))

    def test_no_release_stops_the_build(self):
        del os.environ["GITHUB_SHA"]  # the stand-in repo is not a git checkout
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("release", str(stop.exception))

    def test_a_release_that_is_not_a_full_sha_is_refused(self):
        for bad in ("abc1234", SHA.upper() + "0", "v0.15.0", "g" * 40):
            os.environ["GITHUB_SHA"] = bad
            with self.assertRaises(SystemExit, msg=bad) as stop:
                build_dist.main()
            self.assertIn("40", str(stop.exception))

    def test_a_committed_page_must_not_carry_its_own_release_meta(self):
        p = self.site / "docs" / "desktop" / "start" / "index.html"
        p.write_text(page("s").replace("</head>", '<meta name="release" content="old">\n</head>'))
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("docs/desktop/start/index.html", str(stop.exception))

    def test_a_page_without_a_head_is_refused(self):
        (self.site / "docs" / "desktop" / "start" / "index.html").write_text("<!doctype html><title>s</title>")
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("docs/desktop/start/index.html", str(stop.exception))

    def test_the_release_meta_adds_no_inline_script_hash(self):
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        self.assertEqual(len(re.findall(r"'sha256-", headers)), 1)  # the one <script>1</script> of index.html

    def test_a_script_file_needs_no_hash_and_a_data_script_neither(self):
        # script-src 'self' covers a same-origin <script src>; JSON data blocks are never run
        for rel in ("assets/meridian/browser/theme-init.js", "assets/site.js"):
            (self.site / rel).parent.mkdir(parents=True, exist_ok=True)
            (self.site / rel).write_text("x")
        for rel in ("docs/desktop/start/index.html", "docs/shared/install/index.html"):
            p = self.site / rel
            p.write_text(page("x").replace("</head>", '<script src="../../../assets/meridian/browser/theme-init.js"></script>\n'
                                           '<script type="module" src="../../../assets/site.js"></script>\n'
                                           '<script type="application/json">{}</script>\n</head>'))
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        self.assertEqual(len(re.findall(r"'sha256-", headers)), 1)  # still only the <script>1</script> of index.html

    def test_assets_are_cached_for_a_year_under_names_that_carry_their_content(self):
        # a changed file is a new address, so a long immutable cache never keeps an old script beside a new page
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        block = headers.split("/assets/*", 1)[1].split("\n\n", 1)[0]
        self.assertIn("Cache-Control: public, max-age=31536000, immutable", block)
        self.assertNotIn("no-cache", headers)
        # the pages themselves get no long cache: the Workers default revalidates them, so a deploy is seen at once;
        # besides the assets only the sitemap, robots.txt and llms*.txt get one (an hour)
        self.assertNotIn("Cache-Control", headers.split("\n\n", 1)[0])
        self.assertEqual(headers.count("Cache-Control"), 1 + len(build_dist.TEXT_FILES))
        for path in build_dist.TEXT_FILES:
            self.assertIn(f"\n{path}\n", headers)

    def test_files_that_keep_their_names_leave_the_immutable_assets_folder(self):
        (self.site / "assets" / "meridian").mkdir(parents=True)
        (self.site / "assets" / "meridian" / "LICENSE.txt").write_text("licence")
        (self.site / "assets" / "icons").mkdir(parents=True)
        (self.site / "assets" / "icons" / "icons-credits.json").write_text("{}")
        build_dist.main()
        self.assertTrue((self.out / "notices" / "meridian" / "LICENSE.txt").is_file())
        self.assertTrue((self.out / "notices" / "icons" / "icons-credits.json").is_file())
        for p in (self.out / "assets").rglob("*"):
            if p.is_file():
                self.assertRegex(p.name, r"\.[0-9a-f]{10}\.[a-z0-9]+$", "only names that carry their content stay under assets/")

    def test_the_live_releases_asset_files_are_kept_for_one_more_release(self):
        # a tab left open on the live release asks for its own file names after this deploy
        live = Path(self.tmp.name) / "live-dist"
        (live / "assets" / "shots").mkdir(parents=True)
        (live / "assets" / "shots" / "old-dark.png").write_text("old picture")
        (live / "assets" / "site.0123456789.css").write_text("old css")
        (live / "index.html").write_text("an old page is never kept")
        sys.argv = ["build_dist.py", "--keep-assets-from", str(live)]
        build_dist.main()
        self.assertEqual((self.out / "assets" / "shots" / "old-dark.png").read_text(), "old picture")
        self.assertTrue((self.out / "assets" / "site.0123456789.css").is_file())
        self.assertNotEqual((self.out / "index.html").read_text(), "an old page is never kept")
        # a missing folder only warns
        sys.argv = ["build_dist.py", "--keep-assets-from", str(Path(self.tmp.name) / "nowhere")]
        build_dist.main()

    def test_a_kept_file_never_replaces_a_file_of_the_new_build(self):
        build_dist.main()
        css = next((self.out / "assets").glob("site.*.css"))
        mine = css.read_bytes()
        live = Path(self.tmp.name) / "live-dist"
        (live / css.parent.relative_to(self.out)).mkdir(parents=True)
        (live / css.relative_to(self.out)).write_text("the live release's file of the same name")
        sys.argv = ["build_dist.py", "--keep-assets-from", str(live)]
        build_dist.main()
        self.assertEqual(css.read_bytes(), mine)

    def test_the_deploy_keeps_the_live_releases_asset_files(self):
        flow = (Path(__file__).resolve().parents[2] / ".github" / "workflows" / "deploy-site.yml").read_text()
        live = flow.index("Build the live release, for its asset files")
        keep = flow.index('build_dist.py --keep-assets-from "$RUNNER_TEMP/live-dist"')
        self.assertLess(live, keep)
        self.assertLess(keep, flow.index("wrangler@"))
        self.assertIn('GITHUB_SHA="$live" python3 -I web/deploy/build_dist.py "$RUNNER_TEMP/live-dist"', flow)

    def test_speculation_rules_are_a_same_origin_file_named_in_a_header(self):
        # no inline script and no CSP keyword
        build_dist.main()
        headers = (self.out / "_headers").read_text()
        self.assertIn('  Speculation-Rules: "/speculation-rules.json"', headers.split("\n\n", 1)[0])
        self.assertIn("/speculation-rules.json\n  Content-Type: application/speculationrules+json", headers)
        self.assertNotIn("inline-speculation-rules", headers)
        rules = json.loads((self.out / "speculation-rules.json").read_text())
        self.assertEqual([r["eagerness"] for r in rules["prefetch"]], ["moderate"])
        # drawn ahead only on a press: never a prerender of every link a phone shows
        self.assertEqual([r["eagerness"] for r in rules["prerender"]], ["conservative"])
        for kind in ("prefetch", "prerender"):
            self.assertEqual(rules[kind][0]["where"], {"and": [{"href_matches": "/*"}, {"not": {"href_matches": "/*.*"}}]})

    def test_assets_take_hashed_names_and_every_link_follows(self):
        (self.site / "assets" / "site.js").write_text("import { x } from './lib.js';\n")
        (self.site / "assets" / "lib.js").write_text("export const x = 1;\n")
        (self.site / "assets" / "font.woff2").write_text("font")
        (self.site / "assets" / "site.css").write_text("@font-face{src:url('font.woff2')}")
        page_text = page("x").replace("</head>", '<link rel="stylesheet" href="../../../assets/site.css">\n'
                                      '<script type="module" src="../../../assets/site.js"></script>\n'
                                      '<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>\n</head>')
        (self.site / "docs" / "shared" / "install" / "index.html").write_text(page_text)
        build_dist.main()
        h = lambda b: __import__("hashlib").sha256(b).hexdigest()[:10]
        lib = f"lib.{h(b'export const x = 1;' + bytes([10]))}.js"
        self.assertTrue((self.out / "assets" / lib).is_file())
        site_js = next((self.out / "assets").glob("site.*.js"))
        self.assertIn(f"from './{lib}'", site_js.read_text())  # a module link keeps its ./
        font = next((self.out / "assets").glob("font.*.woff2")).name
        css = next((self.out / "assets").glob("site.*.css"))
        self.assertIn(f"url('{font}')", css.read_text())
        first = (self.out / "docs" / "shared" / "install" / "index.html").read_text()
        self.assertIn(f'src="../../../assets/{site_js.name}"', first)
        self.assertIn(f'href="../../../assets/{css.name}"', first)
        self.assertIn('src="https://static.cloudflareinsights.com/beacon.min.js"', first)  # outside links stay as they are
        self.assertFalse((self.out / "assets" / "site.js").exists())  # no copy under the old name
        # a change in the imported file renames it and the file that imports it
        (self.site / "assets" / "lib.js").write_text("export const x = 2;\n")
        build_dist.main()
        second = (self.out / "docs" / "shared" / "install" / "index.html").read_text()
        self.assertNotIn(site_js.name, second)

    def test_meridian_styles_become_one_file_with_only_the_used_component_rules(self):
        m = self.site / "assets" / "meridian"
        (m / "tokens").mkdir(parents=True)
        (m / "styles.css").write_text('@import "./tokens/colors.css";\n@import "./components.css";\n')
        (m / "tokens" / "colors.css").write_text(":root{--a:#000}@font-face{src:url('../f.woff2')}")
        (m / "f.woff2").write_text("f")
        (m / "components.css").write_text("@layer meridian{.ef-badge{color:red}.ef-unused{color:blue}"
                                          "@media (min-width:1px){.ef-unused .ef-badge{margin:0}.ef-badge--warning{margin:1px}}"
                                          ":where(.ef-spin):not(.ef-x) p{a:b}@keyframes ef-unused-spin{to{opacity:1}}}")
        (self.site / "index.html").write_text(page("t").replace("</head>", '<link rel="stylesheet" href="assets/meridian/styles.css">\n</head>')
                                             .replace("<body></body>", '<body><span class="ef-badge ef-badge--warning"></span></body>'))
        build_dist.main()
        bundle = next((self.out / "assets" / "meridian").glob("styles.*.css")).read_text()
        self.assertNotIn("@import", bundle)
        self.assertIn(":root{--a:#000}", bundle)
        self.assertRegex(bundle, r"url\('f\.[0-9a-f]{10}\.woff2'\)")  # the font's link, from the new place
        self.assertIn(".ef-badge{color:red}", bundle)
        self.assertIn(".ef-badge--warning{margin:1px}", bundle)
        self.assertNotIn("ef-unused", bundle)
        self.assertIn(":where(.ef-spin):not(.ef-x) p{a:b}", bundle)  # classes in parentheses never decide
        self.assertFalse((self.out / "assets" / "meridian" / "components.css").exists())
        self.assertFalse(any((self.out / "assets" / "meridian" / "tokens").glob("*.css")))

    def test_a_link_to_a_missing_script_stops_the_build(self):
        (self.site / "docs" / "shared" / "install" / "index.html").write_text(
            page("x").replace("</head>", '<script src="../../../assets/gone.js"></script>\n</head>'))
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("gone.js", str(stop.exception))

    def test_the_not_found_page_links_its_assets_from_the_site_root(self):
        # Cloudflare serves 404.html at any depth, so its links start at "/"; they take the hashed names like any other
        (self.site / "assets" / "site.css").write_text("css")
        (self.site / "id" / "404.html").write_text(
            page("n", "id").replace("</head>", '<link rel="stylesheet" href="/assets/site.css">\n</head>'))
        build_dist.main()
        text = (self.out / "id" / "404.html").read_text()
        self.assertRegex(text, r'href="/assets/site\.[0-9a-f]{10}\.css"')

    def test_a_root_link_in_any_other_page_stops_the_build(self):
        # only the not-found pages may link from "/"; every other page stays relative, even to a file that exists
        (self.site / "assets" / "site.css").write_text("css")
        (self.site / "docs" / "shared" / "install" / "index.html").write_text(
            page("x").replace("</head>", '<link rel="stylesheet" href="/assets/site.css">\n</head>'))
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("docs/shared/install/index.html", str(stop.exception))
        self.assertIn("404.html", str(stop.exception))

    def test_a_root_link_to_a_missing_script_stops_the_build(self):
        (self.site / "404.html").write_text(page("n").replace("</head>", '<script src="/assets/gone.js"></script>\n</head>'))
        with self.assertRaises(SystemExit) as stop:
            build_dist.main()
        self.assertIn("gone.js", str(stop.exception))

    def test_sitemap_lists_every_page_with_its_other_language(self):
        build_dist.main()
        xml = (self.out / "sitemap.xml").read_text(encoding="utf-8")
        self.assertIn('xmlns:xhtml="http://www.w3.org/1999/xhtml"', xml)
        for loc in ("https://komando.efolusi.com/", "https://komando.efolusi.com/id/", "https://komando.efolusi.com/docs/desktop/start/",
                    "https://komando.efolusi.com/id/docs/desktop/start/", "https://komando.efolusi.com/docs/shared/install/",
                    "https://komando.efolusi.com/id/docs/"):
            self.assertIn(f"<loc>{loc}</loc>", xml)
        entry = re.search(r"<url><loc>https://komando\.efolusi\.com/docs/desktop/start/</loc>(.*?)</url>", xml, re.S).group(1)
        self.assertIn('hreflang="id" href="https://komando.efolusi.com/id/docs/desktop/start/"', entry)
        self.assertIn('hreflang="x-default" href="https://komando.efolusi.com/docs/desktop/start/"', entry)
        # an English page without a twin names no Indonesian alternate
        alone = re.search(r"<url><loc>https://komando\.efolusi\.com/docs/shared/install/</loc>(.*?)</url>", xml, re.S).group(1)
        self.assertNotIn('hreflang="id"', alone)
        self.assertNotIn("index.html", xml)

    def test_robots_allows_all_and_names_the_sitemap(self):
        build_dist.main()
        robots = (self.out / "robots.txt").read_text(encoding="utf-8")
        self.assertIn("User-agent: *\nAllow: /\n", robots)
        self.assertIn("Sitemap: https://komando.efolusi.com/sitemap.xml", robots)

    def test_the_product_pages_are_published_in_both_languages(self):
        build_dist.main()
        for rel in ("pricing", "security", "compare", "download", "id/pricing", "id/download"):
            self.assertTrue((self.out / rel / "index.html").is_file(), rel)
        self.assertFalse((self.out / "art").exists())

    def test_glyphs_are_a_build_input_and_not_published(self):
        build_dist.main()
        self.assertFalse((self.out / "glyphs").exists())

    def test_linked_file_in_assets_is_refused(self):
        os.symlink(self.secret, self.site / "assets" / "key.css")
        self.assert_refused("assets/key.css")

    def test_linked_top_file_is_refused(self):
        (self.site / "icon.svg").unlink()
        os.symlink(self.secret, self.site / "icon.svg")
        self.assert_refused("icon.svg")

    def test_linked_indonesian_page_is_refused(self):
        (self.site / "id" / "docs" / "desktop" / "start" / "index.html").unlink()
        os.symlink(self.secret, self.site / "id" / "docs" / "desktop" / "start" / "index.html")
        self.assert_refused("id/docs/desktop/start/index.html")

    def test_linked_desktop_page_is_refused(self):
        (self.site / "docs" / "desktop" / "start" / "index.html").unlink()
        os.symlink(self.secret, self.site / "docs" / "desktop" / "start" / "index.html")
        self.assert_refused("docs/desktop/start/index.html")

    def test_linked_docs_page_is_refused(self):
        (self.site / "docs" / "shared" / "install" / "index.html").unlink()
        os.symlink(self.secret, self.site / "docs" / "shared" / "install" / "index.html")
        self.assert_refused("docs/shared/install/index.html")

    def test_linked_assets_folder_is_refused(self):
        real = self.repo / "elsewhere"
        (self.site / "assets").rename(real)
        os.symlink(real, self.site / "assets")
        self.assert_refused("assets")


class InlineStyleScan(HTMLParser):
    """The test's own scan (not build_dist's): style attributes, <style> elements, and how each SVG file is used."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.styles = []
        self.svg_uses = []  # (tag, attribute, value) for every attribute that names an .svg file

    def handle_starttag(self, tag, attrs):
        if tag == "style":
            self.styles.append("<style>")
        # a <link> is named with its rel: rel=icon loads the file as an image, as <img> does
        where = f"link rel={dict(attrs).get('rel')}" if tag == "link" else tag
        for name, value in attrs:
            if name == "style":
                self.styles.append(f"<{tag} style=...>")
            if value and re.search(r"\.svg(?:[?#]|$)", value):
                self.svg_uses.append((where, name, value))


class RealSiteTests(unittest.TestCase):
    """Builds the real web/site and proves that nothing in it needs inline style (style-src 'self')."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "dist"
        saved = (sys.argv, os.environ.get("GITHUB_SHA"))
        sys.argv = ["build_dist.py", str(cls.out)]
        os.environ["GITHUB_SHA"] = SHA
        try:
            build_dist.main()
        except SystemExit as stop:  # a stopped build is a test error, not the end of the whole run
            raise AssertionError(f"the real site does not build: {stop}") from None
        finally:
            sys.argv = saved[0]
            if saved[1] is None:
                os.environ.pop("GITHUB_SHA", None)
            else:
                os.environ["GITHUB_SHA"] = saved[1]
        cls.html = {p.relative_to(cls.out).as_posix(): p.read_text(encoding="utf-8") for p in sorted(cls.out.rglob("*.html"))}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def scan(self, text):
        s = InlineStyleScan()
        s.feed(text)
        s.close()
        return s

    def test_every_page_is_scanned_home_and_docs_in_both_languages(self):
        names = set(self.html)
        for want in ("index.html", "id/index.html", "docs/desktop/index.html", "id/docs/desktop/index.html", "docs/index.html", "id/docs/index.html"):
            self.assertIn(want, names)
        for prefix in ("docs/desktop/", "id/docs/desktop/", "docs/cli/", "id/docs/cli/"):
            inner = [n for n in names if n.startswith(prefix) and n.count("/") == prefix.count("/") + 1]
            self.assertTrue(inner, f"no {prefix}<page>/index.html in the build")

    def test_no_page_has_a_style_attribute_or_a_style_element(self):
        found = {name: s.styles for name, text in self.html.items() if (s := self.scan(text)).styles}
        self.assertEqual(found, {})

    def test_the_csp_has_style_src_self_only(self):
        headers = (self.out / "_headers").read_text()
        self.assertIn("; style-src 'self'; ", headers)
        self.assertNotIn("unsafe-inline", headers)

    def test_the_share_card_source_is_not_served(self):
        # web/site/brand/share-card.html has a <style> block; the build's allowlist leaves brand/ behind
        self.assertTrue((build_dist.SITE / "brand" / "share-card.html").is_file())
        self.assertFalse((self.out / "brand").exists())
        self.assertFalse(any(p.name == "share-card.html" for p in self.out.rglob("*")))

    def test_an_svg_with_inline_style_is_only_ever_an_image(self):
        # assets/icons/gemini.svg carries style attributes (the vendor's own drawing). Loaded with <img src> the
        # SVG is an image: the page's CSP does not apply inside it and it runs no script. Inlined, or put in
        # <object>, <embed> or <iframe>, it would be a document under the CSP and its styles would be dropped.
        # The tab icon icon.svg (its <style> picks the dark box on a dark browser) is an image as well: <link rel=icon>.
        styled = set()
        for svg in self.out.rglob("*.svg"):
            text = svg.read_text(encoding="utf-8")
            if re.search(r"<style|\sstyle=", text):
                styled.add(svg.name)
        self.assertTrue(any(re.fullmatch(r"gemini\.[0-9a-f]{10}\.svg", n) for n in styled), styled)  # the known one; the check below covers any other
        for name, text in self.html.items():
            for tag, attr, value in self.scan(text).svg_uses:
                if Path(value.split("?")[0].split("#")[0]).name in styled:
                    self.assertIn((tag, attr), {("img", "src"), ("link rel=icon", "href")}, f"{name} uses {value} as <{tag} {attr}>, not as an image")

    # Every way a script can put markup or a style attribute into the page as a string. The CSSOM writes
    # (el.style.setProperty, el.style.x = ...) are allowed under style-src 'self'; these are not.
    UNSAFE_DOM_WRITE = re.compile(
        r"setAttribute\(\s*['\"`]style['\"`]|setAttributeNS\(\s*[^,()]+,\s*['\"`]style['\"`]"
        r"|\.cssText\b|createElement\(\s*['\"`]style['\"`]"
        r"|\.style\s*=[^=]|insertAdjacentHTML|\.innerHTML\s*=|\.outerHTML\s*="
        r"|document\.write(?:ln)?\s*\(|createContextualFragment|\bDOMParser\b")

    def test_the_unsafe_write_pattern_catches_every_form(self):
        # one sample per form, so a later edit of the pattern cannot quietly drop one
        samples = [
            "el.setAttribute('style', 'color:red')",
            "el.setAttributeNS(null, 'style', 'color:red')",
            "el.style.cssText = 'x'",
            "document.createElement('style')",
            "el.style = 'x'",
            "el.insertAdjacentHTML('beforeend', s)",
            "el.innerHTML = s",
            "el.outerHTML = s",
            "document.write(s)",
            "document.writeln(s)",
            "range.createContextualFragment(s)",
            "new DOMParser().parseFromString(s, 'text/html')",
        ]
        for sample in samples:
            self.assertTrue(self.UNSAFE_DOM_WRITE.search(sample), f"not caught: {sample}")
        for fine in ["el.style.setProperty('--x', '1')", "el.style.width = '1px'", "el.setAttribute('class', 'a')",
                     "el.setAttribute('aria-label', 'style')", "el.textContent = s"]:
            self.assertFalse(self.UNSAFE_DOM_WRITE.search(fine), f"wrongly caught: {fine}")

    def test_no_script_writes_a_style_attribute(self):
        scripts = sorted(self.out.rglob("*.js"))
        self.assertTrue(scripts)
        for js in scripts:
            hits = self.UNSAFE_DOM_WRITE.findall(js.read_text(encoding="utf-8"))
            self.assertEqual(hits, [], f"{js.relative_to(self.out)} writes markup or an inline style as a string")

    def test_pages_load_only_their_own_scripts(self):
        # the Cloudflare beacon is injected at the edge, not written in a page; every script a page names is ours
        for name, text in self.html.items():
            for src in re.findall(r'<script[^>]*\ssrc="([^"]+)"', text):
                self.assertNotIn("//", src, f"{name} loads {src}")


class LiveReleaseStepTests(unittest.TestCase):
    """The deploy step that builds the live release only ever warns: it never stops a deploy.

    It runs the step's own text from deploy-site.yml with GitHub's shell (bash -eo pipefail) in a scratch repository,
    with the live commit the step before it read (LIVE_RELEASE) and a build_dist.py that passes or fails."""

    STEP = "Build the live release, for its asset files"

    def setUp(self):
        if not shutil.which("bash") or not shutil.which("git"):
            self.skipTest("needs bash and git")
        flow = (HERE.parents[1] / ".github" / "workflows" / "deploy-site.yml").read_text(encoding="utf-8")
        lines = flow[flow.index(self.STEP):].split("\n")
        start = next(i for i, l in enumerate(lines) if l.strip() == "run: |") + 1
        indent = len(lines[start]) - len(lines[start].lstrip())
        body = []
        for l in lines[start:]:
            if l.strip() and len(l) - len(l.lstrip()) < indent:
                break
            body.append(l[indent:])
        self.script = "\n".join(body)
        self.tmp = tempfile.TemporaryDirectory()
        base = Path(self.tmp.name)
        self.repo, self.temp, self.bin = base / "repo", base / "runner-temp", base / "bin"
        for d in (self.repo / "web" / "deploy", self.temp, self.bin):
            d.mkdir(parents=True)
        self.git("init", "-q")
        self.commit("main one", "import sys, pathlib; pathlib.Path(sys.argv[-1]).mkdir(parents=True)\n")
        self.on_main = self.git("rev-parse", "HEAD")
        self.commit("main two (fails)", "import sys, pathlib; pathlib.Path(sys.argv[-1]).mkdir(parents=True); raise SystemExit(1)\n")
        self.failing = self.git("rev-parse", "HEAD")
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")
        self.git("checkout", "-q", "-b", "side", self.on_main)
        self.commit("not on main", "# a side branch\nimport sys, pathlib; pathlib.Path(sys.argv[-1]).mkdir(parents=True)\n")
        self.off_main = self.git("rev-parse", "HEAD")

    def env(self, **extra):
        return {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": str(self.temp), "GIT_CONFIG_GLOBAL": os.devnull,
                "GIT_CONFIG_NOSYSTEM": "1", "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t",
                "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t", **extra}

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.repo, env=self.env(), check=True, capture_output=True,
                              text=True).stdout.strip()

    def commit(self, message, build):
        (self.repo / "web" / "deploy" / "build_dist.py").write_text(build)
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def run_step(self, live):
        env = self.env(LIVE_RELEASE=live, RUNNER_TEMP=str(self.temp))
        return subprocess.run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", self.script], cwd=self.repo,
                              env=env, capture_output=True, text=True)

    def test_a_live_release_on_main_is_built(self):
        run = self.run_step(self.on_main)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertTrue((self.temp / "live-dist").is_dir())

    def test_a_live_release_that_does_not_build_only_warns(self):
        run = self.run_step(self.failing)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn("::warning::the live release did not build", run.stdout)
        self.assertFalse((self.temp / "live-dist").exists())

    def test_a_live_release_not_on_main_is_not_built(self):
        run = self.run_step(self.off_main)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn("is not on main", run.stdout)
        self.assertFalse((self.temp / "live").exists())
        self.assertFalse((self.temp / "live-dist").exists())

    def test_an_unreadable_live_release_only_warns(self):
        for live in ("", "f" * 40):
            run = self.run_step(live)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertIn("::warning::the live release could not be read", run.stdout)


class OlderTagStepTests(unittest.TestCase):
    """The deploy step that refuses a tag older than the live release: no tag goes backwards (the kit's release.sh).

    It runs the step's own text from deploy-site.yml with GitHub's shell (bash -eo pipefail) in a scratch repository of
    three commits in a row, with a curl that answers the home page of a chosen commit. A live release that cannot be
    read only warns, so a broken site stays fixable by a new tag. The step hands the live commit to the next one."""

    STEP = "Refuse a tag older than the live release"

    def setUp(self):
        if not shutil.which("bash") or not shutil.which("git"):
            self.skipTest("needs bash and git")
        flow = (HERE.parents[1] / ".github" / "workflows" / "deploy-site.yml").read_text(encoding="utf-8")
        lines = flow[flow.index(self.STEP):].split("\n")
        start = next(i for i, l in enumerate(lines) if l.strip() == "run: |") + 1
        indent = len(lines[start]) - len(lines[start].lstrip())
        body = []
        for l in lines[start:]:
            if l.strip() and len(l) - len(l.lstrip()) < indent:
                break
            body.append(l[indent:])
        self.script = "\n".join(body)
        self.tmp = tempfile.TemporaryDirectory()
        base = Path(self.tmp.name)
        self.repo, self.home, self.bin = base / "repo", base / "home", base / "bin"
        for d in (self.repo, self.home, self.bin):
            d.mkdir()
        self.git("init", "-q")
        self.commits = []
        for n in ("one", "two", "three"):
            (self.repo / "f").write_text(n)
            self.git("add", "-A")
            self.git("commit", "-q", "-m", n)
            self.commits.append(self.git("rev-parse", "HEAD"))

    def tearDown(self):
        self.tmp.cleanup()

    def env(self, **extra):
        return {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": str(self.home), "GIT_CONFIG_GLOBAL": os.devnull,
                "GIT_CONFIG_NOSYSTEM": "1", "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t",
                "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t", **extra}

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.repo, env=self.env(), check=True, capture_output=True,
                              text=True).stdout.strip()

    def run_step(self, tag, live):
        curl = self.bin / "curl"
        curl.write_text(f"#!/bin/sh\necho '<meta name=\"release\" content=\"{live}\">'\n" if live else "#!/bin/sh\nexit 22\n")
        curl.chmod(0o755)
        env = self.env(PATH=f"{self.bin}:{os.environ.get('PATH', '/usr/bin:/bin')}", GITHUB_SHA=tag,
                       GITHUB_ENV=str(self.home / "github-env"))
        return subprocess.run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", self.script], cwd=self.repo,
                              env=env, capture_output=True, text=True)

    def test_the_live_commit_goes_to_the_next_step(self):
        self.run_step(self.commits[2], self.commits[1])
        self.assertEqual((self.home / "github-env").read_text(), f"LIVE_RELEASE={self.commits[1]}\n")

    def test_a_tag_newer_than_the_live_release_deploys(self):
        run = self.run_step(self.commits[2], self.commits[1])
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertNotIn("::", run.stdout)

    def test_a_tag_older_than_the_live_release_is_refused(self):
        run = self.run_step(self.commits[0], self.commits[2])
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("::error::", run.stdout)
        self.assertIn("no tag goes backwards", run.stdout)

    def test_an_old_side_branch_commit_merged_after_the_live_release_is_refused(self):
        # a side branch from before the live release, merged into main after it: its commit is no ancestor of the live
        # one, yet deploying it would drop what the live release has
        self.git("checkout", "-q", "-b", "side", self.commits[0])
        (self.repo / "g").write_text("side")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "side")
        side = self.git("rev-parse", "HEAD")
        run = self.run_step(side, self.commits[1])
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("no tag goes backwards", run.stdout)

    def test_the_live_releases_own_commit_is_refused(self):
        run = self.run_step(self.commits[1], self.commits[1])
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("no tag goes backwards", run.stdout)

    def test_an_unreadable_live_release_only_warns(self):
        # no answer, and a commit this checkout does not have
        for live in ("", "f" * 40):
            run = self.run_step(self.commits[0], live)
            self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
            self.assertIn("::warning::the live release could not be read", run.stdout)

    def test_the_step_runs_before_anything_is_built_or_deployed(self):
        flow = (HERE.parents[1] / ".github" / "workflows" / "deploy-site.yml").read_text(encoding="utf-8")
        step = flow.index(self.STEP)
        self.assertLess(flow.index("Refuse anything but a v* tag on main"), step)
        self.assertLess(step, flow.index("actions/setup-node@"))
        self.assertLess(step, flow.index("wrangler@"))


class WorkerConfigTests(unittest.TestCase):
    """wrangler.jsonc deploys web/dist as static assets on komando.efolusi.com; the Worker script runs first only on
    the two home pages and /en."""

    def setUp(self):
        import json
        import re
        text = (HERE.parents[1] / "wrangler.jsonc").read_text(encoding="utf-8")
        text = re.sub(r"^\s*//.*$", "", text, flags=re.M)  # comments are whole lines only
        self.config = json.loads(text)

    def test_serves_the_build_output(self):
        self.assertEqual(self.config["assets"]["directory"], "./web/dist")
        self.assertEqual(Path(self.config["assets"]["directory"]).resolve(strict=False).name,
                         build_dist.DEFAULT_OUT.name)

    def test_an_unknown_address_gets_the_404_page(self):
        self.assertEqual(self.config["assets"]["not_found_handling"], "404-page")

    def test_the_script_runs_only_on_the_home_pages_and_en(self):
        # every other address is a static asset served without the script, with its _headers
        self.assertEqual(self.config["main"], "./web/site/worker.mjs")
        self.assertTrue((HERE.parents[1] / "web" / "site" / "worker.mjs").is_file())
        self.assertEqual(self.config["assets"]["binding"], "ASSETS")
        self.assertEqual(self.config["assets"]["run_worker_first"], ["/", "/id", "/id/", "/en", "/en/*"])

    def test_logs_and_traces_are_off(self):
        # they may cost money: off until spending is agreed
        self.assertEqual(self.config["observability"], {"enabled": False})

    def test_the_script_is_not_published(self):
        # build_dist.py copies by name: the script is not one of them
        self.assertNotIn("worker.mjs", build_dist.TOP_FILES + build_dist.PAGE_FILES)

    def test_serves_the_custom_domain(self):
        self.assertEqual(self.config["name"], "komando")  # the Worker has the repo's name
        self.assertEqual(self.config["routes"], [{"pattern": "komando.efolusi.com", "custom_domain": True}])
        self.assertFalse(self.config["workers_dev"])
        self.assertFalse(self.config["preview_urls"])


class StructuredDataTests(unittest.TestCase):
    """search.py: the JSON-LD a page gets, from a page made here."""

    PAGE = (
        '<!doctype html><html lang="en"><head><title>A&lt;/script&gt;&lt;b&gt;x · CLI · Docs · Komando</title>'
        '<meta name="description" content="Ends &lt;/script&gt; early?">'
        '<link rel="canonical" href="https://komando.efolusi.com/docs/cli/x/"></head><body><main>'
        '<article class="g-article"><nav class="g-crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Docs</a></li>'
        '<li><a href="../">CLI</a></li><li aria-current="page">A</li></ol></nav><h1>A&lt;/script&gt;</h1></article></main></body></html>'
    )

    def test_a_closing_script_tag_in_the_text_cannot_end_the_block(self):
        f = build_dist.search.facts(self.PAGE)
        block = build_dist.search.script(build_dist.search.graph("docs/cli/x/index.html", f, "2026-12-24"))
        body = block[len('<script type="application/ld+json">'):-len("</script>")]
        self.assertNotIn("<", body)
        self.assertIn("A\\u003c/script>", body)
        data = json.loads(body)
        article = data["@graph"][1]
        self.assertEqual(article["headline"], "A</script>")
        self.assertEqual(article["description"], "Ends </script> early?")
        self.assertEqual(article["dateModified"], "2026-12-24")
        self.assertEqual([i["name"] for i in data["@graph"][0]["itemListElement"]], ["Komando", "Docs", "CLI", "A"])
        self.assertEqual(data["@graph"][0]["itemListElement"][2]["item"], "https://komando.efolusi.com/docs/cli/")

    def test_a_landing_and_a_not_found_page(self):
        landing = self.PAGE.replace('class="g-article"', 'class="g-article g-article--index"')
        types = [n["@type"] for n in build_dist.search.graph("docs/cli/x/index.html", build_dist.search.facts(landing), None)["@graph"]]
        self.assertEqual(types, ["BreadcrumbList"])
        self.assertIsNone(build_dist.search.graph("404.html", build_dist.search.facts(self.PAGE), None))

    def test_no_date_is_written_when_git_has_none(self):
        g = build_dist.search.graph("docs/cli/x/index.html", build_dist.search.facts(self.PAGE), None)
        self.assertNotIn("dateModified", g["@graph"][1])


class StripCommentsTests(unittest.TestCase):
    """The published stylesheets lose their comments; strings, licences and the rules stay as they were."""

    def test_comments_go_and_the_rules_stay(self):
        css = "/* the shell */\n.a{color:red} /* why */\n.b/* x */.c{content:\"/* not a comment */\"}\n/*! MIT licence */\n"
        self.assertEqual(build_dist.strip_comments(css), "\n.a{color:red} \n.b.c{content:\"/* not a comment */\"}\n/*! MIT licence */\n")

    def test_two_words_do_not_run_together(self):
        self.assertEqual(build_dist.strip_comments("@media screen/**/and (x){}"), "@media screen and (x){}")
        self.assertEqual(build_dist.strip_comments("a{margin:0/**/auto}"), "a{margin:0 auto}")

    def test_an_escaped_slash_and_an_unquoted_url_start_no_comment(self):
        self.assertEqual(build_dist.strip_comments(".x\\/*y*/{}"), ".x\\/*y*/{}")
        self.assertEqual(build_dist.strip_comments("a{background:url(a/*b*/c.png)}/* c */"), "a{background:url(a/*b*/c.png)}")
        self.assertEqual(build_dist.strip_comments("a{b:url( 'x.png' )/* c */}"), "a{b:url( 'x.png' )}")

    def test_a_line_left_empty_goes_and_an_unclosed_comment_ends_the_file(self):
        self.assertEqual(build_dist.strip_comments(".a{}\n  /* one */\n.b{}\n/* open"), ".a{}\n.b{}\n")

    def test_the_real_site_publishes_no_comment(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        out = Path(tmp.name) / "dist"
        saved = (sys.argv, os.environ.get("GITHUB_SHA"))
        sys.argv, os.environ["GITHUB_SHA"] = ["build_dist.py", str(out)], SHA
        try:
            build_dist.main()
        finally:
            sys.argv = saved[0]
            if saved[1] is None:
                os.environ.pop("GITHUB_SHA", None)
            else:
                os.environ["GITHUB_SHA"] = saved[1]
        sheets = sorted((out / "assets").rglob("*.css"))
        self.assertGreaterEqual(len(sheets), 3)
        for sheet in sheets:
            text = re.sub(r'"[^"]*"' + "|'[^']*'", "", sheet.read_text(encoding="utf-8"))
            self.assertEqual(re.findall(r"/\*(?!!)", text), [], sheet.name)
        # the sources keep theirs
        self.assertIn("/*", (build_dist.SITE / "assets" / "site.css").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
