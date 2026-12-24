// Commands, flags and addresses on the pages in headless Chrome: a line of code breaks only at a space, after a "/" or
// at a "|" (or after a "." in a word of more than 20 characters, a long host name), never inside a word or a flag (the install line once broke as ".../sgnd/k" + "omando/main/install.sh", and
// --dry-run as "--" + "dry-run"), and no unbreakable piece sticks out of its block, at 1440 and 390, in both languages:
// the home page (its typed session after a step button too), download, security, the docs home and docs pages built by
// scripts/docsgen and docs/build_apps.py. Code that keeps its lines (white-space: pre, nowrap) scrolls in its own box
// and is not measured here.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const PAGES = ['/', '/download/', '/security/', '/docs/', '/docs/cli/commands/', '/docs/cli/databases/',
  '/docs/cli/error-codes/', '/docs/desktop/add-a-connection/', '/id/', '/id/download/', '/id/security/',
  '/id/docs/cli/databases/', '/id/docs/desktop/add-a-connection/'];

// Every soft line break inside a code element whose characters on both sides are not a space, "/" or "|".
const BREAKS = `(() => {
  const free = (c) => /[\\s/|]/.test(c);
  const SEL = 'code, pre, kbd, samp, .code, .cmd';
  const block = (n) => { let e = n.parentElement; while (e && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; return e; };
  const bad = [];
  for (const el of document.querySelectorAll(SEL)) {
    if (el.parentElement.closest(SEL) || !el.getClientRects().length) continue;
    const ws = getComputedStyle(el).whiteSpace;
    if (ws === 'pre' || ws === 'nowrap') continue;
    const chars = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (n.parentElement.closest('button, .sr-only, [aria-hidden=true]')) continue;
      const home = block(n);
      for (let i = 0; i < n.data.length; i++) {
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const box = [...r.getClientRects()].find((x) => x.width > 0);
        chars.push({ c: n.data[i], box, home });
      }
    }
    const text = chars.map((x) => x.c).join('');
    // a "." may end a line inside a word of more than 20 characters
    const longWord = (at) => { let a = at, z = at; while (a > 0 && !/\\s/.test(text[a - 1])) a--; while (z < text.length && !/\\s/.test(text[z])) z++; return z - a > 20; };
    let last = null; let gap = '';
    for (const [at, ch] of chars.entries()) {
      if (!ch.box) { gap += ch.c; continue; }
      if (last && last.home === ch.home && ch.box.top > last.box.top + last.box.height / 2 && !free(last.c) && !free(ch.c) && ![...gap].some(free) && !(last.c === '.' && longWord(at))) {
        bad.push(JSON.stringify(text.slice(Math.max(0, at - 20), at) + ' | ' + text.slice(at, at + 12)));
      }
      last = ch; gap = '';
    }
  }
  return bad;
})()`;

// Every unbreakable piece whose right edge passes the right edge of its block (outside a box that scrolls).
const OUTSIDE = `(() => {
  const bad = [];
  for (const nb of document.querySelectorAll('.nb')) {
    if (!nb.getClientRects().length) continue;
    let e = nb.parentElement; let scrolls = false;
    while (e && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement;
    for (let a = nb.parentElement; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) scrolls = true;
    if (scrolls) continue;
    const r = nb.getBoundingClientRect(); const box = e.getBoundingClientRect();
    if (r.right > box.right + 1) bad.push(nb.textContent + ' passes by ' + Math.round(r.right - box.right) + ' px');
  }
  return bad;
})()`;

async function open(b, url, width, reduce) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`document.fonts.ready.then(() => true)`);
}

test('code breaks only at a space, a "/", a "|" or the "." of a long word, and no piece sticks out, at 1440 and 390', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 300000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const width of [1440, 390]) for (const page of PAGES) {
      await open(b, origin + page, width, true);
      for (const x of await b.evaluate(BREAKS)) problems.push(`${page} ${width}: breaks inside ${x}`);
      for (const x of await b.evaluate(OUTSIDE)) problems.push(`${page} ${width}: ${x}`);
    }
    // the typed session puts each command's pieces back when a step button shows it
    for (const page of ['/', '/id/']) {
      await open(b, origin + page, 390, false);
      const COUNT = `document.querySelectorAll('#session-cmd .cmd .nb').length`;
      const before = await b.evaluate(COUNT); // the session is below the screen: nothing typed yet
      await b.evaluate(`(document.querySelector('#session-cmd').scrollIntoView(), new Promise((r) => setTimeout(r, 600)))`);
      await b.evaluate(`document.querySelectorAll('.step-go')[3].click()`);
      await sleep(200);
      const pieces = await b.evaluate(COUNT);
      if (before < 5 || pieces !== before) problems.push(`${page} 390: the session had ${before} pieces and ${pieces} after a step button`);
      for (const x of await b.evaluate(BREAKS)) problems.push(`${page} 390 after a step: breaks inside ${x}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
