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
// On the pages about the apps and the plan, which are all Coming soon, a part is "Coming soon" and what works now is
// "Today" ("Sekarang"): no "is coming", "Until then" or a page that "will say". A command's own docs may say
// "until then" of a step of that command, so the CLI pages are left out of these.
const APPS = /^docs\/(desktop|tablet|mobile)\/|^docs\/shared\/cloud-plan\//;
const APPS_ROADMAP = /\b(is coming(?! soon)|are coming(?! soon)|comes with the|has no button yet|until then|where it will be|what is coming|will say what|meant to add|will have one when|will also show|will link to|sampai saat itu|akan (segera )?hadir|belum punya tombol|di tempatnya nanti|yang akan datang|akan menyebut|rencananya|akan punya satu bila|juga akan tampil|akan menautkan)\b/gi;
// The apps under a lower-case name: a product name a person reads starts with a capital. Code and URLs are left out.
const BRAND = /(?<![\w./\\@:#$=~-])(komando apps?\b|[Aa]plikasi komando\b)/g;

// The items of the Coming soon pages say what a part does, in the present tense, like the rest of the site
test('the Coming soon items say what a part does, not what it will do', () => {
  const py = readFileSync(join(SITE, 'docs', 'build_apps.py'), 'utf8');
  const coming = py.slice(py.indexOf('COMING = {'), py.indexOf('\n}\n', py.indexOf('COMING = {')));
  const id = JSON.parse(readFileSync(join(SITE, 'i18n', 'apps.id.json'), 'utf8')).coming;
  assert.ok(coming.length > 500 && Object.keys(id).length >= 10, 'the COMING lists were not found');
  assert.doesNotMatch(coming, /\bwill\b/i, 'docs/build_apps.py COMING says "will"');
  for (const [key, e] of Object.entries(id)) assert.doesNotMatch(`${e.what} ${e.waits}`, /\bakan\b/i, `apps.id.json coming.${key} says "akan"`);
});
// what keeps its words, by page (English path; the Indonesian twin has the same) and the text around the word
// What keeps its words: the page (English path; its Indonesian twin is the same path under id/), the exact phrase the
// word stands in, and why. A phrase is matched literally, so a new sentence with the same word on the same page fails.
const FACT = 'a fact of a command, not the state of the product';
const UPSTREAM = 'from sgnd/komando docs/features; sgnd/komando#981 rewrites it, then this line goes';
const KEEP = [
  ['docs/shared/settings/', 'turn on features still being tested', FACT],
  ['docs/shared/settings/', 'turn on VPN kinds still being tested', FACT],
  ['docs/cli/vpn/', 'else inside komando (experimental', FACT],
  ['docs/cli/vpn/', 'jika tidak di dalam Komando (eksperimental', FACT],
  ['docs/cli/vpn/', 'fortinet , f5 and pulse are experimental', FACT],
  ['docs/cli/vpn/', 'fortinet , f5 , dan pulse eksperimental', FACT],
  ['docs/cli/databases/', 'unrun or only planned', FACT],
  ['docs/cli/databases/', 'tidak akan dijalankan atau hanya direncanakan', FACT],
  ['docs/cli/databases/', 'ClickHouse sessions and its experimental transactions', FACT],
  ['docs/cli/answers/', 'received by a consumer, not yet deleted', FACT],
  ['docs/cli/answers/', 'given to a consumer, not yet acknowledged', FACT],
  ['docs/cli/answers/', 'received and not yet deleted', FACT],
  ['docs/cli/queues/', 'were received and not yet deleted', FACT],
  ['docs/cli/error-codes/', 'has no download for', FACT],
  ['docs/shared/safety/', 'tujuan link belum dibuat', FACT],
  ['docs/cli/windows/', 'Perintah yang belum tersedia berhenti dengan NOT_SUPPORTED', FACT],
  ['docs/cli/windows/', 'What works on Windows Works Not yet', UPSTREAM],
  ['docs/cli/servers/', 'That is not built yet', UPSTREAM],
  ['docs/cli/servers/', 'Itu belum dibuat', UPSTREAM],
  ['docs/shared/secrets/', 'that is not built yet', UPSTREAM],
  ['docs/shared/secrets/', 'itu belum dibuat', UPSTREAM],
  ['docs/shared/secrets/', 'such as the Komando Mac app (not released yet)', UPSTREAM],
  ['docs/cli/cloud/', 'sign-in are not available yet', UPSTREAM],
  ['docs/cli/cloud/', 'Google Cloud dan Azure belum tersedia', UPSTREAM],
  ['docs/shared/security-standards/', 'Not yet: OpenSSH 10.4 s hybrid signature is experimental', UPSTREAM],
  ['docs/shared/security-standards/', '1Password Connect) are not built yet', UPSTREAM],
  ['docs/shared/security-standards/', '1Password Connect) belum dibuat', UPSTREAM],
  ['docs/shared/security-standards/', 'Not yet: an ML-DSA signature next to Ed25519 is planned', UPSTREAM],
  ['docs/shared/security-standards/', 'OpenSSH 10.4 masih eksperimental', UPSTREAM],
  ['docs/shared/security-standards/', 'di samping Ed25519 sudah direncanakan', UPSTREAM],
  ['docs/shared/safety/', 'from the Komando Mac app (not released yet)', UPSTREAM],
  ['docs/shared/safety/', 'or the Komando app on your phone when it is released', UPSTREAM],
];
// a hit is kept when its page has a phrase that holds the word and stands in the text around it
const kept = (rel, word, around) => KEEP.some(([page, phrase]) => rel.startsWith(page) && phrase.includes(word) && around.includes(phrase));

test('the roadmap words catch the app docs phrases and leave Coming soon alone', () => {
  for (const s of ['Changing it is coming.', 'is coming to Home', 'has no button yet', 'Until then, run it', 'Files are coming.',
    'Sampai saat itu, pakai', 'akan hadir', 'akan segera hadir', 'belum punya tombol', 'Yang akan datang', 'belum dirilis',
    'will have one when their changes are in the app', 'will also show on Home', 'This site will link to', 'akan punya satu bila', 'juga akan tampil di Home', 'akan menautkan ke'])
    assert.ok(s.match(APPS_ROADMAP) || s.match(ROADMAP), s);
  for (const s of ['Restart is coming soon.', 'Coming soon', 'Segera hadir', 'Today, run it', 'Saat ini, pakai', 'the exact line it will run', 'apa yang akan ditambahkannya'])
    assert.ok(!s.match(APPS_ROADMAP) && !s.match(ROADMAP), s);
});

test('every page of the apps docs has one Coming soon box at the top', () => {
  const pages = walk(SITE, [], new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs', 'brand', 'src', 'cli', 'shared']))
    .filter((p) => /\/docs\/(desktop|tablet|mobile)\/.+\/index\.html$/.test(p));
  assert.ok(pages.length >= 40, `only ${pages.length} apps docs pages found: the walk is broken`);
  for (const path of pages) {
    const boxes = (readFileSync(path, 'utf8').match(/class="g-status"/g) || []).length;
    assert.equal(boxes, 1, `${relative(SITE, path)} has ${boxes} Coming soon boxes`);
  }
});

test('while an app is Coming soon, its docs landing says so once and its page cards carry no chip', () => {
  for (const path of ['docs/desktop/index.html', 'docs/tablet/index.html', 'docs/mobile/index.html', 'id/docs/desktop/index.html', 'id/docs/tablet/index.html', 'id/docs/mobile/index.html']) {
    const html = readFileSync(join(SITE, path), 'utf8');
    assert.equal((html.match(/class="g-status"/g) || []).length, 1, `${path}: one box at the top`);
    const cards = [...html.matchAll(/<a class="g-card"[\s\S]*?<\/a>/g)].map((m) => m[0]);
    assert.ok(cards.length >= 1, `${path}: no page cards found`);
    for (const card of cards) assert.doesNotMatch(card, /ef-badge/, `${path}: a page card carries a chip while the app is Coming soon`);
  }
  // the rule lives in docs/build_apps.py: a card's chip shows only for a platform whose app has shipped
  assert.match(readFileSync(join(SITE, 'docs', 'build_apps.py'), 'utf8'), /\nRELEASED = set\(\)\n[\s\S]*if platform in RELEASED and pages\[slug\]\.coming/);
});

test('a kept phrase lets only itself through: a new roadmap sentence on the same page still fails', () => {
  assert.equal(kept('docs/cli/windows/', 'Not yet', 'What works on Windows Works Not yet test , exec'), true);
  assert.equal(kept('docs/cli/windows/', 'Belum', 'Belum: logs over WinRM'), false);
  assert.equal(kept('docs/shared/safety/', 'in testing', 'The Komando app is in testing.'), false);
  assert.equal(kept('docs/cli/vpn/', 'planned', 'else inside komando (experimental) and planned'), false);
});

// the words a person reads: text() without code
const unmarked = (html) => text(html.replace(/<(pre|code|kbd|samp)\b[\s\S]*?<\/\1>/g, ' ')).replace(/\s+/g, ' ');

test('the name check finds a lower-case app name and leaves code and a URL alone', () => {
  assert.ok(unmarked('<p>The komando apps are free.</p>').match(BRAND));
  assert.ok(unmarked('<p>Buka aplikasi komando.</p>').match(BRAND));
  assert.equal(unmarked('<p>The Komando apps: <code>komando apps</code> at https://example.com/komando app</p>').match(BRAND), null);
});

test('no page, the docs included, calls a part of komando planned, in testing, undated or unfinished', () => {
  const pages = walk(SITE, [], new Set(['node_modules', 'assets', 'content', '_shell', 'test', 'i18n', 'glyphs', 'brand', 'src']));
  assert.ok(pages.filter((p) => /\/docs\//.test(p)).length >= 100, 'the walk does not reach the docs');
  const found = [];
  for (const path of pages) {
    const rel = relative(SITE, path).replace(/^id\//, '');
    const html = readFileSync(path, 'utf8');
    const words = text(html).replace(/\s+/g, ' ');
    const checks = [[ROADMAP, words], ...(APPS.test(rel) ? [[APPS_ROADMAP, words]] : []), [BRAND, unmarked(html)]];
    for (const [re, words] of checks) {
      for (const m of words.matchAll(re)) {
        const around = words.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80);
        if (kept(rel, m[0], around)) continue;
        found.push(`${relative(SITE, path)}: "${m[0]}" in "…${around}…"`);
      }
    }
  }
  assert.deepEqual(found, []);
});

// Indonesian pages use one word per thing, the word the audience says (the Efolusi word list): file, folder, browser,
// backup, restore, offline, notifikasi, database, plugin, invoice, error. The words below are the forms they replace. Code
// (`code`, <pre>) is left out: a command keeps its own name. "pemberitahuan" stays only for a notice (a privacy notice,
// a security advisory of a package repository, komando's update notice), never for a notification.
// each stem with any affix (berkasnya, dicadangkan, pencadangan, memulihkan, pulihkannya ...); "memulihkan" drops the
// p, so its stem is "mulihkan". "pemulihan" is not caught: a recovery phrase is "frasa pemulihan".
// faktur and pengaya only at the start of a word: "manufaktur" and "pengayaan" are other words
const ID_FAULTS = /\b\w*(berkas|cadang|pulihkan|mulihkan|peramban|luring|galat)\w*\b|\bfaktur\w*|\bpengaya(?!an)\w*|\bbasis data\b|\bbaris perintah\w*|\bmap\b/gi;
const NOTICE = /pemberitahuan(?! (privasi|keamanan|update))/gi;
// a server or komando logs in ("login", the name of the page "Login dengan key atau kata sandi"), it does not "masuk"
const LOGIN = /\b(Masuk dengan key|cara (server|Komando|komando|seluruh grup) masuk|(server|Komando|komando) masuk dengan|masuk ke server|masuki lewat SSH)\b/gi;
// "map" as a data type keeps its name: a Redis hash or map, ClickHouse's Map type
const ID_KEPT = /hash atau map|Array, Map, Tuple/g;
const prose = (html) => text(html.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<code[\s\S]*?<\/code>/g, ' ')).replace(/\s+/g, ' ');

test('the Indonesian pages say file, folder, backup, restore and the other words the audience says', () => {
  const pages = walk(join(SITE, 'id'), [], new Set(['src']));
  assert.ok(pages.filter((p) => /\/docs\//.test(p)).length >= 60, 'the walk does not reach the Indonesian docs');
  const found = [];
  for (const path of pages) {
    const html = readFileSync(path, 'utf8');
    const words = `${prose(html)} ${meta(html)}`.replace(ID_KEPT, ' ');
    for (const re of [ID_FAULTS, NOTICE, LOGIN]) {
      for (const m of words.matchAll(re)) found.push(`${relative(SITE, path)}: "${m[0]}" in "…${words.slice(Math.max(0, m.index - 60), m.index + 60)}…"`);
    }
  }
  assert.deepEqual(found, []);
});

test('the Indonesian word check catches each replaced form and leaves code and a notice alone', () => {
  for (const s of ['Satu berkas', 'buka map itu', 'di peramban', 'dari cadangan', 'pulihkan lagi', 'basis data', 'pengaya', 'faktur', 'luring', 'memulihkan folder',
    'berkasnya', 'cadangannya', 'dicadangkan', 'mencadangkan', 'pencadangan', 'pulihkannya', 'dipulihkannya', 'memulihkannya', 'fakturnya', 'galat', 'galatnya', 'kegalatan', 'baris perintah', 'Baris perintahnya'])
    assert.ok(s.match(ID_FAULTS), s);
  assert.ok('pemberitahuan push'.match(NOTICE));
  for (const s of ['Masuk dengan key atau kata sandi', 'Ubah cara server masuk', 'komando masuk dengan key', 'Anda sudah masuk ke server', 'cara aman untuk masuk ke server', 'komputer yang Anda masuki lewat SSH'])
    assert.ok(s.match(LOGIN), s);
  for (const s of ['Login dengan key atau kata sandi', 'Server tetap masuk inventaris', 'masuk ke brankas komando', 'masuk ke audit log', 'jaringan privat yang Anda masuki untuk menjangkau server'])
    assert.ok(!s.match(LOGIN), s);
  for (const s of ['Pemberitahuan privasi', 'pemberitahuan keamanan', 'pemberitahuan update', 'frasa pemulihan', 'restore dari backup', 'mapping', 'sitemap', 'manufaktur', 'pengayaan', 'command line-nya', 'satu baris'])
    assert.ok(!s.match(ID_FAULTS) && !s.match(NOTICE), s);
  assert.ok(!prose('<p>run <code>komando map</code></p>').match(ID_FAULTS));
});
