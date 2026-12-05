"""Tests for check_pictures.py and sync_pictures.py.

    python3 -I web/deploy/test_pictures.py

The check runs on a scratch copy of the layout (a list, a docs/src folder, assets/shots). The sync script's full run needs
macOS `sips`; without it that one test is skipped and says so.
"""

import hashlib
import json
import shutil
import struct
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_pictures  # noqa: E402
import sync_pictures  # noqa: E402


def png(width, height):
    """A valid PNG of one colour (the standard library only)."""
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))
    row = b"\x00" + b"\x20\x40\x60" * width
    raw = zlib.compress(row * height, 1)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", raw) + chunk(b"IEND", b""))


def entry(name, status="ready", sha=None):
    return {"name": name, "platform": "desktop", "source": name + "-public", "kind": "window", "width": 1280, "height": 820,
            "page": "x", "must_show": "x", "alt": {"en": "a", "id": "b"}, "status": status,
            "sha256": sha or {"light": None, "dark": None}}


class Layout(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.site = self.root / "web" / "site"
        for name in ("REPO", "SITE", "LIST", "SHOTS", "SRC"):
            setattr(self, "_old_" + name, getattr(check_pictures, name))
        check_pictures.REPO, check_pictures.SITE = self.root, self.site
        check_pictures.LIST = self.site / "pictures" / "pictures.json"
        check_pictures.SHOTS = self.site / "assets" / "shots"
        check_pictures.SRC = self.site / "docs" / "src"
        (self.site / "pictures").mkdir(parents=True)
        (self.site / "docs" / "src" / "desktop").mkdir(parents=True)

    def tearDown(self):
        for name in ("REPO", "SITE", "LIST", "SHOTS", "SRC"):
            setattr(check_pictures, name, getattr(self, "_old_" + name))
        self.tmp.cleanup()

    def write(self, entries, build=853, commit="97a0858"):
        (self.site / "pictures" / "pictures.json").write_text(json.dumps({"build": build, "commit": commit, "pictures": entries}))

    def shot_files(self, name, width=1280, height=820, themes=("light", "dark")):
        shas = {}
        for t in themes:
            data = png(width, height)
            f = self.site / "assets" / "shots" / "desktop" / f"{name}-{t}.png"
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(data)
            shas[t] = hashlib.sha256(data).hexdigest()
        return shas

    def pages(self, en, idn=None):
        d = self.site / "docs" / "src" / "desktop"
        (d / "files.md").write_text("Lead.\n\n" + "".join("{shot:%s|Caption.}\n\n" % n for n in en))
        (d / "files.id.md").write_text("Lead.\n\n" + "".join("{shot:%s|Keterangan.}\n\n" % n for n in (en if idn is None else idn)))

    def problems(self):
        return check_pictures.problems()[0]

    def test_a_ready_picture_with_its_files_and_a_page_passes(self):
        self.write([entry("home", sha=self.shot_files("home"))])
        self.pages(["home"])
        self.assertEqual(self.problems(), [])

    def test_a_pending_picture_may_be_named_and_has_no_files(self):
        self.write([entry("home", "pending")])
        self.pages(["home"])
        self.assertEqual(self.problems(), [])

    def test_a_page_naming_a_picture_not_in_the_list_fails(self):
        self.write([])
        self.pages(["gone"])
        self.assertTrue(any("'gone'" in p and "not in pictures" in p for p in self.problems()))

    def test_the_two_languages_must_name_the_same_pictures(self):
        self.write([entry("a", "pending"), entry("b", "pending")])
        self.pages(["a"], ["b"])
        self.assertTrue(any("different pictures" in p for p in self.problems()))

    def test_a_missing_file_fails(self):
        shas = self.shot_files("home")
        (self.site / "assets" / "shots" / "desktop" / "home-dark.png").unlink()
        self.write([entry("home", sha=shas)])
        self.pages(["home"])
        self.assertTrue(any("home-dark.png" in p and "missing" in p for p in self.problems()))

    def test_a_file_older_than_the_list_fails(self):
        shas = self.shot_files("home")
        self.shot_files("home")  # the file is replaced by another render; the list still holds the first sha
        shas["light"] = "0" * 64
        self.write([entry("home", sha=shas)])
        self.pages(["home"])
        self.assertTrue(any("sha256 differs" in p for p in self.problems()))

    def test_a_file_of_the_wrong_size_fails(self):
        shas = self.shot_files("home", 2560, 1640)
        self.write([entry("home", sha=shas)])
        self.pages(["home"])
        self.assertTrue(any("not a PNG of 1280 x 820" in p for p in self.problems()))

    def test_a_ready_picture_no_page_names_fails(self):
        self.write([entry("home", sha=self.shot_files("home"))])
        self.pages([])
        self.assertTrue(any("no page names it" in p for p in self.problems()))

    def test_a_leftover_file_fails(self):
        self.write([entry("home", "pending")])
        self.shot_files("old")
        self.pages(["home"])
        self.assertTrue(any("old-light.png" in p and "belongs to no ready picture" in p for p in self.problems()))

    def test_a_ready_list_needs_a_build_and_commit(self):
        self.write([entry("home", sha=self.shot_files("home"))], build=None, commit=None)
        self.pages(["home"])
        self.assertTrue(any("no apps build and commit" in p for p in self.problems()))

    def test_a_held_entry_must_be_pending(self):
        e = entry("home", sha=self.shot_files("home"))
        e["hold"] = "shows a word the code no longer uses"
        self.write([e])
        self.pages(["home"])
        self.assertTrue(any("held" in p and "status is ready" in p for p in self.problems()))

    def test_every_entry_needs_alt_text_in_both_languages(self):
        e = entry("home", "pending")
        e["alt"]["id"] = ""
        self.write([e])
        self.pages(["home"])
        self.assertTrue(any("no alt text in id" in p for p in self.problems()))

    def test_the_real_list_passes(self):
        for name in ("REPO", "SITE", "LIST", "SHOTS", "SRC"):
            setattr(check_pictures, name, getattr(self, "_old_" + name))
        self.assertEqual(check_pictures.problems()[0], [])


class SyncTests(unittest.TestCase):
    def folder(self, index):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        d = Path(tmp.name)
        if index is not None:
            (d / "index.md").write_text(index)
        return d

    def test_a_folder_without_a_stand_in_profile_is_refused(self):
        d = self.folder("build: 853\ncommit: 97a0858\nprofile: a real name\n")
        with self.assertRaises(SystemExit) as stop:
            sync_pictures.read_index(d)
        self.assertIn("stand-in", str(stop.exception))

    def test_a_folder_without_an_index_or_a_line_is_refused(self):
        with self.assertRaises(SystemExit):
            sync_pictures.read_index(self.folder(None))
        with self.assertRaises(SystemExit) as stop:
            sync_pictures.read_index(self.folder("build: 853\nprofile: stand-in\n"))
        self.assertIn("commit", str(stop.exception))

    def test_a_good_index_is_read(self):
        meta = sync_pictures.read_index(self.folder("# x\n\nbuild: 853\ncommit: 97a0858\nprofile: stand-in\n"))
        self.assertEqual(meta, {"build": "853", "commit": "97a0858", "profile": "stand-in"})

    def test_png_size_reads_the_header_and_refuses_other_files(self):
        d = self.folder(None)
        (d / "a.png").write_bytes(png(30, 20))
        self.assertEqual(sync_pictures.png_size(d / "a.png"), (30, 20))
        (d / "b.png").write_bytes(b"not a png at all, not at all")
        with self.assertRaises(SystemExit):
            sync_pictures.png_size(d / "b.png")

    @unittest.skipUnless(sys.platform == "darwin" and shutil.which("sips"), "needs macOS sips")
    def test_a_held_entry_is_not_copied_even_when_its_render_exists(self):
        d = self.folder("build: 900\ncommit: abc1234\nprofile: stand-in\n")
        for t in ("light", "dark"):
            (d / f"home-public-{t}.png").write_bytes(png(2560, 1640))
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        site = Path(tmp.name)
        (site / "pictures").mkdir()
        held = entry("home", "pending")
        held["hold"] = "reason"
        (site / "pictures" / "pictures.json").write_text(json.dumps({"build": None, "commit": None, "pictures": [held]}))
        old = (sync_pictures.LIST, sync_pictures.SHOTS)
        sync_pictures.LIST, sync_pictures.SHOTS = site / "pictures" / "pictures.json", site / "assets" / "shots"
        try:
            sync_pictures.main(["--from", str(d)])
        finally:
            sync_pictures.LIST, sync_pictures.SHOTS = old
        data = json.loads((site / "pictures" / "pictures.json").read_text())
        self.assertEqual(data["pictures"][0]["status"], "pending")
        self.assertFalse((site / "assets" / "shots").exists())

    @unittest.skipUnless(sys.platform == "darwin" and shutil.which("sips"), "needs macOS sips")
    def test_a_full_run_halves_the_render_and_writes_the_list(self):
        d = self.folder("build: 900\ncommit: abc1234\nprofile: stand-in\n")
        for t in ("light", "dark"):
            (d / f"home-public-{t}.png").write_bytes(png(2560, 1640))
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        site = Path(tmp.name)
        (site / "pictures").mkdir()
        (site / "pictures" / "pictures.json").write_text(json.dumps({"build": None, "commit": None, "pictures": [
            entry("home", "pending"), entry("other", "pending")]}))
        old = (sync_pictures.LIST, sync_pictures.SHOTS)
        sync_pictures.LIST, sync_pictures.SHOTS = site / "pictures" / "pictures.json", site / "assets" / "shots"
        try:
            sync_pictures.main(["--from", str(d)])
        finally:
            sync_pictures.LIST, sync_pictures.SHOTS = old
        data = json.loads((site / "pictures" / "pictures.json").read_text())
        by = {e["name"]: e for e in data["pictures"]}
        self.assertEqual((data["build"], data["commit"]), (900, "abc1234"))
        self.assertEqual(by["home"]["status"], "ready")
        self.assertEqual(by["other"]["status"], "pending")
        f = site / "assets" / "shots" / "desktop" / "home-light.png"
        self.assertEqual(sync_pictures.png_size(f), (1280, 820))
        self.assertEqual(hashlib.sha256(f.read_bytes()).hexdigest(), by["home"]["sha256"]["light"])


if __name__ == "__main__":
    unittest.main()
