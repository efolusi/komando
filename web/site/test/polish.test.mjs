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
  assert.match(CSS, /\.pg-home \.faq \.ans\{overflow:hidden\}\n\.pg-home \.faq \.ans>p\{padding-bottom:var\(--space-6\)\}/);
  assert.doesNotMatch(CSS, /\.faq \.ans\{[^}]*padding/);
  assert.doesNotMatch(CSS, /\.faq details\[open\]\{[^}]*padding-bottom/);
});

test('the "Found a flaw?" card starts on the list\'s first row line, its disc beside its title', () => {
  const page = readFileSync(join(SITE, 'security', 'index.html'), 'utf8');
  assert.match(page, /<article class="card report"><div class="head"><div class="disc">/);
  assert.match(CSS, /\.pg-security \.limits li:first-child\{border-top:1px solid var\(--border-default\)\}/);
  assert.match(CSS, /\.pg-security \.report\{[^}]*align-self:start\}/);
});

const ART = join(SITE, 'art');
const drawings = readdirSync(ART).filter((n) => n.endsWith('.svg')).map((n) => [n, readFileSync(join(ART, n), 'utf8')]);

test('every line of the drawings has one width per kind, in screen pixels, from site.css', () => {
  for (const [n, s] of drawings) {
    assert.doesNotMatch(s, /stroke-width=/, `${n}: a width in the file scales with the drawing`);
    for (const k of s.matchAll(/class="(k-[a-z-]+)/g)) assert.ok(['k-fine', 'k-flow', 'k-bar', 'k-shackle', 'k-shackle-in'].includes(k[1]), `${n}: ${k[1]}`);
    for (const d of s.matchAll(/<path[^>]*stroke-dasharray="5 6"[^>]*>/g)) assert.match(d[0], /class="k-flow/, n);
  }
  assert.match(CSS, /svg\.art \*\{vector-effect:non-scaling-stroke\}/);
  for (const k of ['edge', 'fine', 'flow', 'bar']) assert.match(CSS, new RegExp(`:root\\{[^}]*--k-${k}:[\\d.]+px`), k);
  assert.match(readFileSync(join(SITE, 'parts.mjs'), 'utf8'), /<svg class="art" role="img"/);
});

test('the dashed command paths run on the isometric grid: 30, 150 or 90 degrees, or a floor diagonal', () => {
  for (const [n, s] of drawings) {
    for (const m of s.matchAll(/<path[^>]*stroke-dasharray="[^"]*"[^>]*>/g)) {
      const pts = [...(/ d="([^"]+)"/.exec(m[0])[1]).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p) => [+p[1], +p[2]]);
      for (let i = 1; i < pts.length; i++) {
        const a = ((Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180) / Math.PI + 180) % 180;
        assert.ok([0, 30, 90, 150, 180].some((t) => Math.abs(a - t) < 0.6), `${n}: ${a.toFixed(1)} degrees in ${m[0].slice(0, 60)}`);
      }
    }
  }
});

test('a padlock shackle stands on its box: its ends lie in the box\'s top face, and the face is drawn first', () => {
  let seen = 0;
  for (const [n, s] of drawings) {
    for (const m of s.matchAll(/<path class="k-shackle" d="M(-?[\d.]+) (-?[\d.]+)[^"]*L(-?[\d.]+) (-?[\d.]+)"/g)) {
      seen++;
      const ends = [[+m[1], +m[2]], [+m[3], +m[4]]];
      const faces = [...s.matchAll(/<path d="M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) Z" fill="var\(--copper-fill\)"\/>/g)];
      const under = faces.find((f) => {
        const v = f.slice(1).map(Number);
        const poly = [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]], [v[6], v[7]]];
        return ends.every(([x, y]) => {
          const sides = poly.map((p, i) => { const q = poly[(i + 1) % 4]; return Math.sign((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])); });
          return sides.every((d) => d >= 0) || sides.every((d) => d <= 0);
        });
      });
      assert.ok(under, `${n}: no top face holds the shackle's ends`);
      assert.ok(under.index < m.index, `${n}: the box's top face is drawn over its shackle`);
    }
  }
  assert.equal(seen, 4, 'the hero, the reach drawing (two) and the suite drawing each have a padlock');
});
