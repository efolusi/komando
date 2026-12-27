// The header every product site shares (Meridian's header standard, form A, 2026-12-26): the skip link, the mark and the
// name, the four page links (Product, Pricing, Compare, Docs), then the language, the theme, GitHub as an icon alone and
// the filled Download, each with its accessible name and tooltip; on a phone a menu button ("Open menu" / "Close menu")
// opens a panel with the four links, Download full width, then language, theme and GitHub in one row. site.js opens and
// closes the panel and Escape closes it; every page and both docs builders take the same header from the shell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderShell } from '../build.mjs';
import * as id from '../content/home.id.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_JS = readFileSync(join(HERE, '..', 'assets', 'site.js'), 'utf8');
const headers = { en: renderShell().header, id: renderShell(id).header };

const barOf = (header) => header.slice(header.indexOf('<header'), header.indexOf('<div class="mnav"'));
const panelOf = (header) => header.slice(header.indexOf('<div class="mnav"'), header.indexOf('</header>'));

const NAV = {
  en: [['product', 'Product'], ['pricing', 'Pricing'], ['compare', 'Compare'], ['docs', 'Docs']],
  id: [['product', 'Produk'], ['pricing', 'Harga'], ['compare', 'Perbandingan'], ['docs', 'Dokumentasi']],
};
// the table of the standard: the language link's name and tooltip, the theme's, GitHub's, Download's text, the menu's names
const TOOLS = {
  en: { lang: ['Bahasa Indonesia (ID)', 'Bahasa Indonesia', 'ID'], theme: 'Switch to dark theme', themeLight: 'Switch to light theme', download: 'Download', menu: ['Open menu', 'Close menu'], skip: 'Skip to content', home: 'Komando home' },
  id: { lang: ['English (EN)', 'English', 'EN'], theme: 'Ganti ke tema gelap', themeLight: 'Ganti ke tema terang', download: 'Unduh', menu: ['Buka menu', 'Tutup menu'], skip: 'Lewati ke konten', home: 'Beranda Komando' },
};
const linksOf = (part) => [...part.matchAll(/data-nav="([^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]);
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const toolsOf = (part) => ['head-lang', 'head-theme', 'head-gh'].map((cls) => attrs(new RegExp(`<(?:a|button)[^>]*class="${cls}[ "][^>]*>`).exec(part)[0]));

test('the bar: the mark and the name, exactly the four page links in order, then language, theme, GitHub and Download', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const bar = barOf(header);
    assert.match(bar, new RegExp(`<a class="logo" href="[^"]+" aria-label="${TOOLS[lang].home}"><span class="mark"><svg[^>]*aria-hidden="true">.*?</svg></span>Komando</a>`, 's'), lang);
    assert.deepEqual(linksOf(bar), NAV[lang], `${lang}: the four page links`);
    assert.doesNotMatch(bar.slice(bar.indexOf('<nav'), bar.indexOf('</nav>')), /download\/|security\//, `${lang}: no Download and no Security link in the nav`);
    const tools = bar.slice(bar.indexOf('<div class="head-actions">'));
    const order = ['class="head-lang hide-s" href="{{switch}}"', 'class="head-theme hide-s" data-slot="theme-toggle"', 'class="head-gh hide-s"', 'class="btn btn-m btn-primary head-dl hide-s"', 'class="menu-btn"']
      .map((s) => tools.indexOf(s));
    assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), `${lang}: language, theme, GitHub, Download, menu: ${order}`);
    assert.ok(bar.indexOf('<nav class="nav"') < bar.indexOf('<div class="head-actions">'), `${lang}: the links stand before the tools`);
  }
});

test('the tools carry the names and tooltips of the standard, in both languages', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const t = TOOLS[lang];
    for (const part of [barOf(header), panelOf(header)]) {
      const [l, th, gh] = toolsOf(part);
      assert.deepEqual([l['aria-label'], l['data-tip']], t.lang.slice(0, 2), `${lang}: language`);
      assert.match(part, new RegExp(`<span>${t.lang[2]}</span></a>`), `${lang}: the language shows the code it switches to`);
      // the theme button: no aria-label; both names in its content, each beside its icon, and both tooltips
      assert.deepEqual([th['aria-label'], th['data-tip-dark'], th['data-tip-light']], [undefined, t.theme, t.themeLight], `${lang}: theme`);
      assert.match(part, new RegExp(`<span data-theme-icon="light"><svg[^>]*>.*?</svg><span class="sr-only">${t.themeLight}</span></span><span data-theme-icon="dark"><svg[^>]*>.*?</svg><span class="sr-only">${t.theme}</span></span></button>`, 's'), `${lang}: both names beside their icons`);
      assert.deepEqual([gh['aria-label'], gh['data-tip'], gh.href], ['GitHub', 'GitHub', 'https://github.com/sgnd/komando'], `${lang}: GitHub`);
      assert.match(part, /class="head-gh[^"]*"[^>]*><svg[^>]*>.*?<\/svg><\/a>/s, `${lang}: GitHub is the icon alone`);
      for (const tag of [l, th, gh]) assert.equal(tag.title, undefined, `${lang}: the tooltip is data-tip, not a title`);
    }
    assert.match(barOf(header), new RegExp(`class="btn btn-m btn-primary head-dl hide-s" href="\\{\\{root\\}\\}(id/)?download/"><svg[^>]*>.*?</svg>${t.download}</a>`, 's'), lang);
  }
});

test('the menu button names what a click does, starts closed and draws both glyphs', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const [open, close] = TOOLS[lang].menu;
    assert.match(header, new RegExp(`<button class="menu-btn" type="button" aria-label="${open}" data-label-open="${open}" data-label-close="${close}" aria-expanded="false" aria-controls="mnav">`), lang);
    assert.match(header, /class="i i-menu"[\s\S]*class="i i-close"/, lang);
    assert.match(header, /<div class="mnav" id="mnav" hidden>/, lang);
  }
  assert.match(SITE_JS, /button\.dataset\[open \? 'labelClose' : 'labelOpen'\]/);
});

test('the panel: the four links, Download full width, then language, theme and GitHub in one row', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const panel = panelOf(header);
    assert.deepEqual(linksOf(panel), NAV[lang], lang);
    const at = ['</nav>', 'class="btn btn-primary head-dl mnav-dl"', '<div class="mnav-tools">', 'class="head-lang"', 'class="head-theme"', 'class="head-gh"'].map((s) => panel.indexOf(s));
    assert.ok(at.every((n, i) => n > 0 && (i === 0 || n > at[i - 1])), `${lang}: links, Download, then the row of tools: ${at}`);
  }
});

test('site.js opens and closes the panel and Escape gives the button its focus back', () => {
  assert.match(SITE_JS, /function setupMenu\(doc\)/);
  assert.match(SITE_JS, /e\.key === 'Escape' && !panel\.hidden\) set\(false, true\)/);
  assert.match(SITE_JS, /if \(!open && focus\) button\.focus\(\)/);
});

test('the skip link goes to the main landmark in each language', () => {
  assert.match(headers.en, /<a class="skip" href="#top">Skip to content<\/a>/);
  assert.match(headers.id, /<a class="skip" href="#top">Lewati ke konten<\/a>/);
});
