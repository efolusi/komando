// Meridian's spacing rule for a control next to text (meridian#579): a chip, badge or button that follows running
// text stands at least --space-4 (16 px) below the text's last line box, and a chip or badge above a heading at least
// --space-3 (12 px) above the heading's first line box. Line boxes, not glyph boxes: the text's Range rect grown by
// its half-leading to the line height. A control that stands beside its text at a width is not a pair there.
// Each pair, by the site's code (the reason for each is in PAIRS); English and Indonesian, light and dark, 1440 and 390.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const AFTER = 16;
const ABOVE = 12;
// [page, control, mode]: 'after' measures from the last line of the element just before the control; 'above' to
// the first line of the heading in the control's card.
const PAIRS = [
  ['/', '.pg-home .hero .actions', 'after'], // the hero's buttons after its lead (build.mjs, hero)
  ['/', '.pg-home .cli-card > .actions', 'after'], // the command line card's buttons after its points (build.mjs, product)
  ['/', '.pg-home .plan > .btn', 'after'], // each plan's button after its points (build.mjs, plans)
  ['/', '.pg-home .suite-item > .badge', 'after'], // Coming soon under an app's text, on a phone (build.mjs, product)
  ['/', '.pg-home .cli-card .row-sb .badge', 'above'], // Ready above the command line card's title (build.mjs, product)
  ['/pricing/', '.pg-pricing .plan > .btn', 'after'], // each plan's button after its "per" line (pages.mjs, pricing)
  ['/security/', '#report .btn', 'after'], // the report button after its lead, on a phone (pages.mjs, security)
  ['/download/', '.pg-download .dl > .actions', 'after'], // the Windows button after its text (pages.mjs, download)
  ['/download/', '.pg-download .app .head .badge', 'above'], // Coming soon above each app's title (pages.mjs, download)
];

const MEASURE = (control, mode) => `(() => {
  const lineBox = (node, last) => {
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    if (!rects.length) return null;
    const r = last ? rects[rects.length - 1] : rects[0];
    const lh = parseFloat(getComputedStyle(node.parentElement).lineHeight) || r.height;
    const half = (lh - r.height) / 2;
    return { top: r.top - half, bottom: r.bottom + half, left: r.left, right: r.right };
  };
  const texts = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.textContent.trim() && n.parentElement.getClientRects().length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP }); const out = []; while (w.nextNode()) out.push(w.currentNode); return out; };
  const out = [];
  for (const c of document.querySelectorAll(${JSON.stringify(control)})) {
    const box = c.getBoundingClientRect();
    if (!box.width) continue;
    if (${JSON.stringify(mode)} === 'after') {
      const before = c.previousElementSibling;
      const t = before && texts(before).pop();
      const line = t && lineBox(t, true);
      if (!line) { out.push({ what: 'no text before', gap: null }); continue; }
      if (box.top < line.bottom - 1) continue; // beside its text at this width
      out.push({ what: (t.textContent.trim().slice(-30)), gap: box.top - line.bottom });
    } else {
      const h = c.closest('.card').querySelector('h2, h3');
      const t = h && texts(h)[0];
      const line = t && lineBox(t, false);
      if (!line) { out.push({ what: 'no heading', gap: null }); continue; }
      if (box.bottom > line.top + 1) continue; // beside its heading at this width
      out.push({ what: (t.textContent.trim().slice(0, 30)), gap: line.top - box.bottom });
    }
  }
  return out;
})()`;

const chrome = findChrome();

test('a control after text stands 16 px below its last line, a badge above a heading 12 px above it, never closer', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 240000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    const measured = new Set();
    for (const [page, control, mode] of PAIRS) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      const url = lang + page;
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + url });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      const rule = mode === 'after' ? AFTER : ABOVE;
      for (const m of await b.evaluate(MEASURE(control, mode))) {
        measured.add(control);
        if (m.gap === null || m.gap < rule - 1) problems.push(`${url} ${width} ${theme}: ${control} (${m.what}) ${m.gap === null ? 'has no text to measure' : `stands ${m.gap.toFixed(1)} px from its text, under ${rule}`}`);
      }
    }
    assert.deepEqual(PAIRS.map(([, c]) => c).filter((c) => !measured.has(c)), [], 'pairs never measured at any width');
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
