// This repository is public: its files say what a part does and why, never who asked for it, who checked it or in
// which words, and never where a private note lives. This test reads every tracked text file of the repository except
// Meridian's copy under web/site/assets/meridian/, the package lock, and the product's docs (the sources in
// web/site/docs/src/ and the pages built from them under web/site/docs/ and web/site/id/docs/), where "owner" is a
// server's or a file's owner in the product's own words. It fails on:
//   - a person or a role as a word: "owner", "pemilik", "coordinator", "koordinator", "chief", as in a credit
//     "(owner, 2026-11-18)" or a quote "the owner's points";
//   - the shape of a path into a notes folder outside this repository: a numbered folder ("01-Name/") or a dated note
//     ("2026-01-02-name.md", "2026-01-02-name/").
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
const SKIP = [
  /^web\/site\/assets\/meridian\//,
  /(^|\/)pnpm-lock\.yaml$/,
  /^web\/site\/docs\/src\//,
  /^web\/site\/(id\/)?docs\/.+\.html$/,
];
const WHO = /\b(?:owner|pemilik|coordinator|koordinator|chief)\b/i;
const NOTE = /\b\d{2}-[A-Z][a-z]+\/|\b20\d\d-\d\d-\d\d-[a-z0-9-]+(?:\/|\.md\b)/;
const found = (line) => WHO.exec(line) || NOTE.exec(line);

function files() {
  const all = execFileSync('git', ['ls-files'], { cwd: REPO, encoding: 'utf8' }).split('\n');
  return all.filter((f) => f && !BINARY.test(f) && !SKIP.some((r) => r.test(f)) && basename(f) !== SELF);
}

test('no tracked file credits a person or a role, or points into an outside notes folder', () => {
  const list = files();
  for (const must of ['README.md', 'wrangler.jsonc', '.github/workflows/site.yml', 'scripts/docsgen/main.go', 'web/site/README.md',
    'web/site/pictures/pictures.json', 'web/site/content/drafts/copy.id.mjs', 'web/site/docs/docs.css', 'web/site/docs/build_apps.py'])
    assert.ok(list.includes(must), `${must} is not read: the file list is broken`);
  const hits = [];
  for (const f of list) {
    readFileSync(join(REPO, f), 'utf8').split('\n').forEach((line, i) => {
      const m = found(line);
      if (m) hits.push(`${f}:${i + 1}: ${m[0]} in ${line.trim().slice(0, 80)}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the check catches a credit, a quote, a role and a note path, and leaves code alone', () => {
  for (const line of ['/* flat (owner, after trying the live site) */', "// The owner's points", '# owner, 2026-11-18: a Worker',
    'menunggu pemilik.', 'the coordinator, on the read', "(chief, 2026-12-05)", 'Decision note: `03-Business/x/y.md`',
    'notes `komando/research/2026-11-28-site/note.md`', 'the brief `briefs/2026-12-04-pictures-wanted.md`'])
    assert.ok(found(line), line);
  for (const line of ['button.ownerDocument.getElementById(id)', 'const owners = []', 'the vault keeps your keys',
    'web/site/_shell/en/head.html', 'released on 2026-12-05', 'v0.33.1 (2026-12-20)'])
    assert.ok(!found(line), line);
});
