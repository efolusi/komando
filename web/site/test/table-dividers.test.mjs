// Meridian's table rule (meridian#580): a row's divider runs the full row width, through a highlighted (tinted)
// column too, at the same y and the same thickness, never dropped on the tint; against the tint it is at least as
// clear as the plain divider is against a plain cell in the same row (a divider is quiet by design, about 1.2:1, so
// the plain pair, measured, is the floor, not a fixed ratio).
// The tables: pricing's plan table and compare's jobs table (pages.mjs); no table on the site tints a column today,
// and the first test fails when a docs table gets a cell class, style or <col> (the only ways to tint a column), so
// that table is added to TABLES. The browser test measures each table in English and Indonesian, light and dark, at
// 1440 and 390; on a phone the two tables become cards (rows shown as blocks), which this rule does not cover.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const TABLES = [['/pricing/', '.pg-pricing .table'], ['/compare/', '.pg-compare .jobs .table']];

const docsPages = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? docsPages(join(dir, e.name)) : e.name === 'index.html' ? [join(dir, e.name)] : []);

test('no docs table tints a column without a row in TABLES', () => {
  const pages = [...docsPages(join(SITE, 'docs')), ...docsPages(join(SITE, 'id', 'docs'))];
  assert.ok(pages.length > 100, 'the docs pages were not found');
  const found = [];
  for (const p of pages) {
    for (const t of readFileSync(p, 'utf8').match(/<table[\s\S]*?<\/table>/g) || []) {
      if (/<col\b|<t[dh][^>]*\s(class|style)=/.test(t)) found.push(relative(SITE, p));
    }
  }
  assert.deepEqual([...new Set(found)], [], 'a docs table marks its cells: add it to TABLES');
});

const MEASURE = (sel) => `(() => {
  const rgb = (s) => { const m = s.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (c, bg) => ({ r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // the background a cell shows: its own, else the nearest ancestor's that is not see-through
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a > 0) return c.a < 1 ? over(c, bgOf(e.parentElement) || { r: 255, g: 255, b: 255, a: 1 }) : c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const out = [];
  const table = document.querySelector(${JSON.stringify(sel)});
  if (!table) return ['no table'];
  let rows = 0;
  for (const [n, tr] of [...table.tBodies].flatMap((b) => [...b.rows]).entries()) {
    if (getComputedStyle(tr).display !== 'table-row') continue;
    const cells = [...tr.cells].filter((c) => c.getBoundingClientRect().width > 0);
    if (cells.length < 2) continue;
    rows++;
    const lines = cells.map((c) => { const cs = getComputedStyle(c); const w = parseFloat(cs.borderBottomWidth); return { w, y: c.getBoundingClientRect().bottom - w, color: rgb(cs.borderBottomColor), bg: bgOf(c) }; });
    const name = 'row ' + (n + 1) + ' (' + tr.cells[0].textContent.trim().slice(0, 24) + ')';
    if (lines.some((l) => !(l.w > 0))) out.push(name + ': a column draws no divider');
    if (Math.max(...lines.map((l) => l.w)) - Math.min(...lines.map((l) => l.w)) > 0.5) out.push(name + ': the dividers differ in thickness');
    if (Math.max(...lines.map((l) => l.y)) - Math.min(...lines.map((l) => l.y)) > 1) out.push(name + ': the dividers are not at one y');
    // a tinted column: a cell whose background is not the row's first cell's; its divider is at least as clear on
    // the tint as the plain divider on the plain cell
    const base = lines[0].bg;
    const plain = contrast(over(lines[0].color, base), base);
    for (const [i, l] of lines.entries()) {
      const tinted = Math.abs(l.bg.r - base.r) + Math.abs(l.bg.g - base.g) + Math.abs(l.bg.b - base.b) > 3;
      const on = contrast(over(l.color, l.bg), l.bg);
      if (tinted && on < plain - 0.01) out.push(name + ', column ' + (i + 1) + ': the divider is ' + on.toFixed(2) + ':1 on the tint, under the plain ' + plain.toFixed(2) + ':1');
    }
  }
  return rows ? out : out.concat(window.innerWidth > 760 ? ['no row measured'] : []);
})()`;

const chrome = findChrome();

test('each table row\'s divider runs through every column at one y and thickness, as clear on a tint as on a plain cell', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const [page, sel] of TABLES) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + lang + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      for (const f of await b.evaluate(MEASURE(sel))) problems.push(`${lang + page} ${width} ${theme}: ${f}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
