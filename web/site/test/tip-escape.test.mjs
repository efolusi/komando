// Escape dismisses the tooltip of a header tool (language, theme, GitHub; WCAG 1.4.13): the focused or hovered tool gets
// data-tip-off, which the CSS hides its tooltip by, until focus moves on or the pointer leaves it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupTipEscape } from '../assets/site.js';

const SITE_CSS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'site.css'), 'utf8');

function tool(hovered = false) {
  const attrs = new Map();
  const on = new Map();
  return {
    attrs,
    hovered,
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
    matches(sel) { return sel === ':hover' && this.hovered; },
    added: 0,
    hasAttribute: (k) => attrs.has(k),
    addEventListener(k, f, opts) { this.added++; assert.equal(opts && opts.once, true, 'listeners are added once'); on.set(k, f); },
    fire: (k) => { const f = on.get(k); on.delete(k); f?.(); },
  };
}

function page(tools, active) {
  let keydown;
  return {
    activeElement: active,
    querySelectorAll: () => tools,
    addEventListener: (k, f) => { if (k === 'keydown') keydown = f; },
    key: (key) => keydown({ key }),
  };
}

test('Escape hides the focused tool\'s tooltip until it loses focus; other tools keep theirs', () => {
  const [lang, theme, gh] = [tool(), tool(), tool()];
  const doc = page([lang, theme, gh], gh);
  setupTipEscape(doc);
  doc.key('Tab');
  assert.equal(gh.attrs.has('data-tip-off'), false, 'another key does nothing');
  doc.key('Escape');
  assert.equal(gh.attrs.has('data-tip-off'), true);
  assert.equal(lang.attrs.has('data-tip-off') || theme.attrs.has('data-tip-off'), false);
  doc.key('Escape');
  assert.equal(gh.added, 2, 'a second Escape adds no more listeners');
  gh.fire('blur');
  assert.equal(gh.attrs.has('data-tip-off'), false, 'focus moving on brings the tooltip back');
});

test('Escape hides the hovered tool\'s tooltip until the pointer leaves', () => {
  const theme = tool(true);
  const doc = page([tool(), theme, tool()], null);
  setupTipEscape(doc);
  doc.key('Escape');
  assert.equal(theme.attrs.has('data-tip-off'), true);
  theme.fire('mouseleave');
  assert.equal(theme.attrs.has('data-tip-off'), false);
});

test('the CSS hides a tooltip marked data-tip-off', () => {
  assert.match(SITE_CSS, /\[data-tip\]\[data-tip-off\]::after\{opacity:0;visibility:hidden\}/);
});
