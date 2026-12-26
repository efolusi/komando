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

test('every product name in the prose of the built pages starts with a capital', () => {
  const found = pages(SITE).flatMap((p) => lowerNames(readFileSync(p, 'utf8')).map((s) => `${relative(SITE, p)}: ${s}`));
  assert.equal(found.length, 0, `${found.length} lower-case product names, the first 40:\n${found.slice(0, 40).join('\n')}`);
});
