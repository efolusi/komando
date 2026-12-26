// The theme button is Meridian's plain markup (marketing.js wires it), in the header between the language link and GitHub,
// as on the other Efolusi sites. Its focus shows Meridian's base ring, and a phone gets a 44 px target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderShell } from '../build.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_CSS = readFileSync(join(SITE, 'assets/site.css'), 'utf8');

test('the theme button sits in the header, not in the footer', () => {
  const { header, footer } = renderShell();
  assert.doesNotMatch(footer, /theme-toggle/);
  assert.match(header, /<button type="button" class="head-theme hide-s" data-slot="theme-toggle"/);
});

test('the header tools keep Meridian\'s focus ring: no outline or ring is removed', () => {
  const own = SITE_CSS.split('\n').filter((line) => /head-theme|head-lang|foot-lang/.test(line)).join('\n');
  assert.doesNotMatch(own, /outline\s*:\s*none|box-shadow\s*:\s*none/);
});

test('the header\'s language, theme, GitHub and menu buttons are boxed 44 px targets at every width', () => {
  assert.match(SITE_CSS, /\.head-lang,\.head-theme,\.head-gh,\.menu-btn\{position:relative;height:44px;min-width:44px;border-radius:var\(--radius-md\);border:1px solid var\(--border-control\)/);
  assert.doesNotMatch(SITE_CSS, /\.head-(lang|theme)\{[^}]*(width|height):40px/);
});

test('the theme button\'s tooltip names what a click does, as its name does', () => {
  for (const page of [readFileSync(join(SITE, 'index.html'), 'utf8'), readFileSync(join(SITE, 'id', 'index.html'), 'utf8')]) {
    for (const [b] of page.matchAll(/<button type="button" class="head-theme[^"]*"[^>]*>/g)) {
      const name = /aria-label="([^"]+)"/.exec(b)[1];
      assert.equal(/data-tip="([^"]+)"/.exec(b)[1], name);
      assert.match(name, /^[A-Z]/, 'the name starts with a capital letter');
    }
  }
  assert.match(readFileSync(join(SITE, 'assets', 'site.js'), 'utf8'), /function setupThemeTitle\(doc, win\)/);
});
