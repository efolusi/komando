// A search or text field shows one focus ring, on the outer field; the inner input draws none, and focus stays
// visible. The site's only field is the docs search (docs home); it is reached with Tab like a keyboard user does.
// The focused field shows exactly one line: across its left edge at mid height one colour run that is neither the page
// nor the field ground, and no edge inside the ring at all (the field's own border and shadow and every nested
// element's turn transparent). English and Indonesian, light and dark, 1440 and 390.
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

async function open(b, url, width, theme) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`document.fonts.ready.then(() => true)`);
}
const skip = chrome ? false : 'no Chrome on this machine (set CHROME)';

// Colours along a row of a screenshot, from x0 to x1 at y, read in the page (the PNG is decoded by the browser).
async function rowPixels(b, x0, x1, y) {
  const { data } = await b.send('Page.captureScreenshot', { format: 'png' });
  return b.evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,${data}'; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return [...Array(${x1 - x0}).keys()].map((i) => [...g.getImageData(${x0} + i, ${y}, 1, 1).data].slice(0, 3)); })()`);
}
// The shadows of a computed box-shadow that can be seen: alpha above 0 and a spread or blur of at least 0.5 px. A shadow
// still fading out of a transition (alpha 0, sizes near 0) is none. Runs in Node (unit case below) and in the page.
function visibleShadows(value) {
  if (!value || value === 'none') return [];
  return value.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => {
    const color = /rgba?\(([^)]*)\)/.exec(s);
    const parts = color ? color[1].split(',').map((v) => parseFloat(v)) : [0, 0, 0, 1];
    const alpha = parts.length > 3 ? parts[3] : 1;
    const lengths = s.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.e+-]+px/g) || [];
    const [, , blur = 0, spread = 0] = lengths.map((v) => parseFloat(v));
    return alpha > 0 && (Math.abs(spread) >= 0.5 || blur >= 0.5);
  });
}

// every edge inside the ring, the field's own and every nested element's: a visible border side or a visible shadow
const EDGES = `(() => { const visibleShadows = ${visibleShadows.toString()};
  return [document.querySelector('.search'), ...document.querySelectorAll('.search *')].flatMap((e) => {
    const cs = getComputedStyle(e); const out = []; const name = e.className || e.tagName.toLowerCase();
    for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && !/rgba\\(.*,\\s*0\\)|transparent/.test(cs['border' + s + 'Color'])) out.push(name + ' border-' + s.toLowerCase() + ' ' + cs['border' + s + 'Color']);
    for (const sh of visibleShadows(cs.boxShadow)) out.push(name + ' box-shadow ' + sh);
    return out; }); })()`;
// wait until no transition runs on the field or inside it
const SETTLED = `(async () => { for (let i = 0; i < 40; i++) { if (!document.querySelector('.search').getAnimations({ subtree: true }).some((x) => x.playState === 'running')) return true; await new Promise((ok) => setTimeout(ok, 50)); } return false; })()`;

test('a visible shadow counts as an edge; a shadow fading out of its transition does not', () => {
  assert.deepEqual(visibleShadows('rgb(58, 50, 42) 0px 0px 0px 1px'), ['rgb(58, 50, 42) 0px 0px 0px 1px']);
  assert.equal(visibleShadows('rgba(46, 41, 34, 0.04) 0px 1px 2px 0px, rgba(46, 41, 34, 0.05) 0px 2px 8px 0px').length, 2);
  assert.deepEqual(visibleShadows('rgba(58, 50, 42, 0) 0px 0px 0px 8.91852e-05px'), []);
  assert.deepEqual(visibleShadows('rgba(46, 41, 34, 0) 0px 9.0971e-05px 0.000181942px 0px, rgba(46, 41, 34, 0) 0px 0.000181942px 0.000727768px 0px'), []);
  assert.deepEqual(visibleShadows('rgb(255, 0, 0) 0px 0px 0px 0.2px'), []);
  assert.deepEqual(visibleShadows('none'), []);
});

const near = (a, b, tol = 12) => a.every((v, i) => Math.abs(v - b[i]) <= tol);

test('the focused docs search shows exactly one line, light and dark, in both languages, at 1440 and 390', { skip, timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/docs/', '/id/docs/']) {
      for (const width of [1440, 390]) {
        for (const theme of ['light', 'dark']) {
          const at = `${page} ${width} ${theme}`;
          await open(b, origin + page, width, theme);
          const box = await b.evaluate(`(() => { const f = document.querySelector('.search'); if (!f) return null;
            f.scrollIntoView({ block: 'center' }); f.querySelector('input').focus({ focusVisible: true });
            const r = f.getBoundingClientRect(); const rgb = (c) => c.match(/\\d+/g).slice(0, 3).map(Number);
            return { l: Math.round(r.left), y: Math.round(r.top + r.height / 2), field: rgb(getComputedStyle(f).backgroundColor),
              page: rgb(getComputedStyle(document.body).backgroundColor) }; })()`);
          if (!box) { problems.push(`${at}: no docs search`); continue; }
          if (!(await b.evaluate(SETTLED))) problems.push(`${at}: a transition on the field never ended`);
          const edges = await b.evaluate(EDGES);
          if (edges.length) problems.push(`${at}: edges inside the ring: ${edges.join('; ')}`);
          const row = await rowPixels(b, Math.max(0, box.l - 12), box.l + 12, box.y);
          // runs of pixels that are neither the page nor the field ground
          let runs = 0;
          let inRun = false;
          for (const p of row) {
            const other = !near(p, box.page) && !near(p, box.field);
            if (other && !inRun) runs++;
            inRun = other;
          }
          if (runs !== 1) problems.push(`${at}: ${runs} lines across the focused field's left edge, not 1: ${JSON.stringify(row)}`);
        }
      }
    }
    assert.deepEqual(problems, []);
    // the check is strict: a planted 1 px visible shadow on an inner element of the focused field is caught, light and dark
    for (const theme of ['light', 'dark']) {
      await open(b, origin + '/docs/', 1440, theme);
      await b.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '.pg-docs .search:focus-within kbd{box-shadow:0 0 0 1px rgb(58,50,42)!important}'; document.head.append(s);
        const f = document.querySelector('.search'); f.scrollIntoView({ block: 'center' }); f.querySelector('input').focus({ focusVisible: true }); })()`);
      await b.evaluate(SETTLED);
      const planted = await b.evaluate(EDGES);
      assert.ok(planted.some((e) => e.startsWith('kbd box-shadow')), `${theme}: the planted inner shadow was not caught: ${JSON.stringify(planted)}`);
    }
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
