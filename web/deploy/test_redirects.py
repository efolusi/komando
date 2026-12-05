"""Tests for the redirects (web/site/redirects.json, written to web/dist/_redirects by build_dist.py).

    python3 -I web/deploy/test_redirects.py

The list holds every address the site had before the docs were grouped by platform (site tag v0.17.24). The test builds
the real site into a scratch folder and checks the file against it:

- every target is a page of the output, in both languages;
- no source is a page of the output (a rule never hides a page) and no target is itself a source (no chain);
- no source or target appears twice;
- the file has each rule with and without its trailing slash, in both languages, status 301, and stays under Cloudflare's
  limit of 2,000 static rules;
- the Indonesian rules point to Indonesian pages.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = REPO / "web" / "site"
SHA = "0123456789abcdef0123456789abcdef01234567"
LIMIT = 2000


class RedirectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "dist"
        # the build_dist script refuses an output inside the repo; a scratch folder is outside it
        env = dict(os.environ, GITHUB_SHA=SHA)
        done = subprocess.run([sys.executable, "-I", str(REPO / "web" / "deploy" / "build_dist.py"), str(cls.out)],
                              capture_output=True, text=True, env=env)
        if done.returncode != 0:
            raise AssertionError(done.stdout + done.stderr)
        cls.data = json.loads((SITE / "redirects.json").read_text(encoding="utf-8"))
        cls.pages = {"/" + p.relative_to(cls.out).as_posix().removesuffix("index.html")
                     for p in cls.out.rglob("index.html")}
        cls.lines = (cls.out / "_redirects").read_text(encoding="utf-8").splitlines()

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_the_list_is_not_empty_and_has_no_duplicates(self):
        sources = [r["from"] for r in self.data["redirects"]]
        targets_ok = all(r["to"].startswith("/docs/") for r in self.data["redirects"])
        self.assertGreater(len(sources), 50)
        self.assertEqual(len(sources), len(set(sources)), "an address is listed twice")
        self.assertTrue(targets_ok)

    def test_every_target_is_a_built_page_in_both_languages(self):
        for r in self.data["redirects"]:
            for prefix in ("", "/id"):
                self.assertIn(prefix + r["to"], self.pages, f"{prefix}{r['from']} goes to {prefix}{r['to']}, which is not a page")

    def test_no_rule_hides_a_page_and_none_makes_a_chain(self):
        sources = {r["from"] for r in self.data["redirects"]}
        for r in self.data["redirects"]:
            for prefix in ("", "/id"):
                self.assertNotIn(prefix + r["from"], self.pages, f"{prefix}{r['from']} is a page and a redirect")
            self.assertNotIn(r["to"], sources, f"{r['from']} goes to {r['to']}, which redirects again")

    def test_the_file_has_every_rule_both_ways_in_both_languages(self):
        status = self.data["status"]
        self.assertEqual(status, 301)
        want = set()
        for prefix in ("", "/id"):
            for r in self.data["redirects"]:
                src, dst = prefix + r["from"], prefix + r["to"]
                want.add(f"{src} {dst} {status}")
                want.add(f"{src.rstrip('/')} {dst} {status}")
        self.assertEqual(set(self.lines), want)
        self.assertEqual(len(self.lines), len(want), "a rule is written twice")
        self.assertLessEqual(len(self.lines), LIMIT)

    def test_an_indonesian_rule_points_to_an_indonesian_page(self):
        for line in self.lines:
            src, dst, _ = line.split(" ")
            self.assertEqual(src.startswith("/id/"), dst.startswith("/id/"), line)

    def test_the_old_addresses_are_the_ones_the_site_had(self):
        # the shape of the old tree: /docs/<slug>/ (30), /guide/ and /guide/<slug>/ (25)
        old = [r["from"] for r in self.data["redirects"]]
        self.assertEqual(sum(1 for o in old if o.startswith("/docs/")), 30)
        self.assertEqual(sum(1 for o in old if o.startswith("/guide/")), 25)
        for o in old:
            self.assertRegex(o, r"^/(docs|guide)/([a-z0-9-]+/)?$")


if __name__ == "__main__":
    unittest.main()
