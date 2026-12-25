// The home page's three caller cards ("You, at a terminal", "A script or a CI job", "Your AI agent"): each dark
// block holds komando's real output, read from sgnd/komando at the release the home page names, and in a row of
// three the cards are the same height and each block starts the same distance under its two lines of text.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

// sgnd/komando v0.33.1, by file and line:
// internal/cli/confirm_tty.go:70, the question at a terminal;
// internal/out/out.go:522-536, "Stopped: ...; nothing was changed" and "(code ..., exit ...)" (the card shows these two
// lines of what a script gets, each unchanged; the command line and the Hint line between them are left out);
// internal/cli/text_say.go:42 and 46-48, the words of a protected server's stop; internal/cli/errcodes.go:160, exit 6;
// internal/cli/approval_words_id.go:23-27 and 40-44, the approval window's words in English and Indonesian.
const TERMINAL = 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]';
const SCRIPT = [
  'Stopped: web1 is a protected server (production), so komando asks before changing it; nothing was changed',
  '(code PROTECTED_TARGET, exit 6)',
].join('\n');
const WINDOW = {
  en: 'Run a command on web1\nStatus: Protected\nCommand: systemctl restart nginx\n[ Deny ]  [ Allow once ]',
  id: 'Jalankan perintah di web1\nStatus: Dilindungi\nPerintah: systemctl restart nginx\n[ Tolak ]  [ Izinkan sekali ]',
};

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
      const span = (k) => Math.max(...cards.map((x) => x[k])) - Math.min(...cards.map((x) => x[k]));
      if (span('height') > 1) problems.push(`${tag}: card heights differ by ${span('height').toFixed(1)} px`);
      if (span('preTop') > 1) problems.push(`${tag}: the blocks start ${span('preTop').toFixed(1)} px apart`);
      if (span('preHeight') > 1) problems.push(`${tag}: the blocks differ in height by ${span('preHeight').toFixed(1)} px`);
      if (span('preBottom') > 1) problems.push(`${tag}: the blocks end ${span('preBottom').toFixed(1)} px apart`);
      if (width === 1440) for (const [i, x] of cards.entries()) if (x.lines !== 2) problems.push(`${tag}: card ${i + 1}'s text runs to ${x.lines} lines, not 2`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
