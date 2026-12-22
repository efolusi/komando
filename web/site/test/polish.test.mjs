// The owner's points after trying the live site (round 4, 2026-12-22): what each fix must keep true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import * as id from '../content/home.id.mjs';
import { stepsOf } from '../assets/site.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS = readFileSync(join(SITE, 'assets', 'site.css'), 'utf8');
const JS = readFileSync(join(SITE, 'assets', 'site.js'), 'utf8');
const COLORS = readFileSync(join(SITE, 'node_modules', '@efolusi', 'meridian', 'tokens', 'colors.css'), 'utf8');

const pages = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (n === 'node_modules' || n === 'content' || n.startsWith('.')) return [];
  return statSync(p).isDirectory() ? pages(p) : n.endsWith('.html') ? [p] : [];
});

// WCAG relative luminance and contrast of two #rrggbb colours
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the primary button is flat: no shadow and no glow in any state', () => {
  assert.match(CSS, /\.btn-primary\{background:var\(--accent\);color:var\(--accent-contrast\);box-shadow:none\}/);
  for (const rule of CSS.match(/[^}]*\.btn-primary[^{]*\{[^}]*\}/g)) {
    assert.doesNotMatch(rule.slice(rule.indexOf('{')), /box-shadow:(?!none)|drop-shadow/, rule);
  }
});

test('on the copper fill of a hovered card the icon line is the ink, at least 3:1 in both themes', () => {
  assert.match(CSS, /\.card\.lift:hover \.disc\{background:var\(--copper-fill\);color:var\(--accent-contrast\)\}/);
  const copper = /--copper-fill:(#[0-9a-f]{6})/i.exec(CSS)[1];
  const ink = /--sand-950:\s*(#[0-9A-F]{6})/i.exec(COLORS)[1];
  // --accent-contrast is --sand-950 in light and dark alike
  for (const m of COLORS.matchAll(/--accent-contrast:\s*([^;]+);/g)) assert.equal(m[1].trim(), 'var(--sand-950)');
  assert.ok(contrast(copper, ink) >= 3, `ink on copper ${contrast(copper, ink).toFixed(2)}`);
});

test('the steps rail and its copper fill lie behind the step boxes', () => {
  assert.match(CSS, /\.pg-home \.rail\{isolation:isolate\}/);
  assert.match(CSS, /\.pg-home \.rail:before,\.pg-home \.rail:after\{z-index:0\}/);
  assert.match(CSS, /\.pg-home \.step\{z-index:1;position:relative;/);
});

test('no landmark takes focus on a click, and keyboard focus is the focus token\'s ring on :focus-visible only', () => {
  const sources = ['parts.mjs', 'docs/build_apps.py', '../../scripts/docsgen/main.go'].map((f) => readFileSync(join(SITE, f), 'utf8'));
  for (const s of sources) assert.doesNotMatch(s, /<main[^>]*tabindex/);
  for (const p of pages(SITE)) assert.doesNotMatch(readFileSync(p, 'utf8'), /<main[^>]*tabindex/, p);
  assert.match(CSS, /\n:focus-visible,[^{]*\{outline:2px solid var\(--focus-ring-color\);outline-offset:2px\}/);
  assert.match(CSS, /\n:focus:not\(:focus-visible\)\{outline:none\}/);
  assert.doesNotMatch(CSS, /outline:2px solid var\(--text-primary\)/);
});

test('each session step is a button for the session, one of them current, in both languages', () => {
  for (const [lang, page] of [['en', renderHome()], ['id', renderHome(id)]]) {
    const buttons = page.match(/<button type="button" class="step-go"[^>]*>[^<]+<\/button>/g);
    assert.equal(buttons.length, 4, lang);
    for (const b of buttons) assert.match(b, /aria-controls="session-cmd"/, lang);
    assert.equal(buttons.filter((b) => /aria-current="step"/.test(b)).length, 1, lang);
    assert.match(page, /<pre id="session-cmd" data-type>/, lang);
  }
  assert.match(JS, /go\.addEventListener\('click', \(\) => jump\(i \+ 1\)\)/);
});

test('a step shows the session lines up to it: the step of each line follows the lines that start a step', () => {
  const pre = /<pre id="session-cmd" data-type>([\s\S]*?)<\/pre>/.exec(renderHome())[1];
  const lines = [...pre.matchAll(/<span class="ln( [^"]*)?"( data-step="(\d)")?>/g)].map((m) => ({ dataset: m[3] ? { step: m[3] } : {} }));
  // command, its JSON answer, echo $?, 6 | the agent asks, the --yes run | the window | the check, active
  assert.deepEqual(stepsOf(lines), [1, 1, 1, 1, 2, 2, 3, 4, 4]);
});

test('the FAQ opens in 180 ms and closes in 150 ms, ease-out, with room between items and no shadow', () => {
  assert.match(JS, /const FAQ_OPEN_MS = 180;/);
  assert.match(JS, /const FAQ_CLOSE_MS = 150;/);
  assert.match(JS, /const EASE_OUT = 'cubic-bezier\(\.22,1,\.36,1\)';/);
  assert.match(CSS, /\.pg-home \.faq\{grid-column:span 8;display:flex;flex-direction:column;gap:var\(--space-4\)\}/);
  assert.match(CSS, /\.pg-home \.faq details\[open\]\{border-color:var\(--border-strong\)\}/);
  assert.doesNotMatch(CSS, /\.faq details[^{]*\{[^}]*box-shadow/);
  // the space under an answer is inside it, so the height animation carries it and nothing jumps at the end
  assert.match(CSS, /\.pg-home \.faq \.ans\{overflow:hidden;padding-bottom:var\(--space-6\)\}/);
  assert.doesNotMatch(CSS, /\.faq details\[open\]\{[^}]*padding-bottom/);
});

test('the "Found a flaw?" card starts on the list\'s first row line, its disc beside its title', () => {
  const page = readFileSync(join(SITE, 'security', 'index.html'), 'utf8');
  assert.match(page, /<article class="card report"><div class="head"><div class="disc">/);
  assert.match(CSS, /\.pg-security \.limits li:first-child\{border-top:1px solid var\(--border-default\)\}/);
  assert.match(CSS, /\.pg-security \.report\{[^}]*align-self:start\}/);
});
