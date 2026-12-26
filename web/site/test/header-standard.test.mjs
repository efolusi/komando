// The browser test of Meridian's header standard (form A, 2026-12-26) that every product site runs: at 1440 and 390, in
// English and Indonesian, light and dark: (1) exactly the four page links, in order, with their texts and working targets,
// and no Download link among them; (2) the four tools in order with their visible texts, accessible names and tooltips
// (the tooltip also on keyboard focus); (3) theme and GitHub equal within 1 px, every tool 44 px high within 1 px, the
// gaps between the tools equal within 1 px; (4) the phone menu in its order, every target at least 44 px;
// (5) the edge of language, theme and GitHub is --border-control, at least 3:1 against the page; (6) with a dark block
// scrolled under it, the sticky header's ground is even and opaque: five screenshot pixels across it equal --surface-page;
// (7) a jump to an anchor (the home FAQ, a docs heading) lands the target below the header's bottom; (8) the focused docs
// search shows exactly one line: across its left edge one colour run that is neither the page nor the field ground.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'no Chrome on this machine (set CHROME)';

const STD = {
  en: {
    page: '/', nav: [['Product', '/'], ['Pricing', '/pricing/'], ['Compare', '/compare/'], ['Docs', '/docs/']],
    lang: ['ID', 'Bahasa Indonesia (ID)', 'Bahasa Indonesia'], theme: { light: 'Switch to dark theme', dark: 'Switch to light theme' },
    download: 'Download', menu: ['Open menu', 'Close menu'],
  },
  id: {
    page: '/id/', nav: [['Produk', '/id/'], ['Harga', '/id/pricing/'], ['Perbandingan', '/id/compare/'], ['Dokumentasi', '/id/docs/']],
    lang: ['EN', 'English (EN)', 'English'], theme: { light: 'Ganti ke tema gelap', dark: 'Ganti ke tema terang' },
    download: 'Unduh', menu: ['Buka menu', 'Tutup menu'],
  },
};

// WCAG contrast of two computed rgb() colours
const lum = (c) => { const [r, g, bl] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// The header's ground: scroll so a dark block (the hero's terminal, else any .code) sits under the header, take a
// screenshot, and read five pixels across the header at its vertical middle between the tools (x at 2, 25, 50, 75 and
// 98 % of the width, y 4 px under the top edge). All five must match --surface-page within 3 per channel; a translucent or
// blurred ground would let the dark block through.
async function groundCheck(b, at, width, problems) {
  const setup = await b.evaluate(`(() => {
    const block = document.querySelector('#hero .code, .pg-home .win, .code, pre');
    if (!block) return null;
    const h = document.querySelector('.site-header').getBoundingClientRect().height;
    window.scrollTo(0, block.getBoundingClientRect().top + scrollY - h / 2);
    const p = document.createElement('i'); p.style.color = getComputedStyle(document.documentElement).getPropertyValue('--surface-page').trim();
    document.body.append(p); const page = getComputedStyle(p).color; p.remove();
    return { page, w: innerWidth, under: getComputedStyle(block).backgroundColor };
  })()`);
  if (!setup) { problems.push(`${at} ${width}: no dark block to scroll under the header`); return; }
  await sleep(200);
  const { data } = await b.send('Page.captureScreenshot', { format: 'png' });
  const xs = [0.02, 0.25, 0.5, 0.75, 0.98].map((f) => Math.round(setup.w * f));
  const px = await b.evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,${data}'; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return ${JSON.stringify(xs)}.map((x) => [...g.getImageData(x, 4, 1, 1).data].slice(0, 3)); })()`);
  const want = setup.page.match(/\d+/g).slice(0, 3).map(Number);
  const off = px.filter((p) => p.some((v, i) => Math.abs(v - want[i]) > 3));
  if (off.length) problems.push(`${at} ${width}: the header ground is not an even --surface-page ${want} over a dark block: ${JSON.stringify(px)}`);
  await b.evaluate(`window.scrollTo(0, 0)`);
}

async function open(b, url, width, theme) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`document.fonts.ready.then(() => true)`);
}

// what a tool shows and says: its visible text, name, tooltip text, and whether the tooltip shows
const TOOL = `(e) => { const r = e.getBoundingClientRect(); const tip = getComputedStyle(e, '::after');
  return { cls: e.className, text: e.textContent.trim(), name: e.getAttribute('aria-label') || e.textContent.trim(), tip: e.dataset.tip || null,
    tipShown: tip.visibility === 'visible' && tip.opacity !== '0', l: r.left, r: r.right, t: r.top, w: r.width, h: r.height }; }`;

test('an anchor jump lands its target below the sticky header, in both languages, at 1440 and 390', { skip, timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const base of ['/', '/id/']) {
      for (const width of [1440, 390]) {
        await open(b, origin + base + 'docs/cli/servers/', width, 'light');
        const heading = await b.evaluate(`(document.querySelector('.g-body h2[id], .g-body h3[id]') || {}).id || null`);
        if (!heading) { problems.push(`${base} ${width}: no docs heading with an id`); continue; }
        for (const [page, id] of [[base, 'faq'], [base + 'docs/cli/servers/', heading]]) {
          await open(b, `${origin}${page}#${id}`, width, 'light');
          await sleep(300);
          const r = await b.evaluate(`(() => { const t = document.getElementById(${JSON.stringify(id)}); const h = document.querySelector('.site-header');
            return t && h ? [t.getBoundingClientRect().top, h.getBoundingClientRect().bottom] : null; })()`);
          if (!r) problems.push(`${page}#${id} ${width}: no target or no header`);
          else if (r[0] < r[1]) problems.push(`${page}#${id} ${width}: the target's top ${r[0]} is under the header's bottom ${r[1]}`);
        }
      }
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

// Colours along a row of a screenshot, from x0 to x1 at y, read in the page (the PNG is decoded by the browser).
async function rowPixels(b, x0, x1, y) {
  const { data } = await b.send('Page.captureScreenshot', { format: 'png' });
  return b.evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,${data}'; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return [...Array(${x1 - x0}).keys()].map((i) => [...g.getImageData(${x0} + i, ${y}, 1, 1).data].slice(0, 3)); })()`);
}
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
          await sleep(200);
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
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('the header follows the standard at 1440 and 390, in both languages, light and dark', { skip, timeout: 300000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const [lang, s] of Object.entries(STD)) {
      for (const theme of ['light', 'dark']) {
        const at = `${lang} ${theme}`;
        // 1440: the bar
        await open(b, origin + s.page, 1440, theme);
        const links = await b.evaluate(`[...document.querySelectorAll('.site-header .nav a')].map((a) => [a.textContent.trim(), new URL(a.href).pathname])`);
        if (JSON.stringify(links) !== JSON.stringify(s.nav)) problems.push(`${at} 1440: the links are ${JSON.stringify(links)}`);
        for (const [, path] of links) {
          const status = await b.evaluate(`fetch(${JSON.stringify(path)}).then((r) => r.status)`);
          if (status !== 200) problems.push(`${at}: ${path} answers ${status}`);
        }
        const tools = await b.evaluate(`[...document.querySelectorAll('.site-header .head-actions > *')].filter((e) => e.getClientRects().length).map(${TOOL})`);
        const kinds = tools.map((t) => t.cls.split(' ')[0]);
        if (JSON.stringify(kinds) !== JSON.stringify(['head-lang', 'head-theme', 'head-gh', 'btn'])) problems.push(`${at} 1440: the tools are ${kinds}`);
        else {
          const [l, th, gh, dl] = tools;
          if (l.text !== s.lang[0] || l.name !== s.lang[1] || l.tip !== s.lang[2]) problems.push(`${at}: language ${JSON.stringify([l.text, l.name, l.tip])}`);
          const shown = await b.evaluate(`document.documentElement.getAttribute('data-theme') || 'light'`);
          if (th.name !== s.theme[shown] || th.tip !== s.theme[shown]) problems.push(`${at}: theme ${JSON.stringify([th.name, th.tip])}`);
          if (gh.text !== '' || gh.name !== 'GitHub' || gh.tip !== 'GitHub') problems.push(`${at}: GitHub ${JSON.stringify([gh.text, gh.name, gh.tip])}`);
          if (dl.text !== s.download) problems.push(`${at}: Download says "${dl.text}"`);
          if (Math.abs(th.w - gh.w) > 1 || Math.abs(th.h - gh.h) > 1) problems.push(`${at}: theme ${th.w}x${th.h} and GitHub ${gh.w}x${gh.h} differ`);
          for (const t of tools) if (Math.abs(t.h - 44) > 1) problems.push(`${at}: ${t.cls} is ${t.h} px high`);
          if (l.w < 44) problems.push(`${at}: language is ${l.w} px wide`);
          const gaps = tools.slice(1).map((t, i) => t.l - tools[i].r);
          if (Math.max(...gaps) - Math.min(...gaps) > 1) problems.push(`${at}: the gaps between the tools are ${gaps}`);
        }
        // the edge of the three boxes: the --border-control token, at least 3:1 against the page
        const edges = await b.evaluate(`(() => { const rgb = (c) => { const p = document.createElement('i'); p.style.color = c; document.body.append(p); const v = getComputedStyle(p).color; p.remove(); return v; };
          const token = rgb(getComputedStyle(document.documentElement).getPropertyValue('--border-control').trim());
          return { token, page: getComputedStyle(document.body).backgroundColor,
            boxes: ['head-lang', 'head-theme', 'head-gh'].map((c) => [c, getComputedStyle(document.querySelector('.site-header .head-actions .' + c)).borderTopColor]) }; })()`);
        for (const [cls, color] of edges.boxes) {
          if (color !== edges.token) problems.push(`${at}: the ${cls} edge is ${color}, not --border-control ${edges.token}`);
          const ratio = contrast(color, edges.page);
          if (ratio < 3) problems.push(`${at}: the ${cls} edge is ${ratio.toFixed(2)}:1 against the page`);
        }
        await groundCheck(b, at, '1440', problems);
        // the tooltips show on keyboard focus
        for (const cls of ['head-lang', 'head-theme', 'head-gh']) {
          let shown = null;
          await b.evaluate(`document.activeElement && document.activeElement.blur()`);
          for (let i = 0; i < 20 && shown === null; i++) {
            await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
            await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
            await sleep(30);
            shown = await b.evaluate(`(() => { const a = document.activeElement; return a && a.matches('.site-header .head-actions .${cls}') ? (${TOOL})(a).tipShown : null; })()`);
          }
          if (shown !== true) problems.push(`${at}: the ${cls} tooltip does not show on keyboard focus`);
        }
        // 390: the bar and the phone menu
        await open(b, origin + s.page, 390, theme);
        const bar = await b.evaluate(`[...document.querySelectorAll('.site-header > .wrap > *, .site-header .head-actions > *')].filter((e) => e.getClientRects().length && !e.matches('.head-actions')).map((e) => e.className.split(' ')[0])`);
        if (JSON.stringify(bar) !== JSON.stringify(['logo', 'menu-btn'])) problems.push(`${at} 390: the bar shows ${bar}`);
        await groundCheck(b, at, '390', problems);
        const closed = await b.evaluate(`document.querySelector('.menu-btn').getAttribute('aria-label')`);
        if (closed !== s.menu[0]) problems.push(`${at} 390: the closed menu button is named "${closed}"`);
        await b.evaluate(`document.querySelector('.menu-btn').click()`);
        await sleep(300);
        const opened = await b.evaluate(`document.querySelector('.menu-btn').getAttribute('aria-label')`);
        if (opened !== s.menu[1]) problems.push(`${at} 390: the open menu button is named "${opened}"`);
        const panel = await b.evaluate(`[...document.querySelectorAll('#mnav nav a, #mnav .mnav-dl, #mnav .mnav-tools > *')].map(${TOOL})`);
        const order = panel.map((p) => (p.cls === '' ? p.text : p.cls.split(' ').pop()));
        const want = [...s.nav.map(([t]) => t), 'mnav-dl', 'head-lang', 'head-theme', 'head-gh'];
        if (JSON.stringify(order) !== JSON.stringify(want)) problems.push(`${at} 390: the panel is ${order}`);
        for (const p of panel) if (p.h < 44 || (p.cls && p.w < 44)) problems.push(`${at} 390: ${p.cls || p.text} is ${p.w}x${p.h}`);
        const dl = panel.find((p) => p.cls.includes('mnav-dl'));
        const wrapW = await b.evaluate(`document.querySelector('#mnav .wrap').clientWidth - parseFloat(getComputedStyle(document.querySelector('#mnav .wrap')).paddingLeft) * 2`);
        if (dl && Math.abs(dl.w - wrapW) > 1) problems.push(`${at} 390: Download is ${dl.w} px, not the full ${wrapW}`);
        const row = panel.filter((p) => /head-(lang|theme|gh)/.test(p.cls));
        if (row.length !== 3 || new Set(row.map((p) => Math.round(p.t))).size > 1) problems.push(`${at} 390: the tool row is uneven`);
      }
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
