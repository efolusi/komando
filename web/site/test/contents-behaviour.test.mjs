// "On this page" driven on a small stand-in page: the reader chooses a link, the page scrolls there in a few frames,
// and the mark stays on the choice until its heading leaves the screen or the reader scrolls on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupToc } from '../assets/site.js';

function page(tops, height = 900) {
  const listeners = {};
  const on = (type, fn) => { (listeners[type] ||= []).push(fn); };
  const fire = (type, e = {}) => (listeners[type] || []).forEach((fn) => fn(e));
  const heads = tops.map((top, i) => ({ id: `h${i}`, top, getBoundingClientRect() { return { top: this.top }; } }));
  const links = heads.map((h) => {
    const attrs = {}; const own = {};
    return {
      hash: `#${h.id}`, attrs,
      setAttribute(k, v) { attrs[k] = v; }, removeAttribute(k) { delete attrs[k]; },
      addEventListener(type, fn) { (own[type] ||= []).push(fn); },
      click() { (own.click || []).forEach((fn) => fn()); },
    };
  });
  const doc = {
    querySelectorAll: (sel) => (sel.startsWith('.g-toc a') ? links : []),
    getElementById: (id) => heads.find((h) => h.id === id),
  };
  const win = { innerHeight: height, addEventListener: on, requestAnimationFrame: (fn) => fn() };
  setupToc(doc, win);
  // the page moves by dy: every heading's top moves up by it, then one scroll event
  const scroll = (dy) => { heads.forEach((h) => { h.top -= dy; }); fire('scroll'); };
  const marked = () => links.findIndex((a) => a.attrs['aria-current'] === 'location');
  return { links, heads, scroll, marked, fire };
}

test('a chosen link is marked while the page scrolls to it, also when a short section lets the next heading in', () => {
  // headings 0..3; heading 2 is a short section: once it is at the top, heading 3 sits at 150 px, above the 180 px line
  const p = page([0, 600, 1500, 1650]);
  p.links[2].click();
  assert.equal(p.marked(), 2, 'the click marks the choice at once, before the page moves');
  for (const dy of [500, 500, 500]) { p.scroll(dy); assert.equal(p.marked(), 2, `still the choice at heading top ${p.heads[2].top}`); }
  assert.equal(p.heads[3].top, 150);
});

test('the choice is let go when its heading leaves the top of the screen, or when the reader scrolls on', () => {
  const p = page([0, 600, 1500, 1650]);
  p.links[2].click();
  p.scroll(1500);
  assert.equal(p.marked(), 2);
  p.scroll(100);
  assert.equal(p.marked(), 3, 'heading 2 left the top: the reading decides again');
  const q = page([0, 600, 1500, 1650]);
  q.links[2].click();
  q.scroll(1500);
  q.fire('wheel');
  q.scroll(1);
  assert.equal(q.marked(), 3, 'a wheel lets the choice go');
});
