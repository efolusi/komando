// The docs search driven on a small stand-in page: the states of the list (open, rows, no match) and the keys
// (arrows, Escape, Tab, Enter), as a reader meets them. The stand-in has only what setupSearch touches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupSearch } from '../assets/site.js';

class El {
  constructor(tag, attrs = {}, text = '') {
    this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.children = []; this.parentElement = null; this.listeners = {};
    this.ownText = text; this.dataset = {}; this.offsetTop = 0; this.offsetHeight = 56; this.scrollTop = 0; this.clientHeight = 400; this.value = '';
    for (const [k, v] of Object.entries(attrs)) if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
  }
  get id() { return this.attrs.id; }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(on) { if (on) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get textContent() { return this.ownText + this.children.map((c) => c.textContent).join(''); }
  set textContent(t) { this.ownText = t; this.children = []; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  append(...kids) { for (const k of kids) { if (k.parentElement) k.parentElement.children = k.parentElement.children.filter((c) => c !== k); k.parentElement = this; this.children.push(k); } }
  replaceChildren(...kids) { this.children = []; this.ownText = ''; this.append(...kids); }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type, extra = {}) { const e = { type, target: this, preventDefault() { this.defaultPrevented = true; }, ...extra }; for (const fn of this.listeners[type] || []) fn(e); return e; }
  contains(el) { for (let e = el; e; e = e.parentElement) if (e === this) return true; return false; }
  closest(sel) { for (let e = this; e; e = e.parentElement) if (e.matches && e.matches(sel)) return e; return null; }
  matches(sel) {
    return sel.split(',').some((one) => {
      const s = one.trim();
      if (/^[a-z]+$/.test(s)) return this.tagName === s.toUpperCase();
      if (s.startsWith('.')) return (this.attrs.class || '').split(' ').includes(s.slice(1));
      const m = /^\[([a-z-]+)(?:="([^"]*)")?\]$/.exec(s);
      return m ? (m[2] === undefined ? m[1] in this.attrs : this.attrs[m[1]] === m[2]) : false;
    });
  }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelector(sel) { return this.all().find((e) => e.matches(sel)) || null; }
  querySelectorAll(sel) { return this.all().filter((e) => e.matches(sel)); }
  focus() {}
}

const PAGES = [
  ['Databases', 'CLI', 'Query, back up and restore databases.', '../docs/cli/databases/'],
  ['Caches', 'CLI', 'Read keys of a cache.', '../docs/cli/caches/'],
  ['VPNs', 'CLI', 'Reach servers behind a VPN.', '../docs/cli/vpn/'],
  ['Databases', 'Desktop', 'Query a database safely.', '../docs/desktop/databases/'],
];

function page() {
  const body = new El('body');
  const box = new El('div', { class: 'search-wrap' });
  const form = new El('form', { class: 'search', 'data-search': '', 'data-found': '{n} pages match.', 'data-found1': 'One page matches.' });
  const input = new El('input', { 'aria-controls': 'docs-results', 'aria-expanded': 'false' });
  form.append(input, new El('kbd'));
  const pop = new El('div', { class: 'search-pop', hidden: '' });
  const list = new El('ul', { role: 'listbox', id: 'docs-results' });
  PAGES.forEach(([t, g, d, href], n) => {
    const row = new El('li', { role: 'option', id: `dp-${n}`, 'aria-selected': 'false', 'data-href': href, hidden: '' });
    const tx = new El('span', { class: 'o-tx' });
    tx.append(new El('span', { class: 'o-t' }, t), new El('span', { class: 'o-d' }, d));
    row.append(new El('span', { class: 'o-ic' }), tx, new El('span', { class: 'o-g' }, g));
    row.offsetTop = n * 56;
    list.append(row);
  });
  const hint = new El('p', { class: 'search-msg', 'data-search-hint': '' }, 'Type a task.');
  const noneP = new El('p', { class: 'search-msg', 'data-search-none': '', hidden: '' });
  const noneT = new El('span', { 'data-template': 'No page matches “{q}”.' });
  noneP.append(noneT);
  const guide = new El('a', { class: 'search-guide', href: '#guides', 'data-search-none': '', hidden: '' });
  pop.append(list, hint, noneP, guide);
  const status = new El('p', { role: 'status', 'data-search-status': '' });
  box.append(form, pop, status);
  body.append(box);
  const doc = {
    listeners: {}, body,
    querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.all().find((e) => e.id === id) || null,
    createTextNode: (t) => new El('#text', {}, t), createElement: (t) => new El(t),
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
  };
  const win = { location: { href: '/docs/' }, navigator: { platform: 'MacIntel' }, matchMedia: () => ({ matches: false }) };
  setupSearch(doc, win);
  const type = (v) => { input.value = v; input.fire('input'); };
  const key = (k, extra = {}) => input.fire('keydown', { key: k, ...extra });
  const shown = () => list.children.filter((r) => !r.hidden).map((r) => `${r.querySelector('.o-t').textContent} ${r.querySelector('.o-g').textContent}`);
  const state = () => ({ open: !pop.hidden, hint: !hint.hidden, none: !noneP.hidden, guide: !guide.hidden, rows: shown(), active: input.getAttribute('aria-activedescendant'), status: status.textContent });
  return { input, form, list, pop, win, type, key, state, rows: () => list.children };
}

test('the field opens on the hint, and one letter keeps the hint (no "No page matches" on the first key)', () => {
  const p = page();
  p.input.fire('focus');
  assert.deepEqual([p.state().open, p.state().hint, p.state().none, p.state().rows.length], [true, true, false, 0]);
  p.type('v');
  assert.deepEqual([p.state().hint, p.state().none, p.state().status], [true, false, '']);
});

test('a word shows the matching rows, the first active, and the count for a screen reader', () => {
  const p = page();
  p.input.fire('focus');
  p.type('databases');
  const s = p.state();
  assert.deepEqual(s.rows, ['Databases CLI', 'Databases Desktop']);
  assert.equal(s.active, 'dp-0');
  assert.equal(s.status, '2 pages match.');
  assert.deepEqual([s.hint, s.none], [false, false]);
});

test('no match shows the no-match line with the words typed and the way to the feature guide', () => {
  const p = page();
  p.input.fire('focus');
  p.type('zzqx');
  const s = p.state();
  assert.deepEqual([s.none, s.guide, s.hint, s.rows.length], [true, true, false, 0]);
  assert.equal(s.status, 'No page matches “zzqx”.');
  // Tab moves on to the guide link, so the list stays open; Shift-Tab leaves and closes it
  p.key('Tab');
  assert.equal(p.state().open, true);
  p.key('Tab', { shiftKey: true });
  assert.equal(p.state().open, false);
});

test('the arrows move round the rows, Escape closes then clears, Enter opens the active row', () => {
  const p = page();
  p.input.fire('focus');
  p.type('databases');
  p.key('ArrowDown');
  assert.equal(p.state().active, 'dp-3');
  p.key('ArrowDown');
  assert.equal(p.state().active, 'dp-0');
  p.key('ArrowUp');
  assert.equal(p.state().active, 'dp-3');
  // every row but the active one is not selected, the hidden ones too
  assert.deepEqual(p.rows().filter((r) => r.getAttribute('aria-selected') === 'true').map((r) => r.id), ['dp-3']);
  p.form.fire('submit');
  assert.equal(p.win.location.href, '../docs/desktop/databases/');
  const q = page();
  q.input.fire('focus');
  q.type('vpn');
  q.key('Escape');
  assert.equal(q.state().open, false);
  q.key('Escape');
  assert.equal(q.input.value, '');
});

test('a row that the next key hides does not stay selected', () => {
  const p = page();
  p.input.fire('focus');
  p.type('databases');
  p.type('vpn');
  assert.deepEqual(p.rows().filter((r) => r.getAttribute('aria-selected') === 'true').map((r) => r.id), ['dp-2']);
});
