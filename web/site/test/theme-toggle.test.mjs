// The theme button is Meridian's plain markup (marketing.js wires it), in the footer beside the language link: the design's
// header has no place for it. Its focus shows the site's 2 px ring, and a phone gets a 44 px target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderShell } from '../build.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_CSS = readFileSync(join(SITE, 'assets/site.css'), 'utf8');

test('the theme button sits in the footer, not in the header', () => {
  const { header, footer } = renderShell();
  assert.doesNotMatch(header, /theme-toggle/);
  assert.match(footer, /<button type="button" class="foot-theme" data-slot="theme-toggle"/);
});

test('the footer controls keep a visible focus ring: no outline is removed', () => {
  assert.match(SITE_CSS, /\.site-footer button:focus-visible[^{]*\{outline:2px solid var\(--focus-ring-color\);outline-offset:2px/);
  const own = SITE_CSS.split('\n').filter((line) => /foot-theme|foot-lang/.test(line)).join('\n');
  assert.doesNotMatch(own, /outline\s*:\s*none/);
});

test('on a phone the language link and the theme button are 44 px targets', () => {
  assert.match(SITE_CSS, /\.foot-lang\{height:44px\}/);
  assert.match(SITE_CSS, /\.foot-theme\{width:44px;height:44px\}/);
});
