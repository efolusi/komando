// The home page's three caller cards ("You, at a terminal", "A script or a CI job", "Your AI agent"): each dark
// block holds komando's real output, read from sgnd/komando at the release the home page names, and in a row of
// three the cards are the same height and each block starts the same distance under its two lines of text.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

// The blocks hold the CLI's words; a no-break space (\u00a0) inside a drawn button keeps it on one line at
// 1024 px, where the cards are narrow. The script card's JSON is indented, so it keeps its lines and scrolls in its
// own box (class "keep", tabindex="0").
// sgnd/komando v0.33.1, by file and line:
// internal/cli/confirm_tty.go:70, the question at a terminal;
// a script: its stdout is not a terminal, so komando prints JSON (internal/cli/root.go:96-98 and 729-737). The card
// shows an excerpt of that envelope as --pretty lays it out (internal/out/out.go:548-556, two spaces a level), each
// line unchanged: "ok", then "error" with its code first (internal/out/out.go:162-168 and 33-36), the code
// (internal/cli/common.go:354, internal/cli/errcodes.go:160, exit 6). A block marks only the end it cuts off, with
// a … line of its own; the "command" line left out between "ok" and "error" is not marked, as the window's gap;
// internal/cli/approval_words_id.go:23-27 and 40-44, the approval window's words in English and Indonesian (the title,
// "Asked by", the command and the two buttons). Its gap ("Status: Protected" and a blank line) is not marked, as
// a block marks only the end it cuts off.
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TERMINAL = 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]';
const SCRIPT = [
  '  "ok": false,',
  '  "error": {',
  '    "code":\u00a0"PROTECTED_TARGET",',
  '    …',
].join('\n');
const WINDOW = {
  en: 'Run a command on web1\nAsked by Claude Code\nCommand: systemctl restart nginx\n[\u00a0Deny\u00a0]  [\u00a0Allow\u00a0once\u00a0]',
  id: 'Jalankan perintah di web1\nDiminta oleh Claude Code\nPerintah: systemctl restart nginx\n[\u00a0Tolak\u00a0]  [\u00a0Izinkan\u00a0sekali\u00a0]',
};

test('the home page names the product Komando in its prose; commands, code and addresses stay komando', () => {
  for (const page of ['index.html', 'id/index.html']) {
    const html = readFileSync(join(SITE, page), 'utf8');
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    // a code piece's spans and break points join back into one word first, so an address reads whole
    const prose = main.replace(/<\/?span[^>]*>|<wbr>/g, '').replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<[^>]+>|https?:\/\/\S+|\/sgnd\/komando\S*/g, ' ')
      .replace(/komando (needs your OK|minta persetujuan Anda)/g, ' ');
    const low = [...prose.matchAll(/.{0,30}\bkomando\b.{0,30}/g)].map((m) => m[0]);
    assert.deepEqual(low, [], `${page}: prose with a lower-case komando`);
  }
});

test('each caller card shows komando\'s own words, as the release prints them', () => {
  assert.equal(en.release, 'v0.33.1', 'the quotes here are from v0.33.1: read them again at the new release');
  for (const [lang, c] of Object.entries({ en, id })) {
    const [terminal, script, agent] = c.callers.cards.map((card) => card[3]);
    assert.equal(terminal, TERMINAL, lang);
    assert.equal(script, SCRIPT, lang);
    assert.equal(agent, WINDOW[lang], lang);
    assert.match(c.callers.cards[0][2], /^Komando /, `${lang}: the product name starts with a capital`);
  }
});

const chrome = findChrome();
const MEASURE = `(() => [...document.querySelectorAll('.pg-home .caller')].map((card) => {
  const c = card.getBoundingClientRect(), p = card.querySelector('.t-body'), pre = card.querySelector('pre');
  const lh = parseFloat(getComputedStyle(p).lineHeight);
  return { top: c.top, height: c.height, gap: pre.getBoundingClientRect().top - p.getBoundingClientRect().bottom,
    lines: Math.round(p.getBoundingClientRect().height / lh), preTop: pre.getBoundingClientRect().top - c.top,
    preHeight: pre.getBoundingClientRect().height, preBottom: c.bottom - pre.getBoundingClientRect().bottom };
}))()`;

test('in a row of three the caller cards and their blocks are the same height, each block starting at the same place', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    let measured = 0;
    for (const page of ['/', '/id/']) for (const width of [1440, 1280, 1024]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.fonts.ready.then(() => true)`);
      const cards = await b.evaluate(MEASURE);
      const tag = `${page} ${width}`;
      if (cards.length !== 3) { problems.push(`${tag}: ${cards.length} cards`); continue; }
      if (Math.max(...cards.map((x) => x.top)) - Math.min(...cards.map((x) => x.top)) > 1) continue; // not one row at this width
      measured++;
      const span = (k) => Math.max(...cards.map((x) => x[k])) - Math.min(...cards.map((x) => x[k]));
      if (span('height') > 1) problems.push(`${tag}: card heights differ by ${span('height').toFixed(1)} px`);
      if (span('preTop') > 1) problems.push(`${tag}: the blocks start ${span('preTop').toFixed(1)} px apart`);
      if (span('preHeight') > 1) problems.push(`${tag}: the blocks differ in height by ${span('preHeight').toFixed(1)} px`);
      if (span('preBottom') > 1) problems.push(`${tag}: the blocks end ${span('preBottom').toFixed(1)} px apart`);
      if (width === 1440) for (const [i, x] of cards.entries()) if (x.lines !== 2) problems.push(`${tag}: card ${i + 1}'s text runs to ${x.lines} lines, not 2`);
    }
    assert.ok(measured >= 2, `the cards stood in one row at ${measured} of six views: nothing was measured`);
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

// The script card's JSON keeps its layout at every width: one drawn line per line of the excerpt, the indent kept.
// The line boxes are counted from the text itself, so a wrapped line or an empty line above it shows as one more.
const SCRIPT_LINES = `(() => {
  const pre = document.querySelectorAll('.pg-home .caller pre')[1];
  const range = document.createRange(); range.selectNodeContents(pre);
  const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
  return { lines: tops.size, text: pre.textContent };
})()`;

test('the script card\'s JSON excerpt keeps one drawn line per line and its indent, from a phone to a wide screen', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/', '/id/']) for (const width of [1440, 1280, 1024, 768, 390]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.fonts.ready.then(() => true)`);
      const s = await b.evaluate(SCRIPT_LINES);
      if (s.text !== SCRIPT) problems.push(`${page} ${width}: the block reads ${JSON.stringify(s.text)}`);
      if (s.lines !== SCRIPT.split('\n').length) problems.push(`${page} ${width}: ${s.lines} drawn lines, not ${SCRIPT.split('\n').length}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
