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
  assert.match(header, /<button type="button" class="head-theme" data-slot="theme-toggle"/);
});

test('the header tools keep Meridian\'s focus ring: no outline or ring is removed', () => {
  const own = SITE_CSS.split('\n').filter((line) => /head-theme|head-lang|foot-lang/.test(line)).join('\n');
  assert.doesNotMatch(own, /outline\s*:\s*none|box-shadow\s*:\s*none/);
});

test('on a phone the language link and the theme button are 44 px targets', () => {
  assert.match(SITE_CSS, /\.head-lang,\.head-theme\{width:44px;height:44px\}/);
});
