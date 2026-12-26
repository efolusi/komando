// A tag that belongs to a list row sits inside the row's hover ground, never under or across its edge: the home
// page's app rows and their Coming soon badge (hovered), the docs search results and their group tag, and the docs
// topic cards and their badges. English and Indonesian, light and dark, 1440 and 390.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

// [page, row, tag, how the row shows its ground]
const ROWS = [
  ['/', '.pg-home .suite-item', '.badge', 'hover'],
  ['/docs/', '.search-pop [role="option"]:not([hidden])', '.o-g', 'search'],
  ['/docs/desktop/', '.g-card', '.ef-badge', 'hover'],
];

const INSIDE = (row, tag) => `(() => {
  const out = [];
  let rows = 0;
  for (const r of document.querySelectorAll(${JSON.stringify(row)})) {
    const box = r.getBoundingClientRect();
    if (!box.width) continue;
    rows++;
    for (const t of r.querySelectorAll(${JSON.stringify(tag)})) {
      const q = t.getBoundingClientRect();
      if (!q.width) continue;
      if (q.left < box.left - 1 || q.right > box.right + 1 || q.top < box.top - 1 || q.bottom > box.bottom + 1)
        out.push((r.textContent.trim().slice(0, 24)) + ': the tag (' + q.left.toFixed(0) + ',' + q.top.toFixed(0) + ' to ' + q.right.toFixed(0) + ',' + q.bottom.toFixed(0) + ') leaves its row (' + box.left.toFixed(0) + ',' + box.top.toFixed(0) + ' to ' + box.right.toFixed(0) + ',' + box.bottom.toFixed(0) + ')');
    }
  }
  return { rows, out };
})()`;

const chrome = findChrome();

test('a list row\'s tag stays inside the row\'s ground', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    const seen = new Set();
    for (const [page, row, tag, how] of ROWS) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      const tagName = `${lang + page} ${width} ${theme}`;
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + lang + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      if (how === 'search') {
        await b.evaluate(`document.querySelector('.pg-docs .search input').focus()`);
        await b.send('Input.insertText', { text: 'vpn' });
        await sleep(300);
        // the first result is the selected one, its ground drawn
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
        await sleep(100);
      }
      const rows = await b.evaluate(`[...document.querySelectorAll(${JSON.stringify(row)})].filter((r) => r.getBoundingClientRect().width).map((r) => { r.scrollIntoView({ block: 'center' }); const q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }).slice(0, 12)`);
      const found = [];
      let measured = 0;
      if (how === 'hover') {
        for (let i = 0; i < rows.length; i++) {
          // hover each row in turn: the ground moves with the hover, so the tag is measured against the hovered row
          const at = await b.evaluate(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(row)})].filter((e) => e.getBoundingClientRect().width)[${i}]; r.scrollIntoView({ block: 'center' }); const q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; })()`);
          await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at[0], y: at[1] });
          await sleep(300);
          const m = await b.evaluate(INSIDE(row, tag));
          measured = Math.max(measured, m.rows);
          found.push(...m.out);
        }
      } else {
        const m = await b.evaluate(INSIDE(row, tag));
        measured = m.rows;
        found.push(...m.out);
      }
      if (measured) seen.add(row);
      for (const f of new Set(found)) problems.push(`${tagName}: ${f}`);
    }
    // the docs topic cards carry badges only while a released platform has parts coming; until then they are rows
    // without a tag, measured all the same
    assert.deepEqual(ROWS.map(([, r]) => r).filter((r) => !seen.has(r)), [], 'rows never measured');
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
