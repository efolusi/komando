// What a visitor reads and clicks on every built page: no link to nowhere, no build path shown as text, one contact
// address, and a way to report a bug (the newcomer walk of 2026-12-29).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTACT, NEW_ISSUE, RELEASES } from '../content/contact.mjs';
import { icon } from '../parts.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'src', 'drafts', '_shell']);
const pages = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (SKIP.has(n)) return [];
  return statSync(p).isDirectory() ? pages(p) : n.endsWith('.html') ? [p] : [];
});
const ALL = pages(SITE).map((p) => [relative(SITE, p), readFileSync(p, 'utf8')]);
const read = (f) => readFileSync(join(SITE, f), 'utf8');
const shown = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');

test('the walk reads enough pages', () => assert.ok(ALL.length > 60, `${ALL.length} pages`));

test('no link on any page has an empty address', () => {
  const bad = ALL.filter(([, h]) => /<a\b[^>]*\shref=""/.test(h)).map(([f]) => f);
  assert.deepEqual(bad, [], `links with href="" on: ${bad.join(', ')}`);
});

test('no page shows a build path or its own address as text', () => {
  const words = [/web\/site\/docs\/src\//, /Help link for this page/, /Tautan bantuan untuk halaman ini/];
  for (const [f, h] of ALL) for (const w of words) assert.doesNotMatch(shown(h), w, `${f} shows ${w}`);
});

// the label of the bug link, by the language of the page
const ISSUE_LABEL = { en: 'Open an issue', id: 'Laporkan masalah' };

test('the footer of every page names the contact address and where to report a bug, in its language', () => {
  const bad = [];
  for (const [f, h] of ALL) {
    const at = h.lastIndexOf('<footer');
    if (at < 0) continue;
    const foot = h.slice(at);
    const lang = /<html[^>]*\blang="id"/.test(h) ? 'id' : 'en';
    if (!foot.includes(`href="mailto:${CONTACT}">${CONTACT}</a>`)) bad.push(`${f}: no contact address`);
    if (!foot.includes(`href="${NEW_ISSUE}">${ISSUE_LABEL[lang]}</a>`)) bad.push(`${f}: no "${ISSUE_LABEL[lang]}" link`);
  }
  assert.ok(ALL.filter(([, h]) => h.includes('<footer')).length > 60, 'fewer than 60 pages with a footer: the walk is broken');
  assert.deepEqual(bad, []);
});

test('the paid plans point to the releases, and the license card gives the address', () => {
  for (const f of ['pricing/index.html', 'id/pricing/index.html']) {
    const h = read(f);
    assert.doesNotMatch(h, /href="#notify"/, `${f}: a plan still jumps to #notify`);
    assert.ok((h.match(new RegExp(`href="${RELEASES}"`, 'g')) || []).length >= 2, `${f}: Pro and Team do not link the releases`);
    assert.ok(h.includes(`href="mailto:${CONTACT}"`), `${f}: the license card has no address`);
  }
});

test('only the one contact address shows on any page', () => {
  for (const [f, h] of ALL) {
    for (const m of shown(h).matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) {
      if (/^(git@|.*@(example|localhost)|.*\.(svg|png)$)/.test(m[0]) || !/efolusi|komando/i.test(m[0])) continue;
      assert.equal(m[0], CONTACT, `${f} shows ${m[0]}`);
    }
  }
});

test('the hero link to the session shows no play icon: it jumps to a typed session, not a video', () => {
  for (const f of ['index.html', 'id/index.html']) {
    const a = /<a class="btn btn-secondary" href="#session">([\s\S]*?)<\/a>/.exec(read(f));
    assert.ok(a, `${f}: no link to the session`);
    assert.ok(!a[1].includes(icon('play', 18)), `${f}: the session link carries a play icon`);
  }
});
