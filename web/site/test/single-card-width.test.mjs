// A group with one card draws it as a box like the others, not full width: cards of one kind on a page are one
// width, within 1 px, whatever the size of their group (the docs topic groups, the plans, the apps, compare's
// "not for" cards). A kind is the card's classes less its state (lift, pop, on); a kind with one card on a page has
// nothing to match and is left out. English and Indonesian, light and dark, 1440 and 390.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const PAGES = ['/', '/pricing/', '/compare/', '/download/', '/docs/', '/docs/cli/', '/docs/desktop/', '/docs/mobile/'];

const MEASURE = `(() => {
  const kinds = new Map();
  for (const c of document.querySelectorAll('.card, .g-card')) {
    const r = c.getBoundingClientRect();
    if (!r.width) continue;
    const kind = [...c.classList].filter((k) => !['lift', 'pop', 'on', 'in'].includes(k)).sort().join('.');
    if (!kinds.has(kind)) kinds.set(kind, []);
    kinds.get(kind).push({ w: r.width, name: (c.querySelector('h2, h3, .g-card__title') || c).textContent.trim().slice(0, 24) });
  }
  const out = [];
  let compared = 0;
  for (const [kind, cards] of kinds) {
    if (cards.length < 2) continue;
    compared++;
    const ws = cards.map((c) => c.w);
    if (Math.max(...ws) - Math.min(...ws) > 1) {
      const wide = cards.reduce((a, c) => (c.w > a.w ? c : a));
      out.push(kind + ': "' + wide.name + '" is ' + wide.w.toFixed(0) + ' px, its kind ' + Math.min(...ws).toFixed(0) + ' px');
    }
  }
  return { compared, out };
})()`;

const chrome = findChrome();

test('cards of one kind on a page are one width, a group of one included', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 240000 }, async () => {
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
      if (!m.compared) problems.push(`${lang + page} ${width} ${theme}: no card kind with two cards to compare`);
      for (const f of m.out) problems.push(`${lang + page} ${width} ${theme}: ${f}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
