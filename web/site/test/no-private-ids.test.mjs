// This repository is public: no tracked file names a row of a private work list, either as a row ("row" or "baris" and
// an ID) or as a bare ID: a list prefix and two to five digits, in either case, also inside a branch-like name such
// as fix/x12-name. This test reads every tracked text file of the repository except Meridian's copy under
// web/site/assets/meridian/ and the package lock. Drawing path data is left out first, and only that: the d="…"
// attribute of an SVG element and the d: '…' property of a drawing built in a script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(SITE, '..', '..');
const SELF = basename(fileURLToPath(import.meta.url));
const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|pdf|zip)$/i;
const SKIP = /^web\/site\/assets\/meridian\/|(^|\/)pnpm-lock\.yaml$/;

const PREFIX = '(?:W|M|O|U|A|C|K|KK|SO|PY|TL|MD)';
// a row named as a row: "row W28", "rows O19 and A22", "baris C483"
const NAMED = new RegExp(`\\b(?:rows?|baris)\\s+${PREFIX}\\d+`, 'i');
// a bare ID: not glued to a letter, a digit or a backslash before it (so \u3164 is a character, not an ID), and not
// followed by a letter or a digit (so #C1234A is a colour)
const BARE = new RegExp(`(?<![A-Za-z0-9_\\\\])${PREFIX}\\d{2,5}(?![A-Za-z0-9_])`, 'i');
const PATH_DATA = /\bd(?:=|:\s*)(["'])[^"']*\1/g;
const strip = (text) => text.replace(PATH_DATA, ' ');
const found = (line) => NAMED.exec(strip(line)) || BARE.exec(strip(line));

function files() {
  const all = execFileSync('git', ['ls-files'], { cwd: REPO, encoding: 'utf8' }).split('\n');
  return all.filter((f) => f && !BINARY.test(f) && !SKIP.test(f) && basename(f) !== SELF);
}

test('no tracked file names a row of a private work list', () => {
  const list = files();
  for (const must of ['.github/workflows/site.yml', 'wrangler.jsonc', 'scripts/docsgen/main.go', 'web/site/README.md', 'web/site/pictures/pictures.json'])
    assert.ok(list.includes(must), `${must} is not read: the file list is broken`);
  const hits = [];
  for (const f of list) {
    readFileSync(join(REPO, f), 'utf8').split('\n').forEach((line, i) => {
      const m = found(line);
      if (m) hits.push(`${f}:${i + 1}: ${m[0]}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the check catches a row in each form, and leaves drawings, characters and colours alone', () => {
  for (const line of ['// the draft pages of row W28', '(baris o19 dan A22)', 'rows U34 and W27', '// W43 and W68: the page',
    'fixed in C12345.', 'the ID in backticks: `M38`', 'branch fix/o19-site', 'the shape (MD110)', '"A22"'])
    assert.ok(found(line), line);
  for (const line of ['<path d="M12 2.18a2 2 0 0 0-1.66 0L2.6 6.08"/>', "['path', { d: 'M20 6 9 17l-5-5' }]",
    'OWASP LLM01 and LLM10', 'SHA256 and X25519', 'NAT64 and INT64', '#C1234A', 'a filler \\u3164 here', 'U+2026', 'a11y'])
    assert.ok(!found(line), line);
});
