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

// The name and the tooltip are right in the first frame and without script: both pairs are in the markup and the CSS
// that picks the icon picks the name and the tooltip; site.js writes no name and drops what Meridian's script writes.
test('the theme button holds both names and both tooltips, and the CSS picks them with the icon', () => {
  const words = { 'index.html': ['Switch to dark theme', 'Switch to light theme'], 'id/index.html': ['Ganti ke tema gelap', 'Ganti ke tema terang'] };
  for (const [file, [toDark, toLight]] of Object.entries(words)) {
    const page = readFileSync(join(SITE, file), 'utf8');
    const buttons = [...page.matchAll(/<button type="button" class="head-theme[^"]*"[^>]*>.*?<\/button>/gs)].map((m) => m[0]);
    assert.equal(buttons.length, 2, `${file}: the bar's and the panel's theme button`);
    for (const b of buttons) {
      assert.doesNotMatch(b, /aria-label=|title=/, `${file}: no aria-label or title on the theme button`);
      assert.match(b, new RegExp(`data-tip-dark="${toDark}" data-tip-light="${toLight}"`), file);
      assert.match(b, new RegExp(`data-theme-icon="light">.*?<span class="sr-only">${toLight}</span></span><span data-theme-icon="dark">.*?<span class="sr-only">${toDark}</span>`, 's'), file);
    }
  }
  assert.match(SITE_CSS, /\.head-theme\[data-tip\]::after\{content:attr\(data-tip-dark\)\}/);
  assert.match(SITE_CSS, /:root\[data-theme="dark"\] \.head-theme\[data-tip\]::after\{content:attr\(data-tip-light\)\}/);
  assert.match(SITE_CSS, /:root:not\(:where\(\[data-theme="light"\]\)\) \.head-theme\[data-tip\]::after\{content:attr\(data-tip-light\)\}/);
  const js = readFileSync(join(SITE, 'assets', 'site.js'), 'utf8');
  assert.match(js, /function setupThemeName\(doc, win\)/);
  assert.doesNotMatch(js, /head-theme[^\n]*setAttribute\('aria-label'/, 'site.js writes no name on the theme button');
});
