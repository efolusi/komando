// The docs side menu, "On this page" and the docs tables, read from docs/docs.css with Meridian's space tokens and the
// Meridian's focus ring resolved to pixels. A scrolling box cuts whatever reaches past its padding, so a row's background
// and its focus ring must fit inside the padding of every box that scrolls; and the text of a row stays in line with
// the group names, so the background reaches out, never the text in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(SITE, rel), 'utf8');
const CSS = read('docs/docs.css');
const TOKENS = Object.fromEntries([...read('assets/meridian/tokens/spacing.css').matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

// the declarations of one rule, at the top level of the file or inside the @media block whose condition is given
function rule(selector, media = null) {
  let text = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  if (media) {
    // every block with this condition, joined
    const blocks = [];
    for (let start = text.indexOf(`@media ${media} {`); start >= 0; start = text.indexOf(`@media ${media} {`, start + 1)) {
      let depth = 0; let i = text.indexOf('{', start);
      const from = i + 1;
      for (; i < text.length; i++) { if (text[i] === '{') depth++; else if (text[i] === '}' && --depth === 0) break; }
      blocks.push(text.slice(from, i));
    }
    assert.ok(blocks.length, `no @media ${media}`);
    text = blocks.join('\n}\n');
  } else {
    text = text.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  }
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(text);
  if (!m) return null;
  return Object.fromEntries(m[1].split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const k = d.indexOf(':'); return [d.slice(0, k).trim(), d.slice(k + 1).trim()]; }));
}

// a length in px: numbers, px, var() from the rule's own custom properties or Meridian's tokens, calc() of + - *
function px(value, vars = {}) {
  let v = value;
  for (let n = 0; n < 10 && /var\(/.test(v); n++) v = v.replace(/var\((--[a-z0-9-]+)\)/g, (_, name) => `(${vars[name] ?? TOKENS[name] ?? `UNKNOWN${name}`})`);
  assert.doesNotMatch(v, /UNKNOWN/, `cannot resolve ${value}`);
  v = v.replace(/calc\(/g, '(').replace(/(-?\d*\.?\d+)px/g, '$1');
  assert.match(v, /^[\d\s.+\-*()]+$/, `not a length: ${value} -> ${v}`);
  return Function(`return (${v})`)();
}
// the four sides of a padding or margin shorthand
function sides(value, vars) {
  const parts = value.match(/calc\([^()]*(?:\([^()]*\)[^()]*)*\)|var\([^)]*\)|[^\s]+/g).map((p) => px(p, vars));
  const [t, r = t, b = t, l = r] = parts;
  return { t, r, b, l };
}
// the focus ring is Meridian's base ring (assets/meridian/tokens/base.css): an outline its width plus its offset outside
// the element, over a shadow ring (--focus-ring in tokens/colors.css) that reaches as far; the ring reaches the larger
const RING = (() => {
  const base = read('assets/meridian/tokens/base.css');
  const m = /\):focus-visible\{outline:(\d+)px solid[^;]*;outline-offset:(\d+)px;box-shadow:var\(--focus-ring\b/.exec(base);
  assert.ok(m, 'no base focus ring in assets/meridian/tokens/base.css');
  const shadow = /--focus-ring:\s*([^;]+);/.exec(read('assets/meridian/tokens/colors.css'));
  assert.ok(shadow, 'no --focus-ring in assets/meridian/tokens/colors.css');
  const spread = Math.max(...[...shadow[1].matchAll(/0 0 0 (\d+)px/g)].map((s) => Number(s[1])));
  return Math.max(Number(m[1]) + Number(m[2]), spread);
})();
const custom = (decls) => Object.fromEntries(Object.entries(decls).filter(([k]) => k.startsWith('--')));

test('a menu row: the same room left and right, one radius on all four corners, the text in line with the group names', () => {
  const side = rule('.g-side');
  const link = rule('.g-side a');
  const vars = custom(side);
  const pad = sides(link.padding, vars);
  assert.equal(pad.l, pad.r, 'a row has the same inner room left and right');
  assert.ok(pad.l >= 8, `the text sits ${pad.l} px from the row's edge`);
  assert.ok(link['margin-inline'], 'a row reaches out on both sides');
  assert.equal(px(link['margin-inline'], vars), -pad.l, 'the row reaches out exactly by its inner room, so its text stays where the group names start');
  assert.match(link['border-radius'], /^var\(--radius-[a-z-]+\)$|^\d+px$/, 'one radius for all four corners');
});

test('the scrolling side menu leaves room for a row and its focus ring, and stays in its column', () => {
  const side = rule('.g-side');
  assert.match(side['overflow-y'], /auto|scroll/, 'the case this guards: the list scrolls on its own');
  const vars = custom(side);
  const bleed = -px(rule('.g-side a')['margin-inline'], vars);
  const pad = sides(side.padding, vars);
  const margin = sides(side.margin, vars);
  for (const s of ['l', 'r']) assert.ok(pad[s] >= bleed + RING, `side ${s}: ${pad[s]} px of room for a ${bleed} px reach and a ${RING} px ring`);
  for (const s of ['t', 'b']) assert.ok(pad[s] >= RING, `side ${s}: ${pad[s]} px of room for the ${RING} px ring`);
  for (const s of ['t', 'r', 'b', 'l']) assert.equal(margin[s], -pad[s], `side ${s}: the box pulls back out by its room, so the text stays in the grid's column`);
});

test('on a phone the folded menu keeps the same reach, so the rows line up with the group names there too', () => {
  const phone = rule('.g-side a', '(max-width: 1023px)');
  assert.ok(phone, 'no phone rule for a row');
  assert.ok(!('margin-left' in phone) && !('margin-inline' in phone), 'the phone rule must not reset the reach (the text would move right of the group names)');
  const box = rule('.g-side', '(max-width: 1023px)');
  assert.equal(box.overflow, 'visible', 'on a phone the menu does not scroll on its own, so nothing is cut');
});

test('rest, hover, pressed, focus, the page you are on, and that page hovered and pressed each look different', () => {
  const hover = rule('.g-side a:hover', '(hover: hover)');
  const pressed = rule('.g-side a:active');
  const focus = rule('.g-side a:focus-visible');
  const current = rule('.g-side a[aria-current="page"]');
  const currentHover = rule('.g-side a[aria-current="page"]:hover', '(hover: hover)');
  const currentPressed = rule('.g-side a[aria-current="page"]:active');
  for (const [name, r] of Object.entries({ hover, pressed, focus, current, currentHover, currentPressed })) assert.ok(r, `no rule for ${name}`);
  // the light theme gives --surface-brand-hover and --accent-subtle-border the same colour, so a state is its fill and
  // its hairline together
  const look = (r, base = {}) => `${r.background ?? base.background} / ${r['box-shadow'] ?? base['box-shadow'] ?? 'none'}`;
  const looks = [look(hover), look(pressed), look(current), look(currentHover, current), look(currentPressed, current)];
  assert.equal(new Set(looks).size, looks.length, `each state has its own look: ${looks.join(', ')}`);
  assert.notEqual(currentPressed['box-shadow'], undefined, 'the page you are on, pressed, changes its hairline as well as its fill');
  assert.match(current.background, /--accent/, 'the page you are on is more than a grey: the accent\'s fill');
  assert.match(current.color, /--accent/, 'and the accent\'s ink');
  assert.equal(current['font-weight'], '600');
  assert.ok(!('outline' in focus) && !('box-shadow' in focus), 'keyboard focus keeps Meridian\'s ring');
});

test('the platform you are in is marked on its pages, with its own look apart from the page you are on', () => {
  const group = rule('.g-side a[aria-current="true"]');
  assert.ok(group, 'no rule for the platform you are in');
  assert.equal(group['font-weight'], '600');
  assert.ok(!('background' in group), 'the fill belongs to the page you are on');
  const side = (rel) => /<ul class="g-switch">([\s\S]*?)<\/ul>/.exec(readFileSync(join(SITE, rel), 'utf8'))[1];
  for (const [rel, name, mark] of [['docs/desktop/add-a-connection/index.html', 'Desktop', 'true'], ['docs/cli/servers/index.html', 'CLI', 'true'],
    ['docs/desktop/index.html', 'Desktop', 'page'], ['id/docs/mobile/pair/index.html', 'Ponsel', 'true']]) {
    const marked = [...side(rel).matchAll(/<a [^>]*aria-current="([a-z]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => `${m[2]}:${m[1]}`);
    assert.deepEqual(marked, [`${name}:${mark}`], rel);
  }
  assert.doesNotMatch(side('docs/shared/safety/index.html'), /aria-current/, 'a shared page belongs to no platform');
});

test('a docs table wider than its box shows a fade at its right edge until it is scrolled to the end', () => {
  const JS = readFileSync(join(SITE, 'assets', 'site.js'), 'utf8');
  assert.match(JS, /function setupTables\(doc, win\)/);
  assert.match(JS, /setupTables\(doc, win\);/);
  assert.match(CSS, /\.d-tablebox\.is-wide:not\(\.at-end\)::after \{ content: ""; position: absolute;/);
});

test('"On this page" in its column leaves room for a row and the focus ring at every edge', () => {
  const col = rule('.g-article > .g-toc', '(min-width: 1280px)');
  const vars = {};
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(col['overflow-y'], /auto|scroll/);
  const pad = sides(col.padding, vars);
  const link = /\.g-toc a \{ position: relative;([^}]*)\}/.exec(css);
  assert.ok(link, 'no column rule for a contents row');
  const bleed = -px(/margin-inline:\s*([^;]+);/.exec(link[1])[1], vars);
  assert.ok(pad.r >= bleed + RING, `right: ${pad.r} px of room for a ${bleed} px reach and a ${RING} px ring`);
  assert.ok(pad.l >= bleed + RING, `left: ${pad.l} px of room`);
  for (const s of ['t', 'b']) assert.ok(pad[s] >= RING, `side ${s}: ${pad[s]} px of room for the ring`);
});

test('a docs table: only the head row is sunken, the last row has no line under it, and its name sits above the box', () => {
  assert.ok(!/background/.test(rule('.d-table th')?.background ?? '') && !('background' in (rule('.d-table th') ?? {})), 'a row heading has no fill of its own');
  assert.match(rule('.d-table thead th').background, /--surface-sunken/);
  assert.equal(rule('.d-table tbody tr:last-child > *')['border-bottom'], '0', 'no line under any cell of the last row, th included');
  assert.ok(rule('.d-cap'), 'a table name above its box');
});

test('every built docs table with a name has it above the box, and the box and the table are named by it', () => {
  const pages = [];
  const walk = (dir) => { for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) { if (n !== 'src') walk(p); } else if (n === 'index.html') pages.push(p); } };
  walk(join(SITE, 'docs')); walk(join(SITE, 'id', 'docs'));
  let named = 0;
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    assert.doesNotMatch(html, /<div class="d-table"[^>]*><table><caption>/, `${relative(SITE, p)}: a caption squeezed inside the box`);
    for (const m of html.matchAll(/<figure class="d-fig"><figcaption class="d-cap" id="([^"]+)">[^<]+<\/figcaption><div class="d-table" role="region" aria-labelledby="([^"]+)" tabindex="0"><table aria-labelledby="([^"]+)">/g)) {
      assert.equal(m[2], m[1]); assert.equal(m[3], m[1]); named++;
    }
  }
  assert.ok(named >= 6, `${named} named tables: the Desktop, Tablet and Mobile pages in both languages have one each`);
});
