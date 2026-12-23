// The docs side menu and "On this page" walked with real Tab presses in headless Chrome: when Tab scrolls a list, the
// focused row and its 4 px focus ring stay whole inside the list's visible box, at the top and at the bottom too.
// It needs Chrome: set CHROME to its path, or it looks in the usual places (macOS app, google-chrome, chromium).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RING = 4;

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (existsSync(mac)) return mac;
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { return execFileSync('which', [name], { encoding: 'utf8' }).trim(); } catch {}
  }
  return null;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
function serve() {
  const server = createServer((req, res) => {
    let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(SITE, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(SITE) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function browser(chrome) {
  const profile = mkdtempSync(join(tmpdir(), 'menu-keys-'));
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-sandbox',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise((ok) => proc.on('exit', ok));
  const close = async () => {
    proc.kill();
    await Promise.race([exited, sleep(5000)]);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  let err = '';
  const wsUrl = await Promise.race([
    new Promise((ok) => proc.stderr.on('data', (d) => { err += d; const m = /DevTools listening on (ws:\S+)/.exec(err); if (m) ok(m[1]); })),
    exited.then(() => null), sleep(20000).then(() => null),
  ]);
  if (!wsUrl) { await close(); throw new Error(`chrome did not start: ${err.slice(-500)}`); }
  const port = new URL(wsUrl).port;
  let target;
  for (let i = 0; i < 50 && !target; i++) { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); if (!target) await sleep(100); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener('open', ok));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result); } });
  const send = (method, params = {}) => new Promise((ok, fail) => { const i = ++id; pending.set(i, { ok, fail }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  return { send, evaluate, close: async () => { try { ws.close(); } catch {} await close(); } };
}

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
