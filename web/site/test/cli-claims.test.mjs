// Sentences on the home page that state what the command line does, held to the command line's own text.
// The source is sgnd/komando at the tag below; each quote names its file and line there. When the page moves to a
// newer release, read the same lines at the new tag and update the quotes and the tests with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import { CONFIG } from '../content/drafts/render.mjs';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');

const CLI = { tag: 'v0.33.0', commit: '91e29307cd4cf67f5aa90602101b52c711a8e325' };

// docs/features/safety.md:36: read-only by default covers three commands, not every target.
const READ_ONLY_BY_DEFAULT = ['database KIND query', 'cache redis raw', 'cluster kubernetes raw'];
// docs/features/safety.md:62-64: a protected target asks before every command komando does not know only reads.
const PROTECTED_ASKS = 'A server that matters is marked protected. There komando asks before every command it does not know only reads';

// The assets of release v0.33.0 (gh release view v0.33.0 -R sgnd/komando --json assets).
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

test('Windows is told the download the release has, with WSL as the other way', () => {
  const windows = RELEASE_ASSETS.filter((a) => a.startsWith('komando_windows_'));
  assert.ok(INSTALLER_ON_WINDOWS.includes(windows[0]));
  for (const [lang, c] of Object.entries(PAGES)) {
    const install = text(section(renderHome(c), 'install'));
    assert.ok(install.includes(windows[0]), `${lang}: the install text does not name ${windows[0]}`);
    for (const named of install.match(/komando_[a-z0-9_]+\.(zip|tar\.gz)/g) || []) {
      assert.ok(RELEASE_ASSETS.includes(named), `${lang}: ${named} is not in release ${CLI.tag}`);
    }
    assert.match(install, /WSL/, `${lang}: WSL is no longer named as the other way`);
    assert.doesNotMatch(install, /runs through WSL|berjalan lewat WSL/, `${lang}: the install text says Windows needs WSL`);
  }
});

// The owner, 2026-12-22: the product is shown as it will ship, and a part not built yet keeps its place with Meridian's
// "Coming soon" mark. The apps, sync, phone approval, teams and the assistant are not released.
test('while the apps are not released, every app and paid part on the home page carries the soon badge', () => {
  assert.equal(CONFIG.macApp.released, false, 'the Mac app is released: drop its soon badge and test the sentence against the release');
  for (const [lang, c] of Object.entries(PAGES)) {
    const product = section(renderHome(c), 'product');
    // one badge per coming part, and one on the key under the suite drawing (its dashed parts)
    assert.equal((product.match(/ef-badge--soon/g) ?? []).length, c.suite.items.length + 1, `${lang}: a coming part has no soon badge`);
    assert.doesNotMatch(text(renderHome(c)), /in testing|sedang diuji|no date|belum ada tanggal/i, `${lang}: the page hedges about the product's state`);
  }
});
