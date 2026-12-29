// Sentences on the home page that state what the command line does, held to the command line's own text.
// The source is sgnd/komando at the tag below; each quote names its file and line there. When the page moves to a
// newer release, read the same lines at the new tag and update the quotes and the tests with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import { PAGES as PAGES_BUILT } from '../pages.mjs';
import { CONFIG } from '../content/drafts/render.mjs';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');

const CLI = { tag: 'v0.34.0', commit: 'bf6793de0b2d716b2a7f4f48613efac7e22262fb' };

// docs/features/safety.md:36: read-only by default covers three commands, not every target.
const READ_ONLY_BY_DEFAULT = ['database KIND query', 'cache redis raw', 'cluster kubernetes raw'];
// docs/features/safety.md:62-64: a protected target asks before every command komando does not know only reads.
const PROTECTED_ASKS = 'A server that matters is marked protected. There komando asks before every command it does not know only reads';

// The assets of release v0.34.0 (gh release view v0.34.0 -R sgnd/komando --json assets).
const RELEASE_ASSETS = [
  'checksums.txt', 'checksums.txt.sig',
  'komando_darwin_amd64.tar.gz', 'komando_darwin_arm64.tar.gz',
  'komando_linux_amd64.tar.gz', 'komando_linux_arm64.tar.gz',
  'komando_windows_amd64.zip', 'komando_windows_arm64.zip',
];
// install.sh:34-36: the one-line installer stops on Windows and names the zip, or WSL.
const INSTALLER_ON_WINDOWS = 'On Windows, download komando_windows_amd64.zip (or _arm64.zip) from https://github.com/$REPO/releases, or run this line inside WSL.';

const PAGES = { en, id };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const section = (html, sectionId) => {
  const start = html.indexOf(`id="${sectionId}"`);
  assert.ok(start > 0, `no section #${sectionId}`);
  return html.slice(start, html.indexOf('</section>', start));
};
const near = (s, i, radius) => s.slice(Math.max(0, i - radius), i + radius);

test('the page names the release the quotes were read at', () => {
  assert.equal(en.release, CLI.tag, `the quotes in this file are from ${CLI.tag} (${CLI.commit}); read them again at ${en.release}`);
  assert.equal(READ_ONLY_BY_DEFAULT.length, 3);
  assert.match(PROTECTED_ASKS, /protected/);
});

test('read-only is claimed only for queries, as the safety page of the command line says, and protection is named', () => {
  const words = { en: { ro: /read-only/gi, scope: /quer/i, protect: /protect/i }, id: { ro: /hanya-baca|read-only/gi, scope: /query/i, protect: /lindungi/i } };
  const card = text(readFileSync(join(SITE, 'brand', 'share-card.html'), 'utf8'));
  for (const [lang, c] of Object.entries(PAGES)) {
    const w = words[lang];
    const page = text(renderHome(c)) + ' ' + text(`${c.meta.description} ${c.meta.ogDescription}`);
    for (const m of page.matchAll(w.ro)) {
      assert.match(near(page, m.index, 50), w.scope, `${lang}: "${near(page, m.index, 50)}" says read-only without saying it is the queries`);
    }
    assert.match(text(section(renderHome(c), 'session')), w.protect, `${lang}: the session section does not name protected targets`);
    assert.match(c.hero.sub, w.protect, `${lang}: the hero does not say which targets ask first`);
  }
  assert.doesNotMatch(card, /read-only/i, 'the social card says read-only');
});

test('Windows is told the download the release has, and never that it needs WSL', () => {
  const windows = RELEASE_ASSETS.filter((a) => a.startsWith('komando_windows_'));
  assert.ok(INSTALLER_ON_WINDOWS.includes(windows[0]));
  for (const lang of ['en', 'id']) {
    const page = text(PAGES_BUILT.download(lang));
    for (const zip of windows) assert.ok(page.includes(zip), `${lang}: the download page does not name ${zip}`);
    for (const named of page.match(/komando_[a-z0-9_]+\.(zip|tar\.gz)/g) || []) {
      assert.ok(RELEASE_ASSETS.includes(named), `${lang}: ${named} is not in release ${CLI.tag}`);
    }
    assert.doesNotMatch(page, /runs through WSL|berjalan lewat WSL|needs WSL|perlu WSL/, `${lang}: the page says Windows needs WSL`);
  }
});

// docs/features/storage.md:34-45 (the docs page built from it is docs/cli/storage/): the kinds of storage, by the scheme
// of their address, and the name the home page's Storage row gives each. A scheme the docs add fails here until the row
// names it.
const STORAGE = { s3: 'S3', gs: 'GCS', azblob: 'Azure Blob', webdavs: 'WebDAV', ftps: 'FTPS', sftp: 'SFTP', smb: 'SMB', ftp: 'FTP' };

test('the home page\'s Storage row names kinds the storage docs list, and says "and more" for the rest', () => {
  const docs = readFileSync(join(SITE, 'docs', 'cli', 'storage', 'index.html'), 'utf8');
  const schemes = new Set([...docs.matchAll(/<td><code>(?:<span class="nb">)?([a-z0-9]+):\/\//g)].map((m) => m[1]));
  assert.ok(schemes.size >= 8, `only ${schemes.size} storage address schemes found in the docs: the read is broken`);
  for (const [lang, c] of Object.entries(PAGES)) {
    const [, , , names, more] = c.kinds.rows.find(([icon]) => icon === 'hard-drive');
    for (const scheme of schemes) assert.ok(STORAGE[scheme], `the storage docs list ${scheme}://: name it in STORAGE`);
    const shown = names.map((n) => n.split(':')[1]);
    for (const n of shown) assert.ok([...schemes].some((s) => STORAGE[s] === n), `${lang}: the Storage row names ${n}, which the docs do not list`);
    assert.ok(more && shown.length < schemes.size, `${lang}: the Storage row shows a part of the list and must say "and more"`);
  }
});

// docs/features/targets.md:22 and sites.md:62-67: a web site is a kind of target too (kind:web, test @group), so the
// kinds are more than the eight tiles of the drawing. The pages name no count of kinds.
test('the home and pricing pages give no count of the kinds of target', () => {
  for (const lang of ['en', 'id']) {
    const pages = text(renderHome(PAGES[lang])) + ' ' + text(PAGES_BUILT.pricing(lang));
    assert.doesNotMatch(pages, /\b(eight|nine|all eight) kinds?\b|\b(ke)?delapan jenis|sembilan jenis/i, `${lang}: a page counts the kinds of target`);
  }
});

// The product is shown as it will ship, and a part not built yet keeps its place with Meridian's
// "Coming soon" mark. The apps, sync, phone approval, teams and the assistant are not released.
test('while the apps are not released, every app and paid part on the home page carries the soon badge', () => {
  assert.equal(CONFIG.macApp.released, false, 'the Mac app is released: drop its soon badge and test the sentence against the release');
  for (const [lang, c] of Object.entries(PAGES)) {
    const product = section(renderHome(c), 'product');
    // one badge per coming part, and one on the key under the suite drawing (its dashed parts)
    assert.equal((product.match(/class="badge badge-soon/g) ?? []).length, c.suite.items.length + 1, `${lang}: a coming part has no soon badge`);
    assert.doesNotMatch(text(renderHome(c)), /in testing|sedang diuji|no date|belum ada tanggal/i, `${lang}: the page hedges about the product's state`);
  }
});
