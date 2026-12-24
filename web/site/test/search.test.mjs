// What search engines and AI answer engines read on the published site (web/deploy/search.py, written by
// build_dist.py into a scratch folder here): the JSON-LD of every page, the sitemap's dates, llms.txt and llms-full.txt,
// their cache headers, and every page's title and description.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { release } from '../content/home.en.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL = 'https://komando.efolusi.com/';
const AUTHOR = 'Sugeng Agung Suganda';
// pages whose title or description is known to miss the length rule, by cause; a page that newly misses it fails, and
// a page listed here that meets it fails as stale, so the list only shrinks (see search-gaps.json)
const GAPS = JSON.parse(readFileSync(join(SITE, 'test', 'search-gaps.json'), 'utf8'));

let out;
before(() => {
  out = mkdtempSync(join(tmpdir(), 'site-search-'));
  rmSync(out, { recursive: true });
  execFileSync('python3', ['-I', join(SITE, '..', 'deploy', 'build_dist.py'), out], { stdio: 'pipe' });
});
process.on('exit', () => { if (out) rmSync(out, { recursive: true, force: true }); });

const pages = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return n === 'assets' ? [] : pages(p);
  return n.endsWith('.html') ? [p] : [];
});
const unesc = (s) => s.replace(/&quot;|&#34;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function read(file) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(out, file);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return {
    rel, html, blocks,
    url: URL + rel.replace(/index\.html$/, ''),
    title: unesc(/<title>([^<]*)<\/title>/.exec(html)[1]),
    description: unesc((/<meta name="description" content="([^"]*)"/.exec(html) ?? [, ''])[1]),
    h1: unesc((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html) ?? [, ''])[1].replace(/<[^>]+>/g, '').trim()),
    canonical: (/<link rel="canonical" href="([^"]+)"/.exec(html) ?? [])[1],
  };
}
const all = () => pages(out).map(read);
const nodes = (p) => JSON.parse(p.blocks[0])['@graph'];
const byType = (p, type) => nodes(p).filter((n) => n['@type'] === type);
const isDocsArticle = (p) => /<article class="g-article">/.test(p.html);

test('every page but the not-found pages carries one JSON-LD block, valid JSON with no raw "<"', () => {
  const list = all();
  assert.ok(list.length > 140, `${list.length} pages`);
  for (const p of list) {
    if (p.rel.endsWith('404.html')) { assert.equal(p.blocks.length, 0, p.rel); continue; }
    assert.equal(p.blocks.length, 1, p.rel);
    assert.ok(!p.blocks[0].includes('<'), `${p.rel}: a raw < in the JSON-LD`);
    assert.equal(JSON.parse(p.blocks[0])['@context'], 'https://schema.org', p.rel);
  }
});

test('the home pages name the company, the website, and the command line made and published by its author', () => {
  for (const rel of ['index.html', 'id/index.html']) {
    const p = read(join(out, rel));
    assert.deepEqual(nodes(p).map((n) => n['@type']), ['Organization', 'WebSite', 'SoftwareApplication', 'Person'], rel);
    const [org] = byType(p, 'Organization');
    assert.deepEqual(org, { '@type': 'Organization', '@id': 'https://efolusi.com/#organization', name: 'Efolusi', legalName: 'PT Efolusi Dunia Teknologi', url: 'https://efolusi.com' });
    const [site] = byType(p, 'WebSite');
    assert.deepEqual(site.publisher, { '@id': org['@id'] }, 'the website is the company\'s');
    const [app] = byType(p, 'SoftwareApplication');
    const [person] = byType(p, 'Person');
    assert.equal(person.name, AUTHOR);
    for (const k of ['author', 'copyrightHolder', 'publisher']) assert.deepEqual(app[k], { '@id': person['@id'] }, `${rel}: ${k}`);
    assert.equal(app.softwareVersion, release.replace(/^v/, ''), `${rel}: the release the home page names`);
    assert.equal(app.description, read(join(out, 'index.html')).description, `${rel}: one #software, the English home description`);
    assert.equal(app.license, 'https://github.com/sgnd/komando/blob/main/LICENSE');
    assert.ok(p.html.includes('href="https://github.com/sgnd/komando/blob/main/LICENSE"'), 'the page links the licence it names');
    assert.deepEqual(app.offers, { '@type': 'Offer', price: '0', priceCurrency: 'USD' });
    assert.equal(app.operatingSystem, 'macOS, Linux, Windows');
    for (const banned of ['aggregateRating', 'review', 'award']) assert.ok(!(banned in app), banned);
  }
});

test('every other page has a breadcrumb ending at itself; a docs article has a TechArticle dated like its sitemap entry', () => {
  const sitemap = readFileSync(join(out, 'sitemap.xml'), 'utf8');
  const lastmod = Object.fromEntries([...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
  let articles = 0;
  for (const p of all()) {
    if (p.rel.endsWith('404.html') || /^(id\/)?index\.html$/.test(p.rel)) continue;
    const [crumbs] = byType(p, 'BreadcrumbList');
    const items = crumbs.itemListElement;
    assert.deepEqual(items.map((i) => i.position), items.map((_, i) => i + 1), p.rel);
    assert.equal(items[0].item, URL + (p.rel.startsWith('id/') ? 'id/' : ''), `${p.rel}: starts at its home page`);
    assert.equal(items.at(-1).item, p.canonical, `${p.rel}: ends at itself`);
    const [article] = byType(p, 'TechArticle');
    assert.equal(Boolean(article), isDocsArticle(p), `${p.rel}: a TechArticle only on a docs article`);
    if (!article) continue;
    articles++;
    assert.equal(article.headline, p.h1, p.rel);
    assert.equal(article.description, p.description, p.rel);
    assert.equal(article.inLanguage, p.rel.startsWith('id/') ? 'id' : 'en', p.rel);
    assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/, p.rel);
    assert.equal(article.dateModified, lastmod[p.url], `${p.rel}: the sitemap says the same day`);
    assert.deepEqual(article.publisher, { '@id': 'https://efolusi.com/#organization' });
  }
  assert.ok(articles > 100, `${articles} docs articles`);
});

test('the sitemap dates each page by the last commit that changed it, and is cached', () => {
  const sitemap = readFileSync(join(out, 'sitemap.xml'), 'utf8');
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  assert.ok(entries.length > 140);
  for (const e of entries) assert.match(e, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, e.slice(0, 80));
  // the git date of one page, read here on its own
  const day = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'docs/cli/servers/index.html'], { cwd: SITE, encoding: 'utf8' }).trim();
  assert.ok(sitemap.includes(`<loc>${URL}docs/cli/servers/</loc><lastmod>${day}</lastmod>`), `servers: ${day}`);
  const headers = readFileSync(join(out, '_headers'), 'utf8');
  for (const f of ['sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt']) {
    assert.match(headers, new RegExp(`\\n/${f.replace('.', '\\.')}\\n  Content-Type: [^\\n]+; charset=utf-8\\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\\n`), f);
  }
});

test('llms.txt says what komando is, who makes it, its release, and lists every English docs page', () => {
  const llms = readFileSync(join(out, 'llms.txt'), 'utf8');
  const home = read(join(out, 'index.html'));
  assert.ok(llms.startsWith(`# komando\n\n> ${home.description}\n`));
  assert.ok(llms.includes(`Made and published by ${AUTHOR}.`));
  assert.ok(llms.includes('The website is run by PT Efolusi Dunia Teknologi.'), 'the website names the company');
  assert.ok(llms.includes(`- Release: ${release} (https://github.com/sgnd/komando/releases/tag/${release})`), 'the release of the home page');
  assert.ok(llms.includes('- Licence: AGPL-3.0'));
  const docs = all().filter((p) => /^docs\/[^/]+\//.test(p.rel));
  assert.ok(docs.length > 60);
  for (const p of docs) assert.ok(llms.includes(`- [${p.h1}](${p.url}): ${p.description}\n`), p.rel);
  for (const slug of ['pricing', 'security', 'compare', 'download']) assert.ok(llms.includes(`(${URL}${slug}/)`), slug);
  assert.ok(llms.includes(`(${URL}llms-full.txt)`));
  assert.ok(!/<[a-z]/i.test(llms), 'no markup');
});

test('llms-full.txt holds the text of every English docs page as Markdown', () => {
  const full = readFileSync(join(out, 'llms-full.txt'), 'utf8');
  for (const p of all().filter((x) => /^docs\/[^/]+\//.test(x.rel))) {
    assert.ok(full.includes(`\n# ${p.h1}\n\nSource: ${p.url}\n`), p.rel);
  }
  // one page read closely: its headings, a code block, a table and a link, and none of the page's navigation
  const at = full.indexOf(`Source: ${URL}docs/cli/servers/`);
  const page = full.slice(at, full.indexOf('\n---\n', at));
  assert.match(page, /\n## Add a server\n/);
  assert.match(page, /\n```\nkomando host ssh add web1 ubuntu@203\.0\.113\.10\n/);
  assert.match(page, /\n\| Flag \| What it does \|\n\| --- \| --- \|\n/);
  assert.match(page, /\[target\]\(https:\/\/komando\.efolusi\.com\/docs\/shared\/targets\/\)/);
  assert.ok(!page.includes('On this page') && !page.includes('All docs pages') && !page.includes('Previous'), 'navigation is left out');
  assert.ok(!/<(a|div|span|p|nav|svg)[\s>]/.test(full), 'no markup');
});

test('every page has its own title and description; the product pages keep the lengths search shows', () => {
  const list = all().filter((p) => !p.rel.endsWith('404.html'));
  const seen = (k) => { const m = new Map(); for (const p of list) m.set(p[k], [...(m.get(p[k]) ?? []), p.rel]); return [...m].filter(([, v]) => v.length > 1); };
  assert.deepEqual(seen('title'), [], 'a title used twice');
  assert.deepEqual(seen('description'), [], 'a description used twice');
  for (const p of list) assert.ok(p.title && p.description, p.rel);
  // the pages the site writes itself (home, pricing, security, compare, download, docs home): a title of at most 60
  // characters and a description of 110 to 160, in both languages
  const own = list.filter((p) => /^(id\/)?((pricing|security|compare|download|docs)\/)?index\.html$/.test(p.rel));
  assert.equal(own.length, 12);
  for (const p of own) {
    assert.ok(p.title.length <= 60, `${p.rel}: title ${p.title.length}`);
    assert.ok(p.description.length >= 110 && p.description.length <= 160, `${p.rel}: description ${p.description.length}`);
  }
  // docs pages: the page's own name (before " · ", the rest names its group and the product) up to 50 characters, a
  // description of 110 to 160; the pages that miss it today are listed by cause and may only go
  const docs = list.filter((p) => /^(id\/)?docs\/[^/]+\//.test(p.rel));
  const path = (p) => p.rel.replace(/index\.html$/, '');
  const missDesc = docs.filter((p) => p.description.length < 110 || p.description.length > 160).map(path).sort();
  const missName = docs.filter((p) => p.title.split(' · ')[0].length > 50).map(path).sort();
  assert.deepEqual(missDesc, [...GAPS.description.pages].sort(), 'docs descriptions outside 110 to 160 (search-gaps.json)');
  assert.deepEqual(missName, [...GAPS.name.pages].sort(), 'docs page names over 50 characters (search-gaps.json)');
});

test('the home page answers what komando is and where it runs, in both languages', () => {
  for (const [rel, q] of [['index.html', ['What is komando?', 'Which systems does it run on?']], ['id/index.html', ['Apa itu komando?', 'Di sistem apa saja komando berjalan?']]]) {
    const html = readFileSync(join(out, rel), 'utf8');
    for (const question of q) {
      const m = new RegExp(`<summary>${question.replace(/\?/g, '\\?')}<span>[\\s\\S]*?<p class="t-body">([^<]+)</p>`).exec(html);
      assert.ok(m, `${rel}: ${question}`);
      const words = m[1].trim().split(/\s+/).length;
      assert.ok(words >= 30 && words <= 60, `${rel}: ${question} is answered in ${words} words`);
    }
  }
});
