// What web/site/build.mjs renders: the home page and the shell the guide and the docs read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { renderHome, renderShell } from '../build.mjs';
import { ICONS_V } from '../parts.mjs';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

const MERIDIAN = dirname(createRequire(import.meta.url).resolve('@efolusi/meridian/package.json'));
const HERE = dirname(fileURLToPath(import.meta.url));
const INIT = 'assets/meridian/browser/theme-init.js';
const home = renderHome();
const shell = renderShell();

test('the theme init script is Meridian\'s file, loaded from the head before any stylesheet', () => {
  const head = home.slice(0, home.indexOf('</head>'));
  const script = head.indexOf(`<script src="${INIT}"></script>`);
  assert.ok(script > 0, 'theme-init.js missing from <head>');
  assert.ok(script < head.indexOf('<link rel="stylesheet"'), 'the init script must run before the first stylesheet');
});

test('no page carries an inline script: the CSP needs no hash', () => {
  for (const page of [home, renderHome(id), shell.head, shell.footer]) assert.doesNotMatch(page, /<script(?![^>]*\ssrc=)[^>]*>/);
});

test('the copied theme-init.js and marketing.js are the package files, byte for byte', () => {
  for (const name of ['theme-init.js', 'theme.js', 'marketing.js']) {
    const served = readFileSync(join(HERE, '..', 'assets', 'meridian', 'browser', name), 'utf8');
    assert.equal(served, readFileSync(join(MERIDIAN, 'browser', name), 'utf8'), `${name} differs from @efolusi/meridian`);
  }
});

test('Meridian\'s marketing.js runs before site.js, as modules', () => {
  const marketing = home.indexOf('<script type="module" src="assets/meridian/browser/marketing.js"></script>');
  assert.ok(marketing > 0 && marketing < home.indexOf('<script type="module" src="assets/site.js"></script>'));
});

test('the theme button is the plain markup marketing.js wires: two icons, no data-ef-react', () => {
  const button = /<button[^>]*data-slot="theme-toggle"[^>]*>.*?<\/button>/s.exec(shell.header)[0];
  assert.doesNotMatch(shell.header, /data-ef-react/);
  assert.deepEqual([...button.matchAll(/data-theme-icon="([a-z]+)"/g)].map((m) => m[1]).sort(), ['dark', 'light']);
  assert.match(button, /data-theme-shown="light"/);
  // both names in the markup, each beside its icon, and no aria-label (the CSS picks the visible pair)
  assert.doesNotMatch(button, /aria-label=/);
  assert.match(button, /<span class="sr-only">Switch to light theme<\/span><\/span><span data-theme-icon="dark">.*?<span class="sr-only">Switch to dark theme<\/span>/s);
});

test('nothing loads from another origin', () => {
  for (const page of [home, shell.head, shell.header, shell.footer]) {
    assert.doesNotMatch(page, /<(?:script|link)[^>]+(?:src|href)="(?:https?:)?\/\/(?!komando\.efolusi\.com)/);
  }
});

test('the page uses Meridian, not the old kit', () => {
  assert.match(home, /assets\/meridian\/styles\.css/);
  assert.doesNotMatch(home, /system\.(?:css|js)|assets\/(?:moments|diagrams|backgrounds|layout|ui|motion)\//);
});

test('every in-page link has its target', () => {
  const ids = new Set([...home.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of home.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), `#${id} has no target`);
});

test('ids are unique', () => {
  const ids = [...home.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('no em dash in the copy', () => {
  assert.ok(!home.includes('—') && !shell.header.includes('—') && !shell.footer.includes('—'));
});

test('one h1, a main landmark and the skip link target', () => {
  assert.equal(home.match(/<h1[\s>]/g).length, 1);
  assert.match(home, /<main id="top"/);
  assert.match(home, /<a class="skip" href="#top">/);
});

test('the release is still written in by set_release.py', () => {
  // the hero's "Production ready: CLI vX.Y.Z"; the install line is the README's /main/ line, so it names no tag
  assert.equal((home.match(/<span data-release>v\d+\.\d+\.\d+<\/span>/g) || []).length, 1);
  assert.match(home, /raw\.githubusercontent\.com\/sgnd\/komando\/main\/install\.sh/);
});

test('the shell partials carry the root and the current-page markers the builders replace', () => {
  assert.match(shell.head, /href="\{\{root\}\}assets\/meridian\/styles\.css"/);
  assert.doesNotMatch(shell.header, /data-nav="guide"/, 'the guide is gone: the docs hold the apps pages');
  assert.match(shell.header, /data-nav="docs"/);
  assert.match(shell.footer, /src="\{\{root\}\}assets\/site\.js"/);
  assert.match(shell.head, /<script src="\{\{root\}\}assets\/meridian\/browser\/theme-init\.js"><\/script>/);
});

const idHome = renderHome(id);
const idShell = renderShell(id);
const sectionIds = (html) => [...html.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);

test('the Indonesian home page is lang id, its own canonical, with hreflang en, id and x-default', () => {
  assert.match(idHome, /^<!doctype html>\n<html lang="id" data-shape="pill">/);
  assert.match(idHome, /<link rel="canonical" href="https:\/\/komando\.efolusi\.com\/id\/">/);
  assert.match(idHome, /<link rel="alternate" hreflang="en" href="https:\/\/komando\.efolusi\.com\/">/);
  assert.match(idHome, /<link rel="alternate" hreflang="id" href="https:\/\/komando\.efolusi\.com\/id\/">/);
  assert.match(idHome, /<link rel="alternate" hreflang="x-default" href="https:\/\/komando\.efolusi\.com\/">/);
  assert.match(home, /<link rel="alternate" hreflang="id" href="https:\/\/komando\.efolusi\.com\/id\/">/);
});

test('both home pages have the same sections, the same ids and the same release', () => {
  assert.deepEqual(sectionIds(idHome), sectionIds(home));
  const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(ids(idHome), ids(home));
  assert.equal(id.release, en.release);
  assert.equal((idHome.match(/data-release/g) || []).length, (home.match(/data-release/g) || []).length);
  assert.doesNotMatch(idHome, /\{release\}|\{\{/);
});

test('the Indonesian page keeps its root: assets and links resolve from /id/', () => {
  assert.match(idHome, /href="\.\.\/assets\/meridian\/styles\.css"/);
  assert.match(idHome, /href="\.\.\/id\/download\/"/);
  assert.match(idHome, /<script type="module" src="\.\.\/assets\/site\.js">/);
  assert.match(idHome, /href="\.\.\/id\/docs\/"/);
  assert.doesNotMatch(idHome, /\/guide\//);
});

test('the header carries the language link, named in the language it goes to; the footer names no language', () => {
  assert.match(home, /<a class="head-lang hide-s" href="id\/" hreflang="id" lang="id" aria-label="Bahasa Indonesia \(ID\)" data-tip="Bahasa Indonesia"><svg[^>]*>.*?<\/svg><span>ID<\/span><\/a>/s);
  assert.match(idHome, /<a class="head-lang hide-s" href="\.\.\/" hreflang="en" lang="en" aria-label="English \(EN\)" data-tip="English"><svg[^>]*>.*?<\/svg><span>EN<\/span><\/a>/s);
  for (const page of [home, idHome]) assert.match(page, /<a class="head-gh hide-s" href="https:\/\/github\.com\/sgnd\/komando" aria-label="GitHub" data-tip="GitHub"><svg/);
  for (const page of [home, idHome]) {
    const footer = page.slice(page.indexOf('<footer'), page.indexOf('</footer>'));
    assert.doesNotMatch(footer, /hreflang|>(?:Bahasa Indonesia|English)<|data-slot="theme-toggle"/, 'the footer has no language switch and no theme button');
  }
  assert.doesNotMatch(home + idHome, / hrefLang=/);
});

test('the shell leaves the switch and the root for the docs builders', () => {
  for (const s of [shell, idShell]) {
    assert.match(s.header, /class="head-lang hide-s" href="\{\{switch\}\}"/);
    assert.doesNotMatch(s.footer, /\{\{switch\}\}/);
  }
  assert.match(idShell.header, /href="\{\{root\}\}id\/docs\/" data-nav="docs"/);
  assert.match(idShell.header, /href="\{\{root\}\}id\/" data-nav="product"/);
  assert.match(idShell.header, /href="\{\{root\}\}id\/download\/"><svg[^>]*>.*?<\/svg>Unduh<\/a>/s);
  assert.match(idShell.header, /<a class="skip" href="#top">Lewati ke konten<\/a>/);
});

// komando's own window on the hero's stage speaks the command line's own words (internal/cli/approval_words_id.go).
test('the window on the stage carries komando\'s own words in each language', () => {
  for (const w of ['komando needs your OK', 'Run a command on web1', 'Asked by Claude Code', 'Status: Protected', '>Deny<', 'Allow once']) assert.ok(home.includes(w), w);
  for (const w of ['komando minta persetujuan Anda', 'Jalankan perintah di web1', 'Diminta oleh Claude Code', 'Status: Dilindungi', '>Tolak<', 'Izinkan sekali']) assert.ok(idHome.includes(w), w);
});

test('no em dash in the Indonesian copy', () => {
  assert.ok(!idHome.includes('—') && !idShell.header.includes('—') && !idShell.footer.includes('—'));
});

// The product mark is the one on efolusi.com (three chevrons, brand/komando.svg), never the K-caret, in the copper
// forms of efolusi/efolusi brand/logos/ (2c55a3e): with its box in the header and the tab, without it in the footer.
const brandFile = (name) => readFileSync(join(HERE, '..', 'brand', name), 'utf8');
const MARK = brandFile('komando.svg');
const MARK_PATH = MARK.match(/ d="([^"]+)"/)[1];
const css = readFileSync(join(HERE, '..', 'assets', 'site.css'), 'utf8');
// komando's colours in the logo files (efolusi/efolusi brand/logos/README.md, "Forms and colours")
const COPPER = { light: '#A8623A', dark: '#E7B496', box: '#CD8F69', ink: '#1E1A14' };

test('the brand files keep the shape of the mark and carry the approved copper', () => {
  assert.match(MARK, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 64 64">/);
  for (const [name, fill] of [['komando-light.svg', COPPER.light], ['komando-dark.svg', COPPER.dark]]) {
    const f = brandFile(name);
    assert.equal(f.match(/ d="([^"]+)"/)[1], MARK_PATH, `${name}: not the shape of the mark`);
    assert.match(f, new RegExp(`<path fill="${fill}" d=`), `${name}: not ${fill}`);
  }
  for (const name of ['komando-box-light.svg', 'komando-box-dark.svg']) {
    const fills = [...brandFile(name).matchAll(/<path fill="(#[0-9A-F]{6})"/g)].map((m) => m[1]);
    assert.deepEqual(fills, [COPPER.box, COPPER.ink], `${name}: box and ink`);
  }
});

test('the header carries the mark with its box, the footer the copper mark without it, on every page', () => {
  const box = brandFile('komando-box-light.svg');
  const paths = [...box.matchAll(/<path fill="[^"]+" d="[^"]+"\/>/g)].map((m) => m[0]).join('');
  for (const page of [home, renderHome(id), shell.header]) {
    const head = page.slice(page.indexOf('<header'), page.indexOf('</header>'));
    assert.ok(head.includes(`<span class="mark"><svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">${paths}</svg></span>Komando`), 'the header has no boxed mark');
    assert.doesNotMatch(head, /currentColor" d="M9\.48/, 'the header still has the mark without its box');
  }
  for (const page of [home, renderHome(id), shell.footer]) {
    const foot = page.slice(page.indexOf('<footer'));
    assert.ok(foot.includes(`<span class="mark mark-plain"><svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="${MARK_PATH}"/></svg></span>Komando`), 'the footer has no plain mark');
  }
  // the plain mark's copper is the brand file's, in each theme; the old cocoa square is gone
  const val = (block) => block.match(/--mark-plain:(#[0-9a-f]{6})/)[1].toUpperCase();
  assert.equal(val(css.slice(css.indexOf(':root{'))), COPPER.light);
  assert.equal(val(css.slice(css.indexOf('@media (prefers-color-scheme:dark){:root:not('))), COPPER.dark);
  assert.equal(val(css.slice(css.indexOf(':root[data-theme="dark"]{'))), COPPER.dark);
  assert.match(css, /\.logo \.mark-plain\{color:var\(--mark-plain\)\}/);
  assert.doesNotMatch(css, /--brand-ink/);
  assert.doesNotMatch(home, /1659ff|6090ff/i, 'the K-caret blue is on the page');
});

// the favicon set of efolusi/efolusi 2c55a3e brand/logos/favicons/komando/, byte for byte (sha256 read there)
const ICONS = {
  'favicon.ico': '1cc66fe4600e6851a6203ddb43a777de350aba35fcb513c4fba23bda3a87452c',
  'icon.svg': 'abe198450e7c045597fcc7f377dd84f3451e797834b8d282a983120a05c18b13',
  'apple-touch-icon.png': 'a7d395020a8934a97884657c44f1a62861c99610d132338ff04f391625a157e0',
  'icon-192.png': '172c25f8b89275f79afd573f7683a55562df3dba911f6d9bb020eb0e9ed31a52',
  'icon-512.png': 'c3b2c86e425251c45293a1f4450c873b470260e9764c7aa1d54607cd8cbafb12',
  'icon-maskable-512.png': '31dfd28e678e82492c12cd26c1623f008f798fd6c4a8b3c3471989baf163eca2',
};

test('the tab icons are the favicon set of the logo files, linked from every page with their version', () => {
  for (const [name, sum] of Object.entries(ICONS)) {
    assert.equal(createHash('sha256').update(readFileSync(join(HERE, '..', name))).digest('hex'), sum, `${name} is not the brand file`);
  }
  assert.ok(!existsSync(join(HERE, '..', 'favicon.svg')), 'the old cocoa favicon.svg is still there');
  const manifest = JSON.parse(readFileSync(join(HERE, '..', 'manifest.webmanifest'), 'utf8'));
  assert.deepEqual(manifest.icons.map((i) => [i.src.split('?')[0], i.sizes, i.purpose]),
    [['/icon-192.png', '192x192', 'any'], ['/icon-512.png', '512x512', 'any'], ['/icon-maskable-512.png', '512x512', 'maskable']]);
  // the one version, in the pages (ICONS_V) and in the manifest alike
  assert.match(ICONS_V, /^\d{4}-\d{2}-\d{2}$/);
  for (const i of manifest.icons) assert.ok(i.src.endsWith(`?v=${ICONS_V}`), i.src);
  const links = (root) => [
    `<link rel="icon" href="${root}favicon.ico?v=${ICONS_V}" sizes="32x32">`,
    `<link rel="icon" href="${root}icon.svg?v=${ICONS_V}" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=${ICONS_V}">`,
    `<link rel="manifest" href="${root}manifest.webmanifest">`,
  ].join('\n');
  assert.ok(home.includes(links('')), 'the home page');
  assert.ok(renderHome(id).includes(links('../')), 'the Indonesian home page');
  assert.ok(shell.head.includes(links('{{root}}')), 'the shell the docs read');
  for (const page of ['404.html', 'id/404.html']) {
    const nf = readFileSync(join(HERE, '..', page), 'utf8');
    assert.ok(nf.includes(links('/')), `${page}: icon links`);
    assert.ok(nf.includes(`<img class="ef-notfound__mark" src="/icon.svg?v=${ICONS_V}"`), `${page}: its mark`);
  }
  for (const page of [home, shell.head]) assert.doesNotMatch(page, /favicon\.svg/);
});

// The drawings of round 4 (art/) take the colours of the approved design: Meridian's tokens and the site's own few
// (--illo-shade, --copper-fill, --copper-edge, --ok), so they change with the theme. Each says what it shows in one
// sentence, or is hidden where the words beside it say it all.
test('the drawings use tokens only, and each says what it shows in one sentence', () => {
  const ART = join(HERE, '..', 'art');
  for (const name of readdirSync(ART)) {
    const svg = readFileSync(join(ART, name), 'utf8');
    assert.doesNotMatch(svg, /#[0-9a-f]{3,6}\b|rgb\(/i, `${name} holds a colour that is not a token`);
    assert.match(svg, /stroke="var\(--text-primary\)"/, `${name} does not draw with the text ink`);
  }
  for (const page of [home, idHome]) {
    const drawings = page.match(/<svg[^>]*viewBox="-[^"]*"[^>]*>/g) ?? [];
    assert.ok(drawings.length >= 5, 'the home page has its drawings');
    for (const svg of drawings) {
      const label = svg.match(/role="img" aria-label="([^"]+)"/)?.[1] ?? '';
      assert.ok(label.length > 60 && /[.]$/.test(label), `a drawing has no sentence of its own: "${label}"`);
      assert.doesNotMatch(label, /isometric|drawing|illustration|gambar/i, 'the name says what the drawing shows, not that it is a drawing');
    }
    assert.match(page, /<div class="world flow"><svg class="art" role="img" aria-label="[^"]{60,}"/, 'the hero stage carries its sentence');
  }
});

// Light and dark only; the vendored copy is Meridian v2.18.0.
test('the theme switch has two choices in both languages, and the vendored copy is 2.18.0', () => {
  for (const page of [home, renderHome(id), shell.header]) {
    assert.doesNotMatch(page, /data-preference|data-theme-icon="system"|system theme|tema sistem/i, 'a system theme option is still on the page');
    assert.match(page, /data-theme-shown="(light|dark)"/);
  }
  assert.equal(readFileSync(join(HERE, '..', 'assets', 'meridian', 'VERSION.txt'), 'utf8').trim(), '@efolusi/meridian 2.18.0');
});

// The social card (share.jpg) is drawn from brand/share-card.html, shows the product mark and no version number.
function jpegSize(file) {
  const b = readFileSync(file);
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error('no size in the jpeg');
}

test('the social card is 1200 by 630 and its source shows the Komando mark with its box and no version', () => {
  assert.deepEqual(jpegSize(join(HERE, '..', 'share.jpg')), [1200, 630]);
  const card = readFileSync(join(HERE, '..', 'brand', 'share-card.html'), 'utf8');
  const box = [...brandFile('komando-box-light.svg').matchAll(/<path fill="[^"]+" d="[^"]+"\/>/g)].map((m) => m[0]).join('');
  assert.ok(card.includes(`<svg viewBox="0 0 64 64" aria-hidden="true">${box}</svg>`), 'the card does not draw the mark with its box');
  assert.doesNotMatch(card, /\bv?\d+\.\d+\.\d+\b/, 'the card names a version number');
  assert.doesNotMatch(card, /1659ff/i, 'the K-caret blue is on the card');
});

// Meridian 2.1.0 sets one gap between a label and its icon.
test('the vendored CSS carries the label and icon gap tokens', () => {
  const css = ['tokens/base.css', 'components.css', 'styles.css'].map((f) => {
    try { return readFileSync(join(HERE, '..', 'assets', 'meridian', f), 'utf8'); } catch { return ''; }
  }).join('\n');
  assert.match(css, /--gap-label-icon:\s*var\(--space-2\)/);
  assert.match(css, /--gap-label-icon-sm:\s*var\(--space-1\)/);
});

// The footer's year is computed; the site under efolusi names the company as its holder (the holder decision of
// 2026-12-20, no dot after PT), then the command line's licence, as the approved design's line does; efolusi.com's legal
// links wait for the draft pages.
test('the footer reads © <year> PT Efolusi Dunia Teknologi and the licence, with the year from the build', () => {
  const year = new Date().getFullYear();
  assert.ok(renderShell(en).footer.includes(`© ${year} PT Efolusi Dunia Teknologi. The command line is free software under AGPL-3.0.`));
  assert.ok(renderShell(id).footer.includes(`© ${year} PT Efolusi Dunia Teknologi. Command line Komando adalah perangkat lunak bebas dengan lisensi AGPL-3.0.`));
  for (const c of [en, id]) assert.doesNotMatch(c.shell.footer.rights, /PT\./, 'no dot after PT');
  for (const c of [en, id]) assert.doesNotMatch(c.shell.footer.rights, /\b20\d\d\b/, 'the year is not typed in the copy');
});

test('Platform terms, Privacy notice and Status appear in the footer only when the draft pages are on', () => {
  const words = { en: ['Platform terms', 'Privacy notice', 'Status'], id: ['Ketentuan platform', 'Pemberitahuan privasi', 'Status'] };
  for (const [lang, c] of [['en', en], ['id', id]]) {
    const off = renderShell(c, false).footer;
    const on = renderShell(c, true).footer;
    for (const w of words[lang]) {
      assert.ok(!off.includes(`>${w}</a>`), `${lang}: ${w} shown while the drafts are off`);
      assert.ok(on.includes(`>${w}</a>`), `${lang}: ${w} missing once the drafts are on`);
    }
  }
  assert.ok(renderShell(en, true).footer.includes('href="https://efolusi.com/en/terms"'));
  assert.ok(renderShell(id, true).footer.includes('href="https://efolusi.com/id/privacy"'));
});

// The buttons of the approved design: btn-m in the header (44 px there, the header standard), 48 px in the hero, both hero actions one size; every
// Copy button carries the whole command it copies.
test('buttons take the design sizes: header btn-m, both hero actions 48 px, Copy buttons carry their command', () => {
  assert.match(shell.header, /class="btn btn-m btn-primary head-dl hide-s"/);
  const hero = /<section[^>]*id="hero"[\s\S]*?<\/section>/.exec(home)[0];
  const actions = /<div class="actions">(.*?)<\/div>/s.exec(hero)[1];
  assert.deepEqual([...actions.matchAll(/class="(btn [^"]+)"/g)].map((m) => m[1]), ['btn btn-primary', 'btn btn-secondary']);
  const copies = home.match(/<button[^>]*data-copy-text="[^"]*"[^>]*>/g);
  assert.ok(copies.length >= 3);
  for (const b of copies) assert.match(b, /data-copy-text="curl --proto &#39;=https&#39;|data-copy-text="curl --proto '=https'|data-copy-text="komando /);
});
