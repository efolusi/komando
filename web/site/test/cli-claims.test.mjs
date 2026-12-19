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

const CLI = { tag: 'v0.32.0', commit: 'a1e9c5140686d47f700e64dd9c7c682fe63cb21f' };

// docs/features/safety.md:36: read-only by default covers three commands, not every target.
const READ_ONLY_BY_DEFAULT = ['database KIND query', 'cache redis raw', 'cluster kubernetes raw'];
// docs/features/safety.md:62-64: a protected target asks before every command komando does not know only reads.
const PROTECTED_ASKS = 'A server that matters is marked protected. There komando asks before every command it does not know only reads';

// The assets of release v0.32.0 (gh release view v0.32.0 -R sgnd/komando --json assets).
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
    assert.match(text(section(renderHome(c), 'safety')), w.protect, `${lang}: the safety section does not name protected targets`);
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

test('while the apps are not released, the agent paragraph says it is in the apps, in testing', () => {
  assert.equal(CONFIG.macApp.released, false, 'the Mac app is released: drop the label and test the sentence against the release');
  const label = { en: /^In the Mac and iPhone apps, in testing:/, id: /^Di aplikasi Mac dan iPhone, yang sedang diuji:/ };
  for (const [lang, c] of Object.entries(PAGES)) {
    assert.match(c.agent.lede, label[lang], `${lang}: the agent paragraph tells the unreleased apps as present fact`);
    assert.ok(text(section(renderHome(c), 'agent')).includes(c.agent.lede.split(':')[0]), `${lang}: the label is not on the page`);
  }
});
