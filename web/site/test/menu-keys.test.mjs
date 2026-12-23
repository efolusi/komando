// The docs side menu and "On this page" walked with real Tab presses in headless Chrome: when Tab scrolls a list, the
// focused row and its 4 px focus ring stay whole inside the list's visible box, at the top and at the bottom too.
// It needs Chrome: set CHROME to its path, or it looks in the usual places (macOS app, google-chrome, chromium).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const RING = 4;

// how many px of the focused row's ring fall outside its list's visible box; null when focus is not in the list
const MEASURE = (list) => `(() => {
  const a = document.activeElement, box = document.querySelector(${JSON.stringify(list)});
  if (!a || !box || !box.contains(a) || a.tagName !== 'A') return null;
  const r = a.getBoundingClientRect(), b = box.getBoundingClientRect();
  const top = b.top + box.clientTop, bottom = top + box.clientHeight;
  return { text: a.textContent.trim().slice(0, 40), above: Math.max(0, top - (r.top - ${RING})), below: Math.max(0, (r.bottom + ${RING}) - bottom),
    scrolls: box.scrollHeight > box.clientHeight };
})()`;

async function walk(b, url, width, height, list, theme) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`(async () => { document.documentElement.setAttribute('data-theme', '${theme}'); await document.fonts.ready; })()`);
  const cut = []; let seen = 0; let scrolled = false;
  const key = async (shift) => {
    const mod = shift ? 8 : 0;
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: mod });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: mod });
    await sleep(30);
    const m = await b.evaluate(MEASURE(list));
    if (!m) return false;
    seen++; scrolled ||= m.scrolls;
    if (m.above > 0.5 || m.below > 0.5) cut.push(`${m.text}: ${m.above.toFixed(1)} px above, ${m.below.toFixed(1)} px below`);
    return true;
  };
  // down through the list, then back up through it
  let inList = false;
  for (let i = 0; i < 160; i++) { const now = await key(false); if (inList && !now) break; inList ||= now; }
  for (let i = 0; i < 160; i++) { const now = await key(true); if (!now && i > 2) break; }
  return { cut, seen, scrolled };
}

const chrome = findChrome();

test('Tab through the docs side menu and "On this page": every focused row and its ring stay whole when the list scrolls', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const runs = [];
    for (const theme of ['light', 'dark']) {
      for (const [w, h] of [[1440, 900], [1024, 768]]) {
        for (const page of ['/docs/cli/answers/', '/id/docs/cli/answers/']) runs.push([`${origin}${page}`, w, h, '.g-side', theme]);
      }
      runs.push([`${origin}/docs/cli/servers/`, 1440, 400, '.g-article > .g-toc', theme]);
    }
    const problems = [];
    for (const run of runs) {
      const r = await walk(b, ...run);
      if (process.env.MENU_KEYS_LOG) console.log(`${run[0].replace(origin, '')} ${run[1]}x${run[2]} ${run[4]}: ${r.seen} focused rows, scrolls ${r.scrolled}, cut ${r.cut.length}`);
      assert.ok(r.seen >= 10, `${run.slice(0, 4).join(' ')}: Tab reached only ${r.seen} rows`);
      assert.ok(r.scrolled, `${run.slice(0, 4).join(' ')}: the list does not scroll at this size, so the case is not tested`);
      for (const c of r.cut) problems.push(`${run[0].replace(origin, '')} ${run[1]}x${run[2]} ${run[4]}: ${c}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
