// The command line docs are built from the release the site names (docsgen -tag): every docs page says which, the
// install pages pin that release, and the words the site does not show stay out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { release } from '../content/home.en.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (n === 'src') return [];
  return statSync(p).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
});
const docsgen = ['docs/cli', 'docs/shared', 'id/docs/cli', 'id/docs/shared'].flatMap((d) => pages(join(SITE, d)));

test('every command line docs page is built from the release the home page names', () => {
  assert.ok(docsgen.length > 60, `${docsgen.length} pages`);
  for (const p of docsgen) {
    const found = /<meta name="docs-source" content="sgnd\/komando (v\d+\.\d+\.\d+)">/.exec(readFileSync(p, 'utf8'));
    assert.ok(found, `${relative(SITE, p)} names no source`);
    assert.equal(found[1], release, `${relative(SITE, p)} is built from ${found[1]}, the site names ${release}: rebuild the docs (docs/README.md)`);
  }
});

test('the install pages pin the release the site names, in both languages', () => {
  for (const f of ['docs/shared/install/index.html', 'id/docs/shared/install/index.html']) {
    const page = readFileSync(join(SITE, f), 'utf8');
    assert.match(page, new RegExp(`raw\\.githubusercontent\\.com/sgnd/komando/${release.replace(/\./g, '\\.')}/install\\.sh \\| KOMANDO_VERSION=${release.replace(/\./g, '\\.')} sh`), f);
    // the "read the script first" lines pin it too (older releases are named only where the page explains them)
    assert.match(page, new RegExp(`-fsSLO https://raw\\.githubusercontent\\.com/sgnd/komando/${release.replace(/\./g, '\\.')}/install\\.sh\\nless install\\.sh\\nKOMANDO_VERSION=${release.replace(/\./g, '\\.')} sh install\\.sh`), f);
  }
});

test('no docs page calls a message an example', () => {
  for (const p of docsgen) assert.doesNotMatch(readFileSync(p, 'utf8'), /an example message|Example message|contoh pesan/i, relative(SITE, p));
});

test('the error codes pages of both languages list the same codes, in the same order', () => {
  const codes = (f) => [...readFileSync(join(SITE, f), 'utf8').matchAll(/<tr><td><code>([A-Z0-9_]+)<\/code><\/td><td>\d+<\/td>/g)].map((m) => m[1]);
  const en = codes('docs/cli/error-codes/index.html');
  assert.ok(en.length > 300, `${en.length} codes`);
  assert.deepEqual(codes('id/docs/cli/error-codes/index.html'), en);
});

test('the Indonesian lists of what the guard does not stop yet have as many items as the English', () => {
  const items = (f) => {
    const page = readFileSync(join(SITE, f), 'utf8');
    const h = page.indexOf('id="what-the-guard-does-not-stop-yet"');
    const list = page.slice(page.indexOf('<ul', h), page.indexOf('</ul>', h));
    return (list.match(/<li>/g) || []).length;
  };
  assert.equal(items('id/docs/shared/safety/index.html'), items('docs/shared/safety/index.html'));
});
