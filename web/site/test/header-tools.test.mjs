// In headless Chrome: the header's tools behave as they look. Download is as tall as the three boxed tools at every
// width it shows; the menu button has their boxed look; the theme button's tooltip follows its name after a click;
// a docs table wider than its box fades at the right until it is scrolled to its end.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'no Chrome on this machine (set CHROME)';

async function open(b, url, width) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`document.fonts.ready.then(() => true)`);
}

test('the header tools: Download as tall as the boxed tools, the menu button boxed like them, the theme tooltip following its name', { skip, timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/', '/id/', '/docs/cli/servers/']) {
      await open(b, origin + page, 1440);
      const h = await b.evaluate(`[...document.querySelectorAll('.head-actions > *')].filter((e) => e.getClientRects().length).map((e) => [e.className, Math.round(e.getBoundingClientRect().height)])`);
      for (const [cls, height] of h) if (height !== 44) problems.push(`${page} 1440: ${cls} is ${height} px tall, not 44`);
      // the theme button: its tooltip is its name, before and after a click
      const before = await b.evaluate(`(() => { const e = document.querySelector('.head-theme'); return [(e.querySelector('.sr-only') ? [...e.querySelectorAll('.sr-only')].filter((x) => x.getClientRects().length).map((x) => x.textContent).join(' | ') : (e.getAttribute('aria-label') || e.textContent.trim())), (e.dataset.tip || getComputedStyle(e, '::after').content.replace(/^"|"$/g, '') || null)]; })()`);
      if (before[0] !== before[1]) problems.push(`${page}: the theme tooltip "${before[1]}" is not its name "${before[0]}"`);
      await b.evaluate(`document.querySelector('.head-theme').click()`);
      await sleep(150);
      const after = await b.evaluate(`(() => { const e = document.querySelector('.head-theme'); return [(e.querySelector('.sr-only') ? [...e.querySelectorAll('.sr-only')].filter((x) => x.getClientRects().length).map((x) => x.textContent).join(' | ') : (e.getAttribute('aria-label') || e.textContent.trim())), (e.dataset.tip || getComputedStyle(e, '::after').content.replace(/^"|"$/g, '') || null)]; })()`);
      if (after[0] === before[0]) problems.push(`${page}: the theme button's name did not change on a click`);
      if (after[0] !== after[1]) problems.push(`${page}: after a click the theme tooltip "${after[1]}" is not its name "${after[0]}"`);
      await b.evaluate(`document.querySelector('.head-theme').click()`);
      // the menu button at a phone width: the same box as the theme button
      await open(b, origin + page, 390);
      const look = await b.evaluate(`(() => { const st = (e) => { const s = getComputedStyle(e); return [s.height, s.borderTopWidth, s.borderTopColor, s.backgroundColor, s.borderTopLeftRadius].join(' '); }; return [st(document.querySelector('.menu-btn')), st(document.querySelector('.head-theme'))]; })()`);
      if (look[0] !== look[1]) problems.push(`${page} 390: the menu button (${look[0]}) is not boxed like the theme button (${look[1]})`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('a docs table wider than its box fades at the right until it is scrolled to its end', { skip, timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    await open(b, origin + '/docs/cli/output/', 390);
    const state = () => b.evaluate(`(() => { const box = [...document.querySelectorAll('.d-tablebox')].find((x) => x.classList.contains('is-wide')); if (!box) return null; const fade = getComputedStyle(box, '::after').content; return { atEnd: box.classList.contains('at-end'), fade }; })()`);
    const first = await state();
    assert.ok(first, 'no wide table found on the output page at 390 px');
    assert.equal(first.atEnd, false, 'a wide table starts scrolled to its end');
    assert.notEqual(first.fade, 'none', 'a wide table shows no fade before it is scrolled');
    await b.evaluate(`(() => { const t = [...document.querySelectorAll('.d-tablebox.is-wide')][0].querySelector('.d-table'); t.scrollLeft = t.scrollWidth; t.dispatchEvent(new Event('scroll')); })()`);
    await sleep(100);
    const last = await b.evaluate(`(() => { const box = [...document.querySelectorAll('.d-tablebox.is-wide')][0]; return { atEnd: box.classList.contains('at-end'), fade: getComputedStyle(box, '::after').content }; })()`);
    assert.equal(last.atEnd, true, 'scrolled to its end, the table is not marked at-end');
    assert.equal(last.fade, 'none', 'scrolled to its end, the table still shows a fade');
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
