// The product pages present komando as it ships: no amount, plan or feature is called a sample, an example or a
// placeholder, in either language. A plan that is not open yet says "Coming soon" and offers "Get notified".
// The docs pages are left out of the sample words: there "sample" names a value of a command's output (a queue's `from`).
// Every page, the docs included, also keeps to the product-ready words: no part of komando is called planned, in testing,
// without a date or a download, not built, experimental and so on; it is "Coming soon" ("Segera hadir"). A safety or
// protocol fact of a command keeps its own words: those few are listed below, each with the reason it stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs', 'docs', 'brand']);
const WORDS = /\b(samples?|sample prices?|example prices?|placeholders?|illustrative|contoh|harga contoh)\b/i;

function walk(dir, out = [], skip = SKIP) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out, skip);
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

// the product-ready words, English and Indonesian, and close variants
const ROADMAP = /\b(planned|in testing|being tested|no date|not yet|early access|preview release|beta|experimental|under development|work in progress|not built( yet)?|not in the app yet|no download( link)?( yet)?|not available yet|not offered for [a-z]+ yet|not live yet|not released yet|when it is released|in this version of komando|direncanakan|sedang diuji|belum ada (tanggal|unduhan|link unduh|halaman)|belum dibuat|belum ada di aplikasi|belum tersedia|belum ada di komando versi ini|belum dirilis|bila sudah dirilis|eksperimental|pratinjau rilis|dalam pengembangan)\b/gi;
// "Komando apps" in the middle of a sentence: the brand is written komando
const BRAND = /(?<=[a-z0-9,;:)] )(Komando apps?\b|aplikasi Komando\b)/g;
// what keeps its words, by page (English path; the Indonesian twin has the same) and the text around the word
const KEEP = [
  // a protocol or safety fact of a command, not the state of the product
  ['docs/shared/settings/', /still being tested/, 'KOMANDO_EXPERIMENTAL turns on code paths by name; the variable is the switch'],
  ['docs/cli/vpn/', /experimental|eksperimental/, 'VPN kinds written to a vendor protocol and not tried against that vendor: a safety fact'],
  ['docs/cli/databases/', /only planned|hanya direncanakan|experimental transactions|transaksi eksperimental/, 'SQL Server plans and ClickHouse transactions: database terms'],
  ['docs/cli/answers/', /not yet (acknowledged|deleted)|belum (di-ack|dihapus)/, 'a queue field: messages not yet acknowledged or deleted'],
  ['docs/cli/error-codes/', /has no download for/, 'VERSION_NOT_FOUND: that release has no file for this system'],
  ['docs/shared/safety/', /link belum dibuat|link does not exist yet/, 'a link whose target does not exist yet'],
  ['docs/cli/queues/', /not yet deleted|has not passed yet|belum dihapus|belum lewat/, 'a queue field'],
  // the source of these words is komando's own docs (docs/features in sgnd/komando); they change there
  ['docs/cli/windows/', /Not yet|Belum/, 'the Windows support table, from sgnd/komando docs/features/windows.md'],
  ['docs/cli/servers/', /not built yet|belum dibuat/, 'outside password managers, from sgnd/komando docs/features/servers.md'],
  ['docs/shared/secrets/', /not built yet|belum dibuat/, 'outside password managers, from sgnd/komando docs/features/secrets.md'],
  ['docs/cli/cloud/', /not available yet|belum tersedia/, 'Google Cloud and Azure sign-in, from sgnd/komando docs/features/cloud.md'],
  ['docs/shared/security-standards/', /Not yet|Belum|experimental|eksperimental|planned|direncanakan/, 'the standards table, from sgnd/komando docs/features/security-standards.md'],
  ['docs/shared/install/', /built so far|sudah dibuat|Komando apps?|aplikasi Komando/, 'contract 3 and the apps, from sgnd/komando docs/features/install.md'],
  ['docs/shared/safety/', /Komando app|aplikasi Komando|when it is released|not released yet|belum dirilis|sudah dirilis/, 'the apps, from sgnd/komando docs/features/safety.md'],
  ['docs/shared/secrets/', /Komando app|aplikasi Komando|not released yet|belum dirilis/, 'the Mac app, from sgnd/komando docs/features/secrets.md'],
  ['docs/cli/windows/', /belum tersedia/, 'the Windows support table, from sgnd/komando docs/features/windows.md'],
];

test('no page, the docs included, calls a part of komando planned, in testing, undated or unfinished', () => {
  const pages = walk(SITE, [], new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs', 'brand', 'src']));
  assert.ok(pages.filter((p) => /\/docs\//.test(p)).length >= 100, 'the walk does not reach the docs');
  const found = [];
  for (const path of pages) {
    const rel = relative(SITE, path).replace(/^id\//, '');
    const words = `${text(readFileSync(path, 'utf8'))}`.replace(/\s+/g, ' ');
    for (const re of [ROADMAP, BRAND]) {
      for (const m of words.matchAll(re)) {
        const around = words.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60);
        if (KEEP.some(([page, ctx]) => rel.startsWith(page) && ctx.test(around))) continue;
        found.push(`${relative(SITE, path)}: "${m[0]}" in "…${around}…"`);
      }
    }
  }
  assert.deepEqual(found, []);
});
