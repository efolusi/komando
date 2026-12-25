// Two sections of the site in their own place: "Found a flaw?" under the limits on the security page, and "For AI
// agents" under the first five minutes on the docs home, each in the site's section header with an icon. The first
// five minutes are four equal cards, two by two, each with its line of code and a Copy button. Nothing sticks out of
// the content column. The browser part needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, findChrome, serve, sleep } from './chrome.mjs';
import * as docsEn from '../content/docs.en.mjs';
import * as docsId from '../content/docs.id.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(SITE, p), 'utf8');

test('the security page has "Found a flaw?" as its own section, after the limits, with one button', () => {
  for (const [page, title] of [['security/index.html', 'Found a flaw?'], ['id/security/index.html', 'Menemukan celah?']]) {
    const html = read(page);
    const limits = html.indexOf('id="limits"'), report = html.indexOf('id="report"');
    assert.ok(limits > 0 && report > limits, `${page}: the report section is not after the limits`);
    const section = html.slice(report, html.indexOf('</section>', report));
    assert.match(html.slice(report - 60, report), /class="sec sec-short sunken"/, `${page}: the section has one step less room`);
    assert.match(section, /<div class="wrap head-row">/, `${page}: the button stands in the heading's row`);
    assert.match(section, new RegExp(`<div class="sec-head sec-head-icon"[^>]*><div class="disc">.*?<h2 class="t-h2">${title.replace('?', '\\?')}</h2><p class="t-lead">`));
    assert.equal((section.match(/class="btn /g) || []).length, 1, `${page}: one action`);
    assert.match(section, /href="https:\/\/github\.com\/sgnd\/komando\/blob\/main\/SECURITY\.md"/);
    assert.doesNotMatch(html, /class="card report"/, `${page}: the old card is still there`);
  }
  // the limits list starts on a rule, as the checks list above it does
  assert.match(read('assets/site.css'), /\.pg-security \.limits li:first-child\{border-top:1px solid var\(--border-default\)\}/);
});

test('the docs home has four step cards with Copy, then "For AI agents" as its own section', () => {
  for (const [page, d] of [['docs/index.html', docsEn], ['id/docs/index.html', docsId]]) {
    const html = read(page);
    const steps = html.slice(html.indexOf('<ol class="steps'), html.indexOf('</ol>', html.indexOf('<ol class="steps')));
    assert.equal((steps.match(/<li class="card step">/g) || []).length, 4, page);
    assert.equal((steps.match(/data-copy-text="/g) || []).length, 4, `${page}: each step has a Copy button`);
    assert.match(steps, /<a class="more-link" href="#agents">/, `${page}: step 4 points down to the agents section, as an in-text link`);
    const at = html.indexOf('id="agents"');
    assert.ok(at > html.indexOf('id="start"'), `${page}: the agents section is not after the steps`);
    const agents = html.slice(at, html.indexOf('</section>', at));
    assert.match(agents, /<div class="sec-head sec-head-icon"/);
    for (const name of d.agents.names) assert.ok(agents.includes(`<li>${name}</li>`), `${page}: no chip for ${name}`);
    assert.doesNotMatch(agents, /<img|<svg[^>]*class="logo/, `${page}: no logos of other companies`);
    assert.match(agents, /data-copy-text="KOMANDO_AGENT=1"/);
    assert.equal((agents.match(/class="btn /g) || []).length, 1);
  }
  // sgnd/komando v0.33.1: the skill knows these four (internal/engine/caller.go:42-47), and KOMANDO_AGENT is read
  // with any value (internal/engine/caller.go:48 lists it; :69-83 count any value)
  assert.deepEqual(docsEn.agents.names, ['Claude Code', 'Codex', 'Cursor', 'Gemini CLI']);
  assert.equal(docsEn.agents.env, 'KOMANDO_AGENT=1');
});

test('the home page\'s questions stand under their heading, not beside it', () => {
  for (const page of ['index.html', 'id/index.html']) {
    const html = read(page);
    const at = html.indexOf('id="faq"');
    const section = html.slice(at, html.indexOf('</section>', at));
    assert.match(section, /^id="faq">\s*<div class="wrap">\s*<div class="sec-head" data-reveal><h2 class="t-h2">/, page);
    assert.match(section, /<div class="faq sec-body">/, page);
    assert.doesNotMatch(section, /faq-intro|class="wrap grid"/, `${page}: the heading still stands in a column beside the questions`);
  }
});

test('the headings above cards or plans on the home page start left, never centred', () => {
  const css = read('assets/site.css');
  assert.doesNotMatch(css, /\.sec-head\.center|\.works \.t-label\{text-align:center|\.works \.more\{[^}]*text-align:center/);
  for (const page of ['index.html', 'id/index.html']) {
    const html = read(page);
    for (const id of ['session', 'plans']) {
      const at = html.indexOf(`id="${id}"`);
      assert.match(html.slice(at, at + 200), /<div class="sec-head" data-reveal>/, `${page} #${id}`);
    }
    assert.doesNotMatch(html, /class="t-small center/, `${page}: the plans' link is centred`);
  }
});

test('every command box with a Copy button puts the first line level with the button\'s middle', () => {
  const css = read('assets/site.css');
  for (const sel of ['\\.pg-download \\.cmd>span,\\.pg-docs \\.cmd>span\\{', '\\.pg-home \\.band \\.code>span\\{'])
    assert.match(css, new RegExp(sel + '[^}]*padding-top:calc\\(\\(var\\(--copy-h\\) - 1\\.6em\\) / 2\\)'), sel);
  assert.match(css, /--copy-h:32px/);
  assert.match(css, /--copy-h:44px\}/);
});

const chrome = findChrome();
const COLUMN = `(() => {
  const wrap = document.querySelector('main .wrap, .wrap').getBoundingClientRect();
  const out = [];
  for (const sel of ['#report', '#limits', '#start', '#agents']) {
    const s = document.querySelector(sel);
    if (!s) continue;
    const w = s.querySelector('.wrap').getBoundingClientRect();
    for (const e of s.querySelectorAll('*')) {
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > w.right + 1 || r.left < w.left - 1)) out.push(sel + ' ' + (e.className || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + ' of ' + Math.round(w.left) + '..' + Math.round(w.right));
    }
  }
  const cards = [...document.querySelectorAll('.step')].map((e) => e.getBoundingClientRect());
  return { out: out.slice(0, 6), cards: cards.map((r) => [Math.round(r.top), Math.round(r.height), Math.round(r.left)]) };
})()`;

const LEFT = `(() => {
  const out = [];
  for (const [sel, h] of [['.works', '.t-label'], ['#session', 'h2'], ['#plans', 'h2'], ['#callers', 'h2'], ['#plans', '.more-link']]) {
    const s = document.querySelector(sel); if (!s) { out.push(sel + ' missing'); continue; }
    const col = s.querySelector('.wrap').getBoundingClientRect().left;
    const e = s.querySelector(h);
    const left = e.getBoundingClientRect().left;
    if (getComputedStyle(e).textAlign === 'center' || Math.abs(left - col) > 1) out.push(sel + ' ' + h + ' starts at ' + Math.round(left) + ', the column at ' + Math.round(col));
  }
  return out;
})()`;

test('on the home page the headings above cards or plans start at the content column\'s left edge', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/', '/id/']) for (const width of [1440, 820]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      for (const x of await b.evaluate(LEFT)) problems.push(`${page} ${width}: ${x}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

const LEVEL = `(() => [...document.querySelectorAll('.pg-docs .cmd, .pg-download .cmd, .pg-home .band .code')].filter((b) => b.getClientRects().length).map((box) => {
  const text = box.querySelector(':scope > span'), btn = box.querySelector('button');
  const r = document.createRange(); r.selectNodeContents(text);
  const first = [...r.getClientRects()].filter((x) => x.width > 0).sort((a, b) => a.top - b.top)[0];
  const b = btn.getBoundingClientRect();
  return { id: (text.querySelector('[id]') || text).id || text.textContent.slice(0, 20), off: (first.top + first.height / 2) - (b.top + b.height / 2), pad: parseFloat(getComputedStyle(text).paddingTop) };
}))()`;

test('a command\'s first line sits level with the middle of its Copy button (under 360 px: no room above it)', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 60000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/docs/', '/id/docs/', '/download/', '/']) for (const width of [1440, 390, 320]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.fonts.ready.then(() => true)`);
      const boxes = await b.evaluate(LEVEL);
      if (!boxes.length) problems.push(`${page} ${width}: no command box found`);
      // under 360 px the button stands under the command: the line starts at the box's top padding, with no room kept
      if (width < 360) { for (const x of boxes) if (x.pad > 0.5) problems.push(`${page} ${width}: ${x.id} keeps ${x.pad.toFixed(1)} px above its line`); continue; }
      for (const x of boxes) if (Math.abs(x.off) > 1.5) problems.push(`${page} ${width}: ${x.id} sits ${x.off.toFixed(1)} px off the button's middle`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('nothing in the two sections leaves the content column, and the step cards are two by two of one height', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of ['/security/', '/id/security/', '/docs/', '/id/docs/']) for (const width of [1440, 1280, 820, 390, 320]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.fonts.ready.then(() => true)`);
      const { out, cards } = await b.evaluate(COLUMN);
      for (const x of out) problems.push(`${page} ${width}: ${x}`);
      if (cards.length) {
        const rows = new Set(cards.map((c) => c[0])).size;
        const want = width > 760 ? 2 : 4;
        if (rows !== want) problems.push(`${page} ${width}: the steps stand in ${rows} rows, not ${want}`);
        if (width > 760) for (const r of [0, 2]) if (Math.abs(cards[r][1] - cards[r + 1][1]) > 1) problems.push(`${page} ${width}: cards ${r + 1} and ${r + 2} differ in height`);
        for (let i = 1; i < cards.length; i++) if (width <= 760 && cards[i][0] <= cards[i - 1][0]) problems.push(`${page} ${width}: the steps are out of order`);
      }
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
