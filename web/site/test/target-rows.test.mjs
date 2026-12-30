// The rows of "Every target, one way to name it": each kind's names sit on one line, and every row is the same height,
// at 1440 and at 390, in both languages and themes. Measured in a real browser, never by eye.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();

const MEASURE = `(() => [...document.querySelectorAll('#targets .kind')].map((k) => {
  const list = k.querySelector('.who-list');
  const kids = [...list.children].filter((e) => e.getClientRects().length);
  const tops = kids.map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2));
  const range = document.createRange(); range.selectNodeContents(k.querySelector('b a').firstChild);
  const nameLines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
  return { name: k.querySelector('b').textContent.trim(), height: k.getBoundingClientRect().height,
    lines: new Set(tops).size, spread: Math.max(...tops) - Math.min(...tops), nameTall: nameLines > 1,
    over: list.scrollWidth > list.clientWidth + 1,
    marks: [...list.querySelectorAll('.named')].filter((e) => e.getClientRects().length).map((e) => !!e.querySelector('svg')) };
}))()`;

test('every target row is one line, marks all its names or none, and every row is the same height, at 1440 and 390', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 240000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const problems = [];
  let b;
  try {
    b = await browser(chrome);
    for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: `${origin}${lang}/` });
      await sleep(600);
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      const rows = await b.evaluate(MEASURE);
      const at = `${lang || '/'} ${width} ${theme}`;
      if (rows.length < 10) problems.push(`${at}: ${rows.length} rows`);
      for (const r of rows) {
        if (r.spread > 2) problems.push(`${at}: ${r.name} takes more than one line (${r.spread} px between its parts)`);
        if (r.over) problems.push(`${at}: ${r.name} runs past its column`);
        if (r.nameTall) problems.push(`${at}: the name ${r.name} wraps`);
        if (new Set(r.marks).size > 1) problems.push(`${at}: ${r.name} mixes names with and without a mark`);
      }
      const hs = rows.map((r) => r.height);
      if (Math.max(...hs) - Math.min(...hs) > 1) problems.push(`${at}: row heights differ (${hs.map((h) => h.toFixed(1)).join(', ')})`);
    }
  } finally {
    if (b) await b.close();
    server.close();
  }
  assert.deepEqual(problems, []);
});
