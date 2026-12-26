// The header of design round 4 (approved 2026-12-22): the mark and the name, the five page links at the left, then at the
// right the language link, the theme button, GitHub and Download; on a phone a menu button that opens a panel with the same links and both actions. site.js opens and closes the panel and
// Escape closes it; every page and both docs builders take the same header from the shell.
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

test('the bar has the mark and the name in lower case, five page links, then language, theme, GitHub and Download', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const bar = barOf(header);
    assert.match(bar, /<a class="logo" href="[^"]+" aria-label="[^"]+"><span class="mark"><svg[^>]*aria-hidden="true">.*?<\/svg><\/span>Komando<\/a>/s, lang);
    assert.equal((bar.match(/data-nav="/g) || []).length, 5, `${lang}: five page links`);
    assert.match(bar, new RegExp(`class="head-gh hide-s" href="https://github\\.com/sgnd/komando" aria-label="${lang === 'id' ? 'Kode sumber di GitHub' : 'GitHub'}" data-tip="${lang === 'id' ? 'Kode sumber di GitHub' : 'GitHub'}"`), lang);
    assert.match(bar, /class="btn btn-m btn-primary hide-s" href="\{\{root\}\}(id\/)?download\/"/, lang);
    const tools = bar.slice(bar.indexOf('<div class="head-actions">'));
    const order = ['class="head-lang" href="{{switch}}"', 'class="head-theme" data-slot="theme-toggle"', 'class="head-gh hide-s"', 'class="btn btn-m btn-primary hide-s"', 'class="menu-btn"']
      .map((s) => tools.indexOf(s));
    assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), `${lang}: language, theme, GitHub, Download, menu: ${order}`);
    assert.ok(bar.indexOf('<nav class="nav"') < bar.indexOf('<div class="head-actions">'), `${lang}: the menu stands before the tools`);
  }
});

test('the menu button names the panel it opens, starts closed and draws both glyphs', () => {
  for (const [lang, header] of Object.entries(headers)) {
    assert.match(header, /<button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mnav">/, lang);
    assert.match(header, /class="i i-menu"[\s\S]*class="i i-close"/, lang);
    assert.match(header, /<div class="mnav" id="mnav" hidden>/, lang);
  }
});

test('the panel has the same five links and both actions, Download first', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const panel = panelOf(header);
    assert.equal((panel.match(/data-nav="/g) || []).length, 5, lang);
    assert.match(panel, /<div class="mnav-actions"><a class="btn btn-primary"[^>]*>.*?<\/a><a class="btn btn-secondary" href="https:\/\/github\.com\/sgnd\/komando"/s, lang);
  }
});

test('site.js opens and closes the panel and Escape gives the button its focus back', () => {
  assert.match(SITE_JS, /function setupMenu\(doc\)/);
  assert.match(SITE_JS, /e\.key === 'Escape' && !panel\.hidden\) set\(false, true\)/);
  assert.match(SITE_JS, /if \(!open && focus\) button\.focus\(\)/);
});

test('the skip link goes to the main landmark in each language', () => {
  assert.match(headers.en, /<a class="skip" href="#top">Skip to content<\/a>/);
  assert.match(headers.id, /<a class="skip" href="#top">Langsung ke konten<\/a>/);
});
