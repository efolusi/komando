// GitHub in the header is the icon alone, in the theme button's exact box (height, width, radius, border, icon
// size), with equal gaps between the header tools; its name is "GitHub" in both languages (the header standard), and it shows as a tooltip on
// keyboard focus as well as on hover. On a phone the bar folds GitHub into the menu, where its button is at least
// 44 px tall. English and Indonesian, light and dark, at 1280 (the bar) and 390 (the menu).
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

// the header standard: "GitHub" in both languages
const NAME = { '/': 'GitHub', '/id/': 'GitHub' };

const BAR = `(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    const icon = [...e.querySelectorAll('svg')].map((s) => s.getBoundingClientRect()).find((r) => r.width > 0);
    return { w: r.width, h: r.height, left: r.left, right: r.right, radius: parseFloat(cs.borderTopLeftRadius), border: parseFloat(cs.borderTopWidth), iw: icon ? icon.width : 0, ih: icon ? icon.height : 0 }; };
  const gh = document.querySelector('.site-header .head-gh');
  const tools = [...document.querySelectorAll('.site-header .head-actions > *')].filter((e) => e.getBoundingClientRect().width > 0);
  const gaps = tools.slice(1).map((e, i) => e.getBoundingClientRect().left - tools[i].getBoundingClientRect().right);
  return { gh: box(gh), theme: box(document.querySelector('.site-header .head-theme')), gaps, name: gh.getAttribute('aria-label'), text: gh.textContent.trim(), title: gh.getAttribute('title') };
})()`;

const chrome = findChrome();

test('GitHub in the header sits in the theme button\'s box, is named in the page\'s language, and shows its name on focus', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of Object.keys(NAME)) for (const theme of ['light', 'dark']) for (const width of [1280, 390]) {
      const tag = `${page} ${width} ${theme}`;
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      if (width === 390) {
        // the bar folds GitHub into the menu; there its button is a 44 px tap target
        const shown = await b.evaluate(`document.querySelector('.site-header .head-gh').getBoundingClientRect().width`);
        if (shown > 0) problems.push(`${tag}: GitHub shows in the bar on a phone`);
        await b.evaluate(`document.querySelector('.menu-btn').click()`);
        await sleep(200);
        const h = await b.evaluate(`(() => { const a = [...document.querySelectorAll('#mnav a')].find((x) => x.href.startsWith('https://github.com/')); return a ? a.getBoundingClientRect().height : 0; })()`);
        if (!(h >= 44)) problems.push(`${tag}: the menu's GitHub button is ${h} px tall, not 44`);
        continue;
      }
      const m = await b.evaluate(BAR);
      for (const k of ['w', 'h', 'radius', 'border', 'iw', 'ih']) if (Math.abs(m.gh[k] - m.theme[k]) > 1) problems.push(`${tag}: GitHub ${k} ${m.gh[k]} px, the theme button ${m.theme[k]} px`);
      if (Math.max(...m.gaps) - Math.min(...m.gaps) > 1) problems.push(`${tag}: the gaps between the header tools differ: ${m.gaps.map((g) => g.toFixed(1)).join(', ')} px`);
      if (m.text) problems.push(`${tag}: GitHub shows a word (${m.text})`);
      if (m.name !== NAME[page]) problems.push(`${tag}: GitHub is named "${m.name}", not "${NAME[page]}"`);
      // keyboard focus: Tab until GitHub has it, then its tooltip shows its name
      let at = false;
      for (let i = 0; i < 20 && !at; i++) {
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        at = await b.evaluate(`document.activeElement && document.activeElement.matches('.head-gh')`);
      }
      if (!at) { problems.push(`${tag}: Tab never reaches GitHub`); continue; }
      await sleep(250);
      const tip = await b.evaluate(`(() => { const cs = getComputedStyle(document.activeElement, '::after'); return { shown: cs.visibility === 'visible' && Number(cs.opacity) > 0.9, text: cs.content }; })()`);
      if (!tip.shown) problems.push(`${tag}: no tooltip on keyboard focus`);
      if (tip.text !== JSON.stringify(NAME[page])) problems.push(`${tag}: the tooltip says ${tip.text}, not "${NAME[page]}"`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
