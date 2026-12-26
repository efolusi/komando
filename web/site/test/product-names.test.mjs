// A product name a person reads starts with a capital: Komando, Meridian. Lower case stays for what a person
// types or a machine reads (commands, packages, files, hosts, code), and for the words a program prints, which the pages quote as it prints them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', 'assets', 'content', 'test']);

const pages = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.isDirectory()) return SKIP.has(e.name) ? [] : pages(join(dir, e.name));
  return e.name.endsWith('.html') ? [join(dir, e.name)] : [];
});

// On screen in the command line or the apps, word for word.
const PRINTED = [
  /komando (needs your OK|minta persetujuan Anda)/g,
  /komando: (allow|show|izinkan)/g,
  /komando (did not run|was updated|runs:|said:|did not let the agent)/g,
  /komando v\d+\.\d+\.\d+ is older/g,
];

// A word after the name that makes it a command.
const SUBCOMMANDS = 'agent audit cache cluster completion config copy credential database doctor export group guide host import list login logout policy queue registry schema site snippet ssh-gate status storage test update version vpn';
const COMMAND = new RegExp(`^(\\s+(--?\\w|<\\w|\\[\\w)|\\s+(${SUBCOMMANDS.replaceAll(' ', '|')})(?![\\w-]))`);
const NAME = /(?<![\w./\\@:#$=~-])(komando|meridian)(?![\w/\\@=_-]|\.\w|:\S)/g;

// The error reference's Message column is what the command line prints.
const ERROR_ROW = /(<tr>\s*<td[^>]*>\s*<code>[A-Z0-9_]+<\/code>\s*<\/td>\s*<td[^>]*>[^<]*<\/td>\s*)<td[^>]*>[\s\S]*?<\/td>/g;

function prose(html) {
  return html
    .replace(ERROR_ROW, '$1')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|pre|code|kbd|samp)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    // a command block with its Copy button (the docs home's install line) is code too
    .replace(/<div class="code\b[^"]*"[^>]*>[\s\S]*?<\/div>/g, ' ')
    .replace(/<[^>]*>/g, (tag) => ` ${[...tag.matchAll(/\b(?:content|alt|title|aria-label|placeholder)="([^"]*)"/g)].map((m) => m[1]).join(' ; ')} `);
}

function lowerNames(html) {
  let text = prose(html);
  for (const phrase of PRINTED) text = text.replace(phrase, ' ');
  return [...text.matchAll(NAME)]
    .filter((m) => !COMMAND.test(text.slice(m.index + m[0].length, m.index + m[0].length + 40)))
    .map((m) => text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ').trim());
}

test('the rule finds a name in prose and leaves code and commands', () => {
  assert.equal(lowerNames('<p>Then komando asks.</p>').length, 1);
  assert.equal(lowerNames('<meta name="description" content="What komando does">').length, 1);
  assert.deepEqual(lowerNames('<p>Run <code>komando list</code> or komando test web1 at komando.efolusi.com.</p>'), []);
  assert.equal(lowerNames('<a class="logo"><span class="mark"><svg></svg></span>komando</a>').length, 1);
  assert.deepEqual(lowerNames('<div class="code cmd"><span id="start-1">komando</span><button class="copy">Copy</button></div><p>Then Komando asks.</p>'), []);
});

// Left out for now, until sgnd/komando#1004 lands: the English pages that scripts/docsgen builds from sgnd/komando's
// docs/features, whose words are fixed there. Exact paths, no pattern, so no site-owned page can hide here; the docs
// home's search entries for these pages quote them and are left out too. Every other page, and every Indonesian
// page, is checked. The last test fails when a path here is gone or has no lower-case name left: then take it out.
const FROM_CLI_DOCS = [
  'docs/cli/answers/index.html', 'docs/cli/caches/index.html', 'docs/cli/cloud/index.html', 'docs/cli/cluster/index.html',
  'docs/cli/commands/index.html', 'docs/cli/databases/index.html', 'docs/cli/error-codes/index.html', 'docs/cli/files/index.html',
  'docs/cli/health/index.html', 'docs/cli/import/index.html', 'docs/cli/index.html', 'docs/cli/output/index.html',
  'docs/cli/queues/index.html', 'docs/cli/registry/index.html', 'docs/cli/rotate/index.html', 'docs/cli/servers/index.html',
  'docs/cli/storage/index.html', 'docs/cli/system/index.html', 'docs/cli/tunnels/index.html', 'docs/cli/vpn/index.html',
  'docs/cli/windows/index.html',
  'docs/shared/glossary/index.html', 'docs/shared/install/index.html', 'docs/shared/safety/index.html',
  'docs/shared/secrets/index.html', 'docs/shared/security-standards/index.html', 'docs/shared/settings/index.html',
  'docs/shared/targets/index.html',
];
const ENTRY = /<li role="option"[^>]*data-href="\.\.\/([^"]*)"[^>]*>[\s\S]*?<\/li>/g;
const fromCliDocs = (href) => FROM_CLI_DOCS.includes(`${href}index.html`);

function pageNames(rel, html) {
  if (FROM_CLI_DOCS.includes(rel)) return [];
  return lowerNames(rel === 'docs/index.html' ? html.replace(ENTRY, (m, href) => (fromCliDocs(href) ? ' ' : m)) : html);
}

test('only the listed pages built from the CLI feature docs are left out', () => {
  const p = '<p>Then komando asks.</p>';
  for (const rel of ['index.html', 'security/index.html', 'docs/shared/cloud-plan/index.html', 'docs/cli/sites/index.html', 'docs/desktop/agent/index.html', 'id/docs/cli/servers/index.html', 'id/docs/shared/safety/index.html'])
    assert.equal(pageNames(rel, p).length, 1, `${rel} is site-owned, not listed or Indonesian, and must be checked`);
  for (const rel of ['docs/cli/servers/index.html', 'docs/cli/index.html', 'docs/shared/safety/index.html'])
    assert.equal(pageNames(rel, p).length, 0, rel);
  const entry = (href) => `<li role="option" id="dp-2" data-href="../${href}" hidden><span class="o-d">Then komando asks.</span></li>`;
  assert.equal(pageNames('docs/index.html', entry('docs/cli/answers/') + entry('docs/shared/install/')).length, 0);
  assert.equal(pageNames('docs/index.html', entry('docs/shared/cloud-plan/')).length, 1, 'a search entry of a site-owned page is checked');
  assert.equal(pageNames('docs/index.html', entry('docs/cli/answers/') + p).length, 1, 'the rest of the docs home is checked');
});

test('every listed CLI feature docs page still exists and still has a lower-case name, so the list only shrinks', () => {
  const built = new Set(pages(SITE).map((p) => relative(SITE, p)));
  const stale = FROM_CLI_DOCS.filter((rel) => !built.has(rel) || lowerNames(readFileSync(join(SITE, rel), 'utf8')).length === 0);
  assert.deepEqual(stale, [], 'gone or fixed: take these paths out of FROM_CLI_DOCS');
  const home = readFileSync(join(SITE, 'docs/index.html'), 'utf8');
  const quoted = [...home.matchAll(ENTRY)].filter((m) => fromCliDocs(m[1])).flatMap((m) => lowerNames(m[0]));
  assert.ok(quoted.length > 0, 'the docs home search entries of the listed pages hold no lower-case name: check FROM_CLI_DOCS');
});

test('every product name in the prose of the built pages starts with a capital', () => {
  const found = pages(SITE).flatMap((p) => pageNames(relative(SITE, p), readFileSync(p, 'utf8')).map((s) => `${relative(SITE, p)}: ${s}`));
  assert.equal(found.length, 0, `${found.length} lower-case product names, the first 40:\n${found.slice(0, 40).join('\n')}`);
});
