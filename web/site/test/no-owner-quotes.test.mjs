// This repository is public: the site's own code and its comments say what a part does and why, never who asked for
// it or in which words. A comment such as "(owner, after trying the live site: ...)" fails here; the reason it carried
// is written as the reason. Meridian's copy under assets/meridian/ is not ours and is left out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SELF = basename(fileURLToPath(import.meta.url));
const CODE = /\.(css|js|mjs|py)$/;
// "owner" as a word, in any form a quote or a credit takes: "(owner, ...)", "the owner's points", "owner: ..."
const OWNER = /\bowner\b|\bowner['’]s\b/i;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === 'node_modules' || relative(SITE, path) === join('assets', 'meridian')) continue;
    if (statSync(path).isDirectory()) walk(path, out);
    else if (CODE.test(name) && name !== SELF) out.push(path);
  }
  return out;
}

const files = () => [
  ...walk(join(SITE, 'assets')),
  ...walk(join(SITE, 'test')),
  join(SITE, 'build.mjs'),
  join(SITE, 'docs', 'docs.css'),
  join(SITE, 'docs', 'build_apps.py'),
];

test('no comment in the site\'s own code quotes or credits the owner', () => {
  const list = files();
  assert.ok(list.length >= 20, `only ${list.length} files found: the walk is broken`);
  const hits = [];
  for (const path of list) {
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
      if (OWNER.test(line)) hits.push(`${relative(SITE, path)}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the check catches the forms a quote takes', () => {
  for (const line of ['/* flat (owner, after trying the live site) */', "// The owner's points", '# owner, 2026-11-18: a Worker'])
    assert.match(line, OWNER, line);
  for (const line of ['button.ownerDocument.getElementById(id)', 'const owners = []'])
    assert.doesNotMatch(line, OWNER, line);
});
