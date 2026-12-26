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

// On screen in the command line or the apps, word for word: the name with up to two words on each side, read from
// the programs' sources by test/printed-names.py (sgnd/komando at the site's release, and komando-apps) into
// test/printed-names.json. A quote of these words keeps the program's lower case; see the last tests.
const PRINTED_FILE = JSON.parse(readFileSync(join(SITE, 'test', 'printed-names.json'), 'utf8'));
const squash = (s) => s.replace(/\s+/g, ' ');
const PRINTED = [...new Set(PRINTED_FILE.windows.map(squash))].sort((a, b) => b.length - a.length);
const unescape = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;|\u00a0/g, ' ');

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
  let text = squash(unescape(prose(html)));
  for (const phrase of PRINTED) if (text.includes(phrase)) text = text.split(phrase).join(' ');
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
  assert.deepEqual(lowerNames('<p>The form shows &quot;Host key komando saved for web-1&quot;, then <b>Choose komando…</b>.</p>'), []);
  assert.equal(lowerNames('<p>The form shows that komando saved it.</p>').length, 1);
});

test('the printed words come from the programs, with the ones the docs quote', () => {
  assert.match(PRINTED_FILE.cli, /^sgnd\/komando v\d+\.\d+\.\d+$/);
  for (const w of ['Choose komando…', 'Install the komando command line', 'Host key komando saved for', '2. Where komando lives', 'changed outside komando', 'komando needs your', 'komando minta persetujuan', 'komando did not'])
    assert.ok(PRINTED.includes(w), `${w} is missing: run test/printed-names.py again`);
});

// Left out for now, until sgnd/komando#1004 lands: the English pages that scripts/docsgen builds from sgnd/komando's
// docs/features, whose words are fixed there. Exact paths, no pattern, so no site-owned page can hide here. Two
// site pages quote them: the docs home's search entries and the CLI docs home's cards for these pages are left
// out, and the rest of both pages is checked. Every other page, and every Indonesian page, is checked. A test
// below fails when a path here is gone or has no lower-case name left: then take it out.
const FROM_CLI_DOCS = [
  'docs/cli/answers/index.html', 'docs/cli/caches/index.html', 'docs/cli/cloud/index.html', 'docs/cli/cluster/index.html',
  'docs/cli/commands/index.html', 'docs/cli/databases/index.html', 'docs/cli/error-codes/index.html', 'docs/cli/files/index.html',
  'docs/cli/health/index.html', 'docs/cli/import/index.html', 'docs/cli/output/index.html',
  'docs/cli/queues/index.html', 'docs/cli/registry/index.html', 'docs/cli/rotate/index.html', 'docs/cli/servers/index.html',
  'docs/cli/storage/index.html', 'docs/cli/system/index.html', 'docs/cli/tunnels/index.html', 'docs/cli/vpn/index.html',
  'docs/cli/windows/index.html',
  'docs/shared/glossary/index.html', 'docs/shared/install/index.html', 'docs/shared/safety/index.html',
  'docs/shared/secrets/index.html', 'docs/shared/security-standards/index.html', 'docs/shared/settings/index.html',
  'docs/shared/targets/index.html',
];
const ENTRY = /<li role="option"[^>]*data-href="\.\.\/([^"]*)"[^>]*>[\s\S]*?<\/li>/g;
const CARD = /<a class="g-card" href="([^"]*)">[\s\S]*?<\/a>/g;
const fromCliDocs = (href) => FROM_CLI_DOCS.includes(`${href}index.html`);
const fromCliCard = (href) => FROM_CLI_DOCS.includes(`docs/cli/${href}index.html`);

// the docs home's search entries and the CLI docs home's cards that quote a listed page, taken out of the page
function withoutQuotes(rel, html) {
  if (rel === 'docs/index.html') return html.replace(ENTRY, (m, href) => (fromCliDocs(href) ? ' ' : m));
  if (rel === 'docs/cli/index.html') return html.replace(CARD, (m, href) => (fromCliCard(href) ? ' ' : m));
  return html;
}

function pageNames(rel, html) {
  if (FROM_CLI_DOCS.includes(rel)) return [];
  return lowerNames(withoutQuotes(rel, html));
}

test('only the listed pages built from the CLI feature docs are left out', () => {
  const p = '<p>Then komando asks.</p>';
  for (const rel of ['index.html', 'security/index.html', 'docs/shared/cloud-plan/index.html', 'docs/cli/sites/index.html', 'docs/desktop/agent/index.html', 'id/docs/cli/servers/index.html', 'id/docs/shared/safety/index.html'])
    assert.equal(pageNames(rel, p).length, 1, `${rel} is site-owned, not listed or Indonesian, and must be checked`);
  for (const rel of ['docs/cli/servers/index.html', 'docs/shared/safety/index.html'])
    assert.equal(pageNames(rel, p).length, 0, rel);
  const card = (href) => `<a class="g-card" href="${href}"><span class="g-small g-muted">Bring in a komando file.</span></a>`;
  assert.equal(pageNames('docs/cli/index.html', card('import/') + card('vpn/')).length, 0, 'the cards of listed pages are left out');
  assert.equal(pageNames('docs/cli/index.html', card('getting-started/')).length, 1, 'a card of a site-owned page is checked');
  assert.equal(pageNames('docs/cli/index.html', card('import/') + p).length, 1, 'the rest of the CLI docs home is checked');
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

// A quote of the programs' words keeps their lower case: a printed window with a capital Komando inside double
// quotes or **bold** on one line of a source is a fault, unless the apps print those words with their own capital
// Komando too (capital_windows: "Komando on call"). The Markdown and page sources are read, not built pages, so
// it holds before a build. Left out: JSON and Python, where every string has quotes, and i18n/, whose quotes are
// the site's own English strings beside their Indonesian, not the programs' words.
const APPS_CAPITAL = PRINTED_FILE.capital_windows.map(squash);
const CAPITALS = PRINTED.filter((w) => /komando/.test(w)).map((w) => [w, w.replace(/komando/g, 'Komando')])
  .filter(([, cap]) => !APPS_CAPITAL.some((a) => a.includes(cap)));
function quotedCapitals(text) {
  const found = [];
  for (const line of text.split('\n')) {
    for (const [w, cap] of CAPITALS) {
      for (let i = line.indexOf(cap); i >= 0; i = line.indexOf(cap, i + 1)) {
        const before = line.slice(0, i);
        const quotes = (before.match(/"/g) || []).length + (before.match(/“/g) || []).length - (before.match(/”/g) || []).length;
        const bold = (before.match(/\*\*/g) || []).length;
        if (quotes % 2 === 1 || bold % 2 === 1) found.push(`"${cap}" should read "${w}"`);
      }
    }
  }
  return [...new Set(found)];
}

const sources = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.isDirectory()) return ['node_modules', 'out', 'drafts'].includes(e.name) ? [] : sources(join(dir, e.name));
  return /\.(md|mjs)$/.test(e.name) ? [join(dir, e.name)] : [];
});

test('the quote check finds a capital in a quoted program word and leaves prose alone', () => {
  assert.equal(quotedCapitals('the form shows "Host key Komando saved for web-1"').length, 1);
  assert.equal(quotedCapitals('click **Choose Komando…** and pick it').length, 1);
  assert.deepEqual(quotedCapitals('the form shows "Host key komando saved for web-1", then **Choose komando…**'), []);
  assert.deepEqual(quotedCapitals("description: 'Install the Komando command line in one line on macOS'"), []);
  assert.deepEqual(quotedCapitals('1. Open the app. It says "Komando on call".'), [], 'the apps print this capital themselves');
});

test('the docs and page sources quote the programs\' words in their own lower case', () => {
  const files = [...sources(join(SITE, 'docs', 'src')), ...sources(join(SITE, 'content'))];
  assert.ok(files.length > 60, 'the sources were not found');
  const found = files.flatMap((f) => quotedCapitals(readFileSync(f, 'utf8')).map((s) => `${relative(SITE, f)}: ${s}`));
  assert.deepEqual(found, []);
});
