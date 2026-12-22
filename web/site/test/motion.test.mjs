// The motion of design round 3's motion spec, as the site builds it: what must hold for people who zoom, who ask for
// reduced motion, and who use a screen reader or speech input.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import * as id from '../content/home.id.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const JS = readFileSync(join(SITE, 'assets', 'site.js'), 'utf8');
const CSS = readFileSync(join(SITE, 'assets', 'site.css'), 'utf8');

test('a revealed part starts when its top enters the view, never at a share of its own height', () => {
  // at 400% zoom (320 by 225) a table is many screens tall: a share of its height is never in view
  assert.match(JS, /threshold: 0, rootMargin: `0px 0px -\$\{Math\.round\(line \* 100\)\}% 0px`/);
  assert.match(JS, /once\(win, els\.filter\(\(el\) => !el\.classList\.contains\('in'\)\), 0, /);
  assert.doesNotMatch(JS, /threshold: ?0\.\d/);
});

test('the session Copy says which command it copied and selects only that command when the clipboard is blocked', () => {
  for (const [lang, page] of [['en', renderHome()], ['id', renderHome(id)]]) {
    const button = /<button type="button" class="cpy"[^>]*>/.exec(page)[0];
    assert.match(button, /data-copy="session-copy"/, lang);
    assert.match(button, /data-status-copied="[^"]*komando host ssh exec web1 --yes -- systemctl restart nginx\."/, lang);
    assert.doesNotMatch(button, /Install command|perintah instal/i, lang);
    assert.match(page, /<span class="cmd" id="session-copy">komando host ssh exec web1 --yes -- systemctl restart nginx<\/span>/, lang);
  }
});

test('under reduced motion buttons only change colour and the Pause button is not shown', () => {
  const reduce = CSS.slice(CSS.lastIndexOf('@media (prefers-reduced-motion:reduce){\n  .btn:not(:disabled):hover'));
  assert.match(reduce, /\.btn:not\(:disabled\):hover,\.btn:not\(:disabled\):active,\.btn:not\(:disabled\):hover:active\{transform:none\}/);
  assert.match(reduce, /\.pg \.code \.copy:active,\.pg \.term \.tb \.cpy:active,\.pg-home \.install-line button:active\{transform:none\}/);
  assert.match(reduce, /\.pg-home \.stage \.pause\{display:none\}/);
});

test('the docs search shortcut needs a modifier (WCAG 2.1.4)', () => {
  assert.match(JS, /if \(e\.key !== '\/' \|\| !\(mac \? e\.metaKey : e\.ctrlKey\)/);
});
