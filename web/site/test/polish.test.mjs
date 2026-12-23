// The polish of the live site (round 4, 2026-12-22): what each fix must keep true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import * as id from '../content/home.id.mjs';
import { faqToggle, hiddenLines, offScreen, stepsOf } from '../assets/site.js';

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

test('no landmark takes focus on a click, and keyboard focus is Meridian\'s base ring on :focus-visible only', () => {
  const sources = ['parts.mjs', 'docs/build_apps.py', '../../scripts/docsgen/main.go'].map((f) => readFileSync(join(SITE, f), 'utf8'));
  for (const s of sources) assert.doesNotMatch(s, /<main[^>]*tabindex/);
  for (const p of pages(SITE)) assert.doesNotMatch(readFileSync(p, 'utf8'), /<main[^>]*tabindex/, p);
  const base = readFileSync(join(SITE, 'assets/meridian/tokens/base.css'), 'utf8');
  assert.match(base, /\n:where\(a,area\[href\],button,[^\n]*summary,[^\n]*\):focus-visible\{outline:2px solid var\(--focus-ring-color/);
  const docsCss = readFileSync(join(SITE, 'docs/docs.css'), 'utf8');
  // the site keeps no ring of its own; only the session step draws its ring on the box that covers the whole step
  for (const css of [CSS, docsCss]) {
    const own = css.split('\n').filter((line) => /:focus-visible[^{]*\{[^}]*outline:\s*2px/.test(line));
    assert.deepEqual(own, own.filter((line) => /\.step-go:focus-visible::after/.test(line)));
  }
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

test('a shackle is an exact isometric arch: its feet on one 30 degree axis, its curve a circle in that upright plane', () => {
  const u = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  for (const [n, s] of drawings) {
    for (const m of s.matchAll(/<path class="k-shackle(?:-in)?" d="([^"]+)"/g)) {
      const p = [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((q) => [+q[1], +q[2]]);
      const [f1, f2] = [p[0], p.at(-1)];
      const angle = (Math.atan2(f2[1] - f1[1], f2[0] - f1[0]) * 180) / Math.PI;
      assert.ok(Math.abs(angle - 30) < 0.6, `${n}: the feet lie at ${angle.toFixed(1)} degrees`);
      const r = Math.hypot(f2[0] - f1[0], f2[1] - f1[1]) / 2;
      const h = f1[1] - p[1][1];
      const c = [(f1[0] + f2[0]) / 2, (f1[1] + f2[1]) / 2 - h];
      // each point of the curve is c + r cos(t) u + r sin(t) up, for some t
      for (const q of p.slice(2, -2)) {
        const along = (q[0] - c[0]) / u[0];
        const up = c[1] + along * u[1] - q[1];
        assert.ok(Math.abs(Math.hypot(along, up) - r) < 0.35, `${n}: ${q} is off the arch by ${(Math.hypot(along, up) - r).toFixed(2)}`);
      }
    }
  }
});

// an icon on a filled tile: its colour against the tile, in both themes, from the tokens (Meridian's and the site's)
const tokens = (theme) => {
  const t = {};
  const take = (css) => { for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[a-z0-9-]+):\s*([^;}]+)/g)) t[m[1]] = m[2].trim(); };
  const light = COLORS.split(/\[data-theme="dark"\]|@media \(prefers-color-scheme:\s*dark\)/)[0];
  take(light);
  take(CSS.slice(0, CSS.indexOf('@media (prefers-color-scheme:dark)')));
  if (theme === 'dark') {
    take(/\[data-theme="dark"\] \{([^}]*)\}/.exec(COLORS)[1]);
    take(/:root\[data-theme="dark"\]\{([^}]*)\}/.exec(CSS)[1]);
  }
  const resolve = (v, depth = 0) => { const m = /^var\((--[a-z0-9-]+)\)$/.exec(v); return m && depth < 10 ? resolve(t[m[1]], depth + 1) : v; };
  return (name) => resolve(`var(${name})`);
};

test('every icon on a filled tile stands out from it, at least 3:1, in both themes', () => {
  // [rule, tile token, icon token]: the lit step, the protected chip on the stage, a hovered card's disc, the FAQ's open chevron
  const pairs = [
    [/\.pg-home \.step\.on \.sd\{background:var\((--[a-z-]+)\);border-color:var\(--[a-z-]+\);color:var\((--[a-z-]+)\)\}/],
    [/\.pg-home \.tchip\.prot\{background:var\((--[a-z-]+)\)/, /\.pg-home \.tchip\.prot svg\{color:var\((--[a-z-]+)\)\}/],
    [/\.card\.lift:hover \.disc\{background:var\((--[a-z-]+)\);color:var\((--[a-z-]+)\)\}/],
    [/\.pg-home \.faq details\[open\] summary span\{background:var\((--[a-z-]+)\);color:var\((--[a-z-]+)\)/],
  ];
  for (const theme of ['light', 'dark']) {
    const v = tokens(theme);
    for (const [a, b] of pairs) {
      const ma = a.exec(CSS);
      assert.ok(ma, `${a} is in site.css`);
      const tile = ma[1];
      const icon = b ? b.exec(CSS)[1] : ma[2];
      const [bg, fg] = [v(tile), v(icon)];
      assert.match(bg, /^#[0-9a-f]{6}$/i, `${theme} ${tile} = ${bg}`);
      assert.match(fg, /^#[0-9a-f]{6}$/i, `${theme} ${icon} = ${fg}`);
      assert.ok(contrast(bg, fg) >= 3, `${theme}: ${icon} ${fg} on ${tile} ${bg} is ${contrast(bg, fg).toFixed(2)}:1`);
    }
  }
});

test('a step shows the session lines up to it and hides the lines of later steps', () => {
  const steps = [1, 1, 1, 1, 2, 2, 3, 4, 4];
  assert.deepEqual(hiddenLines(steps, 1), [false, false, false, false, true, true, true, true, true]);
  assert.deepEqual(hiddenLines(steps, 3), [false, false, false, false, false, false, false, true, true]);
  assert.deepEqual(hiddenLines(steps, 4), steps.map(() => false));
  assert.match(JS, /const hide = hiddenLines\(lineSteps, n\);/);
  assert.match(JS, /l\.classList\.toggle\('wait', hide\[i\]\);/);
});

test('a click on a question closes an open item and opens a closed one, and turns round one that is closing', () => {
  assert.equal(faqToggle(true, false), 'close');
  assert.equal(faqToggle(false, false), 'open');
  assert.equal(faqToggle(true, true), 'open');
  assert.match(JS, /if \(faqToggle\(d\.open, closing\) === 'close'\) \{/);
});

test('after a step jump the session is brought into view only when its last line is off the screen', () => {
  assert.equal(offScreen({ top: 120, bottom: 140 }, 844), false);
  assert.equal(offScreen({ top: -30, bottom: -10 }, 844), true);
  assert.equal(offScreen({ top: 830, bottom: 850 }, 844), true);
  assert.match(JS, /if \(last && offScreen\(last\.getBoundingClientRect\(\), win\.innerHeight\)\) last\.scrollIntoView\(/);
});
