// This repository is public: no file of the site names a row of a private work list ("row W28", "baris O19", a bare
// W43, U34 or C1234). A comment or a draft says what the work is, never which row tracks it. Drawing path data
// (M12 L22 C…, A22 …) is left out before the check, and Meridian's copy under assets/meridian/ is not ours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(SITE, '..', '..');
const SELF = basename(fileURLToPath(import.meta.url));
const TEXT = /\.(css|js|mjs|py|go|html|json|md|yml|yaml)$/;
const SKIP = /^web\/site\/assets\/meridian\/|^web\/site\/assets\/icons\/|pnpm-lock\.yaml$/;

// a row named as a row: "row W28", "rows O19 and A22", "baris C483"
export const NAMED = /\b(?:rows?|baris)\s+[A-Z]{1,3}\d+/;
// a bare row ID: the prefixes the private lists use, then two to four digits
export const BARE = /(?<![\w#.-])(?:W|M|O|U|A|C|K|KK|SO|PY|TL)\d{2,4}(?![\w])/;

// drawing path data: d="…", and quoted strings made only of path commands and numbers
const PATH = /\bd=(["'])[^"']*\1|(["'`])[MmLlHhVvCcSsQqTtAaZz][MmLlHhVvCcSsQqTtAaZz\d\s.,-]*\2/g;
export const strip = (text) => text.replace(PATH, ' ');

export function files() {
  const out = execFileSync('git', ['ls-files', '--', 'web', 'scripts/docsgen'], { cwd: REPO, encoding: 'utf8' });
  return out.split('\n').filter((f) => TEXT.test(f) && !SKIP.test(f) && basename(f) !== SELF);
}

test('no file of the site names a row of a private work list', () => {
  const list = files();
  assert.ok(list.length >= 200, `only ${list.length} files found: the list is broken`);
  const hits = [];
  for (const f of list) {
    strip(readFileSync(join(REPO, f), 'utf8')).split('\n').forEach((line, i) => {
      const m = NAMED.exec(line) || BARE.exec(line);
      if (m) hits.push(`${f}:${i + 1}: ${m[0]}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the check catches a row in each form, and leaves drawings and standard names alone', () => {
  for (const line of ['// the draft pages of row W28', '(baris O19 dan A22)', 'rows U34 and W27', '// W43 and W68: the page', 'fixed in C1234.'])
    assert.ok(NAMED.test(strip(line)) || BARE.test(strip(line)), line);
  for (const line of ['<path d="M12 2.18a2 2 0 0 0-1.66 0L2.6 6.08"/>', "layers: '<path d=\"M22 17.65-9.17 4.16\"/>'",
    'OWASP LLM01 and LLM10', 'SHA256 and X25519', 'NAT64 and INT64', '#C1234A', 'icon-W28.svg', 'U+2026'])
    assert.ok(!NAMED.test(strip(line)) && !BARE.test(strip(line)), line);
});
