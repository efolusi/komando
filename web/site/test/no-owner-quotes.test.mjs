// This repository is public: the site's files say what a part does and why, never who asked for it or in which words,
// and never where a private note lives. This test reads:
//   - the site's code: assets/ (not Meridian's copy under assets/meridian/), test/, build.mjs, pages.mjs, parts.mjs,
//     docs/docs.css and docs/build_apps.py;
//   - the page sources: content/*.mjs and content/drafts/*.mjs;
//   - every Markdown file under web/ except the docs sources in web/site/docs/src/, where "owner" is a server's or a
//     file's owner in the product's own words.
// It fails on "owner" or "pemilik" as a word (a credit such as "(owner, 2026-11-18)" or a quote such as "the owner's
// points"), and on a path into the private notes ("brainOS", "_handover/", "05-Knowledge/").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(SITE, '..', '..');
const SELF = basename(fileURLToPath(import.meta.url));
const OWNER = /\b(?:owner|pemilik)\b/i;
const NOTES = /\bbrainOS\b|_handover\/|05-Knowledge\//;

const INCLUDE = [
  /^web\/site\/assets\/.+\.(css|js|mjs)$/,
  /^web\/site\/test\/.+\.mjs$/,
  /^web\/site\/(build|pages|parts)\.mjs$/,
  /^web\/site\/docs\/(docs\.css|build_apps\.py)$/,
  /^web\/site\/content\/(drafts\/)?[^/]+\.mjs$/,
  /^web\/.+\.md$/,
];
const EXCLUDE = [/^web\/site\/assets\/meridian\//, /^web\/site\/docs\/src\//];

function files() {
  const all = execFileSync('git', ['ls-files', '--', 'web'], { cwd: REPO, encoding: 'utf8' }).split('\n');
  return all.filter((f) => INCLUDE.some((r) => r.test(f)) && !EXCLUDE.some((r) => r.test(f)) && basename(f) !== SELF);
}

test('no site file credits or quotes the owner, or points into the private notes', () => {
  const list = files();
  for (const must of ['web/site/README.md', 'web/site/pages.mjs', 'web/site/parts.mjs', 'web/site/content/drafts/copy.id.mjs', 'web/site/assets/site.css'])
    assert.ok(list.includes(must), `${must} is not read: the file list is broken`);
  const hits = [];
  for (const f of list) {
    readFileSync(join(REPO, f), 'utf8').split('\n').forEach((line, i) => {
      if (OWNER.test(line) || NOTES.test(line)) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the check catches the forms a credit, a quote or a note path takes', () => {
  for (const line of ['/* flat (owner, after trying the live site) */', "// The owner's points", '# owner, 2026-11-18: a Worker',
    'menunggu pemilik.', 'Decision note: brainOS `komando/plans/x.md`', 'the vault: `_handover/briefs/x.md`'])
    assert.ok(OWNER.test(line) || NOTES.test(line), line);
  for (const line of ['button.ownerDocument.getElementById(id)', 'const owners = []', 'the vault keeps your keys'])
    assert.ok(!OWNER.test(line) && !NOTES.test(line), line);
});
