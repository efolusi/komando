// The product pages present komando as it ships: no amount, plan or feature is called a sample, an example or a
// placeholder, in either language. A plan that is not open yet says "Coming soon" and offers "Get notified".
// The docs pages are left out: there "sample" names a value of a command's output (a queue's `from`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs', 'docs', 'brand']);
const WORDS = /\b(samples?|sample prices?|example prices?|placeholders?|illustrative|contoh|harga contoh)\b/i;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (name.endsWith('.html')) out.push(path);
  }
  return out;
}

const text = (html) => html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z#0-9]+;/g, ' ');
const meta = (html) => [...html.matchAll(/<meta [^>]*content="([^"]*)"/g)].map((m) => m[1]).join(' ');

test('no product page calls a price or a plan a sample, an example or a placeholder', () => {
  const pages = walk(SITE);
  assert.ok(pages.length >= 10, `only ${pages.length} pages found: the walk is broken`);
  for (const path of pages) {
    const html = readFileSync(path, 'utf8');
    const words = `${text(html)} ${meta(html)}`;
    const hit = WORDS.exec(words);
    assert.equal(hit, null, `${relative(SITE, path)} says "${hit && hit[0]}"`);
  }
});
