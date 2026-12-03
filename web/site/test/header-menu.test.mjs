// The header of Meridian 2.11.0 (MD291): on a phone the open menu lies over the page, with a Settings group and a scrim. The
// behaviour itself (the page does not move, no scroll behind, Escape, scrim, focus) is Meridian's CSS and marketing.js; what the
// site owns is the markup it passes and that its own script leaves the menu button alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderShell } from '../build.mjs';
import * as id from '../content/home.id.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_JS = readFileSync(join(HERE, '..', 'assets', 'site.js'), 'utf8');
const BUILD = readFileSync(join(HERE, '..', 'build.mjs'), 'utf8');
const headers = { en: renderShell().header, id: renderShell(id).header };

const panelOf = (header) => header.slice(header.indexOf('class="ef-site-header__panel"'), header.indexOf('class="ef-site-header__scrim"'));
const barOf = (header) => header.slice(0, header.indexOf('class="ef-site-header__menu"'));

test('the menu panel has the links, the install button and a Settings group with the language switch and the theme button', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const panel = panelOf(header);
    assert.match(panel, /<nav class="ef-site-header__panel-nav"/, `${lang}: link list`);
    assert.match(panel, /ef-site-header__panel-actions[^>]*>\s*<a class="ef-btn ef-btn--primary/, `${lang}: install button is the only action`);
    const settings = panel.slice(panel.indexOf('ef-site-header__panel-settings'));
    assert.match(settings, /role="group"/, `${lang}: Settings is a group`);
    assert.match(settings, /data-slot="language-switch"/, `${lang}: language switch in Settings`);
    assert.match(settings, /data-slot="theme-toggle"/, `${lang}: theme button in Settings`);
    assert.doesNotMatch(panel.slice(0, panel.indexOf('ef-site-header__panel-settings')), /theme-toggle/, `${lang}: theme button is not among the actions`);
  }
});

test('the bar keeps the language switch, the theme button and the install button, and a scrim follows the panel', () => {
  for (const [lang, header] of Object.entries(headers)) {
    const bar = barOf(header);
    assert.match(bar, /data-slot="language-switch"/, lang);
    assert.match(bar, /data-slot="theme-toggle"/, lang);
    assert.match(bar, /ef-btn--primary/, lang);
    assert.match(header, /class="ef-site-header__scrim" data-slot="site-header-scrim" aria-hidden="true"/, lang);
  }
});

test('the menu button draws both glyphs and carries the name it takes while open, in each language', () => {
  assert.match(headers.en, /data-icon="menu"[\s\S]*data-icon="x"/);
  assert.match(headers.en, /data-label-close="Close menu"/);
  assert.match(headers.id, /data-label-close="Tutup menu"/);
  assert.match(headers.id, /aria-label="Bahasa"|class="ef-site-header__setting-label">Bahasa</, 'the Indonesian Settings labels');
  assert.match(headers.id, /class="ef-site-header__setting-label">Tema</);
});

test('the site does not swap the menu icon any more: no menu or close template, no menu selector in site.js', () => {
  assert.doesNotMatch(SITE_JS, /ef-site-header__menu|'x' : 'menu'/);
  assert.match(BUILD, /const SWAP_ICONS = \['play', 'pause'\]/);
  assert.doesNotMatch(renderShell().footer, /<template id="icon-(menu|x)">/);
});

test('the theme button goes to SiteHeader as themeToggle, not inside actions', () => {
  assert.match(BUILD, /themeToggle: themeToggle\(lang\)/);
  assert.doesNotMatch(BUILD, /h\(React\.Fragment, null,\s*themeToggle\(lang\)/);
});
