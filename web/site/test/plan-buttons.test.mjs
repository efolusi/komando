// The four plan buttons of the pricing page share one line wherever the cards sit in one row: a price in words
// ("Talk to us") is smaller than a number, and once lifted the license card's button 17 px above the others.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();

test('the plan buttons and dividers in one row have the same top, within 1 px, in both languages and themes', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 240000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const problems = [];
  let rows = 0;
  let b;
  try {
    b = await browser(chrome);
    for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: `${origin}${lang}/pricing/` });
      await sleep(600);
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      const cards = await b.evaluate(`[...document.querySelectorAll('.pg-pricing .plan')].map((p) => ({ card: p.getBoundingClientRect().top, btn: p.querySelector(':scope > .btn').getBoundingClientRect().top, rule: p.querySelector(':scope > ul').getBoundingClientRect().top }))`);
      // cards in one row: the same card top
      const byRow = new Map();
      for (const c of cards) { const k = Math.round(c.card); byRow.set(k, [...(byRow.get(k) || []), c]); }
      for (const row of byRow.values()) {
        if (row.length < 2) continue;
        rows++;
        for (const [part, what] of [['btn', 'button tops'], ['rule', 'dividers']]) {
          const tops = row.map((c) => c[part]);
          const spread = Math.max(...tops) - Math.min(...tops);
          if (spread > 1) problems.push(`${lang || '/'}pricing ${width} ${theme}: the ${what} differ by ${spread.toFixed(1)} px (${tops.map((t) => t.toFixed(1)).join(', ')})`);
        }
      }
    }
  } finally {
    if (b) await b.close();
    server.close();
  }
  assert.ok(rows >= 4, `only ${rows} rows of cards side by side were found`);
  assert.deepEqual(problems, []);
});
