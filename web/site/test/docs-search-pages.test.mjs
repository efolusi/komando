// The docs search and the docs pages in the site's look: the site's own list under the search field, not the
// browser's, and the docs pages in the reading layout of the docs home.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docsPages } from '../build.mjs';
import { commandsOf, queryWords, rankPages } from '../assets/site.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(SITE, f), 'utf8');
const CSS = read('assets/site.css');
const DOCS_CSS = read('docs/docs.css');
const JS = read('assets/site.js');

for (const [lang, file] of [['en', 'docs/index.html'], ['id', 'id/docs/index.html']]) {
  test(`the ${lang} docs search is a combobox over a list of every docs page, no browser datalist`, () => {
    const page = read(file);
    assert.doesNotMatch(page, /<datalist|\slist="/);
    assert.match(page, /<input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="docs-results"/);
    assert.match(page, /<ul role="listbox" id="docs-results" aria-label="[^"]+">/);
    const rows = [...page.matchAll(/<li role="option" id="dp-(\d+)" aria-selected="false" data-href="([^"]+)" hidden>/g)];
    assert.equal(rows.length, docsPages(lang).length, 'one row per docs page');
    for (const [, , href] of rows) assert.ok(existsSync(join(resolve(SITE, dirname(file), href), 'index.html')), `${href} is a page`);
    // every row draws its group's icon from the one sprite
    for (const g of new Set([...page.matchAll(/<use href="#gi-([a-z]+)"\/>/g)].map((m) => m[1]))) assert.match(page, new RegExp(`<symbol id="gi-${g}" viewBox="0 0 24 24">`));
    // the open state before a word, the no-match state with what was typed and the way to the feature guide
    assert.match(page, /<p class="search-msg" data-search-hint>[\s\S]*?\d+ (pages|halaman)/);
    assert.match(page, /<span data-template="[^"]*\{q\}[^"]*"><\/span>/);
    assert.match(page, /<a class="search-guide" href="#guides" data-search-none hidden>/);
    assert.match(page, /<p class="sr-only" role="status" data-search-status><\/p>/);
    // a description is written once as text, never as an escaped entity
    assert.doesNotMatch(page, /&amp;#39;|&amp;quot;/);
  });
}

test('the search finds the pages that hold every word, the title first, a plural as its singular', () => {
  const pages = [
    { title: 'Databases', text: 'CLI Query, back up and restore databases.' },
    { title: 'Add a database, cache or anything else', text: 'Desktop Add a database and check it.' },
    { title: 'VPNs', text: 'CLI Reach servers that sit behind a VPN.' },
    { title: 'Backups', text: 'Shared by all Where komando keeps its data.' },
  ];
  assert.deepEqual(queryWords('Restore  a Databases'), ['restore', 'database']);
  assert.deepEqual(rankPages('database', pages), [0, 1]);
  assert.deepEqual(rankPages('restore databases', pages), [0]);
  assert.deepEqual(rankPages('vpn', pages), [2]);
  assert.deepEqual(rankPages('zzqx', pages), []);
  // no page holds both words: the pages that hold one of them
  assert.deepEqual(rankPages('vpn wireguard', pages), [2]);
  assert.deepEqual(rankPages('restore vpn', pages), [2, 0]);
  assert.deepEqual(rankPages('   ', pages), []);
});

test('the search list keeps the keyboard and the site\'s look', () => {
  for (const k of ["e.key === 'ArrowDown' || e.key === 'ArrowUp'", "e.key === 'Escape'", "input.setAttribute('aria-activedescendant'", "input.setAttribute('aria-expanded'", 'const MAX_ROWS = 8;']) assert.ok(JS.includes(k), k);
  // the list opens over the drawing that follows the field on a phone
  assert.match(CSS, /\.pg-docs \.ph-copy\{position:relative;z-index:2\}/);
  // typing never scrolls the page: the active row is kept in view inside the list only
  const search = JS.slice(JS.indexOf('function setupSearch'), JS.indexOf('function setupToc'));
  assert.doesNotMatch(search, /scrollIntoView/);
  assert.match(search, /pop\.scrollTop = r\.offsetTop;/);
  assert.match(CSS, /\.search-pop\{position:absolute;[^}]*overscroll-behavior:contain\}/);
  assert.match(CSS, /\.search-pop \[role="option"\]\[aria-selected="true"\]\{background:var\(--surface-sunken\)\}/);
  assert.match(CSS, /::-webkit-search-cancel-button[^{]*\{-webkit-appearance:none;appearance:none\}/);
});

test('the docs pages take the docs home\'s look: display title, label breadcrumb, dark code, cards, no stripe', () => {
  assert.match(DOCS_CSS, /\.g-article \.ef-page-title \{ margin: 0; font: 700 var\(--text-5xl\)\/1\.1 var\(--font-display\);/);
  assert.match(DOCS_CSS, /\.g-body h2 \{ font: 700 var\(--text-3xl\)\/1\.2 var\(--font-display\);/);
  assert.match(DOCS_CSS, /\.g-crumbs \{[^}]*font: 600 var\(--text-sm\)\/1\.4 var\(--font-sans\); color: var\(--text-muted\); \}/);
  assert.match(DOCS_CSS, /\.d-code \{ font: 13px\/1\.6 var\(--font-mono\);[^}]*background: var\(--surface-code\);/);
  assert.match(DOCS_CSS, /\.g-toc \{[^}]*border-radius: var\(--radius-lg\); background: var\(--surface-card\); box-shadow: var\(--shadow-sm\);/);
  assert.match(DOCS_CSS, /@media \(min-width: 1280px\) \{\n  \.g-article:has\(> \.g-toc\) \{ display: grid;/);
  assert.match(DOCS_CSS, /\.g-pn \{[^}]*box-shadow: var\(--shadow-sm\)/);
  assert.doesNotMatch(DOCS_CSS, /inset 2px 0 0/, 'no coloured stripe beside the current page');
  assert.doesNotMatch(DOCS_CSS, /\.d-table:focus-visible, \.d-code:focus-visible \{/, 'the scrolling boxes take Meridian\'s base ring');
  assert.match(DOCS_CSS, /\.g-side summary::-webkit-details-marker \{ display: none; \}/);
  assert.match(JS, /a\.setAttribute\('aria-current', 'location'\)/);
  // the mark follows a jump too: it is worked out on scroll, not when a heading crosses a line
  assert.match(JS, /win\.addEventListener\('scroll', \(\) => \{ if \(queued\) return;/);
  // the header folds before its links run past the screen
  assert.match(CSS, /@media \(max-width:999px\)\{\n  \.nav,\.head-actions \.hide-s\{display:none\}\n  \.menu-btn\{display:flex\}\n\}/);
  assert.match(CSS, /@media \(min-width:1000px\)\{\.mnav\{display:none\}\}/);
});

test('the docs page list is folded in the HTML and shown whole from 1024 px, so nothing moves after the first paint', () => {
  assert.match(DOCS_CSS, /@media \(min-width: 1024px\) \{\n  \.g-side__fold::details-content \{ content-visibility: visible; block-size: auto; \}/);
  assert.doesNotMatch(JS, /fold\.removeAttribute\('open'\)/);
  for (const p of docsPages('en').concat(docsPages('id'))) {
    const page = read(join(p.url, 'index.html'));
    if (page.includes('g-side__fold')) assert.match(page, /<details class="g-side__fold"><summary>/, p.url);
  }
});

test('every docs page loads the docs stylesheet after the site\'s and the site script', () => {
  for (const p of docsPages('en').concat(docsPages('id'))) {
    const page = read(join(p.url, 'index.html'));
    assert.match(page, /assets\/site\.css">\n<link rel="stylesheet" href="[./]*docs\/docs\.css">/, p.url);
    assert.match(page, /<script type="module" src="[./]*assets\/site\.js"><\/script>/, p.url);
    assert.match(page, /<nav class="g-crumbs"/, p.url);
  }
});

test('a chosen contents link stays marked until the reader scrolls on, and the Docs header link marks every docs page', () => {
  assert.match(JS, /for \(const type of \['wheel', 'touchmove'\]\) win\.addEventListener\(type, release, \{ passive: true \}\);/);
  for (const p of docsPages('en').concat(docsPages('id'))) {
    assert.match(read(join(p.url, 'index.html')), /<a href="[^"]*" data-nav="docs" aria-current="page">/, p.url);
  }
  // the shortcut hint is hidden on a touch screen
  assert.match(JS, /matchMedia\('\(hover: none\) and \(pointer: coarse\)'\)\.matches\) kbd\.hidden = true;/);
});

test('the docs say what the error codes page lists without "example" or "contoh"', () => {
  for (const f of ['docs/cli/error-codes/index.html', 'id/docs/cli/error-codes/index.html', 'docs/cli/output/index.html', 'id/docs/cli/output/index.html', 'docs/index.html', 'id/docs/index.html']) {
    assert.doesNotMatch(read(f), /example message|contoh pesan/i, f);
  }
});

test('Copy follows the block: prompt lines in a block with prompts, every command line of a shell block, nothing for output', () => {
  // the reader's cases: each is a whole shell block, so all of it is copied but its comments
  const bash = (t) => commandsOf(t, 'bash');
  assert.equal(bash("curl -fsSLO https://raw.githubusercontent.com/sgnd/komando/v0.33.1/install.sh\nless install.sh\nKOMANDO_VERSION=v0.33.1 sh install.sh"),
    "curl -fsSLO https://raw.githubusercontent.com/sgnd/komando/v0.33.1/install.sh\nless install.sh\nKOMANDO_VERSION=v0.33.1 sh install.sh");
  assert.equal(bash('pbpaste | komando host ssh import -'), 'pbpaste | komando host ssh import -');
  assert.equal(bash('pg_dump -Fc app | komando copy - prod-db:/backups/app.dump'), 'pg_dump -Fc app | komando copy - prod-db:/backups/app.dump');
  assert.equal(bash('# add your key to the agent\nssh-add ~/.ssh/id_ed25519'), 'ssh-add ~/.ssh/id_ed25519');
  assert.equal(bash('make lint security'), 'make lint security');
  assert.equal(bash('gh attestation verify komando_darwin_arm64.tar.gz --repo sgnd/komando'), 'gh attestation verify komando_darwin_arm64.tar.gz --repo sgnd/komando');
  assert.equal(bash('./komando doctor --dry-run'), './komando doctor --dry-run');
  assert.equal(bash('komando config set vpn_idle 0   # never close a VPN'), 'komando config set vpn_idle 0');
  assert.equal(commandsOf('Expand-Archive komando_windows_amd64.zip\n# then\n.\\komando.exe version', 'powershell'), 'Expand-Archive komando_windows_amd64.zip\n.\\komando.exe version');
  // prompts: only the prompt lines, without the prompt; the answer lines are output
  assert.equal(bash('$ komando test web1\nNAME  KIND  RESULT\nweb1  host  ok'), 'komando test web1');
  assert.equal(commandsOf('PS> komando version\nkomando v0.33.1', 'powershell'), 'komando version');
  // output blocks, and a block with no language, get no button
  assert.equal(commandsOf('added web1\n  address: 203.0.113.10', 'text'), '');
  assert.equal(commandsOf('{ "ok": true }', 'json'), '');
  assert.equal(commandsOf('komando version', ''), '');
});

test('every docs code block carries its language from its source', () => {
  for (const p of docsPages('en').concat(docsPages('id'))) {
    for (const m of read(join(p.url, 'index.html')).matchAll(/<pre class="d-code"([^>]*)>/g)) assert.match(m[1], /^( data-lang="[a-z0-9]+")? tabindex="0"/, p.url);
  }
  const install = read('docs/shared/install/index.html');
  assert.match(install, /<pre class="d-code" data-lang="bash" tabindex="0" role="region" aria-label="Code"><code>curl --proto [^<]*-fsSLO [^<]*\nless install\.sh\n/);
});

test('a comment that trailed a command is on its own line above it, in every docs code block', () => {
  const pages = docsPages('en').concat(docsPages('id')).map((p) => read(join(p.url, 'index.html')));
  for (const page of pages) {
    for (const m of page.matchAll(/<pre class="d-code"[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)) {
      for (const line of m[1].split('\n')) assert.doesNotMatch(line, /^\s*\S.*?\S\s{2,}#\s/, line);
    }
  }
  assert.match(JS, /function setupCodeBlocks\(doc, win\)/);
  assert.match(DOCS_CSS, /\.d-codebox\.is-wide:not\(\.at-end\)::after \{ content: ""; position: absolute;/);
});

test('the install page lists the newest release in On this page and folds the older ones under one entry', () => {
  for (const [f, label, word] of [['docs/shared/install/index.html', 'Older versions', 'Update to v'], ['id/docs/shared/install/index.html', 'Versi lama', 'Update ke v']]) {
    const toc = /<nav class="g-toc"[\s\S]*?<\/nav>/.exec(read(f))[0];
    const top = toc.replace(/<li class="g-toc__older">[\s\S]*?<\/details><\/li>/, '');
    assert.equal(top.split(word).length - 1, 1, `${f}: one release at the top`);
    const older = /<li class="g-toc__older"><details><summary>([^<]+)<\/summary><ul>([\s\S]*?)<\/ul><\/details><\/li>/.exec(toc);
    assert.equal(older[1], label);
    // every release heading of the page but the newest
    const releases = (read(f).match(new RegExp(`<h2 id="[^"]+">${word}`, 'g')) || []).length;
    assert.ok(releases > 20, `${f}: ${releases} release headings`);
    assert.equal(older[2].split(word).length - 1, releases - 1, `${f}: the older releases folded`);
    // every heading keeps its anchor
    for (const id of toc.matchAll(/href="#([^"]+)"/g)) assert.match(read(f), new RegExp(`id="${id[1]}"`));
  }
});
