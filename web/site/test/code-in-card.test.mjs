// A terminal or code block inside a card keeps the card's inner padding on all four sides: its box stays inside the
// card's content box (the card less its border and padding), within 1 px. The cards with a block: the home page's
// command line card and caller cards, the download cards, and the docs home's start cards. English and Indonesian,
// light and dark, 1440 and 390.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const PAGES = ['/', '/download/', '/docs/'];

const MEASURE = `(() => {
  const out = [];
  let blocks = 0;
  for (const el of document.querySelectorAll('.card pre, .card .code, .card .cmd')) {
    if (el.parentElement.closest('pre, .code, .cmd')) continue; // a block inside a block is measured with its outer one
    const card = el.closest('.card');
    const b = el.getBoundingClientRect();
    if (!b.width) continue;
    blocks++;
    const c = card.getBoundingClientRect();
    const cs = getComputedStyle(card);
    const inner = {
      left: c.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
      right: c.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight),
      top: c.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop),
      bottom: c.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom),
    };
    const name = (card.querySelector('h2, h3') || card).textContent.trim().slice(0, 30);
    for (const side of ['left', 'top']) if (b[side] < inner[side] - 1) out.push(name + ': the block is ' + (inner[side] - b[side]).toFixed(1) + ' px into the ' + side + ' padding');
    for (const side of ['right', 'bottom']) if (b[side] > inner[side] + 1) out.push(name + ': the block is ' + (b[side] - inner[side]).toFixed(1) + ' px into the ' + side + ' padding');
  }
  return { blocks, out };
})()`;

const chrome = findChrome();

test('a code block in a card keeps the card\'s padding on all four sides', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of PAGES) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + lang + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      const m = await b.evaluate(MEASURE);
      if (!m.blocks) problems.push(`${lang + page} ${width} ${theme}: no code block in a card was found`);
      for (const f of m.out) problems.push(`${lang + page} ${width} ${theme}: ${f}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
