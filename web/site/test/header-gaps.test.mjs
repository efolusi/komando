// The header bar in headless Chrome: the menu stands 32 px after the wordmark, the tools stand at the right, and nothing in
// the bar touches or leaves it, at 1440, 1024, 900 (the narrowest open bar), 899 and 820, (900 px is this site's measured
// width: the Indonesian bar overflows at 890 px with the standard's gaps; probe 2026-12-26; the standard's floor is
// 860 px; re-probe when the nav words or sizes change) in both languages, on a
// marketing page and a docs page; Tab goes through the bar in reading order: the mark, the page links, language, theme,
// GitHub, Download.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const PAGES = ['/', '/pricing/', '/docs/cli/servers/', '/id/', '/id/pricing/', '/id/docs/cli/servers/'];
// the visible parts of the bar, left to right, with their boxes
const BAR = `(() => {
  const wrap = document.querySelector('.site-header > .wrap');
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const parts = [...wrap.querySelectorAll(':scope > .logo, :scope > .nav > a, :scope > .head-actions > *')].filter(shown)
    .map((e) => ({ name: e.className || e.textContent.trim(), ...box(e) }));
  const w = box(wrap);
  return { wrap: w, parts, nav: shown(wrap.querySelector('.nav')) };
})()`;

test('the header menu stands 32 px after the wordmark, the tools at the right, and nothing in the bar touches', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const w of [1440, 1024, 900, 899, 820]) for (const page of PAGES) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: false });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.fonts.ready.then(() => true)`);
      const { wrap, parts, nav } = await b.evaluate(BAR);
      const tag = `${page} ${w}`;
      for (const p of parts) if (p.l < wrap.l - 0.5 || p.r > wrap.r + 0.5) problems.push(`${tag}: ${p.name} leaves the bar`);
      for (let i = 1; i < parts.length; i++) {
        const gap = parts[i].l - parts[i - 1].r;
        if (gap < 2) problems.push(`${tag}: ${parts[i - 1].name} and ${parts[i].name} ${gap < 0 ? 'overlap' : 'touch'} (${gap.toFixed(1)} px)`);
      }
      const links = parts.filter((p) => p.name === '' || !/logo|head-|btn|menu-btn/.test(p.name));
      if (w < 900 && nav) problems.push(`${tag}: the links still show below 900 px`);
      if (w >= 900) {
        if (!nav) problems.push(`${tag}: the menu is folded`);
        const first = links[0];
        const gap = first ? first.l - parts[0].r : NaN;
        if (Math.abs(gap - 32) > 0.5) problems.push(`${tag}: the menu starts ${gap.toFixed(1)} px after the wordmark, not 32`);
        const tools = parts.find((p) => p.name.split(' ')[0] === 'head-lang');
        const last = links[links.length - 1];
        if (tools.l - last.r < 32 - 0.5) problems.push(`${tag}: ${(tools.l - last.r).toFixed(1)} px between the menu and the tools`);
      }
      const end = parts[parts.length - 1];
      if (Math.abs(end.r - wrap.r) > 0.5) problems.push(`${tag}: the tools end ${(wrap.r - end.r).toFixed(1)} px before the bar's right edge`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('Tab goes through the header in reading order: the mark, the page links, language, theme, GitHub, Download', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    for (const page of ['/', '/id/']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 800, deviceScaleFactor: 1, mobile: false });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      const seen = [];
      for (let i = 0; i < 14; i++) {
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        const s = await b.evaluate(`(() => { const a = document.activeElement; if (!a.closest('header, .skip')) return null;
          return a.matches('.skip') ? 'skip' : a.matches('.logo') ? 'logo' : a.closest('.nav') ? 'page' : a.matches('.head-lang') ? 'language'
            : a.matches('.head-theme') ? 'theme' : a.matches('.head-gh') ? 'GitHub' : a.matches('.btn-primary') ? 'Download' : a.className; })()`);
        if (s === null) break;
        seen.push(s);
      }
      assert.deepEqual(seen, ['skip', 'logo', 'page', 'page', 'page', 'page', 'language', 'theme', 'GitHub', 'Download'], page);
    }
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
