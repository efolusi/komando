// The speed budgets of the published site, so that it stays light. build_dist.py writes
// the output into a scratch folder, and every page of it is weighed the way a browser loads it: the page, the
// stylesheets it needs before the first paint (with anything they import), its scripts (with their imports) and the
// fonts it preloads, in gzip bytes. A change that goes over a budget fails here; raise a budget only with a
// measurement that says why.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const KB = 1024;
// gzip bytes; the home pages carry the inline drawings of the stage and the sections, the longest docs pages (the
// safety and install references) about 44 KB of text
// js: 13.8 KB at first; the docs Copy buttons, the search states and the contents behaviour of the docs branch brought
// it to 16.5 KB, with no main-thread cost the lab could measure (TBT 0 to 11 ms), so the budget is 18 KB
// css: Meridian 2.18.0 (the base focus ring on every focusable element, the page sizes of Badge, five tokens) took a
// docs page's three stylesheets from about 32 745 to 33 093 gzip bytes (32 KB was full), so the budget is 33 KB
const BUDGET = { homeHtml: 46 * KB, docsHtml: 48 * KB, html: 26 * KB, css: 33 * KB, stylesheets: 2, js: 18 * KB, fonts: 240 * KB, requests: 9 };

let out;
before(() => {
  out = mkdtempSync(join(tmpdir(), 'site-budget-'));
  rmSync(out, { recursive: true });
  execFileSync('python3', ['-I', join(SITE, '..', 'deploy', 'build_dist.py'), out], { stdio: 'pipe' });
});
process.on('exit', () => { if (out) rmSync(out, { recursive: true, force: true }); });

// a stylesheet's own text, without its comments (a comment may show an @import as an example of use)
const cssText = (f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const gz = (f) => gzipSync(readFileSync(f), { level: 9 }).length;
const pages = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return n === 'assets' ? [] : pages(p);
  return n.endsWith('.html') ? [p] : [];
});
const sum = (a) => a.reduce((x, y) => x + y, 0);

function weigh(file) {
  const html = readFileSync(file, 'utf8');
  const at = (link) => (link.startsWith('/') ? join(out, link) : join(dirname(file), link));
  const css = [];
  const addCss = (f) => {
    if (css.includes(f)) return;
    css.push(f);
    for (const m of cssText(f).matchAll(/@import\s+(?:url\()?\s*['"]([^'"]+)['"]/g)) addCss(join(dirname(f), m[1]));
  };
  for (const m of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) addCss(at(m[1]));
  const js = [];
  const addJs = (f) => {
    if (js.includes(f)) return;
    js.push(f);
    for (const m of readFileSync(f, 'utf8').matchAll(/\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]/g)) addJs(join(dirname(f), m[1]));
  };
  for (const m of html.matchAll(/<script[^>]* src="([^"]+)"/g)) if (!/^https?:/.test(m[1])) addJs(at(m[1]));
  const fonts = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => statSync(at(m[1])).size);
  return { html: gz(file), css: sum(css.map(gz)), stylesheets: css.length, js: sum(js.map(gz)), fonts: sum(fonts), requests: css.length + js.length + fonts.length };
}

test('every published page stays inside its speed budget', () => {
  const all = pages(out);
  assert.ok(all.length > 100, `only ${all.length} pages were built`);
  for (const file of all) {
    const rel = relative(out, file);
    const w = weigh(file);
    const home = rel === 'index.html' || rel === 'id/index.html';
    const docs = /(^|\/)docs\//.test(rel) && !/^(id\/)?docs\/index\.html$/.test(rel);
    assert.ok(w.html <= (home ? BUDGET.homeHtml : docs ? BUDGET.docsHtml : BUDGET.html), `${rel}: the page is ${w.html} gzip bytes`);
    assert.ok(w.css <= BUDGET.css, `${rel}: its stylesheets are ${w.css} gzip bytes`);
    assert.ok(w.stylesheets <= BUDGET.stylesheets + (docs || rel.endsWith('404.html') ? 1 : 0), `${rel}: ${w.stylesheets} stylesheets before the first paint`);
    assert.ok(w.js <= BUDGET.js, `${rel}: its scripts are ${w.js} gzip bytes`);
    assert.ok(w.fonts <= BUDGET.fonts, `${rel}: it preloads ${w.fonts} bytes of fonts`);
    assert.ok(w.requests <= BUDGET.requests, `${rel}: ${w.requests} requests for styles, scripts and fonts`);
  }
});

test('no published stylesheet imports another, and every asset link carries its content hash', () => {
  for (const f of readdirSync(join(out, 'assets'), { recursive: true }).map((n) => join(out, 'assets', n))) {
    if (f.endsWith('.css')) assert.doesNotMatch(cssText(f), /@import/, relative(out, f));
  }
  for (const file of pages(out)) {
    for (const m of readFileSync(file, 'utf8').matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g)) {
      assert.match(m[1], /\.[0-9a-f]{10}\.(css|js|woff2|png|svg|jpg|webp)$/, `${relative(out, file)} links ${m[1]}`);
    }
  }
  assert.match(readFileSync(join(out, '_headers'), 'utf8'), /\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable/);
});

test('every picture of the apps keeps its place and loads when it is near', () => {
  for (const file of pages(out)) {
    for (const m of readFileSync(file, 'utf8').matchAll(/<img [^>]*src="[^"]*assets\/shots\/[^>]*>/g)) {
      assert.match(m[0], /\swidth="\d+"/, `${relative(out, file)}: ${m[0].slice(0, 80)}`);
      assert.match(m[0], /\sheight="\d+"/, `${relative(out, file)}: ${m[0].slice(0, 80)}`);
      assert.match(m[0], /\sloading="lazy"/, `${relative(out, file)}: ${m[0].slice(0, 80)}`);
    }
  }
});

test('the display font, which the largest paint of most pages waits for, is preloaded first at high priority', () => {
  for (const file of pages(out)) {
    const preloads = [...readFileSync(file, 'utf8').matchAll(/<link rel="preload" [^>]*as="font"[^>]*>/g)].map((m) => m[0]);
    if (!preloads.length) continue;
    assert.match(preloads[0], /BricolageGrotesque-Variable\.[0-9a-f]{10}\.woff2" as="font" type="font\/woff2" crossorigin fetchpriority="high">/, relative(out, file));
  }
});

test('the headline and its lead are drawn from the first frame; only the parts around them rise in', () => {
  const css = readFileSync(join(SITE, 'assets', 'site.css'), 'utf8');
  assert.match(css, /\n  \[data-enter\]>:not\(h1,\.t-lead,\.ph-copy\)\{animation:enter 300ms/);
  assert.match(css, /\n  \[data-enter\]>:not\(h1,\.t-lead,\.ph-copy\)\{animation:fade 120ms/);
  assert.doesNotMatch(css, /\[data-enter\]>\*\{animation/);
  // they still rise, by movement only, never through opacity 0
  assert.match(css, /\[data-enter\]>:is\(h1,\.t-lead,\.ph-copy\)\{animation:rise12 300ms var\(--ease-enter\) both\}/);
  assert.match(css, /@keyframes rise12\{from\{transform:translateY\(12px\)\}\}/);
});

test('pages are fetched ahead and the page change does not move under reduced motion', () => {
  const js = readFileSync(join(SITE, 'assets', 'site.js'), 'utf8');
  const css = readFileSync(join(SITE, 'assets', 'site.css'), 'utf8');
  const headers = readFileSync(join(out, '_headers'), 'utf8');
  // Chrome and Edge: the rules file of the header, no inline script, no CSP keyword
  assert.match(headers, /  Speculation-Rules: "\/speculation-rules\.json"/);
  assert.doesNotMatch(headers, /inline-speculation-rules/);
  assert.doesNotMatch(js, /speculationrules/);
  const rules = JSON.parse(readFileSync(join(out, 'speculation-rules.json'), 'utf8'));
  // fetched on a hover, drawn ahead only on a press: never a prerender of every link a phone shows
  assert.deepEqual(rules.prefetch.map((r) => r.eagerness), ['moderate']);
  assert.deepEqual(rules.prerender.map((r) => r.eagerness), ['conservative']);
  // every other browser: rel=prefetch from site.js
  assert.match(js, /if \('prerendering' in doc\) return;/);
  assert.match(js, /l\.rel = 'prefetch';/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{@view-transition\{navigation:none\}\}/);
});
