// Commands, flags and addresses: a line of code breaks only where the builders' rule allows it (codeText in parts.mjs,
// code_html in docs/build_apps.py, codeHTML in scripts/docsgen): at a space, after a / or |, after a , = & or : with
// two characters before it, after a "." that ends a host label, and between the no-wrap chunks (at most 24 characters)
// of a long piece; never inside a word or a flag. The install line once broke as ".../sgnd/k" + "omando/main/install.sh",
// and --dry-run as "--" + "dry-run". Without Chrome: the rule against a table written by hand (the Python builder too),
// and every built page against a 320 px column. In headless Chrome, at 1440, 390 and 320, in both languages: no break
// the rule does not allow and no piece sticking out of its block, on the home page (its typed session after a step
// button too), download, security, the docs home and docs pages from both builders. Code that keeps its lines
// (white-space: pre, nowrap) scrolls in its own box and is not measured here.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, findChrome, serve, sleep } from './chrome.mjs';
import { CODE_PIECE_MAX, breakAfter, codeText } from '../parts.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The rule, by hand: each case and the pieces it must give ("|" between pieces; a piece in [] has the nb span).
// The same table is in scripts/docsgen/main_test.go, and docs/build_apps.py must agree (the next test).
export const CASES = [
  ['--dry-run', '[--dry-run]'],
  ['HOSTKEY_MISMATCH', 'HOSTKEY_MISMATCH'],
  ["'=https'", "['=https']"],
  ['https://raw.githubusercontent.com/sgnd/komando/main/install.sh', '[https://]|[raw.]|[githubusercontent.]|[com/]|[sgnd/]|[komando/]|[main/]|[install.sh]'],
  ['https://github.com/sgnd/komando/releases/download/vX.Y.Z/checksums.txt', '[https://]|[github.]|[com/]|[sgnd/]|[komando/]|[releases/]|[download/]|[vX.Y.Z/]|[checksums.txt]'],
  ['KOMANDO_VERSION=v0.13.0', '[KOMANDO_VERSION=]|[v0.13.0]'],
  ['DB_PASSWORD=credential:db-main', '[DB_PASSWORD=]|[credential:]|[db-main]'],
  ['komando_windows_amd64.zip', '[komando_windows_]|[amd64.zip]'],
  ['store-v0-17-backup-YYYY-MM-DD-HHMMSS.kmdseal', '[store-v0-17-backup-YYYY-]|[MM-DD-HHMMSS.kmdseal]'],
  ['a/b', '[a/]|b'],
];
const pieces = (html) => html.split('<wbr>').map((p) => p.replace(/^<span class="nb">(.*)<\/span>$/, '[$1]').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'")).join('|');

test('the wrap rule gives the pieces written by hand', () => {
  for (const [s, want] of CASES) assert.equal(pieces(codeText(s)), want, s);
});

test('docs/build_apps.py breaks code the same way as parts.mjs', () => {
  const py = 'import json, sys; sys.path.insert(0, sys.argv[1]); import build_apps; print(json.dumps([build_apps.code_html(s) for s in json.loads(sys.argv[2])]))';
  const run = spawnSync('python3', ['-I', '-c', py, join(SITE, 'docs'), JSON.stringify(CASES.map(([s]) => s))], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout).map(pieces), CASES.map(([, want]) => want));
});

// A 320 px screen leaves a 288 px column (16 px each side). A code character is at most 9.6 px wide (the docs' code
// at 0.86 of 18 px, a monospace advance of 0.6 em, rounded up), and the code box takes 12 px of padding and border.
const COLUMN = 288 - 12;
const CHAR = 9.6;
const unesc = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
function built(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', 'content', 'test', 'src', '_shell', 'assets'].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) built(path, out); else if (name.endsWith('.html')) out.push(path);
  }
  return out;
}

test('no unbreakable piece on any built page is wider than a 320 px screen can hold', () => {
  assert.ok(CODE_PIECE_MAX * CHAR <= COLUMN, `the cap of ${CODE_PIECE_MAX} characters is wider than the column`);
  const pages = built(SITE);
  assert.ok(pages.length > 100, `only ${pages.length} built pages found`);
  const wide = [];
  for (const path of pages) {
    for (const m of readFileSync(path, 'utf8').matchAll(/<span class="nb">([^<]*)<\/span>/g)) {
      const text = unesc(m[1]);
      if (text.length * CHAR > COLUMN) wide.push(`${relative(SITE, path)}: ${text} (${text.length} characters)`);
    }
  }
  assert.deepEqual(wide, []);
});


const chrome = findChrome();
const PAGES = ['/', '/download/', '/security/', '/docs/', '/docs/cli/commands/', '/docs/cli/databases/',
  '/docs/cli/error-codes/', '/docs/desktop/add-a-connection/', '/id/', '/id/download/', '/id/security/',
  '/id/docs/cli/databases/', '/id/docs/desktop/add-a-connection/'];

// Every soft line break inside a code element that the builders' rule does not allow: not at a space, not at a <wbr>
// (a break point or the join of two chunks of a long piece), not after a character where breakAfter (parts.mjs) says
// a line may end, and not inside a run of more than 24 plain characters (letters, digits, _), which carries no span.
const BREAKS = `(() => {
  const breakAfter = ${breakAfter.toString()};
  const space = (c) => /\\s/.test(c);
  const plain = (c) => /^[A-Za-z0-9_]$/.test(c);
  const SEL = 'code, pre, kbd, samp, .code, .cmd';
  const block = (n) => { let e = n.parentElement; while (e && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; return e; };
  const bad = [];
  for (const el of document.querySelectorAll(SEL)) {
    if (el.parentElement.closest(SEL) || !el.getClientRects().length) continue;
    const ws = getComputedStyle(el).whiteSpace;
    if (ws === 'pre' || ws === 'nowrap') continue;
    const chars = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let prev = null;
    for (let n; (n = walk.nextNode());) {
      if (n.parentElement.closest('button, .sr-only, [aria-hidden=true]')) continue;
      const home = block(n);
      // a <wbr> between the last text and this one
      let wbr = false;
      if (prev) { const r = document.createRange(); r.setStartAfter(prev); r.setEndBefore(n); wbr = !!r.cloneContents().querySelector('wbr'); }
      prev = n;
      for (let i = 0; i < n.data.length; i++) {
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const box = [...r.getClientRects()].find((x) => x.width > 0);
        chars.push({ c: n.data[i], box, home, wbr: wbr && i === 0 });
      }
    }
    const text = chars.map((x) => x.c).join('');
    const span = (at, keep) => { let a = at, z = at + 1; while (a > 0 && keep(text[a - 1])) a--; while (z < text.length && keep(text[z])) z++; return [a, z]; };
    const allowed = (lastAt, at) => {
      if (space(text[lastAt]) || space(text[at]) || chars[at].wbr) return true;
      for (let k = lastAt + 1; k < at; k++) if (space(text[k]) || chars[k].wbr) return true;
      const [a, z] = span(lastAt, (c) => !space(c));
      if (breakAfter(text.slice(a, z), lastAt - a)) return true;
      if (plain(text[lastAt]) && plain(text[at])) { const [pa, pz] = span(lastAt, plain); if (pz - pa > 24) return true; }
      return false;
    };
    let last = null; let lastAt = -1;
    for (const [at, ch] of chars.entries()) {
      if (!ch.box) continue;
      if (last && last.home === ch.home && ch.box.top > last.box.top + last.box.height / 2 && !allowed(lastAt, at)) {
        bad.push(JSON.stringify(text.slice(Math.max(0, at - 20), at) + ' | ' + text.slice(at, at + 12)));
      }
      last = ch; lastAt = at;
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

// Every --flag in the text of a page (outside a <pre> box, which scrolls) stands on one line: its first and last
// character share a line top.
const FLAGS = `(() => {
  const bad = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let text = '', nodes = [];
  for (let n; (n = walk.nextNode());) {
    if (n.parentElement.closest('pre, script, style, .sr-only, [hidden], [aria-hidden=true], button')) continue;
    if (!n.parentElement.getClientRects().length) continue;
    nodes.push([n, text.length]); text += n.data;
  }
  const at = (k) => { let i = nodes.length - 1; while (i > 0 && nodes[i][1] > k) i--; const [n, start] = nodes[i]; const r = document.createRange(); r.setStart(n, k - start); r.setEnd(n, k - start + 1); return [...r.getClientRects()].find((x) => x.width > 0); };
  for (const m of text.matchAll(/(?<![\\w-])--[a-z][a-z0-9-]*/g)) {
    const a = at(m.index), z = at(m.index + m[0].length - 1);
    if (a && z && Math.abs(a.top - z.top) > a.height / 2) bad.push(m[0] + ' in "' + text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 10).replace(/\\s+/g, ' ') + '"');
  }
  return bad;
})()`;

test('no --flag in the running text of any built page breaks after its dashes, at 390', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 600000 }, async () => {
  const pages = built(SITE).filter((p) => p.endsWith('index.html') && !/content\//.test(p)).map((p) => '/' + relative(SITE, p).replace(/index\.html$/, ''));
  assert.ok(pages.length > 100, `only ${pages.length} pages`);
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    for (const page of pages) {
      await open(b, origin + page, 390, true);
      for (const x of await b.evaluate(FLAGS)) problems.push(`${page}: ${x}`);
    }
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('code breaks only where the builders\' rule allows, and no piece sticks out, at 1440, 390 and 320', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 300000 }, async () => {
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
    // the narrowest screen a page must reflow at: the home page and the pages with the longest code
    for (const page of ['/', '/docs/cli/output/', '/id/docs/cli/output/', '/docs/cli/vpn/', '/docs/cli/storage/', '/docs/cli/registry/', '/docs/shared/install/']) {
      await open(b, origin + page, 320, true);
      for (const x of await b.evaluate(BREAKS)) problems.push(`${page} 320: breaks inside ${x}`);
      for (const x of await b.evaluate(OUTSIDE)) problems.push(`${page} 320: ${x}`);
      // no code box reaches past the screen (the header's own overflow at 320 is a separate fault, not measured here)
      const wide = await b.evaluate(`Math.max(0, ...[...document.querySelectorAll('main code, main pre, main .code')].filter((e) => !e.closest('pre') || e.tagName === 'PRE').map((e) => { let a = e.parentElement; for (; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return 0; return Math.round(e.getBoundingClientRect().right); }))`);
      if (wide > 320) problems.push(`${page} 320: code reaches ${wide} px`);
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
