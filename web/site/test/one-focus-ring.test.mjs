// A search or text field shows one focus ring, on the outer field; the inner input draws none, and focus stays
// visible. The site's only field is the docs search (docs home); it is reached with Tab like a keyboard user does.
// English and Indonesian, light and dark, 1440 and 390.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const FIELDS = [['/docs/', '.pg-docs .search']];

const RINGS = (field) => `(() => {
  const f = document.querySelector(${JSON.stringify(field)});
  const ringed = [f, ...f.querySelectorAll('*')].filter((e) => {
    const cs = getComputedStyle(e);
    const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
    // a focus ring drawn as a shadow: Meridian's --focus-ring is a spread shadow; a soft drop shadow is not a ring
    const ring = cs.boxShadow !== 'none' && /\\s0px\\s0px\\s0px\\s[1-9]/.test(cs.boxShadow);
    return (outline || ring) && e.getBoundingClientRect().width > 0;
  });
  return { rings: ringed.map((e) => e === f ? 'the field' : e.tagName.toLowerCase()), focused: f.contains(document.activeElement) };
})()`;

const chrome = findChrome();

test('a field shows one focus ring, on the outer field', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const [page, field] of FIELDS) for (const lang of ['', '/id']) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      const tag = `${lang + page} ${width} ${theme}`;
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + lang + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      let m = { focused: false };
      for (let i = 0; i < 40 && !m.focused; i++) {
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        m = await b.evaluate(RINGS(field));
      }
      if (!m.focused) { problems.push(`${tag}: Tab never reaches the field`); continue; }
      await sleep(250);
      m = await b.evaluate(RINGS(field));
      if (m.rings.length !== 1 || m.rings[0] !== 'the field') problems.push(`${tag}: focus rings on ${m.rings.length ? m.rings.join(', ') : 'nothing'}, not on the field alone`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
