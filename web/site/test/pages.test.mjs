// The committed pages of all three builders (build.mjs, docs/build_apps.py, scripts/docsgen), English and Indonesian:
// language, canonical, hreflang, the language switch and the same anchors in both languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://komando.efolusi.com/';
const SKIP = new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (name === 'index.html') out.push(path);
  }
  return out;
}

const pages = walk(SITE).map((path) => {
  const rel = relative(SITE, path);
  const html = readFileSync(path, 'utf8');
  return { rel, path, html, id: rel.startsWith('id/'), english: rel.replace(/^id\//, '') };
});
const url = (rel) => ORIGIN + rel.replace(/index\.html$/, '');
const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]));
const switches = (html, hreflang) => [...html.matchAll(new RegExp(`<a [^>]*hreflang="${hreflang}"[^>]*>`, 'g'))].map((m) => /href="([^"]*)"/.exec(m[0])[1]);
const exists = (page, href) => {
  const dest = resolve(dirname(page.path), href.split('#')[0]);
  return existsSync(dest.endsWith('.html') ? dest : join(dest, 'index.html'));
};
const headingIds = (html) => [...html.matchAll(/<h[234] id="([^"]+)"/g)].map((m) => m[1]);

const GROUPS = ['cli', 'desktop', 'tablet', 'mobile', 'shared'];
const PLATFORMS = ['cli', 'desktop', 'tablet', 'mobile'];

test('every docs source with an Indonesian twin has an Indonesian page, and so has the home page', () => {
  const rels = new Set(pages.map((p) => p.rel));
  assert.ok(rels.has('id/index.html'));
  assert.ok(rels.has('id/docs/index.html'), 'id/docs/index.html is missing');
  for (const group of GROUPS) {
    const src = join(SITE, 'docs', 'src', group);
    if (!existsSync(src)) continue;
    for (const f of readdirSync(src).filter((n) => n.endsWith('.id.md'))) {
      const slug = f.replace('.id.md', '');
      const page = slug === 'index' ? `id/docs/${group}/index.html` : `id/docs/${group}/${slug}/index.html`;
      assert.ok(rels.has(page), `docs/src/${group}/${f} has no page ${page}`);
    }
  }
  assert.ok(rels.has('id/docs/desktop/coming/index.html'));
  assert.ok(rels.has('id/docs/mobile/coming/index.html'));
});

test('both languages have exactly the same docs pages', () => {
  const en = pages.filter((p) => !p.id && p.rel.startsWith('docs/')).map((p) => p.rel).sort();
  const id = pages.filter((p) => p.id && p.rel.startsWith('id/docs/')).map((p) => p.english).sort();
  assert.deepEqual(id, en);
  assert.ok(en.length >= 60, `only ${en.length} docs pages`);
});

test('the docs addresses name a platform class or Shared as their group, never a vendor or a device', () => {
  for (const p of pages.filter((x) => x.english.startsWith('docs/'))) {
    const parts = p.english.split('/');
    assert.ok(parts.length === 2 || GROUPS.includes(parts[1]), `${p.rel}: ${parts[1]} is not a platform class`);
  }
});

test('every docs page has the platform switch in the order CLI, Desktop, Tablet, Mobile and the same Shared by all list', () => {
  const sharedOf = (p) => {
    const m = /<p class="g-label g-side__group">[^<]*(?:Shared by all|Dipakai semua platform)<\/p><ul>(.*?)<\/ul>/s.exec(p.html);
    return m ? [...m[1].matchAll(/<a href="([^"]+)"/g)].map((x) => relative(join(SITE, p.id ? 'id' : '', 'docs', 'shared'), resolve(dirname(p.path), x[1]))) : null;
  };
  const docs = pages.filter((p) => p.english.startsWith('docs/'));
  const first = sharedOf(docs.find((p) => p.rel === 'docs/index.html'));
  assert.equal(first.length, 8, 'the Shared by all list has 8 pages');
  for (const p of docs) {
    const sw = /<ul class="g-switch">(.*?)<\/ul>/s.exec(p.html);
    assert.ok(sw, `${p.rel}: no platform switch`);
    const hrefs = [...sw[1].matchAll(/<a href="([^"]+)"/g)].map((m) => resolve(dirname(p.path), m[1]));
    assert.deepEqual(hrefs, PLATFORMS.map((g) => join(SITE, p.id ? 'id' : '', 'docs', g)), `${p.rel}: the switch`);
    assert.deepEqual(sharedOf(p), first, `${p.rel}: the Shared by all list differs`);
  }
});

test('an Indonesian page is lang id and an English page is lang en', () => {
  for (const p of pages) assert.match(p.html, new RegExp(`^<!doctype html>\\n<html lang="${p.id ? 'id' : 'en'}" data-shape="pill">`), p.rel);
});

test('every page names its own address as canonical', () => {
  for (const p of pages) assert.match(p.html, new RegExp(`<link rel="canonical" href="${url(p.rel)}">`), p.rel);
});

test('hreflang: en, x-default on the English page, and id when the page has a twin', () => {
  for (const p of pages) {
    const alt = alternates(p.html);
    const en = url(p.english);
    const hasTwin = p.id || existsSync(join(SITE, 'id', p.english));
    assert.equal(alt.en, en, `${p.rel} en`);
    assert.equal(alt['x-default'], en, `${p.rel} x-default`);
    if (hasTwin) assert.equal(alt.id, url(`id/${p.english}`), `${p.rel} id`);
    else assert.equal(alt.id, undefined, `${p.rel} must not name a twin it does not have`);
  }
});

test('the header and the footer each carry a language switch that goes somewhere', () => {
  for (const p of pages) {
    const to = p.id ? 'en' : 'id';
    const header = p.html.slice(p.html.indexOf('<header'), p.html.indexOf('</header>'));
    const footer = p.html.slice(p.html.indexOf('<footer'), p.html.indexOf('</footer>'));
    for (const [name, part] of [['header', header], ['footer', footer]]) {
      const links = switches(part, to);
      assert.ok(links.length >= 1, `${p.rel}: no ${to} switch in the ${name}`);
      for (const href of links) assert.ok(exists(p, href), `${p.rel}: the ${name} switch ${href} goes nowhere`);
    }
    const target = switches(footer, to)[0];
    if (p.id) assert.equal(resolve(dirname(p.path), target.split('#')[0]).replace(/\/$/, ''), resolve(SITE, dirname(p.english)).replace(/\/$/, ''), `${p.rel}: switch goes to its English page`);
    else if (existsSync(join(SITE, 'id', p.english))) assert.equal(resolve(dirname(p.path), target.split('#')[0]).replace(/\/$/, ''), resolve(SITE, 'id', dirname(p.english)).replace(/\/$/, ''), `${p.rel}: switch goes to its twin`);
  }
});

test('an Indonesian page keeps the anchors of its English page', () => {
  for (const p of pages.filter((x) => x.id)) {
    const en = pages.find((x) => x.rel === p.english);
    assert.ok(en, `${p.rel} has no English page`);
    assert.deepEqual(headingIds(p.html), headingIds(en.html), p.rel);
  }
});

test('one h1, unique ids, no en or em dash', () => {
  for (const p of pages) {
    assert.equal(p.html.match(/<h1[\s>]/g).length, 1, `${p.rel} h1`);
    const ids = [...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `${p.rel} ids`);
    assert.ok(!/[–—]/.test(p.html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')), `${p.rel} has an en or em dash`);
  }
});

test('an Indonesian page says nothing English about itself in its head', () => {
  for (const p of pages.filter((x) => x.id)) {
    const title = /<title>([^<]*)<\/title>/.exec(p.html)[1];
    assert.ok(!/ · Docs · Komando/.test(title), `${p.rel}: title ${title}`);
  }
});

// W45: one title pattern. Home is "Komando · <tagline>"; every other page is "<Page> · Komando", with the section
// ("Docs") before the product, and the platform before that, when the page is a docs page.
test('every page title follows the Page · Komando pattern', () => {
  for (const p of pages) {
    const title = /<title>([^<]*)<\/title>/.exec(p.html)[1];
    const home = p.rel === 'index.html' || p.rel === 'id/index.html';
    assert.ok(home ? title.startsWith('Komando · ') : title.endsWith(' · Komando'), `${p.rel}: title ${title}`);
  }
});

const hasInlineScript = (html) => /<script(?![^>]*\ssrc=)[^>]*>/.test(html);

test('no page carries an inline script, so the CSP needs no hash, and the theme script is Meridian\'s file', () => {
  for (const p of pages) {
    assert.ok(!hasInlineScript(p.html), `${p.rel} has an inline script`);
    const root = '../'.repeat(p.rel.split('/').length - 1);
    assert.ok(p.html.includes(`<script src="${root}assets/meridian/browser/theme-init.js"></script>`), `${p.rel} does not load theme-init.js`);
    assert.ok(p.html.includes(`<script type="module" src="${root}assets/meridian/browser/marketing.js"></script>`), `${p.rel} does not load marketing.js`);
  }
});

// A style attribute needs 'unsafe-inline' in the CSP's style-src. The drawn app screens take their colours from classes in assets/site.css.
const STYLE_ATTR = /<[a-z][^>]*\sstyle\s*=/i;

test('no built page carries a style attribute', () => {
  assert.ok(pages.length > 0, 'no built pages found');
  for (const p of pages) {
    const hit = STYLE_ATTR.exec(p.html);
    assert.ok(!hit, `${p.rel} has a style attribute: ${hit?.[0].slice(0, 120)}`);
  }
});

test('no drawn screen source carries a style attribute', () => {
  const dir = join(SITE, 'content', 'screens');
  for (const f of readdirSync(dir)) {
    const hit = STYLE_ATTR.exec(readFileSync(join(dir, f), 'utf8'));
    assert.ok(!hit, `content/screens/${f} has a style attribute: ${hit?.[0].slice(0, 120)}`);
  }
});

test('nothing built or served removes data-theme or holds the old init script', () => {
  const served = [...pages.map((p) => [p.rel, p.html]),
    ...['assets/site.js', 'assets/meridian/browser/theme-init.js', 'assets/meridian/browser/theme.js', 'assets/meridian/browser/marketing.js']
      .map((f) => [f, readFileSync(join(SITE, f), 'utf8')])];
  for (const [name, text] of served) {
    assert.ok(!/removeAttribute\(\s*['"]data-theme['"]/.test(text), `${name} removes data-theme`);
    assert.ok(!text.includes("if(t==='dark')document.documentElement.setAttribute"), `${name} holds the init script of Meridian 1.26`);
  }
});

test('a missing data-theme is not treated as light anywhere in the site scripts and styles', () => {
  for (const f of ['assets/site.js', 'assets/site.css', 'docs/docs.css']) {
    const text = readFileSync(join(SITE, f), 'utf8');
    assert.ok(!/hasAttribute\(\s*['"]data-theme/.test(text) && !/:not\(\[data-theme/.test(text), `${f} reads a missing data-theme as light`);
  }
});

test('the CLI home lists the agent skill page in Safety and secrets, after Rotate, in both languages', () => {
  for (const rel of ['docs/cli/index.html', 'id/docs/cli/index.html']) {
    const html = pages.find((p) => p.rel === rel).html;
    const section = /<section class="g-group" id="(?:safety-and-secrets|keamanan-dan-rahasia)">(.*?)<\/section>/s.exec(html);
    assert.ok(section, `${rel} has no Safety and secrets group`);
    const slugs = [...section[1].matchAll(/<a class="g-card" href="([^"]+)\/">/g)].map((m) => m[1]);
    assert.deepEqual(slugs, ['rotate', 'agent-skill'], rel);
  }
});

test('the CLI home lead and Getting started link the agent skill page, because the pinned install page cannot', () => {
  for (const rel of ['docs/cli/index.html', 'id/docs/cli/index.html', 'docs/cli/getting-started/index.html', 'id/docs/cli/getting-started/index.html']) {
    const html = pages.find((p) => p.rel === rel).html;
    const link = rel.endsWith('getting-started/index.html') ? '../agent-skill/' : 'agent-skill/';
    assert.ok(html.includes(`<a href="${link}">`), `${rel} does not link the agent skill page`);
  }
  const install = pages.find((p) => p.rel === 'docs/shared/install/index.html').html;
  assert.ok(!/<div class="g-body">.*href="\.\.\/\.\.\/cli\/agent-skill\/".*<\/div><nav class="g-pager"/s.test(install), 'the install page text links agent-skill: its English source is pinned and must not change');
});

// Breadcrumbs: "Docs > Platform" on a platform's landing, "Docs > Platform > Page" on a page; the docs home and the home page have none.
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const crumbNavs = (html) => [...html.matchAll(/<nav class="g-crumbs"[^>]*>.*?<\/nav>/gs)].map((m) => m[0]);
const trailPages = pages.filter((p) => /^(id\/)?docs\//.test(p.rel) && p.rel !== 'docs/index.html' && p.rel !== 'id/docs/index.html');

test('every docs page has one breadcrumb nav, named in its language, with an ordered list', () => {
  assert.ok(trailPages.length > 100, `only ${trailPages.length} pages walked`);
  for (const p of trailPages) {
    const navs = crumbNavs(p.html);
    assert.equal(navs.length, 1, `${p.rel}: ${navs.length} breadcrumb navs`);
    assert.ok(navs[0].includes(`aria-label="${p.id ? 'Jejak navigasi' : 'Breadcrumb'}"`), `${p.rel}: label`);
    assert.match(navs[0], /^<nav [^>]*><ol>.*<\/ol><\/nav>$/s, `${p.rel}: not an ol in a nav`);
  }
});

test('the last breadcrumb item is the page itself, as text with aria-current, and the others are links', () => {
  for (const p of trailPages) {
    const items = [...crumbNavs(p.html)[0].matchAll(/<li( aria-current="page")?>(.*?)<\/li>/gs)];
    assert.ok(items.length >= 2, `${p.rel}: ${items.length} items`);
    items.forEach((m, i) => {
      const last = i === items.length - 1;
      assert.equal(Boolean(m[1]), last, `${p.rel}: aria-current on item ${i + 1} of ${items.length}`);
      assert.equal(/^<a href="[^"]+">[^<]+<\/a>$/.test(m[2]), !last, `${p.rel}: item ${i + 1} ${last ? 'must be text' : 'must be a link'}`);
    });
    const h1 = decode(/<h1[^>]*>(.*?)<\/h1>/s.exec(p.html)[1]);
    assert.equal(decode(items.at(-1)[2]), h1, `${p.rel}: the current item is not the page`);
  }
});

test('the trail is as deep as the page: a landing 2, a page 3, and the first item is the docs home', () => {
  for (const p of trailPages) {
    const hrefs = [...crumbNavs(p.html)[0].matchAll(/<li><a href="([^"]+)">/g)].map((m) => m[1]);
    const total = hrefs.length + 1;
    const parts = p.english.split('/');
    const landing = parts.length === 3;   // docs/<group>/index.html
    assert.equal(total, landing ? 2 : 3, `${p.rel}: ${total} items`);
    assert.ok(exists(p, hrefs[0]) && resolve(dirname(p.path), hrefs[0]) === join(SITE, p.id ? 'id/docs' : 'docs'), `${p.rel}: the first item is not the docs home`);
    if (!landing) {
      const [file, frag] = hrefs[1].split('#');
      if (parts[1] === 'shared') {
        const home = pages.find((x) => x.rel === (p.id ? 'id/docs/index.html' : 'docs/index.html'));
        assert.equal(resolve(dirname(p.path), file), dirname(home.path), `${p.rel}: Shared by all links the docs home`);
        assert.ok(home.html.includes(`<section class="g-group" id="${frag}">`), `${p.rel}: the anchor #${frag} is not on the docs home`);
      } else {
        assert.equal(resolve(dirname(p.path), file), join(SITE, p.id ? 'id' : '', 'docs', parts[1]), `${p.rel}: the second item is not the platform's landing`);
      }
    }
  }
});

test('the home pages and the docs home have no breadcrumb', () => {
  for (const rel of ['index.html', 'id/index.html', 'docs/index.html', 'id/docs/index.html']) {
    assert.equal(crumbNavs(pages.find((p) => p.rel === rel).html).length, 0, rel);
  }
});

// W46 and W68: the header switch is Meridian's LanguageSwitch: the other language is a link, the page's own is marked.
test('the header switch of every page is EN and ID, the other language a link named in its own language with the code in the name', () => {
  for (const p of pages) {
    const to = p.id ? 'en' : 'id';
    const own = p.id ? 'id' : 'en';
    const header = p.html.slice(p.html.indexOf('<header'), p.html.indexOf('</header>'));
    const links = [...header.matchAll(new RegExp(`<a class="ef-language-switch__item" [^>]*hreflang="${to}"[^>]*>([^<]*)</a>`, 'g'))];
    assert.ok(links.length >= 1, p.rel);
    for (const m of links) {
      assert.equal(m[1], to.toUpperCase(), `${p.rel}: header switch text`);
      assert.match(m[0], new RegExp(`aria-label="[^"]+ \\(${to.toUpperCase()}\\)"`), `${p.rel}: the visible code is not in the name`);
      assert.match(m[0], new RegExp(`lang="${to}"`), p.rel);
    }
    assert.ok(header.includes(`aria-current="true" lang="${own}"`), `${p.rel}: the page's own language is not marked`);
  }
});

// W58: the page list at the left is a touch target of at least 44 px on a coarse pointer.
test('the side list links are at least the touch size under a coarse pointer', () => {
  const css = readFileSync(join(SITE, 'docs', 'docs.css'), 'utf8');
  const block = /@media \(pointer: coarse\) \{([^}]*\{[^}]*\}[^}]*)\}/.exec(css);
  assert.ok(block, 'no @media (pointer: coarse) block in docs.css');
  assert.match(block[1], /\.g-side a\s*\{[^}]*min-height:\s*var\(--tap-min\)/);
});
