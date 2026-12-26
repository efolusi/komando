// The header has one download control: the filled button labelled "Download" ("Unduh" in Indonesian). The page
// links have no Download link, in the bar and in the phone menu. Home, pricing, docs home and a docs page, English
// and Indonesian, light and dark, 1440 (the bar) and 390 (the menu).
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const PAGES = ['/', '/pricing/', '/docs/', '/docs/cli/vpn/'];
const LABEL = { '': 'Download', '/id': 'Unduh' };

const COUNT = (scope) => `(() => {
  const root = document.querySelector(${JSON.stringify(scope)});
  const shown = (e) => e.getBoundingClientRect().width > 0;
  const toDownload = [...root.querySelectorAll('a')].filter((a) => shown(a) && /\\/download\\/$/.test(new URL(a.href).pathname));
  return toDownload.map((a) => ({ text: a.textContent.trim(), filled: a.classList.contains('btn-primary'), nav: !!a.closest('nav') }));
})()`;

const chrome = findChrome();

test('the header has one download control, the filled button, and no Download page link', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of PAGES) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      const tag = `${lang + page} ${width} ${theme}`;
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + lang + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      let scope = '.site-header';
      if (width === 390) {
        await b.evaluate(`document.querySelector('.menu-btn').click()`);
        await sleep(300);
        scope = '#mnav';
      }
      const links = await b.evaluate(COUNT(scope));
      if (links.length !== 1) problems.push(`${tag}: ${links.length} download controls in ${scope === '#mnav' ? 'the menu' : 'the bar'}`);
      for (const l of links) {
        if (l.nav) problems.push(`${tag}: a Download link among the page links`);
        if (!l.filled) problems.push(`${tag}: the download control "${l.text}" is not the filled button`);
        if (l.text !== LABEL[lang]) problems.push(`${tag}: the download button says "${l.text}", not "${LABEL[lang]}"`);
      }
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
