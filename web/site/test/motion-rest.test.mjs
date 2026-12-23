// The home page's motion in headless Chrome, with no pause button on any page (WCAG 2.2.2 met another way): every motion
// that starts by itself comes to rest within 5 s of its start, the typed session included; a drawing plays again when
// the visitor points at it, focuses something in its section or scrolls back to it; and reduced motion shows the same
// finished frame the motion rests on. It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'no Chrome on this machine (set CHROME)';

async function open(b, url, width, height, reduce) {
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
  await b.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
  await b.evaluate(`document.fonts.ready.then(() => true)`);
}

// the CSS animations running now inside the element `sel` (the whole document when null)
const RUNNING = (sel) => `(sel => (sel ? document.querySelector(sel).getAnimations({ subtree: true }) : document.getAnimations())
  .filter((a) => a.playState === 'running').map((a) => a.animationName || 'script'))(${JSON.stringify(sel)})`;
// every animation the page has run, with how long it takes from its start (delay, cycles) and whether it ends
const TIMINGS = `document.getAnimations().map((a) => { const t = a.effect.getComputedTiming();
  return { name: a.animationName, target: a.effect.target && a.effect.target.className && String(a.effect.target.className.baseVal ?? a.effect.target.className),
    end: t.endTime }; })`;
const mouse = (b, x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
// the middle of the part of the element the screen shows (a pointer outside the window reaches nothing)
const centre = (sel) => `(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();
  const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight); return [r.left + r.width / 2, (top + bottom) / 2]; })()`;

test('every motion of the home page comes to rest within 5 s of its start, the typed session too', { skip, timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    for (const page of ['/', '/id/']) for (const [w, h] of [[1440, 900], [390, 844]]) {
      const tag = `${page} ${w}`;
      await open(b, origin + page, w, h, false);
      // watch the session from now: from the moment its first command starts typing to its resting caret
      await b.evaluate(`(() => {
        const pre = document.querySelector('#session-cmd'); let t0 = null;
        window.typed = new Promise((done) => {
          const tick = () => {
            const now = performance.now();
            if (t0 === null && [...pre.querySelectorAll('.cmd')].some((c) => c.dataset.text !== undefined)) t0 = now;
            if (t0 !== null && pre.querySelector('.caret.done')) return done(now - t0);
            if (t0 !== null && now > t0 + 20000) return done(-1);
            requestAnimationFrame(tick);
          };
          tick();
        });
        return true;
      })()`);
      // pass every drawing once, then the session
      await b.evaluate(`(async () => { for (const el of document.querySelectorAll('.flow')) { el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 150)); } })()`);
      await b.evaluate(`document.querySelector('#session-cmd').scrollIntoView({ block: 'center' })`);
      const typed = await b.evaluate(`window.typed`);
      assert.ok(typed >= 0 && typed <= 5000, `${tag}: the session typed for ${Math.round(typed)} ms`);
      for (const a of await b.evaluate(TIMINGS)) {
        if (a.name === 'blink') continue; // the caret blinks only while it types, and stops with it (checked above)
        assert.ok(Number.isFinite(a.end) && a.end <= 5000, `${tag}: ${a.name} on ${a.target} runs ${a.end} ms`);
      }
      await sleep(5100);
      assert.deepEqual(await b.evaluate(RUNNING(null)), [], `${tag}: still moving 5 s after the last start`);
    }
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('a drawing at rest plays again on pointing, on focus in its section and on scrolling back to it', { skip, timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    for (const page of ['/', '/id/']) {
      await open(b, origin + page, 1440, 900, false);
      // the Indonesian headline is longer: bring the whole stage into the window first
      await b.evaluate(`document.querySelector('.stage').scrollIntoView({ block: 'center' })`);
      const rest = async (what) => { await mouse(b, 2, 2); await sleep(5200); assert.deepEqual(await b.evaluate(RUNNING('.stage')), [], `${page}: the stage moves before ${what}`); };
      const moves = async (what) => { await sleep(150); assert.ok((await b.evaluate(RUNNING('.stage'))).includes('flow'), `${page}: ${what} did not play the stage again`); };
      await rest('pointing');
      const [x, y] = await b.evaluate(centre('.stage'));
      await mouse(b, x, y);
      await moves('pointing');
      await rest('focus');
      let inHero = false;
      for (let i = 0; i < 40 && !inHero; i++) {
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        inHero = await b.evaluate(`!!document.activeElement.closest('section')?.contains(document.querySelector('.stage'))`);
      }
      assert.ok(inHero, `${page}: Tab never reached the hero`);
      await moves('focus');
      await b.evaluate(`document.activeElement.blur(); document.querySelector('.stage').scrollIntoView({ block: 'center' })`);
      await rest('scrolling back');
      await b.evaluate(`window.scrollTo(0, document.body.scrollHeight)`);
      await sleep(300);
      await b.evaluate(`document.querySelector('.stage').scrollIntoView({ block: 'center' })`);
      await moves('scrolling back');
      // a drawing outside the stage, by pointing
      await b.evaluate(`document.querySelector('.flow:not(.world)').scrollIntoView({ block: 'center' })`);
      await sleep(5200);
      const box = `.flow:not(.world)`;
      assert.deepEqual(await b.evaluate(RUNNING(box)), [], `${page}: the second drawing moves before pointing`);
      const [x2, y2] = await b.evaluate(centre(box));
      await mouse(b, x2, y2);
      await sleep(150);
      assert.ok((await b.evaluate(RUNNING(box))).includes('flow'), `${page}: pointing did not play the second drawing again`);
    }
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

test('reduced motion shows the finished frame the stage rests on, and nothing moves', { skip, timeout: 120000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  // what each part of the stage shows: its visibility, opacity, transform and, for a dashed line, where its dashes stand
  // within one period. Read from the computed styles, not from pixels: a part that has moved stays on its own compositor
  // layer and draws its text with other anti-aliasing, the same frame in other pixels.
  const stageShot = () => b.evaluate(`[...document.querySelectorAll('.stage, .stage *')].map((e, i) => {
    const s = getComputedStyle(e);
    const dashes = s.strokeDasharray === 'none' ? [] : s.strokeDasharray.split(/[ ,]+/).map(parseFloat);
    // an odd list repeats once to make the period (8px is 8 on, 8 off)
    const period = dashes.reduce((n, v) => n + v, 0) * (dashes.length % 2 ? 2 : 1);
    const off = period ? ((parseFloat(s.strokeDashoffset) % period) + period) % period : 0;
    const none = (v, ...id) => (id.includes(v) ? 'none' : v);
    return [i, e.tagName, s.display, s.visibility, s.opacity, none(s.transform, 'matrix(1, 0, 0, 1, 0, 0)'), none(s.scale, '1', '1 1'),
      none(s.translate, '0px', '0px 0px'), s.fillOpacity,
      Math.abs(off - period) < 0.01 ? 0 : +off.toFixed(2)].join(' ');
  })`);
  try {
    b = await browser(chrome);
    for (const page of ['/', '/id/']) for (const [w, h] of [[1440, 900], [390, 844]]) {
      const tag = `${page} ${w}`;
      await open(b, origin + page, w, h, false);
      await mouse(b, 1, 1);
      await sleep(5200);
      const rested = await stageShot();
      await open(b, origin + page, w, h, true);
      await mouse(b, 1, 1);
      await sleep(400);
      assert.deepEqual(await b.evaluate(RUNNING(null)), [], `${tag}: something moves under reduced motion`);
      const still = await stageShot();
      assert.deepEqual(still.map((l, i) => (l === rested[i] ? null : `reduced ${l} | rested ${rested[i]}`)).filter(Boolean), [],
        `${tag}: the reduced-motion stage is not the frame the motion rests on`);
    }
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});
